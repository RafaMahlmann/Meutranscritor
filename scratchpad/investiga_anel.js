// Investigação a pedido do Rafa: "tecnicamente está lá, mas visualmente não
// aparece — tem alguma coisa sobrepondo". Checa TODAS as pecas de animacao
// (soco, anel, varredura) com computed style de verdade, nao so se a funcao
// foi chamada. Ativa E nao-ativa, com print em cada instante.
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
    folders.push({ id: 'f_a', name: 'Pasta Ativa', color: '#10b981', parentId: null });
    folders.push({ id: 'f_b', name: 'Pasta Parada', color: '#3b82f6', parentId: null });
    saveFolders(); renderFolders(); selectFolder('f_a');
  });
  await page.waitForTimeout(400);

  for (const alvo of [{ id: 'f_a', nome: 'ATIVA' }, { id: 'f_b', nome: 'NAO-ATIVA' }]) {
    console.log(`\n===== Pasta ${alvo.nome}: segurar 1s pra apagar =====`);
    const dotBox = await page.evaluate((id) => {
      const el = document.querySelector(`.folder-item[data-fid="${id}"] .folder-dot-btn`);
      const r = el.getBoundingClientRect();
      return { x: r.left + r.width / 2, y: r.top + r.height / 2 };
    }, alvo.id);

    await page.mouse.move(dotBox.x, dotBox.y);
    await page.mouse.down();

    // amostra o DOM em varios instantes do segurar + logo depois de soltar
    const instantes = [100, 300, 600, 900, 1050, 1150, 1250, 1400, 1600];
    for (const ms of instantes) {
      await page.waitForTimeout(ms === instantes[0] ? ms : ms - instantes[instantes.indexOf(ms) - 1]);
      if (ms === 1050) await page.mouse.up(); // solta logo depois do 1000ms do timer
      const estado = await page.evaluate((id) => {
        const el = document.querySelector(`.folder-item[data-fid="${id}"]`);
        const dot = el.querySelector('.folder-cor-dot');
        const anel = el.querySelector('.folder-dot-anel');
        const cs_dot = getComputedStyle(dot), cs_anel = getComputedStyle(anel);
        return {
          corDaPasta: folders.find(f => f.id === id).color,
          dot: { transform: cs_dot.transform, bg: cs_dot.backgroundColor, opacity: cs_dot.opacity, temClasseSoco: dot.classList.contains('soco') },
          anel: { classeAbre: anel.classList.contains('abre'), borderStyle: cs_anel.borderStyle, borderColor: cs_anel.borderColor, opacity: cs_anel.opacity, transform: cs_anel.transform },
          varredura: !!document.querySelector('.folder-pl-varre'),
          fcorInline: el.style.getPropertyValue('--fcor'),
        };
      }, alvo.id);
      console.log(`  t=${ms}ms:`, JSON.stringify(estado));
    }
    await page.screenshot({ path: `scratchpad/fluxo-shots/investiga_${alvo.nome}.png` });

    // reseta a cor pra proxima rodada
    await page.evaluate((id) => { folders.find(f => f.id === id).color = id === 'f_a' ? '#10b981' : '#3b82f6'; saveFolders(); renderFolders(); if (id === 'f_a') selectFolder('f_a') }, alvo.id);
    await page.waitForTimeout(300);
  }

  await browser.close();
})().catch(e => { console.error('FALHOU:', e); process.exit(1) });
