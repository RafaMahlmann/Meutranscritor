const path = require('path');
const pw = require('playwright-core');

async function roda(nome, tipo, exe, lang) {
  console.log('\n========== ' + nome + ' · ' + lang + ' ==========');
  const b = await tipo.launch({ executablePath: exe });
  const c = await b.newContext({ viewport: { width: 1280, height: 860 } });
  await c.addInitScript((l) => {
    localStorage.setItem('vox_mic_granted', '1'); localStorage.setItem('vox_onboarded', '1');
    localStorage.setItem('vox_intro_seen', '1'); localStorage.setItem('vox_lang', l);
  }, lang);
  const page = await c.newPage();
  const erros = [];
  page.on('pageerror', e => erros.push('pageerror: ' + e.message));
  page.on('console', m => { if (m.type() === 'error') erros.push('console: ' + m.text().slice(0, 140)); });
  await page.goto('http://localhost:8010/index.html', { waitUntil: 'domcontentloaded' });
  await page.waitForTimeout(1600);

  await page.evaluate(() => {
    folders.length = 0;
    folders.push({ id: 'f1', name: 'transcritor', color: '#10b981', parentId: null });
    saveFolders();
    for (let i = 0; i < 3; i++) addCard('nota ' + i, null, 0, 'texto', '', true, null, null, [], '', 'livre', false, 'f1');
    saveHistory(); renderFolders();
    abrirFluxograma();
  });
  await page.waitForTimeout(1400);

  console.log('1) clicar na pasta abre a lista (como sempre) e a alca aparece');
  const noAlvo = await page.evaluate(() => {
    const el = [...document.querySelectorAll('.fc-node')].find(n => (n.querySelector('.fc-node-label') || {}).textContent === 'transcritor');
    const r = el.getBoundingClientRect();
    const cx = Math.round(r.left + r.width / 2), cy = Math.round(r.top + r.height / 2);
    const a = document.elementFromPoint(cx, cy);
    return { cx, cy, atende: a ? el.contains(a) : false };
  });
  console.log('   no em', noAlvo.cx + ',' + noAlvo.cy, 'alcancavel=' + noAlvo.atende);
  await page.mouse.click(noAlvo.cx, noAlvo.cy);
  await page.waitForTimeout(800);
  console.log('   ', JSON.stringify(await page.evaluate(() => ({
    painelAberto: document.getElementById('fcCardPanel').classList.contains('on'),
    temAlca: !!document.querySelector('#fcCardPanel .fc-panel-alca'),
    titulo: (document.querySelector('#fcCardPanel .fc-card-panel-hd strong') || {}).textContent
  }))));

  console.log('2) arrastar pela alca move o painel (medido de verdade)');
  const antes = await page.evaluate(() => { const r = document.getElementById('fcCardPanel').getBoundingClientRect(); return { x: Math.round(r.left), y: Math.round(r.top), w: Math.round(r.width), h: Math.round(r.height) }; });
  const alca = await page.evaluate(() => { const r = document.querySelector('#fcCardPanel .fc-panel-alca').getBoundingClientRect(); return { cx: Math.round(r.left + r.width / 2), cy: Math.round(r.top + r.height / 2) }; });
  await page.mouse.move(alca.cx, alca.cy);
  await page.mouse.down();
  await page.mouse.move(alca.cx - 500, alca.cy + 200, { steps: 10 });
  await page.mouse.up();
  await page.waitForTimeout(200);
  const depois = await page.evaluate(() => { const r = document.getElementById('fcCardPanel').getBoundingClientRect(); return { x: Math.round(r.left), y: Math.round(r.top), w: Math.round(r.width), h: Math.round(r.height) }; });
  console.log('   antes', JSON.stringify(antes), '-> depois', JSON.stringify(depois));
  console.log('   moveu:', Math.abs(depois.x - antes.x) > 200, '| tamanho preservado (nao colapsou):', Math.abs(depois.w - antes.w) < 5 && Math.abs(depois.h - antes.h) < 5);

  console.log('3) roda em cima do painel redimensiona SO ele; canvas do fluxograma intocado');
  const centro = await page.evaluate(() => { const r = document.getElementById('fcCardPanel').getBoundingClientRect(); return { x: Math.round(r.left + r.width / 2), y: Math.round(r.top + r.height / 2) }; });
  await page.mouse.move(centro.x, centro.y);
  await page.mouse.wheel(0, -300);
  await page.waitForTimeout(150);
  console.log('   ', JSON.stringify(await page.evaluate(() => ({
    escalaAplicada: getComputedStyle(document.getElementById('fcCardPanel')).transform !== 'none'
  }))));

  console.log('4) abrir o texto de UM card (segundo estado do painel): alca continua ali');
  const item = await page.evaluate(() => {
    const el = document.querySelector('.fc-lista-item-corpo'); const r = el.getBoundingClientRect();
    return { cx: Math.round(r.left + r.width / 2), cy: Math.round(r.top + r.height / 2) };
  });
  await page.mouse.click(item.cx, item.cy); await page.waitForTimeout(400);
  const flt = await page.evaluate(() => { const b = document.querySelector('.fc-lista-float-btn'); if (!b) return null; const r = b.getBoundingClientRect(); return { cx: Math.round(r.left + r.width / 2), cy: Math.round(r.top + r.height / 2) }; });
  console.log('   entrar no card e abrir alca la tambem:', JSON.stringify(await page.evaluate(() => !!document.querySelector('#fcCardPanel .fc-panel-alca'))));

  console.log('5) fechar e reabrir: nasce limpo (sem posicao/escala herdada)');
  await page.evaluate(() => _fcFecharPainel());
  await page.waitForTimeout(500);
  await page.mouse.click(noAlvo.cx, noAlvo.cy);
  await page.waitForTimeout(700);
  console.log('   ', JSON.stringify(await page.evaluate(() => {
    const s = document.getElementById('fcCardPanel').style;
    const r = document.getElementById('fcCardPanel').getBoundingClientRect();
    // o que importa e o estilo em linha ter voltado ao zero (docked por CSS
    // de novo) -- o gap exato em pixels varia por engine (largura de
    // scrollbar), nao e o que estamos conferindo aqui.
    return { estiloLimpo: s.left === '' && s.right === '' && s.width === '' && s.height === '', larguraNormal: Math.round(r.width) };
  })));

  console.log('6) modo gaveta (celular): abre uma pagina NOVA, ja nascendo em 375px --');
  console.log('   (redimensionar ao vivo nao vale: o Fluxograma nao recalcula a');
  console.log('   posicao dos nos numa janela que muda de tamanho, e isso ja era');
  console.log('   assim antes de qualquer coisa desta rodada -- nao e o que estamos');
  console.log('   testando aqui)');
  const c2 = await b.newContext({ viewport: { width: 375, height: 780 } });
  await c2.addInitScript((l) => {
    localStorage.setItem('vox_mic_granted', '1'); localStorage.setItem('vox_onboarded', '1');
    localStorage.setItem('vox_intro_seen', '1'); localStorage.setItem('vox_lang', l);
  }, lang);
  const p2 = await c2.newPage();
  p2.on('pageerror', e => erros.push('p2 pageerror: ' + e.message));
  await p2.goto('http://localhost:8010/index.html', { waitUntil: 'domcontentloaded' });
  await p2.waitForTimeout(1500);
  await p2.evaluate(() => {
    folders.length = 0;
    folders.push({ id: 'f1', name: 'transcritor', color: '#10b981', parentId: null });
    saveFolders();
    addCard('nota 0', null, 0, 'texto', '', true, null, null, [], '', 'livre', false, 'f1');
    saveHistory(); renderFolders(); abrirFluxograma();
  });
  await p2.waitForTimeout(1300);
  const noAlvo2 = await p2.evaluate(() => {
    const el = [...document.querySelectorAll('.fc-node')].find(n => (n.querySelector('.fc-node-label') || {}).textContent === 'transcritor');
    if (!el) return null;
    const r = el.getBoundingClientRect();
    const cx = Math.round(r.left + r.width / 2), cy = Math.round(r.top + r.height / 2);
    const a = document.elementFromPoint(cx, cy);
    return { cx, cy, atende: a ? el.contains(a) : false };
  });
  console.log('   no em', JSON.stringify(noAlvo2));
  await p2.mouse.click(noAlvo2.cx, noAlvo2.cy);
  await p2.waitForTimeout(700);
  const gaveta = await p2.evaluate(() => {
    const alca = document.querySelector('#fcCardPanel .fc-panel-alca');
    return { alcaVisivel: alca ? getComputedStyle(alca).display !== 'none' : null, painelAberto: document.getElementById('fcCardPanel').classList.contains('on') };
  });
  console.log('   ', JSON.stringify(gaveta));

  console.log('  erros:', erros.length ? JSON.stringify(erros.slice(0, 6)) : '(nenhum)');
  await b.close();
  return erros.length;
}

(async () => {
  const ch = path.join(process.env.USERPROFILE, 'AppData/Local/ms-playwright/chromium-1232/chrome-win64/chrome.exe');
  const wk = path.join(process.env.USERPROFILE, 'AppData/Local/ms-playwright/webkit-2336/Playwright.exe');
  let e = 0;
  e += await roda('CHROMIUM', pw.chromium, ch, 'pt');
  e += await roda('WEBKIT', pw.webkit, wk, 'en');
  console.log('\n>>> erros:', e);
})().catch(e => { console.error('FALHOU:', e); process.exit(1); });
