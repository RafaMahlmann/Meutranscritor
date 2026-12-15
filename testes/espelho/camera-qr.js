// Espelho · ler o QR com a câmera (15/12/2026).
//
// O Rafa apontou o iPhone para o QR do Windows e nada acontecia. Este teste
// liga uma câmera de mentira (o Chromium aceita um vídeo no lugar da câmera)
// que "filma" o QR do Espelho e confere se o Vox lê e passa a "Conectando".
// Roda duas vezes: com o leitor do navegador (Android/Chrome) e sem ele,
// usando o jsQR (o caminho do iPhone, que não tem BarcodeDetector).
//
// Rodar (na raiz do repositório, com ffmpeg no PATH):
//   node testes/espelho/camera-qr.js
// Sai com código 0 se passou.

const http = require('http');
const fs = require('fs');
const os = require('os');
const path = require('path');
const { execFileSync } = require('child_process');
const PW = require('playwright');

const RAIZ = path.resolve(__dirname, '..', '..');
const TIPOS = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.json': 'application/json', '.css': 'text/css', '.png': 'image/png', '.svg': 'image/svg+xml', '.wasm': 'application/wasm' };
let falhas = 0;
const ok = (c, m) => { console.log((c ? 'OK      ' : 'FALHOU  ') + m); if (!c) falhas++; };

function servidor() {
  return new Promise(res => {
    const s = http.createServer((q, r) => {
      let p = path.join(RAIZ, decodeURIComponent(q.url.split('?')[0].split('#')[0]));
      if (p.endsWith('/') || p.endsWith(path.sep)) p += 'index.html';
      if (/\.mp4$/.test(p)) { r.writeHead(404); r.end(); return; }
      fs.readFile(p, (e, d) => { if (e) { r.writeHead(404); r.end(); return; } r.writeHead(200, { 'Content-Type': TIPOS[path.extname(p)] || 'application/octet-stream' }); r.end(d); });
    });
    s.listen(0, '127.0.0.1', () => res(s));
  });
}

(async () => {
  const srv = await servidor();
  const URL0 = 'http://127.0.0.1:' + srv.address().port + '/index.html';
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'voxqr-'));
  const CODIGO = 'QRT7K2';

  // 1. o QR do Espelho, feito pelo próprio Vox (o mesmo desenho da tela "mostrar")
  let br = await PW.chromium.launch();
  let pg = await br.newPage();
  await pg.goto(URL0); await pg.waitForTimeout(1500);
  const dataUrl = await pg.evaluate(c => { const q = qrcode(0, 'M'); q.addData(location.origin + location.pathname + '#voxesp=' + c, 'Byte'); q.make(); return q.createDataURL(4, 8); }, CODIGO);
  const png = path.join(tmp, 'qr.png');
  await pg.setContent('<body style="margin:0;background:#fff"><img id="q" src="' + dataUrl + '" style="width:300px;height:300px;image-rendering:pixelated;display:block"></body>');
  await pg.locator('#q').screenshot({ path: png });
  await br.close();
  // 2. vira um "vídeo de câmera": o QR no meio de uma imagem 640x480, como na tela do computador
  const mjpeg = path.join(tmp, 'camera.y4m');
  execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-loop', '1', '-i', png, '-vf', 'pad=640:480:(ow-iw)/2:(oh-ih)/2:white', '-t', '3', '-r', '10', '-pix_fmt', 'yuv420p', mjpeg]);

  for (const modo of ['leitor do navegador (Android)', 'jsQR (iPhone)']) {
    br = await PW.chromium.launch({ args: ['--use-fake-ui-for-media-stream', '--use-fake-device-for-media-stream', '--use-file-for-fake-video-capture=' + mjpeg] });
    const ctx = await br.newContext({ viewport: { width: 375, height: 812 }, permissions: ['camera'] });
    pg = await ctx.newPage();
    const erros = []; pg.on('pageerror', e => erros.push(e.message));
    if (modo.startsWith('jsQR')) await pg.addInitScript(() => { try { delete window.BarcodeDetector; } catch (e) {} window.BarcodeDetector = undefined; delete window.BarcodeDetector; });
    await pg.goto(URL0); await pg.waitForTimeout(2500);
    const pular = pg.getByRole('button', { name: 'Pular' });
    if (await pular.count()) { try { await pular.first().click({ timeout: 2000 }); } catch (e) {} }
    await pg.waitForTimeout(1500);
    // abre a tela "ler" do Espelho e liga a câmera
    const r0 = await pg.evaluate(async () => {
      try { if (typeof VoxEsp !== 'undefined' && VoxEsp.ligar && !VoxEsp.ligado()) VoxEsp.ligar(); } catch (e) {}
      const X = window._espFluxo; if (!X) return 'sem _espFluxo';
      X.abrir && X.abrir(); X.tela_('ler'); await new Promise(r => setTimeout(r, 400));
      const b = document.querySelector('#espFluxo [data-esp-fx="camera"]'); if (!b) return 'sem botão da câmera';
      b.click(); return 'ok';
    });
    ok(r0 === 'ok', `[${modo}] a tela "ler o QR" abre a câmera (${r0})`);
    // dá até 8 s para ler
    let tela = null;
    for (let i = 0; i < 16; i++) {
      await pg.waitForTimeout(500);
      tela = await pg.evaluate(() => { const m = document.querySelector('#espFluxo.on .tx-modal'); return m && m.getAttribute('data-esp-tela'); });
      if (tela && tela !== 'ler') break;
    }
    if (process.env.DBG) console.log(await pg.evaluate(() => { const v = document.querySelector('#espFluxo video'); if (!v) return 'sem video'; const c = document.createElement('canvas'); c.width = v.videoWidth; c.height = v.videoHeight; const x = c.getContext('2d'); x.drawImage(v, 0, 0); const d = x.getImageData(0, 0, c.width, c.height); const r = window.jsQR && window.jsQR(d.data, d.width, d.height); let soma = 0; for (let i = 0; i < d.data.length; i += 4000) soma += d.data[i]; return { w: v.videoWidth, h: v.videoHeight, rs: v.readyState, r: r && r.data, media: soma / (d.data.length / 4000), url: c.toDataURL().slice(0, 30) }; }));
    const info = await pg.evaluate(() => ({ codigo: window._espFluxo && window._espFluxo.codigo, nativo: 'BarcodeDetector' in window, jsqr: !!window.jsQR, cam: !!(typeof _txpRxCamStream !== 'undefined' && _txpRxCamStream) }));
    ok(tela && tela !== 'ler', `[${modo}] leu o QR e saiu da tela de ler (tela: ${tela}, ${JSON.stringify(info)})`);
    ok(!info.cam, `[${modo}] depois de ler, a câmera desliga`);
    ok(!erros.length, `[${modo}] sem erro de página` + (erros.length ? ': ' + erros.slice(0, 2).join(' | ') : ''));
    await br.close();
  }
  srv.close();
  console.log('\n' + (falhas ? 'FALHOU · ' + falhas + ' falha(s)' : 'PASSOU · 0 falha(s)'));
  process.exit(falhas ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
