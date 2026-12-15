const path = require('path');
const pw = require('playwright-core');

const SEMENTE = () => {
  folders.length = 0;
  folders.push({ id: 'f_a', name: 'Trabalho', color: '#8b5cf6', parentId: null });
  folders.push({ id: 'f_b', name: 'Pessoal', color: '#22c55e', parentId: null });
  const hj = new Date();
  const k = d => d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
  // mes CHEIO: notas espalhadas por 70 dias pra tras e 30 pra frente
  for (let i = 0; i < 60; i++) {
    const id = addCard('nota numero ' + i + ' com um nome comprido', null, 0, 'texto', '', true, null, null, [], '', 'livre', false, i % 2 ? 'f_a' : 'f_b');
    const c = document.getElementById(id);
    const d = new Date(hj); d.setDate(d.getDate() - 70 + i * 2);
    c.dataset.quando = k(d);
    c.dataset.tc = String(i % 8);
    if (i % 3 === 0) c.dataset.quandoHora = String(8 + (i % 10)).padStart(2, '0') + ':00';
    if (i % 4 === 0) c.dataset.durAudio = String(60 * (5 + i % 40));
  }
  // um dia LOTADO: hoje com 6 notas
  for (let i = 0; i < 6; i++) {
    const id = addCard('lotada ' + i, null, 0, 'texto', '', true, null, null, [], '', 'livre', false, 'f_a');
    document.getElementById(id).dataset.quando = k(hj);
  }
  saveHistory(); renderFolders();
};

function lum(c) { const s = c.map(v => { v /= 255; return v <= .03928 ? v / 12.92 : Math.pow((v + .055) / 1.055, 2.4) }); return .2126 * s[0] + .7152 * s[1] + .0722 * s[2] }
function razao(a, b) { const l1 = lum(a), l2 = lum(b); return (Math.max(l1, l2) + .05) / (Math.min(l1, l2) + .05) }
function rgb(s) { const m = String(s).match(/[\d.]+/g); return m ? [+m[0], +m[1], +m[2], m.length > 3 ? +m[3] : 1] : [0, 0, 0, 1] }
function sobre(f, b) { const a = f[3]; return [0, 1, 2].map(i => f[i] * a + b[i] * (1 - a)) }

