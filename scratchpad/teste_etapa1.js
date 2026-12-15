// Teste da Etapa 1 (07/09/2026): duas alças na janela flutuante do calendário.
// Roda em Chromium e WebKit locais (playwright-core + binários já baixados).
const path=require('path');
const { chromium, webkit } = require('playwright-core');

const CHROME_PATH = process.env.USERPROFILE + '\\AppData\\Local\\ms-playwright\\chromium-1232\\chrome-win64\\chrome.exe';
const WEBKIT_PATH = process.env.USERPROFILE + '\\AppData\\Local\\ms-playwright\\webkit-2336\\Playwright.exe';
const URL = 'http://localhost:8010/index.html';

async function prepararCard(page){
  // Cria um card em branco direto pelas funções internas (bypassa onboarding/UI).
  return await page.evaluate(() => {
    localStorage.setItem('vox_onboarded','1');
    const id = newEmptyCard(true);
    const card = document.getElementById(id);
    if (card) {
      card.dataset.sessionName = 'Nota de teste';
      const ta = card.querySelector('textarea');
      if (ta) ta.value = 'Conteúdo de teste da Etapa 1';
    }
    return id;
  });
}

async function abrirNoCalendario(page, id){
  return await page.evaluate((id) => {
    abrirCalendario();
    _flAbrirCard(id, document.getElementById(id) || document.body);
    return {
      calAberto: _calAberto(),
      temHandleCal: !!document.querySelector('#floatwin-' + CSS.escape(id) + ' .drag-handle-cal'),
      temHandleGrip: !!document.querySelector('#floatwin-' + CSS.escape(id) + ' .drag-handle'),
    };
  }, id);
}

function rect(page, sel){
  return page.$eval(sel, el => { const r = el.getBoundingClientRect(); return {x:r.x,y:r.y,w:r.width,h:r.height}; });
}

async function arrastar(page, fromSel, toXY, { steps = 12 } = {}){
  const r = await rect(page, fromSel);
  const x0 = r.x + r.w/2, y0 = r.y + r.h/2;
  await page.mouse.move(x0, y0);
  await page.mouse.down();
  const [tx, ty] = toXY;
  for (let i=1;i<=steps;i++){
    await page.mouse.move(x0 + (tx-x0)*i/steps, y0 + (ty-y0)*i/steps);
    await page.waitForTimeout(16);
  }
  await page.mouse.up();
}

