const path = require('path');
const pw = require('playwright-core');
const chromiumExe = path.join(process.env.USERPROFILE, 'AppData/Local/ms-playwright/chromium-1232/chrome-win64/chrome.exe');
(async () => {
  const browser = await pw.chromium.launch({ executablePath: chromiumExe });
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 860 }, deviceScaleFactor: 2 });
  await ctx.addInitScript(() => { localStorage.setItem('vox_mic_granted','1');localStorage.setItem('vox_onboarded','1');localStorage.setItem('vox_intro_seen','1');localStorage.setItem('vox_theme','light'); });
  const page = await ctx.newPage();
  await page.goto('http://localhost:8010/index.html');
  await page.waitForTimeout(700);
  await page.evaluate(() => {
    folders.length = 0;
    [['#10b981','Verde'],['#3b82f6','Azul']].forEach(([c,n],k)=>folders.push({id:'f'+k,name:n,color:c,parentId:null,contorno:true}));
    saveFolders(); renderFolders();
  });
  await page.waitForTimeout(400);
  const antes = await page.evaluate(()=>[...document.querySelectorAll('#folderListInner .folder-item[data-cor]')].map(e=>e.style.background));
  console.log('CLARO :', antes);
  await page.evaluate(()=>setTheme('dark'));
  await page.waitForTimeout(500);
  const dep = await page.evaluate(()=>[...document.querySelectorAll('#folderListInner .folder-item[data-cor]')].map(e=>e.style.background));
  console.log('depois de setTheme("dark") SEM re-render:', dep);
  console.log(JSON.stringify(antes)===JSON.stringify(dep) ? '>>> BUG CONFIRMADO: a linha continua com o degrade do tema CLARO no escuro' : 'ok, seguiu o tema');
  await page.locator('#folderList').screenshot({ path: 'scratchpad/gf-bug-tema.png' });
  await browser.close();
})();
