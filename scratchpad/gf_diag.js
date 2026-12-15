// Diagnóstico visual: pasta vs card, tema claro e escuro + frames da varredura.
const path = require('path');
const pw = require('playwright-core');
const chromiumExe = path.join(process.env.USERPROFILE, 'AppData/Local/ms-playwright/chromium-1232/chrome-win64/chrome.exe');
const OUT = process.argv[2] || 'antes';

(async () => {
  const browser = await pw.chromium.launch({ executablePath: chromiumExe });
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 860 }, deviceScaleFactor: 2 });
  await ctx.addInitScript(() => {
    localStorage.setItem('vox_mic_granted', '1');
    localStorage.setItem('vox_onboarded', '1');
    localStorage.setItem('vox_intro_seen', '1');
  });
  const page = await ctx.newPage();
  const erros = [];
  page.on('pageerror', e => erros.push('pageerror: ' + e.message));
  page.on('console', m => { if (m.type() === 'error') erros.push('console: ' + m.text()); });
  await page.goto('http://localhost:8010/index.html');
  await page.waitForTimeout(700);

  // 4 pastas com cor + contorno permanente, uma pasta ativa
  await page.evaluate(() => {
    folders.length = 0;
    const cores = ['#10b981', '#3b82f6', '#f97316', '#06b6d4'];
    const nomes = ['Verde aberta', 'Azul contorno', 'Laranja contorno', 'Ciano contorno'];
    cores.forEach((c, k) => folders.push({ id: 'f' + k, name: nomes[k], color: c, parentId: null, contorno: k > 0 }));
    saveFolders(); renderFolders(); selectFolder('f0');
  });
  await page.waitForTimeout(500);

  const medePasta = () => page.evaluate(() => {
    const out = [];
    document.querySelectorAll('#folderListInner .folder-item').forEach(el => {
      const r = el.getBoundingClientRect();
      out.push({
        fid: el.dataset.fid, ativa: el.classList.contains('active'),
        w: Math.round(r.width), h: Math.round(r.height),
        bg: el.style.background || getComputedStyle(el).backgroundImage
      });
    });
    const pl = document.getElementById('folderPlaqueta');
    out.push({ plaqueta: getComputedStyle(pl).backgroundImage, cls: pl.className });
    return out;
  });

  for (const tema of ['light', 'dark']) {
    await page.evaluate(t => { document.documentElement.setAttribute('data-theme', t); if (typeof renderFolders === 'function') renderFolders(); if (typeof _folderAtualizaPlaqueta === 'function') _folderAtualizaPlaqueta(true); }, tema);
    await page.waitForTimeout(500);
    console.log('\n=== TEMA ' + tema + ' ===');
    console.log(JSON.stringify(await medePasta(), null, 1));
    // paleta calculada
    const paleta = await page.evaluate(() => {
      const r = [];
      for (let i = 0; i < 8; i++) {
        const L = _folderLuz(i);
        r.push({ i, ca: L.ca, a: L.a, b: L.b, corpo: _folderCorpo(i), grad: _folderDegrade(i) });
      }
      return r;
    });
    console.table(paleta);
    await page.locator('#folderList').screenshot({ path: `scratchpad/gf-${OUT}-lista-${tema}.png` });
  }

  // volta pro claro e mede a varredura quadro a quadro numa linha fechada
  await page.evaluate(() => { document.documentElement.setAttribute('data-theme', 'light'); renderFolders(); _folderAtualizaPlaqueta(true); });
  await page.waitForTimeout(400);

  const frames = await page.evaluate(async () => {
    const elm = document.querySelector('.folder-item[data-fid="f1"]');
    const btn = elm.querySelector('.folder-dot-btn');
    const r = btn.getBoundingClientRect();
    const opts = { bubbles: true, clientX: r.left + r.width / 2, clientY: r.top + r.height / 2, button: 0, pointerId: 1, pointerType: 'mouse' };
    btn.dispatchEvent(new PointerEvent('pointerdown', opts));
    btn.dispatchEvent(new PointerEvent('pointerup', opts));
    const amostras = [];
    const t0 = performance.now();
    return await new Promise(res => {
      const tick = () => {
        const j = document.querySelector('.folder-item[data-fid="f1"] .folder-fx-jan');
        const ti = document.querySelector('.folder-item[data-fid="f1"] .folder-fx-tinta');
        const p = document.querySelector('.folder-item[data-fid="f1"] .folder-fx-pluma');
        const num = el => el ? +(getComputedStyle(el).transform.match(/matrix\(1, 0, 0, 1, (-?[\d.]+)/) || [0, 0])[1] : null;
        const jx = num(j), tx = num(ti);
        amostras.push({
          ms: Math.round(performance.now() - t0),
          jan: jx, tinta: tx,
          frenteTela: j && ti !== null ? Math.round((jx + j.getBoundingClientRect().width) * 10) / 10 : null,
          tintaTela: jx !== null && tx !== null ? Math.round((jx + tx) * 10) / 10 : null,
          plumaOp: p ? +getComputedStyle(p).opacity : null
        });
        if (performance.now() - t0 < 620) requestAnimationFrame(tick); else res(amostras);
      };
      requestAnimationFrame(tick);
    });
  });
  console.log('\n=== FRAMES DA VARREDURA (linha fechada, tema claro) ===');
  const D = frames.length ? -frames[0].jan : 1;
  frames.filter((_, k) => k % 3 === 0).forEach(f => console.log(
    String(f.ms).padStart(4) + 'ms  progresso=' + (D ? ((1 + f.jan / D) * 100).toFixed(1) : '?').padStart(5) + '%' +
    '  frenteNaTela=' + String(f.frenteTela).padStart(6) + 'px' +
    '  tintaParadaEm=' + String(f.tintaTela).padStart(5) + 'px' +
    '  plumaOp=' + f.plumaOp));

  // screenshots no meio da varredura
  await page.waitForTimeout(900);
  for (const tema of ['light', 'dark']) {
    await page.evaluate(t => { document.documentElement.setAttribute('data-theme', t); renderFolders(); _folderAtualizaPlaqueta(true); }, tema);
    await page.waitForTimeout(400);
    for (const [fid, tag] of [['f2', 'fechada'], ['f0', 'aberta']]) {
      await page.evaluate((fid) => {
        const btn = document.querySelector(`.folder-item[data-fid="${fid}"] .folder-dot-btn`);
        const r = btn.getBoundingClientRect();
        const opts = { bubbles: true, clientX: r.left + r.width / 2, clientY: r.top + r.height / 2, button: 0, pointerId: 1, pointerType: 'mouse' };
        btn.dispatchEvent(new PointerEvent('pointerdown', opts));
        btn.dispatchEvent(new PointerEvent('pointerup', opts));
      }, fid);
      await page.waitForTimeout(150);
      await page.locator('#folderList').screenshot({ path: `scratchpad/gf-${OUT}-meio-${tag}-${tema}.png` });
      await page.waitForTimeout(900);
    }
  }
  console.log('\nERROS:', erros.length ? erros : 'nenhum');
  await browser.close();
})();
