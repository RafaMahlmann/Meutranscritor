const path = require('path');
const pw = require('playwright-core');
const URL = 'http://localhost:8010/scratchpad/PROPOSTA_DICAS_GUIADAS.html';

// clica no botao cujo TEXTO bate, com coordenada medida e conferindo quem
// atende naquele ponto. Nada de element.click() por JS.
async function clicaPorTexto(page, texto) {
  const p = await page.evaluate((t) => {
    const b = [...document.querySelectorAll('button')].find(x => x.textContent.replace(/\s+/g, ' ').trim() === t);
    if (!b) return null;
    b.scrollIntoView({ block: 'center' });
    const r = b.getBoundingClientRect();
    const cx = Math.round(r.left + r.width / 2), cy = Math.round(r.top + r.height / 2);
    const a = document.elementFromPoint(cx, cy);
    return { cx, cy, atende: a ? b.contains(a) || a === b : false };
  }, texto);
  if (!p) return 'nao existe';
  if (!p.atende) return 'coberto em ' + p.cx + ',' + p.cy;
  await page.mouse.click(p.cx, p.cy);
  return 'ok';
}

const foto = () => ({
  ator: (() => {
    const a = document.querySelector('.ator');
    if (!a) return null;
    const r = a.getBoundingClientRect();
    return { x: Math.round(r.left), y: Math.round(r.top), aceso: a.classList.contains('on'), tipo: a.getAttribute('data-tipo') };
  })(),
  dica: (() => {
    const d = document.querySelector('.dica');
    if (!d) return null;
    const r = d.getBoundingClientRect();
    return {
      titulo: (d.querySelector('.dica-tit') || {}).textContent || '',
      texto: ((d.querySelector('.dica-txt') || {}).textContent || '').replace(/\s+/g, ' ').trim().slice(0, 64),
      passo: ((d.querySelector('.dica-pontos') || {}).textContent || '').trim(),
      dentroDaTela: r.left >= -1 && r.top >= -1 && r.right <= innerWidth + 1 && r.bottom <= innerHeight + 1,
      caixa: Math.round(r.left) + ',' + Math.round(r.top) + ' ' + Math.round(r.width) + 'x' + Math.round(r.height)
    };
  })()
});

async function roda(nome, tipo, exe) {
  console.log('\n========== ' + nome + ' ==========');
  const b = await tipo.launch({ executablePath: exe });
  const c = await b.newContext({ viewport: { width: 1280, height: 900 } });
  const page = await c.newPage();
  const erros = [], faltando = [];
  page.on('pageerror', e => erros.push('pageerror: ' + e.message));
  page.on('console', m => { if (m.type() === 'error') erros.push('console: ' + m.text().slice(0, 130)); });
  page.on('response', r => { if (r.status() >= 400) faltando.push(r.status() + ' ' + r.url()); });
  await page.goto(URL, { waitUntil: 'domcontentloaded' });
  await page.waitForTimeout(1200);

  for (const modo of ['Computador', 'Celular']) {
    console.log('\n  --- ' + modo + ' ---');
    console.log('   trocar pra ' + modo + ':', await clicaPorTexto(page, modo));
    console.log('   repetir:', await clicaPorTexto(page, 'Repetir a demonstração'));
    await page.waitForTimeout(700);
    const quadros = [];
    for (let i = 0; i < 7; i++) {
      quadros.push(await page.evaluate(foto));
      await page.waitForTimeout(1500);
    }
    quadros.forEach((q, i) => {
      const a = q.ator, d = q.dica;
      console.log('    t=' + (i * 1.5).toFixed(1) + 's  ator:' + (a ? (a.aceso ? a.tipo + '@' + a.x + ',' + a.y : 'apagado') : '--') +
        '  | dica:' + (d ? '"' + d.titulo + '" ' + d.passo + (d.dentroDaTela ? '' : '  << FORA DA TELA ' + d.caixa) : '--'));
    });
    const andou = new Set(quadros.filter(q => q.ator && q.ator.aceso).map(q => q.ator.x + ',' + q.ator.y)).size;
    const titulos = new Set(quadros.filter(q => q.dica).map(q => q.dica.titulo));
    const foraDaTela = quadros.filter(q => q.dica && !q.dica.dentroDaTela).length;
    console.log('    >> o ator ocupou ' + andou + ' posicoes | ' + titulos.size + ' balao(oes) diferente(s) | ' + foraDaTela + ' quadro(s) com balao fora da tela');
    console.log('    >> textos vistos:', JSON.stringify([...titulos]));
    await page.screenshot({ path: 'scratchpad/shots_world/proposta-' + nome.toLowerCase() + '-' + modo.toLowerCase() + '.png' });
  }

  console.log('\n  --- a outra maquete (tela principal) ---');
  console.log('   ir pra Tela principal:', await clicaPorTexto(page, 'Tela principal'));
  await page.waitForTimeout(2200);
  console.log('   ', JSON.stringify(await page.evaluate(foto)));
  await page.screenshot({ path: 'scratchpad/shots_world/proposta-' + nome.toLowerCase() + '-principal.png' });

  console.log('\n  --- ingles ---');
  console.log('   EN:', await clicaPorTexto(page, 'EN'));
  await page.waitForTimeout(1800);
  console.log('   ', JSON.stringify(await page.evaluate(foto)));
  await clicaPorTexto(page, 'PT');

  console.log('\n  auditoria dos passos:', JSON.stringify(await page.evaluate(() =>
    typeof window._dicasAuditar === 'function' ? window._dicasAuditar().map(x => x.rot + '=' + x.est) : 'ausente')));
  console.log('  recursos que faltaram:', faltando.length ? JSON.stringify(faltando.slice(0, 5)) : '(nenhum)');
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
  console.log('\n>>> erros totais:', e);
})().catch(e => { console.error('FALHOU:', e); process.exit(1); });
