const path = require('path');
const pw = require('playwright-core');
const OUT = 'C:/Users/xrafa/Programas/Meutranscritor/scratchpad/smode-shots';
let falhas = 0;
const ok = (nome, cond, detalhe) => { console.log(`  ${cond ? 'OK  ' : 'FALHA'}  ${nome}${detalhe !== undefined ? '  → ' + detalhe : ''}`); if (!cond) falhas++; };

(async () => {
  const exe = path.join(process.env.USERPROFILE, 'AppData/Local/ms-playwright/chromium-1232/chrome-win64/chrome.exe');
  const browser = await pw.chromium.launch({ executablePath: exe });
  const erros = [];
  async function abre(w, h, tema, lang) {
    const ctx = await browser.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 2 });
    await ctx.addInitScript(a => {
      ['vox_mic_granted', 'vox_onboarded', 'vox_intro_seen', 'vox_welcomed'].forEach(k => localStorage.setItem(k, '1'));
      localStorage.setItem('vox_theme', a[0]); localStorage.setItem('vox_lang', a[1]);
    }, [tema, lang || 'pt']);
    const p = await ctx.newPage();
    p.on('pageerror', e => erros.push('pageerror: ' + e.message));
    p.on('console', m => { if (m.type() === 'error' && !/404|ServiceWorker/.test(m.text())) erros.push('console: ' + m.text()); });
    await p.goto('http://localhost:8010/index.html'); await p.waitForTimeout(700); return p;
  }

  for (const tema of ['light', 'dark']) {
    console.log(`\n████ DESKTOP 1280px · ${tema} ████`);
    const p = await abre(1280, 900, tema);
    console.log(' 4 modos: fio acende em Consulta/Reunião/Entrevista e recolhe em Livre');
    for (const [modo, esperado] of [['consulta', 1], ['reuniao', 1], ['entrevista', 1], ['livre', 0]]) {
      await p.click(`.smode-btn[data-m="${modo}"]`); await p.waitForTimeout(520);
      const r = await p.evaluate(() => {
        const g = s => document.querySelector(s), cs = s => getComputedStyle(g(s));
        const ativo = g('.smode-btn.active');
        const ind = g('.smode-ind').getBoundingClientRect(), at = ativo.getBoundingClientRect();
        return {
          multi: g('.smode-cap').dataset.multi, fioOp: cs('.smode-fio b').opacity,
          fioLargura: +g('.smode-fio b').getBoundingClientRect().width.toFixed(1),
          modoAtivo: ativo.dataset.m, sessionMode,
          desalinho: +(Math.abs(ind.x - at.x) + Math.abs(ind.width - at.width)).toFixed(1),
          roxoNoAtivo: cs('.smode-btn.active').color
        };
      });
      ok(`${modo}: multi=${esperado}`, r.multi === String(esperado) && r.modoAtivo === modo && r.sessionMode === modo,
        `fio opacidade ${r.fioOp} largura ${r.fioLargura}px, indicador desalinhado em ${r.desalinho}px`);
      if (modo === 'livre') ok('  Livre NÃO usa a cor da diarização', !/124, 58, 237|167, 139, 250/.test(r.roxoNoAtivo), r.roxoNoAtivo);
    }

    console.log(' diarização manual (com chave)');
    await p.evaluate(() => { cfg.apiKeyAssembly = 'x'; updateDiarStatus(); });
    await p.click('#diarStatus'); await p.waitForTimeout(450);
    let d = await p.evaluate(() => ({ on: document.getElementById('diarStatus').classList.contains('on'), knob: getComputedStyle(document.querySelector('.diar-sw i')).transform, aria: document.getElementById('diarStatus').getAttribute('aria-pressed'), lbl: document.getElementById('diarChipLbl').textContent }));
    ok('liga', d.on && /15/.test(d.knob) && d.aria === 'true', `rótulo "${d.lbl}", botão em ${d.knob}`);
    await p.click('#diarStatus'); await p.waitForTimeout(450);
    d = await p.evaluate(() => ({ on: document.getElementById('diarStatus').classList.contains('on'), knob: getComputedStyle(document.querySelector('.diar-sw i')).transform, aria: document.getElementById('diarStatus').getAttribute('aria-pressed'), lbl: document.getElementById('diarChipLbl').textContent }));
    ok('desliga', !d.on && d.knob === 'none' && d.aria === 'false', `rótulo "${d.lbl}"`);

    console.log(' transcritor local (.incompat)');
    const inc = await p.evaluate(() => {
      cfg.provider = 'local'; cfg.diarEnabled = true; updateDiarStatus();
      const st = document.getElementById('diarStatus');
      return { incompat: st.classList.contains('incompat'), on: st.classList.contains('on'), op: getComputedStyle(st).opacity, sw: getComputedStyle(document.querySelector('.diar-sw')).borderStyle, titulo: st.title, chip: document.getElementById('smodeChip').classList.contains('diar-on') };
    });
    ok('.incompat apagadinho e sem "on"', inc.incompat && !inc.on && inc.op === '0.45' && inc.sw === 'dashed', `opacidade ${inc.op}, borda ${inc.sw}, chip do celular aceso? ${inc.chip}`);
    await p.evaluate(() => { cfg.provider = 'groqwhisper'; cfg.diarEnabled = false; updateDiarStatus(); });

    console.log(' .rec-on e .ibar-sobre-mapa');
    const est = await p.evaluate(() => {
      const ibar = document.querySelector('.ibar'), bar = document.querySelector('.smode-bar');
      ibar.classList.add('rec-on'); const rec = getComputedStyle(bar).display; ibar.classList.remove('rec-on');
      document.body.classList.add('ibar-sobre-mapa');
      const mapa = getComputedStyle(bar).display, larg = +document.querySelector('.ibar-inner').getBoundingClientRect().width.toFixed(0);
      document.body.classList.remove('ibar-sobre-mapa');
      const volta = getComputedStyle(bar).display;
      return { rec, mapa, larg, volta };
    });
    ok('.rec-on esconde a barra', est.rec === 'none');
    ok('.ibar-sobre-mapa esconde e encolhe', est.mapa === 'none' && est.larg < 250, `.ibar-inner ficou com ${est.larg}px`);
    ok('volta a aparecer depois', est.volta === 'flex');
    await p.close();
  }

  console.log('\n████ 360px · gaveta ████');
  for (const tema of ['light', 'dark']) {
    const p = await abre(360, 780, tema);
    const fechada = await p.evaluate(() => ({ txt: document.querySelector('.smode-chip-txt').textContent, cortou: (() => { const t = document.querySelector('.smode-chip-txt'); return t.scrollWidth > t.clientWidth + .5 })(), dot: document.getElementById('smodeChip').classList.contains('diar-on'), barra: getComputedStyle(document.querySelector('.smode-bar')).maxHeight }));
    ok(`[${tema}] chip fechado mostra o modo real (não "Menu")`, fechada.txt === 'Livre' && !fechada.cortou, `"${fechada.txt}"`);
    await p.evaluate(() => { cfg.apiKeyAssembly = 'x'; updateDiarStatus(); });
    await p.click('#smodeChip'); await p.waitForTimeout(600);
    await p.click('.smode-btn[data-m="entrevista"]'); await p.waitForTimeout(700);
    const aberta = await p.evaluate(() => {
      const g = s => document.querySelector(s);
      const bar = g('.smode-bar'), cap = g('.smode-cap');
      const segs = [...document.querySelectorAll('.smode-btn')].map(s => { const r = s.getBoundingClientRect(); return { m: s.dataset.m, y: Math.round(r.y), h: Math.round(r.height) } });
      const diarY = Math.round(g('#diarStatus').getBoundingClientRect().y);
      const ind = g('.smode-ind').getBoundingClientRect(), at = g('.smode-btn.active').getBoundingClientRect();
      return {
        linhasDosModos: [...new Set(segs.map(s => s.y))].length,
        livreJuntoDaDiar: Math.abs(segs[3].y - diarY) < 5,
        alturaMinima: Math.min(...segs.map(s => s.h)),
        capH: Math.round(cap.getBoundingClientRect().height), maxH: getComputedStyle(bar).maxHeight,
        cortou: bar.scrollHeight > bar.clientHeight + .5,
        desalinho: +(Math.abs(ind.x - at.x) + Math.abs(ind.y - at.y)).toFixed(1),
        fio: getComputedStyle(g('.smode-fio b')).transform,
        chip: g('.smode-chip-txt').textContent, dot: g('#smodeChip').classList.contains('diar-on'),
        ajudaAlvo: getComputedStyle(g('.diar-help-btn'), '::after').width
      };
    });
    ok(`[${tema}] os 4 modos em 2 linhas, "Livre" longe do chip de diarização`, aberta.linhasDosModos === 2 && !aberta.livreJuntoDaDiar);
    ok(`[${tema}] alvo de toque ≥ 44px`, aberta.alturaMinima >= 44 && parseFloat(aberta.ajudaAlvo) >= 44, `modo ${aberta.alturaMinima}px, "?" ${aberta.ajudaAlvo}`);
    ok(`[${tema}] a gaveta não corta`, !aberta.cortou, `conteúdo ${aberta.capH}px, teto ${aberta.maxH}`);
    ok(`[${tema}] indicador em cima do modo ativo`, aberta.desalinho < 1, `${aberta.desalinho}px de desalinho`);
    ok(`[${tema}] fio vertical aceso`, /matrix\(1, 0, 0, 1/.test(aberta.fio), aberta.fio);
    ok(`[${tema}] chip diz o modo + ponto da diarização`, aberta.chip === 'Entrevista' && aberta.dot);
    await p.close();
  }

  console.log('\n████ 360px · inglês ████');
  {
    const p = await abre(360, 780, 'light', 'en');
    await p.click('#smodeChip'); await p.waitForTimeout(600);
    const r = await p.evaluate(() => ({
      rot: [...document.querySelectorAll('.smode-btn span:not(.svgi)')].map(s => s.textContent),
      estourou: [...document.querySelectorAll('.smode-btn span:not(.svgi)')].some(s => s.scrollWidth > s.clientWidth + .5),
      cortou: (() => { const b = document.querySelector('.smode-bar'); return b.scrollHeight > b.clientHeight + .5 })(),
      aria: document.getElementById('smodeRail').getAttribute('aria-label')
    }));
    ok('rótulos EN não estouram o trilho', !r.estourou && !r.cortou, r.rot.join(' / '));
    ok('aria-label traduzido', r.aria === 'Session type', r.aria);
    await p.close();
  }

  console.log('\nerros de página:', erros.length ? JSON.stringify(erros.slice(0, 8)) : '(nenhum)');
  console.log(falhas ? `\n>>> ${falhas} FALHA(S)` : '\n>>> tudo passou');
  await browser.close();
  process.exit(falhas ? 1 : 0);
})().catch(e => { console.error('FALHOU:', e); process.exit(1); });
