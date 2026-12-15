const path = require('path');
const pw = require('playwright-core');
(async () => {
  const exe = path.join(process.env.USERPROFILE, 'AppData/Local/ms-playwright/chromium-1232/chrome-win64/chrome.exe');
  const browser = await pw.chromium.launch({ executablePath: exe });
  const ctx = await browser.newContext({ viewport: { width: 1200, height: 820 } });
  await ctx.addInitScript(() => { localStorage.setItem('vox_mic_granted','1');localStorage.setItem('vox_onboarded','1');localStorage.setItem('vox_intro_seen','1');localStorage.setItem('vox_lang','pt'); });
  const page = await ctx.newPage();
  page.on('pageerror', e => console.log('PAGEERROR:', e.message));
  await page.goto('http://localhost:8010/index.html');
  await page.waitForTimeout(800);
  await page.click('#worldChip');
  await page.waitForTimeout(1300);

  const mapa = await page.evaluate(() => {
    const vw = innerWidth, vh = innerHeight;
    return [...document.querySelectorAll('#orbe .pw')].map(pw => {
      const pin = pw.querySelector('.pin');
      const r = pin.getBoundingClientRect();
      const cx = Math.round(r.left + r.width/2), cy = Math.round(r.top + r.height/2);
      const alvo = document.elementFromPoint(cx, cy);
      return { id: pw.dataset.id, cx, cy, w: Math.round(r.width), h: Math.round(r.height),
               dentroDaTela: cx>=0&&cx<vw&&cy>=0&&cy<vh,
               quemAtende: alvo ? alvo.tagName+'.'+String(alvo.className).slice(0,24) : null,
               ehODele: alvo ? pin.contains(alvo) : false };
    });
  });
  console.log('planetas:', JSON.stringify(mapa, null, 1));

  const novo = mapa.find(m => m.id === '__novo__');
  console.log('\nclicando com mouse de verdade em', novo.cx, novo.cy);
  await page.mouse.click(novo.cx, novo.cy);
  await page.waitForTimeout(800);
  console.log('depois:', JSON.stringify(await page.evaluate(() => ({
    selId: typeof selId!=='undefined'?selId:'?',
    aberta: document.getElementById('galaxia').classList.contains('on'),
    det: document.getElementById('det').textContent.replace(/\s+/g,' ').trim().slice(0,90)
  }))));
  await browser.close();
})().catch(e => { console.error('FALHOU:', e); process.exit(1); });
