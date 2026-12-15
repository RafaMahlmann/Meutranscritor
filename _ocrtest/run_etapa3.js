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
    const thumb = card.querySelector('.thumb');
    await abrirImgLb(cid, [..._imagesGet(card)].length - 1, thumb);
    await new Promise(res => setTimeout(res, 400));
    const temBotao = !!document.querySelector('.lb-barra button.prim');
    _lbTrazerTexto();
    const t0 = Date.now();
    let fase = null;
    while (Date.now() - t0 < 30000) {
      fase = document.getElementById('imgLb').dataset.fase;
      if (fase === 'pronto') break;
      await new Promise(res => setTimeout(res, 150));
    }
    const texto = document.getElementById('lbFolhaTxt').value;
    // Colocar no card
    const ta = card.querySelector('.cb textarea');
    const taAntes = ta.value;
    document.querySelector('.lb-folha .bt.ok').click();
    await new Promise(res => setTimeout(res, 100));
    const taDepois = ta.value;
    const faseDepois = document.getElementById('imgLb').dataset.fase;
    // 2ª vez: já lido, deve ir direto pra folha (sem passar por 'baixando')
    let passouPorBaixando = false;
    const origToggle = null;
    document.getElementById('imgLb').dataset.fase = 'idle';
    _lbTrazerTexto();
    await new Promise(res => setTimeout(res, 150));
    const faseSegundaVez = document.getElementById('imgLb').dataset.fase;
    return { temBotao, fase, texto, taAntes, taDepois, faseDepois, faseSegundaVez };
  });
  console.log('=== ' + nomeMotor + ' — Etapa 3 ===');
  console.log(JSON.stringify(r, null, 2));

  const naoLog = consoleMsgs.filter(m => !/^log:/.test(m));
  console.log('console não-log (' + naoLog.length + '):');
  naoLog.forEach(m => console.log('  ' + m));

  await browser.close();
}

(async () => {
  await testar('chromium');
  await testar('webkit');
})().catch(e => { console.error('FALHOU:', e); process.exit(1); });
