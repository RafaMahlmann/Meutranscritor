const path = require('path');
const pw = require('playwright-core');
const motor = process.argv[2] || 'chromium';
const EXE = {
  chromium: path.join(process.env.USERPROFILE, 'AppData/Local/ms-playwright/chromium-1232/chrome-win64/chrome.exe'),
  webkit: path.join(process.env.USERPROFILE, 'AppData/Local/ms-playwright/webkit-2336/Playwright.exe'),
};
const BASE = 'http://localhost:8843/scratchpad/soindice/';
const ARQS = ['proposta_fl_1_vidro_furado.html', 'proposta_fl_2_doca.html', 'proposta_fl_3_no_mapa.html',
  'proposta_fl_4_leitor_unico.html', 'proposta_fl_5_mesa.html'];

(async () => {
  const browser = await pw[motor].launch({ executablePath: EXE[motor] });
  const erros = [];
  // painel estreito, como o Rafa ve
  const context = await browser.newContext({ viewport: { width: 900, height: 620 } });
  const page = await context.newPage();
  page.on('pageerror', e => erros.push(e.message));
  page.on('console', m => { if (m.type() === 'error') erros.push(m.text()) });

  for (const arq of ARQS) {
    await page.goto(BASE + arq);
    await page.evaluate(() => { try { localStorage.removeItem('vox_props_esc') } catch (e) {} });
    await page.reload();
    await page.waitForTimeout(600);

    const mede = () => page.evaluate(() => {
      const t = document.querySelector('.rodape') || document.querySelector('.topo h1');
      const palco = document.getElementById('palco');
      const r = t.getBoundingClientRect(), pr = palco ? palco.getBoundingClientRect() : { width: 0, height: 0 };
      return {
        textoLargura: Math.round(r.width),
        palco: Math.round(pr.width) + 'x' + Math.round(pr.height),
        cortado: document.body.scrollHeight > document.body.clientHeight + 4,
        rolagemLateral: document.documentElement.scrollWidth > document.documentElement.clientWidth + 2,
      };
    });

    const antes = await mede();
    await page.evaluate(() => document.querySelectorAll('.tam button')[2].click());
    await page.waitForTimeout(500);
    const depois = await mede();

    // as bolinhas da orbita continuam no lugar certo depois de redesenhar?
    const orb = await page.evaluate(() => {
      const palco = document.getElementById('palco');
      if (!palco) return null;
      const pr = palco.getBoundingClientRect();
      const nos = [...document.querySelectorAll('.orb-no, .no, [data-orb-id], .bolha')];
      if (!nos.length) return { nos: 0 };
      const fora = nos.filter(n => {
        const r = n.getBoundingClientRect();
        return r.right < pr.left - 2 || r.left > pr.right + 2 || r.bottom < pr.top - 2 || r.top > pr.bottom + 2;
      });
      return { nos: nos.length, foraDoPalco: fora.length };
    });

    console.log(`${arq.replace('proposta_fl_', '').replace('.html', '')}:`,
      `texto ${antes.textoLargura}px -> ${depois.textoLargura}px (${(depois.textoLargura / antes.textoLargura).toFixed(2)}x)`,
      `| palco ${antes.palco} -> ${depois.palco}`,
      `| rolagem lateral: ${depois.rolagemLateral}`,
      `| bolhas fora do palco: ${orb ? orb.foraDoPalco : 'n/a'}`);

    await page.screenshot({ path: `scratchpad/fl-shots/tam_${arq.replace('proposta_fl_', '').replace('.html', '')}.png` });
  }
  console.log('\nERROS:', erros.length ? erros : 'nenhum');
  await browser.close();
})().catch(e => { console.error('FALHOU:', e); process.exit(1); });
