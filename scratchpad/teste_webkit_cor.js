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

  const setup = await page.evaluate(() => {
    folders.length = 0;
    const raiz = { id: 'f_root', name: 'Teste Cor WK', color: '#10b981', parentId: null };
    const sub = { id: 'f_sub', name: 'Subpasta WK', color: '#10b981', parentId: 'f_root' };
    folders.push(raiz, sub);
    folderExpanded.add('f_root');
    saveFolders(); renderFolders(); selectFolder('f_root');
    return folders.map(f => f.color);
  });
  console.log('cores iniciais:', setup);

  const dotBox = await page.evaluate(() => {
    const el = document.querySelector('.folder-item[data-fid="f_root"] .folder-dot-btn');
    const r = el.getBoundingClientRect();
    return { x: r.left + r.width / 2, y: r.top + r.height / 2 };
  });

  for (let i = 0; i < 8; i++) {
    await page.mouse.click(dotBox.x, dotBox.y);
  }
  await page.waitForTimeout(700);

  const afterEmpty = await page.evaluate(() => {
    const pl = document.getElementById('folderPlaqueta');
    const a = pl.querySelector('.folder-pl-a'), b = pl.querySelector('.folder-pl-b');
    return {
      cores: folders.map(f => f.color),
      aBg: a.style.background,
      bOpacity: b.style.opacity,
      leftover: pl.querySelectorAll('.folder-pl-varre,.folder-pl-pluma').length,
      raizTemDataCor: document.querySelector('.folder-item[data-fid="f_root"]').hasAttribute('data-cor'),
      subTemDataCor: document.querySelector('.folder-item[data-fid="f_sub"]').hasAttribute('data-cor'),
    };
  });
  console.log('depois de 8 cliques rapidos (deve ser null,null / accent-glow):', JSON.stringify(afterEmpty, null, 2));

  await page.mouse.click(dotBox.x, dotBox.y);
  await page.waitForTimeout(400);
  const wraparound = await page.evaluate(() => folders[0].color);
  console.log('depois do 9o clique (deve ser #10b981):', wraparound);

  console.log('ERROS DE CONSOLE/PAGINA:', errors.length ? errors : 'nenhum');

  await browser.close();
})().catch(e => { console.error('FALHOU:', e); process.exit(1); });
