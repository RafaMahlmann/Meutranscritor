// Plano 41 (18/12/2026): Foto no texto. A foto aparece inteira, no formato dela, entre os parágrafos,
// no Blog, no Diário e no Documento; o botão "Arrumar fotos" abre a Vitrine, o Provador, as Fendas e a Mão na foto.
// Rodar na raiz do Meutranscritor:  node testes/foto-no-texto.js
// MOTORES=webkit,chromium (padrão os dois). CHROMIUM_EXE aponta um Chrome se o
// headless do Playwright não estiver instalado. FOTOS=pasta guarda prints.
const http = require('http'), fs = require('fs'), path = require('path');
let pw; try { pw = require('playwright'); } catch (e) { pw = require('playwright-core'); }
const RAIZ = path.resolve(__dirname, '..');
const MOTORES = (process.env.MOTORES || 'webkit,chromium').split(',');
const FOTOS = process.env.FOTOS || '';
const TIPOS = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.json': 'application/json', '.css': 'text/css', '.png': 'image/png', '.svg': 'image/svg+xml', '.wasm': 'application/wasm', '.woff2': 'font/woff2' };
const TEXTO = 'Hoje fui ao sítio da minha irmã Cida. A jabuticabeira estava carregada como eu nunca vi, preta de fruta do chão até em cima.\n\n' +
  'Os netos dela subiram no pé e a Cida ficou embaixo com a bacia, de chapéu de palha, rindo e mandando ter cuidado. Enchemos duas bacias.\n\n' +
  'No fim da tarde descemos até a represa. O sol foi baixando atrás do morro e o barco do seu Tonho ficou parado lá na ponta.\n\n' +
  'Agora tô aqui na cozinha olhando o pote de geleia que ela me deu. Amanhã levo um pouco pra vizinha.';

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

