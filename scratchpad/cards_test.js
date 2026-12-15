const { webkit, chromium } = require('playwright-core');
const url = 'file:///C:/Users/xrafa/Programas/Meutranscritor/index.html';

// Não renomeia o id do card depois de criado — addCard já grava o id
// gerado dentro dos onclick="...('id')" do HTML; trocar o atributo depois
// deixa esses onclick apontando pra um id que não existe mais (achado
// testando: o clique no chevron virava no-op silencioso).
async function seed(page) {
  await page.evaluate(() => {
    document.getElementById('micOverlay')?.remove();
    if (typeof closeIntroVideo === 'function') closeIntroVideo();
    document.getElementById('vintroOverlay')?.remove();
    localStorage.removeItem('vox_fontsize');
    folders.length = 0;
    folders.push({ id: 'f1', name: 'Testes', color: '#4fd6a0', parentId: null });
    saveFolders();
    addCard('Texto curto de teste.', null, 0, 'texto', 'whisper', false, null, null, [], 'Card 1', 'livre', false, 'f1');
    addCard(Array(20).fill('linha de texto bem grande pra testar quebra e clamp ').join('\n'), null, 0, 'texto', 'whisper', false, null, null, [], 'Card 2', 'livre', false, 'f1');
    renderFolders();
  });
  const ids = await page.evaluate(() => {
    const cards = [...document.querySelectorAll('#cardsList .card')];
    return {
      c1: cards.find(c => c.dataset.sessionName === 'Card 1')?.id,
      c2: cards.find(c => c.dataset.sessionName === 'Card 2')?.id,
    };
  });
  return ids;
}

