// Print bem de perto da linha da pasta, no instante congelado — pra conferir
// se a luz vaza pra fora da plaqueta (overflow) ou é só brilho na borda.
const path=require('path'),fs=require('fs'),pw=require('playwright-core');
const CH=path.join(process.env.USERPROFILE,'AppData/Local/ms-playwright/chromium-1232/chrome-win64/chrome.exe');
const OUT=path.join(__dirname,'brilho-shots');
const ARQ=process.argv[2],TAG=process.argv[3],F=parseFloat(process.argv[4]||'0.06');
(async()=>{
  const b=await pw.chromium.launch({executablePath:CH});
  const c=await b.newContext({viewport:{width:1280,height:840},deviceScaleFactor:4});
  const page=await c.newPage();
  await page.goto('http://localhost:8843/scratchpad/'+ARQ);
  await page.waitForTimeout(500);
  for(const tema of ['claro','escuro']){
    await page.click(tema==='escuro'?'#bEscuro':'#bClaro');await page.waitForTimeout(250);
    await page.evaluate(f=>window.__vox.pico(f),F);
    await page.waitForTimeout(250);
    const info=await page.evaluate(()=>{
      const pl=window.__vox.plaqNovo();
      const cs=getComputedStyle(pl);
      const r=pl.getBoundingClientRect();
      const fx=[...pl.querySelectorAll('.fx')].map(e=>{
        const b=e.getBoundingClientRect();
        return{cls:e.className,w:+b.width.toFixed(1),h:+b.height.toFixed(1),
               vazaTopo:+(r.top-b.top).toFixed(1),vazaBaixo:+(b.bottom-r.bottom).toFixed(1)};
      });
      return{overflow:cs.overflow,plaq:{w:+r.width.toFixed(1),h:+r.height.toFixed(1)},fx};
    });
    console.log(TAG,tema,JSON.stringify(info));
    const clip=await page.evaluate(()=>{
      const r=window.__vox.plaqNovo().getBoundingClientRect();
      return{x:Math.round(r.left)-9,y:Math.round(r.top)-9,width:Math.round(r.width)+18,height:Math.round(r.height)+18};
    });
    await page.screenshot({path:path.join(OUT,`zoom_${TAG}_${tema}.png`),clip});
  }
  await b.close();
})().catch(e=>{console.error('FALHOU:',e);process.exit(1)});
