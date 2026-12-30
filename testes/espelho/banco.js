// Espelho · M0 — banco de testes de dois aparelhos.
//
// Dois contextos de navegador na mesma máquina, cada um com o seu armazenamento
// (IndexedDB, OPFS, localStorage), fazem o papel de dois aparelhos da mesma
// pessoa. Eles se acham por uma ponte FALSA, servida aqui mesmo, que responde
// igual à `/v1/sinal` de ponte/src/index.js, e depois conversam pelo canal
// WebRTC de verdade (o mesmo `_txw*` do Transferir pasta).
//
// Rodar (na raiz do repositório):
//   npm install --no-save playwright && npx playwright install chromium
//   node testes/espelho/banco.js            → todos os testes
//   node testes/espelho/banco.js wifi       → só os que têm "wifi" no nome
//
// Sai com código 0 se passou. "PENDENTE" é teste do Espelho cujo motor ainda
// não existe (VoxEsp): não conta como falha, só avisa.
//
// Para um teste novo: escreva uma função async ({A, B, ok}) e ponha na lista
// TESTES lá embaixo. A e B são aparelhos (ver `aparelho()`): A.ver(fn, arg)
// roda no app, A.semear(dados) cria pastas/cards/fotos, A.contar() devolve as
// contagens.

const http = require('http');
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const { chromium, webkit } = require('playwright');
// BANCO_MOTOR=webkit roda no WebKit (o canal Wi-Fi entre dois contextos é só no Chromium).
const MOTOR = process.env.BANCO_MOTOR === 'webkit' ? 'webkit' : 'chromium';

const RAIZ = path.resolve(__dirname, '..', '..');
const FILTRO = process.argv[2] || '';
const TIPOS = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.json': 'application/json', '.css': 'text/css', '.png': 'image/png', '.svg': 'image/svg+xml', '.wasm': 'application/wasm', '.mp4': 'video/mp4', '.webmanifest': 'application/manifest+json' };

let falhas = 0, pendentes = 0;

// ── A ponte falsa: mesmas ações e respostas da /v1/sinal de verdade ──
// (sem limite por IP; o resto igual, para o app não perceber a diferença)
const SALAS = new Map();
const LETRAS = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
const CHAVE_LETRAS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789';
const sortear = (l, n) => [...crypto.randomBytes(n)].map(x => l[x % l.length]).join('');
const ponteLog = [];
function sinal(corpo) {
  const acao = String(corpo.acao || ''), sala = String(corpo.sala || '').toUpperCase(), chave = String(corpo.chave || '');
  ponteLog.push(acao);
  if (acao === 'abrir') {
    let s; do { s = sortear(LETRAS, 6); } while (SALAS.has(s));
    const dono = sortear(CHAVE_LETRAS, 24);
    SALAS.set(s, { dono, manda: null, oferta: null, resposta: null });
    return [200, { ok: true, sala: s, chave: dono, vida: 600000 }];
  }
  if (!/^[A-HJKMNP-Z2-9]{6}$/.test(sala)) return [400, { ok: false, motivo: 'pedido_invalido' }];
  const row = SALAS.get(sala);
  if (acao === 'oferta') {
    if (!corpo.sdp) return [400, { ok: false, motivo: 'pedido_invalido' }];
    if (!row) return [404, { ok: false, motivo: 'sala' }];
    if (row.oferta) return [409, { ok: false, motivo: 'ocupada' }];
    row.oferta = corpo.sdp; row.manda = sortear(CHAVE_LETRAS, 24);
    return [200, { ok: true, chave: row.manda }];
  }
  if (!row) return [404, { ok: false, motivo: 'sala' }];
  const ehDono = chave === row.dono, ehManda = !!row.manda && chave === row.manda;
  if (!ehDono && !ehManda) return [403, { ok: false, motivo: 'chave' }];
  if (acao === 'ler') {
    if (ehDono) return [200, { ok: true, oferta: row.oferta || null, resposta_enviada: !!row.resposta }];
    if (row.resposta) { SALAS.delete(sala); return [200, { ok: true, resposta: row.resposta }]; }
    return [200, { ok: true, resposta: null }];
  }
  if (acao === 'resposta') {
    if (!ehDono || !row.oferta || !corpo.sdp) return [400, { ok: false, motivo: 'pedido_invalido' }];
    row.resposta = corpo.sdp; return [200, { ok: true }];
  }
  if (acao === 'fechar') { if (ehDono) SALAS.delete(sala); return [200, { ok: true }]; }
  return [400, { ok: false, motivo: 'pedido_invalido' }];
}

function servidor() {
  return new Promise(res => {
    const s = http.createServer((req, resp) => {
      const p = decodeURIComponent(new URL(req.url, 'http://x').pathname);
      if (p === '/ponte/v1/sinal') {
        const cors = { 'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Headers': 'Content-Type', 'Content-Type': 'application/json' };
        if (req.method === 'OPTIONS') { resp.writeHead(204, cors); resp.end(); return; }
        let b = ''; req.on('data', d => b += d); req.on('end', () => {
          let corpo = {}; try { corpo = JSON.parse(b); } catch (e) {}
          const [st, j] = sinal(corpo); resp.writeHead(st, cors); resp.end(JSON.stringify(j));
        });
        return;
      }
      if (p.startsWith('/ponte/')) { resp.writeHead(404, { 'Access-Control-Allow-Origin': '*' }); resp.end('{}'); return; }
      const arq = path.join(RAIZ, p === '/' ? 'index.html' : p);
      if (!arq.startsWith(RAIZ) || !fs.existsSync(arq) || fs.statSync(arq).isDirectory()) { resp.writeHead(404); resp.end(); return; }
      resp.writeHead(200, { 'Content-Type': TIPOS[path.extname(arq)] || 'application/octet-stream' });
      fs.createReadStream(arq).pipe(resp);
    });
    s.listen(0, '127.0.0.1', () => res(s));
  });
}

// ── Um aparelho ──
async function aparelho(browser, base, nome, opc = {}) {
  const ctx = await browser.newContext({ locale: 'pt-BR', viewport: opc.celular ? { width: 390, height: 844 } : { width: 1280, height: 800 }, isMobile: !!opc.celular, hasTouch: !!opc.celular });
  // Ponte falsa (o app só aceita vox_ponte_teste em localhost/127.0.0.1) e
  // nada de cortesia/IA chamando fora.
  await ctx.addInitScript(p => { try { localStorage.setItem('vox_ponte_teste', p); localStorage.setItem('vox_cortesia_recusou', '1'); } catch (e) {} }, base + '/ponte');
  await ctx.route(u => !u.href.startsWith(base), r => r.abort());
  const page = await ctx.newPage();
  const erros = [];
  page.on('pageerror', e => erros.push(e.message));
  await page.goto(base + '/index.html');
  await page.waitForFunction(() => typeof addCard === 'function' && typeof _txwConectar === 'function' && Array.isArray(window.folders || folders), null, { timeout: 30000 });
  await page.waitForTimeout(1500);
  const A = {
    nome, page, ctx, erros,
    ver: (f, a) => page.evaluate(f, a),
    // dados: {pastas:[{id,nome,pai}], cards:[{texto,pasta,tags,fotos:n,dt}]}
    semear: dados => page.evaluate(async d => {
      for (const p of d.pastas || []) folders.push({ id: p.id, name: p.nome, parentId: p.pai || null });
      saveFolders(); renderFolders();
      // Foto de mentira: um PNG pequeno desenhado num canvas, com cor diferente
      // por foto (bytes diferentes, para conferir que a certa chegou).
      const foto = async i => {
        const c = document.createElement('canvas'); c.width = 64; c.height = 48;
        const g = c.getContext('2d'); g.fillStyle = `hsl(${(i * 47) % 360} 70% 50%)`; g.fillRect(0, 0, 64, 48);
        g.fillStyle = '#fff'; g.fillText(String(i), 10, 30);
        const blob = await new Promise(r => c.toBlob(r, 'image/png'));
        return { k: await imgSalvar(blob, 64, 48), w: 64, h: 48 };
      };
      let nf = 0;
      for (const [i, c] of (d.cards || []).entries()) {
        const imgs = [];
        for (let j = 0; j < (c.fotos || 0); j++) imgs.push(await foto(++nf + i * 100));
        addCard(c.texto, null, 0, 'texto', '', true, null, c.dt || new Date(Date.UTC(2026, 10, 1, 9, 0, i)).toISOString(), c.tags || [], '', 'livre', false, c.pasta || '', '[]', imgs);
      }
      saveHistory();
      await new Promise(r => setTimeout(r, 300));
      return true;
    }, dados),
    // Contagens do que está guardado neste aparelho (o que um clone tem de igualar).
    contar: () => page.evaluate(async () => {
      saveHistory();
      const hist = (_historyCache && _historyCache.length) ? _historyCache : (await idbGet('vox_history').catch(() => []) || []);
      const vivos = hist.filter(it => !it.del && !it.deleted);
      const ks = vivos.flatMap(it => (it.images || []).map(im => im.k)).filter(Boolean);
      let fotosOk = 0, bytes = 0;
      for (const k of ks) { try { const b = await imgCarregar(k); if (b && b.size) { fotosOk++; bytes += b.size; } } catch (e) {} }
      const tags = [...new Set(vivos.flatMap(it => it.tags || []))].sort();
      return {
        pastas: folders.map(f => f.name).sort(),
        cards: vivos.length,
        textos: vivos.map(it => (it.text || '').slice(0, 40)).sort(),
        tags, fotos: ks.length, fotosOk, bytesFotos: bytes,
      };
    }),
  };
  return A;
}

const igual = (a, b) => JSON.stringify(a) === JSON.stringify(b);
const dorme = ms => new Promise(r => setTimeout(r, ms));
async function esperar(fn, ms = 20000, passo = 200) {
  const fim = Date.now() + ms;
  while (Date.now() < fim) { const v = await fn(); if (v) return v; await dorme(passo); }
  return null;
}

// Dados de exemplo: duas pastas (uma dentro da outra), cards com tags e fotos.
const SEMENTE = {
  pastas: [{ id: 'fEsp1', nome: 'Obra da casa' }, { id: 'fEsp2', nome: 'Orçamentos', pai: 'fEsp1' }],
  cards: [
    { texto: 'Falar com o pedreiro sobre a laje na segunda.', pasta: 'fEsp1', tags: ['#obra'] },
    { texto: 'Orçamento do piso: três lojas, a do centro foi a mais barata.', pasta: 'fEsp2', tags: ['#obra', '#dinheiro'], fotos: 2 },
    { texto: 'Foto da rachadura na parede da cozinha.', pasta: 'fEsp1', tags: [], fotos: 1 },
    { texto: 'Lista de compras da semana, fora da obra.', pasta: '', tags: ['#casa'] },
  ],
};

// ── Testes ──

// O banco em si: dois aparelhos abrem o canal "vox" pela ponte falsa e trocam
// uma mensagem nos dois sentidos. Se isto falha, nada do Espelho funciona.
async function canalWifi({ A, B, ok }) {
  const sala = await B.ver(async () => { const r = await _txwPonte('abrir'); window.__sala = r; return r.sala; });
  ok(/^[A-Z2-9]{6}$/.test(sala || ''), 'a ponte falsa abre sala: ' + sala);
  const pB = B.ver(async () => {
    const r = window.__sala; let of = null;
    for (let i = 0; i < 60 && !of; i++) { const l = await _txwPonte('ler', { sala: r.sala, chave: r.chave }); of = l.oferta; if (!of) await new Promise(x => setTimeout(x, 200)); }
    const pc = new RTCPeerConnection({ iceServers: TXW_ICE });
    const msg = new Promise(res => { pc.ondatachannel = e => { const dc = e.channel; dc.onmessage = ev => { dc.send('eco:' + ev.data); res(ev.data); }; }; });
    await pc.setRemoteDescription({ type: 'offer', sdp: of });
    await pc.setLocalDescription(await pc.createAnswer()); await _txwJuntarIce(pc);
    await _txwPonte('resposta', { sala: r.sala, chave: r.chave, sdp: pc.localDescription.sdp });
    return await Promise.race([msg, new Promise(x => setTimeout(() => x('(nada)'), 15000))]);
  });
  const deA = await A.ver(async sala => {
    const pc = new RTCPeerConnection({ iceServers: TXW_ICE });
    const dc = pc.createDataChannel('vox', { ordered: true });
    const eco = new Promise(res => { dc.onmessage = ev => res(ev.data); });
    await pc.setLocalDescription(await pc.createOffer()); await _txwJuntarIce(pc);
    const o = await _txwPonte('oferta', { sala, sdp: pc.localDescription.sdp });
    let resp = null;
    for (let i = 0; i < 60 && !resp; i++) { const l = await _txwPonte('ler', { sala, chave: o.chave }); resp = l.resposta; if (!resp) await new Promise(x => setTimeout(x, 200)); }
    await pc.setRemoteDescription({ type: 'answer', sdp: resp });
    for (let i = 0; i < 100 && dc.readyState !== 'open'; i++) await new Promise(x => setTimeout(x, 100));
    if (dc.readyState !== 'open') return '(não abriu: ' + pc.connectionState + ')';
    dc.send('ola');
    return await Promise.race([eco, new Promise(x => setTimeout(() => x('(sem eco)'), 15000))]);
  }, sala);
  const chegouB = await pB;
  ok(chegouB === 'ola', 'B recebeu a mensagem de A pelo canal "vox": ' + chegouB);
  ok(deA === 'eco:ola', 'A recebeu a resposta de B: ' + deA);
}

// Regressão de hoje 1: Transferir pasta pelo Wi-Fi, do jeito que a pessoa faz
// (A: ⋯ da pasta → Transferir → "Pro meu outro aparelho" → código; B: Receber
// de outro aparelho). Leva só o texto (fotos não vão por este caminho).
async function regressaoPastaWifi({ A, B, ok }) {
  await A.semear(SEMENTE);
  const antesB = await B.contar();
  await B.ver(() => abrirReceberTransferencia());
  const cod = await esperar(() => B.ver(() => { const e = document.getElementById('txwCod'); return e && /[A-Z2-9]{3} [A-Z2-9]{3}/.test(e.textContent) ? e.textContent.replace(' ', '') : null; }), 15000);
  ok(!!cod, 'B mostra o código do Wi-Fi: ' + cod);
  if (!cod) return;
  await A.ver(c => {
    abrirSalaEnvio('fEsp1');
    _txpState.praOnde = 'meu_outro';
    _txwRenderMandar();
    document.getElementById('txwCodigo').value = c;
    txwConectarCodigo();
  }, cod);
  const chegou = await esperar(() => A.ver(() => !!document.querySelector('#txOverlay [data-txw-voo] .txw-voo.chegou') || (document.querySelector('[data-txw-falhou]') ? 'falhou' : null)), 40000);
  ok(chegou === true, 'A ouve "chegou" do outro aparelho' + (chegou === 'falhou' ? ' (deu a tela de falha do Wi-Fi)' : ''));
  // B: os envelopes caem na caixa e o Vox abre a conferência sozinho. Aceita
  // tocando no botão principal até a pasta entrar.
  const entrou = await esperar(async () => {
    const c = await B.contar();
    if (c.cards > antesB.cards) return c;
    await B.ver(() => { const b = document.querySelector('#txOverlay .tx-btn.primary:not([disabled])'); if (b && !/Ler|Receber$/.test(b.textContent)) b.click(); });
    return null;
  }, 20000, 700);
  const tela = await B.ver(() => document.getElementById('txOverlay')?.innerText.slice(0, 300));
  ok(!!entrou, 'a pasta entra no B' + (entrou ? '' : ' — tela: ' + JSON.stringify(tela)));
  if (!entrou) return;
  const deA = await A.contar();
  const esperados = deA.textos.filter((t, i) => !/fora da obra/.test(t));
  ok(entrou.cards - antesB.cards === 3, `B ganhou 3 cards da pasta (ganhou ${entrou.cards - antesB.cards})`);
  ok(esperados.every(t => entrou.textos.includes(t)), 'os textos chegaram iguais');
  ok(['Obra da casa', 'Orçamentos'].every(n => entrou.pastas.includes(n)), 'a pasta e a subpasta existem no B: ' + entrou.pastas.join(', '));
  ok(['#obra', '#dinheiro'].every(t => entrou.tags.includes(t)), 'as tags vieram: ' + entrou.tags.join(' '));
}

