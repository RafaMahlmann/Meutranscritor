// Confere o índice: as miniaturas carregaram mesmo (data URI), os links das 3
// propostas abrem, e nada quebrou no console. Também fotografa em tela larga,
// nos 2 temas, e em 360px.
const path=require('path'),pw=require('playwright-core');
const CH=path.join(process.env.USERPROFILE,'AppData/Local/ms-playwright/chromium-1232/chrome-win64/chrome.exe');
const OUT=path.join(__dirname,'brilho-shots');
(async()=>{
  const b=await pw.chromium.launch({executablePath:CH});
  const ctx=await b.newContext({viewport:{width:1280,height:900},deviceScaleFactor:2});
  const page=await ctx.newPage();
  const err=[];page.on('pageerror',e=>err.push(e.message));
  page.on('console',m=>{if(m.type()==='error'&&!/favicon/.test(m.text()))err.push(m.text())});
  await page.goto('http://localhost:8843/scratchpad/PROPOSTAS_BRILHO_PASTA.html');
  await page.waitForTimeout(900);
  const imgs=await page.evaluate(()=>[...document.images].map(i=>({
    ok:i.complete&&i.naturalWidth>0,w:i.naturalWidth,h:i.naturalHeight,
    fonte:i.src.slice(0,22)})));
  console.log('imagens:',JSON.stringify(imgs));
  const links=await page.evaluate(()=>[...document.querySelectorAll('.cartao')].map(a=>a.getAttribute('href')));
  console.log('links:',JSON.stringify(links));
  for(const l of links){
    const r=await page.request.get('http://localhost:8843/scratchpad/'+l);
    console.log('  '+l+' →',r.status());
  }
  for(const tema of ['claro','escuro']){
    await page.click(tema==='escuro'?'#bEscuro':'#bClaro');await page.waitForTimeout(300);
    await page.screenshot({path:path.join(OUT,`indice_${tema}.png`),fullPage:false});
    await page.evaluate(()=>window.scrollTo(0,1400));await page.waitForTimeout(300);
    await page.screenshot({path:path.join(OUT,`indice_${tema}_meio.png`)});
    await page.evaluate(()=>window.scrollTo(0,0));
  }
  await ctx.close();
  const c2=await b.newContext({viewport:{width:360,height:780},deviceScaleFactor:2});
  const p2=await c2.newPage();
  p2.on('pageerror',e=>err.push('360 '+e.message));
  await p2.goto('http://localhost:8843/scratchpad/PROPOSTAS_BRILHO_PASTA.html');
  await p2.waitForTimeout(700);
  await p2.evaluate(()=>window.scrollTo(0,1050));await p2.waitForTimeout(250);
  await p2.screenshot({path:path.join(OUT,'indice_360.png')});
  const larg=await p2.evaluate(()=>({doc:document.documentElement.scrollWidth,jan:window.innerWidth}));
  console.log('360px — largura do documento:',JSON.stringify(larg),larg.doc>larg.jan?'⚠ barra lateral':'ok');
  console.log('erros:',err.length?JSON.stringify(err):'nenhum');
  await b.close();
})().catch(e=>{console.error('FALHOU:',e);process.exit(1)});
