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
  page.on('console', m => { if (m.type() === 'error') erros.push('console: ' + m.text().slice(0, 160)); });
  await page.goto('http://localhost:8010/index.html', { waitUntil: 'domcontentloaded' });
  await page.waitForTimeout(1500);

  console.log('1) gera um card grande o bastante pra virar varios QRs (>800 chars)');
  const dados = await page.evaluate(async () => {
    // texto varia palavra a palavra pra nao comprimir quase a nada no deflate
    // (um .repeat() bobo vira uns 30 bytes cifrados e nunca passa de 1 QR)
    const palavras = ['alfa','bravo','charlie','delta','eco','fox','golf','hotel','india','julia','kilo','lima','mike','nove','oscar','papa'];
    let texto = '';
    for (let i = 0; i < 400; i++) texto += palavras[(i * 7 + i * i) % palavras.length] + '-' + i + ' ';
    const id = addCard(texto, null, 0, 'texto', '', true, null, null, [], '', 'livre', false, '');
    saveHistory();
    const card = document.getElementById(id);
    const { b64, flags } = await buildTransferPayload(card, '');
    const { urls } = _txUrls(b64, flags);
    return { qtdPartes: urls.length, hashes: urls.map(u => u.slice(u.indexOf('#'))), textoOriginal: texto };
  });
  console.log('   qtd de partes geradas:', dados.qtdPartes, '(precisa ser > 1 pro teste fazer sentido)');
  if (dados.qtdPartes < 2) { console.log('   ABORTANDO: texto nao gerou multiplas partes'); await b.close(); return 1; }

  console.log('2) simula "ler pela camera": entra no fluxo de camera (sem pedir camera de verdade) e le a 1a parte');
  await page.evaluate(() => {
    // Simula o que _txpRxCameraStart faz de relevante pro teste, sem
    // depender de getUserMedia real (headless nao tem camera).
    _txpRxViaCamera = true;
  });
  const p1 = await page.evaluate((hash) => {
    const ok = handleTransferHash(hash);
    return {
      handled: ok,
      telaEhProgresso: document.querySelector('.tx-progress') ? document.querySelector('.tx-progress').textContent : null,
      temBotaoContinuarCamera: !!document.querySelector('button[onclick="_txpRxContinuarCamera()"]'),
      temBotaoAdicionarComoCard: !!document.querySelector('button[onclick="txAccept()"]')
    };
  }, dados.hashes[0]);
  console.log('   ', JSON.stringify(p1), '(esperado: nao pode ja mostrar "Adicionar como card" com so 1/N partes)');

  console.log('3) le as partes restantes (simulando continuar apontando a camera, uma por vez)');
  for (let i = 1; i < dados.hashes.length - 1; i++) {
    await page.evaluate((hash) => handleTransferHash(hash), dados.hashes[i]);
  }
  const penultimo = await page.evaluate(() => ({
    aindaProgresso: !!document.querySelector('.tx-progress'),
    temBotaoContinuarCamera: !!document.querySelector('button[onclick="_txpRxContinuarCamera()"]')
  }));
  console.log('   depois de ler todas menos a ultima:', JSON.stringify(penultimo));

  console.log('4) le a ULTIMA parte -- agora sim deve virar "Adicionar como card", com o texto completo e certo');
  const final = await page.evaluate((hash) => {
    handleTransferHash(hash);
    const el = document.querySelector('.tx-body, .tx-modal textarea, .tx-modal pre');
    return {
      temBotaoAdicionar: !!document.querySelector('button[onclick="txAccept()"]'),
      tituloTela: (document.querySelector('.tx-title') || {}).textContent
    };
  }, dados.hashes[dados.hashes.length - 1]);
  console.log('   ', JSON.stringify(final));

  console.log('5) confirma "Adicionar como card" e confere que o TEXTO remontado bate com o original, sem perder nada');
  const resultado = await page.evaluate((esperado) => {
    const antesQtd = document.querySelectorAll('#cardsList .card:not(.proc-card)').length;
    txAccept();
    const depoisQtd = document.querySelectorAll('#cardsList .card:not(.proc-card)').length;
    const novo = [...document.querySelectorAll('#cardsList .card:not(.proc-card)')].find(c => (c.querySelector('textarea') || {}).value === esperado);
    return { cardNovoCriado: depoisQtd === antesQtd + 1, textoBateExato: !!novo };
  }, dados.textoOriginal);
  console.log('   ', JSON.stringify(resultado));

  console.log('6) o botao "Ler o proximo QR" realmente chama _txpRxContinuarCamera (que reabre a camera)');
  console.log('   ', JSON.stringify(await page.evaluate(() => {
    let chamou = false;
    const original = window._txpRxCameraStart;
    window._txpRxCameraStart = async () => { chamou = true; };
    window._txpRxContinuarCamera();
    window._txpRxCameraStart = original;
    return { chamouCameraStart: chamou };
  })));

  console.log('  erros:', erros.length ? JSON.stringify(erros.slice(0, 8)) : '(nenhum)');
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
