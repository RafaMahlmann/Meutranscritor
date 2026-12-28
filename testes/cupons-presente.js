// Cupons do presente de Pro (28/12/2026): GIFT25 (anual) e GIFT5 (mensal).
// Confere, nos dois motores, em PT e EN, no computador e no celular:
//  1. Boas-vindas, lembrete e tela de planos mostram a oferta.
//  2. Cada plano leva ao checkout com o cupom certo (vitalício vai sem cupom).
//  3. O botão de assinar ocupa a linha inteira e não encosta nos vizinhos.
//  4. Presente acabado: nenhuma oferta e nenhum cupom no link.
// Nada sai pra rede. Rodar na raiz: node testes/cupons-presente.js
const http = require('http'), fs = require('fs'), path = require('path');
const pw = require('playwright');
const RAIZ = path.resolve(__dirname, '..');
const TIPOS = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.json': 'application/json', '.png': 'image/png', '.wasm': 'application/wasm' };
let falhas = 0;
const ok = (c, m, x) => { console.log((c ? 'OK     ' : 'FALHA  ') + m + (x !== undefined && !c ? ' ' + JSON.stringify(x) : '')); if (!c) falhas++; };
(async () => {
  const srv = http.createServer((q, r) => {
    const p = decodeURIComponent(new URL(q.url, 'http://x').pathname), a = path.join(RAIZ, p === '/' ? 'index.html' : p);
    if (!a.startsWith(RAIZ) || !fs.existsSync(a) || fs.statSync(a).isDirectory()) { r.writeHead(404); r.end(); return; }
    r.writeHead(200, { 'Content-Type': TIPOS[path.extname(a)] || 'application/octet-stream' }); fs.createReadStream(a).pipe(r);
  });
  await new Promise(r => srv.listen(0, '127.0.0.1', r));
  const base = 'http://127.0.0.1:' + srv.address().port;
  for (const motor of ['chromium', 'webkit']) {
    const browser = await pw[motor].launch();
    for (const [locale, w, h] of [['pt-BR', 1280, 800], ['en-US', 375, 740]]) {
      console.log('\n── ' + motor + ' · ' + locale + ' · ' + w + ' ──');
      const pt = locale === 'pt-BR', ctx = await browser.newContext({ viewport: { width: w, height: h }, locale, serviceWorkers: 'block' });
      const page = await ctx.newPage(), erros = [];
      page.on('pageerror', e => erros.push(e.message));
      await page.addInitScript(() => localStorage.setItem('vox_mic_granted', '1'));
      await page.route(u => !u.href.startsWith(base), r => r.request().url().includes('/v1/cortesia/estado')
        ? r.fulfill({ headers: { 'access-control-allow-origin': '*' }, json: { ok: true, disponivel: true, restantes: 5, lentes_restantes: 5, max_segundos: 120, motivo: '', pro_dias: 14 } })
        : r.fulfill({ status: 404, body: '' }));
      await page.goto(base + '/'); await page.waitForTimeout(2500);
      const oferta = pt ? /25% no 1º ano do anual, ou o mensal a US\$ 5/ : /25% off the first year.*US\$ 5/;
      const bv = await page.evaluate(async () => {
        document.getElementById('galaxia').classList.add('on'); localStorage.removeItem('vox_presente_bv');
        await _presenteBoasVindas(); return document.getElementById('cortesiaOverlay').textContent;
      });
      ok(oferta.test(bv), 'boas-vindas mostram a oferta', bv);
      const lem = await page.evaluate(() => {
        const a = Date.now(); localStorage.setItem('vox_presente_pro', JSON.stringify({ ini: new Date(a - 4 * 864e5).toISOString(), fim: new Date(a + 10 * 864e5 - 1000).toISOString(), dias: 14 }));
        _presenteModal('lembrete');
        const ov = document.getElementById('cortesiaOverlay'), b = ov.querySelector('a.ob-btn'), g = ov.querySelector('.ob-btn-ghost'), o = ov.querySelector('.pro-oferta');
        const r = e => { const x = e.getBoundingClientRect(); return { t: x.top, b: x.bottom, w: x.width }; };
        return { txt: ov.textContent, href: b.href, b: r(b), g: r(g), o: r(o), deco: getComputedStyle(b).textDecorationLine };
      });
      ok(oferta.test(lem.txt), 'lembrete mostra a oferta', lem.txt);
      ok(/billing_cycle=annual&coupon=GIFT25$/.test(lem.href), 'lembrete leva ao anual com GIFT25', lem.href);
      ok(Math.abs(lem.b.w - lem.g.w) < 2 && lem.b.t - lem.o.b >= 4 && lem.g.t - lem.b.b >= 4 && lem.deco === 'none', 'botão de assinar inteiro, sem encostar nos vizinhos', lem);
      if (process.env.FOTOS) await page.screenshot({ path: path.join(process.env.FOTOS, `lembrete-${motor}-${w}.png`) });
      const pl = await page.evaluate(() => {
        _cortesiaFechar(); abrirVoxPro(); const o = document.getElementById('pro2Ov'), s = {};
        for (const v of ['monthly', 'annual', 'lifetime']) { o.querySelector(`input[value=${v}]`).click(); s[v] = document.getElementById('pro2Sim').href; }
        const r = { s, txt: o.textContent }; _p2Fechar(); return r;
      });
      ok(oferta.test(pl.txt) && /44[.,]25/.test(pl.txt), 'tela de planos mostra a oferta e o preço', pl.txt.slice(-400));
      ok(/billing_cycle=annual&coupon=GIFT25$/.test(pl.s.annual) && /billing_cycle=monthly&coupon=GIFT5$/.test(pl.s.monthly) && !/coupon/.test(pl.s.lifetime), 'cada plano com o cupom certo', pl.s);
      const fim = await page.evaluate(() => {
        const a = Date.now(); localStorage.setItem('vox_presente_pro', JSON.stringify({ ini: new Date(a - 15 * 864e5).toISOString(), fim: new Date(a - 864e5).toISOString(), dias: 14 }));
        _presenteModal('acabou'); const o = document.getElementById('pro2Ov'); return { oferta: !!o.querySelector('.pro-oferta'), href: document.getElementById('pro2Sim').href };
      });
      ok(!fim.oferta && !/coupon/.test(fim.href), 'presente acabado: sem oferta e sem cupom', fim);
      ok(!erros.length, 'sem erros na página', erros.slice(0, 3));
      await ctx.close();
    }
    await browser.close();
  }
  srv.close(); console.log(falhas ? `\n${falhas} falha(s)` : '\nTudo certo'); process.exit(falhas ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
