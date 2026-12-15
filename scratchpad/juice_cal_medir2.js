const path = require('path');
const pw = require('playwright-core');

const SEMENTE = () => {
  folders.length = 0;
  folders.push({ id: 'f_a', name: 'Trabalho', color: '#8b5cf6', parentId: null });
  const hj = new Date();
  const k = d => d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
  // MES LOTADO: 3 notas marcadas em TODOS os 31 dias do mes de hoje, mais o "aconteceu"
  for (let dia = 1; dia <= 31; dia++) {
    for (let j = 0; j < 3; j++) {
      const id = addCard('nota ' + dia + '-' + j, null, 0, 'texto', '', true, null, null, [], '', 'livre', false, 'f_a');
      const c = document.getElementById(id);
      const d = new Date(hj.getFullYear(), hj.getMonth(), dia);
      if (d.getMonth() !== hj.getMonth()) continue;
      c.dataset.quando = k(d);
      c.dataset.tc = String((dia + j) % 8);
    }
  }
  saveHistory(); renderFolders();
};

function lum(c) { const s = c.map(v => { v /= 255; return v <= .03928 ? v / 12.92 : Math.pow((v + .055) / 1.055, 2.4) }); return .2126 * s[0] + .7152 * s[1] + .0722 * s[2] }
function razao(a, b) { const l1 = lum(a), l2 = lum(b); return (Math.max(l1, l2) + .05) / (Math.min(l1, l2) + .05) }
function rgb(s) { const m = String(s).match(/[\d.]+/g); return m ? [+m[0], +m[1], +m[2], m.length > 3 ? +m[3] : 1] : [0, 0, 0, 1] }
function sobre(f, b) { const a = f.length > 3 ? f[3] : 1; return [0, 1, 2].map(i => f[i] * a + b[i] * (1 - a)) }

// desfaz o min-height/pastilha e volta ao desenho da fase 1, pra o A/B honesto
const DESFAZ = `
  .cal-dnum{min-height:0!important;display:block!important}
  .cal-cel.hoje .cal-dnum{padding-bottom:3px!important;padding-left:2px!important;font-weight:800!important}
  .cal-cel.hoje .cal-dnum span{width:auto!important;height:auto!important;background:none!important;
    display:inline!important;color:inherit!important;font-size:inherit!important;box-shadow:none!important}
`;

