// Mede a cor QUE FOI PINTADA, lendo o pixel do screenshot — nao o
// getComputedStyle, que devolve as camadas por composicao e nao o resultado.
const path = require('path');
const fs = require('fs');
const pw = require('playwright-core');

function lum(c) { const s = c.map(v => { v /= 255; return v <= .03928 ? v / 12.92 : Math.pow((v + .055) / 1.055, 2.4) }); return .2126 * s[0] + .7152 * s[1] + .0722 * s[2] }
function razao(a, b) { const l1 = lum(a), l2 = lum(b); return (Math.max(l1, l2) + .05) / (Math.min(l1, l2) + .05) }

async function amostra(page, sel, dx, dy) {
  // desenha o elemento num canvas via screenshot recortado e le o pixel central
  const box = await page.locator(sel).first().boundingBox();
  if (!box) return null;
  const x = Math.round(box.x + box.width * dx), y = Math.round(box.y + box.height * dy);
  const buf = await page.screenshot({ clip: { x, y, width: 1, height: 1 } });
  // PNG 1x1: decodifica via o proprio navegador
  const b64 = buf.toString('base64');
  return await page.evaluate(async d => {
    const img = new Image();
    await new Promise(r => { img.onload = r; img.src = 'data:image/png;base64,' + d });
    const c = document.createElement('canvas'); c.width = c.height = 1;
    const g = c.getContext('2d'); g.drawImage(img, 0, 0);
    const p = g.getImageData(0, 0, 1, 1).data;
    return [p[0], p[1], p[2]];
  }, b64);
}

async function roda(tema, skin) {
  const chr = path.join(process.env.USERPROFILE, 'AppData/Local/ms-playwright/chromium-1232/chrome-win64/chrome.exe');
  const browser = await pw.chromium.launch({ executablePath: chr });
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 800 }, deviceScaleFactor: 1 });
  await ctx.addInitScript(() => {
    localStorage.setItem('vox_mic_granted', '1');
    localStorage.setItem('vox_onboarded', '1');
    localStorage.setItem('vox_intro_seen', '1');
  });
  const page = await ctx.newPage();
  await page.goto('http://localhost:8010/index.html');
  await page.waitForTimeout(400);
  await page.evaluate(async ({ tema, skin }) => {
    document.documentElement.setAttribute('data-theme', tema);
    if (skin) document.documentElement.setAttribute('data-skin', skin); else document.documentElement.removeAttribute('data-skin');
    abrirCalendario();
    await new Promise(r => setTimeout(r, 600));
  }, { tema, skin });
  await page.waitForTimeout(300);

  // 1) pastilha CHEIA: pixel bem no meio-esquerda dela (fora do numero)
  const cheia = await amostra(page, '.cal-cel.hoje .cal-dnum span', 0.12, 0.5);
  const celula = await amostra(page, '.cal-cel:not(.hoje):not(.fds):not(.fora)', 0.5, 0.9);
  // 2) o ANEL: vai pro mes anterior e le a borda esquerda do circulo
  await page.evaluate(async () => { _calAndar(-1); await new Promise(r => setTimeout(r, 350)) });
  const temFora = await page.evaluate(() => !!document.querySelector('.cal-cel.hoje.fora'));
  let anel = null, celFora = null;
  if (temFora) {
    const box = await page.locator('.cal-cel.hoje.fora .cal-dnum span').first().boundingBox();
    // caminha 1px por vez a partir da esquerda ate achar o pixel mais saturado do anel
    const y = Math.round(box.y + box.height / 2);
    let melhor = null, melhorD = -1;
    for (let i = 0; i < 4; i++) {
      const x = Math.round(box.x) + i;
      const buf = await page.screenshot({ clip: { x, y, width: 1, height: 1 } });
      const p = await page.evaluate(async d => {
        const img = new Image();
        await new Promise(r => { img.onload = r; img.src = 'data:image/png;base64,' + d });
        const c = document.createElement('canvas'); c.width = c.height = 1;
        const g = c.getContext('2d'); g.drawImage(img, 0, 0);
        const q = g.getImageData(0, 0, 1, 1).data; return [q[0], q[1], q[2]];
      }, buf.toString('base64'));
      const d = Math.max(...p) - Math.min(...p);   // saturacao bruta
      if (d > melhorD) { melhorD = d; melhor = p }
    }
    anel = melhor;
    celFora = await amostra(page, '.cal-cel.fora:not(.hoje)', 0.5, 0.9);
  }
  const nome = `${tema} · skin ${skin || 'padrao'}`;
  const txt = tema === 'dark' ? [19, 19, 21] : [255, 255, 255];
  console.log(`\n--- ${nome} (pixels de verdade, do screenshot) ---`);
  console.log('  pastilha cheia pintada  : rgb(' + cheia.join(',') + ') | celula rgb(' + celula.join(',') + ')');
  const rN = razao(txt, cheia), rC = razao(cheia, celula);
  console.log('    numero dentro:', rN.toFixed(2) + ':1', rN >= 4.5 ? 'OK' : '*** REPROVA ***',
    '| pastilha vs celula:', rC.toFixed(2) + ':1', rC >= 3 ? 'OK' : '*** REPROVA ***');
  if (anel) {
    const rA = razao(anel, celFora);
    console.log('  anel pintado            : rgb(' + anel.join(',') + ') | dia-de-fora rgb(' + celFora.join(',') + ')');
    console.log('    anel vs dia-de-fora:', rA.toFixed(2) + ':1', rA >= 3 ? 'OK' : '*** REPROVA ***');
  } else console.log('  (hoje nao cai no mes anterior nesta data)');
  await browser.close();
}

(async () => {
  for (const tema of ['light', 'dark'])
    for (const skin of [null, 'amber', 'indigo', 'teal'])
      await roda(tema, skin);
})().catch(e => { console.error('FALHOU:', e); process.exit(1); });
