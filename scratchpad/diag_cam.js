const path = require('path');
const pw = require('playwright-core');
const EXE = path.join(process.env.USERPROFILE, 'AppData/Local/ms-playwright/chromium-1232/chrome-win64/chrome.exe');

(async () => {
  const browser = await pw.chromium.launch({ executablePath: EXE });
  const context = await browser.newContext({ viewport: { width: 1320, height: 880 } });
  await context.addInitScript(() => {
    localStorage.setItem('vox_mic_granted', '1');
    localStorage.setItem('vox_onboarded', '1');
    localStorage.setItem('vox_intro_seen', '1');
  });
  const page = await context.newPage();
  await page.goto('http://localhost:8843/index.html');
  await page.waitForTimeout(400);

  await page.evaluate(() => {
    folders.length = 0;
    folders.push({ id: 'f_proj', name: 'Projetos', color: '#3b82f6', parentId: null });
    folders.push({ id: 'f_vox', name: 'Vox', color: '#3b82f6', parentId: 'f_proj' });
    folders.push({ id: 'f_casa', name: 'Casa', color: '#3b82f6', parentId: 'f_proj' });
    saveFolders();
    for (let i = 1; i <= 10; i++) addCard('Nota ' + i + ' com um texto de tamanho razoavel pra ocupar duas linhas na ficha.', null, 0, 'text', '', true, null, null, [], 'Nota ' + i, 'livre', false, 'f_proj');
    renderFolders();
    abrirOrbital(); _orbIrPara('f_proj');
  });
  await page.waitForTimeout(700);

  const snap = async (rotulo) => {
    const d = await page.evaluate(() => {
      const palco = document.getElementById('orbPalco').getBoundingClientRect();
      const nos = [...document.querySelectorAll('.orb-no')].map(n => {
        const r = n.getBoundingClientRect();
        return {
          nome: n.querySelector('.orb-no-rotulo').textContent,
          foco: n.classList.contains('orb-no-foco'),
          cx: Math.round(r.left + r.width / 2 - palco.left),
          cy: Math.round(r.top + r.height / 2 - palco.top),
          dentro: r.top >= palco.top - 1 && r.bottom <= palco.bottom + 1,
        };
      });
      return { camX: _orbCamX, camY: _orbCamY, camS: +_orbCamS.toFixed(3), palcoH: Math.round(palco.height), gaveta: _orbMuralEhGaveta(), nos };
    });
    console.log(rotulo, JSON.stringify(d, null, 1));
  };

  await snap('ANTES de abrir o mural:');
  await page.evaluate(() => _orbAbrirMural('f_proj'));
  await page.waitForTimeout(800);
  await snap('DEPOIS de abrir o mural:');

  await browser.close();
})().catch(e => { console.error('FALHOU:', e); process.exit(1); });
