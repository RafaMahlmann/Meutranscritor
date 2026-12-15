// A pluma atual pinta alguma coisa? Congela a varredura no meio e compara os
// pixels COM e SEM o elemento .folder-pl-pluma. Se o diff for zero, a pluma é
// um elemento que existe, anima, e não pinta nada.
const path=require('path');const fs=require('fs');const pw=require('playwright-core');
const EXE=path.join(process.env.USERPROFILE,'AppData/Local/ms-playwright/chromium-1232/chrome-win64/chrome.exe');
const OUT=path.join(__dirname,'base-shots');
if(!fs.existsSync(OUT))fs.mkdirSync(OUT);
function png(buf){ // decodifica PNG cru? não: usa canvas do próprio browser. aqui só guarda.
  return buf;
}
(async()=>{
  const browser=await pw.chromium.launch({executablePath:EXE});
  const context=await browser.newContext({viewport:{width:1320,height:880}});
  await context.addInitScript(()=>{localStorage.setItem('vox_mic_granted','1');localStorage.setItem('vox_onboarded','1');localStorage.setItem('vox_intro_seen','1')});
  const page=await context.newPage();
  await page.goto('http://localhost:8843/index.html');
  await page.waitForTimeout(500);
  await page.evaluate(()=>{
    folders.length=0;
    folders.push({id:'f_a',name:'Pasta Teste',color:'#10b981',parentId:null});
    saveFolders();renderFolders();selectFolder('f_a');
  });
  await page.waitForTimeout(300);

  for(const tema of ['light','dark']){
    await page.evaluate(t=>{document.documentElement.setAttribute('data-theme',t);_folderAtualizaPlaqueta(true)},tema);
    await page.waitForTimeout(250);
    const box=await page.evaluate(()=>{
      const el=document.querySelector('.folder-item[data-fid="f_a"] .folder-dot-btn');
      const r=el.getBoundingClientRect();return{x:r.left+r.width/2,y:r.top+r.height/2};
    });
    await page.mouse.click(box.x,box.y);
    // congela: estica a transição pra 20s e mata a limpeza dos 320ms
    const info=await page.evaluate(()=>{
      const pl=document.getElementById('folderPlaqueta');
      clearTimeout(pl._folderT);
      const v=pl.querySelector('.folder-pl-varre'),p=pl.querySelector('.folder-pl-pluma');
      if(!v||!p)return{erro:'sem varredura'};
      v.style.transitionDuration='20s';p.style.transitionDuration='20s';
      return{
        plumaBg:getComputedStyle(p).backgroundImage,
        varreBg:getComputedStyle(v).backgroundImage,
        plumaW:p.getBoundingClientRect().width
      };
    });
    await page.waitForTimeout(2600); // ~13% do trajeto de 20s = meio da linha
    const rect=await page.evaluate(()=>{
      const r=document.getElementById('folderPlaqueta').getBoundingClientRect();
      return{x:Math.round(r.left),y:Math.round(r.top),width:Math.round(r.width),height:Math.round(r.height)};
    });
    const com=await page.screenshot({clip:rect});
    await page.evaluate(()=>{document.querySelector('.folder-pl-pluma').style.visibility='hidden'});
    await page.waitForTimeout(120);
    const sem=await page.screenshot({clip:rect});
    fs.writeFileSync(path.join(OUT,`pluma_com_${tema}.png`),com);
    fs.writeFileSync(path.join(OUT,`pluma_sem_${tema}.png`),sem);
    // diff via canvas dentro do próprio browser
    const diff=await page.evaluate(async([a,b,w,h])=>{
      async function bmp(dataUrl){const im=new Image();im.src=dataUrl;await im.decode();
        const c=document.createElement('canvas');c.width=w;c.height=h;
        c.getContext('2d').drawImage(im,0,0);return c.getContext('2d').getImageData(0,0,w,h).data}
      const A=await bmp(a),B=await bmp(b);
      let dif=0,maxd=0;
      for(let i=0;i<A.length;i+=4){
        const d=Math.max(Math.abs(A[i]-B[i]),Math.abs(A[i+1]-B[i+1]),Math.abs(A[i+2]-B[i+2]));
        if(d>1)dif++; if(d>maxd)maxd=d;
      }
      return{pixelsDiferentes:dif,totalPixels:A.length/4,maiorDeltaCanal:maxd};
    },['data:image/png;base64,'+com.toString('base64'),'data:image/png;base64,'+sem.toString('base64'),rect.width,rect.height]);
    console.log(tema.toUpperCase(),JSON.stringify({...info,...diff}));
    await page.evaluate(()=>{const pl=document.getElementById('folderPlaqueta');
      pl.querySelectorAll('.folder-pl-varre,.folder-pl-pluma').forEach(e=>e.remove());_folderAtualizaPlaqueta(true)});
    await page.waitForTimeout(200);
  }
  await browser.close();
})().catch(e=>{console.error('FALHOU:',e);process.exit(1)});
