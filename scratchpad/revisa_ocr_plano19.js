// Revisão independente do Plano 19 (extração de texto de imagem) — script MEU.
// Cobre: heurística do selo, leitura real via Tesseract.js, persistência após
// reload (o bug que acabou de ser corrigido), "Organizar com IA" opcional, e
// console limpo em WebKit (o achado do data:/CSP).
const path = require('path');
const fs = require('fs');
const pw = require('playwright-core');

const imgB64 = fs.readFileSync(path.join(__dirname, '_ocr_test', 'teste_limpo.png')).toString('base64');

async function roda(nome, browserType, exePath) {
  console.log(`\n========== ${nome} ==========`);
  const browser = await browserType.launch({ executablePath: exePath, headless: true });
  const context = await browser.newContext({ viewport: { width: 1200, height: 800 } });
  await context.addInitScript(() => {
    localStorage.setItem('vox_mic_granted', '1');
    localStorage.setItem('vox_onboarded', '1');
    localStorage.setItem('vox_intro_seen', '1');
  });
  const page = await context.newPage();
  const erros = [];
  page.on('pageerror', e => erros.push('pageerror: ' + e.message));
  page.on('console', m => { if (m.type() === 'error') erros.push('console: ' + m.text()); });

  await page.goto('http://127.0.0.1:8010/index.html', { waitUntil: 'domcontentloaded' });
  await page.waitForTimeout(400);

  console.log('1) Anexar foto real com texto -> selo deve nascer (heurística)');
  const cid = await page.evaluate(async (b64) => {
    const cid = addCard('Card do teste OCR', null, 0, 'texto', 'whisper');
    const bin = atob(b64);
    const bytes = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
    const file = new File([bytes], 'teste.png', { type: 'image/png' });
    await attachImages(cid, [file]);
    await new Promise(r => setTimeout(r, 400)); // dá tempo da img carregar e heurística rodar no onload
    return cid;
  }, imgB64);
  const r1 = await page.evaluate((cid) => {
    const wrap = document.querySelector(`#${cid} .thumb-wrap`);
    return { temSelo: !!wrap?.querySelector('.selo-txt') };
  }, cid);
  console.log('  ', JSON.stringify(r1), '-- temSelo deve ser true (a imagem tem bastante texto)');

  console.log('\n2) Tocar no selo -> lê de verdade (baixa o motor na 1a vez) -> texto correto');
  const t0 = Date.now();
  const r2 = await page.evaluate(async (cid) => {
    const selo = document.querySelector(`#${cid} .selo-txt`);
    selo.click();
    // espera até 20s o texto aparecer (1a vez inclui baixar 6,8MB do motor)
    for (let i = 0; i < 200; i++) {
      await new Promise(r => setTimeout(r, 100));
      const card = document.getElementById(cid);
      const obj = JSON.parse(card.dataset.textosImagem || '{}');
      const chave = JSON.parse(card.dataset.images)[0].k;
      if (obj[chave] && obj[chave].texto) return { texto: obj[chave].texto, chave };
    }
    return { timeout: true };
  }, cid);
  console.log('   tempo até o texto aparecer:', Date.now() - t0, 'ms');
  console.log('  ', JSON.stringify(r2));
  const textoOk = r2.texto && r2.texto.includes('98765-4321') && r2.texto.includes('paulo.silva');
  console.log('   texto bate com o esperado:', textoOk);

  console.log('\n3) Reload de verdade -> texto continua lá (bug corrigido)');
  await page.evaluate(() => saveHistory());
  await page.reload({ waitUntil: 'domcontentloaded' });
  await page.waitForTimeout(600);
  const r3 = await page.evaluate(() => {
    const cards = [...document.querySelectorAll('.card')];
    const alvo = cards.find(c => (c.querySelector('textarea')?.value || '').includes('Card do teste OCR'));
    if (!alvo) return { achou: false };
    const obj = JSON.parse(alvo.dataset.textosImagem || '{}');
    const chave = Object.keys(obj)[0];
    return { achou: true, temTexto: !!(chave && obj[chave].texto), textoNaoVazio: chave ? obj[chave].texto.length > 5 : false };
  });
  console.log('  ', JSON.stringify(r3), '-- achou/temTexto/textoNaoVazio devem ser true');

  console.log('\n4) "Organizar com IA" só aparece se houver provedor de texto configurado');
  const r4 = await page.evaluate(() => {
    const semProvedor = _txtAITargets('auto').length === 0;
    return { semProvedorPorPadrao: semProvedor, targets: _txtAITargets('auto').length };
  });
  console.log('  ', JSON.stringify(r4), '(sem chave configurada no ambiente de teste, deve dar 0 alvos)');

  console.log('\n5) Segunda leitura (motor já baixado) não faz requisição de rede pro motor');
  const cid2 = await page.evaluate(async (b64) => {
    const cid = addCard('Segundo card OCR', null, 0, 'texto', 'whisper');
    const bin = atob(b64);
    const bytes = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
    const file = new File([bytes], 'teste2.png', { type: 'image/png' });
    await attachImages(cid, [file]);
    await new Promise(r => setTimeout(r, 400));
    return cid;
  }, imgB64);
  const reqs = [];
  page.on('request', req => { if (req.url().includes('lib/tesseract/')) reqs.push(req.url()); });
  await page.evaluate((cid) => {
    const selo = document.querySelector(`#${cid} .selo-txt`);
    if (selo) selo.click();
  }, cid2);
  await page.waitForTimeout(2500);
  console.log('   requisições de rede pro motor na 2a leitura:', reqs.length, reqs.length ? JSON.stringify(reqs) : '(nenhuma - veio do cache)');

  console.log('\nerros de console/página:', erros.length ? JSON.stringify(erros.slice(0, 15)) : '(nenhum)');
  await browser.close();
}

(async () => {
  const chromiumExe = path.join(process.env.USERPROFILE, 'AppData/Local/ms-playwright/chromium-1232/chrome-win64/chrome.exe');
  const webkitExe = path.join(process.env.USERPROFILE, 'AppData/Local/ms-playwright/webkit-2336/Playwright.exe');
  await roda('CHROMIUM', pw.chromium, chromiumExe);
  await roda('WEBKIT', pw.webkit, webkitExe);
})().catch(e => { console.error('FALHOU:', e); process.exit(1); });
