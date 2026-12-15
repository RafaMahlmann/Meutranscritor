const path = require('path');
const pw = require('playwright-core');

// O desvio do localStorage agora e no Storage.prototype, ou seja, passa por
// baixo de TODAS as funcoes do app. Esta bateria confere o basico de cada
// frente, no mundo raiz, onde nada deveria ter mudado.
async function roda(nome, tipo, exe) {
  console.log('\n========== ' + nome + ' ==========');
  const b = await tipo.launch({ executablePath: exe });
  const c = await b.newContext({ viewport: { width: 1200, height: 840 } });
  await c.addInitScript(() => {
    localStorage.setItem('vox_mic_granted', '1'); localStorage.setItem('vox_onboarded', '1');
    localStorage.setItem('vox_intro_seen', '1'); localStorage.setItem('vox_lang', 'pt');
  });
  const p = await c.newPage();
  const erros = [];
  p.on('pageerror', e => erros.push('pageerror: ' + e.message));
  p.on('console', m => { if (m.type() === 'error') erros.push('console: ' + m.text().slice(0, 160)); });
  await p.goto('http://localhost:8010/index.html', { waitUntil: 'domcontentloaded' });
  await p.waitForTimeout(1200);

  const check = async (rotulo, fn) => {
    try { console.log('  ' + rotulo + ': ' + JSON.stringify(await p.evaluate(fn))); }
    catch (e) { console.log('  ' + rotulo + ': FALHOU -- ' + e.message.split('\n')[0]); erros.push(rotulo + ': ' + e.message.split('\n')[0]); }
  };

  await check('idioma e versao', () => ({ lang: currentLang, versao: VOX_VERSION, badge: document.getElementById('verBadge').textContent }));

  await check('pastas: criar, aninhar, salvar, reler', () => {
    const antes = folders.length;
    folders.push({ id: 'reg_pai', name: 'Pai', color: '#10b981', parentId: null });
    folders.push({ id: 'reg_filho', name: 'Filho', color: null, parentId: 'reg_pai' });
    saveFolders(); renderFolders();
    const gravado = JSON.parse(localStorage.getItem('vox_folders') || '[]');
    return { antes, agora: folders.length, gravadoNoDisco: gravado.length, temFilho: gravado.some(f => f.id === 'reg_filho') };
  });

  await check('cards: criar e guardar', async () => {
    const antes = document.querySelectorAll('#cardsList .card:not(.proc-card)').length;
    addCard('nota de regressao', null, 0, 'texto', '', true, null, null, [], '', 'livre', false, 'reg_pai');
    await new Promise(r => setTimeout(r, 700));
    const h = await idbGet('vox_history');
    return { antes, agora: document.querySelectorAll('#cardsList .card:not(.proc-card)').length, noBanco: (h && h.length) || 0 };
  });

  await check('config: gravar e reler uma chave qualquer', () => {
    localStorage.setItem('vox_speed_stats', JSON.stringify({ teste: 1 }));
    const v = JSON.parse(localStorage.getItem('vox_speed_stats') || '{}');
    localStorage.removeItem('vox_speed_stats');
    return { gravouEleu: v.teste === 1, sumiuDepois: localStorage.getItem('vox_speed_stats') };
  });

  await check('chave global (nao e de mundo) fica sem sufixo', () => {
    localStorage.setItem('vox_lang', 'pt');
    return { chaveCrua: VOX_LS.get('vox_lang'), viaApi: localStorage.getItem('vox_lang') };
  });

  await check('sessionStorage continua alheio ao desvio', () => {
    sessionStorage.setItem('vox_history', 'sessao');
    const v = sessionStorage.getItem('vox_history');
    sessionStorage.removeItem('vox_history');
    return { valor: v, naoVazouPraLocal: VOX_LS.get('vox_history') !== 'sessao' };
  });

  console.log('  trocar de visao (lista / mosaico / orbita / calendario):');
  for (const [rotulo, fn] of [['mosaico', "setViewMode('masonry')"], ['orbita', "setViewMode('orbita')"], ['lista', "setViewMode('list')"]]) {
    try {
      await p.evaluate(f => eval(f), fn);
      await p.waitForTimeout(700);
      const st = await p.evaluate(() => ({ modo: localStorage.getItem('vox_view_mode') || '?', cards: document.querySelectorAll('#cardsList .card:not(.proc-card)').length }));
      console.log('    ' + rotulo + ' ok -- ' + JSON.stringify(st));
    } catch (e) { console.log('    ' + rotulo + ' FALHOU: ' + e.message.split('\n')[0]); erros.push(rotulo); }
  }

  await check('limpeza', () => {
    folders = folders.filter(f => !String(f.id).startsWith('reg_'));
    saveFolders(); renderFolders();
    return { pastas: folders.length };
  });

  console.log('  erros:', erros.length ? JSON.stringify(erros.slice(0, 6)) : '(nenhum)');
  await b.close();
  return erros.length;
}

(async () => {
  const ch = path.join(process.env.USERPROFILE, 'AppData/Local/ms-playwright/chromium-1232/chrome-win64/chrome.exe');
  const wk = path.join(process.env.USERPROFILE, 'AppData/Local/ms-playwright/webkit-2336/Playwright.exe');
  let e = 0;
  e += await roda('CHROMIUM', pw.chromium, ch);
  e += await roda('WEBKIT', pw.webkit, wk);
  console.log('\n>>> total de problemas:', e);
})().catch(e => { console.error('FALHOU:', e); process.exit(1); });