async function roda(nome, browserType, exePath, larg, alt, tema) {
  const rot = `${nome} · ${larg}x${alt} · ${tema}`;
  console.log(`\n================= ${rot} =================`);
  const browser = await browserType.launch({ executablePath: exePath });
  const ctx = await browser.newContext({ viewport: { width: larg, height: alt } });
  await ctx.addInitScript(t => {
    localStorage.setItem('vox_mic_granted', '1');
    localStorage.setItem('vox_onboarded', '1');
    localStorage.setItem('vox_intro_seen', '1');
    localStorage.setItem('vox_theme', t);
  }, tema);
  const page = await ctx.newPage();
  const erros = [];
  page.on('pageerror', e => erros.push('pageerror: ' + e.message));
  page.on('console', m => { if (m.type() === 'error') erros.push('console: ' + m.text()); });
  await page.goto('http://localhost:8010/index.html');
  await page.waitForTimeout(450);
  await page.evaluate(t => { document.documentElement.setAttribute('data-theme', t) }, tema);
  await page.evaluate(SEMENTE);
  await page.evaluate(() => abrirCalendario());
  await page.waitForTimeout(700);

  // ── A/B da capacidade de fitas ──
  const conta = () => {
    const cels = [..._calGradeEl.children];
    return {
      max: Math.max(...cels.map(c => c.querySelectorAll('.cal-fita').length)),
      total: cels.reduce((s, c) => s + c.querySelectorAll('.cal-fita').length, 0),
      mais: cels.filter(c => c.querySelector('.cal-mais')).length,
      recortadas: cels.filter(c => { const f = c.querySelector('.cal-fitas'); return f.scrollHeight - f.clientHeight > 1 }).length,
      hNum: +cels[0].querySelector('.cal-dnum').getBoundingClientRect().height.toFixed(2),
      hCel: +cels[0].getBoundingClientRect().height.toFixed(2)
    };
  };
  const depois = await page.evaluate(conta);
  const antes = await page.evaluate(({ css, fn }) => {
    const st = document.createElement('style'); st.id = '_ab'; st.textContent = css;
    document.head.appendChild(st);
    _calPintar();
    const r = eval('(' + fn + ')')();
    st.remove(); _calPintar();
    return r;
  }, { css: DESFAZ, fn: conta.toString() });
  console.log('[A/B fitas]  ANTES (traco):', JSON.stringify(antes));
  console.log('             DEPOIS(pastilha):', JSON.stringify(depois));
  console.log('             perdeu fita?', depois.total < antes.total ? 'SIM (' + (antes.total - depois.total) + ')' : 'nao',
    '| recortadas:', depois.recortadas);

  // ── contraste da pastilha no tema atual ──
  const c1 = await page.evaluate(() => {
    _calHoje();
    const cel = [..._calGradeEl.children].find(c => c.classList.contains('hoje'));
    if (!cel) return null;
    const sp = cel.querySelector('.cal-dnum span'), cs = getComputedStyle(sp);
    const r = sp.getBoundingClientRect();
    return { bg: cs.backgroundColor, cor: cs.color, celFundo: getComputedStyle(cel).backgroundColor, dim: [+r.width.toFixed(2), +r.height.toFixed(2)] };
  });
  if (c1) {
    console.log('[pastilha]   ', c1.dim.join('x'), '| numero dentro:', razao(rgb(c1.cor), rgb(c1.bg)).toFixed(2) + ':1',
      '| pastilha vs celula:', razao(rgb(c1.bg), rgb(c1.celFundo)).toFixed(2) + ':1');
  }

  // ── celula: sombra/borda no tema atual ──
  const c2 = await page.evaluate(() => {
    const cel = _calGradeEl.children[15];
    return { sombra: getComputedStyle(cel, '::after').boxShadow, fundoCel: getComputedStyle(cel).backgroundColor };
  });
  {
    const cor = c2.sombra.match(/rgba?\([^)]+\)/);
    const ins = /inset/.test(c2.sombra);
    if (cor) {
      const f = rgb(cor[0]); const b = rgb(c2.fundoCel);
      console.log('[hover cel]  ', ins ? 'borda interna' : 'sombra', cor[0],
        ins ? '| borda sobre a celula: ' + razao(sobre(f, b), b).toFixed(2) + ':1' : '');
    }
  }

  // ── mini-mes de hoje ──
  const c3 = await page.evaluate(async () => {
    const espera = ms => new Promise(r => setTimeout(r, ms));
    _calZoomFora(); await espera(380); _calZoomFora(); await espera(380);
    const mm = [...document.querySelectorAll('.cal-mm')].find(x => x.classList.contains('hoje'));
    const out = [...document.querySelectorAll('.cal-mm')].find(x => !x.classList.contains('hoje') && x.style.display !== 'none');
    if (!mm) return null;
    const cs = getComputedStyle(mm);
    const rm = mm.getBoundingClientRect(), ro = out.getBoundingClientRect();
    const gm = mm.querySelector('.cal-mm-g').getBoundingClientRect(), go = out.querySelector('.cal-mm-g').getBoundingClientRect();
    // a diferenca de 0,75px vem do peso 800 no cabecalho? testa tirando SO o peso
    const st = document.createElement('style');
    st.textContent = '.cal-mm.hoje .cal-mm-t{font-weight:700!important}';
    document.head.appendChild(st);
    const semPeso = mm.getBoundingClientRect().height;
    st.textContent = '.cal-mm.hoje{border-width:1px!important;padding:6px 7px 7px!important}';
    const semBorda = mm.getBoundingClientRect().height;
    st.remove();
    return {
      borda: cs.borderTopWidth + ' ' + cs.borderTopColor,
      hHoje: +rm.height.toFixed(2), hOutro: +ro.height.toFixed(2),
      hSemPeso800: +semPeso.toFixed(2), hSemBordaGrossa: +semBorda.toFixed(2),
      malhaIgual: gm.width === go.width && gm.height === go.height,
      fundoCard: getComputedStyle(mm).backgroundColor,
      fundoPalco: getComputedStyle(document.getElementById('calPalco')).backgroundColor
    };
  });
  if (c3) {
    const b = rgb(c3.borda.split(' ').slice(1).join(' '));
    console.log('[mini-mes]   borda', c3.borda, '| vs card:', razao(b, rgb(c3.fundoCard)).toFixed(2) + ':1',
      '| vs fundo:', razao(b, rgb(c3.fundoPalco)).toFixed(2) + ':1');
    console.log('             altura hoje', c3.hHoje, 'vs outro', c3.hOutro,
      '| tirando so o peso 800:', c3.hSemPeso800, '| tirando so a borda 2px:', c3.hSemBordaGrossa);
    console.log('             malha (a grade de dias) identica?', c3.malhaIgual);
  }

  // ── Esc, os quatro degraus, com o teclado DE VERDADE ──
  const c4 = await page.evaluate(async () => {
    const espera = ms => new Promise(r => setTimeout(r, ms));
    const ov = document.getElementById('calOverlay');
    const v = () => ov.classList.contains('on') ? ov.dataset.visao : 'FECHADO';
    if (!ov.classList.contains('on')) { abrirCalendario(); await espera(600) }
    _calZoomFora(); await espera(380); _calZoomFora(); await espera(380);
    return { partiuDe: v() };
  });
  const seq = [c4.partiuDe];
  for (let i = 0; i < 4; i++) {
    await page.keyboard.press('Escape');
    await page.waitForTimeout(430);
    seq.push(await page.evaluate(() => {
      const ov = document.getElementById('calOverlay');
      return ov.classList.contains('on') ? ov.dataset.visao : 'FECHADO';
    }));
  }
  console.log('[Esc x4]     ', seq.join('  ->  '));

  console.log('erros:', erros.length ? JSON.stringify(erros.slice(0, 8)) : '(nenhum)');
  await browser.close();
}

(async () => {
  const chr = path.join(process.env.USERPROFILE, 'AppData/Local/ms-playwright/chromium-1232/chrome-win64/chrome.exe');
  await roda('CHROMIUM', pw.chromium, chr, 1280, 800, 'light');
  await roda('CHROMIUM', pw.chromium, chr, 1280, 800, 'dark');
  await roda('CHROMIUM', pw.chromium, chr, 360, 740, 'light');
  await roda('CHROMIUM', pw.chromium, chr, 360, 740, 'dark');
})().catch(e => { console.error('FALHOU:', e); process.exit(1); });
