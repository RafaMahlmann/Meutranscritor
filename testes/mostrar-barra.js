// Plano 44 (16/12/2026), fases 2 a 5 da barra "Mostrar": a barra corre, gotas, +N com fixo,
// arrastar pela alça de 6 pontinhos, Shift + setas, a gaveta "+" e a dica da primeira vez.
// Rodar na raiz do Meutranscritor:  node testes/mostrar-barra.js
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
  ['Pauta da reunião com o time de vendas.', 'Reunião de vendas', 1, '10:00', '', 'reuniao'],
  ['Conversa com a ceramista Lia Moura.', 'Conversa com a ceramista Lia Moura', 2, '15:00', 'blog', 'entrevista'],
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
  await ctx.addInitScript(() => { try { if (!localStorage.getItem('vox_cfg')) localStorage.setItem('vox_cfg', JSON.stringify({ provider: 'groqwhisper', apiKeyGroq: 'simulada', aiRenameProvider: 'nao', lang: 'pt' })); if (!sessionStorage.getItem('dica_ok')) { localStorage.setItem('vox_lente_dica', '1'); sessionStorage.setItem('dica_ok', '1'); } } catch (e) {} });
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
    NOTAS.slice().reverse().forEach(([txt, tit, dias, hora, onde, modo]) => {
      const d = new Date(hoje.getFullYear(), hoje.getMonth(), hoje.getDate() - dias, +hora.slice(0, 2), +hora.slice(3));
      const c = addCard(txt, '', 0, 'texto', '', true, null, d.toISOString(), [], tit, modo || 'livre');
      const el = typeof c === 'string' ? document.getElementById(c) : c;
      if (el && el.dataset) { if (onde) el.dataset.nasceu = onde; else delete el.dataset.nasceu; }
    });
    localStorage.setItem('vox_ultima_tela', 'cards');
    try { saveHistory(); } catch (e) {}
  }, NOTAS);
  await espera(1500);
  await pg.reload({ waitUntil: 'domcontentloaded' }); await espera(3500); await pronto();

  const barra = sel => pg.evaluate(sel => {
    const r = document.querySelector(sel + ' .lz-trilho'); if (!r) return null;
    const c = r.querySelector('.lz-corre'), todos = r.querySelector('.lz-todos');
    const pil = [...r.querySelectorAll('.lz-faixa button[data-v]')].filter(b => !b.hidden);
    return { ordem: pil.map(b => b.dataset.v), on: pil.filter(b => b.getAttribute('aria-pressed') === 'true').map(b => b.dataset.v),
      num: Object.fromEntries(pil.map(b => [b.dataset.v, b.querySelector('b').textContent])), zero: pil.filter(b => b.classList.contains('lz-zero')).map(b => b.dataset.v),
      todosFora: !!todos && !c.contains(todos), corre: c.scrollWidth > c.clientWidth + 1, mr: c.parentElement.classList.contains('lz-d') ? '34px' : '0px', ml: c.parentElement.classList.contains('lz-e') ? '34px' : '0px', mascara: getComputedStyle(c).webkitMaskImage || getComputedStyle(c).maskImage || 'none', sl: Math.round(c.scrollLeft),
      gotas: r.querySelectorAll('.lz-gota').length, ponte: !r.querySelector('.lz-ponte').hidden, mais: r.querySelector('.lz-mais')?.textContent.trim(),
      alcaToque: getComputedStyle(r.querySelector('.lz-alca')).touchAction, frase: r.parentElement.querySelector('.lz-p')?.textContent };
  }, sel);
  const nome = (sel, v) => v === 'todos' ? sel + ' .lz-todos' : sel + ' .lz-trilho button[data-v="' + v + '"] .lz-nome';
  const um = async (sel, v) => { await pg.locator(nome(sel, v)).click(); await espera(600); };
  const dois = async (sel, v) => { await pg.locator(nome(sel, v)).dblclick(); await espera(700); };
  // Arrasta pela alça até a borda esquerda e segura: a barra corre sozinha até o começo.
  const arrastaPraFrente = async (sel, v) => {
    await pg.locator(sel + ' button[data-v="' + v + '"]').scrollIntoViewIfNeeded();
    const a = await pg.locator(sel + ' button[data-v="' + v + '"] .lz-alca').boundingBox();
    const c = await pg.locator(sel + ' .lz-corre').boundingBox();
    const x0 = a.x + a.width / 2, y0 = a.y + a.height / 2, x1 = c.x + 8;
    await pg.mouse.move(x0, y0); await pg.mouse.down(); await espera(60);
    for (let i = 1; i <= 12; i++) { await pg.mouse.move(x0 + (x1 - x0) * i / 12, y0); await espera(30); }
    const sl0 = await pg.evaluate(s => Math.round(document.querySelector(s + ' .lz-corre').scrollLeft), sel);
    await espera(1400); const sl1 = await pg.evaluate(s => Math.round(document.querySelector(s + ' .lz-corre').scrollLeft), sel);
    await pg.mouse.move(x1 - 2, y0); await espera(200); await pg.mouse.up(); await espera(700);
    return { rolagemAntes: sl0, rolagemNaBorda: sl1 };
  };

  // ── Fase 2: a barra que corre ──
  await abreMenu(); await tocaTile('Diário');
  let B = await barra('#lzDio');
  ok('Todos fica parado, fora da parte que corre', B && B.todosFora, B);
  ok('os tipos de fábrica na barra: Diário · Blog · Comuns · Reunião · Entrevista', B.ordem.join() === 'diario,blog,geral,reuniao,entrevista', B.ordem);
  ok('no celular a barra corre, com a borda da direita esmaecida ("tem mais")', B.corre && B.mr === '34px' && B.ml === '0px', B);
  ok('conta em notas também no Diário', B.num.diario === '4' && B.num.reuniao === '1' && B.num.blog === '4', B.num);
  ok('a alça segura o dedo; o resto deixa a barra correr', B.alcaToque === 'none', B.alcaToque);
  ok('o "+" no fim diz quantos tipos estão guardados', B.mais === '+8', B.mais);
  // O WebKit sem tela (CI) não avisa a rolagem feita por código; o teste dá o aviso que o celular daria.
  await pg.evaluate(() => { const c = document.querySelector('#lzDio .lz-corre'); c.scrollLeft = c.scrollWidth; c.dispatchEvent(new Event('scroll')); }); await espera(300);
  B = await barra('#lzDio');
  ok('correndo até o fim, a borda esmaecida passa para a esquerda', B.ml === '34px' && B.mr === '0px', B);
  await pg.evaluate(() => { const c = document.querySelector('#lzDio .lz-corre'); c.scrollLeft = 0; c.dispatchEvent(new Event('scroll')); }); await espera(200);
  ok('a parte que corre não tem máscara (no iPhone ela segurava o dedo)', !B.mascara || B.mascara === 'none', B.mascara);
  // 16/12 (iPhone do Rafa): deslizar o dedo sobre o nome tem que correr a barra.
  if (motor === 'chromium') {
    await pg.locator('#lzDio .lz-trilho').scrollIntoViewIfNeeded(); await espera(300);
    const bx = await pg.locator(nome('#lzDio', 'blog')).boundingBox(), cdp = await ctx.newCDPSession(pg);
    const x0 = bx.x + bx.width / 2, y = bx.y + bx.height / 2;
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: x0, y }] });
    for (let i = 1; i <= 10; i++) { await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: x0 - i * 18, y }] }); await espera(16); }
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] }); await espera(600);
    const sl = await pg.evaluate(() => document.querySelector('#lzDio .lz-corre').scrollLeft);
    B = await barra('#lzDio');
    ok('deslizar o dedo no nome corre a barra, sem ligar nada', sl > 60 && B.on.join() === 'diario', [sl, B.on]);
    ok('correndo pelo dedo, a borda esmaecida aparece dos dois lados', B.ml === '34px' && B.mr === '34px', B);
    await pg.evaluate(() => { const c = document.querySelector('#lzDio .lz-corre'); c.scrollLeft = 0; c.dispatchEvent(new Event('scroll')); }); await espera(300);
  }
  // A barra de endereço do iPhone aparece e some ao rolar: é um resize só de altura. Não pode remexer a página.
  {
    const vp = pg.viewportSize();
    await pg.evaluate(() => { window.__mx = 0; window.__mo = new MutationObserver(l => { l.forEach(x => { if (x.target.closest && x.target.closest('#cardsList,.lz-trilho')) window.__mx++; }); }); window.__mo.observe(document.body, { subtree: true, attributes: true, attributeFilter: ['style', 'class'] }); });
    for (const h of [vp.height - 50, vp.height, vp.height - 50, vp.height]) { await pg.setViewportSize({ width: vp.width, height: h }); await espera(450); }
    const mx = await pg.evaluate(() => { window.__mo.disconnect(); return window.__mx; });
    ok('só a altura mudando (barra de endereço), as páginas e a barra ficam quietas', mx === 0, mx);
  }
  await foto('barra-corre');

  // +N com fixo, +0 apagado, gotas
  await dois('#lzDio', 'diario');
  B = await barra('#lzDio');
  ok('com Diário fixo, as outras mostram +N (o que entra de novo)', B.num.blog === '+4' && B.num.reuniao === '+1' && B.num.geral === '+3', B.num);
  await um('#lzDio', 'reuniao'); B = await barra('#lzDio');
  ok('Diário fixo + Reunião: duas gotas ligadas por uma linha', B.on.join() === 'diario,reuniao' && B.gotas === 2 && B.ponte && /Diário fixo \+ Reunião: 5 notas/.test(B.frase), B);
  ok('com Reunião somada, Comuns cai para +2 (a reunião do Mural já está na tela)', B.num.geral === '+2', B.num);
  await um('#lzDio', 'blog'); B = await barra('#lzDio');
  ok('a Entrevista nasceu no Blog: com o Blog somado ela vira +0, apagada', B.num.entrevista === '+0' && B.zero.includes('entrevista'), B);
  await foto('gotas');
  await um('#lzDio', 'todos');

  // ── Fase 3: segurar e arrastar pela alça ──
  await um('#lzDio', 'diario');
  await pg.locator('#lzDio button[data-v="blog"] .lz-alca').click(); await espera(500);
  B = await barra('#lzDio');
  ok('tocar na alça não liga nem desliga', B.on.join() === 'diario', B.on);
  const arr = await arrastaPraFrente('#lzDio', 'reuniao');
  B = await barra('#lzDio');
  ok('pegar Reunião pelos pontinhos e levar até a frente', B.ordem[0] === 'reuniao', [B.ordem, arr]);
  ok('soltar não vira toque (Reunião não ligou)', B.on.join() === 'diario', B.on);
  const guardada = await pg.evaluate(() => JSON.parse(localStorage.getItem('vox_lente_ordem') || '[]'));
  ok('a ordem fica guardada', guardada[0] === 'reuniao', guardada);
  await foto('arrastou');
  // Shift + setas
  await pg.locator('#lzDio button[data-v="blog"]').focus(); await pg.keyboard.press('Shift+ArrowLeft'); await espera(500);
  B = await barra('#lzDio');
  ok('Shift + seta para a esquerda leva o Blog uma casa para a frente', B.ordem.indexOf('blog') === 1 && B.ordem[2] === 'diario', B.ordem);
  ok('o foco fica no Blog', await pg.evaluate(() => document.activeElement?.dataset?.v) === 'blog');

  // ── Fase 4: a ordem vale nas cinco telas, e a gaveta ──
  await abreMenu(); await tocaTile('Blog');
  B = await barra('#bgLente');
  ok('a mesma ordem no Blog', B && B.ordem.slice(0, 3).join() === 'reuniao,blog,diario', B && B.ordem);
  await pg.locator('#bgLente .lz-mais').click(); await espera(600);
  const gav = await pg.evaluate(() => { const g = document.getElementById('lzGav'); if (!g) return null; const li = [...g.querySelectorAll('li')];
    return { n: li.length, k: li.map(x => x.dataset.k), foto: li.some(x => x.dataset.k === 'foto'), ex: li.find(x => x.dataset.k === 'entrevista')?.querySelector('i')?.textContent, foco: document.activeElement?.className }; });
  ok('o "+" abre a gaveta com os tipos (no Blog sem Com foto e Com link)', gav && gav.n === 11 && !gav.foto, gav);
  ok('cada tipo com um título de verdade', gav && /Lia Moura/.test(gav.ex || ''), gav && gav.ex);
  await pg.locator('#lzGav li[data-k="fixada"] .lz-gav-na').click(); await espera(500);
  B = await barra('#bgLente');
  const naBarra = await pg.evaluate(() => JSON.parse(localStorage.getItem('vox_lente_barra') || '[]'));
  ok('"Na barra" põe Fixadas na barra (guardado)', naBarra.includes('fixada') && B.mais === '+5', { naBarra, mais: B.mais });
  await pg.locator('#lzGav li[data-k="geral"] .lz-gav-na').click(); await espera(500);
  B = await barra('#bgLente');
  ok('tirar Comuns da barra: ela vai para a gaveta', !B.ordem.includes('geral') && B.mais === '+6', B);
  await pg.locator('#lzGav li[data-k="entrevista"] .lz-gav-seta[data-a="-1"]').click(); await espera(500);
  const ordG = await pg.evaluate(() => [...document.querySelectorAll('#lzGav li')].map(x => x.dataset.k));
  ok('a seta ‹ leva a Entrevista uma casa para a frente na gaveta', ordG.indexOf('entrevista') < ordG.indexOf('geral') || ordG.indexOf('entrevista') === 3, ordG);
  await foto('gaveta');
  await pg.keyboard.press('Escape'); await espera(400);
  ok('Esc fecha a gaveta e o Blog continua aberto', await pg.evaluate(() => !document.getElementById('lzGav') && document.getElementById('blogOverlay')?.classList.contains('on')));
  await pg.locator('#bgLente .lz-mais').click(); await espera(500);
  await pg.locator('#lzGav .lz-gav-padrao').click(); await espera(500);
  B = await barra('#bgLente');
  ok('"Voltar ao padrão" desfaz ordem e barra', B.ordem.join() === 'diario,blog,geral,reuniao,entrevista' && await pg.evaluate(() => !localStorage.getItem('vox_lente_ordem') && !localStorage.getItem('vox_lente_barra')), B.ordem);
  await pg.locator('#lzGav .lz-gav-ok').click(); await espera(400);
  await pg.evaluate(() => fecharBlog()); await espera(400);

  // ── Fase 5: a dica da primeira vez ──
  await pg.evaluate(() => { localStorage.removeItem('vox_lente_dica'); _lzDicaJa = null; });
  await abreMenu(); await tocaTile('Diário'); await um('#lzDio', 'diario'); await espera(1800);
  const dica = await pg.evaluate(() => ({ txt: document.querySelector('.lz-dica')?.textContent, marcou: localStorage.getItem('vox_lente_dica') }));
  ok('a dica da primeira vez aparece uma vez', /Puxe pelos pontinhos/.test(dica.txt || '') && dica.marcou === '1', dica);
  await foto('dica');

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
