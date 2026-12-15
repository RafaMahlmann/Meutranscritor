// Lente de modos (15/12/2026): a nota guarda onde nasceu, e o Diário e o Blog
// mostram o que é deles ("Mostrar · Só o Diário · + Blog · + Mural").
// Rodar na raiz do Meutranscritor:  node testes/lente-diario-blog.js
// MOTORES=webkit,chromium (padrão os dois). CHROMIUM_EXE aponta um Chrome se o
// headless do Playwright não estiver instalado. FOTOS=pasta guarda prints.
const http = require('http'), fs = require('fs'), path = require('path');
let pw; try { pw = require('playwright'); } catch (e) { pw = require('playwright-core'); }
const RAIZ = path.resolve(__dirname, '..');
const MOTORES = (process.env.MOTORES || 'webkit,chromium').split(',');
const FOTOS = process.env.FOTOS || '';
const TIPOS = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.json': 'application/json', '.css': 'text/css', '.png': 'image/png', '.svg': 'image/svg+xml', '.wasm': 'application/wasm', '.woff2': 'font/woff2' };
// [texto, título, dias atrás, hora, onde nasceu]
const NOTAS = [
  ['Acordei com chuva batendo na janela e fiquei um tempão só ouvindo.', 'Acordei com chuva', 0, '07:40', 'diario'],
  ['Três coisas que aprendi em trinta dias mexendo com argila.', 'O que aprendi com argila', 0, '10:15', 'blog'],
  ['Comprar argila, esmalte transparente e lixa 400.', 'Lista do ateliê', 0, '12:05', ''],
  ['Segunda pesada, mas passou depois do almoço com a Bia.', 'Segunda pesada', 1, '21:30', 'diario'],
  ['Por que voltei a anotar falando.', 'Por que voltei a anotar falando', 1, '16:00', 'blog'],
  ['Reunião do trimestre: fechar orçamento até sexta.', 'Reunião do trimestre', 2, '09:00', ''],
  ['Dia leve. Caminhei na praia.', 'Dia leve', 3, '20:10', 'diario'],
  ['Guia rápido para começar um diário falado.', 'Guia: diário falado', 4, '11:20', 'blog'],
  ['Jantar com a família. Rimos muito.', 'Jantar em família', 5, '22:00', 'diario']
];

function servidor() {
  return new Promise(res => {
    const s = http.createServer((req, resp) => {
      const p = decodeURIComponent(new URL(req.url, 'http://x').pathname);
      const arq = path.join(RAIZ, p === '/' ? 'index.html' : p);
      if (!arq.startsWith(RAIZ) || !fs.existsSync(arq) || fs.statSync(arq).isDirectory()) { resp.writeHead(404); resp.end(); return; }
      resp.writeHead(200, { 'Content-Type': TIPOS[path.extname(arq)] || 'application/octet-stream' });
      fs.createReadStream(arq).pipe(resp);
    });
    s.listen(0, '127.0.0.1', () => res(s));
  });
}

let falhas = 0;
const ok = (nome, cond, extra) => { console.log((cond ? '  ok   ' : '  FALHA ') + nome + (extra !== undefined ? '  → ' + JSON.stringify(extra) : '')); if (!cond) falhas++; };

