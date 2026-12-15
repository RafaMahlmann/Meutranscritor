// Teste real dos TRÊS caminhos de gravação depois do juice da .ibar:
//   A) lista principal, sem overlay nenhum (não pode regredir)
//   B) Fluxograma aberto (clique FÍSICO no botão, com hit-testing de verdade)
//   C) Órbita aberta
// + gravação longa (rotateSegment) abrindo o card ao vivo como janela.
// Mede, não estima: elementFromPoint, z-index computado, rects, console.
const path = require('path');
const motor = process.argv[2] || 'chromium';
const pw = require('playwright-core');
const EXE = {
  chromium: path.join(process.env.USERPROFILE, 'AppData/Local/ms-playwright/chromium-1232/chrome-win64/chrome.exe'),
  webkit: path.join(process.env.USERPROFILE, 'AppData/Local/ms-playwright/webkit-2336/Playwright.exe'),
};
const URL_APP = 'http://localhost:8010/index.html';

const SEED = () => {
  folders.length = 0;
  folders.push({ id: 'f_proj', name: 'Projetos', color: '#3b82f6', parentId: null });
  folders.push({ id: 'f_vox', name: 'Vox', color: '#8b5cf6', parentId: 'f_proj' });
  saveFolders();
  addCard('Nota que ja existia antes do teste.', null, 0, 'texto', '', true, null, null, [], 'Antiga', 'livre', false, 'f_proj');
  renderFolders();
};

const ok = [], falhas = [];
const check = (nome, cond, extra) => {
  (cond ? ok : falhas).push(nome + (extra !== undefined ? ' → ' + JSON.stringify(extra) : ''));
  console.log((cond ? '  OK   ' : '  FALHA') + ' ' + nome + (extra !== undefined ? ' → ' + JSON.stringify(extra) : ''));
};

