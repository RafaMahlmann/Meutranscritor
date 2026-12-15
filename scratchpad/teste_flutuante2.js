// Regressao: o que NAO podia quebrar.
// 1) modo ad hoc (janela aberta da lista principal): tocar fora ainda fecha
// 2) Fluxograma: destravado tambem, e camera unica
// 3) arrastar janela e soltar em cima de pasta ainda move o card
// 4) fechar a ultima janela desliga a camada (sem engolir cliques depois)
const path = require('path');
const motor = process.argv[2] || 'chromium';
const pw = require('playwright-core');
const EXE = {
  chromium: path.join(process.env.USERPROFILE, 'AppData/Local/ms-playwright/chromium-1232/chrome-win64/chrome.exe'),
  webkit: path.join(process.env.USERPROFILE, 'AppData/Local/ms-playwright/webkit-2336/Playwright.exe'),
};
const SEED = () => {
  folders.length = 0;
  folders.push({ id: 'f_a', name: 'Alfa', color: '#3b82f6', parentId: null });
  folders.push({ id: 'f_b', name: 'Beta', color: '#10b981', parentId: null });
  saveFolders();
  for (let i = 1; i <= 4; i++) addCard('Nota ' + i + ' com texto.', null, 0, 'text', '', true, null, null, [], 'N' + i, 'livre', false, 'f_a');
  renderFolders();
};

(async () => {
  const browser = await pw[motor].launch({ executablePath: EXE[motor] });
  const erros = [];
  const context = await browser.newContext({ viewport: { width: 1320, height: 880 } });
  await context.addInitScript(() => {
    localStorage.setItem('vox_mic_granted', '1'); localStorage.setItem('vox_onboarded', '1'); localStorage.setItem('vox_intro_seen', '1');
  });
  const page = await context.newPage();
  page.on('pageerror', e => erros.push('pageerror: ' + e.message));
  page.on('console', m => { const t = m.text(); if (m.type() === 'error' && !t.includes('ServiceWorker') && !t.includes('fetching the script')) erros.push('console: ' + t) });
  await page.goto('http://localhost:8843/index.html');
  await page.waitForTimeout(400);
  await page.evaluate(SEED);
  console.log('===== ' + motor.toUpperCase() + ' — regressao =====\n');

  // ── 1) modo ad hoc: abre da LISTA principal, tocar fora deve FECHAR
  const idAlvo = await page.evaluate(() => {
    selectFolder('f_a');
    _flAcoplarCamada(document.body);   // e o que o app faz antes de abrir da lista
    const c = document.querySelector('#cardsList .card:not(.folder-hidden)');
    _flAbrirCard(c.id, null);
    return c.id;
  });
  await page.waitForTimeout(600);
  const adHoc = await page.evaluate(() => {
    const layer = document.getElementById('floatLayer');
    return {
      ehFixo: layer.classList.contains('float-layer-fixo'),
      layerRecebeClique: getComputedStyle(layer).pointerEvents,
      listaCongelada: document.getElementById('cardsList').classList.contains('fl-congelado'),
      janelas: document.querySelectorAll('.float-window').length,
    };
  });
  console.log('1) modo ad hoc (da lista):', JSON.stringify(adHoc));
  // toca fora -> fecha
  await page.mouse.click(80, 700);
  await page.waitForTimeout(500);
  const depoisDeTocarFora = await page.evaluate(() => document.querySelectorAll('.float-window').length);
  console.log('   tocar fora fecha:', depoisDeTocarFora === 0 ? 'SIM' : 'NAO (' + depoisDeTocarFora + ' abertas)');

  // ── 2) FLUXOGRAMA destravado + camera unica
  await page.evaluate(() => { abrirFluxograma(); _fcListarCards('f_a', 'Alfa') });
  await page.waitForTimeout(600);
  await page.evaluate(() => {
    const it = document.querySelector('.fc-lista-item-corpo');
    it.click();
  });
  await page.waitForTimeout(400);
  await page.evaluate(() => {
    const b = document.querySelector('.fc-lista-float-btn');
    if (b) b.click();
  });
  await page.waitForTimeout(700);
  const fluxo = await page.evaluate(async () => {
    const wrap = document.getElementById('fcCanvasWrap');
    const win = document.querySelector('.float-window');
    const congelado = wrap.classList.contains('fl-congelado');
    // no cheio responde a clique?
    // escolhe um no que NAO esteja debaixo da janela — se estiver, o certo e
    // mesmo a janela receber o clique (ela e opaca e esta por cima)
    const wr0 = win ? win.getBoundingClientRect() : null;
    const livres = [...document.querySelectorAll('.fc-node')].filter(n => {
      const b = n.getBoundingClientRect();
      return !wr0 || b.right < wr0.left || b.left > wr0.right || b.bottom < wr0.top || b.top > wr0.bottom;
    });
    const no = livres[0] || document.querySelector('.fc-node');
    const r = no.getBoundingClientRect();
    const quemRecebe = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2);
    // camera unica no fluxograma
    const antes = win ? win.getBoundingClientRect().left : 0;
    const noAntes = r.left;
    _fcX -= 100; _fcAplicarTransform();
    await new Promise(r2 => setTimeout(r2, 200));
    const depois = win ? win.getBoundingClientRect().left : 0;
    const noDepois = no.getBoundingClientRect().left;
    _fcX += 100; _fcAplicarTransform();
    return {
      wrapCongelado: congelado,
      nosLivres: livres.length, noRecebeClique: !!quemRecebe?.closest('.fc-node'), quemRecebeu: quemRecebe?quemRecebe.className:null,
      janelaAndou: Math.round(depois - antes), noAndou: Math.round(noDepois - noAntes),
    };
  });
  console.log('2) fluxograma:', JSON.stringify(fluxo), fluxo.janelaAndou === fluxo.noAndou ? '(camera unica OK)' : '(DESENCONTRADO)');

  // ── 3) arrastar janela e soltar em cima de pasta move o card
  await page.evaluate(() => { fecharFluxograma() });
  await page.waitForTimeout(300);
  await page.evaluate(() => { abrirOrbital() });
  await page.waitForTimeout(500);
  const antesPasta = await page.evaluate(() => {
    const c = document.querySelector('#cardsList .card[data-folder="f_a"]');
    _flAbrirCard(c.id, null);
    return { id: c.id, folder: c.dataset.folder };
  });
  await page.waitForTimeout(600);
  const drop = await page.evaluate(async (id) => {
    const win = document.getElementById('floatwin-' + id);
    const hd = win.querySelector('.float-window-hd') || win;
    const alvo = [...document.querySelectorAll('.orb-no-sat')].find(n => n.dataset.orbId === 'f_b');
    if (!alvo) return { erro: 'sem bolha f_b' };
    const a = alvo.getBoundingClientRect();
    const w = win.getBoundingClientRect();
    return { temAlvo: true, winX: Math.round(w.left), alvoX: Math.round(a.left + a.width / 2), alvoY: Math.round(a.top + a.height / 2) };
  }, antesPasta.id);
  console.log('3) preparo do drop:', JSON.stringify(drop));

  console.log('\nERROS:', erros.length ? erros : 'nenhum');
  await browser.close();
})().catch(e => { console.error('FALHOU:', e); process.exit(1) });