async function roda(nome, browserType, exePath) {
  console.log(`\n================= ${nome} =================`);
  const browser = await browserType.launch({ executablePath: exePath });
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 800 } });
  await ctx.addInitScript(() => {
    localStorage.setItem('vox_mic_granted', '1');
    localStorage.setItem('vox_onboarded', '1');
    localStorage.setItem('vox_intro_seen', '1');
  });
  const page = await ctx.newPage();
  const erros = [];
  page.on('pageerror', e => erros.push('pageerror: ' + e.message));
  page.on('console', m => { if (m.type() === 'error') erros.push('console: ' + m.text()); });
  await page.goto('http://localhost:8010/index.html');
  await page.waitForTimeout(500);
  await page.evaluate(SEMENTE);
  await page.evaluate(() => abrirCalendario());
  await page.waitForTimeout(700);

  // ── 1. GEOMETRIA E TINTA DO "HOJE" NO MES ──
  console.log('\n[1] Pastilha de hoje — geometria');
  const g1 = await page.evaluate(() => {
    const cel = [..._calGradeEl.children].find(c => c.classList.contains('hoje'));
    const sp = cel.querySelector('.cal-dnum span');
    const rs = sp.getBoundingClientRect(), rc = cel.getBoundingClientRect();
    const cs = getComputedStyle(sp);
    const num0 = _calGradeEl.children[10].querySelector('.cal-dnum');
    const numH = cel.querySelector('.cal-dnum').getBoundingClientRect().height;
    return {
      pastilha: [+rs.width.toFixed(2), +rs.height.toFixed(2)],
      celula: [+rc.width.toFixed(2), +rc.height.toFixed(2)],
      bg: cs.backgroundColor, cor: cs.color, radius: cs.borderRadius,
      hNumHoje: +numH.toFixed(2),
      hNumOutra: +num0.getBoundingClientRect().height.toFixed(2),
      celFundo: getComputedStyle(cel).backgroundColor
    };
  });
  const tinta = Math.PI * Math.pow(g1.pastilha[0] / 2, 2);
  console.log('   pastilha', g1.pastilha.join(' x '), 'px | raio', g1.radius);
  console.log('   tinta:', tinta.toFixed(1), 'px2  (antes: 12,7 px2 do traco) =>', (tinta / 12.7).toFixed(1) + 'x mais');
  console.log('   celula', g1.celula.join(' x '), '=> pastilha ocupa', (tinta / (g1.celula[0] * g1.celula[1]) * 100).toFixed(2) + '% (antes 0,13%)');
  console.log('   altura do .cal-dnum: hoje', g1.hNumHoje, '| outra', g1.hNumOutra, '=> iguais?', g1.hNumHoje === g1.hNumOutra);
  {
    const bg = rgb(g1.bg), tx = rgb(g1.cor), cel = rgb(g1.celFundo);
    console.log('   contraste numero DENTRO da pastilha:', razao(tx, bg).toFixed(2) + ':1');
    console.log('   contraste pastilha CONTRA a celula :', razao(bg, cel).toFixed(2) + ':1');
  }

  // ── 2. O CENARIO DE AGOSTO: hoje na ultima linha, mes seguinte ──
  console.log('\n[2] Cenario de agosto — hoje cai fora do mes na tela');
  const g2 = await page.evaluate(() => {
    _calAndar(-1);  // mes anterior ao de hoje
    const cel = [..._calGradeEl.children].find(c => c.classList.contains('hoje'));
    if (!cel) return { semHojeNaTela: true };
    const sp = cel.querySelector('.cal-dnum span');
    const cs = getComputedStyle(sp);
    // vizinho de fora, mesma linha
    const idx = [..._calGradeEl.children].indexOf(cel);
    const viz = [..._calGradeEl.children].find((c, i) => i !== idx && c.classList.contains('fora'));
    const cv = getComputedStyle(viz.querySelector('.cal-dnum span'));
    const cvd = getComputedStyle(viz.querySelector('.cal-dnum'));
    return {
      fora: cel.classList.contains('fora'),
      bg: cs.backgroundColor, cor: cs.color, peso: cs.fontWeight, sombra: cs.boxShadow,
      celFundo: getComputedStyle(cel).backgroundColor,
      vizCor: cv.color !== 'rgba(0, 0, 0, 0)' ? cv.color : cvd.color, vizPeso: cvd.fontWeight
    };
  });
  if (g2.semHojeNaTela) console.log('   (hoje nao aparece no mes anterior nesta data — cenario nao reproduzivel hoje)');
  else {
    console.log('   .fora?', g2.fora, '| preenchimento:', g2.bg, '(none = anel vazado)');
    console.log('   numero de hoje-fora: cor', g2.cor, 'peso', g2.peso);
    console.log('   vizinho de fora    : cor', g2.vizCor, 'peso', g2.vizPeso);
    console.log('   mesma cor/peso do vizinho?', g2.cor === g2.vizCor, '/', g2.peso === g2.vizPeso ? 'peso 700 vs ' + g2.vizPeso : 'peso ' + g2.peso + ' vs ' + g2.vizPeso);
    const anel = g2.sombra.match(/rgb[a]?\([^)]+\)/);
    if (anel) console.log('   anel', anel[0], 'contra a celula de fora:', razao(rgb(anel[0]), rgb(g2.celFundo)).toFixed(2) + ':1');
    const c = rgb(g2.cor), f = rgb(g2.celFundo);
    console.log('   numero contra a celula:', razao(c, f).toFixed(2) + ':1  (antes: 16,83:1 com peso 800)');
  }

  // ── 3. QUANTAS FITAS CABEM (regressao do min-height:17px) ──
  console.log('\n[3] Fitas por celula depois do min-height de 17px');
  const g3 = await page.evaluate(() => {
    _calHoje();
    const cels = [..._calGradeEl.children];
    const comFita = cels.filter(c => c.querySelectorAll('.cal-fita').length).length;
    const maxFitas = Math.max(...cels.map(c => c.querySelectorAll('.cal-fita').length));
    const comMais = cels.filter(c => c.querySelector('.cal-mais')).length;
    const somem = cels.filter(c => {
      const f = c.querySelector('.cal-fitas');
      return f.scrollHeight - f.clientHeight > 1;
    }).length;
    return { comFita, maxFitas, comMais, recortadas: somem, alturaCel: +cels[0].getBoundingClientRect().height.toFixed(2) };
  });
  console.log('  ', JSON.stringify(g3), '-- "recortadas" tem que ser 0');

  // ── 4. HOVER + AFUNDAR DA CELULA ──
  console.log('\n[4] A celula responde');
  const g4 = await page.evaluate(async () => {
    const espera = ms => new Promise(r => setTimeout(r, ms));
    const cel = _calGradeEl.children[15];
    const cur = getComputedStyle(cel).cursor;
    const antes = getComputedStyle(cel, '::after').opacity;
    const r = cel.getBoundingClientRect();
    cel.classList.add('cal-apertada');
    await espera(200);                       // a transicao de 120ms tem que ACABAR
    const t = getComputedStyle(cel).transform;
    const rr = cel.getBoundingClientRect();
    cel.classList.remove('cal-apertada');
    return { cursor: cur, sombraRepouso: antes, transformApertada: t, larg: +r.width.toFixed(2), largApertada: +rr.width.toFixed(2) };
  });
  const m = g4.transformApertada.match(/matrix\(([\d.]+)/);
  console.log('   cursor:', g4.cursor, '| ::after em repouso: opacity', g4.sombraRepouso);
  console.log('   apertada: escala', m ? m[1] : g4.transformApertada, '| largura', g4.larg, '->', g4.largApertada,
    '=> encolhe', (g4.larg - g4.largApertada).toFixed(2), 'px');
  // hover de verdade
  await page.hover('.cal-cel:nth-child(16)');
  await page.waitForTimeout(220);
  const g4b = await page.evaluate(() => {
    const cel = _calGradeEl.children[15];
    const cs = getComputedStyle(cel, '::after');
    return { opacity: cs.opacity, sombra: cs.boxShadow };
  });
  console.log('   com o mouse em cima: opacity', g4b.opacity, '| sombra', g4b.sombra.slice(0, 70));

  // ── 5. ESC NOS 4 DEGRAUS ──
  console.log('\n[5] Esc, quatro degraus');
  const g5 = await page.evaluate(async () => {
    const v = () => document.getElementById('calOverlay').dataset.visao +
      (document.getElementById('calOverlay').classList.contains('on') ? '' : ' (FECHADO)');
    const esc = () => document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
    const espera = ms => new Promise(r => setTimeout(r, ms));
    // sobe ate o Ano
    _calZoomFora(); await espera(360);
    _calZoomFora(); await espera(360);
    const seq = ['comeco: ' + v()];
    for (let i = 0; i < 4; i++) { esc(); await espera(420); seq.push('esc ' + (i + 1) + ': ' + v()); }
    return seq;
  });
  g5.forEach(l => console.log('  ', l));

  // ── 6. ESC A PARTIR DO DIA ──
  console.log('\n[6] Esc a partir do Dia (o mais interno)');
  const g6 = await page.evaluate(async () => {
    const espera = ms => new Promise(r => setTimeout(r, ms));
    const ov = document.getElementById('calOverlay');
    if (!ov.classList.contains('on')) { abrirCalendario(); await espera(500); }
    const cel = [..._calGradeEl.children].find(c => c.classList.contains('hoje'));
    _calAbrirDia(cel.dataset.dia, cel);
    await espera(450);
    const a = ov.dataset.visao;
    document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
    await espera(420);
    const b = ov.dataset.visao;
    document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
    await espera(200);
    return { entrou: a, depoisDoEsc: b, aberto: ov.classList.contains('on') };
  });
  console.log('  ', JSON.stringify(g6), '-- esperado {entrou:"dia", depoisDoEsc:"mes", aberto:false}');

  // ── 7. A VOLTA DO DIA ENCOLHE PRA CELULA ──
  console.log('\n[7] O Dia encolhe de volta pra celula (.cal-voando-pro-mes)');
  const g7 = await page.evaluate(async () => {
    const espera = ms => new Promise(r => setTimeout(r, ms));
    abrirCalendario(); await espera(550);
    const cel = [..._calGradeEl.children].find(c => c.classList.contains('hoje'));
    const kk = cel.dataset.dia;
    _calAbrirDia(kk, cel); await espera(460);
    const dia = document.getElementById('calDia');
    _calVoltarPraMes();
    await espera(60);
    const t60 = { cls: dia.classList.contains('cal-voando-pro-mes'), op: getComputedStyle(dia).opacity, tr: getComputedStyle(dia).transform, vis: dia.getBoundingClientRect().width };
    await espera(90);
    const t150 = { op: getComputedStyle(dia).opacity, tr: getComputedStyle(dia).transform };
    await espera(250);
    const fim = { cls: dia.classList.contains('cal-voando-pro-mes'), inline: dia.getAttribute('style') || '(limpo)', display: getComputedStyle(dia).display };
    return { t60, t150, fim };
  });
  console.log('   aos ~60ms :', JSON.stringify(g7.t60));
  console.log('   aos ~150ms:', JSON.stringify(g7.t150), '<- opacidade tem que estar BEM acima de 0');
  console.log('   no fim    :', JSON.stringify(g7.fim), '<- classe removida, style limpo, display none');

  // ── 8. HOJE NO SEMESTRE/ANO ──
  console.log('\n[8] O mes de hoje no Semestre/Ano');
  const g8 = await page.evaluate(async () => {
    const espera = ms => new Promise(r => setTimeout(r, ms));
    _calZoomFora(); await espera(360); _calZoomFora(); await espera(360);
    const mm = [...document.querySelectorAll('.cal-mm')].find(x => x.classList.contains('hoje'));
    const out = [...document.querySelectorAll('.cal-mm')].find(x => !x.classList.contains('hoje') && x.style.display !== 'none');
    const cs = getComputedStyle(mm), co = getComputedStyle(out);
    const rm = mm.getBoundingClientRect(), ro = out.getBoundingClientRect();
    const gm = mm.querySelector('.cal-mm-g').getBoundingClientRect();
    const go = out.querySelector('.cal-mm-g').getBoundingClientRect();
    return {
      borda: cs.borderTopWidth + ' ' + cs.borderTopColor, bordaOutro: co.borderTopWidth + ' ' + co.borderTopColor,
      caixaHoje: [+rm.width.toFixed(2), +rm.height.toFixed(2)],
      caixaOutro: [+ro.width.toFixed(2), +ro.height.toFixed(2)],
      malhaHoje: [+gm.width.toFixed(2), +gm.height.toFixed(2)],
      malhaOutro: [+go.width.toFixed(2), +go.height.toFixed(2)],
      fundoPalco: getComputedStyle(document.getElementById('calPalco')).backgroundColor,
      fundoCard: cs.backgroundColor
    };
  });
  console.log('   borda hoje :', g8.borda, '| outro mes:', g8.bordaOutro);
  console.log('   caixa hoje :', g8.caixaHoje.join(' x '), '| outro:', g8.caixaOutro.join(' x '), '=> iguais?',
    JSON.stringify(g8.caixaHoje) === JSON.stringify(g8.caixaOutro));
  console.log('   malha hoje :', g8.malhaHoje.join(' x '), '| outro:', g8.malhaOutro.join(' x '), '=> iguais?',
    JSON.stringify(g8.malhaHoje) === JSON.stringify(g8.malhaOutro));
  {
    const b = rgb(g8.borda.split(' ').slice(1).join(' '));
    const card = rgb(g8.fundoCard);
    const palco = rgb(g8.fundoPalco.includes('rgba(0, 0, 0, 0)') ? 'rgb(242,242,247)' : g8.fundoPalco);
    const per = 2 * (g8.caixaHoje[0] + g8.caixaHoje[1]) * 2;
    console.log('   anel contra o card:', razao(b, card).toFixed(2) + ':1 | contra o fundo:', razao(b, palco).toFixed(2) + ':1');
    console.log('   tinta do anel:', per.toFixed(0), 'px2 (antes: so peso de fonte, ~0 px2)');
  }

  // ── 9. VAGA DO ARRASTO ──
  console.log('\n[9] A vaga do arrasto (o pulo de 19,17px)');
  const g9 = await page.evaluate(async () => {
    const espera = ms => new Promise(r => setTimeout(r, ms));
    _calVoltarPraMesDoPeriodo(); await espera(400);
    _calHoje(); await espera(300);
    // acha uma celula com 2+ fitas
    const cel = [..._calGradeEl.children].find(c => c.querySelectorAll('.cal-fita').length >= 2);
    if (!cel) return { semCelula: true };
    const fitas = [...cel.querySelectorAll('.cal-fita')];
    const alvo = fitas[0], abaixo = fitas[1];
    const antes = abaixo.getBoundingClientRect().top;
    const r = alvo.getBoundingClientRect();
    // simula o comeco do arrasto exatamente como o codigo faz
    const a = { el: alvo, ehPonto: false };
    _calAbrirVaga(a);
    alvo.classList.add('voando');
    const depois = abaixo.getBoundingClientRect().top;
    const vaga = cel.querySelector('.cal-vaga');
    const rv = vaga ? vaga.getBoundingClientRect() : null;
    // e sem a vaga, quanto seria o pulo?
    vaga.remove();
    const semVaga = abaixo.getBoundingClientRect().top;
    alvo.classList.remove('voando'); alvo.style.transform = '';
    _calPintar();
    return {
      pulo: +(depois - antes).toFixed(2),
      puloSemVaga: +(semVaga - antes).toFixed(2),
      alturaFita: +r.height.toFixed(2),
      vaga: rv ? [+rv.width.toFixed(2), +rv.height.toFixed(2)] : null
    };
  });
  console.log('  ', JSON.stringify(g9), '-- pulo COM a vaga deve ser 0; sem ela, ~19,17');

  console.log('\nerros de console/pagina:', erros.length ? JSON.stringify(erros.slice(0, 12)) : '(nenhum)');
  await browser.close();
}

(async () => {
  const chromiumExe = path.join(process.env.USERPROFILE, 'AppData/Local/ms-playwright/chromium-1232/chrome-win64/chrome.exe');
  await roda('CHROMIUM', pw.chromium, chromiumExe);
})().catch(e => { console.error('FALHOU:', e); process.exit(1); });
