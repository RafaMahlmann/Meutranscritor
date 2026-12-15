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
    addCard('Card 1', null, 0, 'texto', 'whisper', false, null, null, [], 'Card 1', 'livre', false, 'f1');
    addCard('Card 2', null, 0, 'texto', 'whisper', false, null, null, [], 'Card 2', 'livre', false, 'f1');
    renderFolders();
    setViewMode('masonry');
    // Simula posição salva ANTIGA e enorme (ex.: aberta grande no desktop antes)
    const ids = [...document.querySelectorAll('#cardsList .card')].map(c => c.id);
    localStorage.setItem('vox_float_cards', JSON.stringify({ '': { [ids[0]]: { x: 40, y: 40, w: 900, h: 1400 } } }));
    window.__ids = ids;
  });
  await page.waitForTimeout(300);

  // Teste 1: reabre card com posição salva enorme — deve caber na tela
  await page.evaluate(() => {
    const id = window.__ids[0];
    const card = document.getElementById(id);
    _flAcoplarCamada(document.body);
    _flAbrirCard(id, card);
  });
  await page.waitForTimeout(400); // espera a animação FLIP assentar antes de medir
  const teste1 = await page.evaluate(() => {
    const id = window.__ids[0];
    const win = document.getElementById('floatwin-' + id);
    const r = win.getBoundingClientRect();
    return { width: Math.round(r.width), height: Math.round(r.height), bottom: Math.round(r.bottom), right: Math.round(r.right) };
  });

  // Teste 2: abre um SEGUNDO card sem fechar o primeiro — no toque, só deve sobrar 1 aberto
  await page.evaluate(() => {
    const id2 = window.__ids[1];
    const card2 = document.getElementById(id2);
    _flAbrirCard(id2, card2);
  });
  await page.waitForTimeout(400); // espera a janela antiga terminar de sumir (setTimeout 180ms em _flFecharJanela)
  const teste2 = await page.evaluate(() => {
    return { abertas: _flAbertas.map(j => j.id), totalJanelasNoDOM: document.querySelectorAll('.float-window').length };
  });

  console.log(`=== ${label} (${viewport.width}x${viewport.height}) ===`);
  console.log('Teste 1 (posição salva enorme, deve caber):', JSON.stringify(teste1), '| overflowBottom:', teste1.bottom - viewport.height, '| overflowRight:', teste1.right - viewport.width);
  console.log('Teste 2 (segunda janela no toque, deve fechar a 1a):', JSON.stringify(teste2));
  console.log('ERROS:', errors.length ? JSON.stringify(errors) : 'nenhum');
  await page.screenshot({ path: `scratchpad/float_fix_${label}.png` });
  await browser.close();
}

(async () => {
  await run('iphone', { width: 390, height: 844 });
  await run('ipad_retrato', { width: 768, height: 1024 });
})();
