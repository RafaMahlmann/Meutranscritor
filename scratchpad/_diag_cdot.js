const path=require('path'),pw=require('playwright-core');
(async()=>{
 const b=await pw.chromium.launch({executablePath:path.join(process.env.USERPROFILE,'AppData/Local/ms-playwright/chromium-1232/chrome-win64/chrome.exe')});
 const c=await b.newContext({viewport:{width:390,height:844},hasTouch:true,isMobile:true});
 await c.addInitScript(()=>{localStorage.setItem('vox_onboarded','1');localStorage.setItem('vox_intro_seen','1');localStorage.setItem('vox_mic_granted','1');});
 const p=await c.newPage();
 await p.goto('http://localhost:8010/index.html',{waitUntil:'domcontentloaded'});
 await p.waitForTimeout(1600);
 const id=await p.evaluate(()=>{const i=addCard('nota pra medir o toque',null,0,'texto','',true,null,null,[],'','livre',false,'');saveHistory();return i});
 await p.waitForTimeout(400);
 // pega o centro do DESENHO da bolinha e toca ali, como um dedo faria
 const alvo=await p.evaluate(id=>{const r=document.getElementById(id).querySelector('.cdot-btn').getBoundingClientRect();
   return {x:r.left+r.width/2,y:r.top+r.height/2}},id);
 const filme=[];
 const tira=async(quando)=>{const m=await p.evaluate(id=>{const card=document.getElementById(id);
   if(!card)return{sumiu:true};
   const d=card.querySelector('.cdot-btn'),x=card.querySelector('.ch-del-btn');
   const rd=d.getBoundingClientRect();
   return {bolinhaX:Math.round(rd.left),escala:getComputedStyle(d).transform,
     cor:card.dataset.tc===undefined?'sem':card.dataset.tc,
     excluirX:x?Math.round(x.getBoundingClientRect().left):null}},id);
   filme.push(quando+': '+JSON.stringify(m))};
 await tira('antes');
 await p.touchscreen.tap(alvo.x,alvo.y);
 await p.waitForTimeout(80); await tira('80ms apos o toque');
 await p.waitForTimeout(400); await tira('480ms');
 await p.waitForTimeout(600); await tira('1080ms');
 // agora dois toques rapidos, como quem quer ciclar a cor depressa
 await p.touchscreen.tap(alvo.x,alvo.y); await p.waitForTimeout(90);
 await p.touchscreen.tap(alvo.x,alvo.y); await p.waitForTimeout(700);
 await tira('apos dois toques rapidos');
 const fim=await p.evaluate(id=>({cardAindaExiste:!!document.getElementById(id),
   toast:(document.querySelector('.toast-wrap')||{}).textContent||null}),id);
 console.log(filme.join('\n'));
 console.log('FIM:',JSON.stringify(fim));
 await b.close();
})().catch(e=>{console.error(e);process.exit(1)});
