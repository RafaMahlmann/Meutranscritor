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

  console.log('1) SID DO CONTEUDO: gerar os mesmos QRs duas vezes da o MESMO sid');
  console.log('   ', JSON.stringify(await page.evaluate(async () => {
    const palavras = ['alfa','bravo','charlie','delta','eco','fox','golf','hotel'];
    let texto = '';
    for (let i = 0; i < 1400; i++) texto += palavras[(i * 13 + i * i * 7) % palavras.length] + '-' + i + ' ';
    const id = addCard(texto, null, 0, 'texto', '', true, null, null, [], '', 'livre', false, '');
    saveHistory();
    const card = document.getElementById(id);
    const a = await buildTransferPayload(card, '');
    const b2 = await buildTransferPayload(card, '');
    const sidA = _txUrls(a.b64, a.flags).urls[0].match(/#vox=1\.[a-z]{2}\.([a-z0-9]+)\./)[1];
    const sidB = _txUrls(b2.b64, b2.flags).urls[0].match(/#vox=1\.[a-z]{2}\.([a-z0-9]+)\./)[1];
    // texto diferente tem que dar sid diferente
    const outro = await buildTransferPayload(document.getElementById(addCard(texto + ' mudou', null, 0, 'texto', '', true, null, null, [], '', 'livre', false, '')), '');
    const sidOutro = _txUrls(outro.b64, outro.flags).urls[0].match(/#vox=1\.[a-z]{2}\.([a-z0-9]+)\./)[1];
    window.__texto = texto;
    return { sidA, sidB, mesmoTextoMesmoSid: sidA === sidB, textoDiferenteSidDiferente: sidA !== sidOutro };
  })));

  console.log('2) REGERAR SOMA em vez de zerar: recebe 2 partes, regenera, recebe o resto');
  console.log('   ', JSON.stringify(await page.evaluate(async () => {
    localStorage.removeItem('vox_txrx'); closeTxOverlay();
    const card = [...document.querySelectorAll('#cardsList .card:not(.proc-card)')]
      .find(c => (c.querySelector('textarea') || {}).value === window.__texto);
    const g1 = await buildTransferPayload(card, '');
    const u1 = _txUrls(g1.b64, g1.flags).urls;
    handleTransferHash(u1[0].slice(u1[0].indexOf('#')));
    handleTransferHash(u1[1].slice(u1[1].indexOf('#')));
    const depoisDe2 = Object.values(JSON.parse(localStorage.getItem('vox_txrx')))[0];
    // "outra geração" do MESMO texto (como se o remetente gerasse de novo)
    const g2 = await buildTransferPayload(card, '');
    const u2 = _txUrls(g2.b64, g2.flags).urls;
    for (let i = 2; i < u2.length; i++) handleTransferHash(u2[i].slice(u2[i].indexOf('#')));
    const sessoes = Object.keys(JSON.parse(localStorage.getItem('vox_txrx') || '{}')).length;
    return {
      partesApos2: Object.keys(depoisDe2.parts).length,
      sessoesOrfas: sessoes,           // 0 = fechou tudo numa sessao so
      fechouTransferencia: !!document.querySelector('button[onclick="txAccept()"]'),
      textoBate: (() => { txAccept(); return [...document.querySelectorAll('#cardsList .card:not(.proc-card)')]
        .some(c => (c.querySelector('textarea') || {}).value === window.__texto) })()
    };
  })));

  console.log('3) LEITURA CONTINUA: camera fica viva e a tira avisa, sem trocar a tela');
  console.log('   ', JSON.stringify(await page.evaluate(async () => {
    localStorage.removeItem('vox_txrx'); closeTxOverlay();
    // WebKit headless nao tem canvas.captureStream, e sem um MediaStream de
    // verdade o srcObject recusa -- a logica aqui e' JS puro, ja coberta no
    // Chromium; o que e' especifico de motor (BarcodeDetector/jsQR) nao muda
    // com isso.
    if (!document.createElement('canvas').captureStream) return { pulado: 'sem canvas.captureStream neste motor' };
    // camera falsa, mas com MediaStream DE VERDADE (canvas.captureStream) --
    // srcObject recusa objeto improvisado.
    const cv = document.createElement('canvas'); cv.width = 320; cv.height = 240;
    cv.getContext('2d').fillRect(0, 0, 320, 240);
    const fake = cv.captureStream(5);
    const orig = navigator.mediaDevices && navigator.mediaDevices.getUserMedia;
    if (!navigator.mediaDevices) Object.defineProperty(navigator, 'mediaDevices', { value: {}, configurable: true });
    navigator.mediaDevices.getUserMedia = async () => fake;
    await _txpRxCameraStart();
    const videoVivoAntes = !!document.getElementById('txpRxVideo');
    const card = [...document.querySelectorAll('#cardsList .card:not(.proc-card)')]
      .find(c => (c.querySelector('textarea') || {}).value === window.__texto);
    const g = await buildTransferPayload(card, '');
    const urls = _txUrls(g.b64, g.flags).urls;
    // simula a camera "vendo" as partes, uma a uma
    handleTransferHash(urls[0].slice(urls[0].indexOf('#')));
    const apos1 = {
      videoContinuaVivo: !!document.getElementById('txpRxVideo'),
      tira: (document.getElementById('txpRxProgresso') || {}).textContent || null,
      cameraAindaAtiva: _txpRxCamAtiva
    };
    handleTransferHash(urls[1].slice(urls[1].indexOf('#')));
    const apos2 = (document.getElementById('txpRxProgresso') || {}).textContent || null;
    for (let i = 2; i < urls.length; i++) handleTransferHash(urls[i].slice(urls[i].indexOf('#')));
    await new Promise(r => setTimeout(r, 400));   // txUnlock() e' async
    const fim = {
      videoSumiu: !document.getElementById('txpRxVideo'),
      cameraParou: !_txpRxCamAtiva,
      ofereceAdicionar: !!document.querySelector('button[onclick="txAccept()"]')
    };
    if (orig) navigator.mediaDevices.getUserMedia = orig;
    return { videoVivoAntes, apos1, apos2, fim };
  })));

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
