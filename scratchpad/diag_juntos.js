const path=require('path');
const pw=require('playwright-core');
const EXE=path.join(process.env.USERPROFILE,'AppData/Local/ms-playwright/chromium-1232/chrome-win64/chrome.exe');
const arquivo=process.argv[2];
(async()=>{
  const browser=await pw.chromium.launch({executablePath:EXE});
  const context=await browser.newContext({viewport:{width:1320,height:880}});
  await context.addInitScript(()=>{localStorage.setItem('vox_mic_granted','1');localStorage.setItem('vox_onboarded','1');localStorage.setItem('vox_intro_seen','1')});
  const page=await context.newPage();
  await page.goto('http://localhost:8843/'+arquivo);
  await page.waitForTimeout(400);
  // reproduz o padrao do teste: abrirOrbital E _orbIrPara na MESMA chamada
  await page.evaluate(()=>{
    folders.length=0;
    folders.push({id:'f_proj',name:'Projetos',color:'#3b82f6',parentId:null});
    folders.push({id:'f_vox',name:'Vox',color:'#3b82f6',parentId:'f_proj'});
    folders.push({id:'f_casa',name:'Casa',color:'#3b82f6',parentId:'f_proj'});
    saveFolders();
    for(let i=1;i<=10;i++)addCard('Nota '+i,null,0,'text','',true,null,null,[],'Nota '+i,'livre',false,'f_proj');
    renderFolders();
    abrirOrbital(); _orbIrPara('f_proj');   // <- sem esperar entre as duas
  });
  await page.waitForTimeout(900);
  const d=await page.evaluate(()=>{
    const palco=document.getElementById('orbPalco').getBoundingClientRect();
    const foco=document.querySelector('.orb-no-foco').getBoundingClientRect();
    return{focoCy:Math.round(foco.top+foco.height/2-palco.top),centroPalco:Math.round(palco.height/2),camY:_orbCamY};
  });
  console.log(arquivo,'| abrirOrbital+irPara juntos:',JSON.stringify(d),d.focoCy===d.centroPalco?'OK':'DESALINHADO');
  await browser.close();
})().catch(e=>{console.error('FALHOU:',e);process.exit(1)});
