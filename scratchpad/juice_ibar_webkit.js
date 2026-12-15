// WebKit (Playwright/Windows) não tem MediaRecorder nem AudioContext nem
// navigator.mediaDevices — medido: {md:false, mr:'undefined', ac:'undefined'}.
// Gravar de verdade é impossível nesse motor AQUI (era assim antes da mudança
// também). Então testamos nele o que existe: z-index, hit-test do botão por
// cima dos mapas, o hook do card (chamando addCard como a gravação chamaria)
// e se o CSS novo é entendido pelo motor.
const path = require('path');
const pw = require('playwright-core');
const EXE = path.join(process.env.USERPROFILE, 'AppData/Local/ms-playwright/webkit-2336/Playwright.exe');
const ok = [], falhas = [];
const check = (n, c, e) => { (c ? ok : falhas).push(n); console.log((c ? '  OK   ' : '  FALHA') + ' ' + n + (e !== undefined ? ' → ' + JSON.stringify(e) : '')); };

(async () => {
  const browser = await pw.webkit.launch({ executablePath: EXE });
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 860 } });
  await ctx.addInitScript(() => {
    localStorage.setItem('vox_onboarded', '1'); localStorage.setItem('vox_intro_seen', '1');
    localStorage.setItem('vox_lp_used', '1'); localStorage.setItem('vox_theme', 'dark');
    localStorage.setItem('vox_cfg', JSON.stringify({ provider: 'groqwhisper', apiKeyGroq: 'gsk_teste', lang: 'pt' }));
  });
  const page = await ctx.newPage();
  const erros = [];
  page.on('pageerror', e => erros.push('pageerror: ' + e.message));
  page.on('console', m => { if (m.type() === 'error') erros.push('console: ' + m.text()); });
  await page.goto('http://localhost:8010/index.html');
  await page.waitForTimeout(600);
  await page.evaluate(() => {
    folders.length = 0;
    folders.push({ id: 'f_proj', name: 'Projetos', color: '#3b82f6', parentId: null });
    saveFolders(); renderFolders();
  });

  const css = await page.evaluate(() => {
    const b = document.getElementById('btnRec');
    const c = getComputedStyle(b);
    return { bg: c.backgroundImage.slice(0, 30), shadow: c.boxShadow.slice(0, 60), transition: c.transition.slice(0, 80), anim: c.animationName };
  });
  check('WK: o botão entende o gradiente + as sombras novas', /gradient/.test(css.bg) && css.shadow !== 'none', css);
  check('WK: entrada escalonada dos botões declarada', css.anim === 'ibtnEntra', css.anim);

  for (const [nome, abrir, fechar] of [['Fluxograma', 'abrirFluxograma', 'fecharFluxograma'], ['Órbita', 'abrirOrbital', 'fecharOrbital']]) {
    await page.evaluate(f => window[f](), abrir);
    await page.waitForTimeout(700);
    const m = await page.evaluate(() => {
      const b = document.getElementById('btnRec'), r = b.getBoundingClientRect();
      const alvo = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2);
      return { z: getComputedStyle(document.querySelector('.ibar')).zIndex, chega: !!(alvo && (alvo === b || b.contains(alvo))), classe: document.body.classList.contains('ibar-sobre-mapa') };
    });
    check(`WK/${nome}: z-index 930 + classe no body`, m.z === '930' && m.classe, m);
    check(`WK/${nome}: clique fisico chega no botão de gravar`, m.chega, m);
    // o que a gravação faria: bandeira armada + card do tipo "gravacao"
    const j = await page.evaluate(() => {
      _flAbrirNoProximoCard = true;
      const id = addCard('Como se tivesse acabado de gravar.', null, 0, 'gravacao', 'groqwhisper', true, null, null, [], '', 'livre', false);
      return new Promise(res => setTimeout(() => {
        const w = document.querySelector('.float-window');
        res({ janelas: document.querySelectorAll('.float-window').length, temCard: !!(w && w.querySelector('#' + id)) });
      }, 500));
    });
    check(`WK/${nome}: card da gravacao vira janela flutuante`, j.janelas === 1 && j.temCard, j);
    await page.screenshot({ path: `scratchpad/juice-ibar-shots/webkit_${abrir}.png` });
    await page.evaluate(f => window[f](), fechar);
    await page.waitForTimeout(400);
    const dep = await page.evaluate(() => ({ z: getComputedStyle(document.querySelector('.ibar')).zIndex, classe: document.body.classList.contains('ibar-sobre-mapa'), janelas: document.querySelectorAll('.float-window').length }));
    check(`WK/${nome}: fechou e a barra voltou pro z-index 100`, dep.z === '100' && !dep.classe && dep.janelas === 0, dep);
  }

  // dois mapas abertos: fechar um não pode derrubar a barra do outro
  await page.evaluate(() => { abrirFluxograma(); });
  await page.waitForTimeout(400);
  await page.evaluate(() => { abrirOrbital(); });
  await page.waitForTimeout(400);
  await page.evaluate(() => { fecharOrbital(); });
  await page.waitForTimeout(400);
  const dois = await page.evaluate(() => ({ z: getComputedStyle(document.querySelector('.ibar')).zIndex, fc: document.getElementById('fcOverlay').classList.contains('on') }));
  check('WK: com o Fluxograma ainda aberto por baixo, a barra segue em 930', dois.fc && dois.z === '930', dois);
  await page.evaluate(() => fecharFluxograma());
  await page.waitForTimeout(300);
  const fim = await page.evaluate(() => getComputedStyle(document.querySelector('.ibar')).zIndex);
  check('WK: fechando os dois, volta a 100', fim === '100', fim);

  console.log('\npassou: ' + ok.length + ' | falhou: ' + falhas.length);
  console.log('erros: ' + (erros.length ? '\n - ' + erros.join('\n - ') : 'nenhum'));
  await browser.close();
})();
