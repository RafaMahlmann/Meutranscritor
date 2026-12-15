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

  const testaArrasto = async (nome, px, py) => {
    const antes = await page.evaluate(() => ({ x: _fcX, y: _fcY }));
    await page.mouse.move(px, py);
    await page.mouse.down();
    await page.mouse.move(px - 60, py - 60, { steps: 8 });
    await page.waitForTimeout(150);
    const meio = await page.evaluate(() => ({ x: _fcX, y: _fcY, panAtivo: _fcPanAtivo }));
    await page.mouse.up();
    await page.waitForTimeout(80);
    const alvo = await page.evaluate(([x, y]) => {
      const el = document.elementFromPoint(x, y);
      return el ? el.tagName + '.' + (el.className || '') : null;
    }, [px, py]);
    console.log(`  ${nome} (${px},${py}) alvo=${alvo}: antes=${JSON.stringify(antes)} meio=${JSON.stringify(meio)} moveu=${antes.x !== meio.x || antes.y !== meio.y}`);
  };

  console.log('== pontos no canvas do Fluxograma, varios lugares ==');
  await testaArrasto('canto inferior DIREITO (onde a barra pequena fica agora)', 1150, 760);
  await testaArrasto('canto inferior ESQUERDO', 60, 760);
  await testaArrasto('meio inferior', 600, 760);
  await testaArrasto('centro do canvas', 600, 400);
  await testaArrasto('logo ACIMA da barra pequena', 1050, 690);

  console.log('\n== a barra pequena continua clicavel de verdade (botao de gravar)? ==');
  const btnRect = await page.evaluate(() => {
    const b = document.getElementById('btnRec');
    const r = b.getBoundingClientRect();
    return { x: r.left + r.width / 2, y: r.top + r.height / 2 };
  });
  const alvoBtn = await page.evaluate(([x, y]) => document.elementFromPoint(x, y)?.id, [btnRect.x, btnRect.y]);
  console.log('  elemento no centro do #btnRec:', alvoBtn, '(esperado: btnRec)');

  console.log('\nerros:', erros.length ? JSON.stringify(erros) : '(nenhum)');
  await page.screenshot({ path: 'scratchpad/pan_ok_fluxograma.png' });
  await browser.close();
})().catch(e => { console.error('FALHOU:', e); process.exit(1); });
