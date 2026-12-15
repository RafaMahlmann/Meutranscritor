const path = require('path');
const pw = require('playwright-core');
const EXE = path.join(process.env.USERPROFILE, 'AppData/Local/ms-playwright/chromium-1232/chrome-win64/chrome.exe');

(async () => {
  const browser = await pw.chromium.launch({ executablePath: EXE });
  const context = await browser.newContext({ viewport: { width: 500, height: 300 } });
  await context.addInitScript(() => {
    localStorage.setItem('vox_mic_granted', '1');
    localStorage.setItem('vox_onboarded', '1');
    localStorage.setItem('vox_intro_seen', '1');
  });
  const page = await context.newPage();
  await page.goto('http://localhost:8843/index.html');
  await page.waitForTimeout(400);
  await page.evaluate(() => {
    folders.length = 0;
    folders.push({ id: 'f_a', name: 'Pasta Teste', color: '#f43f5e', parentId: null });
    saveFolders(); renderFolders(); selectFolder('f_a');
  });
  await page.waitForTimeout(300);
  await page.evaluate(() => {
    document.getElementById('pastasBarra')?.scrollIntoView?.();
  });
  const dotBox = await page.evaluate(() => {
    const el = document.querySelector('.folder-item[data-fid="f_a"] .folder-dot-btn');
    const r = el.getBoundingClientRect();
    return { x: r.left + r.width / 2, y: r.top + r.height / 2 };
  });
  // f.color comeca em vermelho (indice 7); 1 clique = vermelho+contorno,
  // 1 clique = sem cor (indice 16)
  await page.mouse.click(dotBox.x, dotBox.y);
  await page.waitForTimeout(340);
  await page.mouse.click(dotBox.x, dotBox.y); // este vai pro vazio
  await page.waitForTimeout(60); // pega o anel no auge, ainda bem visivel
  const box = await page.evaluate(() => {
    const el = document.querySelector('.folder-item[data-fid="f_a"]');
    const r = el.getBoundingClientRect();
    return { x: Math.max(0, r.left - 20), y: Math.max(0, r.top - 20), width: r.width + 60, height: r.height + 40 };
  });
  await page.screenshot({ path: 'scratchpad/fluxo-shots/anel_no_auge.png', clip: box });
  await browser.close();
})().catch(e => { console.error('FALHOU:', e); process.exit(1) });