(async () => {
  const browser = await pw[motor].launch({
    executablePath: EXE[motor],
    args: motor === 'chromium' ? ['--use-fake-ui-for-media-stream', '--use-fake-device-for-media-stream'] : [],
  });
  const context = await browser.newContext({ viewport: { width: 1280, height: 860 }, permissions: ['microphone'] });
  await context.addInitScript(() => {
    localStorage.setItem('vox_onboarded', '1');
    localStorage.setItem('vox_intro_seen', '1');
    localStorage.setItem('vox_mic_granted', '1');
    localStorage.setItem('vox_lp_used', '1');
    localStorage.setItem('vox_cfg', JSON.stringify({ provider: 'groqwhisper', apiKeyGroq: 'gsk_teste', lang: 'pt' }));
  });
  // O WebKit do Playwright no Windows não tem microfone falso (a flag
  // --use-fake-device é do Chromium). Stub: um stream de áudio SINTÉTICO de
  // verdade (oscilador → MediaStreamDestination), que o MediaRecorder e o
  // analisador do VU consomem como consumiriam um microfone.
  if (motor === 'webkit') {
    await context.addInitScript(() => {
      navigator.mediaDevices.getUserMedia = async () => {
        const ac = new (window.AudioContext || window.webkitAudioContext)();
        const osc = ac.createOscillator(); osc.frequency.value = 220;
        const g = ac.createGain(); g.gain.value = 0.25;
        const dest = ac.createMediaStreamDestination();
        osc.connect(g); g.connect(dest); osc.start();
        return dest.stream;
      };
    });
  }
  // Transcrição fake: responde texto puro, como o Groq faz com response_format=text
  await context.route('**api.groq.com**', route =>
    route.fulfill({ status: 200, contentType: 'text/plain', body: 'Texto transcrito de mentira, so pro teste.' }));

  const page = await context.newPage();
  const erros = [];
  page.on('pageerror', e => erros.push('pageerror: ' + e.message));
  page.on('console', m => { if (m.type() === 'error') erros.push('console: ' + m.text()); });
  await page.goto(URL_APP);
  await page.waitForTimeout(500);
  await page.evaluate(SEED);
  await page.waitForTimeout(200);

  const estado = () => page.evaluate(() => {
    const ibar = document.querySelector('.ibar');
    const b = document.getElementById('btnRec');
    const r = b.getBoundingClientRect();
    const alvo = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2);
    return {
      isRec: isRec,
      recOn: ibar.classList.contains('rec-on'),
      zIbar: getComputedStyle(ibar).zIndex,
      bodyClasse: document.body.classList.contains('ibar-sobre-mapa'),
      timer: document.getElementById('recTimer').textContent,
      vuVisivel: document.getElementById('vuWrap').getBoundingClientRect().width > 0,
      quemRecebeOClique: alvo ? (alvo.id || alvo.tagName + '.' + (alvo.className.baseVal ?? alvo.className)) : null,
      cliqueChegaNoBotao: !!(alvo && (alvo === b || b.contains(alvo))),
      janelas: [...document.querySelectorAll('.float-window')].map(w => w.id),
      cardsNaLista: document.querySelectorAll('#cardsList > .card').length,
      ondas: document.querySelectorAll('.rec-onda').length,
      socoNoBotao: b.classList.contains('rec-soco'),
    };
  });

  // ── A) LISTA PRINCIPAL, SEM OVERLAY ─────────────────────────────────────
  console.log('\n== A) lista principal (caminho que NAO pode regredir) ==');
  const a0 = await estado();
  check('A: barra no z-index de sempre (100) e sem a classe do mapa', a0.zIbar === '100' && !a0.bodyClasse, { z: a0.zIbar });
  check('A: clique fisico chega no #btnRec', a0.cliqueChegaNoBotao, a0.quemRecebeOClique);
  await page.click('#btnRec');
  await page.waitForTimeout(120);
  const aOnda = await page.evaluate(() => ({ ondas: document.querySelectorAll('.rec-onda').length, soco: document.getElementById('btnRec').classList.contains('rec-soco') }));
  check('A: onda + soco no instante do inicio', aOnda.ondas === 1, aOnda);
  await page.waitForTimeout(1400);
  const a1 = await estado();
  check('A: gravando, barra em rec-on, bolha e timer visiveis', a1.isRec && a1.recOn && a1.vuVisivel, { timer: a1.timer, z: a1.zIbar });
  check('A: onda ja se removeu sozinha', a1.ondas === 0, a1.ondas);
  await page.evaluate(() => stopRec());
  await page.waitForTimeout(1800);
  const a2 = await estado();
  check('A: parou e o card foi pra LISTA (sem janela flutuante)', !a2.isRec && a2.janelas.length === 0 && a2.cardsNaLista >= 2, { cards: a2.cardsNaLista, janelas: a2.janelas });

  // ── B) FLUXOGRAMA ───────────────────────────────────────────────────────
  console.log('\n== B) Fluxograma aberto ==');
  await page.evaluate(() => abrirFluxograma());
  await page.waitForTimeout(700);
  const b0 = await estado();
  check('B: classe no body + z-index 930', b0.bodyClasse && b0.zIbar === '930', { z: b0.zIbar });
  check('B: clique fisico chega no #btnRec por cima do mapa', b0.cliqueChegaNoBotao, b0.quemRecebeOClique);
  await page.click('#btnRec'); // clique de verdade: se algo cobrir, o Playwright falha
  await page.waitForTimeout(1500);
  const b1 = await estado();
  check('B: gravando a partir do clique no mapa', b1.isRec && b1.recOn && b1.vuVisivel, { timer: b1.timer, z: b1.zIbar });
  await page.screenshot({ path: `scratchpad/juice-ibar-shots/${motor}_B_fluxograma_gravando.png` });
  await page.evaluate(() => stopRec());
  await page.waitForTimeout(2200);
  const b2 = await estado();
  check('B: card da gravacao abriu como JANELA FLUTUANTE no mapa', b2.janelas.length === 1, b2.janelas);
  const bJan = await page.evaluate(() => {
    const w = document.querySelector('.float-window');
    if (!w) return null;
    const c = w.querySelector('.card');
    const r = w.getBoundingClientRect();
    return { id: c && c.id, texto: (c && c.querySelector('textarea').value || '').slice(0, 30), temAlca: !!w.querySelector('.drag-handle'), rect: [Math.round(r.x), Math.round(r.y), Math.round(r.width), Math.round(r.height)] };
  });
  check('B: janela tem o card com o texto transcrito e a alcinha de arrastar', !!(bJan && bJan.texto && bJan.temAlca), bJan);
  await page.screenshot({ path: `scratchpad/juice-ibar-shots/${motor}_B_fluxograma_card.png` });
  await page.evaluate(() => fecharFluxograma());
  await page.waitForTimeout(500);
  const b3 = await estado();
  check('B: fechou o mapa e a barra voltou pro z-index de sempre', !b3.bodyClasse && b3.zIbar === '100', { z: b3.zIbar });

  // ── C) ÓRBITA ───────────────────────────────────────────────────────────
  console.log('\n== C) Orbita aberta ==');
  await page.evaluate(() => abrirOrbital());
  await page.waitForTimeout(800);
  const c0 = await estado();
  check('C: classe no body + z-index 930', c0.bodyClasse && c0.zIbar === '930', { z: c0.zIbar });
  check('C: clique fisico chega no #btnRec por cima da Orbita', c0.cliqueChegaNoBotao, c0.quemRecebeOClique);
  await page.click('#btnRec');
  await page.waitForTimeout(1500);
  const c1 = await estado();
  check('C: gravando a partir do clique na Orbita', c1.isRec && c1.recOn && c1.vuVisivel, { timer: c1.timer });
  await page.screenshot({ path: `scratchpad/juice-ibar-shots/${motor}_C_orbita_gravando.png` });

  // ── D) GRAVAÇÃO LONGA: o card nasce AO VIVO no meio da gravação ─────────
  console.log('\n== D) gravacao longa (rotateSegment) com a Orbita aberta ==');
  await page.evaluate(() => rotateSegment()); // é o que o timer de 10min chama
  await page.waitForTimeout(900);
  const d1 = await page.evaluate(() => {
    const w = document.querySelector('.float-window');
    const c = w && w.querySelector('.card');
    return {
      janelas: document.querySelectorAll('.float-window').length,
      aoVivo: !!(c && c.querySelector('.badge.proc')),
      selo: c ? (c.querySelector('.badge.proc')?.textContent || '') : '',
      molduraAoVivo: !!(w && w.classList.contains('fl-ao-vivo')),
      aindaGravando: isRec,
    };
  });
  check('D: card ao vivo abriu como janela ainda durante a gravacao', d1.janelas === 1 && d1.aoVivo && d1.aindaGravando, d1);
  check('D: a moldura da janela mostra o "ao vivo" (o selo fica no cabecalho recolhido)', d1.molduraAoVivo, d1.molduraAoVivo);
  await page.screenshot({ path: `scratchpad/juice-ibar-shots/${motor}_D_orbita_aovivo.png` });
  await page.evaluate(() => stopRec());
  await page.waitForTimeout(2200);
  const d2 = await page.evaluate(() => {
    const w = document.querySelector('.float-window');
    const c = w && w.querySelector('.card');
    return { janelas: document.querySelectorAll('.float-window').length, texto: c ? c.querySelector('textarea').value.slice(0, 40) : null, selo: c ? !!c.querySelector('.badge.proc') : null };
  });
  check('D: a MESMA janela recebeu o texto e perdeu o selo de ao vivo', d2.janelas === 1 && !!d2.texto && d2.selo === false, d2);
  await page.evaluate(() => fecharOrbital());
  await page.waitForTimeout(500);

  // ── E) VOLTA PRA LISTA: nada mudou ──────────────────────────────────────
  console.log('\n== E) de volta a lista principal ==');
  const e0 = await estado();
  check('E: sem classe, z-index 100, sem janela sobrando', !e0.bodyClasse && e0.zIbar === '100' && e0.janelas.length === 0, { z: e0.zIbar, janelas: e0.janelas });
  await page.click('#btnRec');
  await page.waitForTimeout(1200);
  const e1 = await estado();
  check('E: gravacao da lista continua funcionando igual', e1.isRec && e1.recOn, { timer: e1.timer });
  await page.evaluate(() => cancelRec());
  await page.waitForTimeout(400);
  const e2 = await estado();
  check('E: cancelar volta ao repouso sem sobra', !e2.isRec && !e2.recOn && e2.janelas.length === 0, e2);

  console.log('\n== resumo ==');
  console.log('passou: ' + ok.length + ' | falhou: ' + falhas.length);
  if (falhas.length) console.log('FALHAS:\n - ' + falhas.join('\n - '));
  console.log('erros de console/pagina: ' + (erros.length ? '\n - ' + erros.join('\n - ') : 'nenhum'));
  await browser.close();
})();
