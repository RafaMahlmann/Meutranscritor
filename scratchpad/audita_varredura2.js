const path=require('path');const pw=require('playwright-core');
const motor=process.argv[2]||'chromium';
const EXE={chromium:path.join(process.env.USERPROFILE,'AppData/Local/ms-playwright/chromium-1232/chrome-win64/chrome.exe'),
webkit:path.join(process.env.USERPROFILE,'AppData/Local/ms-playwright/webkit-2336/Playwright.exe')};
(async()=>{
  const browser=await pw[motor].launch({executablePath:EXE[motor]});
  const context=await browser.newContext({viewport:{width:1320,height:880}});
  await context.addInitScript(()=>{localStorage.setItem('vox_mic_granted','1');localStorage.setItem('vox_onboarded','1');localStorage.setItem('vox_intro_seen','1')});
  const page=await context.newPage();
  await page.goto('http://localhost:8843/index.html');
  await page.waitForTimeout(400);
  await page.evaluate(()=>{
    folders.length=0;
    folders.push({id:'f_a',name:'Pasta A',color:'#10b981',parentId:null});
    saveFolders();renderFolders();selectFolder('f_a');
    // monkey-patch pra provar se a funcao e CHAMADA, sem depender de pegar
    // a animacao no timing certo
    window.__chamouVarredura=0;
    window.__chamouSoAtualiza=0;
    const origV=window._folderVarreDaBolinha, origA=window._folderAtualizaPlaqueta;
    window._folderVarreDaBolinha=function(...a){window.__chamouVarredura++;return origV.apply(this,a)};
    window._folderAtualizaPlaqueta=function(...a){window.__chamouSoAtualiza++;return origA.apply(this,a)};
  });
  await page.waitForTimeout(200);
  const dotBox=await page.evaluate(()=>{
    const el=document.querySelector('.folder-item[data-fid="f_a"] .folder-dot-btn');
    const r=el.getBoundingClientRect();return{x:r.left+r.width/2,y:r.top+r.height/2};
  });
  console.log('===== '+motor.toUpperCase()+' — quem e chamado num toque rapido na pasta ATIVA =====\n');
  for(let i=1;i<=3;i++){
    await page.mouse.move(dotBox.x,dotBox.y);
    await page.mouse.down();
    await page.waitForTimeout(60);
    await page.mouse.up();
    await page.waitForTimeout(450); // deixa a varredura (320ms) ou o crossfade (200ms) terminar
    const est=await page.evaluate(()=>({cor:folders[0].color,contorno:!!folders[0].contorno,varredura:window.__chamouVarredura,atualiza:window.__chamouSoAtualiza}));
    console.log(`toque ${i}:`,JSON.stringify(est));
  }
  await browser.close();
})().catch(e=>{console.error('FALHOU:',e);process.exit(1)});
