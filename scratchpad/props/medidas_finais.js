const { chromium } = require('playwright-core');
const CHROME = 'C:/Users/xrafa/AppData/Local/ms-playwright/chromium-1232/chrome-win64/chrome.exe';
const A = { 1: 'proposta_1_aqui_e_la_dentro.html', 2: 'proposta_2_maco_de_notas.html', 3: 'proposta_3_espiada_ancorada.html', 4: 'proposta_4_lombada_em_degraus.html', 5: 'proposta_5_luas.html' };
const abrir = () => {
  if (document.querySelector('.fcp.on,.pop.on,.balao.on')) return;
  const mc = document.getElementById('maco'); if (mc) { mc.click(); return }
  const l = document.getElementById('lomb'); if (l) { if (!l.classList.contains('aberta')) document.getElementById('lombFace').click(); return }
  const lua = document.querySelector('.lua:not(.mais)'); if (lua) { lua.click(); return }
  document.querySelector('.orb-foco').click();
};
(async () => {
  const b = await chromium.launch({ executablePath: CHROME });
  const tab = [];
  for (const n of [1, 2, 3, 4, 5]) {
    const ctx = await b.newContext({ viewport: { width: 1320, height: 880 } });
    const p = await ctx.newPage();
    await p.goto('http://127.0.0.1:8843/scratchpad/' + A[n], { waitUntil: 'load' });
    await p.waitForTimeout(800);
    await p.evaluate(() => irPara('f3'));
    await p.waitForTimeout(700);
    // repouso: dá pra saber que há notas diretas SEM tocar em nada?
    const repouso = await p.evaluate(() => {
      const t = document.body.innerText;
      const sinais = [];
      if (document.querySelector('.orb-chip') && document.querySelector('.orb-chip').offsetWidth) sinais.push('chip na bolha: "' + document.querySelector('.orb-chip').textContent + '"');
      if (document.getElementById('maco') && document.getElementById('maco').offsetWidth) sinais.push('maço: "' + document.getElementById('maco').innerText.replace(/\s+/g, ' ') + '"');
      const sg = document.querySelector('.segsvg circle');
      if (sg) sinais.push('anel fatiado (' + document.querySelector('.seg-legenda').textContent + ')');
      const lf = document.getElementById('lombFace'); if (lf && lf.offsetWidth) sinais.push('lombada: "' + lf.innerText.replace(/\s+/g, ' ').slice(0, 46) + '…"');
      const l = document.querySelectorAll('.lua:not(.mais)'); if (l.length) sinais.push(l.length + ' luas visíveis (rótulo: ' + (getComputedStyle(l[0].querySelector('.rot')).display !== 'none' ? 'sim' : 'não') + ')');
      return sinais;
    });
    await p.evaluate(abrir);
    await p.waitForTimeout(700);
    const desk = await p.evaluate(() => {
      const pal = document.getElementById('orbPalco').getBoundingClientRect();
      const el = document.querySelector('.fcp.on,.pop.on,.lomb.aberta,.balao.on');
      const r = el.getBoundingClientRect();
      const sats = [...document.querySelectorAll('.orb-sat')];
      const cob = sats.filter(s => { const q = s.getBoundingClientRect(); return q.right > r.left && q.left < r.right && q.bottom > r.top && q.top < r.bottom }).length;
      return { area: Math.round(r.width * r.height / (pal.width * pal.height) * 100), sat_tapados: cob + '/' + sats.length };
    });
    await p.evaluate(() => setLarg('estreito'));
    await p.waitForTimeout(1100);
    await p.evaluate(abrir);
    await p.waitForTimeout(700);
    const mob = await p.evaluate(() => {
      const pal = document.getElementById('orbPalco').getBoundingClientRect();
      const el = document.querySelector('.fcp.on,.pop.on,.lomb.aberta,.balao.on');
      const r = el.getBoundingClientRect();
      const sats = [...document.querySelectorAll('.orb-sat')];
      const cob = sats.filter(s => { const q = s.getBoundingClientRect(); return q.bottom > r.top }).length;
      const foco = document.querySelector('.orb-foco').getBoundingClientRect();
      return {
        area: Math.round(r.height / pal.height * 100),
        sat_tapados: cob + '/' + sats.length,
        bolha_livre: foco.bottom < r.top,
        sobra: Math.round(r.top - pal.top),
      };
    });
    tab.push({ P: n, sinal_em_repouso: repouso.join(' | ') || '(nenhum)', desktop_area: desk.area + '%', desktop_sats: desk.sat_tapados, mob_area: mob.area + '%', mob_sats: mob.sat_tapados, mob_bolha_livre: mob.bolha_livre, mob_sobra: mob.sobra + 'px' });
    await ctx.close();
  }
  console.log(JSON.stringify(tab, null, 1));
  await b.close();
})();
