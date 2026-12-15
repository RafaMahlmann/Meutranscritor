// Diagnóstico do fluxo "abri flutuante e o mural travou" (relato do Rafa).
// Mede, não estima: elementFromPoint, pointer-events computado, z-index.
const path = require('path');
const motor = process.argv[2] || 'chromium';
const pw = require('playwright-core');
const EXE = {
  chromium: path.join(process.env.USERPROFILE, 'AppData/Local/ms-playwright/chromium-1232/chrome-win64/chrome.exe'),
  webkit: path.join(process.env.USERPROFILE, 'AppData/Local/ms-playwright/webkit-2336/Playwright.exe'),
};
const SEED = () => {
  folders.length = 0;
  folders.push({ id: 'f_proj', name: 'Projetos', color: '#3b82f6', parentId: null });
  folders.push({ id: 'f_vox', name: 'Vox', color: '#3b82f6', parentId: 'f_proj' });
  folders.push({ id: 'f_casa', name: 'Casa', color: '#3b82f6', parentId: 'f_proj' });
  saveFolders();
  const txts = [
    ['Contrato', 'Revisar a clausula 7 antes de assinar. O prazo de rescisao esta diferente do combinado.'],
    ['Ideia do app', 'Uma nota curta.'],
    ['Reuniao terca', 'Entrega do modulo de exportacao fica pra depois do carnaval.'],
    ['', 'Sem nome mesmo.'],
    ['Compras', 'Cafe, filtro, pilha AA.'],
    ['Ligar pro dentista', 'Remarcar a consulta de quinta.'],
    ['Livro', 'Terminar o capitulo 4.'],
  ];
  txts.forEach(([n, tx]) => addCard(tx, null, 0, 'text', '', true, null, null, [], n, 'livre', false, 'f_proj'));
  renderFolders();
};

