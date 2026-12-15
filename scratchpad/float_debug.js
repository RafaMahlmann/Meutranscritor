const { webkit } = require('playwright-core');
const url = 'file:///C:/Users/xrafa/Programas/Meutranscritor/index.html';
const EXE = 'C:\\Users\\xrafa\\AppData\\Local\\ms-playwright\\webkit-2336\\Playwright.exe';

(async () => {
  const browser = await webkit.launch({ executablePath: EXE });
  const context = await browser.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true });
  const page = await context.newPage();
  await page.goto(url, { waitUntil: 'commit', timeout: 15000 });
  await page.waitForFunction(() => typeof addCard === 'function', { timeout: 15000 });
  await page.waitForTimeout(400);
  await page.evaluate(() => {
    document.getElementById('micOverlay')?.remove();
    if (typeof closeIntroVideo === 'function') closeIntroVideo();
    document.getElementById('vintroOverlay')?.remove();
    folders.length = 0;
    folders.push({ id: 'f1', name: 'T', color: '#4fd6a0', parentId: null });
    saveFolders();
    addCard('Card 1', null, 0, 'texto', 'whisper', false, null, null, [], 'Card 1', 'livre', false, 'f1');
    renderFolders();
    setViewMode('masonry');
    const ids = [...document.querySelectorAll('#cardsList .card')].map(c => c.id);
    localStorage.setItem('vox_float_cards', JSON.stringify({ '': { [ids[0]]: { x: 40, y: 40, w: 900, h: 1400 } } }));
    window.__ids = ids;
  });
  const r = await page.evaluate(() => {
    const id = window.__ids[0];
    const card = document.getElementById(id);
    _flAcoplarCamada(document.body);
    _flAbrirCard(id, card);
    const win = document.getElementById('floatwin-' + id);
    return { tam: _flTamanhoPadrao(), FL_MIN_W_type: typeof FL_MIN_W, FL_MIN_W, FL_MIN_H, styleW: win.style.width, styleH: win.style.height, flS: _flS };
  });
  console.log(JSON.stringify(r, null, 2));
  await browser.close();
})();
