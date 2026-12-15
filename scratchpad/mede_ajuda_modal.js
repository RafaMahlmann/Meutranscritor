const path = require('path');
const pw = require('playwright-core');
(async () => {
  const exe = path.join(process.env.USERPROFILE, 'AppData/Local/ms-playwright/chromium-1232/chrome-win64/chrome.exe');
  const browser = await pw.chromium.launch({ executablePath: exe });
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 900 }, deviceScaleFactor: 2 });
  await ctx.addInitScript(() => { ['vox_mic_granted', 'vox_onboarded', 'vox_intro_seen', 'vox_welcomed'].forEach(k => localStorage.setItem(k, '1')); localStorage.setItem('vox_lang', 'pt'); });
  const p = await ctx.newPage();
  await p.goto('http://localhost:8010/index.html'); await p.waitForTimeout(700);
  await p.evaluate(() => { openModal(); cfgTab('Text'); });
  await p.waitForTimeout(600);
  const r = await p.evaluate(() => {
    const zona = document.querySelector('.txtai-test');
    if (!zona) return { erro: 'nao achou .txtai-test' };
    const btn = zona.querySelector('.maint-btn'), aj = zona.querySelector('.diar-help-btn');
    const b = btn.getBoundingClientRect(), a = aj.getBoundingClientRect();
    // quem recebe o clique na borda direita do "Testar conexão"?
    const alvoBorda = document.elementFromPoint(b.right - 3, b.y + b.height / 2);
    const alvoMeio = document.elementFromPoint(b.x + b.width / 2, b.y + b.height / 2);
    return {
      gapEntreEles: +(a.x - b.right).toFixed(1),
      ajudaTam: [+a.width.toFixed(1), +a.height.toFixed(1)],
      alvoInvisivelComecaEm: +(a.x - 10).toFixed(1),
      invadeOBotao: (a.x - 10) < b.right,
      quemPegaABordaDireita: alvoBorda ? alvoBorda.tagName + '.' + alvoBorda.className : null,
      quemPegaOMeio: alvoMeio ? alvoMeio.tagName + '.' + alvoMeio.className : null
    };
  });
  console.log(JSON.stringify(r, null, 1));
  await p.screenshot({ path: 'C:/Users/xrafa/Programas/Meutranscritor/scratchpad/smode-shots/13-modal-ajuda.png', clip: { x: 300, y: 100, width: 680, height: 700 } });
  await browser.close();
})().catch(e => { console.error(e); process.exit(1); });
