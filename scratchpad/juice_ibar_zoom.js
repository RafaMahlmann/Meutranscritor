// Close-up (4x) do grupo de botões em repouso e da bolha de gravação —
// antes x depois, nos dois temas. É onde o acabamento realmente se vê.
const path = require('path');
const pw = require('playwright-core');
const EXE = path.join(process.env.USERPROFILE, 'AppData/Local/ms-playwright/chromium-1232/chrome-win64/chrome.exe');
const BASE = 'http://localhost:8010';
const VERSOES = { antes: '/scratchpad/_antes_ibar.html', depois: '/index.html' };
const DIR = 'scratchpad/juice-ibar-shots';

(async () => {
  const browser = await pw.chromium.launch({ executablePath: EXE, args: ['--use-fake-ui-for-media-stream', '--use-fake-device-for-media-stream'] });
  for (const [versao, url] of Object.entries(VERSOES)) {
    for (const tema of ['light', 'dark']) {
      const ctx = await browser.newContext({ viewport: { width: 1280, height: 860 }, permissions: ['microphone'], deviceScaleFactor: 4 });
      await ctx.addInitScript(t => {
        localStorage.setItem('vox_onboarded', '1'); localStorage.setItem('vox_intro_seen', '1');
        localStorage.setItem('vox_mic_granted', '1'); localStorage.setItem('vox_lp_used', '1');
        localStorage.setItem('vox_theme', t);
        localStorage.setItem('vox_cfg', JSON.stringify({ provider: 'groqwhisper', apiKeyGroq: 'gsk_teste', lang: 'pt' }));
      }, tema);
      await ctx.route('**api.groq.com**', r => r.fulfill({ status: 200, contentType: 'text/plain', body: 'teste' }));
      const page = await ctx.newPage();
      await page.goto(BASE + url);
      await page.waitForTimeout(700);
      await page.locator('.ibox').screenshot({ path: `${DIR}/zoom_${versao}_${tema}_botoes.png` });
      await page.click('#btnRec');
      await page.waitForTimeout(1600);
      // a bolha + o par ✕/timer, que vive fora dela (position:absolute)
      const r = await page.evaluate(() => {
        const v = document.getElementById('vuWrap').getBoundingClientRect();
        const m = document.querySelector('.vu-meta').getBoundingClientRect();
        return { x: m.x - 14, y: Math.min(v.y, m.y) - 14, width: (v.right - m.x) + 28, height: v.height + 28 };
      });
      await page.screenshot({ path: `${DIR}/zoom_${versao}_${tema}_gravando.png`, clip: r });
      await page.evaluate(() => cancelRec());
      await page.waitForTimeout(400);
      await ctx.close();
      console.log('ok ' + versao + ' ' + tema);
    }
  }
  await browser.close();
})();
