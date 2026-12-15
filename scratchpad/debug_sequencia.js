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
  await page.evaluate(() => abrirFluxograma());
  await page.waitForTimeout(400);
  const btnFx = await page.$('.fc-new-card-btn');
  await btnFx.click();
  await page.waitForTimeout(400);
  const noPasta1 = await page.evaluate(() => {
    const no = document.querySelector('.fc-node[data-fc-id="f_1"]');
    const r = no.getBoundingClientRect();
    return { x: r.left + r.width / 2, y: r.top + r.height / 2 };
  });
  const handle = await page.$('.float-window .drag-handle');
  const hb = await handle.boundingBox();
  await page.mouse.move(hb.x + hb.width / 2, hb.y + hb.height / 2);
  await page.mouse.down();
  await page.mouse.move(noPasta1.x, noPasta1.y, { steps: 12 });
  await page.mouse.up();
  await page.waitForTimeout(400);
  const floatBtn = await page.$('.fc-float-toggle-btn');
  await floatBtn.click(); await page.waitForTimeout(200);
  await floatBtn.click(); await page.waitForTimeout(200);
  const fitBtn = await page.$('.fc-fit-btn');
  await fitBtn.click(); await page.waitForTimeout(200);
  const closeBtn = await page.$('.fc-close-btn');
  await closeBtn.click(); await page.waitForTimeout(300);

  console.log('depois de fechar Fluxograma:', await page.evaluate(() => ({
    fcOn: document.getElementById('fcOverlay')?.classList.contains('on'),
    fcOverlayExiste: !!document.getElementById('fcOverlay'),
  })));

  await page.evaluate(() => abrirOrbital());
  await page.waitForTimeout(500);
  const info = await page.evaluate(() => {
    const btn = document.querySelector('.fc-new-card-btn');
    const todos = document.querySelectorAll('.fc-new-card-btn');
    const ov = document.getElementById('orbOverlay');
    const fc = document.getElementById('fcOverlay');
    if (!btn) return { existe: false };
    const cs = getComputedStyle(btn);
    const r = btn.getBoundingClientRect();
    return {
      quantosBotoes: todos.length,
      overlayOrbOn: ov?.classList.contains('on'),
      fcOverlayAindaExiste: !!fc, fcOverlayOn: fc?.classList.contains('on'),
      display: cs.display, visibility: cs.visibility, opacity: cs.opacity,
      rect: { x: r.x, y: r.y, w: r.width, h: r.height },
      pointerEvents: cs.pointerEvents,
    };
  });
  console.log(JSON.stringify(info, null, 2));
  await page.screenshot({ path: 'scratchpad/debug-sequencia.png' });
  await browser.close();
})();
