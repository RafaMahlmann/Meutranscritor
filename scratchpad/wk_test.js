const { webkit, chromium } = require('playwright-core');
const url = 'file:///C:/Users/xrafa/Programas/Meutranscritor/index.html';

async function run(engineName, engine) {
  const browser = await engine.launch();
  const page = await browser.newPage({ viewport: { width: 820, height: 1100 } });
  const errors = [];
  page.on('pageerror', e => errors.push('pageerror: ' + e.message));
  page.on('console', msg => { if (msg.type() === 'error' && !/ServiceWorker|Content Security Policy|Fetch API/.test(msg.text())) errors.push('console: ' + msg.text()); });
  await page.goto(url);
  await page.waitForTimeout(500);

  const result = await page.evaluate(() => {
    document.getElementById('micOverlay')?.remove();
    const out = {};
    // Teste 1: recepção 0/6 mostra explicação + cancelar
    _txpReceberFatia('ce','abcd',1,6,1,3,'x');
    out.recepcao_titulo = document.querySelector('.tx-modal .tx-title')?.textContent;
    out.recepcao_tem_cancelar = [...document.querySelectorAll('.tx-modal button')].some(b=>b.textContent.includes('Cancelar recebimento'));
    closeTxOverlay();

    // Teste 2: card "Já tenho a chave"
    openModal();
    document.getElementById('cfgPaneText').style.display='block';
    applyTxtAIPreset('deepseek');
    out.card_botao = [...document.querySelectorAll('.tx-modal button')].map(b=>b.textContent);
    closeTxOverlay();
    closeModal();

    // Teste 3: pastas no iPad
    folders.length = 0;
    folders.push({id:'f3a',name:'Vox — My Transcriber',color:'#f59b53',parentId:null});
    saveFolders(); renderFolders();
    document.getElementById('foldersBar').classList.add('open');
    out.pastas_bar_largura = getComputedStyle(document.getElementById('foldersBar')).width;

    // Teste 4: menu de três pontinhos não vaza da tela
    toggleHdMore();
    const r = document.getElementById('hdMoreDrop').getBoundingClientRect();
    out.menu_visivel = r.left >= 0 && r.right <= window.innerWidth;
    toggleHdMore();

    return out;
  });

  // Teste 5: "Enviei esta" bloqueado até copiar/compartilhar (async, fora do evaluate síncrono)
  const list = await page.evaluateHandle(() => document.getElementById('cardsList'));
  await page.evaluate(() => {
    folders.push({id:'f9',name:'valle',color:'#5fa2f7',parentId:null});
    saveFolders();
    const el = document.createElement('div');
    el.className = 'card'; el.id = 'cardteste';
    el.dataset.folder = 'f9'; el.dataset.sessionName = 'card grande'; el.dataset.dt = new Date().toISOString();
    el.innerHTML = '<textarea>' + 'x'.repeat(4000) + '</textarea>';
    document.getElementById('cardsList').appendChild(el);
    renderFolders();
    abrirSalaEnvio('f9');
    document.getElementById('txpLock').checked = false;
  });
  await page.evaluate(() => txpMontar());
  await page.waitForTimeout(300);
  result.envio_desbloqueado_antes = await page.evaluate(() => {
    const b = [...document.querySelectorAll('.tx-modal button')].find(x => x.textContent.includes('Enviei esta'));
    return !b.disabled;
  });
  result.envio_confirma_direto_ignora = await page.evaluate(() => {
    txpConfirmar();
    return _txpState.feitas.size;
  });
  await page.evaluate(() => { _txpMarcarFatiaCopiada(_txpState); _txpRenderEnviar(); });
  result.envio_desbloqueado_depois = await page.evaluate(() => {
    const b = [...document.querySelectorAll('.tx-modal button')].find(x => x.textContent.includes('Enviei esta'));
    return !b.disabled;
  });
  result.envio_confirma_final = await page.evaluate(() => {
    txpConfirmar();
    return document.querySelector('.tx-modal .tx-title')?.textContent;
  });

  await browser.close();
  return { engineName, result, errors };
}

(async () => {
  for (const [name, engine] of [['WebKit', webkit], ['Chromium', chromium]]) {
    try {
      const { result, errors } = await run(name, engine);
      console.log('=== ' + name + ' ===');
      console.log(JSON.stringify(result, null, 2));
      if (errors.length) console.log('ERROS:', errors);
      else console.log('sem erros de console/página');
    } catch (e) {
      console.log('=== ' + name + ' FALHOU ===', e.message);
    }
  }
})();
