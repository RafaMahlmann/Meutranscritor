// Teste funcional das Etapas 1-6 do Plano 18 (fotos no card), Chromium e WebKit.
const { chromium, webkit } = require('playwright-core');
const path = require('path');

const CHROME_PATH = process.env.USERPROFILE + '\\AppData\\Local\\ms-playwright\\chromium-1232\\chrome-win64\\chrome.exe';
const WEBKIT_PATH = process.env.USERPROFILE + '\\AppData\\Local\\ms-playwright\\webkit-2336\\Playwright.exe';
const URL = 'http://127.0.0.1:8010/index.html';

async function runFor(engineName, launcher, execPath) {
  console.log(`\n========== ${engineName} ==========`);
  const browser = execPath
    ? await launcher.launch({ executablePath: execPath, headless: true })
    : await launcher.launch({ headless: true });
  const page = await browser.newPage();
  const consoleErrors = [];
  page.on('pageerror', e => consoleErrors.push('PAGEERROR: ' + e.message));
  page.on('console', msg => { if (msg.type() === 'error') consoleErrors.push('CONSOLE: ' + msg.text()); });

  await page.goto(URL, { waitUntil: 'load' });
  await page.waitForTimeout(500);

  // 1) Cria um card de texto puro via API interna (evita depender de onboarding/UI de config).
  const cid = await page.evaluate(() => {
    return addCard('Texto de teste — plano 18', null, 0, 'texto', 'whisper');
  });
  console.log('Card criado:', cid);

  // 2) Etapa 1: imgSalvar/imgCarregar/imgApagar isolados (console).
  const etapa1 = await page.evaluate(async () => {
    const blob = new Blob(['fake-png-bytes'], { type: 'image/png' });
    const k = await imgSalvar(blob, 10, 10);
    const loaded = await imgCarregar(k);
    const okLoaded = !!loaded && loaded.size === blob.size;
    await imgApagar(k);
    const afterDelete = await imgCarregar(k);
    return { k, okLoaded, afterDeleteIsNull: afterDelete === null };
  });
  console.log('Etapa 1 (IndexedDB):', JSON.stringify(etapa1));

  // 3) Etapa 2: attachImages (multi) num card real, tira aparece, thumbs corretos.
  const etapa2 = await page.evaluate(async (cid) => {
    const mkFile = (name) => new File([new Uint8Array([137,80,78,71])], name, { type: 'image/png' });
    await attachImages(cid, [mkFile('a.png'), mkFile('b.png')]);
    await new Promise(r => setTimeout(r, 50));
    const card = document.getElementById(cid);
    const tira = document.getElementById('tira-' + cid);
    const thumbs = tira ? tira.querySelectorAll('.thumb').length : -1;
    const addBtn = tira ? !!tira.querySelector('.tira-add') : false;
    const imgsDataset = JSON.parse(card.dataset.images || '[]');
    const pulsou = card.classList.contains('confirmou-foto');
    return { thumbsCount: thumbs, addBtnExists: addBtn, imagesInDataset: imgsDataset.length, pulsou };
  }, cid);
  console.log('Etapa 2 (anexar múltiplas + tira):', JSON.stringify(etapa2));

  // 4) Etapa 2.4: abrir lightbox, conferir contador, excluir uma foto.
  const etapa2lb = await page.evaluate(async (cid) => {
    await abrirImgLb(cid, 0, null);
    await new Promise(r => setTimeout(r, 50));
    const lb = document.getElementById('imgLb');
    const isOn = lb.classList.contains('on');
    const cont = document.getElementById('lbCont').textContent;
    const antesImgs = JSON.parse(document.getElementById(cid).dataset.images || '[]').length;
    _lbExcluir();
    await new Promise(r => setTimeout(r, 400));
    const depoisImgs = JSON.parse(document.getElementById(cid).dataset.images || '[]').length;
    const tira = document.getElementById('tira-' + cid);
    const thumbsDepois = tira ? tira.querySelectorAll('.thumb').length : -1;
    const fechou = !document.getElementById('imgLb').classList.contains('on');
    return { isOn, cont, antesImgs, depoisImgs, thumbsDepois, fechou };
  }, cid);
  console.log('Etapa 2 (lightbox + excluir):', JSON.stringify(etapa2lb));

  // 5) Etapa 4: link colado — só quando o texto colado é uma URL sozinha.
  const etapa4 = await page.evaluate(async (cid) => {
    _anexarLink(cid, 'https://www.exemplo.com.br/pagina');
    await new Promise(r => setTimeout(r, 20));
    const card = document.getElementById(cid);
    const links = JSON.parse(card.dataset.links || '[]');
    const tira = document.getElementById('tira-' + cid);
    const chip = tira ? tira.querySelector('.chip-link') : null;
    return { linksCount: links.length, host: links[0] && links[0].host, chipExists: !!chip, chipHost: chip ? chip.querySelector('b').textContent : null };
  }, cid);
  console.log('Etapa 4 (link colado):', JSON.stringify(etapa4));

  // 6) Reload: confirma persistência real (Etapa 1 fim-a-fim) + tira reconstruída.
  // O id MUDA no reload (addCard sempre gera um novo, é comportamento já
  // existente do app) — por isso reacha o card pelo texto, não pelo id velho.
  await page.reload({ waitUntil: 'load' });
  await page.waitForTimeout(600);
  const etapa1reload = await page.evaluate(async () => {
    const cards = [...document.querySelectorAll('.card:not(.proc-card)')];
    const card = cards.find(c => (c.querySelector('textarea')?.value || '').includes('plano 18'));
    if (!card) return { achou: false };
    const tira = document.getElementById('tira-' + card.id);
    await new Promise(r => setTimeout(r, 400)); // _tiraPintarFotos é assíncrono
    const thumbs = tira ? [...tira.querySelectorAll('.thumb img')] : [];
    const comSrc = thumbs.filter(im => im.getAttribute('src')).length;
    const chip = tira ? tira.querySelector('.chip-link') : null;
    return { achou: true, novoId: card.id, thumbsTotal: thumbs.length, comSrc, chipExists: !!chip };
  });
  console.log('Etapa 1 (reload/persistência):', JSON.stringify(etapa1reload));
  const novoCid = etapa1reload.novoId;

  // 7) Etapa 3: Mural do Órbita — sinal A (miniatura). Só roda se a função existir.
  const etapa3 = await page.evaluate(async (cid) => {
    if (typeof _orbMuralFichas !== 'function') return { skip: true };
    const card = document.getElementById(cid);
    if (!card) return { skip: true, semCard: true };
    const html = _orbMuralFichas([card], 1);
    const hasMthumb = html.includes('mthumb');
    return { skip: false, hasMthumb };
  }, novoCid);
  console.log('Etapa 3 (Mural sinal A):', JSON.stringify(etapa3));

  // 8) Etapa 5: exportCard txt/md incluem nota de fotos; exportProject embute base64.
  const etapa5 = await page.evaluate(async (cid) => {
    const card = document.getElementById(cid);
    const nota = _notaFotosExport(card);
    const md = cardMarkdown(cid);
    const temNotaMd = md.includes('imagem anexada') || md.includes('imagens anexadas');
    // exportProject: intercepta dl() temporariamente pra capturar o conteúdo sem baixar de verdade.
    let capturado = null;
    const orig = window.dl;
    window.dl = (content) => { capturado = content; };
    await exportProject();
    window.dl = orig;
    let temBase64 = false;
    try {
      const data = JSON.parse(capturado);
      const item = data.history.find(h => h.images && h.images.length);
      temBase64 = !!(item && item.images[0].data && item.images[0].data.startsWith('data:image'));
    } catch (e) {}
    return { nota, temNotaMd, temBase64 };
  }, novoCid);
  console.log('Etapa 5 (export/backup):', JSON.stringify(etapa5));

  // 9) Etapa 6: falha de imgSalvar dispara o mesmo aviso de espaço cheio.
  const etapa6 = await page.evaluate(async () => {
    let avisou = false;
    const origToast = window.toast;
    window.toast = (msg, err) => { if (err) avisou = true; };
    const origIdbWarnShown = window._idbWarnShown;
    // força _idbWarnShown=false pra garantir que o teste dispare o toast
    try { eval('_idbWarnShown=false'); } catch(e){}
    _imgAvisoFalha(new Error('teste simulado'));
    window.toast = origToast;
    return { avisou };
  });
  console.log('Etapa 6 (aviso de espaço, caminho de falha):', JSON.stringify(etapa6));

  console.log('Erros de console/página:', consoleErrors.length ? consoleErrors : 'nenhum');

  await browser.close();
  return { consoleErrors };
}

(async () => {
  const rChromium = await runFor('CHROMIUM', chromium, CHROME_PATH);
  const rWebkit = await runFor('WEBKIT', webkit, WEBKIT_PATH);
  const totalErr = rChromium.consoleErrors.length + rWebkit.consoleErrors.length;
  console.log('\n\nTOTAL DE ERROS:', totalErr);
  process.exit(totalErr ? 1 : 0);
})();
