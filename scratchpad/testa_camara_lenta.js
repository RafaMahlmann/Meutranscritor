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
  const erros = [];
  page.on('pageerror', e => erros.push('pageerror: ' + e.message));
  page.on('console', m => { if (m.type() === 'error') erros.push('console: ' + m.text()); });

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

  console.log('===== 1) troca de cor na pasta ATIVA: varredura deve durar ~520ms =====');
  await page.mouse.click(dotBox.x, dotBox.y); // verde -> verde+contorno (mesma cor -> sem varredura, so plaqueta)
  await page.waitForTimeout(700);
  await page.mouse.click(dotBox.x, dotBox.y); // contorno -> azul (cor real muda -> dispara varredura)
  let ultimoT = 0;
  for (const ms of [0, 100, 250, 400, 550, 700]) {
    await page.waitForTimeout(ms - ultimoT);
    ultimoT = ms;
    const estado = await page.evaluate(() => {
      const pl = document.getElementById('folderPlaqueta');
      const v = pl.querySelector('.folder-pl-varre');
      const pluma = pl.querySelector('.folder-pl-pluma');
      return {
        temVarre: !!v,
        varreTransform: v ? getComputedStyle(v).transform : null,
        temPluma: !!pluma,
      };
    });
    console.log(`  +${ms}ms:`, JSON.stringify(estado));
  }

  console.log('\n===== 2) troca de cor na pasta NAO ativa (crossfade da plaqueta, ~340ms) =====');
  await page.evaluate(() => {
    folders.push({ id: 'f_b', name: 'Pasta B', color: '#f43f5e', parentId: null });
    saveFolders(); renderFolders();
  });
  await page.waitForTimeout(300);
  const dotBoxB = await page.evaluate(() => {
    const el = document.querySelector('.folder-item[data-fid="f_b"] .folder-dot-btn');
    const r = el.getBoundingClientRect();
    return { x: r.left + r.width / 2, y: r.top + r.height / 2 };
  });
  await page.mouse.click(dotBoxB.x, dotBoxB.y);
  await page.waitForTimeout(50);
  const semAtiva = await page.evaluate(() => {
    const el = document.querySelector('.folder-item[data-fid="f_b"]');
    return { existeAnel: !!el.querySelector('.folder-dot-anel.abre'), existeSoco: !!el.querySelector('.folder-cor-dot.soco') };
  });
  console.log('  soco/anel dispararam na pasta B (nao ativa):', JSON.stringify(semAtiva));

  console.log('\n===== 3) clique duplo rapido: cuidar de corrida (limpa varredura anterior) =====');
  await page.mouse.click(dotBox.x, dotBox.y);
  await page.waitForTimeout(80);
  await page.mouse.click(dotBox.x, dotBox.y);
  await page.waitForTimeout(600);
  const posRacaCheck = await page.evaluate(() => {
    const pl = document.getElementById('folderPlaqueta');
    return {
      varresSobrando: pl.querySelectorAll('.folder-pl-varre').length,
      plumasSobrando: pl.querySelectorAll('.folder-pl-pluma').length,
    };
  });
  console.log('  sobras depois de corrida de cliques (deve ser 0,0):', JSON.stringify(posRacaCheck));

  console.log('\nerros de console/pagina:', erros.length ? JSON.stringify(erros) : '(nenhum)');
  await page.screenshot({ path: 'scratchpad/fluxo-shots/camara_lenta_final.png' });
  await browser.close();
})().catch(e => { console.error('FALHOU:', e); process.exit(1) });
