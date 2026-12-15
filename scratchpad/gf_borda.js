// A borda tem que acompanhar a cor a cada clique, sem re-render
const path=require('path');const pw=require('playwright-core');
const exe=path.join(process.env.USERPROFILE,'AppData/Local/ms-playwright/chromium-1232/chrome-win64/chrome.exe');
(async()=>{const b=await pw.chromium.launch({executablePath:exe});
const c=await b.newContext({viewport:{width:1280,height:860},deviceScaleFactor:2});
await c.addInitScript(()=>{localStorage.setItem('vox_mic_granted','1');localStorage.setItem('vox_onboarded','1');localStorage.setItem('vox_intro_seen','1')});
const p=await c.newPage();const er=[];p.on('pageerror',e=>er.push(''+e));p.on('console',m=>{if(m.type()==='error')er.push(m.text())});
await p.goto('http://localhost:8010/index.html');await p.waitForTimeout(800);
await p.evaluate(()=>{folders.length=0;
 folders.push({id:'f0',name:'Aberta',color:'#10b981',parentId:null});
 folders.push({id:'f1',name:'Fechada',color:'#10b981',parentId:null,contorno:true});
 saveFolders();renderFolders();selectFolder('f0')});
await p.waitForTimeout(400);
const clica=fid=>p.evaluate(f=>{const b=document.querySelector(`.folder-item[data-fid="${f}"] .folder-dot-btn`);
 const r=b.getBoundingClientRect();const o={bubbles:true,clientX:r.left+r.width/2,clientY:r.top+r.height/2,button:0,pointerId:1,pointerType:'mouse'};
 b.dispatchEvent(new PointerEvent('pointerdown',o));b.dispatchEvent(new PointerEvent('pointerup',o))},fid);
console.log('passo | cor | --fca | borda computada | bg da linha');
for(let k=0;k<6;k++){
  await clica('f1');await p.waitForTimeout(800);
  const s=await p.evaluate(()=>{const e=document.querySelector('.folder-item[data-fid="f1"]');const cs=getComputedStyle(e);
   const f=folders.find(x=>x.id==='f1');
   return [f.color+(f.contorno?'+contorno':''), cs.getPropertyValue('--fca').trim()||'—', cs.borderTopColor, (e.style.background||'—').slice(0,44)]});
  console.log(k, s.join(' | '));
}
// varredura mantem o nome legivel? mede a ordem de pintura
await clica('f1');await p.waitForTimeout(150);
const z=await p.evaluate(()=>{const e=document.querySelector('.folder-item[data-fid="f1"]');
 const n=e.querySelector('.folder-name'),cam=e.querySelector('.folder-fx-cam');
 return{nomeZ:getComputedStyle(n).zIndex,nomePos:getComputedStyle(n).position,camZ:cam?getComputedStyle(cam).zIndex:'sem cam'}});
console.log('\nordem de pintura durante a varredura:',JSON.stringify(z));
await p.waitForTimeout(900);
console.log('ERROS:',er.length?er:'nenhum');
await b.close()})();
