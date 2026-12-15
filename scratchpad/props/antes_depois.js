const { chromium } = require('playwright-core');
const CHROME = 'C:/Users/xrafa/AppData/Local/ms-playwright/chromium-1232/chrome-win64/chrome.exe';
const S = 'C:/Users/xrafa/Programas/Meutranscritor/scratchpad/escan-shots/';
const EXTRAS = require('fs').readFileSync(__dirname + '/escaneabilidade.js', 'utf8').match(/const EXTRAS = `([\s\S]*?)`;/)[1];

function medir() {
  const pal = document.getElementById('orbPalco').getBoundingClientRect();
  const pop = document.querySelector('.pop.on');
  const cont = document.querySelector('.pop.on .pop-pg.a');
  const cr = cont.getBoundingClientRect(), pr = pop.getBoundingClientRect();
  const its = [...cont.querySelectorAll('.it')];
  let inteiros = 0, parciais = 0;
  its.forEach(e => { const r = e.getBoundingClientRect(); if (r.top >= cr.top - 1 && r.bottom <= cr.bottom + 1) inteiros++; else if (r.bottom > cr.top && r.top < cr.bottom) parciais++ });
  const sats = [...document.querySelectorAll('.orb-sat')];
  const cob = sats.filter(s => { const q = s.getBoundingClientRect(); return q.right > pr.left && q.left < pr.right && q.bottom > pr.top && q.top < pr.bottom }).length;
  const foco = document.querySelector('.orb-foco').getBoundingClientRect();
  const tapaFoco = foco.right > pr.left && foco.left < pr.right && foco.bottom > pr.top && foco.top < pr.bottom;
  return {
    cartao: Math.round(pr.width) + 'x' + Math.round(pr.height),
    area_do_palco: Math.round(pr.width * pr.height / (pal.width * pal.height) * 100) + '%',
    notas_inteiras_visiveis: inteiros, parciais,
    de_um_total_de: its.length,
    linhas_previa: getComputedStyle(its[0].querySelector('.pv')).webkitLineClamp,
    satelites_tapados: cob + '/' + sats.length,
    tapa_a_bolha_central: tapaFoco,
    dentro_do_palco: pr.left >= pal.left - 1 && pr.right <= pal.right + 1 && pr.top >= pal.top - 1 && pr.bottom <= pal.bottom + 1,
  };
}
function aoAbrirNota() {
  const cont = document.querySelector('.pop.on .pop-pg.a');
  const its = [...cont.querySelectorAll('.it')];
  const cr = cont.getBoundingClientRect();
  return {
    notas_ainda_legiveis: its.filter(e => {
      const r = e.getBoundingClientRect();
      return +getComputedStyle(e).opacity > .5 && r.bottom > cr.top && r.top < cr.bottom && r.height > 4;
    }).length,
    opacidade_da_lista: getComputedStyle(cont).opacity
  };
}

(async () => {
  const b = await chromium.launch({ executablePath: CHROME });
  const out = {};
  for (const [tag, arq] of [['ANTES_p3', 'proposta_3_espiada_ancorada.html'], ['DEPOIS_p3b', 'proposta_3b_espiada_em_mural.html']]) {
    for (const qtd of [3, 10]) {
      const ctx = await b.newContext({ viewport: { width: 1320, height: 880 } });
      const p = await ctx.newPage();
      const erros = [];
      p.on('pageerror', e => erros.push(String(e)));
      await p.goto('http://127.0.0.1:8843/scratchpad/' + arq);
      await p.waitForTimeout(500);
      if (qtd === 10) await p.evaluate(EXTRAS);
      await p.evaluate(() => irPara('f3')); await p.waitForTimeout(700);
      await p.evaluate(() => document.querySelector('.orb-foco').click()); await p.waitForTimeout(800);
      out[tag + '_' + qtd + 'notas'] = await p.evaluate(medir);
      if (erros.length) out[tag + '_' + qtd + 'notas'].ERROS = erros;
      await p.screenshot({ path: S + tag + '_' + qtd + 'notas.png' });
      if (qtd === 10) {
        // abrir a 3a nota
        await p.evaluate(() => { const it = document.querySelectorAll('.pop .it')[2]; it.click() });
        await p.waitForTimeout(700);
        out[tag + '_abrindo_uma_nota'] = await p.evaluate(aoAbrirNota);
        await p.screenshot({ path: S + tag + '_abrindo_uma_nota.png' });
        // mobile
        await p.evaluate(() => setLarg('estreito')); await p.waitForTimeout(1200);
        await p.evaluate(() => { const el = document.querySelector('.pop'); if (!el || !el.classList.contains('on')) document.querySelector('.orb-foco').click() });
        await p.waitForTimeout(800);
        out[tag + '_mobile375'] = await p.evaluate(() => {
          const pal = document.getElementById('orbPalco').getBoundingClientRect();
          const pop = document.querySelector('.pop.on'), cont = document.querySelector('.pop.on .pop-pg.a');
          const cr = cont.getBoundingClientRect(), pr = pop.getBoundingClientRect();
          const its = [...cont.querySelectorAll('.it')];
          let inteiros = 0; its.forEach(e => { const r = e.getBoundingClientRect(); if (r.top >= cr.top - 1 && r.bottom <= cr.bottom + 1) inteiros++ });
          return { gaveta: Math.round(pr.width) + 'x' + Math.round(pr.height), teto_52pct: Math.round(pal.height * .52), notas_inteiras_visiveis: inteiros, de: its.length };
        });
        await p.screenshot({ path: S + tag + '_375.png' });
      }
      await ctx.close();
    }
  }
  console.log(JSON.stringify(out, null, 1));
  await b.close();
})();
