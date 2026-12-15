// Revisão independente do Plano 21 (Diário + cards flutuantes) — script MEU.
const path = require('path');
const pw = require('playwright-core');

async function arrasta(page, de, para, passos=8, esperaMs=25) {
  await page.mouse.move(de.x, de.y);
  await page.mouse.down();
  for (let i=1;i<=passos;i++){
    await page.mouse.move(de.x+(para.x-de.x)*i/passos, de.y+(para.y-de.y)*i/passos);
    await page.waitForTimeout(esperaMs);
  }
  await page.mouse.up();
}

async function roda(nome, browserType, exePath) {
  console.log(`\n========== ${nome} ==========`);
  const browser = await browserType.launch({ executablePath: exePath, headless: true });
  const context = await browser.newContext({ viewport: { width: 1200, height: 900 } });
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

  console.log('1) Fluxograma/Órbita: janela flutuante SEM a alça nova, arrasto de sempre intacto');
  const r1 = await page.evaluate(async () => {
    const cid = addCard('Card do fluxograma', null, 0, 'texto', 'whisper');
    if (typeof abrirFluxograma === 'function') abrirFluxograma();
    await new Promise(r => setTimeout(r, 300));
    _flAbrirCard(cid);
    await new Promise(r => setTimeout(r, 300));
    const win = document.getElementById('floatwin-' + cid);
    const temAlcaCal = !!win?.querySelector('.drag-handle-cal');
    const temGripNormal = !!win?.querySelector('.drag-handle');
    return { abriu: !!win, temAlcaCal, temGripNormal, calAberto: typeof _calAberto === 'function' ? _calAberto() : null };
  });
  console.log('  ', JSON.stringify(r1), '-- temAlcaCal deve ser false, temGripNormal true, calAberto false');

  console.log('\n2) Calendário: alça de MOVER (grip normal) arrastada por cima da grade inteira NUNCA marca');
  const r2 = await page.evaluate(async () => {
    if (typeof fecharFluxograma === 'function') fecharFluxograma();
    await new Promise(r => setTimeout(r, 200));
    const cid = addCard('Card teste alca mover', null, 0, 'texto', 'whisper');
    abrirCalendario();
    await new Promise(r => setTimeout(r, 300));
    _flAbrirCard(cid);
    await new Promise(r => setTimeout(r, 300));
    const win = document.getElementById('floatwin-' + cid);
    const grip = win.querySelector('.ch .drag-handle');
    const gr = grip.getBoundingClientRect();
    return { cid, x: gr.left + gr.width / 2, y: gr.top + gr.height / 2 };
  });
  const alvoMes = await page.evaluate(() => {
    const cel = [...document.getElementById('calGrade').children].find(c => c.dataset && c.dataset.dia);
    const r = cel.getBoundingClientRect();
    return { x: r.left + r.width / 2, y: r.top + r.height / 2 };
  });
  await arrasta(page, { x: r2.x, y: r2.y }, alvoMes, 10, 20);
  const r2b = await page.evaluate((cid) => ({ quando: document.getElementById(cid).dataset.quando || null }), r2.cid);
  console.log('  ', JSON.stringify(r2b), '-- quando deve ser null (a alça de mover nunca marca)');

  console.log('\n3) Calendário: alça NOVA (verde) arrastada até uma célula MARCA de verdade');
  const r3 = await page.evaluate(async () => {
    const cid = addCard('Card teste alca marcar', null, 0, 'texto', 'whisper');
    _flAbrirCard(cid);
    await new Promise(r => setTimeout(r, 300));
    const win = document.getElementById('floatwin-' + cid);
    const alcaCal = win.querySelector('.drag-handle-cal');
    const gr = alcaCal.getBoundingClientRect();
    return { cid, temAlca: !!alcaCal, x: gr.left + gr.width / 2, y: gr.top + gr.height / 2 };
  });
  const alvoMes2 = await page.evaluate(() => {
    const cels = [...document.getElementById('calGrade').children].filter(c => c.dataset && c.dataset.dia);
    const cel = cels[12];
    const r = cel.getBoundingClientRect();
    return { x: r.left + r.width / 2, y: r.top + r.height / 2, dia: cel.dataset.dia };
  });
  await arrasta(page, { x: r3.x, y: r3.y }, alvoMes2, 10, 20);
  await page.waitForTimeout(300);
  const r3b = await page.evaluate((cid) => ({ quando: document.getElementById(cid).dataset.quando || null }), r3.cid);
  console.log('  ', JSON.stringify({ temAlca: r3.temAlca, ...r3b, esperado: alvoMes2.dia }), '-- quando deve bater com o dia alvo');

  console.log('\n4) Alça nova, soltar FORA da grade -> não marca, janela volta pro lugar');
  const r4 = await page.evaluate(async () => {
    const cid = addCard('Card teste soltar fora', null, 0, 'texto', 'whisper');
    _flAbrirCard(cid);
    await new Promise(r => setTimeout(r, 300));
    const win = document.getElementById('floatwin-' + cid);
    const posAntes = { x: win.style.left, y: win.style.top };
    const alcaCal = win.querySelector('.drag-handle-cal');
    const gr = alcaCal.getBoundingClientRect();
    return { cid, posAntes, x: gr.left + gr.width / 2, y: gr.top + gr.height / 2 };
  });
  await arrasta(page, { x: r4.x, y: r4.y }, { x: 50, y: 50 }, 10, 20); // fora da grade, no canto da tela
  await page.waitForTimeout(400);
  const r4b = await page.evaluate((cid) => {
    const win = document.getElementById('floatwin-' + cid);
    return { quando: document.getElementById(cid).dataset.quando || null, posDepois: win ? { x: win.style.left, y: win.style.top } : null, existe: !!win };
  }, r4.cid);
  console.log('  ', JSON.stringify({ posAntes: r4.posAntes, ...r4b }), '-- quando null, posDepois igual a posAntes, existe true');

  console.log('\n5) Diário: hora com 3+ notas ganha o expandir; corpo do bloco NUNCA arrasta, só a alça');
  const r5 = await page.evaluate(async () => {
    const cid1 = addCard('nota 1 as 16h', null, 0, 'texto', 'whisper');
    const cid2 = addCard('nota 2 as 16h', null, 0, 'texto', 'whisper');
    const cid3 = addCard('nota 3 as 16h', null, 0, 'texto', 'whisper');
    const hoje = new Date().toISOString().slice(0,10);
    [cid1,cid2,cid3].forEach((cid,i) => {
      const c = document.getElementById(cid);
      c.dataset.quando = hoje; c.dataset.quandoHora = '16:'+String(i*10).padStart(2,'0');
    });
    saveHistory();
    if (typeof _calAbrirDia === 'function') _calAbrirDia(hoje);
    await new Promise(r => setTimeout(r, 400));
    const btnExpandir = document.querySelector('.cal-hora-exp,[data-hora-exp]');
    return { temAlgumExpandir: !!btnExpandir };
  });
  console.log('  ', JSON.stringify(r5), '(procura heurística por classe — confirmar visualmente se der falso)');

  console.log('\n6) X de excluir: bloco baixo não mostra X; excluir manda pra Lixeira, não apaga de vez');
  const r6 = await page.evaluate(async () => {
    const cid = addCard('nota pra excluir pelo X', null, 0, 'texto', 'whisper');
    const hoje = new Date().toISOString().slice(0,10);
    const c = document.getElementById(cid);
    c.dataset.quando = hoje; c.dataset.quandoHora = '10:00';
    saveHistory();
    if (typeof _calAbrirDia === 'function') _calAbrirDia(hoje);
    await new Promise(r => setTimeout(r, 400));
    const bloco = document.querySelector(`.cal-ev[data-cid="${cid}"]`);
    if (!bloco) return { erro: 'bloco nao encontrado' };
    const xBtn = bloco.querySelector('.cal-ev-x');
    const alturaPx = bloco.getBoundingClientRect().height;
    const mostraXAntesDeFoco = xBtn ? getComputedStyle(xBtn).opacity !== '0' : false;
    return { alturaPx, temX: !!xBtn, mostraXAntesDeFoco, cid };
  });
  console.log('  ', JSON.stringify(r6), '-- mostraXAntesDeFoco deve ser false (só aparece em foco)');
  if (r6.temX) {
    const antes = await page.evaluate((cid) => document.querySelectorAll('.card').length, r6.cid);
    await page.evaluate((cid) => {
      const bloco = document.querySelector(`.cal-ev[data-cid="${cid}"]`);
      bloco.querySelector('.cal-ev-x').click();
    }, r6.cid);
    await page.waitForTimeout(300);
    const depois = await page.evaluate((cid) => {
      const card = document.getElementById(cid);
      return { cardSumiuDoDom: !card, foiParaLixeira: card ? card.dataset.del === 'true' || card.classList.contains('lixeira') : null, existeNoHistorico: (_historyCache||[]).some(h => h.text === 'nota pra excluir pelo X') };
    }, r6.cid);
    console.log('   depois de clicar no X:', JSON.stringify(depois));
  }

  console.log('\nerros de console/página:', erros.length ? JSON.stringify(erros.slice(0, 15)) : '(nenhum)');
  await browser.close();
}

(async () => {
  const chromiumExe = path.join(process.env.USERPROFILE, 'AppData/Local/ms-playwright/chromium-1232/chrome-win64/chrome.exe');
  const webkitExe = path.join(process.env.USERPROFILE, 'AppData/Local/ms-playwright/webkit-2336/Playwright.exe');
  await roda('CHROMIUM', pw.chromium, chromiumExe);
  await roda('WEBKIT', pw.webkit, webkitExe);
})().catch(e => { console.error('FALHOU:', e); process.exit(1); });
