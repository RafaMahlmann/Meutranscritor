// Roda cada proposta, congela o efeito no PICO e fotografa — nos 2 temas,
// em tela larga e em 360px. Mede fps em velocidade real, mede o CONTRASTE que
// o brilho realmente cria (varredura de luminância na linha da pasta) e
// confere o console.
const path=require('path'),fs=require('fs'),pw=require('playwright-core');
const CH=path.join(process.env.USERPROFILE,'AppData/Local/ms-playwright/chromium-1232/chrome-win64/chrome.exe');
const WK=path.join(process.env.USERPROFILE,'AppData/Local/ms-playwright/webkit-2336/Playwright.exe');
const OUT=path.join(__dirname,'brilho-shots');
if(!fs.existsSync(OUT))fs.mkdirSync(OUT);
const ARQ=process.argv[2], TAG=process.argv[3], MOTOR=process.argv[4]||'chromium';

// varre o tempo todo da animação e devolve o quadro de MAIOR contraste local —
// "o pico" de verdade, não um instante escolhido no chute.
async function picoReal(page){
  let melhor={amplitudeLocal40px:-1},melhorF=0;
  for(let f=0.06;f<=0.94;f+=0.08){
    await page.evaluate(x=>window.__vox.pico(x),f);
    await page.waitForTimeout(120);
    const r=await perfil(page);
    if(r.amplitudeLocal40px>melhor.amplitudeLocal40px){melhor=r;melhorF=+f.toFixed(2)}
  }
  return{...melhor,em:melhorF};
}
async function perfil(page,tema,fatia){
  // fotografa só a plaqueta da proposta e devolve o perfil de luminância
  const rect=await page.evaluate(()=>{
    const r=window.__vox.plaqNovo().getBoundingClientRect();
    return{x:Math.round(r.left),y:Math.round(r.top),width:Math.round(r.width),height:Math.round(r.height)};
  });
  const buf=await page.screenshot({clip:rect});
  return await page.evaluate(async([url,w,h])=>{
    const im=new Image();im.src=url;await im.decode();
    const c=document.createElement('canvas');c.width=w;c.height=h;
    const g=c.getContext('2d');g.drawImage(im,0,0);
    const d=g.getImageData(0,0,w,h).data;
    const y=Math.floor(h/2);let min=999,max=-1,perfil=[];
    for(let x=0;x<w;x++){
      const i=(y*w+x)*4;
      const lum=.2126*d[i]+.7152*d[i+1]+.0722*d[i+2];
      perfil.push(Math.round(lum));if(lum<min)min=lum;if(lum>max)max=lum;
    }
    // amplitude local: maior diferença dentro de uma janela de 40px
    let amp=0;
    for(let x=0;x+40<w;x++){const j=perfil.slice(x,x+40);amp=Math.max(amp,Math.max(...j)-Math.min(...j))}
    return{minLum:Math.round(min),maxLum:Math.round(max),amplitudeLocal40px:Math.round(amp)};
  },['data:image/png;base64,'+buf.toString('base64'),rect.width,rect.height]);
}

(async()=>{
  const browser=await (MOTOR==='webkit'?pw.webkit:pw.chromium).launch({executablePath:MOTOR==='webkit'?WK:CH});
  const ctx=await browser.newContext({viewport:{width:1280,height:840},deviceScaleFactor:2});
  const page=await ctx.newPage();
  const erros=[];
  page.on('pageerror',e=>erros.push('PAGEERROR '+e.message));
  page.on('console',m=>{if(m.type()==='error'&&!/favicon/.test(m.text()))erros.push(m.text())});
  await page.goto('http://localhost:8843/scratchpad/'+ARQ);
  await page.waitForTimeout(600);

  const fps=await page.evaluate(async()=>await new Promise(res=>{
    const t=[];const ini=performance.now();
    function passo(now){t.push(now);if(now-ini<440)requestAnimationFrame(passo);else{
      const d=[];for(let i=1;i<t.length;i++)d.push(t[i]-t[i-1]);d.sort((a,b)=>a-b);
      res({quadros:t.length,medianaMs:+d[Math.floor(d.length/2)].toFixed(1),piorMs:+d[d.length-1].toFixed(1)});
    }}
    window.__vox.trocar();requestAnimationFrame(passo);
  }));
  console.log(TAG+' '+MOTOR+' fps:',JSON.stringify(fps));
  await page.waitForTimeout(700);

  const contraste={};
  for(const tema of ['claro','escuro']){
    await page.click(tema==='escuro'?'#bEscuro':'#bClaro');
    await page.waitForTimeout(300);
    // contraste em repouso (sem efeito) pra servir de base
    await page.click('#bNormal');await page.waitForTimeout(450);
    contraste[tema+'_repouso']=await perfil(page,tema);
    contraste[tema+'_PICO']=await picoReal(page);
    for(const f of [contraste[tema+'_PICO'].em,0.5,0.75]){
      await page.evaluate(x=>window.__vox.pico(x),f);
      await page.waitForTimeout(230);
      if(f===0.5)contraste[tema+'_pico']=await perfil(page,tema);
      const clip=await page.evaluate(()=>{
        const a=document.querySelector('.dupla').getBoundingClientRect();
        return{x:Math.round(a.left)-10,y:Math.round(a.top)-10,width:Math.round(a.width)+20,height:Math.round(a.height)+20};
      });
      await page.screenshot({path:path.join(OUT,`${TAG}_${MOTOR}_${tema}_t${Math.round(f*100)}.png`),clip});
    }
    await page.click('#bNormal');await page.waitForTimeout(400);
    await page.screenshot({path:path.join(OUT,`${TAG}_${MOTOR}_${tema}_pagina.png`)});
  }
  console.log(TAG+' '+MOTOR+' contraste:',JSON.stringify(contraste));

  // percorre as 8 cores no pico, no tema claro (é onde o brilho sofre)
  await page.click('#bClaro');await page.waitForTimeout(250);
  const porCor=[];
  for(let k=0;k<8;k++){
    await page.evaluate(()=>window.__vox.trocar());
    await page.waitForTimeout(500);
    porCor.push((await picoReal(page)).amplitudeLocal40px);
  }
  console.log(TAG+' '+MOTOR+' amplitude no pico por cor (claro):',JSON.stringify(porCor));

  await ctx.close();
  const ctx2=await browser.newContext({viewport:{width:360,height:780},deviceScaleFactor:2});
  const p2=await ctx2.newPage();
  p2.on('pageerror',e=>erros.push('360 PAGEERROR '+e.message));
  await p2.goto('http://localhost:8843/scratchpad/'+ARQ);
  await p2.waitForTimeout(600);
  await p2.evaluate(()=>window.__vox.pico(0.5));
  await p2.waitForTimeout(250);
  await p2.screenshot({path:path.join(OUT,`${TAG}_${MOTOR}_360.png`)});
  console.log(TAG+' '+MOTOR+' erros:',erros.length?JSON.stringify(erros.slice(0,6)):'nenhum');
  await browser.close();
})().catch(e=>{console.error('FALHOU:',e);process.exit(1)});
