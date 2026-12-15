const path = require('path');
const pw = require('playwright-core');

// As fotos dentro do cofre. Tem que provar tres coisas:
//  1. foto que ja existia antes do cadeado vira cifrada ao trancar;
//  2. os bytes da imagem somem do disco (nao da pra achar a assinatura PNG);
//  3. sem a chave a foto nao abre, e com a chave abre igualzinha.
const PNG_B64 = 'iVBORw0KGgoAAAANSUhEUgAAAAQAAAAECAYAAACp8Z5+AAAAHElEQVQI12P4//8/w38GIAXDIBKE0DHxgljNBAAO9TXL0Y4OHwAAAABJRU5ErkJggg==';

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
  page.on('console', m => { if (m.type() === 'error') erros.push('console: ' + m.text().slice(0, 120)); });
  await page.goto('http://localhost:8010/index.html', { waitUntil: 'domcontentloaded' });
  await page.waitForTimeout(1900);

  console.log('1) uma foto de verdade, guardada ANTES de existir cadeado');
  const r1 = await page.evaluate(async (b64) => {
    const png = Uint8Array.from(atob(b64), ch => ch.charCodeAt(0));
    const k = await imgSalvar(new Blob([png], { type: 'image/png' }), 4, 4);
    await idbSet('vox_history', [{ text: 'nota com foto', images: [{ k: k, w: 4, h: 4 }] }]);
    const blob = await imgCarregar(k);
    const bytes = new Uint8Array(await blob.arrayBuffer());
    return { chave: k.slice(0, 5) + '...', ondeMora: k.startsWith('opfs_') ? 'OPFS' : 'IndexedDB', tamanho: bytes.length, ehPng: bytes[1] === 0x50 && bytes[2] === 0x4E && bytes[3] === 0x47 };
  }, PNG_B64);
  console.log('   ', JSON.stringify(r1));

  console.log('2) trancar: a foto que ja existia tem que virar cifrada tambem');
  console.log('   ', JSON.stringify(await page.evaluate(async () => {
    await _mundoTrancar(_mundoAtivo, 'senha-com-foto', _cofreNovoCodigo());
    const h = await idbGet('vox_history');
    const k = h[0].images[0].k;
    const cru = await _imgCarregarBruto(k);
    const bytes = new Uint8Array(await cru.arrayBuffer());
    const assinaturaPng = bytes[1] === 0x50 && bytes[2] === 0x4E && bytes[3] === 0x47;
    const temMagica = bytes[0] === 86 && bytes[1] === 79 && bytes[2] === 88 && bytes[3] === 67;
    const pelaPortaNormal = await imgCarregar(k);
    const claros = new Uint8Array(await pelaPortaNormal.arrayBuffer());
    return {
      noDiscoAindaEhPng: assinaturaPng,
      noDiscoTemCabecalhoDoCofre: temMagica,
      comAChaveVoltaPng: claros[1] === 0x50 && claros[2] === 0x4E && claros[3] === 0x47,
      tamanhoIgualAoOriginal: claros.length === 69
    };
  })));

  console.log('3) sessao nova, sem a chave: a foto nao abre (e nao mostra lixo)');
  const p2 = await c.newPage();
  await p2.goto('http://localhost:8010/index.html', { waitUntil: 'domcontentloaded' });
  await p2.waitForTimeout(3800);
  const r3 = await p2.evaluate(async () => {
    const cru = await _idbGetBruto(_mundoChave('vox_history'));
    return { historicoCifrado: !!(cru && cru.__cofre), chaveViva: _mundoAbertoAgora() };
  });
  console.log('   ', JSON.stringify(r3));

  console.log('4) destranca e a foto volta inteira, byte a byte');
  console.log('   ', JSON.stringify(await p2.evaluate(async (b64) => {
    await _mundoDestrancar(_mundoAtivo, 'senha-com-foto');
    const h = await idbGet('vox_history');
    const k = h[0].images[0].k;
    const blob = await imgCarregar(k);
    const bytes = new Uint8Array(await blob.arrayBuffer());
    const orig = Uint8Array.from(atob(b64), ch => ch.charCodeAt(0));
    let igual = bytes.length === orig.length;
    for (let i = 0; igual && i < orig.length; i++) if (bytes[i] !== orig[i]) igual = false;
    return { abriu: !!blob, bytesIdenticosAoOriginal: igual, tipo: blob && blob.type };
  }, PNG_B64)));

  console.log('5) tirar o cadeado devolve a foto a claro no disco');
  console.log('   ', JSON.stringify(await p2.evaluate(async () => {
    await _mundoTirarCofre(_mundoAtivo);
    const h = await _idbGetBruto(_mundoChave('vox_history'));
    const k = h[0].images[0].k;
    const cru = await _imgCarregarBruto(k);
    const bytes = new Uint8Array(await cru.arrayBuffer());
    return { historicoTextoPuro: Array.isArray(h), fotoVoltouPng: bytes[1] === 0x50 && bytes[2] === 0x4E && bytes[3] === 0x47 };
  })));

  console.log('  erros:', erros.length ? JSON.stringify(erros.slice(0, 5)) : '(nenhum)');
  await b.close();
  return erros.length;
}

(async () => {
  const ch = path.join(process.env.USERPROFILE, 'AppData/Local/ms-playwright/chromium-1232/chrome-win64/chrome.exe');
  const wk = path.join(process.env.USERPROFILE, 'AppData/Local/ms-playwright/webkit-2336/Playwright.exe');
  let e = 0;
  e += await roda('CHROMIUM', pw.chromium, ch);
  e += await roda('WEBKIT', pw.webkit, wk);
  console.log('\n>>> erros:', e);
})().catch(e => { console.error('FALHOU:', e); process.exit(1); });
