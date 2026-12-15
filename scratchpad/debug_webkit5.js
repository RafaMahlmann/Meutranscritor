const { webkit } = require('playwright-core');
const WEBKIT_PATH = process.env.USERPROFILE + '\\AppData\\Local\\ms-playwright\\webkit-2336\\Playwright.exe';
const URL = 'http://127.0.0.1:8010/index.html';

(async () => {
  const browser = await webkit.launch({ executablePath: WEBKIT_PATH, headless: true });
  const page = await browser.newPage();
  await page.goto(URL, { waitUntil: 'load' });
  await page.waitForTimeout(300);
  const r = await page.evaluate(async () => {
    const out = {};
    const db = await _openIDB();
    // Teste A: ArrayBuffer em vez de Blob
    try {
      const buf = new TextEncoder().encode('conteudo de teste').buffer;
      const tx = db.transaction('imgs', 'readwrite');
      tx.objectStore('imgs').put({ id: 'buf1', buf, w: 0, h: 0 });
      await new Promise((res, rej) => { tx.oncomplete = res; tx.onerror = () => rej(tx.error); });
      out.arrayBufferOk = true;
    } catch (e) { out.arrayBufferErr = String(e); }
    // Teste B: ler de volta o ArrayBuffer
    try {
      const tx2 = db.transaction('imgs', 'readonly');
      const req = tx2.objectStore('imgs').get('buf1');
      const rec = await new Promise((res, rej) => { req.onsuccess = () => res(req.result); req.onerror = () => rej(req.error); });
      out.readBack = rec ? new TextDecoder().decode(rec.buf) : null;
    } catch (e) { out.readErr = String(e); }
    // Teste C: Blob criado a partir do ArrayBuffer lido (reconstituído em memória, não persistido)
    return out;
  });
  console.log(JSON.stringify(r, null, 2));
  await browser.close();
})();
