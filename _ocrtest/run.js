const { chromium, webkit } = require('playwright-core');

function testar(browserType, execPath, nome, modo) {
  return new Promise(async (resolve, reject) => {
    try {
      const browser = await browserType.launch({ executablePath: execPath });
      const page = await browser.newPage();
      const consoleMsgs = [];
      let resultado = null;
      page.on('console', msg => {
        const txt = msg.text();
        consoleMsgs.push(msg.type()+': '+txt);
        if (txt.startsWith('RESULTADO:')) resultado = JSON.parse(txt.slice('RESULTADO:'.length));
      });
      page.on('pageerror', err => consoleMsgs.push('pageerror: '+err.message));
      await page.goto('http://localhost:8010/_ocrtest/index.html?modo='+modo, { waitUntil: 'load' });
      const t0 = Date.now();
      while (resultado === null && Date.now()-t0 < 60000) {
        await new Promise(r => setTimeout(r, 300));
      }
      await browser.close();
      console.log('=== '+nome+' modo='+modo+' ===');
      console.log('resultado:', JSON.stringify(resultado));
      const naoLog = consoleMsgs.filter(m => !m.startsWith('log: LOG') && !m.startsWith('log: RESULTADO'));
      console.log('console não-LOG (' + naoLog.length + ' msgs):');
      naoLog.forEach(m => console.log('  '+m));
      const errosCSP = consoleMsgs.filter(m => /Refused to connect|Content Security Policy|Refused to load/i.test(m));
      console.log('erros de CSP encontrados:', errosCSP.length);
      errosCSP.forEach(m => console.log('  CSP> '+m));
      console.log('');
      resolve();
    } catch (e) { reject(e); }
  });
}

(async () => {
  const chromiumPath = process.env.USERPROFILE + '\\AppData\\Local\\ms-playwright\\chromium-1232\\chrome-win64\\chrome.exe';
  const webkitPath = process.env.USERPROFILE + '\\AppData\\Local\\ms-playwright\\webkit-2336\\Playwright.exe';

  await testar(chromium, chromiumPath, 'Chromium', 'embed');
  await testar(chromium, chromiumPath, 'Chromium', 'split');
  await testar(webkit, webkitPath, 'WebKit', 'embed');
  await testar(webkit, webkitPath, 'WebKit', 'split');
})().catch(e => { console.error('FALHOU:', e); process.exit(1); });
