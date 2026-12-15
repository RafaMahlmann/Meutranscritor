// Mede o efeito ATUAL (baseline) antes de propor: tamanho do palco, e prints
// no PICO do movimento (não antes/depois).
const path=require('path');const fs=require('fs');const pw=require('playwright-core');
const EXE=path.join(process.env.USERPROFILE,'AppData/Local/ms-playwright/chromium-1232/chrome-win64/chrome.exe');
const OUT=path.join(__dirname,'base-shots');
if(!fs.existsSync(OUT))fs.mkdirSync(OUT);
(async()=>{
  const browser=await pw.chromium.launch({executablePath:EXE});
  const context=await browser.newContext({viewport:{width:1320,height:880},deviceScaleFactor:2});
  await context.addInitScript(()=>{localStorage.setItem('vox_mic_granted','1');localStorage.setItem('vox_onboarded','1');localStorage.setItem('vox_intro_seen','1')});
  const page=await context.newPage();
  await page.goto('http://localhost:8843/index.html');
  await page.waitForTimeout(500);
  await page.evaluate(()=>{
    folders.length=0;
    folders.push({id:'f_a',name:'Pasta Teste',color:'#10b981',parentId:null});
    folders.push({id:'f_b',name:'Outra pasta',color:'#3b82f6',parentId:null});
    saveFolders();renderFolders();selectFolder('f_a');
  });
  await page.waitForTimeout(400);
  const med=await page.evaluate(()=>{
    const pl=document.getElementById('folderPlaqueta');
    const li=document.querySelector('.folder-item[data-fid="f_a"]');
    const dot=li.querySelector('.folder-dot-pt');
    const bar=document.getElementById('foldersBar');
    const pr=pl.getBoundingClientRect(),lr=li.getBoundingClientRect(),dr=dot.getBoundingClientRect();
    const cs=getComputedStyle(pl);
    return{
      barra:{w:bar.getBoundingClientRect().width},
      plaqueta:{w:+pr.width.toFixed(1),h:+pr.height.toFixed(1)},
      linha:{w:+lr.width.toFixed(1),h:+lr.height.toFixed(1)},
      bolinha:{w:+dr.width.toFixed(1),h:+dr.height.toFixed(1),xNaPlaqueta:+(dr.left-pr.left).toFixed(1)},
      plaquetaSombra:cs.boxShadow,
      diagonalGraus:+(Math.atan2(pr.height,pr.width)*180/Math.PI).toFixed(1)
    };
  });
  console.log(JSON.stringify(med,null,1));

  // pico do movimento: clica e tira print aos 60/120/180ms
  for(const tema of ['light','dark']){
    await page.evaluate(t=>{document.documentElement.setAttribute('data-theme',t);
      if(typeof _folderAtualizaPlaqueta==='function')_folderAtualizaPlaqueta(true);},tema);
    await page.waitForTimeout(300);
    const box=await page.evaluate(()=>{
      const el=document.querySelector('.folder-item[data-fid="f_a"] .folder-dot-btn');
      const r=el.getBoundingClientRect();return{x:r.left+r.width/2,y:r.top+r.height/2};
    });
    const clip=await page.evaluate(()=>{
      const r=document.getElementById('foldersBar').getBoundingClientRect();
      return{x:Math.round(r.left)-8,y:Math.round(r.top)-8,width:Math.round(r.width)+16,height:190};
    });
    for(const ms of [45,90,150,240]){
      await page.mouse.click(box.x,box.y);
      await page.waitForTimeout(ms);
      await page.screenshot({path:path.join(OUT,`base_${tema}_${ms}ms.png`),clip});
      await page.waitForTimeout(500);
    }
  }
  await browser.close();
})().catch(e=>{console.error('FALHOU:',e);process.exit(1)});
