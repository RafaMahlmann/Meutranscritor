const path = require('path');
const pw = require('playwright-core');
const URL = 'http://localhost:8010/scratchpad/PROPOSTA_DICAS_GUIADAS.html';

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
  if (!p.atende) return 'coberto';
  await page.mouse.click(p.cx, p.cy);
  return 'ok';
}
const balao = () => {
  const d = document.querySelector('.dica');
  return d ? ((d.querySelector('.dica-tit') || {}).textContent || '').trim() : null;
};

(async () => {
  const exe = path.join(process.env.USERPROFILE, 'AppData/Local/ms-playwright/chromium-1232/chrome-win64/chrome.exe');
  const b = await pw.chromium.launch({ executablePath: exe });
  const page = await (await b.newContext({ viewport: { width: 1280, height: 900 } })).newPage();
  page.on('pageerror', e => console.log('PAGEERROR:', e.message));
  await page.goto(URL, { waitUntil: 'domcontentloaded' });
  await page.waitForTimeout(1200);

  console.log('A demonstracao anda sozinha? (30s sem tocar em nada)');
  console.log('  repetir:', await clicaPorTexto(page, 'Repetir a demonstração'));
  let visto = [], anterior = null;
  for (let i = 0; i < 30; i++) {
    const v = await page.evaluate(balao);
    if (v !== anterior) { console.log('    ' + i + 's: "' + v + '"'); visto.push(v); anterior = v; }
    await page.waitForTimeout(1000);
  }
  console.log('  >> passos vistos sozinho:', visto.length, JSON.stringify(visto));

  console.log('\nO teste de "quebrar um alvo de proposito" funciona?');
  console.log('  antes:', JSON.stringify(await page.evaluate(() => window._dicasAuditar().filter(x => /principal/.test(x.rot)).map(x => x.rot + '=' + x.est))));
  console.log('  quebrar:', await clicaPorTexto(page, 'Quebrar um alvo de propósito'));
  await page.waitForTimeout(600);
  console.log('  depois:', JSON.stringify(await page.evaluate(() => window._dicasAuditar().filter(x => /principal/.test(x.rot)).map(x => x.rot + '=' + x.est))));

  console.log('  indo pra Tela principal com o alvo quebrado:', await clicaPorTexto(page, 'Tela principal'));
  await clicaPorTexto(page, 'Repetir a demonstração');
  await page.waitForTimeout(2000);
  console.log('  ', JSON.stringify(await page.evaluate(() => {
    const d = document.querySelector('.dica');
    if (!d) return 'sem balao';
    const r = d.getBoundingClientRect();
    return {
      balao: ((d.querySelector('.dica-tit') || {}).textContent || '').trim(),
      bolinhas: d.querySelectorAll('.dica-pontos *').length,
      dentroDaMoldura: r.width > 0 && r.left > -1 && r.top > -1
    };
  })));
  await page.screenshot({ path: 'scratchpad/shots_world/proposta-alvo-quebrado.png' });
  console.log('  devolver:', await clicaPorTexto(page, 'Devolver o alvo'));
  await page.waitForTimeout(500);
  console.log('  depois de devolver:', JSON.stringify(await page.evaluate(() => window._dicasAuditar().filter(x => /principal/.test(x.rot)).map(x => x.rot + '=' + x.est))));
  await b.close();
})().catch(e => { console.error('FALHOU:', e); process.exit(1); });
