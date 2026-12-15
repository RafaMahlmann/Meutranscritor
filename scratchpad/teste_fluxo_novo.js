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
  folders.push({ id: 'f_vox', name: 'Cliente Aurora', color: '#3b82f6', parentId: 'f_proj' });
  folders.push({ id: 'f_casa', name: 'Cliente Bravo', color: '#3b82f6', parentId: 'f_proj' });
  folders.push({ id: 'f_est', name: 'Estudos', color: '#a78bfa', parentId: null });
  folders.push({ id: 'f_est_a', name: 'Direito', color: '#a78bfa', parentId: 'f_est' });
  folders.push({ id: 'f_pes', name: 'Pessoal', color: '#10b981', parentId: null });
  saveFolders();
  addCard('Reuniao 1 texto curto.', null, 0, 'text', '', true, null, null, [], 'Reuniao 1', 'livre', false, 'f_proj');
  addCard('Reuniao 2, texto bem mais longo pra testar o traco da regua ficando maior que o da nota curta ao lado, com bastante conteudo mesmo.', null, 0, 'text', '', true, null, null, [], 'Reuniao 2', 'livre', false, 'f_proj');
  addCard('Reuniao 3.', null, 0, 'text', '', true, null, null, [], 'Reuniao 3', 'livre', false, 'f_proj');
  addCard('Aurora 1', null, 0, 'text', '', true, null, null, [], 'Aurora 1', 'livre', false, 'f_vox');
  addCard('Aurora 2', null, 0, 'text', '', true, null, null, [], 'Aurora 2', 'livre', false, 'f_vox');
  addCard('Bravo 1', null, 0, 'text', '', true, null, null, [], 'Bravo 1', 'livre', false, 'f_casa');
  addCard('Bravo 2', null, 0, 'text', '', true, null, null, [], 'Bravo 2', 'livre', false, 'f_casa');
  for (let i = 1; i <= 5; i++) addCard('Aula ' + i + ' de direito, prescricao e decadencia.', null, 0, 'text', '', true, null, null, [], 'Aula ' + i, 'livre', false, 'f_est_a');
  renderFolders();
  folderExpanded.add('f_proj'); folderExpanded.add('f_est'); saveFolders();
};

