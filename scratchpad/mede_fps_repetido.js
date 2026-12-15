// O "pior quadro" varia bastante de rodada pra rodada (o primeiro quadro paga
// a criação dos nós). Uma medição só não serve pra comparar as três: mede 12
// vezes cada e reporta a mediana.
const path=require('path'),pw=require('playwright-core');
const CH=path.join(process.env.USERPROFILE,'AppData/Local/ms-playwright/chromium-1232/chrome-win64/chrome.exe');
const ARQS=[['proposta_brilho_1_vidro.html','1 · vidro'],
            ['proposta_brilho_2_onda.html','2 · onda'],
            ['proposta_brilho_3_faisca.html','3 · faísca']];
const N=12;
(async()=>{
  const b=await pw.chromium.launch({executablePath:CH});
  for(const [arq,nome] of ARQS){
    const ctx=await b.newContext({viewport:{width:1280,height:840}});
    const page=await ctx.newPage();
    await page.goto('http://localhost:8843/scratchpad/'+arq);
    await page.waitForTimeout(700);
    const piores=[],medianas=[];
    for(let k=0;k<N;k++){
      const r=await page.evaluate(async()=>await new Promise(res=>{
        const t=[];const ini=performance.now();
        function passo(now){t.push(now);if(now-ini<420)requestAnimationFrame(passo);else{
          const d=[];for(let i=1;i<t.length;i++)d.push(t[i]-t[i-1]);d.sort((a,b)=>a-b);
          res({pior:d[d.length-1],mediana:d[Math.floor(d.length/2)]});
        }}
        window.__vox.trocar();requestAnimationFrame(passo);
      }));
      piores.push(r.pior);medianas.push(r.mediana);
      await page.waitForTimeout(600);
    }
    piores.sort((a,b)=>a-b);medianas.sort((a,b)=>a-b);
    const md=a=>+a[Math.floor(a.length/2)].toFixed(1);
    console.log(nome.padEnd(12),
      'pior quadro (mediana de '+N+' rodadas):',md(piores)+' ms',
      '| pior de todos:',piores[piores.length-1].toFixed(1)+' ms',
      '| quadro típico:',md(medianas)+' ms');
    await ctx.close();
  }
  await b.close();
})().catch(e=>{console.error('FALHOU:',e);process.exit(1)});
