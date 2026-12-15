const path = require('path');
const pw = require('playwright-core');

// clique de MOUSE de verdade no centro do elemento, conferindo antes quem
// atende naquele ponto — foi assim que o "+" escondido apareceu.
async function cliqueReal(page, sel) {
  const p = await page.evaluate((s) => {
    const el = document.querySelector(s); if (!el) return null;
    const r = el.getBoundingClientRect();
    const cx = Math.round(r.left + r.width / 2), cy = Math.round(r.top + r.height / 2);
    const alvo = document.elementFromPoint(cx, cy);
    return { cx, cy, atende: alvo ? el.contains(alvo) : false };
  }, sel);
  if (!p) return { erro: 'nao existe: ' + sel };
  if (!p.atende) return { erro: 'coberto por outro elemento', ...p };
  await page.mouse.click(p.cx, p.cy);
  return p;
}

async function roda(nome, browserType, exePath, lang) {
  console.log('\n========== ' + nome + ' · idioma=' + lang + ' ==========');
  const browser = await browserType.launch({ executablePath: exePath });
  const context = await browser.newContext({ viewport: { width: 1200, height: 820 } });
  await context.addInitScript((l) => {
    localStorage.setItem('vox_mic_granted', '1'); localStorage.setItem('vox_onboarded', '1');
    localStorage.setItem('vox_intro_seen', '1'); localStorage.setItem('vox_lang', l);
  }, lang);
  const page = await context.newPage();
  const erros = [];
  page.on('pageerror', e => erros.push('pageerror: ' + e.message));
  page.on('console', m => { if (m.type() === 'error') erros.push('console: ' + m.text()); });

  await page.goto('http://localhost:8010/index.html', { waitUntil: 'domcontentloaded' });
  await page.waitForTimeout(900);

  console.log('1) chip no cabecalho');
  console.log('  ', JSON.stringify(await page.evaluate(() => ({
    existe: !!document.getElementById('worldChip'),
    nome: document.getElementById('wcNome') ? document.getElementById('wcNome').textContent : null,
    titulo: document.getElementById('worldChip').getAttribute('title'),
    mundoAtivo: _mundoAtivo
  }))));

  console.log('2) clique real no chip abre a galaxia');
  console.log('   clique:', JSON.stringify(await cliqueReal(page, '#worldChip')));
  await page.waitForTimeout(1300);
  console.log('  ', JSON.stringify(await page.evaluate(() => ({
    aberta: document.getElementById('galaxia').classList.contains('on'),
    planetas: document.querySelectorAll('#orbe .pw').length,
    contador: document.getElementById('gxCont').textContent,
    titulo: document.querySelector('.gx-tit .k').textContent,
    dica: document.getElementById('gxDica').textContent.slice(0, 52),
    medidor: document.getElementById('medidor').textContent.replace(/\s+/g, ' '),
    ceu: document.getElementById('ceu').width + 'x' + document.getElementById('ceu').height
  }))));

  console.log('3) painel do mundo ativo');
  console.log('  ', JSON.stringify(await page.evaluate(() => ({
    aceso: document.getElementById('det').classList.contains('on'),
    texto: document.getElementById('det').textContent.replace(/\s+/g, ' ').trim().slice(0, 110)
  }))));

  console.log('4) clique real no planeta "+"');
  console.log('   clique:', JSON.stringify(await cliqueReal(page, '#orbe .pw[data-id="__novo__"] .pin')));
  await page.waitForTimeout(800);
  console.log('  ', JSON.stringify(await page.evaluate(() => ({
    selId: selId,
    texto: document.getElementById('det').textContent.replace(/\s+/g, ' ').trim().slice(0, 140),
    phNome: document.getElementById('inNome') ? document.getElementById('inNome').placeholder : null,
    phDesc: document.getElementById('inDesc') ? document.getElementById('inDesc').placeholder : null,
    ariaNome: document.getElementById('inNome') ? document.getElementById('inNome').getAttribute('aria-label') : null,
    botaoTravado: document.getElementById('btCriar') ? document.getElementById('btCriar').disabled : null
  }))));

  console.log('5) digitar destrava o botao criar');
  await page.fill('#inNome', 'Teste');
  await page.waitForTimeout(250);
  console.log('   botaoTravado:', await page.evaluate(() => document.getElementById('btCriar').disabled));

  console.log('6) fechar a galaxia e conferir que o app volta a receber clique');
  console.log('   clique:', JSON.stringify(await cliqueReal(page, '.gx-acoes .gxb[onclick="fecharGalaxia()"]')));
  await page.waitForTimeout(1000);
  console.log('  ', JSON.stringify(await page.evaluate(() => {
    const g = document.getElementById('galaxia'), cs = getComputedStyle(g);
    const alvo = document.elementFromPoint(600, 400);
    return {
      aberta: g.classList.contains('on'), visibility: cs.visibility, pointerEvents: cs.pointerEvents,
      quemEstaNaFrente: alvo ? alvo.tagName + '.' + String(alvo.className).slice(0, 30) : null
    };
  })));

  console.log('7) com 4 mundos, nenhum planeta nem o "+" fica coberto');
  await page.evaluate(() => {
    const l = _mundosLista();
    ['Consultorio', 'Estudo', 'Casa'].forEach((n, i) => l.push({ id: 'mx' + i, nome: n, desc: 'teste ' + n }));
    _mundosSalvar(l);
  });
  await cliqueReal(page, '#worldChip');
  await page.waitForTimeout(1500);
  console.log('  ', JSON.stringify(await page.evaluate(() => {
    const vw = innerWidth, vh = innerHeight;
    return [...document.querySelectorAll('#orbe .pw')].map(p => {
      const pin = p.querySelector('.pin'), r = pin.getBoundingClientRect();
      const cx = Math.round(r.left + r.width / 2), cy = Math.round(r.top + r.height / 2);
      const a = document.elementFromPoint(cx, cy);
      return { id: p.dataset.id, naTela: cx >= 0 && cx < vw && cy >= 0 && cy < vh, alcancavel: a ? pin.contains(a) : false };
    });
  })));
  console.log('   contador:', await page.evaluate(() => document.getElementById('gxCont').textContent));

  console.log('8) entrar em outro mundo: recarrega vazio e o chip muda');
  await page.evaluate(() => entrar('mx0'));
  await page.waitForTimeout(2600);
  console.log('  ', JSON.stringify(await page.evaluate(() => ({
    mundoAtivo: _mundoAtivo,
    chip: document.getElementById('wcNome').textContent,
    cards: document.querySelectorAll('#cardsList .card:not(.proc-card)').length
  }))));

  console.log('9) voltar pro mundo 1: a nota original volta inteira');
  await page.evaluate(() => _mundoTrocar('m1'));
  await page.waitForTimeout(2600);
  console.log('  ', JSON.stringify(await page.evaluate(() => {
    const c = document.querySelector('#cardsList .card:not(.proc-card)');
    const ta = c ? c.querySelector('textarea') : null;
    return {
      mundoAtivo: _mundoAtivo, chip: document.getElementById('wcNome').textContent,
      cards: document.querySelectorAll('#cardsList .card:not(.proc-card)').length,
      texto: (ta ? ta.value : '').slice(0, 46)
    };
  })));

  // limpa o cadastro de teste pra nao deixar sujeira no perfil do navegador
  await page.evaluate(() => { _mundosSalvar(_mundosLista().filter(m => !String(m.id).startsWith('mx'))); });

  console.log('\nerros de console/pagina:', erros.length ? JSON.stringify(erros.slice(0, 8)) : '(nenhum)');
  await browser.close();
  return erros.length;
}

(async () => {
  const chromiumExe = path.join(process.env.USERPROFILE, 'AppData/Local/ms-playwright/chromium-1232/chrome-win64/chrome.exe');
  const webkitExe = path.join(process.env.USERPROFILE, 'AppData/Local/ms-playwright/webkit-2336/Playwright.exe');
  let e = 0;
  e += await roda('CHROMIUM', pw.chromium, chromiumExe, 'pt');
  e += await roda('WEBKIT', pw.webkit, webkitExe, 'en');
  console.log('\n>>> total de erros de console:', e);
})().catch(e => { console.error('FALHOU:', e); process.exit(1); });
