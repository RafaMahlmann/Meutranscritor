const { chromium, webkit } = require('playwright-core');
const path = require('path');

function alvo(nome) {
  if (nome === 'chromium') return path.join(process.env.USERPROFILE, 'AppData', 'Local', 'ms-playwright', 'chromium-1232', 'chrome-win64', 'chrome.exe');
  return path.join(process.env.USERPROFILE, 'AppData', 'Local', 'ms-playwright', 'webkit-2336', 'Playwright.exe');
}

// index.html tem um <video preload="auto"> (media/vox-intro.mp4) que, sob o
// driver WebKit do Playwright, nunca dispara o evento 'load' da página —
// achado durante este teste, confirmado como PRÉ-EXISTENTE (reproduz também
// com o index.html original, sem nenhuma mudança minha). 'domcontentloaded'
// + uma espera curta contorna isso pros fins deste teste.
async function testar(nomeMotor) {
  const bt = nomeMotor === 'chromium' ? chromium : webkit;
  const browser = await bt.launch({ executablePath: alvo(nomeMotor) });
  const page = await browser.newPage();
  const consoleMsgs = [];
  page.on('console', m => consoleMsgs.push(m.type() + ': ' + m.text()));
  page.on('pageerror', e => consoleMsgs.push('pageerror: ' + e.message));

  await page.goto('http://localhost:8099/index.html', { waitUntil: 'domcontentloaded' });
  await page.waitForTimeout(1200); // deixa o sw.js registrar

  const r1 = await page.evaluate(async () => {
    const eventos = [];
    const blob = await fetch('/_ocrtest/teste.png').then(r => r.blob());
    await window._ocrGarantirMotor((b, t, f) => eventos.push([b, t, f]));
    const texto = await window._ocrLerImagem(blob);
    return { texto, nEventos: eventos.length, ultimoEvento: eventos[eventos.length - 1] };
  });
  console.log('=== ' + nomeMotor + ' — 1ª leitura ===');
  console.log(JSON.stringify(r1));

  // Recarrega e confere que os 5 arquivos, na 2ª vez, vêm do Service Worker
  // (fromServiceWorker()) — não da rede.
  const respostas = [];
  page.on('response', res => { if (res.url().includes('/lib/tesseract/')) respostas.push({ url: res.url(), sw: res.fromServiceWorker() }); });
  await page.reload({ waitUntil: 'domcontentloaded' });
  await page.waitForTimeout(1200);
  const r2 = await page.evaluate(async () => {
    const blob = await fetch('/_ocrtest/teste.png').then(r => r.blob());
    const estadoAntes = await window._ocrEstado();
    await window._ocrGarantirMotor(() => { throw new Error('NÃO DEVERIA CHAMAR aoProgredir NA 2ª VEZ') });
    const texto = await window._ocrLerImagem(blob);
    return { texto, estadoAntes };
  });
  console.log('=== ' + nomeMotor + ' — 2ª leitura (motor já cacheado) ===');
  console.log(JSON.stringify(r2));
  console.log('respostas para lib/tesseract/ na 2ª carga:', JSON.stringify(respostas, null, 0));
  const semSW = respostas.filter(r => !r.sw);
  console.log('quantas vieram SEM ser do Service Worker (deveria ser 0):', semSW.length);

  const naoLog = consoleMsgs.filter(m => !/^log:/.test(m));
  console.log('console não-log (' + naoLog.length + '):');
  naoLog.forEach(m => console.log('  ' + m));

  await browser.close();
}

(async () => {
  await testar('chromium');
  await testar('webkit');
})().catch(e => { console.error('FALHOU:', e); process.exit(1); });
