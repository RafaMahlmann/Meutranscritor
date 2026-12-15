// O atalho de "segurar pra apagar" era do Kimi e foi revertido — agora
// "sem cor" so se chega pelo ciclo de toques (16 cliques). Testa o anel
// exatamente nesse caminho, o unico que existe na versao atual.
const path = require('path');
const pw = require('playwright-core');
const EXE = path.join(process.env.USERPROFILE, 'AppData/Local/ms-playwright/chromium-1232/chrome-win64/chrome.exe');

(async () => {
  const browser = await pw.chromium.launch({ executablePath: EXE });
  const context = await browser.newContext({ viewport: { width: 900, height: 600 } });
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
    folders.push({ id: 'f_a', name: 'Pasta Teste', color: '#10b981', parentId: null });
    saveFolders(); renderFolders(); selectFolder('f_a');
  });
  await page.waitForTimeout(300);
  const dotBox = await page.evaluate(() => {
    const el = document.querySelector('.folder-item[data-fid="f_a"] .folder-dot-btn');
    const r = el.getBoundingClientRect();
    return { x: r.left + r.width / 2, y: r.top + r.height / 2 };
  });

  // 15 cliques rapidos pra chegar perto do vazio (passo 16 de 17)
  for (let i = 1; i <= 15; i++) {
    await page.mouse.click(dotBox.x, dotBox.y);
    await page.waitForTimeout(340);
  }
  const antesDoUltimo = await page.evaluate(() => folders[0].color);
  console.log('cor antes do clique que vai apagar:', antesDoUltimo);

  // o clique 16: este e o que deveria ir pro "sem cor"
  await page.mouse.click(dotBox.x, dotBox.y);
  // amostra a animacao do anel quadro a quadro
  for (const ms of [0, 80, 150, 220, 300]) {
    await page.waitForTimeout(ms === 0 ? 40 : 80);
    const estado = await page.evaluate(() => {
      const el = document.querySelector('.folder-item[data-fid="f_a"]');
      const anel = el.querySelector('.folder-dot-anel');
      const cs = getComputedStyle(anel);
      return {
        corDaPasta: folders[0].color,
        anelBorderStyle: cs.borderStyle,
        anelBorderColor: cs.borderColor,
        anelOpacity: cs.opacity,
        anelFcorInline: anel.style.getPropertyValue('--fcor'),
      };
    });
    console.log(`  +${ms}ms:`, JSON.stringify(estado));
  }
  await page.screenshot({ path: 'scratchpad/fluxo-shots/anel_consertado.png' });
  await browser.close();
})().catch(e => { console.error('FALHOU:', e); process.exit(1) });
