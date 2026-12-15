const path = require('path');
const pw = require('playwright-core');

// A faxina dos 30 dias apagava o historico e as chaves de um mundo vencido,
// mas deixava as FOTOS dele no banco pra sempre -- o card guarda so a
// referencia, e o Blob mora numa store compartilhada. Este teste so passa se
// as fotos do mundo apagado sumirem E as dos outros mundos ficarem.
async function roda(nome, tipo, exe) {
  console.log('\n========== ' + nome + ' ==========');
  const b = await tipo.launch({ executablePath: exe });
  const c = await b.newContext({ viewport: { width: 1280, height: 860 } });
  await c.addInitScript(() => {
    localStorage.setItem('vox_mic_granted', '1'); localStorage.setItem('vox_onboarded', '1');
    localStorage.setItem('vox_intro_seen', '1'); localStorage.setItem('vox_lang', 'pt');
  });
  const page = await c.newPage();
  const erros = [];
  page.on('pageerror', e => erros.push('pageerror: ' + e.message));
  page.on('console', m => { if (m.type() === 'error') erros.push('console: ' + m.text().slice(0, 130)); });
  await page.goto('http://localhost:8010/index.html', { waitUntil: 'domcontentloaded' });
  await page.waitForTimeout(1800);

  const r = await page.evaluate(async () => {
    // conta nos DOIS lugares: a store 'imgs' e o OPFS. No Chromium as fotos
    // vao pro OPFS, no WebKit pro banco -- contar so um da falso negativo.
    const conta = async () => {
      const doBanco = await new Promise(res => {
        _openIDB().then(db => {
          const tx = db.transaction('imgs', 'readonly');
          const req = tx.objectStore('imgs').getAllKeys();
          req.onsuccess = () => res(req.result.slice());
          req.onerror = () => res([]);
        });
      });
      let doOpfs = [];
      try {
        const dir = await navigator.storage.getDirectory();
        for await (const nome of dir.keys()) doOpfs.push(nome);
      } catch (e) { }
      return doBanco.concat(doOpfs);
    };

    // duas fotos de verdade, uma pro mundo que vai morrer, outra pro que fica
    const png = Uint8Array.from(atob('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg=='), ch => ch.charCodeAt(0));
    const blob = new Blob([png], { type: 'image/png' });
    const kMorre = await imgSalvar(blob, 1, 1);
    const kFica = await imgSalvar(blob, 1, 1);

    _mundosSalvar([
      { id: 'm1', nome: 'Meu espaço' },
      { id: 'mMorre', nome: 'Vai sumir', del: true, delAt: new Date(Date.now() - 40 * 86400000).toISOString() },
      { id: 'mFica', nome: 'Continua' }
    ]);
    // historico de cada um, com a referencia da foto ({k,w,h})
    await idbSet('!vox_history__mMorre', [{ text: 'nota com foto', images: [{ k: kMorre, w: 1, h: 1 }] }]);
    await idbSet('!vox_history__mFica', [{ text: 'outra nota', images: [{ k: kFica, w: 1, h: 1 }] }]);
    VOX_LS.set('vox_folders__mMorre', JSON.stringify([{ id: 'f' }]));

    const antes = await conta();
    _faxinaLixeira();
    await new Promise(r => setTimeout(r, 1500));
    const depois = await conta();

    return {
      chaveDoQueMorre: kMorre.slice(0, 12), chaveDoQueFica: kFica.slice(0, 12),
      fotosAntes: antes.length, fotosDepois: depois.length,
      fotoDoMortoSumiu: !depois.includes(kMorre),
      fotoDoVivoFicou: depois.includes(kFica),
      mundoSumiuDoCadastro: !_mundosLista().find(m => m.id === 'mMorre'),
      historicoSumiu: !(await idbGet('!vox_history__mMorre')),
      chaveLocalSumiu: !VOX_LS.get('vox_folders__mMorre')
    };
  });

  console.log('   ', JSON.stringify(r, null, 1).replace(/\n\s*/g, ' '));
  const ok = r.fotoDoMortoSumiu && r.fotoDoVivoFicou && r.mundoSumiuDoCadastro && r.historicoSumiu && r.chaveLocalSumiu;
  console.log('   >> ' + (ok ? 'PASSOU' : 'FALHOU') + ': foto do mundo apagado sumiu e a do outro ficou');
  console.log('   erros:', erros.length ? JSON.stringify(erros.slice(0, 4)) : '(nenhum)');
  await b.close();
  return (ok ? 0 : 1) + erros.length;
}

(async () => {
  const ch = path.join(process.env.USERPROFILE, 'AppData/Local/ms-playwright/chromium-1232/chrome-win64/chrome.exe');
  const wk = path.join(process.env.USERPROFILE, 'AppData/Local/ms-playwright/webkit-2336/Playwright.exe');
  let e = 0;
  e += await roda('CHROMIUM', pw.chromium, ch);
  e += await roda('WEBKIT', pw.webkit, wk);
  console.log('\n>>> falhas:', e);
})().catch(e => { console.error('FALHOU:', e); process.exit(1); });