// Regressão de hoje 2: o pacote de mundo (_mundoColetarPacoteComEscopo →
// _mundoImportarPacote) levando pastas, cards, tags e FOTOS de um aparelho
// para outro. É a peça que o clone (M6/M8) vai reaproveitar.
async function regressaoPacoteMundo({ A, B, ok }) {
  await A.semear(SEMENTE);
  const deA = await A.contar();
  ok(deA.fotos === 3 && deA.fotosOk === 3, `A tem 3 fotos legíveis (${deA.fotosOk}/${deA.fotos})`);
  // Pacote → JSON (fotos em base64) — o formato que atravessaria o canal.
  const json = await A.ver(async () => {
    const ids = new Set(folders.map(f => f.id));
    const dts = new Set(((_historyCache && _historyCache.length) ? _historyCache : []).map(it => it.dt));
    const p = await _mundoColetarPacoteComEscopo(ids, dts);
    const b64 = buf => { const u = new Uint8Array(buf); let s = ''; for (let i = 0; i < u.length; i += 8192) s += String.fromCharCode.apply(null, u.subarray(i, i + 8192)); return btoa(s); };
    return JSON.stringify({ ...p, fotos: p.fotos.map(f => ({ ...f, buf: b64(f.buf) })) });
  });
  ok(json.length > 100, `pacote montado (${Math.round(json.length / 1024)} KB)`);
  const antesB = await B.contar();
  await B.ver(async j => {
    const p = JSON.parse(j);
    p.fotos = p.fotos.map(f => ({ ...f, buf: Uint8Array.from(atob(f.buf), c => c.charCodeAt(0)).buffer }));
    await _mundoImportarPacote(p);
    await new Promise(r => setTimeout(r, 500));
  }, json);
  const depB = await B.contar();
  ok(depB.cards - antesB.cards === deA.cards, `B ganhou ${depB.cards - antesB.cards} de ${deA.cards} cards`);
  ok(deA.textos.every(t => depB.textos.includes(t)), 'os textos chegaram iguais');
  ok(deA.pastas.every(n => depB.pastas.includes(n)), 'as pastas chegaram: ' + depB.pastas.join(', '));
  ok(deA.tags.every(t => depB.tags.includes(t)), 'as tags chegaram: ' + depB.tags.join(' '));
  ok(depB.fotosOk - antesB.fotosOk === 3 && depB.bytesFotos - antesB.bytesFotos === deA.bytesFotos, `as 3 fotos chegaram inteiras (${depB.fotosOk - antesB.fotosOk} legíveis, ${depB.bytesFotos - antesB.bytesFotos} de ${deA.bytesFotos} bytes)`);
  // Importar de novo o mesmo pacote não duplica (regra de hoje: mesma data + mesmo texto).
  await B.ver(async j => {
    const p = JSON.parse(j);
    p.fotos = p.fotos.map(f => ({ ...f, buf: Uint8Array.from(atob(f.buf), c => c.charCodeAt(0)).buffer }));
    await _mundoImportarPacote(p);
    await new Promise(r => setTimeout(r, 500));
  }, json);
  const deNovo = await B.contar();
  ok(deNovo.cards === depB.cards, `importar duas vezes não duplica cards (${deNovo.cards})`);
}

// ── M1: id próprio de card (eid) ──
// Cada card ganha um eid fixo: nasce uma vez, sobrevive a recarregar, viaja
// no pacote de mundo, e nunca se repete dentro do mesmo mundo.
const eidsPorTexto = X => X.ver(() => { saveHistory(); return _historyCache.map(it => [(it.text || '').slice(0, 40), it.eid]); });
const recarregar = async X => {
  await X.page.reload();
  await X.page.waitForFunction(() => typeof addCard === 'function' && Array.isArray(_historyCache), null, { timeout: 30000 });
  await X.page.waitForTimeout(1500);
};
const unicos = l => new Set(l.map(x => x[1])).size === l.length;
const validos = l => l.every(x => /^c[0-9a-v]{16}$/.test(x[1] || ''));
async function idCard({ A, B, ok }) {
  await A.semear(SEMENTE);
  const a1 = await eidsPorTexto(A);
  ok(a1.length === 4 && validos(a1) && unicos(a1), `4 cards com eid válido e único (${a1.map(x => x[1]).join(' ')})`);
  await recarregar(A);
  const a2 = await eidsPorTexto(A);
  ok(igual([...a1].sort(), [...a2].sort()), 'recarregar não muda nenhum eid');
  // Histórico antigo, gravado antes do eid existir.
  await A.ver(async () => {
    const velho = _historyCache.map(it => { const c = { ...it }; delete c.eid; return c; });
    await idbSet('vox_history', velho);
  });
  await recarregar(A);
  const a3 = await eidsPorTexto(A);
  ok(a3.length === 4 && validos(a3) && unicos(a3) && a3.every(([, e]) => !a2.some(([, e2]) => e2 === e)), 'histórico antigo (sem eid) ganha eid novo ao abrir');
  const guardado = await A.ver(async () => (await idbGet('vox_history')).map(it => it.eid).sort());
  ok(igual(guardado, a3.map(x => x[1]).sort()), 'e o eid novo já fica gravado (não muda na próxima abertura)');
  await recarregar(A);
  ok(igual([...a3].sort(), [...(await eidsPorTexto(A))].sort()), 'abrir de novo mantém os mesmos eid');
  // Os outros mundos: um aberto ganha eid; um trancado (lista cifrada) fica intacto.
  const mundos = await A.ver(async () => {
    VOX_LS.set('vox_mundos', JSON.stringify([{ id: VOX_MUNDO_RAIZ, nome: 'Meu espaço', desc: '' }, { id: 'mEspA', nome: 'Aberto', desc: '' }, { id: 'mEspT', nome: 'Trancado', desc: '' }]));
    VOX_LS.rem('vox_esp_ids_mundos');
    await _idbSetBruto('vox_history__mEspA', [{ text: 'um', dt: '2026-01-01T00:00:00.000Z' }, { text: 'dois', dt: '2026-01-02T00:00:00.000Z', eid: 'cxxxxxxxxxxxxxxxx' }, { text: 'tres', dt: '2026-01-03T00:00:00.000Z', eid: 'cxxxxxxxxxxxxxxxx' }]);
    await _idbSetBruto('vox_history__mEspT', { __cofre: 1, iv: 'x', ct: 'y' });
    await _espIdsNosOutrosMundos();
    const aberto = await _idbGetBruto('vox_history__mEspA'), tranc = await _idbGetBruto('vox_history__mEspT');
    const feitos = JSON.parse(VOX_LS.get('vox_esp_ids_mundos') || '[]');
    return { eids: aberto.map(it => it.eid), tranc, feitos };
  });
  ok(mundos.eids.length === 3 && mundos.eids.every(e => /^c[0-9a-z]{16}$/.test(e)) && new Set(mundos.eids).size === 3 && mundos.eids[1] === 'cxxxxxxxxxxxxxxxx',
    'mundo fechado ganha eid, mantém o que tinha e desfaz o repetido');
  ok(mundos.tranc && mundos.tranc.__cofre === 1 && !('eid' in mundos.tranc), 'mundo trancado não é tocado');
  ok(mundos.feitos.includes('mEspA') && !mundos.feitos.includes('mEspT'), 'só o mundo aberto fica marcado como feito');
  // O eid viaja no pacote de mundo, igual.
  const pacote = await A.ver(async () => {
    const p = await _mundoColetarPacoteComEscopo(new Set(folders.map(f => f.id)), new Set(_historyCache.map(it => it.dt)));
    return { ...p, fotos: [] };
  });
  await B.ver(async p => { await _mundoImportarPacote(p); await new Promise(r => setTimeout(r, 300)); }, pacote);
  const b1 = await eidsPorTexto(B);
  ok(a3.every(([t, e]) => b1.some(([t2, e2]) => t2 === t && e2 === e)), 'no outro aparelho, cada card chega com o mesmo eid');
  // Uma versão diferente do mesmo card (mesmo eid, outro texto) entra com eid novo.
  await B.ver(async p => {
    p.itens = [{ ...p.itens[0], text: p.itens[0].text + ' (outra versão)' }];
    await _mundoImportarPacote(p); await new Promise(r => setTimeout(r, 300));
  }, pacote);
  const b2 = await eidsPorTexto(B);
  ok(b2.length === b1.length + 1 && unicos(b2), 'versão diferente que chega com eid repetido ganha um novo');
  // Backup importado por cima: mesma regra.
  await B.ver(async h => { await _restaurarCards([{ ...h[0], text: 'Do backup, com eid repetido.', dt: '2026-02-02T00:00:00.000Z' }]); }, await A.ver(() => _historyCache));
  const b3 = await eidsPorTexto(B);
  ok(b3.length === b2.length + 1 && unicos(b3) && validos(b3), 'backup com eid repetido também ganha um novo');
  // Card novo comum também nasce com eid.
  await B.ver(() => { addCard('Nota nova.', null, 0, 'texto', '', true); saveHistory(); });
  const b4 = await eidsPorTexto(B);
  ok(b4.length === b3.length + 1 && validos(b4) && unicos(b4), 'card novo nasce com eid');
}

// ── Testes do Espelho (fase 1): o clone de verdade, M2 a M10 ──
// A = computador (a Base), B = celular (o destino). Cada teste abre os dois do zero.

// Registra os eventos 'vox-esp' numa lista da página (e no sessionStorage, que
// sobrevive ao recarregar do destino no fim do clone).
const ouvir = X => X.ver(() => {
  if (!window.__esp) window.__esp = [];
  if (window.__espOuvindo) return;
  window.__espOuvindo = 1;
  window.addEventListener('vox-esp', e => { window.__esp.push(e.detail); try { sessionStorage.setItem('__esp', JSON.stringify(window.__esp)); } catch (_) {} });
});
const eventos = X => X.ver(() => window.__esp || []);
async function conectar(A, B) {
  await ouvir(A); await ouvir(B);
  const cod = await B.ver(async () => (await VoxEsp.esperarOutro()).codigo);
  await A.ver(async c => { await VoxEsp.chamarOutro(c); return true; }, cod);
  const ok1 = await esperar(async () => (await eventos(A)).some(e => e.tipo === 'medida') && (await eventos(B)).some(e => e.tipo === 'medida'), 30000);
  return !!ok1;
}
// Os dois clicam em Clonar com a Base em A. O destino (B) recarrega no fim:
// o resultado dele vai para o localStorage para sobreviver ao recarregar.
async function clonar(A, B, opc = {}) {
  const plano = await A.ver(o => {
    const m = window.__esp.filter(e => e.tipo === 'medida').pop();
    return VoxEsp.planejar(m.aqui, o.outro ? { ...m.outro, ...o.outro } : m.outro, 'aqui');
  }, opc);
  await B.ver(() => { localStorage.removeItem('__res'); });
  const recarga = B.page.waitForEvent('load', { timeout: 180000 }).catch(() => null);
  const rB = B.ver(p => { VoxEsp.clonar(null, p).then(r => localStorage.setItem('__res', JSON.stringify(r))); return true; }, plano);
  if (opc.antesDeA) await opc.antesDeA();
  const rA = await A.ver(p => VoxEsp.clonar(null, p), plano);
  await rB;
  let resB = null;
  if (rA.ok || opc.esperaRecarga) {
    await recarga;
    await B.page.waitForFunction(() => typeof addCard === 'function' && Array.isArray(_historyCache), null, { timeout: 30000 });
    await B.page.waitForTimeout(1500);
  } else await dorme(1500);
  resB = await B.ver(() => JSON.parse(localStorage.getItem('__res') || 'null'));
  return { plano, rA, resB };
}
// Retrato de todos os mundos deste aparelho, cru (o trancado sai como está).
const retrato = X => X.ver(async () => {
  const ch = (id, k) => id === VOX_MUNDO_RAIZ ? k : k + '__' + id;
  const r = {};
  for (const m of _mundosLista()) {
    const h = await _idbGetBruto(ch(m.id, 'vox_history'));
    let f = []; try { f = JSON.parse(VOX_LS.get(ch(m.id, 'vox_folders')) || '[]'); } catch (e) {}
    r[m.id] = {
      nome: m.nome,
      trancado: !!(h && h.__cofre),
      cofre: VOX_LS.get('vox_cofre__' + m.id),
      cards: Array.isArray(h) ? h.filter(it => !it.del).map(it => [(it.text || '').slice(0, 40), it.eid, it.folder || '']).sort() : null,
      cru: h && h.__cofre ? h.c : null,
      pastas: f.map(x => [x.id, x.name, x.parentId || null]).sort(),
    };
  }
  return r;
});
const fotosDe = X => X.ver(async () => (await _espMotor._espFotosListar()).sort());
const bytesFotos = (X, ks) => X.ver(async ks => {
  let n = 0;
  for (const k of ks) { const b = await _imgCarregarBruto(k); n += b ? b.size : -1e9; }
  return n;
}, ks);

// A Base de exemplo: o mundo de sempre (com fotos), um segundo mundo e um trancado.
async function semearBase(A) {
  await A.semear(SEMENTE);
  await A.ver(async () => {
    const l = _mundosLista();
    l.push({ id: 'mEsp2', nome: 'Viagem', desc: '' }, { id: 'mEspT', nome: 'Diário secreto', desc: '' });
    VOX_LS.set('vox_mundos', JSON.stringify(l));
    await _idbSetBruto('vox_history__mEsp2', [
      { text: 'Passagens compradas para março.', dt: '2026-03-01T10:00:00.000Z', eid: 'cviagem0000000001', folder: 'fV1', tags: ['#viagem'] },
      { text: 'Hotel perto da praia.', dt: '2026-03-02T10:00:00.000Z', eid: 'cviagem0000000002', folder: '', tags: [] },
    ]);
    VOX_LS.set('vox_folders__mEsp2', JSON.stringify([{ id: 'fV1', name: 'Roteiro', parentId: null }]));
    // Mundo trancado feito à mão, com a mesma receita do cofre (poucas voltas, para o teste ser rápido).
    const dek = crypto.getRandomValues(new Uint8Array(32));
    const cofre = { v: 1, criadoEm: Date.now(), pass: await _cofreEnvelopar(dek, 'senha-teste', 1000), code: await _cofreEnvelopar(dek, _cofreNormalizar('ABCD1234'), 1000) };
    const k = await _cofreImportar(dek), iv = crypto.getRandomValues(new Uint8Array(12));
    const claro = new TextEncoder().encode(JSON.stringify([{ text: 'Segredo guardado.', dt: '2026-04-01T10:00:00.000Z', eid: 'csegredo000000001' }]));
    const ct = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, k, claro));
    await _idbSetBruto('vox_history__mEspT', { __cofre: 1, i: _b64uEnc(iv), c: _b64uEnc(ct) });
    VOX_LS.set('vox_cofre__mEspT', JSON.stringify(cofre));
  });
}
const abrirTrancado = X => X.ver(async () => {
  const cofre = JSON.parse(VOX_LS.get('vox_cofre__mEspT') || 'null'); if (!cofre) return null;
  const dek = await _cofreDesenvelopar(cofre.pass, 'senha-teste');
  const k = await _cofreImportar(dek), h = await _idbGetBruto('vox_history__mEspT');
  const u8 = new Uint8Array(await crypto.subtle.decrypt({ name: 'AES-GCM', iv: _b64uDec(h.i) }, k, _b64uDec(h.c)));
  return JSON.parse(new TextDecoder().decode(u8)).map(it => it.text);
});

