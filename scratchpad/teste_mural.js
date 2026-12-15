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
  folders.push({ id: 'f_est', name: 'Estudos', color: '#a78bfa', parentId: null });
  folders.push({ id: 'f_tra', name: 'Trabalho', color: '#f97316', parentId: null });
  saveFolders();
  const txts = [
    ['Contrato', 'Revisar a clausula 7 do contrato antes de assinar. O prazo de rescisao esta diferente do que foi combinado na reuniao.'],
    ['Ideia do app', 'Uma nota curta.'],
    ['Reuniao terca', 'Ficou definido que a entrega do modulo de exportacao fica pra depois do carnaval, e que o time de design entra antes.'],
    ['', 'Sem nome mesmo, so pra testar como fica a ficha sem titulo nenhum na lista.'],
    ['Compras', 'Cafe, filtro, pilha AA.'],
    ['Ligar pro dentista', 'Remarcar a consulta de quinta, nao vou conseguir chegar as 14h por causa da reuniao.'],
    ['Livro', 'Terminar o capitulo 4 e anotar as tres ideias sobre memoria espacial.'],
    ['Senha do roteador', 'Trocar depois, ta muito fraca.'],
    ['Viagem', 'Confirmar hotel e ver se da pra remarcar o voo de volta pra segunda de manha.'],
    ['Receita', 'Bolo de fuba com erva-doce - 3 ovos, 2 xic de fuba.'],
  ];
  txts.forEach(([nome, tx]) => addCard(tx, null, 0, 'text', '', true, null, null, [], nome, 'livre', false, 'f_proj'));
  addCard('Nota que mora dentro de Vox.', null, 0, 'text', '', true, null, null, [], 'No Vox', 'livre', false, 'f_vox');
  addCard('Outra que mora em Casa.', null, 0, 'text', '', true, null, null, [], 'Na Casa', 'livre', false, 'f_casa');
  renderFolders();
};