async function rodar(motor, url) {
  console.log('\n== ' + motor + ' ==');
  const opts = motor === 'chromium' && process.env.CHROMIUM_EXE ? { executablePath: process.env.CHROMIUM_EXE } : {};
  const b = await pw[motor].launch(opts);
  const dev = motor === 'webkit' ? pw.devices['iPhone 13'] : pw.devices['Galaxy S8'];
  const ctx = await b.newContext(Object.assign({}, dev, { serviceWorkers: 'block', locale: 'pt-BR' }));
  await ctx.addInitScript(() => { try { if (!localStorage.getItem('vox_cfg')) localStorage.setItem('vox_cfg', JSON.stringify({ provider: 'groqwhisper', apiKeyGroq: 'simulada', aiRenameProvider: 'nao', lang: 'pt' })); } catch (e) {} });
  await ctx.route(u => !/^https?:\/\/127\.0\.0\.1/.test(String(u)), r => r.abort());
  const pg = await ctx.newPage();
  const erros = [];
  pg.on('pageerror', e => erros.push(String(e.message || e)));
  const espera = ms => pg.waitForTimeout(ms);
  const limpa = () => pg.evaluate(() => document.querySelectorAll('#dicaBalao,.dica,.toast,.vx-toast').forEach(t => t.remove()));
  const pronto = async () => {
    for (let i = 0; i < 6; i++) {
      const pular = pg.getByRole('button', { name: 'Pular' });
      if (await pular.count() && await pular.first().isVisible()) { await pular.first().click({ force: true }); await espera(1200); continue; }
      const entrar = pg.locator('button[aria-label^="Entrar em Meu espaço"]').first();
      if (await entrar.count() && await entrar.isVisible()) { await entrar.click({ force: true }); await espera(3000); continue; }
      const gx = await pg.evaluate(() => document.getElementById('galaxia')?.classList.contains('on'));
      if (gx) { await pg.keyboard.press('Escape'); await espera(900); continue; }
      break;
    }
    const agora = pg.getByRole('button', { name: 'Agora não' });
    if (await agora.count() && await agora.first().isVisible()) { await agora.first().click({ force: true }); await espera(600); }
    await limpa(); await espera(1500);
  };
  const foto = async nome => { if (FOTOS) { fs.mkdirSync(FOTOS, { recursive: true }); try { await pg.screenshot({ path: path.join(FOTOS, motor + '-' + nome + '.png'), timeout: 8000 }); } catch (e) { console.log('  (sem foto ' + nome + ')'); } } };
  const abreMenu = async () => { await limpa(); await pg.locator('#tvxPorta').click(); await pg.waitForSelector('button.tvx-it', { timeout: 8000 }).catch(() => {}); await espera(900); };
  const tile = rot => pg.evaluate(r => { const x = [...document.querySelectorAll('button.tvx-it')].find(b => b.textContent.trim().startsWith(r)); return x ? x.textContent.replace(/\s+/g, ' ').trim() : null; }, rot);
  const tocaTile = async rot => { await pg.evaluate(r => { [...document.querySelectorAll('button.tvx-it')].find(b => b.textContent.trim().startsWith(r)).click(); }, rot); await espera(2500); await limpa(); };
  const dio = () => pg.evaluate(() => {
    const vis = [...document.querySelectorAll('#cardsList > .card:not(.proc-card)')].filter(c => c.offsetWidth > 0).map(c => c.dataset.sessionName);
    const on = document.querySelector('#lzDio [aria-checked="true"]');
    return { vis, nivel: on && on.dataset.v, contas: [...document.querySelectorAll('#lzDio [role="radio"] b')].map(b => b.textContent), selos: [...document.querySelectorAll('#cardsList .lz-selo')].map(s => s.textContent), dias: document.querySelector('#dioTopo .dio-cole .dio-odo')?.textContent };
  });
  const blog = () => pg.evaluate(() => {
    const vis = [...document.querySelectorAll('#bgFeed .bg-lp')].filter(e => !e.hidden).map(e => document.getElementById(e.dataset.id)?.dataset.sessionName);
    const on = document.querySelector('#bgLente [aria-checked="true"]'), box = document.getElementById('bgLente');
    return { vis, nivel: on && on.dataset.v, mostra: !!box && !box.hidden, contas: [...document.querySelectorAll('#bgLente [role="radio"] b')].map(b => b.textContent), selos: [...document.querySelectorAll('#bgFeed .lz-selo')].map(s => s.textContent) };
  });

  await pg.goto(url, { waitUntil: 'domcontentloaded' }); await espera(3500); await pronto();
  await pg.evaluate(NOTAS => {
    const hoje = new Date();
    NOTAS.slice().reverse().forEach(([txt, tit, dias, hora, onde]) => {
      const d = new Date(hoje.getFullYear(), hoje.getMonth(), hoje.getDate() - dias, +hora.slice(0, 2), +hora.slice(3));
      const c = addCard(txt, '', 0, 'texto', '', true, null, d.toISOString(), [], tit, 'livre');
      const el = typeof c === 'string' ? document.getElementById(c) : c;
      if (el && el.dataset) { if (onde) el.dataset.nasceu = onde; else delete el.dataset.nasceu; }
    });
    localStorage.setItem('vox_ultima_tela', 'cards');
    try { saveHistory(); } catch (e) {}
  }, NOTAS);
  await espera(2000);
  await pg.reload({ waitUntil: 'domcontentloaded' }); await espera(3500); await pronto();

  const marcas = await pg.evaluate(() => [...document.querySelectorAll('#cardsList .card')].map(c => [c.dataset.sessionName, c.dataset.nasceu || '']));
  ok('a marca de onde nasceu volta depois de recarregar', marcas.filter(m => m[1] === 'diario').length === 4 && marcas.filter(m => m[1] === 'blog').length === 3, marcas);
  ok('nota gravada no Mural nasce sem marca', await pg.evaluate(() => { const id = addCard('teste do mural', '', 0, 'texto', '', true, null, null, [], 'Nota do mural', 'livre'); const el = typeof id === 'string' ? document.getElementById(id) : id; const r = !el.dataset.nasceu; doDelete(el.id); return r; }));
  await espera(1200);

  // ── menu ──
  await abreMenu();
  ok('menu: Diário conta só o diário', /4 dias · só o diário/.test(await tile('Diário') || ''), await tile('Diário'));
  ok('menu: Blog conta só o blog', /3 posts · só o blog/.test(await tile('Blog') || ''), await tile('Blog'));

  // ── Diário ──
  await tocaTile('Diário');
  let d = await dio();
  ok('Diário abre em "Só o Diário"', d.nivel === 'so', d);
  ok('Diário mostra só as 4 notas do diário', d.vis.length === 4 && d.vis.every(n => ['Acordei com chuva', 'Segunda pesada', 'Dia leve', 'Jantar em família'].includes(n)), d.vis);
  ok('contas dos dias: 4 · 5 · 6', d.contas.join(',') === '4,5,6', d.contas);
  ok('"dias falados" acompanha (4)', d.dias === '4', d.dias);
  ok('sem selo quando é só o diário', d.selos.length === 0, d.selos);
  await foto('diario-so');
  await pg.locator('#lzDio [data-v="blog"]').click(); await espera(700);
  d = await dio();
  ok('+ Blog traz as 3 do blog, com selo', d.vis.length === 7 && d.selos.filter(s => s === 'Blog').length === 3, d);
  await pg.locator('#lzDio [data-v="tudo"]').click(); await espera(700);
  d = await dio();
  ok('+ Mural traz tudo, com selo "Mural"', d.vis.length >= 9 && d.selos.includes('Mural'), d);
  await foto('diario-tudo');
  const ind = await pg.evaluate(() => { const on = document.querySelector('#lzDio [aria-checked="true"]'), i = document.querySelector('#lzDio .lz-ind'); return Math.abs(on.getBoundingClientRect().left - i.getBoundingClientRect().left) < 3 && Math.abs(on.offsetWidth - i.offsetWidth) < 2; });
  ok('a bolinha escura fica embaixo da opção escolhida', ind);
  const larg = await pg.evaluate(() => { const r = document.querySelector('#lzDio .lz-trilho'); return [r.scrollWidth, r.clientWidth, document.documentElement.scrollWidth, innerWidth]; });
  ok('as três opções cabem na tela do celular', larg[0] <= larg[1] + 1 && larg[2] <= larg[3] + 1, larg);
  await pg.reload({ waitUntil: 'domcontentloaded' }); await espera(3500); await pronto();
  d = await dio();
  ok('o Diário lembra a escolha depois de recarregar', d.nivel === 'tudo', d.nivel);
  await pg.locator('#lzDio [data-v="so"]').click(); await espera(700);
  d = await dio();
  ok('voltar para "Só o Diário"', d.nivel === 'so' && d.vis.length === 4, d.vis);
  // gravar no Diário: a marca nasce sozinha, com selo aceso
  await pg.evaluate(() => addCard('Fim de tarde na varanda.', '', 0, 'texto', '', true, null, null, [], 'Fim de tarde', 'livre'));
  await espera(900);
  const nova = await pg.evaluate(() => { const c = [...document.querySelectorAll('#cardsList .card')].find(x => x.dataset.sessionName === 'Fim de tarde'); return { nasceu: c && c.dataset.nasceu, vis: c && c.offsetWidth > 0, selo: !!(c && c.querySelector('.lz-selo.lz-novo')), aviso: document.getElementById('lzVivo')?.textContent }; });
  ok('nota gravada no Diário nasce marcada e aparece', nova.nasceu === 'diario' && nova.vis, nova);
  ok('ela ganha o selo "Diário" aceso e o aviso para leitor de tela', nova.selo && nova.aviso === 'Guardada no seu Diário', nova);
  await foto('diario-gravou');

  // ── Blog ──
  await abreMenu(); await tocaTile('Blog');
  let g = await blog();
  ok('Blog abre em "Só o Blog" com 3 posts', g.mostra && g.nivel === 'so' && g.vis.length === 3, g);
  ok('contas: 3 · 6 · 11', g.contas.join(',') === '3,6,11', g.contas);
  await foto('blog-so');
  await pg.locator('#bgLente [data-v="geral"]').click(); await espera(700);
  g = await blog();
  ok('+ Mural: entram as do Mural, o Diário fica de fora', g.vis.length === 6 && g.selos.every(s => s === 'Mural') && !g.vis.includes('Acordei com chuva'), g);
  await pg.locator('#bgLente [data-v="tudo"]').click(); await espera(700);
  g = await blog();
  ok('+ Diário: tudo, com selo "Diário"', g.vis.length === 11 && g.selos.includes('Diário'), g);
  await foto('blog-tudo');
  const quebra = await pg.evaluate(() => { const r = document.querySelector('#bgLente .bg-trilho'); return [r.scrollWidth, r.clientWidth]; });
  ok('o trilho do Blog cabe sem cortar', quebra[0] <= quebra[1] + 1, quebra);
  await pg.evaluate(() => addCard('Post novo falado no blog.', '', 0, 'texto', '', true, null, null, [], 'Post novo', 'livre'));
  await espera(900);
  ok('nota gravada com o Blog aberto nasce do blog', await pg.evaluate(() => [...document.querySelectorAll('#cardsList .card')].find(x => x.dataset.sessionName === 'Post novo')?.dataset.nasceu === 'blog'));
  await pg.evaluate(() => fecharBlog()); await espera(600);
  await abreMenu(); await tocaTile('Blog');
  g = await blog();
  ok('ao reabrir, o Blog volta para "Só o Blog"', g.nivel === 'so' && g.vis.length === 4, g);
  await pg.evaluate(() => fecharBlog()); await espera(400);

  ok('sem erro na página', erros.length === 0, erros);
  await b.close();
}

(async () => {
  const s = await servidor();
  const url = 'http://127.0.0.1:' + s.address().port + '/';
  for (const m of MOTORES) { try { await rodar(m, url); } catch (e) { falhas++; console.log('  FALHA ' + m + ': ' + e.message); } }
  s.close();
  console.log(falhas ? '\n' + falhas + ' falha(s)' : '\ntudo certo');
  process.exit(falhas ? 1 : 0);
})();
