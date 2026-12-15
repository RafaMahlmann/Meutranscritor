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
    folders.push({ id: 'f_raiz', name: 'Raiz Teste', color: '#10b981', parentId: null });
    folders.push({ id: 'f_sub', name: 'Sub Teste', color: '#10b981', parentId: 'f_raiz' });
    folders.push({ id: 'f_neta', name: 'Neta Teste', color: '#10b981', parentId: 'f_sub' });
    addCard('card na raiz', null, 0, 'texto', '', true, null, null, [], '', 'livre', false, 'f_raiz');
    addCard('card na sub', null, 0, 'texto', '', true, null, null, [], '', 'livre', false, 'f_sub');
    addCard('card na neta', null, 0, 'texto', '', true, null, null, [], '', 'livre', false, 'f_neta');
    saveFolders(); folderExpanded.add('f_raiz'); folderExpanded.add('f_sub'); saveFolders(); renderFolders();
  });
  await page.waitForTimeout(300);

  console.log('1) Apagar a RAIZ pelo menu direito no Fluxograma -> familia inteira some');
  await page.evaluate(() => abrirFluxograma());
  await page.waitForTimeout(500);
  const noRaiz = await page.evaluate(() => {
    const el = document.querySelector('.fc-node[data-fc-id="f_raiz"]');
    const r = el.getBoundingClientRect();
    return { x: r.left + r.width / 2, y: r.top + r.height / 2 };
  });
  await page.mouse.click(noRaiz.x, noRaiz.y, { button: 'right' });
  await page.waitForTimeout(250);
  const itemApagar = await page.evaluate(() => {
    const alvo = [...document.querySelectorAll('.mapa-menu [role="menuitem"]')].find(e => /apagar pasta/i.test(e.textContent || ''));
    if (!alvo) return null;
    const r = alvo.getBoundingClientRect();
    return { x: r.left + r.width / 2, y: r.top + r.height / 2 };
  });
  console.log('  item "Apagar pasta" encontrado:', !!itemApagar);
  if (itemApagar) {
    await page.mouse.click(itemApagar.x, itemApagar.y);
    await page.waitForTimeout(300);
  }
  const r1 = await page.evaluate(() => ({
    pastasVisiveis: folders.filter(f => !f.del && !f.arch).map(f => f.name),
    raizDel: folders.find(f => f.id === 'f_raiz')?.del,
    subDel: folders.find(f => f.id === 'f_sub')?.del,
    netaDel: folders.find(f => f.id === 'f_neta')?.del,
    cardsVivos: [...document.querySelectorAll('#cardsList .card:not(.proc-card)')].filter(c => !_cardNaLixeira(c)).length,
  }));
  console.log('  ', JSON.stringify(r1), '-- so raiz marcada .del=true; sub/neta NAO marcadas (herdam); 0 cards vivos');

  console.log('\n2) Desfazer traz TUDO de volta (raiz + sub + neta + 3 cards)');
  const toastUndo = await page.evaluate(() => {
    const btn = document.querySelector('.toast-desfazer, [class*="desfazer"], button');
    // procura por texto "Desfazer" em qualquer botao visivel
    const alvo = [...document.querySelectorAll('button')].find(b => /desfazer/i.test(b.textContent || ''));
    if (!alvo) return null;
    const r = alvo.getBoundingClientRect();
    return { x: r.left + r.width / 2, y: r.top + r.height / 2, texto: alvo.textContent.trim() };
  });
  console.log('  botao de desfazer achado:', JSON.stringify(toastUndo));
  if (toastUndo) {
    await page.mouse.click(toastUndo.x, toastUndo.y);
    await page.waitForTimeout(300);
  }
  const r2 = await page.evaluate(() => ({
    pastasVisiveis: folders.filter(f => !f.del && !f.arch).map(f => f.name),
    cardsVivos: [...document.querySelectorAll('#cardsList .card:not(.proc-card)')].filter(c => !_cardNaLixeira(c)).length,
  }));
  console.log('  ', JSON.stringify(r2), '-- 3 pastas de volta, 3 cards vivos');

  console.log('\n3) Foco orfao na Orbita: entra na Neta, apaga a Sub (ancestral) -> foco sobe pra Raiz');
  await page.evaluate(() => { fecharFluxograma(); abrirOrbital(); });
  await page.waitForTimeout(700);
  await page.evaluate(() => { _orbIrPara('f_raiz'); });
  await page.waitForTimeout(400);
  await page.evaluate(() => { _orbIrPara('f_sub'); });
  await page.waitForTimeout(400);
  await page.evaluate(() => { _orbIrPara('f_neta'); });
  await page.waitForTimeout(400);
  const focoAntes = await page.evaluate(() => _orbFoco);
  console.log('  foco antes:', focoAntes, '(esperado: f_neta)');
  await page.evaluate(() => { pastaParaLixeira('f_sub'); }); // apaga um ANCESTRAL do foco atual
  await page.waitForTimeout(400);
  const focoDepois = await page.evaluate(() => ({ foco: _orbFoco, temJanelaOrbita: !!document.getElementById('orbOverlay') }));
  console.log('  foco depois de apagar ancestral (Sub):', JSON.stringify(focoDepois), '-- esperado: foco vira f_raiz (unico ancestral vivo)');
  // desfaz pra nao atrapalhar os proximos testes
  await page.evaluate(() => { restaurarPastaDaLixeira('f_sub', true); });
  await page.waitForTimeout(300);

  console.log('\n4) Botao VOLTAR da Orbita: navega ate a raiz e desabilita em "Tudo"');
  await page.evaluate(() => { _orbIrPara('f_neta'); });
  await page.waitForTimeout(400);
  const seq = [];
  for (let i = 0; i < 4; i++) {
    const antes = await page.evaluate(() => _orbFoco);
    await page.evaluate(() => _orbVoltar());
    await page.waitForTimeout(350);
    const depois = await page.evaluate(() => ({ foco: _orbFoco, desabilitado: document.getElementById('orbVoltar')?.disabled }));
    seq.push({ antes, ...depois });
  }
  seq.forEach((s, i) => console.log(`  passo ${i + 1}:`, JSON.stringify(s)));

  console.log('\n5) "Limpar pasta" (comportamento antigo) continua existindo e funcionando');
  await page.evaluate(() => {
    folders.push({ id: 'f_limpar', name: 'Pra Limpar', color: null, parentId: null });
    addCard('vai ficar sem pasta', null, 0, 'texto', '', true, null, null, [], '', 'livre', false, 'f_limpar');
    saveFolders(); renderFolders();
  });
  await page.waitForTimeout(200);
  await page.evaluate(() => { clearFolder('f_limpar'); });
  await page.waitForTimeout(200);
  const r5 = await page.evaluate(() => {
    const card = [...document.querySelectorAll('#cardsList .card')].find(c => c.textContent.includes('vai ficar sem pasta'));
    return { pastaAindaExiste: folders.some(f => f.id === 'f_limpar'), cardSemPasta: card ? card.dataset.folder === '' : null };
  });
  console.log('  ', JSON.stringify(r5), '-- pasta continua existindo, card ficou sem pasta (comportamento antigo preservado)');

  console.log('\nerros de console/pagina:', erros.length ? JSON.stringify(erros.slice(0, 10)) : '(nenhum)');
  await browser.close();
}

(async () => {
  const chromiumExe = path.join(process.env.USERPROFILE, 'AppData/Local/ms-playwright/chromium-1232/chrome-win64/chrome.exe');
  const webkitExe = path.join(process.env.USERPROFILE, 'AppData/Local/ms-playwright/webkit-2336/Playwright.exe'); await roda('WEBKIT', pw.webkit, webkitExe);
})().catch(e => { console.error('FALHOU:', e); process.exit(1); });
