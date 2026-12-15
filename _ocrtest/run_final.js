const { chromium, webkit } = require('playwright-core');
const path = require('path');
function alvo(nome) {
  if (nome === 'chromium') return path.join(process.env.USERPROFILE, 'AppData', 'Local', 'ms-playwright', 'chromium-1232', 'chrome-win64', 'chrome.exe');
  return path.join(process.env.USERPROFILE, 'AppData', 'Local', 'ms-playwright', 'webkit-2336', 'Playwright.exe');
}
async function testar(nomeMotor) {
  const bt = nomeMotor === 'chromium' ? chromium : webkit;
  const browser = await bt.launch({ executablePath: alvo(nomeMotor) });
  const page = await browser.newPage();
  const msgs = [];
  page.on('console', m => msgs.push(m.type() + ': ' + m.text()));
  page.on('pageerror', e => msgs.push('pageerror: ' + e.message));
  await page.goto('http://localhost:8099/index.html?v=final', { waitUntil: 'domcontentloaded' });
  await page.waitForTimeout(1500);
  const naoLog = msgs.filter(m => !/^log:/.test(m));
  console.log('=== ' + nomeMotor + ' — carga inicial limpa ===');
  console.log('console não-log (' + naoLog.length + '):', naoLog);
  await browser.close();
}
(async () => { await testar('chromium'); await testar('webkit'); })().catch(e => { console.error(e); process.exit(1) });
