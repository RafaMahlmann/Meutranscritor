const path = require('path');
const pw = require('playwright-core');

async function roda(nome, tipo, exe) {
  console.log('\n========== ' + nome + ' ==========');
  const b = await tipo.launch({ executablePath: exe });
  const c = await b.newContext({ viewport: { width: 1280, height: 860 } });
  await c.addInitScript(() => {
    localStorage.setItem('vox_mic_granted', '1'); localStorage.setItem('vox_onboarded', '1');
    localStorage.setItem('vox_intro_seen', '1'); localStorage.setItem('vox_tx_tut', '1');
  });
  const page = await c.newPage();
  const erros = [];
  page.on('pageerror', e => erros.push('pageerror: ' + e.message));
  page.on('console', m => { if (m.type() === 'error') erros.push('console: ' + m.text().slice(0, 150)); });
  await page.goto('http://localhost:8010/index.html', { waitUntil: 'domcontentloaded' });
  await page.waitForTimeout(1500);

  const dados = await page.evaluate(async () => {
    const palavras = ['alfa','bravo','charlie','delta','eco','fox','golf','hotel','india','julia','kilo','lima'];
    let texto = '';
    for (let i = 0; i < 1400; i++) texto += palavras[(i * 13 + i * i * 7) % palavras.length] + '-' + i + ' ';
    const id = addCard(texto, null, 0, 'texto', '', true, null, null, [], '', 'livre', false, '');
    saveHistory();
    const { b64, flags } = await buildTransferPayload(document.getElementById(id), '');
    const r = _txUrls(b64, flags);
    return { urls: r.urls, linkUnico: r.linkUrl, texto, n: r.urls.length };
  });

  console.log('1) SELO DE INTEIREZA: link unico completo mostra "Texto completo · N letras"');
  await page.goto('http://localhost:8010/index.html' + dados.linkUnico.slice(dados.linkUnico.indexOf('#')), { waitUntil: 'domcontentloaded' });
  await page.waitForTimeout(1800);
  console.log('   ', JSON.stringify(await page.evaluate(() => ({
    selo: (document.querySelector('.tx-selo-ok') || {}).textContent || null,
    avisoDeCorte: !!document.querySelector('.tx-preview-corte'),
    ofereceAdicionar: !!document.querySelector('button[onclick="txAccept()"]')
  }))));

  console.log('2) SELO com remontagem: 6 partes viram "remontado de 6 partes"');
  await page.evaluate(() => { localStorage.removeItem('vox_txrx'); closeTxOverlay(); });
  for (let i = 0; i < dados.urls.length; i++) {
    await page.goto('http://localhost:8010/index.html' + dados.urls[i].slice(dados.urls[i].indexOf('#')), { waitUntil: 'domcontentloaded' });
    await page.waitForTimeout(700);
  }
  console.log('   ', JSON.stringify(await page.evaluate(() => ({
    selo: (document.querySelector('.tx-selo-ok') || {}).textContent || null
  }))));

  console.log('3) FAIXA INVALIDA: "parte 9 de 3" e' + ' recusado (antes entrava na fila e cortava o texto)');
  console.log('   ', JSON.stringify(await page.evaluate(() => {
    localStorage.removeItem('vox_txrx'); closeTxOverlay();
    const ok = handleTransferHash('#vox=1.co.zzzz.9.3.AAAA');
    const fila = Object.keys(JSON.parse(localStorage.getItem('vox_txrx') || '{}')).length;
    return { tratou: ok, entrouNaFila: fila > 0, mostrouProgresso: !!document.querySelector('.tx-progress') };
  })));

  console.log('4) FALHA HONESTA: link corrompido nao deixa mais janela vazia com cara de sucesso');
  console.log('   ', JSON.stringify(await page.evaluate(async () => {
    closeTxOverlay();
    handleTransferHash('#vox=1.co.yyyy.1.1.ZZZZinvalido___');
    await new Promise(r => setTimeout(r, 300));
    const titulo = (document.querySelector('#txOverlay .tx-title') || {}).textContent || '';
    return {
      tituloDiz: titulo,
      ehTelaDeErro: titulo.includes('Não consegui abrir'),
      temExplicacao: !!document.querySelector('#txOverlay .tx-sub'),
      naoOfereceAdicionar: !document.querySelector('button[onclick="txAccept()"]')
    };
  })));

  console.log('5) TERMINAR DEPOIS tem depois: reabrir "Receber" mostra a transferencia pela metade');
  console.log('   ', JSON.stringify(await page.evaluate((u) => {
    localStorage.removeItem('vox_txrx'); closeTxOverlay();
    handleTransferHash(u.slice(u.indexOf('#')));       // recebe 1 parte de 6
    closeTxOverlay();                                   // "terminar depois"
    abrirReceberTransferencia();                        // reabre do menu
    return {
      voltouProProgresso: !!document.querySelector('.tx-progress'),
      textoProgresso: (document.querySelector('.tx-progress') || {}).textContent || null,
      temDescartar: !!document.querySelector('button[onclick="txDescartarPartes()"]')
    };
  }, dados.urls[0])));

  console.log('6) DESCARTAR limpa a fila e nao cria card nenhum');
  console.log('   ', JSON.stringify(await page.evaluate(() => {
    const antes = document.querySelectorAll('#cardsList .card:not(.proc-card)').length;
    txDescartarPartes();
    return {
      filaVazia: !localStorage.getItem('vox_txrx'),
      cardsIguais: document.querySelectorAll('#cardsList .card:not(.proc-card)').length === antes
    };
  })));

  console.log('7) REGRESSAO DO MEU HOTFIX: falha de camera no meio NAO apaga mais o progresso');
  console.log('   ', JSON.stringify(await page.evaluate(async (u) => {
    localStorage.removeItem('vox_txrx'); closeTxOverlay();
    handleTransferHash(u.slice(u.indexOf('#')));   // 1 de 6 na fila
    _txpRxViaCamera = true;
    // força getUserMedia a falhar, como num aparelho sem camera/permissao.
    // No WebKit headless navigator.mediaDevices nem existe — a falha e' a
    // mesma na pratica (o try/catch do app pega os dois casos).
    let restaurar = () => {};
    if (navigator.mediaDevices && navigator.mediaDevices.getUserMedia) {
      const orig = navigator.mediaDevices.getUserMedia;
      navigator.mediaDevices.getUserMedia = () => Promise.reject(new Error('sem camera'));
      restaurar = () => { navigator.mediaDevices.getUserMedia = orig; };
    }
    await _txpRxCameraStart();
    restaurar();
    return {
      continuaMostrandoProgresso: !!document.querySelector('.tx-progress'),
      textoProgresso: (document.querySelector('.tx-progress') || {}).textContent || null,
      partesSobreviveram: Object.keys(JSON.parse(localStorage.getItem('vox_txrx') || '{}')).length
    };
  }, dados.urls[0])));

  console.log('  erros:', erros.length ? JSON.stringify(erros.slice(0, 6)) : '(nenhum)');
  await b.close();
  return erros.length;
}

(async () => {
  const ch = path.join(process.env.USERPROFILE, 'AppData/Local/ms-playwright/chromium-1232/chrome-win64/chrome.exe');
  const wk = path.join(process.env.USERPROFILE, 'AppData/Local/ms-playwright/webkit-2336/Playwright.exe');
  let e = 0;
  e += await roda('CHROMIUM', pw.chromium, ch);
  e += await roda('WEBKIT', pw.webkit, wk);
  console.log('\n>>> erros:', e);
  if (e) process.exit(1);
})().catch(e => { console.error('FALHOU:', e); process.exit(1); });
