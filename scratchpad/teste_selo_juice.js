const path = require('path');
const pw = require('playwright-core');

async function roda(nome, tipo, exe, lang) {
  console.log('\n========== ' + nome + ' · ' + lang + ' ==========');
  const b = await tipo.launch({ executablePath: exe });
  const c = await b.newContext({ viewport: { width: 1280, height: 860 } });
  await c.addInitScript((l) => {
    localStorage.setItem('vox_mic_granted', '1'); localStorage.setItem('vox_onboarded', '1');
    localStorage.setItem('vox_intro_seen', '1'); localStorage.setItem('vox_lang', l);
  }, lang);
  const page = await c.newPage();
  const erros = [];
  page.on('pageerror', e => erros.push('pageerror: ' + e.message));
  page.on('console', m => { if (m.type() === 'error') erros.push('console: ' + m.text().slice(0, 140)); });
  await page.goto('http://localhost:8010/index.html', { waitUntil: 'domcontentloaded' });
  await page.waitForTimeout(1600);

  await page.evaluate(() => {
    folders.length = 0;
    folders.push({ id: 'f1', name: 'transcritor', color: '#10b981', parentId: null });
    folders.push({ id: 'f2', name: 'sem nada', color: '#f97316', parentId: null });
    saveFolders();
    abrirOrbital();
  });
  await page.waitForTimeout(1500);

  console.log('1) sem nota: sem selo. Foco = pastilha com icone+numero+"nota(s)"');
  console.log('   ', JSON.stringify(await page.evaluate(() => {
    const foco = document.querySelector('.orb-no-foco');
    return { temSeloClasseNoFoco: foco.classList.contains('tem-selo'), seloVisivel: getComputedStyle(foco.querySelector('.orb-selo')).display !== 'none' };
  })));

  console.log('2) NASCER: criar a primeira nota da pasta "transcritor" ao vivo');
  await page.evaluate(() => { addCard('nota 1', null, 0, 'texto', '', true, null, null, [], '', 'livre', false, 'f1'); saveHistory(); _orbDesenhar(); });
  await page.waitForTimeout(80);
  const noAnimacao = await page.evaluate(() => {
    const el = [...document.querySelectorAll('.orb-no')].find(n => (n.querySelector('.orb-no-rotulo') || {}).textContent === 'transcritor');
    return { temClasseNasce: el.querySelector('.orb-selo').classList.contains('nasce'), animacoes: el.querySelector('.sl-corpo').getAnimations().length };
  });
  console.log('   no meio da animacao:', JSON.stringify(noAnimacao));
  await page.waitForTimeout(900);
  console.log('   depois de 900ms (classe some sozinha):', JSON.stringify(await page.evaluate(() => {
    const el = [...document.querySelectorAll('.orb-no')].find(n => (n.querySelector('.orb-no-rotulo') || {}).textContent === 'transcritor');
    const selo = el.querySelector('.orb-selo');
    return {
      temSelo: el.classList.contains('tem-selo'), classeNasceSumiu: !selo.classList.contains('nasce'),
      numero: selo.querySelector('.sl-num').textContent, palavra: selo.querySelector('.sl-txt').textContent,
      icone: getComputedStyle(selo.querySelector('.sl-ico')).display
    };
  })));

  console.log('3) "transcritor" e SATELITE aqui mesmo (foco = Tudo): vira PONTO sem numero');
  console.log('   ', JSON.stringify(await page.evaluate(() => {
    const sat = [...document.querySelectorAll('.orb-no-sat')].find(n => (n.querySelector('.orb-no-rotulo') || {}).textContent === 'transcritor');
    if (!sat) return 'nao achei o satelite transcritor';
    const selo = sat.querySelector('.orb-selo');
    const r = selo.getBoundingClientRect();
    return { diametro: Math.round(r.width), corpoEscondido: getComputedStyle(selo.querySelector('.sl-corpo')).opacity === '0' };
  })));

  console.log('4) TROCAR NUMERO: mais uma nota na pasta que ja tinha selo -- rola, sem nascer de novo');
  await page.evaluate(() => { addCard('nota 3', null, 0, 'texto', '', true, null, null, [], '', 'livre', false, 'f1'); saveHistory(); _orbDesenhar(); });
  await page.waitForTimeout(50);
  console.log('   ', JSON.stringify(await page.evaluate(() => {
    const el = [...document.querySelectorAll('.orb-no')].find(n => (n.querySelector('.orb-no-rotulo') || {}).textContent === 'transcritor');
    const selo = el.querySelector('.orb-selo');
    return { temClasseNasce: selo.classList.contains('nasce'), numeroEl_temClasseRola: selo.querySelector('.sl-num').classList.contains('sl-rola') };
  })));

  console.log('5) clique de verdade no selo do foco: dispara .soltou, e abre a ficha (sem navegar)');
  const alvo = await page.evaluate(() => {
    const el = [...document.querySelectorAll('.orb-no')].find(n => (n.querySelector('.orb-no-rotulo') || {}).textContent === 'transcritor');
    const s = el.querySelector('.orb-selo'); const r = s.getBoundingClientRect();
    const cx = Math.round(r.left + r.width / 2), cy = Math.round(r.top + r.height / 2);
    const a = document.elementFromPoint(cx, cy);
    return { cx, cy, atende: a ? s.contains(a) || a === s : false };
  });
  console.log('   selo em', alvo.cx + ',' + alvo.cy, 'alcancavel=' + alvo.atende);
  await page.mouse.click(alvo.cx, alvo.cy);
  await page.waitForTimeout(80);
  console.log('   ', JSON.stringify(await page.evaluate(() => {
    const el = [...document.querySelectorAll('.orb-no')].find(n => (n.querySelector('.orb-no-rotulo') || {}).textContent === 'transcritor');
    return { temSoltou: el.querySelector('.orb-selo').classList.contains('soltou') };
  })));
  await page.waitForTimeout(500);
  console.log('   ', JSON.stringify(await page.evaluate(() => ({
    focoContinuaTudo: _orbFoco === null, muralAberto: document.getElementById('orbMural').classList.contains('on')
  }))));

  console.log('  erros:', erros.length ? JSON.stringify(erros.slice(0, 6)) : '(nenhum)');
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
