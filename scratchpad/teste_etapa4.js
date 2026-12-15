// Teste da Etapa 4 (07/09/2026): puxar uma ficha do calendário pra fora, virando flutuante.
const { chromium, webkit } = require('playwright-core');

const CHROME_PATH = process.env.USERPROFILE + '\\AppData\\Local\\ms-playwright\\chromium-1232\\chrome-win64\\chrome.exe';
const WEBKIT_PATH = process.env.USERPROFILE + '\\AppData\\Local\\ms-playwright\\webkit-2336\\Playwright.exe';
const URL = 'http://localhost:8010/index.html';

function chaveHoje(){
  const d = new Date();
  return d.getFullYear() + '-' + String(d.getMonth()+1).padStart(2,'0') + '-' + String(d.getDate()).padStart(2,'0');
}

async function arrastarAte(page, from, toXY, steps) {
  await page.mouse.move(from.x, from.y);
  await page.mouse.down();
  for (let i = 1; i <= steps; i++) {
    await page.mouse.move(from.x + (toXY[0]-from.x)*i/steps, from.y + (toXY[1]-from.y)*i/steps);
    await page.waitForTimeout(30);
  }
  await page.mouse.up();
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

  // ========== TESTE DIA: puxar um .cal-ev pela alça até a doca ==========
  const kk = chaveHoje();
  const idDia = await page.evaluate((kk) => {
    document.querySelectorAll('.card').forEach(c => c.remove());
    const id = newEmptyCard(true);
    const c = document.getElementById(id);
    c.dataset.sessionName = 'Nota do dia';
    c.dataset.quando = kk; c.dataset.quandoHora = '10:00'; c.dataset.quandoDur = '60';
    abrirCalendario();
    _calDiaFoco = kk; _calVisao = 'dia';
    document.getElementById('calOverlay').dataset.visao = 'dia';
    _calPintar();
    return id;
  }, kk);
  await page.waitForTimeout(300);
  const gripRect = await page.$eval('.cal-ev[data-cid="' + idDia + '"] .cal-ev-grip', el => { const r = el.getBoundingClientRect(); return { x: r.left+r.width/2, y: r.top+r.height/2 }; });
  const docaAlvo = await page.evaluate(() => { const r = document.getElementById('calPalco').getBoundingClientRect(); return [r.left+r.width/2, r.bottom-30]; });
  await arrastarAte(page, gripRect, docaAlvo, 10);
  await page.waitForTimeout(500);
  const estadoDia = await page.evaluate((id) => {
    const c = document.getElementById(id);
    return {
      quando: c.dataset.quando, quandoHora: c.dataset.quandoHora,
      janelaAberta: !!document.getElementById('floatwin-' + id),
      abertaFora: !!document.querySelector('.cal-ev[data-cid="' + id + '"].aberta-fora'),
    };
  }, idDia);
  console.log('DIA (puxar pra fora pela alça):', JSON.stringify(estadoDia));
  const diaOk = estadoDia.quando === kk && estadoDia.quandoHora === '10:00' && estadoDia.janelaAberta && estadoDia.abertaFora;
  console.log('TESTE DIA RESULTADO:', diaOk ? 'PASSOU' : 'FALHOU');

  // Fecha a janela e confirma que a marca "aberta em outro lugar" some
  await page.evaluate((id) => _flFecharJanela(id), idDia);
  await page.waitForTimeout(400);
  const semJanela = await page.evaluate((id) => !!document.querySelector('.cal-ev[data-cid="' + id + '"].aberta-fora'), idDia);
  console.log('DIA (depois de fechar, aberta-fora deve sumir):', semJanela);
  console.log('TESTE DIA-FECHAR RESULTADO:', !semJanela ? 'PASSOU' : 'FALHOU');

  // ========== TESTE MÊS: puxar uma .cal-fita pelo corpo até a doca ==========
  const idMes = await page.evaluate(() => {
    document.querySelectorAll('.card').forEach(c => c.remove());
    const id = newEmptyCard(true);
    const c = document.getElementById(id);
    c.dataset.sessionName = 'Nota do mês';
    const hoje = new Date();
    const dia15 = new Date(hoje.getFullYear(), hoje.getMonth(), 15);
    const kk = dia15.getFullYear() + '-' + String(dia15.getMonth()+1).padStart(2,'0') + '-15';
    c.dataset.quando = kk;
    _calVisao = 'mes';
    document.getElementById('calOverlay').dataset.visao = 'mes';
    _calPintar();
    return { id, kk };
  });
  await page.waitForTimeout(300);
  const fitaRect = await page.$eval('.cal-fita[data-cid="' + idMes.id + '"]', el => { const r = el.getBoundingClientRect(); return { x: r.left+r.width/2, y: r.top+r.height/2 }; });
  const docaAlvo2 = await page.evaluate(() => { const r = document.getElementById('calPalco').getBoundingClientRect(); return [r.left+r.width/2, r.bottom-30]; });
  await arrastarAte(page, fitaRect, docaAlvo2, 10);
  await page.waitForTimeout(500);
  const estadoMes = await page.evaluate(({id, kk}) => {
    const c = document.getElementById(id);
    return {
      quando: c.dataset.quando,
      esperado: kk,
      janelaAberta: !!document.getElementById('floatwin-' + id),
      abertaFora: !!document.querySelector('.cal-fita[data-cid="' + id + '"].aberta-fora'),
    };
  }, idMes);
  console.log('MES (puxar pra fora pelo corpo):', JSON.stringify(estadoMes));
  const mesOk = estadoMes.quando === estadoMes.esperado && estadoMes.janelaAberta && estadoMes.abertaFora;
  console.log('TESTE MES RESULTADO:', mesOk ? 'PASSOU' : 'FALHOU');

  // Regressão: dentro da grade, o mesmo gesto (corpo, sem doca) continua reagendando
  await page.evaluate((id) => { if (document.getElementById('floatwin-' + id)) _flFecharJanela(id); }, idMes.id);
  await page.waitForTimeout(300);
  await page.evaluate(() => _calPintar());
  await page.waitForTimeout(300);
  const fitaRect2 = await page.$eval('.cal-fita[data-cid="' + idMes.id + '"]', el => { const r = el.getBoundingClientRect(); return { x: r.left+r.width/2, y: r.top+r.height/2 }; });
  // alvo: uma célula vizinha, bem dentro da grade (não perto da doca)
  const celAlvo = await page.evaluate(() => {
    const cels = [...document.querySelectorAll('#calGrade .cal-cel:not(.fora)')];
    const c = cels[10];
    const r = c.getBoundingClientRect();
    return { x: r.left + r.width/2, y: r.top + r.height/2, dia: c.dataset.dia };
  });
  await arrastarAte(page, fitaRect2, [celAlvo.x, celAlvo.y], 10);
  await page.waitForTimeout(400);
  const estadoRegressao = await page.evaluate((id) => document.getElementById(id).dataset.quando, idMes.id);
  console.log('MES-REGRESSAO (reagendar dentro da grade, esperado ' + celAlvo.dia + '):', estadoRegressao);
  console.log('TESTE MES-REGRESSAO RESULTADO:', (estadoRegressao === celAlvo.dia) ? 'PASSOU' : 'FALHOU');

  console.log('Erros de console/página:', erros.length ? erros.join(' | ') : '(nenhum)');
  await browser.close();
}

(async () => {
  await rodar('CHROMIUM', chromium, CHROME_PATH);
  await rodar('WEBKIT', webkit, WEBKIT_PATH);
})().catch(e => { console.error('ERRO GERAL:', e); process.exit(1); });
