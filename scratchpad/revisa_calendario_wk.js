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

  console.log('1) Abrir o calendario, camada "aconteceu" populada a partir de dt real');
  const setup = await page.evaluate(() => {
    folders.length = 0;
    folders.push({ id: 'f_x', name: 'ProjetoX', color: '#8b5cf6', parentId: null });
    const hj = new Date();
    const idHoje = addCard('nota de hoje', null, 0, 'texto', '', true, null, null, [], '', 'livre', false, 'f_x');
    // um card arquivado, nao deve aparecer
    const idArq = addCard('nota arquivada', null, 0, 'texto', '', true, null, null, [], '', 'livre', false, '');
    document.getElementById(idArq).dataset.arch = '1';
    saveHistory(); renderFolders();
    return { idHoje, idArq, hoje: hj.getFullYear() + '-' + String(hj.getMonth() + 1).padStart(2, '0') + '-' + String(hj.getDate()).padStart(2, '0') };
  });
  await page.evaluate(() => abrirCalendario());
  await page.waitForTimeout(400);
  const r1 = await page.evaluate((hoje) => {
    const cel = [...document.querySelectorAll('.cal-cel')].find(c => c.dataset.dia === hoje);
    const pontos = cel ? [...cel.querySelectorAll('.cal-pt')].length : -1;
    const overlayAberto = document.getElementById('calOverlay')?.classList.contains('on');
    return { overlayAberto, pontosNoHoje: pontos, celExiste: !!cel };
  }, setup.hoje);
  console.log('  ', JSON.stringify(r1), '-- esperado: overlayAberto true, pontosNoHoje >= 1 (nota de hoje, NAO a arquivada)');

  console.log('\n2) Arrastar (via pointer events reais) uma fita pra outro dia -- so muda "quando", nao "folder"');
  const cid = await page.evaluate(() => {
    folders.push({ id: 'f_y', name: 'Y', color: '#10b981', parentId: null });
    const id = addCard('nota pra arrastar', null, 0, 'texto', '', true, null, null, [], '', 'livre', false, 'f_x');
    document.getElementById(id).dataset.quando = _calChave(new Date());
    saveHistory(); _calPintar();
    return id;
  });
  await page.waitForTimeout(300);
  const origem = await page.evaluate((cid) => {
    const fita = document.querySelector('.cal-fita[data-cid="' + cid + '"]');
    if (!fita) return null;
    const r = fita.getBoundingClientRect();
    return { x: r.left + r.width / 2, y: r.top + r.height / 2 };
  }, cid);
  console.log('  fita encontrada em:', JSON.stringify(origem));
  if (origem) {
    // pega uma celula de destino visivelmente diferente (ex: primeira celula da grade)
    const destino = await page.evaluate(() => {
      const cels = [...document.querySelectorAll('.cal-cel')];
      const alvo = cels[5]; // um dia qualquer, distante do inicio
      const r = alvo.getBoundingClientRect();
      return { x: r.left + r.width / 2, y: r.top + r.height / 2, dia: alvo.dataset.dia };
    });
    await page.mouse.move(origem.x, origem.y);
    await page.mouse.down();
    await page.mouse.move((origem.x + destino.x) / 2, (origem.y + destino.y) / 2, { steps: 5 });
    await page.mouse.move(destino.x, destino.y, { steps: 5 });
    await page.waitForTimeout(100);
    await page.mouse.up();
    await page.waitForTimeout(300);
    const r2 = await page.evaluate((cid) => {
      const c = document.getElementById(cid);
      return { quando: c.dataset.quando, folder: c.dataset.folder };
    }, cid);
    console.log('  depois do arrasto:', JSON.stringify(r2), 'destino esperado:', destino.dia, '-- folder deve continuar f_x');
  }

  console.log('\n3) Bug da duracao do audio: dataset.durAudio gravado (fromRec=true simulado)');
  const r3 = await page.evaluate(() => {
    const antes = _durAudioProxCard;
    _armarDurAudio(777);
    const id = addCard('audio de teste', null, 0, 'gravacao', '', true, null, null, [], '', 'livre', false, '');
    const durGravada = document.getElementById(id).dataset.durAudio;
    // um card de TEXTO logo depois nao deve roubar nada (bandeira ja foi zerada)
    _armarDurAudio(333);
    const idTexto = addCard('texto qualquer', null, 0, 'texto', '', true, null, null, [], '', 'livre', false, '');
    const durTexto = document.getElementById(idTexto).dataset.durAudio;
    return { durGravada, durTexto, bandeiraFinal: _durAudioProxCard };
  });
  console.log('  ', JSON.stringify(r3), '-- durGravada deve ser "777", durTexto deve ser undefined (texto nao gasta a bandeira)');

  console.log('\n4) Exportar .ics -- gera arquivo valido com escapes corretos');
  const r4 = await page.evaluate(() => {
    folders.length = folders.length; // no-op, so pra clareza
    const id = addCard('Reunião: preço é R$ 100; ok, "tá" combinado', null, 0, 'texto', '', true, null, null, [], '', 'livre', false, '');
    document.getElementById(id).dataset.quando = '2026-09-15';
    const cards = [document.getElementById(id)];
    const ics = _calMontarIcs(cards);
    const linhas = ics.split('\r\n');
    const linhaMaisLonga = Math.max(...linhas.map(l => new TextEncoder().encode(l).length));
    return {
      temBeginVCalendar: ics.includes('BEGIN:VCALENDAR'),
      temDtstartDate: ics.includes('DTSTART;VALUE=DATE:20260915'),
      temDtendExclusivo: ics.includes('DTEND;VALUE=DATE:20260916'),
      temCRLF: ics.includes('\r\n'),
      linhaMaisLonga,
      temPontoEVirgulaEscapado: ics.includes('preço é R\\$ 100\\;') || ics.includes('R$ 100\\;'),
    };
  });
  console.log('  ', JSON.stringify(r4, null, 2), '-- linhaMaisLonga deve ser <= 75');

  console.log('\n5) Fechar o calendario nao deixa nada travado; Fluxograma/Orbita continuam ok');
  await page.evaluate(() => fecharCalendario());
  await page.waitForTimeout(200);
  const r5a = await page.evaluate(() => document.getElementById('calOverlay')?.classList.contains('on'));
  await page.evaluate(() => abrirFluxograma());
  await page.waitForTimeout(400);
  const r5b = await page.evaluate(() => document.getElementById('fcOverlay')?.classList.contains('on'));
  await page.evaluate(() => { fecharFluxograma(); abrirOrbital(); });
  await page.waitForTimeout(500);
  const r5c = await page.evaluate(() => document.getElementById('orbOverlay')?.classList.contains('on'));
  console.log('  calendario fechado:', !r5a, '| fluxograma abre:', r5b, '| orbita abre:', r5c);

  console.log('\nerros de console/pagina:', erros.length ? JSON.stringify(erros.slice(0, 10)) : '(nenhum)');
  await browser.close();
}

(async () => {
  const chromiumExe = path.join(process.env.USERPROFILE, 'AppData/Local/ms-playwright/chromium-1232/chrome-win64/chrome.exe');
  const webkitExe = path.join(process.env.USERPROFILE, 'AppData/Local/ms-playwright/webkit-2336/Playwright.exe'); await roda('WEBKIT', pw.webkit, webkitExe);
})().catch(e => { console.error('FALHOU:', e); process.exit(1); });
