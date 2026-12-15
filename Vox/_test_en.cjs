const { chromium } = require('C:/Users/xrafa/Programas/Meutranscritor/node_modules/playwright-core');
const EXE='C:/Users/xrafa/AppData/Local/ms-playwright/chromium-1232/chrome-win64/chrome.exe';
const OUT='C:/Users/xrafa/Programas/Meutranscritor/Vox';
(async()=>{
  const browser=await chromium.launch({executablePath:EXE});
  const ctx=await browser.newContext({serviceWorkers:'block',viewport:{width:1280,height:860},deviceScaleFactor:2});
  const page=await ctx.newPage();
  page.on('pageerror',e=>console.log('PAGEERROR:',String(e).slice(0,300)));
  await page.addInitScript(()=>{
    localStorage.setItem('vox_onboarded','1');
    localStorage.setItem('vox_lang','en');
    localStorage.setItem('vox_folders',JSON.stringify([{id:'f1',name:'Consultas',color:'#4f9dff',parentId:null}]));
    localStorage.setItem('vox_history',JSON.stringify([{id:'c1',type:'texto',text:'Test card to preview the new icons.',created:Date.now(),mode:'consulta',prov:'groqwhisper'}]));
  });
  await page.goto('http://localhost:8011/index.html',{waitUntil:'load',timeout:30000});
  await page.waitForTimeout(2500);
  await page.evaluate(()=>{ document.getElementById('vintroOverlay')?.remove(); document.getElementById('micOverlay')?.remove(); });
  await page.waitForTimeout(400);
  await page.screenshot({path:OUT+'/shot_main_en.png'});
  await page.evaluate(()=>{ if(window.openModal) openModal(); });
  await page.waitForTimeout(600);
  await page.screenshot({path:OUT+'/shot_cfg_en.png'});
  await browser.close();
  console.log('OK EN');
})().catch(e=>{ console.error('FALHOU:',e); process.exit(1); });
