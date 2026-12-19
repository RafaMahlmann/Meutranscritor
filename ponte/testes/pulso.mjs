// Teste do Pulso (19/12/2026, plano 47): /v1/pulso, /pulso, o aviso do Freemius e o "plim" do ntfy.
// Roda a ponte de verdade no Node, com um banco de mentira (node:sqlite) montado a partir do
// schema.sql. Não precisa de conta da Cloudflare nem de internet (o fetch do ntfy é de mentira).
//
// Rodar (Node 22 ou mais novo), na pasta ponte/:
//   node --no-warnings testes/pulso.mjs
import { DatabaseSync } from 'node:sqlite';
import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path';
import { createHmac } from 'node:crypto';
const db = new DatabaseSync(':memory:');
db.exec(fs.readFileSync(new URL('../schema.sql', import.meta.url), 'utf8'));
const D1 = { prepare(sql) { let args = []; const st = { bind(...a) { args = a; return st; }, async first() { return db.prepare(sql).get(...args) ?? null; }, async run() { db.prepare(sql).run(...args); return {}; }, async all() { return { results: db.prepare(sql).all(...args) }; } }; return st; },
  async batch(sts) { for (const s of sts) await s.run(); return []; } };
if (!crypto.subtle.timingSafeEqual) crypto.subtle.timingSafeEqual = (a, b) => { a = new Uint8Array(a); b = new Uint8Array(b); return a.length === b.length && a.every((x, i) => x === b[i]); };
const copia = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'ponte-')), 'ponte.mjs');
fs.copyFileSync(new URL('../src/index.js', import.meta.url), copia);
const ponte = (await import('file://' + copia)).default;
const CHAVE = 'sk_teste_freemius_123';
const envBase = { DB: D1, PAINEL_SENHA: 'senha-certa-longa', SAL_IP: 'sal', ORIGENS: 'https://app.voxcharmai.com' };
let env = { ...envBase };
const plins = []; const fetchVerdadeiro = globalThis.fetch;
globalThis.fetch = async (u, o) => { plins.push({ u: String(u), o }); return new Response('{}'); };
let falhas = 0; const ok = (c, m) => { console.log((c ? 'OK    ' : 'FALHOU') + ' ' + m); if (!c) falhas++; };
const hoje = new Date(Date.now() - 3 * 3600e3).toISOString().slice(0, 10);
const pede = (caminho, init = {}) => ponte.fetch(new Request('https://ponte.test' + caminho, init), env, {});
const pulso = async () => (await pede('/v1/pulso')).json();
const aviso = (obj, chave = CHAVE) => { const corpo = JSON.stringify(obj); return pede('/freemius', { method: 'POST', body: corpo, headers: { 'Content-Type': 'application/json', 'x-signature': createHmac('sha256', chave).update(corpo).digest('hex') } }); };
const pagamento = (id, gross, extra = {}) => ({ id, type: 'payment.created', objects: { payment: { id: 'p' + id, gross, is_renewal: false, ...extra }, user: { email: 'compradora@exemplo.com', first: 'Ana' } } });

// 1. Sem nada no banco
let r = await pede('/v1/pulso');
ok(r.status === 200 && r.headers.get('Access-Control-Allow-Origin') === '*', '/v1/pulso responde 200 sem senha, aberto a qualquer site (CORS *)');
let p = await r.json();
ok(p.v === 1 && p.dia === hoje && p.semana.length === 7 && p.semana[6].dia === hoje, 'traz hoje e os 7 dias, terminando hoje');
ok(Object.values(p.hoje).filter((x) => typeof x === 'number').every((x) => x === 0) && p.vendas_total === 0, 'banco vazio: tudo zero');
ok((await pede('/v1/pulso', { method: 'POST' })).status === 405, 'só GET');

// 2. Números de verdade aparecem
db.prepare('INSERT INTO landing_dias (dia, visitas, visitantes, pessoas_gratis, pessoas_assinar) VALUES (?, 30, 12, 4, 2)').run(hoje);
db.prepare('INSERT INTO dias (dia, aparelhos_novos, formaram) VALUES (?, 5, 1)').run(hoje);
r = await pede('/v1/uso/eventos', { method: 'POST', headers: { Origin: 'https://app.voxcharmai.com', 'Content-Type': 'application/json' }, body: JSON.stringify({ id: 'aparelhoTeste0000001', eventos: [{ e: 'instalado', dia: hoje }, { e: 'abriu', dia: hoje }, { e: 'tela_pro', dia: hoje }] }) });
ok(r.status === 200, 'a medição aceita o evento novo "instalado"');
p = await pulso();
ok(p.hoje.visitantes === 12 && p.hoje.visitas === 30 && p.hoje.quer_assinar === 2 && p.hoje.quer_gratis === 4, 'visitas e cliques da landing');
ok(p.hoje.comecaram === 5 && p.hoje.chaves === 1, 'começaram a usar (cortesia) e conectaram a chave');
ok(p.hoje.instalaram === 1 && p.hoje.abriram === 1 && p.hoje.tela_pro === 1, 'instalaram, abriram e tela do Pro (medição)');
ok(!/aparelhoTeste|@/.test(JSON.stringify(p)), 'nenhum código de aparelho nem e-mail no Pulso');

