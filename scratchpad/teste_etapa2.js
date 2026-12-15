// Teste da Etapa 2 (07/09/2026): abrir a hora — acordeão (largo) e gaveta (estreito).
const { chromium, webkit } = require('playwright-core');

const CHROME_PATH = process.env.USERPROFILE + '\\AppData\\Local\\ms-playwright\\chromium-1232\\chrome-win64\\chrome.exe';
const WEBKIT_PATH = process.env.USERPROFILE + '\\AppData\\Local\\ms-playwright\\webkit-2336\\Playwright.exe';
const URL = 'http://localhost:8010/index.html';

function chaveHoje(){
  const d = new Date();
  return d.getFullYear() + '-' + String(d.getMonth()+1).padStart(2,'0') + '-' + String(d.getDate()).padStart(2,'0');
}

async function montarCenario(page, n){
  return await page.evaluate(({n, kk}) => {
    const ids = [];
    for (let i=0;i<n;i++){
      const id = newEmptyCard(true);
      const c = document.getElementById(id);
      c.dataset.sessionName = 'Nota ' + i;
      c.dataset.quando = kk;
      const m = Math.round(i * (44 / Math.max(1,n)));
      const hh = String(16).padStart(2,'0'), mm = String(m).padStart(2,'0');
      c.dataset.quandoHora = hh + ':' + mm;
      c.dataset.quandoDur = String(4 + (i % 5) * 3);
      ids.push(id);
    }
    abrirCalendario();
    _calDiaFoco = kk;
    _calVisao = 'dia';
    document.getElementById('calOverlay').dataset.visao = 'dia';
    _calPintar();
    return ids;
  }, { n, kk: chaveHoje() });
}

