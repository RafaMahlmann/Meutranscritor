// Clique de verdade (mouse), não gancho de JS: 8 cliques calmos e depois 10
// cliques rápidos em cima uns dos outros. Confere se sobra nó de efeito
// pendurado, se a camada B fica presa acesa e se a cor final é a esperada.
const path=require('path'),pw=require('playwright-core');
const CH=path.join(process.env.USERPROFILE,'AppData/Local/ms-playwright/chromium-1232/chrome-win64/chrome.exe');
const WK=path.join(process.env.USERPROFILE,'AppData/Local/ms-playwright/webkit-2336/Playwright.exe');
const ARQ=process.argv[2],TAG=process.argv[3],MOTOR=process.argv[4]||'chromium';
(async()=>{
  const b=await (MOTOR==='webkit'?pw.webkit:pw.chromium).launch({executablePath:MOTOR==='webkit'?WK:CH});
  const ctx=await b.newContext({viewport:{width:1280,height:840}});
  const page=await ctx.newPage();
  const err=[];page.on('pageerror',e=>err.push(e.message));
  await page.goto('http://localhost:8843/scratchpad/'+ARQ);
  await page.waitForTimeout(600);
  const alvo='.pilha:nth-child(2) .linha.ativa .dotbtn';
  async function estado(){
    return await page.evaluate(()=>{
      const pl=window.__vox.plaqNovo();
      const cb=pl.querySelector('.camB');
      return{
        fxPendurados:pl.querySelectorAll('.fx').length,
        camB:getComputedStyle(cb).opacity,
        camAfundo:getComputedStyle(pl.querySelector('.camA')).backgroundImage.slice(0,60),
        wr:getComputedStyle(pl).getPropertyValue('--wr').trim()||'(n/a)',
        animsVivas:pl.getAnimations?pl.getAnimations({subtree:true}).filter(a=>a.playState==='running').length:'?'
      };
    });
  }
  // 8 cliques calmos
  for(let k=0;k<8;k++){await page.click(alvo);await page.waitForTimeout(600)}
  const calmo=await estado();
  // 10 cliques rápidos (60ms entre eles — mais curto que a animação)
  for(let k=0;k<10;k++){await page.click(alvo);await page.waitForTimeout(60)}
  await page.waitForTimeout(1200);
  const rapido=await estado();
  console.log(TAG+' '+MOTOR+' depois de 8 cliques calmos:',JSON.stringify(calmo));
  console.log(TAG+' '+MOTOR+' depois de 10 cliques rápidos:',JSON.stringify(rapido));
  const limpo=rapido.fxPendurados===0&&parseFloat(rapido.camB)===0;
  console.log(TAG+' '+MOTOR+' → '+(limpo?'LIMPO':'⚠ SOBROU LIXO')+'; erros: '+(err.length?JSON.stringify(err):'nenhum'));
  await b.close();
  if(!limpo)process.exit(1);
})().catch(e=>{console.error('FALHOU:',e);process.exit(1)});
