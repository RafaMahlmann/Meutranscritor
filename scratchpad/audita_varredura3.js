const path=require('path');const pw=require('playwright-core');
const EXE=path.join(process.env.USERPROFILE,'AppData/Local/ms-playwright/chromium-1232/chrome-win64/chrome.exe');
(async()=>{
  const browser=await pw.chromium.launch({executablePath:EXE});
  const context=await browser.newContext({viewport:{width:1320,height:880}});
  await context.addInitScript(()=>{localStorage.setItem('vox_mic_granted','1');localStorage.setItem('vox_onboarded','1');localStorage.setItem('vox_intro_seen','1')});
  const page=await context.newPage();
  await page.goto('http://localhost:8843/index.html');
  await page.waitForTimeout(400);
  await page.evaluate(()=>{
    folders.length=0;
    folders.push({id:'f_a',name:'Pasta A',color:'#10b981',parentId:null});
    saveFolders();renderFolders();selectFolder('f_a');
    window.__chamouVarredura=0;
    const orig=window._folderVarreDaBolinha;
    window._folderVarreDaBolinha=function(...a){window.__chamouVarredura++;return orig.apply(this,a)};
  });
  await page.waitForTimeout(200);
  const dotBox=await page.evaluate(()=>{
    const el=document.querySelector('.folder-item[data-fid="f_a"] .folder-dot-btn');
    const r=el.getBoundingClientRect();return{x:r.left+r.width/2,y:r.top+r.height/2};
  });
  // SEGURAR 1s (o atalho novo do Kimi) numa pasta ativa E colorida
  await page.mouse.move(dotBox.x,dotBox.y);
  await page.mouse.down();
  await page.waitForTimeout(1100);
  await page.mouse.up();
  await page.waitForTimeout(300);
  const r=await page.evaluate(()=>({cor:folders[0].color,varreduraChamada:window.__chamouVarredura}));
  console.log('SEGURAR 1s (apaga a cor) chamou a varredura?',JSON.stringify(r));
  await browser.close();
})().catch(e=>{console.error('FALHOU:',e);process.exit(1)});
