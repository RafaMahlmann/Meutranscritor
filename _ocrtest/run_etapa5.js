const { chromium, webkit } = require('playwright-core');
const path = require('path');

function alvo(nome) {
  if (nome === 'chromium') return path.join(process.env.USERPROFILE, 'AppData', 'Local', 'ms-playwright', 'chromium-1232', 'chrome-win64', 'chrome.exe');
  return path.join(process.env.USERPROFILE, 'AppData', 'Local', 'ms-playwright', 'webkit-2336', 'Playwright.exe');
}

async function testar(nomeMotor) {
  const bt = nomeMotor === 'chromium' ? chromium : webkit;
  const browser = await bt.launch({ executablePath: alvo(nomeMotor) });
  const page = await browser.newPage();
  const consoleMsgs = [];
  page.on('console', m => consoleMsgs.push(m.type() + ': ' + m.text()));
  page.on('pageerror', e => consoleMsgs.push('pageerror: ' + e.message));

  await page.goto('http://localhost:8099/index.html', { waitUntil: 'domcontentloaded' });
  await page.waitForTimeout(1000);

  const r = await page.evaluate(async () => {
    document.getElementById('micOverlay').style.display = 'none';
    const card = document.querySelector('.card:not(.proc-card)');
    const cid = card.id;
    const blob = await fetch('/_ocrtest/teste.png').then(r => r.blob());
    const file = new File([blob], 'teste.png', { type: 'image/png' });
    await attachImages(cid, [file]);
    await new Promise(res => setTimeout(res, 400));
    const wrap = card.querySelector('.thumb-wrap');
    const chave = wrap.querySelector('.thumb').dataset.k;

    // 1) sem chave nenhuma: botão não deve existir
    delete cfg.apiKeyGroq; delete cfg.apiKey; delete cfg.apiKeyAssembly;
    if (cfg.txtBaseUrl) cfg.txtBaseUrl = '';
    wrap.querySelector('.selo-txt').click();
    let t0 = Date.now();
    while (Date.now() - t0 < 20000) {
      const b = document.getElementById('blocotxt-' + cid);
      if (b && b.querySelector('.corpo')) break;
      await new Promise(res => setTimeout(res, 150));
    }
    const semChaveBotao = !!document.querySelector('#blocotxt-' + cid + ' .bt-s.ia');

    // 2) com chave (simulada — troca callAI por um stub, sem rede de verdade)
    cfg.apiKeyGroq = 'gsk_fake';
    const originalCallAI = window.callAI;
    window.callAI = async () => 'TEXTO ORGANIZADO PELA IA (stub)';
    _blocoTxtMostrar(cid, chave);
    const comChaveBotao = !!document.querySelector('#blocotxt-' + cid + ' .bt-s.ia');
    document.querySelector('#blocotxt-' + cid + ' .bt-s.ia').click();
    t0 = Date.now();
    while (Date.now() - t0 < 5000) {
      if (document.querySelector('#blocotxt-' + cid + ' .formatos')) break;
      await new Promise(res => setTimeout(res, 100));
    }
    const temAbas = !!document.querySelector('#blocotxt-' + cid + ' .formatos');
    const corpoArrumado = document.querySelector('#blocotxt-' + cid + ' .corpo')?.textContent;
    const persistidoArr = JSON.parse(card.dataset.textosImagem)[chave].arrumado;

    // 3) caminho de falha
    window.callAI = async () => { throw new Error('rede simulada caiu') };
    // provoca uma nova leitura organizável: apaga o "arrumado" salvo pra reabrir o botão
    const obj = JSON.parse(card.dataset.textosImagem);
    delete obj[chave].arrumado;
    card.dataset.textosImagem = JSON.stringify(obj);
    _blocoTxtMostrar(cid, chave);
    document.querySelector('#blocotxt-' + cid + ' .bt-s.ia').click();
    t0 = Date.now();
    while (Date.now() - t0 < 5000) {
      if (document.querySelector('#blocotxt-' + cid + ' .aviso-c.brando')) break;
      await new Promise(res => setTimeout(res, 100));
    }
    const falhouMostrado = !!document.querySelector('#blocotxt-' + cid + ' .aviso-c.brando');
    const temBotaoTentar = [...document.querySelectorAll('#blocotxt-' + cid + ' .acoes button')].some(b => b.textContent.includes('Tentar'));

    window.callAI = originalCallAI;
    return { semChaveBotao, comChaveBotao, temAbas, corpoArrumado, persistidoArr, falhouMostrado, temBotaoTentar };
  });
  console.log('=== ' + nomeMotor + ' — Etapa 5 ===');
  console.log(JSON.stringify(r, null, 2));

  const naoLog = consoleMsgs.filter(m => !/^log:/.test(m) && !/401/.test(m));
  console.log('console não-log/não-401 (' + naoLog.length + '):');
  naoLog.forEach(m => console.log('  ' + m));

  await browser.close();
}

(async () => {
  await testar('chromium');
  await testar('webkit');
})().catch(e => { console.error('FALHOU:', e); process.exit(1); });
