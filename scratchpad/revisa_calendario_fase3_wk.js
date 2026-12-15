const path = require('path');
const pw = require('playwright-core');

async function roda(nome, browserType, exePath) {
  console.log(`\n========== ${nome} ==========`);
  const browser = await browserType.launch({ executablePath: exePath });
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
    folders.push({ id: 'f_x', name: 'X', color: '#8b5cf6', parentId: null });
    const hj = new Date();
    for (let i = 0; i < 15; i++) {
      const id = addCard('nota ' + i, null, 0, 'texto', '', true, null, null, [], '', 'livre', false, 'f_x');
      const d = new Date(hj); d.setDate(d.getDate() - i * 3);
      document.getElementById(id).dataset.quando = d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
    }
    saveHistory(); renderFolders();
    abrirCalendario();
  });
  await page.waitForTimeout(400);

  console.log('1) Zoom pra fora: Mes -> Semestre -> Ano, via botao');
  const r1 = await page.evaluate(() => {
    const seq = [];
    seq.push(document.getElementById('calOverlay').dataset.visao);
    _calZoomFora(); seq.push(document.getElementById('calOverlay').dataset.visao);
    _calZoomFora(); seq.push(document.getElementById('calOverlay').dataset.visao);
    const desabilitadoNoAno = document.getElementById('calZoom').disabled;
    return { seq, desabilitadoNoAno };
  });
  console.log('  ', JSON.stringify(r1), '-- esperado: ["mes","sem","ano"], desabilitado no Ano: true');

  console.log('\n2) Tocar num mini-mes no Ano abre aquele mes');
  const r2 = await page.evaluate(() => {
    const hj = new Date();
    const mesAlvo = (hj.getMonth() + 3) % 12;
    _calAbrirMesDoMini(mesAlvo, document.querySelectorAll('.cal-mm')[mesAlvo]);
    const foco = _calFoco;
    return { visao: document.getElementById('calOverlay').dataset.visao, mesAberto: foco ? foco.getMonth() : -1, mesAlvo };
  });
  console.log('  ', JSON.stringify(r2), '-- mesAberto deve bater com mesAlvo, visao deve ser "mes"');

  console.log('\n3) "Hoje" funciona nas 4 visoes (Dia, Mes, Semestre, Ano)');
  const r3 = await page.evaluate(() => {
    const hj = new Date();
    // vai pro ano passado, depois aperta Hoje
    _calTrocarDegrau('ano'); _calAndar(-3); _calHoje();
    const anoOk = _calAnoFoco === hj.getFullYear();
    _calTrocarDegrau('sem'); _calAndar(-3); _calHoje();
    const semOk = _calAnoFoco === hj.getFullYear() && _calSemFoco === (hj.getMonth() < 6 ? 0 : 1);
    _calTrocarDegrau('mes'); _calAndar(-5); _calHoje();
    const mesOk = _calFoco.getFullYear() === hj.getFullYear() && _calFoco.getMonth() === hj.getMonth();
    return { anoOk, semOk, mesOk };
  });
  console.log('  ', JSON.stringify(r3), '-- todos devem ser true');

  console.log('\n4) Destaque .hoje do MES nao foi alterado (visual/logica)');
  const r4 = await page.evaluate(() => {
    _calTrocarDegrau('mes'); _calHoje();
    const hj = new Date();
    const k = hj.getFullYear() + '-' + String(hj.getMonth() + 1).padStart(2, '0') + '-' + String(hj.getDate()).padStart(2, '0');
    const cel = [..._calGradeEl.children].find(c => c.dataset.dia === k);
    return { celTemHoje: cel ? cel.classList.contains('hoje') : null };
  });
  console.log('  ', JSON.stringify(r4), '-- celTemHoje deve ser true');

  console.log('\n5) Navegacao de semestre (virar pra tras e pra frente) preserva ano/semestre corretos');
  const r5 = await page.evaluate(() => {
    _calTrocarDegrau('sem');
    _calAnoFoco = 2026; _calSemFoco = 0; // 1o semestre 2026
    _calAndar(-1); // deveria ir pro 2o semestre de 2025
    const passo1 = { ano: _calAnoFoco, sem: _calSemFoco };
    _calAndar(1); _calAndar(1); // volta, depois avanca mais um -> 2o sem 2026
    const passo2 = { ano: _calAnoFoco, sem: _calSemFoco };
    return { passo1, passo2 };
  });
  console.log('  ', JSON.stringify(r5), '-- passo1: {ano:2025,sem:1} | passo2: {ano:2026,sem:1}');

  console.log('\n6) Sem regressao: visao Dia e Mes (fase 1/2a) continuam funcionando');
  const r6 = await page.evaluate(() => {
    _calVoltarPraMes();
    const dias = document.querySelectorAll('.cal-cel').length;
    fecharCalendario();
    const fechado = !document.getElementById('calOverlay').classList.contains('on');
    return { dias, fechado };
  });
  console.log('  ', JSON.stringify(r6), '-- dias deve ser 42, fechado true');

  console.log('\nerros de console/pagina:', erros.length ? JSON.stringify(erros.slice(0, 10)) : '(nenhum)');
  await browser.close();
}

(async () => {
  const chromiumExe = path.join(process.env.USERPROFILE, 'AppData/Local/ms-playwright/chromium-1232/chrome-win64/chrome.exe');
  const webkitExe = path.join(process.env.USERPROFILE, 'AppData/Local/ms-playwright/webkit-2336/Playwright.exe'); await roda('WEBKIT', pw.webkit, webkitExe);
})().catch(e => { console.error('FALHOU:', e); process.exit(1); });
