const path = require('path');
const pw = require('playwright-core');

async function roda(nome, browserType, exePath) {
  console.log(`\n========== ${nome} ==========`);
  const browser = await browserType.launch({ executablePath: exePath });
  const context = await browser.newContext({ viewport: { width: 1100, height: 700 } });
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
    folders.push({ id: 'f_0', name: 'Pasta 0', color: '#10b981', parentId: null });
    folders.push({ id: 'f_1', name: 'Pasta 1', color: '#eab308', parentId: null });
    saveFolders(); renderFolders(); selectFolder('f_0');
  });
  await page.waitForTimeout(300);

  console.log('1) Fluxograma: botao novo cria card + janela flutuante');
  await page.evaluate(() => abrirFluxograma());
  await page.waitForTimeout(400);
  const btnFx = await page.$('.fc-new-card-btn');
  console.log('  botao existe:', !!btnFx);
  await btnFx.click();
  await page.waitForTimeout(400);
  const r1 = await page.evaluate(() => {
    const wins = [...document.querySelectorAll('.float-window')];
    const win = wins[wins.length - 1];
    const cid = win ? win.id.replace('floatwin-', '') : null;
    const card = cid ? document.getElementById(cid) : null;
    return {
      temJanela: !!win,
      folder: card ? card.dataset.folder : null,
      textareaVazio: card ? card.querySelector('textarea').value === '' : null,
      focoNoTextarea: card ? document.activeElement === card.querySelector('textarea') : null,
    };
  });
  console.log('  ', JSON.stringify(r1), '-- folder deve ser f_0 (pasta aberta), textarea vazio, foco nele');

  console.log('\n2) Arrastar essa janela ate a Pasta 1 (nao ativa) via mouse real');
  const noPasta1 = await page.evaluate(() => {
    const no = document.querySelector('.fc-node[data-fc-id="f_1"]');
    const r = no.getBoundingClientRect();
    return { x: r.left + r.width / 2, y: r.top + r.height / 2 };
  });
  const handle = await page.$('.float-window .drag-handle');
  const hb = await handle.boundingBox();
  await page.mouse.move(hb.x + hb.width / 2, hb.y + hb.height / 2);
  await page.mouse.down();
  await page.mouse.move(noPasta1.x, noPasta1.y, { steps: 12 });
  await page.mouse.up();
  await page.waitForTimeout(400);
  const r2 = await page.evaluate(() => {
    const wins = [...document.querySelectorAll('.float-window')];
    const contador = document.querySelector('.fc-node[data-fc-id="f_1"] .fc-node-count, .fc-node[data-fc-id="f_1"] [class*=count]')?.textContent || '(nao achei o span de contagem, ver manual)';
    return { janelaFechou: wins.length === 0, contadorPasta1: contador };
  });
  console.log('  ', JSON.stringify(r2));
  const r2b = await page.evaluate(() => {
    // confirma via dado bruto, independente de onde o numero fica no HTML
    const cards = [...document.querySelectorAll('#cardsList .card')];
    const doF1 = cards.filter(c => c.dataset.folder === 'f_1').length;
    return { cardsNaF1: doF1 };
  });
  console.log('  ', JSON.stringify(r2b), '-- deve ser 1 (o card criado + arrastado)');

  console.log('\n3) Os tres botoes antigos continuam funcionando no Fluxograma');
  const fitBtn = await page.$('#fcOverlay .fc-fit-btn');
  const closeBtn = await page.$('#fcOverlay .fc-close-btn');
  const floatBtn = await page.$('#fcOverlay .fc-float-toggle-btn');
  console.log('  existem:', JSON.stringify({ fitBtn: !!fitBtn, closeBtn: !!closeBtn, floatBtn: !!floatBtn }));
  await floatBtn.click(); await page.waitForTimeout(200);
  await floatBtn.click(); await page.waitForTimeout(200);
  await fitBtn.click(); await page.waitForTimeout(200);
  await closeBtn.click(); await page.waitForTimeout(200);
  const fechou = await page.evaluate(() => !document.getElementById('fcOverlay')?.classList.contains('on'));
  console.log('  fechou depois do X:', fechou);

  console.log('\n4) Orbita: mesmo fluxo (criar + arrastar)');
  await page.evaluate(() => abrirOrbital());
  await page.waitForTimeout(500);
  const btnOrb = await page.$('#orbOverlay .fc-new-card-btn');
  await btnOrb.click();
  await page.waitForTimeout(400);
  const r3 = await page.evaluate(() => {
    const win = document.querySelector('.float-window');
    const cid = win ? win.id.replace('floatwin-', '') : null;
    const card = cid ? document.getElementById(cid) : null;
    return { temJanela: !!win, folder: card ? card.dataset.folder : null };
  });
  console.log('  ', JSON.stringify(r3));
  const noOrbPasta1 = await page.evaluate(() => {
    const no = document.querySelector('.orb-no[data-orb-id="f_1"]');
    if (!no) return null;
    const r = no.getBoundingClientRect();
    return { x: r.left + r.width / 2, y: r.top + r.height / 2 };
  });
  if (noOrbPasta1) {
    const handle2 = await page.$('.float-window .drag-handle');
    const hb2 = await handle2.boundingBox();
    await page.mouse.move(hb2.x + hb2.width / 2, hb2.y + hb2.height / 2);
    await page.mouse.down();
    await page.mouse.move(noOrbPasta1.x, noOrbPasta1.y, { steps: 12 });
    await page.mouse.up();
    await page.waitForTimeout(400);
    const r4 = await page.evaluate(() => {
      const cards = [...document.querySelectorAll('#cardsList .card')];
      return { cardsNaF1Total: cards.filter(c => c.dataset.folder === 'f_1').length };
    });
    console.log('  depois de arrastar na orbita:', JSON.stringify(r4), '-- deve ser 2 agora (1 do fluxograma + 1 da orbita)');
  } else {
    console.log('  no da Pasta 1 nao encontrado na orbita (ok se o layout ainda nao assentou)');
  }

  const orbFit = await page.$('#orbOverlay .fc-fit-btn');
  const orbClose = await page.$('#orbOverlay .fc-close-btn');
  await orbFit.click(); await page.waitForTimeout(200);
  await orbClose.click(); await page.waitForTimeout(200);

  console.log('\nerros de console/pagina:', erros.length ? JSON.stringify(erros) : '(nenhum)');
  await browser.close();
}

(async () => {
  const chromiumExe = path.join(process.env.USERPROFILE, 'AppData/Local/ms-playwright/chromium-1232/chrome-win64/chrome.exe');
  const webkitExe = path.join(process.env.USERPROFILE, 'AppData/Local/ms-playwright/webkit-2336/Playwright.exe');
  await roda('CHROMIUM', pw.chromium, chromiumExe);
  await roda('WEBKIT', pw.webkit, webkitExe);
})().catch(e => { console.error('FALHOU:', e); process.exit(1); });
