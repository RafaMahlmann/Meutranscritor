const path = require('path');
const pw = require('playwright-core');

// O defeito que o Rafa achou: gravando, a barra sobe pra z-index 10000 e fica
// por cima da galaxia DE PROPOSITO, pra nunca ficar impossivel parar uma
// gravacao. Com inert no resto da pagina, ela aparecia e nao recebia clique.
// Aqui a gravacao e DE VERDADE (microfone falso do Chromium), nao simulada por
// classe -- simular so com 'rec-on' zera a barra e da resultado mentiroso.
(async () => {
  const exe = path.join(process.env.USERPROFILE, 'AppData/Local/ms-playwright/chromium-1232/chrome-win64/chrome.exe');
  const b = await pw.chromium.launch({
    executablePath: exe,
    args: ['--use-fake-ui-for-media-stream', '--use-fake-device-for-media-stream']
  });
  const c = await b.newContext({ viewport: { width: 1280, height: 860 }, permissions: ['microphone'] });
  await c.addInitScript(() => {
    localStorage.setItem('vox_mic_granted', '1'); localStorage.setItem('vox_onboarded', '1');
    localStorage.setItem('vox_intro_seen', '1'); localStorage.setItem('vox_lang', 'pt');
  });
  const page = await c.newPage();
  const erros = [];
  page.on('pageerror', e => erros.push('pageerror: ' + e.message));
  page.on('console', m => { if (m.type() === 'error') erros.push('console: ' + m.text().slice(0, 130)); });
  await page.goto('http://localhost:8010/index.html');
  await page.waitForTimeout(1400);

  // enquanto grava, quem aparece e o #btnStop -- e ele que o Rafa nao conseguia apertar
  const posBtn = async (id) => page.evaluate((qual) => {
    const bt = document.getElementById(qual); const q = bt.getBoundingClientRect();
    const cx = Math.round(q.left + q.width / 2), cy = Math.round(q.top + q.height / 2);
    const alvo = cx ? document.elementFromPoint(cx, cy) : null;
    return { cx, cy, w: Math.round(q.width), atende: alvo ? (bt.contains(alvo) || alvo === bt) : false };
  }, id);

  console.log('1) comecar a gravar de verdade (startRec, o mesmo caminho do botao)');
  await page.evaluate(() => startRec());
  await page.waitForTimeout(2600);
  console.log('   estado:', JSON.stringify(await page.evaluate(() => ({
    gravando: typeof isRec !== 'undefined' ? isRec : '?',
    classesDaBarra: document.querySelector('.ibar').className,
    zBarra: getComputedStyle(document.querySelector('.ibar')).zIndex
  }))));

  console.log('\n2) abrir a galaxia POR CIMA da gravacao');
  await page.evaluate(() => abrirGalaxia());
  await page.waitForTimeout(1700);
  let p = await posBtn('btnStop');
  const est = await page.evaluate(() => ({
    galaxiaAberta: document.getElementById('galaxia').classList.contains('on'),
    barraInerte: !!document.querySelector('.ibar').inert,
    aindaGravando: typeof isRec !== 'undefined' ? isRec : '?'
  }));
  console.log('   ', JSON.stringify(est));
  console.log('   botao de parar em', p.cx + ',' + p.cy, '(' + p.w + 'px)');
  console.log('   >> O BOTAO DE PARAR ATENDE O PONTEIRO COM A GALAXIA ABERTA:', p.atende);
  await page.screenshot({ path: 'scratchpad/shots_world/gravando-com-galaxia.png' });

  console.log('\n3) parar a gravacao SEM fechar a galaxia');
  if (p.atende) {
    await page.mouse.click(p.cx, p.cy);
    await page.waitForTimeout(2500);
    console.log('   ', JSON.stringify(await page.evaluate(() => ({
      gravando: typeof isRec !== 'undefined' ? isRec : '?',
      galaxiaAindaAberta: document.getElementById('galaxia').classList.contains('on'),
      cardsOuProcessando: document.querySelectorAll('#cardsList .card').length
    }))));
  } else {
    console.log('   nao deu pra tentar: o ponteiro nao chega no botao');
  }

  console.log('\n4) Tab segue preso no painel?');
  const seq = [];
  for (let i = 0; i < 6; i++) {
    await page.keyboard.press('Tab'); await page.waitForTimeout(150);
    seq.push(await page.evaluate(() => {
      const a = document.activeElement;
      if (!a || a === document.body) return 'body';
      if (document.getElementById('galaxia').contains(a)) return 'galaxia';
      if (document.querySelector('.ibar').contains(a)) return 'barra';
      return 'FUGIU:' + a.tagName;
    }));
  }
  console.log('   ', JSON.stringify(seq), '| vazou:', seq.some(x => x.startsWith('FUGIU')));

  console.log('\nerros:', erros.length ? JSON.stringify(erros.slice(0, 5)) : '(nenhum)');
  await b.close();
})().catch(e => { console.error('FALHOU:', e); process.exit(1); });
