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
    folders.push({ id: 'f_trab', name: 'Trabalho', color: '#3b82f6', parentId: null });
    folders.push({ id: 'f_fac', name: 'Faculdade', color: '#f97316', parentId: null });
    for (let i = 0; i < 4; i++) addCard('card verde ' + i, null, 0, 'texto', '', true, null, null, [], '', 'livre', false, i < 2 ? 'f_fac' : (i === 2 ? 'f_trab' : ''));
    addCard('card verde arquivado', null, 0, 'texto', '', true, null, null, [], '', 'livre', false, '');
    addCard('card verde na lixeira', null, 0, 'texto', '', true, null, null, [], '', 'livre', false, '');
    [...document.querySelectorAll('#cardsList .card:not(.proc-card)')].forEach(c => c.dataset.tc = '0'); // todos verdes
    const ids = [...document.querySelectorAll('#cardsList .card:not(.proc-card)')].map(c => c.id);
    document.getElementById(ids[4]).dataset.arch = '1';
    document.getElementById(ids[5]).dataset.del = '1';
    saveFolders(); saveHistory(); renderFolders(); applyFolderFilter();
  });
  await page.waitForTimeout(300);

  console.log('1) BUG 1 -- contador do painel bate com o que o clique mostra (fora de pasta)');
  const r1 = await page.evaluate(() => {
    const dot = document.querySelector('.cf-wrap[data-cf="0"] .cf-dot');
    const numeroNaBolinha = dot ? dot.querySelector('.cf-n i')?.textContent : null;
    selecionarFiltroCor(0);
    const visiveisAoClicar = [...document.querySelectorAll('#cardsList .card:not(.proc-card)')].filter(c => !c.classList.contains('folder-hidden') && !c.classList.contains('hidden') && getComputedStyle(c).display !== 'none').length;
    selecionarFiltroCor(0); // desliga de novo
    return { numeroNaBolinha, visiveisAoClicar };
  });
  console.log('  ', JSON.stringify(r1), '-- deve ser 4 (2 vivos soltos+trabalho+faculdade), NAO 6 (arquivado/lixeira fora)');

  console.log('\n2) BUG 1b -- dentro da pasta Faculdade, o contador mostra so os 2 daquela pasta');
  await page.evaluate(() => { selectFolder('f_fac'); });
  await page.waitForTimeout(200);
  const r2 = await page.evaluate(() => {
    const dot = document.querySelector('.cf-wrap[data-cf="0"] .cf-dot');
    return { numero: dot ? dot.querySelector('.cf-n i')?.textContent : '(sumiu)' };
  });
  console.log('  ', JSON.stringify(r2), '-- deve ser 2');
  await page.evaluate(() => { selectFolder(null); });
  await page.waitForTimeout(200);

  console.log('\n3) BUG 2 -- fileira de bolinhas NAO e recriada (mesmo no ao trocar cor de um card)');
  const r3 = await page.evaluate(() => {
    const wrapAntes = document.querySelector('.cf-wrap[data-cf="0"]');
    const outroCard = [...document.querySelectorAll('#cardsList .card:not(.proc-card)')][0];
    setCardCor(outroCard.id, 1); // muda de verde pra azul, dispara renderFiltroCores
    const wrapDepois = document.querySelector('.cf-wrap[data-cf="0"]');
    return { mesmoNo: wrapAntes === wrapDepois, wrapAntesExiste: !!wrapAntes };
  });
  console.log('  ', JSON.stringify(r3), '-- mesmoNo deve ser true');
  // desfaz
  await page.evaluate(() => { const c = [...document.querySelectorAll('#cardsList .card:not(.proc-card)')][0]; setCardCor(c.id, 0); });
  await page.waitForTimeout(200);

  console.log('\n4) Menu da etiqueta: as 6 opcoes, cada uma com desfazer');
  const abrirMenu = () => page.evaluate(() => {
    const btn = document.querySelector('.cf-wrap[data-cf="0"] .cf-menu');
    btn.dispatchEvent(new MouseEvent('click', { bubbles: true }));
  });
  await abrirMenu();
  await page.waitForTimeout(200);
  const itens = await page.evaluate(() => [...document.querySelectorAll('.mapa-menu [role="menuitem"]')].map(b => b.textContent.trim()));
  console.log('  itens do menu:', JSON.stringify(itens));
  await page.keyboard.press('Escape');
  await page.waitForTimeout(150);

  console.log('\n  4a) Mover para uma pasta -- cada card volta pra SUA pasta original no desfazer');
  await abrirMenu();
  await page.waitForTimeout(200);
  await page.evaluate(() => {
    const alvo = [...document.querySelectorAll('.mapa-menu [role="menuitem"]')].find(e => /mover para uma pasta/i.test(e.textContent));
    alvo.click();
  });
  await page.waitForTimeout(200);
  const antesMover = await page.evaluate(() => [...document.querySelectorAll('#cardsList .card:not(.proc-card)')].filter(c => c.dataset.tc === '0').map(c => ({ id: c.id, pasta: c.dataset.folder || '' })));
  await page.evaluate(() => {
    const alvo = [...document.querySelectorAll('.mapa-menu [role="menuitem"]')].find(e => /trabalho/i.test(e.textContent));
    alvo.click();
  });
  await page.waitForTimeout(200);
  const depoisMover = await page.evaluate(() => [...document.querySelectorAll('#cardsList .card:not(.proc-card)')].filter(c => c.dataset.tc === '0').map(c => c.dataset.folder || ''));
  console.log('  todos foram pra Trabalho?', depoisMover.every(f => f === 'f_trab'), JSON.stringify(depoisMover));
  const btnDesfazerMover = await page.evaluate(() => {
    const b = [...document.querySelectorAll('button')].find(x => /desfazer/i.test(x.textContent || ''));
    if (!b) return null;
    const r = b.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 };
  });
  if (btnDesfazerMover) { await page.mouse.click(btnDesfazerMover.x, btnDesfazerMover.y); await page.waitForTimeout(200); }
  const posDesfazerMover = await page.evaluate(() => [...document.querySelectorAll('#cardsList .card:not(.proc-card)')].filter(c => c.dataset.tc === '0').map(c => c.dataset.folder || ''));
  const original = antesMover.map(a => a.pasta).sort();
  const restaurado = posDesfazerMover.slice().sort();
  console.log('  desfazer devolveu cada um pra sua pasta original?', JSON.stringify(original) === JSON.stringify(restaurado), { original, restaurado });

  console.log('\n  4b) Arquivar em lote -- um so toast, desfazer restaura todos');
  const arqAntes = await page.evaluate(() => [...document.querySelectorAll('#cardsList .card:not(.proc-card)')].filter(c => _cardArquivado(c)).length);
  await abrirMenu();
  await page.waitForTimeout(200);
  await page.evaluate(() => {
    const alvo = [...document.querySelectorAll('.mapa-menu [role="menuitem"]')].find(e => /^arquivar/i.test(e.textContent));
    alvo.click();
  });
  await page.waitForTimeout(200);
  const arqDepois = await page.evaluate(() => [...document.querySelectorAll('#cardsList .card:not(.proc-card)')].filter(c => _cardArquivado(c)).length);
  console.log('  arquivados antes/depois:', arqAntes, '->', arqDepois, '(esperado: +4)');
  const btnDesfazerArq = await page.evaluate(() => {
    const b = [...document.querySelectorAll('button')].find(x => /desfazer/i.test(x.textContent || ''));
    if (!b) return null;
    const r = b.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 };
  });
  if (btnDesfazerArq) { await page.mouse.click(btnDesfazerArq.x, btnDesfazerArq.y); await page.waitForTimeout(200); }
  const arqDepoisDesfazer = await page.evaluate(() => [...document.querySelectorAll('#cardsList .card:not(.proc-card)')].filter(c => _cardArquivado(c)).length);
  console.log('  depois de desfazer:', arqDepoisDesfazer, '(esperado: volta pra', arqAntes, ')');

  console.log('\n  4c) Apagar em lote -- sem confirm(), vai pra lixeira, desfazer restaura');
  let apareceuConfirm = false;
  page.on('dialog', d => { apareceuConfirm = true; d.dismiss(); });
  const lixAntes = await page.evaluate(() => [...document.querySelectorAll('#cardsList .card:not(.proc-card)')].filter(c => _cardNaLixeira(c)).length);
  await abrirMenu();
  await page.waitForTimeout(200);
  await page.evaluate(() => {
    const alvo = [...document.querySelectorAll('.mapa-menu [role="menuitem"]')].find(e => /^apagar/i.test(e.textContent));
    alvo.click();
  });
  await page.waitForTimeout(200);
  const lixDepois = await page.evaluate(() => [...document.querySelectorAll('#cardsList .card:not(.proc-card)')].filter(c => _cardNaLixeira(c)).length);
  console.log('  apareceu confirm() bloqueante?', apareceuConfirm, '(esperado: false)');
  console.log('  na lixeira antes/depois:', lixAntes, '->', lixDepois, '(esperado: +4)');
  const btnDesfazerLix = await page.evaluate(() => {
    const b = [...document.querySelectorAll('button')].find(x => /desfazer/i.test(x.textContent || ''));
    if (!b) return null;
    const r = b.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 };
  });
  if (btnDesfazerLix) { await page.mouse.click(btnDesfazerLix.x, btnDesfazerLix.y); await page.waitForTimeout(200); }
  const lixDepoisDesfazer = await page.evaluate(() => [...document.querySelectorAll('#cardsList .card:not(.proc-card)')].filter(c => _cardNaLixeira(c)).length);
  console.log('  depois de desfazer:', lixDepoisDesfazer, '(esperado: volta pra', lixAntes, ')');

  console.log('\n5) prefers-reduced-motion: sem soco/anel/nascer');
  await context.close();
  const context2 = await browser.newContext({ viewport: { width: 1200, height: 800 }, reducedMotion: 'reduce' });
  await context2.addInitScript(() => {
    localStorage.setItem('vox_mic_granted', '1'); localStorage.setItem('vox_onboarded', '1'); localStorage.setItem('vox_intro_seen', '1');
  });
  const page2 = await context2.newPage();
  await page2.goto('http://localhost:8010/index.html');
  await page2.waitForTimeout(400);
  await page2.evaluate(() => {
    folders.length = 0;
    addCard('c1', null, 0, 'texto', '', true, null, null, [], '', 'livre', false, '');
    [...document.querySelectorAll('#cardsList .card:not(.proc-card)')].forEach(c => c.dataset.tc = '2');
    saveHistory(); renderFolders(); applyFolderFilter();
  });
  await page2.waitForTimeout(300);
  const r5 = await page2.evaluate(() => {
    selecionarFiltroCor(2);
    const dot = document.querySelector('.cf-wrap[data-cf="2"] .cf-dot');
    return { temSoco: dot.classList.contains('soco'), reduzMovAtivo: _voxReduzMov() };
  });
  console.log('  ', JSON.stringify(r5), '-- reduzMovAtivo true, temSoco false (guard funcionando)');
  await context2.close();

  console.log('\nerros de console/pagina:', erros.length ? JSON.stringify(erros.slice(0, 10)) : '(nenhum)');
  await browser.close();
}

(async () => {
  const chromiumExe = path.join(process.env.USERPROFILE, 'AppData/Local/ms-playwright/chromium-1232/chrome-win64/chrome.exe');
  const webkitExe = path.join(process.env.USERPROFILE, 'AppData/Local/ms-playwright/webkit-2336/Playwright.exe'); await roda('WEBKIT', pw.webkit, webkitExe);
})().catch(e => { console.error('FALHOU:', e); process.exit(1); });
