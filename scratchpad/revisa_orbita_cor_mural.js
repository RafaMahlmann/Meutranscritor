const path = require('path');
const pw = require('playwright-core');

async function roda(nome, browserType, exePath) {
  console.log(`\n========== ${nome} ==========`);
  const browser = await browserType.launch({ executablePath: exePath });
  const context = await browser.newContext({ viewport: { width: 1200, height: 800 } });
  await context.addInitScript(() => {
    localStorage.setItem('vox_mic_granted', '1');
    localStorage.setItem('vox_onboarded', '1');
    localStorage.setItem('vox_intro_seen', '1');
  });
  const page = await context.newPage();
  const erros = [];
  page.on('pageerror', e => erros.push('pageerror: ' + e.message));
  page.on('console', m => { if (m.type() === 'error') erros.push('console: ' + m.text()); });

  await page.goto('http://localhost:8010/index.html');
  await page.waitForTimeout(400);

  await page.evaluate(() => {
    folders.length = 0;
    folders.push({ id: 'f_orb', name: 'Teste Orbital', color: '#4885df', parentId: null });
    for (let i = 0; i < 8; i++) {
      const id = addCard('nota etiqueta ' + i, null, 0, 'texto', '', true, null, null, [], '', 'livre', false, 'f_orb');
      document.getElementById(id).setAttribute('data-tc', String(i % 8));
    }
    addCard('nota sem etiqueta', null, 0, 'texto', '', true, null, null, [], '', 'livre', false, 'f_orb');
    saveHistory(); renderFolders();
    abrirOrbital();
  });
  await page.waitForTimeout(400);
  await page.evaluate(() => { _orbTocar('f_orb'); });
  await page.waitForTimeout(200);
  await page.evaluate(() => { _orbTocar('f_orb'); });
  await page.waitForTimeout(400);

  console.log('1) As 8 cores das etiquetas batem com FOLDER_LUZ.escuro, e a sem etiqueta fica sem borda visível');
  const r1 = await page.evaluate(() => {
    const fichas = [...document.querySelectorAll('#orbMural .orb-mural-it')];
    return fichas.map(f => {
      const cs = getComputedStyle(f);
      return { tc: f.dataset.tc, corVar: f.style.getPropertyValue('--orb-mural-ca'), borderStyle: cs.borderStyle, borderColor: cs.borderColor };
    });
  });
  console.log('  ', JSON.stringify(r1, null, 1));
  const comEtiqueta = r1.filter(f => f.tc !== '' && f.tc !== undefined);
  const semEtiqueta = r1.filter(f => f.tc === '' || f.tc === undefined);
  const okComEtiqueta = comEtiqueta.length === 8 && comEtiqueta.every(f => f.borderStyle === 'solid' && f.corVar);
  const okSemEtiqueta = semEtiqueta.length === 1 && semEtiqueta[0].borderStyle === 'none';
  console.log('   8 fichas com borda solid + cor:', okComEtiqueta, '| 1 ficha sem etiqueta com borda none:', okSemEtiqueta);

  console.log('\n2) A cor bate com FOLDER_LUZ.escuro (paleta fixa, não segue tema do app)');
  const r2 = await page.evaluate(() => {
    return [0, 1, 2, 3, 4, 5, 6, 7].map(i => FOLDER_LUZ.escuro[i].ca);
  });
  const bateComTabela = comEtiqueta.every(f => r2[+f.tc] === f.corVar);
  console.log('   cada --orb-mural-ca bate com FOLDER_LUZ.escuro[tc]:', bateComTabela);

  console.log('\nerros de console/pagina:', erros.length ? JSON.stringify(erros.slice(0, 10)) : '(nenhum)');
  await browser.close();
}

(async () => {
  const chromiumExe = path.join(process.env.USERPROFILE, 'AppData/Local/ms-playwright/chromium-1232/chrome-win64/chrome.exe');
  const webkitExe = path.join(process.env.USERPROFILE, 'AppData/Local/ms-playwright/webkit-2336/Playwright.exe');
  await roda('CHROMIUM', pw.chromium, chromiumExe);
  await roda('WEBKIT', pw.webkit, webkitExe);
})().catch(e => { console.error('FALHOU:', e); process.exit(1); });
