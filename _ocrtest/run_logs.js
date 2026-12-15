const { chromium } = require('playwright-core');
const path = require('path');
(async () => {
  const execPath = path.join(process.env.USERPROFILE, 'AppData', 'Local', 'ms-playwright', 'chromium-1232', 'chrome-win64', 'chrome.exe');
  const browser = await chromium.launch({ executablePath: execPath });
  const page = await browser.newPage();
  const logs = [];
  page.on('console', msg => { logs.push(msg.text()); });
  await page.goto('http://localhost:8010/_ocrtest/index.html?modo=embed', { waitUntil: 'load' });
  const t0 = Date.now();
  while (!logs.some(l=>l.startsWith('RESULTADO:')) && Date.now()-t0 < 30000) {
    await new Promise(r => setTimeout(r, 200));
  }
  await browser.close();
  logs.filter(l=>l.startsWith('LOG')).forEach(l=>console.log(l));
})();
