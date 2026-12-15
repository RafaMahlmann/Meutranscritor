const { webkit } = require('playwright-core');
const url = 'file:///C:/Users/xrafa/Programas/Meutranscritor/index.html';

(async () => {
  const browser = await webkit.launch();
  const context = await browser.newContext({ viewport: { width: 1280, height: 900 }, hasTouch: false });
  const page = await context.newPage();
  const errors = [];
  page.on('pageerror', e => errors.push('pageerror: ' + e.message));
  await page.goto(url, { waitUntil: 'domcontentloaded', timeout: 15000 });
  await page.waitForTimeout(400);

  await page.evaluate(() => {
    document.getElementById('micOverlay')?.remove();
    if (typeof closeIntroVideo === 'function') closeIntroVideo();
    document.getElementById('vintroOverlay')?.remove();
    folders.length = 0;
    folders.push({ id: 'f1', name: 'T', color: '#4fd6a0', parentId: null });
    saveFolders();
    // alturas bem diferentes de propósito, pra provar que não alinha em linha
    for (let i = 1; i <= 9; i++) {
      const linhas = i % 3 === 0 ? 12 : i % 2 === 0 ? 2 : 6;
      addCard(Array(linhas).fill('linha de texto').join('\n'), null, 0, 'texto', 'whisper', false, null, null, [], 'Card ' + i, 'livre', false, 'f1');
    }
    renderFolders();
    setViewMode('masonry');
  });
  await page.waitForTimeout(500); // dá tempo pro ResizeObserver + primeiro layout rodarem

  const antes = await page.evaluate(() => {
    const cl = document.getElementById('cardsList');
    const cards = [...cl.querySelectorAll(':scope > .card')];
    const tops = cards.map(c => Math.round(parseFloat(c.style.top)));
    const lefts = [...new Set(cards.map(c => Math.round(parseFloat(c.style.left))))].sort((a, b) => a - b);
    return {
      display: getComputedStyle(cl).position,
      clHeight: Math.round(cl.getBoundingClientRect().height),
      colunas: lefts.length,
      todosOsTopsIguais: new Set(tops).size === 1, // se true, ainda tá alinhando em linha (bug)
      tops,
    };
  });
  console.log('=== Depois de renderizar (alturas variadas) ===');
  console.log(JSON.stringify(antes, null, 2));

  // resize deveria disparar reflow
  await page.setViewportSize({ width: 800, height: 900 });
  await page.waitForTimeout(300);
  const depoisResize = await page.evaluate(() => {
    const cl = document.getElementById('cardsList');
    const cards = [...cl.querySelectorAll(':scope > .card')];
    const lefts = [...new Set(cards.map(c => Math.round(parseFloat(c.style.left))))].sort((a, b) => a - b);
    return { colunas: lefts.length, clWidth: Math.round(cl.getBoundingClientRect().width) };
  });
  console.log('=== Depois de redimensionar pra 800px ===');
  console.log(JSON.stringify(depoisResize, null, 2));

  // adicionar um card novo deveria disparar reflow (MutationObserver)
  await page.evaluate(() => {
    addCard('card novo adicionado depois', null, 0, 'texto', 'whisper', false, null, null, [], 'Card Novo', 'livre', false, 'f1');
  });
  await page.waitForTimeout(300);
  const depoisAdd = await page.evaluate(() => {
    const cl = document.getElementById('cardsList');
    const novo = [...cl.querySelectorAll(':scope > .card')].find(c => c.dataset.sessionName === 'Card Novo');
    return { novoTemPosicao: !!novo && novo.style.left !== '' && novo.style.top !== '' };
  });
  console.log('=== Depois de adicionar um card novo ===');
  console.log(JSON.stringify(depoisAdd, null, 2));

  // expandir o cabeçalho de um card deveria mudar a altura dele e disparar reflow
  const antesExpandir = await page.evaluate(() => {
    const cl = document.getElementById('cardsList');
    const c3 = [...cl.querySelectorAll(':scope > .card')].find(c => c.dataset.sessionName === 'Card 3');
    return { top: c3.style.top, id: c3.id };
  });
  await page.locator(`#${antesExpandir.id} .ch-mode-badge`).first().click();
  await page.waitForTimeout(400);
  const depoisExpandir = await page.evaluate(() => {
    const cl = document.getElementById('cardsList');
    return { clHeight: Math.round(cl.getBoundingClientRect().height) };
  });
  console.log('=== Depois de expandir o cabeçalho de um card ===');
  console.log(JSON.stringify({ antes: antes.clHeight, depois: depoisExpandir.clHeight, mudou: depoisExpandir.clHeight !== antes.clHeight }, null, 2));

  // voltar pra Lista deveria limpar os estilos inline (desativar)
  await page.evaluate(() => setViewMode('list'));
  await page.waitForTimeout(200);
  const depoisLista = await page.evaluate(() => {
    const cl = document.getElementById('cardsList');
    const c1 = [...cl.querySelectorAll(':scope > .card')][0];
    return { cardLeft: c1.style.left, cardPosition: getComputedStyle(c1).position, clHeightInline: cl.style.height };
  });
  console.log('=== Depois de voltar pra Lista (deveria limpar tudo) ===');
  console.log(JSON.stringify(depoisLista, null, 2));

  console.log('ERROS:', errors.length ? JSON.stringify(errors) : 'nenhum');
  await page.screenshot({ path: 'scratchpad/masonry_real.png', fullPage: true });
  await browser.close();
})();
