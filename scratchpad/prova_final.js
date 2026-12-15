// Prova ao vivo, no codigo ATUAL (pos-revert do Kimi, o que esta publicado
// agora): o passo "sem cor" existe? A varredura de tinta existe? Clicando
// de verdade, sem confiar so no diff do git.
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

  const versao = await page.evaluate(() => window.VOX_VERSION || document.querySelector('.ver')?.textContent || 'nao achei no DOM, checando variavel');
  console.log('versao carregada:', await page.evaluate(() => typeof VOX_VERSION !== 'undefined' ? VOX_VERSION : '???'));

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

  console.log('\n===== clicando de verdade, um toque de cada vez, ate dar a volta inteira =====');
  const passos = [];
  for (let i = 1; i <= 17; i++) {
    await page.mouse.click(dotBox.x, dotBox.y);
    await page.waitForTimeout(350); // deixa a animacao (soco/anel/varredura) terminar antes do proximo
    const f = await page.evaluate(() => ({ color: folders[0].color, contorno: !!folders[0].contorno }));
    passos.push(f);
  }
  passos.forEach((p, i) => console.log(`  clique ${i + 1}:`, JSON.stringify(p), p.color === null ? '  <<<<< SEM COR (o passo que o Rafa diz que nao existe)' : ''));
  const chegouNoVazio = passos.some(p => p.color === null);
  console.log('\nO ciclo passa pelo "sem cor" em algum momento?', chegouNoVazio ? 'SIM, no clique ' + (passos.findIndex(p => p.color === null) + 1) : 'NAO — isso seria um problema de verdade');

  console.log('\n===== a varredura de tinta ainda existe pra troca de cor real? =====');
  await page.evaluate(() => {
    folders[0].color = '#10b981'; folders[0].contorno = false; saveFolders(); renderFolders(); selectFolder('f_a');
    window.__varreu = 0;
    const orig = window._folderVarreDaBolinha;
    window._folderVarreDaBolinha = function (...a) { window.__varreu++; return orig.apply(this, a) };
  });
  await page.waitForTimeout(300);
  // dois cliques pra garantir que passa de "verde" pra "verde+contorno" pra "azul" (cor real muda no 2o)
  await page.mouse.click(dotBox.x, dotBox.y);
  await page.waitForTimeout(350);
  await page.mouse.click(dotBox.x, dotBox.y);
  await page.waitForTimeout(350);
  const varredura = await page.evaluate(() => ({ vezes: window.__varreu, corAgora: folders[0].color }));
  console.log('a funcao _folderVarreDaBolinha rodou?', JSON.stringify(varredura), varredura.vezes > 0 ? '(SIM, existe e roda)' : '(NAO RODOU — problema de verdade)');

  await page.screenshot({ path: 'scratchpad/fluxo-shots/prova_final.png' });
  await browser.close();
})().catch(e => { console.error('FALHOU:', e); process.exit(1) });
