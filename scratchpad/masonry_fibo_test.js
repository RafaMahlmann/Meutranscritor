const { chromium, webkit } = require('playwright-core');
const url = 'file:///C:/Users/xrafa/Programas/Meutranscritor/index.html';

const EXE = {
  chromium: 'C:\\Users\\xrafa\\AppData\\Local\\ms-playwright\\chromium-1232\\chrome-win64\\chrome.exe',
  webkit: 'C:\\Users\\xrafa\\AppData\\Local\\ms-playwright\\webkit-2336\\Playwright.exe',
};

async function run(engineName, engine, opts) {
  const browser = await engine.launch({ executablePath: EXE[engineName] });
  const context = await browser.newContext({ viewport: opts.viewport, hasTouch: opts.hasTouch, isMobile: opts.hasTouch });
  const page = await context.newPage();
  await page.route(/fonts\.(googleapis|gstatic)\.com/, r => r.abort());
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
    const textos = [
      'Leite, ovos, pão',
      'Testar deslocamento de coluna em terços áureos no modo masonry e ver se combina com o resto do design do Vox, talvez ajustando o gap também.',
      'Pauta: roadmap Q3',
      '2 xícaras de farinha, 1 xícara de açúcar, 3 ovos, fermento, manteiga, leite. Misturar tudo e assar por 40 minutos a 180 graus.',
      'vox2026',
      'Cliente pediu revisão do fluxo de onboarding, principalmente a etapa de permissões do microfone que está confusa pra usuários novos.',
      'Sapiens',
      'Oi time, segue resumo da sprint: fechamos 8 tarefas, 2 ficaram pra próxima.',
      'O silêncio também é resposta.',
      'Dia 1: chegada e check-in. Dia 2: passeio pela cidade velha, museu à tarde. Dia 3: praia. Dia 4: compras e retorno.',
    ];
    textos.forEach((txt, i) => addCard(txt, null, 0, 'texto', 'whisper', false, null, null, [], 'Card ' + (i+1), 'livre', false, 'f1'));
    renderFolders();
    setViewMode('masonry');
  });
  await page.waitForTimeout(600);

  const dados = await page.evaluate(() => {
    const cl = document.getElementById('cardsList');
    const cards = [...cl.querySelectorAll(':scope > .card')];
    return {
      classes: cl.className,
      clHeight: Math.round(cl.getBoundingClientRect().height),
      cards: cards.map(c => ({
        left: c.style.left, top: c.style.top, width: c.style.width,
        maxHeight: c.style.maxHeight, overflow: c.style.overflow,
        renderedH: Math.round(c.getBoundingClientRect().height),
      })),
    };
  });
  console.log(`=== ${engineName} ${opts.viewport.width}x${opts.viewport.height} touch=${opts.hasTouch} ===`);
  console.log(JSON.stringify(dados, null, 2));
  console.log('ERROS:', errors.length ? JSON.stringify(errors) : 'nenhum');
  await page.screenshot({ path: `scratchpad/masonry_fibo_${engineName}_${opts.hasTouch ? 'touch' : 'mouse'}.png`, fullPage: true });
  await browser.close();
}

(async () => {
  await run('chromium', chromium, { viewport: { width: 1280, height: 900 }, hasTouch: false });
  await run('chromium', chromium, { viewport: { width: 390, height: 844 }, hasTouch: true });
  await run('webkit', webkit, { viewport: { width: 1280, height: 900 }, hasTouch: false });
  await run('webkit', webkit, { viewport: { width: 390, height: 844 }, hasTouch: true });
})();
