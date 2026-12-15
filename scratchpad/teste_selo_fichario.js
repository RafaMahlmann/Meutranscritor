const path = require('path');
const pw = require('playwright-core');

async function clicaSel(page, sel, rotulo) {
  const p = await page.evaluate((s) => {
    const el = document.querySelector(s); if (!el) return null;
    const r = el.getBoundingClientRect();
    const cx = Math.round(r.left + r.width / 2), cy = Math.round(r.top + r.height / 2);
    const a = document.elementFromPoint(cx, cy);
    return { cx, cy, atende: a ? el.contains(a) || a === el : false };
  }, sel);
  if (!p) return rotulo + ': NAO EXISTE';
  if (!p.atende) return rotulo + ': COBERTO em ' + p.cx + ',' + p.cy;
  return { cx: p.cx, cy: p.cy };
}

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

  console.log('  montando pastas com nota direta...');
  await page.evaluate(() => {
    folders.length = 0;
    folders.push({ id: 'f1', name: 'transcritor', color: '#10b981', parentId: null });
    folders.push({ id: 'f2', name: 'sem nada direto', color: null, parentId: null });
    saveFolders();
    addCard('nota 1 do transcritor', null, 0, 'texto', '', true, null, null, [], '', 'livre', false, 'f1');
    addCard('nota 2 do transcritor', null, 0, 'texto', '', true, null, null, [], '', 'livre', false, 'f1');
    // f2 fica de proposito sem nenhuma nota direta
    saveHistory(); renderFolders();
    abrirOrbital();
  });
  await page.waitForTimeout(1600);

  console.log('1) o selo aparece na pasta com nota, e NAO na sem nota');
  console.log('   ', JSON.stringify(await page.evaluate(() => {
    const els = [...document.querySelectorAll('.orb-no')];
    const acha = (nome) => els.find(e => (e.querySelector('.orb-no-rotulo') || {}).textContent === nome);
    const f1 = acha('transcritor'), f2 = acha('sem nada direto');
    const seloDe = (el) => el ? el.querySelector('.orb-selo') : null;
    const s1 = seloDe(f1), s2 = seloDe(f2);
    return {
      f1_seloVisivel: s1 ? getComputedStyle(s1).display !== 'none' : null,
      f1_numero: s1 ? s1.textContent : null,
      f2_seloVisivel: s2 ? getComputedStyle(s2).display !== 'none' : null
    };
  })));

  console.log('2) clique de verdade no selo do transcritor: abre SEM navegar (foco continua Tudo)');
  const focoAntes = await page.evaluate(() => _orbFoco);
  const alvo = await page.evaluate(() => {
    const els = [...document.querySelectorAll('.orb-no')];
    const f1 = els.find(e => (e.querySelector('.orb-no-rotulo') || {}).textContent === 'transcritor');
    const s = f1.querySelector('.orb-selo');
    const r = s.getBoundingClientRect();
    const cx = Math.round(r.left + r.width / 2), cy = Math.round(r.top + r.height / 2);
    const a = document.elementFromPoint(cx, cy);
    return { cx, cy, atende: a ? s.contains(a) || a === s : false };
  });
  console.log('   selo em', alvo.cx + ',' + alvo.cy, 'alcancavel=' + alvo.atende);
  await page.mouse.click(alvo.cx, alvo.cy);
  await page.waitForTimeout(1000);
  // 12/09/2026 -- desde os ficharios multiplos, o clique no selo NAO abre
  // mais o #orbMural singleton (esse continua sendo so o painel do modo
  // foco/navegacao): abre uma instancia propria em .orb-mural.fich-inst.
  // Ver scratchpad/teste_fichario_multiplo.js pro resto da bateria de N
  // ficharios ao mesmo tempo -- aqui so confere que UM selo continua
  // funcionando (abrir, arrastar, roda) do jeito de sempre.
  console.log('   ', JSON.stringify(await page.evaluate(() => {
    const inst = document.querySelector('.orb-mural.fich-inst');
    return {
      focoContinuaTudo: _orbFoco === null,
      instanciaAberta: !!(inst && inst.classList.contains('on')),
      titulo: (inst && inst.querySelector('.orb-mural-hd strong') || {}).textContent,
      contador: (inst && inst.querySelector('.orb-mural-n') || {}).textContent,
      temAlca: !!(inst && inst.querySelector('.orb-mural-alca'))
    };
  })));

  console.log('3) arrastar pela alca move o painel de verdade (coordenada medida)');
  const alca = await page.evaluate(() => {
    const inst = document.querySelector('.orb-mural.fich-inst');
    const a = inst.querySelector('.orb-mural-alca'); const r = a.getBoundingClientRect();
    const w = inst.getBoundingClientRect();
    return { cx: Math.round(r.left + r.width / 2), cy: Math.round(r.top + r.height / 2), wx: Math.round(w.left), wy: Math.round(w.top) };
  });
  await page.mouse.move(alca.cx, alca.cy);
  await page.mouse.down();
  await page.mouse.move(alca.cx + 180, alca.cy + 140, { steps: 8 });
  await page.mouse.up();
  await page.waitForTimeout(200);
  const depois = await page.evaluate(() => { const w = document.querySelector('.orb-mural.fich-inst').getBoundingClientRect(); return { wx: Math.round(w.left), wy: Math.round(w.top) }; });
  console.log('   antes', JSON.stringify({ x: alca.wx, y: alca.wy }), '-> depois', JSON.stringify(depois),
    '  moveu:', Math.abs(depois.wx - alca.wx) > 100 && Math.abs(depois.wy - alca.wy) > 100);

  console.log('4) roda do mouse EM CIMA do painel redimensiona SO ele; o mapa nao muda');
  const camAntes = await page.evaluate(() => _orbCamS);
  const centroPainel = await page.evaluate(() => { const r = document.querySelector('.orb-mural.fich-inst').getBoundingClientRect(); return { x: Math.round(r.left + r.width / 2), y: Math.round(r.top + r.height / 2) }; });
  await page.mouse.move(centroPainel.x, centroPainel.y);
  await page.mouse.wheel(0, -300);
  await page.waitForTimeout(150);
  console.log('   ', JSON.stringify({
    escalaPainel: await page.evaluate(() => getComputedStyle(document.querySelector('.orb-mural.fich-inst')).transform !== 'none'),
    camaraMudou: (await page.evaluate(() => _orbCamS)) !== camAntes
  }));

  console.log('5) roda FORA do painel continua fazendo zoom do mapa, como sempre');
  await page.mouse.move(80, 780);
  await page.mouse.wheel(0, -300);
  await page.waitForTimeout(150);
  console.log('   camara mudou (esperado true):', (await page.evaluate(() => _orbCamS)) !== camAntes);

  console.log('6) fechar o fichario do selo, e abrir pelo CENTRO: comportamento antigo do foco intacto (singleton #orbMural, sem arrastavel/selo)');
  await page.evaluate(() => _fichFecharTodos('orb'));
  await page.waitForTimeout(500);
  await page.evaluate(() => _orbFecharMural());
  await page.waitForTimeout(500);
  await page.evaluate(() => { _orbIrPara('f1'); });
  await page.waitForTimeout(700);
  await page.evaluate(() => { _orbTocar('f1'); }); // centro = toggle do mural, comportamento de sempre
  await page.waitForTimeout(700);
  console.log('   ', JSON.stringify(await page.evaluate(() => ({
    muralAberto: document.getElementById('orbMural').classList.contains('on'),
    temAlca: !!document.querySelector('#orbMural .orb-mural-alca'),
    arrastadoFlag: document.getElementById('orbMural').dataset.arrastado || null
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
