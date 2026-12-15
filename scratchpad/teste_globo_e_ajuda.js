const path = require('path');
const pw = require('playwright-core');

async function clicaId(page, id) {
  const p = await page.evaluate((i) => {
    const el = document.getElementById(i); if (!el) return null;
    el.scrollIntoView({ block: 'center' });
    const r = el.getBoundingClientRect();
    const cx = Math.round(r.left + r.width / 2), cy = Math.round(r.top + r.height / 2);
    const a = document.elementFromPoint(cx, cy);
    return { cx, cy, atende: a ? el.contains(a) || a === el : false, w: Math.round(r.width) };
  }, id);
  if (!p) return 'nao existe';
  if (!p.atende) return 'coberto em ' + p.cx + ',' + p.cy + ' (' + p.w + 'px)';
  await page.mouse.click(p.cx, p.cy);
  return 'ok';
}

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
  await page.goto('http://localhost:8010/index.html');
  await page.waitForTimeout(1300);

  console.log('1) o globo na barra das pastas');
  console.log('   ', JSON.stringify(await page.evaluate(() => {
    const g = document.getElementById('btnFolderMundos');
    if (!g) return 'NAO EXISTE';
    const irmaos = [...g.parentElement.children].map(x => x.id || x.tagName);
    return { titulo: g.getAttribute('title'), visivel: g.getBoundingClientRect().width > 0, vizinhos: irmaos };
  })));
  console.log('   clique de verdade nele:', await clicaId(page, 'btnFolderMundos'));
  await page.waitForTimeout(1600);
  console.log('   abriu a galaxia:', await page.evaluate(() => document.getElementById('galaxia').classList.contains('on')));

  console.log('2) o "?" e a explicacao');
  console.log('   clique no ?:', await clicaId(page, 'btGxAjuda'));
  await page.waitForTimeout(700);
  console.log('   ', JSON.stringify(await page.evaluate(() => {
    const a = document.getElementById('gxAjuda');
    const cx = a.querySelector('.gxa-cx').getBoundingClientRect();
    return {
      aberta: a.classList.contains('on'),
      titulo: a.querySelector('.gxa-t').textContent,
      paragrafos: a.querySelectorAll('p').length,
      primeiro: a.querySelector('p').textContent.replace(/\s+/g, ' ').trim().slice(0, 72),
      dentroDaTela: cx.top >= -1 && cx.bottom <= innerHeight + 1 && cx.left >= -1 && cx.right <= innerWidth + 1,
      alturaCaixa: Math.round(cx.height)
    };
  })));
  await page.screenshot({ path: 'scratchpad/shots_world/ajuda-mundos-' + nome.toLowerCase() + '-' + lang + '.png' });

  console.log('3) Escape fecha SO a explicacao; o segundo fecha a galaxia');
  await page.keyboard.press('Escape'); await page.waitForTimeout(500);
  console.log('   apos 1o Escape:', JSON.stringify(await page.evaluate(() => ({
    explicacao: document.getElementById('gxAjuda').classList.contains('on'),
    galaxia: document.getElementById('galaxia').classList.contains('on')
  }))));
  await page.keyboard.press('Escape'); await page.waitForTimeout(700);
  console.log('   apos 2o Escape:', JSON.stringify(await page.evaluate(() => ({
    explicacao: document.getElementById('gxAjuda').classList.contains('on'),
    galaxia: document.getElementById('galaxia').classList.contains('on')
  }))));

  console.log('4) a explicacao nao sobrevive ao fechamento do painel');
  await clicaId(page, 'worldChip'); await page.waitForTimeout(1500);
  await clicaId(page, 'btGxAjuda'); await page.waitForTimeout(600);
  await page.evaluate(() => fecharGalaxia());
  await page.waitForTimeout(900);
  console.log('   ', JSON.stringify(await page.evaluate(() => ({
    explicacaoAindaAberta: document.getElementById('gxAjuda').classList.contains('on'),
    galaxia: document.getElementById('galaxia').classList.contains('on')
  }))));

  console.log('5) o chip do cabecalho continua funcionando');
  console.log('   ', await clicaId(page, 'worldChip'));
  await page.waitForTimeout(1500);
  console.log('   abriu:', await page.evaluate(() => document.getElementById('galaxia').classList.contains('on')));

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
