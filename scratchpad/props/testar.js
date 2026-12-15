const { chromium } = require('playwright-core');
const fs = require('fs');
const CHROME = 'C:/Users/xrafa/AppData/Local/ms-playwright/chromium-1232/chrome-win64/chrome.exe';
const OUT = 'C:/Users/xrafa/Programas/Meutranscritor/scratchpad/prop-shots/';
fs.mkdirSync(OUT, { recursive: true });
const ARQ = [
  ['1', 'proposta_1_aqui_e_la_dentro.html'],
  ['2', 'proposta_2_maco_de_notas.html'],
  ['3', 'proposta_3_espiada_ancorada.html'],
  ['4', 'proposta_4_lombada_em_degraus.html'],
  ['5', 'proposta_5_luas.html'],
];
const so = +(process.argv[2] || 0);

(async () => {
  const b = await chromium.launch({ executablePath: CHROME });
  for (const [n, arq] of ARQ) {
    if (so && +n !== so) continue;
    const ctx = await b.newContext({ viewport: { width: 1320, height: 880 }, deviceScaleFactor: 2 });
    const page = await ctx.newPage();
    const errs = [];
    page.on('pageerror', e => errs.push('ERR ' + e.message));
    page.on('console', m => { if (m.type() === 'error') errs.push('CONSOLE ' + m.text()) });
    await page.goto('http://127.0.0.1:8843/scratchpad/' + arq, { waitUntil: 'load' });
    await page.waitForTimeout(900);

    // ── órbita na raiz
    await page.screenshot({ path: OUT + 'p' + n + '_a_orbita_raiz.png' });
    // abrir o mecanismo principal (centro / maço / lombada / lua)
    const abriu = await page.evaluate(() => {
      const mc = document.getElementById('maco');
      if (mc) { mc.click(); return 'maco' }
      const lf = document.getElementById('lombFace');
      if (lf) { lf.click(); return 'lomb' }
      const lua = document.querySelector('.lua:not(.mais)');
      if (lua) { lua.click(); return 'lua' }
      document.querySelector('.orb-foco').click(); return 'centro';
    });
    await page.waitForTimeout(700);
    await page.screenshot({ path: OUT + 'p' + n + '_b_orbita_aberto.png' });

    // ── navegar pra Projetos (cards diretos + subpastas)
    await page.evaluate(() => irPara('f3'));
    await page.waitForTimeout(800);
    await page.evaluate(() => {
      const mc = document.getElementById('maco'); if (mc && !document.querySelector('.fcp.on')) mc.click();
      const lua = document.querySelector('.lua:not(.mais)'); if (lua && !document.querySelector('.balao.on')) lua.click();
      const p = document.getElementById('pop'); if (p && !p.classList.contains('on')) document.querySelector('.orb-foco').click();
      const f = document.querySelector('.fcp'); if (f && !f.classList.contains('on')) document.querySelector('.orb-foco').click();
    });
    await page.waitForTimeout(700);
    await page.screenshot({ path: OUT + 'p' + n + '_c_projetos.png' });

    const med = await page.evaluate(() => {
      const pal = document.querySelector('.palco').getBoundingClientRect();
      const painel = document.querySelector('.fcp.on,.pop.on,.lomb.aberta,.balao.on');
      const foco = document.querySelector('.orb-foco');
      const sats = [...document.querySelectorAll('.orb-sat')];
      const fr = foco.getBoundingClientRect();
      let tapado = 0;
      if (painel) {
        const pr = painel.getBoundingClientRect();
        // quanto do palco o elemento aberto cobre
        tapado = Math.round((pr.width * pr.height) / (pal.width * pal.height) * 100);
      }
      // algum satélite ficou coberto?
      let cobertos = 0;
      if (painel) {
        const pr = painel.getBoundingClientRect();
        sats.forEach(s => { const r = s.getBoundingClientRect(); if (r.right > pr.left && r.left < pr.right && r.bottom > pr.top && r.top < pr.bottom) cobertos++ });
      }
      return {
        palco: [Math.round(pal.width), Math.round(pal.height)],
        abriu: painel ? painel.className.split(' ')[0] : 'nada',
        pct_do_palco_coberto: tapado + '%',
        satelites: sats.length, satelites_cobertos: cobertos,
        foco_visivel: fr.width > 0,
      };
    });

    // ── 375px
    await page.evaluate(() => setLarg('estreito'));
    await page.waitForTimeout(1000);
    await page.screenshot({ path: OUT + 'p' + n + '_d_375.png' });
    const med375 = await page.evaluate(() => {
      const pal = document.querySelector('.palco').getBoundingClientRect();
      const painel = document.querySelector('.fcp.on,.pop.on,.lomb.aberta,.balao.on');
      const orbp = document.getElementById('orbPalco').getBoundingClientRect();
      let sobra = orbp.height;
      if (painel) { const r = painel.getBoundingClientRect(); sobra = Math.round(r.top - orbp.top) }
      const foco = document.querySelector('.orb-foco').getBoundingClientRect();
      return {
        palco: [Math.round(pal.width), Math.round(pal.height)],
        sobra_pra_orbita: Math.round(sobra) + 'px',
        centro_da_bolha_y: Math.round(foco.top + foco.height / 2 - orbp.top),
        bolha_tapada: painel ? (foco.bottom > painel.getBoundingClientRect().top) : false,
      };
    });

    // ── Modo Lista: proposta (claro), proposta (escuro), 375
    await page.evaluate(() => { setLarg('largo'); });
    await page.waitForTimeout(700);
    await page.evaluate(() => setCena('lista'));
    await page.waitForTimeout(800);
    await page.screenshot({ path: OUT + 'p' + n + '_e_lista_claro.png' });
    await page.evaluate(() => setTema('escuro'));
    await page.waitForTimeout(500);
    await page.screenshot({ path: OUT + 'p' + n + '_f_lista_escuro.png' });
    const medL = await page.evaluate(() => {
      const cs = [...document.querySelectorAll('.nc,.pil')];
      const alturas = cs.slice(0, 8).map(c => Math.round(c.getBoundingClientRect().height));
      const c = cs[0]; const g = c ? getComputedStyle(c) : {};
      return {
        itens: cs.length, alturas,
        variacao: alturas.length ? (Math.max(...alturas) - Math.min(...alturas)) + 'px' : '—',
        transicao: g.transitionProperty,
      };
    });
    await page.evaluate(() => setLarg('estreito'));
    await page.waitForTimeout(700);
    await page.screenshot({ path: OUT + 'p' + n + '_g_lista_375_escuro.png' });
    await page.evaluate(() => setTema('claro'));
    await page.waitForTimeout(400);
    await page.screenshot({ path: OUT + 'p' + n + '_h_lista_375_claro.png' });

    console.log('── P' + n + ' (' + abriu + ') ──');
    console.log(' orbita  ', JSON.stringify(med));
    console.log(' 375     ', JSON.stringify(med375));
    console.log(' lista   ', JSON.stringify(medL));
    console.log(' erros   ', errs.length ? errs.slice(0, 6) : 'nenhum');
    await ctx.close();
  }
  await b.close();
})();
