const { webkit } = require('playwright-core');
const path = require('path');

(async () => {
  const wkPath = path.join(process.env.USERPROFILE, 'AppData/Local/ms-playwright/webkit-2336/Playwright.exe');
  const browser = await webkit.launch({ executablePath: wkPath });
  const context = await browser.newContext();
  await context.addInitScript(() => {
    localStorage.setItem('vox_mic_granted', '1');
    localStorage.setItem('vox_onboarded', '1');
    localStorage.setItem('vox_intro_seen', '1');
  });
  const page = await context.newPage();
  const errors = [];
  page.on('pageerror', e => errors.push('pageerror: ' + e.message));
  page.on('console', msg => { if (msg.type() === 'error' && !msg.text().includes('ServiceWorker') && !msg.text().includes('fetching the script')) errors.push('console: ' + msg.text()); });

  await page.goto('http://localhost:8843/index.html');
  await page.waitForTimeout(500);

  const ciclo = await page.evaluate(() => {
    folders.length = 0;
    folders.push({ id: 'f_a', name: 'Pasta A', color: '#10b981', parentId: null });
    folders.push({ id: 'f_b', name: 'Pasta B', color: '#3b82f6', parentId: null });
    folders.push({ id: 'f_b_sub', name: 'Sub de B', color: '#3b82f6', parentId: 'f_b' });
    folderExpanded.add('f_b');
    saveFolders(); renderFolders(); selectFolder('f_a');
    const btn = document.querySelector('.folder-item[data-fid="f_b"] .folder-dot-btn');
    const passos = [];
    for (let n = 0; n < 17; n++) {
      _folderDotPress('f_b', btn);
      _folderDotRelease('f_b', btn);
      const b = folders.find(x => x.id === 'f_b');
      const sub = folders.find(x => x.id === 'f_b_sub');
      passos.push({ b: { color: b.color, contorno: !!b.contorno }, subIgual: sub.color === b.color && !!sub.contorno === !!b.contorno });
    }
    return passos;
  });
  console.log('ciclo de 17 passos (Pasta B) + cascata pra subpasta:');
  ciclo.forEach((p, i) => console.log(i, JSON.stringify(p.b), 'subIgual:', p.subIgual));
  const todosSubIguais = ciclo.every(p => p.subIgual);
  console.log('TODOS OS PASSOS CASCATEARAM CORRETO PRA SUBPASTA?', todosSubIguais);

  // checa contorno estatico no DOM quando NAO ativa, e ausencia quando ativa
  const domCheck = await page.evaluate(() => {
    const el = document.querySelector('.folder-item[data-fid="f_b"]');
    const semSerAtiva = { hasDataContorno: el.hasAttribute('data-contorno'), bgNaoVazio: el.style.background !== '' };
    selectFolder('f_b');
    const el2 = document.querySelector('.folder-item[data-fid="f_b"]');
    const sendoAtiva = { hasDataContorno: el2.hasAttribute('data-contorno'), bgVazio: el2.style.background === '' };
    return { semSerAtiva, sendoAtiva };
  });
  console.log('DOM check:', JSON.stringify(domCheck, null, 2));

  console.log('ERROS:', errors.length ? errors : 'nenhum');
  await browser.close();
})().catch(e => { console.error('FALHOU:', e); process.exit(1); });
