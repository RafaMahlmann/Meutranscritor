const path = require('path');
const motor = process.argv[2] || 'chromium';
const pw = require('playwright-core');
const EXE = {
  chromium: path.join(process.env.USERPROFILE, 'AppData/Local/ms-playwright/chromium-1232/chrome-win64/chrome.exe'),
  webkit: path.join(process.env.USERPROFILE, 'AppData/Local/ms-playwright/webkit-2336/Playwright.exe'),
};

const SEED = () => {
  folders.length = 0;
  folders.push({ id: 'f_proj', name: 'Projetos', color: '#3b82f6', parentId: null });
  folders.push({ id: 'f_vox', name: 'Vox', color: '#3b82f6', parentId: 'f_proj' });
  folders.push({ id: 'f_casa', name: 'Casa', color: '#3b82f6', parentId: 'f_proj' });
  saveFolders();
  const txts = [
    ['Contrato', 'Revisar a clausula 7 do contrato antes de assinar. O prazo de rescisao esta diferente do que foi combinado na reuniao de terca com o juridico, e isso muda bastante o risco da operacao inteira. Precisa de resposta ate sexta.'],
    ['Ideia do app', 'Uma nota curta.'],
    ['Reuniao terca', 'Ficou definido que a entrega do modulo de exportacao fica pra depois do carnaval.'],
    ['', 'Sem nome mesmo, so pra testar a ficha sem titulo.'],
    ['Compras', 'Cafe, filtro, pilha AA.'],
    ['Ligar pro dentista', 'Remarcar a consulta de quinta.'],
    ['Livro', 'Terminar o capitulo 4 e anotar as tres ideias sobre memoria espacial.'],
    ['Senha do roteador', 'Trocar depois, ta muito fraca.'],
    ['Viagem', 'Confirmar hotel e ver se da pra remarcar o voo.'],
    ['Receita', 'Bolo de fuba com erva-doce.'],
  ];
  txts.forEach(([n, tx]) => addCard(tx, null, 0, 'text', '', true, null, null, [], n, 'livre', false, 'f_proj'));
  renderFolders();
};

(async () => {
  const browser = await pw[motor].launch({ executablePath: EXE[motor] });
  const erros = [];
  for (const tela of [{ nome: 'desktop', w: 1320, h: 880 }, { nome: 'iphone375', w: 375, h: 720 }]) {
    const context = await browser.newContext({ viewport: { width: tela.w, height: tela.h } });
    await context.addInitScript(() => {
      localStorage.setItem('vox_mic_granted', '1');
      localStorage.setItem('vox_onboarded', '1');
      localStorage.setItem('vox_intro_seen', '1');
    });
    const page = await context.newPage();
    page.on('pageerror', e => erros.push(`[${tela.nome}] ` + e.message));
    page.on('console', m => { const t = m.text(); if (m.type() === 'error' && !t.includes('ServiceWorker') && !t.includes('fetching the script')) erros.push(`[${tela.nome}] ` + t); });
    await page.goto('http://localhost:8843/index.html');
    await page.waitForTimeout(400);
    await page.evaluate(SEED);
    await page.evaluate(() => { abrirOrbital(); _orbIrPara('f_proj'); });
    await page.waitForTimeout(600);
    await page.evaluate(() => _orbAbrirMural('f_proj'));
    await page.waitForTimeout(600);

    console.log(`\n===== ${motor.toUpperCase()} / ${tela.nome} =====`);

    // abre a nota MAIS LONGA (a primeira da lista de dados, "Contrato")
    await page.evaluate(() => {
      const it = [...document.querySelectorAll('.orb-mural-it')].find(e => e.textContent.includes('Contrato'));
      _orbMuralAlterna(it.dataset.nid);
    });
    await page.waitForTimeout(700); // deixa o FLIP terminar

    const r = await page.evaluate(() => {
      const body = document.getElementById('orbMuralBody');
      const ab = body.querySelector('.orb-mural-it.aberta');
      const br = body.getBoundingClientRect(), ar = ab.getBoundingClientRect();
      const acoes = ab.querySelector('.orb-mural-acoes');
      const acr = acoes ? acoes.getBoundingClientRect() : null;
      const its = [...body.querySelectorAll('.orb-mural-it')];
      const vis = its.filter(e => { const x = e.getBoundingClientRect(); return x.bottom > br.top + 1 && x.top < br.bottom - 1; });
      return {
        fichaAbertaInteiraVisivel: ar.top >= br.top - 1 && ar.bottom <= br.bottom + 1,
        acoesVisiveis: acr ? (acr.bottom <= br.bottom + 1 && acr.top >= br.top - 1) : false,
        transformResidual: its.filter(e => e.style.transform && e.style.transform !== 'none').length,
        outrasVisiveisJunto: vis.length - 1,
        textoCompleto: !ab.querySelector('.orb-mural-pv').textContent.endsWith('…'),
      };
    });
    console.log('ficha aberta:', JSON.stringify(r, null, 1));
    await page.screenshot({ path: `scratchpad/mural-shots/${motor}_${tela.nome}_aberta.png` });

    // fecha a nota: volta a grade normal, sem sobra de transform
    await page.evaluate(() => {
      const ab = document.querySelector('.orb-mural-it.aberta');
      _orbMuralAlterna(ab.dataset.nid);
    });
    await page.waitForTimeout(700);
    console.log('depois de fechar a nota:', JSON.stringify(await page.evaluate(() => {
      const its = [...document.querySelectorAll('.orb-mural-it')];
      return {
        nenhumaAberta: !document.querySelector('.orb-mural-it.aberta'),
        transformResidual: its.filter(e => e.style.transform && e.style.transform !== 'none').length,
        fichas: its.length,
      };
    })));
    await context.close();
  }
  console.log('\nERROS:', erros.length ? erros : 'nenhum');
  await browser.close();
})().catch(e => { console.error('FALHOU:', e); process.exit(1); });
