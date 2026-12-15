// Galeria final: cada proposta em órbita (aberta), lista clara, lista escura,
// 375px e janela de 360px.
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
const abrirMecanismo = () => {
  // só age se ainda estiver fechado — todos os gatilhos ALTERNAM
  if (document.querySelector('.fcp.on,.pop.on,.balao.on')) return 'ja';
  const mc = document.getElementById('maco'); if (mc) { mc.click(); return 'maco' }
  const lomb = document.getElementById('lomb');
  if (lomb) { if (!lomb.classList.contains('aberta')) document.getElementById('lombFace').click(); return 'lomb' }
  const lua = document.querySelector('.lua:not(.mais)'); if (lua) { lua.click(); return 'lua' }
  document.querySelector('.orb-foco').click(); return 'centro';
};
(async () => {
  const b = await chromium.launch({ executablePath: CHROME });
  const erros = [];
  for (const n of [1, 2, 3, 4, 5]) {
    const ctx = await b.newContext({ viewport: { width: 1320, height: 880 }, deviceScaleFactor: 2 });
    const p = await ctx.newPage();
    p.on('pageerror', e => erros.push('p' + n + ': ' + e.message));
    await p.goto('http://127.0.0.1:8843/scratchpad/' + A[n], { waitUntil: 'load' });
    await p.waitForTimeout(900);
    await p.evaluate(() => irPara('f3'));
    await p.waitForTimeout(800);
    await p.evaluate(abrirMecanismo);
    await p.waitForTimeout(800);
    await p.screenshot({ path: OUT + 'FINAL_p' + n + '_1_orbita.png' });
    await p.evaluate(() => setLarg('estreito'));
    await p.waitForTimeout(1100);
    await p.evaluate(abrirMecanismo);
    await p.waitForTimeout(800);
    await p.screenshot({ path: OUT + 'FINAL_p' + n + '_2_orbita_375.png' });
    await p.evaluate(() => { setLarg('largo'); });
    await p.waitForTimeout(700);
    await p.evaluate(() => setCena('lista'));
    await p.waitForTimeout(700);
    await p.screenshot({ path: OUT + 'FINAL_p' + n + '_3_lista_claro.png' });
    await p.evaluate(() => setTema('escuro'));
    await p.waitForTimeout(500);
    await p.screenshot({ path: OUT + 'FINAL_p' + n + '_4_lista_escuro.png' });
    await p.evaluate(() => setLarg('estreito'));
    await p.waitForTimeout(900);
    await p.screenshot({ path: OUT + 'FINAL_p' + n + '_5_lista_375_escuro.png' });
    await ctx.close();

    // janela real de 360px
    const c2 = await b.newContext({ viewport: { width: 360, height: 780 }, deviceScaleFactor: 2 });
    const q = await c2.newPage();
    q.on('pageerror', e => erros.push('p' + n + '@360: ' + e.message));
    await q.goto('http://127.0.0.1:8843/scratchpad/' + A[n], { waitUntil: 'load' });
    await q.waitForTimeout(900);
    await q.evaluate(() => setLarg('estreito'));
    await q.waitForTimeout(1000);
    await q.evaluate(abrirMecanismo);
    await q.waitForTimeout(800);
    await q.screenshot({ path: OUT + 'FINAL_p' + n + '_6_janela360.png' });
    const m = await q.evaluate(() => {
      const pal = document.querySelector('.palco').getBoundingClientRect();
      return { palco: [Math.round(pal.width), Math.round(pal.height)], janela: window.innerWidth, corte: pal.right > window.innerWidth || pal.left < 0 };
    });
    console.log('p' + n + ' @360:', JSON.stringify(m));
    await c2.close();
  }
  console.log('ERROS:', erros.length ? erros : 'nenhum');
  await b.close();
})();
