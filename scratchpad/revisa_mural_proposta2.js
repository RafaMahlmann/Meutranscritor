const path = require('path');
const pw = require('playwright-core');

async function roda(nome, browserType, exePath) {
  console.log(`\n========== ${nome} ==========`);
  const browser = await browserType.launch({ executablePath: exePath });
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

  await page.goto('http://localhost:8010/index.html');
  await page.waitForTimeout(400);

  await page.evaluate(() => {
    folders.length = 0;
    folders.push({ id: 'f_t', name: 'Teste', color: '#4885df', parentId: null });
    for (let i = 0; i < 5; i++) {
      const id = addCard('nota de teste com texto suficiente pra passar de duas linhas quando expandida, cor ' + i, null, 0, 'texto', '', true, null, null, [], '', 'livre', false, 'f_t');
      document.getElementById(id).setAttribute('data-tc', String(i));
    }
    addCard('nota sem etiqueta', null, 0, 'texto', '', true, null, null, [], '', 'livre', false, 'f_t');
    saveHistory(); renderFolders();
  });
  await page.waitForTimeout(300);

  console.log('1) Fluxograma CLARO: bordas em FOLDER_LUZ.claro a 26%, prévia em #6b6b73');
  const r1 = await page.evaluate(() => {
    document.documentElement.setAttribute('data-theme', 'light');
    abrirFluxograma();
    _fcListarCards('f_t', 'Teste');
    const itens = [...document.querySelectorAll('#fcCardPanel .fc-lista-item')];
    const previa = getComputedStyle(document.querySelector('#fcCardPanel .fc-lista-previa'));
    return {
      qtd: itens.length,
      temSemCor: itens.some(i => !i.dataset.tc),
      todasColoridasTemCa: itens.filter(i => i.dataset.tc).every(i => i.style.getPropertyValue('--fc-lista-ca')),
      previaCor: previa.color
    };
  });
  console.log('  ', JSON.stringify(r1), '-- esperado: qtd:6, temSemCor:true, todasColoridasTemCa:true, previaCor: rgb(107, 107, 115)');

  console.log('\n2) Fluxograma ESCURO: prévia em #a3a9bb');
  const r2 = await page.evaluate(() => {
    document.documentElement.setAttribute('data-theme', 'dark');
    const previa = getComputedStyle(document.querySelector('#fcCardPanel .fc-lista-previa'));
    return { previaCor: previa.color };
  });
  console.log('  ', JSON.stringify(r2), '-- esperado: rgb(163, 169, 187)');

  console.log('\n3) Expandir um item remove o line-clamp e mostra o texto todo');
  const r3 = await page.evaluate(async () => {
    const corpo = document.querySelector('#fcCardPanel .fc-lista-item[data-tc="0"] .fc-lista-item-corpo');
    corpo.click();
    await new Promise(r => setTimeout(r, 200));
    const previa = document.querySelector('#fcCardPanel .fc-lista-item-expandida .fc-lista-previa');
    return { lineClamp: getComputedStyle(previa).webkitLineClamp, textoLength: previa.textContent.length };
  });
  console.log('  ', JSON.stringify(r3), '-- esperado: lineClamp:"none", textoLength > 90');

  console.log('\n4) Nota colorida + já aberta numa janela flutuante: os dois sinais convivem');
  const r4 = await page.evaluate(async () => {
    const card = [...document.querySelectorAll('.card[data-tc="0"]')].find(c => c.dataset.folder === 'f_t');
    _flAbrirCard(card.id, document.querySelector('#fcCardPanel .fc-lista-item[data-tc="0"] .fc-lista-item-corpo'));
    await new Promise(r => setTimeout(r, 200));
    _fcListarCards('f_t', 'Teste', true);
    await new Promise(r => setTimeout(r, 150));
    const item = document.querySelector('#fcCardPanel .fc-lista-item[data-tc="0"]');
    const cs = getComputedStyle(item);
    return { temClasseAberta: item.classList.contains('fc-lista-item-aberta'), temBgColor: cs.backgroundColor !== 'rgba(0, 0, 0, 0)', temBgImage: cs.backgroundImage.includes('gradient') };
  });
  console.log('  ', JSON.stringify(r4), '-- esperado: todos true');

  console.log('\n5) Órbita: Mural sempre com paleta ESCURA calibrada, mesmo com app no tema claro');
  const r5 = await page.evaluate(async () => {
    document.documentElement.setAttribute('data-theme', 'light');
    abrirOrbital();
    await new Promise(r => setTimeout(r, 400));
    _orbTocar('f_t'); await new Promise(r => setTimeout(r, 150));
    _orbTocar('f_t'); await new Promise(r => setTimeout(r, 400));
    const fichas = [...document.querySelectorAll('#orbMural .orb-mural-it')];
    const coloridas = fichas.filter(f => f.dataset.tc);
    const bateComEscuro = coloridas.every(f => FOLDER_LUZ.escuro[+f.dataset.tc].ca === f.style.getPropertyValue('--orb-mural-ca'));
    const previa = fichas[0] ? getComputedStyle(fichas[0].querySelector('.orb-mural-pv')).color : null;
    return { qtd: fichas.length, coloridasQtd: coloridas.length, bateComEscuro, previaCor: previa };
  });
  console.log('  ', JSON.stringify(r5), '-- esperado: qtd:6, coloridasQtd:5, bateComEscuro:true, previaCor: rgb(163, 169, 187)');

  console.log('\n6) Grid órfã (número ímpar em 2 colunas): estica a linha toda, zero sobreposição');
  const r6 = await page.evaluate(async () => {
    const algum = document.querySelector('.card[data-folder="f_t"]:not([data-tc])');
    doDelete(algum.id); saveHistory();
    await new Promise(r => setTimeout(r, 150));
    _orbAbrirMural('f_t');
    await new Promise(r => setTimeout(r, 400));
    const fichas = [...document.querySelectorAll('#orbMural .orb-mural-it')];
    const orfa = fichas.find(f => f.classList.contains('orfa'));
    const rects = fichas.map(f => f.getBoundingClientRect());
    let sobreposicoes = 0;
    for (let i = 0; i < rects.length; i++) for (let j = i + 1; j < rects.length; j++) {
      const a = rects[i], b = rects[j];
      const ox = Math.max(0, Math.min(a.right, b.right) - Math.max(a.left, b.left));
      const oy = Math.max(0, Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top));
      if (ox > 2 && oy > 2) sobreposicoes++;
    }
    return { qtd: fichas.length, temOrfa: !!orfa, orfaGridColumn: orfa ? getComputedStyle(orfa).gridColumn : null, sobreposicoes };
  });
  console.log('  ', JSON.stringify(r6), '-- esperado: qtd:5, temOrfa:true, orfaGridColumn:"1 / -1", sobreposicoes:0');

  console.log('\n7) Expandir uma ficha do Mural não sobrepõe as vizinhas (bug do overflow:hidden)');
  const r7 = await page.evaluate(async () => {
    const corpo = document.querySelector('#orbMural .orb-mural-it .orb-mural-corpo');
    corpo.click();
    await new Promise(r => setTimeout(r, 300));
    const fichas = [...document.querySelectorAll('#orbMural .orb-mural-it')];
    const rects = fichas.map(f => f.getBoundingClientRect());
    let sobreposicoes = 0;
    for (let i = 0; i < rects.length; i++) for (let j = i + 1; j < rects.length; j++) {
      const a = rects[i], b = rects[j];
      const ox = Math.max(0, Math.min(a.right, b.right) - Math.max(a.left, b.left));
      const oy = Math.max(0, Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top));
      if (ox > 2 && oy > 2) sobreposicoes++;
    }
    return { temAberta: !!document.querySelector('#orbMural .orb-mural-it.aberta'), sobreposicoes };
  });
  console.log('  ', JSON.stringify(r7), '-- esperado: temAberta:true, sobreposicoes:0');

  console.log('\nerros de console/pagina:', erros.length ? JSON.stringify(erros.slice(0, 15)) : '(nenhum)');
  await browser.close();
}

(async () => {
  const chromiumExe = path.join(process.env.USERPROFILE, 'AppData/Local/ms-playwright/chromium-1232/chrome-win64/chrome.exe');
  const webkitExe = path.join(process.env.USERPROFILE, 'AppData/Local/ms-playwright/webkit-2336/Playwright.exe');
  await roda('CHROMIUM', pw.chromium, chromiumExe);
  await roda('WEBKIT', pw.webkit, webkitExe);
})().catch(e => { console.error('FALHOU:', e); process.exit(1); });
