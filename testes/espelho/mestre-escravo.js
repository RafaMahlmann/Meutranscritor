// Espelho · mestre e escravo (14/12/2026) — teste de tela, um aparelho.
//
// Confere os 5 pedidos do Rafa: (1) o primeiro toque no Espelho abre a escolha
// mestre/escravo, com aviso antes de trocar o mestre; (2) a etiqueta sob o
// Espelho; (3) o teto de aparelhos; (4) "Aparelhos da família" com Adicionar,
// Trocar e Procurar; (5) ao adicionar, mostrar ou ler o QR (sem câmera, sugere
// mostrar). O caminho entre dois aparelhos está no banco.js ("papel: ...").
//
// Rodar (na raiz do repositório):
//   node testes/espelho/mestre-escravo.js [chromium|webkit|ambos] [pasta para prints]
// Sai com código 0 se passou.

const http = require('http');
const fs = require('fs');
const path = require('path');
const PW = require('playwright');

const RAIZ = path.resolve(__dirname, '..', '..');
const QUAIS = (process.argv[2] || 'ambos') === 'ambos' ? ['chromium', 'webkit'] : [process.argv[2]];
const PRINTS = process.argv[3] || '';
if (PRINTS) fs.mkdirSync(PRINTS, { recursive: true });
const TIPOS = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.json': 'application/json', '.css': 'text/css', '.png': 'image/png', '.svg': 'image/svg+xml', '.wasm': 'application/wasm' };
let falhas = 0;

function servidor() {
  return new Promise(res => {
    const s = http.createServer((q, r) => {
      let p = path.join(RAIZ, decodeURIComponent(q.url.split('?')[0].split('#')[0]));
      if (p.endsWith('/') || p.endsWith(path.sep)) p += 'index.html';
      // sem Range o WebKit trava no vídeo da abertura: o teste não precisa dele
      if (/\.mp4$/.test(p)) { r.writeHead(404); r.end(); return; }
      fs.readFile(p, (e, d) => { if (e) { r.writeHead(404); r.end(); return; } r.writeHead(200, { 'Content-Type': TIPOS[path.extname(p)] || 'application/octet-stream' }); r.end(d); });
    });
    s.listen(0, '127.0.0.1', () => res(s));
  });
}
const tela = pg => pg.evaluate(() => { const m = document.querySelector('#espFluxo.on .tx-modal'); return m ? m.getAttribute('data-esp-tela') : null; });
const texto = pg => pg.evaluate(() => (document.querySelector('#espFluxo.on .tx-modal') || {}).textContent || '');
const etiqueta = pg => pg.evaluate(() => { const e = document.querySelector('#espAstro .esp-astro-papel'); return e && !e.hidden ? e.textContent : ''; });
const clica = (pg, sel) => pg.evaluate(s => { const b = document.querySelector(s); if (!b) throw new Error('não achei ' + s); b.click(); }, sel);
const visiveis = pg => pg.evaluate(() => [...document.querySelectorAll('#espAstro .esp-roda-it')].filter(w => !w.hidden).map(w => w.querySelector('button').textContent.trim()));
// o modal cabe inteiro na largura da tela?
const cabe = pg => pg.evaluate(() => { const m = document.querySelector('#espFluxo.on .tx-modal'); if (!m) return false; const r = m.getBoundingClientRect(); return r.left >= -1 && r.right <= innerWidth + 1 && m.scrollWidth <= m.clientWidth + 1; });

