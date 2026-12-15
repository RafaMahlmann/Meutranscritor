// Lote 23 (15/12/2026): o post escrito no Estúdio do Blog nunca some.
// Antes, o X do Blog e o "Agora não" jogavam o texto fora sem guardar nada.
// Rodar na raiz do Meutranscritor:  node testes/blog-rascunho.js
// MOTORES=webkit,chromium (padrão os dois).
const http = require('http'), fs = require('fs'), path = require('path');
let pw; try { pw = require('playwright'); } catch (e) { pw = require('playwright-core'); }
const RAIZ = path.resolve(__dirname, '..');
const MOTORES = (process.env.MOTORES || 'webkit,chromium').split(',');
const TIPOS = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.json': 'application/json', '.css': 'text/css', '.png': 'image/png', '.svg': 'image/svg+xml', '.wasm': 'application/wasm', '.woff2': 'font/woff2' };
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
  const b = await pw[motor].launch();
  const dev = motor === 'webkit' ? pw.devices['iPhone 13'] : pw.devices['Galaxy S8'];
  const ctx = await b.newContext(Object.assign({}, dev, { serviceWorkers: 'block', locale: 'pt-BR' }));
  await ctx.addInitScript(() => { try { if (!localStorage.getItem('vox_cfg')) localStorage.setItem('vox_cfg', JSON.stringify({ provider: 'groqwhisper', apiKeyGroq: 'simulada', aiRenameProvider: 'nao', lang: 'pt' })); } catch (e) {} });
  await ctx.route(u => !/^https?:\/\/127\.0\.0\.1/.test(String(u)), r => r.abort());
  const pg = await ctx.newPage();
  const erros = []; pg.on('pageerror', e => erros.push(String(e.message || e)));
  const espera = ms => pg.waitForTimeout(ms);
  const pronto = async () => {
    for (let i = 0; i < 6; i++) {
      const pular = pg.getByRole('button', { name: 'Pular' });
      if (await pular.count() && await pular.first().isVisible()) { await pular.first().click({ force: true }); await espera(1200); continue; }
      const entrar = pg.locator('button[aria-label^="Entrar em Meu espaço"]').first();
      if (await entrar.count() && await entrar.isVisible()) { await entrar.click({ force: true }); await espera(3000); continue; }
      if (await pg.evaluate(() => document.getElementById('galaxia')?.classList.contains('on'))) { await pg.keyboard.press('Escape'); await espera(900); continue; }
      break;
    }
    await pg.evaluate(() => document.querySelectorAll('#dicaBalao,.dica').forEach(t => t.remove()));
  };
  const abreEstudio = async () => { await pg.evaluate(() => { if (!document.getElementById('blogOverlay')?.classList.contains('on')) abrirBlog(); }); await espera(1200); await pg.evaluate(() => _bgEscrever()); await espera(700); };
  const campo = () => pg.evaluate(() => ({ tx: document.getElementById('bgEdTx')?.value, tit: document.getElementById('bgEdTit')?.value, volta: !!document.querySelector('#bgEditor .est-volta') }));
  const notas = txt => pg.evaluate(t => [...document.querySelectorAll('#cardsList .card')].filter(c => c.dataset.del !== '1' && (c.querySelector('textarea')?.value || '').includes(t)).length, txt);
  const toque = async sel => { await pg.locator(sel).first().tap({ force: true }).catch(async () => pg.locator(sel).first().click({ force: true })); await espera(800); };

  await pg.goto(url, { waitUntil: 'domcontentloaded' }); await espera(3500); await pronto();

  // 1) o X do Blog
  await abreEstudio();
  await pg.locator('#bgEdTit').fill('Meu título'); await pg.locator('#bgEdTx').fill('Primeiro post, escrito com calma.'); await espera(300);
  await toque('.bg-fechar');
  const aviso = await pg.evaluate(() => document.getElementById('toastMsg')?.textContent || '');
  ok('X do Blog avisa que o rascunho ficou guardado', /Rascunho guardado/.test(aviso), aviso);
  await abreEstudio(); let c = await campo();
  ok('depois do X, o texto e o título voltam', c.tx === 'Primeiro post, escrito com calma.' && c.tit === 'Meu título' && c.volta, c);

  // 2) "Guardar para depois" (era "Agora não")
  ok('não existe mais "Agora não" no Estúdio', await pg.getByRole('button', { name: 'Agora não' }).count() === 0);
  await pg.locator('#bgEdTx').fill('Segundo jeito: guardar para depois.'); await espera(300);
  await toque('#bgEditor button:has-text("Guardar para depois")');
  ok('Guardar para depois fecha o Estúdio', await pg.evaluate(() => document.getElementById('bgEditor').hidden));
  await abreEstudio(); c = await campo();
  ok('o texto volta depois de "Guardar para depois"', c.tx === 'Segundo jeito: guardar para depois.', c);
  ok('rascunho não vira nota sozinho', await notas('Segundo jeito') === 0);

  // 3) recarregar a página (o iPhone fechando a aba) no meio da escrita
  await pg.locator('#bgEdTx').fill('Escrevendo e a aba caiu.'); await espera(1200);
  await pg.reload({ waitUntil: 'domcontentloaded' }); await espera(3500); await pronto();
  await abreEstudio(); c = await campo();
  ok('depois de recarregar, o texto volta', c.tx === 'Escrevendo e a aba caiu.' && c.volta, c);

  // 4) publicar: vira post e o rascunho some
  await toque('#bgEditor button:has-text("Publicar no blog")'); await espera(800);
  ok('publicar cria a nota', await notas('Escrevendo e a aba caiu.') === 1);
  await abreEstudio(); c = await campo();
  ok('depois de publicar, o Estúdio abre vazio', c.tx === '' && !c.volta, c);

  // 5) apagar de verdade, com desfazer
  await pg.locator('#bgEdTx').fill('Isto eu quero apagar.'); await espera(300);
  await toque('#bgEditor button:has-text("Apagar rascunho")');
  const des = await pg.evaluate(() => { const u = document.getElementById('toastUndo'); return u && !u.hidden; });
  ok('apagar mostra Desfazer', des);
  await pg.evaluate(() => document.getElementById('toastUndo').click()); await espera(900);
  c = await campo();
  ok('Desfazer traz o texto de volta', c.tx === 'Isto eu quero apagar.', c);
  await toque('#bgEditor button:has-text("Apagar rascunho")'); await espera(400);
  await abreEstudio(); c = await campo();
  ok('apagado sem desfazer, o Estúdio abre vazio', c.tx === '' && !c.volta, c);
  await pg.evaluate(() => _bgEscreverFecha(true));

  // 6) mudando um post que já existe: o X guarda a mudança, Cancelar descarta
  const id = await pg.evaluate(() => { const n = [...document.querySelectorAll('#cardsList .card')].find(c => (c.querySelector('textarea')?.value || '').includes('Escrevendo e a aba caiu.')); return n && n.id; });
  await pg.evaluate(id => _bgEditar(id), id); await espera(700);
  await pg.locator('#bgEdTx').fill('Escrevendo e a aba caiu. Com um final novo.'); await espera(300);
  await toque('.bg-fechar');
  await pg.evaluate(() => abrirBlog()); await espera(1200); await pg.evaluate(id => _bgEditar(id), id); await espera(700); c = await campo();
  ok('mudança num post existente sobrevive ao X', c.tx === 'Escrevendo e a aba caiu. Com um final novo.' && c.volta, c);
  ok('a nota em si só muda ao salvar', await notas('Com um final novo') === 0);
  await toque('#bgEditor button:has-text("Cancelar")');
  await pg.evaluate(id => _bgEditar(id), id); await espera(700); c = await campo();
  ok('Cancelar descarta a mudança e a nota fica como era', c.tx === 'Escrevendo e a aba caiu.' && !c.volta, c);
  await pg.evaluate(() => _bgEscreverFecha(true));

  ok('sem erro na página', erros.length === 0, erros);
  await b.close();
}
(async () => {
  const s = await servidor(); const url = 'http://127.0.0.1:' + s.address().port + '/';
  for (const m of MOTORES) { try { await rodar(m, url); } catch (e) { falhas++; console.log('  FALHA ' + m + ': ' + e.message); } }
  s.close(); console.log(falhas ? '\n' + falhas + ' falha(s)' : '\ntudo certo'); process.exit(falhas ? 1 : 0);
})();
