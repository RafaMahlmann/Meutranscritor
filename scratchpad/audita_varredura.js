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
    saveFolders();renderFolders();selectFolder('f_a'); // pasta ATIVA, exatamente o cenario da varredura
  });
  await page.waitForTimeout(400);
  const dotBox=await page.evaluate(()=>{
    const el=document.querySelector('.folder-item[data-fid="f_a"] .folder-dot-btn');
    const r=el.getBoundingClientRect();return{x:r.left+r.width/2,y:r.top+r.height/2};
  });
  console.log('===== '+motor.toUpperCase()+' — a varredura de tinta ainda acontece no toque rapido? =====\n');

  // TOQUE RAPIDO (nao segurar) numa pasta ATIVA e colorida -> deveria disparar a varredura
  await page.mouse.move(dotBox.x,dotBox.y);
  await page.mouse.down();
  await page.waitForTimeout(60); // bem menos que os 1000ms do "segurar"
  await page.mouse.up();
  // a varredura roda uns 300-320ms - espia no MEIO da animacao
  await page.waitForTimeout(120);
  const meio=await page.evaluate(()=>({
    temVarre:!!document.querySelector('.folder-pl-varre'),
    temPluma:!!document.querySelector('.folder-pl-pluma'),
    corAtual:folders[0].color,
  }));
  console.log('120ms depois do toque (no meio da varredura, se ela existir):',JSON.stringify(meio));
  await page.waitForTimeout(400);
  const fim=await page.evaluate(()=>({
    temVarre:!!document.querySelector('.folder-pl-varre'),
    corFinal:folders[0].color,
  }));
  console.log('depois de acabar:',JSON.stringify(fim));
  await browser.close();
})().catch(e=>{console.error('FALHOU:',e);process.exit(1)});
