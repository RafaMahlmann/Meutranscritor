const path = require('path');
const pw = require('playwright-core');

async function clicaSel(page, sel, rotulo) {
  const p = await page.evaluate((s) => {
    const el = document.querySelector(s); if (!el) return null;
    const r = el.getBoundingClientRect();
    const cx = Math.round(r.left + r.width / 2), cy = Math.round(r.top + r.height / 2);
    const a = document.elementFromPoint(cx, cy);
    return { cx, cy, atende: a ? el.contains(a) || a === el : false, w: Math.round(r.width), h: Math.round(r.height) };
  }, sel);
  if (!p) return rotulo + ': NAO EXISTE';
  if (!p.atende) return rotulo + ': COBERTO em ' + p.cx + ',' + p.cy;
  await page.mouse.click(p.cx, p.cy);
  return rotulo + ': ok (' + p.w + 'x' + p.h + ')';
}
async function planeta(page, id) {
  const p = await page.evaluate((i) => {
    const el = [...document.querySelectorAll('#orbe .pw')].find(x => x.dataset.id === i);
    if (!el) return null;
    const pin = el.querySelector('.pin'), r = pin.getBoundingClientRect();
    const cx = Math.round(r.left + r.width / 2), cy = Math.round(r.top + r.height / 2);
    const a = document.elementFromPoint(cx, cy);
    return { cx, cy, atende: a ? pin.contains(a) : false, d: Math.round(r.width) };
  }, id);
  if (!p) return 'nao existe';
  if (!p.atende) return 'coberto';
  await page.mouse.click(p.cx, p.cy);
  return 'ok (' + p.d + 'px)';
}
const ceu = () => [...document.querySelectorAll('#orbe .pw')].map(p => {
  const pin = p.querySelector('.pin'), r = pin.getBoundingClientRect();
  const a = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2);
  return {
    id: p.dataset.id, d: Math.round(r.width), frio: p.classList.contains('frio'),
    alcancavel: a ? pin.contains(a) : false,
    naTela: r.left >= 0 && r.top >= 0 && r.right <= innerWidth && r.bottom <= innerHeight
  };
});

