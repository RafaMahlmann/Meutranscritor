const path = require('path');
const pw = require('playwright-core');

async function roda(nome, tipo, exe, lang) {
  console.log('\n========== ' + nome + ' · ' + lang + ' ==========');
  const b = await tipo.launch({ executablePath: exe });
  const c = await b.newContext({ viewport: { width: 1100, height: 800 } });
  await c.addInitScript((l) => {
    localStorage.setItem('vox_mic_granted', '1'); localStorage.setItem('vox_onboarded', '1');
    localStorage.setItem('vox_intro_seen', '1'); localStorage.setItem('vox_lang', l);
  }, lang);
  const page = await c.newPage();
  const erros = [];
  page.on('pageerror', e => erros.push('pageerror: ' + e.message));
  page.on('console', m => { if (m.type() === 'error') erros.push('console: ' + m.text().slice(0, 140)); });
  await page.goto('http://localhost:8010/index.html', { waitUntil: 'domcontentloaded' });
  await page.waitForTimeout(1500);

  await page.evaluate(() => {
    folders.length = 0;
    for (let i = 0; i < 25; i++) folders.push({ id: 'f' + i, name: 'pasta ' + i, color: '#10b981', parentId: null });
    saveFolders(); renderFolders();
  });
  await page.waitForTimeout(200);

  const boot = await page.evaluate(() => ({ aberto: document.getElementById('foldersBar').classList.contains('open'), maxHeight: document.getElementById('foldersBar').style.maxHeight }));
  console.log('1) painel ja aberto sozinho no boot (comportamento existente):', JSON.stringify(boot));

  await page.setViewportSize({ width: 390, height: 844 });
  await page.evaluate(() => window.dispatchEvent(new Event('resize')));
  await page.waitForTimeout(400);
  const depois = await page.evaluate(() => {
    const bar = document.getElementById('foldersBar');
    return { maxHeight: bar.style.maxHeight, rect: bar.getBoundingClientRect(), aberto: bar.classList.contains('open') };
  });
  console.log('2) apos encolher pra celular, painel continua aberto e agora deve ocupar a tela toda (sem maxHeight herdado):');
  console.log('   ', JSON.stringify(depois));

  console.log('  erros:', erros.length ? JSON.stringify(erros.slice(0, 6)) : '(nenhum)');
  await b.close();
  return { erros: erros.length, ok: depois.aberto && depois.maxHeight === '' && Math.round(depois.rect.height) === 844 && Math.round(depois.rect.left) === 118 };
}

(async () => {
  const ch = path.join(process.env.USERPROFILE, 'AppData/Local/ms-playwright/chromium-1232/chrome-win64/chrome.exe');
  const wk = path.join(process.env.USERPROFILE, 'AppData/Local/ms-playwright/webkit-2336/Playwright.exe');
  const r1 = await roda('CHROMIUM', pw.chromium, ch, 'pt');
  const r2 = await roda('WEBKIT', pw.webkit, wk, 'en');
  console.log('\n>>> chromium ok=' + r1.ok + ' erros=' + r1.erros + ' | webkit ok=' + r2.ok + ' erros=' + r2.erros);
  if (!r1.ok || !r2.ok || r1.erros || r2.erros) process.exit(1);
})().catch(e => { console.error('FALHOU:', e); process.exit(1); });
