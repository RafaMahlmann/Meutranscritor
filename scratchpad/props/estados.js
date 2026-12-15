// Segundo passe: estados interativos + medidas comparativas hoje x proposta.
const { chromium } = require('playwright-core');
const fs = require('fs');
const CHROME = 'C:/Users/xrafa/AppData/Local/ms-playwright/chromium-1232/chrome-win64/chrome.exe';
const OUT = 'C:/Users/xrafa/Programas/Meutranscritor/scratchpad/prop-shots/';
fs.mkdirSync(OUT, { recursive: true });
const A = {
  1: 'proposta_1_aqui_e_la_dentro.html', 2: 'proposta_2_maco_de_notas.html',
  3: 'proposta_3_espiada_ancorada.html', 4: 'proposta_4_lombada_em_degraus.html',
  5: 'proposta_5_luas.html',
};
(async () => {
  const b = await chromium.launch({ executablePath: CHROME });
  const abrir = async (n) => {
    const ctx = await b.newContext({ viewport: { width: 1320, height: 880 }, deviceScaleFactor: 2 });
    const p = await ctx.newPage();
    p.on('pageerror', e => console.log('  ERRO p' + n + ': ' + e.message));
    await p.goto('http://127.0.0.1:8843/scratchpad/' + A[n], { waitUntil: 'load' });
    await p.waitForTimeout(800);
    return { ctx, p };
  };
  const linha = [];

  // ── medida comum: rolagem total da lista hoje x proposta, e contraste
  for (const n of [1, 2, 3, 4, 5]) {
    const { ctx, p } = await abrir(n);
    await p.evaluate(() => setCena('lista'));
    await p.waitForTimeout(500);
    const novo = await p.evaluate(() => document.getElementById('listaWrap').scrollHeight);
    await p.evaluate(() => setVer('hoje'));
    await p.waitForTimeout(400);
    const hoje = await p.evaluate(() => document.getElementById('listaWrap').scrollHeight);
    const cor = await p.evaluate(() => {
      const c = document.querySelector('.hoje-card'); const cena = document.querySelector('.cena-lista');
      const lum = s => { const m = s.match(/\d+/g).map(Number); return (0.2126 * m[0] + 0.7152 * m[1] + 0.0722 * m[2]) / 255 };
      return { card: getComputedStyle(c).backgroundColor, fundo: getComputedStyle(cena).backgroundColor, dl: (lum(getComputedStyle(c).backgroundColor) - lum(getComputedStyle(cena).backgroundColor)).toFixed(3) };
    });
    linha.push({ p: n, rolagem_hoje: hoje + 'px', rolagem_proposta: novo + 'px', reducao: Math.round((1 - novo / hoje) * 100) + '%', contraste_claro: cor.dl });
    await ctx.close();
  }
  console.table(linha);

  // ── P3: espiada aberta na lista (claro e escuro)
  {
    const { ctx, p } = await abrir(3);
    await p.evaluate(() => setCena('lista'));
    await p.waitForTimeout(600);
    await p.evaluate(() => document.querySelectorAll('.nc')[3].click());
    await p.waitForTimeout(600);
    await p.screenshot({ path: OUT + 'x3_lista_espiada_claro.png' });
    await p.evaluate(() => setTema('escuro'));
    await p.waitForTimeout(400);
    await p.screenshot({ path: OUT + 'x3_lista_espiada_escuro.png' });
    const m = await p.evaluate(() => { const e = document.getElementById('espia'); const r = e.getBoundingClientRect(); return { org: e.style.getPropertyValue('--org'), tam: [Math.round(r.width), Math.round(r.height)] } });
    console.log('P3 espiada:', JSON.stringify(m));
    await ctx.close();
  }
  // ── P4: barra do rodapé aberta + lombada nos 3 degraus
  {
    const { ctx, p } = await abrir(4);
    await p.evaluate(() => setCena('lista'));
    await p.waitForTimeout(600);
    await p.evaluate(() => alternaBarra());
    await p.waitForTimeout(600);
    await p.screenshot({ path: OUT + 'x4_lista_barra_claro.png' });
    await p.evaluate(() => { setCena('orb'); });
    await p.waitForTimeout(500);
    await p.screenshot({ path: OUT + 'x4_orb_degrau0.png' });
    await p.evaluate(() => passoDegrau());
    await p.waitForTimeout(600);
    await p.evaluate(() => passoDegrau());
    await p.waitForTimeout(700);
    await p.screenshot({ path: OUT + 'x4_orb_degrau2.png' });
    const m = await p.evaluate(() => { const l = document.getElementById('lomb').getBoundingClientRect(); const pa = document.getElementById('orbPalco').getBoundingClientRect(); return { lomb: Math.round(l.width), palco: Math.round(pa.width), pct: Math.round(l.width / pa.width * 100) + '%' } });
    console.log('P4 degrau 2:', JSON.stringify(m));
    await ctx.close();
  }
  // ── P5: balão em 375 + raiz com 4 luas
  {
    const { ctx, p } = await abrir(5);
    await p.evaluate(() => setLarg('estreito'));
    await p.waitForTimeout(900);
    await p.evaluate(() => { const l = document.querySelector('.lua:not(.mais)'); if (l) l.click() });
    await p.waitForTimeout(700);
    await p.screenshot({ path: OUT + 'x5_375_balao.png' });
    const m = await p.evaluate(() => {
      const luas = [...document.querySelectorAll('.lua')];
      const bal = document.getElementById('balao');
      const orb = document.getElementById('orbPalco').getBoundingClientRect();
      const br = bal ? bal.getBoundingClientRect() : null;
      return {
        luas: luas.length,
        rotulo_visivel: luas[0] ? getComputedStyle(luas[0].querySelector('.rot') || luas[0]).display : '—',
        balao_altura: br ? Math.round(br.height) : 0,
        sobra_orbita: br ? Math.round(br.top - orb.top) : Math.round(orb.height),
        pct_coberto: br ? Math.round(br.height / orb.height * 100) + '%' : '0%',
      };
    });
    console.log('P5 375:', JSON.stringify(m));
    await ctx.close();
  }
  // ── P1: seção "nas subpastas" aberta
  {
    const { ctx, p } = await abrir(1);
    await p.evaluate(() => irPara('f3'));
    await p.waitForTimeout(700);
    await p.evaluate(() => document.querySelector('.orb-foco').click());
    await p.waitForTimeout(600);
    await p.evaluate(() => alternaSec());
    await p.waitForTimeout(700);
    await p.screenshot({ path: OUT + 'x1_orb_subpastas_aberta.png' });
    // FLIP na lista
    await p.evaluate(() => setCena('lista'));
    await p.waitForTimeout(600);
    const antes = await p.evaluate(() => [...document.querySelectorAll('.nc')].map(e => e.dataset.nid + ':' + Math.round(e.getBoundingClientRect().top)));
    await p.evaluate(() => setFiltro('f3'));
    await p.waitForTimeout(60);
    const meio = await p.evaluate(() => [...document.querySelectorAll('.nc')].map(e => e.dataset.nid + ':' + e.style.transform));
    await p.waitForTimeout(600);
    await p.screenshot({ path: OUT + 'x1_lista_filtrada.png' });
    console.log('P1 FLIP: cards que persistiram e receberam translate inicial =', meio.filter(x => x.includes('translate')).length, 'de', meio.length);
    await ctx.close();
  }
  // ── P2: maço em leque (hover) e cascata aberta
  {
    const { ctx, p } = await abrir(2);
    await p.hover('#maco');
    await p.waitForTimeout(500);
    await p.screenshot({ path: OUT + 'x2_orb_maco_hover.png', clip: { x: 380, y: 300, width: 560, height: 420 } });
    const m = await p.evaluate(() => {
      const mc = document.getElementById('maco').getBoundingClientRect();
      const sats = [...document.querySelectorAll('.orb-sat')].map(s => s.getBoundingClientRect());
      const folga = Math.min(...sats.map(s => Math.hypot((s.left + s.width / 2) - (mc.left + mc.width / 2), (s.top + s.height / 2) - (mc.top + mc.height / 2)) - s.width / 2 - mc.height / 2));
      return { maco: [Math.round(mc.width), Math.round(mc.height)], folga_ate_satelite: Math.round(folga) + 'px' };
    });
    console.log('P2 maço:', JSON.stringify(m));
    await ctx.close();
  }
  await b.close();
})();
