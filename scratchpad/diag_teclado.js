const path = require('path');
const pw = require('playwright-core');
(async () => {
  const exe = path.join(process.env.USERPROFILE, 'AppData/Local/ms-playwright/chromium-1232/chrome-win64/chrome.exe');
  const b = await pw.chromium.launch({ executablePath: exe });
  const c = await b.newContext({ viewport: { width: 1200, height: 820 } });
  await c.addInitScript(() => {
    localStorage.setItem('vox_mic_granted', '1'); localStorage.setItem('vox_onboarded', '1');
    localStorage.setItem('vox_intro_seen', '1'); localStorage.setItem('vox_lang', 'pt');
  });
  const p = await c.newPage();
  await p.goto('http://localhost:8010/index.html'); await p.waitForTimeout(800);
  await p.evaluate(() => {
    _mundosSalvar([{ id: 'm1', nome: 'Meu espaço' }, { id: 'm2', nome: 'Consultório', desc: 'teste' }]);
    abrirGalaxia();
  });
  await p.waitForTimeout(1400);
  console.log('selId ao abrir:', await p.evaluate(() => selId));
  for (let i = 0; i < 8; i++) {
    await p.keyboard.press('Tab'); await p.waitForTimeout(400);
    console.log('  Tab ' + (i + 1) + ': ' + await p.evaluate(() => {
      const f = document.activeElement;
      const w = f && f.closest ? f.closest('.pw') : null;
      return 'foco=' + (w ? 'planeta:'+w.dataset.id : f.tagName+'.'+String(f.className||'').slice(0,22)) + ' | selId=' + selId +
        ' | ficha=' + det.textContent.replace(/\s+/g, ' ').trim().slice(0, 34);
    }));
  }
  await p.keyboard.press('Escape'); await p.waitForTimeout(600);
  console.log('Escape fecha:', await p.evaluate(() => !aberta));
  await b.close();
})().catch(e => { console.error('FALHOU:', e); process.exit(1); });