async function cloneCompleto({ A, B, ok }) {
  await semearBase(A);
  const fam0 = await A.ver(() => ({ eu: VoxEsp.eu(), fam: VoxEsp.familia(), lim: VoxEsp.limite(), falso: VoxEsp.falso }));
  ok(!fam0.falso, 'VoxEsp.falso = false: o motor de verdade está pendurado');
  ok(fam0.fam.length === 1 && fam0.fam[0].id === fam0.eu.id && fam0.fam[0].papel === 'base' && Object.keys(fam0.fam[0]).sort().join(',') === 'id,jeito,nome,papel,tipo,vistoEm', 'família começa só comigo, com os campos do contrato');
  ok(fam0.lim.usados === 1 && fam0.lim.maximo === 2 && fam0.lim.plano === 'gratis', 'limite() grátis: 1 de 2 (21/12: grátis 2, Pro 6)');
  ok(await conectar(A, B), 'os dois se encontram pela ponte e trocam a medida');
  const ev = await eventos(A);
  const con = ev.find(e => e.tipo === 'conectado'), med = ev.filter(e => e.tipo === 'medida').pop();
  ok(con && con.outro && con.outro.id && con.outro.nome, 'evento conectado com o outro: ' + (con && con.outro.nome));
  ok(med.aqui.aproximado && med.aqui.mundos === 3 && med.aqui.cards === 6 && med.aqui.fotos === 3 && med.aqui.trancados === 1, `medirAqui conta 3 mundos, 6 cards, 3 fotos, 1 trancado (${med.aqui.mundos}/${med.aqui.cards}/${med.aqui.fotos}/${med.aqui.trancados})`);
  const antesA = await retrato(A), fotosA = await fotosDe(A);
  const { plano, rA, resB } = await clonar(A, B);
  ok(plano.baseId === 'aqui' && plano.cabe !== 'nao' && plano.linhas.length === 3, `planejar: Base aqui, ${plano.cabe}`);
  ok(rA.ok && resB && resB.ok && rA.reciboId === resB.reciboId, 'clone terminou dos dois lados com o mesmo recibo');
  const evA = await eventos(A);
  const etapas = [...new Set(evA.filter(e => e.tipo === 'progresso').map(e => e.etapa))].join(',');
  ok(etapas === 'copia,textos,miniaturas,fotos,conferindo', 'passou pelas 5 etapas: ' + etapas);
  const depB = await retrato(B), fotosB = await fotosDe(B);
  ok(Object.keys(antesA).every(id => depB[id]), 'os 3 mundos chegaram: ' + Object.keys(depB).join(', '));
  ok(['m1', 'mEsp2'].every(id => JSON.stringify(depB[id].cards) === JSON.stringify(antesA[id].cards) && JSON.stringify(depB[id].pastas) === JSON.stringify(antesA[id].pastas)), 'cards (com eid) e pastas iguais nos mundos abertos');
  ok(depB.mEspT.trancado && depB.mEspT.cru === antesA.mEspT.cru && depB.mEspT.cofre === antesA.mEspT.cofre, 'o mundo trancado chegou cifrado, igual');
  ok(fotosA.every(k => fotosB.includes(k)) && await bytesFotos(B, fotosA) === await bytesFotos(A, fotosA), `as ${fotosA.length} fotos chegaram com os mesmos bytes`);
  const recA = await A.ver(() => VoxEsp.recibos()), recB = await B.ver(() => VoxEsp.recibos());
  ok(recA[0] && recA[0].conferido && recA[0].papel === 'base' && recB[0] && recB[0].conferido && recB[0].papel === 'destino' && recB[0].cards === 6, 'recibo conferido nos dois (6 cards)');
  const famA = await A.ver(() => VoxEsp.familia()), famB = await B.ver(() => VoxEsp.familia());
  ok(famA.length === 2 && famB.length === 2 && famB.find(x => x.papel === 'base').id === fam0.eu.id, 'os dois viraram família, com a Base em A');
  // Abrir o mundo clonado no destino mostra os cards.
  await B.ver(() => { VOX_LS.set('vox_mundo_ativo', 'mEsp2'); location.reload(); }).catch(() => {});
  await B.page.waitForFunction(() => typeof addCard === 'function' && Array.isArray(_historyCache) && _mundoAtivo === 'mEsp2', null, { timeout: 30000 });
  await B.page.waitForTimeout(1200);
  const vistos = await B.ver(() => [...document.querySelectorAll('#cardsList .card textarea')].map(t => t.value).sort());
  ok(vistos.includes('Hotel perto da praia.') && vistos.includes('Passagens compradas para março.'), 'no destino, abrir o mundo Viagem mostra os cards');
}

async function wifiCaindo({ A, B, ok }) {
  await semearBase(A);
  ok(await conectar(A, B), 'encontro');
  // Derruba o Wi-Fi assim que a primeira foto chegar no destino.
  await B.ver(() => {
    window.addEventListener('vox-esp', e => {
      const d = e.detail;
      if (d.tipo === 'progresso' && d.etapa === 'fotos' && d.fotosProntas === 1 && !window.__caiu) { window.__caiu = 1; VoxEsp.conexao().pc.close(); }
    });
  });
  const r1 = await clonar(A, B);
  const fA = (await eventos(A)).find(e => e.tipo === 'falhou'), fB = (await eventos(B)).find(e => e.tipo === 'falhou');
  ok(!r1.rA.ok && fA && fA.motivo === 'rede' && fA.podeRetomar, 'na Base: falhou/rede com retomada');
  ok(fB && fB.motivo === 'rede' && fB.podeRetomar, 'no destino: falhou/rede com retomada');
  const meio = await B.ver(() => ({ andando: JSON.parse(VOX_LS.get('vox_esp_andando') || 'null'), mundos: _mundosLista().length }));
  ok(meio.andando && meio.andando.fotosNovas.length === 1 && meio.mundos === 1, 'o destino guardou a foto que chegou e ainda não mexeu nos mundos');
  // Encontra de novo e clona: continua de onde parou.
  await A.ver(() => { window.__esp = []; }); await B.ver(() => { window.__esp = []; });
  ok(await conectar(A, B), 'encontro de novo');
  const r2 = await clonar(A, B);
  ok(r2.rA.ok && r2.resB && r2.resB.ok, 'o clone retomado termina');
  const fotosEv = (await eventos(A)).filter(e => e.tipo === 'progresso' && e.etapa === 'fotos').pop();
  ok(fotosEv && fotosEv.fotosTotal === 2, 'na retomada só vieram as 2 fotos que faltavam (' + (fotosEv && fotosEv.fotosTotal) + ')');
  const a = await retrato(A), b = await retrato(B);
  ok(JSON.stringify(a.m1.cards) === JSON.stringify(b.m1.cards), 'nenhum card repetido nem faltando');
  const fa = await fotosDe(A), fb = await fotosDe(B);
  ok(fa.every(k => fb.includes(k)), 'as 3 fotos estão lá');
}

async function mundoComSenha({ A, B, ok }) {
  await semearBase(A);
  ok(await conectar(A, B), 'encontro');
  const r = await clonar(A, B);
  ok(r.rA.ok, 'clone ok');
  const textos = await abrirTrancado(B);
  ok(textos && textos[0] === 'Segredo guardado.', 'no destino, a mesma senha abre o mundo trancado: ' + JSON.stringify(textos));
  const nome = await B.ver(() => (_mundosLista().find(m => m.id === 'mEspT') || {}).nome);
  ok(nome === 'Diário secreto', 'com o mesmo nome');
}

async function destinoComCards({ A, B, ok }) {
  await semearBase(A);
  await B.semear({ pastas: [{ id: 'fB1', nome: 'Coisas do B' }, { id: 'fEsp1', nome: 'Pasta do B com id igual' }], cards: [{ texto: 'Nota do B na pasta.', pasta: 'fB1' }, { texto: 'Nota solta do B.' }, { texto: 'Na pasta de id igual.', pasta: 'fEsp1' }] });
  const antesB = await retrato(B);
  ok(await conectar(A, B), 'encontro');
  const r = await clonar(A, B);
  ok(r.rA.ok, 'clone ok');
  const b = (await retrato(B)).m1, a = await retrato(A);
  const ab = b.pastas.find(p => p[1] === 'Guardado de antes');
  ok(!!ab && ab[2] === null, 'nasceu a pasta "Guardado de antes" na raiz');
  const coisas = b.pastas.find(p => p[1] === 'Coisas do B'), igual = b.pastas.find(p => p[1] === 'Pasta do B com id igual');
  ok(coisas && coisas[2] === ab[0] && igual && igual[2] === ab[0] && igual[0] !== 'fEsp1', 'as pastas do B foram para dentro dela (a de id igual ganhou outro id)');
  const doB = antesB.m1.cards.map(c => c[0]);
  ok(doB.every(t => b.cards.some(c => c[0] === t)), 'nenhuma nota do B se perdeu');
  ok(b.cards.find(c => c[0] === 'Nota solta do B.')[2] === ab[0] && b.cards.find(c => c[0] === 'Na pasta de id igual.')[2] === igual[0], 'a nota solta foi para "Antes da Base" e a da pasta de id igual seguiu a pasta');
  ok(a.m1.cards.every(c => b.cards.some(x => x[0] === c[0] && x[1] === c[1])), 'e as notas da Base chegaram com o mesmo eid');
  ok(new Set(b.cards.map(c => c[1])).size === b.cards.length, 'nenhum eid repetido no destino');
  // Clonar de novo não duplica: o que é igual ao da Base não vai de novo para "Antes da Base".
  await A.ver(() => { window.__esp = []; }); await B.ver(() => { window.__esp = []; });
  ok(await conectar(A, B), 'encontro de novo');
  const r2 = await clonar(A, B);
  const b2 = (await retrato(B)).m1;
  ok(r2.rA.ok && a.m1.cards.every(c => b2.cards.filter(x => x[1] === c[1]).length === 1) && b2.cards.length === b.cards.length, `clonar de novo não repete nenhuma nota (${b2.cards.length} = ${b.cards.length})`);
  ok(b2.pastas.filter(p => p[1] === 'Guardado de antes').length === 1 && b2.pastas.length === b.pastas.length, `nem pasta: "Antes da Base" continua uma só (${b2.pastas.length} = ${b.pastas.length})`);
}

async function desfazer({ A, B, ok }) {
  await semearBase(A);
  await B.semear({ pastas: [{ id: 'fB1', nome: 'Coisas do B' }], cards: [{ texto: 'Nota do B.', pasta: 'fB1', fotos: 1 }] });
  const antes = await retrato(B), fotosAntes = await fotosDe(B);
  ok(await conectar(A, B), 'encontro');
  const r = await clonar(A, B);
  ok(r.rA.ok, 'clone ok');
  ok(Object.keys(await retrato(B)).length === 3, 'o destino ficou com os 3 mundos');
  const naoPodeNaBase = await A.ver(id => VoxEsp.desfazer(id), r.rA.reciboId);
  ok(!naoPodeNaBase.ok && naoPodeNaBase.motivo === 'base', 'na Base, o Desfazer não mexe em nada (' + naoPodeNaBase.motivo + ')');
  const recarga = B.page.waitForEvent('load', { timeout: 60000 }).catch(() => null);
  const d = await B.ver(id => VoxEsp.desfazer(id), r.resB.reciboId);
  ok(d.ok, 'Desfazer no destino responde ok');
  await recarga;
  await B.page.waitForFunction(() => typeof addCard === 'function' && Array.isArray(_historyCache), null, { timeout: 30000 });
  await B.page.waitForTimeout(1200);
  const depois = await retrato(B), fotosDepois = await fotosDe(B);
  ok(JSON.stringify(depois) === JSON.stringify(antes), 'o destino voltou exatamente como estava (mundos, cards, pastas)');
  ok(JSON.stringify(fotosDepois) === JSON.stringify(fotosAntes), 'e as fotos que o clone trouxe foram embora (' + fotosDepois.length + ')');
  const rec = await B.ver(() => VoxEsp.recibos()[0]);
  ok(rec && rec.desfeito, 'o recibo fica marcado como desfeito');
}

async function naoCabe({ A, B, ok }) {
  await semearBase(A);
  const antes = await retrato(B);
  ok(await conectar(A, B), 'encontro');
  const r = await clonar(A, B, { outro: { cotaGB: 0.0001, usadoGB: 0.00009 } });
  ok(r.plano.cabe === 'nao', 'planejar diz "não cabe"');
  ok(!r.rA.ok && r.rA.motivo === 'espaco', 'clonar responde falhou/espaco');
  const f = (await eventos(A)).find(e => e.tipo === 'falhou');
  ok(f && f.motivo === 'espaco' && !f.podeRetomar, 'evento falhou/espaco sem retomada');
  ok(JSON.stringify(await retrato(B)) === JSON.stringify(antes), 'o destino ficou intacto');
}

async function passarDoLimite({ A, B, ok }) {
  await semearBase(A);
  // 21/12: grátis 2 aparelhos (Pro 6); o destino já tem 1 outro + ele mesmo
  await B.ver(() => VOX_LS.set('vox_esp_familia', JSON.stringify(Array.from({ length: 1 }, (_, i) => ({ id: 'aoutro' + i, nome: 'Tablet antigo ' + i, tipo: 'tablet', papel: i ? 'membro' : 'base', jeito: 'tudo', vistoEm: 1, mudouEm: 1 })))));
  const lim = await B.ver(() => VoxEsp.limite());
  ok(lim.usados === 2 && lim.maximo === 2, 'o destino já está com 2 de 2');
  const antes = await retrato(B);
  ok(await conectar(A, B), 'encontro');
  const r = await clonar(A, B);
  ok(!r.rA.ok && r.rA.motivo === 'limite', 'na Base: falhou/limite (' + r.rA.motivo + ')');
  ok(r.resB && !r.resB.ok && r.resB.motivo === 'limite', 'no destino: falhou/limite');
  ok(JSON.stringify(await retrato(B)) === JSON.stringify(antes) && (await A.ver(() => VoxEsp.familia().length)) === 1, 'nada mudou, e ninguém entrou na família');
}

// ── Fases 2 a 4 (M11 a M20) ──
// Foto grande de mentira (ruído: não comprime), para a miniatura ter o que diminuir.
const fotoGrande = (X, pasta, texto, lado = 1400) => X.ver(async o => {
  const c = document.createElement('canvas'); c.width = o.lado; c.height = Math.round(o.lado * 0.75);
  const g = c.getContext('2d'), d = g.createImageData(c.width, c.height);
  for (let i = 0; i < d.data.length; i += 4) { d.data[i] = Math.random() * 255; d.data[i + 1] = Math.random() * 255; d.data[i + 2] = (i / 4) % 255; d.data[i + 3] = 255; }
  g.putImageData(d, 0, 0);
  const blob = await new Promise(r => c.toBlob(r, 'image/jpeg', 0.92));
  const k = await imgSalvar(blob, c.width, c.height);
  addCard(o.texto, null, 0, 'texto', '', true, null, new Date(Date.UTC(2026, 10, 2, 9, 0, 0)).toISOString(), [], '', 'livre', false, o.pasta, '[]', [{ k, w: c.width, h: c.height }]);
  saveHistory(); await new Promise(r => setTimeout(r, 300));
  return { k, bytes: blob.size };
}, { pasta, texto, lado });
const eidDe = (X, comeco) => X.ver(c => { saveHistory(); const it = _historyCache.find(x => (x.text || '').startsWith(c)); return it && it.eid; }, comeco);
const cardDe = (X, eid) => X.ver(e => { saveHistory(); return _historyCache.find(x => x.eid === e) || null; }, eid);
// Muda o texto de um card como a pessoa (sem o evento de digitar, a não ser que peça).
const editar = (X, eid, f, digitar) => X.ver(o => {
  const c = document.querySelector(`#cardsList .card[data-eid="${o.eid}"]`), ta = c.querySelector('textarea');
  ta.value = new Function('t', 'return ' + o.f)(ta.value);
  if (o.digitar) { ta.focus(); ta.dispatchEvent(new Event('input', { bubbles: true })); }
  saveHistory(); return ta.value;
}, { eid, f: f.toString().replace(/^t\s*=>\s*/, ''), digitar: !!digitar });
const recarregarEsperar = async X => { await X.page.reload(); await X.page.waitForFunction(() => typeof addCard === 'function' && Array.isArray(_historyCache), null, { timeout: 30000 }); await X.page.waitForTimeout(1500); };

