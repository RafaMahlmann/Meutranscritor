const path = require('path');
const pw = require('playwright-core');

// O app do Rafa tem 787 gravacoes e dezenas de pastas. Todos os meus testes
// rodaram com 1 card. Esta bateria repete o essencial com a carga dele.
async function roda(nome, tipo, exe) {
  console.log('\n========== ' + nome + ' ==========');
  const b = await tipo.launch({ executablePath: exe });
  const c = await b.newContext({ viewport: { width: 1400, height: 900 } });
  await c.addInitScript(() => {
    localStorage.setItem('vox_mic_granted', '1'); localStorage.setItem('vox_onboarded', '1');
    localStorage.setItem('vox_intro_seen', '1'); localStorage.setItem('vox_lang', 'pt');
  });
  const page = await c.newPage();
  const erros = [];
  page.on('pageerror', e => erros.push('pageerror: ' + e.message));
  page.on('console', m => { if (m.type() === 'error') erros.push('console: ' + m.text().slice(0, 150)); });
  await page.goto('http://localhost:8010/index.html');
  await page.waitForTimeout(1200);

  console.log('  enchendo: 30 pastas e 780 cards...');
  await page.evaluate(async () => {
    for (let i = 0; i < 30; i++) folders.push({ id: 'fc' + i, name: 'Pasta ' + i, color: null, parentId: i > 20 ? 'fc1' : null });
    saveFolders();
    for (let i = 0; i < 780; i++) {
      addCard('Nota de carga numero ' + i + ' — texto suficiente pra parecer uma transcricao de verdade, com algumas linhas.',
        null, 0, 'texto', '', true, null, null, [], '', 'livre', false, 'fc' + (i % 30));
    }
    renderFolders(); saveHistory();
    await new Promise(r => setTimeout(r, 2500));
  });
  await page.waitForTimeout(2500);
  console.log('  ', JSON.stringify(await page.evaluate(() => ({
    cards: document.querySelectorAll('#cardsList .card:not(.proc-card)').length,
    pastas: folders.length
  }))));

  console.log('  clique de verdade no chip, e quanto tempo leva pra abrir:');
  const r = await page.evaluate(() => {
    const el = document.getElementById('worldChip'); const q = el.getBoundingClientRect();
    const cx = Math.round(q.left + q.width / 2), cy = Math.round(q.top + q.height / 2);
    const a = document.elementFromPoint(cx, cy);
    return { cx, cy, atende: a ? el.contains(a) : false, largura: Math.round(q.width), altura: Math.round(q.height) };
  });
  console.log('    chip em ' + r.cx + ',' + r.cy + ' (' + r.largura + 'x' + r.altura + 'px) alcancavel=' + r.atende);
  const t0 = Date.now();
  await page.mouse.click(r.cx, r.cy);
  await page.waitForFunction(() => document.getElementById('galaxia').classList.contains('on'), { timeout: 8000 }).catch(() => { });
  console.log('    abriu em ' + (Date.now() - t0) + 'ms');
  await page.waitForTimeout(2500);

  console.log('  ', JSON.stringify(await page.evaluate(() => ({
    aberta: document.getElementById('galaxia').classList.contains('on'),
    contadorDaFicha: document.getElementById('det').textContent.replace(/\s+/g, ' ').trim().slice(0, 60),
    medidor: document.getElementById('medidor').textContent.replace(/\s+/g, ' '),
    planetasAlcancaveis: [...document.querySelectorAll('#orbe .pw')].every(el => {
      const p = el.querySelector('.pin'), q = p.getBoundingClientRect();
      const a = document.elementFromPoint(q.left + q.width / 2, q.top + q.height / 2);
      return a && p.contains(a);
    })
  }))));
  await page.screenshot({ path: 'scratchpad/shots_world/carga-' + nome.toLowerCase() + '.png' });
  console.log('  erros:', erros.length ? JSON.stringify(erros.slice(0, 5)) : '(nenhum)');
  await b.close();
  return erros.length;
}

(async () => {
  const ch = path.join(process.env.USERPROFILE, 'AppData/Local/ms-playwright/chromium-1232/chrome-win64/chrome.exe');
  const wk = path.join(process.env.USERPROFILE, 'AppData/Local/ms-playwright/webkit-2336/Playwright.exe');
  let e = 0;
  e += await roda('CHROMIUM', pw.chromium, ch);
  e += await roda('WEBKIT', pw.webkit, wk);
  console.log('\n>>> erros:', e);
})().catch(e => { console.error('FALHOU:', e); process.exit(1); });
