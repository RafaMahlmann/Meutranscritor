const path = require('path');
const pw = require('playwright-core');
(async () => {
  const exe = path.join(process.env.USERPROFILE, 'AppData/Local/ms-playwright/webkit-2336/Playwright.exe');
  const browser = await pw.webkit.launch({ executablePath: exe });
  const context = await browser.newContext({ viewport: { width: 1200, height: 800 } });
  await context.addInitScript(() => {
    localStorage.setItem('vox_mic_granted', '1');
    localStorage.setItem('vox_onboarded', '1');
    localStorage.setItem('vox_intro_seen', '1');
  });
  const page = await context.newPage();
  const erros = [];
  page.on('pageerror', e => erros.push('pageerror: ' + e.message));
  page.on('console', m => { if (m.type() === 'error') erros.push('console: ' + m.text()); });
  await page.goto('http://localhost:8010/index.html');
  await page.waitForTimeout(400);
  await page.evaluate(() => {
    folders.length = 0;
    for (let i = 0; i < 6; i++) folders.push({ id: 'f_' + i, name: 'Pasta ' + i, color: null, parentId: null });
    saveFolders(); renderFolders();
    abrirFluxograma();
  });
  await page.waitForTimeout(600);

  const barRect = await page.evaluate(() => document.querySelector('.ibar-inner').getBoundingClientRect());
  console.log('largura da barra (Fluxograma, WebKit):', barRect.width);

  const testaArrasto = async (nome, px, py) => {
    const antes = await page.evaluate(() => ({ x: _fcX, y: _fcY }));
    await page.mouse.move(px, py);
    await page.mouse.down();
    await page.mouse.move(px - 60, py - 60, { steps: 8 });
    await page.waitForTimeout(150);
    const meio = await page.evaluate(() => ({ x: _fcX, y: _fcY }));
    await page.mouse.up();
    console.log(`  ${nome}: antes=${JSON.stringify(antes)} meio=${JSON.stringify(meio)} moveu=${antes.x !== meio.x || antes.y !== meio.y}`);
  };
  await testaArrasto('meio inferior', 600, 760);
  await testaArrasto('canto inferior direito', 1150, 760);

  const btnClicavel = await page.evaluate(() => {
    const b = document.getElementById('btnRec');
    const r = b.getBoundingClientRect();
    const el = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2);
    return !!el.closest('#btnRec');
  });
  console.log('botao de gravar continua clicavel:', btnClicavel);

  console.log('erros:', erros.length ? JSON.stringify(erros) : '(nenhum)');
  await browser.close();
})().catch(e => { console.error('FALHOU:', e); process.exit(1); });
