// Regressão da etiqueta de cor do card (14/09/2026).
// Existe por causa de um defeito que chegou ao Rafa: tocar no CENTRO EXATO do
// desenho da bolinha de cor, no celular, trocava a cor E mandava o card pra
// lixeira. Duas causas somadas — o `:active` da .ch-left encolhia a linha
// inteira e trazia o ✕ pra debaixo do dedo, e o alvo de 44px do ✕ já invadia
// 41% do desenho da bolinha mesmo parado.
// O que este teste protege: os dois alvos nunca podem se sobrepor, e nenhum
// pixel do desenho da bolinha pode excluir card.
const path = require('path');
const pw = require('playwright-core');

const ok = [], ruim = [];
function conf(nome, valor, esperado) {
  const bate = JSON.stringify(valor) === JSON.stringify(esperado);
  (bate ? ok : ruim).push(nome + (bate ? '' : '  -> ' + JSON.stringify(valor) + ' (esperava ' + JSON.stringify(esperado) + ')'));
}

async function numaTela(b, nome, viewport, toque) {
  const c = await b.newContext({ viewport, hasTouch: toque, isMobile: toque && viewport.width < 700 });
  await c.addInitScript(() => {
    localStorage.setItem('vox_onboarded', '1'); localStorage.setItem('vox_intro_seen', '1');
    localStorage.setItem('vox_mic_granted', '1');
  });
  const page = await c.newPage();
  const erros = [];
  page.on('pageerror', e => erros.push('pageerror: ' + e.message));
  page.on('console', m => { if (m.type() === 'error') erros.push('console: ' + m.text().slice(0, 140)); });
  await page.goto('http://localhost:8010/index.html', { waitUntil: 'domcontentloaded' });
  await page.waitForTimeout(1500);

  const id = await page.evaluate(() => {
    const i = addCard('nota pra medir a ponta da linha', null, 0, 'texto', '', true, null, null, [], '', 'livre', false, '');
    saveHistory(); return i;
  });
  await page.waitForTimeout(400);

  // ── 1) os dois alvos não podem se sobrepor ──
  const alvos = await page.evaluate(id => {
    const card = document.getElementById(id);
    const dot = card.querySelector('.cdot-btn'), del = card.querySelector('.ch-del-btn');
    const rd = dot.getBoundingClientRect(), rx = del.getBoundingClientRect();
    const cy = Math.round(rd.top + rd.height / 2);
    const quem = x => {
      const el = document.elementFromPoint(x, cy);
      return !el ? '-' : (el.closest('.ch-del-btn') ? 'DEL' : (el.closest('.cdot-btn') ? 'cor' : 'outro'));
    };
    let sobrepoe = 0, corNoDesenho = 0;
    // todo pixel DENTRO do desenho da bolinha tem que responder "cor"
    for (let x = Math.ceil(rd.left); x < Math.floor(rd.right); x++) {
      if (quem(x) === 'cor') corNoDesenho++; else sobrepoe++;
    }
    let largCor = 0, largDel = 0;
    for (let x = Math.round(rd.left) - 40; x <= Math.round(rx.right) + 25; x++) {
      const q = quem(x); if (q === 'cor') largCor++; if (q === 'DEL') largDel++;
    }
    return {
      pixeisDoDesenhoQueNaoSaoCor: sobrepoe, pixeisDoDesenhoOk: corNoDesenho,
      largCor, largDel, vao: Math.round(rx.left - rd.right)
    };
  }, id);
  conf(nome + ' · nenhum pixel do desenho da bolinha aciona o ✕', alvos.pixeisDoDesenhoQueNaoSaoCor, 0);
  // 44px é promessa pra DEDO (pointer:coarse). No mouse a mira é precisa e a
  // bolinha vale pelo desenho, como sempre valeu — o que não pode, em lugar
  // nenhum, é o alvo do ✕ invadir o desenho dela (a asserção acima).
  conf(nome + ' · o alvo da bolinha', alvos.largCor >= (toque ? 40 : 13), true);
  conf(nome + ' · o alvo do ✕ tem pelo menos 32px', alvos.largDel >= 32, true);

  if (toque) {
    // ── 2) tocar em QUALQUER pixel do desenho nunca exclui ──
    const pontos = await page.evaluate(id => {
      const r = document.getElementById(id).querySelector('.cdot-btn').getBoundingClientRect();
      const ys = r.top + r.height / 2, out = [];
      for (let x = Math.ceil(r.left); x < Math.floor(r.right); x++) out.push({ x: x + .5, y: ys });
      return out;
    }, id);
    await page.evaluate(() => { window.__vistos = []; const o = window.askDel; window.askDel = (...a) => { window.__vistos.push('askDel'); }; });
    let sumiu = 0;
    for (const p of pontos) {
      await page.touchscreen.tap(p.x, p.y);
      await page.waitForTimeout(70);
      if (!(await page.evaluate(id => !!document.getElementById(id), id))) { sumiu++; break; }
    }
    const chamouDel = await page.evaluate(() => window.__vistos.length);
    conf(nome + ' · tocar em cada pixel do desenho (' + pontos.length + ') nunca some com o card', sumiu, 0);
    conf(nome + ' · e nunca chama o excluir', chamouDel, 0);

    // ── 3) toques rápidos ciclam a cor de verdade ──
    const ciclo = await page.evaluate(id => { const c = document.getElementById(id); delete c.dataset.tc; return true }, id);
    const centro = await page.evaluate(id => {
      const r = document.getElementById(id).querySelector('.cdot-btn').getBoundingClientRect();
      return { x: r.left + r.width / 2, y: r.top + r.height / 2 };
    }, id);
    for (let i = 0; i < 3; i++) { await page.touchscreen.tap(centro.x, centro.y); await page.waitForTimeout(90); }
    await page.waitForTimeout(300);
    const dep = await page.evaluate(id => {
      const c = document.getElementById(id);
      return { existe: !!c, cor: c ? c.dataset.tc : null };
    }, id);
    conf(nome + ' · 3 toques rápidos ciclam até a 3ª cor', dep.cor, '2');
    conf(nome + ' · e o card continua lá', dep.existe, true);

    // ── 4) nada se move com o dedo apertado (era o "puxar pro lado") ──
    const parado = await page.evaluate(async id => {
      const card = document.getElementById(id);
      const dot = card.querySelector('.cdot-btn'), del = card.querySelector('.ch-del-btn');
      const antes = [Math.round(dot.getBoundingClientRect().left), Math.round(del.getBoundingClientRect().left)];
      const r = dot.getBoundingClientRect();
      dot.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, clientX: r.left + r.width / 2, clientY: r.top + r.height / 2 }));
      await new Promise(r2 => setTimeout(r2, 120));
      const dur = [Math.round(dot.getBoundingClientRect().left), Math.round(del.getBoundingClientRect().left)];
      const tf = getComputedStyle(card.querySelector('.ch-left')).transform;
      dot.dispatchEvent(new PointerEvent('pointerup', { bubbles: true }));
      return { antes, dur, chLeftTransform: tf };
    }, id);
    conf(nome + ' · a bolinha não anda com o dedo apertado', parado.dur[0], parado.antes[0]);
    conf(nome + ' · o ✕ não anda com o dedo apertado', parado.dur[1], parado.antes[1]);
    conf(nome + ' · a linha inteira não é mais escalada', parado.chLeftTransform, 'none');

    // ── 5) o ✕ continua excluindo (não quebrei a função pra consertar o alvo) ──
    const doDel = await page.evaluate(async id => {
      const del = document.getElementById(id).querySelector('.ch-del-btn');
      const r = del.getBoundingClientRect();
      window.__pediu = false; const orig = window.askDel;
      window.askDel = () => { window.__pediu = true };
      document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2).closest('.ch-del-btn').click();
      await new Promise(r2 => setTimeout(r2, 150));
      window.askDel = orig;
      return window.__pediu;
    }, id);
    conf(nome + ' · o ✕ continua excluindo', doDel, true);
  }

  await c.close();
  return erros;
}

async function roda(motor, tipo, exe) {
  console.log('\n========== ' + motor + ' ==========');
  const b = await tipo.launch({ executablePath: exe });
  let erros = [];
  erros = erros.concat(await numaTela(b, 'celular 390', { width: 390, height: 844 }, true));
  erros = erros.concat(await numaTela(b, 'tablet 810', { width: 810, height: 1080 }, true));
  erros = erros.concat(await numaTela(b, 'desktop 1280', { width: 1280, height: 900 }, false));
  await b.close();
  console.log('  ok:', ok.length, '| falhas:', ruim.length);
  ruim.forEach(x => console.log('   X ' + x));
  console.log('  erros de console:', erros.length ? JSON.stringify(erros.slice(0, 5)) : '(nenhum)');
  const n = ruim.length + erros.length;
  ok.length = 0; ruim.length = 0;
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
