const path = require('path');
const pw = require('playwright-core');
(async () => {
  const exe = path.join(process.env.USERPROFILE, 'AppData/Local/ms-playwright/chromium-1232/chrome-win64/chrome.exe');
  const browser = await pw.chromium.launch({ executablePath: exe });
  const ctx = await browser.newContext({ viewport: { width: 1200, height: 820 } });
  await ctx.addInitScript(() => {
    localStorage.setItem('vox_mic_granted', '1'); localStorage.setItem('vox_onboarded', '1');
    localStorage.setItem('vox_intro_seen', '1'); localStorage.setItem('vox_lang', 'pt');
  });
  const page = await ctx.newPage();
  page.on('console', m => { if (m.text().startsWith('DIAG')) console.log('  ' + m.text()); });
  await page.goto('http://localhost:8010/index.html');
  await page.waitForTimeout(800);
  await page.evaluate(() => {
    _mundosSalvar([{ id: 'm1', nome: 'Meu espaço', desc: '' }, { id: 'm2', nome: 'Consultório', desc: 'teste' }]);
    VOX_LS.set('vox_mundo_ativo', 'm2');
  });
  await page.reload(); await page.waitForTimeout(1000);

  await page.evaluate(() => {
    abrirGalaxia();
    const _sel = selecionar, _ent = entrar, _tro = _mundoTrocar;
    window.selecionar = function (id, mover) { console.log('DIAG selecionar(' + id + ',' + mover + ') selId=' + selId); return _sel(id, mover); };
    window.entrar = function (id) { console.log('DIAG entrar(' + id + ')'); return _ent(id); };
    window._mundoTrocar = function (id) { console.log('DIAG _mundoTrocar(' + id + ') -- vai recarregar'); };
    ['pointerdown', 'pointerup', 'pointercancel', 'click', 'dblclick'].forEach(t =>
      document.getElementById('cena').addEventListener(t, e => console.log('DIAG evento ' + t + ' alvo=' + e.target.className), true));
  });
  await page.waitForTimeout(1400);

  const alvo = await page.evaluate(() => {
    const el = [...document.querySelectorAll('#orbe .pw')].find(p => p.dataset.id === 'm1');
    const b = el.querySelector('.pin').getBoundingClientRect();
    return { cx: Math.round(b.left + b.width / 2), cy: Math.round(b.top + b.height / 2) };
  });
  console.log('clicando em', alvo.cx, alvo.cy);
  await page.mouse.click(alvo.cx, alvo.cy);
  await page.waitForTimeout(1200);
  console.log('estado final:', JSON.stringify(await page.evaluate(() => ({ aberta, selId, detLen: det.innerHTML.length }))));
  await browser.close();
})().catch(e => { console.error('FALHOU:', e); process.exit(1); });
