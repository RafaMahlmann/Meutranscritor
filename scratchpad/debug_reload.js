const { chromium } = require('playwright-core');
const CHROME_PATH = process.env.USERPROFILE + '\\AppData\\Local\\ms-playwright\\chromium-1232\\chrome-win64\\chrome.exe';
const URL = 'http://127.0.0.1:8010/index.html';

(async () => {
  const browser = await chromium.launch({ executablePath: CHROME_PATH, headless: true });
  const page = await browser.newPage();
  page.on('console', m => console.log('[console]', m.text()));
  page.on('pageerror', e => console.log('[pageerror]', e.message));
  await page.goto(URL, { waitUntil: 'load' });
  await page.waitForTimeout(300);

  const cid = await page.evaluate(() => addCard('Texto debug reload', null, 0, 'texto', 'whisper'));
  const key = await page.evaluate(async (cid) => {
    const f = new File([new Uint8Array([1,2,3,4])], 'a.png', { type: 'image/png' });
    const chaves = await attachImages(cid, [f]);
    await new Promise(r => setTimeout(r, 100));
    const card = document.getElementById(cid);
    return JSON.parse(card.dataset.images)[0].k;
  }, cid);
  console.log('key salva antes do reload:', key);

  await page.reload({ waitUntil: 'load' });
  await page.waitForTimeout(500);

  const result = await page.evaluate(async (key) => {
    const out = {};
    try {
      const blob = await imgCarregar(key);
      out.blobFound = !!blob;
      out.blobSize = blob ? blob.size : null;
    } catch (e) { out.imgCarregarErr = e.message; }
    try {
      const url = await imgUrl(key);
      out.urlResolved = url;
    } catch (e) { out.imgUrlErr = e.message; }
    const cards = [...document.querySelectorAll('.card:not(.proc-card)')];
    const card = cards.find(c => (c.querySelector('textarea')?.value || '').includes('debug reload'));
    out.cardFound = !!card;
    if (card) {
      out.datasetImages = card.dataset.images;
      const tira = document.getElementById('tira-' + card.id);
      out.tiraFound = !!tira;
      if (tira) {
        const img = tira.querySelector('.thumb img');
        out.imgDataK = img ? img.getAttribute('data-k') : null;
        out.imgSrc = img ? img.getAttribute('src') : null;
      }
    }
    return out;
  }, key);
  console.log('resultado:', JSON.stringify(result, null, 2));

  await browser.close();
})();