async function miniEPastas({ A, ok }) {
  await A.semear(SEMENTE);
  const g = await fotoGrande(A, 'fEsp2', 'Planta da casa, foto grande.');
  const m = await A.ver(() => VoxEsp.medirPastas());
  const p1 = m.pastas.find(p => p.id === 'fEsp1'), p2 = m.pastas.find(p => p.id === 'fEsp2');
  ok(p1 && p2 && p1.cards === 2 && p2.cards === 2 && p1.comFilhas.cards === 4 && m.semPasta.cards === 1 && m.total.cards === 5, `M14 cards por pasta: Obra ${p1 && p1.cards} (com a filha ${p1 && p1.comFilhas.cards}), Orçamentos ${p2 && p2.cards}, soltas ${m.semPasta.cards}`);
  ok(p2.fotos === 3 && p1.comFilhas.fotos === 4 && p2.bytesFotos > g.bytes && p1.comFilhas.bytesFotos >= p2.bytesFotos && p1.bytesTexto > 0, `M14 fotos e bytes: Orçamentos ${p2.fotos} fotos, ${p2.bytesFotos} bytes`);
  const mi = await A.ver(async k => { const r = await VoxEsp.miniatura(k); const r2 = await VoxEsp.miniatura(k); return { w: r.w, h: r.h, bytes: r.buf.byteLength, mini: r.mini, mime: r.mime, igual: r2.buf.byteLength === r.buf.byteLength }; }, g.k);
  ok(mi.mini && mi.w <= 320 && mi.h <= 320 && mi.bytes <= 25000 && mi.mime === 'image/jpeg' && mi.igual, `M11 miniatura de ${Math.round(g.bytes / 1024)} KB virou ${mi.w}x${mi.h}, ${Math.round(mi.bytes / 1024)} KB (guardada: a segunda vez vem pronta)`);
  const pequena = await A.ver(async () => { const k = _historyCache.find(x => x.images && x.images.length && x.images[0].w === 64).images[0].k; const r = await VoxEsp.miniatura(k); return r && !r.mini; });
  ok(pequena, 'M11 foto que já é pequena vai como está');
  const lista = await A.ver(async () => (await _espMotor._espFotosListar()).filter(k => /^espmini_/.test(k)).length);
  ok(lista === 0, 'a miniatura não entra na lista de fotos (não é clonada como foto)');
}

async function recorteETrazer({ A, B, ok }) {
  await semearBase(A);
  const g = await fotoGrande(A, 'fEsp2', 'Planta da casa, foto grande.');
  const eB = await B.ver(() => VoxEsp.eu());
  await B.ver(id => { VoxEsp.definirJeito(id, 'mini'); VoxEsp.definirRecorte(id, { mundos: { m1: { pastas: ['fEsp1'] } } }); }, eB.id);
  ok(await conectar(A, B), 'encontro');
  const { rA, resB } = await clonar(A, B);
  ok(rA.ok && resB && resB.ok, 'clone com recorte terminou');
  const h = await B.ver(async () => ({ m1: await _idbGetBruto('vox_history'), v: await _idbGetBruto('vox_history__mEsp2'), t: await _idbGetBruto('vox_history__mEspT') }));
  const cheio = h.m1.filter(it => !it.fantasma).map(it => it.text.slice(0, 20)).sort(), fant = h.m1.filter(it => it.fantasma);
  ok(cheio.length === 4 && fant.length === 1 && fant[0].text.startsWith('Lista de compras'), `M12 recorte "Obra da casa" (com a filha): ${cheio.length} cards inteiros, ${fant.length} fantasma`);
  ok(h.v.length === 2 && h.v.every(it => it.fantasma && it.eid), 'M12 o mundo fora do recorte chegou como fantasma (título e eid)');
  ok(h.t && h.t.__cofre, 'mundo trancado vai inteiro (cifrado)');
  const mi = await B.ver(async k => ({ mini: VoxEsp.ehMiniatura(k), bytes: (await _espMotor._espFotoLer(k)).buf.byteLength }), g.k);
  ok(mi.mini && mi.bytes <= 25000, `M12 jeito "mini": a foto grande chegou em miniatura (${Math.round(mi.bytes / 1024)} KB de ${Math.round(g.bytes / 1024)} KB)`);
  ok(await conectar(A, B), 'encontro de novo');
  const eidF = h.v[0].eid;
  const r1 = await B.ver(e => VoxEsp.trazer({ eid: e, mundoId: 'mEsp2' }), eidF);
  const depois = await B.ver(async e => (await _idbGetBruto('vox_history__mEsp2')).find(it => it.eid === e), eidF);
  ok(r1.ok && depois && !depois.fantasma && depois.text === h.v[0].text, 'M13 trazer o card fantasma: veio inteiro da Base');
  const r2 = await B.ver(k => VoxEsp.trazer({ k }), g.k);
  const f2 = await B.ver(async k => ({ mini: VoxEsp.ehMiniatura(k), bytes: (await _espMotor._espFotoLer(k)).buf.byteLength }), g.k);
  ok(r2.ok && !f2.mini && f2.bytes === g.bytes, `M13 trazer a foto inteira (${Math.round(f2.bytes / 1024)} KB)`);
  await A.ver(() => VoxEsp.desligar());
  await esperar(() => B.ver(() => !VoxEsp.conexao()), 15000);
  const r3 = await B.ver(e => VoxEsp.trazer({ eid: e }), h.v[1].eid);
  ok(!r3.ok && r3.motivo === 'base_fechada', 'M13 Base fechada: responde base_fechada');
}

async function atualizarJuntar({ A, B, ok }) {
  await A.semear({ cards: [
    { texto: 'Mercado\nleite\npão\novos' },
    { texto: 'Reunião\nfalar do prazo' },
    { texto: 'Viagem\nsaída às 8\nlevar casaco' },
    { texto: 'Apagar depois\nnada' },
    { texto: 'Escrevendo\nlinha um' },
  ] });
  ok(await conectar(A, B), 'encontro');
  const c = await clonar(A, B);
  ok(c.rA.ok && c.resB && c.resB.ok, 'clone');
  const e = {}; for (const [n, t] of [['m', 'Mercado'], ['r', 'Reunião'], ['v', 'Viagem'], ['a', 'Apagar'], ['w', 'Escrevendo']]) e[n] = await eidDe(A, t);
  const v0 = await cardDe(A, e.m);
  ok(v0.ver && Object.values(v0.ver)[0] === 1 && (await cardDe(B, e.m)).ver[Object.keys(v0.ver)[0]] === 1, 'M15 cada card tem a versão de quem escreveu, e o clone leva igual');
  // A e B mexem em linhas diferentes do mesmo card; tags num, texto no outro; a mesma linha nos dois.
  await editar(A, e.m, t => t.replace('leite', 'leite sem lactose'));
  await editar(B, e.m, t => t.replace('ovos', 'ovos caipira'));
  await A.ver(id => { const c = document.querySelector(`.card[data-eid="${id}"]`); c.dataset.tags = '#trabalho'; saveHistory(); }, e.r);
  await editar(B, e.r, t => t + '\nlevar o notebook');
  await editar(A, e.v, t => t.replace('saída às 8', 'saída às 7'));
  await editar(B, e.v, t => t.replace('saída às 8', 'saída às 9'));
  ok((await cardDe(A, e.m)).ver[Object.keys(v0.ver)[0]] === 2, 'M15 editar aqui aumenta só a minha conta');
  await A.ver(id => { document.querySelector(`.card[data-eid="${id}"]`).remove(); saveHistory(); }, e.a);
  await B.ver(() => { addCard('Nota nova do celular', null, 0, 'texto', '', true); saveHistory(); });
  await editar(A, e.w, t => t + '\nlinha dois de A');
  ok(await conectar(A, B), 'encontro de novo');
  const rel = await A.ver(() => VoxEsp.relatorio());
  ok(rel && rel.total.mudaramNosDois === 3 && rel.total.novos.la === 1 && rel.total.precisamDeVoce === 1 && rel.total.maisNovos.aqui === 1, `M16 relatório antes: ${JSON.stringify(rel && rel.total)}`);
  await B.ver(id => { const ta = document.querySelector(`.card[data-eid="${id}"] textarea`); ta.focus(); ta.dispatchEvent(new Event('input', { bubbles: true })); }, e.w);
  const [ra, rb] = await Promise.all([A.ver(() => VoxEsp.atualizar()), B.ver(() => VoxEsp.atualizar())]);
  ok(ra.ok && rb.ok, 'Atualizar terminou dos dois lados');
  const mA = (await cardDe(A, e.m)).text, mB = (await cardDe(B, e.m)).text;
  ok(mA === 'Mercado\nleite sem lactose\npão\novos caipira' && mB === mA, 'M16 linhas diferentes do mesmo card: juntou sozinho nos dois');
  const rA2 = await cardDe(A, e.r), rB2 = await cardDe(B, e.r);
  ok(rA2.text.endsWith('levar o notebook') && rA2.tags.includes('#trabalho') && rB2.tags.includes('#trabalho') && rB2.text === rA2.text, 'M16 tag num aparelho e texto no outro: os dois ficam');
  ok(ra.conflitos.includes(e.v) && rb.conflitos.includes(e.v) && (await cardDe(A, e.v)).text.includes('às 7') && (await cardDe(B, e.v)).text.includes('às 9'), 'M16 a mesma linha nos dois: vira "precisa de você", cada um fica com o seu');
  const cmp = await B.ver(id => VoxEsp.comparar(id), e.v);
  ok(cmp && cmp.eid === e.v && cmp.titulo.k === 'igual' && cmp.partes.some(p => p.k === 'dois' && p.a.includes('às 9') && p.b.includes('às 7')) && cmp.b.id && cmp.a.nome, 'M16 comparar() no formato da tela T13');
  const iDois = cmp.partes.findIndex(p => p.k === 'dois');
  const jn = await B.ver(o => VoxEsp.juntar(o.id, o.esc), { id: e.v, esc: cmp.partes.map((p, i) => i === iDois ? 'b' : null) });
  ok(jn.ok && (await cardDe(B, e.v)).text.includes('às 7') && jn.guardados.some(g => g.t.includes('às 9')), 'M16 juntar(): fica a escolhida, a outra vai para Guardados');
  const del = await cardDe(B, e.a);
  ok(del && del.del === 1, 'M17 apagado de vez em A foi para a lixeira de B');
  ok((await eidDe(A, 'Nota nova do celular')), 'card novo de B chegou em A');
  const wB = await cardDe(B, e.w);
  ok(rb.rascunhos.includes(e.w) && !wB.text.includes('linha dois de A') && (await B.ver(() => VoxEsp.conflitos())).some(x => x.eid === e.w && x.rascunho), 'M18 card que B estava escrevendo não foi trocado: virou rascunho para comparar');
  // Desfazer a junção volta o conflito; juntar de novo; e o próximo Atualizar leva a escolha para A.
  const dj = await B.ver(id => VoxEsp.desfazerJuncao(id), jn.juncaoId);
  ok(dj.ok && (await cardDe(B, e.v)).text.includes('às 9') && (await B.ver(() => VoxEsp.conflitos())).some(x => x.eid === e.v), 'M16 desfazerJuncao(): volta como estava');
  await B.ver(o => VoxEsp.juntar(o.id, o.esc), { id: e.v, esc: cmp.partes.map((p, i) => i === iDois ? 'b' : null) });
  await B.ver(() => document.activeElement && document.activeElement.blur());
  await dorme(8200);
  const [ra2, rb2] = await Promise.all([A.ver(() => VoxEsp.atualizar()), B.ver(() => VoxEsp.atualizar())]);
  ok(ra2.ok && rb2.ok && (await cardDe(A, e.v)).text === (await cardDe(B, e.v)).text && (await cardDe(A, e.v)).text.includes('às 7') && !ra2.conflitos.includes(e.v), 'o segundo Atualizar leva a escolha de B para A');
  ok((await cardDe(B, e.w)).text.includes('linha dois de A') && !(await B.ver(() => VoxEsp.conflitos())).some(x => x.eid === e.w), 'M18 depois que B parou de escrever, o card de A chegou (e o rascunho saiu da lista)');
}

// v2 · 6/11: dois aparelhos que nunca se viram juntam pelo Atualizar, do jeito
// do Windows: pasta de mesmo nome soma, card igual fica um, título repetido e
// mundo de mesmo nome ganham "(2)" — e os dois aparelhos chegam ao MESMO nome.
async function juntarWindows({ A, B, ok }) {
  await A.ver(() => { const e = VoxEsp.eu(); VoxEsp.tornarBase(e.id); return true; });
  await A.semear({ pastas: [{ id: 'fA1', nome: 'Trabalho' }], cards: [
    { texto: 'Casa\ntem quintal' }, { texto: 'Igual nos dois\nmesmo texto' }, { texto: 'Relatório\nversão do A', pasta: 'fA1' } ] });
  await B.semear({ pastas: [{ id: 'fB1', nome: 'Trabalho' }], cards: [
    { texto: 'Casa\napartamento' }, { texto: 'Igual nos dois\nmesmo texto' }, { texto: 'Planilha\nsó no B', pasta: 'fB1' } ] });
  for (const [X, id] of [[A, 'mPA'], [B, 'mPB']]) await X.ver(i => { const l = _mundosLista(); l.push({ id: i, nome: 'Projetos', desc: '', criado: Date.now() }); _mundosSalvar(l); return true; }, id);
  ok(await conectar(A, B), 'encontro (sem clone antes)');
  const rel = await A.ver(() => VoxEsp.relatorio());
  ok(rel && rel.total.somadas === 1 && rel.total.iguaisConteudo === 1 && rel.total.renomeados >= 2, `relatório conta: ${JSON.stringify(rel && { s: rel.total.somadas, r: rel.total.renomeados, i: rel.total.iguaisConteudo })}`);
  const [ra, rb] = await Promise.all([A.ver(() => VoxEsp.atualizar()), B.ver(() => VoxEsp.atualizar())]);
  ok(ra.ok && rb.ok, 'Atualizar terminou dos dois lados');
  const ver = X => X.ver(() => { saveHistory(); const v = _historyCache.filter(x => !x.del); return {
    pastas: folders.filter(f => !f.del).map(f => f.name).sort(),
    textos: v.map(x => x.text).sort(),
    planilha: (v.find(x => x.text.startsWith('Planilha')) || {}).folder, relatorio: (v.find(x => x.text.startsWith('Relatório')) || {}).folder,
    trabalho: (folders.find(f => f.name === 'Trabalho') || {}).id,
    mundos: _mundosLista().map(m => m.nome).filter(n => /Projetos/.test(n)).sort(),
    rever: JSON.parse(VOX_LS.get('vox_esp_rever') || '[]').map(x => x.tipo).sort() }; });
  const a = await ver(A), b = await ver(B);
  ok(a.pastas.filter(n => n === 'Trabalho').length === 1 && b.pastas.filter(n => n === 'Trabalho').length === 1, `uma pasta "Trabalho" só, nos dois (A: ${a.pastas}; B: ${b.pastas})`);
  ok(a.planilha === a.trabalho && a.relatorio === a.trabalho && b.planilha === b.trabalho && b.relatorio === b.trabalho, 'o que estava em "Trabalho" nos dois ficou na mesma pasta "Trabalho"');
  ok(a.textos.filter(t => t.startsWith('Igual nos dois')).length === 1 && b.textos.filter(t => t.startsWith('Igual nos dois')).length === 1, 'o card igual, feito à parte, ficou um só nos dois');
  ok(a.textos.includes('Casa\ntem quintal') && a.textos.includes('Casa (2)\napartamento'), `na Base (A), o "Casa" de A fica e o de B vira "Casa (2)": ${a.textos.filter(t => t.startsWith('Casa')).join(' | ')}`);
  ok(JSON.stringify(a.textos) === JSON.stringify(b.textos), 'os dois aparelhos ficaram com os mesmos cards, com os mesmos nomes');
  ok(JSON.stringify(a.mundos) === '["Projetos","Projetos (2)"]' && JSON.stringify(b.mundos) === JSON.stringify(a.mundos), `mundo de mesmo nome: os dois ficam, um vira "(2)" (A: ${a.mundos}; B: ${b.mundos})`);
  ok(['card', 'mundo', 'pasta'].every(t => a.rever.includes(t)), `Para rever guardou o que foi somado e renomeado: ${a.rever}`);
  const [ra2, rb2] = await Promise.all([A.ver(() => VoxEsp.atualizar()), B.ver(() => VoxEsp.atualizar())]);
  const a2 = await ver(A), b2 = await ver(B);
  ok(ra2.ok && rb2.ok && JSON.stringify(a2.textos) === JSON.stringify(a.textos) && JSON.stringify(b2.textos) === JSON.stringify(b.textos) && JSON.stringify(a2.mundos) === JSON.stringify(a.mundos), 'atualizar de novo não muda nada (nem "(3)", nem pasta repetida)');
}

