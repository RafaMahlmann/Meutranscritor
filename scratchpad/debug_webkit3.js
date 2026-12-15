const { webkit } = require('playwright-core');
const WEBKIT_PATH = process.env.USERPROFILE + '\\AppData\\Local\\ms-playwright\\webkit-2336\\Playwright.exe';
const URL = 'http://127.0.0.1:8010/index.html';

(async () => {
  const browser = await webkit.launch({ executablePath: WEBKIT_PATH, headless: true });
  const page = await browser.newPage();
  page.on('console', m => console.log('[console]', m.type(), m.text()));
  await page.goto(URL, { waitUntil: 'load' });
  await page.waitForTimeout(500);

  const r = await page.evaluate(async () => {
    const out = {};
    try {
      const req = indexedDB.open('vox_db', 2);
      out.result = await new Promise((resolve) => {
        req.onupgradeneeded = () => {
          try {
            const db = req.result;
            out.oldVersion = req.transaction ? 'has-tx' : 'no-tx';
            out.storesBefore = [...db.objectStoreNames];
            if (!db.objectStoreNames.contains('kv')) db.createObjectStore('kv');
            if (!db.objectStoreNames.contains('imgs')) db.createObjectStore('imgs', { keyPath: 'id' });
            out.storesAfter = [...db.objectStoreNames];
          } catch (e) { out.upgradeErr = String(e) + ' | ' + e.name; }
        };
        req.onsuccess = () => resolve('success, stores=' + [...req.result.objectStoreNames]);
        req.onerror = () => resolve('error:' + (req.error ? (req.error.name + ':' + req.error.message) : 'sem detalhe'));
        req.onblocked = () => resolve('blocked');
      });
    } catch (e) {
      out.threw = String(e);
    }
    return out;
  });
  console.log('resultado:', JSON.stringify(r, null, 2));
  await browser.close();
})();
