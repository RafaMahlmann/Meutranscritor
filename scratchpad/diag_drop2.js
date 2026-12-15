const path = require('path');
const pw = require('playwright-core');
const EXE = path.join(process.env.USERPROFILE, 'AppData/Local/ms-playwright/chromium-1232/chrome-win64/chrome.exe');
const SEED = () => {
  folders.length = 0;
  folders.push({ id: 'f_proj', name: 'Projetos', color: '#3b82f6', parentId: null });
  folders.push({ id: 'f_vox', name: 'Vox', color: '#3b82f6', parentId: 'f_proj' });
  folders.push({ id: 'f_casa', name: 'Casa', color: '#3b82f6', parentId: 'f_proj' });
  saveFolders();
  [['Contrato', 'Revisar a clausula 7.'], ['Compras', 'Cafe, filtro.'], ['Livro', 'Capitulo 4.']]
    .forEach(([n, tx]) => addCard(tx, null, 0, 'text', '', true, null, null, [], n, 'livre', false, 'f_proj'));
  renderFolders();
};
(async () => {
  const browser = await pw.chromium.launch({ executablePath: EXE });
  const ctx = await browser.newContext({ viewport: { width: 1320, height: 880 } });
  await ctx.addInitScript(() => { localStorage.setItem('vox_mic_granted', '1'); localStorage.setItem('vox_onboarded', '1'); localStorage.setItem('vox_intro_seen', '1') });
  const page = await ctx.newPage();
  page.on('console', m => console.log('  [console]', m.text()));
  page.on('pageerror', e => console.log('  [ERRO]', e.message));
  await page.goto('http://localhost:8843/index.html'); await page.waitForTimeout(400);
  await page.evaluate(SEED);
  await page.evaluate(() => { abrirOrbital(); _orbIrPara('f_proj') }); await page.waitForTimeout(700);
  await page.evaluate(() => _orbAbrirMural('f_proj')); await page.waitForTimeout(400);
  const cardId = await page.evaluate(() => {
    const it = [...document.querySelectorAll('.orb-mural-it')].find(e => e.textContent.includes('Contrato'));
    _orbMuralAlterna(it.dataset.nid); return it.dataset.nid;
  });
  await page.waitForTimeout(400);
  await page.evaluate(() => document.querySelector('.orb-mural-it.aberta .orb-mural-acoes button').click());
  await page.waitForTimeout(600);
  await page.evaluate(() => {
    window.__log = [];
    const orig = window.assignCardToFolder;
    window.assignCardToFolder = function (a, b) { window.__log.push('assign ' + a + ' -> ' + b); return orig.apply(this, arguments) };
    const o2 = window._flAlvoPastaEmPonto;
    window._flAlvoPastaEmPonto = function (x, y) { const r = o2(x, y); window.__log.push('alvo(' + Math.round(x) + ',' + Math.round(y) + ')=' + (r ? r.folderId : 'null')); return r };
  });
  const alvo = await page.evaluate(() => { const b = [...document.querySelectorAll('#orbMundo .orb-no')].find(n => n.dataset.orbId === 'f_vox'); const r = b.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2] });
  const pega = await page.evaluate(() => { const h = document.querySelector('.float-window .drag-handle'); const r = h.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2] });
  await page.mouse.move(pega[0], pega[1]); await page.mouse.down();
  for (let i = 1; i <= 10; i++) { await page.mouse.move(pega[0] + (alvo[0] - pega[0]) * i / 10, pega[1] + (alvo[1] - pega[1]) * i / 10); await page.waitForTimeout(25) }
  await page.mouse.up(); await page.waitForTimeout(600);
  console.log('log:', JSON.stringify(await page.evaluate(() => window.__log.slice(-6)), null, 1));
  console.log('pasta final:', await page.evaluate(id => document.getElementById(id)?.dataset.folder, cardId));
  console.log('janelas abertas:', await page.evaluate(() => document.querySelectorAll('.float-window').length));
  await browser.close();
})().catch(e => { console.error('FALHOU:', e); process.exit(1) });
