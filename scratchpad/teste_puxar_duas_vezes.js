const path = require('path');
const pw = require('playwright-core');

// O gesto: no topo da lista, puxar pra baixo mais de 80px e soltar. Antes
// criava card na primeira -- e era o mesmo movimento de continuar rolando, daí
// os cards acidentais. Agora precisa de DUAS puxadas dentro de 2,5s.
//
// No Chromium o toque e' despachado pelo CDP (Input.dispatchTouchEvent): e'
// entrada de verdade, nao evento fabricado em JS. No WebKit o Playwright nao
// expoe isso, entao la o toque e' construido com TouchEvent -- os tratadores
// moram no document e nao dependem de quem foi tocado, mas fica dito.
async function puxar(page, cdp, px, ms) {
  const x = 180, y0 = 120;
  const passos = 6;
  if (cdp) {
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x, y: y0 }] });
    for (let i = 1; i <= passos; i++) {
      await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x, y: y0 + (px * i / passos) }] });
      await page.waitForTimeout(ms / passos);
    }
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
  } else {
    await page.evaluate(async ({ x, y0, px, passos, ms }) => {
      const alvo = document.elementFromPoint(x, y0) || document.body;
      // O WebKit deste Playwright nao constroi Touch nem aceita
      // initTouchEvent. Aqui os tratadores sao chamados direto, com um evento
      // do formato que eles leem. Isso NAO prova o encanamento de toque do
      // motor -- prova a maquina de estados das duas puxadas, que e o que
      // mudou. O encanamento de toque nao foi tocado.
      const manda = (tipo, yy) => {
        const ev = { touches: tipo === 'touchend' ? [] : [{ clientY: yy, clientX: x }] };
        if (tipo === 'touchstart') _ptcTouchStart(ev);
        else if (tipo === 'touchmove') _ptcTouchMove(ev);
        else _ptcTouchEnd(ev);
      };
      manda('touchstart', y0);
      for (let i = 1; i <= passos; i++) { manda('touchmove', y0 + (px * i / passos)); await new Promise(r => setTimeout(r, ms / passos)); }
      manda('touchend', y0 + px);
    }, { x, y0, px, passos, ms });
  }
  await page.waitForTimeout(220);
}

const estado = () => {
  const el = document.getElementById('ptcIndicator');
  return {
    cards: document.querySelectorAll('#cardsList .card:not(.proc-card)').length,
    aviso: el && el.style.display !== 'none' ? el.textContent.trim() : null,
    armado: el ? el.classList.contains('armed') : null
  };
};

async function roda(nome, tipo, exe, lang) {
  console.log('\n========== ' + nome + ' · ' + lang + ' ==========');
  const b = await tipo.launch({ executablePath: exe });
  const c = await b.newContext({ viewport: { width: 390, height: 780 }, hasTouch: true, isMobile: tipo === pw.chromium });
  await c.addInitScript((l) => {
    localStorage.setItem('vox_mic_granted', '1'); localStorage.setItem('vox_onboarded', '1');
    localStorage.setItem('vox_intro_seen', '1'); localStorage.setItem('vox_lang', l);
  }, lang);
  const page = await c.newPage();
  const erros = [];
  page.on('pageerror', e => erros.push('pageerror: ' + e.message));
  page.on('console', m => { if (m.type() === 'error') erros.push('console: ' + m.text().slice(0, 120)); });
  await page.goto('http://localhost:8010/index.html');
  await page.waitForTimeout(1500);
  const cdp = tipo === pw.chromium ? await c.newCDPSession(page) : null;
  console.log('  toque:', cdp ? 'CDP (entrada de verdade)' : 'tratadores chamados direto (ver comentario no topo)');

  await page.evaluate(() => window.scrollTo(0, 0));
  const base = await page.evaluate(estado);
  console.log('  cards no comeco:', base.cards);

  console.log('\n1) UMA puxada de 120px: NAO pode criar card');
  await puxar(page, cdp, 120, 360);
  let r = await page.evaluate(estado);
  console.log('   ', JSON.stringify(r), r.cards === base.cards ? '<< nao criou (certo)' : '<< CRIOU (ERRADO)');

  console.log('\n2) segunda puxada logo em seguida: agora cria');
  await puxar(page, cdp, 120, 360);
  r = await page.evaluate(estado);
  console.log('   ', JSON.stringify(r), r.cards === base.cards + 1 ? '<< criou 1 (certo)' : '<< ERRADO');

  console.log('\n3) puxada curta (40px, abaixo do limiar): nao arma nem conta');
  const antes3 = (await page.evaluate(estado)).cards;
  await puxar(page, cdp, 40, 260);
  await puxar(page, cdp, 40, 260);
  r = await page.evaluate(estado);
  console.log('   ', JSON.stringify(r), r.cards === antes3 ? '<< nao criou (certo)' : '<< CRIOU (ERRADO)');

  console.log('\n4) duas puxadas separadas por 3s (fora da janela de 2,5s): nao cria');
  const antes4 = (await page.evaluate(estado)).cards;
  await puxar(page, cdp, 120, 360);
  await page.waitForTimeout(3000);
  await puxar(page, cdp, 120, 360);
  r = await page.evaluate(estado);
  console.log('   ', JSON.stringify(r), r.cards === antes4 ? '<< nao criou (certo)' : '<< CRIOU (ERRADO)');

  console.log('\n5) e a terceira, seguida, fecha o par e cria');
  await puxar(page, cdp, 120, 360);
  r = await page.evaluate(estado);
  console.log('   ', JSON.stringify(r), r.cards === antes4 + 1 ? '<< criou 1 (certo)' : '<< ERRADO');

  console.log('\n  erros:', erros.length ? JSON.stringify(erros.slice(0, 4)) : '(nenhum)');
  await b.close();
  return erros.length;
}

(async () => {
  const ch = path.join(process.env.USERPROFILE, 'AppData/Local/ms-playwright/chromium-1232/chrome-win64/chrome.exe');
  const wk = path.join(process.env.USERPROFILE, 'AppData/Local/ms-playwright/webkit-2336/Playwright.exe');
  let e = 0;
  e += await roda('CHROMIUM', pw.chromium, ch, 'pt');
  e += await roda('WEBKIT', pw.webkit, wk, 'en');
  console.log('\n>>> erros:', e);
})().catch(e => { console.error('FALHOU:', e); process.exit(1); });
