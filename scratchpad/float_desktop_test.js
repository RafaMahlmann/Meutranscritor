const { chromium } = require('playwright-core');
const url = 'file:///C:/Users/xrafa/Programas/Meutranscritor/index.html';
const EXE = 'C:\\Users\\xrafa\\AppData\\Local\\ms-playwright\\chromium-1232\\chrome-win64\\chrome.exe';

(async () => {
  const browser = await chromium.launch({ executablePath: EXE });
  const context = await browser.newContext({ viewport: { width: 1280, height: 900 }, hasTouch: false });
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
    addCard('Card 2', null, 0, 'texto', 'whisper', false, null, null, [], 'Card 2', 'livre', false, 'f1');
    renderFolders();
    setViewMode('masonry');
  });
  await page.waitForTimeout(300);
  const r = await page.evaluate(() => {
    const ids = [...document.querySelectorAll('#cardsList .card')].map(c => c.id);
    const c1 = document.getElementById(ids[0]);
    _flAcoplarCamada(document.body);
    _flAbrirCard(ids[0], c1);
    const c2 = document.getElementById(ids[1]);
    _flAbrirCard(ids[1], c2);
    return { abertas: _flAbertas.map(j => j.id) };
  });
  console.log('Desktop (mouse) — as duas devem continuar abertas:', JSON.stringify(r));
  await browser.close();
})();
