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
const estado = () => {
  const d = document.querySelector('.dica');
  const prox = document.getElementById('dProx');
  const a = document.querySelector('.ator');
  return {
    balao: d ? ((d.querySelector('.dica-tit') || {}).textContent || '').trim() : null,
    pontos: d ? ((d.querySelector('.dica-pontos') || {}).textContent || '').replace(/\s+/g, ' ').trim() : null,
    bolinhas: d ? d.querySelectorAll('.dica-pontos *').length : 0,
    botaoProx: prox ? prox.textContent.trim() : null,
    proxVisivel: prox ? prox.getBoundingClientRect().width > 0 : false,
    atorAceso: a ? a.classList.contains('on') : null
  };
};

(async () => {
  const exe = path.join(process.env.USERPROFILE, 'AppData/Local/ms-playwright/chromium-1232/chrome-win64/chrome.exe');
  const b = await pw.chromium.launch({ executablePath: exe });
  const c = await b.newContext({ viewport: { width: 1280, height: 900 } });
  const page = await c.newPage();
  page.on('pageerror', e => console.log('PAGEERROR:', e.message));
  page.on('requestfailed', r => console.log('REQ FALHOU:', r.url().slice(0, 90)));
  page.on('response', r => { if (r.status() >= 400) console.log('HTTP ' + r.status() + ': ' + r.url().slice(0, 90)); });
  await page.goto(URL, { waitUntil: 'domcontentloaded' });
  await page.waitForTimeout(1200);

  console.log('repetir:', await clicaPorTexto(page, 'Repetir a demonstração'));
  await page.waitForTimeout(5000);
  console.log('depois de 5s parado:', JSON.stringify(await page.evaluate(estado)));

  console.log('\nagora apertando "Próxima" tres vezes, com clique medido:');
  for (let i = 0; i < 3; i++) {
    const r = await page.evaluate(() => {
      const b = document.getElementById('dProx');
      if (!b) return null;
      const q = b.getBoundingClientRect();
      const cx = Math.round(q.left + q.width / 2), cy = Math.round(q.top + q.height / 2);
      const a = document.elementFromPoint(cx, cy);
      return { cx, cy, atende: a ? b.contains(a) || a === b : false, largura: Math.round(q.width) };
    });
    if (!r) { console.log('  #dProx nao existe'); break; }
    if (!r.atende) { console.log('  #dProx coberto em ' + r.cx + ',' + r.cy + ' (largura ' + r.largura + ')'); break; }
    await page.mouse.click(r.cx, r.cy);
    await page.waitForTimeout(2200);
    console.log('  apos Próxima ' + (i + 1) + ':', JSON.stringify(await page.evaluate(estado)));
  }

  console.log('\ne se a pessoa fizer o gesto de verdade (arrastar na cena)?');
  await clicaPorTexto(page, 'Repetir a demonstração');
  await page.waitForTimeout(1500);
  const cena = await page.evaluate(() => {
    const e = document.querySelector('.gx-cena'); if (!e) return null;
    const r = e.getBoundingClientRect();
    return { cx: Math.round(r.left + r.width / 2), cy: Math.round(r.top + r.height / 2) };
  });
  if (cena) {
    await page.mouse.move(cena.cx, cena.cy);
    await page.mouse.down();
    for (let i = 1; i <= 10; i++) { await page.mouse.move(cena.cx + i * 9, cena.cy); await page.waitForTimeout(30); }
    await page.mouse.up();
    await page.waitForTimeout(1800);
    console.log('  apos arrastar:', JSON.stringify(await page.evaluate(estado)));
  }
  await b.close();
})().catch(e => { console.error('FALHOU:', e); process.exit(1); });
