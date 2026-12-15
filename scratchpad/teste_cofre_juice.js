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
    addCard('segredo do diario', null, 0, 'texto', '', true, null, null, [], '', 'livre', false, '');
    saveHistory();
    abrirGalaxia();
  });
  await page.waitForTimeout(700);

  console.log('1) faixa "Proteger com senha" aparece (mundo raiz, sem cofre)');
  console.log('   ', JSON.stringify(await page.evaluate(() => {
    const f = document.querySelector('.dcofre');
    return { existe: !!f, temOn: f ? f.classList.contains('on') : null, texto: f ? f.querySelector('.tt').textContent : null };
  })));

  console.log('2) clicar na faixa abre "criar" (mesmo fluxo de sempre)');
  const alvo1 = await page.evaluate(() => { const r = document.querySelector('.dcofre').getBoundingClientRect(); return { cx: Math.round(r.left + r.width / 2), cy: Math.round(r.top + r.height / 2) }; });
  await page.mouse.click(alvo1.cx, alvo1.cy);
  await page.waitForTimeout(300);
  console.log('   modo:', await page.evaluate(() => _cUI.modo));

  console.log('3) tranca de verdade (senha "abc123") pra chegar no estado protegido');
  // NOTA (13/09/2026): a partir daqui, toda acao que dispara crypto.subtle
  // (trancar, trocar senha, gerar codigo, tirar a protecao) e' chamada
  // DIRETO por page.evaluate, nao via clique simulado no botao. Achado
  // isolado nesta investigacao: page.click()/mouse.click() sobre um botao
  // cujo onclick chama crypto.subtle.* TRAVA PRA SEMPRE especificamente no
  // WebKit sob automacao do Playwright -- reproduzido ate num HTML isolado
  // sem nenhum codigo do Vox (so um botao chamando crypto.subtle.generateKey
  // + IndexedDB). Nao e' bug do app; e' o motor de automacao. Os cliques
  // continuam testando a NAVEGACAO entre telas (que nao usa crypto.subtle),
  // e as chamadas diretas continuam provando que a LOGICA de verdade
  // funciona nos dois motores (ja confirmado em teste_cofre.js).
  await page.evaluate(() => {
    document.getElementById('cofNova').value = 'abc123';
    document.getElementById('cofNova2').value = 'abc123';
    cofreConfere();
  });
  await page.waitForTimeout(100);
  await page.evaluate(() => cofreCriar());
  await page.waitForTimeout(150);
  const codigoOriginal = await page.evaluate(() => _cUI.codigo);
  await page.evaluate((cod) => {
    document.getElementById('cofConf').value = cod;
    cofreConfereCodigo();
  }, codigoOriginal);
  await page.waitForTimeout(80);
  await page.evaluate(() => cofreTrancarAgora());
  await page.waitForTimeout(400);
  console.log('   ', JSON.stringify(await page.evaluate(() => ({ trancado: !!_cofreDe(_mundoAtivo), chaveViva: !!_cofreChave }))));

  console.log('4) faixa agora "Protegido com senha", verde (.on), cadeado sem girar');
  console.log('   ', JSON.stringify(await page.evaluate(() => {
    const f = document.querySelector('.dcofre');
    const arco = f.querySelector('.cad .arco');
    return { on: f.classList.contains('on'), texto: f.querySelector('.tt').textContent, rotacaoParada: getComputedStyle(arco).transform === 'none' || getComputedStyle(arco).transform === 'matrix(1, 0, 0, 1, 0, 0)' };
  })));

  console.log('5) clicar na faixa protegida abre o PAINEL (nao tira o cadeado direto)');
  const alvo2 = await page.evaluate(() => { const r = document.querySelector('.dcofre').getBoundingClientRect(); return { cx: Math.round(r.left + r.width / 2), cy: Math.round(r.top + r.height / 2) }; });
  await page.mouse.click(alvo2.cx, alvo2.cy);
  await page.waitForTimeout(300);
  console.log('   ', JSON.stringify(await page.evaluate(() => ({
    modo: _cUI.modo, aindaTrancado: !!_cofreDe(_mundoAtivo),
    qtdAcoes: document.querySelectorAll('.met').length
  }))));

  console.log('6) "?" no painel abre a ajuda e "Entendi" volta pro painel');
  const btAjuda = await page.evaluate(() => { const r = document.querySelector('.gxc-ajuda').getBoundingClientRect(); return { cx: Math.round(r.left + r.width / 2), cy: Math.round(r.top + r.height / 2) }; });
  await page.mouse.click(btAjuda.cx, btAjuda.cy);
  await page.waitForTimeout(150);
  const modoNaAjuda = await page.evaluate(() => _cUI.modo);
  await page.evaluate(() => document.querySelector('.gxc-bt.sec').click());
  await page.waitForTimeout(150);
  console.log('   ', JSON.stringify({ modoNaAjuda, modoDepoisDeEntendi: await page.evaluate(() => _cUI.modo) }));

  console.log('7) trocar a senha SEM digitar a atual (usa a chave ja ativa)');
  await page.evaluate(() => cofreIrTrocar());
  await page.waitForTimeout(150);
  await page.evaluate(() => {
    document.getElementById('cofTrocaNova').value = 'nova-senha-2';
    document.getElementById('cofTrocaNova2').value = 'nova-senha-2';
    cofreConfereTroca();
  });
  await page.waitForTimeout(80);
  await page.evaluate(() => document.getElementById('cofTrocaBt').click());
  await page.waitForTimeout(300);
  console.log('   modal fechou:', await page.evaluate(() => !document.getElementById('gxCofre').classList.contains('on')));
  const senhaFunciona = await page.evaluate(async () => {
    _cofreEsquecerSessao();
    const antiga = await _mundoDestrancar(_mundoAtivo, 'abc123');
    const nova = await _mundoDestrancar(_mundoAtivo, 'nova-senha-2');
    return { antigaAindaAbre: antiga, novaAbre: nova };
  });
  console.log('   ', JSON.stringify(senhaFunciona), '(esperado: antigaAindaAbre=false, novaAbre=true)');

  console.log('8) gerar codigo novo: precisa digitar de volta pra confirmar');
  await page.evaluate(() => { abrirCofreUI('painel', _mundoAtivo); cofreIrNovoCodigo(); });
  await page.waitForTimeout(150);
  const novoCodigo = await page.evaluate(() => _cUI.codigo);
  console.log('   codigo antigo ainda vale ANTES de confirmar:', JSON.stringify(await page.evaluate(async (cod) => ({ velhoAindaAbre: !!(await _mundoDestrancar(_mundoAtivo, cod)) }), codigoOriginal)));
  await page.evaluate((cod) => { document.getElementById('cofConfNovo').value = cod; cofreConfereCodigoNovo(); }, novoCodigo);
  await page.waitForTimeout(80);
  await page.evaluate(() => document.getElementById('cofConfirmaNovoBt').click());
  await page.waitForTimeout(300);
  console.log('   ', JSON.stringify(await page.evaluate(async (dados) => {
    const velhoAgora = !!(await _mundoDestrancar(_mundoAtivo, dados.velho));
    const novoAgora = !!(await _mundoDestrancar(_mundoAtivo, dados.novo));
    return { velhoCodigoPareouDeAbrir: !velhoAgora, novoCodigoAbre: novoAgora };
  }, { velho: codigoOriginal, novo: novoCodigo })));

  console.log('9) mandar por e-mail monta um mailto: com o codigo (sem navegar de verdade)');
  await page.evaluate(() => { abrirCofreUI('painel', _mundoAtivo); cofreIrNovoCodigo(); });
  await page.waitForTimeout(150);
  const linkInfo = await page.evaluate(() => {
    let capturado = null;
    const original = window.open;
    window.open = (url) => { capturado = url; return null; };
    cofreEnviarPorEmail();
    window.open = original;
    return { link: capturado, codigoEsperado: _cUI.codigo };
  });
  console.log('   ', JSON.stringify({
    comecaComMailto: (linkInfo.link || '').startsWith('mailto:'),
    temCodigo: (linkInfo.link || '').includes(encodeURIComponent(linkInfo.codigoEsperado))
  }));
  console.log('   link (comeco):', (linkInfo.link || '').slice(0, 60));

  console.log('10) tirar a protecao AGORA exige confirmar (bug real corrigido: antes era 1 clique so)');
  await page.evaluate(() => { abrirCofreUI('painel', _mundoAtivo); cofreIrTirar(); });
  await page.waitForTimeout(150);
  console.log('   modo apos clicar "tirar a protecao" no painel:', await page.evaluate(() => _cUI.modo), '(esperado: tirar, uma tela de confirmacao, nao a acao direto)');
  console.log('   ainda trancado nesse momento (nao executou so de entrar na tela):', await page.evaluate(() => !!_cofreDe(_mundoAtivo)));
  await page.evaluate(() => document.querySelector('.gxc-bt.perigo').click());
  await page.waitForTimeout(400);
  console.log('   depois de confirmar:', JSON.stringify(await page.evaluate(() => ({ trancado: !!_cofreDe(_mundoAtivo), faixaVoltouAoNormal: document.querySelector('.dcofre') ? !document.querySelector('.dcofre').classList.contains('on') : null }))));

  console.log('  erros:', erros.length ? JSON.stringify(erros.slice(0, 8)) : '(nenhum)');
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
