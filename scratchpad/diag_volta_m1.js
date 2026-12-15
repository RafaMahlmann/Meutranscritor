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
  page.on('pageerror', e => console.log('PAGEERROR:', e.message));
  await page.goto('http://localhost:8010/index.html');
  await page.waitForTimeout(800);

  // entra direto num segundo mundo
  await page.evaluate(() => {
    _mundosSalvar([{ id: 'm1', nome: 'Meu espaço', desc: '' }, { id: 'm2', nome: 'Consultório', desc: 'teste' }]);
    VOX_LS.set('vox_mundo_ativo', 'm2');
  });
  await page.reload(); await page.waitForTimeout(1000);
  console.log('mundo ativo:', await page.evaluate(() => _mundoAtivo));

  await page.evaluate(() => abrirGalaxia());
  await page.waitForTimeout(1400);

  console.log('estado ao abrir:', JSON.stringify(await page.evaluate(() => ({
    aberta, selId, ativoId,
    worlds: worlds.map(w => w.id + '/' + w.nome),
    detOn: det.classList.contains('on'),
    detLen: det.innerHTML.length,
    detTexto: det.textContent.replace(/\s+/g, ' ').trim().slice(0, 60)
  }))));

  const alvo = await page.evaluate(() => {
    const el = [...document.querySelectorAll('#orbe .pw')].find(p => p.dataset.id === 'm1');
    const b = el.querySelector('.pin').getBoundingClientRect();
    const cx = Math.round(b.left + b.width / 2), cy = Math.round(b.top + b.height / 2);
    const a = document.elementFromPoint(cx, cy);
    return { cx, cy, quemAtende: a ? a.tagName + '.' + String(a.className).slice(0, 26) : null, dentro: el.querySelector('.pin').contains(a) };
  });
  console.log('alvo m1:', JSON.stringify(alvo));

  await page.mouse.click(alvo.cx, alvo.cy);
  await page.waitForTimeout(900);
  console.log('depois do 1o clique:', JSON.stringify(await page.evaluate(() => ({
    aberta, selId,
    detOn: det.classList.contains('on'),
    detLen: det.innerHTML.length,
    detTexto: det.textContent.replace(/\s+/g, ' ').trim().slice(0, 80),
    temBotao: !!document.querySelector('#det .dbtn')
  }))));
  await browser.close();
})().catch(e => { console.error('FALHOU:', e); process.exit(1); });
