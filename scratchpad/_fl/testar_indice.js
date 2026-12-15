const path = require('path');
const pw = require('playwright-core');
const EXE = path.join(process.env.USERPROFILE, 'AppData/Local/ms-playwright/chromium-1232/chrome-win64/chrome.exe');
const RAIZ = path.join(__dirname, '..');
const f = n => 'file:///' + path.join(RAIZ, n).replace(/\\/g, '/');
(async () => {
  const b = await pw.chromium.launch({ executablePath: EXE });
  // índice
  let ctx = await b.newContext({ viewport: { width: 1200, height: 900 } });
  let page = await ctx.newPage();
  const err = [];
  page.on('pageerror', e => err.push(e.message));
  page.on('console', m => { if (m.type() === 'error') err.push(m.text()) });
  await page.goto(f('PROPOSTAS_FLUTUANTE.html'));
  await page.waitForTimeout(800);
  await page.screenshot({ path: path.join(RAIZ, 'fl-shots', 'indice_claro.png'), fullPage: true });
  await page.click('#bEscuro'); await page.waitForTimeout(500);
  await page.screenshot({ path: path.join(RAIZ, 'fl-shots', 'indice_escuro.png'), fullPage: true });
  console.log('índice — links quebrados:', await page.evaluate(async () => {
    const ruins = [];
    for (const a of document.querySelectorAll('a[href]')) {
      const r = await fetch(a.href).then(r => r.ok).catch(() => false);
      if (!r) ruins.push(a.getAttribute('href'));
    }
    for (const im of document.querySelectorAll('img')) if (!im.naturalWidth) ruins.push('img ' + im.getAttribute('src'));
    return ruins;
  }));
  console.log('índice — erros:', err.length ? err : 'nenhum');
  await ctx.close();

  // raio-x da proposta 1, nos dois modos
  ctx = await b.newContext({ viewport: { width: 1320, height: 860 } });
  page = await ctx.newPage();
  await page.goto(f('proposta_fl_1_vidro_furado.html'));
  await page.waitForTimeout(2400);
  await page.click('#bRaiox'); await page.waitForTimeout(600);
  await page.screenshot({ path: path.join(RAIZ, 'fl-shots', 'raiox_proposta.png') });
  await page.click('#bHoje'); await page.waitForTimeout(700);
  await page.screenshot({ path: path.join(RAIZ, 'fl-shots', 'raiox_hoje.png') });
  const cores = await page.evaluate(() => {
    const cv = document.getElementById('raioxC'), g = cv.getContext('2d');
    const d = g.getImageData(0, 0, cv.width, cv.height).data;
    let verm = 0, verde = 0, azul = 0;
    for (let i = 0; i < d.length; i += 4) {
      if (d[i + 3] < 20) continue;
      if (d[i] > 180 && d[i + 1] < 120) verm++;
      else if (d[i + 1] > 150 && d[i] < 140) verde++;
      else if (d[i + 2] > 180 && d[i] < 140) azul++;
    }
    return { verm, verde, azul };
  });
  console.log('raio-x no modo "como é hoje" (pixels pintados):', JSON.stringify(cores));
  await b.close();
})().catch(e => { console.error('FALHOU:', e); process.exit(1) });
