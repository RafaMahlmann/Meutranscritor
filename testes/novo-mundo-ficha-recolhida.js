// Novo mundo com a ficha recolhida: no céu, com a ficha de baixo recolhida (a
// alça ⌄), tocar no "+" tem que abrir a ficha e deixar criar o mundo. Antes
// (relato do Rafa no iPhone, 15/12/2026) a ficha ficava recolhida, o campo do
// nome não aceitava toque e o "Criar e entrar" ficava fora da tela.
//
// Roda em WebKit (Safari) e Chromium, em celular, tablet em pé e deitado:
//   node testes/novo-mundo-ficha-recolhida.js

const http = require('http');
const fs = require('fs');
const path = require('path');
let pw; try { pw = require('playwright'); } catch (e) { pw = require('playwright-core'); }
const { webkit, chromium, devices } = pw;

const RAIZ = path.resolve(__dirname, '..');
const TIPOS = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.json': 'application/json', '.css': 'text/css', '.png': 'image/png', '.svg': 'image/svg+xml', '.wasm': 'application/wasm', '.webmanifest': 'application/manifest+json' };
let falhas = 0;
const ok = (c, m) => { console.log((c ? 'OK    ' : 'TRAVOU') + ' ' + m); if (!c) falhas++; };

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

const APARELHOS = [
  ['iPhone 13', devices['iPhone 13']],
  ['iPhone SE', devices['iPhone SE']],
  ['iPad em pé', devices['iPad Mini']],
  ['iPad deitado', devices['iPad Mini landscape']],
  ['Android pequeno', devices['Galaxy S8']]
];

async function caso(motor, nomeMotor, [nome, disp], url) {
  // CHROMIUM_EXE: usar um Chromium já instalado quando o da automação não estiver
  const b = await motor.launch(nomeMotor === 'chromium' && process.env.CHROMIUM_EXE ? { executablePath: process.env.CHROMIUM_EXE } : {});
  const opts = Object.assign({}, disp);
  if (nomeMotor !== 'chromium') delete opts.isMobile; // Firefox não aceita; WebKit aceita
  const ctx = await b.newContext(Object.assign(opts, { serviceWorkers: 'block' }));
  await ctx.addInitScript(() => { try { localStorage.setItem('vox_presente_nao', '1'); localStorage.setItem('vox_gx_recolhe', JSON.stringify({ det: true })); } catch (e) {} });
  const pg = await ctx.newPage();
  const tag = nomeMotor + ' · ' + nome;
  try {
    await pg.goto(url);
    await pg.waitForSelector('#galaxia.on', { timeout: 15000 });
    await pg.waitForTimeout(1500);
    const rec = await pg.evaluate(() => document.getElementById('galaxia').classList.contains('rec-det'));
    ok(rec, tag + ': a ficha começa recolhida');
    // gira os mundos, como o Rafa fez
    const vp = pg.viewportSize();
    await pg.mouse.move(vp.width * 0.3, vp.height * 0.35);
    await pg.mouse.down(); await pg.mouse.move(vp.width * 0.6, vp.height * 0.37, { steps: 8 }); await pg.mouse.up();
    await pg.waitForTimeout(1200);
    // toca numa parte do "+" que esteja à vista: girando, outro planeta pode passar na frente
    const c = await pg.evaluate(() => {
      const pw = document.querySelector('.pw[data-id="__novo__"]'), r = pw.querySelector('.pin').getBoundingClientRect();
      for (let fy = 0.5; fy > 0.05; fy -= 0.1) for (const fx of [0.5, 0.3, 0.7, 0.15, 0.85]) {
        const x = r.x + r.width * fx, y = r.y + r.height * fy, e = document.elementFromPoint(x, y);
        if (e && pw.contains(e)) return { x, y };
      }
      return { x: r.x + r.width / 2, y: r.y + r.height / 2 };
    });
    await pg.touchscreen.tap(c.x, c.y);
    await pg.waitForTimeout(900);
    const st = await pg.evaluate(() => {
      const i = document.getElementById('inNome'), bt = document.getElementById('btCriar');
      if (!i || !bt) return null;
      const ir = i.getBoundingClientRect(), br = bt.getBoundingClientRect();
      return { rec: document.getElementById('galaxia').classList.contains('rec-det'),
               alcanca: document.elementFromPoint(ir.x + 20, ir.y + ir.height / 2) === i,
               botao: br.bottom <= innerHeight && br.top >= 0 };
    });
    ok(!!st, tag + ': tocar no "+" mostra o formulário do mundo novo');
    if (st) {
      ok(!st.rec, tag + ': a ficha abriu sozinha');
      ok(st.alcanca, tag + ': o campo do nome aceita toque');
      ok(st.botao, tag + ': o "Criar e entrar" está na tela');
    }
    await pg.tap('#inNome');
    await pg.keyboard.type('Mundo do teste');
    await Promise.all([pg.waitForEvent('load', { timeout: 15000 }), pg.tap('#btCriar')]);
    await pg.waitForTimeout(800);
    const nomes = await pg.evaluate(() => JSON.parse(localStorage.getItem('vox_mundos') || '[]').map(m => m.nome));
    ok(nomes.includes('Mundo do teste'), tag + ': o mundo foi criado');
  } catch (e) { ok(false, tag + ': ' + e.message.split('\n')[0]); }
  await b.close();
}

(async () => {
  const s = await servidor();
  const url = 'http://127.0.0.1:' + s.address().port + '/';
  const motores = (process.env.MOTORES || 'webkit,chromium').split(',');
  for (const [m, n] of [[webkit, 'webkit'], [chromium, 'chromium']].filter(x => motores.includes(x[1])))
    for (const a of APARELHOS) await caso(m, n, a, url);
  s.close();
  console.log(falhas ? '\n' + falhas + ' falha(s)' : '\nTudo certo');
  process.exit(falhas ? 1 : 0);
})();
