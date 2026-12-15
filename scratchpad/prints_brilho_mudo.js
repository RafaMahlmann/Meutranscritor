const path = require('path');
const pw = require('playwright-core');
const EXE = path.join(process.env.USERPROFILE, 'AppData/Local/ms-playwright/chromium-1232/chrome-win64/chrome.exe');

(async () => {
  const browser = await pw.chromium.launch({ executablePath: EXE });
  const context = await browser.newContext({ viewport: { width: 900, height: 400 } });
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
    folders.push({ id: 'f_a', name: 'Pasta Teste', color: '#10b981', parentId: null });
    saveFolders(); renderFolders(); selectFolder('f_a');
  });
  await page.waitForTimeout(300);
  const dotBox = await page.evaluate(() => {
    const el = document.querySelector('.folder-item[data-fid="f_a"] .folder-dot-btn');
    const r = el.getBoundingClientRect();
    return { x: r.left + r.width / 2, y: r.top + r.height / 2 };
  });
  // clique 1: verde -> verde+contorno = "mudo" (so contorno, sem varredura)
  await page.mouse.click(dotBox.x, dotBox.y);
  await page.waitForTimeout(120); // pega no MEIO do que deveria ser a animacao
  await page.screenshot({ path: 'scratchpad/fluxo-shots/clique_mudo.png' });
  await page.waitForTimeout(300);
  // clique 2: verde+contorno -> azul = "brilho" (cor real muda, varredura roda)
  await page.mouse.click(dotBox.x, dotBox.y);
  await page.waitForTimeout(120); // pega no MEIO da varredura de verdade
  await page.screenshot({ path: 'scratchpad/fluxo-shots/clique_brilho.png' });
  await browser.close();
})().catch(e => { console.error('FALHOU:', e); process.exit(1) });
