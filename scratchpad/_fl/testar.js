const path = require('path'), fs = require('fs');
const pw = require('playwright-core');
const EXE = {
  chromium: path.join(process.env.USERPROFILE, 'AppData/Local/ms-playwright/chromium-1232/chrome-win64/chrome.exe'),
  webkit: path.join(process.env.USERPROFILE, 'AppData/Local/ms-playwright/webkit-2336/Playwright.exe'),
};
const motor = process.argv[2] || 'chromium';
const RAIZ = path.join(__dirname, '..');
const OUT = path.join(RAIZ, 'fl-shots');
const props = JSON.parse(fs.readFileSync(path.join(__dirname, 'propostas.json'), 'utf8'));

(async () => {
  const browser = await pw[motor].launch({ executablePath: EXE[motor] });
  for (const p of props) {
    const arq = 'file:///' + path.join(RAIZ, `proposta_fl_${p.n}_${p.slug}.html`).replace(/\\/g, '/');
    console.log('\n══════ ' + p.titulo + ' [' + motor + '] ══════');
    const erros = [];
    for (const tela of [{ n: 'desktop', w: 1320, h: 860, estreito: false }, { n: 'iphone375', w: 520, h: 1000, estreito: true }]) {
      const ctx = await browser.newContext({ viewport: { width: tela.w, height: tela.h } });
      const page = await ctx.newPage();
      page.on('pageerror', e => erros.push(`[${tela.n}] ` + e.message));
      page.on('console', m => { if (m.type() === 'error') erros.push(`[${tela.n}/console] ` + m.text()) });
      await page.goto(arq);
      if (tela.estreito) { await page.click('#bEstreito'); await page.waitForTimeout(500) }
      await page.waitForTimeout(2600);   // deixa a demo automática terminar

      // ── 1) com nota aberta, quem recebe o clique numa ficha do mural? ──
      const alvo = await page.evaluate(() => {
        const c = document.getElementById('cena').getBoundingClientRect();
        const noViewport = e => { const r = e.getBoundingClientRect(); return r.width > 20 && r.top > c.top + 2 && r.bottom < c.bottom - 2 && r.left > c.left && r.right < c.right };
        const its = [...document.querySelectorAll('.it')].filter(noViewport);
        const livre = its.find(e => !e.classList.contains('lendo') && !e.classList.contains('aberta')) || its[1] || its[0];
        if (!livre) return null;
        const r = livre.getBoundingClientRect();
        const x = r.left + Math.min(60, r.width / 2), y = r.top + r.height / 2;
        const el = document.elementFromPoint(x, y);
        return {
          nid: livre.dataset.nid, x: Math.round(x), y: Math.round(y),
          recebe: el ? el.tagName.toLowerCase() + (el.className && typeof el.className === 'string' ? '.' + el.className.split(' ')[0] : '') : 'nada',
          dentroDoMural: !!(el && el.closest('#mural')),
          notasAbertas: [...API.notasAbertas()],
        };
      });
      let trocou = null, focoOk = null;
      if (alvo) {
        await page.mouse.click(alvo.x, alvo.y);
        await page.waitForTimeout(600);
        trocou = await page.evaluate(nid => {
          const s = [...API.notasAbertas()];
          const l = API.notaEmLeitura ? API.notaEmLeitura() : null;
          return s.includes(nid) || l === nid;
        }, alvo.nid);
      }
      // ── 3) área do palco que engole clique sem ter nada ali (antes de navegar) ──
      const morta = await page.evaluate(() => {
        const cena = document.getElementById('cena').getBoundingClientRect();
        let total = 0, morto = 0, mapa = 0, nota = 0;
        for (let y = cena.top + 5; y < cena.bottom - 3; y += 14)
          for (let x = cena.left + 5; x < cena.right - 3; x += 14) {
            const el = document.elementFromPoint(x, y);
            total++;
            if (!el) { morto++; continue }
            if (el.closest('[data-nota],.leitor,.carta,.doca-painel,.lomba,.papel,.janela')) nota++;
            else if (el.closest('#mural,.no,#orbpalco,#cena')) mapa++;
            else morto++;
          }
        return { pctMapa: +(100 * mapa / total).toFixed(1), pctNota: +(100 * nota / total).toFixed(1), pctMorto: +(100 * morto / total).toFixed(1) };
      });
      // ── 2) com nota aberta, clicar numa bolinha da órbita ainda navega? ──
      const bolha = await page.evaluate(() => {
        const b = document.querySelector('#mundo .no:not(.foco)');
        if (!b) return null;
        const r = b.getBoundingClientRect();
        // procura um ponto DA BOLHA que esteja realmente por cima — se ela
        // estiver coberta pelo mural, isso é informação, não erro
        const cands = [[r.left + r.width / 2, r.top + r.height / 2], [r.left + r.width / 2, r.top + 14],
        [r.left + 14, r.top + r.height / 2], [r.right - 14, r.top + r.height / 2], [r.left + r.width / 2, r.bottom - 14]];
        for (const [x, y] of cands) {
          const el = document.elementFromPoint(x, y);
          if (el && el.closest('#mundo .no') === b) return { id: b.dataset.id, x: Math.round(x), y: Math.round(y), coberta: false };
        }
        return { id: b.dataset.id, coberta: true };
      });
      if (bolha && !bolha.coberta) {
        const antes = await page.evaluate(() => foco);
        await page.mouse.click(bolha.x, bolha.y);
        await page.waitForTimeout(700);
        focoOk = antes !== await page.evaluate(() => foco);
        await page.evaluate(() => irPara('proj'));
        await page.waitForTimeout(600);
      } else if (bolha) focoOk = 'BOLHA COBERTA';
      console.log(` ${tela.n}: clique na ficha chega no mural=${alvo ? alvo.dentroDoMural : '—'} (recebe: ${alvo ? alvo.recebe : '—'}) | abriu ao clicar=${trocou} | bolinha navega=${focoOk} | mapa ${morta.pctMapa}% / nota ${morta.pctNota}% / morto ${morta.pctMorto}%`);

      for (const tema of ['escuro', 'claro']) {
        await page.click(tema === 'claro' ? '#bClaro' : '#bEscuro');
        await page.waitForTimeout(320);
        await page.screenshot({ path: path.join(OUT, `p${p.n}_${tela.n}_${tema}.png`) });
      }
      await ctx.close();
    }
    console.log(' erros: ' + (erros.length ? '\n   ' + erros.join('\n   ') : 'nenhum'));
  }
  await browser.close();
})().catch(e => { console.error('FALHOU:', e); process.exit(1) });
