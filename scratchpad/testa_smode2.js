const path = require('path');
const fs = require('fs');
const pw = require('playwright-core');
const OUT = 'C:/Users/xrafa/Programas/Meutranscritor/scratchpad/smode-shots';
if (!fs.existsSync(OUT)) fs.mkdirSync(OUT, { recursive: true });

function lum(c) { const k = c.map(v => { v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); }); return 0.2126 * k[0] + 0.7152 * k[1] + 0.0722 * k[2]; }
function parse(s) { const m = String(s).match(/[\d.]+/g) || [0, 0, 0]; const a = m.slice(0, 3).map(Number); a.push(m.length > 3 ? Number(m[3]) : 1); return a; }
// Compõe uma cor semitransparente sobre o que está atrás — sem isto o número
// mente: rgba(118,118,128,.12) medido "como se fosse opaco" dá 2,03:1 quando o
// que a pessoa vê de verdade é quase branco.
function sobre(frente, fundo) { const f = parse(frente), b = parse(fundo); const a = f[3]; return [0, 1, 2].map(i => f[i] * a + b[i] * (1 - a)); }
function ratio(fg, bg, fundoDoFundo) {
  let B = parse(bg); if (B[3] < 1 && fundoDoFundo) B = sobre(bg, fundoDoFundo); else B = B.slice(0, 3);
  let F = parse(fg); F = F[3] < 1 ? sobre(fg, B.concat(1)) : F.slice(0, 3);
  const L1 = lum(F), L2 = lum(B); const hi = Math.max(L1, L2), lo = Math.min(L1, L2);
  return ((hi + 0.05) / (lo + 0.05)).toFixed(2);
}

