const { webkit } = require('playwright-core');
const path = require('path');

(async () => {
  const wkPath = path.join(process.env.USERPROFILE, 'AppData/Local/ms-playwright/webkit-2336/Playwright.exe');
  const browser = await webkit.launch({ executablePath: wkPath });
  const context = await browser.newContext();
  await context.addInitScript(() => {
    localStorage.setItem('vox_mic_granted', '1');
    localStorage.setItem('vox_onboarded', '1');
    localStorage.setItem('vox_intro_seen', '1');
  });
  const page = await context.newPage();
  const errors = [];
  page.on('pageerror', e => errors.push('pageerror: ' + e.message));
  page.on('console', msg => { if (msg.type() === 'error' && !msg.text().includes('ServiceWorker') && !msg.text().includes('fetching the script')) errors.push('console: ' + msg.text()); });

  await page.goto('http://localhost:8843/index.html');
  await page.waitForTimeout(500);

  const setup = await page.evaluate(() => {
    folders.length = 0;
    folders.push({ id: 'f_seg', name: 'segurança informação', color: '#eab308', parentId: null });
    folders.push({ id: 'f_outra', name: 'Outra pasta', color: '#3b82f6', parentId: null });
    saveFolders();
    addCard('Conteudo real do card um, pra confirmar que renderiza.', null, 0, 'text', '', true, null, null, [], '', 'livre', false, 'f_seg');
    renderFolders();
    selectFolder('f_outra'); // ativa outra pasta, pra f_seg ficar folder-hidden
    return [...document.querySelectorAll('#cardsList .card[data-folder="f_seg"]')].map(c => ({ id: c.id, cls: c.className }));
  });
  console.log('setup (deve ter folder-hidden):', JSON.stringify(setup));

  const cardId = setup[0].id;

  // abre via orbita
  const orbitCheck = await page.evaluate((id) => {
    abrirOrbital();
    _orbFoco = 'f_seg';
    _fcListarCards('f_seg', 'segurança informação');
    _flAbrirCard(id, null);
    const card = document.getElementById(id);
    const win = card.closest('.float-window');
    return {
      emJanela: !!win,
      classesDentro: card.className,
      display: getComputedStyle(card).display,
      textoVisivel: card.querySelector('textarea')?.value || card.textContent.slice(0, 80),
    };
  }, cardId);
  console.log('dentro da janela flutuante (orbita):', JSON.stringify(orbitCheck, null, 2));

  const afterClose = await page.evaluate((id) => {
    _flFecharJanela(id);
    return new Promise(resolve => setTimeout(() => {
      resolve(document.getElementById(id).className);
    }, 300));
  }, cardId);
  console.log('depois de fechar (deve voltar folder-hidden):', afterClose);

  console.log('ERROS:', errors.length ? errors : 'nenhum');

  await browser.close();
})().catch(e => { console.error('FALHOU:', e); process.exit(1); });
