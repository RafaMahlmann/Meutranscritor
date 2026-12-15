const path = require('path');
const pw = require('playwright-core');

(async () => {
  const exe = path.join(process.env.USERPROFILE, 'AppData/Local/ms-playwright/chromium-1232/chrome-win64/chrome.exe');
  const browser = await pw.chromium.launch({ executablePath: exe });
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
  await page.evaluate(() => {
    folders.length = 0;
    for (let i = 0; i < 6; i++) folders.push({ id: 'f_' + i, name: 'Pasta ' + i, color: null, parentId: null });
    saveFolders(); renderFolders();
    abrirFluxograma();
  });
  await page.waitForTimeout(600);

  const wrap = await page.evaluate(() => {
    const w = document.getElementById('fcCanvasWrap');
    const r = w.getBoundingClientRect();
    return { left: r.left, top: r.top, width: r.width, height: r.height };
  });
  console.log('fcCanvasWrap rect:', JSON.stringify(wrap));

  // ponto BEM longe de qualquer no de pasta -- canto inferior direito do canvas vazio
  const px = wrap.left + wrap.width - 80;
  const py = wrap.top + wrap.height - 80;

  const oQueTemAli = await page.evaluate(([x, y]) => {
    const el = document.elementFromPoint(x, y);
    const cadeia = [];
    let cur = el;
    while (cur && cadeia.length < 6) {
      cadeia.push({ tag: cur.tagName, cls: cur.className && cur.className.baseVal !== undefined ? cur.className.baseVal : cur.className, draggable: cur.draggable, id: cur.id });
      cur = cur.parentElement;
    }
    const cs = el ? getComputedStyle(el) : null;
    return { cadeia, cursor: cs ? cs.cursor : null, touchAction: cs ? cs.touchAction : null };
  }, [px, py]);
  console.log('elemento no ponto de clique (longe de qualquer pasta):', JSON.stringify(oQueTemAli, null, 2));

  const posAntes = await page.evaluate(() => ({ x: _fcX, y: _fcY }));
  console.log('posicao do canvas ANTES:', JSON.stringify(posAntes));

  // Arrasto real via CDP mouse (nao via dispatchEvent) -- pra reproduzir
  // exatamente o que o SO/navegador faz num arrasto de verdade, incluindo
  // qualquer drag nativo de HTML5 que o clique possa disparar sem querer.
  await page.mouse.move(px, py);
  await page.mouse.down();
  const passos = [];
  for (let i = 1; i <= 10; i++) {
    await page.mouse.move(px, py - i * 15, { steps: 3 });
    await page.waitForTimeout(40);
    const estado = await page.evaluate(() => ({
      x: _fcX, y: _fcY, panAtivo: _fcPanAtivo, pointers: _fcPointers.size,
    }));
    passos.push(estado);
  }
  await page.mouse.up();
  await page.waitForTimeout(200);
  const posDepois = await page.evaluate(() => ({ x: _fcX, y: _fcY, panAtivo: _fcPanAtivo, pointers: _fcPointers.size }));

  console.log('passos do arrasto (deveria variar y suavemente):');
  passos.forEach((p, i) => console.log(`  passo ${i + 1}:`, JSON.stringify(p)));
  console.log('posicao DEPOIS de soltar:', JSON.stringify(posDepois));

  const moveuDeVerdade = posDepois.y !== posAntes.y;
  console.log('\nMOVEU O CANVAS:', moveuDeVerdade, '(esperado: true, com Y diferente de', posAntes.y, ')');

  // repete o gesto mais 2x pra ver se e inconsistente como o Rafa descreveu
  for (let rodada = 2; rodada <= 3; rodada++) {
    await page.mouse.move(px, py);
    await page.mouse.down();
    await page.mouse.move(px - 100, py + 50, { steps: 8 });
    await page.waitForTimeout(150);
    const meio = await page.evaluate(() => ({ x: _fcX, y: _fcY, panAtivo: _fcPanAtivo }));
    await page.mouse.up();
    await page.waitForTimeout(100);
    const fim = await page.evaluate(() => ({ x: _fcX, y: _fcY, panAtivo: _fcPanAtivo }));
    console.log(`\nrodada ${rodada}: meio=${JSON.stringify(meio)} fim=${JSON.stringify(fim)}`);
  }

  await page.screenshot({ path: 'scratchpad/pan_fluxograma_teste.png' });
  console.log('\nerros de console/pagina:', erros.length ? JSON.stringify(erros) : '(nenhum)');
  await browser.close();
})().catch(e => { console.error('FALHOU:', e); process.exit(1); });
