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
    await new Promise(res => setTimeout(res, 500));
    const wrap = card.querySelector('.thumb-wrap');
    const seloAntes = !!(wrap && wrap.querySelector('.selo-txt'));
    const chave = wrap.querySelector('.thumb').dataset.k;
    // toque no selo
    wrap.querySelector('.selo-txt').click();
    // espera o bloco aparecer (baixa o motor + lê, pode levar alguns segundos)
    const t0 = Date.now();
    let bloco = null;
    while (Date.now() - t0 < 30000) {
      bloco = document.getElementById('blocotxt-' + cid);
      if (bloco && bloco.querySelector('.corpo')) break;
      await new Promise(res => setTimeout(res, 200));
    }
    const texto = bloco ? bloco.querySelector('.corpo').textContent : null;
    // persistência: dataset.textosImagem tem a chave?
    const persistido = JSON.parse(card.dataset.textosImagem || '{}');
    // juntar à transcrição
    const taAntes = card.querySelector('.cb textarea').value;
    bloco.querySelector('.bt-s.ok').click();
    await new Promise(res => setTimeout(res, 100));
    const taDepois = card.querySelector('.cb textarea').value;
    const blocoSumiu = !document.getElementById('blocotxt-' + cid);
    return { seloAntes, texto, persistido, taAntes, taDepois, blocoSumiu, chave };
  });
  console.log('=== ' + nomeMotor + ' — Etapa 2 ===');
  console.log(JSON.stringify(r, null, 2));

  // Mural: só precisa não quebrar
  const muralOk = await page.evaluate(async () => {
    try {
      if (typeof _orbAbrirMural !== 'function') return 'sem _orbAbrirMural';
      // localiza uma pasta pra abrir o mural (raiz = 'root', se existir)
      const btn = document.querySelector('[onclick*="_orbAbrirMural"]');
      if (btn) btn.click();
      await new Promise(res => setTimeout(res, 300));
      return 'ok (sem erro ao tentar abrir)';
    } catch (e) { return 'ERRO: ' + e.message }
  });
  console.log('mural:', muralOk);

  const naoLog = consoleMsgs.filter(m => !/^log:/.test(m));
  console.log('console não-log (' + naoLog.length + '):');
  naoLog.forEach(m => console.log('  ' + m));

  await browser.close();
}

(async () => {
  await testar('chromium');
  await testar('webkit');
})().catch(e => { console.error('FALHOU:', e); process.exit(1); });
