// Diário: a nota de um dia que já passou se lê como no Blog (letra grande no começo,
// primeira linha em versalete), no modo Diário de QUALQUER mundo, e volta ao normal no Mural.
// Rodar na raiz:  node testes/diario-leitura.js      FOTOS=pasta guarda prints.
// MOTORES=webkit,chromium (padrão os dois).
const http = require('http'), fs = require('fs'), path = require('path');
const pw = require('playwright');
const RAIZ = path.resolve(__dirname, '..'), FOTOS = process.env.FOTOS || '';
const MOTORES = (process.env.MOTORES || 'webkit,chromium').split(',');
const TIPOS = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.json': 'application/json', '.css': 'text/css', '.png': 'image/png', '.svg': 'image/svg+xml', '.wasm': 'application/wasm', '.woff2': 'font/woff2' };
const ONTEM = 'Segunda pesada, mas passou depois do almoço com a Bia. A gente riu tanto que o garçom veio perguntar se estava tudo bem.\n\nNo fim da tarde caminhei até a praia e fiquei olhando o mar sem pressa nenhuma.';
let falhas = 0;
const ok = (n, c, x) => { console.log((c ? '  ok   ' : '  FALHA ') + n + (x !== undefined ? '  → ' + JSON.stringify(x) : '')); if (!c) falhas++; };
const srv = http.createServer((q, r) => {
  const p = decodeURIComponent(new URL(q.url, 'http://x').pathname), a = path.join(RAIZ, p === '/' ? 'index.html' : p);
  if (!a.startsWith(RAIZ) || !fs.existsSync(a) || fs.statSync(a).isDirectory()) { r.writeHead(404); return r.end(); }
  r.writeHead(200, { 'Content-Type': TIPOS[path.extname(a)] || 'application/octet-stream' }); fs.createReadStream(a).pipe(r);
});
async function rodar(motor, tela, tipo) {
  const nome = [motor, tela, tipo || 'mundo comum'].join(' · ');
  const b = await pw[motor].launch();
  const dev = tela === 'celular' ? pw.devices[motor === 'webkit' ? 'iPhone 13' : 'Galaxy S8'] : { viewport: { width: 1280, height: 860 }, deviceScaleFactor: 2 };
  const ctx = await b.newContext({ ...dev, serviceWorkers: 'block', locale: 'pt-BR' });
  await ctx.addInitScript(() => { if (!localStorage.getItem('vox_cfg')) localStorage.setItem('vox_cfg', JSON.stringify({ provider: 'groqwhisper', apiKeyGroq: 'simulada', aiRenameProvider: 'nao', lang: 'pt' })); });
  await ctx.route(u => !/^https?:\/\/127\.0\.0\.1/.test(String(u)), r => r.abort());
  const pg = await ctx.newPage(), erros = []; pg.on('pageerror', e => erros.push(e.message));
  await pg.goto('http://127.0.0.1:' + srv.address().port + '/index.html'); await pg.waitForTimeout(3500);
  for (let i = 0; i < 5; i++) {
    const pular = pg.getByRole('button', { name: 'Pular' }).first(), entrar = pg.locator('button[aria-label^="Entrar em Meu espaço"]').first();
    if (await pular.isVisible().catch(() => false)) await pular.click({ force: true });
    else if (await entrar.isVisible().catch(() => false)) await entrar.click({ force: true });
    else break;
    await pg.waitForTimeout(1800);
  }
  await pg.evaluate(async ([txt, tipo]) => {
    if (tipo) _dioEh = true; // finge o mundo nascido do planeta Diário
    const h = new Date(), d = n => new Date(h.getFullYear(), h.getMonth(), h.getDate() - n, 9, 30).toISOString();
    const poe = (x, tit, n) => { const r = addCard(x, '', 0, 'texto', '', true, null, d(n), [], tit, 'livre'); const el = typeof r === 'string' ? document.getElementById(r) : r; el.dataset.nasceu = 'diario'; return el.id; };
    window.__o = poe(txt, 'Segunda pesada', 1); window.__h = poe('Hoje ainda estou escrevendo.', 'Hoje', 0);
    setViewMode('diario');
  }, [ONTEM, tipo]);
  await pg.waitForTimeout(3000);
  const est = () => pg.evaluate(() => {
    const c = document.getElementById(__o), h = document.getElementById(__h), p = c.querySelector('.md-preview > p');
    const L = p && getComputedStyle(p, '::first-letter'), P = p && getComputedStyle(p);
    return { lendo: c.classList.contains('dio-lendo'), abre: !!p && p.classList.contains('dio-abre'), razao: p ? +(parseFloat(L.fontSize) / parseFloat(P.fontSize)).toFixed(1) : 0, editar: c.querySelectorAll('.dio-editar').length, hojeLendo: h.classList.contains('dio-lendo'), texto: c.querySelector('.cb textarea').value, previa: !!c.dataset.previewOn, cabe: document.documentElement.scrollWidth <= innerWidth + 1 };
  });
  console.log('\n== ' + nome);
  let e = await est();
  ok('nota de ontem: letra grande no começo', e.lendo && e.abre && e.razao > 3, e.razao);
  ok('um "Editar" só', e.editar === 1, e.editar);
  ok('a nota de hoje continua para escrever', !e.hojeLendo);
  ok('o texto guardado não mudou', e.texto === ONTEM);
  ok('cabe na tela', e.cabe);
  if (FOTOS) { fs.mkdirSync(FOTOS, { recursive: true }); await pg.evaluate(() => { document.querySelectorAll('.toast,.dica,#dicaBalao').forEach(x => x.remove()); document.getElementById(__o).scrollIntoView({ block: 'center' }); }); await pg.waitForTimeout(500); await pg.screenshot({ path: path.join(FOTOS, nome.replace(/[ ·]+/g, '-') + '.png') }); }
  await pg.evaluate(() => _dioEditar(__o)); await pg.waitForTimeout(400); e = await est();
  ok('Editar volta para a escrita', !e.lendo && !e.previa);
  if (!tipo) {
    await pg.evaluate(() => { document.activeElement?.blur(); setViewMode('masonry'); }); await pg.waitForTimeout(700); // com o cursor na nota, ela fica em escrita
    await pg.evaluate(() => setViewMode('diario')); await pg.waitForTimeout(1200); e = await est();
    ok('voltar ao Diário mostra a leitura de novo', e.lendo && e.abre && e.editar === 1);
    await pg.evaluate(() => setViewMode('masonry')); await pg.waitForTimeout(900); e = await est();
    ok('no Mural a nota volta ao normal', !e.lendo && !e.previa);
  }
  if (!tipo) {
    await pg.evaluate(() => { setViewMode('diario'); saveHistory(); localStorage.setItem('vox_ultima_tela', 'cards'); }); await pg.waitForTimeout(1500);
    await pg.reload(); await pg.waitForTimeout(5000);
    const n = await pg.evaluate(() => { const c = [...document.querySelectorAll('#cardsList > .card')].find(x => x.dataset.sessionName === 'Segunda pesada'); return c && { abre: !!c.querySelector('.md-preview > p.dio-abre'), editar: c.querySelectorAll('.dio-editar').length }; });
    ok('recarregar a página: a leitura continua', n && n.abre && n.editar === 1, n);
  }
  ok('sem erro na página', erros.length === 0, erros);
  await b.close();
}
srv.listen(0, '127.0.0.1', async () => {
  try { for (const m of MOTORES) await Promise.all([rodar(m, 'celular', ''), rodar(m, 'computador', ''), rodar(m, 'celular', 'diario')]); }
  catch (e) { console.log('FALHA', e); falhas++; }
  srv.close(); console.log(falhas ? falhas + ' falha(s)' : '\ntudo certo'); process.exit(falhas ? 1 : 0);
});
