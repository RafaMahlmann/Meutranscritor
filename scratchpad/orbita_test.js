const { webkit, chromium } = require('playwright-core');
const url = 'file:///C:/Users/xrafa/Programas/Meutranscritor/index.html';

async function seed(page) {
  await page.evaluate(() => {
    document.getElementById('micOverlay')?.remove();
    if (typeof closeIntroVideo === 'function') closeIntroVideo();
    document.getElementById('vintroOverlay')?.classList.remove('on');
    document.getElementById('vintroOverlay')?.remove();
    const cores = ['#4fd6a0', '#5fa2f7', '#a58ff5', '#f59b53', '#f56565', '#ecc94b'];
    folders.length = 0;
    const defs = [
      { id: 'f1', name: 'Consultas', color: cores[0], parentId: null },
      { id: 'f2', name: 'Reuniões', color: cores[1], parentId: null },
      { id: 'f3', name: 'Projetos', color: cores[2], parentId: null },
      { id: 'f3a', name: 'Vox — My Transcriber', color: cores[3], parentId: 'f3' },
      { id: 'f4', name: 'Pessoal', color: cores[5], parentId: null },
    ];
    defs.forEach(d => folders.push(d));
    saveFolders();
    const list = document.getElementById('cardsList');
    const mk = (id, sn, txt, folder) => {
      if (document.getElementById(id)) return;
      const el = document.createElement('div');
      el.className = 'card'; el.id = id;
      el.dataset.folder = folder; el.dataset.sessionName = sn; el.dataset.dt = new Date().toISOString();
      el.innerHTML = '<textarea>' + txt + '</textarea>';
      list.appendChild(el);
    };
    mk('c1', 'Consulta 1', 'texto 1', 'f1');
    mk('c2', 'Consulta 2', 'texto 2', 'f1');
    mk('c3', 'Vox bug tracker', 'texto 5', 'f3a');
    renderFolders();
  });
}

async function run(engineName, engine, viewport) {
  const browser = await engine.launch();
  const page = await browser.newPage({ viewport });
  const errors = [];
  page.on('pageerror', e => errors.push('pageerror: ' + e.message));
  page.on('console', msg => { if (msg.type() === 'error' && !/ServiceWorker|Content Security Policy|Fetch API/.test(msg.text())) errors.push('console: ' + msg.text()); });
  await page.goto(url, { waitUntil: 'domcontentloaded', timeout: 15000 });
  await page.waitForTimeout(500);
  await seed(page);

  const out = {};

  // 1) Abertura: clique real no botão "Ver como órbita" (via função, que é
  //    o que o onclick chama de verdade — clique de coordenada em elemento
  //    dentro de um painel recolhido é frágil demais pra um smoke test).
  await page.evaluate(() => abrirOrbital());
  await page.waitForTimeout(50);
  out.abre_com_painel_fechado = await page.evaluate(() => !document.getElementById('fcCardPanel').classList.contains('on'));
  out.dica_visivel = await page.evaluate(() => getComputedStyle(document.getElementById('orbDica')).opacity !== '0');

  // 2) Clique real (mouse) no nó central — deve ABRIR o painel.
  const centro = await page.locator('.orb-no-foco').first();
  await centro.click();
  await page.waitForTimeout(350); // .28s da transição de entrada
  out.centro_abre_painel = await page.evaluate(() => document.getElementById('fcCardPanel').classList.contains('on'));

  // 3) Clique real num satélite — deve mergulhar E manter o painel aberto,
  //    atualizado (não-modal).
  const satelite = await page.locator('.orb-no:not(.orb-no-foco)').first();
  const satNome = await satelite.locator('.orb-no-rotulo').textContent();
  await satelite.click();
  await page.waitForTimeout(450); // .43s do motor de movimento das bolhas
  out.mergulhou = await page.evaluate(() => _orbFoco);
  out.painel_seguiu_o_mergulho = await page.evaluate(() => document.getElementById('fcCardPanel').classList.contains('on'));
  out.painel_titulo_apos_mergulho = await page.evaluate(() => document.querySelector('#fcCardPanel strong')?.textContent);
  out.satelite_clicado_era = satNome;

  // 4) Clique real no botão de fechar do painel.
  await page.locator('.fc-card-panel-close').first().click();
  await page.waitForTimeout(350);
  out.fechou_painel = await page.evaluate(() => document.getElementById('fcCardPanel').innerHTML === '');

  // 5) Medição de proporção e compensação de câmera com o painel aberto de novo.
  await page.evaluate(() => { _orbTocar(_orbFoco); });
  await page.waitForTimeout(400);
  out.medidas = await page.evaluate(() => {
    const panel = document.getElementById('fcCardPanel');
    const palco = document.getElementById('orbPalco');
    const pr = panel.getBoundingClientRect(), qr = palco.getBoundingClientRect();
    return {
      viewport: { w: innerWidth, h: innerHeight },
      painel: { w: Math.round(pr.width), h: Math.round(pr.height), top: getComputedStyle(panel).top },
      pctLargura: +((pr.width / qr.width) * 100).toFixed(1),
      pctAltura: +((pr.height / qr.height) * 100).toFixed(1),
      camX: _orbCamX, camY: _orbCamY,
    };
  });

  // 6) Grabber: tocar duas vezes alterna a altura (só existe em gaveta).
  const handleCount = await page.locator('.fc-panel-handle').count();
  if (handleCount && (await page.locator('.fc-panel-handle').first().isVisible())) {
    const antes = await page.evaluate(() => document.getElementById('fcCardPanel').getBoundingClientRect().height);
    await page.locator('.fc-panel-handle').first().click();
    await page.waitForTimeout(350);
    const depois = await page.evaluate(() => document.getElementById('fcCardPanel').getBoundingClientRect().height);
    out.grabber = { antes: Math.round(antes), depois: Math.round(depois), mudou: Math.abs(antes - depois) > 20 };
  } else {
    out.grabber = 'não visível nesta largura (esperado em desktop/iPad-paisagem)';
  }

  // 7) Contraste do painel dentro da órbita (Recomendação 5).
  out.cor_painel = await page.evaluate(() => getComputedStyle(document.getElementById('fcCardPanel')).backgroundColor);

  await browser.close();
  return { engineName, viewport, out, errors };
}

(async () => {
  const casos = [
    ['WebKit', webkit, { width: 768, height: 1024 }],   // iPad retrato — o caso mais crítico
    ['WebKit', webkit, { width: 375, height: 812 }],     // celular
    ['WebKit', webkit, { width: 1280, height: 800 }],    // desktop
  ];
  for (const [name, engine, vp] of casos) {
    try {
      const { out, errors } = await run(name, engine, vp);
      console.log(`=== ${name} @ ${vp.width}x${vp.height} ===`);
      console.log(JSON.stringify(out, null, 2));
      console.log(errors.length ? 'ERROS: ' + JSON.stringify(errors) : 'sem erros de console/página');
    } catch (e) {
      console.log(`=== ${name} @ ${vp.width}x${vp.height} FALHOU ===`, e.message);
    }
  }
})();
