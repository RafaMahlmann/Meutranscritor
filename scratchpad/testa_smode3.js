const path = require('path');
const fs = require('fs');
const pw = require('playwright-core');
const OUT = 'C:/Users/xrafa/Programas/Meutranscritor/scratchpad/smode-shots';

(async () => {
  const exe = path.join(process.env.USERPROFILE, 'AppData/Local/ms-playwright/chromium-1232/chrome-win64/chrome.exe');
  const browser = await pw.chromium.launch({ executablePath: exe });
  const erros = [];
  async function abre(w, h, tema) {
    const ctx = await browser.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 2 });
    await ctx.addInitScript(t => {
      ['vox_mic_granted', 'vox_onboarded', 'vox_intro_seen', 'vox_welcomed'].forEach(k => localStorage.setItem(k, '1'));
      localStorage.setItem('vox_theme', t); localStorage.setItem('vox_lang', 'pt');
    }, tema);
    const p = await ctx.newPage();
    p.on('pageerror', e => erros.push('pageerror: ' + e.message));
    p.on('console', m => { if (m.type() === 'error' && !/404|ServiceWorker/.test(m.text())) erros.push('console: ' + m.text()); });
    await p.goto('http://localhost:8010/index.html'); await p.waitForTimeout(700); return p;
  }

  console.log('══ 1. O indicador DESLIZA (não pula) ══');
  let p = await abre(1280, 900, 'light');
  await p.evaluate(() => setMode('consulta')); await p.waitForTimeout(500);
  const quadros = await p.evaluate(async () => {
    const ind = document.querySelector('.smode-ind');
    const amostras = [];
    document.querySelector('.smode-btn[data-m="livre"]').click();
    for (let i = 0; i < 8; i++) {
      await new Promise(r => setTimeout(r, 45));
      amostras.push(+getComputedStyle(ind).transform.split(',')[4]);
    }
    return amostras;
  });
  console.log('  translateX ao longo de 360ms:', quadros.map(v => v.toFixed(0)).join(' → '), '(0 → 301px esperado, sem salto)');

  console.log('\n══ 2. O afundar do clique (seg-press) ══');
  const press = await p.evaluate(async () => {
    const rail = document.querySelector('#smodeRail'), ind = rail.querySelector('.smode-ind');
    document.querySelector('.smode-btn[data-m="reuniao"]').click();
    await new Promise(r => setTimeout(r, 40));
    const dentro = { classe: rail.classList.contains('seg-press'), t: getComputedStyle(ind).transform };
    await new Promise(r => setTimeout(r, 250));
    return { dentro, depois: { classe: rail.classList.contains('seg-press'), t: getComputedStyle(ind).transform } };
  });
  console.log('  durante:', JSON.stringify(press.dentro));
  console.log('  depois :', JSON.stringify(press.depois));

  console.log('\n══ 3. O aviso (halo + cutucada) só quando a pertinência MUDA ══');
  const aviso = await p.evaluate(async () => {
    const d = document.getElementById('diarStatus');
    const espia = async () => { await new Promise(r => setTimeout(r, 260)); return d.classList.contains('avisou') };
    setMode('livre'); await new Promise(r => setTimeout(r, 800));
    setMode('consulta'); const a = await espia();
    await new Promise(r => setTimeout(r, 700));
    setMode('reuniao'); const b = await espia(); // multi -> multi: NÃO deve avisar
    await new Promise(r => setTimeout(r, 700));
    setMode('livre'); const c = await espia();   // multi -> livre: NÃO deve avisar
    return { livreParaConsulta: a, consultaParaReuniao: b, reuniaoParaLivre: c };
  });
  console.log(' ', JSON.stringify(aviso), '(esperado: true, false, false)');

  console.log('\n══ 4. O alvo de 44px não rouba clique de ninguém ══');
  const roubo = await p.evaluate(() => {
    const cap = document.querySelector('.smode-cap').getBoundingClientRect();
    const seg = document.querySelector('.smode-btn').getBoundingClientRect();
    const acima = document.elementFromPoint(seg.x + seg.width / 2, cap.y - 3);
    const abaixo = document.elementFromPoint(seg.x + seg.width / 2, cap.bottom + 3);
    return {
      folgaAcimaDoSegmento: +(seg.y - cap.y).toFixed(1),
      alvoTransbordaACapsula: (seg.y - 6) < cap.y,
      logoAcimaDaCapsula: acima ? acima.className || acima.tagName : null,
      logoAbaixoDaCapsula: abaixo ? abaixo.className || abaixo.tagName : null
    };
  });
  console.log(' ', JSON.stringify(roubo));

  console.log('\n══ 5. Banner de diarização continua clicável em Consulta sem chave ══');
  const banner = await p.evaluate(() => {
    setMode('consulta');
    const b = document.getElementById('diarBanner');
    const vis = getComputedStyle(b).display;
    const bt = b.querySelector('button');
    const r = bt.getBoundingClientRect();
    const emCima = document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2);
    return { display: vis, quemRecebeOClique: emCima ? (emCima.tagName + '.' + (emCima.className || '')) : null, ehOBotao: bt.contains(emCima) };
  });
  console.log(' ', JSON.stringify(banner));

  console.log('\n══ 6. Prints finais ══');
  await p.evaluate(() => { cfg.apiKeyAssembly = 'x'; setMode('consulta'); dismissBanner(); });
  await p.waitForTimeout(700);
  await p.screenshot({ path: OUT + '/FINAL-desktop-claro.png', clip: { x: 0, y: 740, width: 1280, height: 130 } });
  await p.screenshot({ path: OUT + '/FINAL-desktop-claro-inteiro.png' });
  await p.close();

  p = await abre(1280, 900, 'dark');
  await p.evaluate(() => { cfg.apiKeyAssembly = 'x'; setMode('consulta'); dismissBanner(); });
  await p.waitForTimeout(700);
  await p.screenshot({ path: OUT + '/FINAL-desktop-escuro.png', clip: { x: 0, y: 740, width: 1280, height: 130 } });
  await p.screenshot({ path: OUT + '/FINAL-desktop-escuro-inteiro.png' });
  await p.close();

  for (const tema of ['light', 'dark']) {
    p = await abre(360, 780, tema);
    await p.evaluate(() => { cfg.apiKeyAssembly = 'x'; setMode('entrevista'); dismissBanner(); });
    await p.waitForTimeout(500);
    await p.screenshot({ path: OUT + `/FINAL-360-${tema}-fechada.png` });
    await p.click('#smodeChip'); await p.waitForTimeout(700);
    await p.screenshot({ path: OUT + `/FINAL-360-${tema}-aberta.png` });
    // e o estado "Livre + diarização ligada à toa"
    await p.click('.smode-btn[data-m="livre"]'); await p.waitForTimeout(700);
    await p.screenshot({ path: OUT + `/FINAL-360-${tema}-livre-diar-ligada.png` });
    await p.close();
  }

  console.log('\nerros (fora 404/SW):', erros.length ? JSON.stringify(erros.slice(0, 10)) : '(nenhum)');
  await browser.close();
})().catch(e => { console.error('FALHOU:', e); process.exit(1); });