// 17/12 (pedido do Rafa): o Espelho criou "Blog (2)"; o Windows junta os dois
// Blogs pela Galáxia. Nada se perde, e o próximo Atualizar não devolve o
// "Blog (2)": no iPhone ele vai para a lixeira, marcado como juntado.
async function entrarMundo(X, id) {
  await X.ver(i => { VOX_LS.set('vox_mundo_ativo', i); return true; }, id);
  await X.page.reload();
  await X.page.waitForFunction(() => typeof addCard === 'function' && Array.isArray(_historyCache), null, { timeout: 30000 });
  await X.page.waitForTimeout(1500);
}
async function juntarMundos({ A, B, ok }) {
  await A.ver(() => { const e = VoxEsp.eu(); VoxEsp.tornarBase(e.id); return true; });
  for (const [X, id] of [[A, 'mBA'], [B, 'mBB']]) await X.ver(i => { const l = _mundosLista(); l.push({ id: i, nome: 'Blog', desc: '', criado: Date.now() }); _mundosSalvar(l); return true; }, id);
  await entrarMundo(A, 'mBA');
  await A.semear({ pastas: [{ id: 'fIA', nome: 'Ideias' }], cards: [{ texto: 'Post do Windows\num', pasta: 'fIA' }, { texto: 'Igual\nnos dois', dt: '2026-01-05T10:00:00.000Z' }] });
  await entrarMundo(B, 'mBB');
  await B.semear({ pastas: [{ id: 'fIB', nome: 'Ideias' }, { id: 'fVB', nome: 'Viagem' }], cards: [{ texto: 'Ideia do iPhone', pasta: 'fIB' }, { texto: 'Roteiro\nLisboa', pasta: 'fVB' }, { texto: 'Solta do iPhone' }, { texto: 'Igual\nnos dois', dt: '2026-01-05T10:00:00.000Z' }] });
  await entrarMundo(B, 'm1');
  ok(await conectar(A, B), 'encontro');
  let [ra, rb] = await Promise.all([A.ver(() => VoxEsp.atualizar()), B.ver(() => VoxEsp.atualizar())]);
  ok(ra.ok && rb.ok, 'primeiro Atualizar');
  const nomes = X => X.ver(() => _mundosLista().filter(m => m.id === 'mBA' || m.id === 'mBB').map(m => m.id + ':' + m.nome + (m.del ? ':lixeira' : '')).sort());
  const nA = await nomes(A), nB = await nomes(B);
  ok(JSON.stringify(nA) === '["mBA:Blog","mBB:Blog (2)"]' && JSON.stringify(nB) === JSON.stringify(nA), `o Espelho criou o "Blog (2)" nos dois: ${nA} | ${nB}`);
  const jr = await A.ver(async () => { const r = await _mundoJuntar('mBB', 'mBA'); return { ok: r.ok, aqui: r.aqui, iguais: r.r && r.r.iguais, somadas: r.r && r.r.somadas }; });
  ok(jr.ok && jr.aqui && jr.iguais === 1 && jr.somadas === 1, `juntar no Windows: ${JSON.stringify(jr)}`);
  const blogA = await A.ver(() => { saveHistory(); return { textos: _historyCache.filter(x => !x.del).map(x => x.text.split('\n')[0]), pastas: folders.map(f => f.name).sort() }; });
  const tudo = ['Post do Windows', 'Igual', 'Ideia do iPhone', 'Roteiro', 'Solta do iPhone'];
  ok(tudo.every(t => blogA.textos.filter(x => x === t).length === 1) && JSON.stringify(blogA.pastas) === '["Ideias","Viagem"]', `Blog no Windows depois de juntar: ${JSON.stringify(blogA)}`);
  ok(await conectar(A, B), 'encontro de novo');
  [ra, rb] = await Promise.all([A.ver(() => VoxEsp.atualizar()), B.ver(() => VoxEsp.atualizar())]);
  ok(ra.ok && rb.ok, 'Atualizar depois de juntar');
  const mB = await B.ver(() => _mundosLista().filter(m => m.id === 'mBB')[0]);
  ok(mB && mB.del && mB.juntadoEm === 'mBA', `no iPhone o "Blog (2)" foi para a lixeira, marcado como juntado: ${JSON.stringify(mB)}`);
  const mA = await A.ver(() => _mundosLista().filter(m => m.id === 'mBB')[0]);
  ok(mA && mA.del && mA.juntadoEm === 'mBA', 'no Windows ele continua na lixeira: o iPhone não devolveu');
  const blogA2 = await A.ver(() => { saveHistory(); return _historyCache.filter(x => !x.del).map(x => x.text.split('\n')[0]); });
  ok(tudo.every(t => blogA2.filter(x => x === t).length === 1) && blogA2.length === blogA.textos.length, `o Atualizar não duplicou nada no Blog do Windows: ${blogA2}`);
  await entrarMundo(B, 'mBA');
  const blogB = await B.ver(() => { saveHistory(); return _historyCache.filter(x => !x.del).map(x => x.text.split('\n')[0]); });
  ok(tudo.every(t => blogB.filter(x => x === t).length === 1), `o Blog do iPhone ficou com tudo, sem repetir: ${blogB}`);
}

async function arquivoVox({ A, B, ok }) {
  await semearBase(A);
  const g = await fotoGrande(A, 'fEsp1', 'Planta grande.', 1200);
  const r = await A.ver(async () => {
    const v = await VoxEsp.salvarVox();
    const u = new Uint8Array(await v.blob.arrayBuffer()); let s = '';
    for (let i = 0; i < u.length; i += 8192) s += String.fromCharCode.apply(null, u.subarray(i, i + 8192));
    window.__vox = v.blob;
    return { nome: v.nome, tam: v.blob.size, d: btoa(s), idx: v.indice };
  });
  ok(/^vox-\d{4}-\d\d-\d\d\.vox$/.test(r.nome) && r.idx.formato === 'vox' && r.idx.mundos.length === 3 && r.idx.fotos.length === 4, `M19 salvarVox: ${r.nome}, ${Math.round(r.tam / 1024)} KB, ${r.idx.mundos.length} mundos, ${r.idx.fotos.length} fotos`);
  ok(r.idx.mundos.find(m => m.id === 'mEspT').trancado && r.idx.mundos.find(m => m.id === 'm1').cards === 5, 'M19 o índice diz o que tem (cards, trancado)');
  const ler = await A.ver(async k => {
    let lidos = 0; const f = window.__vox;
    const contando = { size: f.size, slice: (a, b) => { lidos += b - a; return f.slice(a, b); } };
    const idx = await VoxEsp.lerIndice(contando), soIndice = lidos;
    const cs = await VoxEsp.lerCardsDoVox(contando, 'mEsp2');
    const foto = await VoxEsp.lerFotoDoVox(f, k);
    return { mundos: idx.mundos.length, soIndice, tam: f.size, cards: cs.cards.map(c => c.text).sort(), foto: foto.size };
  }, g.k);
  ok(ler.mundos === 3 && ler.soIndice < ler.tam / 4, `M20 lerIndice leu ${Math.round(ler.soIndice / 1024)} KB de ${Math.round(ler.tam / 1024)} KB`);
  ok(ler.cards.length === 2 && ler.cards[0] === 'Hotel perto da praia.' && ler.foto === g.bytes, 'M20 lê os cards de um mundo e uma foto, sem abrir tudo');
  await B.semear({ cards: [{ texto: 'Nota que já estava no B.' }] });
  const ab = await B.ver(async d => {
    const file = new File([Uint8Array.from(atob(d), c => c.charCodeAt(0))], 'copia.vox');
    return VoxEsp.abrirVox(file, { semRecarregar: true });
  }, r.d);
  ok(ab.ok && ab.reciboId && ab.mundos === 3, 'M19 abrirVox em outro aparelho');
  await recarregarEsperar(B);
  const a = await retrato(A), b = await retrato(B);
  ok(JSON.stringify(b.mEsp2.cards) === JSON.stringify(a.mEsp2.cards) && b.m1.cards.some(c => c[0] === 'Nota que já estava no B.') && b.mEspT.cru === a.mEspT.cru, 'tudo chegou, o que havia foi para "Antes da Base", o trancado igual');
  const ks = r.idx.fotos.map(f => f.k);
  ok(await bytesFotos(B, ks) === await bytesFotos(A, ks), 'fotos com os mesmos bytes');
  ok((await B.ver(() => VoxEsp.recibos()))[0].papel === 'destino', 'recibo do .vox (com Desfazer)');
  const antigo = await B.ver(async () => VoxEsp.abrirVox(new File(['{"app":"vox","history":[{"text":"Nota do backup antigo.","dt":"2025-01-01T10:00:00.000Z"}],"folders":[]}'], 'antigo.json')));
  ok(antigo.ok && antigo.formato === 'antigo', 'arquivo antigo (.json) vai pelo caminho de sempre');
  await esperar(() => B.ver(() => [...document.querySelectorAll('#cardsList .card textarea')].some(t => t.value === 'Nota do backup antigo.')), 15000);
}

// ── Frente Telas: o encontro feito pelas telas (T2), como a pessoa faria ──
async function telasEncontro({ A, B, ok }) {
  await ouvir(A); await ouvir(B);
  for (const X of [A, B]) await X.ver(() => { VoxEsp.ligar(true); _espAbrirEncontro(); });
  await B.page.click('#espFluxo [data-esp-fx="mostrar"]');
  await B.page.waitForSelector('#espFluxo [data-esp-cod]', { timeout: 20000 });
  const cod = (await B.page.textContent('#espFluxo [data-esp-cod]')).replace(/\s/g, '');
  ok(/^[A-Z0-9]{6}$/.test(cod) && await B.page.locator('#espFluxo .esp-fx-qr img').count() === 1, 'B mostra o QR e o código ' + cod);
  await A.page.click('#espFluxo [data-esp-fx="ler"]');
  await A.page.fill('#espFxCod', cod.slice(0, 3) + ' ' + cod.slice(3));
  await A.page.click('#espFluxo [data-esp-fx="conectar"]');
  const viu = await esperar(() => B.ver(() => _espFluxo.estado().tela === 'deixar'), 40000);
  ok(viu, 'B pergunta "Deixar entrar?" com o nome do A');
  if (viu) ok(/quer entrar/.test(await B.page.textContent('#espFluxo .tx-modal')), 'a pergunta diz o nome do aparelho');
  await B.page.click('#espFluxo [data-esp-fx="deixar"]');
  const fim = await esperar(async () => ['conectado', 'plano'].includes(await A.ver(() => _espFluxo.estado().tela)) && ['conectado', 'plano'].includes(await B.ver(() => _espFluxo.estado().tela)), 30000);
  ok(fim, 'os dois chegam juntos à tela seguinte (conectados)');
  await B.page.keyboard.press('Escape');
  ok(await B.ver(() => !document.querySelector('#espFluxo.on')), 'Esc fecha a janela');
}

// ── Frente Telas: o clone inteiro pelas telas (T4 em diante) ──
async function encontroPelasTelas(A, B) {
  await ouvir(A); await ouvir(B);
  for (const X of [A, B]) await X.ver(() => { VoxEsp.ligar(true); _espAbrirEncontro(); });
  await B.page.click('#espFluxo [data-esp-fx="mostrar"]');
  await B.page.waitForSelector('#espFluxo [data-esp-cod]', { timeout: 20000 });
  const cod = (await B.page.textContent('#espFluxo [data-esp-cod]')).replace(/\s/g, '');
  await A.page.click('#espFluxo [data-esp-fx="ler"]');
  await A.page.fill('#espFxCod', cod);
  await A.page.click('#espFluxo [data-esp-fx="conectar"]');
  if (!await esperar(() => B.ver(() => _espFluxo.estado().tela === 'deixar'), 40000)) return false;
  await B.page.click('#espFluxo [data-esp-fx="deixar"]');
  return esperar(async () => (await A.ver(() => _espFluxo.estado().tela)) === 'plano' && (await B.ver(() => _espFluxo.estado().tela)) === 'plano', 30000);
}
async function telasClone({ A, B, ok }) {
  await semearBase(A);
  const antesA = await retrato(A);
  ok(await encontroPelasTelas(A, B), 'encontro pelas telas: os dois chegam ao plano');
  const base0 = await A.ver(() => VoxEsp.planejar().baseId);
  if (base0 !== 'aqui') {
    await A.page.click('#espFluxo [data-esp-fx="pltroca"]');
    ok(await A.ver(() => !!document.querySelector('#espFluxo .esp-pl-nota')), 'Trocar a Base: a coroa vai para o A e aparece a nota da sugestão');
  }
  const pl = await A.ver(() => ({ base: document.querySelector('#espFluxo .esp-pl-ap.base > span:nth-of-type(2)').textContent, eu: VoxEsp.eu().nome, vere: document.querySelector('#espFluxo .esp-pl-vere').className, linhas: document.querySelectorAll('#espFluxo .esp-pl-ls li').length }));
  ok(pl.base === pl.eu && /folga|apertado/.test(pl.vere) && pl.linhas === 3, `plano no A: coroa no próprio A (${pl.base}), ${pl.vere.replace('esp-pl-vere ', '')}, 3 linhas`);
  const recarga = B.page.waitForEvent('load', { timeout: 180000 }).catch(() => null);
  await A.page.click('#espFluxo [data-esp-fx="plconfirma"]');
  ok(await esperar(() => A.ver(() => _espFluxo.estado().tela === 'aguardando' || _espFluxo.estado().tela === 'progresso'), 5000), 'A: Confirmar → esperando o outro');
  const pedido = await esperar(() => B.ver(() => !!document.querySelector('#espFluxo [data-esp-fx="plrecusa"]')), 30000);
  ok(pedido, 'B: o pedido do A abre o plano com Confirmar e Agora não');
  if (pedido) ok(/quer clonar/.test(await B.page.textContent('#espFluxo .tx-title')), 'B: título diz quem quer clonar');
  await B.page.click('#espFluxo [data-esp-fx="plconfirma"]');
  ok(!!(await recarga), 'B recarrega no fim do clone');
  await B.page.waitForFunction(() => typeof addCard === 'function' && Array.isArray(_historyCache), null, { timeout: 30000 }); await B.page.waitForTimeout(1500);
  const depB = await retrato(B);
  ok(Object.keys(antesA).every(id => depB[id]) && JSON.stringify(depB.m1.cards) === JSON.stringify(antesA.m1.cards), 'os mundos do A chegaram no B pelas telas');
  ok(await esperar(() => A.ver(() => _espFluxo.estado().tela === 'recibo'), 8000), 'A (Base): o recibo aparece no fim');
  ok(await esperar(() => B.ver(() => _espFluxo.estado().tela === 'recibo' && !!document.querySelector('#espFluxo [data-esp-hold]')), 15000), 'B (destino): depois de recarregar, o recibo aparece sozinho, com "Segure para desfazer"');
  const idB = await B.ver(() => VoxEsp.eu().id);
  await A.ver(() => { try { _espFluxo.fechar(); } catch (e) {} window._abrePerguntar = function () {}; });
  await A.ver(id => _espAbrirRecorte(id), idB);
  await A.page.waitForTimeout(700);
  ok(await A.ver(id => !!document.querySelector('#fcOverlay.esp-rc-on') && document.querySelector('#espRcTopo [aria-pressed="true"]').dataset.espRcDev === id, idB), 'A: o Recorte abre para o B');
  await A.page.click('#espRcBarra [data-esp-rc="soltas"]'); await A.page.click('#espRcBarra .esp-rc-jeito [data-j="mini"]'); await A.page.click('#espRcBarra [data-esp-rc="guarda"]');
  const rB = await A.ver(id => { const a = JSON.parse(VOX_LS.get('vox_esp_familia') || '[]').find(x => x.id === id); return a && { r: a.recorte, j: a.jeito }; }, idB);
  ok(rB && rB.j === 'mini' && rB.r && rB.r.mundos && rB.r.mundos[await A.ver(() => _mundoAtivo)] && rB.r.mundos.mEsp2 === 'tudo', 'A: Guardar grava no motor de verdade o recorte (notas soltas fora, outros mundos inteiros) e o jeito do B');
  const recarga2 = B.page.waitForEvent('load', { timeout: 60000 }).catch(() => null);
  const bx = await B.page.locator('#espFluxo [data-esp-hold]').boundingBox();
  await B.page.mouse.move(bx.x + bx.width / 2, bx.y + bx.height / 2); await B.page.mouse.down(); await B.page.waitForTimeout(1500); await B.page.mouse.up();
  ok(!!(await recarga2), 'B: segurar Desfazer desfaz e recarrega');
  await B.page.waitForFunction(() => typeof addCard === 'function' && Array.isArray(_historyCache), null, { timeout: 30000 }); await B.page.waitForTimeout(1500);
  const volta = await retrato(B);
  ok(!volta.mEsp2 && !volta.mEspT, 'B: os mundos do clone saíram, o aparelho voltou a ser como era');
  ok(await B.ver(() => VoxEsp.recibos()[0].desfeito > 0), 'B: o recibo ficou marcado como desfeito');
}

