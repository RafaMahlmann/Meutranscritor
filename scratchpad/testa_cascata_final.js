const path = require('path');
const pw = require('playwright-core');
const EXE = path.join(process.env.USERPROFILE, 'AppData/Local/ms-playwright/chromium-1232/chrome-win64/chrome.exe');

(async () => {
  const browser = await pw.chromium.launch({ executablePath: EXE });
  const context = await browser.newContext({ viewport: { width: 900, height: 600 } });
  await context.addInitScript(() => {
    localStorage.setItem('vox_mic_granted', '1');
    localStorage.setItem('vox_onboarded', '1');
    localStorage.setItem('vox_intro_seen', '1');
  });
  const page = await context.newPage();
  await page.goto('http://localhost:8843/index.html');
  await page.waitForTimeout(400);
  await page.evaluate(() => {
    folders.length = 0;
    folders.push({ id: 'f_a', name: 'Raiz', color: '#10b981', parentId: null });
    folders.push({ id: 'f_a_sub', name: 'Sub', color: '#10b981', parentId: 'f_a' });
    saveFolders(); renderFolders(); folderExpanded.add('f_a'); saveFolders(); renderFolders();
  });
  await page.waitForTimeout(300);

  console.log('===== cascata pra familia inteira, e anel normal ao CHEGAR numa cor =====\n');

  const dotBox = await page.evaluate(() => {
    const el = document.querySelector('.folder-item[data-fid="f_a"] .folder-dot-btn');
    const r = el.getBoundingClientRect();
    return { x: r.left + r.width / 2, y: r.top + r.height / 2 };
  });
  // 2 cliques: verde -> verde+contorno -> azul (troca de cor real)
  await page.mouse.click(dotBox.x, dotBox.y);
  await page.waitForTimeout(340);
  await page.mouse.click(dotBox.x, dotBox.y);
  await page.waitForTimeout(80); // no auge da animacao
  const r1 = await page.evaluate(() => {
    const raiz = document.querySelector('.folder-item[data-fid="f_a"]');
    const sub = document.querySelector('.folder-item[data-fid="f_a_sub"]');
    const anel = raiz.querySelector('.folder-dot-anel');
    return {
      corRaiz: folders[0].color, corSub: folders[1].color,
      cascatouCor: folders[0].color === folders[1].color,
      anelFcorInlineNormal: anel.style.getPropertyValue('--fcor') || '(vazio, herda da linha — correto)',
      anelBorderStyle: getComputedStyle(anel).borderStyle,
    };
  });
  console.log('1) trocou pra azul (cor real), cascata + anel normal:', JSON.stringify(r1));

  await page.waitForTimeout(400);
  // continua clicando ate dar a volta completa e chegar no vazio (mais 14 cliques: indice 3 ate 16)
  for (let i = 0; i < 14; i++) {
    await page.mouse.click(dotBox.x, dotBox.y);
    await page.waitForTimeout(340);
  }
  const r2 = await page.evaluate(() => ({
    corRaiz: folders[0].color, corSub: folders[1].color,
    cascatouVazio: folders[0].color === null && folders[1].color === null,
  }));
  console.log('2) depois de dar a volta ate o vazio, cascata tambem sem cor:', JSON.stringify(r2));

  console.log('\nERROS:', 'ver console do playwright acima');
  await browser.close();
})().catch(e => { console.error('FALHOU:', e); process.exit(1) });
