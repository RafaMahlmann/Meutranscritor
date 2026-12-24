// Manual-revista dentro do app, em português e inglês, no Chromium e no WebKit (motor do Safari/iPhone).
//   node testes/manual-revista.js [chromium|webkit]   (sem argumento: os dois)
// A IA é de mentira aqui (resposta fixa): o teste é da tela, não gasta chave de ninguém.
const http = require('http'), fs = require('fs'), path = require('path');
const pw = require('playwright');
const RAIZ = path.join(__dirname, '..'), FOTOS = process.env.FOTOS || 'fotos-leigo';
const TIPO = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.webp': 'image/webp', '.png': 'image/png', '.woff2': 'font/woff2', '.pdf': 'application/pdf', '.json': 'application/json', '.wasm': 'application/wasm' };
const srv = http.createServer((q, r) => {
  const f = path.join(RAIZ, decodeURIComponent(q.url.split('?')[0]).replace(/\/$/, '/index.html'));
  if (!f.startsWith(RAIZ) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); return r.end(); }
  r.writeHead(200, { 'Content-Type': TIPO[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r);
});
let ruim = 0;
async function roda(motor, tela, base) {
  const nome = motor + '/' + tela, T = (m, ok) => { if (!ok) ruim++; console.log(ok ? 'OK    ' : 'FALHOU', nome, m); };
  const b = await pw[motor].launch();
  try {
    const ap = tela === 'celular' ? pw.devices[motor === 'webkit' ? 'iPhone 13' : 'Pixel 7'] : { viewport: { width: 1280, height: 800 } };
    const c = await b.newContext({ ...ap, locale: 'en-US', serviceWorkers: 'block' }), p = await c.newPage(), er = [];
    p.setDefaultTimeout(12000);
    p.on('pageerror', e => er.push(e.message));
    p.on('response', r => { if (r.status() >= 400 && /manual/.test(r.url())) er.push(r.status() + ' ' + r.url()); });
    await c.addInitScript(() => { if (!localStorage.getItem('vox_lang')) localStorage.setItem('vox_lang', 'en'); });
    let pedidos = 0;
    await p.route('https://api.groq.com/**', r => { pedidos++; return r.fulfill({ status: 200, contentType: 'application/json', headers: { 'access-control-allow-origin': '*' }, body: JSON.stringify({ choices: [{ message: { content: 'Open Folders and tap Trash.\n\nPÁGINAS: [pastas]' }, finish_reason: 'stop' }] }) }); });
    await p.goto(base + '/index.html'); await p.waitForFunction(() => typeof abrirManual === 'function'); await p.waitForTimeout(2000);
    await p.evaluate(() => { abrirManual(); }); await p.waitForSelector('#manualCorpo .rv-doca'); await p.waitForTimeout(1500);
    T('abre em inglês', /It writes/.test(await p.locator('.rv-capa-man').innerText()));
    T('letra própria carrega', await p.evaluate(() => [...document.fonts].some(f => /Literata/.test(f.family) && f.status === 'loaded')));
    T('não rola de lado', await p.evaluate(() => manualOv.scrollWidth <= manualOv.clientWidth));
    await p.screenshot({ path: `${FOTOS}/manual-${motor}-${tela}-1.png` });
    await p.click('.rv-doca [data-rv=ind]');
    T('índice tem 17 páginas', await p.locator('.rv-ind-g a').count() === 17);
    await p.waitForTimeout(700); await p.screenshot({ path: `${FOTOS}/manual-${motor}-${tela}-2.png` });
    await p.click('.rv-ind-g a[href="#mv-vistas"]'); await p.waitForTimeout(1500);
    T('índice leva à página', await p.evaluate(() => { const t = document.querySelector('#mv-vistas').getBoundingClientRect().top; return t > 20 && t < 130; }));
    await p.screenshot({ path: `${FOTOS}/manual-${motor}-${tela}-3.png` });
    for (const v of ['mapa', 'orbita', 'cal']) { await p.locator(`.rv-faixas [data-v=${v}]`).click(); T('faixa ' + v, await p.locator(`.rv-telas .rv-on[data-v=${v}] img`).evaluate(i => i.offsetWidth > 100)); }
    await p.locator('.rv-rec-c button').nth(1).click(); await p.waitForTimeout(900);
    T('número acende o trecho', /Caio will call/.test(await p.locator('.rv-acha').innerText()));
    await p.locator('.rv-pano-c').click({ position: { x: 60, y: 60 } }); T('carimbo', await p.locator('.rv-carimbo').count() === 1);
    await p.locator('.rv-virapro').click(); await p.waitForTimeout(1200);
    T('números viram Pro', (await p.locator('.rv-jn').allInnerTexts()).join() === '∞,∞,∞,6,∞,∞,∞,∞');
    await p.screenshot({ path: `${FOTOS}/manual-${motor}-${tela}-4.png` });
    await p.evaluate(() => { cfg.apiKeyGroq = 'gsk_teste'; });
    const perg = async q => { await p.click('.rv-doca [data-rv=busca]'); await p.fill('.rv-cx input', q); await p.keyboard.press('Enter'); await p.waitForSelector('.rv-resp small'); };
    await perg('Can I secretly record a conversation?'); T('gravar escondido não vai à IA', pedidos === 0);
    await p.keyboard.press('Escape'); await p.waitForTimeout(400);
    await perg('I deleted a note by accident'); T('pergunta vai à IA e a resposta aparece', pedidos > 0 && /tap Trash/.test(await p.locator('.rv-resp').innerText()));
    await p.screenshot({ path: `${FOTOS}/manual-${motor}-${tela}-5.png` });
    await p.locator('.rv-resp .rv-resp-p a').first().click(); await p.waitForTimeout(1500);
    T('o link da resposta leva à página', await p.evaluate(() => !document.querySelector('dialog[open]')));
    await p.keyboard.press('Escape'); await p.waitForTimeout(400); T('Esc fecha o manual', await p.evaluate(() => manualOv.hidden));
    await p.evaluate(() => { currentLang = 'pt'; abrirManual(); }); await p.waitForTimeout(2500);
    T('troca para português', /Ele escreve/.test(await p.locator('.rv-capa-man').innerText()));
    await p.click('.rv-doca [data-rv=busca]'); await p.fill('.rv-cx input', 'lixeira'); await p.waitForTimeout(500);
    T('busca em português', /Apaguei uma nota/.test(await p.locator('.rv-r-l').innerText()));
    T('PDF em português', (await p.locator('.rv-pdfs a').first().getAttribute('href')).endsWith('celular.pdf'));
    T('sem erros ' + er.slice(0, 3).join(' | '), !er.length);
  } catch (e) { T('travou: ' + e.message.slice(0, 300), false); }
  await b.close();
}
srv.listen(0, async () => {
  fs.mkdirSync(FOTOS, { recursive: true });
  const base = 'http://localhost:' + srv.address().port, so = process.argv[2];
  for (const m of so ? [so] : ['chromium', 'webkit']) await Promise.all(['celular', 'computador'].map(t => roda(m, t, base)));
  console.log(ruim ? ruim + ' problema(s).' : 'Tudo verde.'); process.exit(ruim ? 1 : 0);
});
