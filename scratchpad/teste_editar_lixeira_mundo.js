const path = require('path');
const pw = require('playwright-core');

async function clicaSel(page, sel, rotulo) {
  const p = await page.evaluate((s) => {
    const el = document.querySelector(s); if (!el) return null;
    const r = el.getBoundingClientRect();
    const cx = Math.round(r.left + r.width / 2), cy = Math.round(r.top + r.height / 2);
    const a = document.elementFromPoint(cx, cy);
    return { cx, cy, atende: a ? el.contains(a) || a === el : false, w: Math.round(r.width) };
  }, sel);
  if (!p) return rotulo + ': NAO EXISTE';
  if (!p.atende) return rotulo + ': COBERTO em ' + p.cx + ',' + p.cy;
  await page.mouse.click(p.cx, p.cy);
  return rotulo + ': ok (' + p.w + 'px)';
}
async function planeta(page, id) {
  const p = await page.evaluate((i) => {
    const el = [...document.querySelectorAll('#orbe .pw')].find(x => x.dataset.id === i);
    if (!el) return null;
    const pin = el.querySelector('.pin'), r = pin.getBoundingClientRect();
    const cx = Math.round(r.left + r.width / 2), cy = Math.round(r.top + r.height / 2);
    const a = document.elementFromPoint(cx, cy);
    return { cx, cy, atende: a ? pin.contains(a) : false };
  }, id);
  if (!p || !p.atende) return false;
  await page.mouse.click(p.cx, p.cy);
  return true;
}
const ficha = () => {
  const d = document.getElementById('det');
  return {
    rotulo: (d.querySelector('.dk') || {}).textContent || '',
    nome: (d.querySelector('.dn') || {}).textContent || '',
    desc: (d.querySelector('.dd') || {}).textContent || '',
    meta: (d.querySelector('.dm') || {}).textContent || '',
    temLapis: !!d.querySelector('.dmini'),
    qtdAcoes: d.querySelectorAll('.dmini').length,
    botoes: [...d.querySelectorAll('.dbtn')].map(b => b.textContent.trim())
  };
};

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
  page.on('console', m => { if (m.type() === 'error') erros.push('console: ' + m.text().slice(0, 130)); });
  await page.goto('http://localhost:8010/index.html', { waitUntil: 'domcontentloaded' });
  await page.waitForTimeout(1300);

  await page.evaluate(() => {
    _mundosSalvar([{ id: 'm1', nome: 'Meu espaço', desc: '' },
    { id: 'mA', nome: 'Consultorio', desc: 'so paciente' },
    { id: 'mB', nome: 'Estudo', desc: '' }]);
    // conteudo no mundo mA, pra provar que a lixeira nao apaga nada agora
    VOX_LS.set('vox_folders__mA', JSON.stringify([{ id: 'f1', name: 'Pasta do mA' }]));
    abrirGalaxia();
  });
  await page.waitForTimeout(1700);

  console.log('1) ficha do mundo ATIVO: tem lapis, nao tem lixeira');
  console.log('   ', JSON.stringify(await page.evaluate(ficha)));

  console.log('2) editar o nome do mundo ativo');
  console.log('   ', await clicaSel(page, '#det .dmini', 'lapis'));
  await page.waitForTimeout(500);
  console.log('    ', JSON.stringify(await page.evaluate(ficha)));
  await page.fill('#edNome', 'Meu canto');
  await page.fill('#edDesc', 'onde tudo comecou');
  console.log('   ', await clicaSel(page, '#det .dbtn', 'Salvar'));
  await page.waitForTimeout(600);
  console.log('    ', JSON.stringify(await page.evaluate(() => ({
    ...(() => { const d = document.getElementById('det'); return {
      rotulo: (d.querySelector('.dk') || {}).textContent || '',
      nome: (d.querySelector('.dn') || {}).textContent || '',
      meta: (d.querySelector('.dm') || {}).textContent || '',
      qtdAcoes: d.querySelectorAll('.dmini').length,
      botoes: [...d.querySelectorAll('.dbtn')].map(b => b.textContent.trim()) }; })(), chip: document.getElementById('wcNome').textContent,
    rotuloPlaneta: [...document.querySelectorAll('#orbe .pw')].find(x => x.dataset.id === 'm1').querySelector('.pnome').textContent,
    gravado: (_mundosLista().find(m => m.id === 'm1') || {}).nome
  })).catch(() => 'erro')));

  console.log('3) ficha de OUTRO mundo: tem lapis E lixeira');
  await planeta(page, 'mA'); await page.waitForTimeout(900);
  console.log('    ', JSON.stringify(await page.evaluate(ficha)));

  console.log('4) mandar pra lixeira (clique medido na lixeira)');
  console.log('   ', await clicaSel(page, '#det .dmini:nth-of-type(2)', 'lixeira'));
  await page.waitForTimeout(800);
  console.log('    ', JSON.stringify(await page.evaluate(() => ({
    ...(() => { const d = document.getElementById('det'); return {
      rotulo: (d.querySelector('.dk') || {}).textContent || '',
      nome: (d.querySelector('.dn') || {}).textContent || '',
      meta: (d.querySelector('.dm') || {}).textContent || '',
      qtdAcoes: d.querySelectorAll('.dmini').length,
      botoes: [...d.querySelectorAll('.dbtn')].map(b => b.textContent.trim()) }; })(),
    planetaApagado: [...document.querySelectorAll('#orbe .pw')].find(x => x.dataset.id === 'mA').classList.contains('morto'),
    marcadoNoCadastro: !!(_mundosLista().find(m => m.id === 'mA') || {}).del,
    dadosIntactos: (JSON.parse(VOX_LS.get('vox_folders__mA') || '[]') || []).length,
    avisoNaTela: document.getElementById('toastWrap').classList.contains('on'),
    temDesfazer: !document.getElementById('toastUndo').hidden
  })).catch(e => 'erro: ' + e.message)));

  console.log('5) entrar num mundo na lixeira nao acontece');
  console.log('    ', JSON.stringify(await page.evaluate(() => { entrar('mA'); return { mundoAtivo: _mundoAtivo, galaxiaAberta: document.getElementById('galaxia').classList.contains('on') }; })));

  console.log('6) desfazer pelo aviso');
  console.log('   ', await clicaSel(page, '#toastUndo', 'Desfazer'));
  await page.waitForTimeout(700);
  console.log('    ', JSON.stringify(await page.evaluate(() => ({
    marcadoNoCadastro: !!(_mundosLista().find(m => m.id === 'mA') || {}).del,
    planetaApagado: [...document.querySelectorAll('#orbe .pw')].find(x => x.dataset.id === 'mA').classList.contains('morto')
  }))));

  console.log('7) a faxina dos 30 dias apaga de vez um mundo vencido');
  console.log('    ', JSON.stringify(await page.evaluate(() => {
    const l = _mundosLista();
    const m = l.find(x => x.id === 'mB');
    m.del = true; m.delAt = new Date(Date.now() - 40 * 86400000).toISOString();
    _mundosSalvar(l);
    VOX_LS.set('vox_folders__mB', JSON.stringify([{ id: 'x' }]));
    const antes = { mundos: _mundosLista().length, chave: !!VOX_LS.get('vox_folders__mB') };
    _faxinaLixeira();
    return { antes, depois: { mundos: _mundosLista().length, chave: !!VOX_LS.get('vox_folders__mB') } };
  })));

  console.log('8) o mundo ATIVO nunca some, nem com data vencida');
  console.log('    ', JSON.stringify(await page.evaluate(() => {
    const l = _mundosLista();
    l.find(x => x.id === 'm1').del = true;
    l.find(x => x.id === 'm1').delAt = new Date(Date.now() - 99 * 86400000).toISOString();
    _mundosSalvar(l);
    _faxinaLixeira();
    const sobrou = !!_mundosLista().find(x => x.id === 'm1');
    const l2 = _mundosLista(); const m = l2.find(x => x.id === 'm1'); delete m.del; delete m.delAt; _mundosSalvar(l2);
    return { mundoRaizSobreviveu: sobrou };
  })));

  console.log('  erros:', erros.length ? JSON.stringify(erros.slice(0, 5)) : '(nenhum)');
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
})().catch(e => { console.error('FALHOU:', e); process.exit(1); });
