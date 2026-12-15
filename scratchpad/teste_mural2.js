const path = require('path');
const motor = process.argv[2] || 'chromium';
const pw = require('playwright-core');
const EXE = {
  chromium: path.join(process.env.USERPROFILE, 'AppData/Local/ms-playwright/chromium-1232/chrome-win64/chrome.exe'),
  webkit: path.join(process.env.USERPROFILE, 'AppData/Local/ms-playwright/webkit-2336/Playwright.exe'),
};

(async () => {
  const browser = await pw[motor].launch({ executablePath: EXE[motor] });
  const erros = [];
  const context = await browser.newContext({ viewport: { width: 1320, height: 880 } });
  await context.addInitScript(() => {
    localStorage.setItem('vox_mic_granted', '1');
    localStorage.setItem('vox_onboarded', '1');
    localStorage.setItem('vox_intro_seen', '1');
  });
  const page = await context.newPage();
  page.on('pageerror', e => erros.push('pageerror: ' + e.message));
  page.on('console', m => { const t = m.text(); if (m.type() === 'error' && !t.includes('ServiceWorker') && !t.includes('fetching the script')) erros.push('console: ' + t); });
  page.on('dialog', d => d.accept()); // confirm() de excluir

  await page.goto('http://localhost:8843/index.html');
  await page.waitForTimeout(400);

  await page.evaluate(() => {
    folders.length = 0;
    folders.push({ id: 'f_pouca', name: 'Poucas', color: '#10b981', parentId: null });   // 3 diretas, sem subpasta
    folders.push({ id: 'f_so_sub', name: 'So subpastas', color: '#f43f5e', parentId: null }); // 0 diretas, 1 subpasta
    folders.push({ id: 'f_dentro', name: 'Dentro', color: '#f43f5e', parentId: 'f_so_sub' });
    saveFolders();
    for (let i = 1; i <= 3; i++) addCard('Nota numero ' + i + ' da pasta pequena.', null, 0, 'text', '', true, null, null, [], 'Nota ' + i, 'livre', false, 'f_pouca');
    addCard('Mora na subpasta Dentro.', null, 0, 'text', '', true, null, null, [], 'La dentro', 'livre', false, 'f_dentro');
    renderFolders();
    abrirOrbital();
  });
  await page.waitForTimeout(500);

  console.log('===== ' + motor.toUpperCase() + ' — casos extremos =====\n');

  // 1) pasta com 3 notas -> 1 coluna, pegada pequena
  await page.evaluate(() => { _orbIrPara('f_pouca'); });
  await page.waitForTimeout(500);
  await page.evaluate(() => _orbAbrirMural('f_pouca'));
  await page.waitForTimeout(500);
  console.log('1) pasta com 3 notas:', JSON.stringify(await page.evaluate(() => {
    const w = document.getElementById('orbMural'), b = document.getElementById('orbMuralBody');
    const p = document.getElementById('orbPalco').getBoundingClientRect(), r = w.getBoundingClientRect();
    return {
      cols: getComputedStyle(b).gridTemplateColumns.split(' ').length,
      tamanho: Math.round(r.width) + 'x' + Math.round(r.height),
      pct: +((r.width * r.height) / (p.width * p.height) * 100).toFixed(1),
      temRodape: !!w.querySelector('.orb-mural-rodape'),
      legenda: document.querySelector('.orb-no-foco .orb-seg-legenda').textContent,
    };
  })));

  // 2) pasta com 0 diretas mas com subpasta
  await page.evaluate(() => { _orbIrPara('f_so_sub'); });
  await page.waitForTimeout(500);
  await page.evaluate(() => _orbAbrirMural('f_so_sub'));
  await page.waitForTimeout(500);
  console.log('2) pasta so com subpasta:', JSON.stringify(await page.evaluate(() => {
    const w = document.getElementById('orbMural');
    return {
      textoVazio: w.querySelector('.orb-mural-vazio')?.textContent.trim(),
      rodape: w.querySelector('.orb-mural-rodape')?.textContent.trim(),
      contador: w.querySelector('.orb-mural-n')?.textContent.trim(),
      legendaAnel: JSON.stringify(document.querySelector('.orb-no-foco .orb-seg-legenda').textContent),
      anelTemFatia: document.querySelector('.orb-no-foco .orb-segsvg circle').style.strokeDasharray,
      classeTemNotas: document.querySelector('.orb-no-foco').classList.contains('orb-tem-notas'),
    };
  })));

  // 3) navegar com o mural ABERTO deve trocar o conteudo, nao fechar
  await page.evaluate(() => { _orbIrPara('f_pouca'); });
  await page.waitForTimeout(600);
  console.log('3) navegou com mural aberto:', JSON.stringify(await page.evaluate(() => ({
    aindaAberto: _orbMuralAberto,
    titulo: document.querySelector('.orb-mural-hd strong')?.textContent,
    fichas: document.querySelectorAll('.orb-mural-it').length,
  }))));

  // 4) abrir flutuante a partir do mural
  await page.evaluate(() => {
    const it = document.querySelector('.orb-mural-it');
    _orbMuralAlterna(it.dataset.nid);
  });
  await page.waitForTimeout(400);
  const idAlvo = await page.evaluate(() => document.querySelector('.orb-mural-it.aberta').dataset.nid);
  await page.evaluate((id) => _flAbrirCard(id, null), idAlvo);
  await page.waitForTimeout(600);
  console.log('4) abriu flutuante do mural:', JSON.stringify(await page.evaluate((id) => {
    const card = document.getElementById(id);
    return {
      janelaExiste: !!document.getElementById('floatwin-' + id),
      cardDentroDaJanela: !!card.closest('.float-window'),
      cardVisivel: getComputedStyle(card).display !== 'none',
      muralMarcouFlutuando: !!document.querySelector('.orb-mural-it.flutuando'),
      muralAindaAberto: _orbMuralAberto,
    };
  }, idAlvo)));

  // fecha a flutuante
  await page.evaluate((id) => _flFecharJanela(id), idAlvo);
  await page.waitForTimeout(500);
  console.log('   fechou flutuante:', JSON.stringify(await page.evaluate(() => ({
    marcaSumiu: !document.querySelector('.orb-mural-it.flutuando'),
    fichas: document.querySelectorAll('.orb-mural-it').length,
  }))));

  // 5) excluir uma nota pelo mural
  const antesDel = await page.evaluate(() => document.querySelectorAll('.orb-mural-it').length);
  await page.evaluate(() => {
    const it = document.querySelector('.orb-mural-it');
    _orbMuralExcluir(it.dataset.nid);
  });
  await page.waitForTimeout(700);
  console.log('5) excluiu do mural: fichas', antesDel, '->', JSON.stringify(await page.evaluate(() => ({
    fichas: document.querySelectorAll('.orb-mural-it').length,
    legendaAnel: document.querySelector('.orb-no-foco .orb-seg-legenda').textContent,
    contadorHd: document.querySelector('.orb-mural-n').textContent,
  }))));

  // 6) o FLUXOGRAMA continua com o painel de sempre, intacto
  await page.evaluate(() => { fecharOrbital(); });
  await page.waitForTimeout(400);
  await page.evaluate(() => { abrirFluxograma(); _fcListarCards('f_pouca', 'Poucas'); });
  await page.waitForTimeout(500);
  console.log('6) fluxograma intacto:', JSON.stringify(await page.evaluate(() => {
    const p = document.getElementById('fcCardPanel');
    return {
      painelAberto: p.classList.contains('on'),
      itensNaLista: p.querySelectorAll('.fc-lista-item').length,
      temCabecalho: !!p.querySelector('.fc-card-panel-hd'),
      muralNaoInterfere: !_orbMuralAberto,
    };
  })));

  await page.screenshot({ path: `scratchpad/mural-shots/${motor}_fluxograma.png` });
  console.log('\nERROS:', erros.length ? erros : 'nenhum');
  await browser.close();
})().catch(e => { console.error('FALHOU:', e); process.exit(1); });