(async () => {
  const exe = path.join(process.env.USERPROFILE, 'AppData/Local/ms-playwright/chromium-1232/chrome-win64/chrome.exe');
  const browser = await pw.chromium.launch({ executablePath: exe });
  const erros = [];
  async function abre(url, w, h, tema, reduz) {
    const ctx = await browser.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 2, reducedMotion: reduz ? 'reduce' : 'no-preference' });
    await ctx.addInitScript(t => {
      ['vox_mic_granted', 'vox_onboarded', 'vox_intro_seen', 'vox_welcomed'].forEach(k => localStorage.setItem(k, '1'));
      localStorage.setItem('vox_theme', t); localStorage.setItem('vox_lang', 'pt');
    }, tema);
    const p = await ctx.newPage();
    p.on('pageerror', e => erros.push('pageerror: ' + e.message));
    p.on('console', m => { if (m.type() === 'error') erros.push('console: ' + m.text()); });
    await p.goto(url); await p.waitForTimeout(700); return p;
  }

  // ── ANTES vs DEPOIS: altura da barra e alvo de toque ──
  console.log('══════════ ANTES (HEAD) vs DEPOIS ══════════');
  for (const [nome, url] of [['ANTES ', 'http://localhost:8010/scratchpad/_antes_smode.html'], ['DEPOIS', 'http://localhost:8010/index.html']]) {
    const p = await abre(url, 1280, 900, 'light');
    const r = await p.evaluate(() => {
      const g = s => document.querySelector(s);
      const h = el => el ? +el.getBoundingClientRect().height.toFixed(1) : null;
      const seg = g('.smode-btn'), aj = g('.diar-help-btn');
      const pseudo = (el, ps) => { const c = getComputedStyle(el, ps); return { h: c.height, w: c.width, top: c.top, inset: c.inset } };
      return {
        ibar: h(g('.ibar-inner')), bar: h(g('.smode-bar')),
        segDesenho: h(seg), segAlvo: pseudo(seg, '::after'),
        ajDesenho: h(aj), ajAlvo: pseudo(aj, '::after'),
        chipDiar: h(g('#diarStatus')),
        corInativo: getComputedStyle(seg).color,
        corAtivo: getComputedStyle(g('.smode-btn.active')).color,
        corAtivoBorda: getComputedStyle(g('.smode-btn.active')).borderColor,
        corAjuda: getComputedStyle(aj).color,
        fundoTrilho: getComputedStyle(g('.smode-rail') || g('.smode-bar')).backgroundColor,
        fundoCard: getComputedStyle(document.documentElement).getPropertyValue('--bg-card').trim()
      };
    });
    console.log(`\n${nome}: .ibar-inner=${r.ibar}px  .smode-bar=${r.bar}px`);
    console.log(`  modo: desenho ${r.segDesenho}px | alvo de toque ::after = ${r.segAlvo.h} (largura ${r.segAlvo.w})`);
    console.log(`  "?"  : desenho ${r.ajDesenho}px | alvo ::after inset=${r.ajAlvo.inset || r.ajAlvo.top} -> ${r.ajDesenho !== null && r.ajAlvo.h !== 'auto' ? r.ajAlvo.h : 'sem ::after'}`);
    console.log(`  cor do rótulo INATIVO ${r.corInativo} sobre o trilho ${r.fundoTrilho} (card ${r.fundoCard}) = ${ratio(r.corInativo, r.fundoTrilho, r.fundoCard)}:1`);
    console.log(`  cor do modo ATIVO ${r.corAtivo} / borda ${r.corAtivoBorda} = ${ratio(r.corAtivo, r.fundoCard)}:1 sobre o card`);
    console.log(`  cor do "?" ${r.corAjuda} sobre o card = ${ratio(r.corAjuda, r.fundoCard)}:1`);
    await p.close();
  }

  // ── contrastes compostos, claro e escuro, estado por estado ──
  console.log('\n══════════ CONTRASTE COMPOSTO (o que o olho vê) ══════════');
  for (const tema of ['light', 'dark']) {
    const p = await abre('http://localhost:8010/index.html', 1280, 900, tema);
    await p.evaluate(() => { cfg.apiKeyAssembly = 'x'; setMode('reuniao'); });
    await p.waitForTimeout(600);
    const r = await p.evaluate(() => {
      const g = s => document.querySelector(s), cs = (s, ps) => getComputedStyle(g(s), ps || null);
      const segs = [...document.querySelectorAll('.smode-btn')];
      return {
        card: cs('.smode-cap').backgroundColor,
        trilho: cs('.smode-rail').backgroundColor,
        ind: cs('.smode-ind').backgroundColor,
        inativo: getComputedStyle(segs[0]).color,
        ativo: getComputedStyle(segs.find(s => s.classList.contains('active'))).color,
        diarCor: cs('#diarStatus').color,
        diarBg: cs('#diarStatus').backgroundColor,
        ajuda: cs('.diar-help-btn').color,
        fio: cs('.smode-fio b').backgroundColor,
        fioApagado: cs('.smode-fio').backgroundColor,
        divisor: cs('.smode-btn', '::before').backgroundColor,
        divisorOp: [...segs].map(s => getComputedStyle(s, '::before').opacity),
        swOn: cs('.diar-sw').backgroundColor,
        segAlvo: getComputedStyle(segs[0], '::after').height,
        ajAlvo: (() => { const c = getComputedStyle(g('.diar-help-btn'), '::after'); return `${c.width} x ${c.height} (inset ${c.top})` })(),
        pontoChip: cs('.smode-chip-dot').backgroundColor
      };
    });
    console.log(`\n── ${tema.toUpperCase()} ── card ${r.card} | trilho ${r.trilho} | indicador ${r.ind}`);
    console.log('  rótulo INATIVO sobre o trilho    :', ratio(r.inativo, r.trilho, r.card), ':1   (precisa 4,5)');
    console.log('  rótulo ATIVO sobre o indicador   :', ratio(r.ativo, r.ind), ':1');
    console.log('  diarização (roxo) sobre o realce :', ratio(r.diarCor, r.diarBg, r.card), ':1   (precisa 4,5)');
    console.log('  "?" sobre o card                 :', ratio(r.ajuda, r.card), ':1');
    console.log('  fio ACESO sobre o card           :', ratio(r.fio, r.card), ':1   (elemento gráfico, precisa 3,0)');
    console.log('  fio APAGADO sobre o card         :', ratio(r.fioApagado, r.card), ':1');
    console.log('  divisor entre segmentos          :', ratio(r.divisor, r.trilho, r.card), ':1  opacidades:', r.divisorOp.join(','));
    console.log('  ponto roxo do chip sobre o accent-glow do chip:', r.pontoChip);
    console.log('  ALVO DE TOQUE: segmento ::after =', r.segAlvo, '| "?" ::after =', r.ajAlvo);
    await p.close();
  }

  // ── fio na gaveta com modo multi + reduced motion ──
  console.log('\n══════════ 360px: fio vertical aceso + reduced-motion ══════════');
  for (const reduz of [false, true]) {
    const p = await abre('http://localhost:8010/index.html', 360, 780, 'light', reduz);
    await p.evaluate(() => { cfg.apiKeyAssembly = 'x'; updateDiarStatus(); });
    await p.click('#smodeChip'); await p.waitForTimeout(600);
    await p.click('.smode-btn[data-m="consulta"]'); await p.waitForTimeout(900);
    const r = await p.evaluate(() => {
      const g = s => document.querySelector(s), cs = s => getComputedStyle(g(s));
      return {
        multi: g('.smode-cap').dataset.multi,
        fioTransform: cs('.smode-fio b').transform, fioOp: cs('.smode-fio b').opacity,
        fioRect: g('.smode-fio b').getBoundingClientRect().height.toFixed(1),
        indT: g('.smode-ind').style.transform,
        anim: cs('.smode-btn').animationName,
        transIndicador: cs('.smode-ind').transitionDuration,
        segTransform: cs('.smode-btn').transform,
        diarOn: g('#diarStatus').classList.contains('on'),
        swKnob: cs('.diar-sw i').transform
      };
    });
    console.log(`  reduced-motion=${reduz}:`, JSON.stringify(r));
    await p.screenshot({ path: OUT + `/11-360-consulta-${reduz ? 'reduzido' : 'normal'}.png` });
    await p.close();
  }

  // ── inglês: rótulos mais longos não podem estourar o trilho ──
  console.log('\n══════════ EN (rótulos mais longos) ══════════');
  {
    const ctx = await browser.newContext({ viewport: { width: 360, height: 780 }, deviceScaleFactor: 2 });
    await ctx.addInitScript(() => { ['vox_mic_granted', 'vox_onboarded', 'vox_intro_seen', 'vox_welcomed'].forEach(k => localStorage.setItem(k, '1')); localStorage.setItem('vox_lang', 'en'); localStorage.setItem('vox_theme', 'light'); });
    const p = await ctx.newPage();
    p.on('pageerror', e => erros.push('EN pageerror: ' + e.message));
    await p.goto('http://localhost:8010/index.html'); await p.waitForTimeout(800);
    await p.click('#smodeChip'); await p.waitForTimeout(600);
    const r = await p.evaluate(() => {
      const g = s => document.querySelector(s);
      const bar = g('.smode-bar');
      return {
        rotulos: [...document.querySelectorAll('.smode-btn span:not(.svgi)')].map(s => s.textContent),
        chip: g('.smode-chip-txt').textContent,
        capH: +g('.smode-cap').getBoundingClientRect().height.toFixed(1),
        cortou: bar.scrollHeight > bar.clientHeight + 0.5,
        estourouX: [...document.querySelectorAll('.smode-btn')].some(b => b.scrollWidth > b.clientWidth + 0.5)
      };
    });
    console.log('  rótulos:', r.rotulos.join(' / '), '| chip:', r.chip);
    console.log('  altura da cápsula:', r.capH + 'px', '| gaveta cortou?', r.cortou, '| rótulo estourou?', r.estourouX);
    await p.screenshot({ path: OUT + '/12-360-en-aberta.png' });
    await p.close();
  }

  console.log('\nerros:', erros.length ? JSON.stringify(erros.slice(0, 10)) : '(nenhum)');
  await browser.close();
})().catch(e => { console.error('FALHOU:', e); process.exit(1); });
