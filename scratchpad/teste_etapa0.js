// Teste da Etapa 0: janela flutuante nao pode sumir sem explicacao ao ser
// agendada por arrasto no calendario, e o Desfazer precisa reverter tudo.
const path=require('path');
const { chromium, webkit } = require('playwright-core');

const CHROMIUM_EXE = process.env.USERPROFILE + '\\AppData\\Local\\ms-playwright\\chromium-1232\\chrome-win64\\chrome.exe';
const WEBKIT_EXE = process.env.USERPROFILE + '\\AppData\\Local\\ms-playwright\\webkit-2336\\Playwright.exe';

async function run(engine, name){
  console.log('=== '+name+' ===');
  const browser = engine==='chromium'
    ? await chromium.launch({ executablePath: CHROMIUM_EXE, headless: true })
    : await webkit.launch({ executablePath: WEBKIT_EXE, headless: true });
  const page = await browser.newPage({ viewport: { width: 1280, height: 900 } });
  const consoleErrors = [];
  page.on('pageerror', e => consoleErrors.push('pageerror: '+e.message));
  page.on('console', msg => { if(msg.type()==='error') consoleErrors.push('console.error: '+msg.text()); });

  await page.goto('http://localhost:8010/index.html', { waitUntil: 'load' });
  await page.waitForTimeout(500);

  // Cria um card de teste e abre o calendario (visao Mes).
  const setup = await page.evaluate(() => {
    const cid = newEmptyCard(true);
    const card = document.getElementById(cid);
    const ta = card.querySelector('textarea');
    if (ta) { ta.value = 'Nota de teste Etapa 0'; }
    abrirCalendario();
    _flAbrirCard(cid);
    return { cid };
  });
  const cid = setup.cid;
  await page.waitForTimeout(400);

  // Confirma que a janela flutuante nasceu e pega a alca de 6 pontos (grip).
  const winSel = '#floatwin-'+cid;
  await page.waitForSelector(winSel, { timeout: 3000 });
  const handleBox = await page.locator(winSel+' .drag-handle').first().boundingBox();
  if (!handleBox) throw new Error('alca de 6 pontos nao encontrada na janela flutuante');

  // Pega uma celula do calendario (dia 15, por exemplo) como alvo de drop.
  const celInfo = await page.evaluate(() => {
    const cel = [..._calGradeEl.children].find(c => c.dataset.dia && _calValida(c.dataset.dia));
    const r = cel.getBoundingClientRect();
    return { dia: cel.dataset.dia, x: r.left + r.width/2, y: r.top + r.height/2 };
  });

  const startX = handleBox.x + handleBox.width/2, startY = handleBox.y + handleBox.height/2;
  await page.mouse.move(startX, startY);
  await page.mouse.down();
  // Movimento em varios passos, de verdade — nao so o estado final.
  const steps = 12;
  for (let i=1;i<=steps;i++){
    const x = startX + (celInfo.x-startX)*i/steps;
    const y = startY + (celInfo.y-startY)*i/steps;
    await page.mouse.move(x, y, { steps: 3 });
    await page.waitForTimeout(20);
  }
  // Confirma estado INTERMEDIARIO: cal-cel de alvo deve estar com .mira (ou
  // fl-drop-alvo), e a janela com a classe de arrastando.
  const meio = await page.evaluate((dia) => {
    const cel = document.querySelector('.cal-cel[data-dia="'+dia+'"]');
    return {
      celMira: cel ? cel.classList.contains('mira') : null,
      winArrastando: document.querySelector('.float-window.float-window-arrastando') ? true : false
    };
  }, celInfo.dia);
  console.log('estado intermediario:', JSON.stringify(meio));

  await page.mouse.up();
  await page.waitForTimeout(50);

  // Logo apos soltar: a janela NAO pode ja ter sumido do DOM (ainda esta
  // voando) -- ela deve continuar existindo por pelo menos alguns quadros.
  const logoApos = await page.evaluate((wsel) => !!document.querySelector(wsel), winSel);
  console.log('janela ainda existe logo apos soltar (deveria ser true):', logoApos);

  await page.waitForTimeout(500);

  const depoisDoVoo = await page.evaluate((wsel) => !!document.querySelector(wsel), winSel);
  console.log('janela sumiu depois do voo (deveria ser true):', !depoisDoVoo);

  const marcado = await page.evaluate((cid) => {
    const c = document.getElementById(cid);
    return { quando: c.dataset.quando, quandoHora: c.dataset.quandoHora };
  }, cid);
  console.log('card marcado:', JSON.stringify(marcado), '(esperado dia='+celInfo.dia+')');

  // O toast de desfazer deve estar visivel com o botao "Desfazer".
  const toastInfo = await page.evaluate(() => {
    const w = document.getElementById('toastWrap');
    const u = document.getElementById('toastUndo');
    return { on: w.classList.contains('on'), undoHidden: u.hidden, undoText: u.textContent };
  });
  console.log('toast desfazer:', JSON.stringify(toastInfo));

  // Clica em Desfazer.
  await page.click('#toastUndo');
  await page.waitForTimeout(500);

  const depoisDesfazer = await page.evaluate((cid, wsel) => {
    const c = document.getElementById(cid);
    return {
      quando: c.dataset.quando, quandoHora: c.dataset.quandoHora,
      janelaVoltou: !!document.querySelector(wsel)
    };
  }, cid, winSel);
  console.log('depois do desfazer (quando/quandoHora devem estar undefined, janelaVoltou true):', JSON.stringify(depoisDesfazer));

  console.log('erros de console:', consoleErrors.length ? JSON.stringify(consoleErrors) : 'nenhum');

  await browser.close();
}

(async () => {
  await run('chromium', 'CHROMIUM');
  await run('webkit', 'WEBKIT');
})().catch(e => { console.error('ERRO GERAL:', e); process.exit(1); });
