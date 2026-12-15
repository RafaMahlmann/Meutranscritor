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
    folders.push({id:'f_proj',name:'Projetos',color:'#3b82f6',parentId:null});
    folders.push({id:'f_vox',name:'Cliente Aurora',color:'#3b82f6',parentId:'f_proj'});
    saveFolders();
    addCard('Reuniao 1 texto curto.',null,0,'text','',true,null,null,[],'Reuniao 1','livre',false,'f_proj');
    addCard('Reuniao 2, texto bem mais longo pra testar o traco da regua ficando maior que o da nota curta ao lado, com bastante conteudo mesmo.',null,0,'text','',true,null,null,[],'Reuniao 2','livre',false,'f_proj');
    addCard('Reuniao 3.',null,0,'text','',true,null,null,[],'Reuniao 3','livre',false,'f_proj');
    addCard('Aurora 1',null,0,'text','',true,null,null,[],'Aurora 1','livre',false,'f_vox');
    renderFolders();folderExpanded.add('f_proj');saveFolders();
    abrirFluxograma();
  });
  await page.waitForTimeout(700);
  const no=await page.locator('.fc-node[data-fc-rotulo="Projetos"]');
  await no.screenshot({path:'scratchpad/fluxo-shots/zoom_no_projetos.png'});
  await page.locator('.fc-canvas-wrap').screenshot({path:'scratchpad/fluxo-shots/zoom_canvas.png'});
  await browser.close();
})().catch(e=>{console.error('FALHOU:',e);process.exit(1)});
