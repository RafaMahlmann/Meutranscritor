const path = require('path');
const pw = require('playwright-core');

// O teste decisivo: abrir CADA parte como uma NAVEGACAO DE VERDADE com o
// hash na URL -- exatamente o que acontece quando a pessoa toca no link
// dentro do WhatsApp. Nada de chamar handleTransferHash() na mao.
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
  await page.goto('http://localhost:8010/index.html', { waitUntil: 'domcontentloaded' });
  await page.waitForTimeout(1500);

  console.log('1) gera um texto grande o bastante pra virar ~6 fatias de QR');
  const dados = await page.evaluate(async () => {
    const palavras = ['alfa','bravo','charlie','delta','eco','fox','golf','hotel','india','julia','kilo','lima','mike','nove','oscar','papa','quebec','romeu','serra','tango'];
    let texto = '';
    for (let i = 0; i < 1400; i++) texto += palavras[(i * 13 + i * i * 7) % palavras.length] + '-' + i + ' ';
    const id = addCard(texto, null, 0, 'texto', '', true, null, null, [], '', 'livre', false, '');
    saveHistory();
    const card = document.getElementById(id);
    const { b64, flags } = await buildTransferPayload(card, '');
    const r = _txUrls(b64, flags);
    return {
      tamanhoTexto: texto.length,
      tamanhoB64: b64.length,
      qtdFatiasQR: r.urls.length,
      temLinkUnico: !!r.linkUrl,
      urlsPartes: r.urls,
      linkUnico: r.linkUrl,
      textoOriginal: texto
    };
  });
  console.log('   texto:', dados.tamanhoTexto, 'chars · base64:', dados.tamanhoB64, '· fatias de QR:', dados.qtdFatiasQR);
  console.log('   existe link unico completo?', dados.temLinkUnico, '(TX_LINK_MAX=20000)');

  console.log('2) o que o botao "Copiar link" copiaria de fato?');
  const oQueCopia = await page.evaluate((d) => {
    _txState = { urls: d.urlsPartes, linkUrl: d.linkUnico, part: 0 };
    const u = _txState.linkUrl || _txState.urls[_txState.part];
    const hash = u.slice(u.indexOf('#'));
    const m = hash.match(/^#vox=1\.([cr][eo])\.([a-z0-9]+)\.(\d+)\.(\d+)\./);
    return { ehLinkUnico: u === d.linkUnico, parteI: m ? +m[3] : null, totalN: m ? +m[4] : null, tamanhoURL: u.length };
  }, dados);
  console.log('   ', JSON.stringify(oQueCopia));

  console.log('3) DECISIVO: abre a PARTE 1 como navegacao real (igual tocar no link do WhatsApp)');
  const hash1 = dados.urlsPartes[0].slice(dados.urlsPartes[0].indexOf('#'));
  await page.goto('http://localhost:8010/index.html' + hash1, { waitUntil: 'domcontentloaded' });
  await page.waitForTimeout(2000);
  const apos1 = await page.evaluate(() => ({
    telaProgresso: (document.querySelector('.tx-progress') || {}).textContent || null,
    ofereceAdicionar: !!document.querySelector('button[onclick="txAccept()"]'),
    tituloOverlay: (document.querySelector('#txOverlay .tx-title') || {}).textContent || null,
    guardouNoStorage: Object.keys(JSON.parse(localStorage.getItem('vox_txrx') || '{}')).length,
    cardsNaTela: document.querySelectorAll('#cardsList .card:not(.proc-card)').length
  }));
  console.log('   ', JSON.stringify(apos1));

  console.log('4) abre as partes 2..N, cada uma como navegacao real e separada');
  for (let i = 1; i < dados.urlsPartes.length; i++) {
    const h = dados.urlsPartes[i].slice(dados.urlsPartes[i].indexOf('#'));
    await page.goto('http://localhost:8010/index.html' + h, { waitUntil: 'domcontentloaded' });
    await page.waitForTimeout(900);
    const st = await page.evaluate(() => ({
      progresso: (document.querySelector('.tx-progress') || {}).textContent || null,
      ofereceAdicionar: !!document.querySelector('button[onclick="txAccept()"]')
    }));
    console.log('   parte ' + (i + 1) + '/' + dados.urlsPartes.length + ':', JSON.stringify(st));
  }

  console.log('5) na ultima parte deve oferecer adicionar, com o texto INTEIRO remontado');
  const final = await page.evaluate((esperado) => {
    const ofereceu = !!document.querySelector('button[onclick="txAccept()"]');
    if (!ofereceu) return { ofereceu, textoBate: null, cardsDepois: null };
    const antes = document.querySelectorAll('#cardsList .card:not(.proc-card)').length;
    txAccept();
    const depois = document.querySelectorAll('#cardsList .card:not(.proc-card)').length;
    const achou = [...document.querySelectorAll('#cardsList .card:not(.proc-card)')]
      .some(c => (c.querySelector('textarea') || {}).value === esperado);
    return { ofereceu, textoBate: achou, cardsCriados: depois - antes };
  }, dados.textoOriginal);
  console.log('   ', JSON.stringify(final));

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
})().catch(e => { console.error('FALHOU:', e); process.exit(1); });
