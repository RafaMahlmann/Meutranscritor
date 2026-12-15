const path = require('path');
const pw = require('playwright-core');

async function cliqueReal(page, sel) {
  const p = await page.evaluate((s) => {
    const el = document.querySelector(s); if (!el) return null;
    const r = el.getBoundingClientRect();
    const cx = Math.round(r.left + r.width / 2), cy = Math.round(r.top + r.height / 2);
    const a = document.elementFromPoint(cx, cy);
    return { cx, cy, atende: a ? el.contains(a) : false };
  }, sel);
  if (!p) throw new Error('nao existe: ' + sel);
  if (!p.atende) throw new Error('coberto: ' + sel + ' ' + JSON.stringify(p));
  await page.mouse.click(p.cx, p.cy);
  return p;
}

async function roda(nome, tipo, exe, vp) {
  console.log('\n========== ' + nome + ' ' + vp.width + 'x' + vp.height + ' ==========');
  const browser = await tipo.launch({ executablePath: exe });
  const ctx = await browser.newContext({ viewport: vp, hasTouch: vp.width < 640 });
  await ctx.addInitScript(() => {
    localStorage.setItem('vox_mic_granted', '1'); localStorage.setItem('vox_onboarded', '1');
    localStorage.setItem('vox_intro_seen', '1'); localStorage.setItem('vox_lang', 'pt');
  });
  const page = await ctx.newPage();
  const erros = [];
  page.on('pageerror', e => erros.push('pageerror: ' + e.message));
  page.on('console', m => { if (m.type() === 'error') erros.push('console: ' + m.text()); });
  await page.goto('http://localhost:8010/index.html');
  await page.waitForTimeout(900);

  const antes = await page.evaluate(() => ({
    mundo: _mundoAtivo, cards: document.querySelectorAll('#cardsList .card:not(.proc-card)').length,
    historico: (JSON.parse(localStorage.getItem('vox_folders') || '[]') || []).length
  }));
  console.log('antes:', JSON.stringify(antes));

  console.log('a) abrir, tocar no "+", digitar nome e descricao, criar');
  await cliqueReal(page, '#worldChip');
  await page.waitForTimeout(1300);
  await cliqueReal(page, '#orbe .pw[data-id="__novo__"] .pin');
  await page.waitForTimeout(700);
  await page.fill('#inNome', 'Consultório');
  await page.fill('#inDesc', 'Só o que é de paciente.');
  await page.waitForTimeout(200);
  await cliqueReal(page, '#btCriar');
  await page.waitForTimeout(2600);

  const depois = await page.evaluate(() => ({
    mundo: _mundoAtivo, chip: document.getElementById('wcNome').textContent,
    cards: document.querySelectorAll('#cardsList .card:not(.proc-card)').length,
    registro: _mundosLista().map(m => m.id + ':' + m.nome + (m.desc ? ' (' + m.desc + ')' : ''))
  }));
  console.log('   ', JSON.stringify(depois));
  console.log('    mundo novo nasceu vazio:', depois.cards === 0, '| id diferente:', depois.mundo !== antes.mundo);

  console.log('b) criar uma pasta aqui dentro e conferir que ela NAO vaza pro mundo 1');
  await page.evaluate(() => {
    folders.push({ id: 'f_teste_mundo2', name: 'Pasta do consultorio', color: null, parentId: null });
    saveFolders(); renderFolders();
  });
  await page.waitForTimeout(300);
  console.log('   ', JSON.stringify(await page.evaluate(() => ({
    pastasAqui: folders.length,
    chaveCrua_m1: (JSON.parse(VOX_LS.get('vox_folders') || '[]') || []).length,
    chaveCrua_novo: (JSON.parse(VOX_LS.get('vox_folders__' + _mundoAtivo) || '[]') || []).length
  }))));

  console.log('c) voltar pro mundo 1 pelo painel');
  await cliqueReal(page, '#worldChip');
  await page.waitForTimeout(1400);
  const alvo = await page.evaluate(() => {
    const el = [...document.querySelectorAll('#orbe .pw')].find(p => p.dataset.id === 'm1');
    const b = el.querySelector('.pin').getBoundingClientRect();
    return { cx: Math.round(b.left + b.width / 2), cy: Math.round(b.top + b.height / 2) };
  });
  await page.mouse.click(alvo.cx, alvo.cy);      // 1o toque: seleciona
  await page.waitForTimeout(700);
  console.log('    painel:', await page.evaluate(() => document.getElementById('det').textContent.replace(/\s+/g, ' ').trim().slice(0, 70)));
  await cliqueReal(page, '#det .dbtn');           // botao "Entrar em ..."
  await page.waitForTimeout(3000);

  console.log('   ', JSON.stringify(await page.evaluate(() => {
    const c = document.querySelector('#cardsList .card:not(.proc-card)');
    const ta = c ? c.querySelector('textarea') : null;
    return {
      mundo: _mundoAtivo, chip: document.getElementById('wcNome').textContent,
      cards: document.querySelectorAll('#cardsList .card:not(.proc-card)').length,
      pastas: folders.length,
      texto: (ta ? ta.value : '').slice(0, 44)
    };
  })));

  // limpa o mundo de teste
  await page.evaluate(() => {
    const l = _mundosLista(); const novo = l.find(m => m.id !== 'm1');
    if (novo) { VOX_LS.rem('vox_folders__' + novo.id); _mundosSalvar(l.filter(m => m.id === 'm1')); }
  });

  console.log('\nerros:', erros.length ? JSON.stringify(erros.slice(0, 6)) : '(nenhum)');
  await browser.close();
  return erros.length;
}

(async () => {
  const ch = path.join(process.env.USERPROFILE, 'AppData/Local/ms-playwright/chromium-1232/chrome-win64/chrome.exe');
  const wk = path.join(process.env.USERPROFILE, 'AppData/Local/ms-playwright/webkit-2336/Playwright.exe');
  let e = 0;
  e += await roda('CHROMIUM', pw.chromium, ch, { width: 1200, height: 820 });
  e += await roda('WEBKIT celular', pw.webkit, wk, { width: 390, height: 780 });
  console.log('\n>>> erros totais:', e);
})().catch(e => { console.error('FALHOU:', e.message); process.exit(1); });
