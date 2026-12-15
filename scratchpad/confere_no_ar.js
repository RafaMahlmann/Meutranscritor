const path = require('path');
const pw = require('playwright-core');

// Confere o app PUBLICADO (nao o local), nos dois motores.
async function roda(nome, tipo, exe, vp) {
  console.log('\n===== ' + nome + ' ' + vp.width + 'x' + vp.height + ' =====');
  const b = await tipo.launch({ executablePath: exe });
  const c = await b.newContext({ viewport: vp });
  await c.addInitScript(() => {
    localStorage.setItem('vox_mic_granted', '1'); localStorage.setItem('vox_onboarded', '1');
    localStorage.setItem('vox_intro_seen', '1');
  });
  const p = await c.newPage();
  const erros = [];
  p.on('pageerror', e => erros.push('pageerror: ' + e.message));
  p.on('console', m => { if (m.type() === 'error') erros.push('console: ' + m.text().slice(0, 140)); });
  await p.goto('https://voxcharmai.com/', { waitUntil: 'domcontentloaded' });
  await p.waitForTimeout(3000);

  console.log(' ', JSON.stringify(await p.evaluate(() => ({
    versao: VOX_VERSION,
    chip: document.getElementById('wcNome') ? document.getElementById('wcNome').textContent : 'SEM CHIP',
    mundo: _mundoAtivo,
    desvio: Storage.prototype.getItem.toString().indexOf('_mundoChave') > 0 ? 'no prototipo (ok)' : 'NENHUM'
  }))));

  // abre a galaxia com clique de verdade
  const alvo = await p.evaluate(() => {
    const el = document.getElementById('worldChip'); const r = el.getBoundingClientRect();
    return { cx: Math.round(r.left + r.width / 2), cy: Math.round(r.top + r.height / 2) };
  });
  await p.mouse.click(alvo.cx, alvo.cy);
  await p.waitForTimeout(1800);
  console.log(' ', JSON.stringify(await p.evaluate(() => ({
    aberta: document.getElementById('galaxia').classList.contains('on'),
    planetas: document.querySelectorAll('#orbe .pw').length,
    contador: document.getElementById('gxCont').textContent,
    medidor: document.getElementById('medidor').textContent.replace(/\s+/g, ' '),
    ficha: document.getElementById('det').textContent.replace(/\s+/g, ' ').trim().slice(0, 60),
    todosAlcancaveis: [...document.querySelectorAll('#orbe .pw')].every(el => {
      const pin = el.querySelector('.pin'), r = pin.getBoundingClientRect();
      const a = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2);
      return a && pin.contains(a);
    })
  }))));
  await p.screenshot({ path: 'scratchpad/shots_world/no-ar-' + nome.toLowerCase().replace(/\W+/g, '') + '.png' });
  console.log('  erros:', erros.length ? JSON.stringify(erros.slice(0, 5)) : '(nenhum)');
  await b.close();
  return erros.length;
}

(async () => {
  const ch = path.join(process.env.USERPROFILE, 'AppData/Local/ms-playwright/chromium-1232/chrome-win64/chrome.exe');
  const wk = path.join(process.env.USERPROFILE, 'AppData/Local/ms-playwright/webkit-2336/Playwright.exe');
  let e = 0;
  e += await roda('CHROMIUM', pw.chromium, ch, { width: 1200, height: 820 });
  e += await roda('WEBKIT iPhone', pw.webkit, wk, { width: 390, height: 780 });
  console.log('\n>>> erros no ar:', e);
})().catch(e => { console.error('FALHOU:', e); process.exit(1); });