async function telasAtualizar({ A, B, ok }) {
  await A.semear({ cards: [{ texto: 'Viagem\nsaída às 8' }, { texto: 'Mercado\nleite' }] });
  ok(await conectar(A, B), 'encontro');
  const c = await clonar(A, B);
  ok(c.rA.ok && c.resB && c.resB.ok, 'clone');
  const ev = await eidDe(A, 'Viagem');
  await editar(A, ev, t => t.replace('às 8', 'às 7'));
  await editar(B, ev, t => t.replace('às 8', 'às 9'));
  await B.ver(() => { addCard('Nota nova do celular', null, 0, 'texto', '', true); saveHistory(); });
  for (const X of [A, B]) await X.ver(() => { try { VoxEsp.desligar(); } catch (e) {} try { _espFluxo.fechar(); } catch (e) {} window._abrePerguntar = function () {}; });
  await A.page.waitForTimeout(800);
  await ouvir(A); await ouvir(B);
  await A.ver(() => { VoxEsp.ligar(true); _espAbrirAtualizar(); });
  await B.ver(() => { VoxEsp.ligar(true); _espAbrirEncontro(); });
  await B.page.click('#espFluxo [data-esp-fx="mostrar"]');
  await B.page.waitForSelector('#espFluxo [data-esp-cod]', { timeout: 20000 });
  const cod = (await B.page.textContent('#espFluxo [data-esp-cod]')).replace(/\s/g, '');
  await A.page.click('#espFluxo [data-esp-fx="ler"]');
  await A.page.fill('#espFxCod', cod);
  await A.page.click('#espFluxo [data-esp-fx="conectar"]');
  const chegou = await esperar(async () => { const tb = await B.ver(() => _espFluxo.estado().tela); if (tb === 'deixar') await B.page.click('#espFluxo [data-esp-fx="deixar"]'); return (await A.ver(() => document.querySelectorAll('#espFluxo .esp-rl-c').length)) === 6; }, 40000);
  ok(chegou, 'T12: aparelhos da mesma família se encontram e o A vê o relatório (não o plano)');
  const nums = await A.ver(() => [...document.querySelectorAll('#espFluxo .esp-rl-c b')].map(b => +b.dataset.espConta));
  ok(nums[1] === 1 && nums[4] === 1, `T12: relatório no A: 1 novo (do celular) e 1 que precisa de você (${nums.join(',')})`);
  ok(await esperar(() => B.ver(() => _espFluxo.estado().tela === 'relatorio'), 15000), 'T12: o B também abre o relatório');
  await A.page.click('#espFluxo [data-esp-fx="rlsim"]');
  ok(await esperar(() => B.ver(() => /quer atualizar/.test((document.querySelector('#espFluxo .tx-title') || {}).textContent || '') && !!document.querySelector('#espFluxo [data-esp-fx="rlsim"]')), 30000), 'T12: o pedido do A chega ao B: "quer atualizar"');
  await B.page.click('#espFluxo [data-esp-fx="rlsim"]');
  const fim = await esperar(async () => (await A.ver(() => _espFluxo.estado().tela)) === 'atualizado' && (await B.ver(() => _espFluxo.estado().tela)) === 'atualizado', 90000);
  ok(fim, 'T12: os dois terminam em "atualizado"');
  ok(await A.ver(() => !!document.querySelector('#espFluxo .esp-rl-fim .ln.voce') && [...document.querySelectorAll('#cardsList .card textarea')].some(t => /Nota nova do celular/.test(t.value))), 'T12: no A, a nota do celular chegou e o card em conflito pede escolha');
  await A.page.click('#espFluxo [data-esp-fx="rlresolve"]');
  ok(await esperar(() => A.ver(() => !!document.getElementById('espCmp')), 10000), 'T12: "Escolher agora" abre o Comparar com o card');
  // T14: o Registro mostra a atualização e o Desfazer volta o A ao que era antes dela
  await A.ver(() => { _espFecharComparar(); _espAbrirRegistro(); });
  await A.page.waitForTimeout(500);
  const lin = await A.ver(() => { const l = document.querySelector('#espFluxo .esp-rg li'); return l ? { t: l.textContent, hold: !!l.querySelector('[data-esp-rghold]') } : null; });
  ok(lin && /Atualizou com/.test(lin.t) && /1 chegou/.test(lin.t) && lin.hold, `T14: o Registro mostra a atualização no topo, com "Segure para desfazer" (${lin && lin.t.slice(0, 80)})`);
  const recA = A.page.waitForEvent('load', { timeout: 30000 }).catch(() => null);
  const bx = await A.page.locator('#espFluxo [data-esp-rghold]').boundingBox();
  await A.page.mouse.move(bx.x + bx.width / 2, bx.y + bx.height / 2); await A.page.mouse.down(); await A.page.waitForTimeout(1500); await A.page.mouse.up();
  ok(!!(await recA), 'T14: segurar desfaz e recarrega');
  await A.page.waitForFunction(() => typeof addCard === 'function' && Array.isArray(_historyCache), null, { timeout: 30000 }); await A.page.waitForTimeout(1500);
  ok(await A.ver(() => { const tx = [...document.querySelectorAll('#cardsList .card textarea')].map(t => t.value); return !tx.some(v => /Nota nova do celular/.test(v)) && tx.some(v => /às 7/.test(v)); }), 'T14: depois de desfazer, o A volta a ser como era antes da atualização (sem a nota do celular, com a sua edição)');
  ok(await A.ver(() => { _espAbrirRegistro(); const l = document.querySelector('#espFluxo .esp-rg li'); return !!l && l.classList.contains('desf') && !l.querySelector('[data-esp-rghold]'); }), 'T14: a atualização aparece riscada como desfeita');
}
async function telasBlocos({ A, ok }) {
  await A.semear({ cards: [{ texto: 'Mercado\nleite' }, { texto: 'Viagem\nsaída às 8' }] });
  await A.ver(() => { VoxEsp.ligar(true); window._abrePerguntar = function () {}; _espAbrirBlocos(); });
  ok(await esperar(() => A.ver(() => { const n = _mundosLista().filter(m => !m.del && !m.fantasma).length; return n > 0 && document.querySelectorAll('#espBl .esp-bl-b').length === n; }), 10000), 'T15: um bloco por mundo, medido de verdade (medirPastas)');
  const tx = await A.ver(() => document.querySelector('#espBl .esp-bl-hd p').textContent);
  ok(/(KB|MB|GB) do Vox neste aparelho/.test(tx), `T15: o total aparece (${tx.slice(0, 40)})`);
  await A.page.click('#espBl .esp-bl-b:not(.folha)').catch(() => {});
  await A.page.waitForTimeout(600);
  ok(await A.ver(() => { const c = document.querySelector('#espBl .esp-bl-mig [aria-current]'); return !!c && !!document.querySelector('#espBl .esp-bl-b, #espBl .esp-bl-vazio'); }), 'T15: tocar no mundo entra nele');
  await A.ver(() => _espFecharBlocos());
}
async function maisNovaVence({ A, B, ok }) {
  await A.semear({ pastas: [{ id: 'fMN', nome: 'Rascunhos' }], cards: [
    { texto: 'Roteiro\ncena um', pasta: 'fMN' }, { texto: 'Lista\nitem um' } ] });
  ok(await conectar(A, B), 'encontro');
  const c = await clonar(A, B);
  ok(c.rA.ok && c.resB && c.resB.ok, 'clone');
  const r = await eidDe(A, 'Roteiro'), l = await eidDe(A, 'Lista');
  // A regra fica só em A, na pasta "Rascunhos"; vale nos dois porque viaja no encontro.
  await A.ver(() => { const m = _mundoAtivo; VOX_LS.set('vox_esp_regras', JSON.stringify({ [m]: { fMN: 'maisNova' } })); return true; });
  await editar(A, r, t => t.replace('cena um', 'cena um (A)'));
  await editar(A, l, t => t.replace('item um', 'item um (A)'));
  await new Promise(res => setTimeout(res, 60));
  await editar(B, r, t => t.replace('cena um', 'cena um (B, depois)'));
  await editar(B, l, t => t.replace('item um', 'item um (B)'));
  ok(await conectar(A, B), 'encontro de novo');
  const rel = await A.ver(() => VoxEsp.relatorio());
  ok(rel && rel.total.maisNova === 1 && rel.total.precisamDeVoce === 1, `relatório: 1 resolvido pela regra, 1 espera escolha (${JSON.stringify(rel && { mn: rel.total.maisNova, p: rel.total.precisamDeVoce })})`);
  const [ra, rb] = await Promise.all([A.ver(() => VoxEsp.atualizar()), B.ver(() => VoxEsp.atualizar())]);
  ok(ra.ok && rb.ok, 'Atualizar terminou dos dois lados');
  const rA = (await cardDe(A, r)).text, rB = (await cardDe(B, r)).text;
  ok(rA === 'Roteiro\ncena um (B, depois)' && rB === rA, `na pasta com a regra, ficou a edição mais nova nos dois (A: ${rA} | B: ${rB})`);
  ok(!ra.conflitos.includes(r) && !rb.conflitos.includes(r) && ra.conflitos.includes(l), 'só o card fora da pasta ficou esperando escolha');
  const gA = await A.ver(e => VoxEsp.guardados().filter(g => g.eid === e).map(g => g.t), r);
  ok(gA.some(t => t.includes('cena um (A)')), `a versão que perdeu foi para Guardados: ${gA}`);
  const [ra2, rb2] = await Promise.all([A.ver(() => VoxEsp.atualizar()), B.ver(() => VoxEsp.atualizar())]);
  ok(ra2.ok && rb2.ok && (await cardDe(A, r)).text === rA && (await A.ver(e => VoxEsp.guardados().filter(g => g.eid === e).length, r)) === gA.length, 'atualizar de novo não muda nada nem guarda de novo');
}

async function confianca({ A, B, ok }) {
  await A.semear({ cards: [{ texto: 'Agenda\nsegunda' }, { texto: 'Compras\narroz' }] });
  ok(await conectar(A, B), 'encontro');
  const c = await clonar(A, B);
  ok(c.rA.ok && c.resB && c.resB.ok, 'clone');
  const idA = await A.ver(() => VoxEsp.eu().id);
  await B.ver(i => { _espFluxo.fechar(); return window._espConfio(i, true); }, idA);
  // 1) só novidade de A: B aceita sozinho, sem tela
  await A.ver(() => { addCard('Ideia nova\nveio do A', null, 0, 'texto', '', true); saveHistory(); });
  ok(await conectar(A, B), 'encontro de novo');
  const ra = await A.ver(() => VoxEsp.atualizar());
  ok(ra && ra.ok, 'A atualizou sem ninguém tocar no B');
  ok(await esperar(() => B.ver(() => { saveHistory(); return _historyCache.some(x => (x.text || '').startsWith('Ideia nova')); })), 'o card novo chegou no B sozinho');
  const rgB = await B.ver(() => JSON.parse(VOX_LS.get('vox_esp_registro') || '[]').filter(x => x.tipo === 'atualizar')[0] || {});
  ok(rgB.sozinho && rgB.pontoId, `o Registro do B marca "sozinho" e guarda o ponto de volta (${JSON.stringify({ s: rgB.sozinho, p: !!rgB.pontoId })})`);
  const telaB = await B.ver(() => ({ on: !!document.querySelector('#espFluxo.on'), tela: _espFluxo.estado().tela, modo: _espFluxo.modo }));
  ok(!telaB.on, `nenhuma tela abriu no B (${JSON.stringify(telaB)})`);
  // 2) o mesmo card mudou nos dois: mesmo de confiança, B pergunta
  const e = await eidDe(A, 'Agenda');
  await editar(A, e, t => t.replace('segunda', 'segunda (A)'));
  await editar(B, e, t => t.replace('segunda', 'segunda (B)'));
  ok(await conectar(A, B), 'terceiro encontro');
  const pa = A.ver(() => VoxEsp.atualizar());
  ok(await esperar(() => B.ver(() => !!document.querySelector('#espFluxo.on') && _espFluxo.estado().tela === 'relatorio')), 'com card mudado nos dois, o B abre a tela de sempre e espera');
  const rb = await B.ver(() => VoxEsp.atualizar());
  const ra2 = await pa;
  ok(ra2.ok && rb.ok && rb.conflitos.includes(e), 'atualizando pelo B, o conflito fica para escolher');
}

