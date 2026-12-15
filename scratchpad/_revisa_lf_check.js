// Revisão independente do Plano 18 (fotos no card) — script MEU, não do agente.
// Cobre: o bug de falha-silenciosa que eu mesmo corrigi, reload real via
// loadHistory, paste de verdade, chip de link (regex), sinal do Mural,
// nota de export, ida-e-volta de backup com base64, miniatura responsiva
// (@container), e a zona de soltar só em Modo Documento.
const path = require('path');
const pw = require('playwright-core');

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

  await page.goto('http://127.0.0.1:8016/index.html', { waitUntil: 'load' });
  await page.waitForTimeout(400);

  console.log('1) Bug corrigido: imgSalvar falhando não deixa foto-fantasma');
  const r1 = await page.evaluate(async () => {
    const cid = addCard('Card do teste de falha', null, 0, 'texto', 'whisper');
    const orig = imgSalvar;
    window.imgSalvar = async () => { throw new Error('espaço simulado cheio'); };
    const file = new File([new Uint8Array([1,2,3,4])], 'falha.png', { type: 'image/png' });
    const chave = await _anexarUmaImagem(cid, file);
    window.imgSalvar = orig;
    const card = document.getElementById(cid);
    const tira = document.getElementById('tira-' + cid);
    return {
      retornouNull: chave === null,
      datasetVazio: !card.dataset.images || JSON.parse(card.dataset.images || '[]').length === 0,
      tiraSumiu: !tira || !tira.querySelector('.thumb'),
      cid
    };
  });
  console.log('  ', JSON.stringify(r1), '-- os 3 primeiros campos devem ser true');

  console.log('\n2) Colar de verdade (evento paste com imagem) + link em texto puro');
  const r2 = await page.evaluate(async () => {
    const cid = addCard('Card do paste', null, 0, 'texto', 'whisper');
    const card = document.getElementById(cid);
    const ta = card.querySelector('textarea');
    ta.focus();
    // monta um clipboardData sintético com um arquivo de imagem
    const file = new File([new Uint8Array([137,80,78,71])], 'print.png', { type: 'image/png' });
    const dt = new DataTransfer();
    dt.items.add(file);
    const ev = new ClipboardEvent('paste', { clipboardData: dt, bubbles: true, cancelable: true });
    document.dispatchEvent(ev);
    await new Promise(r => setTimeout(r, 150));
    const tira1 = document.getElementById('tira-' + cid);
    const fotoColou = tira1 && tira1.querySelectorAll('.thumb').length === 1;
    const pulsou = card.classList.contains('confirmou-foto');

    // agora um link solto (só URL) via paste de texto
    ta.focus();
    const dt2 = new DataTransfer();
    dt2.setData('text/plain', 'https://exemplo.com.br/pagina');
    const ev2 = new ClipboardEvent('paste', { clipboardData: dt2, bubbles: true, cancelable: true });
    document.dispatchEvent(ev2);
    await new Promise(r => setTimeout(r, 80));
    const chipOk = !!tira1.querySelector('a.chip-link[href="https://exemplo.com.br/pagina"]');

    // link no meio de um texto maior NÃO deve virar chip (regra do plano)
    const cid2 = addCard('outro card', null, 0, 'texto', 'whisper');
    document.getElementById(cid2).querySelector('textarea').focus();
    const dt3 = new DataTransfer();
    dt3.setData('text/plain', 'olha isso: https://exemplo.com.br/pagina e mais texto');
    const ev3 = new ClipboardEvent('paste', { clipboardData: dt3, bubbles: true, cancelable: true });
    document.dispatchEvent(ev3);
    await new Promise(r => setTimeout(r, 80));
    const tira2 = document.getElementById('tira-' + cid2);
    const naoChipouTextoLongo = !tira2; // nem chegou a criar a tira

    return { fotoColou, pulsou, chipOk, naoChipouTextoLongo, cid };
  });
  console.log('  ', JSON.stringify(r2), '-- todos true');

  console.log('\n3) Reload real (loadHistory) preserva foto e link');
  const cidParaReload = await page.evaluate(async () => {
    const cid = addCard('Sobrevive ao reload', null, 0, 'texto', 'whisper');
    const file = new File([new Uint8Array([9,9,9,9,9])], 'sobrevive.png', { type: 'image/png' });
    await attachImages(cid, [file]);
    await new Promise(r => setTimeout(r, 100));
    saveHistory();
    return cid;
  });
  await page.reload({ waitUntil: 'load' });
  await page.waitForTimeout(600);
  const r3 = await page.evaluate(async (cidVelho) => {
    // depois do reload o id pode ser reconstruído com outro id? addCard usa o
    // mesmo esquema de id determinístico ou aleatório? Procuramos pelo texto.
    const cards = [...document.querySelectorAll('.card')];
    const alvo = cards.find(c => (c.querySelector('textarea')?.value || '').includes('Sobrevive ao reload'));
    if (!alvo) return { achou: false };
    const tira = document.getElementById('tira-' + alvo.id);
    const img = tira ? tira.querySelector('.thumb img') : null;
    await new Promise(r => setTimeout(r, 300)); // dá tempo do _tiraPintarFotos assíncrono
    const srcDepois = tira ? tira.querySelector('.thumb img')?.getAttribute('src') : null;
    return { achou: true, temThumb: !!img, srcResolvido: !!srcDepois && srcDepois.startsWith('blob:') };
  }, cidParaReload);
  console.log('  ', JSON.stringify(r3), '-- achou/temThumb/srcResolvido devem ser true');

  console.log('\n4) Mural do Órbita mostra o sinal de foto');
  const r4 = await page.evaluate(async () => {
    // usa o mesmo card do reload (já tem foto) — precisa achar de novo
    const cards = [...document.querySelectorAll('.card')];
    const alvo = cards.find(c => (c.querySelector('textarea')?.value || '').includes('Sobrevive ao reload'));
    if (!alvo) return { erro: 'card não achado' };
    const html = _orbMuralFichas([alvo], 3);
    const temSinal = html.includes('mthumb') && html.includes('data-img-k');
    // pinta de verdade num container temporário pra conferir que resolve sem ícone quebrado
    const tmp = document.createElement('div'); tmp.innerHTML = html; document.body.appendChild(tmp);
    await _orbMuralPintarFotos(tmp);
    await new Promise(r => setTimeout(r, 200));
    const imgEntrou = !!tmp.querySelector('.mthumb img');
    tmp.remove();
    return { temSinal, imgEntrou };
  });
  console.log('  ', JSON.stringify(r4), '-- ambos true');

  console.log('\n5) Miniatura responsiva (@container) — maior quando o card é largo');
  const r5 = await page.evaluate(async () => {
    const cid = addCard('Card pra medir', null, 0, 'texto', 'whisper');
    const file = new File([new Uint8Array([1,1,1])], 'medida.png', { type: 'image/png' });
    await attachImages(cid, [file]);
    await new Promise(r => setTimeout(r, 100));
    const card = document.getElementById(cid);
    card.style.width = '250px'; // estreito
    await new Promise(r => requestAnimationFrame(r));
    const thumb = card.querySelector('.thumb');
    const estreito = getComputedStyle(thumb).width;
    card.style.width = '650px'; // largo
    await new Promise(r => requestAnimationFrame(r));
    const largo = getComputedStyle(thumb).width;
    card.style.width = '';
    return { estreito, largo, cresceu: parseFloat(largo) > parseFloat(estreito) };
  });
  console.log('  ', JSON.stringify(r5), '-- cresceu deve ser true (76px -> ~92px)');

  console.log('\n6) Zona de soltar só existe no Modo Documento, e só com a tira vazia');
  const r6 = await page.evaluate(async () => {
    const cid = addCard('Card sem foto pro solte', null, 0, 'texto', 'whisper');
    const antesFora = !!document.querySelector(`#${cid} .solte`);
    enterFocusCard(cid);
    await new Promise(r => setTimeout(r, 150));
    const depoisDentro = !!document.getElementById('tira-' + cid)?.querySelector('.solte');
    setViewMode('list');
    await new Promise(r => setTimeout(r, 150));
    const saiuAoSair = !document.getElementById('tira-' + cid) || !document.getElementById('tira-' + cid).querySelector('.solte');
    return { antesFora, depoisDentro, saiuAoSair };
  });
  console.log('  ', JSON.stringify(r6), '-- antesFora=false, depoisDentro=true, saiuAoSair=true');

  console.log('\n7) Nota de exportação (.txt/.md) e backup com base64 (ida e volta)');
  const r7 = await page.evaluate(async () => {
    const cid = addCard('Card pra exportar', null, 0, 'texto', 'whisper');
    const file = new File([new Uint8Array([5,5,5,5,5,5])], 'exporta.png', { type: 'image/png' });
    await attachImages(cid, [file]);
    await new Promise(r => setTimeout(r, 100));
    const card = document.getElementById(cid);
    const nota = _notaFotosExport(card);
    const notaOk = nota.includes('1') && /imagem/.test(nota);

    // backup: gera o payload que exportProject geraria, sem baixar arquivo
    saveHistory();
    const hist = _historyCache.find(h => (h.text||'').includes('Card pra exportar'));
    const im = hist.images[0];
    const blob = await imgCarregar(im.k);
    const dataUrl = await new Promise((res, rej) => { const r = new FileReader(); r.onload = () => res(r.result); r.onerror = rej; r.readAsDataURL(blob); });
    const temBase64 = dataUrl.startsWith('data:image/png;base64,');

    // apaga a chave original pra simular "outro aparelho" sem o Blob, e restaura via _restoreProject
    await imgApagar(im.k);
    const antesRestaurar = await imgCarregar(im.k);
    await _restoreProject({ history: [{ ...hist, dt: hist.dt + '-outro', text: hist.text, images: [{ ...im, data: dataUrl }] }], folders: [], stats: {} });
    await new Promise(r => setTimeout(r, 150));
    const depoisRestaurar = await imgCarregar(im.k);
    return { notaOk, temBase64, sumiuAntes: antesRestaurar === null, voltouDepois: depoisRestaurar !== null && depoisRestaurar.size === blob.size };
  });
  console.log('  ', JSON.stringify(r7), '-- todos true');

  console.log('\n8) doDelete (excluir de vez) apaga o Blob do IndexedDB — sem órfão');
  const r8 = await page.evaluate(async () => {
    const cid = addCard('Card pra apagar de vez', null, 0, 'texto', 'whisper');
    const file = new File([new Uint8Array([2,2,2])], 'apaga.png', { type: 'image/png' });
    await attachImages(cid, [file]);
    await new Promise(r => setTimeout(r, 100));
    const card = document.getElementById(cid);
    const chave = JSON.parse(card.dataset.images)[0].k;
    doDelete(cid);
    await new Promise(r => setTimeout(r, 100));
    const depois = await imgCarregar(chave);
    return { orfaoLimpo: depois === null };
  });
  console.log('  ', JSON.stringify(r8), '-- orfaoLimpo deve ser true');

  console.log('\nerros de console/página:', erros.length ? JSON.stringify(erros.slice(0, 20)) : '(nenhum)');
  await browser.close();
}

(async () => {
  const chromiumExe = path.join(process.env.USERPROFILE, 'AppData/Local/ms-playwright/chromium-1232/chrome-win64/chrome.exe');
  const webkitExe = path.join(process.env.USERPROFILE, 'AppData/Local/ms-playwright/webkit-2336/Playwright.exe');
  await roda('CHROMIUM', pw.chromium, chromiumExe);
  await roda('WEBKIT', pw.webkit, webkitExe);
})().catch(e => { console.error('FALHOU:', e); process.exit(1); });
