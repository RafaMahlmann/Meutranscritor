const path = require('path');
const fs = require('fs');
const pw = require('playwright-core');
const OUT = 'C:/Users/xrafa/Programas/Meutranscritor/scratchpad/smode-shots';
if (!fs.existsSync(OUT)) fs.mkdirSync(OUT, { recursive: true });

// ── contraste WCAG, medido de verdade a partir do rgb() computado ──
function lum(rgb) {
  const c = rgb.map(v => { v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); });
  return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];
}
function parse(s) { const m = s.match(/[\d.]+/g); return m ? m.slice(0, 3).map(Number) : [0, 0, 0]; }
function ratio(a, b) { const L1 = lum(parse(a)), L2 = lum(parse(b)); const hi = Math.max(L1, L2), lo = Math.min(L1, L2); return ((hi + 0.05) / (lo + 0.05)).toFixed(2); }

(async () => {
  const exe = path.join(process.env.USERPROFILE, 'AppData/Local/ms-playwright/chromium-1232/chrome-win64/chrome.exe');
  const browser = await pw.chromium.launch({ executablePath: exe });
  const erros = [];

  async function novaPagina(w, h, tema) {
    const ctx = await browser.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 2 });
    await ctx.addInitScript(t => {
      localStorage.setItem('vox_mic_granted', '1');
      localStorage.setItem('vox_onboarded', '1');
      localStorage.setItem('vox_intro_seen', '1');
      localStorage.setItem('vox_welcomed', '1');
      localStorage.setItem('vox_theme', t);
      localStorage.setItem('vox_lang', 'pt');
    }, tema);
    const page = await ctx.newPage();
    page.on('pageerror', e => erros.push('pageerror: ' + e.message));
    page.on('console', m => { if (m.type() === 'error') erros.push('console: ' + m.text()); });
    await page.goto('http://localhost:8010/index.html');
    await page.waitForTimeout(700);
    return page;
  }

  const med = (page) => page.evaluate(() => {
    const q = s => document.querySelector(s);
    const r = el => { const b = el.getBoundingClientRect(); return { w: +b.width.toFixed(1), h: +b.height.toFixed(1), x: +b.x.toFixed(1), y: +b.y.toFixed(1) }; };
    const cap = q('.smode-cap'), rail = q('#smodeRail'), ind = q('.smode-ind'), fio = q('.smode-fio');
    const segs = [...document.querySelectorAll('.smode-btn')];
    const diar = q('#diarStatus'), ajuda = q('.diar-help-btn'), chip = q('#smodeChip');
    const cs = el => getComputedStyle(el);
    return {
      modo: sessionMode,
      capMulti: cap.dataset.multi,
      cap: r(cap), rail: r(rail), ind: r(ind), fio: r(fio),
      indT: ind.style.transform,
      cols: cs(rail).getPropertyValue('--cols').trim(),
      segs: segs.map(s => ({ m: s.dataset.m, on: s.classList.contains('active'), ...r(s), cor: cs(s).color, aria: s.getAttribute('aria-checked') })),
      // alvo de toque real = o ::after
      tapSeg: (() => { const a = cs(segs[0], '::after'); return { h: a.height, w: a.width }; })(),
      tapAjuda: (() => { const a = cs(ajuda, '::after'); return { top: a.top, h: a.height, w: a.width }; })(),
      ajuda: { ...r(ajuda), cor: cs(ajuda).color },
      diar: { ...r(diar), cor: cs(diar).color, on: diar.classList.contains('on'), incompat: diar.classList.contains('incompat'), bg: cs(diar).backgroundColor, aria: diar.getAttribute('aria-pressed') },
      sw: (() => { const s = q('.diar-sw'), i = q('.diar-sw i'); return { bg: cs(s).backgroundColor, knob: cs(i).transform }; })(),
      fioAceso: (() => { const b = q('.smode-fio b'); return { transform: cs(b).transform, opacity: cs(b).opacity, bg: cs(b).backgroundColor }; })(),
      chip: { txt: chip.querySelector('.smode-chip-txt').textContent, diarOn: chip.classList.contains('diar-on'), title: chip.title, vis: cs(chip).display },
      superficie: { card: cs(cap).backgroundColor, trilho: cs(rail).backgroundColor, ind: cs(ind).backgroundColor },
      barW: r(q('.smode-bar')).w,
      ibarH: r(q('.ibar-inner')).h,
      barraVisivel: cs(q('.smode-bar')).display
    };
  });

  // ═══════════ DESKTOP CLARO ═══════════
  console.log('\n══════════ DESKTOP 1280px · CLARO ══════════');
  let page = await novaPagina(1280, 900, 'light');
  let m = await med(page);
  console.log('modo inicial:', m.modo, '| multi:', m.capMulti, '| cols:', m.cols);
  console.log('cápsula:', JSON.stringify(m.cap), '| .ibar-inner alt:', m.ibarH);
  console.log('trilho:', JSON.stringify(m.rail), '| indicador:', JSON.stringify(m.ind), 'transform:', m.indT);
  console.log('segmentos:');
  m.segs.forEach(s => console.log('  ', s.m.padEnd(11), 'x=' + String(s.x).padStart(6), 'w=' + String(s.w).padStart(5), 'h=' + s.h, s.on ? 'ATIVO' : '     ', 'cor', s.cor, 'aria-checked=' + s.aria));
  console.log('alvo de toque segmento (::after):', JSON.stringify(m.tapSeg));
  console.log('ajuda "?":', JSON.stringify(m.ajuda), 'alvo:', JSON.stringify(m.tapAjuda));
  console.log('fio:', JSON.stringify(m.fio), '->', JSON.stringify(m.fioAceso));
  console.log('diarização:', JSON.stringify(m.diar));
  console.log('interruptor:', JSON.stringify(m.sw));
  console.log('\nCONTRASTES (claro):');
  console.log('  rótulo INATIVO sobre o trilho :', ratio(m.segs[0].cor, m.superficie.trilho), ':1   (era 3,26:1 com --text3)');
  console.log('  rótulo ATIVO sobre o indicador:', ratio(m.segs[3].cor, m.superficie.ind), ':1');
  console.log('  "?" sobre o card             :', ratio(m.ajuda.cor, m.superficie.card), ':1   (era 2,00:1 com --text4)');

  // indicador alinhado ao segmento ativo?
  const alinhado = (mm) => {
    const on = mm.segs.find(s => s.on);
    return { dx: +(mm.ind.x - on.x + 0).toFixed(1), dw: +(mm.ind.w - on.w).toFixed(1) };
  };
  console.log('indicador x segmento ativo (dx, dw):', JSON.stringify(alinhado(m)));

  await page.screenshot({ path: OUT + '/01-desktop-claro-livre.png', clip: { x: 0, y: 700, width: 1280, height: 200 } });

  // ── troca de modos ──
  console.log('\n── trocando de modo ──');
  for (const modo of ['consulta', 'reuniao', 'entrevista', 'livre']) {
    await page.click(`.smode-btn[data-m="${modo}"]`);
    await page.waitForTimeout(500);
    const x = await med(page);
    console.log(`  ${modo.padEnd(11)} multi=${x.capMulti} ind.transform=${x.indT.padEnd(24)} alinhamento=${JSON.stringify(alinhado(x))} fio.opacity=${x.fioAceso.opacity} fio.transform=${x.fioAceso.transform} chip="${x.chip.txt}"`);
    if (modo === 'consulta') await page.screenshot({ path: OUT + '/02-desktop-claro-consulta.png', clip: { x: 0, y: 700, width: 1280, height: 200 } });
  }

  // ── diarização manual ──
  console.log('\n── diarização (sem chave: o clique deve abrir o modal de setup) ──');
  await page.click('#diarStatus'); await page.waitForTimeout(400);
  let modalAberto = await page.evaluate(() => document.getElementById('overlay')?.classList.contains('on'));
  console.log('  modal de configuração abriu:', modalAberto);
  await page.evaluate(() => closeModal());
  await page.waitForTimeout(200);
  console.log('\n── agora COM chave (liga/desliga de verdade) ──');
  await page.evaluate(() => { cfg.apiKeyAssembly = 'fake_para_teste'; updateDiarStatus(); });
  await page.click('#diarStatus'); await page.waitForTimeout(450);
  m = await med(page);
  console.log('  ligada:', m.diar.on, '| aria-pressed=' + m.diar.aria, '| cor', m.diar.cor, '| switch bg', m.sw.bg, 'knob', m.sw.knob);
  console.log('  contraste do rótulo roxo sobre o card:', ratio(m.diar.cor, m.superficie.card), ':1   (era 3,26:1 com --diar #8b5cf6)');
  await page.screenshot({ path: OUT + '/03-desktop-claro-diar-on.png', clip: { x: 0, y: 700, width: 1280, height: 200 } });
  await page.click('#diarStatus'); await page.waitForTimeout(450);
  m = await med(page);
  console.log('  desligada:', !m.diar.on, '| switch bg', m.sw.bg, 'knob', m.sw.knob);

  // ── incompat (transcritor local) ──
  console.log('\n── .incompat (transcritor local) ──');
  await page.evaluate(() => { cfg.provider = 'local'; cfg.diarEnabled = true; updateDiarStatus(); });
  await page.waitForTimeout(300);
  m = await med(page);
  console.log('  incompat:', m.diar.incompat, '| on (deve ser false):', m.diar.on, '| opacity:', await page.evaluate(() => getComputedStyle(document.getElementById('diarStatus')).opacity));
  console.log('  switch border-style:', await page.evaluate(() => getComputedStyle(document.querySelector('.diar-sw')).borderStyle));
  console.log('  chip do celular diar-on (deve ser false):', m.chip.diarOn);
  await page.screenshot({ path: OUT + '/04-desktop-claro-incompat.png', clip: { x: 0, y: 700, width: 1280, height: 200 } });
  await page.evaluate(() => { cfg.provider = 'groqwhisper'; cfg.diarEnabled = false; updateDiarStatus(); });

  // ── rec-on / sobre-mapa ──
  console.log('\n── .rec-on e .ibar-sobre-mapa (a barra tem que sumir inteira) ──');
  const som = await page.evaluate(() => {
    const ibar = document.querySelector('.ibar'), bar = document.querySelector('.smode-bar');
    ibar.classList.add('rec-on');
    const rec = getComputedStyle(bar).display;
    ibar.classList.remove('rec-on');
    document.body.classList.add('ibar-sobre-mapa');
    const mapa = getComputedStyle(bar).display;
    const largura = document.querySelector('.ibar-inner').getBoundingClientRect().width;
    document.body.classList.remove('ibar-sobre-mapa');
    return { rec, mapa, larguraSobreMapa: +largura.toFixed(1) };
  });
  console.log('  .rec-on -> display:', som.rec, '| .ibar-sobre-mapa -> display:', som.mapa, '| .ibar-inner encolhida p/', som.larguraSobreMapa + 'px');

  // ── barra estreita: o trilho não pode espremer o rótulo ──
  console.log('\n── janela estreita (900px, desktop) ──');
  await page.setViewportSize({ width: 900, height: 800 });
  await page.waitForTimeout(400);
  m = await med(page);
  console.log('  larguras dos segmentos:', m.segs.map(s => s.w).join(' / '), '| cápsula', m.cap.w, '| barra', m.barW);
  await page.screenshot({ path: OUT + '/05-desktop-900px.png', clip: { x: 0, y: 600, width: 900, height: 200 } });
  await page.setViewportSize({ width: 1280, height: 900 });
  await page.close();

  // ═══════════ DESKTOP ESCURO ═══════════
  console.log('\n══════════ DESKTOP 1280px · ESCURO ══════════');
  page = await novaPagina(1280, 900, 'dark');
  await page.evaluate(() => { cfg.apiKeyAssembly = 'fake'; setMode('reuniao'); });
  await page.waitForTimeout(600);
  m = await med(page);
  console.log('modo:', m.modo, 'multi:', m.capMulti, '| diar on:', m.diar.on);
  console.log('superfícies: card', m.superficie.card, '| trilho', m.superficie.trilho, '| indicador', m.superficie.ind);
  console.log('CONTRASTES (escuro):');
  console.log('  rótulo INATIVO sobre o trilho :', ratio(m.segs[0].cor, m.superficie.trilho), ':1');
  console.log('  rótulo ATIVO sobre o indicador:', ratio(m.segs.find(s => s.on).cor, m.superficie.ind), ':1');
  console.log('  roxo da diarização sobre o card:', ratio(m.diar.cor, m.superficie.card), ':1   (era 3,79:1 com #8b5cf6)');
  console.log('  "?" sobre o card              :', ratio(m.ajuda.cor, m.superficie.card), ':1');
  console.log('  fio aceso:', m.fioAceso.bg, 'opacity', m.fioAceso.opacity);
  await page.screenshot({ path: OUT + '/06-desktop-escuro-reuniao.png', clip: { x: 0, y: 700, width: 1280, height: 200 } });
  await page.close();

  // ═══════════ CELULAR 360px ═══════════
  for (const tema of ['light', 'dark']) {
    console.log(`\n══════════ CELULAR 360px · ${tema.toUpperCase()} ══════════`);
    page = await novaPagina(360, 780, tema);
    m = await med(page);
    console.log('gaveta FECHADA — chip:', JSON.stringify(m.chip));
    console.log('  .smode-bar display:', m.barraVisivel, '| altura da .ibar-inner:', m.ibarH);
    await page.screenshot({ path: OUT + `/07-360-${tema}-fechada.png` });

    await page.evaluate(() => { cfg.apiKeyAssembly = 'fake'; updateDiarStatus(); });
    await page.click('#smodeChip');
    await page.waitForTimeout(600);
    m = await med(page);
    console.log('gaveta ABERTA — cols:', m.cols, '| cápsula:', JSON.stringify(m.cap));
    console.log('  segmentos (2x2):');
    m.segs.forEach(s => console.log('    ', s.m.padEnd(11), 'x=' + String(s.x).padStart(5), 'y=' + String(s.y).padStart(5), 'w=' + String(s.w).padStart(5), 'h=' + s.h, s.on ? 'ATIVO' : ''));
    console.log('  indicador:', JSON.stringify(m.ind), m.indT, '| alinhamento:', JSON.stringify(alinhado(m)));
    console.log('  fio vertical:', JSON.stringify(m.fio), m.fioAceso.transform);
    console.log('  diar:', JSON.stringify(m.diar), '| ajuda:', JSON.stringify(m.ajuda));
    const alturas = await page.evaluate(() => {
      const bar = document.querySelector('.smode-bar');
      const cap = document.querySelector('.smode-cap');
      return {
        conteudoReal: cap.getBoundingClientRect().height,
        scrollH: bar.scrollHeight,
        maxHeight: getComputedStyle(bar).maxHeight,
        alturaRenderizada: bar.getBoundingClientRect().height,
        cortou: bar.scrollHeight > bar.clientHeight + 0.5
      };
    });
    console.log('  ALTURA DA GAVETA:', JSON.stringify(alturas));
    // linhas: quantas y distintas os segmentos ocupam
    const linhas = [...new Set(m.segs.map(s => Math.round(s.y)))].length;
    console.log('  linhas ocupadas pelos 4 modos:', linhas, '(esperado 2) — "Livre" na mesma linha do chip de diarização?',
      Math.abs(m.segs[3].y - m.diar.y) < 5 ? 'SIM (bug)' : 'não');
    console.log('  alvos de toque: segmento h=' + m.segs[0].h + 'px | "?" desenho ' + m.ajuda.w + 'px, área ' + m.tapAjuda.w);
    await page.screenshot({ path: OUT + `/08-360-${tema}-aberta.png` });

    // troca de modo dentro da gaveta
    await page.click('.smode-btn[data-m="entrevista"]');
    await page.waitForTimeout(600);
    m = await med(page);
    console.log('  após tocar Entrevista: multi=' + m.capMulti, 'ind=' + m.indT, 'alinhamento=' + JSON.stringify(alinhado(m)), 'chip="' + m.chip.txt + '" diar-on=' + m.chip.diarOn);
    await page.screenshot({ path: OUT + `/09-360-${tema}-entrevista.png` });
    // fecha e confere o chip
    await page.click('#smodeChip');
    await page.waitForTimeout(500);
    m = await med(page);
    console.log('  gaveta fechada de novo — chip:', JSON.stringify(m.chip));
    await page.screenshot({ path: OUT + `/10-360-${tema}-fechada-entrevista.png` });
    await page.close();
  }

  console.log('\nerros de console/página:', erros.length ? JSON.stringify(erros.slice(0, 20), null, 1) : '(nenhum)');
  await browser.close();
})().catch(e => { console.error('FALHOU:', e); process.exit(1); });
