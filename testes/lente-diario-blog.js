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

  // ── ajudantes da lente ──
  // Plano 44: Todos fica parado no começo; os tipos correm numa faixa; cada trecho de ligados tem uma gota.
  // n = "Diário,Blog,Todos" (contas em notas); indOk = cada pílula ligada coberta por uma gota (ou Todos pintado).
  const lente = sel => pg.evaluate(sel => {
    const r = document.querySelector(sel + ' .lz-trilho'); if (!r) return null;
    const on = [...r.querySelectorAll('button[data-v][aria-pressed="true"]')];
    const conta = {}; r.querySelectorAll('button[data-v]').forEach(b => { conta[b.dataset.v] = b.querySelector('b')?.textContent; });
    const gotas = [...r.querySelectorAll('.lz-gota')].map(g => g.getBoundingClientRect());
    const todosOn = on.some(b => b.dataset.v === 'todos');
    const indOk = todosOn ? getComputedStyle(r.querySelector('.lz-todos')).backgroundColor !== 'rgba(0, 0, 0, 0)' && gotas.length === 0
      : on.every(b => { const q = b.getBoundingClientRect(); return gotas.some(g => g.left <= q.left + 2 && g.right >= q.right - 2); });
    const box = r.closest('.lz-dio,.lz-blog,.lz-mapa');
    return { vis: !!box && !box.hidden, on: on.map(b => b.dataset.v).filter(v => v !== 'todos').concat(todosOn ? ['todos'] : []), fixo: [...r.querySelectorAll('.lz-fixo')].map(b => b.dataset.v), n: [conta.diario, conta.blog, conta.todos], conta,
      frase: box && box.querySelector('.lz-p')?.textContent, indOk, cabe: r.scrollWidth <= r.clientWidth + 1 && document.documentElement.scrollWidth <= innerWidth + 1 };
  }, sel);
  const um = async (sel, v) => { await pg.locator(sel + ' .lz-trilho button[data-v="' + v + '"]').click(); await espera(700); };
  const dois = async (sel, v) => { await pg.locator(sel + ' .lz-trilho button[data-v="' + v + '"]').dblclick(); await espera(700); };
  const DIO4 = ['Acordei com chuva', 'Segunda pesada', 'Dia leve', 'Jantar em família'];

  // ── menu ──
  await abreMenu();
  ok('menu: Diário conta só o diário', /4 dias · só o diário/.test(await tile('Diário') || ''), await tile('Diário'));
  ok('menu: Blog conta só o blog', /3 posts · só o blog/.test(await tile('Blog') || ''), await tile('Blog'));

  // ── Diário ──
  await tocaTile('Diário');
  let d = await dio(), L = await lente('#lzDio');
  ok('Diário abre em "Diário" (Todos · Diário · Blog…, contas em notas)', L && L.vis && L.on.join() === 'diario' && L.n.join(',') === '4,3,9', L);
  ok('mostra só as 4 notas do diário, sem selo', d.vis.length === 4 && d.vis.every(n => DIO4.includes(n)) && d.selos.length === 0, d);
  ok('"dias falados" acompanha (4)', d.dias === '4', d.dias);
  ok('dica de dois toques à vista', /duas vezes/.test(L.frase), L.frase);
  ok('cabe no celular e a bolinha está no lugar', L.cabe && L.indOk, L);
  await foto('diario-so');
  await um('#lzDio', 'blog'); d = await dio(); L = await lente('#lzDio');
  ok('um toque em Blog: só as do Blog', L.on.join() === 'blog' && d.vis.length === 3 && d.selos.every(s => s === 'Blog'), d);
  await dois('#lzDio', 'diario'); d = await dio(); L = await lente('#lzDio');
  ok('dois toques em Diário: fica fixo (cadeado)', L.fixo.join() === 'diario' && L.on.join() === 'diario' && d.vis.length === 4, L);
  await um('#lzDio', 'blog'); d = await dio(); L = await lente('#lzDio');
  ok('com Diário fixo, tocar em Blog soma: Diário + Blog', L.on.join() === 'diario,blog' && d.vis.length === 7 && L.indOk && /fixo \+ Blog/.test(L.frase), { L, vis: d.vis.length });
  await foto('diario-fixo-mais-blog');
  await um('#lzDio', 'blog'); L = await lente('#lzDio');
  ok('tocar de novo em Blog tira o Blog, o Diário continua fixo', L.on.join() === 'diario' && L.fixo.join() === 'diario', L);
  await um('#lzDio', 'todos'); d = await dio(); L = await lente('#lzDio');
  ok('Todos mostra todas e solta o cadeado', L.on.join() === 'todos' && L.fixo.length === 0 && d.vis.length >= 9 && d.selos.includes('Mural'), { L, vis: d.vis.length });
  await pg.reload({ waitUntil: 'domcontentloaded' }); await espera(3500); await pronto();
  L = await lente('#lzDio');
  ok('o Diário lembra a escolha depois de recarregar', L && L.on.join() === 'todos', L);
  await um('#lzDio', 'diario'); d = await dio();
  ok('um toque em Diário volta só para o diário', d.vis.length === 4, d.vis);
  await pg.evaluate(() => addCard('Fim de tarde na varanda.', '', 0, 'texto', '', true, null, null, [], 'Fim de tarde', 'livre'));
  await espera(900);
  const nova = await pg.evaluate(() => { const c = [...document.querySelectorAll('#cardsList .card')].find(x => x.dataset.sessionName === 'Fim de tarde'); return { nasceu: c && c.dataset.nasceu, vis: c && c.offsetWidth > 0, selo: !!(c && c.querySelector('.lz-selo.lz-novo')), aviso: document.getElementById('lzVivo')?.textContent }; });
  ok('nota gravada no Diário nasce marcada, aparece e acende o selo', nova.nasceu === 'diario' && nova.vis && nova.selo && nova.aviso === 'Guardada no seu Diário', nova);
  await foto('diario-gravou');

  // ── Blog ──
  await abreMenu(); await tocaTile('Blog');
  let g = await blog(); L = await lente('#bgLente');
  ok('Blog abre em "Blog" com 3 posts', g.mostra && L.on.join() === 'blog' && g.vis.length === 3, { g, L });
  ok('contas: Diário 5 · Blog 3 · Todos 11', L.n.join(',') === '5,3,11', L.n);
  await foto('blog-so');
  await um('#bgLente', 'diario'); g = await blog();
  ok('um toque em Diário: só as do Diário, com selo', g.vis.length === 5 && g.selos.every(s => s === 'Diário'), g);
  await dois('#bgLente', 'blog'); await um('#bgLente', 'diario'); g = await blog(); L = await lente('#bgLente');
  ok('Blog fixo + Diário', L.fixo.join() === 'blog' && L.on.join() === 'diario,blog' && g.vis.length === 8 && L.indOk, { L, n: g.vis.length });
  await um('#bgLente', 'todos'); g = await blog();
  ok('Todos no Blog: as 11', g.vis.length === 11, g.vis.length);
  await foto('blog-todos');
  ok('o trilho do Blog cabe sem cortar', (await lente('#bgLente')).cabe);
  await pg.evaluate(() => addCard('Post novo falado no blog.', '', 0, 'texto', '', true, null, null, [], 'Post novo', 'livre'));
  await espera(900);
  ok('nota gravada com o Blog aberto nasce do blog', await pg.evaluate(() => [...document.querySelectorAll('#cardsList .card')].find(x => x.dataset.sessionName === 'Post novo')?.dataset.nasceu === 'blog'));
  await pg.evaluate(() => fecharBlog()); await espera(600);
  await abreMenu(); await tocaTile('Blog');
  g = await blog(); L = await lente('#bgLente');
  ok('ao reabrir, o Blog volta para "Blog" sem cadeado', L.on.join() === 'blog' && L.fixo.length === 0 && g.vis.length === 4, { L, n: g.vis.length });
  await pg.evaluate(() => fecharBlog()); await espera(400);

  // ── Calendário, Órbita e Mapa: a mesma regra, uma escolha só ──
  const calNotas = () => pg.evaluate(() => [...new Set([...document.querySelectorAll('#calGrade [data-cid]')].map(e => document.getElementById(e.dataset.cid)?.dataset.sessionName))].filter(Boolean));
  await abreMenu(); await tocaTile('Calendário');
  L = await lente('#calOverlay');
  ok('Calendário: "Mostrar" começa em Todos (Diário 5 · Blog 4 · Todos 12)', L && L.vis && L.on.join() === 'todos' && L.n.join(',') === '5,4,12', L);
  ok('a barra cabe no celular', L.cabe, L);
  ok('nota do diário e do blog ganham marquinha', await pg.evaluate(() => { const e = [...document.querySelectorAll('#calGrade [data-cid]')]; return e.some(x => x.dataset.nz === 'diario') && e.some(x => x.dataset.nz === 'blog'); }));
  await foto('cal-todos');
  await um('#calOverlay', 'diario'); let cn = await calNotas();
  ok('Calendário: um toque em Diário, só o diário', cn.length === 5 && cn.every(n => DIO4.concat('Fim de tarde').includes(n)), cn);
  await um('#calOverlay', 'blog'); cn = await calNotas();
  ok('um toque em Blog troca para só o Blog', cn.length === 4, cn);
  await dois('#calOverlay', 'blog'); await um('#calOverlay', 'diario'); cn = await calNotas(); L = await lente('#calOverlay');
  ok('Blog fixo + Diário no Calendário', L.on.join() === 'diario,blog' && cn.length === 9, { L, cn: cn.length });
  await foto('cal-fixo');
  await pg.evaluate(() => fecharCalendario()); await espera(500);
  await abreMenu(); await tocaTile('Órbita');
  L = await lente('#orbOverlay');
  ok('Órbita abre com a mesma escolha', L && L.on.join() === 'diario,blog' && L.fixo.join() === 'blog' && await pg.evaluate(() => _orbCardsTodos().length) === 9, L);
  await pg.evaluate(() => fecharOrbital()); await espera(500);
  await abreMenu(); await tocaTile('Mapa');
  await um('#fcOverlay', 'todos'); L = await lente('#fcOverlay');
  ok('Mapa: Todos mostra todas e solta o cadeado', L.on.join() === 'todos' && L.fixo.length === 0 && await pg.evaluate(() => _fcCardsDaPasta(null).length) >= 12, L);
  await foto('mapa');
  await pg.evaluate(() => fecharFluxograma()); await espera(400);

  // ── Fase 1 da barra "Mostrar" (plano 44): os tipos no núcleo, sem mudar o visual ──
  const f1 = await pg.evaluate(() => {
    const por = n => [...document.querySelectorAll('#cardsList > .card')].find(c => c.dataset.sessionName === n);
    const reu = por('Reunião do trimestre'), post = por('Guia: diário falado'), dia = por('Dia leve');
    const guarda = { reu: reu.dataset.mode, post: post.dataset.mode, pin: dia.dataset.pinned, lente: localStorage.getItem('vox_lente_mapa'), painel: localStorage.getItem('vox_painel') };
    reu.dataset.mode = 'reuniao'; post.dataset.mode = 'reuniao'; dia.dataset.pinned = 'true';
    const com = st => { localStorage.setItem('vox_lente_mapa', JSON.stringify(st)); _lzMemoLimpa(); const e = _lzEst('mapa'); return { s: e.s, f: e.f, todos: e.todos, n: _lzMapa(_flCardsVivos()).length, frase: _lzFrase(e, 'mapa'), resumo: _lzResumo(e) }; };
    const r = {};
    r.tipos = Object.keys(LZ_TIPOS).length;
    r.casa = _lzEst('mapa').q.geral;
    r.reuniao = com({ s: ['reuniao'], f: '' });
    r.uniao = com({ s: ['blog', 'reuniao'], f: 'blog' });
    r.fixada = com({ s: ['fixada'], f: '' });
    r.velho = com({ s: ['diario', 'nada'], f: 'nada' });
    com({ s: ['diario'], f: 'diario' }); _lzToca('mapa', 'reuniao'); _lzMemoLimpa(); r.tocaSoma = _lzEst('mapa').s.slice();
    _lzToqueEm = {}; _lzToca('mapa', 'reuniao'); _lzMemoLimpa(); r.tocaTira = _lzEst('mapa').s.slice();
    r.bgSemFoto = !_lzChaves('bg').includes('foto') && _lzChaves('mapa').includes('foto');
    localStorage.removeItem('vox_painel'); r.semOficio = !_lzChaves('mapa').includes('consulta');
    localStorage.setItem('vox_painel', JSON.stringify({ oficio: 'saude' })); r.comOficio = _lzChaves('mapa').includes('consulta');
    r.barra = [...document.querySelectorAll('.lz-trilho')].map(t => [...t.querySelectorAll('button')].map(b => b.dataset.v).join()).filter((v, i, a) => a.indexOf(v) === i);
    r.selo = _lzSeloHtml('geral').includes('Mural');
    reu.dataset.mode = guarda.reu || 'livre'; post.dataset.mode = guarda.post || 'livre'; if (guarda.pin) dia.dataset.pinned = guarda.pin; else delete dia.dataset.pinned;
    if (guarda.lente) localStorage.setItem('vox_lente_mapa', guarda.lente); else localStorage.removeItem('vox_lente_mapa');
    if (guarda.painel) localStorage.setItem('vox_painel', guarda.painel); else localStorage.removeItem('vox_painel');
    _lzMemoLimpa();
    return r;
  });
  ok('fase 1: catálogo com os 14 tipos', f1.tipos === 14, f1.tipos);
  ok('fase 1: só Reunião mostra as 2 reuniões (Mural e Blog)', f1.reuniao.n === 2 && f1.reuniao.resumo === 'só reunião', f1.reuniao);
  ok('fase 1: Blog fixo + Reunião soma sem contar duas vezes (4 + 1)', f1.uniao.n === 5 && f1.uniao.frase === 'Blog fixo + Reunião: 5 notas.', f1.uniao);
  ok('fase 1: Fixadas lê o alfinete da nota', f1.fixada.n === 1, f1.fixada);
  ok('fase 1: guardado de antes com chave estranha não quebra', f1.velho.s.join() === 'diario' && f1.velho.f === '', f1.velho);
  ok('fase 1: com fixo, tocar liga e desliga da lista', f1.tocaSoma.join() === 'diario,reuniao' && f1.tocaTira.join() === 'diario', [f1.tocaSoma, f1.tocaTira]);
  ok('fase 1: Com foto não vale no Blog; Consulta só com ofício', f1.bgSemFoto && f1.semOficio && f1.comOficio, f1);
  ok('plano 44: a barra é Todos · Diário · Blog · Comuns · Reunião · Entrevista · +, e o selo diz Mural', f1.barra.length === 1 && f1.barra[0] === 'todos,diario,blog,geral,reuniao,entrevista,' && f1.selo, f1.barra);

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
