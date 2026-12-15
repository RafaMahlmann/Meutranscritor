// A pergunta que decide se o z-index novo "vaza": com OUTRAS telas abertas,
// a barra continua exatamente onde sempre esteve? E, por cima do mapa, quem
// precisa ficar acima dela continua acima?
const path = require('path');
const pw = require('playwright-core');
const EXE = path.join(process.env.USERPROFILE, 'AppData/Local/ms-playwright/chromium-1232/chrome-win64/chrome.exe');
const ok = [], falhas = [];
const check = (n, c, e) => { (c ? ok : falhas).push(n); console.log((c ? '  OK   ' : '  FALHA') + ' ' + n + (e !== undefined ? ' → ' + JSON.stringify(e) : '')); };

(async () => {
  const browser = await pw.chromium.launch({ executablePath: EXE, args: ['--use-fake-ui-for-media-stream', '--use-fake-device-for-media-stream'] });
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 860 }, permissions: ['microphone'] });
  await ctx.addInitScript(() => {
    localStorage.setItem('vox_onboarded', '1'); localStorage.setItem('vox_intro_seen', '1');
    localStorage.setItem('vox_mic_granted', '1'); localStorage.setItem('vox_lp_used', '1');
    localStorage.setItem('vox_cfg', JSON.stringify({ provider: 'groqwhisper', apiKeyGroq: 'gsk_teste', lang: 'pt' }));
  });
  const page = await ctx.newPage();
  const erros = [];
  page.on('pageerror', e => erros.push('pageerror: ' + e.message));
  await page.goto('http://localhost:8010/index.html');
  await page.waitForTimeout(600);

  const z = () => page.evaluate(() => ({
    ibar: getComputedStyle(document.querySelector('.ibar')).zIndex,
    classe: document.body.classList.contains('ibar-sobre-mapa'),
    txOv: document.getElementById('txOverlay') ? getComputedStyle(document.getElementById('txOverlay')).zIndex : null,
    txOvOn: document.getElementById('txOverlay')?.classList.contains('on') || false,
  }));

  // 1. modal genérico (.tx-overlay, 900) SEM mapa nenhum
  await page.evaluate(() => showDiarHelp());
  await page.waitForTimeout(400);
  const m1 = await z();
  check('modal comum aberto: barra segue em 100 (atrás do modal, como sempre)', m1.ibar === '100' && !m1.classe, m1);
  await page.keyboard.press('Escape');
  await page.waitForTimeout(300);

  // 2. configurações (.overlay, z-index 300)
  await page.evaluate(() => openModal());
  await page.waitForTimeout(400);
  const m2 = await page.evaluate(() => ({
    ibar: getComputedStyle(document.querySelector('.ibar')).zIndex,
    modal: getComputedStyle(document.querySelector('.overlay.on') || document.body).zIndex,
    classe: document.body.classList.contains('ibar-sobre-mapa'),
  }));
  check('configurações aberta: barra em 100, sem a classe do mapa', m2.ibar === '100' && !m2.classe, m2);
  await page.evaluate(() => closeModal());
  await page.waitForTimeout(300);

  // 3. dentro do Fluxograma, quem precisa ficar por cima continua por cima
  await page.evaluate(() => abrirFluxograma());
  await page.waitForTimeout(600);
  const m3 = await page.evaluate(() => {
    const ibar = +getComputedStyle(document.querySelector('.ibar')).zIndex;
    // valores declarados no CSS pras camadas que precisam vencer a barra
    const decl = {};
    for (const s of document.styleSheets) {
      let regras; try { regras = s.cssRules } catch (e) { continue }
      for (const r of regras) {
        if (!r.selectorText) continue;
        const sel = r.selectorText.trim();
        if (!r.style.zIndex) continue;
        if (sel === '.txp-help-ov') decl.ajudaTransferir = r.style.zIndex;
        if (sel === '#cchat-overlay') decl.chat = r.style.zIndex;
        if (sel === '.toast-wrap') decl.toast = r.style.zIndex;
        if (sel === '.brain-panel') decl.cerebro = r.style.zIndex;
      }
    }
    return { ibar, decl };
  });
  const d = m3.decl;
  check('no mapa: ajuda/chat/cérebro/toast continuam acima da barra (930)',
    +d.ajudaTransferir > m3.ibar && +d.chat > m3.ibar && +d.toast > m3.ibar && +d.cerebro > m3.ibar, { ibar: m3.ibar, ...d });

  // 4. gravando DENTRO do mapa: a regra antiga (10000) não pode ter sumido
  await page.click('#btnRec');
  await page.waitForTimeout(900);
  const m4 = await z();
  check('gravando dentro do mapa: barra volta pro 10000 de sempre', m4.ibar === '10000', m4);
  await page.evaluate(() => cancelRec());
  await page.waitForTimeout(400);
  await page.evaluate(() => fecharFluxograma());
  await page.waitForTimeout(300);
  const m5 = await z();
  check('depois de tudo: 100 e sem classe', m5.ibar === '100' && !m5.classe, m5);

  console.log('\npassou: ' + ok.length + ' | falhou: ' + falhas.length);
  console.log('erros: ' + (erros.length ? '\n - ' + erros.join('\n - ') : 'nenhum'));
  await browser.close();
})();