const MEDE = () => {
  const w = document.getElementById('orbMural');
  const body = document.getElementById('orbMuralBody');
  const palco = document.getElementById('orbPalco').getBoundingClientRect();
  const wr = w.getBoundingClientRect();
  const br = body.getBoundingClientRect();
  const its = [...body.querySelectorAll('.orb-mural-it')];
  const visiveis = its.filter(e => { const r = e.getBoundingClientRect(); return r.top >= br.top - 1 && r.bottom <= br.bottom + 1; });
  // a bolha de foco continua descoberta?
  const foco = document.querySelector('.orb-no-foco').getBoundingClientRect();
  const cobreFoco = !(wr.right < foco.left || wr.left > foco.right || wr.bottom < foco.top || wr.top > foco.bottom);
  // algum satelite coberto?
  const sats = [...document.querySelectorAll('.orb-no-sat')].map(s => s.getBoundingClientRect());
  const satsCobertos = sats.filter(s => !(wr.right < s.left || wr.left > s.right || wr.bottom < s.top || wr.top > s.bottom)).length;
  return {
    fichas: its.length,
    visiveisSemRolar: visiveis.length,
    cols: getComputedStyle(body).gridTemplateColumns.split(' ').length,
    tamanho: Math.round(wr.width) + 'x' + Math.round(wr.height),
    pctPalco: +((wr.width * wr.height) / (palco.width * palco.height) * 100).toFixed(1),
    dentroDoPalco: wr.left >= palco.left - 1 && wr.right <= palco.right + 1 && wr.top >= palco.top - 1 && wr.bottom <= palco.bottom + 1,
    cobreFoco, satsCobertos,
    legendaAnel: document.querySelector('.orb-no-foco .orb-seg-legenda')?.textContent || '',
    fatiasAnel: document.querySelector('.orb-no-foco .orb-segsvg circle')?.style.strokeDasharray || '',
    rodape: w.querySelector('.orb-mural-rodape')?.textContent.trim() || '(sem rodape)',
    contadorHd: w.querySelector('.orb-mural-n')?.textContent.trim() || '',
  };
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
    page.on('pageerror', e => erros.push(`[${tela.nome}] pageerror: ${e.message}`));
    page.on('console', m => { const t = m.text(); if (m.type() === 'error' && !t.includes('ServiceWorker') && !t.includes('fetching the script')) erros.push(`[${tela.nome}] console: ${t}`); });

    await page.goto('http://localhost:8843/index.html');
    await page.waitForTimeout(400);
    await page.evaluate(SEED);
    await page.evaluate(() => abrirOrbital());
    await page.waitForTimeout(500);

    console.log(`\n===== ${motor.toUpperCase()} / ${tela.nome} (${tela.w}x${tela.h}) =====`);

    // raiz: legenda deve dizer 1 nota aqui (so o card de boas-vindas solto)
    const raiz = await page.evaluate(() => ({
      legenda: document.querySelector('.orb-no-foco .orb-seg-legenda')?.textContent,
      contadorBolha: document.querySelector('.orb-no-foco .orb-no-cont')?.textContent,
    }));
    console.log('raiz "Tudo" -> bolha diz:', JSON.stringify(raiz.contadorBolha), '| anel diz:', JSON.stringify(raiz.legenda));

    // entra em Projetos (10 diretas, 12 no total)
    await page.evaluate(() => _orbIrPara('f_proj'));
    await page.waitForTimeout(600);
    const anelAntesDeAbrir = await page.evaluate(() => ({
      legenda: document.querySelector('.orb-no-foco .orb-seg-legenda')?.textContent,
      opacidade: getComputedStyle(document.querySelector('.orb-no-foco .orb-segsvg')).opacity,
      contadorBolha: document.querySelector('.orb-no-foco .orb-no-cont')?.textContent,
    }));
    console.log('Projetos, SEM abrir nada -> bolha:', JSON.stringify(anelAntesDeAbrir.contadorBolha),
      '| anel:', JSON.stringify(anelAntesDeAbrir.legenda), '| anel visivel:', anelAntesDeAbrir.opacidade);

    // abre o mural com CLIQUE REAL na bolha central
    const focoBox = await page.evaluate(() => { const r = document.querySelector('.orb-no-foco').getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 }; });
    await page.mouse.click(focoBox.x, focoBox.y);
    await page.waitForTimeout(600);
    const m = await page.evaluate(MEDE);
    console.log('MURAL ABERTO:', JSON.stringify(m, null, 1));

    // abre uma nota com CLIQUE REAL e confere que as outras CONTINUAM visiveis
    const notaBox = await page.evaluate(() => {
      const it = [...document.querySelectorAll('.orb-mural-it')].find(e => e.textContent.includes('Contrato'));
      if (!it) return null;
      it.scrollIntoView({ block: 'nearest' });
      const r = it.querySelector('.orb-mural-pv').getBoundingClientRect();
      return { x: r.left + r.width / 2, y: r.top + r.height / 2 };
    });
    if (notaBox) {
      await page.mouse.click(notaBox.x, notaBox.y);
      await page.waitForTimeout(600);
      const dep = await page.evaluate(() => {
        const body = document.getElementById('orbMuralBody');
        const br = body.getBoundingClientRect();
        const its = [...body.querySelectorAll('.orb-mural-it')];
        const ab = body.querySelector('.orb-mural-it.aberta');
        const vis = its.filter(e => { const r = e.getBoundingClientRect(); return r.bottom > br.top && r.top < br.bottom; });
        return {
          abriuNoLugar: !!ab,
          nomeAberta: ab?.querySelector('.orb-mural-nm')?.textContent,
          temAcoes: !!ab?.querySelector('.orb-mural-acoes'),
          ocupaLinhaInteira: ab ? getComputedStyle(ab).gridColumnStart === '1' : null,
          outrasAindaLegiveis: vis.length - (ab ? 1 : 0),
          opacidadeDasOutras: its.filter(e => e !== ab).map(e => getComputedStyle(e).opacity).every(o => o === '1'),
        };
      });
      console.log('ABRIU UMA NOTA:', JSON.stringify(dep, null, 1));
    }

    await page.screenshot({ path: `scratchpad/mural-shots/${motor}_${tela.nome}.png` });

    // fecha e confirma limpeza
    await page.evaluate(() => _orbFecharMural());
    await page.waitForTimeout(500);
    const fim = await page.evaluate(() => ({
      aberto: _orbMuralAberto,
      classes: document.getElementById('orbMural').className,
      vazio: document.getElementById('orbMural').innerHTML === '',
      fio: document.getElementById('orbMuralFio').style.opacity,
    }));
    console.log('DEPOIS DE FECHAR:', JSON.stringify(fim));

    await context.close();
  }

  console.log('\nERROS DE CONSOLE/PAGINA:', erros.length ? erros : 'nenhum');
  await browser.close();
})().catch(e => { console.error('FALHOU:', e); process.exit(1); });
