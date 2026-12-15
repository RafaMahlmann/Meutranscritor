// Teste da Etapa 3 (07/09/2026): X de excluir + alça de 6 pontos na visão Dia.
const { chromium, webkit } = require('playwright-core');

const CHROME_PATH = process.env.USERPROFILE + '\\AppData\\Local\\ms-playwright\\chromium-1232\\chrome-win64\\chrome.exe';
const WEBKIT_PATH = process.env.USERPROFILE + '\\AppData\\Local\\ms-playwright\\webkit-2336\\Playwright.exe';
const URL = 'http://localhost:8010/index.html';

function chaveHoje(){
  const d = new Date();
  return d.getFullYear() + '-' + String(d.getMonth()+1).padStart(2,'0') + '-' + String(d.getDate()).padStart(2,'0');
}

async function abrirDiaComNota(page, { hora, dur }) {
  return await page.evaluate(({ kk, hora, dur }) => {
    document.querySelectorAll('.card').forEach(c => c.remove());
    const id = newEmptyCard(true);
    const c = document.getElementById(id);
    c.dataset.sessionName = 'Nota do teste';
    c.dataset.quando = kk; c.dataset.quandoHora = hora; c.dataset.quandoDur = String(dur);
    abrirCalendario();
    _calDiaFoco = kk; _calVisao = 'dia';
    document.getElementById('calOverlay').dataset.visao = 'dia';
    _calPintar();
    return id;
  }, { kk: chaveHoje(), hora, dur });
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

  // ---- TESTE A: bloco de 9px (4 min a 60px/h) não mostra X, mesmo em foco ----
  const idA = await abrirDiaComNota(page, { hora: '09:00', dur: 4 });
  await page.waitForTimeout(300);
  const elA = '.cal-ev[data-cid="' + idA + '"]';
  await page.hover(elA);
  await page.waitForTimeout(150);
  const estadoA = await page.evaluate((sel) => {
    const el = document.querySelector(sel);
    const x = el.querySelector('.cal-ev-x');
    return { altura: el.getBoundingClientRect().height, mostraX: el.classList.contains('mostra-x'), xVisivel: x && getComputedStyle(x).display !== 'none' };
  }, elA);
  console.log('A (bloco de 9px nominal, hover):', JSON.stringify(estadoA));
  // O app tem um piso tipográfico (CAL_EV_MIN_PX=18) — uma nota de 4 min NUNCA
  // desenha 4px de verdade, desenha 18. O que importa pro teste é que 18 < 36
  // (limiar do X) e por isso ele nem existe, mesmo em hover.
  console.log('TESTE A RESULTADO:', (estadoA.altura < 36 && !estadoA.mostraX && !estadoA.xVisivel) ? 'PASSOU' : 'FALHOU');

  // ---- TESTE B: bloco alto (>36px) só mostra X quando focado/tocado, nunca em repouso ----
  const idB = await abrirDiaComNota(page, { hora: '10:00', dur: 60 });
  await page.waitForTimeout(300);
  const elB = '.cal-ev[data-cid="' + idB + '"]';
  const emRepouso = await page.evaluate((sel) => {
    const el = document.querySelector(sel);
    const x = el.querySelector('.cal-ev-x');
    return { mostraX: el.classList.contains('mostra-x'), opacidade: x ? getComputedStyle(x).opacity : null };
  }, elB);
  console.log('B0 (bloco alto, em repouso — X existe mas invisível):', JSON.stringify(emRepouso));
  await page.hover(elB);
  await page.waitForTimeout(350);
  const emHover = await page.evaluate((sel) => {
    const x = document.querySelector(sel).querySelector('.cal-ev-x');
    return { opacidade: getComputedStyle(x).opacity };
  }, elB);
  console.log('B1 (mesmo bloco, hover):', JSON.stringify(emHover));
  const bOk = emRepouso.mostraX && emRepouso.opacidade === '0' && parseFloat(emHover.opacidade) >= 0.98;
  console.log('TESTE B RESULTADO:', bOk ? 'PASSOU' : 'FALHOU');

  // ---- TESTE C: excluir pelo X usa paraLixeira (aparece na Lixeira, não some de vez) ----
  await page.click(elB + ' .cal-ev-x');
  await page.waitForTimeout(300);
  const estadoC = await page.evaluate((id) => {
    const c = document.getElementById(id);
    return { existeNoDom: !!c, naLixeira: c ? c.dataset.del === '1' : null, aindaNaGrade: !!document.querySelector('.cal-ev[data-cid="' + id + '"]') };
  }, idB);
  console.log('C (excluir pelo X):', JSON.stringify(estadoC));
  console.log('TESTE C RESULTADO:', (estadoC.existeNoDom && estadoC.naLixeira && !estadoC.aindaNaGrade) ? 'PASSOU' : 'FALHOU');

  // ---- TESTE D: clicar no CORPO (fora da alça) abre a nota, sem iniciar arrasto ----
  const idD = await abrirDiaComNota(page, { hora: '11:00', dur: 60 });
  await page.waitForTimeout(300);
  const elD = '.cal-ev[data-cid="' + idD + '"]';
  const rD = await page.$eval(elD + ' .cal-ev-corpo', el => { const r = el.getBoundingClientRect(); return { x: r.left + r.width/2, y: r.top + r.height/2 }; });
  // arrasta o CORPO por 100px -- não deve mudar a hora nem iniciar arrasto visual
  await page.mouse.move(rD.x, rD.y);
  await page.mouse.down();
  for (let i = 1; i <= 6; i++) { await page.mouse.move(rD.x, rD.y + 15*i); await page.waitForTimeout(25); }
  await page.mouse.up();
  await page.waitForTimeout(400);
  const estadoD = await page.evaluate((id) => ({
    horaDepois: document.getElementById(id) ? document.getElementById(id).dataset.quandoHora : 'SUMIU',
    janelaAberta: !!document.getElementById('floatwin-' + id),
  }), idD);
  console.log('D (arrastar o corpo, deve só abrir a nota):', JSON.stringify(estadoD));
  console.log('TESTE D RESULTADO:', (estadoD.horaDepois === '11:00' && estadoD.janelaAberta) ? 'PASSOU' : 'FALHOU');

  // ---- TESTE E: clicar e arrastar pela ALÇA nova reagenda sem abrir a nota ----
  if (estadoD.janelaAberta) await page.evaluate((id) => _flFecharJanela(id), idD);
  await page.waitForTimeout(300);
  await page.evaluate(() => _calPintar());
  await page.waitForTimeout(300);
  // ACHADO real testando (depois da Etapa 4): arrastar pra BAIXO por um
  // deslocamento fixo pode cair na doca (Etapa 4, o mesmo gesto que reagenda
  // também pode puxar pra fora) — a doca mora sempre no fundo do palco, então
  // arrastar pra CIMA nunca chega perto dela.
  const rE = await page.$eval(elD + ' .cal-ev-grip', el => { const r = el.getBoundingClientRect(); return { x: r.left + r.width/2, y: r.top + r.height/2 }; });
  await page.mouse.move(rE.x, rE.y);
  await page.mouse.down();
  for (let i = 1; i <= 6; i++) { await page.mouse.move(rE.x, rE.y - 8*i); await page.waitForTimeout(25); }
  await page.mouse.up();
  await page.waitForTimeout(400);
  const estadoE = await page.evaluate((id) => ({
    horaDepois: document.getElementById(id).dataset.quandoHora,
    janelaAberta: !!document.getElementById('floatwin-' + id),
  }), idD);
  console.log('E (arrastar pela alça, deve reagendar sem abrir):', JSON.stringify(estadoE));
  console.log('TESTE E RESULTADO:', (estadoE.horaDepois !== '11:00' && !estadoE.janelaAberta) ? 'PASSOU' : 'FALHOU');

  console.log('Erros de console/página:', erros.length ? erros.join(' | ') : '(nenhum)');
  await browser.close();
}

(async () => {
  await rodar('CHROMIUM', chromium, CHROME_PATH);
  await rodar('WEBKIT', webkit, WEBKIT_PATH);
})().catch(e => { console.error('ERRO GERAL:', e); process.exit(1); });
