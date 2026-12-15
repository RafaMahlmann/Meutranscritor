const path = require('path');
const pw = require('playwright-core');
(async () => {
  const exe = path.join(process.env.USERPROFILE, 'AppData/Local/ms-playwright/chromium-1232/chrome-win64/chrome.exe');
  const browser = await pw.chromium.launch({ executablePath: exe });
  const ctx = await browser.newContext({ viewport: { width: 1200, height: 820 } });
  await ctx.addInitScript(() => {
    localStorage.setItem('vox_mic_granted', '1'); localStorage.setItem('vox_onboarded', '1');
    localStorage.setItem('vox_intro_seen', '1'); localStorage.setItem('vox_lang', 'pt');
  });
  const page = await ctx.newPage();
  await page.goto('http://localhost:8010/index.html');
  await page.waitForTimeout(800);
  await page.evaluate(() => {
    _mundosSalvar([{ id: 'm1', nome: 'Meu espaco' }, { id: 'mz1', nome: 'Dois' }, { id: 'mz2', nome: 'Tres' }]);
    abrirGalaxia();
  });
  await page.waitForTimeout(1300);
  console.log(JSON.stringify(await page.evaluate(() => {
    const out = [];
    document.querySelectorAll('#orbe .pw').forEach(el => {
      const pin = el.querySelector('.pin'), b = pin.getBoundingClientRect();
      const cx = b.left + b.width / 2, cy = b.top + b.height / 2;
      const pilha = document.elementsFromPoint(cx, cy).slice(0, 4).map(e => {
        const dono = e.closest('.pw');
        return e.tagName.toLowerCase() + '.' + String(e.className || '') + (dono ? ' <' + dono.dataset.id + '>' : '');
      });
      out.push({ id: el.dataset.id, r: Math.round(b.width / 2), pilha });
    });
    return out;
  }), null, 1));
  console.log('\npointer-events de cada peca do planeta:');
  console.log(JSON.stringify(await page.evaluate(() => {
    const pin = document.querySelector('#orbe .pw .pin'), o = {};
    o['.pin'] = getComputedStyle(pin).pointerEvents;
    ['esfera', 'noite', 'brilho', 'limbo', 'nevoa', 'aqui', 'anel', 'pnome', 'mais'].forEach(c => {
      const e = document.querySelector('#orbe .pw .' + c);
      if (e) {
        const b = e.getBoundingClientRect(), pb = pin.getBoundingClientRect();
        o['.' + c] = getComputedStyle(e).pointerEvents + ' | ' + Math.round(b.width) + 'px (pin ' + Math.round(pb.width) + 'px)';
      }
    });
    return o;
  }), null, 1));
  await browser.close();
})().catch(e => { console.error('FALHOU:', e); process.exit(1); });
