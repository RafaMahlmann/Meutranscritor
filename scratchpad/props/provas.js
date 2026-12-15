// Provas visuais: (a) P3 esconde a lista ao abrir uma nota; (b) P2 lista nasce
// recolhida; (c) P5 lista tem cards em opacity:0 esperando o scroll.
const { chromium } = require('playwright-core');
const CHROME = 'C:/Users/xrafa/AppData/Local/ms-playwright/chromium-1232/chrome-win64/chrome.exe';
const S = 'C:/Users/xrafa/Programas/Meutranscritor/scratchpad/escan-shots/';
const EXTRAS = require('fs').readFileSync(__dirname + '/escaneabilidade.js', 'utf8').match(/const EXTRAS = `([\s\S]*?)`;/)[1];

(async () => {
  const b = await chromium.launch({ executablePath: CHROME });

  // (a) P3: abrir uma nota
  let ctx = await b.newContext({ viewport: { width: 1320, height: 880 } });
  let p = await ctx.newPage();
  await p.goto('http://127.0.0.1:8843/scratchpad/proposta_3_espiada_ancorada.html');
  await p.waitForTimeout(500);
  await p.evaluate(EXTRAS);
  await p.evaluate(() => irPara('f3')); await p.waitForTimeout(700);
  await p.evaluate(() => document.querySelector('.orb-foco').click()); await p.waitForTimeout(700);
  await p.evaluate(() => document.querySelectorAll('.pop .it')[2].click()); await p.waitForTimeout(700);
  const m3 = await p.evaluate(() => {
    const a = document.querySelector('.pop-pg.a'), cs = getComputedStyle(a);
    const its = [...a.querySelectorAll('.it')];
    return {
      pagina_lista_opacidade: cs.opacity, transform: cs.transform,
      itens_ainda_legiveis: its.filter(e => +getComputedStyle(e).opacity > .05 && e.getBoundingClientRect().width > 0).length,
      // quanto do espaço vertical do palco a espiada usa hoje
      palco: (() => { const r = document.getElementById('orbPalco').getBoundingClientRect(); return Math.round(r.width) + 'x' + Math.round(r.height) })(),
      pop: (() => { const r = document.querySelector('.pop').getBoundingClientRect(); return Math.round(r.width) + 'x' + Math.round(r.height) })(),
    };
  });
  await p.screenshot({ path: S + 'p3_abriu_1_nota.png' });
  // mobile: quanto o max-height:186px desperdiça
  await p.evaluate(() => setLarg('estreito')); await p.waitForTimeout(1100);
  await p.evaluate(() => { const el = document.querySelector('.pop'); if (!el.classList.contains('on')) document.querySelector('.orb-foco').click() }); await p.waitForTimeout(700);
  const m3m = await p.evaluate(() => {
    const pop = document.querySelector('.pop'), r = pop.getBoundingClientRect();
    const pal = document.getElementById('orbPalco').getBoundingClientRect();
    return { pop_altura: Math.round(r.height), teto_52pct: Math.round(pal.height * .52), desperdicio: Math.round(pal.height * .52 - r.height) };
  });
  await ctx.close();

  // (b) P2 modo lista de saída
  ctx = await b.newContext({ viewport: { width: 1320, height: 880 } });
  p = await ctx.newPage();
  await p.goto('http://127.0.0.1:8843/scratchpad/proposta_2_maco_de_notas.html');
  await p.waitForTimeout(500);
  await p.evaluate(() => setCena('lista')); await p.waitForTimeout(700);
  await p.screenshot({ path: S + 'p2_lista_saida.png' });
  const m2 = await p.evaluate(() => {
    const cs = [...document.querySelectorAll('.nc')];
    return { cards: cs.length, com_texto_visivel: cs.filter(e => +getComputedStyle(e).opacity > .05).length };
  });
  await ctx.close();

  // (c) P5 modo lista com rolagem rápida
  ctx = await b.newContext({ viewport: { width: 1320, height: 880 } });
  p = await ctx.newPage();
  await p.goto('http://127.0.0.1:8843/scratchpad/proposta_5_luas.html');
  await p.waitForTimeout(500);
  await p.evaluate(() => setCena('lista')); await p.waitForTimeout(700);
  await p.evaluate(() => { document.querySelector('.cena-lista').scrollTop = 900 });
  await p.waitForTimeout(90); // "bater o olho" logo depois de rolar
  const m5 = await p.evaluate(() => {
    const c = document.querySelector('.cena-lista'), cr = c.getBoundingClientRect();
    const cs = [...document.querySelectorAll('.nc')].filter(e => { const r = e.getBoundingClientRect(); return r.bottom > cr.top && r.top < cr.bottom });
    return { na_area_visivel: cs.length, ja_opacos: cs.filter(e => +getComputedStyle(e).opacity > .9).length, meio_transparentes: cs.filter(e => +getComputedStyle(e).opacity <= .9).length };
  });
  await p.screenshot({ path: S + 'p5_lista_rolagem_rapida.png' });
  await ctx.close();

  console.log(JSON.stringify({ P3_abrindo_nota: m3, P3_mobile_altura: m3m, P2_lista_saida: m2, P5_rolagem_rapida_90ms: m5 }, null, 1));
  await b.close();
})();
