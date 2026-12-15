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
    out.hasIndexedDB = typeof indexedDB !== 'undefined';
    try {
      const req = indexedDB.open('teste_manual', 1);
      out.openResult = await new Promise((resolve) => {
        req.onupgradeneeded = () => { try { req.result.createObjectStore('kv'); } catch(e){ out.upgradeErr = String(e); } };
        req.onsuccess = () => resolve('success');
        req.onerror = () => resolve('error:' + (req.error ? req.error.name + ':' + req.error.message : 'sem detalhe'));
        req.onblocked = () => resolve('blocked');
      });
    } catch (e) {
      out.openThrew = String(e);
    }
    return out;
  });
  console.log('resultado:', JSON.stringify(r, null, 2));
  await browser.close();
})();
