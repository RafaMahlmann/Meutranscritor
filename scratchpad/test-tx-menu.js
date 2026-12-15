const { chromium } = require('playwright-core');
const URL = 'http://127.0.0.1:8843/index.html';

(async () => {
  const browser = await chromium.launch({
    headless: true,
    executablePath: 'C:\\Users\\xrafa\\AppData\\Local\\ms-playwright\\chromium-1232\\chrome-win64\\chrome.exe'
  });
  const context = await browser.newContext();
  await context.addInitScript(() => {
    localStorage.setItem('vox_mic_granted', '1');
    localStorage.setItem('vox_onboarded', '1');
  });
  const page = await context.newPage();
  const errors = [];
  page.on('pageerror', e => errors.push('PAGEERROR: ' + e.message));
  page.on('console', m => { if (m.type() === 'error') errors.push('CONSOLE: ' + m.text()); });

  await page.goto(URL);
  await page.waitForTimeout(1000);

  // clique real no menu Mais -> Receber transferencia
  await page.click('#btnHdMore');
  await page.waitForTimeout(200);
  await page.click('#btnTxReceber');
  await page.waitForTimeout(200);
  const afterClickTitle = await page.textContent('.tx-title').catch(() => null);
  console.log('titulo apos clique real no menu:', afterClickTitle);

  // campo vazio -> deve mostrar toast de erro, painel continua aberto
  await page.click('#txOverlay .tx-btn.primary');
  await page.waitForTimeout(200);
  const toastVisible = await page.evaluate(() => document.getElementById('toastWrap')?.classList.contains('on'));
  const toastMsg = await page.evaluate(() => document.getElementById('toastMsg')?.textContent);
  console.log('campo vazio -> toast visivel:', toastVisible, '| msg:', toastMsg);

  // troca pra ingles e reabre o painel
  await page.evaluate(() => { setLang('en'); });
  await page.waitForTimeout(200);
  await page.evaluate(() => { closeTxOverlay(); abrirReceberTransferencia(); });
  await page.waitForTimeout(200);
  const enTitle = await page.textContent('.tx-title').catch(() => null);
  const enSub = await page.textContent('.tx-sub').catch(() => null);
  const enBtn = await page.textContent('#txOverlay .tx-btn.primary').catch(() => null);
  console.log('EN titulo:', enTitle, '| sub:', enSub, '| botao:', enBtn);

  console.log(errors.length ? 'ERROS:\n' + errors.join('\n') : 'sem erros de console/pagina');

  await browser.close();
})();
