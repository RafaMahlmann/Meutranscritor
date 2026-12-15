const path = require('path');
const pw = require('playwright-core');

// O caso perigoso de verdade: o app NASCE dentro de um mundo trancado e sem a
// chave da sessao. A tela fica vazia (nao tem como montar os cards) -- e uma
// tela vazia gravada por cima do cofre apagaria tudo. Este teste so passa se
// o conteudo sobreviver a isso, e se a senha ainda abrir depois.
async function roda(nome, tipo, exe) {
  console.log('\n========== ' + nome + ' ==========');
  const b = await tipo.launch({ executablePath: exe });
  const c = await b.newContext({ viewport: { width: 1280, height: 860 } });
  await c.addInitScript(() => {
    localStorage.setItem('vox_mic_granted', '1'); localStorage.setItem('vox_onboarded', '1');
    localStorage.setItem('vox_intro_seen', '1'); localStorage.setItem('vox_lang', 'pt');
  });
  const p1 = await c.newPage();
  const erros = [];
  p1.on('pageerror', e => erros.push('pageerror: ' + e.message));
  p1.on('console', m => { if (m.type() === 'error') erros.push('console: ' + m.text().slice(0, 120)); });
  await p1.goto('http://localhost:8010/index.html', { waitUntil: 'domcontentloaded' });
  await p1.waitForTimeout(1800);

  console.log('1) monta um mundo com conteudo e tranca');
  console.log('   ', JSON.stringify(await p1.evaluate(async () => {
    await idbSet('vox_history', [{ text: 'a nota que nao pode sumir' }, { text: 'segunda' }, { text: 'terceira' }]);
    const codigo = _cofreNovoCodigo();
    await _mundoTrancar(_mundoAtivo, 'senha-do-diario', codigo);
    return { trancado: _mundoTrancado(_mundoAtivo), notas: (await idbGet('vox_history')).length, codigo: codigo.slice(0, 9) + '...' };
  })));

  console.log('2) sessao nova: o app nasce trancado, tela vazia, e PEDE a senha');
  const p2 = await c.newPage();
  p2.on('pageerror', e => erros.push('p2 pageerror: ' + e.message));
  await p2.goto('http://localhost:8010/index.html', { waitUntil: 'domcontentloaded' });
  await p2.waitForTimeout(4000);
  console.log('   ', JSON.stringify(await p2.evaluate(() => ({
    cardsNaTela: document.querySelectorAll('#cardsList .card:not(.proc-card)').length,
    galaxiaAberta: document.getElementById('galaxia').classList.contains('on'),
    cofrePedindo: document.getElementById('gxCofre').classList.contains('on'),
    tituloDoPedido: (document.querySelector('#gxCofreCx .gxc-k') || {}).textContent || null
  }))));

  console.log('3) o app tenta gravar com a tela vazia -- a trava tem que segurar');
  console.log('   ', JSON.stringify(await p2.evaluate(async () => {
    saveHistory();                       // o que aconteceria num autosave
    await new Promise(r => setTimeout(r, 600));
    const cru = await _idbGetBruto(_mundoChave('vox_history'));
    return { continuaCifrado: !!(cru && cru.__cofre), naoVirouArrayVazio: !Array.isArray(cru) };
  })));

  console.log('4) digita a senha no campo, com clique medido, e entra');
  const okCampo = await p2.evaluate(() => !!document.getElementById('cofSenha'));
  if (okCampo) {
    await p2.fill('#cofSenha', 'senha-do-diario');
    const bt = await p2.evaluate(() => {
      const b = [...document.querySelectorAll('#gxCofreCx .gxc-bt')][0];
      const r = b.getBoundingClientRect();
      const cx = Math.round(r.left + r.width / 2), cy = Math.round(r.top + r.height / 2);
      const a = document.elementFromPoint(cx, cy);
      return { cx, cy, atende: a ? b.contains(a) || a === b : false, texto: b.textContent.trim() };
    });
    console.log('    botao "' + bt.texto + '" em ' + bt.cx + ',' + bt.cy + ' alcancavel=' + bt.atende);
    if (bt.atende) {
      await p2.mouse.click(bt.cx, bt.cy);
      await p2.waitForTimeout(4200);   // ele recarrega
      console.log('   ', JSON.stringify(await p2.evaluate(() => ({
        cardsNaTela: document.querySelectorAll('#cardsList .card:not(.proc-card)').length,
        chaveViva: _mundoAbertoAgora(),
        primeiro: (document.querySelector('#cardsList .card textarea') || {}).value || null
      }))));
    }
  } else {
    console.log('    o campo de senha nao apareceu');
  }

  console.log('5) senha errada nao abre e nao estraga nada');
  const p3 = await c.newPage();
  await p3.goto('http://localhost:8010/index.html', { waitUntil: 'domcontentloaded' });
  await p3.waitForTimeout(4000);
  console.log('   ', JSON.stringify(await p3.evaluate(async () => {
    const antes = await _idbGetBruto(_mundoChave('vox_history'));
    const ok = await _mundoDestrancar(_mundoAtivo, 'chute-errado');
    const depois = await _idbGetBruto(_mundoChave('vox_history'));
    return { abriu: ok, bancoIntacto: JSON.stringify(antes) === JSON.stringify(depois) };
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