async function rodar(nomeMotor, browserType, execPath){
  console.log('\n=== ' + nomeMotor + ' ===');
  const browser = await browserType.launch({ executablePath: execPath, headless: false });
  const page = await browser.newPage({ viewport: { width: 1280, height: 900 } });
  const erros = [];
  page.on('pageerror', e => erros.push('pageerror: ' + e.message));
  page.on('console', msg => { if (msg.type() === 'error') erros.push('console.error: ' + msg.text()); });
  await page.addInitScript(() => {
    localStorage.setItem('vox_onboarded', '1');
    localStorage.setItem('vox_intro_seen', '1');
    localStorage.setItem('vox_mic_granted', '1');
  });
  await page.goto(URL, { waitUntil: 'domcontentloaded' });
  await page.waitForTimeout(400);

  // ---- TESTE A: acordeão em tela larga ----
  await montarCenario(page, 8);
  await page.waitForTimeout(300);
  const estadoA0 = await page.evaluate(() => ({
    temExpand: !!document.querySelector('.cal-hlin[data-h="16"] .cal-hexp'),
    selo: document.querySelector('.cal-hlin[data-h="16"] .cal-hqtd')?.textContent,
    alturaAntes: document.querySelector('.cal-hlin[data-h="16"]').getBoundingClientRect().height,
  }));
  console.log('A0 (antes de abrir):', JSON.stringify(estadoA0));
  await page.click('.cal-hlin[data-h="16"] .cal-hexp');
  await page.waitForTimeout(500);
  const estadoA1 = await page.evaluate(() => ({
    horaAberta: _calHoraAberta,
    alturaDepois: document.querySelector('.cal-hlin[data-h="16"]').getBoundingClientRect().height,
    reguaFinaN: document.querySelectorAll('.cal-hlin[data-h="16"] .cal-hlin-fina').length,
    temResumo: !!document.getElementById('calDiaResumo'),
    blocosIndividuais: [...document.querySelectorAll('#calDiaEventos .cal-ev:not(.cal-ev-resumo)')].filter(el => +el.dataset.min >= 960 && +el.dataset.min < 1020).length,
  }));
  console.log('A1 (depois de abrir, largo):', JSON.stringify(estadoA1));
  const aOk = estadoA0.temExpand && estadoA0.selo === '8' && estadoA1.horaAberta === 16 &&
    estadoA1.alturaDepois > 250 && estadoA1.reguaFinaN === 11 && !estadoA1.temResumo && estadoA1.blocosIndividuais === 8;
  console.log('TESTE A RESULTADO:', aOk ? 'PASSOU' : 'FALHOU');

  // fecha de novo
  await page.click('.cal-hlin[data-h="16"] .cal-hexp');
  await page.waitForTimeout(500);
  const estadoAFechado = await page.evaluate(() => ({
    horaAberta: _calHoraAberta,
    altura: document.querySelector('.cal-hlin[data-h="16"]').getBoundingClientRect().height,
  }));
  console.log('A2 (fechou de novo):', JSON.stringify(estadoAFechado));
  console.log('TESTE A-FECHAR RESULTADO:', (estadoAFechado.horaAberta === null && estadoAFechado.altura < 100) ? 'PASSOU' : 'FALHOU');

  // ---- TESTE B: gaveta em tela estreita ----
  await page.setViewportSize({ width: 380, height: 800 });
  await page.waitForTimeout(300);
  await page.evaluate(() => _calPintar());
  await page.waitForTimeout(300);
  await page.click('.cal-hlin[data-h="16"] .cal-hexp');
  await page.waitForTimeout(500);
  const estadoB = await page.evaluate(() => ({
    horaAberta: _calHoraAberta,
    alturaHora16: document.querySelector('.cal-hlin[data-h="16"]').getBoundingClientRect().height,
    temResumo: !!document.getElementById('calDiaResumo'),
    gavetaVisivel: document.getElementById('calDiaGaveta')?.style.display,
    linhasGaveta: [...document.querySelectorAll('#calDiaGaveta .cal-gav-it')].length,
  }));
  console.log('B (gaveta aberta, estreito):', JSON.stringify(estadoB));
  const bOk = estadoB.horaAberta === 16 && estadoB.alturaHora16 < 100 && estadoB.temResumo &&
    estadoB.gavetaVisivel === 'flex' && estadoB.linhasGaveta === 8;
  console.log('TESTE B RESULTADO:', bOk ? 'PASSOU' : 'FALHOU');

  // fecha a gaveta pelo botão de fechar dela
  await page.click('#calDiaGaveta .cal-gav-fechar');
  await page.waitForTimeout(300);
  const estadoBFechado = await page.evaluate(() => ({
    horaAberta: _calHoraAberta,
    gavetaVisivel: document.getElementById('calDiaGaveta')?.style.display,
    temResumo: !!document.getElementById('calDiaResumo'),
    blocosIndividuais: [...document.querySelectorAll('#calDiaEventos .cal-ev:not(.cal-ev-resumo)')].filter(el => +el.dataset.min >= 960 && +el.dataset.min < 1020).length,
  }));
  console.log('B-fechar:', JSON.stringify(estadoBFechado));
  console.log('TESTE B-FECHAR RESULTADO:', (estadoBFechado.horaAberta === null && estadoBFechado.gavetaVisivel === 'none' && !estadoBFechado.temResumo && estadoBFechado.blocosIndividuais === 8) ? 'PASSOU' : 'FALHOU');

  await page.setViewportSize({ width: 1280, height: 900 });
  await page.waitForTimeout(300);
  await page.evaluate(() => _calPintar());

  // ---- TESTE C: limiar de 3 notas (2 notas não ganham botão) ----
  await page.evaluate(() => {
    // limpa cards de teste anteriores e cria só 2 às 17h
    document.querySelectorAll('.card').forEach(c => c.remove());
    const kk = _calDiaFoco;
    for (let i=0;i<2;i++){
      const id = newEmptyCard(true);
      const c = document.getElementById(id);
      c.dataset.quando = kk;
      c.dataset.quandoHora = '17:0' + i;
    }
    _calPintar();
  });
  await page.waitForTimeout(300);
  const estadoC = await page.evaluate(() => ({
    temExpand17: !!document.querySelector('.cal-hlin[data-h="17"] .cal-hexp'),
  }));
  console.log('C (2 notas, sem botão):', JSON.stringify(estadoC));
  console.log('TESTE C RESULTADO:', !estadoC.temExpand17 ? 'PASSOU' : 'FALHOU');

  // ---- TESTE D: regressão — arrastar e redimensionar um bloco continuam ok ----
  const idsD = await page.evaluate(() => {
    document.querySelectorAll('.card').forEach(c => c.remove());
    const kk = _calDiaFoco;
    const id = newEmptyCard(true);
    const c = document.getElementById(id);
    c.dataset.quando = kk; c.dataset.quandoHora = '10:00'; c.dataset.quandoDur = '30';
    _calPintar();
    return id;
  });
  await page.waitForTimeout(300);
  // redimensionar puxando a alça de baixo (.s) 60px pra baixo -> deve crescer a duração
  const evRect1 = await page.$eval('.cal-ev[data-cid="' + idsD + '"]', el => { const r = el.getBoundingClientRect(); return { top: r.top, bottom: r.bottom, left: r.left, width: r.width }; });
  await page.mouse.move(evRect1.left + evRect1.width/2, evRect1.bottom - 2);
  await page.mouse.down();
  await page.mouse.move(evRect1.left + evRect1.width/2, evRect1.bottom + 58, { steps: 8 });
  await page.mouse.up();
  await page.waitForTimeout(300);
  const durDepois = await page.evaluate((id) => document.getElementById(id).dataset.quandoDur, idsD);
  console.log('D (redimensionar, dur original 30):', durDepois);
  const dOk = durDepois && parseInt(durDepois, 10) > 30;
  console.log('TESTE D-REDIM RESULTADO:', dOk ? 'PASSOU' : 'FALHOU');

  // arrastar o bloco pra outro horário (pega no corpo, não na alça) — solta
  // num ponto ABSOLUTO calculado a partir da grade (meio-dia), não um delta
  // relativo: depois do redim o bloco mudou de altura/posição, e um delta
  // fixo podia ultrapassar a área rolável (achado real testando no WebKit).
  // ACHADO real testando: pegar o rect do bloco e SÓ DEPOIS zerar o scroll
  // invalida esse rect (tudo na coluna se desloca) — o clique inicial caía
  // fora do bloco e nem chegava a começar o arrasto. Zera o scroll PRIMEIRO,
  // mede os dois pontos DEPOIS, no mesmo estado de tela.
  // Etapa 3 (07/09) mudou a regra: o CORPO do bloco não arrasta mais, só a
  // alça de 6 pontos (lateral esquerda) — pegar o centro do bloco aqui
  // testaria um gesto que o app não aceita mais de propósito.
  const { evRect2, alvo12h } = await page.evaluate((cid) => {
    const rolo = document.getElementById('calDiaRolo');
    rolo.scrollTop = 0;
    const grip = document.querySelector('.cal-ev[data-cid="' + cid + '"] .cal-ev-grip');
    const r = grip.getBoundingClientRect();
    const g = document.getElementById('calDiaGrade').getBoundingClientRect();
    // Bem no meio da coluna — perto da borda esquerda cai na margem de trocar
    // de dia (achado real testando: x=g.left+20 caía em cima dela).
    // 11h, não 12h: a Etapa 4 pôs uma doca no fundo do palco, e mirar muito
    // mais abaixo do bloco (que começa às 10h) passava a cair nela.
    return {
      evRect2: { x: r.left + r.width/2, y: r.top + r.height/2 },
      alvo12h: { x: g.left + g.width/2, y: g.top + _calYDoMin(11*60) + 10 },
    };
  }, idsD);
  // Passo a passo com espera entre cada `move`, não `{steps:N}` de uma vez só:
  // achado real testando — sem dar tempo pro requestAnimationFrame do app
  // rodar entre os pontos, o pointerup podia chegar antes de _calArrDia.alvo
  // ser calculado nem uma vez (_calQuadroArrastoDia só roda por rAF).
  console.log('evRect2', evRect2, 'alvo12h', alvo12h);
  const noPonto = await page.evaluate(({x,y}) => {
    const el = document.elementFromPoint(x,y);
    return el ? { tag: el.tagName, cls: el.className, cid: el.dataset && el.dataset.cid } : null;
  }, evRect2);
  console.log('elemento no ponto de partida:', JSON.stringify(noPonto));
  await page.mouse.move(evRect2.x, evRect2.y);
  await page.mouse.down();
  for (let i = 1; i <= 10; i++) {
    await page.mouse.move(evRect2.x + (alvo12h.x - evRect2.x) * i / 10, evRect2.y + (alvo12h.y - evRect2.y) * i / 10);
    await page.waitForTimeout(30);
    const meio = await page.evaluate(() => { const a = _calArrDia; return a ? { moveu: a.moveu, x: a.x, y: a.y, alvo: a.alvo } : 'SEM _calArrDia'; });
    console.log('  passoD', i, JSON.stringify(meio));
  }
  await page.mouse.up();
  await page.waitForTimeout(400);
  const horaDepois = await page.evaluate((id) => document.getElementById(id).dataset.quandoHora, idsD);
  console.log('D (arrastar, hora original 10:00):', horaDepois);
  console.log('TESTE D-ARRASTAR RESULTADO:', (horaDepois && horaDepois !== '10:00') ? 'PASSOU' : 'FALHOU');

  console.log('Erros de console/página:', erros.length ? erros.join(' | ') : '(nenhum)');
  await browser.close();
}

(async () => {
  await rodar('CHROMIUM', chromium, CHROME_PATH);
  await rodar('WEBKIT', webkit, WEBKIT_PATH);
})().catch(e => { console.error('ERRO GERAL:', e); process.exit(1); });
