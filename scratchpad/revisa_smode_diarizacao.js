const path = require('path');
const pw = require('playwright-core');

async function roda(nome, browserType, exePath) {
  console.log(`\n========== ${nome} ==========`);
  const browser = await browserType.launch({ executablePath: exePath });
  const context = await browser.newContext({ viewport: { width: 1200, height: 800 } });
  await context.addInitScript(() => {
    localStorage.setItem('vox_mic_granted', '1');
    localStorage.setItem('vox_onboarded', '1');
    localStorage.setItem('vox_intro_seen', '1');
  });
  const page = await context.newPage();
  const erros = [];
  page.on('pageerror', e => erros.push('pageerror: ' + e.message));
  page.on('console', m => { if (m.type() === 'error') erros.push('console: ' + m.text()); });

  await page.goto('http://localhost:8010/index.html');
  await page.waitForTimeout(400);

  console.log('1) Cor do modo ativo nunca e roxa, mesmo no Livre (bug do Rafa)');
  const r1 = await page.evaluate(() => {
    const cor = (m) => { setMode(m); return getComputedStyle(document.querySelector(`.smode-btn[data-m="${m}"]`)).color; };
    return { livre: cor('livre'), reuniao_ativo_cor: cor('reuniao') };
  });
  console.log('  ', JSON.stringify(r1), '-- nenhuma cor deve ser roxa (rgb com R~139,G~92,B~246 ou variante)');

  console.log('\n2) Fio acende em Consulta/Reuniao/Entrevista, apaga em Livre; data-multi acompanha');
  const r2 = await page.evaluate(async () => {
    const check = async (m, esperaMulti) => {
      setMode(m);
      await new Promise(r => setTimeout(r, 500));
      const fio = getComputedStyle(document.querySelector('.smode-fio b'));
      return { m, multi: document.getElementById('smodeCap').dataset.multi, fioOpacity: parseFloat(fio.opacity).toFixed(1) };
    };
    return { consulta: await check('consulta'), reuniao: await check('reuniao'), entrevista: await check('entrevista'), livre: await check('livre') };
  });
  console.log('  ', JSON.stringify(r2));
  const okFio = r2.consulta.multi === '1' && r2.reuniao.multi === '1' && r2.entrevista.multi === '1' && r2.livre.multi === '0'
    && r2.consulta.fioOpacity === '1.0' && r2.livre.fioOpacity === '0.0';
  console.log('   fio correto nos 4 modos:', okFio);

  console.log('\n3) Chip do celular mostra o modo real, nunca mais "Menu" fixo');
  const r3 = await page.evaluate(() => {
    setMode('entrevista');
    return document.querySelector('.smode-chip-txt').textContent;
  });
  console.log('  ', JSON.stringify(r3), '-- esperado: "Entrevista"');

  console.log('\n4) Diarizacao ligada: chip do celular ganha classe + ponto, aria-pressed correto');
  const r4 = await page.evaluate(() => {
    cfg.diarEnabled = true; cfg.provider = 'groqwhisper';
    updateDiarStatus();
    const chip = document.getElementById('smodeChip');
    return { diarOn: chip.classList.contains('diar-on'), ariaPressed: document.getElementById('diarStatus').getAttribute('aria-pressed'), title: chip.title };
  });
  console.log('  ', JSON.stringify(r4));

  console.log('\n5) Transcritor local: chip fica incompat/apagado');
  const r5 = await page.evaluate(() => {
    cfg.provider = 'local';
    updateDiarStatus();
    const st = document.getElementById('diarStatus');
    const r = { incompat: st.classList.contains('incompat'), opacity: getComputedStyle(st).opacity };
    cfg.provider = 'groqwhisper'; cfg.diarEnabled = false; updateDiarStatus();
    return r;
  });
  console.log('  ', JSON.stringify(r5));

  console.log('\n6) Contraste: rotulo inativo (--text2) e cor da diarizacao (--diar-txt) passam 4.5:1');
  const r6 = await page.evaluate(() => {
    function relLum([r, g, b]) {
      const f = c => { c /= 255; return c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4); };
      return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b);
    }
    function parseRgb(s) { const m = s.match(/[\d.]+/g).map(Number); return m; }
    function contrast(fg, bg) {
      const l1 = relLum(fg), l2 = relLum(bg);
      const [hi, lo] = l1 > l2 ? [l1, l2] : [l2, l1];
      return (hi + 0.05) / (lo + 0.05);
    }
    document.documentElement.removeAttribute('data-theme');
    setMode('consulta');
    const inactivo = getComputedStyle(document.querySelector('.smode-btn[data-m="livre"]')).color;
    const cardBg = getComputedStyle(document.querySelector('.smode-cap')).backgroundColor;
    const diarTxt = getComputedStyle(document.getElementById('diarStatus').querySelector('.svgi')).color;
    return {
      inativoContraste: contrast(parseRgb(inactivo), parseRgb(cardBg)).toFixed(2),
      diarContraste: contrast(parseRgb(diarTxt), parseRgb(cardBg)).toFixed(2)
    };
  });
  console.log('  ', JSON.stringify(r6), '-- ambos devem ser >= 4.5');

  console.log('\n7) Alvo de toque (::after) mede pelo menos 44px nos segmentos e no "?"');
  const r7 = await page.evaluate(() => {
    const seg = document.querySelector('.smode-btn[data-m="livre"]');
    const help = document.querySelector('.diar-help-btn');
    const segAfter = getComputedStyle(seg, '::after');
    const helpAfter = getComputedStyle(help, '::after');
    return { segAfterHeight: segAfter.height, helpInset: helpAfter.inset || helpAfter.top };
  });
  console.log('  ', JSON.stringify(r7));

  console.log('\n8) 360px: grid 2x2, indicador reposiciona sem quebrar, chip fechado funciona');
  await page.setViewportSize({ width: 375, height: 800 });
  await page.waitForTimeout(300);
  const r8 = await page.evaluate(async () => {
    window.dispatchEvent(new Event('resize'));
    await new Promise(r => setTimeout(r, 250));
    const cols = getComputedStyle(document.getElementById('smodeRail')).getPropertyValue('--cols').trim();
    setMode('reuniao');
    await new Promise(r => setTimeout(r, 400));
    const ind = getComputedStyle(document.querySelector('.smode-ind')).transform;
    return { cols, indTransform: ind, chipTxt: document.querySelector('.smode-chip-txt').textContent };
  });
  console.log('  ', JSON.stringify(r8), '-- cols esperado: "2"');

  console.log('\n9) prefers-reduced-motion: fio/indicador nao animam, mas o ESTADO continua certo');
  await context.close();
  const context2 = await browser.newContext({ viewport: { width: 1200, height: 800 }, reducedMotion: 'reduce' });
  await context2.addInitScript(() => {
    localStorage.setItem('vox_mic_granted', '1'); localStorage.setItem('vox_onboarded', '1'); localStorage.setItem('vox_intro_seen', '1');
  });
  const page2 = await context2.newPage();
  await page2.goto('http://localhost:8010/index.html');
  await page2.waitForTimeout(400);
  const r9 = await page2.evaluate(() => {
    setMode('reuniao');
    const fio = getComputedStyle(document.querySelector('.smode-fio b'));
    return { multi: document.getElementById('smodeCap').dataset.multi, fioOpacity: fio.opacity, reduzMovAtivo: typeof _voxReduzMov === 'function' ? _voxReduzMov() : null };
  });
  console.log('  ', JSON.stringify(r9));
  await context2.close();

  console.log('\nerros de console/pagina:', erros.length ? JSON.stringify(erros.slice(0, 15)) : '(nenhum)');
  await browser.close();
}

(async () => {
  const chromiumExe = path.join(process.env.USERPROFILE, 'AppData/Local/ms-playwright/chromium-1232/chrome-win64/chrome.exe');
  const webkitExe = path.join(process.env.USERPROFILE, 'AppData/Local/ms-playwright/webkit-2336/Playwright.exe');
  await roda('CHROMIUM', pw.chromium, chromiumExe);
  await roda('WEBKIT', pw.webkit, webkitExe);
})().catch(e => { console.error('FALHOU:', e); process.exit(1); });
