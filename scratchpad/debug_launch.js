const { chromium } = require('playwright-core');
(async () => {
  const browser = await chromium.launch({ executablePath: 'C:\\Users\\xrafa\\AppData\\Local\\ms-playwright\\chromium-1232\\chrome-win64\\chrome.exe', args: ['--no-sandbox'] });
  const page = await browser.newPage();
  await page.goto('about:blank', { timeout: 10000 });
  console.log('about:blank ok');
  try {
    await page.goto('file:///C:/Users/xrafa/Programas/Meutranscritor/index.html', { waitUntil: 'domcontentloaded', timeout: 10000 });
    console.log('file ok');
  } catch (e) { console.log('file FAIL', e.message); }
  await browser.close();
})();
