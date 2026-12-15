/* Testa o que NÃO pode quebrar: arrastar a nota e soltar em cima de uma pasta. */
const path = require('path'), fs = require('fs');
const pw = require('playwright-core');
const EXE = { chromium: path.join(process.env.USERPROFILE, 'AppData/Local/ms-playwright/chromium-1232/chrome-win64/chrome.exe') };
const RAIZ = path.join(__dirname, '..');
const props = JSON.parse(fs.readFileSync(path.join(__dirname, 'propostas.json'), 'utf8'));
// onde fica a "alça" de cada proposta
const ALCA = { 1: '.janela .jhd', 2: '.lomba', 3: '.papel .phd', 4: '.leitor.solto .lhd', 5: '.carta .chd' };

(async () => {
  const browser = await pw.chromium.launch({ executablePath: EXE.chromium });
  for (const p of props) {
    const ctx = await browser.newContext({ viewport: { width: 1320, height: 860 } });
    const page = await ctx.newPage();
    const erros = [];
    page.on('pageerror', e => erros.push(e.message));
    await page.goto('file:///' + path.join(RAIZ, `proposta_fl_${p.n}_${p.slug}.html`).replace(/\\/g, '/'));
    await page.waitForTimeout(2600);
    if (p.n === 4) { await page.click('[data-soltar]'); await page.waitForTimeout(500) }

    // qual nota está de fato sob a alça (na 4 é a que foi solta, não a primeira)
    const nid = await page.evaluate(sel => {
      const el = document.querySelector(sel);
      const dono = el && el.closest('[data-nota]');
      if (dono) return dono.dataset.nota;
      const abertas = [...API.notasAbertas()];
      return abertas[abertas.length - 1] || 'n1';
    }, ALCA[p.n]);
    const antes = await page.evaluate(id => NOTAS.find(n => n.id === id).pasta, nid);
    const alca = await page.evaluate(sel => {
      const el = document.querySelector(sel);
      if (!el) return null;
      const r = el.getBoundingClientRect();
      return [Math.round(r.left + r.width / 2), Math.round(r.top + r.height / 2)];
    }, ALCA[p.n]);
    const alvo = await page.evaluate(() => {
      const b = [...document.querySelectorAll('#mundo .no')].find(n => n.dataset.id === 'vox');
      const r = b.getBoundingClientRect();
      return [Math.round(r.left + r.width / 2), Math.round(r.top + r.height / 2)];
    });
    if (!alca) { console.log(`p${p.n}: ALÇA NÃO ENCONTRADA (${ALCA[p.n]})`); await ctx.close(); continue }
    await page.mouse.move(alca[0], alca[1]); await page.mouse.down();
    for (let i = 1; i <= 12; i++) { await page.mouse.move(alca[0] + (alvo[0] - alca[0]) * i / 12, alca[1] + (alvo[1] - alca[1]) * i / 12); await page.waitForTimeout(22) }
    const destacou = await page.evaluate(() => !!document.querySelector('#mundo .no.alvo'));
    await page.screenshot({ path: path.join(RAIZ, 'fl-shots', `p${p.n}_drop.png`) });
    await page.mouse.up(); await page.waitForTimeout(700);
    const depois = await page.evaluate(id => NOTAS.find(n => n.id === id).pasta, nid);
    console.log(`p${p.n} ${p.titulo}: nota ${nid} | bolinha destacou=${destacou} | pasta ${antes} -> ${depois} ${antes !== depois ? '✔ moveu' : '✘ NÃO moveu'} | erros: ${erros.length || 0}`);
    await ctx.close();
  }
  await browser.close();
})().catch(e => { console.error('FALHOU:', e); process.exit(1) });