(async () => {
  const browser = await pw[motor].launch({ executablePath: EXE[motor] });
  const erros = [];
  const context = await browser.newContext({ viewport: { width: 1320, height: 880 } });
  await context.addInitScript(() => {
    localStorage.setItem('vox_mic_granted', '1');
    localStorage.setItem('vox_onboarded', '1');
    localStorage.setItem('vox_intro_seen', '1');
  });
  const page = await context.newPage();
  page.on('pageerror', e => erros.push('pageerror: ' + e.message));
  page.on('console', m => { const t = m.text(); if (m.type() === 'error' && !t.includes('ServiceWorker') && !t.includes('fetching the script')) erros.push('console: ' + t) });

  await page.goto('http://localhost:8843/index.html');
  await page.waitForTimeout(400);
  await page.evaluate(SEED);
  await page.evaluate(() => abrirFluxograma());
  await page.waitForTimeout(600);

  console.log('===== ' + motor.toUpperCase() + ' — Fluxograma =====\n');

  const nos = await page.evaluate(() => [...document.querySelectorAll('.fc-node')].map(n => ({
    rotulo: n.dataset.fcRotulo,
    count: n.querySelector('.fc-node-count')?.textContent,
    title: n.title,
    temFaixa: n.hasAttribute('data-fc-cor'),
    regua: n.querySelectorAll('.fc-regua i').length,
    mais: n.querySelector('.fc-regua-mais')?.textContent || null,
    alturas: [...n.querySelectorAll('.fc-regua i')].map(i => i.style.height),
  })));
  console.log('1) NÓS:', JSON.stringify(nos, null, 1));

  // esperado: Projetos direto=3, total=3+2+2+5=12; Cliente Aurora direto=2;
  // Cliente Bravo direto=2; Estudos direto=0, total=5; Direito direto=5; Pessoal 0.
  const esperado = {
    'Projetos': { direto: 3, total: 7 },   // 3 diretas + Aurora(2) + Bravo(2)
    'Cliente Aurora': { direto: 2, total: 2 },
    'Cliente Bravo': { direto: 2, total: 2 },
    'Estudos': { direto: 0, total: 5 },    // 0 diretas, so tem o que a subpasta Direito soma
    'Direito': { direto: 5, total: 5 },
    'Pessoal': { direto: 0, total: 0 },
  };
  let tudoCerto = true;
  for (const n of nos) {
    const e = esperado[n.rotulo]; if (!e) continue;
    const reguaOk = n.regua === Math.min(e.direto, 7);
    const countOk = +n.count === e.total;
    if (!reguaOk || !countOk) { tudoCerto = false; console.log(`   ERRO em "${n.rotulo}": esperava direto=${e.direto} total=${e.total}, achou regua=${n.regua} count=${n.count}`); }
  }
  console.log('2) contagem bate com o esperado:', tudoCerto ? 'SIM' : 'NAO');

  // a régua de "Reuniao 2" (texto longo) deve ser mais alta que a de "Reuniao 3" (texto curto)
  const projetos = nos.find(n => n.rotulo === 'Projetos');
  const alt = projetos.alturas.map(h => parseFloat(h));
  console.log('3) alturas dos tracinhos de Projetos (ordem das notas, mais recente primeiro):', alt, alt.some((a, i) => i > 0 && a !== alt[0]) ? '(variam)' : '(TODAS IGUAIS — regua nao reage ao tamanho do texto)');

  // painel: abre Projetos, confere lista DIRETA + rodape de subpastas
  await page.evaluate(() => { const b = [...document.querySelectorAll('.fc-node')].find(n => n.dataset.fcRotulo === 'Projetos'); _fcListarCards('f_proj', 'Projetos') });
  await page.waitForTimeout(500);
  const painel = await page.evaluate(() => {
    const p = document.getElementById('fcCardPanel');
    return {
      contador: p.querySelector('.fc-card-panel-dt')?.textContent,
      itens: p.querySelectorAll('.fc-lista-item').length,
      nomes: [...p.querySelectorAll('.fc-lista-nome')].map(e => e.textContent),
      rodape: p.querySelector('.fc-lista-rodape')?.textContent.trim() || '(sem rodape)',
    };
  });
  console.log('4) painel de Projetos (deve ser SÓ as 3 diretas + rodapé com 2 subpastas):', JSON.stringify(painel));

  // painel de Estudos: 0 diretas, mensagem de vazio correta, rodapé avisando da subpasta Direito
  await page.evaluate(() => _fcListarCards('f_est', 'Estudos'));
  await page.waitForTimeout(500);
  const painelEstudos = await page.evaluate(() => {
    const p = document.getElementById('fcCardPanel');
    return {
      contador: p.querySelector('.fc-card-panel-dt')?.textContent,
      vazio: p.querySelector('.fc-lista-vazia')?.textContent,
      rodape: p.querySelector('.fc-lista-rodape')?.textContent.trim() || '(sem rodape)',
    };
  });
  console.log('5) painel de Estudos (0 diretas mas 5 na subpasta):', JSON.stringify(painelEstudos));

  // cor da linha: pega o path que liga Tudo->Projetos e confere --fc-cor
  const linha = await page.evaluate(() => {
    const paths = [...document.querySelectorAll('.fc-link')];
    return paths.map(p => p.style.getPropertyValue('--fc-cor'));
  });
  console.log('6) cor de cada linha (--fc-cor):', JSON.stringify(linha));

  await page.screenshot({ path: `scratchpad/fluxo-shots/app_${motor}_fluxograma.png` });

  console.log('\nERROS:', erros.length ? erros : 'nenhum');
  await browser.close();
})().catch(e => { console.error('FALHOU:', e); process.exit(1) });
