// Recon: Órbita (nó com cards diretos + subpastas) e Modo Lista (#cardsList).
const { chromium } = require('playwright-core');
const CHROME = 'C:/Users/xrafa/AppData/Local/ms-playwright/chromium-1232/chrome-win64/chrome.exe';
const url = 'http://127.0.0.1:8843/index.html';
const OUT = 'C:/Users/xrafa/Programas/Meutranscritor/scratchpad/recon-shots/';
const fs = require('fs');
fs.mkdirSync(OUT, { recursive: true });

const TEXTOS = [
  'Consulta com a Dra. Helena hoje de manhã. Pediu hemograma completo e vitamina D. Falou que a dor no ombro provavelmente é postural e sugeriu fisioterapia duas vezes por semana.',
  'Ideia pro Vox: quando a pessoa arrasta um card pra cima de uma pasta, a pasta devia dar um pulinho pra confirmar que recebeu. Hoje só muda a cor da borda e é fácil não perceber.',
  'Lista do mercado: café, leite sem lactose, pão de forma integral, ovos, tomate, cebola roxa, azeite, papel toalha, sabão de coco.',
  'Reunião de terça — o cliente quer o relatório em PDF, não em planilha. Prazo empurrado pra dia 12. Ana fica com a parte de dados, eu fico com o texto.',
  'Anotação rápida antes de dormir: aquela conversa com o Pedro sobre mudar de área. Ele tem razão que eu venho adiando isso há uns dois anos.',
  'Podcast que quero ouvir depois: episódio sobre arquitetura de software em times pequenos. Alguém citou na thread do fórum.',
  'Receita do bolo da vó: 3 ovos, 2 xícaras de açúcar, 1 de óleo, 3 de farinha, 1 colher de fermento. Forno 180 por 40 minutos.',
  'Telefonema com o banco: o cartão foi bloqueado por suspeita de fraude. Vão mandar outro em 5 dias úteis. Protocolo anotado no papel de cima da mesa.',
  'Rascunho do e-mail pro suporte: descrever o erro que aparece quando tento exportar mais de 200 notas de uma vez. Tela trava e não volta.',
  'Coisas que aprendi essa semana: dá pra medir cor computada com getComputedStyle e isso resolve metade das discussões de design.',
  'Nota curta.',
  'Pauta do fim de semana: consertar a torneira, levar o carro na revisão, responder a mensagem da tia Cida.',
];

async function seed(page) {
  await page.evaluate((TEXTOS) => {
    document.getElementById('micOverlay')?.remove();
    if (typeof closeIntroVideo === 'function') closeIntroVideo();
    document.getElementById('vintroOverlay')?.remove();
    const cores = ['#4fd6a0', '#5fa2f7', '#a58ff5', '#f59b53', '#f56565', '#ecc94b'];
    folders.length = 0;
    [
      { id: 'f1', name: 'Consultas', color: cores[0], parentId: null },
      { id: 'f2', name: 'Reuniões', color: cores[1], parentId: null },
      { id: 'f3', name: 'Projetos', color: cores[2], parentId: null },
      { id: 'f3a', name: 'Vox', color: cores[3], parentId: 'f3' },
      { id: 'f3b', name: 'Casa', color: cores[4], parentId: 'f3' },
      { id: 'f4', name: 'Pessoal', color: cores[5], parentId: null },
    ].forEach(d => folders.push(d));
    saveFolders();
    // cards: alguns SOLTOS (raiz "Tudo"), alguns em f3 direto, alguns nas subpastas
    const plano = [
      ['', 'Consulta Dra. Helena', 0], ['', '', 2], ['', 'Mercado', 4], ['', '', 5],
      ['f3', 'Relatório do cliente', 3], ['f3', '', 8], ['f3', 'Aprendizados', 9],
      ['f3a', 'Bug do export', 8], ['f3a', 'Ideia da pastinha', 1],
      ['f3b', 'Torneira', 11], ['f3b', '', 6],
      ['f1', 'Exames', 0], ['f2', 'Terça', 3], ['f4', 'Pedro', 4], ['f4', '', 10],
    ];
    plano.forEach(([folder, sn, ti], i) => {
      addCard(TEXTOS[ti], null, 0, 'text', '', false, i, new Date(Date.now() - i * 3600e3).toISOString(), [], sn, 'livre', false, folder);
    });
    renderFolders();
    if (typeof selectFolder === 'function') selectFolder(null);
  }, TEXTOS);
}