async function rodar(nomeMotor, browserType, execPath){
  console.log('\n=== ' + nomeMotor + ' ===');
  const browser = await browserType.launch({ executablePath: execPath, headless: false });
  const page = await browser.newPage({ viewport: { width: 1280, height: 900 } });
  const consoleErros = [];
  page.on('pageerror', e => consoleErros.push('pageerror: ' + e.message));
  page.on('console', msg => { if (msg.type() === 'error') consoleErros.push('console.error: ' + msg.text()); });
  // Sem isto o vídeo de introdução (#vintroOverlay) nasce fullscreen e engole
  // todo clique — a checagem que decide mostrá-lo roda no load, antes de
  // qualquer page.evaluate() feito DEPOIS do goto conseguir chegar a tempo.
  await page.addInitScript(() => { localStorage.setItem('vox_onboarded', '1'); localStorage.setItem('vox_intro_seen', '1'); localStorage.setItem('vox_mic_granted', '1'); });

  // 'load' trava no WebKit por causa do <video preload="auto"> do intro —
  // domcontentloaded + uma folga já basta pro app estar pronto.
  await page.goto(URL, { waitUntil: 'domcontentloaded' });
  await page.waitForTimeout(400);

  // ---- TESTE 1: alça de 6 pontos NUNCA marca, mesmo passando por cima da grade inteira ----
  const id1 = await prepararCard(page);
  const info1 = await abrirNoCalendario(page, id1);
  console.log('T1 setup:', JSON.stringify(info1));
  await page.waitForTimeout(500);

  const gridRect = await rect(page, '#calGrade');
  // arrasta pela alça de 6 pontos de ponta a ponta da grade inteira
  await arrastar(page, '#floatwin-' + id1 + ' .drag-handle', [gridRect.x + gridRect.w - 20, gridRect.y + gridRect.h - 20]);
  await page.waitForTimeout(300);
  const depois1 = await page.evaluate((id) => {
    const c = document.getElementById(id);
    return { quando: c ? c.dataset.quando : undefined, janelaExiste: !!document.getElementById('floatwin-' + id), temRecibo: !!document.querySelector('.toast-desfazer, [class*="recibo"]') };
  }, id1);
  console.log('T1 (grip sobre grade inteira, nunca deve marcar):', JSON.stringify(depois1));
  const t1ok = depois1.quando === undefined && depois1.janelaExiste === true;
  console.log('T1 RESULTADO:', t1ok ? 'PASSOU' : 'FALHOU');

  // ---- TESTE 2: alça nova marca ao soltar dentro da grade ----
  const antesPos = await rect(page, '#floatwin-' + id1);
  const celAlvo = await page.evaluate(() => {
    const c = document.querySelector('#calGrade .cal-cel:not(.fora)');
    const r = c.getBoundingClientRect();
    return { x: r.x + r.width/2, y: r.y + r.height/2, dia: c.dataset.dia };
  });
  await arrastar(page, '#floatwin-' + id1 + ' .drag-handle-cal', [celAlvo.x, celAlvo.y]);
  await page.waitForTimeout(500);
  const depois2 = await page.evaluate((id) => {
    const c = document.getElementById(id);
    return { quando: c ? c.dataset.quando : undefined, janelaExiste: !!document.getElementById('floatwin-' + id) };
  }, id1);
  console.log('T2 (alça nova solta em cima da grade, deve marcar):', JSON.stringify(depois2), 'alvo dia=' + celAlvo.dia);
  const t2ok = depois2.quando === celAlvo.dia && depois2.janelaExiste === false;
  console.log('T2 RESULTADO:', t2ok ? 'PASSOU' : 'FALHOU');

  // ---- TESTE 3: alça nova solta FORA da grade -> não marca e volta pro lugar ----
  const id3 = await prepararCard(page);
  await page.evaluate((id) => { _flAbrirCard(id, document.body); }, id3);
  await page.waitForTimeout(400);
  const antesPos3 = await rect(page, '#floatwin-' + id3);
  // ponto fora da grade: bem no topo da tela, fora do #calPalco
  await arrastar(page, '#floatwin-' + id3 + ' .drag-handle-cal', [10, 10]);
  await page.waitForTimeout(500);
  const depoisPos3 = await rect(page, '#floatwin-' + id3);
  const depois3dados = await page.evaluate((id) => {
    const c = document.getElementById(id);
    return { quando: c ? c.dataset.quando : undefined };
  }, id3);
  const voltou = Math.abs(antesPos3.x - depoisPos3.x) < 2 && Math.abs(antesPos3.y - depoisPos3.y) < 2;
  console.log('T3 (alça nova solta fora, deve voltar):', JSON.stringify({ antesPos3, depoisPos3, dados: depois3dados }));
  const t3ok = voltou && depois3dados.quando === undefined;
  console.log('T3 RESULTADO:', t3ok ? 'PASSOU' : 'FALHOU');

  // ---- TESTE 4: Fluxograma/Órbita não regrediram (sem alça nova, grip ainda move) ----
  const id4 = await prepararCard(page);
  const info4 = await page.evaluate((id) => {
    fecharCalendario();
    abrirFluxograma();
    _flAbrirCard(id, document.body);
    return {
      temHandleCal: !!document.querySelector('#floatwin-' + id + ' .drag-handle-cal'),
      temHandleGrip: !!document.querySelector('#floatwin-' + id + ' .drag-handle'),
    };
  }, id4);
  console.log('T4 (Fluxograma, sem alça nova):', JSON.stringify(info4));
  await page.waitForTimeout(300);
  const posAntes4 = await rect(page, '#floatwin-' + id4);
  await arrastar(page, '#floatwin-' + id4 + ' .drag-handle', [posAntes4.x + 150, posAntes4.y + 100]);
  await page.waitForTimeout(300);
  const posDepois4 = await rect(page, '#floatwin-' + id4);
  const moveuNoFluxograma = Math.abs(posAntes4.x - posDepois4.x) > 50 || Math.abs(posAntes4.y - posDepois4.y) > 50;
  console.log('T4 RESULTADO:', (!info4.temHandleCal && info4.temHandleGrip && moveuNoFluxograma) ? 'PASSOU' : 'FALHOU');

  // ---- TESTE 5: Órbita não regrediu (sem alça nova) ----
  const id5 = await prepararCard(page);
  const info5 = await page.evaluate((id) => {
    fecharFluxograma();
    abrirOrbital();
    _flAbrirCard(id, document.body);
    return {
      temHandleCal: !!document.querySelector('#floatwin-' + id + ' .drag-handle-cal'),
      temHandleGrip: !!document.querySelector('#floatwin-' + id + ' .drag-handle'),
    };
  }, id5);
  console.log('T5 (Órbita, sem alça nova):', JSON.stringify(info5));
  console.log('T5 RESULTADO:', (!info5.temHandleCal && info5.temHandleGrip) ? 'PASSOU' : 'FALHOU');

  console.log('Erros de console/página:', consoleErros.length ? consoleErros.join(' | ') : '(nenhum)');

  await browser.close();
}

(async () => {
  await rodar('CHROMIUM', chromium, CHROME_PATH);
  await rodar('WEBKIT', webkit, WEBKIT_PATH);
})().catch(e => { console.error('ERRO GERAL:', e); process.exit(1); });