async function roda(nome, tipo, exe, lang, vp) {
  console.log('\n========== ' + nome + ' · ' + lang + ' · ' + vp.width + 'x' + vp.height + ' ==========');
  const b = await tipo.launch({ executablePath: exe });
  const c = await b.newContext({ viewport: vp });
  await c.addInitScript((l) => {
    localStorage.setItem('vox_mic_granted', '1'); localStorage.setItem('vox_onboarded', '1');
    localStorage.setItem('vox_intro_seen', '1'); localStorage.setItem('vox_lang', l);
  }, lang);
  const page = await c.newPage();
  const erros = [];
  page.on('pageerror', e => erros.push('pageerror: ' + e.message));
  page.on('console', m => { if (m.type() === 'error') erros.push('console: ' + m.text().slice(0, 130)); });
  await page.goto('http://localhost:8010/index.html', { waitUntil: 'domcontentloaded' });
  await page.waitForTimeout(1400);

  await page.evaluate(() => { VOX_LS.rem('vox_sug_fora'); VOX_LS.rem('vox_mundos_vazios'); _mundosSalvar([{ id: 'm1', nome: 'Meu espaço' }]); abrirGalaxia(); });
  await page.waitForTimeout(1900);

  console.log('1) o ceu: 1 mundo + 3 sugestoes + o "+"');
  let f = await page.evaluate(ceu);
  f.forEach(x => console.log('    ' + x.id.padEnd(16) + String(x.d).padStart(4) + 'px  frio=' + String(x.frio).padEnd(5) +
    ' alcancavel=' + x.alcancavel + (x.naTela ? '' : '  << FORA DA TELA')));
  console.log('    contador:', await page.evaluate(() => document.getElementById('gxCont').textContent));
  console.log('    >> menor planeta ' + Math.min(...f.map(x => x.d)) + 'px | todos alcancaveis ' + f.every(x => x.alcancavel) +
    ' | fora da tela ' + f.filter(x => !x.naTela).length);

  console.log('2) ficha de uma sugestao');
  console.log('   ', await planeta(page, 'sug:consultas'));
  await page.waitForTimeout(900);
  console.log('   ', JSON.stringify(await page.evaluate(() => {
    const d = document.getElementById('det');
    return {
      rotulo: (d.querySelector('.dk') || {}).textContent, nome: (d.querySelector('.dn') || {}).textContent,
      desc: (d.querySelector('.dd') || {}).textContent, meta: !!d.querySelector('.dm'),
      botoes: [...d.querySelectorAll('.dbtn,.dfora')].map(x => x.textContent.trim())
    };
  })));

  console.log('3) dispensar: sai do ceu, com desfazer');
  console.log('   ', await clicaSel(page, '#det .dfora', 'Nao vou usar este'));
  await page.waitForTimeout(1400);
  console.log('    planetas agora:', (await page.evaluate(ceu)).map(x => x.id).join(', '));
  console.log('    tem desfazer:', await page.evaluate(() => !document.getElementById('toastUndo').hidden));
  console.log('   ', await clicaSel(page, '#toastUndo', 'Desfazer'));
  await page.waitForTimeout(1400);
  console.log('    voltou:', (await page.evaluate(ceu)).map(x => x.id).join(', '));

  console.log('4) a bancada dentro do "+"');
  console.log('   ', await planeta(page, '__novo__'));
  await page.waitForTimeout(800);
  console.log('   ', JSON.stringify(await page.evaluate(() => ({
    chips: [...document.querySelectorAll('#det .dchip')].map(x => x.textContent.trim()),
    alturaChip: document.querySelector('#det .dchip') ? Math.round(document.querySelector('#det .dchip').getBoundingClientRect().height) : null,
    fichaCabeNaTela: (() => { const r = document.getElementById('det').getBoundingClientRect(); return r.top >= -1 && r.bottom <= innerHeight + 1; })()
  }))));
  console.log('   ', await clicaSel(page, '#det .dchip', 'primeiro chip'));
  await page.waitForTimeout(500);
  console.log('    campos preenchidos:', JSON.stringify(await page.evaluate(() => ({
    nome: document.getElementById('inNome').value, desc: document.getElementById('inDesc').value.slice(0, 40),
    botaoCriarLiberado: !document.getElementById('btCriar').disabled
  }))));

  console.log('5) adotar uma sugestao do ceu: vira mundo de verdade e entra nele');
  await page.evaluate(() => { selId = 'sug:reunioes'; pintarDet(); });
  await page.waitForTimeout(400);
  console.log('   ', await clicaSel(page, '#det .dbtn', 'Usar este'));
  await page.waitForTimeout(2800);
  console.log('   ', JSON.stringify(await page.evaluate(() => ({
    mundoAtivo: _mundoAtivo, chip: document.getElementById('wcNome').textContent,
    cards: document.querySelectorAll('#cardsList .card:not(.proc-card)').length,
    cadastro: _mundosLista().map(m => m.nome),
    sugestaoSumiu: _sugDispensadas()
  }))));

  console.log('6) com DOIS mundos cheios, as sugestoes se aposentam do ceu');
  console.log('   ', JSON.stringify(await page.evaluate(async () => {
    // o mundo adotado ganha uma pasta: passa a contar como "vivo"
    folders.push({ id: 'fx', name: 'Pasta', color: null, parentId: null }); saveFolders();
    if (aberta) fecharGalaxia(true);
    await new Promise(r => setTimeout(r, 200));
    abrirGalaxia();
    await new Promise(r => setTimeout(r, 1500));
    return {
      planetas: [...document.querySelectorAll('#orbe .pw')].map(p => p.dataset.id),
      contador: document.getElementById('gxCont').textContent
    };
  })));

  // Screenshot e' so documentacao, nao asserção -- em WebKit o "esperar as
  // fontes carregarem" do screenshot() as vezes trava sem motivo aparente
  // (mesma familia de instabilidade que o evento 'load' tem nesse motor,
  // confirmada nao ter nada a ver com codigo: reproduz ate no site em
  // producao, sem mexer em nada). Nao pode derrubar a suite por causa disso.
  try { await page.screenshot({ path: 'scratchpad/shots_world/sugestoes-' + nome.toLowerCase() + '-' + vp.width + '.png', timeout: 8000 }); }
  catch (e) { console.log('  (screenshot pulado: ' + e.message.split('\n')[0] + ')'); }
  console.log('  erros:', erros.length ? JSON.stringify(erros.slice(0, 5)) : '(nenhum)');
  await b.close();
  return erros.length;
}

(async () => {
  const ch = path.join(process.env.USERPROFILE, 'AppData/Local/ms-playwright/chromium-1232/chrome-win64/chrome.exe');
  const wk = path.join(process.env.USERPROFILE, 'AppData/Local/ms-playwright/webkit-2336/Playwright.exe');
  let e = 0;
  e += await roda('CHROMIUM', pw.chromium, ch, 'pt', { width: 1280, height: 860 });
  e += await roda('WEBKIT', pw.webkit, wk, 'en', { width: 390, height: 780 });
  console.log('\n>>> erros:', e);
})().catch(e => { console.error('FALHOU:', e); process.exit(1); });