async function chavesPeloEspelho({ A, B, ok }) {
  await A.ver(() => { cfg.apiKeyGroq = 'gsk_TESTE_A_123'; cfg.apiKey = 'sk-TESTE-A'; localStorage.setItem('vox_cfg', JSON.stringify(cfg)); loadCfg(); return true; });
  await B.ver(() => { cfg.apiKeyGroq = ''; cfg.apiKey = ''; localStorage.setItem('vox_cfg', JSON.stringify(cfg)); loadCfg(); return true; });
  ok(await conectar(A, B), 'encontro');
  await A.ver(() => _espAbrirChaves());
  ok(await esperar(() => A.ver(() => _espFluxo.estado().tela === 'chmanda')), 'A mostra o QR das chaves');
  ok(await esperar(() => B.ver(() => _espFluxo.estado().tela === 'chrecebe')), 'B abre sozinho "Receber as chaves de IA?"');
  const src = await A.ver(() => document.querySelector('#espFluxo .esp-ch-qr img').src);
  // B lê o QR como a câmera leria (decodifica a imagem com o leitor do próprio app)
  const lido = await B.ver(async s => {
    await _loadScriptOnce('jsqr/jsQR.js');
    const im = new Image(); im.src = s; await im.decode();
    const c = document.createElement('canvas'); c.width = im.width; c.height = im.height; const g = c.getContext('2d'); g.drawImage(im, 0, 0);
    const d = g.getImageData(0, 0, c.width, c.height); const r = jsQR(d.data, d.width, d.height); return r ? r.data : '';
  }, src);
  ok(/^VOXK1:[A-Za-z0-9_-]{43}$/.test(lido), 'o QR tem só o segredo (não é link, não tem chave nenhuma)');
  ok(!lido.includes('gsk_') && !lido.includes('sk-'), 'nenhuma chave dentro do QR');
  await B.ver(x => _espChavesLeu(x), lido);
  ok(await esperar(() => A.ver(() => _espFluxo.estado().tela === 'chconfere')), 'A confere a prova e mostra o número');
  const nA = await A.ver(() => document.querySelector('#espFluxo .esp-ch-cod').getAttribute('aria-label'));
  const nB = await B.ver(() => document.querySelector('#espFluxo .esp-ch-cod').getAttribute('aria-label'));
  ok(/^\d{3} \d{3}$/.test(nA) && nA === nB, `o mesmo número nos dois (${nA} / ${nB})`);
  const dg = await A.ver(() => _espChavesCanal.digitais()), dgB = await B.ver(() => _espChavesCanal.digitais());
  ok(dg && dg.length === 2 && JSON.stringify(dg) === JSON.stringify(dgB), 'o número mistura as impressões do canal, iguais nos dois lados');
  const soSeg = await B.ver(async x => { const seg = _b64uDec(x.slice(6)); const h = new Uint8Array(await crypto.subtle.digest('SHA-256', new Uint8Array([...seg, ...new TextEncoder().encode('vox-chaves-confere-v1|')]))); const n = String(((h[0] << 16) | (h[1] << 8) | h[2]) % 1000000).padStart(6, '0'); return n.slice(0, 3) + ' ' + n.slice(3); }, lido);
  ok(soSeg !== nA, 'sem o canal certo, quem só tem o QR chega a outro número');
  ok((await B.ver(() => cfg.apiKeyGroq)) === '', 'nada chegou antes de A tocar em "É igual, mandar"');
  await A.ver(() => document.querySelector('#espFluxo [data-esp-fx="chmandar"]').click());
  ok(await esperar(() => B.ver(() => _espFluxo.estado().tela === 'chusar')), 'B vê quais chaves chegaram');
  const lista = await B.ver(() => document.querySelector('#espFluxo .esp-ch-lista').textContent);
  ok(!lista.includes('gsk_') && /Groq/i.test(lista), `a lista mostra o nome, não a chave (${lista.trim().slice(0, 80)})`);
  ok((await B.ver(() => cfg.apiKeyGroq)) === '', 'ainda nada usado antes de B tocar em "Usar"');
  await B.ver(() => document.querySelector('#espFluxo [data-esp-fx="chusa"]').click());
  ok(await esperar(() => B.ver(() => cfg.apiKeyGroq === 'gsk_TESTE_A_123' && cfg.apiKey === 'sk-TESTE-A')), 'B passou a usar as chaves de A');
  ok(await esperar(() => A.ver(() => !document.querySelector('#espFluxo.on'))), 'A fecha sozinho quando B usa');
  // um QR errado não manda nada
  await B.ver(() => { cfg.apiKeyGroq = ''; localStorage.setItem('vox_cfg', JSON.stringify(cfg)); loadCfg(); return true; });
  await A.ver(() => _espAbrirChaves());
  ok(await esperar(() => B.ver(() => _espFluxo.estado().tela === 'chrecebe')), 'segunda vez: B abre de novo');
  const falso = 'VOXK1:' + 'A'.repeat(43);
  await B.ver(x => _espChavesLeu(x), falso);
  ok(await esperar(() => A.ver(() => _espFluxo.estado().tela === 'cherro')), 'segredo errado: A recusa e diz por quê');
  ok((await B.ver(() => cfg.apiKeyGroq)) === '', 'segredo errado: nada chegou no B');
  const rt = await A.ver(async () => { const u = new TextEncoder().encode('{"v":2}'); const c = await _keysCifra(u, 'senha-boa-1', KEYS_ITER); const d = await _keysDecifra(c, 'senha-boa-1', KEYS_ITER); let errada = false; try { await _keysDecifra(c, 'outra-senha', KEYS_ITER) } catch (e) { errada = true } const v2 = await _txEncrypt(u, 'antiga-123'); const velho = new TextDecoder().decode(await _txDecrypt(v2, 'antiga-123')); return new TextDecoder().decode(d) === '{"v":2}' && errada && velho === '{"v":2}'; });
  ok(rt, 'cópia em arquivo v3 (600 mil rodadas) abre com a senha certa, recusa a errada, e as cópias antigas ainda abrem');
}


// 14/12 · mestre e escravo: o papel escolhido decide quem copia para quem, mesmo
// contra a sugestão de antes (computador/mais memória); o escravo não perde nada.
// A (computador) escolhe escravo, B (celular) escolhe mestre: a Base é B.
async function papelMestreEscravo({ A, B, ok }) {
  await A.semear({ pastas: [{ id: 'fA1', nome: 'Coisas do computador' }], cards: [{ texto: 'Nota que só existe no computador.', pasta: 'fA1' }] });
  await B.semear({ pastas: [{ id: 'fB1', nome: 'Coisas do celular' }], cards: [{ texto: 'Nota do mestre.', pasta: 'fB1' }, { texto: 'Outra nota do mestre.' }] });
  await A.ver(() => VOX_LS.set('vox_esp_papel', JSON.stringify({ p: 'escravo', em: Date.now() })));
  await B.ver(() => VOX_LS.set('vox_esp_papel', JSON.stringify({ p: 'mestre', em: Date.now() })));
  const idB = await B.ver(() => VoxEsp.eu().id);
  ok(await conectar(A, B), 'encontro');
  const med = await A.ver(() => window.__esp.filter(e => e.tipo === 'medida').pop());
  ok(med.aqui.papel === 'escravo' && med.outro.papel === 'mestre', 'cada medida leva o papel escolhido');
  const plano = await A.ver(() => { const m = window.__esp.filter(e => e.tipo === 'medida').pop(); return VoxEsp.planejar(m.aqui, m.outro); });
  ok(plano.baseAparelho === idB && plano.baseId !== 'aqui', 'sem ninguém escolher no plano, a Base é o mestre (B), não o computador');
  // o clone: B (mestre) copia para A (escravo); A recarrega no fim
  await A.ver(() => { localStorage.removeItem('__res'); });
  const recarga = A.page.waitForEvent('load', { timeout: 180000 }).catch(() => null);
  await A.ver(p => { VoxEsp.clonar(null, p).then(r => localStorage.setItem('__res', JSON.stringify(r))); return true; }, plano);
  const rB = await B.ver(p => VoxEsp.clonar(null, p), plano);
  await recarga;
  await A.page.waitForFunction(() => typeof addCard === 'function' && Array.isArray(_historyCache), null, { timeout: 30000 });
  await A.page.waitForTimeout(1500);
  const rA = await A.ver(() => JSON.parse(localStorage.getItem('__res') || 'null'));
  ok(rB.ok && rA && rA.ok, 'clone terminou dos dois lados');
  const textos = await A.ver(() => { saveHistory(); return _historyCache.filter(x => !x.del).map(x => x.text); });
  ok(textos.includes('Nota do mestre.') && textos.includes('Outra nota do mestre.'), 'o escravo recebeu as notas do mestre');
  ok(textos.includes('Nota que só existe no computador.'), 'a nota que já existia no escravo continua lá (Guardado de antes)');
  const papA = await A.ver(() => window._espPapel()), papB = await B.ver(() => window._espPapel());
  ok(papA.papel === 'escravo' && papB.papel === 'mestre', `depois do clone: A ${papA.papel}, B ${papB.papel}`);
  ok((await A.ver(() => VoxEsp.familia().find(x => x.papel === 'base').id)) === idB, 'na família do escravo, a Base é o mestre');
  // Trocar aparelho: o mestre tira o escravo; num encontro depois, ele não volta sozinho
  const idA = await A.ver(() => VoxEsp.eu().id);
  ok(await B.ver(id => VoxEsp.tirar(id), idA), 'tirar(A) no mestre');
  ok((await B.ver(() => VoxEsp.familia().length)) === 1 && (await B.ver(() => VoxEsp.limite().usados)) === 1, 'o mestre ficou só com ele (1 na conta do teto)');
  await A.ver(() => { window.__esp = []; }); await B.ver(() => { window.__esp = []; });
  ok(await conectar(A, B), 'encontro de novo');
  ok((await B.ver(() => VoxEsp.familia().length)) === 1, 'o aparelho tirado não voltou para a família só por se encontrar');
}

// 17/12 (Rafa): o iPhone tinha um mundo ("Arquitetura") que não foi para o Windows.
// A primeira ligação era uma cópia de mão única (mestre → escravo). Agora, se o
// escravo já tem notas, os dois se juntam nos dois sentidos, pelas telas; e um
// mundo com senha que só existe num lado vai inteiro (abre com a mesma senha).
async function primeiraLigacaoJunta({ A, B, ok }) {
  // A = Windows, mestre, com o mundo de sempre e um mundo "Viagem"
  await A.semear({ pastas: [{ id: 'fW1', nome: 'Trabalho' }], cards: [{ texto: 'Nota do Windows.', pasta: 'fW1' }] });
  await A.ver(async () => {
    const l = _mundosLista(); l.push({ id: 'mWin2', nome: 'Viagem', desc: '' }); VOX_LS.set('vox_mundos', JSON.stringify(l));
    await _idbSetBruto('vox_history__mWin2', [{ text: 'Passagens.', dt: '2026-03-01T10:00:00.000Z', eid: 'cwinviagem000001', folder: '', tags: [] }]);
    VoxEsp.tornarBase(VoxEsp.eu().id); VOX_LS.set('vox_esp_papel', JSON.stringify({ p: 'mestre', em: Date.now() }));
  });
  // B = iPhone, escravo de um mestre que ainda não está na família, com "Arquitetura" e um mundo trancado
  await B.semear({ cards: [{ texto: 'Nota solta do iPhone.' }] });
  await B.ver(async () => {
    const l = _mundosLista(); l.push({ id: 'mArq', nome: 'Arquitetura', desc: '' }, { id: 'mIphT', nome: 'Cofre do iPhone', desc: '' }); VOX_LS.set('vox_mundos', JSON.stringify(l));
    await _idbSetBruto('vox_history__mArq', [
      { text: 'Planta da casa\nsala maior', dt: '2026-05-01T10:00:00.000Z', eid: 'carqplanta000001', folder: 'fArq1', tags: ['#obra'] },
      { text: 'Fachada\ntijolo aparente', dt: '2026-05-02T10:00:00.000Z', eid: 'carqfachada00001', folder: '', tags: [] }]);
    VOX_LS.set('vox_folders__mArq', JSON.stringify([{ id: 'fArq1', name: 'Projetos', parentId: null }]));
    const dek = crypto.getRandomValues(new Uint8Array(32));
    const cofre = { v: 1, criadoEm: Date.now(), pass: await _cofreEnvelopar(dek, 'senha-teste', 1000), code: await _cofreEnvelopar(dek, _cofreNormalizar('ABCD1234'), 1000) };
    const k = await _cofreImportar(dek), iv = crypto.getRandomValues(new Uint8Array(12));
    const ct = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, k, new TextEncoder().encode(JSON.stringify([{ text: 'Segredo do iPhone.', dt: '2026-04-01T10:00:00.000Z', eid: 'csegiphone000001' }]))));
    await _idbSetBruto('vox_history__mIphT', { __cofre: 1, i: _b64uEnc(iv), c: _b64uEnc(ct) });
    VOX_LS.set('vox_cofre__mIphT', JSON.stringify(cofre));
    VoxEsp.soltarBase(); VOX_LS.set('vox_esp_papel', JSON.stringify({ p: 'escravo', em: Date.now() }));
  });
  const idA = await A.ver(() => VoxEsp.eu().id);
  // pelas telas, como a pessoa faz
  await ouvir(A); await ouvir(B);
  for (const X of [A, B]) await X.ver(() => { VoxEsp.ligar(true); window._abrePerguntar = function () {}; _espAbrirEncontro(); });
  await A.page.click('#espFluxo [data-esp-fx="mostrar"]');
  await A.page.waitForSelector('#espFluxo [data-esp-cod]', { timeout: 20000 });
  const cod = (await A.page.textContent('#espFluxo [data-esp-cod]')).replace(/\s/g, '');
  await B.page.click('#espFluxo [data-esp-fx="ler"]');
  await B.page.fill('#espFxCod', cod);
  await B.page.click('#espFluxo [data-esp-fx="conectar"]');
  const chegou = await esperar(async () => {
    if ((await A.ver(() => _espFluxo.estado().tela)) === 'deixar') await A.page.click('#espFluxo [data-esp-fx="deixar"]');
    return (await A.ver(() => document.querySelectorAll('#espFluxo .esp-rl-c').length)) > 0 && (await B.ver(() => document.querySelectorAll('#espFluxo .esp-rl-c').length)) > 0;
  }, 60000);
  ok(chegou, 'primeira ligação com o escravo já cheio: os dois veem o relatório de juntar, não o plano da cópia');
  const tB = await B.ver(() => document.querySelector('#espFluxo.on .tx-modal').textContent);
  ok(/Primeira vez entre estes dois/.test(tB) && /Cofre do iPhone/.test(tB) && !/Tudo igual/.test(tB), 'o relatório avisa que é a primeira vez e cita o mundo com senha que vai inteiro');
  await A.page.click('#espFluxo [data-esp-fx="rlsim"]');
  ok(await esperar(() => B.ver(() => /quer atualizar/.test((document.querySelector('#espFluxo .tx-title') || {}).textContent || '') && !!document.querySelector('#espFluxo [data-esp-fx="rlsim"]')), 30000), 'o pedido do Windows chega ao iPhone');
  await B.page.click('#espFluxo [data-esp-fx="rlsim"]');
  ok(await esperar(async () => (await A.ver(() => _espFluxo.estado().tela)) === 'atualizado' && (await B.ver(() => _espFluxo.estado().tela)) === 'atualizado', 90000), 'os dois terminam em "atualizado"');
  const a = await retrato(A), b = await retrato(B);
  ok(a.mArq && a.mArq.nome === 'Arquitetura' && a.mArq.cards.length === 2 && a.mArq.pastas.some(p => p[1] === 'Projetos'), 'o mundo Arquitetura do iPhone chegou ao Windows, com cards e pasta');
  ok(a.mIphT && a.mIphT.trancado, 'o mundo com senha do iPhone chegou ao Windows, ainda trancado');
  const tx = await A.ver(async () => {
    const cofre = JSON.parse(VOX_LS.get('vox_cofre__mIphT') || 'null'); if (!cofre) return null;
    const k = await _cofreImportar(await _cofreDesenvelopar(cofre.pass, 'senha-teste')), h = await _idbGetBruto('vox_history__mIphT');
    return JSON.parse(new TextDecoder().decode(new Uint8Array(await crypto.subtle.decrypt({ name: 'AES-GCM', iv: _b64uDec(h.i) }, k, _b64uDec(h.c))))).map(it => it.text);
  });
  ok(tx && tx[0] === 'Segredo do iPhone.', 'no Windows, a mesma senha abre o mundo trancado');
  ok(a.m1.cards.some(c => c[0] === 'Nota solta do iPhone.') && a.m1.cards.some(c => c[0] === 'Nota do Windows.'), 'o mundo de sempre do Windows tem as notas dos dois');
  ok(b.mWin2 && b.mWin2.cards.length === 1 && b.m1.cards.some(c => c[0] === 'Nota do Windows.') && b.mArq && b.mArq.cards.length === 2, 'o iPhone recebeu o que é do Windows e não perdeu nada');
  const famA = await A.ver(() => VoxEsp.familia()), famB = await B.ver(() => VoxEsp.familia());
  ok(famA.length === 2 && famB.length === 2 && famA.find(x => x.papel === 'base').id === idA && famB.find(x => x.papel === 'base').id === idA, 'os dois viraram família, com o Windows de mestre');
  ok((await A.ver(() => _espPapel().papel)) === 'mestre' && (await B.ver(() => _espPapel().papel)) === 'escravo', 'Windows mestre, iPhone escravo');
  // juntar de novo: nada repete
  for (const X of [A, B]) await X.ver(() => { try { _espFluxo.fechar(); } catch (e) {} });
  const rel = await A.ver(() => VoxEsp.relatorio());
  ok(rel && !rel.total.novos.aqui && !rel.total.novos.la && !(rel.total.mundosSenha.aqui + rel.total.mundosSenha.la) && (rel.trancadosFicam || []).includes('Cofre do iPhone'), 'juntar de novo: nada a mais vai nem vem; o trancado, agora dos dois lados, fica como está (' + JSON.stringify(rel && rel.total.novos) + ')');
}

