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
  await page.evaluate(() => {
    folders.length = 0;
    folders.push({ id: 'f_x', name: 'X', color: '#8b5cf6', parentId: null });
    const hj = new Date();
    for (let i = 0; i < 8; i++) {
      const id = addCard('nota ' + i, null, 0, 'texto', '', true, null, null, [], '', 'livre', false, 'f_x');
      const d = new Date(hj); d.setDate(d.getDate() - i);
      document.getElementById(id).dataset.quando = d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
    }
    saveHistory(); renderFolders();
  });
  await page.waitForTimeout(300);

  console.log('1) Esc a partir do Ano: ano -> sem -> mes -> fechado (3 escs)');
  await page.evaluate(() => { abrirCalendario(); _calAbrirAno(); });
  await page.waitForTimeout(500);
  const seq1 = [];
  for (let i = 0; i < 4; i++) {
    await page.keyboard.press('Escape');
    await page.waitForTimeout(200);
    seq1.push(await page.evaluate(() => {
      const ov = document.getElementById('calOverlay');
      return ov.classList.contains('on') ? ov.dataset.visao : 'FECHADO';
    }));
  }
  console.log('  ', JSON.stringify(seq1), '-- esperado: ["sem","mes","FECHADO","FECHADO"]');

  console.log('\n2) Esc a partir do Dia: dia -> mes -> fechado');
  await page.evaluate(() => { abrirCalendario(); _calAbrirDia(_calChave(new Date())); });
  await page.waitForTimeout(500);
  const seq2 = [];
  for (let i = 0; i < 3; i++) {
    await page.keyboard.press('Escape');
    await page.waitForTimeout(200);
    seq2.push(await page.evaluate(() => {
      const ov = document.getElementById('calOverlay');
      return ov.classList.contains('on') ? ov.dataset.visao : 'FECHADO';
    }));
  }
  console.log('  ', JSON.stringify(seq2), '-- esperado: ["mes","FECHADO","FECHADO"]');

  console.log('\n3) Esc no Fluxograma e na Orbita continua fechando com 1 tecla (sem regressao)');
  await page.evaluate(() => abrirFluxograma());
  await page.waitForTimeout(400);
  await page.keyboard.press('Escape');
  await page.waitForTimeout(200);
  const r3a = await page.evaluate(() => !document.getElementById('fcOverlay')?.classList.contains('on'));
  await page.evaluate(() => abrirOrbital());
  await page.waitForTimeout(500);
  await page.keyboard.press('Escape');
  await page.waitForTimeout(200);
  const r3b = await page.evaluate(() => !document.getElementById('orbOverlay')?.classList.contains('on'));
  console.log('  fluxograma fechou com 1 esc:', r3a, '| orbita fechou com 1 esc:', r3b);

  console.log('\n4) "Hoje" no Mes: pastilha cheia, contraste medido');
  await page.evaluate(() => { abrirCalendario(); _calHoje(); });
  await page.waitForTimeout(300);
  const r4 = await page.evaluate(() => {
    const hj = new Date();
    const k = hj.getFullYear() + '-' + String(hj.getMonth() + 1).padStart(2, '0') + '-' + String(hj.getDate()).padStart(2, '0');
    const cel = [..._calGradeEl.children].find(c => c.dataset.dia === k);
    const span = cel ? cel.querySelector('.cal-dnum span') : null;
    const cs = span ? getComputedStyle(span) : null;
    return { temHoje: cel ? cel.classList.contains('hoje') : false, largura: span ? span.getBoundingClientRect().width : 0, corTexto: cs ? cs.color : null };
  });
  console.log('  ', JSON.stringify(r4), '-- largura deve ser ~17px (pastilha), nao um tracinho');

  console.log('\n5) Vaga durante arrasto: nao deixa sobra, celula nao pula');
  const cid = await page.evaluate(() => {
    const id = document.querySelector('#cardsList .card[data-folder="f_x"]').id;
    return id;
  });
  const fitaBox = await page.evaluate((cid) => {
    const f = document.querySelector('.cal-fita[data-cid="' + cid + '"]');
    if (!f) return null;
    const r = f.getBoundingClientRect();
    return { x: r.left + r.width / 2, y: r.top + r.height / 2 };
  }, cid);
  if (fitaBox) {
    await page.mouse.move(fitaBox.x, fitaBox.y);
    await page.mouse.down();
    await page.mouse.move(fitaBox.x, fitaBox.y - 100, { steps: 8 });
    await page.waitForTimeout(80);
    const vagaExiste = await page.evaluate(() => !!document.querySelector('.cal-vaga'));
    await page.mouse.move(fitaBox.x + 200, fitaBox.y - 50, { steps: 5 });
    await page.mouse.up();
    await page.waitForTimeout(300);
    const vagaSobrou = await page.evaluate(() => !!document.querySelector('.cal-vaga'));
    console.log('  vaga existiu durante o arrasto:', vagaExiste, '| vaga sobrou depois:', vagaSobrou, '(deve ser false)');
  } else {
    console.log('  fita nao encontrada pra testar arrasto (ok se a celula tinha poucas notas visiveis)');
  }

  console.log('\n6) prefers-reduced-motion: sem animacao de abertura/pulso');
  await context.close();
  const context2 = await browser.newContext({ viewport: { width: 1200, height: 800 }, reducedMotion: 'reduce' });
  await context2.addInitScript(() => {
    localStorage.setItem('vox_mic_granted', '1'); localStorage.setItem('vox_onboarded', '1'); localStorage.setItem('vox_intro_seen', '1');
  });
  const page2 = await context2.newPage();
  await page2.goto('http://localhost:8010/index.html');
  await page2.waitForTimeout(400);
  const r6 = await page2.evaluate(() => {
    abrirCalendario();
    const ov = document.getElementById('calOverlay');
    return { temClasseAbrindo: ov.classList.contains('cal-abrindo'), reduzMovAtivo: _voxReduzMov() };
  });
  console.log('  ', JSON.stringify(r6), '-- reduzMovAtivo true, temClasseAbrindo false (guard funcionando)');
  await context2.close();

  console.log('\nerros de console/pagina:', erros.length ? JSON.stringify(erros.slice(0, 10)) : '(nenhum)');
  await browser.close();
}

(async () => {
  const chromiumExe = path.join(process.env.USERPROFILE, 'AppData/Local/ms-playwright/chromium-1232/chrome-win64/chrome.exe');
  const webkitExe = path.join(process.env.USERPROFILE, 'AppData/Local/ms-playwright/webkit-2336/Playwright.exe'); await roda('WEBKIT', pw.webkit, webkitExe);
})().catch(e => { console.error('FALHOU:', e); process.exit(1); });
