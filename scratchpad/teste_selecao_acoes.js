// O que dá pra fazer com os cards escolhidos (14/09/2026).
// A seleção manual só oferecia Arquivar e Excluir — menos do que o menu da
// etiqueta de cor já fazia. Agora tem juntar, mover/criar pasta, etiquetar e
// transferir, com um desfazer só pro lote, como o resto da casa.
// O que este teste protege acima de tudo: JUNTAR EMPILHA NA ORDEM EM QUE OS
// CARDS FORAM MARCADOS (decisão do Rafa), e essa ordem aparece na caixinha.
const path = require('path');
const pw = require('playwright-core');

const ok = [], ruim = [];
function conf(nome, valor, esperado) {
  const bate = JSON.stringify(valor) === JSON.stringify(esperado);
  (bate ? ok : ruim).push(nome + (bate ? '' : '  -> ' + JSON.stringify(valor) + ' (esperava ' + JSON.stringify(esperado) + ')'));
}

async function roda(nome, tipo, exe) {
  console.log('\n========== ' + nome + ' ==========');
  const b = await tipo.launch({ executablePath: exe });
  const c = await b.newContext({ viewport: { width: 1280, height: 900 } });
  await c.addInitScript(() => {
    localStorage.setItem('vox_onboarded', '1'); localStorage.setItem('vox_intro_seen', '1');
    localStorage.setItem('vox_mic_granted', '1');
  });
  const page = await c.newPage();
  const erros = [];
  page.on('pageerror', e => erros.push('pageerror: ' + e.message));
  page.on('console', m => { if (m.type() === 'error') erros.push('console: ' + m.text().slice(0, 140)); });
  page.on('dialog', d => d.accept('Pasta do teste'));   // o prompt de "nova pasta"
  await page.goto('http://localhost:8010/index.html', { waitUntil: 'domcontentloaded' });
  await page.waitForTimeout(1500);

  const semear = async () => await page.evaluate(() => {
    document.querySelectorAll('#cardsList .card:not(.proc-card)').forEach(c => c.remove());
    selIds.clear(); if (selModo) selSair();
    const ids = [];
    ['alfa', 'bravo', 'charlie', 'delta'].forEach(w => {
      ids.push(addCard('texto ' + w, null, 0, 'texto', '', true, null, null, [], 'nota ' + w, 'livre', false, ''));
    });
    saveHistory();
    return ids;
  });

  // ── 1) A ORDEM aparece na caixinha, e só a partir de dois ──
  let ids = await semear();
  const r1 = await page.evaluate(async ids => {
    const assenta = () => new Promise(r => setTimeout(r, 260)); // a transição é de 140ms
    const num = id => (document.getElementById(id).querySelector('.cbx-n') || {}).textContent;
    // o que importa é o que a pessoa VÊ: o texto é preenchido sempre, quem
    // decide se aparece é a classe sel-ordem no body (via opacity)
    const visivel = id => getComputedStyle(document.getElementById(id).querySelector('.cbx-n')).opacity !== '0';
    selAlterna(ids[2]);
    await assenta();
    const comUm = { modo: document.body.classList.contains('sel-ordem'), mostra: visivel(ids[2]) };
    selAlterna(ids[0]);
    selAlterna(ids[3]);
    await assenta();
    // marcados nesta ordem: ids[2] (1º), ids[0] (2º), ids[3] (3º)
    const comTres = { modo: document.body.classList.contains('sel-ordem'), mostra: visivel(ids[0]), nums: [num(ids[0]), num(ids[2]), num(ids[3])] };
    // desmarcar e marcar de novo manda pro fim da fila
    selAlterna(ids[2]); selAlterna(ids[2]);
    const reordenado = { nums: [num(ids[0]), num(ids[2]), num(ids[3])], ordem: [...selIds].map(i => ids.indexOf(i)) };
    return { comUm, comTres, reordenado };
  }, ids);
  conf('1a com 1 card não mostra número', r1.comUm, { modo: false, mostra: false });
  conf('1b com 3 cards a ordem aparece, na ordem dos cliques (3º,1º,4º)',
    r1.comTres, { modo: true, mostra: true, nums: ['2', '1', '3'] });
  conf('1c remarcar manda pro fim da fila', r1.reordenado.ordem, [0, 3, 2]);

  // ── 2) JUNTAR empilha na ordem marcada ──
  ids = await semear();
  const r2 = await page.evaluate(ids => {
    // marca fora da ordem da tela de propósito: 3º, 1º, 4º
    selAlterna(ids[2]); selAlterna(ids[0]); selAlterna(ids[3]);
    const marcados = [...selIds];
    _selJuntar(marcados);
    const vivos = [...document.querySelectorAll('#cardsList .card:not(.proc-card)')]
      .filter(c => c.dataset.arch !== '1' && c.dataset.del !== '1');
    const novo = vivos.find(c => (c.dataset.sessionName || '').indexOf('Juntado') === 0);
    const txt = novo ? novo.querySelector('textarea').value : '';
    return {
      criou: !!novo,
      // a ordem dos pedaços dentro do texto tem que ser a ordem dos cliques
      ordemNoTexto: ['charlie', 'alfa', 'delta'].map(w => txt.indexOf('texto ' + w)),
      bravoFicouDeFora: txt.indexOf('bravo') < 0,
      originaisArquivados: marcados.every(i => document.getElementById(i).dataset.arch === '1'),
      // o que não foi marcado continua na lista
      naoMarcadoIntacto: document.getElementById(ids[1]).dataset.arch !== '1',
      saiuDoModo: !selModo
    };
  }, ids);
  conf('2a criou o card juntado', r2.criou, true);
  conf('2b empilhou na ordem MARCADA, não na da tela',
    r2.ordemNoTexto[0] < r2.ordemNoTexto[1] && r2.ordemNoTexto[1] < r2.ordemNoTexto[2], true);
  conf('2c não levou o card que não foi marcado', r2.bravoFicouDeFora, true);
  conf('2d os originais foram pro arquivo', r2.originaisArquivados, true);
  conf('2e o não marcado continua na lista', r2.naoMarcadoIntacto, true);
  conf('2f saiu do modo seleção', r2.saiuDoModo, true);

  // ── 3) desfazer o juntar devolve tudo ──
  const r3 = await page.evaluate(() => {
    const btn = document.querySelector('.toast-undo,[onclick*="undo"],.toast-wrap button');
    if (btn) btn.click();
    const vivos = [...document.querySelectorAll('#cardsList .card:not(.proc-card)')];
    return {
      voltaram: vivos.filter(c => c.dataset.arch !== '1' && c.dataset.del !== '1'
        && (c.dataset.sessionName || '').indexOf('Juntado') !== 0).length,
      juntadoSumiu: !vivos.find(c => (c.dataset.sessionName || '').indexOf('Juntado') === 0 && c.dataset.del !== '1')
    };
  });
  conf('3a desfazer devolve os 4 cards', r3.voltaram, 4);
  conf('3b e o card juntado sai de cena', r3.juntadoSumiu, true);

  // ── 4) MOVER para pasta, com desfazer que respeita a origem ──
  ids = await semear();
  const r4 = await page.evaluate(ids => {
    const f1 = _mapaNovaPasta(null, 'Origem A'), f2 = _mapaNovaPasta(null, 'Destino B');
    assignCardToFolder(ids[0], f1.id, true);   // este vem de uma pasta
    assignCardToFolder(ids[1], '', true);      // este vem de lugar nenhum
    selAlterna(ids[0]); selAlterna(ids[1]);
    _selMover([...selIds], f2.id);
    const depois = [ids[0], ids[1]].map(i => document.getElementById(i).dataset.folder);
    const btn = document.querySelector('.toast-wrap button');
    if (btn) btn.click();
    const voltou = [ids[0], ids[1]].map(i => document.getElementById(i).dataset.folder);
    return { depois, voltou, f1: f1.id, saiu: !selModo };
  }, ids);
  conf('4a os dois foram pro destino', r4.depois[0] === r4.depois[1] && r4.depois[0] !== r4.f1, true);
  conf('4b desfazer devolve CADA um pra sua origem', r4.voltou, [r4.f1, '']);
  conf('4c saiu do modo seleção', r4.saiu, true);

  // ── 5) ETIQUETAR com cor, e desfazer devolve a cor de cada um ──
  ids = await semear();
  const r5 = await page.evaluate(ids => {
    setCardCor(ids[0], 3, true);               // já tinha cor
    selAlterna(ids[0]); selAlterna(ids[1]);    // o outro não tinha
    _selCor([...selIds], 1);
    const depois = [ids[0], ids[1]].map(i => document.getElementById(i).dataset.tc);
    const btn = document.querySelector('.toast-wrap button');
    if (btn) btn.click();
    const voltou = [ids[0], ids[1]].map(i => document.getElementById(i).dataset.tc);
    return { depois, voltou };
  }, ids);
  conf('5a os dois ficaram com a cor escolhida', r5.depois, ['1', '1']);
  conf('5b desfazer devolve a cor de cada um (um tinha, o outro não)', r5.voltou, ['3', undefined]);

  // ── 6) TRANSFERIR os escolhidos: sala abre com eles, e sem pasta junto ──
  ids = await semear();
  const r6 = await page.evaluate(ids => {
    const f = _mapaNovaPasta(null, 'Pasta que NAO deve viajar');
    assignCardToFolder(ids[0], f.id, true);
    selAlterna(ids[0]); selAlterna(ids[1]);
    _selTransferir([...selIds]);
    const st = _txpState;
    const titulo = (document.querySelector('#txOverlay .tx-title') || {}).textContent || '';
    return {
      abriu: !!st, quantos: st ? st.col.itens.length : 0,
      semPastaJunto: st ? st.col.recs.length === 0 : null,
      itensSemFolder: st ? st.col.itens.every(i => !i.folder) : null,
      tituloNaoDizPasta: titulo.indexOf('Enviar a pasta') < 0,
      tituloDiz: titulo.replace(/\s+/g, ' ').trim().slice(0, 40),
      saiu: !selModo
    };
  }, ids);
  conf('6a a sala de envio abriu', r6.abriu, true);
  conf('6b com os 2 cards escolhidos', r6.quantos, 2);
  conf('6c sem levar pasta nenhuma junto', r6.semPastaJunto, true);
  conf('6d e os cards viajam soltos', r6.itensSemFolder, true);
  conf('6e o título não mente dizendo "pasta"', r6.tituloNaoDizPasta, true);

  // ── 7) o menu só oferece "juntar" a partir de dois ──
  await page.evaluate(() => closeTxOverlay());
  ids = await semear();
  const r7 = await page.evaluate(ids => {
    const abrir = () => {
      _selMenu();
      const itens = [...document.querySelectorAll('.mapa-menu-item,.mmenu-item,[class*="menu"] button')]
        .map(e => e.textContent.replace(/\s+/g, ' ').trim());
      return itens;
    };
    selAlterna(ids[0]);
    const comUm = abrir().some(x => x.indexOf('Juntar') >= 0);
    document.querySelectorAll('.mapa-menu,.mmenu,[id*="mapaMenu"]').forEach(e => e.remove());
    selAlterna(ids[1]);
    const comDois = abrir().some(x => x.indexOf('Juntar') >= 0);
    return { comUm, comDois };
  }, ids);
  conf('7a com 1 card não oferece juntar', r7.comUm, false);
  conf('7b com 2 cards oferece', r7.comDois, true);

  // ── 8) o menu não pode abrir ATRÁS da barra que o chamou ──
  //      (aconteceu: .mapa-menu em 990 contra .sel-bar em 9998, metade dos
  //      itens escondida atrás da barra preta em 430px)
  const r8 = await page.evaluate(() => {
    const menu = document.querySelector('.mapa-menu');
    const barra = document.getElementById('selBar');
    if (!menu || !barra) return { achou: false };
    const zm = +getComputedStyle(menu).zIndex, zb = +getComputedStyle(barra).zIndex;
    return { achou: true, menuAcimaDaBarra: zm > zb, zm, zb };
  });
  conf('8a o menu fica acima da barra de seleção', r8.achou && r8.menuAcimaDaBarra, true);

  console.log('  ok:', ok.length, '| falhas:', ruim.length);
  ruim.forEach(x => console.log('   X ' + x));
  console.log('  erros de console:', erros.length ? JSON.stringify(erros.slice(0, 5)) : '(nenhum)');
  const n = ruim.length + erros.length;
  ok.length = 0; ruim.length = 0;
  await b.close();
  return n;
}

(async () => {
  const ch = path.join(process.env.USERPROFILE, 'AppData/Local/ms-playwright/chromium-1232/chrome-win64/chrome.exe');
  const wk = path.join(process.env.USERPROFILE, 'AppData/Local/ms-playwright/webkit-2336/Playwright.exe');
  let e = 0;
  e += await roda('CHROMIUM', pw.chromium, ch);
  e += await roda('WEBKIT', pw.webkit, wk);
  console.log('\n>>> problemas:', e);
  if (e) process.exit(1);
})().catch(e => { console.error('FALHOU:', e); process.exit(1); });