async function run(engineName, engine, ctxOpts, label) {
  const browser = await engine.launch();
  const context = await browser.newContext({ viewport: ctxOpts.viewport, hasTouch: ctxOpts.hasTouch, isMobile: ctxOpts.hasTouch });
  const page = await context.newPage();
  const errors = [];
  page.on('pageerror', e => errors.push('pageerror: ' + e.message));
  page.on('console', msg => { if (msg.type() === 'error' && !/ServiceWorker|Content Security Policy|Fetch API|manifest/i.test(msg.text())) errors.push('console: ' + msg.text()); });
  await page.goto(url, { waitUntil: 'domcontentloaded', timeout: 15000 });
  await page.waitForTimeout(400);
  const { c1, c2 } = await seed(page);

  const out = { c1, c2 };
  const step = async (label2, fn) => { try { out[label2] = await fn(); } catch (e) { out[label2] = 'ERRO: ' + e.message; } };

  await step('pointer_coarse', () => page.evaluate(() => window.matchMedia('(pointer:coarse)').matches));
  await step('cf_sz_inicial', () => page.evaluate(() => getComputedStyle(document.documentElement).getPropertyValue('--cf-sz').trim()));

  await step('card_sem_tarja', () => page.evaluate((id) => getComputedStyle(document.getElementById(id)).borderLeftWidth, c1));
  await step('card_com_tarja', () => page.evaluate((id) => {
    document.getElementById(id).setAttribute('data-tc', '0');
    const v = getComputedStyle(document.getElementById(id)).borderLeftWidth;
    document.getElementById(id).removeAttribute('data-tc');
    return v;
  }, c1));

  await step('lista_ch_open_default', () => page.evaluate((id) => document.getElementById(id).classList.contains('ch-open'), c1));
  await step('card_max_width', () => page.evaluate((id) => getComputedStyle(document.getElementById(id)).maxWidth, c1));

  const chevBtn = page.locator(`#${c1} .ch-mode-badge`).first();
  await chevBtn.click();
  await page.waitForTimeout(80);
  await step('apos_1_clique_fechou', () => page.evaluate((id) => !document.getElementById(id).classList.contains('ch-open'), c1));
  await chevBtn.click();
  await page.waitForTimeout(80);
  await step('apos_2_cliques_reabriu', () => page.evaluate((id) => document.getElementById(id).classList.contains('ch-open'), c1));

  await step('masonry_ligado', () => page.evaluate(() => { setViewMode('masonry'); return getComputedStyle(document.getElementById('cardsList')).display; }));
  await page.waitForTimeout(100);
  await step('masonry_col', () => page.evaluate(() => getComputedStyle(document.getElementById('cardsList')).gridTemplateColumns));
  await step('masonry_preview_ligado', () => page.evaluate(() => document.getElementById('cardsList').classList.contains('masonry-preview')));

  if (ctxOpts.hasTouch) {
    await step('c2_textarea_pointer_events', () => page.evaluate((id) => getComputedStyle(document.querySelector(`#${id} .cb textarea`)).pointerEvents, c2));
    await page.locator(`#${c2} .cb`).first().click({ force: true });
    await page.waitForTimeout(500);
    await step('abriu_flutuante_no_toque', () => page.evaluate((id) => !!document.getElementById('floatwin-' + id), c2));
    await step('flutuante_nasce_recolhida', () => page.evaluate((id) => !document.getElementById(id).classList.contains('ch-open'), c2));

    const antes = await page.evaluate((id) => document.getElementById('floatwin-' + id)?.getBoundingClientRect().height, c2).catch(() => null);
    if (antes) {
      await page.locator(`#${c2} .ch-mode-badge`).first().click();
      await page.waitForTimeout(400);
      const depois = await page.evaluate((id) => document.getElementById('floatwin-' + id).getBoundingClientRect().height, c2);
      out.janela_cresceu = { antes: Math.round(antes), depois: Math.round(depois), cresceu: depois > antes + 10 };
      await page.locator(`#${c2} .ch-mode-badge`).first().click();
      await page.waitForTimeout(400);
      const volta = await page.evaluate((id) => document.getElementById('floatwin-' + id).getBoundingClientRect().height, c2);
      out.janela_voltou = { volta: Math.round(volta), bateu_com_antes: Math.abs(volta - antes) < 5 };

      await page.evaluate((id) => {
        const j = _flAbertas.find(x => x.id === id);
        j.x = 5000; j.y = 5000;
        const win = document.getElementById('floatwin-' + id);
        win.style.left = '5000px'; win.style.top = '5000px';
      }, c2);
      await page.evaluate(() => window.dispatchEvent(new Event('resize')));
      await page.waitForTimeout(300);
      await step('reclamp_funcionou', () => page.evaluate((id) => {
        const r = document.getElementById('floatwin-' + id).getBoundingClientRect();
        return r.left < window.innerWidth && r.top < window.innerHeight;
      }, c2));
    }
  } else {
    await step('c2_textarea_pointer_events_desktop', () => page.evaluate((id) => getComputedStyle(document.querySelector(`#${id} .cb textarea`)).pointerEvents, c2));
  }

  await context.close();
  await browser.close();
  return { engineName, label, out, errors };
}

(async () => {
  const casos = [
    ['WebKit', webkit, { viewport: { width: 1280, height: 800 }, hasTouch: false }, 'desktop/mouse'],
    ['WebKit', webkit, { viewport: { width: 768, height: 1024 }, hasTouch: true }, 'iPad retrato/toque'],
    ['WebKit', webkit, { viewport: { width: 375, height: 812 }, hasTouch: true }, 'celular/toque'],
  ];
  for (const [name, engine, opts, label] of casos) {
    try {
      const { out, errors } = await run(name, engine, opts, label);
      console.log(`=== ${name} — ${label} (${opts.viewport.width}x${opts.viewport.height}, touch=${opts.hasTouch}) ===`);
      console.log(JSON.stringify(out, null, 2));
      console.log(errors.length ? 'ERROS: ' + JSON.stringify(errors) : 'sem erros de console/página');
    } catch (e) {
      console.log(`=== ${name} — ${label} FALHOU ===`, e.message);
    }
  }
})();
