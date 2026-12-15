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
  await page.goto('http://localhost:8843/index.html');
  await page.waitForTimeout(500);

  await page.evaluate(() => {
    folders.length = 0;
    folders.push({ id: 'f_a', name: 'Pasta A', color: '#10b981', parentId: null });
    saveFolders(); renderFolders();
  });

  const btnBox = await page.evaluate(() => {
    const el = document.querySelector('.folder-item[data-fid="f_a"] .folder-dot-btn');
    const r = el.getBoundingClientRect();
    return { x: r.left + r.width / 2, y: r.top + r.height / 2 };
  });

  const duracoes = [50, 150, 300, 450, 500, 600, 800];
  for (const ms of duracoes) {
    const antes = await page.evaluate(() => JSON.stringify(folders[0]));
    await page.mouse.move(btnBox.x, btnBox.y);
    await page.mouse.down();
    await page.waitForTimeout(ms);
    await page.mouse.up();
    await page.waitForTimeout(50);
    const paletaAberta = await page.evaluate(() => !!document.querySelector('.folder-paleta'));
    const depois = await page.evaluate(() => JSON.stringify(folders[0]));
    console.log(`duracao=${ms}ms  mudou=${antes !== depois}  paletaAbriu=${paletaAberta}`);
    if (paletaAberta) await page.evaluate(() => _folderFechaPaleta());
  }

  await browser.close();
})().catch(e => { console.error('FALHOU:', e); process.exit(1); });
