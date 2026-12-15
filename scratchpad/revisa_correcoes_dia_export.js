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

  const cids = await page.evaluate(() => {
    folders.length = 0;
    folders.push({ id: 'f_x', name: 'X', color: '#8b5cf6', parentId: null });
    const hj = new Date();
    const k = hj.getFullYear() + '-' + String(hj.getMonth() + 1).padStart(2, '0') + '-' + String(hj.getDate()).padStart(2, '0');
    const idMarcado = addCard('nota marcada', null, 0, 'texto', '', true, null, null, [], '', 'livre', false, 'f_x');
    document.getElementById(idMarcado).dataset.quando = k;
    const idSemMarca = addCard('nota sem marca', null, 0, 'texto', '', true, null, null, [], '', 'livre', false, 'f_x');
    saveHistory(); renderFolders();
    abrirCalendario();
    _calAbrirDia(k);
    return { idMarcado, idSemMarca };
  });
  await page.waitForTimeout(400);

  console.log('1) Clique simples (sem arrastar) na fita da visão Dia abre a nota');
  const r1 = await page.evaluate(async (cid) => {
    const el = document.querySelector(`#calDiaTodoFitas .cal-fita[data-cid="${cid}"], #calDiaTodoFitas .cal-pt[data-cid="${cid}"]`);
    if (!el) return { achou: false };
    const r = el.getBoundingClientRect();
    const x = r.left + r.width / 2, y = r.top + r.height / 2;
    const opts = { bubbles: true, clientX: x, clientY: y, pointerId: 99, pointerType: 'mouse', button: 0 };
    el.dispatchEvent(new PointerEvent('pointerdown', opts));
    el.dispatchEvent(new PointerEvent('pointerup', opts));
    await new Promise(res => setTimeout(res, 200));
    return { achou: true, abriu: _flAbertas.some(a => a.id === cid) };
  }, cids.idMarcado);
  console.log('  ', JSON.stringify(r1), '-- esperado: {achou:true, abriu:true}');

  await page.evaluate(() => { _flAbertas.slice().forEach(a => _flFecharJanela(a.id)); });
  await page.waitForTimeout(200);

  console.log('\n2) Arrastar (moveu) a fita NÃO abre a nota');
  const r2 = await page.evaluate(async (cid) => {
    const el = document.querySelector(`#calDiaTodoFitas .cal-fita[data-cid="${cid}"], #calDiaTodoFitas .cal-pt[data-cid="${cid}"]`);
    const r = el.getBoundingClientRect();
    const x = r.left + r.width / 2, y = r.top + r.height / 2;
    el.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, clientX: x, clientY: y, pointerId: 97, pointerType: 'mouse', button: 0 }));
    for (let i = 1; i <= 8; i++) {
      el.dispatchEvent(new PointerEvent('pointermove', { bubbles: true, clientX: x + i * 15, clientY: y + i * 4, pointerId: 97, pointerType: 'mouse' }));
      await new Promise(res => setTimeout(res, 20));
    }
    await new Promise(res => setTimeout(res, 80));
    el.dispatchEvent(new PointerEvent('pointerup', { bubbles: true, clientX: x + 120, clientY: y + 32, pointerId: 97, pointerType: 'mouse' }));
    await new Promise(res => setTimeout(res, 300));
    return { abriu: _flAbertas.length > 0 };
  }, cids.idMarcado);
  console.log('  ', JSON.stringify(r2), '-- esperado: {abriu:false}');

  console.log('\n3) Exports carregam a marca do calendário (nota marcada) e ficam iguais a antes (nota sem marca)');
  const r3 = await page.evaluate((cids) => {
    const md = cardMarkdown(cids.idMarcado);
    const mdSemMarca = cardMarkdown(cids.idSemMarca);
    let capturas = [];
    const dlOriginal = window.dl;
    window.dl = (content, filename) => capturas.push({ content, filename });
    exportCard(cids.idMarcado, 'txt');
    exportCard(cids.idMarcado, 'html');
    exportCard(cids.idSemMarca, 'txt');
    exportAll('md');
    exportAll('txt');
    exportFolder('f_x');
    exportObsidian();
    window.dl = dlOriginal;
    return {
      mdMarcadoTemMarked: md.includes('\nmarked: '),
      mdSemMarcaSemMarked: !mdSemMarca.includes('marked:'),
      txtMarcadoTemMarcado: capturas[0].content.includes('marcado:'),
      htmlMarcadoTemMarcado: capturas[1].content.includes('marcado:'),
      txtSemMarcaSemMarcado: !capturas[2].content.includes('marcado:'),
      exportAllMdTemMarcado: capturas[3].content.includes('Marcado:'),
      exportAllTxtTemMarcado: capturas[4].content.includes('marcado:'),
      exportFolderTemMarcado: capturas[5].content.includes('Marcado:'),
      obsidianTemMarked: capturas[6].content.includes('\nmarked: ')
    };
  }, cids);
  console.log('  ', JSON.stringify(r3, null, 2));
  const okR3 = Object.values(r3).every(Boolean);
  console.log('   -- tudo true?', okR3);

  console.log('\nerros de console/pagina:', erros.length ? JSON.stringify(erros.slice(0, 10)) : '(nenhum)');
  await browser.close();
  return { r1, r2, r3, erros };
}

(async () => {
  const chromiumExe = path.join(process.env.USERPROFILE, 'AppData/Local/ms-playwright/chromium-1232/chrome-win64/chrome.exe');
  const webkitExe = path.join(process.env.USERPROFILE, 'AppData/Local/ms-playwright/webkit-2336/Playwright.exe');
  await roda('CHROMIUM', pw.chromium, chromiumExe);
  await roda('WEBKIT', pw.webkit, webkitExe);
})().catch(e => { console.error('FALHOU:', e); process.exit(1); });
