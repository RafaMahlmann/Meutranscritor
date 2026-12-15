const { chromium } = require('playwright-core');
const CHROME='C:/Users/xrafa/AppData/Local/ms-playwright/chromium-1232/chrome-win64/chrome.exe';
(async()=>{
 const b=await chromium.launch({executablePath:CHROME});
 for(const arq of ['proposta_3_espiada_ancorada.html','proposta_3b_espiada_em_mural.html']){
  const ctx=await b.newContext({viewport:{width:1320,height:880}});
  const p=await ctx.newPage();
  await p.goto('http://127.0.0.1:8843/scratchpad/'+arq); await p.waitForTimeout(500);
  await p.evaluate(()=>irPara('f3')); await p.waitForTimeout(700);
  await p.evaluate(()=>document.querySelector('.orb-foco').click()); await p.waitForTimeout(800);
  const r=await p.evaluate(()=>{
    const pop=document.querySelector('.pop.on'), s=pop.querySelector('.seta');
    const pr=pop.getBoundingClientRect(), sr=s.getBoundingClientRect();
    return {overflow_do_cartao:getComputedStyle(pop).overflow,
      seta_css_left:s.style.left, seta_css_top:s.style.top,
      seta_largura_pintada:Math.round(sr.width), seta_altura_pintada:Math.round(sr.height),
      seta_dentro_do_cartao: sr.left>=pr.left && sr.right<=pr.right && sr.top>=pr.top && sr.bottom<=pr.bottom};
  });
  console.log(arq, JSON.stringify(r));
  await ctx.close();
 }
 await b.close();
})();
