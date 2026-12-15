const { webkit } = require('playwright-core');
const WEBKIT_PATH = process.env.USERPROFILE + '\\AppData\\Local\\ms-playwright\\webkit-2336\\Playwright.exe';
const URL = 'http://127.0.0.1:8010/index.html';

(async () => {
  const browser = await webkit.launch({ executablePath: WEBKIT_PATH, headless: true });
  const page = await browser.newPage();
  await page.goto(URL, { waitUntil: 'load' });
  await page.waitForTimeout(500);

  const r = await page.evaluate(async () => {
    const out = {};
    try {
      const db = await _openIDB();
      out.dbOpened = true;
      out.stores = [...db.objectStoreNames];
    } catch (e) {
      out.openIDBErr = String(e) + ' | name=' + (e && e.name) + ' msg=' + (e && e.message);
    }
    try {
      const blob = new Blob(['xyz'], { type: 'image/png' });
      out.id = _imgNovaChave();
      const db2 = await _openIDB();
      const tx = db2.transaction('imgs', 'readwrite');
      const req = tx.objectStore('imgs').put({ id: out.id, blob, w: 0, h: 0, criadoEm: Date.now() });
      await new Promise((resolve, reject) => {
        tx.oncomplete = resolve;
        tx.onerror = () => reject(tx.error);
        req.onerror = () => reject(req.error);
      });
      out.putOk = true;
    } catch (e) {
      out.putErr = String(e) + ' | name=' + (e && e.name) + ' msg=' + (e && e.message);
    }
    return out;
  });
  console.log('resultado:', JSON.stringify(r, null, 2));
  await browser.close();
})();
