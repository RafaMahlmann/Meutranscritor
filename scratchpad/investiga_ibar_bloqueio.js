const path = require('path');
const pw = require('playwright-core');
(async () => {
  const exe = path.join(process.env.USERPROFILE, 'AppData/Local/ms-playwright/chromium-1232/chrome-win64/chrome.exe');
  const browser = await pw.chromium.launch({ executablePath: exe });
  const context = await browser.newContext({ viewport: { width: 1200, height: 800 } });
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
    for (let i = 0; i < 6; i++) folders.push({ id: 'f_' + i, name: 'Pasta ' + i, color: null, parentId: null });
    saveFolders(); renderFolders();
    abrirFluxograma();
  });
  await page.waitForTimeout(600);

  const ibarRect = await page.evaluate(() => {
    const el = document.querySelector('.ibar-inner');
    const r = el.getBoundingClientRect();
    const cs = getComputedStyle(document.querySelector('.ibar'));
    return { rect: {left:r.left,top:r.top,right:r.right,bottom:r.bottom,width:r.width,height:r.height}, ibarZ: cs.zIndex, bodyClasse: document.body.className };
  });
  console.log('retangulo real da .ibar-inner (a barra):', JSON.stringify(ibarRect, null, 2));

  const wrapRect = await page.evaluate(() => {
    const r = document.getElementById('fcCanvasWrap').getBoundingClientRect();
    return {left:r.left,top:r.top,right:r.right,bottom:r.bottom};
  });
  console.log('retangulo do canvas do fluxograma:', JSON.stringify(wrapRect));

  const sobreposicao = ibarRect.rect.top < wrapRect.bottom;
  console.log('\nA BARRA SOBREPOE a parte de baixo do canvas do mapa?', sobreposicao,
    `(barra comeca em y=${ibarRect.rect.top}, canvas vai ate y=${wrapRect.bottom})`);

  // Testa arrastar num ponto ACIMA da barra (deveria funcionar)
  const pxOk = wrapRect.left + 200, pyOk = ibarRect.rect.top - 60;
  const antes1 = await page.evaluate(() => ({y:_fcY}));
  await page.mouse.move(pxOk, pyOk);
  await page.mouse.down();
  await page.mouse.move(pxOk, pyOk - 100, {steps:8});
  await page.waitForTimeout(150);
  const depois1 = await page.evaluate(() => ({y:_fcY, panAtivo:_fcPanAtivo}));
  await page.mouse.up();
  console.log(`\nArrasto ACIMA da barra (y=${pyOk}): antes=${JSON.stringify(antes1)} depois=${JSON.stringify(depois1)} -- moveu: ${antes1.y!==depois1.y}`);

  // Testa arrastar num ponto sobre a area da barra mas em vao vazio dela (nao no botao)
  const pxBar = ibarRect.rect.left + 20, pyBar = ibarRect.rect.top + ibarRect.rect.height/2;
  const alvoNaBarra = await page.evaluate(([x,y]) => {
    const el = document.elementFromPoint(x,y);
    return {tag:el.tagName, cls:el.className};
  }, [pxBar, pyBar]);
  console.log(`\nElemento num ponto dentro do retangulo da barra (x=${pxBar},y=${pyBar}):`, JSON.stringify(alvoNaBarra));

  await browser.close();
})();
