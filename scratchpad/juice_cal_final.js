const path = require('path');
const pw = require('playwright-core');

const SEMENTE = () => {
  folders.length = 0;
  folders.push({ id: 'f_a', name: 'Trabalho', color: '#8b5cf6', parentId: null });
  const hj = new Date();
  const k = d => d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
  for (let i = 0; i < 40; i++) {
    const id = addCard('nota ' + i, null, 0, 'texto', '', true, null, null, [], '', 'livre', false, 'f_a');
    const c = document.getElementById(id);
    const d = new Date(hj); d.setDate(d.getDate() - 30 + i);
    c.dataset.quando = k(d);
    c.dataset.sessionName = 'nota ' + i;
    c.dataset.tc = String(i % 8);
  }
  // um dia com 3 notas, pro teste da vaga
  const alvo = new Date(hj); alvo.setDate(15);
  for (let j = 0; j < 3; j++) {
    const id = addCard('trio ' + j, null, 0, 'texto', '', true, null, null, [], '', 'livre', false, 'f_a');
    const c = document.getElementById(id);
    c.dataset.quando = k(alvo); c.dataset.sessionName = 'trio ' + j;
  }
  saveHistory(); renderFolders();
};

async function roda(nome, browserType, exePath, reduz) {
  console.log(`\n========== ${nome}${reduz ? ' · prefers-reduced-motion' : ''} ==========`);
  const browser = await browserType.launch({ executablePath: exePath });
  const ctx = await browser.newContext({
    viewport: { width: 1280, height: 820 },
    reducedMotion: reduz ? 'reduce' : 'no-preference'
  });
  await ctx.addInitScript(() => {
    localStorage.setItem('vox_mic_granted', '1');
    localStorage.setItem('vox_onboarded', '1');
    localStorage.setItem('vox_intro_seen', '1');
  });
  const page = await ctx.newPage();
  const erros = [];
  page.on('pageerror', e => erros.push('pageerror: ' + e.message));
  page.on('console', m => { if (m.type() === 'error') erros.push('console: ' + m.text()) });
  await page.goto('http://localhost:8010/index.html');
  await page.waitForTimeout(500);
  await page.evaluate(SEMENTE);
  await page.evaluate(() => abrirCalendario());
  await page.waitForTimeout(800);
  const ok = [], falhas = [];
  const chk = (c, s) => { (c ? ok : falhas).push(s); console.log('  ', c ? '[ok]  ' : '[FALHA]', s) };

  // ── 1. REGUA DE ZOOM PRA FORA (fase 3, sem regressao) ──
  console.log('\n1) Regua pra fora: Mes -> Semestre -> Ano');
  const r1 = await page.evaluate(async () => {
    const e = ms => new Promise(r => setTimeout(r, ms));
    const v = () => document.getElementById('calOverlay').dataset.visao;
    const seq = [v()];
    _calZoomFora(); await e(400); seq.push(v());
    _calZoomFora(); await e(400); seq.push(v());
    return { seq, desabilitado: document.getElementById('calZoom').disabled };
  });
  chk(JSON.stringify(r1.seq) === '["mes","sem","ano"]', 'mes -> sem -> ano: ' + r1.seq.join(','));
  chk(r1.desabilitado === true, 'botao de afastar desabilitado no Ano');

  // ── 2. ESC, OS QUATRO DEGRAUS, COM TECLADO DE VERDADE ──
  console.log('\n2) Esc a partir do Ano (teclado de verdade)');
  const seq = [await page.evaluate(() => document.getElementById('calOverlay').dataset.visao)];
  for (let i = 0; i < 3; i++) {
    await page.keyboard.press('Escape'); await page.waitForTimeout(450);
    seq.push(await page.evaluate(() => {
      const ov = document.getElementById('calOverlay');
      return ov.classList.contains('on') ? ov.dataset.visao : 'FECHADO';
    }));
  }
  console.log('   ', seq.join(' -> '));
  chk(JSON.stringify(seq) === '["ano","sem","mes","FECHADO"]', 'ano -> sem -> mes -> fecha');

  // ── 3. ESC A PARTIR DO DIA ──
  console.log('\n3) Esc a partir do Dia');
  await page.evaluate(async () => {
    const e = ms => new Promise(r => setTimeout(r, ms));
    abrirCalendario(); await e(700);
    const cel = [..._calGradeEl.children].find(c => c.classList.contains('hoje'));
    _calAbrirDia(cel.dataset.dia, cel); await e(500);
  });
  const d0 = await page.evaluate(() => document.getElementById('calOverlay').dataset.visao);
  await page.keyboard.press('Escape'); await page.waitForTimeout(500);
  const d1 = await page.evaluate(() => document.getElementById('calOverlay').dataset.visao);
  await page.keyboard.press('Escape'); await page.waitForTimeout(300);
  const d2 = await page.evaluate(() => document.getElementById('calOverlay').classList.contains('on'));
  console.log('   ', d0, '->', d1, '-> aberto?', d2);
  chk(d0 === 'dia' && d1 === 'mes' && d2 === false, 'dia -> mes -> fecha (nunca pula pra fora do modo de cara)');

  // ── 4. O MES DE ONDE SE SAIU, E NAO O DE HOJE ──
  console.log('\n4) Esc do Semestre volta pro mes CERTO (o do periodo, nao o de hoje)');
  const r4 = await page.evaluate(async () => {
    const e = ms => new Promise(r => setTimeout(r, ms));
    abrirCalendario(); await e(700);
    _calZoomFora(); await e(400);          // semestre de hoje
    _calAndar(-3); await e(350);           // tres semestres pra tras
    const anoAntes = _calAnoFoco, semAntes = _calSemFoco;
    return { anoAntes, semAntes };
  });
  await page.keyboard.press('Escape'); await page.waitForTimeout(500);
  const r4b = await page.evaluate(() => ({
    visao: document.getElementById('calOverlay').dataset.visao,
    ano: _calFoco.getFullYear(), mes: _calFoco.getMonth()
  }));
  const esperadoMes = r4.semAntes ? 6 : 0;
  console.log('   semestre', r4.anoAntes, r4.semAntes ? '2o' : '1o', '=> mes aberto:', r4b.ano, r4b.mes, '(visao', r4b.visao + ')');
  chk(r4b.visao === 'mes' && r4b.ano === r4.anoAntes && r4b.mes === esperadoMes,
    'caiu no primeiro mes do semestre em que estava (nao no mes de hoje)');

  // ── 5. TOCAR NUM MINI-MES ──
  console.log('\n5) Tocar num mini-mes (fase 3, sem regressao)');
  const r5 = await page.evaluate(async () => {
    const e = ms => new Promise(r => setTimeout(r, ms));
    _calTrocarDegrau('ano'); await e(400);
    const alvo = (new Date().getMonth() + 4) % 12;
    _calAbrirMesDoMini(alvo, document.querySelectorAll('.cal-mm')[alvo]);
    await e(500);
    return { visao: document.getElementById('calOverlay').dataset.visao, mes: _calFoco.getMonth(), alvo };
  });
  chk(r5.visao === 'mes' && r5.mes === r5.alvo, 'abriu o mes tocado (' + r5.mes + ' = ' + r5.alvo + ')');

  // ── 6. ARRASTAR UMA FITA DE VERDADE (mouse), COM A VAGA ──
  console.log('\n6) Arrastar uma nota de um dia pro outro, com o mouse');
  await page.evaluate(async () => { _calHoje(); await new Promise(r => setTimeout(r, 400)) });
  const alvos = await page.evaluate(() => {
    const cel = [..._calGradeEl.children].find(c => c.querySelectorAll('.cal-fita').length >= 2);
    if (!cel) return null;
    const f = cel.querySelectorAll('.cal-fita')[0];
    const r = f.getBoundingClientRect();
    // destino: uma celula vazia do mesmo mes
    const vazia = [..._calGradeEl.children].find(c => !c.classList.contains('fora') && !c.querySelector('.cal-fita') && !c.querySelector('.cal-pt'));
    const rv = vazia ? vazia.getBoundingClientRect() : null;
    return {
      de: [r.left + r.width / 2, r.top + r.height / 2],
      para: rv ? [rv.left + rv.width / 2, rv.top + rv.height / 2] : null,
      diaOrigem: cel.dataset.dia, diaDestino: vazia ? vazia.dataset.dia : null,
      cid: f.dataset.cid,
      topoDaDeBaixo: cel.querySelectorAll('.cal-fita')[1].getBoundingClientRect().top
    };
  });
  if (!alvos || !alvos.para) chk(false, 'nao achei celula com 2 fitas + celula vazia pra arrastar');
  else {
    await page.mouse.move(alvos.de[0], alvos.de[1]);
    await page.mouse.down();
    await page.mouse.move(alvos.de[0] + 12, alvos.de[1] + 6, { steps: 4 });
    await page.waitForTimeout(80);
    const meio = await page.evaluate(t => {
      const v = document.querySelector('.cal-vaga');
      const cel = [..._calGradeEl.children].find(c => c.querySelector('.cal-vaga'));
      const debaixo = cel ? [...cel.querySelectorAll('.cal-fita')].find(f => !f.classList.contains('voando')) : null;
      return {
        temVaga: !!v,
        alturaVaga: v ? +v.getBoundingClientRect().height.toFixed(2) : 0,
        pulo: debaixo ? +(debaixo.getBoundingClientRect().top - t).toFixed(2) : null,
        voando: !!document.querySelector('.cal-fita.voando')
      };
    }, alvos.topoDaDeBaixo);
    console.log('   no meio do arrasto:', JSON.stringify(meio));
    chk(meio.temVaga && meio.voando, 'a vaga existe enquanto a nota voa (' + meio.alturaVaga + 'px)');
    chk(meio.pulo === 0, 'a fita de baixo NAO pulou (pulo = ' + meio.pulo + 'px; sem a vaga era -19,17)');
    await page.mouse.move(alvos.para[0], alvos.para[1], { steps: 10 });
    await page.waitForTimeout(120);
    await page.mouse.up();
    await page.waitForTimeout(600);
    const fim = await page.evaluate(cid => ({
      quando: document.getElementById(cid).dataset.quando,
      vagaSobrando: document.querySelectorAll('.cal-vaga').length,
      voandoSobrando: document.querySelectorAll('.cal-fita.voando').length
    }), alvos.cid);
    console.log('   depois de soltar:', JSON.stringify(fim), '(destino esperado', alvos.diaDestino + ')');
    chk(fim.quando === alvos.diaDestino, 'a nota mudou de dia');
    chk(fim.vagaSobrando === 0 && fim.voandoSobrando === 0, 'nao sobrou vaga nem fita voando');
  }

  // ── 7. CANCELAR O ARRASTO NAO DEIXA VAGA ──
  console.log('\n7) Cancelar o arrasto no meio');
  const r7 = await page.evaluate(async () => {
    const e = ms => new Promise(r => setTimeout(r, ms));
    const cel = [..._calGradeEl.children].find(c => c.querySelector('.cal-fita'));
    const f = cel.querySelector('.cal-fita');
    const r = f.getBoundingClientRect();
    f.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, pointerId: 7, clientX: r.left + 5, clientY: r.top + 5, button: 0, pointerType: 'mouse' }));
    document.dispatchEvent(new PointerEvent('pointermove', { bubbles: true, pointerId: 7, clientX: r.left + 40, clientY: r.top + 40, pointerType: 'mouse' }));
    await e(60);
    const durante = document.querySelectorAll('.cal-vaga').length;
    document.dispatchEvent(new PointerEvent('pointercancel', { bubbles: true, pointerId: 7, pointerType: 'mouse' }));
    await e(60);
    return { durante, depois: document.querySelectorAll('.cal-vaga').length, voando: document.querySelectorAll('.voando').length };
  });
  console.log('   ', JSON.stringify(r7));
  chk(r7.durante === 1 && r7.depois === 0 && r7.voando === 0, 'vaga entra no arrasto e sai no cancelamento');

  // ── 8. AFUNDAR DA CELULA NAO LIGA AO APERTAR UMA FITA ──
  console.log('\n8) O afundar nao pode valer quando se aperta uma FITA (a fita voa em position:fixed)');
  const r8 = await page.evaluate(async () => {
    const e = ms => new Promise(r => setTimeout(r, ms));
    _calPintar(); await e(100);
    const cel = [..._calGradeEl.children].find(c => c.querySelector('.cal-fita'));
    const f = cel.querySelector('.cal-fita');
    const rf = f.getBoundingClientRect();
    f.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, pointerId: 8, clientX: rf.left + 4, clientY: rf.top + 4, button: 0, pointerType: 'mouse' }));
    const naFita = cel.classList.contains('cal-apertada');
    document.dispatchEvent(new PointerEvent('pointerup', { bubbles: true, pointerId: 8, pointerType: 'mouse' }));
    await e(60);
    // e agora apertando o VAZIO da celula
    const rc = cel.getBoundingClientRect();
    cel.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, pointerId: 9, clientX: rc.left + rc.width / 2, clientY: rc.bottom - 6, button: 0, pointerType: 'mouse' }));
    const noVazio = cel.classList.contains('cal-apertada');
    document.dispatchEvent(new PointerEvent('pointerup', { bubbles: true, pointerId: 9, pointerType: 'mouse' }));
    await e(60);
    return { naFita, noVazio, soltou: !cel.classList.contains('cal-apertada') };
  });
  console.log('   ', JSON.stringify(r8));
  chk(r8.naFita === false, 'apertar a fita NAO afunda a celula');
  chk(r8.noVazio === true, 'apertar o vazio da celula afunda');
  chk(r8.soltou === true, 'solta ao levantar o dedo');

  // ── 9. HOJE NAS QUATRO VISOES ──
  console.log('\n9) O botao Hoje nas quatro visoes');
  const r9 = await page.evaluate(async () => {
    const e = ms => new Promise(r => setTimeout(r, ms));
    const hj = new Date(); const out = {};
    _calTrocarDegrau('ano'); _calAndar(-3); await e(300); _calHoje(); await e(300);
    out.ano = _calAnoFoco === hj.getFullYear();
    _calTrocarDegrau('sem'); _calAndar(-3); await e(300); _calHoje(); await e(300);
    out.sem = _calAnoFoco === hj.getFullYear() && _calSemFoco === (hj.getMonth() < 6 ? 0 : 1);
    _calVoltarPraMesDoPeriodo(); await e(400); _calAndar(-4); await e(300); _calHoje(); await e(400);
    out.mes = _calFoco.getMonth() === hj.getMonth() && _calFoco.getFullYear() === hj.getFullYear();
    const cel = [..._calGradeEl.children].find(c => c.classList.contains('hoje'));
    out.pulsou = cel ? cel.classList.contains('cal-pulso') : false;
    _calAbrirDia(_calChave(hj), cel); await e(400); _calAndar(-5); await e(300); _calHoje(); await e(300);
    out.dia = _calDiaFoco === _calChave(hj);
    _calVoltarPraMes(); await e(400);
    return out;
  });
  console.log('   ', JSON.stringify(r9));
  chk(r9.ano && r9.sem && r9.mes && r9.dia, 'Hoje volta ao periodo de agora nas quatro visoes');
  chk(reduz ? r9.pulsou === false : r9.pulsou === true,
    reduz ? 'com reduced-motion a pastilha NAO pulsa' : 'a pastilha pulsa ao apertar Hoje');

  // ── 10. AS 42 CELULAS CONTINUAM SENDO AS MESMAS ──
  console.log('\n10) Nos reaproveitados (nada de recriar)');
  const r10 = await page.evaluate(async () => {
    const e = ms => new Promise(r => setTimeout(r, ms));
    const marca = _calGradeEl.children[3];
    marca.dataset.provaDeVida = 'x';
    _calAndar(1); await e(300); _calAndar(-1); await e(300);
    _calZoomFora(); await e(400); _calVoltarPraMesDoPeriodo(); await e(450);
    return {
      viva: _calGradeEl.children[3].dataset.provaDeVida === 'x',
      celulas: _calGradeEl.children.length,
      lin: _calGradeEl.children[10].style.getPropertyValue('--cal-lin')
    };
  });
  console.log('   ', JSON.stringify(r10));
  chk(r10.viva && r10.celulas === 42, 'as 42 celulas sao os mesmos nos depois de virar mes e degrau');
  chk(r10.lin === '1', '--cal-lin gravado (celula 10 => linha 1)');

  // ── 11. FECHAR LIMPA TUDO ──
  console.log('\n11) Fechar');
  const r11 = await page.evaluate(async () => {
    const e = ms => new Promise(r => setTimeout(r, ms));
    fecharCalendario(); await e(200);
    const ov = document.getElementById('calOverlay');
    return { on: ov.classList.contains('on'), abrindo: ov.classList.contains('cal-abrindo') };
  });
  chk(!r11.on && !r11.abrindo, 'fecha e limpa as classes de entrada');

  console.log('\n  >>>', ok.length, 'ok,', falhas.length, 'falha(s)');
  console.log('  erros de console/pagina:', erros.length ? JSON.stringify(erros.slice(0, 10)) : '(nenhum)');
  await browser.close();
  return { ok: ok.length, falhas, erros };
}

(async () => {
  const chr = path.join(process.env.USERPROFILE, 'AppData/Local/ms-playwright/chromium-1232/chrome-win64/chrome.exe');
  const wk = path.join(process.env.USERPROFILE, 'AppData/Local/ms-playwright/webkit-2336/Playwright.exe');
  const res = [];
  res.push(['chromium', await roda('CHROMIUM', pw.chromium, chr, false)]);
  res.push(['chromium+reduz', await roda('CHROMIUM', pw.chromium, chr, true)]);
  res.push(['webkit', await roda('WEBKIT', pw.webkit, wk, false)]);
  console.log('\n\n========== RESUMO ==========');
  let mal = 0;
  res.forEach(([n, r]) => {
    console.log(n, '->', r.ok, 'ok |', r.falhas.length, 'falhas |', r.erros.length, 'erros de console');
    r.falhas.forEach(f => { mal++; console.log('   FALHA:', f) });
    r.erros.slice(0, 5).forEach(e => { mal++; console.log('   ERRO:', e) });
  });
  console.log(mal ? '*** TEM COISA PRA CONSERTAR ***' : 'TUDO VERDE');
})().catch(e => { console.error('FALHOU:', e); process.exit(1); });
