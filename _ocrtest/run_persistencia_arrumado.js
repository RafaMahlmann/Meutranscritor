const { chromium } = require('playwright-core');
const path = require('path');
(async () => {
  const exec = path.join(process.env.USERPROFILE, 'AppData', 'Local', 'ms-playwright', 'chromium-1232', 'chrome-win64', 'chrome.exe');
  const browser = await chromium.launch({ executablePath: exec });
  const page = await browser.newPage();
  const msgs = [];
  page.on('console', m => msgs.push(m.type() + ': ' + m.text()));
  page.on('pageerror', e => msgs.push('pageerror: ' + e.message));
  await page.goto('http://localhost:8099/index.html?v=persist', { waitUntil: 'domcontentloaded' });
  await page.waitForTimeout(800);
  const r1 = await page.evaluate(async () => {
    document.getElementById('micOverlay').style.display = 'none';
    cfg.apiKeyGroq = 'gsk_fake';
    const originalCallAI = window.callAI;
    window.callAI = async () => 'ARRUMADO-PERSISTENCIA-TESTE';
    const card = document.querySelector('.card:not(.proc-card)');
    const cid = card.id;
    const blob = await fetch('/_ocrtest/teste.png').then(r => r.blob());
    const file = new File([blob], 'teste.png', { type: 'image/png' });
    await attachImages(cid, [file]);
    await new Promise(res => setTimeout(res, 400));
    const wrap = card.querySelector('.thumb-wrap');
    const chave = wrap.querySelector('.thumb').dataset.k;
    wrap.querySelector('.selo-txt').click();
    const t0 = Date.now();
    while (Date.now() - t0 < 20000) {
      const b = document.getElementById('blocotxt-' + cid);
      if (b && b.querySelector('.corpo')) break;
      await new Promise(res => setTimeout(res, 150));
    }
    document.querySelector('#blocotxt-' + cid + ' .bt-s.ia').click();
    await new Promise(res => setTimeout(res, 300));
    window.callAI = originalCallAI;
    return { cid, chave };
  });
  await page.reload({ waitUntil: 'domcontentloaded' });
  await page.waitForTimeout(800);
  const r2 = await page.evaluate((chave) => {
    const card = document.querySelector('.card:not(.proc-card)');
    const dados = JSON.parse(card.dataset.textosImagem || '{}');
    return { dados, temSeloRestaurado: !!card.querySelector('.selo-txt') };
  }, r1.chave);
  console.log(JSON.stringify({ r1, r2 }, null, 2));
  console.log('console:', msgs.filter(m => !/^log:/.test(m)));
  await browser.close();
})();
