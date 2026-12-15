const path = require('path');
const pw = require('playwright-core');
(async () => {
  const exe = path.join(process.env.USERPROFILE, 'AppData/Local/ms-playwright/webkit-2336/Playwright.exe');
  console.log('exe:', exe);
  const browser = await pw.webkit.launch({ executablePath: exe, headless: true, timeout: 20000 });
  console.log('launched ok');
  const page = await browser.newPage();
  console.log('page ok, navigating...');
  await page.goto('http://127.0.0.1:8010/index.html', { waitUntil: 'load', timeout: 45000 });
  console.log('navigated ok, title:', await page.title());
  await browser.close();
})().catch(e => { console.error('ERRO:', e.message); process.exit(1); });
