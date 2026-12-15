// Revisão independente: colar sem nenhum card em foco cria card novo,
// "onde estiver" (Calendário, Mural, Configurações), sem quebrar o colar
// normal dentro de campos legítimos (chave de API, busca, etc).
const path = require('path');
const pw = require('playwright-core');

function pasteEvent(texto, temImagem) {
  return `(() => {
    const dt = new DataTransfer();
    ${texto ? `dt.setData('text/plain', ${JSON.stringify(texto)});` : ''}
    ${temImagem ? `
    const bin = atob('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII=');
    const bytes = new Uint8Array(bin.length); for (let i=0;i<bin.length;i++) bytes[i]=bin.charCodeAt(i);
    dt.items.add(new File([bytes], 'x.png', {type:'image/png'}));
    ` : ''}
    return dt;
  })()`;
}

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

  console.log('1) Nada focado (body) + texto solto -> cria card novo com o texto');
  const r1 = await page.evaluate(() => {
    document.activeElement && document.activeElement.blur && document.activeElement.blur();
    document.body.focus && document.body.focus();
    const antes = document.querySelectorAll('.card').length;
    const dt = new DataTransfer(); dt.setData('text/plain', 'Lembrar de ligar pro fornecedor');
    const ev = new ClipboardEvent('paste', { clipboardData: dt, bubbles: true, cancelable: true });
    document.dispatchEvent(ev);
    const depois = document.querySelectorAll('.card').length;
    const novo = [...document.querySelectorAll('.card')].find(c => (c.querySelector('textarea')?.value||'')==='Lembrar de ligar pro fornecedor');
    return { criouCard: depois === antes + 1, achouTexto: !!novo };
  });
  console.log('  ', JSON.stringify(r1), '-- ambos devem ser true');

  console.log('\n2) Nada focado + imagem -> cria card novo com a foto na tira');
  const r2 = await page.evaluate(async () => {
    const dt = new DataTransfer();
    const bin = atob('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII=');
    const bytes = new Uint8Array(bin.length); for (let i=0;i<bin.length;i++) bytes[i]=bin.charCodeAt(i);
    dt.items.add(new File([bytes], 'x.png', {type:'image/png'}));
    const antes = document.querySelectorAll('.card').length;
    const ev = new ClipboardEvent('paste', { clipboardData: dt, bubbles: true, cancelable: true });
    document.dispatchEvent(ev);
    await new Promise(r => setTimeout(r, 300));
    const depois = document.querySelectorAll('.card').length;
    const ultimoCard = [...document.querySelectorAll('.card')][0]; // prepend, entao o novo fica primeiro
    return { criouCard: depois === antes + 1, temFoto: !!ultimoCard?.querySelector('.thumb') };
  });
  console.log('  ', JSON.stringify(r2), '-- ambos devem ser true');

  console.log('\n3) Nada focado + só uma URL -> cria card e a URL vira chip, não texto cru');
  const r3 = await page.evaluate(async () => {
    document.activeElement && document.activeElement.blur && document.activeElement.blur();
    document.body.focus && document.body.focus();
    const dt = new DataTransfer(); dt.setData('text/plain', 'https://exemplo.com.br/pedido/123');
    const antes = document.querySelectorAll('.card').length;
    const ev = new ClipboardEvent('paste', { clipboardData: dt, bubbles: true, cancelable: true });
    document.dispatchEvent(ev);
    await new Promise(r => setTimeout(r, 200));
    const depois = document.querySelectorAll('.card').length;
    const novoCard = [...document.querySelectorAll('.card')][0];
    const ta = novoCard?.querySelector('textarea');
    return { criouCard: depois === antes + 1, textoVazio: ta?.value === '', temChip: !!novoCard?.querySelector('a.chip-link') };
  });
  console.log('  ', JSON.stringify(r3), '-- todos devem ser true');

  console.log('\n4) Área de transferência vazia -> NÃO cria card à toa');
  const r4 = await page.evaluate(() => {
    const antes = document.querySelectorAll('.card').length;
    const dt = new DataTransfer();
    const ev = new ClipboardEvent('paste', { clipboardData: dt, bubbles: true, cancelable: true });
    document.dispatchEvent(ev);
    return { naoCriouNada: document.querySelectorAll('.card').length === antes };
  });
  console.log('  ', JSON.stringify(r4), '-- deve ser true');

  console.log('\n5) Colar dentro de um campo de entrada qualquer (ex.: buscar, renomear, chave de API) continua normal, NÃO cria card');
  const r5 = await page.evaluate(() => {
    // Um <input> sintético e VISÍVEL garante que o teste independe de qual
    // painel da UI está aberto agora — testa a regra em si (INPUT/TEXTAREA/
    // contenteditable nunca disparam a criação de card), não um caso pontual.
    const input = document.createElement('input');
    input.type = 'text';
    document.body.appendChild(input);
    input.focus();
    const focouDeVerdade = document.activeElement === input;
    const antes = document.querySelectorAll('.card').length;
    const dt = new DataTransfer(); dt.setData('text/plain', 'Chave de API colada aqui');
    const ev = new ClipboardEvent('paste', { clipboardData: dt, bubbles: true, cancelable: true });
    input.dispatchEvent(ev);
    const naoCriouCard = document.querySelectorAll('.card').length === antes;
    input.remove();
    return { focouDeVerdade, naoCriouCard };
  });
  console.log('  ', JSON.stringify(r5), '-- ambos devem ser true');

  console.log('\n6) Colar DENTRO de um card já existente continua indo pro card (comportamento antigo intacto)');
  const r6 = await page.evaluate(() => {
    const cid = addCard('Card alvo do colar', null, 0, 'texto', 'whisper');
    const ta = document.getElementById(cid).querySelector('textarea');
    ta.focus();
    const antes = document.querySelectorAll('.card').length;
    const dt = new DataTransfer(); dt.setData('text/plain', 'https://exemplo.com.br/dentro-do-card');
    const ev = new ClipboardEvent('paste', { clipboardData: dt, bubbles: true, cancelable: true });
    ta.dispatchEvent(ev);
    const depois = document.querySelectorAll('.card').length;
    const chipNoAlvo = !!document.getElementById(cid).querySelector('a.chip-link');
    return { naoCriouCardNovo: depois === antes, chipEntrouNoCardCerto: chipNoAlvo };
  });
  console.log('  ', JSON.stringify(r6), '-- ambos devem ser true');

  console.log('\n7) "Onde estiver": colando com o Calendário aberto, o card aparece e a tela volta pra Lista');
  const r7 = await page.evaluate(async () => {
    if (typeof setViewMode === 'function') setViewMode('cal');
    await new Promise(r => setTimeout(r, 150));
    document.activeElement && document.activeElement.blur && document.activeElement.blur();
    document.body.focus && document.body.focus();
    const dt = new DataTransfer(); dt.setData('text/plain', 'Nota criada com o calendario aberto');
    const ev = new ClipboardEvent('paste', { clipboardData: dt, bubbles: true, cancelable: true });
    document.dispatchEvent(ev);
    await new Promise(r => setTimeout(r, 200));
    const achou = [...document.querySelectorAll('.card')].some(c => (c.querySelector('textarea')?.value||'').includes('Nota criada com o calendario aberto'));
    const listaVisivel = document.getElementById('cardsList') && getComputedStyle(document.getElementById('cardsList')).display !== 'none';
    return { achouCard: achou, listaFicouVisivel: !!listaVisivel };
  });
  console.log('  ', JSON.stringify(r7));

  console.log('\nerros de console/página:', erros.length ? JSON.stringify(erros.slice(0, 15)) : '(nenhum)');
  await browser.close();
}

(async () => {
  const chromiumExe = path.join(process.env.USERPROFILE, 'AppData/Local/ms-playwright/chromium-1232/chrome-win64/chrome.exe');
  const webkitExe = path.join(process.env.USERPROFILE, 'AppData/Local/ms-playwright/webkit-2336/Playwright.exe');
  await roda('CHROMIUM', pw.chromium, chromiumExe);
  await roda('WEBKIT', pw.webkit, webkitExe);
})().catch(e => { console.error('FALHOU:', e); process.exit(1); });