(async () => {
  const srv = await servidor();
  const base = 'http://127.0.0.1:' + srv.address().port;
  for (const motor of QUAIS) {
    for (const larg of [1280, 375]) {
    // O WebKit da CI às vezes fecha a página sozinho, cada vez num passo diferente:
    // nesse caso, abre um navegador novo e refaz a largura (até 3 vezes).
    for (let tentativa = 1; tentativa <= 3; tentativa++) {
      const b = await PW[motor].launch();
      const linhas = []; let falhasAqui = 0, caiu = false;
      const ok = (c, m) => { linhas.push((c ? 'OK      ' : 'FALHOU  ') + `[${motor} ${larg}] ` + m); if (!c) falhasAqui++; return c; };
      const ctx = await b.newContext({ locale: 'pt-BR', viewport: { width: larg, height: larg > 600 ? 860 : 812 } });
      // a boas-vindas do presente (26.1) tem teste próprio (pequenos-pro): aqui ela não pode cobrir o céu
      await ctx.addInitScript(() => { try { localStorage.setItem('vox_cortesia_recusou', '1'); localStorage.setItem('vox_presente_bv', '1'); } catch (e) {} });
      await ctx.route(u => !u.href.startsWith(base), r => r.abort());
      const pg = await ctx.newPage(); const erros = []; pg.on('pageerror', e => erros.push(e.message));
      const foto = async n => { if (PRINTS) await pg.screenshot({ path: path.join(PRINTS, `me_${motor}_${larg}_${n}.png`) }); };
      await pg.goto(base + '/index.html');
      await pg.waitForFunction(() => typeof addCard === 'function' && window.VoxEsp && window._espFluxo, null, { timeout: 30000 });
      await pg.waitForTimeout(1500);
      await pg.evaluate(() => { try { closeIntroVideo(); } catch (e) {} const m = document.getElementById('micOverlay'); if (m) m.style.display = 'none'; });
      const ent = pg.locator('button[aria-label^="Entrar em"]').first(); if (await ent.count()) { await ent.click().catch(() => {}); await pg.waitForTimeout(1000); }
      // o céu leva um tempo para abrir (no WebKit em 375 px, mais): espera o planetoide aparecer
      const astroVisivel = () => pg.evaluate(() => { const b = document.querySelector('#espAstro .esp-astro-bt'); if (!b) return false; const r = b.getBoundingClientRect(); return r.width > 0 && r.left >= 0 && r.right <= innerWidth && getComputedStyle(b).visibility !== 'hidden'; });
      // "Entrar em…" fecha o céu com atraso: confere algumas vezes e reabre se ele fechou
      for (let i = 0; i < 6; i++) {
        await pg.waitForTimeout(1500);
        const on = await pg.evaluate(() => { const g = document.getElementById('galaxia'); return g.classList.contains('on') && !g.classList.contains('abrindo'); });
        if (on && i >= 1) break;
        if (!on) await pg.evaluate(() => { try { abrirGalaxia(); } catch (e) {} });
      }
      await pg.locator('#espAstro .esp-astro-bt').waitFor({ state: 'visible', timeout: 20000 }).catch(() => {});
      for (let i = 0; i < 20 && !(await astroVisivel()); i++) await pg.waitForTimeout(500);
      await pg.waitForTimeout(900);
      try {
      ok(await pg.evaluate(() => !!document.querySelector('#espAstro .esp-astro-bt') && !VoxEsp.falso), 'o Espelho está no céu, com o motor de verdade');

      // ── 1. primeiro passo: a escolha ──
      ok(await etiqueta(pg) === '', 'sem papel escolhido, não há etiqueta');
      await pg.click('#espAstro .esp-astro-bt'); await pg.waitForTimeout(500);
      ok(await tela(pg) === 'papel', 'o primeiro toque no Espelho abre a escolha mestre/escravo (não o menu antigo)');
      const t1 = await texto(pg);
      ok(/Este aparelho é o mestre de todos/.test(t1) && /Este aparelho segue o mestre \(escravo\)/.test(t1), 'as duas opções com as palavras do Rafa');
      ok(/Escolher não apaga nada/.test(t1), 'avisa que escolher não apaga nada');
      ok(await pg.evaluate(() => !document.getElementById('espAstro').classList.contains('aberto')), 'o menu de antes não abriu junto');
      ok(await cabe(pg), 'a tela da escolha cabe na largura');
      await foto('1_escolha');
      await clica(pg, '#espFluxo [data-esp-fx="papelmestre"]'); await pg.waitForTimeout(500);
      ok(await tela(pg) === 'papelpronto' && /Este aparelho é o mestre/.test(await texto(pg)), 'escolheu mestre: tela de pronto');
      await foto('1b_pronto');
      // ── 2. etiqueta ──
      ok(await etiqueta(pg) === 'mestre', 'embaixo do Espelho aparece "mestre"');
      ok(await pg.evaluate(() => { const f = VoxEsp.familia(); const eu = _espFluxo.chama('eu'); return f.find(x => x.papel === 'base').id === eu.id; }), 'mestre = a Base da família');

      // ── 5. adicionar: mostrar ou ler ──
      await clica(pg, '#espFluxo [data-esp-fx="ppadicionar"]'); await pg.waitForTimeout(700);
      ok(await tela(pg) === 'inicio', '"Adicionar aparelho" abre a tela de ligar');
      const t5 = await texto(pg);
      ok(/Adicionar aparelho/.test(t5) && /Este aparelho mostra o QR/.test(t5) && /Este aparelho lê o QR/.test(t5), 'escolhe se este aparelho mostra ou lê o QR');
      const cam = await pg.evaluate(() => navigator.mediaDevices && navigator.mediaDevices.enumerateDevices ? navigator.mediaDevices.enumerateDevices().then(l => l.some(d => d.kind === 'videoinput')).catch(() => null) : false); // WebKit sem mediaDevices = sem câmera
      const sug = await pg.evaluate(() => { const b = document.querySelector('#espFluxo .esp-ad-ops .esp-pp-tag'); return b && b.closest('[data-esp-ad]').getAttribute('data-esp-ad'); });
      ok(sug === 'mostrar', 'num computador (ou sem câmera), sugere mostrar o QR (' + sug + ')');
      if (cam === false) ok(/Não achei câmera neste aparelho/.test(await texto(pg)), 'sem câmera: avisa e sugere mostrar');
      ok(await cabe(pg), 'a tela de adicionar cabe na largura');
      await foto('5_adicionar');
      await clica(pg, '#espFluxo [data-esp-ad="ler"]'); await pg.waitForTimeout(400);
      ok(await tela(pg) === 'ler', '"Este aparelho lê o QR" abre a câmera/código');
      await pg.evaluate(() => _espFluxo.fechar()); await pg.waitForTimeout(300);

      // menu do mestre
      await pg.click('#espAstro .esp-astro-bt'); await pg.waitForTimeout(700);
      const mm = await visiveis(pg);
      ok(mm.some(x => /Juntar seus aparelhos/.test(x)) && mm.some(x => /Adicionar aparelho/.test(x)) && mm.some(x => /Mestre ou escravo\?/.test(x)) && !mm.some(x => /Receber do mestre/.test(x)), 'menu do mestre: ' + mm.join(' · '));
      await foto('2_menu_mestre');
      await pg.evaluate(() => window._espAstro.fecha()); await pg.waitForTimeout(300);

      // ── 4 e 3. Seus aparelhos ──
      await pg.evaluate(() => _espAbrirFamilia()); await pg.waitForTimeout(800);
      const f4 = await pg.evaluate(() => { const r = document.getElementById('espFluxo'); return { grupo: !!r.querySelector('.esp-fam-grupo'), bts: [...r.querySelectorAll('.esp-fam-ac3 button')].map(b => b.textContent.trim()), pp: (r.querySelector('.esp-fam-pp') || {}).textContent, lim: (r.querySelector('.esp-lim-t b') || {}).textContent }; });
      ok(f4.grupo && f4.bts.join('|') === 'Adicionar aparelho|Trocar aparelho|Procurar aparelho', 'Aparelhos da família: ' + f4.bts.join(', '));
      ok(f4.pp === 'mestre', 'este aparelho aparece como mestre na lista');
      ok(f4.lim === '1 de 2', 'teto de aparelhos: ' + f4.lim);
      ok(await cabe(pg), 'Seus aparelhos cabe na largura');
      await foto('4_familia');
      await clica(pg, '#espFluxo [data-esp-fx="famtroca"]'); await pg.waitForTimeout(400);
      ok(await tela(pg) === 'trocar' && /Ainda não há outro aparelho/.test(await texto(pg)), 'Trocar sem outro aparelho explica e oferece Adicionar');
      await clica(pg, '#espFluxo [data-esp-fx="trvolta"]'); await pg.waitForTimeout(400);
      await clica(pg, '#espFluxo [data-esp-fx="famprocura"]'); await pg.waitForTimeout(400);
      ok(await tela(pg) === 'procurar' && /código de 6 letras/.test(await texto(pg)) && await pg.evaluate(() => !!document.querySelector('#espFluxo [data-esp-fx="mostrar"]')), 'Procurar explica o limite do navegador e oferece mostrar o QR');
      await pg.evaluate(() => _espFluxo.fechar()); await pg.waitForTimeout(300);

      // ── com outro aparelho na família: trocar o mestre pede confirmação ──
      await pg.evaluate(() => { const l = JSON.parse(VOX_LS.get('vox_esp_familia')); l.forEach(x => { x.papel = 'membro'; }); l.push({ id: 'aWin', nome: 'Computador Windows', tipo: 'computador', papel: 'base', jeito: 'tudo', vistoEm: Date.now(), mudouEm: Date.now() + 5 }); VOX_LS.set('vox_esp_familia', JSON.stringify(l)); _espAstro.sinc(); });
      ok(await etiqueta(pg) === 'escravo', 'quando outro aparelho é a Base, a etiqueta diz "escravo"');
      await pg.evaluate(() => _espAbrirPapel()); await pg.waitForTimeout(400);
      ok(/agora/.test(await pg.evaluate(() => document.querySelector('#espFluxo [data-esp-fx="papelescravo"]').textContent)), 'a escolha marca o papel de agora');
      await clica(pg, '#espFluxo [data-esp-fx="papelmestre"]'); await pg.waitForTimeout(400);
      const tc = await texto(pg);
      ok(await tela(pg) === 'papelconf' && /Hoje o mestre é o “Computador Windows”/.test(tc) && /Nada é apagado/.test(tc), 'virar mestre no lugar de outro: avisa antes, dizendo que nada é apagado');
      await foto('1c_trocar_mestre');
      const antes = await pg.evaluate(() => (VoxEsp.familia().find(x => x.papel === 'base') || {}).id);
      ok(antes === 'aWin', 'antes de confirmar, nada mudou');
      await clica(pg, '#espFluxo [data-esp-fx="papelmestresim"]'); await pg.waitForTimeout(400);
      ok(await etiqueta(pg) === 'mestre' && await pg.evaluate(() => VoxEsp.familia().find(x => x.papel === 'base').id === _espFluxo.chama('eu').id), 'confirmou: este é o mestre');
      // virar escravo com outros na família: escolhe quem manda
      await pg.evaluate(() => _espAbrirPapel()); await pg.waitForTimeout(300);
      await clica(pg, '#espFluxo [data-esp-fx="papelescravo"]'); await pg.waitForTimeout(400);
      ok(await tela(pg) === 'papelconf' && /Quem vai ser o mestre\?/.test(await texto(pg)), 'virar escravo sendo o mestre: pergunta quem vai mandar');
      await clica(pg, '#espFluxo [data-esp-fx="papelnovo"][data-id="aWin"]'); await pg.waitForTimeout(400);
      ok(await etiqueta(pg) === 'escravo' && /segue o “Computador Windows”/.test(await texto(pg)), 'escravo do Computador Windows');
      await pg.evaluate(() => _espFluxo.fechar()); await pg.waitForTimeout(300);
      await pg.click('#espAstro .esp-astro-bt'); await pg.waitForTimeout(700);
      const me = await visiveis(pg);
      ok(me.some(x => /Receber do mestre/.test(x)) && me.some(x => /Copiar tudo do mestre/.test(x)) && !me.some(x => /Adicionar aparelho/.test(x)), 'menu do escravo: ' + me.join(' · '));
      await foto('2b_menu_escravo');
      await pg.evaluate(() => window._espAstro.fecha()); await pg.waitForTimeout(300);

      // ── Trocar aparelho de verdade ──
      await pg.evaluate(() => _espAbrirFamilia()); await pg.waitForTimeout(600);
      await clica(pg, '#espFluxo [data-esp-fx="famtroca"]'); await pg.waitForTimeout(400);
      await clica(pg, '#espFluxo [data-esp-fx="trescolhe"][data-id="aWin"]'); await pg.waitForTimeout(400);
      const tt = await texto(pg);
      ok(await tela(pg) === 'trocarconf' && /Nada é apagado/.test(tt) && /Ele era o mestre/.test(tt), 'Trocar: avisa antes, e diz que ele era o mestre');
      await foto('4b_trocar');
      await clica(pg, '#espFluxo [data-esp-fx="trsim"]'); await pg.waitForTimeout(500);
      ok(await tela(pg) === 'inicio' && await pg.evaluate(() => VoxEsp.familia().length === 1 && JSON.parse(VOX_LS.get('vox_esp_fora')).some(x => x.id === 'aWin')), 'tirou o antigo da família e abriu a tela de ligar o novo');
      ok(await etiqueta(pg) === 'escravo', 'sozinho, vale o papel escolhido (escravo, esperando o mestre novo)');
      ok(/Ligar ao mestre/.test(await texto(pg)), 'no escravo, a tela se chama "Ligar ao mestre"');
      await pg.evaluate(() => _espFluxo.fechar());

      // ── 3. motor: o papel decide quem copia; o teto é 2 no grátis, 6 no Pro ──
      const pl = await pg.evaluate(async () => {
        const m = await VoxEsp.medirAqui();
        const outro = { ...m, cotaGB: 1, usadoGB: 0, aparelho: { id: 'aCel', tipo: 'celular' } };
        const r = {};
        r.papel = m.papel;
        r.escravoAqui = VoxEsp.planejar({ ...m, papel: 'escravo', cotaGB: 999 }, { ...outro, papel: 'mestre' }).baseId;
        r.mestreAqui = VoxEsp.planejar({ ...m, papel: 'mestre', cotaGB: 0.1 }, { ...outro, papel: 'escravo', cotaGB: 999 }).baseId;
        r.semPapel = VoxEsp.planejar({ ...m, papel: null, cotaGB: 5 }, { ...outro, papel: null, cotaGB: 1 }).baseId;
        r.lim = VoxEsp.limite();
        return r;
      });
      ok(pl.papel === 'escravo', 'a medida leva o papel escolhido (' + pl.papel + ')');
      ok(pl.escravoAqui === 'aCel' && pl.mestreAqui === 'aqui' && pl.semPapel === 'aqui', `planejar segue o papel (escravo aqui → base ${pl.escravoAqui}; mestre aqui → ${pl.mestreAqui}; sem papel → ${pl.semPapel})`);
      ok(pl.lim.maximo === (pl.lim.plano === 'gratis' ? 2 : 6), 'teto de aparelhos: ' + pl.lim.maximo + ' (' + pl.lim.plano + ')');
      // ── 15/12 (Rafa): o iPhone era o mestre (com o Android); vira escravo de um aparelho que ainda não está na família (o Windows) ──
      await pg.evaluate(() => { const me = _espFluxo.chama('eu').id; const l = JSON.parse(VOX_LS.get('vox_esp_familia')).filter(x => x.id === me); l.forEach(x => { x.papel = 'base'; x.baseFixa = Date.now(); x.mudouEm = Date.now(); }); l.push({ id: 'aAnd', nome: 'Celular Android', tipo: 'celular', papel: 'membro', jeito: 'tudo', vistoEm: Date.now(), mudouEm: Date.now() }); VOX_LS.set('vox_esp_familia', JSON.stringify(l)); VOX_LS.set('vox_esp_papel', JSON.stringify({ p: 'mestre', em: Date.now() })); _espAstro.sinc(); });
      ok(await etiqueta(pg) === 'mestre', 'caso do Rafa: o iPhone começa como mestre do Android');
      await pg.evaluate(() => _espAbrirPapel()); await pg.waitForTimeout(300);
      await clica(pg, '#espFluxo [data-esp-fx="papelescravo"]'); await pg.waitForTimeout(400);
      const ng = await pg.evaluate(() => [...document.querySelectorAll('#espFluxo .esp-pc-lista [data-esp-fx]')].map(b => b.getAttribute('data-esp-fx') + ':' + b.textContent.trim().slice(0, 40)));
      ok(ng.some(x => /^papelnovo:Celular Android/.test(x)) && ng.some(x => /^papelfora:Um aparelho que ainda não está aqui/.test(x)), 'quem vai ser o mestre: o Android da lista OU um aparelho novo (' + ng.join(' | ') + ')');
      await foto('1d_mestre_novo');
      await clica(pg, '#espFluxo [data-esp-fx="papelfora"]'); await pg.waitForTimeout(400);
      const fo = await pg.evaluate(() => ({ tela: document.querySelector('#espFluxo.on .tx-modal').getAttribute('data-esp-tela'), base: (VoxEsp.familia().find(x => x.papel === 'base') || {}).id || null, papel: _espPapel(), salvo: JSON.parse(VOX_LS.get('vox_esp_papel')).p }));
      ok(fo.tela === 'papelpronto' && fo.base === null && fo.papel.papel === 'escravo' && fo.salvo === 'escravo', 'escolheu o aparelho novo: este deixa de ser o mestre e fica escravo, esperando (' + JSON.stringify(fo) + ')');
      ok(await etiqueta(pg) === 'escravo', 'a etiqueta já diz "escravo"');
      await pg.evaluate(() => _espAstro.sinc()); await pg.waitForTimeout(200);
      ok(await pg.evaluate(() => _espPapel().papel === 'escravo' && JSON.parse(VOX_LS.get('vox_esp_papel')).p === 'escravo'), 'o papel não volta sozinho para mestre');
      ok(/Ligar ao mestre agora/.test(await texto(pg)), 'a tela de pronto leva a "Ligar ao mestre agora"');
      await clica(pg, '#espFluxo [data-esp-fx="ppligar"]'); await pg.waitForTimeout(500);
      ok(await tela(pg) === 'inicio' && /Ligar ao mestre/.test(await texto(pg)) && await pg.evaluate(() => !!document.querySelector('#espFluxo [data-esp-fx="ler"]') || /lê o QR/.test(document.querySelector('#espFluxo.on .tx-modal').textContent)), 'abre "Ligar ao mestre" com a opção de ler o QR');
      const pw = await pg.evaluate(async () => { const m = await VoxEsp.medirAqui(); return { papel: m.papel, base: VoxEsp.planejar(m, { ...m, papel: 'mestre', cotaGB: 0.1, aparelho: { id: 'aWin', tipo: 'computador' } }).baseId }; });
      ok(pw.papel === 'escravo' && pw.base === 'aWin', 'ao ligar com o Windows (mestre), o Windows manda (' + JSON.stringify(pw) + ')');
      await pg.evaluate(() => _espFluxo.fechar()); await pg.waitForTimeout(300);
      // ── 15/12: a árvore inteira, como pessoa leiga ──
      // escravo ainda sem mestre: "Receber do mestre" não pode dizer "Este aparelho é a Base"
      await pg.evaluate(() => _espOdeSempre()); await pg.waitForTimeout(400);
      const sm = await texto(pg);
      ok(/Falta ligar ao mestre/.test(sm) && !/é a Base|é o mestre:/.test(sm) && await pg.evaluate(() => !!document.querySelector('#espFluxo [data-esp-fx="spligar"]')), 'escravo sem mestre: "Receber" diz que falta ligar ao mestre e tem um botão só para isso');
      await clica(pg, '#espFluxo [data-esp-fx="spligar"]'); await pg.waitForTimeout(600);
      ok(await tela(pg) === 'inicio', '"Ligar ao mestre" abre a tela de mostrar/ler o QR (' + await tela(pg) + ')');
      await pg.evaluate(() => _espFluxo.fechar()); await pg.waitForTimeout(300);
      // o menu do escravo sem mestre: um item claro, sem dois parecidos
      await pg.evaluate(() => { _espAstro.sinc && _espAstro.sinc(); }); await pg.waitForTimeout(200);
      const mv = await visiveis(pg);
      ok(mv.some(x => /^Ligar ao mestre/.test(x)) && !mv.some(x => /^Receber do mestre/.test(x)), 'menu do escravo sem mestre mostra "Ligar ao mestre" e esconde "Receber" (' + mv.join(' | ') + ')');
      // escolher "escravo" de novo não diz que "hoje este aparelho é o mestre"
      await pg.evaluate(() => _espAbrirPapel()); await pg.waitForTimeout(300);
      await clica(pg, '#espFluxo [data-esp-fx="papelescravo"]'); await pg.waitForTimeout(400);
      ok(!/Hoje este aparelho é o mestre/.test(await texto(pg)), 'escravo de novo: nenhuma tela diz que este ainda é o mestre (' + await tela(pg) + ')');
      await pg.evaluate(() => _espFluxo.fechar()); await pg.waitForTimeout(300);
      // o mestre sozinho: "Juntar" leva a Adicionar, não a um juntar com ninguém
      const sozinho = await pg.evaluate(async () => {
        const fam0 = VOX_LS.get('vox_esp_familia'), pap0 = VOX_LS.get('vox_esp_papel'), me = _espFluxo.chama('eu');
        VOX_LS.set('vox_esp_familia', JSON.stringify([{ id: me.id, nome: me.nome, tipo: me.tipo, papel: 'base', jeito: 'tudo', vistoEm: Date.now(), mudouEm: Date.now() }]));
        VOX_LS.set('vox_esp_papel', JSON.stringify({ p: 'mestre', em: Date.now() }));
        _espOdeSempre(); await new Promise(r => setTimeout(r, 400));
        const r = { add: !!document.querySelector('#espFluxo [data-esp-fx="spadd"]'), juntar: !!document.querySelector('#espFluxo [data-esp-fx="spjuntar"]') };
        _espFluxo.fechar(); VOX_LS.set('vox_esp_familia', fam0); VOX_LS.set('vox_esp_papel', pap0); return r;
      });
      ok(sozinho.add && !sozinho.juntar, 'mestre sozinho: o botão é "Adicionar aparelho" (' + JSON.stringify(sozinho) + ')');
      await pg.waitForTimeout(300);
      // planejar: quem já segue um mestre não toma o lugar dele; mesmo papel dos dois lados vira aviso
      const pj = await pg.evaluate(async () => {
        const m = await VoxEsp.medirAqui(), me = m.aparelho.id;
        return {
          segue: VoxEsp.planejar({ ...m, papel: 'escravo', mestre: 'aWin', cotaGB: 999 }, { ...m, papel: 'escravo', mestre: null, cotaGB: 0.1, aparelho: { id: 'aWin', tipo: 'computador' } }).baseId,
          seguidoPorLa: VoxEsp.planejar({ ...m, papel: 'escravo', mestre: null, cotaGB: 0.1 }, { ...m, papel: 'escravo', mestre: me, cotaGB: 999, aparelho: { id: 'aCel2', tipo: 'celular' } }).baseId,
          doisEscravos: VoxEsp.planejar({ ...m, papel: 'escravo', mestre: null }, { ...m, papel: 'escravo', mestre: null, aparelho: { id: 'aCel3', tipo: 'celular' } }).conflito,
          doisMestres: VoxEsp.planejar({ ...m, papel: 'mestre', mestre: null }, { ...m, papel: 'mestre', mestre: null, aparelho: { id: 'aCel4', tipo: 'celular' } }).conflito,
          temCampo: 'mestre' in m
        };
      });
      ok(pj.temCampo && pj.segue === 'aWin' && pj.seguidoPorLa === 'aqui' && pj.doisEscravos === 'escravos' && pj.doisMestres === 'mestres', 'planejar respeita quem segue quem e avisa quando os dois têm o mesmo papel (' + JSON.stringify(pj) + ')');
      // 21/12: família de 3 aparelhos só no Pro (grátis: 2). Os dois trechos abaixo simulam um Pro.
      await pg.evaluate(() => localStorage.setItem('vox_presente_pro', JSON.stringify({ ini: new Date().toISOString(), fim: new Date(Date.now() + 864e5).toISOString(), dias: 14 })));
      // a família se espalha: o Android fica sabendo do mestre pelo iPhone; um estranho não põe ninguém
      const fm = await pg.evaluate(() => {
        if (!window._espMotor || !_espMotor._espFamiliaMisturar) return { sem: true };
        const fam0 = VOX_LS.get('vox_esp_familia'), fora0 = VOX_LS.get('vox_esp_fora'), me = _espFluxo.chama('eu');
        const foraAntes = fora0; VOX_LS.set('vox_esp_fora', '[]');
        VOX_LS.set('vox_esp_familia', JSON.stringify([{ id: me.id, nome: me.nome, tipo: 'celular', papel: 'membro', jeito: 'tudo', vistoEm: 1, mudouEm: 1 }, { id: 'aIph', nome: 'iPhone', tipo: 'celular', papel: 'membro', jeito: 'tudo', vistoEm: 1, mudouEm: 1 }]));
        const win = { id: 'aWin', nome: 'Windows', tipo: 'computador', papel: 'base', jeito: 'tudo', mudouEm: Date.now() };
        _espMotor._espFamiliaMisturar([win, { id: 'aIph', nome: 'iPhone', tipo: 'celular', papel: 'membro', mudouEm: Date.now() }], 'zzEstranho');
        const doEstranho = JSON.parse(VOX_LS.get('vox_esp_familia')).some(x => x.id === 'aWin');
        _espMotor._espFamiliaMisturar([win], 'aIph');
        const l = JSON.parse(VOX_LS.get('vox_esp_familia')), w = l.find(x => x.id === 'aWin');
        VOX_LS.set('vox_esp_familia', fam0); if (foraAntes == null) VOX_LS.remove && VOX_LS.remove('vox_esp_fora'); else VOX_LS.set('vox_esp_fora', foraAntes);
        return { doEstranho, doIphone: !!w, base: w && w.papel, foraAntes };
      });
      ok(!fm.sem && !fm.doEstranho && fm.doIphone && fm.base === 'base', 'a família se espalha: quem é da família conta do mestre novo; um estranho não (' + JSON.stringify(fm) + ')');
      // ── 17/12 (Rafa): primeira ligação com o escravo já cheio vai para o juntar (nos dois sentidos), não para a cópia ──
      const pr = await pg.evaluate(async () => {
        const m = await VoxEsp.medirAqui(), X = _espFluxo, r = {};
        const outro = { ...m, papel: 'mestre', mestre: null, cards: 5, trancados: 0, aparelho: { id: 'aWinNovo', nome: 'Windows', tipo: 'computador' } };
        const prova = aqui => { X.familiaAntes = []; X.outro = { id: 'aWinNovo', nome: 'Windows', tipo: 'computador' }; X.modo = null; X.medida = { aqui: { ...m, ...aqui }, outro: aqui.semPapel ? { ...outro, papel: null } : outro }; X.tela_('plano', {}); const t = X.estado().tela; const tx = (document.querySelector('#espFluxo.on .tx-modal') || {}).textContent || ''; X.fechar(); return t + (/Primeira vez entre estes dois/.test(tx) ? '+aviso' : ''); };
        r.cheio = prova({ papel: 'escravo', mestre: null, cards: 3, trancados: 0 });
        r.soSenha = prova({ papel: 'escravo', mestre: null, cards: 0, trancados: 1 });
        r.vazio = prova({ papel: 'escravo', mestre: null, cards: 0, trancados: 0 });
        r.semPapel = prova({ papel: null, mestre: null, cards: 3, trancados: 0, semPapel: true });
        return r;
      });
      await pg.evaluate(() => localStorage.removeItem('vox_presente_pro'));
      ok(pr.cheio === 'relatorio+aviso' && pr.soSenha === 'relatorio+aviso' && pr.vazio === 'plano' && pr.semPapel === 'plano', 'primeira ligação: escravo com notas (ou só mundo com senha) junta; vazio ou sem papel continua pela cópia (' + JSON.stringify(pr) + ')');
      const en2 = await pg.evaluate(() => ['Primeira vez entre estes dois: o que só existe num vai para o outro. Nada é apagado.', 'Mundos com senha nos dois aparelhos ({m}) ficam como estão: sem a senha, o Vox não junta card por card.', 'Na primeira vez, os dois se juntam: o que só existe aqui vai para o mestre, e o que é do mestre vem para cá. Nada é apagado, e dá para desfazer.'].filter(k => !I18N_EN[k]));
      ok(!en2.length, 'frases novas do juntar na primeira vez têm inglês' + (en2.length ? ': ' + en2.join(' | ') : ''));
      // inglês
      const en = await pg.evaluate(() => { const ks = ['Falta ligar ao mestre', 'Ligar ao mestre', 'Copiar tudo do mestre de novo', 'Mestre · manda tudo', 'A cópia parou', 'Confirmar e copiar', 'Mestre ou escravo?', 'Este aparelho é o mestre de todos', 'Este aparelho segue o mestre (escravo)', 'Aparelhos da família', 'Trocar aparelho', 'Procurar aparelho', 'mestre', 'escravo', 'Este aparelho mostra o QR', 'Este aparelho lê o QR']; return ks.filter(k => !I18N_EN[k]); });
      ok(!en.length, 'frases novas com tradução em inglês' + (en.length ? ': faltam ' + en.join(', ') : ''));
      } catch (e) {
        if (/has been closed|Target crashed|crash/i.test(String(e && e.message || e))) caiu = true;
        else ok(false, 'o teste parou: ' + String(e && e.message || e).split('\n')[0]);
        if (!caiu) ok(false, 'diagnóstico: ' + JSON.stringify(await pg.evaluate(() => { const g = document.getElementById('galaxia'), b = document.querySelector('#espAstro .esp-astro-bt'); const r0 = b && b.getBoundingClientRect(), em = r0 && document.elementFromPoint(r0.left + r0.width / 2, r0.top + r0.height / 2); return { cobre: em ? (em.id || em.className || em.tagName) + ' em ' + ((em.closest('[id]') || {}).id || '') : null, galaxia: g && g.className, astro: b && JSON.stringify(b.getBoundingClientRect()), tela: (document.querySelector('#espFluxo.on .tx-modal') || {}).getAttribute ? document.querySelector('#espFluxo.on .tx-modal').getAttribute('data-esp-tela') : null }; }).catch(() => null)));
        if (!caiu) await foto('erro');
      }
      ok(!erros.length, 'sem erro de página' + (erros.length ? ': ' + erros.slice(0, 3).join(' | ') : ''));
      await ctx.close().catch(() => {});
      await b.close().catch(() => {});
      if (caiu && tentativa < 3) { console.log(`AVISO   [${motor} ${larg}] o navegador fechou a página sozinho na tentativa ${tentativa} (${linhas.length} checagens feitas); refazendo`); continue; }
      if (caiu) { linhas.push(`FALHOU  [${motor} ${larg}] o navegador fechou a página sozinho nas 3 tentativas`); falhasAqui++; }
      linhas.forEach(l => console.log(l)); falhas += falhasAqui;
      break;
    }
    }
  }
  srv.close();
  console.log(`\n${falhas ? 'FALHOU' : 'PASSOU'} · ${falhas} falha(s)`);
  process.exit(falhas ? 1 : 0);
})();
