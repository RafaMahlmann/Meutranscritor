const path = require('path');
const pw = require('playwright-core');

// Mede, no DOM de verdade e com o painel ja aberto, se o conjunto de planetas
// cabe na faixa livre e esta centrado nela.
(async () => {
  const exe = path.join(process.env.USERPROFILE, 'AppData/Local/ms-playwright/chromium-1232/chrome-win64/chrome.exe');
  const browser = await pw.chromium.launch({ executablePath: exe });

  for (const vp of [{ w: 1200, h: 820, nome: 'desktop' }, { w: 390, h: 780, nome: 'iphone' }, { w: 768, h: 1024, nome: 'ipad' }]) {
    const ctx = await browser.newContext({ viewport: { width: vp.w, height: vp.h } });
    await ctx.addInitScript(() => {
      localStorage.setItem('vox_mic_granted', '1'); localStorage.setItem('vox_onboarded', '1');
      localStorage.setItem('vox_intro_seen', '1'); localStorage.setItem('vox_lang', 'pt');
    });
    const page = await ctx.newPage();
    await page.goto('http://localhost:8010/index.html');
    await page.waitForTimeout(800);
    console.log('\n===== ' + vp.nome + ' ' + vp.w + 'x' + vp.h + ' =====');

    for (let n = 1; n <= 7; n++) {
      await page.evaluate((qtd) => {
        const l = [{ id: 'm1', nome: 'Meu espaco', desc: '' }];
        for (let i = 1; i < qtd; i++) l.push({ id: 'mz' + i, nome: 'Mundo ' + i, desc: '' });
        _mundosSalvar(l);
        if (aberta) fecharGalaxia(true);
      }, n);
      await page.waitForTimeout(120);
      await page.evaluate(() => abrirGalaxia());
      await page.waitForTimeout(1100);
      const r = await page.evaluate(() => {
        const p = document.getElementById('galaxia').getBoundingClientRect();
        const topo = p.top + (mob ? 94 : 70), pe = p.bottom - (mob ? 232 : 222);
        const esq = p.left + (mob ? 13 : 28), dir = p.right - (mob ? 13 : 28);
        let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9, inalcancavel = [];
        document.querySelectorAll('#orbe .pw').forEach(el => {
          const pin = el.querySelector('.pin'), b = pin.getBoundingClientRect();
          x0 = Math.min(x0, b.left); x1 = Math.max(x1, b.right);
          y0 = Math.min(y0, b.top); y1 = Math.max(y1, b.bottom);
          const a = document.elementFromPoint(b.left + b.width / 2, b.top + b.height / 2);
          if (!a || !pin.contains(a)) inalcancavel.push(el.dataset.id);
        });
        return {
          coube: x0 >= esq - 1 && x1 <= dir + 1 && y0 >= topo - 1 && y1 <= pe + 1,
          sobraEsq: Math.round(x0 - esq), sobraDir: Math.round(dir - x1),
          sobraTopo: Math.round(y0 - topo), sobraPe: Math.round(pe - y1),
          inalcancavel, dolly: Math.round(cam.dolly)
        };
      });
      console.log('  ' + n + ': coube=' + r.coube + ' folga esq/dir ' + r.sobraEsq + '/' + r.sobraDir +
        ' topo/pe ' + r.sobraTopo + '/' + r.sobraPe + ' dolly ' + r.dolly +
        (r.inalcancavel.length ? '  INALCANCAVEL: ' + r.inalcancavel.join(',') : ''));
    }
    await page.evaluate(() => _mundosSalvar([{ id: 'm1', nome: 'Meu espaço', desc: '' }]));
    await ctx.close();
  }
  await browser.close();
})().catch(e => { console.error('FALHOU:', e); process.exit(1); });
