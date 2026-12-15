const { chromium } = require('playwright-core');
const CHROME='C:/Users/xrafa/AppData/Local/ms-playwright/chromium-1232/chrome-win64/chrome.exe';
const EXTRAS=require('fs').readFileSync(__dirname+'/escaneabilidade.js','utf8').match(/const EXTRAS = `([\s\S]*?)`;/)[1];
(async()=>{
 const b=await chromium.launch({executablePath:CHROME});
 const ctx=await b.newContext({viewport:{width:1320,height:880},deviceScaleFactor:3});
 const p=await ctx.newPage();
 await p.goto('http://127.0.0.1:8843/scratchpad/proposta_3b_espiada_em_mural.html'); await p.waitForTimeout(500);
 await p.evaluate(EXTRAS);
 await p.evaluate(()=>irPara('f3')); await p.waitForTimeout(700);
 await p.evaluate(()=>document.querySelector('.orb-foco').click()); await p.waitForTimeout(800);
 const g=await p.evaluate(()=>{
   const l=document.getElementById('popFio'), r=l.getBoundingClientRect();
   const pop=document.querySelector('.pop.on').getBoundingClientRect();
   const foco=document.querySelector('.orb-foco').getBoundingClientRect();
   return {fio:{x:Math.round(r.x),y:Math.round(r.y),w:Math.round(r.width),h:Math.round(r.height)},
     opac:getComputedStyle(l).opacity, cor:getComputedStyle(l).stroke,
     vao_entre_bolha_e_cartao:Math.round(pop.left-foco.right)};
 });
 console.log(JSON.stringify(g));
 await p.screenshot({path:'C:/Users/xrafa/Programas/Meutranscritor/scratchpad/escan-shots/zoom_fio.png',
   clip:{x:g.fio.x-40,y:g.fio.y-40,width:170,height:90}});
 await b.close();
})();
