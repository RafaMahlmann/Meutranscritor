const { chromium } = require('playwright-core');
(async () => {
  const browser = await chromium.launch({ executablePath: 'C:\\Users\\xrafa\\AppData\\Local\\ms-playwright\\chromium-1232\\chrome-win64\\chrome.exe' });
  const page = await browser.newPage();
  page.on('console', m => console.log('CONSOLE:', m.text()));
  page.on('requestfailed', r => console.log('REQFAIL:', r.url(), r.failure()));
  page.on('response', r => console.log('RESP:', r.status(), r.url()));
  try {
    const resp = await page.goto('file:///C:/Users/xrafa/Programas/Meutranscritor/index.html', { waitUntil: 'commit', timeout: 10000 });
    console.log('commit ok', resp && resp.status());
  } catch (e) { console.log('commit FAIL', e.message); }
  await page.waitForTimeout(3000);
  console.log('title:', await page.title().catch(e=>e.message));
  await browser.close();
})();
