// Screenshots antes/depois da barra de gravação, nos dois temas, parado e
// gravando, em tela larga (1280) e em 360px.
//   ANTES  = /scratchpad/_antes_ibar.html (cópia do HEAD)
//   DEPOIS = /index.html (working tree)
// Recorta a região da .ibar (com folga) pra dar pra ver o acabamento.
const path = require('path');
const pw = require('playwright-core');
const motor = process.argv[2] || 'chromium';
const EXE = {
  chromium: path.join(process.env.USERPROFILE, 'AppData/Local/ms-playwright/chromium-1232/chrome-win64/chrome.exe'),
  webkit: path.join(process.env.USERPROFILE, 'AppData/Local/ms-playwright/webkit-2336/Playwright.exe'),
};
const BASE = 'http://localhost:8010';
const VERSOES = { antes: '/scratchpad/_antes_ibar.html', depois: '/index.html' };
const DIR = 'scratchpad/juice-ibar-shots';

(async () => {
  const browser = await pw[motor].launch({
    executablePath: EXE[motor],
    args: motor === 'chromium' ? ['--use-fake-ui-for-media-stream', '--use-fake-device-for-media-stream'] : [],
  });
  for (const [versao, url] of Object.entries(VERSOES)) {
    for (const tema of ['light', 'dark']) {
      for (const larg of [1280, 360]) {
        const ctx = await browser.newContext({ viewport: { width: larg, height: larg === 360 ? 720 : 860 }, permissions: ['microphone'], deviceScaleFactor: 2 });
        await ctx.addInitScript(t => {
          localStorage.setItem('vox_onboarded', '1');
          localStorage.setItem('vox_intro_seen', '1');
          localStorage.setItem('vox_mic_granted', '1');
          localStorage.setItem('vox_lp_used', '1');
          localStorage.setItem('vox_theme', t);
          localStorage.setItem('vox_cfg', JSON.stringify({ provider: 'groqwhisper', apiKeyGroq: 'gsk_teste', lang: 'pt' }));
        }, tema);
        await ctx.route('**api.groq.com**', r => r.fulfill({ status: 200, contentType: 'text/plain', body: 'teste' }));
        const page = await ctx.newPage();
        await page.goto(BASE + url);
        await page.waitForTimeout(700);
        const clip = async () => {
          const r = await page.evaluate(() => {
            const b = document.querySelector('.ibar').getBoundingClientRect();
            return { x: b.x, y: b.y, w: b.width, h: b.height };
          });
          const folga = 26;
          return {
            x: Math.max(0, r.x - folga), y: Math.max(0, r.y - folga - 26),
            width: Math.min(larg, r.w + folga * 2), height: r.h + folga * 2 + 26,
          };
        };
        const nome = s => `${DIR}/${versao}_${tema}_${larg}_${s}.png`;
        await page.screenshot({ path: nome('1parado'), clip: await clip() });
        await page.click('#btnRec');
        await page.waitForTimeout(1500);
        await page.screenshot({ path: nome('2gravando'), clip: await clip() });
        await page.evaluate(() => cancelRec());
        await page.waitForTimeout(600);
        await ctx.close();
        console.log('ok: ' + versao + ' ' + tema + ' ' + larg);
      }
    }
  }
  await browser.close();
})();
