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
    folders.push({ id: 'f_x', name: 'ProjetoX', color: '#8b5cf6', parentId: null });
    saveFolders(); renderFolders();
  });

  console.log('1) Tocar num dia do Mes abre a visao Dia daquele dia');
  await page.evaluate(() => abrirCalendario());
  await page.waitForTimeout(400);
  const diaAlvo = await page.evaluate(() => {
    const cel = document.querySelector('.cal-cel[data-dia]');
    const r = cel.getBoundingClientRect();
    return { dia: cel.dataset.dia, x: r.left + r.width / 2, y: r.top + r.height / 2 };
  });
  await page.mouse.click(diaAlvo.x, diaAlvo.y);
  await page.waitForTimeout(300);
  const r1 = await page.evaluate((diaEsperado) => ({
    diaVisivel: document.getElementById('calDia')?.classList.contains('on') ?? document.getElementById('calDia')?.style.display !== 'none',
    diaGradeExiste: !!document.getElementById('calDiaGrade'),
  }), diaAlvo.dia);
  console.log('  ', JSON.stringify(r1));

  console.log('\n2) Altura proporcional a duracao real do audio (medida, nao estimada)');
  const r2 = await page.evaluate(() => {
    const hj = new Date();
    const id = addCard('gravacao de 45 min', null, 0, 'gravacao', '', true, null, null, [], '', 'livre', false, 'f_x');
    document.getElementById(id).dataset.durAudio = String(45 * 60);
    document.getElementById(id).dataset.quando = _calChave(hj);
    document.getElementById(id).dataset.quandoHora = '10:00';
    saveHistory();
    _calAbrirDia ? _calAbrirDia(_calChave(hj)) : null;
    _calPintar();
    return { chave: _calChave(hj), id };
  });
  await page.waitForTimeout(300);
  const altura = await page.evaluate((id) => {
    const ev = document.querySelector('.cal-ev[data-cid="' + id + '"]') || document.querySelector('[data-cid="' + id + '"]');
    if (!ev) return null;
    const horaPx = _calHoraPx();
    return { alturaPx: ev.getBoundingClientRect().height, horaPx, esperadoAprox: 45 / 60 * horaPx };
  }, r2.id);
  console.log('  ', JSON.stringify(altura), '-- alturaPx deve ser proximo de esperadoAprox (45min de 60min = 0.75 * horaPx)');

  console.log('\n3) Arrastar um evento dentro do dia -- muda quandoHora, NAO toca em folder/durAudio');
  const antes3 = await page.evaluate((id) => {
    const c = document.getElementById(id);
    return { folder: c.dataset.folder, durAudio: c.dataset.durAudio, quandoHora: c.dataset.quandoHora };
  }, r2.id);
  const evRect = await page.evaluate((id) => {
    const ev = document.querySelector('[data-cid="' + id + '"]');
    const r = ev.getBoundingClientRect();
    return { x: r.left + r.width / 2, y: r.top + 5 };
  }, r2.id);
  if (evRect) {
    await page.mouse.move(evRect.x, evRect.y);
    await page.mouse.down();
    await page.mouse.move(evRect.x, evRect.y + 120, { steps: 8 });
    await page.waitForTimeout(80);
    await page.mouse.up();
    await page.waitForTimeout(300);
    const depois3 = await page.evaluate((id) => {
      const c = document.getElementById(id);
      return { folder: c.dataset.folder, durAudio: c.dataset.durAudio, quandoHora: c.dataset.quandoHora };
    }, r2.id);
    console.log('  antes:', JSON.stringify(antes3));
    console.log('  depois:', JSON.stringify(depois3), '-- folder e durAudio devem ser IDENTICOS, quandoHora pode ter mudado');
    console.log('  folder preservado:', antes3.folder === depois3.folder, '| durAudio preservado:', antes3.durAudio === depois3.durAudio);
  }

  console.log('\n4) SEM REGRESSAO: soltar janela flutuante sobre no de pasta no Fluxograma continua funcionando');
  await page.evaluate(() => { fecharCalendario(); });
  await page.waitForTimeout(200);
  const r4setup = await page.evaluate(() => {
    folders.push({ id: 'f_alvo', name: 'Alvo', color: '#10b981', parentId: null });
    const id = addCard('card pra arrastar no fluxograma', null, 0, 'texto', '', true, null, null, [], '', 'livre', false, '');
    saveFolders(); renderFolders();
    abrirFluxograma();
    return { id };
  });
  await page.waitForTimeout(500);
  const janela = await page.evaluate((id) => {
    _flAbrirCard(id, document.querySelector('.fc-new-card-btn'));
    return true;
  }, r4setup.id);
  await page.waitForTimeout(400);
  const handleENo = await page.evaluate((id) => {
    const win = document.getElementById('floatwin-' + id);
    const handle = win.querySelector('.drag-handle');
    const hr = handle.getBoundingClientRect();
    const no = document.querySelector('.fc-node[data-fc-id="f_alvo"]');
    const nr = no.getBoundingClientRect();
    return { hx: hr.left + hr.width / 2, hy: hr.top + hr.height / 2, nx: nr.left + nr.width / 2, ny: nr.top + nr.height / 2 };
  }, r4setup.id);
  await page.mouse.move(handleENo.hx, handleENo.hy);
  await page.mouse.down();
  await page.mouse.move((handleENo.hx + handleENo.nx) / 2, (handleENo.hy + handleENo.ny) / 2, { steps: 5 });
  await page.mouse.move(handleENo.nx, handleENo.ny, { steps: 5 });
  await page.waitForTimeout(100);
  await page.mouse.up();
  await page.waitForTimeout(300);
  const r4 = await page.evaluate((id) => document.getElementById(id).dataset.folder, r4setup.id);
  console.log('  folder depois de soltar sobre no "Alvo":', r4, '(esperado: f_alvo)');

  console.log('\n5) Soltar janela flutuante numa celula do Mes marca quando, sem tocar em folder');
  await page.evaluate(() => { fecharFluxograma(); abrirCalendario(); });
  await page.waitForTimeout(400);
  const r5setup = await page.evaluate(() => {
    const id = addCard('card pra soltar no mes', null, 0, 'texto', '', true, null, null, [], '', 'livre', false, 'f_x');
    saveFolders();
    _flAbrirCard(id, document.querySelector('.fc-new-card-btn'));
    return { id };
  });
  await page.waitForTimeout(400);
  const alvoCel = await page.evaluate((id) => {
    const win = document.getElementById('floatwin-' + id);
    const handle = win.querySelector('.drag-handle');
    const hr = handle.getBoundingClientRect();
    const cels = [...document.querySelectorAll('.cal-cel[data-dia]')];
    const cel = cels[10];
    const cr = cel.getBoundingClientRect();
    return { hx: hr.left + hr.width / 2, hy: hr.top + hr.height / 2, cx: cr.left + cr.width / 2, cy: cr.top + cr.height / 2, dia: cel.dataset.dia };
  }, r5setup.id);
  await page.mouse.move(alvoCel.hx, alvoCel.hy);
  await page.mouse.down();
  await page.mouse.move((alvoCel.hx + alvoCel.cx) / 2, (alvoCel.hy + alvoCel.cy) / 2, { steps: 5 });
  await page.mouse.move(alvoCel.cx, alvoCel.cy, { steps: 5 });
  await page.waitForTimeout(100);
  await page.mouse.up();
  await page.waitForTimeout(400);
  const r5 = await page.evaluate((id) => {
    const c = document.getElementById(id);
    return { quando: c.dataset.quando, folder: c.dataset.folder };
  }, r5setup.id);
  console.log('  ', JSON.stringify(r5), '-- quando deve ser', alvoCel.dia, ', folder deve continuar f_x');

  console.log('\nerros de console/pagina:', erros.length ? JSON.stringify(erros.slice(0, 15)) : '(nenhum)');
  await browser.close();
}

(async () => {
  const chromiumExe = path.join(process.env.USERPROFILE, 'AppData/Local/ms-playwright/chromium-1232/chrome-win64/chrome.exe');
  const webkitExe = path.join(process.env.USERPROFILE, 'AppData/Local/ms-playwright/webkit-2336/Playwright.exe'); await roda('WEBKIT', pw.webkit, webkitExe);
})().catch(e => { console.error('FALHOU:', e); process.exit(1); });
