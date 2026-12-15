const path = require('path');
const pw = require('playwright-core');
(async () => {
  const exe = path.join(process.env.USERPROFILE, 'AppData/Local/ms-playwright/chromium-1232/chrome-win64/chrome.exe');
  const browser = await pw.chromium.launch({ executablePath: exe });
  const context = await browser.newContext({ viewport: { width: 1100, height: 700 } });
  await context.addInitScript(() => {
    localStorage.setItem('vox_mic_granted', '1');
    localStorage.setItem('vox_onboarded', '1');
    localStorage.setItem('vox_intro_seen', '1');
  });
  const page = await context.newPage();
  await page.goto('http://localhost:8010/index.html');
  await page.waitForTimeout(400);
  await page.evaluate(() => {
    folders.length = 0;
    folders.push({ id: 'f_0', name: 'Pasta 0', color: '#10b981', parentId: null });
    folders.push({ id: 'f_1', name: 'Pasta 1', color: '#eab308', parentId: null });
    saveFolders(); renderFolders(); selectFolder('f_0');
  });
  await page.waitForTimeout(300);
  await page.evaluate(() => abrirOrbital());
  await page.waitForTimeout(800);
  const info = await page.evaluate(() => {
    const btn = document.querySelector('.fc-new-card-btn');
    const ov = document.getElementById('orbOverlay');
    if (!btn) return { existe: false, overlayOn: ov?.classList.contains('on') };
    const cs = getComputedStyle(btn);
    const r = btn.getBoundingClientRect();
    return {
      existe: true,
      overlayOn: ov?.classList.contains('on'),
      display: cs.display, visibility: cs.visibility, opacity: cs.opacity,
      rect: { x: r.x, y: r.y, w: r.width, h: r.height },
      offsetParentNull: btn.offsetParent === null,
    };
  });
  console.log(JSON.stringify(info, null, 2));
  await page.screenshot({ path: 'scratchpad/debug-orbita-botao.png' });
  await browser.close();
})();
