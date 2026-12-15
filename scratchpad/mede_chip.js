const path = require('path');
const pw = require('playwright-core');
(async () => {
  const exe = path.join(process.env.USERPROFILE, 'AppData/Local/ms-playwright/chromium-1232/chrome-win64/chrome.exe');
  const browser = await pw.chromium.launch({ executablePath: exe });
  for (const lang of ['pt', 'en']) {
    const ctx = await browser.newContext({ viewport: { width: 360, height: 780 }, deviceScaleFactor: 2 });
    await ctx.addInitScript(l => { ['vox_mic_granted', 'vox_onboarded', 'vox_intro_seen', 'vox_welcomed'].forEach(k => localStorage.setItem(k, '1')); localStorage.setItem('vox_lang', l); localStorage.setItem('vox_theme', 'light'); }, lang);
    const p = await ctx.newPage();
    await p.goto('http://localhost:8010/index.html'); await p.waitForTimeout(700);
    for (const modo of ['livre', 'consulta', 'entrevista']) {
      await p.evaluate(m => setMode(m), modo);
      await p.waitForTimeout(150);
      const r = await p.evaluate(() => {
        const g = s => document.querySelector(s);
        const w = el => +el.getBoundingClientRect().width.toFixed(1);
        const chip = g('#smodeChip'), txt = g('.smode-chip-txt');
        return {
          linha: w(g('.ibar-row')), handle: w(g('.sheet-handle')), chip: w(chip), ibox: w(g('#ibox')),
          txtW: w(txt), txtScroll: txt.scrollWidth, cortou: txt.scrollWidth > txt.clientWidth + 0.5,
          conteudo: chip.scrollWidth, texto: txt.textContent
        };
      });
      console.log(`${lang} ${modo.padEnd(11)} linha=${r.linha} handle=${r.handle} chip=${r.chip}(precisa ${r.conteudo}) ibox=${r.ibox} | texto "${r.texto}" ${r.txtW}px de ${r.txtScroll}px ${r.cortou ? '>>> CORTOU' : 'ok'}`);
    }
    await p.close();
  }
  await browser.close();
})().catch(e => { console.error(e); process.exit(1); });
