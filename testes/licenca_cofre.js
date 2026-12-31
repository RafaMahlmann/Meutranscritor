// Blindagem 5/10 (17/12/2026): a segunda porta de licença, "VOX1", do Cofre.
// Confere os vetores do contrato (pasta 45, FORMATO_LICENCA.md) dentro do app,
// a ativação pela tela do Pro ("Licenciado para…"), a reconferência ao abrir
// (cancelada e carimbo de teste caem), e que a chave sk_ continua indo para o
// Freemius exatamente como antes. Nenhum pedido sai para a rede.
// O carimbo t1 é de TESTE e público de propósito; só vale em 127.0.0.1 com ?licencateste=1.
// Rodar na raiz do Meutranscritor:  node testes/licenca_cofre.js
// MOTORES=chromium,webkit (padrão os dois; motor não instalado é avisado e pulado).
const http = require('http'), fs = require('fs'), path = require('path');
let pw; try { pw = require('playwright'); } catch (e) { pw = require('playwright-core'); }
const RAIZ = path.resolve(__dirname, '..');
const MOTORES = (process.env.MOTORES || 'chromium,webkit').split(',');
const TIPOS = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.json': 'application/json', '.css': 'text/css', '.png': 'image/png', '.svg': 'image/svg+xml', '.wasm': 'application/wasm', '.woff2': 'font/woff2' };
// Copiados de vox-docs-privados/cofre/teste/vetores.json (só as licenças; refazer se a t1 mudar).
const VETORES = [
 {
  "nome": "valida_vitalicia",
  "licenca": "VOX1.eyJ2IjoxLCJraWQiOiJ0MSIsInBsIjoicHJvIiwiZHQiOiIyMDI2LTEyLTE3IiwiaWQiOiJMLTkwMDAwMSIsImVtIjoiYW5hQGV4ZW1wbG8uY29tIiwiZXgiOm51bGx9.v9cubqKCxuWv6wRYN98E7I4U2cZxnENtLUVegQa4_7Ipaap7nh2LAwl4rIQFsrScegV8iG-DW8dAuZ5_fMWmCQ",
  "espera": "ok"
 },
 {
  "nome": "valida_com_validade",
  "licenca": "VOX1.eyJ2IjoxLCJraWQiOiJ0MSIsInBsIjoicHJvIiwiZHQiOiIyMDI2LTEyLTE3IiwiaWQiOiJMLTkwMDAwMiIsImVtIjoiYnJ1bm9AZXhlbXBsby5jb20iLCJleCI6IjIwOTktMTItMzEifQ.yp9vRe8XEPA_KFK20xY0cUDhvyiAulGBtPXcTOmjszTkPMVei8Nnctc3YaxZt6FUpIvlcp5d5wjjxJr8NHXtDg",
  "espera": "ok"
 },
 {
  "nome": "vencida",
  "licenca": "VOX1.eyJ2IjoxLCJraWQiOiJ0MSIsInBsIjoicHJvIiwiZHQiOiIyMDI0LTAxLTMxIiwiaWQiOiJMLTkwMDAwMyIsImVtIjoiY2FybGFAZXhlbXBsby5jb20iLCJleCI6IjIwMjUtMDEtMzEifQ.eRS5e60RdQZE_ok__WL67y8bpH8nIOMCPZ7E5NI7XQ4pfehtkuxnjF8ivytSqSYoVssZnpipNdCcdHZOn6WhDA",
  "espera": "vencida"
 },
 {
  "nome": "letra_trocada",
  "licenca": "VOX1.eyJ2IjoxLCJraWQiOiJ0MSIsInBsIjoicHJvIiwiZHQiOiIyMDI2LTEyLTE3IiwiaWQiOiJMLTkwMDAwNCIsImVtIjoiZGF2aUBleGVtcGxvLmNvbiIsImV4IjpudWxsfQ.tdKex6CECz376eAshG6Q8JEGF0rDpnCAl4z_dZNN_ExVenl8YxvYTQ1lBGTdwsDu2aBBcf2P9kTDaWyNY1cXAw",
  "espera": "selo"
 },
 {
  "nome": "carimbo_desconhecido",
  "licenca": "VOX1.eyJ2IjoxLCJraWQiOiJ6OSIsInBsIjoicHJvIiwiZHQiOiIyMDI2LTEyLTE3IiwiaWQiOiJMLTkwMDAwNSIsImVtIjoiZXZhQGV4ZW1wbG8uY29tIiwiZXgiOm51bGx9.zrNPIsy3EouQOVq5UgbhOfww-qDn3Dn0oEzMkfcDs-Pfut2Lnpo81V-nk3prljAnazIGb6AKBX4khwi5iwaaDQ",
  "espera": "carimbo_desconhecido"
 },
 {
  "nome": "cancelada",
  "licenca": "VOX1.eyJ2IjoxLCJraWQiOiJ0MSIsInBsIjoicHJvIiwiZHQiOiIyMDI2LTEyLTE3IiwiaWQiOiJMLTkwMDAwNiIsImVtIjoiZmFiaW9AZXhlbXBsby5jb20iLCJleCI6bnVsbH0.bSciKlxvFOoxoCrTdzs2Zi-_ma9Wwi39LWN3aZaW2hkKOhhm7RVk3UkIt_FkHPiY9u1xkXDtpYS6irX_-5E-DA",
  "espera": "cancelada"
 },
 {
  "nome": "sem_prefixo",
  "licenca": "VOX2.eyJ2IjoxLCJraWQiOiJ0MSIsInBsIjoicHJvIiwiZHQiOiIyMDI2LTEyLTE3IiwiaWQiOiJMLTkwMDAwNyIsImVtIjoiZ2lsQGV4ZW1wbG8uY29tIiwiZXgiOm51bGx9.nHHNvT3WU7shr88JCPWNjCdyWtFdZfZ_UQb33PBfa4xnQFE6uXpBErHJSGGpli4utcjRU1R9OJNtaY4smDPoDw",
  "espera": "formato"
 },
 {
  "nome": "duas_partes",
  "licenca": "VOX1.eyJ2IjoxLCJraWQiOiJ0MSIsInBsIjoicHJvIiwiZHQiOiIyMDI2LTEyLTE3IiwiaWQiOiJMLTkwMDAwOCIsImVtIjoiaHVnb0BleGVtcGxvLmNvbSIsImV4IjpudWxsfQ",
  "espera": "formato"
 },
 {
  "nome": "com_espacos_e_quebras",
  "licenca": "  VOX1.eyJ2IjoxLCJraWQiOiJ0MSIsInBsIjoicHJ\nvIiwiZHQiOiIyMDI2LTEyLTE3IiwiaWQiOiJMLTkwMDAwOSIsI \r\nmVtIjoiaXJpc0BleGVtcGxvLmNvbSIsImV4IjpudWxsfQ.D4R_Um5EYzfyWByJc7GR7T0MWAgU1qFD-p78tGjspSA6MZsXbqk-7UC8n7ZeINJeSGxn39_DP42gNWE-6R7UAg\n",
  "espera": "ok"
 }
];
const CANCELADA_TESTE = 'L-900006';
const VALIDA = VETORES.find(v => v.nome === 'valida_vitalicia').licenca;
const COM_VALIDADE = VETORES.find(v => v.nome === 'valida_com_validade').licenca;
const COM_ESPACOS = VETORES.find(v => v.nome === 'com_espacos_e_quebras').licenca;
const v = n => VETORES.find(x => x.nome === n).licenca;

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
const ok = (nome, cond, extra) => { console.log((cond ? '  ok   ' : '  FALHA ') + nome + (!cond && extra !== undefined ? '  → ' + JSON.stringify(extra) : '')); if (!cond) falhas++; };

