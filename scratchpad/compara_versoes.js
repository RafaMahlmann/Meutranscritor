// Compara a FREQUENCIA da varredura de tinta entre a versao ANTIGA (antes
// do "sem cor"/contorno existirem, 605787d) e a versao ATUAL (596958f),
// clicando de verdade em cada uma, contando quantos dos cliques acendem
// o brilho.
const path = require('path');
const pw = require('playwright-core');
const EXE = path.join(process.env.USERPROFILE, 'AppData/Local/ms-playwright/chromium-1232/chrome-win64/chrome.exe');

async function testaUm(browser, url, nCliques, rotulo) {
  const context = await browser.newContext({ viewport: { width: 900, height: 600 } });
  await context.addInitScript(() => {
    localStorage.setItem('vox_mic_granted', '1');
    localStorage.setItem('vox_onboarded', '1');
    localStorage.setItem('vox_intro_seen', '1');
  });
  const page = await context.newPage();
  await page.goto(url);
  await page.waitForTimeout(400);
  await page.evaluate(() => {
    folders.length = 0;
    folders.push({ id: 'f_a', name: 'Pasta Teste', color: '#10b981', parentId: null });
    saveFolders(); renderFolders(); selectFolder('f_a');
    window.__varreu = 0;
    const orig = window._folderVarreDaBolinha;
    window._folderVarreDaBolinha = function (...a) { window.__varreu++; return orig.apply(this, a) };
  });
  await page.waitForTimeout(300);
  const dotBox = await page.evaluate(() => {
    const el = document.querySelector('.folder-item[data-fid="f_a"] .folder-dot-btn');
    const r = el.getBoundingClientRect();
    return { x: r.left + r.width / 2, y: r.top + r.height / 2 };
  });
  const log = [];
  for (let i = 1; i <= nCliques; i++) {
    const antes = await page.evaluate(() => window.__varreu);
    await page.mouse.click(dotBox.x, dotBox.y);
    await page.waitForTimeout(360);
    const depois = await page.evaluate(() => window.__varreu);
    log.push(depois > antes ? 'brilho' : 'mudo');
  }
  console.log(`\n${rotulo} — ${nCliques} cliques:`);
  console.log('  sequencia:', log.join(' '));
  const comBrilho = log.filter(x => x === 'brilho').length;
  console.log(`  com brilho: ${comBrilho}/${nCliques} (${Math.round(comBrilho / nCliques * 100)}%)`);
  await context.close();
  return comBrilho / nCliques;
}

(async () => {
  const browser = await pw.chromium.launch({ executablePath: EXE });
  const antiga = await testaUm(browser, 'http://localhost:8843/scratchpad/versao_antiga/index.html', 8, 'VERSAO ANTIGA (605787d, antes do "sem cor"/contorno existirem)');
  const atual = await testaUm(browser, 'http://localhost:8843/index.html', 17, 'VERSAO ATUAL (596958f, publicada agora)');
  console.log(`\n\nRESUMO: antiga tinha brilho em ${Math.round(antiga * 100)}% dos cliques; atual tem em ${Math.round(atual * 100)}%.`);
  await browser.close();
})().catch(e => { console.error('FALHOU:', e); process.exit(1) });
