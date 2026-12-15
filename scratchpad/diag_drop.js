const path=require('path');const pw=require('playwright-core');
const EXE=path.join(process.env.USERPROFILE,'AppData/Local/ms-playwright/chromium-1232/chrome-win64/chrome.exe');
const arquivo=process.argv[2]||'index.html';
(async()=>{
  const browser=await pw.chromium.launch({executablePath:EXE});
  const context=await browser.newContext({viewport:{width:1320,height:880}});
  await context.addInitScript(()=>{localStorage.setItem('vox_mic_granted','1');localStorage.setItem('vox_onboarded','1');localStorage.setItem('vox_intro_seen','1')});
  const page=await context.newPage();
  await page.goto('http://localhost:8843/'+arquivo);
  await page.waitForTimeout(400);
  await page.evaluate(()=>{
    folders.length=0;
    folders.push({id:'f_a',name:'Alfa',color:'#3b82f6',parentId:null});
    folders.push({id:'f_b',name:'Beta',color:'#10b981',parentId:null});
    saveFolders();
    for(let i=1;i<=3;i++)addCard('Nota '+i,null,0,'text','',true,null,null,[],'N'+i,'livre',false,'f_a');
    renderFolders();abrirOrbital();
  });
  await page.waitForTimeout(700);
  const info=await page.evaluate(()=>{
    const c=document.querySelector('#cardsList .card[data-folder="f_a"]');
    _flAbrirCard(c.id,null);
    return c.id;
  });
  await page.waitForTimeout(700);
  const d=await page.evaluate((id)=>{
    const win=document.getElementById('floatwin-'+id);
    const h=win.querySelector('.drag-handle');
    const hr=h?h.getBoundingClientRect():null;
    const beta=[...document.querySelectorAll('.orb-no-sat')].find(n=>n.dataset.orbId==='f_b');
    const br=beta?beta.getBoundingClientRect():null;
    // quem esta no ponto do handle e no ponto da bolha?
    const noHandle=hr?document.elementFromPoint(hr.left+hr.width/2,hr.top+hr.height/2):null;
    const naBolha=br?document.elementFromPoint(br.left+br.width/2,br.top+br.height/2):null;
    return{
      temHandle:!!h,
      handleVisivel:hr?getComputedStyle(h).display+'/'+getComputedStyle(h).pointerEvents:null,
      quemNoPontoDoHandle:noHandle?noHandle.className+'|'+noHandle.tagName:null,
      quemNoPontoDaBolha:naBolha?naBolha.className+'|'+naBolha.tagName:null,
      // a funcao de hit-test acha a bolha nesse ponto?
      achaAlvo:br?JSON.stringify(_flAlvoPastaEmPonto(br.left+br.width/2,br.top+br.height/2)?.folderId):null,
      satelites:[...document.querySelectorAll('.orb-no-sat')].map(n=>n.dataset.orbId),
    };
  },info);
  console.log(arquivo,JSON.stringify(d,null,1));
  await browser.close();
})().catch(e=>{console.error('FALHOU:',e);process.exit(1)});
