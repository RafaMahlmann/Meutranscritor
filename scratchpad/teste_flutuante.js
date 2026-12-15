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
  for (let i = 1; i <= 7; i++) addCard('Texto da nota ' + i + ', com tamanho suficiente pra ocupar duas linhas na ficha do mural.', null, 0, 'text', '', true, null, null, [], 'Nota ' + i, 'livre', false, 'f_proj');
  renderFolders();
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
  page.on('console', m => { const t = m.text(); if (m.type() === 'error' && !t.includes('ServiceWorker') && !t.includes('fetching the script')) erros.push('console: ' + t) });

  await page.goto('http://localhost:8843/index.html');
  await page.waitForTimeout(400);
  await page.evaluate(SEED);
  await page.evaluate(() => abrirOrbital());
  await page.waitForTimeout(500);
  await page.evaluate(() => _orbIrPara('f_proj'));
  await page.waitForTimeout(700);

  console.log('===== ' + motor.toUpperCase() + ' =====\n');

  // abre o mural e uma nota flutuante, com CLIQUES REAIS
  const focoBox = await page.evaluate(() => { const r = document.querySelector('.orb-no-foco').getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 } });
  await page.mouse.click(focoBox.x, focoBox.y);
  await page.waitForTimeout(600);

  const abrir = await page.evaluate(() => {
    const it = document.querySelector('.orb-mural-it');
    _orbMuralAlterna(it.dataset.nid);
    return it.dataset.nid;
  });
  await page.waitForTimeout(400);
  const btnBox = await page.evaluate(() => {
    const b = document.querySelector('.orb-mural-acoes button');
    const r = b.getBoundingClientRect();
    return { x: r.left + r.width / 2, y: r.top + r.height / 2 };
  });
  await page.mouse.click(btnBox.x, btnBox.y);
  await page.waitForTimeout(700);

  // ═══ O TESTE QUE IMPORTA: com a nota aberta, o resto ainda responde? ═══
  const zonaMorta = await page.evaluate(() => {
    const palco = document.getElementById('orbPalco').getBoundingClientRect();
    let mortos = 0, total = 0, noMural = 0, naBolha = 0;
    for (let x = palco.left + 12; x < palco.right - 12; x += 26) {
      for (let y = palco.top + 12; y < palco.bottom - 12; y += 26) {
        total++;
        const el = document.elementFromPoint(x, y);
        if (!el) { mortos++; continue }
        if (el.closest('.float-window')) continue;          // a janela: viva, e deve ser
        if (el.closest('.orb-mural')) { noMural++; continue }
        if (el.closest('.orb-no')) { naBolha++; continue }
        if (el.closest('.float-layer')) mortos++;            // caiu no vidro = morto
      }
    }
    return { total, mortos, pctMorta: +(mortos / total * 100).toFixed(1), noMural, naBolha };
  });
  console.log('1) ZONA MORTA com a nota aberta:', JSON.stringify(zonaMorta));

  // clicar numa ficha do mural funciona?
  const cliqueMural = await page.evaluate(async () => {
    const antes = _orbMuralNotaId;
    const it = [...document.querySelectorAll('.orb-mural-it')].find(e => e.dataset.nid !== _orbMuralNotaId);
    const r = it.querySelector('.orb-mural-pv').getBoundingClientRect();
    const alvo = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2);
    return { alvoRecebeClique: alvo ? alvo.className : null, dentroDoMural: !!alvo?.closest('.orb-mural'), notaAbertaAntes: antes };
  });
  console.log('2) quem recebe o clique numa ficha do mural:', JSON.stringify(cliqueMural));

  // clicar numa bolinha navega?
  const focoAntes = await page.evaluate(() => _orbFoco);
  const satBox = await page.evaluate(() => { const s = document.querySelector('.orb-no-sat'); const r = s.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 } });
  await page.mouse.click(satBox.x, satBox.y);
  await page.waitForTimeout(700);
  const focoDepois = await page.evaluate(() => _orbFoco);
  console.log('3) bolinha navega com a nota aberta:', focoAntes, '->', focoDepois, focoAntes !== focoDepois ? 'SIM' : 'NAO');

  // volta e testa a camera unica: dar pan no mapa move a nota junto?
  await page.evaluate(() => _orbIrPara('f_proj'));
  await page.waitForTimeout(600);
  const cam = await page.evaluate(async () => {
    const win = document.querySelector('.float-window');
    const antes = win.getBoundingClientRect().left;
    const bolhaAntes = document.querySelector('.orb-no-foco').getBoundingClientRect().left;
    _orbCamX = -120; _orbAplicarCam();
    await new Promise(r => setTimeout(r, 250));
    const depois = win.getBoundingClientRect().left;
    const bolhaDepois = document.querySelector('.orb-no-foco').getBoundingClientRect().left;
    _orbCamX = 0; _orbAplicarCam();
    return { notaAndou: Math.round(depois - antes), bolhaAndou: Math.round(bolhaDepois - bolhaAntes) };
  });
  console.log('4) UMA CAMERA SO — pan de -120px:', JSON.stringify(cam), cam.notaAndou === cam.bolhaAndou ? 'ANDAM JUNTAS' : 'DESENCONTRADAS');

  // o fio existe e liga a nota a bolha da pasta?
  const fio = await page.evaluate(() => {
    const l = document.querySelectorAll('.orb-fio-nota');
    return { quantos: l.length, primeiro: l[0] ? { x1: l[0].getAttribute('x1'), y1: l[0].getAttribute('y1'), x2: l[0].getAttribute('x2'), y2: l[0].getAttribute('y2') } : null };
  });
  console.log('5) fio nota->pasta:', JSON.stringify(fio));

  // a nota nasceu em cima do mural ou da bolha?
  const nasceu = await page.evaluate(() => {
    const w = document.querySelector('.float-window').getBoundingClientRect();
    const m = document.getElementById('orbMural').getBoundingClientRect();
    const f = document.querySelector('.orb-no-foco').getBoundingClientRect();
    const cruza = (a, b) => !(a.right < b.left || a.left > b.right || a.bottom < b.top || a.top > b.bottom);
    return { tapaOMural: cruza(w, m), tapaABolha: cruza(w, f) };
  });
  console.log('6) onde a nota nasceu:', JSON.stringify(nasceu));

  await page.screenshot({ path: `scratchpad/fl-shots/app_${motor}_orbita.png` });
  console.log('\nERROS:', erros.length ? erros : 'nenhum');
  await browser.close();
})().catch(e => { console.error('FALHOU:', e); process.exit(1) });