async function rodar(motor, base) {
  let b;
  try { b = await pw[motor].launch(); } catch (e) { console.log('\n== ' + motor + ': NÃO INSTALADO neste ambiente, pulado (' + String(e.message).split('\n')[0] + ')'); return false; }
  const en = motor === 'webkit';
  console.log('\n== ' + motor + (en ? ' (iPhone 13, inglês)' : ' (Galaxy S8, português)') + ' ==');
  const dev = en ? pw.devices['iPhone 13'] : pw.devices['Galaxy S8'];
  const ctx = await b.newContext(Object.assign({}, dev, { serviceWorkers: 'block', locale: en ? 'en-US' : 'pt-BR' }));
  await ctx.addInitScript(lang => { try { if (!localStorage.getItem('vox_cfg')) localStorage.setItem('vox_cfg', JSON.stringify({ provider: 'groqwhisper', apiKeyGroq: 'simulada', aiRenameProvider: 'nao', lang })); localStorage.setItem('vox_presente_nao', '1'); } catch (e) {} }, en ? 'en' : 'pt');
  // Rede: tudo fora do servidor local é bloqueado; o Freemius é simulado e contado.
  const freemius = [];
  await ctx.route(u => !/^https?:\/\/127\.0\.0\.1/.test(String(u)), route => {
    const u = route.request().url(), cab = { 'access-control-allow-origin': '*' };
    if (u.includes('api.freemius.com')) {
      freemius.push(u);
      if (u.includes('/licenses/activate.json')) return route.fulfill({ headers: cab, json: { install_id: 777, license_plan_name: 'Pro', license_plan_id: 1 } });
      if (u.includes('/license.json')) return route.fulfill({ headers: cab, json: { expiration: null, is_cancelled: false, plan_id: 1, quota: 6, activated: 1 } });
      if (u.includes('/licenses/deactivate.json')) return route.fulfill({ headers: cab, json: {} });
    }
    return route.abort();
  });
  const pg = await ctx.newPage();
  const erros = []; pg.on('pageerror', e => erros.push(String(e.message || e)));
  const abrir = async q => { await pg.goto(base + '/' + q, { waitUntil: 'domcontentloaded' }); await pg.waitForTimeout(3500); };
  const tela = async () => { await pg.evaluate(() => { document.querySelectorAll('.ob-overlay,#cortesiaOverlay').forEach(o => { if (o.id !== 'proOverlay') o.style.display = 'none'; }); abrirVoxPro(); }); await pg.waitForTimeout(400); };
  const ativar = async txt => {
    // Desde 21/12 o grátis vê primeiro a tela comparativa; a chave fica em "Já assinou? Colar a chave".
    if (!(await pg.locator('#proChave').isVisible().catch(() => false)) && await pg.locator('.pro2-chave').count()) { await pg.locator('.pro2-chave').first().click({ force: true }); await pg.waitForTimeout(300); }
    await pg.locator('#proChave').fill(txt);
    await pg.locator('#proAtivarBtn').click({ force: true });
    await pg.waitForTimeout(900);
  };
  const corpoPro = () => pg.evaluate(() => document.querySelector('#proOverlay .ob-body')?.innerText || '');
  const estado = () => pg.evaluate(() => ({ pro: _proLicencaAtiva(), l: _licenca() }));

  // 1) Vetores do contrato, conferidos pelo próprio app
  await abrir('?licencateste=1');
  await pg.evaluate(c => VOX_LIC_CANCELADAS.push(c), CANCELADA_TESTE);
  for (const x of VETORES) {
    const r = await pg.evaluate(t => _licVoxConferir(t), x.licenca);
    const deu = r.ok ? 'ok' : r.motivo;
    ok('vetor ' + x.nome + ': ' + x.espera, deu === x.espera, deu);
  }
  const folga = await pg.evaluate(t => { const ex = Date.parse('2025-01-31T23:59:59.999Z'); return Promise.all([_licVoxConferir(t, ex + 6 * 864e5), _licVoxConferir(t, ex + 8 * 864e5)]); }, v('vencida'));
  ok('folga de 7 dias: 6 dias depois vale, 8 não', folga[0].ok && folga[1].motivo === 'vencida', folga);
  await pg.evaluate(c => VOX_LIC_CANCELADAS.splice(VOX_LIC_CANCELADAS.indexOf(c), 1), CANCELADA_TESTE);

  // 2) Ativar pela tela do Pro (colada com espaços e quebras, como vem do e-mail)
  await tela();
  await ativar(COM_ESPACOS);
  let st = await estado(), txt = await corpoPro();
  ok('licença VOX1 ativa o Pro', st.pro && st.l && st.l.origem === 'cofre' && st.l.id === 'L-900009', st.l);
  ok('a tela diz "' + (en ? 'Licensed to' : 'Licenciado para') + ' iris@exemplo.com"', (en ? /Licensed to iris@exemplo\.com/ : /Licenciado para iris@exemplo\.com/).test(txt), txt);
  ok('a tela mostra vitalícia e o número da licença', (en ? /lifetime/i : /vitalício/).test(txt) && /L-900009/.test(txt), txt);
  ok('nenhum pedido foi para o Freemius', freemius.length === 0, freemius);
  ok('a licença fica guardada sem espaços', st.l.texto === COM_ESPACOS.replace(/\s+/g, ''));
  const menu = await pg.evaluate(() => document.getElementById('btnProFixoTxt')?.textContent || '');
  ok('o botão do topo vira "Pro"', menu === 'Pro', menu);

  // 3) Abrir de novo: continua; sem ?licencateste=1 (app de verdade), a t1 cai
  await abrir('?licencateste=1');
  st = await estado();
  ok('reabrir com o carimbo de teste: continua Pro', st.pro && !st.l.cancelada, st.l);
  await abrir('');
  st = await estado();
  ok('sem ?licencateste=1 o carimbo t1 não vale: volta pro grátis', !st.pro && st.l.cancelada && st.l.motivo === 'vox1_carimbo_desconhecido', st.l);
  // 6/10 (31/12/2026): o carimbo de produção entrou. Aqui só dá para provar que ele
  // é uma chave Ed25519 boa e que ninguém passa com um selo falso em nome dele.
  const m1 = await pg.evaluate(async () => {
    const k = await crypto.subtle.importKey('raw', _licVoxBytes(VOX_CARIMBOS.m1), { name: 'Ed25519' }, false, ['verify']).then(k => k.type, e => String(e));
    const b64 = s => btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
    const carga = b64(JSON.stringify({ v: 1, kid: 'm1', pl: 'pro', dt: '2026-12-31', id: 'L-999999', em: 'falso@exemplo.com', ex: null }));
    const r = await _licVoxConferir('VOX1.' + carga + '.' + b64('x'.repeat(64)));
    return { k, falso: r.ok ? 'ok' : r.motivo };
  });
  ok('m1 de produção é uma chave pública válida', m1.k === 'public', m1);
  ok('selo falso em nome do m1 é recusado', m1.falso === 'selo', m1);
  ok('e nenhum pedido foi para o Freemius', freemius.length === 0, freemius);

  // 4) Cancelada no Cofre: cai na próxima conferência
  await abrir('?licencateste=1');
  st = await estado();
  ok('com o carimbo de volta, a mesma licença volta a valer (nada foi apagado)', st.pro && !st.l.cancelada, st.l);
  await pg.evaluate(() => _licencaSalvar(null));
  await tela(); await ativar(COM_VALIDADE);
  st = await estado();
  ok('licença com validade (2099) ativa o Pro', st.pro && st.l.expira === '2099-12-31 23:59:59', st.l);
  txt = await corpoPro();
  ok('a tela mostra a validade', /2099/.test(txt), txt);
  await pg.evaluate(() => { VOX_LIC_CANCELADAS.push('L-900002'); _licencaTalvezConferir(); });
  await pg.waitForTimeout(600);
  st = await estado();
  const aviso = await pg.evaluate(() => document.getElementById('toastMsg')?.textContent || '');
  ok('cancelada no Cofre: ao conferir, volta pro grátis', !st.pro && st.l.cancelada && st.l.motivo === 'vox1_cancelada', st.l);
  ok('e avisa que o Pro não está mais ativo', /no longer active|não está mais ativo/.test(aviso), aviso);
  await tela();
  txt = await corpoPro();
  ok('a tela do Pro mostra que a licença antiga não vale mais', /no longer active|não está mais ativa/.test(txt), txt);

  // 5) Recusas com o motivo certo, sem apagar o que a pessoa colou
  await pg.evaluate(() => { _licencaSalvar(null); _proRender(''); });
  const recusas = [
    ['letra_trocada', en ? /doesn't check out/ : /não confere/],
    ['vencida', en ? /expired on/ : /venceu em/],
    ['carimbo_desconhecido', en ? /newer version/ : /versão mais nova/],
    ['duas_partes', en ? /incomplete/ : /incompleta/],
  ];
  for (const [nome, re] of recusas) {
    await ativar(v(nome));
    const erro = await pg.evaluate(() => document.querySelector('#proOverlay .pro-aviso.erro')?.textContent || '');
    const campo = await pg.inputValue('#proChave');
    ok('recusa "' + nome + '" com a frase certa', re.test(erro), erro);
    ok('  e o texto colado continua no campo', campo === v(nome));
    ok('  e o Pro não liga', !(await estado()).pro);
  }
  await pg.evaluate(c => VOX_LIC_CANCELADAS.push(c), CANCELADA_TESTE);
  await ativar(v('cancelada'));
  const erroC = await pg.evaluate(() => document.querySelector('#proOverlay .pro-aviso.erro')?.textContent || '');
  ok('recusa "cancelada" com a frase certa', (en ? /was cancelled/ : /foi cancelada/).test(erroC), erroC);
  ok('nenhum pedido foi para o Freemius nas recusas', freemius.length === 0, freemius);

  // 6) Tirar deste aparelho
  await ativar(VALIDA);
  ok('ativa de novo', (await estado()).pro);
  await pg.evaluate(() => _licVoxRemoverPerguntar()); await pg.waitForTimeout(200);
  await pg.locator('#proOverlay .ob-btn').first().click({ force: true }); await pg.waitForTimeout(300);
  st = await estado();
  ok('"Tirar deste aparelho" volta pro grátis e apaga só a licença', !st.pro && st.l === null, st.l);
  ok('sem pedido ao Freemius ao tirar', freemius.length === 0, freemius);

  // 7) O caminho do Freemius (sk_) continua igual
  await pg.evaluate(() => _proRender(''));
  await ativar('sk_teste_1234567890');
  st = await estado(); txt = await corpoPro();
  ok('sk_ ainda vai para o Freemius (ativar + conferir)', freemius.some(u => u.includes('/licenses/activate.json')) && freemius.some(u => u.includes('/license.json')), freemius);
  ok('sk_ liga o Pro com install_id do Freemius e sem origem cofre', st.pro && st.l.install_id === '777' && !st.l.origem, st.l);
  ok('a tela do sk_ é a de sempre (Desativar neste aparelho, sem "Licenciado para")', (en ? /Deactivate on this device/ : /Desativar neste aparelho/).test(txt) && !/Licensed to|Licenciado para/.test(txt), txt);

  ok('sem erros na página', erros.length === 0, erros.slice(0, 3));
  await b.close();
  return true;
}

(async () => {
  const srv = await servidor();
  const base = 'http://127.0.0.1:' + srv.address().port;
  const rodou = [];
  for (const m of MOTORES) if (await rodar(m, base)) rodou.push(m);
  srv.close();
  console.log('\nMotores testados: ' + (rodou.join(', ') || 'nenhum') + (falhas ? '\n' + falhas + ' falha(s).' : '\nTudo verde.'));
  process.exit(falhas || !rodou.length ? 1 : 0);
})();
