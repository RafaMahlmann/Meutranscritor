const path = require('path');
const pw = require('playwright-core');

(async () => {
  const exe = path.join(process.env.USERPROFILE, 'AppData/Local/ms-playwright/chromium-1232/chrome-win64/chrome.exe');
  const browser = await pw.chromium.launch({ executablePath: exe });

  const cenas = [
    { nome: 'desktop', vp: { width: 1200, height: 820 }, dsf: 2, lang: 'pt', mundos: ['Meu espaço', 'Consultório', 'Estudo'] },
    { nome: 'iphone', vp: { width: 390, height: 780 }, dsf: 3, lang: 'pt', mundos: ['Meu espaço', 'Consultório', 'Estudo'] },
    { nome: 'iphone-um-mundo', vp: { width: 390, height: 780 }, dsf: 3, lang: 'pt', mundos: ['Meu espaço'] },
    { nome: 'iphone-en', vp: { width: 390, height: 780 }, dsf: 3, lang: 'en', mundos: ['My space', 'Clinic', 'Study'] }
  ];

  for (const c of cenas) {
    const ctx = await browser.newContext({ viewport: c.vp, deviceScaleFactor: c.dsf });
    await ctx.addInitScript((l) => {
      localStorage.setItem('vox_mic_granted', '1'); localStorage.setItem('vox_onboarded', '1');
      localStorage.setItem('vox_intro_seen', '1'); localStorage.setItem('vox_lang', l);
    }, c.lang);
    const page = await ctx.newPage();
    await page.goto('http://localhost:8010/index.html');
    await page.waitForTimeout(900);
    await page.evaluate((nomes) => {
      _mundosSalvar(nomes.map((n, i) => ({
        id: i === 0 ? 'm1' : 'mz' + i, nome: n,
        desc: i === 1 ? 'Só o que é de paciente.' : (i === 2 ? 'Aulas e leitura.' : '')
      })));
    }, c.mundos);
    await page.click('#worldChip');
    await page.waitForTimeout(2000);
    const f = 'scratchpad/shots_world/' + c.nome + '.png';
    await page.screenshot({ path: f });
    console.log('salvo', f);
    await page.evaluate(() => _mundosSalvar([{ id: 'm1', nome: 'Meu espaço', desc: '' }]));
    await ctx.close();
  }
  await browser.close();
})().catch(e => { console.error('FALHOU:', e); process.exit(1); });