(async () => {
  const browser = await chromium.launch({ executablePath: CHROME });
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 860 }, deviceScaleFactor: 2 });
  await ctx.addInitScript(() => {
    localStorage.setItem('vox_mic_granted', '1');
    localStorage.setItem('vox_onboarded', '1');
    localStorage.setItem('vox_intro_seen', '1');
    localStorage.setItem('vox_welcomed', '1');
  });
  const page = await ctx.newPage();
  const errs = [];
  page.on('pageerror', e => errs.push('pageerror: ' + e.message));
  await page.goto(url, { waitUntil: 'domcontentloaded' });
  await page.waitForTimeout(700);
  await seed(page);
  await page.waitForTimeout(400);

  // ── A) MODO LISTA, tema claro
  await page.screenshot({ path: OUT + 'A1_lista_claro.png' });

  const medidasLista = await page.evaluate(() => {
    const cs = document.getElementById('cardsList');
    const cards = [...cs.querySelectorAll('.card')];
    const c = cards[0];
    const g = getComputedStyle(c);
    const lista = getComputedStyle(cs);
    return {
      qtdCards: cards.length,
      gap: lista.gap,
      card_bg: g.backgroundColor, card_border: g.border, card_radius: g.borderRadius,
      card_shadow: g.boxShadow, card_transition: g.transition,
      card_animation: g.animation,
      alturas: cards.slice(0, 6).map(x => Math.round(x.getBoundingClientRect().height)),
      larguras: cards.slice(0, 2).map(x => Math.round(x.getBoundingClientRect().width)),
      body_bg: getComputedStyle(document.body).backgroundColor,
      var_shadow_card: getComputedStyle(document.documentElement).getPropertyValue('--shadow-card'),
      var_shadow_hover: getComputedStyle(document.documentElement).getPropertyValue('--shadow-hover'),
      var_border: getComputedStyle(document.documentElement).getPropertyValue('--border'),
      var_bg_card: getComputedStyle(document.documentElement).getPropertyValue('--bg-card'),
    };
  });
  console.log('== MEDIDAS MODO LISTA (claro) ==');
  console.log(JSON.stringify(medidasLista, null, 1));

  // ── B) ÓRBITA na raiz "Tudo"
  await page.evaluate(() => abrirOrbital());
  await page.waitForTimeout(700);
  await page.screenshot({ path: OUT + 'B1_orbita_raiz_fechada.png' });

  const orbEstado = await page.evaluate(() => {
    const foco = document.querySelector('.orb-no-foco');
    const sats = [...document.querySelectorAll('.orb-no-sat')];
    const r = foco.getBoundingClientRect();
    return {
      foco_rotulo: foco.querySelector('.orb-no-rotulo').textContent,
      foco_contador: foco.querySelector('.orb-no-cont').textContent,
      foco_tamanho: [Math.round(r.width), Math.round(r.height)],
      satelites: sats.map(s => ({
        nome: s.querySelector('.orb-no-rotulo').textContent,
        cont: s.querySelector('.orb-no-cont').textContent,
      })),
      dica: document.getElementById('orbDica')?.textContent,
      dica_opacidade: getComputedStyle(document.getElementById('orbDica')).opacity,
      painel_aberto: document.getElementById('fcCardPanel')?.classList.contains('on'),
      // A pergunta central: quantos cards SOLTOS existem na raiz vs quantos a lista mostra
      soltos_diretos: [...document.querySelectorAll('#cardsList .card:not(.proc-card), #floatWorld .card:not(.proc-card)')].filter(c => !(c.dataset.folder || '')).length,
      recursivo_raiz: typeof _fcCardsDaPasta === 'function' ? _fcCardsDaPasta(null).length : 'n/a',
    };
  });
  console.log('== ÓRBITA raiz ==');
  console.log(JSON.stringify(orbEstado, null, 1));

  // clique real no centro
  await page.locator('.orb-no-foco').first().click();
  await page.waitForTimeout(500);
  await page.screenshot({ path: OUT + 'B2_orbita_raiz_painel.png' });

  const painel = await page.evaluate(() => {
    const p = document.getElementById('fcCardPanel');
    const r = p.getBoundingClientRect();
    return {
      titulo: p.querySelector('.fc-card-panel-hd strong')?.textContent,
      contador: p.querySelector('.fc-card-panel-dt')?.textContent,
      itens: p.querySelectorAll('.fc-lista-item').length,
      largura: Math.round(r.width), altura: Math.round(r.height),
      pct_tela: Math.round(r.width / window.innerWidth * 100) + '%',
      nomes: [...p.querySelectorAll('.fc-lista-nome')].map(n => n.textContent).slice(0, 20),
    };
  });
  console.log('== PAINEL na raiz (clique no centro) ==');
  console.log(JSON.stringify(painel, null, 1));

  // navegar pra "Projetos" (f3), que tem cards diretos E subpastas
  await page.evaluate(() => _orbIrPara('f3'));
  await page.waitForTimeout(600);
  await page.screenshot({ path: OUT + 'B3_orbita_projetos_painel.png' });
  const painelF3 = await page.evaluate(() => {
    const p = document.getElementById('fcCardPanel');
    return {
      titulo: p.querySelector('.fc-card-panel-hd strong')?.textContent,
      contador: p.querySelector('.fc-card-panel-dt')?.textContent,
      itens: p.querySelectorAll('.fc-lista-item').length,
      diretos_reais: [...document.querySelectorAll('#cardsList .card:not(.proc-card)')].filter(c => (c.dataset.folder || '') === 'f3').length,
      bolha_foco: document.querySelector('.orb-no-foco .orb-no-cont')?.textContent,
    };
  });
  console.log('== PAINEL em Projetos (f3: diretos + subpastas) ==');
  console.log(JSON.stringify(painelF3, null, 1));

  // ── C) 375px (iPhone)
  await page.setViewportSize({ width: 375, height: 812 });
  await page.waitForTimeout(600);
  await page.evaluate(() => { _orbEnquadrar(); _orbDesenhar(); });
  await page.waitForTimeout(600);
  await page.screenshot({ path: OUT + 'C1_orbita_375_gaveta.png' });
  const gaveta = await page.evaluate(() => {
    const p = document.getElementById('fcCardPanel');
    const r = p.getBoundingClientRect();
    const palco = document.getElementById('orbPalco').getBoundingClientRect();
    return {
      gaveta_altura: Math.round(r.height), gaveta_top: Math.round(r.top),
      pct_altura: Math.round(r.height / window.innerHeight * 100) + '%',
      palco: [Math.round(palco.width), Math.round(palco.height)],
      sobra_para_orbita: Math.round(r.top - palco.top) + 'px',
    };
  });
  console.log('== GAVETA 375px ==');
  console.log(JSON.stringify(gaveta, null, 1));

  await page.evaluate(() => _fcFecharPainel());
  await page.waitForTimeout(500);
  await page.screenshot({ path: OUT + 'C2_orbita_375_sem_painel.png' });

  // ── D) escuro
  await page.setViewportSize({ width: 1280, height: 860 });
  await page.waitForTimeout(300);
  await page.evaluate(() => { fecharOrbital(); });
  await page.waitForTimeout(300);
  const temaOk = await page.evaluate(() => {
    if (typeof setTheme === 'function') { setTheme('dark'); return 'setTheme'; }
    if (typeof toggleTheme === 'function') { toggleTheme(); return 'toggleTheme'; }
    document.documentElement.setAttribute('data-theme', 'dark'); return 'attr';
  });
  await page.waitForTimeout(400);
  console.log('tema via', temaOk, 'attr=', await page.evaluate(() => document.documentElement.getAttribute('data-theme') || document.body.className));
  await page.screenshot({ path: OUT + 'D1_lista_escuro.png' });

  console.log('ERROS:', errs);
  await browser.close();
})();
