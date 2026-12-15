const path = require('path');
const pw = require('playwright-core');

async function roda(nome, tipo, exe, lang) {
  console.log('\n========== ' + nome + ' · ' + lang + ' ==========');
  const b = await tipo.launch({ executablePath: exe });
  const c = await b.newContext({ viewport: { width: 1280, height: 860 } });
  await c.addInitScript((l) => {
    localStorage.setItem('vox_mic_granted', '1'); localStorage.setItem('vox_onboarded', '1');
    localStorage.setItem('vox_intro_seen', '1'); localStorage.setItem('vox_lang', l);
  }, lang);
  const page = await c.newPage();
  const erros = [];
  page.on('pageerror', e => erros.push('pageerror: ' + e.message));
  page.on('console', m => { if (m.type() === 'error') erros.push('console: ' + m.text().slice(0, 160)); });
  await page.goto('http://localhost:8010/index.html', { waitUntil: 'domcontentloaded' });
  await page.waitForTimeout(1500);

  await page.evaluate(() => {
    folders.length = 0;
    ['Sanepar', 'Copel', 'Casa', 'Advogado', 'Escola', 'Medico', 'Carro'].forEach((n, i) => {
      folders.push({ id: 'f' + i, name: n, color: '#10b981', parentId: null });
    });
    for (let i = 0; i < 7; i++) {
      for (let j = 0; j < 3; j++) addCard('nota ' + i + '-' + j, null, 0, 'texto', '', true, null, null, [], '', 'livre', false, 'f' + i);
    }
    saveHistory(); saveFolders(); renderFolders();
    abrirOrbital();
  });
  await page.waitForTimeout(1200);

  console.log('=== ORBITA ===');
  console.log('1) abrir 3 selos de pastas diferentes: todos ficam abertos');
  async function clicaSelo(nome) {
    const alvo = await page.evaluate((nm) => {
      const el = [...document.querySelectorAll('.orb-no')].find(n => (n.querySelector('.orb-no-rotulo') || {}).textContent === nm);
      if (!el) return null;
      const s = el.querySelector('.orb-selo'); if (!s) return null;
      const r = s.getBoundingClientRect();
      return { cx: Math.round(r.left + r.width / 2), cy: Math.round(r.top + r.height / 2) };
    }, nome);
    if (!alvo) { console.log('   NAO ACHEI SELO DE', nome); return; }
    await page.mouse.click(alvo.cx, alvo.cy);
    await page.waitForTimeout(250);
  }
  await clicaSelo('Sanepar'); await clicaSelo('Carro'); await clicaSelo('Copel');
  console.log('   ', JSON.stringify(await page.evaluate(() => ({
    qtdInstancias: document.querySelectorAll('.orb-mural.fich-inst').length,
    qtdNoRegistro: _fichLista('orb').length,
    nomes: _fichLista('orb').map(f => f.nome)
  }))));

  console.log('2) clicar de novo no selo do Sanepar (ja aberto): nao duplica, traz pra frente e pulsa');
  const antesQtd = await page.evaluate(() => _fichLista('orb').length);
  await clicaSelo('Sanepar');
  console.log('   ', JSON.stringify(await page.evaluate((antes) => ({
    qtdContinuaIgual: _fichLista('orb').length === antes,
    focoEhSanepar: _fichFocoAtual.orb && _fichFocoAtual.orb.pastaId === 'f0'
  }), antesQtd)));

  console.log('3) fechar so o do Carro: os outros dois continuam');
  const uidCarro = await page.evaluate(() => _fichDe('orb', 'f6').uid);
  await page.evaluate((uid) => _fichFechar(uid), uidCarro);
  await page.waitForTimeout(500);
  console.log('   ', JSON.stringify(await page.evaluate(() => ({
    restantes: _fichLista('orb').map(f => f.nome),
    elementoSumiu: !document.querySelector('.orb-mural.fich-inst[id="fich-' + _fichAbertos.find(f=>f.pastaId==='f6') + '"]')
  }))));

  console.log('4) o fichario em foco tem classe fich-foco; os outros nao');
  console.log('   ', JSON.stringify(await page.evaluate(() => {
    const insts = _fichLista('orb');
    return insts.map(f => ({ nome: f.nome, foco: f.el.classList.contains('fich-foco') }));
  })));

  console.log('5) arrastar um fichario pela alca continua funcionando (drag generico)');
  const drag = await page.evaluate(() => {
    const inst = _fichLista('orb')[0];
    const r = inst.el.getBoundingClientRect();
    return { antes: { x: r.left, y: r.top }, uid: inst.uid };
  });
  const alcaRect = await page.evaluate((uid) => {
    const inst = _fichPorUid(uid);
    const r = inst.el.querySelector('.orb-mural-alca').getBoundingClientRect();
    return { cx: r.left + r.width / 2, cy: r.top + r.height / 2 };
  }, drag.uid);
  await page.mouse.move(alcaRect.cx, alcaRect.cy);
  await page.mouse.down();
  await page.mouse.move(alcaRect.cx + 120, alcaRect.cy + 60, { steps: 8 });
  await page.mouse.up();
  await page.waitForTimeout(150);
  console.log('   ', JSON.stringify(await page.evaluate((uid) => {
    const inst = _fichPorUid(uid);
    const r = inst.el.getBoundingClientRect();
    return { moveu: r };
  }, drag.uid)), '(esperado: x/y ~120/60px maior que antes)', JSON.stringify(drag.antes));

  console.log('6) excluir uma nota de dentro de um fichario nao mexe no outro');
  const outroUid = await page.evaluate(() => _fichLista('orb').find(f => f.pastaId !== 'f0')?.uid);
  const cardAlvo = await page.evaluate((uid) => {
    const inst = _fichPorUid(uid);
    const item = inst.el.querySelector('.orb-mural-it');
    return { cardId: item ? item.dataset.nid : null, contagemAntes: _orbCardsDiretos(inst.pastaId).length };
  }, outroUid);
  await page.evaluate(({ uid, cardId }) => _fichOrbExcluir(uid, cardId), { uid: outroUid, cardId: cardAlvo.cardId });
  await page.waitForTimeout(200);
  console.log('   ', JSON.stringify(await page.evaluate(({ uid }) => {
    const inst = _fichPorUid(uid);
    return { contagemDepois: _orbCardsDiretos(inst.pastaId).length, outrosIntactos: _fichLista('orb').filter(f => f.uid !== uid).every(f => _orbCardsDiretos(f.pastaId).length === 3) };
  }, { uid: outroUid })), '(esperado contagemDepois = 2, outrosIntactos = true)');

  console.log('7) teto por area + LRU: abrir MUITOS selos, nenhum trava, o total nao passa do teto');
  for (const nm of ['Advogado', 'Escola', 'Medico', 'Sanepar', 'Copel', 'Advogado']) await clicaSelo(nm);
  console.log('   ', JSON.stringify(await page.evaluate(() => ({ teto: _fichTeto(), abertos: _fichLista('orb').length }))));

  console.log('8) modo gaveta (celular): NAO cria registro, comportamento antigo (substitui)');
  await page.evaluate(() => { _fichFecharTodos('orb'); });
  await page.waitForTimeout(500);
  const c2 = await b.newContext({ viewport: { width: 390, height: 844 } });
  await c2.addInitScript((l) => {
    localStorage.setItem('vox_mic_granted', '1'); localStorage.setItem('vox_onboarded', '1');
    localStorage.setItem('vox_intro_seen', '1'); localStorage.setItem('vox_lang', l);
  }, lang);
  const p2 = await c2.newPage();
  p2.on('pageerror', e => erros.push('gaveta pageerror: ' + e.message));
  await p2.goto('http://localhost:8010/index.html', { waitUntil: 'domcontentloaded' });
  await p2.waitForTimeout(1500);
  await p2.evaluate(() => {
    folders.length = 0;
    folders.push({ id: 'f0', name: 'Sanepar', color: '#10b981', parentId: null });
    folders.push({ id: 'f1', name: 'Copel', color: '#f59e0b', parentId: null });
    addCard('nota', null, 0, 'texto', '', true, null, null, [], '', 'livre', false, 'f0');
    addCard('nota2', null, 0, 'texto', '', true, null, null, [], '', 'livre', false, 'f1');
    saveHistory(); saveFolders(); renderFolders();
    abrirOrbital();
  });
  await p2.waitForTimeout(1200);
  const selo1 = await p2.evaluate(() => {
    const el = [...document.querySelectorAll('.orb-no')].find(n => (n.querySelector('.orb-no-rotulo') || {}).textContent === 'Sanepar');
    const s = el.querySelector('.orb-selo'); const r = s.getBoundingClientRect();
    return { cx: Math.round(r.left + r.width / 2), cy: Math.round(r.top + r.height / 2) };
  });
  await p2.mouse.click(selo1.cx, selo1.cy);
  await p2.waitForTimeout(400);
  console.log('   ', JSON.stringify(await p2.evaluate(() => ({ registroVazio: _fichLista('orb').length === 0, muralAberto: document.getElementById('orbMural').classList.contains('on') }))));
  await c2.close();

  console.log('\n=== FLUXOGRAMA ===');
  await page.evaluate(() => { fecharOrbital(); });
  await page.waitForTimeout(300);
  await page.evaluate(() => { abrirFluxograma(); });
  await page.waitForTimeout(1000);

  async function clicaNo(nome) {
    const alvo = await page.evaluate((nm) => {
      const el = [...document.querySelectorAll('.fc-node')].find(n => (n.querySelector('.fc-node-label') || {}).textContent === nm);
      if (!el) return null;
      const r = el.getBoundingClientRect();
      return { cx: Math.round(r.left + r.width / 2), cy: Math.round(r.top + r.height / 2) };
    }, nome);
    if (!alvo) { console.log('   NAO ACHEI NO', nome); return; }
    await page.mouse.click(alvo.cx, alvo.cy);
    await page.waitForTimeout(250);
  }
  console.log('1) abrir 3 pastas: a primeira fica DOCADA (e o proprio #fcCardPanel), as outras cascata');
  await clicaNo('Sanepar'); await clicaNo('Casa'); await clicaNo('Escola');
  console.log('   ', JSON.stringify(await page.evaluate(() => ({
    qtd: _fichLista('fc').length,
    primeiraEhOFcCardPanel: _fichLista('fc')[0].el.id === 'fcCardPanel',
    docadas: _fichLista('fc').filter(f => f.docado).length
  }))));

  console.log('2) posicoes em cascata (nao exatamente sobrepostas)');
  console.log('   ', JSON.stringify(await page.evaluate(() => _fichLista('fc').map(f => { const r = f.el.getBoundingClientRect(); return { nome: f.nome, x: Math.round(r.left), y: Math.round(r.top) }; }))));

  console.log('3) fechar a DOCADA: uma das outras assume a vaga (docado=true, CSS de encaixe)');
  const uidDocado = await page.evaluate(() => _fichLista('fc').find(f => f.docado).uid);
  await page.evaluate((uid) => _fichFechar(uid), uidDocado);
  await page.waitForTimeout(500);
  console.log('   ', JSON.stringify(await page.evaluate(() => ({
    restantes: _fichLista('fc').length,
    novaDocada: _fichLista('fc').find(f => f.docado)?.nome || null
  }))));

  console.log('4) renomear/excluir/arquivar dentro de UMA instancia nao mexe nas outras');
  const alvoFc = await page.evaluate(() => {
    const inst = _fichLista('fc')[0];
    const item = inst.el.querySelector('.fc-lista-item-corpo');
    return { uid: inst.uid, temItem: !!item };
  });
  console.log('   instancia valida:', JSON.stringify(alvoFc));

  console.log('erros:', erros.length ? JSON.stringify(erros.slice(0, 10)) : '(nenhum)');
  await b.close();
  return erros.length;
}

(async () => {
  const ch = path.join(process.env.USERPROFILE, 'AppData/Local/ms-playwright/chromium-1232/chrome-win64/chrome.exe');
  const wk = path.join(process.env.USERPROFILE, 'AppData/Local/ms-playwright/webkit-2336/Playwright.exe');
  let e = 0;
  e += await roda('CHROMIUM', pw.chromium, ch, 'pt');
  e += await roda('WEBKIT', pw.webkit, wk, 'en');
  console.log('\n>>> erros:', e);
  if (e) process.exit(1);
})().catch(e => { console.error('FALHOU:', e); process.exit(1); });
