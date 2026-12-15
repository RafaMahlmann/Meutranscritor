const path = require('path');
const pw = require('playwright-core');

async function roda(nome, browserType, exePath) {
  console.log(`\n========== ${nome} ==========`);
  const browser = await browserType.launch({ executablePath: exePath });
  const context = await browser.newContext({ viewport: { width: 1200, height: 900 } });
  await context.addInitScript(() => {
    localStorage.setItem('vox_mic_granted', '1');
    localStorage.setItem('vox_onboarded', '1');
    localStorage.setItem('vox_intro_seen', '1');
  });
  const page = await context.newPage();
  const erros = [];
  page.on('pageerror', e => erros.push('pageerror: ' + e.message));
  page.on('console', m => { if (m.type() === 'error') erros.push('console: ' + m.text()); });
  page.on('dialog', d => { erros.push('DIALOG NATIVO INESPERADO: ' + d.message()); d.dismiss(); });

  await page.goto('http://localhost:8010/index.html');
  await page.waitForTimeout(400);

  const ids = await page.evaluate(() => {
    folders.length = 0;
    folders.push({ id: 'f_casa', name: 'Casa', color: '#4885df', parentId: null });
    const ids = [];
    for (let i = 0; i < 5; i++) {
      const id = addCard('nota ' + i + ' pra teste de selecao em massa', null, 0, 'texto', '', true, null, null, [], '', 'livre', false, 'f_casa');
      ids.push(id);
    }
    saveHistory(); renderFolders(); applyFolderFilter();
    return ids;
  });
  await page.waitForTimeout(300);

  console.log('1) Botao Selecionar aparece, entra em modo selecao, marca 2 cards, barra mostra "2 selecionados" + Arquivar/Excluir');
  const r1 = await page.evaluate((ids) => {
    selEntrar();
    selAlterna(ids[0]); selAlterna(ids[1]);
    const bar = document.getElementById('selBar');
    const num = bar.querySelector('.sel-num i:not(.sobe)')?.textContent;
    const acts = [...bar.querySelectorAll('[data-sa]')].map(b => b.dataset.sa);
    return { barOn: bar.classList.contains('on'), num, acts, selCount: selIds.size };
  }, ids);
  console.log('  ', JSON.stringify(r1), '-- esperado: barOn:true, num:"2", acts inclui arq e lix, selCount:2');

  console.log('\n2) Arquivar em lote: some da pasta, toast com desfazer, desfazer volta');
  const r2 = await page.evaluate((ids) => {
    let capturaToast = null;
    const toastOrig = window.toastDesfazer;
    window.toastDesfazer = (msg, fn) => { capturaToast = { msg, fn }; };
    _selAcao('arq');
    const arquivados = ids.slice(0, 2).every(id => document.getElementById(id).dataset.arch === '1');
    const aindaNaPasta = _cardsDaVista().length;
    let voltouAposUndo = null;
    if (capturaToast) {
      capturaToast.fn();
      voltouAposUndo = ids.slice(0, 2).every(id => document.getElementById(id).dataset.arch === undefined);
    }
    window.toastDesfazer = toastOrig;
    return { temToast: !!capturaToast, msg: capturaToast?.msg, arquivados, aindaNaPasta, voltouAposUndo, selModoSaiu: !selModo };
  }, ids);
  console.log('  ', JSON.stringify(r2), '-- esperado: temToast:true, arquivados:true, aindaNaPasta:3, voltouAposUndo:true, selModoSaiu:true');

  console.log('\n3) Excluir em lote (pasta comum): vai pra Lixeira de verdade, sem confirm() nativo');
  const r3 = await page.evaluate((ids) => {
    selEntrar(); selAlterna(ids[2]); selAlterna(ids[3]);
    let capturaToast = null;
    const toastOrig = window.toastDesfazer;
    window.toastDesfazer = (msg, fn) => { capturaToast = { msg, fn }; };
    _selAcao('lix');
    window.toastDesfazer = toastOrig;
    const naLixeira = ids.slice(2, 4).every(id => document.getElementById(id).dataset.del === '1');
    return { temToast: !!capturaToast, msg: capturaToast?.msg, naLixeira };
  }, ids);
  console.log('  ', JSON.stringify(r3), '-- esperado: temToast:true, naLixeira:true (nenhum dialog nativo deve ter disparado)');

  console.log('\n4) Vista Lixeira: pilula Restaurar aparece, restaurar 1 card devolve pra pasta e mensagem diz o nome dela');
  const r4 = await page.evaluate((ids) => {
    activeFolderId = VISTA_LIX;
    applyFolderFilter();
    const card = document.getElementById(ids[2]);
    const pilula = card.querySelector('.ch-restaurar-btn');
    let capturaToast = null;
    const toastOrig = window.toastDesfazer;
    window.toastDesfazer = (msg, fn) => { capturaToast = { msg, fn }; };
    pilula.click();
    window.toastDesfazer = toastOrig;
    return {
      temPilula: !!pilula,
      msg: capturaToast?.msg,
      voltouPraCasa: card.dataset.del === undefined && card.dataset.folder === 'f_casa'
    };
  }, ids);
  console.log('  ', JSON.stringify(r4), '-- esperado: temPilula:true, msg menciona "Casa", voltouPraCasa:true');

  console.log('\n5) Vista Lixeira: excluir em lote de verdade (apagar de vez) pede confirmacao DENTRO da barra, nao confirm() nativo');
  const r5 = await page.evaluate((ids) => {
    selEntrar(); selAlterna(ids[3]);
    _selAcao('devez'); // deveria armar a barra vermelha, nao apagar ainda
    const existeAntes = !!document.getElementById(ids[3]);
    const barPerigo = document.getElementById('selBar').classList.contains('perigo');
    _selAcao('devezSim'); // agora sim confirma
    const existeDepois = !!document.getElementById(ids[3]);
    return { barPerigo, existeAntes, existeDepois };
  }, ids);
  console.log('  ', JSON.stringify(r5), '-- esperado: barPerigo:true, existeAntes:true, existeDepois:false');

  console.log('\n6) Mural (Orbita) excluir: vai pra lixeira (nao doDelete), sem confirm() nativo, com Arquivar disponivel');
  const r6 = await page.evaluate(() => {
    activeFolderId = null;
    applyFolderFilter();
    const id = addCard('nota do mural', null, 0, 'texto', '', true, null, null, [], '', 'livre', false, 'f_casa');
    saveHistory(); renderFolders();
    abrirOrbital();
    return id;
  });
  await page.waitForTimeout(400);
  const r6b = await page.evaluate((id) => {
    _orbTocar('f_casa');
    return true;
  });
  await page.waitForTimeout(200);
  const r6c = await page.evaluate((id) => {
    _orbTocar('f_casa');
    return true;
  });
  await page.waitForTimeout(400);
  const r6d = await page.evaluate((id) => {
    const corpo = document.querySelector(`#orbMural .orb-mural-it[data-nid="${id}"] .orb-mural-corpo`);
    if (corpo) corpo.click();
    const temArquivar = !!document.querySelector('#orbMural .orb-mural-acoes button[onclick*="_orbMuralArquivar"]');
    let capturaToast = null;
    const toastOrig = window.toastDesfazer;
    window.toastDesfazer = (msg, fn) => { capturaToast = { msg, fn }; };
    _orbMuralExcluir(id);
    window.toastDesfazer = toastOrig;
    const naLixeira = document.getElementById(id)?.dataset.del === '1';
    return { temArquivar, temToast: !!capturaToast, naLixeira };
  }, r6);
  console.log('  ', JSON.stringify(r6d), '-- esperado: temArquivar:true, temToast:true, naLixeira:true');

  console.log('\n7) Card unico fora do modo selecao continua sem perguntar nada (regressao 19/08)');
  const r7 = await page.evaluate(() => {
    fecharOrbital();
    activeFolderId = null; applyFolderFilter();
    const id = addCard('nota solo', null, 0, 'texto', '', true, null, null, [], '', 'livre', false, 'f_casa');
    saveHistory(); renderFolders(); applyFolderFilter();
    let capturaToast = null;
    const toastOrig = window.toastDesfazer;
    window.toastDesfazer = (msg, fn) => { capturaToast = { msg, fn }; };
    askDel(id); // fora da lixeira: nao deveria abrir .conf-overlay
    window.toastDesfazer = toastOrig;
    const confAberto = document.getElementById('conf-' + id)?.classList.contains('on');
    return { confAberto: !!confAberto, temToast: !!capturaToast, naLixeira: document.getElementById(id).dataset.del === '1' };
  });
  console.log('  ', JSON.stringify(r7), '-- esperado: confAberto:false, temToast:true, naLixeira:true (sem pergunta, so desfazer)');

  console.log('\nerros de console/pagina/dialogs:', erros.length ? JSON.stringify(erros.slice(0, 15)) : '(nenhum)');
  await browser.close();
}

(async () => {
  const chromiumExe = path.join(process.env.USERPROFILE, 'AppData/Local/ms-playwright/chromium-1232/chrome-win64/chrome.exe');
  const webkitExe = path.join(process.env.USERPROFILE, 'AppData/Local/ms-playwright/webkit-2336/Playwright.exe');
  await roda('CHROMIUM', pw.chromium, chromiumExe);
  await roda('WEBKIT', pw.webkit, webkitExe);
})().catch(e => { console.error('FALHOU:', e); process.exit(1); });
