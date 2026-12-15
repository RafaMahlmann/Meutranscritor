const { webkit } = require('playwright-core');
const url = 'file:///C:/Users/xrafa/Programas/Meutranscritor/index.html';
const EXE = 'C:\\Users\\xrafa\\AppData\\Local\\ms-playwright\\webkit-2336\\Playwright.exe';

async function run(label, viewport) {
  const browser = await webkit.launch({ executablePath: EXE });
  const context = await browser.newContext({ viewport, hasTouch: true, isMobile: true });
  const page = await context.newPage();
  const errors = [];
  page.on('pageerror', e => errors.push('pageerror: ' + e.message));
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
    const longo = Array(14).fill('linha de texto de exemplo pra simular uma transcrição real').join('\n');
    addCard(longo, null, 0, 'texto', 'whisper', false, null, null, [], 'Card Longo', 'livre', false, 'f1');
    renderFolders();
    setViewMode('masonry');
  });
  await page.waitForTimeout(500);

  const card = await page.evaluate(() => {
    const c = document.querySelector('#cardsList .card');
    return c ? { id: c.id, rect: c.getBoundingClientRect() } : null;
  });
  if (!card) { console.log(label, 'sem card'); await browser.close(); return; }

  // Simula o clique real que o handler delegado espera (.cb dentro do card em modo preview)
  await page.evaluate((id) => {
    const card = document.getElementById(id);
    const cb = card.querySelector('.cb');
    _flAcoplarCamada(document.body);
    _flAbrirCard(id, card);
  }, card.id);
  await page.waitForTimeout(500);

  const win = await page.evaluate((id) => {
    const w = document.getElementById('floatwin-' + id);
    if (!w) return null;
    const r = w.getBoundingClientRect();
    return {
      left: Math.round(r.left), top: Math.round(r.top), width: Math.round(r.width), height: Math.round(r.height),
      bottom: Math.round(r.bottom), right: Math.round(r.right),
      styleLeft: w.style.left, styleTop: w.style.top, styleW: w.style.width, styleH: w.style.height,
    };
  }, card.id);
  console.log(`=== ${label} (viewport ${viewport.width}x${viewport.height}) ===`);
  console.log(JSON.stringify({ win, viewport, overflowBottom: win ? win.bottom - viewport.height : null, overflowRight: win ? win.right - viewport.width : null }, null, 2));
  console.log('ERROS:', errors.length ? JSON.stringify(errors) : 'nenhum');
  await page.screenshot({ path: `scratchpad/float_overflow_${label}.png` });
  await browser.close();
}

(async () => {
  await run('iphone', { width: 390, height: 844 });
  await run('ipad_retrato', { width: 768, height: 1024 });
})();
