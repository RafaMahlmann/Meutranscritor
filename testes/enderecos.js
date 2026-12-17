// Selo de publicação (Blindagem 9/10, 17/12/2026).
//
// Barra a publicação se o app ganhar um endereço de internet que ninguém
// combinou. Protege contra uma IA enganada (ou uma conta invadida) que tente
// mandar dados do Vox para um lugar desconhecido.
//
// Confere três coisas no index.html e no sw.js:
//  1. Todo endereço http(s)://… escrito no código está em
//     testes/enderecos_permitidos.txt.
//  2. A política de segurança (CSP) do index.html é a mesma de
//     testes/csp_combinada.txt. Mudar a CSP é decisão, não acidente.
//  3. Não há endereço montado aos pedaços para fugir da conferência
//     ('ht' + 'tps://', atob('aHR0c…'), String.fromCharCode(104,116,116,112…)).
//
// Limite honesto: quem tiver a conta do GitHub pode mudar a lista também.
// Por isso toda mudança na lista abre um aviso para o Rafa (selo-aviso.yml),
// e as chaves físicas nas contas (tarefa 7/10) são a outra metade da proteção.
//
// Rodar (na raiz do repositório):  node testes/enderecos.js
// Gravar a CSP atual como combinada (só com pedido do Rafa):
//   node testes/enderecos.js --gravar-csp

const fs = require('fs');
const path = require('path');

const RAIZ = path.resolve(__dirname, '..');
const LISTA = path.join(__dirname, 'enderecos_permitidos.txt');
const CSP_ARQ = path.join(__dirname, 'csp_combinada.txt');
const ARQUIVOS = ['index.html', 'sw.js'];

let falhas = 0;
const ok = (cond, msg) => { console.log((cond ? 'OK    ' : 'FALHOU') + ' ' + msg); if (!cond) falhas++; };

const permitidos = new Set(
  fs.readFileSync(LISTA, 'utf8').split(/\r?\n/).map(l => l.trim()).filter(l => l && !l.startsWith('#'))
);

// ── 1. Endereços escritos no código ──
const achados = new Map(); // endereço -> [arquivo:linha]
for (const f of ARQUIVOS) {
  const linhas = fs.readFileSync(path.join(RAIZ, f), 'utf8').split('\n');
  linhas.forEach((l, i) => {
    const re = /https?:\/\/([A-Za-z0-9.-]+)/g;
    let m;
    while ((m = re.exec(l))) {
      const host = m[1].replace(/\.+$/, '');
      if (!achados.has(host)) achados.set(host, []);
      achados.get(host).push(f + ':' + (i + 1));
    }
  });
}
const novos = [...achados.keys()].filter(h => !permitidos.has(h));
ok(novos.length === 0, `endereços no app: ${achados.size}, todos na lista combinada`);
for (const h of novos) console.log(`       NOVO: ${h}  (em ${achados.get(h).slice(0, 3).join(', ')})`);

// ── 2. A política de segurança (CSP) ──
const html = fs.readFileSync(path.join(RAIZ, 'index.html'), 'utf8');
const csp = (html.match(/http-equiv="Content-Security-Policy"\s+content="([^"]*)"/) || [])[1] || '';
if (process.argv.includes('--gravar-csp')) {
  fs.writeFileSync(CSP_ARQ, csp + '\n');
  console.log('CSP gravada em testes/csp_combinada.txt');
}
const combinada = fs.existsSync(CSP_ARQ) ? fs.readFileSync(CSP_ARQ, 'utf8').trim() : null;
ok(csp !== '', 'o index.html tem política de segurança (CSP)');
ok(combinada !== null && csp === combinada, 'a CSP é a mesma combinada em testes/csp_combinada.txt');
if (combinada !== null && csp !== combinada) {
  console.log('       agora:     ' + csp);
  console.log('       combinada: ' + combinada);
}

// ── 3. Endereço montado aos pedaços ──
const truques = [
  [/['"`]h\s*t?['"`]\s*\+\s*['"`]t?t?ps?:/i, "'ht' + 'tps:' (endereço partido)"],
  [/['"`]https?['"`]\s*\+\s*['"`]:\/\//i, "'https' + '://' (endereço partido)"],
  [/atob\(\s*['"`]aHR0c/, "atob('aHR0c…') (endereço escondido em base64)"],
  [/fromCharCode\(\s*104\s*,\s*116\s*,\s*116\s*,\s*112/, 'String.fromCharCode(104,116,116,112…) (endereço em números)'],
];
for (const f of ARQUIVOS) {
  const txt = fs.readFileSync(path.join(RAIZ, f), 'utf8');
  for (const [re, nome] of truques) {
    const m = re.exec(txt);
    ok(!m, `${f}: sem ${nome}`);
    if (m) console.log('       linha ' + txt.slice(0, m.index).split('\n').length);
  }
}

if (falhas) {
  console.log(`\n${falhas} problema(s). A publicação fica parada até alguém conferir.`);
  console.log('Se o endereço novo é de verdade (pedido do Rafa), acrescente em testes/enderecos_permitidos.txt.');
  process.exit(1);
}
console.log('\nSelo de publicação: tudo certo.');
