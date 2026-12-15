// Diagnostico do Fluxograma: contagem mentirosa, medidas do no, palco.
const path = require('path');
const fs = require('fs');
const motor = process.argv[2] || 'chromium';
const pw = require('playwright-core');
const EXE = {
  chromium: path.join(process.env.USERPROFILE, 'AppData/Local/ms-playwright/chromium-1232/chrome-win64/chrome.exe'),
  webkit: path.join(process.env.USERPROFILE, 'AppData/Local/ms-playwright/webkit-2336/Playwright.exe'),
};
const OUT = path.join(__dirname, 'fluxo-shots');
if (!fs.existsSync(OUT)) fs.mkdirSync(OUT);

const SEED = () => {
  folders.length = 0;
  folders.push({ id: 'f_proj', name: 'Projetos', color: '#3b82f6', parentId: null });
  folders.push({ id: 'f_sub', name: 'Cliente Aurora', color: '#3b82f6', parentId: 'f_proj' });
  folders.push({ id: 'f_sub2', name: 'Cliente Bravo', color: '#3b82f6', parentId: 'f_proj' });
  folders.push({ id: 'f_est', name: 'Estudos', color: '#f59e0b', parentId: null });
  folders.push({ id: 'f_est_a', name: 'Direito', color: '#f59e0b', parentId: 'f_est' });
  folders.push({ id: 'f_pes', name: 'Pessoal', color: '#10b981', parentId: null });
  saveFolders();
  // 3 diretos em Projetos
  for (let i = 1; i <= 3; i++) addCard('Reuniao ' + i + ': combinamos o escopo, o prazo e o valor. Falta o contrato.', null, 0, 'text', '', true, null, null, [], 'Reuniao ' + i, 'livre', false, 'f_proj');
  // 4 nas subpastas
  for (let i = 1; i <= 2; i++) addCard('Aurora ' + i + ': ajuste de layout pedido pelo cliente na quinta.', null, 0, 'text', '', true, null, null, [], 'Aurora ' + i, 'livre', false, 'f_sub');
  for (let i = 1; i <= 2; i++) addCard('Bravo ' + i + ': orcamento revisado, aguardando resposta.', null, 0, 'text', '', true, null, null, [], 'Bravo ' + i, 'livre', false, 'f_sub2');
  for (let i = 1; i <= 5; i++) addCard('Aula ' + i + ': resumo da aula sobre prescricao e decadencia.', null, 0, 'text', '', true, null, null, [], 'Aula ' + i, 'livre', false, 'f_est_a');
  for (let i = 1; i <= 2; i++) addCard('Solto ' + i, null, 0, 'text', '', true, null, null, [], 'Solto ' + i, 'livre', false, '');
  folderExpanded.add('f_proj'); folderExpanded.add('f_est');
  renderFolders();
};