// 19/12 (Rafa): iPhone e iPad, os dois escravos do mesmo Windows. Antes o Vox pedia que um virasse
// mestre e copiava num sentido só (iPad → iPhone), e o recorte do iPad (escolhido para o Windows)
// barrava os mundos do iPhone. Agora "Igualar com outro escravo" junta nos dois sentidos, todos os
// mundos, e o Windows continua mestre dos dois.
async function doisEscravosIgualam({ A, B, ok }) {
  const WIN = { id: 'aWindows00000001', nome: 'Windows', tipo: 'computador', papel: 'base', jeito: 'tudo', vistoEm: Date.now() - 864e5, mudouEm: 1 };
  // 21/12: três aparelhos na família é do Pro (o grátis vai até 2)
  for (const X of [A, B]) await X.ver(() => localStorage.setItem('vox_presente_pro', JSON.stringify({ ini: new Date().toISOString(), fim: new Date(Date.now() + 864e5).toISOString(), dias: 14 })));
  // A = iPad: escravo do Windows, com um recorte que só leva o mundo de sempre
  await A.semear({ cards: [{ texto: 'Nota do iPad.' }] });
  await A.ver(async w => {
    const l = _mundosLista(); l.push({ id: 'mIpad', nome: 'Desenhos do iPad', desc: '' }); VOX_LS.set('vox_mundos', JSON.stringify(l));
    await _idbSetBruto('vox_history__mIpad', [{ text: 'Esboço da sala.', dt: '2026-06-01T10:00:00.000Z', eid: 'cipadesboco00001', folder: '', tags: [] }]);
    const eu = VoxEsp.eu(); VOX_LS.set('vox_esp_familia', JSON.stringify([w, { id: eu.id, nome: eu.nome, tipo: eu.tipo, papel: 'membro', jeito: 'tudo', vistoEm: Date.now(), mudouEm: 1, recorte: { mundos: { [_mundoAtivo]: 'tudo' } } }]));
    VOX_LS.set('vox_esp_papel', JSON.stringify({ p: 'escravo', em: Date.now() }));
  }, WIN);
  // B = iPhone: escravo do mesmo Windows, com "Arquitetura"
  await B.semear({ cards: [{ texto: 'Nota do iPhone.' }] });
  await B.ver(async w => {
    const l = _mundosLista(); l.push({ id: 'mArq', nome: 'Arquitetura', desc: '' }); VOX_LS.set('vox_mundos', JSON.stringify(l));
    await _idbSetBruto('vox_history__mArq', [
      { text: 'Planta da casa', dt: '2026-05-01T10:00:00.000Z', eid: 'carqplanta000001', folder: '', tags: [] },
      { text: 'Fachada', dt: '2026-05-02T10:00:00.000Z', eid: 'carqfachada00001', folder: '', tags: [] }]);
    const eu = VoxEsp.eu(); VOX_LS.set('vox_esp_familia', JSON.stringify([w, { id: eu.id, nome: eu.nome, tipo: eu.tipo, papel: 'membro', jeito: 'tudo', vistoEm: Date.now(), mudouEm: 1 }]));
    VOX_LS.set('vox_esp_papel', JSON.stringify({ p: 'escravo', em: Date.now() }));
  }, WIN);
  ok((await A.ver(() => _espPapel().papel)) === 'escravo' && (await B.ver(() => _espPapel().papel)) === 'escravo', 'iPad e iPhone começam escravos do Windows');
  ok(await A.ver(() => typeof window._espAbrirIgualar === 'function'), 'o Espelho tem "Igualar com outro escravo"');
  await ouvir(A); await ouvir(B);
  for (const X of [A, B]) await X.ver(() => { VoxEsp.ligar(true); window._abrePerguntar = function () {}; _espAbrirIgualar(); });
  ok(/Igualar com outro escravo/.test(await A.ver(() => document.querySelector('#espFluxo .tx-title').textContent)), 'a tela do QR diz "Igualar com outro escravo"');
  await A.page.click('#espFluxo [data-esp-fx="mostrar"]');
  await A.page.waitForSelector('#espFluxo [data-esp-cod]', { timeout: 20000 });
  const cod = (await A.page.textContent('#espFluxo [data-esp-cod]')).replace(/\s/g, '');
  await B.page.click('#espFluxo [data-esp-fx="ler"]');
  await B.page.fill('#espFxCod', cod);
  await B.page.click('#espFluxo [data-esp-fx="conectar"]');
  const chegou = await esperar(async () => {
    if ((await A.ver(() => _espFluxo.estado().tela)) === 'deixar') await A.page.click('#espFluxo [data-esp-fx="deixar"]');
    return (await A.ver(() => document.querySelectorAll('#espFluxo .esp-rl-c').length)) > 0 && (await B.ver(() => document.querySelectorAll('#espFluxo .esp-rl-c').length)) > 0;
  }, 60000);
  ok(chegou, 'os dois escravos veem o relatório de juntar, não o plano que pede um mestre');
  const tA = await A.ver(() => document.querySelector('#espFluxo.on .tx-modal').textContent);
  ok(/Igualar os dois escravos/.test(tA) && /O mestre continua o mesmo/.test(tA), 'o relatório diz que vai igualar e que o mestre não muda');
  await A.page.click('#espFluxo [data-esp-fx="rlsim"]');
  ok(await esperar(() => B.ver(() => /quer igualar/.test((document.querySelector('#espFluxo .tx-title') || {}).textContent || '') && !!document.querySelector('#espFluxo [data-esp-fx="rlsim"]')), 30000), 'o pedido do iPad chega ao iPhone');
  await B.page.click('#espFluxo [data-esp-fx="rlsim"]');
  ok(await esperar(async () => (await A.ver(() => _espFluxo.estado().tela)) === 'atualizado' && (await B.ver(() => _espFluxo.estado().tela)) === 'atualizado', 90000), 'os dois terminam em "atualizado"');
  const a = await retrato(A), b = await retrato(B);
  const fantA = await A.ver(async () => ((await _idbGetBruto('vox_history__mArq')) || []).filter(it => it.fantasma).length);
  ok(a.mArq && a.mArq.cards.length === 2 && fantA === 0, 'o mundo Arquitetura do iPhone chegou INTEIRO ao iPad (o recorte do Windows não barra; fantasmas: ' + fantA + ')');
  ok(b.mIpad && b.mIpad.cards.length === 1, 'o mundo do iPad chegou ao iPhone');
  ok(a.m1.cards.some(c => c[0] === 'Nota do iPhone.') && b.m1.cards.some(c => c[0] === 'Nota do iPad.'), 'o mundo de sempre tem as notas dos dois, nos dois');
  const famA = await A.ver(() => VoxEsp.familia()), famB = await B.ver(() => VoxEsp.familia());
  ok(famA.find(x => x.papel === 'base').id === WIN.id && famB.find(x => x.papel === 'base').id === WIN.id && famA.length === 3 && famB.length === 3, 'o Windows continua mestre nos dois, e os três são família ' + JSON.stringify(famA.map(x => [x.nome, x.papel])));
  ok((await A.ver(() => _espPapel().papel)) === 'escravo' && (await B.ver(() => _espPapel().papel)) === 'escravo', 'iPad e iPhone continuam escravos');
}

const TESTES_ESP = [
  ['espelho: clone completo', cloneCompleto],
  ['espelho: Wi-Fi caindo no meio', wifiCaindo],
  ['espelho: mundo com senha', mundoComSenha],
  ['espelho: destino já com cards', destinoComCards],
  ['espelho: Desfazer', desfazer],
  ['espelho: plano que não cabe', naoCabe],
  ['espelho: passar do limite', passarDoLimite],
  ['papel: mestre e escravo', papelMestreEscravo],
  ['papel: primeira ligação junta (o mundo do iPhone vai para o Windows)', primeiraLigacaoJunta],
  ['19/12: dois escravos se igualam (iPad e iPhone)', doisEscravosIgualam],
  ['M11/M14: miniatura e medição por pasta', miniEPastas],
  ['M12/M13: recorte, jeito e trazer ao tocar', recorteETrazer],
  ['M15-M18: Atualizar, juntar, lixeira, rascunho', atualizarJuntar],
  ['v2 6/11: juntar do jeito do Windows', juntarWindows],
  ['17/12: juntar mundos (o "Blog (2)" não volta)', juntarMundos],
  ['v2 9/11: a mais nova vence', maisNovaVence],
  ['v2 10/11: aparelho de confiança', confianca],
  ['v2 11/11: chaves pelo Espelho', chavesPeloEspelho],
  ['M19/M20: arquivo .vox', arquivoVox],
];

// WebKit (Playwright no Windows) não tem WebRTC: o canal não roda nele. Este
// teste passa pelo motor sem o canal, para o WebKit conferir o que é dele:
// IndexedDB, fotos, cofre, ponto de restauração e o "Antes da Base".
async function motorSemCanal({ A, B, ok }) {
  await semearBase(A);
  const med = await A.ver(() => VoxEsp.medirAqui());
  ok(med.aproximado && med.mundos === 3 && med.cards === 6 && med.fotos === 3 && med.trancados === 1, `medirAqui: ${med.mundos} mundos, ${med.cards} cards, ${med.fotos} fotos, ${med.trancados} trancado`);
  const pl = await A.ver(m => [VoxEsp.planejar(m, { ...m, cotaGB: 100, usadoGB: 0, aparelho: { id: 'aX', tipo: 'celular' } }), VoxEsp.planejar(m, { ...m, cotaGB: 100, usadoGB: 0, aparelho: { id: 'aX', tipo: 'celular' } }, 'aqui')], med);
  ok(pl[0].baseId === 'aX' && pl[1].baseId === 'aqui', 'planejar sugere o de mais memória e aceita a escolha');
  const pac = await A.ver(async () => {
    const ms = []; for (const m of _mundosLista()) ms.push(await _espMotor._espMundoPacote(m));
    const fotos = [];
    for (const k of await _espMotor._espFotosListar()) {
      const f = await _espMotor._espFotoLer(k), u = new Uint8Array(f.buf); let s = '';
      for (let i = 0; i < u.length; i += 8192) s += String.fromCharCode.apply(null, u.subarray(i, i + 8192));
      fotos.push({ k, mime: f.mime, w: f.w, h: f.h, d: btoa(s) });
    }
    return { ms, fotos };
  });
  await B.semear({ pastas: [{ id: 'fB1', nome: 'Coisas do B' }], cards: [{ texto: 'Nota do B.', pasta: 'fB1', fotos: 1 }] });
  const antes = await retrato(B), fotosAntes = await fotosDe(B);
  const pontoId = await B.ver(async p => {
    const id = await _espMotor._espPontoCriar();
    for (const f of p.fotos) await _imgSalvarIndexedDB(f.k, Uint8Array.from(atob(f.d), c => c.charCodeAt(0)).buffer, f.mime, f.w, f.h);
    window._espTravado = true;
    await _espMotor._espAplicar(p.ms);
    return id;
  }, pac);
  await B.page.reload(); await B.page.waitForFunction(() => typeof addCard === 'function' && Array.isArray(_historyCache), null, { timeout: 30000 }); await B.page.waitForTimeout(1500);
  const dep = await retrato(B), a = await retrato(A);
  ok(Object.keys(dep).length === 3 && JSON.stringify(dep.mEsp2.cards) === JSON.stringify(a.mEsp2.cards), 'os 3 mundos chegaram, com os mesmos cards');
  ok(dep.m1.pastas.some(p => p[1] === 'Guardado de antes') && dep.m1.cards.some(c => c[0] === 'Nota do B.'), 'a nota do B foi para "Antes da Base"');
  const tx = await abrirTrancado(B);
  ok(tx && tx[0] === 'Segredo guardado.', 'a mesma senha abre o mundo trancado');
  const ks = pac.fotos.map(f => f.k);
  ok(await bytesFotos(B, ks) === await bytesFotos(A, ks), 'as fotos guardadas no WebKit têm os mesmos bytes');
  await B.ver(async o => { window._espTravado = true; await _espMotor._espPontoRestaurar(o.id); for (const k of o.ks) await imgApagar(k); }, { id: pontoId, ks });
  await B.page.reload(); await B.page.waitForFunction(() => typeof addCard === 'function' && Array.isArray(_historyCache), null, { timeout: 30000 }); await B.page.waitForTimeout(1500);
  ok(JSON.stringify(await retrato(B)) === JSON.stringify(antes) && JSON.stringify(await fotosDe(B)) === JSON.stringify(fotosAntes), 'o ponto de restauração devolve o destino exatamente como estava');
}

const TESTES = MOTOR === 'webkit' ? [
  ['regressão pacote de mundo com fotos', regressaoPacoteMundo],
  ['M1: id próprio de card', idCard],
  ['webkit: motor do Espelho sem o canal', motorSemCanal],
  ['M11/M14: miniatura e medição por pasta', miniEPastas],
  ['M19/M20: arquivo .vox', arquivoVox],
] : [
  ['wifi: canal vox entre dois aparelhos', canalWifi],
  ['wifi: regressão Transferir pasta', regressaoPastaWifi],
  ['regressão pacote de mundo com fotos', regressaoPacoteMundo],
  ['M1: id próprio de card', idCard],
  ...TESTES_ESP,
  ['telas: encontro (T2)', telasEncontro],
  ['telas: clone (T4 a T6)', telasClone],
  ['telas: atualizar (T12)', telasAtualizar],
  ['telas: blocos (T15)', telasBlocos],
];

(async () => {
  const srv = await servidor();
  const base = 'http://127.0.0.1:' + srv.address().port;
  // mDNS esconde o IP local nos candidatos; entre dois contextos da mesma
  // máquina isso às vezes não resolve. Desligado só aqui no banco.
  const browser = MOTOR === 'webkit' ? await webkit.launch() : await chromium.launch({ args: ['--disable-features=WebRtcHideLocalIpsWithMdns'] });
  console.log('motor: ' + MOTOR + (MOTOR === 'webkit' ? ' (sem WebRTC no Windows: os testes do canal só rodam no Chromium)' : ''));
  const t0 = Date.now();
  for (const [nome, fn] of TESTES) {
    if (FILTRO && !nome.includes(FILTRO)) continue;
    console.log('\n── ' + nome);
    const A = await aparelho(browser, base, 'A');
    const B = await aparelho(browser, base, 'B', { celular: true });
    const ok = (c, m) => { console.log((c ? 'OK      ' : 'FALHOU  ') + m); if (!c) falhas++; return c; };
    try { await fn({ A, B, ok }); }
    catch (e) { ok(false, 'erro no teste: ' + (e && e.message || e).split('\n')[0]); }
    for (const X of [A, B]) {
      const e = X.erros.filter(m => !/Failed to fetch|NetworkError|net::ERR/.test(m));
      ok(!e.length, `sem erro de página no ${X.nome}` + (e.length ? ': ' + e.slice(0, 3).join(' | ') : ''));
      await X.ctx.close();
    }
  }
  await browser.close(); srv.close();
  console.log(`\n${falhas ? 'FALHOU' : 'PASSOU'} · ${falhas} falha(s) · ${pendentes} pendente(s) · ${Math.round((Date.now() - t0) / 1000)} s`);
  process.exit(falhas ? 1 : 0);
})();
