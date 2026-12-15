// Retratos finais: a barra por cima do mapa (1280 e 360), gravando, e a
// janela do card ao vivo com a moldura respirando.
const path = require('path');
const pw = require('playwright-core');
const EXE = path.join(process.env.USERPROFILE, 'AppData/Local/ms-playwright/chromium-1232/chrome-win64/chrome.exe');
const DIR = 'scratchpad/juice-ibar-shots';

(async () => {
  const browser = await pw.chromium.launch({ executablePath: EXE, args: ['--use-fake-ui-for-media-stream', '--use-fake-device-for-media-stream'] });
  for (const [tema, larg] of [['dark', 1280], ['light', 1280], ['light', 360], ['dark', 360]]) {
    const ctx = await browser.newContext({ viewport: { width: larg, height: larg === 360 ? 720 : 860 }, permissions: ['microphone'], deviceScaleFactor: 2 });
    await ctx.addInitScript(t => {
      localStorage.setItem('vox_onboarded', '1'); localStorage.setItem('vox_intro_seen', '1');
      localStorage.setItem('vox_mic_granted', '1'); localStorage.setItem('vox_lp_used', '1');
      localStorage.setItem('vox_theme', t);
      localStorage.setItem('vox_cfg', JSON.stringify({ provider: 'groqwhisper', apiKeyGroq: 'gsk_teste', lang: 'pt' }));
    }, tema);
    await ctx.route('**api.groq.com**', r => r.fulfill({ status: 200, contentType: 'text/plain', body: 'Primeiro pedaco da gravacao longa, escrito ao vivo.' }));
    const page = await ctx.newPage();
    await page.goto('http://localhost:8010/index.html');
    await page.waitForTimeout(600);
    await page.evaluate(() => {
      folders.length = 0;
      folders.push({ id: 'f_proj', name: 'Projetos', color: '#3b82f6', parentId: null });
      folders.push({ id: 'f_ideias', name: 'Ideias', color: '#f59e0b', parentId: null });
      saveFolders(); renderFolders();
    });
    await page.evaluate(() => abrirFluxograma());
    await page.waitForTimeout(700);
    await page.screenshot({ path: `${DIR}/mapa_${tema}_${larg}_1repouso.png` });
    await page.click('#btnRec');
    await page.waitForTimeout(1400);
    await page.screenshot({ path: `${DIR}/mapa_${tema}_${larg}_2gravando.png` });
    await page.evaluate(() => rotateSegment()); // card ao vivo, como aos 10 min
    await page.waitForTimeout(1200);
    await page.screenshot({ path: `${DIR}/mapa_${tema}_${larg}_3aovivo.png` });
    await page.evaluate(() => cancelRec());
    await page.waitForTimeout(400);
    await ctx.close();
    console.log('ok ' + tema + ' ' + larg);
  }
  await browser.close();
})();