(async () => {
  const browser = await pw[motor].launch({ executablePath: EXE[motor] });
  const erros = [];
  const context = await browser.newContext({ viewport: { width: 1320, height: 880 } });
  await context.addInitScript(() => {
    localStorage.setItem('vox_mic_granted', '1'); localStorage.setItem('vox_onboarded', '1'); localStorage.setItem('vox_intro_seen', '1');
  });
  const page = await context.newPage();
  page.on('pageerror', e => erros.push('pageerror: ' + e.message));
  page.on('console', m => { const tx = m.text(); if (m.type() === 'error' && !tx.includes('ServiceWorker') && !tx.includes('fetching the script')) erros.push('console: ' + tx) });
  await page.goto('http://localhost:8843/index.html');
  await page.waitForTimeout(500);
  await page.evaluate(SEED);
  await page.evaluate(() => abrirFluxograma());
  await page.waitForTimeout(700);

  // ── contagem: o que o no diz vs o que o painel diz vs o que existe de fato
  const cont = await page.evaluate(() => {
    const nos = [...document.querySelectorAll('#fcNodes .fc-node')].map(n => ({
      id: n.dataset.fcId || '(raiz)',
      rotulo: n.dataset.fcRotulo,
      numeroNoNo: n.querySelector('.fc-node-count')?.textContent,
      title: n.title,
      w: Math.round(n.getBoundingClientRect().width),
      h: Math.round(n.getBoundingClientRect().height),
    }));
    const diretos = id => { const a = id === null ? '' : id; return _flTodosCards().filter(c => (c.dataset.folder || '') === a).length };
    const rec = id => _fcCardsDaPasta(id).length;
    return {
      nos,
      projetos: { direto: diretos('f_proj'), recursivo: rec('f_proj'), numeroDoNo: nos.find(n => n.id === 'f_proj')?.numeroNoNo },
      raiz: { direto: diretos(null), recursivo: rec(null), numeroDoNo: nos.find(n => n.id === '(raiz)')?.numeroNoNo },
      estudos: { direto: diretos('f_est'), recursivo: rec('f_est'), numeroDoNo: nos.find(n => n.id === 'f_est')?.numeroNoNo },
      pessoal: { direto: diretos('f_pes'), recursivo: rec('f_pes'), numeroDoNo: nos.find(n => n.id === 'f_pes')?.numeroNoNo },
    };
  });
  console.log('=== ' + motor + ' — CONTAGEM ===');
  console.log(JSON.stringify(cont.projetos), '<- Projetos');
  console.log(JSON.stringify(cont.raiz), '<- Tudo(raiz)');
  console.log(JSON.stringify(cont.estudos), '<- Estudos');
  console.log(JSON.stringify(cont.pessoal), '<- Pessoal (vazia)');
  console.log('nos:', JSON.stringify(cont.nos, null, 1));

  // clica em Projetos -> painel
  await page.click('.fc-node[data-fc-id="f_proj"]');
  await page.waitForTimeout(600);
  const painel = await page.evaluate(() => {
    const p = document.getElementById('fcCardPanel');
    const r = p.getBoundingClientRect();
    return {
      cabecalho: p.querySelector('.fc-card-panel-hd strong')?.textContent,
      contador: p.querySelector('.fc-card-panel-dt')?.textContent,
      itens: p.querySelectorAll('.fc-lista-item').length,
      nomes: [...p.querySelectorAll('.fc-lista-nome')].map(n => n.textContent),
      vazio: p.querySelector('.fc-lista-vazia')?.textContent || null,
      largura: Math.round(r.width),
      alturaPalco: Math.round(document.getElementById('fcCanvasWrap').getBoundingClientRect().height),
      larguraPalco: Math.round(document.getElementById('fcCanvasWrap').getBoundingClientRect().width),
    };
  });
  console.log('PAINEL em Projetos:', JSON.stringify(painel, null, 1));
  await page.screenshot({ path: path.join(OUT, motor + '_hoje_desktop.png') });

  // pasta vazia -> texto de estado vazio
  await page.click('.fc-node[data-fc-id="f_pes"]');
  await page.waitForTimeout(500);
  const vazio = await page.evaluate(() => ({
    contador: document.querySelector('.fc-card-panel-dt')?.textContent,
    vazio: document.querySelector('.fc-lista-vazia')?.textContent,
  }));
  console.log('PAINEL em Pessoal (vazia):', JSON.stringify(vazio));

  // Estudos: 0 diretos, 5 na subpasta -> a mentira maxima
  await page.click('.fc-node[data-fc-id="f_est"]');
  await page.waitForTimeout(500);
  const est = await page.evaluate(() => ({
    contador: document.querySelector('.fc-card-panel-dt')?.textContent,
    itens: document.querySelectorAll('.fc-lista-item').length,
    numeroNoNo: document.querySelector('.fc-node[data-fc-id="f_est"] .fc-node-count')?.textContent,
    diretosDeVerdade: _flTodosCards().filter(c => (c.dataset.folder || '') === 'f_est').length,
  }));
  console.log('PAINEL em Estudos (0 diretos, 5 na sub):', JSON.stringify(est));

  // cores/contraste do no
  const estilo = await page.evaluate(() => {
    const n = document.querySelector('.fc-node[data-fc-id="f_proj"]');
    const cs = getComputedStyle(n);
    const link = document.querySelector('.fc-link');
    return {
      no_bg: cs.backgroundColor, no_border: cs.border, no_shadow: cs.boxShadow,
      no_transition: cs.transition, no_font: cs.fontSize,
      count_color: getComputedStyle(n.querySelector('.fc-node-count')).color,
      link_stroke: link ? getComputedStyle(link).stroke : null,
      link_w: link ? getComputedStyle(link).strokeWidth : null,
      wrap_bg: getComputedStyle(document.getElementById('fcCanvasWrap')).backgroundColor,
    };
  });
  console.log('ESTILO:', JSON.stringify(estilo, null, 1));

  // 375
  await page.setViewportSize({ width: 375, height: 780 });
  await page.waitForTimeout(400);
  await page.evaluate(() => { _fcEnquadrar(); _fcListarCards('f_proj', 'Projetos') });
  await page.waitForTimeout(600);
  await page.screenshot({ path: path.join(OUT, motor + '_hoje_375.png') });
  const m375 = await page.evaluate(() => {
    const p = document.getElementById('fcCardPanel').getBoundingClientRect();
    const w = document.getElementById('fcCanvasWrap').getBoundingClientRect();
    return { painelH: Math.round(p.height), painelTop: Math.round(p.top), palcoH: Math.round(w.height), palcoW: Math.round(w.width), escala: _fcS };
  });
  console.log('375:', JSON.stringify(m375));

  console.log('ERROS:', erros.length ? erros : 'nenhum');
  await browser.close();
})();