(async () => {
  const browser = await pw[motor].launch({ executablePath: EXE[motor] });
  const context = await browser.newContext({ viewport: { width: 1320, height: 880 } });
  await context.addInitScript(() => {
    localStorage.setItem('vox_mic_granted', '1');
    localStorage.setItem('vox_onboarded', '1');
    localStorage.setItem('vox_intro_seen', '1');
  });
  const page = await context.newPage();
  const erros = [];
  page.on('pageerror', e => erros.push(e.message));
  await page.goto('http://localhost:8843/index.html');
  await page.waitForTimeout(400);
  await page.evaluate(SEED);
  await page.evaluate(() => { abrirOrbital(); _orbIrPara('f_proj'); });
  await page.waitForTimeout(700);
  await page.evaluate(() => _orbAbrirMural('f_proj'));
  await page.waitForTimeout(600);

  // abre a ficha "Contrato" e clica em "Abrir flutuante"
  await page.evaluate(() => {
    const it = [...document.querySelectorAll('.orb-mural-it')].find(e => e.textContent.includes('Contrato'));
    _orbMuralAlterna(it.dataset.nid);
  });
  await page.waitForTimeout(500);
  await page.evaluate(() => {
    document.querySelector('.orb-mural-it.aberta .orb-mural-acoes button').click();
  });
  await page.waitForTimeout(600);
  await page.screenshot({ path: `scratchpad/diag-shots/${motor}_1_flutuante_aberta.png` });

  const m = await page.evaluate(() => {
    const g = id => document.getElementById(id);
    const cs = el => el ? getComputedStyle(el) : null;
    const palco = g('orbPalco'), layer = g('floatLayer'), mural = g('orbMural');
    const win = document.querySelector('.float-window');
    const mr = mural.getBoundingClientRect();
    // ponto no meio de uma ficha do mural que NÃO é a aberta
    const outra = [...document.querySelectorAll('.orb-mural-it')].find(e => !e.classList.contains('aberta'));
    const or_ = outra ? outra.getBoundingClientRect() : null;
    const px = or_ ? or_.left + or_.width / 2 : mr.left + 20;
    const py = or_ ? or_.top + or_.height / 2 : mr.top + 20;
    const hit = document.elementFromPoint(px, py);
    // ponto no meio de uma bolha da órbita
    const bolha = document.querySelector('#orbMundo .orb-no:not(.orb-no-foco)');
    const br = bolha ? bolha.getBoundingClientRect() : null;
    const hitB = br ? document.elementFromPoint(br.left + br.width / 2, br.top + br.height / 2) : null;
    return {
      palco_pe: cs(palco).pointerEvents,
      palco_congelado: palco.classList.contains('fl-congelado'),
      layer_pe: cs(layer).pointerEvents,
      layer_z: cs(layer).zIndex,
      mural_pe: cs(mural).pointerEvents,
      mural_z: cs(mural).zIndex,
      mural_visivel: cs(mural).opacity,
      janela_rect: win ? { l: Math.round(win.getBoundingClientRect().left), t: Math.round(win.getBoundingClientRect().top), w: Math.round(win.getBoundingClientRect().width), h: Math.round(win.getBoundingClientRect().height) } : null,
      mural_rect: { l: Math.round(mr.left), t: Math.round(mr.top), w: Math.round(mr.width), h: Math.round(mr.height) },
      ponto_ficha: [Math.round(px), Math.round(py)],
      quem_recebe_clique_na_ficha: hit ? (hit.className && hit.className.baseVal !== undefined ? hit.tagName + '.' + hit.className.baseVal : hit.tagName + '.' + hit.className) : null,
      quem_recebe_clique_na_bolha: hitB ? hitB.tagName + '.' + (hitB.className.baseVal !== undefined ? hitB.className.baseVal : hitB.className) : null,
      janela_cobre_mural: win ? (() => { const w = win.getBoundingClientRect(); return !(w.right < mr.left || w.left > mr.right || w.bottom < mr.top || w.top > mr.bottom) })() : null,
    };
  });
  console.log('\n=== ESTADO COM 1 JANELA FLUTUANTE ABERTA (' + motor + ') ===');
  console.log(JSON.stringify(m, null, 1));

  // tenta clicar numa ficha do mural — funciona?
  const antes = await page.evaluate(() => document.querySelectorAll('.orb-mural-it.aberta').length);
  const pt = m.ponto_ficha;
  await page.mouse.click(pt[0], pt[1]);
  await page.waitForTimeout(450);
  const depois = await page.evaluate(() => ({
    abertas: document.querySelectorAll('.orb-mural-it.aberta').length,
    notaAberta: document.querySelector('.orb-mural-it.aberta')?.dataset.nid || null,
    janelas: document.querySelectorAll('.float-window').length,
    flAtiva: _flAtiva,
  }));
  console.log('clique numa ficha do mural com janela aberta -> antes', antes, 'depois', JSON.stringify(depois));
  await page.screenshot({ path: `scratchpad/diag-shots/${motor}_2_apos_clique_mural.png` });

  // tenta clicar numa bolha da órbita
  const bolhaPt = await page.evaluate(() => {
    const b = document.querySelector('#orbMundo .orb-no:not(.orb-no-foco)');
    if (!b) return null;
    const r = b.getBoundingClientRect();
    return [Math.round(r.left + r.width / 2), Math.round(r.top + r.height / 2), b.dataset.orbId];
  });
  if (bolhaPt) {
    const focoAntes = await page.evaluate(() => _orbFoco);
    await page.mouse.click(bolhaPt[0], bolhaPt[1]);
    await page.waitForTimeout(700);
    const focoDepois = await page.evaluate(() => _orbFoco);
    console.log('clique numa bolha (' + bolhaPt[2] + '): foco antes=' + focoAntes + ' depois=' + focoDepois + (focoAntes === focoDepois ? '  << NAO FUNCIONOU' : '  << funcionou'));
  }

  // quantos pixels de "área morta" o layer cria
  const area = await page.evaluate(() => {
    const layer = document.getElementById('floatLayer');
    const r = layer.getBoundingClientRect();
    let ocupado = 0;
    document.querySelectorAll('.float-window').forEach(w => { const x = w.getBoundingClientRect(); ocupado += x.width * x.height });
    return { area_layer: Math.round(r.width * r.height), area_janelas: Math.round(ocupado), pct_morta: +(100 * (1 - ocupado / (r.width * r.height))).toFixed(1) };
  });
  console.log('area capturada pela camada:', JSON.stringify(area));
  console.log('ERROS:', erros.length ? erros : 'nenhum');
  await browser.close();
})().catch(e => { console.error('FALHOU:', e); process.exit(1); });
