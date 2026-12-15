const { webkit } = require('playwright-core');
const url = 'file:///C:/Users/xrafa/Programas/Meutranscritor/index.html';

async function run(viewport, hasTouch, label) {
  const browser = await webkit.launch();
  const context = await browser.newContext({ viewport, hasTouch, isMobile: hasTouch });
  const page = await context.newPage();
  await page.goto(url, { waitUntil: 'domcontentloaded', timeout: 15000 });
  await page.waitForTimeout(400);
  await page.evaluate(() => {
    document.getElementById('micOverlay')?.remove();
    if (typeof closeIntroVideo === 'function') closeIntroVideo();
    document.getElementById('vintroOverlay')?.remove();
    folders.length = 0;
    folders.push({ id: 'f1', name: 'Testes', color: '#4fd6a0', parentId: null });
    saveFolders();
    for (let i = 1; i <= 10; i++) {
      addCard('Card número ' + i + ' — texto de teste pra ver quantas colunas cabem nessa largura de tela, comparando com o print do Keep que o Rafa mandou.', null, 0, 'texto', 'whisper', false, null, null, [], 'Card ' + i, 'livre', false, 'f1');
    }
    renderFolders();
    setViewMode('list'); // é o que ele testou — Lista precisa virar grade também
  });
  await page.waitForTimeout(300);

  const r = await page.evaluate(() => {
    const cl = document.getElementById('cardsList');
    const cards = [...document.querySelectorAll('#cardsList .card')];
    const lefts = [...new Set(cards.map(c => Math.round(c.getBoundingClientRect().left)))];
    return {
      display: getComputedStyle(cl).display,
      gridTemplateColumns: getComputedStyle(cl).gridTemplateColumns,
      colunas_distintas_por_left: lefts.length,
      classes: cl.className,
    };
  });
  await page.screenshot({ path: `scratchpad/masonry_${label}.png`, fullPage: false });
  await context.close();
  await browser.close();
  return r;
}

(async () => {
  const casos = [
    [{ width: 1280, height: 900 }, false, 'windows'],
    [{ width: 1024, height: 1366 }, true, 'ipad_paisagem'],
    [{ width: 768, height: 1024 }, true, 'ipad_retrato'],
    [{ width: 390, height: 844 }, true, 'iphone'],
  ];
  for (const [vp, touch, label] of casos) {
    const r = await run(vp, touch, label);
    console.log(`=== ${label} (${vp.width}x${vp.height}) ===`);
    console.log(JSON.stringify(r, null, 2));
  }
})();