// 3. Aviso do Freemius
ok((await aviso(pagamento('e1', 59))).status === 503, 'sem FREEMIUS_SECRET_KEY: recusa (503)');
env = { ...envBase, FREEMIUS_SECRET_KEY: CHAVE };
ok((await aviso(pagamento('e1', 59), 'chave-errada')).status === 401, 'assinatura errada: recusa (401)');
ok((await pede('/freemius', { method: 'POST', body: '{}' })).status === 401, 'sem assinatura: recusa (401)');
ok((await aviso(pagamento('e1', 59))).status === 200, 'venda assinada certa: aceita');
p = await pulso();
ok(p.hoje.vendas === 1 && p.vendas_total === 1, 'conta 1 venda hoje e no total');
ok(plins.length === 0, 'sem NTFY_TOPICO: nenhum aviso sai');
await aviso(pagamento('e1', 59));
ok((await pulso()).hoje.vendas === 1, 'o mesmo aviso repetido não conta duas vezes');
await aviso(pagamento('e2', -59)); await aviso({ id: 'e3', type: 'license.created', objects: {} });
ok((await pulso()).hoje.vendas === 1, 'reembolso e outros avisos não contam como venda');
env = { ...envBase, FREEMIUS_SECRET_KEY: CHAVE, NTFY_TOPICO: 'vox-pulso-teste-abcdef123456' };
await aviso(pagamento('e4', 59, { is_renewal: true }));
p = await pulso();
ok(p.hoje.renovacoes === 1 && p.hoje.vendas === 1 && p.vendas_total === 1, 'renovação conta à parte, não como venda nova');
ok(plins.length === 1 && plins[0].u === 'https://ntfy.sh', 'com NTFY_TOPICO: sai 1 aviso para o ntfy');
const msg = plins.length ? JSON.parse(plins[0].o.body) : {};
ok(msg.topic === env.NTFY_TOPICO && /renova/.test(msg.title) && /Hoje: 1 venda/.test(msg.message) && msg.click === 'https://ponte.test/pulso', 'o aviso diz o que foi e a conta do dia, e abre a telinha: ' + msg.message);
ok(!/compradora|Ana|@|59/.test(JSON.stringify(msg)), 'o aviso não leva nome, e-mail nem valor');
await aviso(pagamento('e5', 59));
ok(plins.length === 2 && /venda nova/.test(JSON.parse(plins[1].o.body).title) && (await pulso()).hoje.vendas === 2, 'venda nova: "Vox: venda nova!" e conta 2');

// 4. A telinha
r = await pede('/pulso');
let h = await r.text();
ok(r.status === 200 && /Pulso do Vox/.test(h) && />12</.test(h) && />2</.test(h), 'a telinha /pulso mostra os números de hoje');
ok(/default-src 'none'/.test(r.headers.get('Content-Security-Policy') || '') && !/<script/i.test(h), 'a telinha não roda JavaScript e tem a trava de conteúdo (CSP)');
ok((await pede('/pulso.webmanifest')).status === 200 && (await pede('/pulso.svg')).status === 200, 'dá para instalar a telinha como app (manifesto e ícone)');

// 5. Desligar no painel
db.prepare("INSERT INTO ajustes (chave, valor) VALUES ('pulso_publico', 0)").run();
ok((await pede('/v1/pulso')).status === 404 && (await pede('/pulso')).status === 404, 'Pulso desligado no painel: os dois respondem 404');
r = await pede('/painel', { headers: { Authorization: 'Basic ' + btoa('rafa:senha-certa-longa'), 'CF-Connecting-IP': '9.9.9.9' } });
ok(r.status === 200 && /name="pulso_publico"/.test(await r.text()), 'o painel tem a chave "Pulso ligado"');

globalThis.fetch = fetchVerdadeiro;
console.log(falhas ? `\n${falhas} falha(s)` : '\nPulso: tudo certo.');
process.exit(falhas ? 1 : 0);
