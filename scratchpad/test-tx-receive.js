const { chromium, webkit } = require('playwright-core');

const URL = 'http://127.0.0.1:8843/index.html';

async function run(browserType, name, launchOpts = {}) {
  console.log(`\n=== ${name} ===`);
  const browser = await browserType.launch({ headless: true, ...launchOpts });
  const context = await browser.newContext();
  await context.grantPermissions(['camera']);
  await context.addInitScript(() => {
    localStorage.setItem('vox_mic_granted', '1');
    localStorage.setItem('vox_onboarded', '1');
  });
  const page = await context.newPage();
  const errors = [];
  page.on('pageerror', e => errors.push('PAGEERROR: ' + e.message));
  page.on('console', m => { if (m.type() === 'error') errors.push('CONSOLE: ' + m.text()); });

  await page.goto(URL);
  await page.waitForTimeout(1500);

  // --- gera um card de transferencia real, extrai o link, fecha ---
  const genResult = await page.evaluate(async () => {
    // cria um card de teste com texto
    const id = 'testcard_' + Date.now();
    const cl = document.getElementById('cardList') || document.querySelector('.card-list, #cards, #cardsList');
    // Usa a funcao interna de criar card se existir
    if (typeof newEmptyCard === 'function') { newEmptyCard(); }
    await new Promise(r => setTimeout(r, 300));
    const cards = document.querySelectorAll('.card');
    if (!cards.length) return { ok: false, reason: 'sem cards' };
    const card = cards[0];
    const ta = card.querySelector('textarea');
    if (!ta) return { ok: false, reason: 'sem textarea' };
    ta.value = 'teste de transferencia via receber-in-app ' + Date.now();
    ta.dispatchEvent(new Event('input', { bubbles: true }));
    await new Promise(r => setTimeout(r, 200));
    const secure = window.isSecureContext;
    if (typeof openTransferPanel !== 'function') return { ok: false, reason: 'openTransferPanel ausente' };
    openTransferPanel(card.id);
    await new Promise(r => setTimeout(r, 200));
    const modalHtml = document.getElementById('txOverlay')?.innerHTML || '(sem overlay)';
    if (typeof txGenerate !== 'function') return { ok: false, reason: 'txGenerate ausente' };
    await txGenerate(card.id);
    await new Promise(r => setTimeout(r, 300));
    const resultHtml = document.getElementById('txResult')?.innerHTML || '(sem txResult)';
    if (typeof _txState === 'undefined' || !_txState) return { ok: false, reason: 'sem _txState apos gerar', secure, taValue: ta.value, modalHtml: modalHtml.slice(0,300), resultHtml: resultHtml.slice(0,300) };
    const link = _txState.linkUrl || _txState.urls[0];
    if (typeof closeTxOverlay === 'function') closeTxOverlay();
    return { ok: true, link, cardId: card.id };
  });
  console.log('gerar link de transferencia:', JSON.stringify(genResult));
  if (!genResult.ok) { errors.push('FALHA AO GERAR LINK: ' + genResult.reason); }

  let pasteResult = null;
  if (genResult.ok) {
    // --- fluxo de colar: abre o painel de receber, cola o link, clica Receber ---
    pasteResult = await page.evaluate(async (link) => {
      if (typeof abrirReceberTransferencia !== 'function') return { ok: false, reason: 'abrirReceberTransferencia ausente' };
      abrirReceberTransferencia();
      await new Promise(r => setTimeout(r, 150));
      const inp = document.getElementById('txpRxColar');
      if (!inp) return { ok: false, reason: 'campo txpRxColar ausente' };
      inp.value = link;
      if (typeof txpReceberColado !== 'function') return { ok: false, reason: 'txpReceberColado ausente' };
      txpReceberColado();
      await new Promise(r => setTimeout(r, 300));
      const title = document.querySelector('.tx-title')?.textContent || '';
      return { ok: true, title };
    }, genResult.link);
    console.log('colar link e receber:', JSON.stringify(pasteResult));
    if (!pasteResult.ok || !/recebid/i.test(pasteResult.title)) {
      errors.push('FALHA NO FLUXO DE COLAR: ' + JSON.stringify(pasteResult));
    }
    await page.evaluate(() => { if (typeof closeTxOverlay === 'function') closeTxOverlay(); });
  }

  // --- erro: link invalido colado ---
  const badResult = await page.evaluate(async () => {
    abrirReceberTransferencia();
    await new Promise(r => setTimeout(r, 100));
    const inp = document.getElementById('txpRxColar');
    inp.value = 'https://exemplo.com/nao-e-transferencia';
    txpReceberColado();
    await new Promise(r => setTimeout(r, 150));
    return document.getElementById('txpRxColar') ? 'campo ainda visivel (correto, painel nao mudou de tela)' : 'campo sumiu (inesperado)';
  });
  console.log('link invalido colado:', badResult);

  // --- fluxo de camera: abrir prompt, ativar, ver se video inicia sem erro ---
  const camResult = await page.evaluate(async () => {
    if (typeof _txpRxCameraPrompt !== 'function') return { ok: false, reason: 'camera fn ausente' };
    _txpRxCameraPrompt();
    await new Promise(r => setTimeout(r, 100));
    const hasPromptBtn = !!document.querySelector('.tx-modal .tx-btn.primary');
    _txpRxCameraStart();
    await new Promise(r => setTimeout(r, 1200));
    const video = document.getElementById('txpRxVideo');
    const hasNativeDetector = 'BarcodeDetector' in window;
    const jsqrLoaded = typeof window.jsQR === 'function';
    const streamActive = typeof _txpRxCamStream !== 'undefined' && !!_txpRxCamStream;
    if (typeof closeTxOverlay === 'function') closeTxOverlay();
    return { ok: true, hasPromptBtn, videoPresent: !!video, hasNativeDetector, jsqrLoaded, streamActive };
  });
  console.log('fluxo de camera:', JSON.stringify(camResult));

  await context.close();
  await browser.close();

  if (errors.length) {
    console.log('ERROS DE CONSOLE/PAGINA:');
    errors.forEach(e => console.log('  ' + e));
  } else {
    console.log('sem erros de console/pagina');
  }
  return errors.length === 0 && genResult.ok && pasteResult?.ok;
}

(async () => {
  const okChromium = await run(chromium, 'CHROMIUM (camera fake device)', {
    executablePath: 'C:\\Users\\xrafa\\AppData\\Local\\ms-playwright\\chromium-1232\\chrome-win64\\chrome.exe',
    args: ['--use-fake-device-for-media-stream', '--use-fake-ui-for-media-stream']
  });
  const okWebkit = await run(webkit, 'WEBKIT', {
    executablePath: 'C:\\Users\\xrafa\\AppData\\Local\\ms-playwright\\webkit-2336\\Playwright.exe'
  });
  console.log('\n=== RESUMO ===');
  console.log('chromium:', okChromium ? 'OK' : 'FALHOU');
  console.log('webkit:', okWebkit ? 'OK' : 'FALHOU');
  process.exit(okChromium && okWebkit ? 0 : 1);
})();
