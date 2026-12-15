// Auditoria do commit c524db1 (Kimi Desktop): confirma empiricamente o que
// mudou de verdade na bolinha de cor da pasta, sem confiar no autorrelato.
const path = require('path');
const motor = process.argv[2] || 'chromium';
const pw = require('playwright-core');
const EXE = {
  chromium: path.join(process.env.USERPROFILE, 'AppData/Local/ms-playwright/chromium-1232/chrome-win64/chrome.exe'),
  webkit: path.join(process.env.USERPROFILE, 'AppData/Local/ms-playwright/webkit-2336/Playwright.exe'),
};

(async () => {
  const browser = await pw[motor].launch({ executablePath: EXE[motor] });
  const context = await browser.newContext({ viewport: { width: 1320, height: 880 } });
  await context.addInitScript(() => {
    localStorage.setItem('vox_mic_granted', '1');
    localStorage.setItem('vox_onboarded', '1');
    localStorage.setItem('vox_intro_seen', '1');
  });
  const page = await context.newPage();
  const erros = [];
  page.on('pageerror', e => erros.push(e.message));
  page.on('console', m => { const t = m.text(); if (m.type() === 'error' && !t.includes('ServiceWorker') && !t.includes('fetching')) erros.push(t) });

  await page.goto('http://localhost:8843/index.html');
  await page.waitForTimeout(400);
  await page.evaluate(() => {
    folders.length = 0;
    folders.push({ id: 'f_a', name: 'Pasta A', color: '#10b981', parentId: null });
    folders.push({ id: 'f_a_sub', name: 'Sub de A', color: '#10b981', parentId: 'f_a' });
    saveFolders(); renderFolders(); folderExpanded.add('f_a'); saveFolders(); renderFolders();
  });
  await page.waitForTimeout(400);

  console.log('===== ' + motor.toUpperCase() + ' — auditoria do commit do Kimi =====\n');

  const dotBox = await page.evaluate(() => {
    const el = document.querySelector('.folder-item[data-fid="f_a"] .folder-dot-btn');
    const r = el.getBoundingClientRect();
    return { x: r.left + r.width / 2, y: r.top + r.height / 2 };
  });

  // ── 1) TOQUE RÁPIDO: o ciclo continua identico? ──
  const passo0 = await page.evaluate(() => folders[0].color);
  await page.mouse.move(dotBox.x, dotBox.y);
  await page.mouse.down(); await page.waitForTimeout(80); await page.mouse.up();
  await page.waitForTimeout(150);
  const passo1 = await page.evaluate(() => JSON.stringify({ color: folders[0].color, contorno: !!folders[0].contorno }));
  console.log('1) toque rápido cicla normal (verde -> ?):', passo0, '->', passo1);

  // ── 2) SEGURAR 1s numa pasta COM cor: o que acontece, sem confirmação? ──
  const antesSegurar = await page.evaluate(() => JSON.stringify(folders.map(f => ({ n: f.name, c: f.color }))));
  await page.mouse.move(dotBox.x, dotBox.y);
  await page.mouse.down();
  await page.waitForTimeout(1100); // > 1000ms do novo FOLDER_DOT_SEGURAR
  await page.mouse.up();
  await page.waitForTimeout(200);
  const depoisSegurar = await page.evaluate(() => JSON.stringify(folders.map(f => ({ n: f.name, c: f.color }))));
  const paletaAbriuNoSegurar = await page.evaluate(() => !!document.querySelector('.folder-paleta'));
  console.log('2) SEGURAR 1s numa pasta com cor:');
  console.log('   antes:  ', antesSegurar);
  console.log('   depois: ', depoisSegurar);
  console.log('   a paleta abriu (pra confirmar antes de apagar)?', paletaAbriuNoSegurar ? 'SIM' : 'NÃO — apagou direto, sem perguntar');

  // ── 3) Depois de apagada, existe ALGUM jeito de desfazer (Ctrl+Z)? ──
  await page.keyboard.press('Control+z');
  await page.waitForTimeout(300);
  const depoisCtrlZ = await page.evaluate(() => JSON.stringify(folders.map(f => ({ n: f.name, c: f.color }))));
  console.log('3) Ctrl+Z depois de apagar a cor:', depoisCtrlZ, depoisCtrlZ === antesSegurar ? '(desfez)' : '(NÃO desfez — cor perdida)');

  // ── 4) cascata: a subpasta também perdeu a cor junto? ──
  const sub = await page.evaluate(() => folders.find(f => f.id === 'f_a_sub').color);
  console.log('4) subpasta também ficou sem cor (cascata da família)?', sub === null ? 'SIM' : 'NÃO (' + sub + ')');

  // ── 5) reset e testa: segurar numa pasta JÁ sem cor abre a paleta? ──
  await page.evaluate(() => { folders[0].color = null; folders[1].color = null; saveFolders(); renderFolders() });
  await page.waitForTimeout(300);
  await page.mouse.move(dotBox.x, dotBox.y);
  await page.mouse.down();
  await page.waitForTimeout(1100);
  await page.mouse.up();
  await page.waitForTimeout(200);
  const paletaAbriuNoVazio = await page.evaluate(() => !!document.querySelector('.folder-paleta'));
  console.log('5) segurar 1s numa pasta JÁ sem cor abre a paleta?', paletaAbriuNoVazio ? 'SIM' : 'NÃO');
  await page.evaluate(() => _folderFechaPaleta?.());

  // ── 6) clique direito abre a paleta (novo caminho)? ──
  await page.evaluate(() => { folders[0].color = '#10b981'; saveFolders(); renderFolders() });
  await page.waitForTimeout(300);
  await page.mouse.click(dotBox.x, dotBox.y, { button: 'right' });
  await page.waitForTimeout(300);
  const paletaAbriuComDireito = await page.evaluate(() => !!document.querySelector('.folder-paleta'));
  console.log('6) clique direito abre a paleta:', paletaAbriuComDireito ? 'SIM' : 'NÃO');

  console.log('\nERROS:', erros.length ? erros : 'nenhum');
  await browser.close();
})().catch(e => { console.error('FALHOU:', e); process.exit(1) });
