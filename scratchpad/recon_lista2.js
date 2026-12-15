const { chromium } = require('playwright-core');
const CHROME = 'C:/Users/xrafa/AppData/Local/ms-playwright/chromium-1232/chrome-win64/chrome.exe';
const url = 'http://127.0.0.1:8843/index.html';
const OUT = 'C:/Users/xrafa/Programas/Meutranscritor/scratchpad/recon-shots/';
const TEXTOS = [
  'Consulta com a Dra. Helena hoje de manhã. Pediu hemograma completo e vitamina D.',
  'Ideia pro Vox: quando a pessoa arrasta um card pra cima de uma pasta, a pasta devia dar um pulinho.',
  'Lista do mercado: café, leite sem lactose, pão de forma integral, ovos, tomate.',
  'Reunião de terça — o cliente quer o relatório em PDF, não em planilha. Prazo dia 12.',
  'Nota curta.',
  'Pauta do fim de semana: consertar a torneira, levar o carro na revisão.',
];
(async () => {
  const browser = await chromium.launch({ executablePath: CHROME });
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 900 }, deviceScaleFactor: 2 });
  await ctx.addInitScript(() => { ['vox_mic_granted', 'vox_onboarded', 'vox_intro_seen', 'vox_welcomed'].forEach(k => localStorage.setItem(k, '1')); });
  const page = await ctx.newPage();
  await page.goto(url, { waitUntil: 'domcontentloaded' });
  await page.waitForTimeout(700);
  await page.evaluate((T) => {
    document.getElementById('micOverlay')?.remove();
    document.getElementById('vintroOverlay')?.remove();
    folders.length = 0;
    [{ id: 'f1', name: 'Consultas', color: '#4fd6a0', parentId: null }, { id: 'f3', name: 'Projetos', color: '#a58ff5', parentId: null }].forEach(d => folders.push(d));
    saveFolders();
    T.forEach((t, i) => addCard(t, null, 0, 'text', '', false, i, new Date(Date.now() - i * 3600e3).toISOString(), [], i % 2 ? 'Nota ' + i : '', 'livre', false, i % 3 === 0 ? 'f1' : (i % 3 === 1 ? 'f3' : '')));
    renderFolders(); selectFolder(null);
  }, TEXTOS);
  await page.waitForTimeout(500);

  const m = await page.evaluate(() => {
    const cs = document.getElementById('cardsList');
    const cards = [...cs.querySelectorAll('.card')];
    const c = cards[0];
    const g = getComputedStyle(c);
    const ta = c.querySelector('textarea');
    const ch = c.querySelector('.ch');
    return {
      alturas: cards.map(x => Math.round(x.getBoundingClientRect().height)),
      textarea_altura: ta ? Math.round(ta.getBoundingClientRect().height) : null,
      textarea_min: ta ? getComputedStyle(ta).minHeight : null,
      texto_ocupa: ta ? Math.round(ta.scrollHeight) : null,
      header_altura: ch ? Math.round(ch.getBoundingClientRect().height) : null,
      card_padding: g.padding,
      transicao: g.transitionProperty + ' / ' + g.transitionDuration,
      transform_repouso: g.transform,
      // contraste borda x fundo
      borda: g.borderTopColor, fundo_card: g.backgroundColor, fundo_pagina: getComputedStyle(document.querySelector('.content-area') || document.body).backgroundColor,
      sombra: g.boxShadow,
      // existe alguma marca de pasta no card?
      tem_marca_pasta: !!c.querySelector('[class*=folder]'),
      classes_card: c.className,
    };
  });
  console.log('== LISTA detalhe ==\n' + JSON.stringify(m, null, 1));

  // hover: o que muda de fato
  const antes = await page.evaluate(() => { const c = document.querySelector('#cardsList .card'); const g = getComputedStyle(c); return { shadow: g.boxShadow, transform: g.transform, bg: g.backgroundColor }; });
  await page.locator('#cardsList .card').first().hover();
  await page.waitForTimeout(400);
  const depois = await page.evaluate(() => { const c = document.querySelector('#cardsList .card'); const g = getComputedStyle(c); return { shadow: g.boxShadow, transform: g.transform, bg: g.backgroundColor }; });
  console.log('== HOVER ==\nantes ', JSON.stringify(antes), '\ndepois', JSON.stringify(depois));

  await page.screenshot({ path: OUT + 'E1_lista_claro_detalhe.png' });
  await page.evaluate(() => setTheme('dark'));
  await page.waitForTimeout(500);
  await page.screenshot({ path: OUT + 'E2_lista_escuro.png' });
  const md = await page.evaluate(() => {
    const c = document.querySelector('#cardsList .card'); const g = getComputedStyle(c);
    return { borda: g.borderTopColor, fundo_card: g.backgroundColor, sombra: g.boxShadow, pagina: getComputedStyle(document.body).backgroundColor };
  });
  console.log('== LISTA escuro ==\n' + JSON.stringify(md, null, 1));

  await page.setViewportSize({ width: 375, height: 812 });
  await page.waitForTimeout(400);
  await page.screenshot({ path: OUT + 'E3_lista_375_escuro.png' });
  await browser.close();
})();
