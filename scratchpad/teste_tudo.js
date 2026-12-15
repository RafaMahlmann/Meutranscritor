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

  await page.goto('http://localhost:8843/index.html');
  await page.waitForTimeout(400);

  // Cenario do Rafa: a RAIZ "Tudo" tem cards soltos E subpastas ao mesmo tempo.
  await page.evaluate(() => {
    folders.length = 0;
    folders.push({ id: 'f_a', name: 'Trabalho', color: '#3b82f6', parentId: null });
    folders.push({ id: 'f_b', name: 'Pessoal', color: '#10b981', parentId: null });
    folders.push({ id: 'f_a1', name: 'Contratos', color: '#3b82f6', parentId: 'f_a' });
    saveFolders();
    // 6 notas SOLTAS na raiz (folder='')
    for (let i = 1; i <= 6; i++) addCard('Nota solta numero ' + i + ', direto na raiz, sem pasta nenhuma.', null, 0, 'text', '', true, null, null, [], 'Solta ' + i, 'livre', false, '');
    // 4 dentro de Trabalho, 2 dentro de Contratos, 3 dentro de Pessoal
    for (let i = 1; i <= 4; i++) addCard('Nota de trabalho ' + i, null, 0, 'text', '', true, null, null, [], 'Trab ' + i, 'livre', false, 'f_a');
    for (let i = 1; i <= 2; i++) addCard('Contrato ' + i, null, 0, 'text', '', true, null, null, [], 'Contrato ' + i, 'livre', false, 'f_a1');
    for (let i = 1; i <= 3; i++) addCard('Nota pessoal ' + i, null, 0, 'text', '', true, null, null, [], 'Pess ' + i, 'livre', false, 'f_b');
    renderFolders();
    abrirOrbital();
  });
  await page.waitForTimeout(700);

  console.log('===== ' + motor.toUpperCase() + ' =====');
  console.log('Cenario: raiz com 6 notas soltas + 2 subpastas (Trabalho tem 4+2, Pessoal tem 3)');
  console.log('Total geral de cards: 6 + 4 + 2 + 3 = 15 (+1 do card de boas-vindas = 16)\n');

  const leBolhas = () => page.evaluate(() => [...document.querySelectorAll('.orb-no')].map(n => ({
    nome: n.querySelector('.orb-no-rotulo').textContent,
    foco: n.classList.contains('orb-no-foco'),
    contador: n.querySelector('.orb-no-cont').textContent,
    legendaAnel: n.querySelector('.orb-seg-legenda')?.textContent || '(sem)',
  })));

  console.log('1) NA RAIZ "Tudo", sem abrir nada:');
  console.log(JSON.stringify(await leBolhas(), null, 1));

  // abre o mural da raiz com clique real no centro
  const focoBox = await page.evaluate(() => { const r = document.querySelector('.orb-no-foco').getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 }; });
  await page.mouse.click(focoBox.x, focoBox.y);
  await page.waitForTimeout(700);

  console.log('\n2) MURAL DA RAIZ aberto:');
  console.log(JSON.stringify(await page.evaluate(() => {
    const w = document.getElementById('orbMural'), b = document.getElementById('orbMuralBody');
    const its = [...b.querySelectorAll('.orb-mural-it')];
    const br = b.getBoundingClientRect();
    const palco = document.getElementById('orbPalco').getBoundingClientRect(), r = w.getBoundingClientRect();
    return {
      titulo: w.querySelector('.orb-mural-hd strong').textContent,
      contadorCabecalho: w.querySelector('.orb-mural-n').textContent,
      fichas: its.length,
      nomes: its.map(e => e.querySelector('.orb-mural-nm').textContent),
      visiveisSemRolar: its.filter(e => { const x = e.getBoundingClientRect(); return x.top >= br.top - 1 && x.bottom <= br.bottom + 1; }).length,
      rodape: w.querySelector('.orb-mural-rodape')?.textContent.trim() || '(SEM RODAPE)',
      pctPalco: +((r.width * r.height) / (palco.width * palco.height) * 100).toFixed(1),
      satsCobertos: [...document.querySelectorAll('.orb-no-sat')].filter(s => { const x = s.getBoundingClientRect(); return !(r.right < x.left || r.left > x.right || r.bottom < x.top || r.top > x.bottom); }).map(s => s.querySelector('.orb-no-rotulo').textContent),
      cobreFoco: (() => { const f = document.querySelector('.orb-no-foco').getBoundingClientRect(); return !(r.right < f.left || r.left > f.right || r.bottom < f.top || r.top > f.bottom); })(),
    };
  })));
  await page.screenshot({ path: `scratchpad/tudo-shots/${motor}_raiz_mural.png` });

  // agora entra em Trabalho, que tem 4 diretas + 1 subpasta com 2
  await page.evaluate(() => { const b = [...document.querySelectorAll('.orb-no-sat')].find(n => n.querySelector('.orb-no-rotulo').textContent === 'Trabalho'); b.click(); });
  await page.waitForTimeout(800);
  console.log('\n3) Entrou em TRABALHO (4 diretas + subpasta Contratos com 2). Mural acompanhou?');
  console.log(JSON.stringify(await page.evaluate(() => {
    const w = document.getElementById('orbMural');
    return {
      muralAindaAberto: _orbMuralAberto,
      titulo: w.querySelector('.orb-mural-hd strong')?.textContent,
      contador: w.querySelector('.orb-mural-n')?.textContent,
      fichas: [...w.querySelectorAll('.orb-mural-it')].map(e => e.querySelector('.orb-mural-nm').textContent),
      rodape: w.querySelector('.orb-mural-rodape')?.textContent.trim() || '(SEM RODAPE)',
      bolhaContador: document.querySelector('.orb-no-foco .orb-no-cont').textContent,
      legendaAnel: document.querySelector('.orb-no-foco .orb-seg-legenda').textContent,
    };
  })));
  await page.screenshot({ path: `scratchpad/tudo-shots/${motor}_trabalho_mural.png` });

  console.log('\nERROS:', erros.length ? erros : 'nenhum');
  await browser.close();
})().catch(e => { console.error('FALHOU:', e); process.exit(1); });