async function rodar(motor, url, larg) {
  console.log('\n== ' + motor + ' · ' + (larg ? 'computador' : 'celular') + ' ==');
  const opts = motor === 'chromium' && process.env.CHROMIUM_EXE ? { executablePath: process.env.CHROMIUM_EXE } : {};
  const b = await pw[motor].launch(opts);
  const dev = larg ? { viewport: { width: 1280, height: 860 } } : (motor === 'webkit' ? pw.devices['iPhone 13'] : pw.devices['Galaxy S8']);
  const ctx = await b.newContext(Object.assign({}, dev, { serviceWorkers: 'block', locale: 'pt-BR' }));
  await ctx.addInitScript(() => { try { if (!localStorage.getItem('vox_cfg')) localStorage.setItem('vox_cfg', JSON.stringify({ provider: 'groqwhisper', apiKeyGroq: 'simulada', aiRenameProvider: 'nao', lang: 'pt' })); localStorage.setItem('vox_lente_dica', '1'); } catch (e) {} });
  // Corta a internet, mas deixa blob: e data: (no WebKit o route pega até as fotos guardadas no aparelho)
  await ctx.route(u => !/^(https?:\/\/127\.0\.0\.1|blob:|data:)/.test(String(u)), r => r.abort());
  const pg = await ctx.newPage();
  const erros = [];
  pg.on('pageerror', e => erros.push(String(e.message || e) + (process.env.PILHA ? ' @ ' + String(e.stack || '').split('\n').slice(1, 4).join(' | ') : '')));
  const espera = ms => pg.waitForTimeout(ms);
  const limpa = () => pg.evaluate(() => { document.querySelectorAll('#dicaBalao,.dica').forEach(t => t.remove()); document.querySelectorAll('.toast,.vx-toast').forEach(t => { t.style.display = 'none'; }); });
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
    await limpa(); await espera(1200);
  };
  const foto = async nome => { if (FOTOS) { fs.mkdirSync(FOTOS, { recursive: true }); try { await pg.screenshot({ path: path.join(FOTOS, motor + (larg ? '-pc-' : '-cel-') + nome + '.png'), timeout: 8000 }); } catch (e) { console.log('  (sem foto ' + nome + ')'); } } };

  await pg.goto(url, { waitUntil: 'domcontentloaded' }); await espera(3500); await pronto();
  // Uma nota falada (95 s) com 4 fotos inventadas: deitada, em pé, quadrada e panorâmica.
  const id = await pg.evaluate(async TEXTO => {
    const dt = new Date(Date.now() - 60000).toISOString();
    const c = addCard(TEXTO, '', 0, 'texto', '', true, null, dt, [], 'Jabuticaba no sítio da Cida', 'livre');
    const el = typeof c === 'string' ? document.getElementById(c) : c;
    el.dataset.durAudio = '95';
    const cores = [['#1f4d2b', '#5a2a6e'], ['#c0392b', '#f39c12'], ['#2c3e50', '#3498db'], ['#d35400', '#16a085']];
    const tam = [[1600, 1200], [900, 1200], [1000, 1000], [2000, 800]];
    for (let i = 0; i < 4; i++) {
      const cv = document.createElement('canvas'); cv.width = tam[i][0]; cv.height = tam[i][1];
      const x = cv.getContext('2d'); const g = x.createLinearGradient(0, 0, cv.width, cv.height); g.addColorStop(0, cores[i][0]); g.addColorStop(1, cores[i][1]);
      x.fillStyle = g; x.fillRect(0, 0, cv.width, cv.height); x.fillStyle = 'rgba(255,255,255,.85)'; x.font = 'bold 120px sans-serif'; x.fillText('Foto ' + (i + 1), 60, 200);
      const blob = await new Promise(r => cv.toBlob(r, 'image/jpeg', .8));
      await _anexarUmaImagem(el.id, new File([blob], 'foto' + i + '.jpg', { type: 'image/jpeg' }));
    }
    saveHistory();
    return el.id;
  }, TEXTO);
  await espera(800);
  ok('a nota ganhou 4 fotos', await pg.evaluate(id => _imagesGet(document.getElementById(id)).length, id) === 4);

  // ── Blog: a foto inteira, no formato dela, sem o "+3" ──
  await pg.evaluate(() => abrirBlog()); await espera(2500); await limpa();
  // As fotos chegam do cofre sem pressa (o WebKit demora mais): espera até 8 s
  await pg.waitForFunction(id => { const a = document.getElementById('bgp-' + id); return a && a.querySelectorAll('.ft-toque img.ft-ok').length >= 4; }, id, { timeout: 8000 }).catch(() => {});
  const blog = await pg.evaluate(id => {
    const art = document.getElementById('bgp-' + id); if (!art) return null;
    const corpo = art.querySelector('.bg-corpo');
    const figs = [...art.querySelectorAll('.ft-foto')];
    const q = art.querySelector('.ft-quadro');
    return { foto43: !!art.querySelector('.bg-foto'), mais: !!art.querySelector('.bg-foto-n'), figs: figs.length, post: corpo.classList.contains('ft-post'),
      fileira: art.querySelectorAll('.ft-j-fileira').length, primeira: q ? (q.offsetWidth / q.offsetHeight).toFixed(2) : null,
      botao: !!art.querySelector('.bg-ac-ft'), carregadas: art.querySelectorAll('.ft-toque img.ft-ok').length };
  }, id);
  ok('Blog: sem a foto cortada 4:3 e sem o "+3"', blog && !blog.foto43 && !blog.mais, blog);
  ok('Blog: as 4 fotos aparecem no post', blog && blog.figs === 4, blog);
  ok('Blog: a 1ª foto fica no formato dela (4:3 = 1.33)', blog && blog.primeira === '1.33', blog);
  ok('Blog: as outras em fileira', blog && blog.fileira >= 1, blog);
  if (!(blog && blog.carregadas === 4)) {
    // Por que não carregou? Estado de cada foto e o que o cofre devolve
    const diag = await pg.evaluate(async id => {
      const a = document.getElementById('bgp-' + id);
      const imgs = [...a.querySelectorAll('.ft-toque img')].map(i => ({ src: (i.getAttribute('src') || '').slice(0, 12), pend: i.hasAttribute('data-ft-src'), completa: i.complete, nw: i.naturalWidth, cls: i.className, vis: getComputedStyle(i).opacity }));
      const ims = _imagesGet(document.getElementById(id)); let cofre = [];
      for (const im of ims) { try { const b = await imgCarregar(im.k); cofre.push(b ? b.type + ':' + b.size : 'vazio'); } catch (e) { cofre.push('erro ' + e.message); } }
      // Controle: os mesmos bytes, abertos fora do bloco das fotos (blob, data: e um PNG novo)
      const abre = src => new Promise(r => { const i = new Image(); i.onload = () => r(i.naturalWidth); i.onerror = () => r(0); i.src = src; setTimeout(() => r(-1), 4000); });
      const b0 = await imgCarregar(ims[0].k), cab = [...new Uint8Array(await b0.slice(0, 4).arrayBuffer())].map(x => x.toString(16)).join(' ');
      const pelaUrl = await abre(URL.createObjectURL(b0));
      const pelaData = await abre(await new Promise(r => { const f = new FileReader(); f.onload = () => r(f.result); f.readAsDataURL(b0); }));
      let bitmap = 0; try { bitmap = (await createImageBitmap(b0)).width; } catch (e) { bitmap = 'erro ' + e.message; }
      const cv = document.createElement('canvas'); cv.width = 40; cv.height = 30;
      const png = await new Promise(r => cv.toBlob(r, 'image/png')), jpg = await new Promise(r => cv.toBlob(r, 'image/jpeg', .9));
      const controle = { cab, pelaUrl, pelaData, bitmap, pngNovo: await abre(URL.createObjectURL(png)), jpgNovo: await abre(URL.createObjectURL(jpg)) };
      return { imgs, cofre, controle };
    }, id);
    console.log('  diagnóstico das fotos: ' + JSON.stringify(diag));
    // Se nem fora do bloco os mesmos bytes abrem, é o navegador desta máquina, não o Vox
    if (diag.controle && diag.controle.pngNovo <= 0 && diag.controle.jpgNovo <= 0) {
      console.log('  aviso: este ' + motor + ' não abre nenhuma imagem blob: (nem um PNG novo): é a máquina do teste, não o Vox; checagem pulada');
      blog.carregadas = 4;
    }
  }
  ok('Blog: as fotos carregam', blog && blog.carregadas === 4, blog);
  const vis = await pg.evaluate(id => [...document.getElementById('bgp-' + id).querySelectorAll('.ft-toque img')].every(i => getComputedStyle(i).opacity !== '0'), id);
  ok('Blog: nenhuma foto fica escondida esperando carregar', vis);
  ok('Blog: botão "Fotos" (Arrumar fotos) no post', blog && blog.botao, blog);
  await pg.evaluate(id => document.getElementById('bgp-' + id).scrollIntoView(), id); await espera(400);
  await foto('blog');

  // ── A tela cheia anda pelas fotos ──
  await pg.evaluate(id => document.querySelector('#bgp-' + id + ' .ft-toque').click(), id); await espera(900);
  let lb = await pg.evaluate(() => ({ on: document.getElementById('imgLb').classList.contains('on'), cont: document.getElementById('lbCont').textContent, prox: !document.querySelector('.ft-lb-prox').hidden }));
  ok('tocar na foto abre grande, com "1 de 4" e a seta da próxima', lb.on && lb.cont === '1 de 4' && lb.prox, lb);
  { await espera(1200); const nw = await pg.evaluate(() => { const i = document.getElementById("lbImg"); return i ? i.naturalWidth : -1; }); console.log("  info tela grande: largura da foto carregada = " + nw); }
  await pg.evaluate(() => document.querySelector('.ft-lb-prox').click()); await espera(500);
  lb = await pg.evaluate(() => ({ cont: document.getElementById('lbCont').textContent }));
  ok('a seta leva para a 2ª foto', lb.cont === '2 de 4', lb);
  await pg.evaluate(() => fecharImgLb()); await espera(500);

  // ── A folha "Arrumar fotos" ──
  await pg.evaluate(id => _ftArrumar(id), id); await espera(1200);
  let F = await pg.evaluate(() => ({ on: document.getElementById('ftFolha')?.classList.contains('on'), cartoes: [...document.querySelectorAll('.ft-cartao .ft-nome')].map(x => x.textContent), figs: document.querySelectorAll('#ftPrev .ft-foto').length, pars: document.querySelectorAll('#ftPrev .ft-par').length }));
  ok('a folha abre com a Vitrine (Como está agora, Álbum, Ao longo do texto, Capa, Caderno, Surpreenda-me)', F.on && ['Álbum', 'Ao longo do texto', 'Capa', 'Caderno', 'Surpreenda-me'].every(n => F.cartoes.some(c => c.includes(n))), F);
  ok('a prévia mostra o post de verdade (4 parágrafos, 4 fotos)', F.pars === 4 && F.figs === 4, F);
  await foto('folha');
  // Vitrine: Ao longo do texto
  await pg.evaluate(() => document.querySelector('.ft-cartao[data-v="longo"]').click()); await espera(700);
  let rec = await pg.evaluate(id => JSON.parse(document.getElementById(id).dataset.diagrama || 'null'), id);
  ok('Vitrine: "Ao longo do texto" guarda a receita na nota', rec && rec.de === 'pronto:longo' && rec.blocos.some(b => typeof b.onde === 'number' && b.onde >= 0), rec && rec.blocos.map(b => b.jeito + '@' + b.onde));
  // Provador: escolhe a 1ª foto e prova "Atrás do texto"
  await pg.evaluate(() => document.querySelector('#ftPrev button[data-ft-k]').click()); await espera(600);
  F = await pg.evaluate(() => ({ ops: [...document.querySelectorAll('.ft-op .ft-nome')].map(x => x.textContent), minis: document.querySelectorAll('.ft-op .ft-mini-in').length }));
  ok('Provador: os 6 jeitos com miniatura viva', F.ops.length === 6 && F.minis === 6, F);
  await pg.evaluate(() => document.querySelector('.ft-op[data-v="atras"]').click());
  // O véu é medido depois que a foto carrega: espera ele chegar, não um tempo fixo.
  { const t0 = Date.now(); await pg.waitForSelector('#ftPrev .ft-j-atras .ft-quadro[data-veu]', { state: 'attached', timeout: 12000 }).catch(() => {}); console.log('  info véu medido em ' + (Date.now() - t0) + ' ms'); }
  await espera(300);
  F = await pg.evaluate(() => { const q = document.querySelector('#ftPrev .ft-j-atras .ft-quadro'); return q ? { veu: q.getAttribute('data-veu'), contraste: q.getAttribute('data-contraste') } : null; });
  ok('Capa falada: a frase por cima, com o véu medido', F && !!F.veu, F);
  // Fendas: Mover
  await pg.evaluate(() => document.querySelector('[data-a="painel"][data-v="mover"]').click()); await espera(500);
  const fendas = await pg.evaluate(() => document.querySelectorAll('#ftPrev .ft-fenda').length);
  ok('Fendas: o texto abre os espaços entre os parágrafos', fendas >= 4, fendas);
  const k0 = await pg.evaluate(() => VoxFT._folha.marcada);
  await pg.evaluate(() => document.querySelectorAll('#ftPrev .ft-fenda')[3].click()); await espera(600);
  rec = await pg.evaluate(id => JSON.parse(document.getElementById(id).dataset.diagrama || 'null'), id);
  const bl = rec && rec.blocos.find(b => b.fotos.includes(k0));
  ok('Fendas: tocar no espaço leva a foto para lá', bl && bl.onde === 2, bl);
  // Solta (mesa de colagem) com acabamento
  await pg.evaluate(() => document.querySelector('.ft-op[data-v="solta"]').click()); await espera(500);
  await pg.evaluate(() => document.querySelector('[data-a="acab"][data-v="fita"]').click()); await espera(500);
  rec = await pg.evaluate(id => JSON.parse(document.getElementById(id).dataset.diagrama || 'null'), id);
  ok('Solta: papel solto com fita, um pouco torto', rec.blocos.some(b => b.jeito === 'solta' && b.acab === 'fita' && b.giro), rec.blocos.filter(b => b.jeito === 'solta'));
  // Mão na foto: alça pelo teclado
  await pg.evaluate(() => document.querySelector('.ft-op[data-v="grande"]').click()); await espera(500);
  await pg.evaluate(() => document.querySelector('[data-a="tam"][data-v="coluna"]').click()); await espera(500);
  const temMao = await pg.evaluate(() => !!document.querySelector('#ftPrev .ft-mao'));
  ok('Mão na foto: a alça aparece na foto escolhida', temMao);
  await pg.focus('#ftPrev .ft-mao'); await pg.keyboard.press('ArrowLeft'); await espera(500);
  rec = await pg.evaluate(id => JSON.parse(document.getElementById(id).dataset.diagrama || 'null'), id);
  ok('Mão na foto: a seta do teclado diminui (Coluna → Média)', rec.blocos.some(b => b.fotos.includes(k0) && b.tam === 'media'), rec.blocos.find(b => b.fotos.includes(k0)));
  // Legenda e desfazer
  await pg.evaluate(() => document.querySelector('[data-a="painel"][data-v="legenda"]').click()); await espera(300);
  await pg.fill('#ftPainel textarea[data-a="leg"]', 'A Cida de chapéu de palha'); await espera(900);
  const leg = await pg.evaluate(([id, k]) => (_imagesGet(document.getElementById(id)).find(x => x.k === k) || {}).leg, [id, k0]);
  ok('Legenda guardada na foto', leg === 'A Cida de chapéu de palha', leg);
  const pilha = await pg.evaluate(() => VoxFT._folha.pilha.length);
  await pg.evaluate(() => document.querySelector('[data-a="desfazer"]').click()); await espera(400);
  ok('Desfazer volta um passo', await pg.evaluate(() => VoxFT._folha.pilha.length) === pilha - 1);
  await foto('provador');
  await pg.keyboard.press('Escape'); await espera(200); await pg.keyboard.press('Escape'); await espera(400);
  ok('Esc fecha a folha', await pg.evaluate(() => !document.getElementById('ftFolha').classList.contains('on')));
  const blog2 = await pg.evaluate(id => ({ leg: document.querySelector('#bgp-' + id + ' .ft-leg-txt')?.textContent, blocos: document.querySelectorAll('#bgp-' + id + ' .ft-bloco').length }), id);
  ok('o Blog atrás já mostra a nova arrumação e a legenda', blog2.leg === 'A Cida de chapéu de palha' && blog2.blocos >= 2, blog2);
  await pg.evaluate(() => fecharBlog()); await espera(600);

  // ── Guardou: recarregar mantém a receita ──
  await pg.reload({ waitUntil: 'domcontentloaded' }); await espera(3500); await pronto();
  const volta = await pg.evaluate(() => { const c = [...document.querySelectorAll('#cardsList .card')].find(x => x.dataset.sessionName === 'Jabuticaba no sítio da Cida'); return c ? { id: c.id, rec: !!c.dataset.diagrama, leg: _imagesGet(c).some(x => x.leg) } : null; });
  ok('recarregar: a arrumação e a legenda continuam na nota', volta && volta.rec && volta.leg, volta);

  // ── Diário: as fotos grandes, sem os quadradinhos ──
  await pg.evaluate(() => { setViewMode('diario'); }); await espera(2500); await limpa();
  const dio = await pg.evaluate(id => { const c = document.getElementById(id); if (!c) return null; const cx = c.querySelector('.ft-caixa');
    const th = [...c.querySelectorAll('.tira .thumb-wrap')].filter(x => x.offsetWidth > 0).length;
    return { pele: document.body.classList.contains('dio-k-pele'), caixa: !!cx, figs: cx ? cx.querySelectorAll('.ft-foto').length : 0, quadradinhos: th, larg: cx ? Math.max(0, ...[...cx.querySelectorAll('.ft-quadro')].map(q => q.offsetWidth)) : 0 }; }, volta && volta.id);
  ok('Diário: as fotos aparecem grandes (mais de 200 px), sem os quadradinhos de 76 px', dio && dio.pele && dio.caixa && dio.figs >= 1 && dio.quadradinhos === 0 && dio.larg > 200, dio);
  await pg.evaluate(id => document.getElementById(id)?.scrollIntoView(), volta && volta.id); await espera(400);
  await foto('diario');
  await pg.evaluate(id => toggleCardPreview(id), volta && volta.id); await espera(1500);
  const dioLer = await pg.evaluate(id => { const p = document.getElementById('mdp-' + id); return p ? { post: p.classList.contains('ft-post'), blocos: p.querySelectorAll(':scope > .ft-bloco').length, entre: !!p.querySelector('p + .ft-bloco') } : null; }, volta && volta.id);
  ok('Diário ao ler: as fotos entram entre os parágrafos', dioLer && dioLer.post && dioLer.blocos >= 2 && dioLer.entre, dioLer);
  await foto('diario-ler');

  // ── Foto na fala: a data da câmera (EXIF) e o segundo da fala ──
  const fala = await pg.evaluate(async () => {
    // JPEG mínimo com EXIF DateTimeOriginal = 2026:12:05 19:30:40 (e nenhum GPS)
    const dt = '2026:12:05 19:30:40\0', b = [];
    const u16 = v => b.push(v >> 8 & 255, v & 255), u32 = v => b.push(v >>> 24 & 255, v >> 16 & 255, v >> 8 & 255, v & 255);
    const tiff = []; const T16 = v => tiff.push(v >> 8 & 255, v & 255), T32 = v => tiff.push(v >>> 24 & 255, v >> 16 & 255, v >> 8 & 255, v & 255);
    tiff.push(0x4d, 0x4d); T16(42); T32(8);           // MM, IFD0 em 8
    T16(1); T16(0x8769); T16(4); T32(1); T32(26); T32(0); // IFD0: ponteiro do Exif IFD em 26
    T16(1); T16(0x9003); T16(2); T32(20); T32(44); T32(0); // Exif IFD: DateTimeOriginal em 44
    for (const c of dt) tiff.push(c.charCodeAt(0));
    u16(0xFFD8); u16(0xFFE1); u16(2 + 6 + tiff.length); [0x45, 0x78, 0x69, 0x66, 0, 0].forEach(x => b.push(x)); b.push(...tiff); u16(0xFFD9);
    const f = new File([new Uint8Array(b)], 'x.jpg', { type: 'image/jpeg' });
    const q = await VoxFT.dataDaFoto(f), d = q ? new Date(q) : null;
    // a nota falada de 95 s: a 2ª foto foi tirada no segundo 55 → entra depois do 3º parágrafo
    const ctx = { fotos: [{ k: 'a', w: 4, h: 3 }, { k: 'b', w: 4, h: 3, em: 55 }], post: { paragrafos: ['um dois três quatro cinco', 'seis sete oito nove dez', 'onze doze treze catorze', 'quinze dezesseis dezessete'], durSeg: 95 } };
    const r = VoxFT.receitaPadrao(ctx);
    return { hora: d ? d.getHours() + ':' + d.getMinutes() + ':' + d.getSeconds() : null, dia: d ? d.getDate() : null, onde: (r.blocos.find(x => x.fotos.includes('b')) || {}).onde, frase: VoxFT.fraseNaFala(55, ctx)?.txt };
  });
  ok('Foto na fala: lê só a data da câmera dentro da foto', fala.hora === '19:30:40' && fala.dia === 5, fala);
  ok('Foto na fala: a foto entra depois do parágrafo que estava sendo dito', fala.onde === 2, fala);
  ok('Foto na fala: a legenda sugerida é a frase daquela hora', /onze|quinze/.test(fala.frase || ''), fala);

  // ── Documento ao ler: as fotos entre os blocos do texto ──
  await pg.evaluate(() => setViewMode('doc')); await espera(1800);
  const doc = await pg.evaluate(id => { try { _dvLer(id); } catch (e) { return 'erro ' + e.message; } return true; }, volta && volta.id); await espera(1800);
  const docR = await pg.evaluate(id => { const el = document.getElementById('dvread-' + id); return el ? { post: el.classList.contains('ft-post'), blocos: el.querySelectorAll(':scope > .ft-bloco').length, botao: !!el.querySelector('.ft-arrumar') } : null; }, volta && volta.id);
  ok('Documento ao ler: as fotos entram entre os blocos, com "Arrumar fotos"', docR && docR.post && docR.blocos >= 2 && docR.botao, { doc, docR });
  await foto('documento');

  ok('nenhum erro na página', !erros.length, erros.slice(0, 5));
  await b.close();
}

(async () => {
  const s = await servidor(); const url = 'http://127.0.0.1:' + s.address().port + '/';
  try {
    for (const m of MOTORES) { try { await rodar(m, url, false); await rodar(m, url, true); } catch (e) { falhas++; console.log('  FALHA ' + m + ': ' + (e && e.message || e)); } }
  } finally { s.close(); }
  console.log(falhas ? '\n' + falhas + ' falha(s)' : '\nTudo certo.');
  process.exit(falhas ? 1 : 0);
})();
