const path = require('path');
const pw = require('playwright-core');

// O cofre de mundo: trancar, recarregar, destrancar com senha e com o codigo
// de recuperacao. O que este teste tem que provar e que o historico NUNCA
// aparece em texto puro no banco depois de trancado, e que senha errada nao
// abre.
async function roda(nome, tipo, exe) {
  console.log('\n========== ' + nome + ' ==========');
  const b = await tipo.launch({ executablePath: exe });
  const c = await b.newContext({ viewport: { width: 1280, height: 860 } });
  await c.addInitScript(() => {
    localStorage.setItem('vox_mic_granted', '1'); localStorage.setItem('vox_onboarded', '1');
    localStorage.setItem('vox_intro_seen', '1'); localStorage.setItem('vox_lang', 'pt');
  });
  const page = await c.newPage();
  const erros = [];
  page.on('pageerror', e => erros.push('pageerror: ' + e.message));
  page.on('console', m => { if (m.type() === 'error') erros.push('console: ' + m.text().slice(0, 130)); });
  await page.goto('http://localhost:8010/index.html', { waitUntil: 'domcontentloaded' });
  await page.waitForTimeout(1800);

  const SEGREDO = 'batata-frita-42';

  console.log('1) trancar o mundo ativo e conferir que o banco ficou cifrado');
  const r1 = await page.evaluate(async (senha) => {
    await idbSet('vox_history', [{ text: 'segredo do diario', tags: ['x'] }, { text: 'outra nota' }]);
    const antesCru = await _idbGetBruto(_mundoChave('vox_history'));
    // 13/09/2026: _mundoTrancar passou a receber o codigo de fora (o bug
    // real que a UI escondia -- ver comentario na funcao) em vez de gerar
    // o proprio por dentro.
    const codigo = _cofreNovoCodigo();
    await _mundoTrancar(_mundoAtivo, senha, codigo);
    const depoisCru = await _idbGetBruto(_mundoChave('vox_history'));
    const lidoPeloApp = await idbGet('vox_history');
    return {
      codigo,
      formatoDoCodigo: /^[A-Z2-9]{4}(-[A-Z2-9]{4}){5}$/.test(codigo),
      antesEraTextoPuro: Array.isArray(antesCru),
      agoraEstaCifrado: !!(depoisCru && depoisCru.__cofre),
      textoSumiuDoBanco: JSON.stringify(depoisCru).indexOf('segredo do diario') < 0,
      appAindaLe: Array.isArray(lidoPeloApp) && lidoPeloApp.length === 2 && lidoPeloApp[0].text === 'segredo do diario',
      cofreNoCadastro: !!_cofreDe(_mundoAtivo)
    };
  }, SEGREDO);
  console.log('   ', JSON.stringify(r1));

  console.log('2) recarregar: a chave da sessao segura, e o app continua lendo');
  await page.reload({ waitUntil: 'domcontentloaded' });
  await page.waitForTimeout(2200);
  console.log('   ', JSON.stringify(await page.evaluate(async () => {
    const h = await idbGet('vox_history');
    return {
      trancado: _mundoTrancado(_mundoAtivo), chaveViva: _mundoAbertoAgora(),
      leuCerto: Array.isArray(h) && h.length === 2 && h[0].text === 'segredo do diario'
    };
  })));

  console.log('3) sessao NOVA (aba limpa): sem a chave, o historico volta cifrado');
  // ABA nova no MESMO contexto: sessionStorage nasce vazio (e o que simula uma
  // sessao nova) mas o IndexedDB e o localStorage sao os mesmos. Contexto novo
  // nao serve: o storageState do Playwright nao carrega IndexedDB.
  const p2 = await c.newPage();
  await p2.goto('http://localhost:8010/index.html', { waitUntil: 'domcontentloaded' });
  await p2.waitForTimeout(2200);
  console.log('   ', JSON.stringify(await p2.evaluate(async () => {
    const h = await idbGet('vox_history');
    return { chaveViva: _mundoAbertoAgora(), voltouCifrado: !!(h && h.__cofre), naoEhArray: !Array.isArray(h) };
  })));

  console.log('4) senha errada nao abre; senha certa abre');
  console.log('   ', JSON.stringify(await p2.evaluate(async (senha) => {
    const errada = await _mundoDestrancar(_mundoAtivo, senha + 'x');
    const certa = await _mundoDestrancar(_mundoAtivo, senha);
    const h = await idbGet('vox_history');
    return { comSenhaErrada: errada, comSenhaCerta: certa, leuDepois: Array.isArray(h) && h[0].text === 'segredo do diario' };
  }, SEGREDO)));

  console.log('5) o codigo de recuperacao abre igual (numa terceira sessao)');
  const p3 = await c.newPage();
  await p3.goto('http://localhost:8010/index.html', { waitUntil: 'domcontentloaded' });
  await p3.waitForTimeout(2200);
  console.log('   ', JSON.stringify(await p3.evaluate(async (codigo) => {
    const ok = await _mundoDestrancar(_mundoAtivo, codigo);
    const comEspacos = _cofreNormalizar(codigo.toLowerCase().replace(/-/g, ' '));
    const h = await idbGet('vox_history');
    return { abriuComCodigo: ok, leuDepois: Array.isArray(h) && h[0].text === 'segredo do diario', normalizaMinuscula: comEspacos === _cofreNormalizar(codigo) };
  }, r1.codigo)));

  console.log('6) trocar a senha sem recriptografar, e a antiga para de valer');
  // 13/09/2026: _mundoTrocarSenha passou a usar a chave JA ATIVA na sessao
  // (a pessoa esta dentro do mundo destrancado, nao precisa provar de novo
  // que sabe a senha) -- p3 ja destrancou com o codigo no passo 5, entao
  // a chave ja esta la.
  console.log('   ', JSON.stringify(await p3.evaluate(async (senha) => {
    const ok = await _mundoTrocarSenha(_mundoAtivo, 'nova-senha-99');
    _cofreEsquecerSessao();
    const antiga = await _mundoDestrancar(_mundoAtivo, senha);
    const nova = await _mundoDestrancar(_mundoAtivo, 'nova-senha-99');
    const h = await idbGet('vox_history');
    return { trocou: ok, antigaAindaAbre: antiga, novaAbre: nova, conteudoIntacto: Array.isArray(h) && h[0].text === 'segredo do diario' };
  }, SEGREDO)));

  console.log('7) tirar o cadeado devolve o banco a texto puro');
  console.log('   ', JSON.stringify(await p3.evaluate(async () => {
    const ok = await _mundoTirarCofre(_mundoAtivo);
    const cru = await _idbGetBruto(_mundoChave('vox_history'));
    return { tirou: ok, voltouTextoPuro: Array.isArray(cru) && cru[0].text === 'segredo do diario', cofreSumiu: !_cofreDe(_mundoAtivo) };
  })));

  console.log('  erros:', erros.length ? JSON.stringify(erros.slice(0, 5)) : '(nenhum)');
  await b.close();
  return erros.length;
}

(async () => {
  const ch = path.join(process.env.USERPROFILE, 'AppData/Local/ms-playwright/chromium-1232/chrome-win64/chrome.exe');
  const wk = path.join(process.env.USERPROFILE, 'AppData/Local/ms-playwright/webkit-2336/Playwright.exe');
  let e = 0;
  e += await roda('CHROMIUM', pw.chromium, ch);
  e += await roda('WEBKIT', pw.webkit, wk);
  console.log('\n>>> erros:', e);
})().catch(e => { console.error('FALHOU:', e); process.exit(1); });
