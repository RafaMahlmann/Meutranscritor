const path = require('path');
const pw = require('playwright-core');
const EXE = path.join(process.env.USERPROFILE, 'AppData/Local/ms-playwright/chromium-1232/chrome-win64/chrome.exe');
const SEED = () => {
  folders.length = 0;
  folders.push({ id: 'f_proj', name: 'Projetos', color: '#3b82f6', parentId: null });
  folders.push({ id: 'f_vox', name: 'Vox', color: '#3b82f6', parentId: 'f_proj' });
  folders.push({ id: 'f_casa', name: 'Casa', color: '#3b82f6', parentId: 'f_proj' });
  saveFolders();
  [['Contrato', 'Revisar a clausula 7 antes de assinar.'], ['Compras', 'Cafe, filtro, pilha AA.'], ['Livro', 'Terminar o capitulo 4.'], ['Viagem', 'Confirmar hotel.']]
    .forEach(([n, tx]) => addCard(tx, null, 0, 'text', '', true, null, null, [], n, 'livre', false, 'f_proj'));
  renderFolders();
};
(async () => {
  const browser = await pw.chromium.launch({ executablePath: EXE });

  // ---- 1) iPhone 375 ----
  let ctx = await browser.newContext({ viewport: { width: 375, height: 720 }, hasTouch: true, isMobile: true });
  await ctx.addInitScript(() => { localStorage.setItem('vox_mic_granted', '1'); localStorage.setItem('vox_onboarded', '1'); localStorage.setItem('vox_intro_seen', '1') });
  let page = await ctx.newPage();
  await page.goto('http://localhost:8843/index.html'); await page.waitForTimeout(400);
  await page.evaluate(SEED);
  await page.evaluate(() => { abrirOrbital(); _orbIrPara('f_proj') }); await page.waitForTimeout(700);
  await page.evaluate(() => _orbAbrirMural('f_proj')); await page.waitForTimeout(600);
  await page.evaluate(() => { const it = [...document.querySelectorAll('.orb-mural-it')].find(e => e.textContent.includes('Contrato')); _orbMuralAlterna(it.dataset.nid) });
  await page.waitForTimeout(500);
  await page.evaluate(() => document.querySelector('.orb-mural-it.aberta .orb-mural-acoes button').click());
  await page.waitForTimeout(700);
  await page.screenshot({ path: 'scratchpad/diag-shots/375_flutuante.png' });
  console.log('375:', JSON.stringify(await page.evaluate(() => {
    const mural = document.getElementById('orbMural'), win = document.querySelector('.float-window');
    const mr = mural.getBoundingClientRect(), wr = win ? win.getBoundingClientRect() : null;
    const outra = [...document.querySelectorAll('.orb-mural-it')].find(e => !e.classList.contains('aberta'));
    const or_ = outra && outra.getBoundingClientRect();
    const hit = or_ ? document.elementFromPoint(or_.left + or_.width / 2, or_.top + or_.height / 2) : null;
    return {
      layerFixo: document.getElementById('floatLayer').classList.contains('float-layer-fixo'),
      voxToque: _voxToque(),
      mural_pe: getComputedStyle(mural).pointerEvents,
      mural_z: getComputedStyle(mural).zIndex,
      mural: { t: Math.round(mr.top), h: Math.round(mr.height) },
      janela: wr ? { t: Math.round(wr.top), l: Math.round(wr.left), w: Math.round(wr.width), h: Math.round(wr.height) } : null,
      sobrepoe: wr ? !(wr.right < mr.left || wr.left > mr.right || wr.bottom < mr.top || wr.top > mr.bottom) : null,
      quem_recebe_clique: hit ? hit.tagName + '.' + hit.className : null,
    };
  }), null, 1));
  await ctx.close();

  // ---- 2) drop cross-layer no desktop ----
  ctx = await browser.newContext({ viewport: { width: 1320, height: 880 } });
  await ctx.addInitScript(() => { localStorage.setItem('vox_mic_granted', '1'); localStorage.setItem('vox_onboarded', '1'); localStorage.setItem('vox_intro_seen', '1') });
  page = await ctx.newPage();
  await page.goto('http://localhost:8843/index.html'); await page.waitForTimeout(400);
  await page.evaluate(SEED);
  await page.evaluate(() => { abrirOrbital(); _orbIrPara('f_proj') }); await page.waitForTimeout(700);
  await page.evaluate(() => _orbAbrirMural('f_proj')); await page.waitForTimeout(500);
  await page.evaluate(() => { const it = [...document.querySelectorAll('.orb-mural-it')].find(e => e.textContent.includes('Contrato')); _orbMuralAlterna(it.dataset.nid) });
  await page.waitForTimeout(400);
  const cardId = await page.evaluate(() => { document.querySelector('.orb-mural-it.aberta .orb-mural-acoes button').click(); return document.querySelector('.orb-mural-it.aberta').dataset.nid });
  await page.waitForTimeout(600);
  const pastaAntes = await page.evaluate(id => document.getElementById(id)?.dataset.folder, cardId);
  // arrasta a janela pela ALÇA (a .drag-handle do card dentro dela) até a bolha f_vox
  const alvo = await page.evaluate(() => {
    const b = [...document.querySelectorAll('#orbMundo .orb-no')].find(n => n.dataset.orbId === 'f_vox');
    const r = b.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2];
  });
  const pega = await page.evaluate(() => {
    const h = document.querySelector('.float-window .drag-handle');
    if (!h) return null; const r = h.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2];
  });
  console.log('alça encontrada:', pega, '-> alvo bolha f_vox:', alvo.map(Math.round));
  if (pega) {
    await page.mouse.move(pega[0], pega[1]); await page.mouse.down();
    for (let i = 1; i <= 12; i++) { await page.mouse.move(pega[0] + (alvo[0] - pega[0]) * i / 12, pega[1] + (alvo[1] - pega[1]) * i / 12); await page.waitForTimeout(20) }
    await page.waitForTimeout(150);
    await page.screenshot({ path: 'scratchpad/diag-shots/drop_sobre_bolha.png' });
    await page.mouse.up(); await page.waitForTimeout(500);
  }
  const pastaDepois = await page.evaluate(id => document.getElementById(id)?.dataset.folder, cardId);
  console.log('drop cross-layer: pasta antes=' + pastaAntes + ' depois=' + pastaDepois + (pastaAntes !== pastaDepois ? '  << funcionou' : '  << NAO moveu'));
  await browser.close();
})().catch(e => { console.error('FALHOU:', e); process.exit(1) });
