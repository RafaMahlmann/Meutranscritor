const path = require('path');
const pw = require('playwright-core');
const URL = 'http://localhost:8010/scratchpad/PROPOSTA_MUNDOS_SUGERIDOS.html';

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

async function roda(nome, tipo, exe) {
  console.log('\n========== ' + nome + ' ==========');
  const b = await tipo.launch({ executablePath: exe });
  const c = await b.newContext({ viewport: { width: 1360, height: 920 } });
  const page = await c.newPage();
  const erros = [], faltou = [];
  page.on('pageerror', e => erros.push('pageerror: ' + e.message));
  page.on('console', m => { if (m.type() === 'error') erros.push('console: ' + m.text().slice(0, 130)); });
  page.on('response', r => { if (r.status() >= 400) faltou.push(r.status() + ' ' + r.url().slice(0, 70)); });
  await page.goto(URL, { waitUntil: 'domcontentloaded' });
  await page.waitForTimeout(1600);

  console.log('1) o que a pagina oferece');
  const m = await page.evaluate(() => ({
    titulo: (document.querySelector('h1') || {}).textContent.replace(/\s+/g, ' ').trim(),
    secoes: [...document.querySelectorAll('h2')].map(h => h.textContent.replace(/\s+/g, ' ').trim()).slice(0, 12),
    botoes: [...document.querySelectorAll('button')].map(x => x.textContent.replace(/\s+/g, ' ').trim()).filter(t => t).slice(0, 20)
  }));
  console.log('   ', m.titulo);
  console.log('    secoes:', JSON.stringify(m.secoes));
  console.log('    botoes:', JSON.stringify(m.botoes));

  const foto = () => {
    const pl = [...document.querySelectorAll('#orbe .pw, .pw')];
    return pl.map(p => {
      const pin = p.querySelector('.pin'); if (!pin) return null;
      const r = pin.getBoundingClientRect();
      const cs = getComputedStyle(pin);
      const a = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2);
      return {
        id: p.dataset.id || '?',
        d: Math.round(r.width),
        viva: cs.getPropertyValue('--viva').trim() || pin.style.getPropertyValue('--viva').trim() || '?',
        alcancavel: a ? pin.contains(a) : false,
        naTela: r.left >= 0 && r.top >= 0 && r.right <= innerWidth && r.bottom <= innerHeight
      };
    }).filter(Boolean);
  };

  console.log('\n2) os planetas: tamanho, se estao apagados, se sao alcancaveis');
  let f = await page.evaluate(foto);
  f.forEach(x => console.log('    ' + x.id.padEnd(12) + ' ' + String(x.d).padStart(4) + 'px  viva=' + String(x.viva).padEnd(6) +
    ' alcancavel=' + x.alcancavel + (x.naTela ? '' : '  << FORA DA TELA')));
  console.log('    >> menor planeta: ' + Math.min(...f.map(x => x.d)) + 'px | todos alcancaveis: ' + f.every(x => x.alcancavel) +
    ' | fora da tela: ' + f.filter(x => !x.naTela).length);

  console.log('\n3) o ACENDER ao vivo');
  const bt = m.botoes.find(t => /acend|primeira nota|ligar/i.test(t));
  console.log('    botao encontrado:', JSON.stringify(bt));
  if (bt) {
    const antes = await page.evaluate(foto);
    console.log('    clique:', await clicaPorTexto(page, bt));
    const quadros = [];
    for (let i = 0; i < 6; i++) { await page.waitForTimeout(420); quadros.push(await page.evaluate(foto)); }
    const mudou = quadros.map(q => q.map(x => x.viva).join('|'));
    console.log('    viva ao longo do tempo:');
    console.log('      antes: ' + antes.map(x => x.viva).join(' '));
    mudou.forEach((l, i) => console.log('      t=' + ((i + 1) * 0.42).toFixed(2) + 's: ' + l.replace(/\|/g, ' ')));
    console.log('    >> algum planeta mudou de viva:', mudou[0] !== antes.map(x => x.viva).join('|') || mudou[mudou.length - 1] !== mudou[0]);
  }

  console.log('\n4) alternar celular / computador e 3 / 6 sugestoes');
  for (const alvo of m.botoes.filter(t => /celular|computador|3 |6 |tr[eê]s|seis/i.test(t)).slice(0, 4)) {
    console.log('    ' + alvo + ':', await clicaPorTexto(page, alvo));
    await page.waitForTimeout(1500);
    const g = await page.evaluate(foto);
    console.log('      ' + g.length + ' planetas | menor ' + Math.min(...g.map(x => x.d)) + 'px | todos alcancaveis: ' +
      g.every(x => x.alcancavel) + ' | fora da tela: ' + g.filter(x => !x.naTela).length);
    await page.screenshot({ path: 'scratchpad/shots_world/sug-' + nome.toLowerCase() + '-' + alvo.replace(/\W+/g, '').slice(0, 12) + '.png' });
  }

  console.log('\n5) dispensar uma sugestao');
  const disp = m.botoes.find(t => /dispensar|tirar|sair do c[eé]u|remover/i.test(t));
  console.log('    botao:', JSON.stringify(disp), disp ? await clicaPorTexto(page, disp) : '');
  if (disp) {
    await page.waitForTimeout(1200);
    const g = await page.evaluate(foto);
    console.log('      sobraram ' + g.length + ' planetas');
    console.log('      aviso com desfazer:', await page.evaluate(() => {
      const t = document.body.innerText;
      return /desfazer/i.test(t) ? 'sim' : 'nao achei a palavra desfazer na tela';
    }));
  }

  console.log('\n  recursos que faltaram:', faltou.length ? JSON.stringify(faltou.slice(0, 3)) : '(nenhum)');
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
