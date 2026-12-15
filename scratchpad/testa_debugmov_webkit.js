const path = require('path');
const pw = require('playwright-core');
const EXE = path.join(process.env.USERPROFILE, 'AppData/Local/ms-playwright/webkit-2336/Playwright.exe');

(async () => {
  const browser = await pw.webkit.launch({ executablePath: EXE });
  const context = await browser.newContext({ viewport: { width: 900, height: 600 } });
  await context.addInitScript(() => {
    localStorage.setItem('vox_mic_granted', '1');
    localStorage.setItem('vox_onboarded', '1');
    localStorage.setItem('vox_intro_seen', '1');
  });
  const page = await context.newPage();
  const erros = [];
  page.on('pageerror', e => erros.push(e.message));
  await page.goto('http://localhost:8010/index.html?debugmov=1');
  await page.waitForTimeout(400);
  await page.evaluate(() => {
    folders.length = 0;
    folders.push({ id: 'f_dbg', name: 'Pasta Debug', color: '#10b981', parentId: null });
    saveFolders(); renderFolders(); selectFolder('f_dbg');
  });
  await page.waitForTimeout(300);
  const dotBox = await page.evaluate(() => {
    const el = document.querySelector('.folder-item[data-fid="f_dbg"] .folder-dot-btn');
    const r = el.getBoundingClientRect();
    return { x: r.left + r.width / 2, y: r.top + r.height / 2 };
  });
  await page.mouse.click(dotBox.x, dotBox.y);
  await page.waitForTimeout(200);
  const painelTexto = await page.evaluate(() => window._debugMovPainel ? window._debugMovPainel.innerText : 'PAINEL NAO EXISTE');
  console.log('--- painel ---\n' + painelTexto);
  console.log('erros de pagina:', erros.length ? JSON.stringify(erros) : '(nenhum)');
  await browser.close();
})().catch(e => { console.error('FALHOU:', e); process.exit(1) });
