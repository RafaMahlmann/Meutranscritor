const path = require('path');
const pw = require('playwright-core');

async function roda(nome, browserType, exePath) {
  console.log(`\n========== ${nome} ==========`);
  const browser = await browserType.launch({ executablePath: exePath, args: browserType.name() === 'chromium' ? ['--use-fake-ui-for-media-stream', '--use-fake-device-for-media-stream'] : [] });
  const context = await browser.newContext({ viewport: { width: 1200, height: 800 }, permissions: browserType.name() === 'chromium' ? ['microphone'] : [] });
  await context.addInitScript(() => {
    localStorage.setItem('vox_mic_granted', '1');
    localStorage.setItem('vox_onboarded', '1');
    localStorage.setItem('vox_intro_seen', '1');
    localStorage.setItem('vox_cfg', JSON.stringify({ provider: 'groqwhisper', apiKeyGroq: 'gsk_teste', lang: 'pt' }));
  });
  const page = await context.newPage();
  const erros = [];
  page.on('pageerror', e => erros.push('pageerror: ' + e.message));
  page.on('console', m => { if (m.type() === 'error') erros.push('console: ' + m.text()); });
  await context.route('**api.groq.com**', route => route.fulfill({ status: 200, contentType: 'text/plain', body: 'transcrito' }));

  await page.goto('http://localhost:8010/index.html');
  await page.waitForTimeout(400);
  await page.evaluate(() => {
    folders.length = 0;
    folders.push({ id: 'f_a', name: 'Trabalho', color: '#10b981', parentId: null });
    folders.push({ id: 'f_a_sub', name: 'Projetos', color: '#10b981', parentId: 'f_a' });
    folders.push({ id: 'f_b', name: 'Pessoal', color: '#eab308', parentId: null });
    addCard('card existente', null, 0, 'texto', '', true, null, null, [], '', 'livre', false, 'f_a');
    saveFolders(); folderExpanded.add('f_a'); saveFolders(); renderFolders();
  });
  await page.waitForTimeout(300);

  console.log('\n1) REGRESSAO: Fluxograma renderiza igual, expandir/recolher, contagem de cards');
  await page.evaluate(() => abrirFluxograma());
  await page.waitForTimeout(500);
  const r1 = await page.evaluate(() => {
    const nos = document.querySelectorAll('.fc-node');
    const trabalho = document.querySelector('.fc-node[data-fc-id="f_a"]');
    return { totalNos: nos.length, trabalhoExiste: !!trabalho, temTexto: trabalho ? trabalho.textContent.includes('Trabalho') : false };
  });
  console.log('  ', JSON.stringify(r1), '-- esperado: 3+ nos, Trabalho existe e legivel');
  const btnFit = await page.$('#fcOverlay .fc-fit-btn');
  await btnFit.click();
  await page.waitForTimeout(300);
  const semErroAoEnquadrar = erros.length;
  console.log('  enquadrar sem erro:', semErroAoEnquadrar === 0);

  console.log('\n2) MENU DE CONTEXTO: botao direito num no cria FILHO');
  const noTrabalho = await page.evaluate(() => {
    const el = document.querySelector('.fc-node[data-fc-id="f_a"]');
    const r = el.getBoundingClientRect();
    return { x: r.left + r.width / 2, y: r.top + r.height / 2 };
  });
  await page.mouse.click(noTrabalho.x, noTrabalho.y, { button: 'right' });
  await page.waitForTimeout(200);
  const menuAberto = await page.evaluate(() => {
    const m = document.querySelector('.mapa-menu');
    return { existe: !!m, cabecalho: m?.querySelector('.mapa-menu-cab')?.textContent };
  });
  console.log('  menu:', JSON.stringify(menuAberto), '-- cabecalho deve dizer "dentro de Trabalho"');
  const itemCriar = await page.evaluate(() => {
    const alvo = [...document.querySelectorAll('.mapa-menu [role="menuitem"]')].find(e => /pasta aqui dentro/i.test(e.textContent || ''));
    if (!alvo) return null;
    const r = alvo.getBoundingClientRect();
    return { x: r.left + r.width / 2, y: r.top + r.height / 2, texto: alvo.textContent.trim().slice(0, 40) };
  });
  console.log('  item de criar encontrado:', JSON.stringify(itemCriar));
  if (itemCriar) {
    await page.mouse.click(itemCriar.x, itemCriar.y);
    await page.waitForTimeout(250);
    const campoNome = await page.evaluate(() => {
      const inp = document.activeElement;
      return inp && (inp.tagName === 'INPUT' || inp.isContentEditable) ? { tag: inp.tagName, ce: inp.isContentEditable } : null;
    });
    console.log('  campo de nome com foco depois de clicar em criar:', JSON.stringify(campoNome));
    if (campoNome) {
      await page.keyboard.type('Contratos');
      const antesDeEnter = { isRec: await page.evaluate(() => isRec) };
      await page.keyboard.press('Enter');
      await page.waitForTimeout(400);
      const depoisDeEnter = await page.evaluate(() => ({ isRec: isRec, existeFilha: folders.some(f => f.name === 'Contratos' && f.parentId === 'f_a') }));
      console.log('  ANTES de Enter isRec:', antesDeEnter.isRec, '| DEPOIS:', JSON.stringify(depoisDeEnter), '-- isRec deve continuar false, existeFilha deve ser true');
    }
  }

  console.log('\n3) MENU no VAZIO cria pasta de primeiro nivel');
  const vazio = await page.evaluate(() => {
    const w = document.getElementById('fcCanvasWrap').getBoundingClientRect();
    return { x: w.left + w.width - 150, y: w.top + 150 };
  });
  await page.mouse.click(vazio.x, vazio.y, { button: 'right' });
  await page.waitForTimeout(200);
  const itemNovaRaiz = await page.evaluate(() => {
    const alvo = [...document.querySelectorAll('.mapa-menu [role="menuitem"]')].find(e => /nova pasta|pasta aqui/i.test(e.textContent || ''));
    if (!alvo) return null;
    const r = alvo.getBoundingClientRect();
    return { x: r.left + r.width / 2, y: r.top + r.height / 2, texto: alvo.textContent.trim() };
  });
  console.log('  item de nova pasta raiz encontrado:', !!itemNovaRaiz);
  if (itemNovaRaiz) {
    await page.mouse.click(itemNovaRaiz.x, itemNovaRaiz.y);
    await page.waitForTimeout(250);
    await page.keyboard.type('Financas');
    await page.keyboard.press('Enter');
    await page.waitForTimeout(400);
    const raizCriada = await page.evaluate(() => folders.some(f => f.name === 'Financas' && !f.parentId));
    console.log('  pasta de primeiro nivel criada:', raizCriada);
  }

  console.log('\n4) ESC cancela sem criar nada');
  await page.mouse.click(noTrabalho.x, noTrabalho.y, { button: 'right' });
  await page.waitForTimeout(200);
  const totalAntesEsc = await page.evaluate(() => folders.length);
  const itemCriar2 = await page.evaluate(() => {
    const alvo = [...document.querySelectorAll('.mapa-menu [role="menuitem"]')].find(e => /pasta aqui dentro/i.test(e.textContent || ''));
    if (!alvo) return null;
    const r = alvo.getBoundingClientRect();
    return { x: r.left + r.width / 2, y: r.top + r.height / 2 };
  });
  if (itemCriar2) {
    await page.mouse.click(itemCriar2.x, itemCriar2.y);
    await page.waitForTimeout(200);
    await page.keyboard.press('Escape');
    await page.waitForTimeout(200);
  }
  const totalDepoisEsc = await page.evaluate(() => folders.length);
  console.log('  antes ESC:', totalAntesEsc, 'depois ESC:', totalDepoisEsc, '-- devem ser iguais');

  console.log('\n5) BROTO: existe e clicavel, cria filho');
  const broto = await page.evaluate(() => {
    const el = document.querySelector('.fc-node[data-fc-id="f_b"] [class*="broto"], .fc-node[data-fc-id="f_b"] .fc-node-broto, .fc-node[data-fc-id="f_b"] button');
    if (!el) return null;
    const r = el.getBoundingClientRect();
    return { x: r.left + r.width / 2, y: r.top + r.height / 2, w: r.width, h: r.height, cls: el.className };
  });
  console.log('  broto encontrado:', JSON.stringify(broto));

  console.log('\nerros de console/pagina:', erros.length ? JSON.stringify(erros.slice(0, 10)) : '(nenhum)');
  await page.screenshot({ path: `scratchpad/revisa-mapa-${nome.toLowerCase()}.png` });
  await browser.close();
}

(async () => {
  const chromiumExe = path.join(process.env.USERPROFILE, 'AppData/Local/ms-playwright/chromium-1232/chrome-win64/chrome.exe');
  await roda('CHROMIUM', pw.chromium, chromiumExe);
})().catch(e => { console.error('FALHOU:', e); process.exit(1); });
