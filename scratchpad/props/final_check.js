const { chromium, webkit } = require('playwright-core');
const CHROME='C:/Users/xrafa/AppData/Local/ms-playwright/chromium-1232/chrome-win64/chrome.exe';
const WK='C:/Users/xrafa/AppData/Local/ms-playwright/webkit-2336/Playwright.exe';
const S='C:/Users/xrafa/Programas/Meutranscritor/scratchpad/escan-shots/';
const EXTRAS=require('fs').readFileSync(__dirname+'/escaneabilidade.js','utf8').match(/const EXTRAS = `([\s\S]*?)`;/)[1];
const URL='http://127.0.0.1:8843/scratchpad/proposta_3b_espiada_em_mural.html';

async function roda(nome, browser, opts){
  const ctx=await browser.newContext(opts);
  const p=await ctx.newPage();
  const erros=[];
  p.on('pageerror',e=>erros.push('pageerror: '+e));
  p.on('console',m=>{if(m.type()==='error')erros.push('console: '+m.text())});
  await p.goto(URL); await p.waitForTimeout(700);
  await p.evaluate(EXTRAS);
  await p.evaluate(()=>irPara('f3')); await p.waitForTimeout(800);
  await p.evaluate(()=>document.querySelector('.orb-foco').click()); await p.waitForTimeout(900);
  const m=await p.evaluate(()=>{
    const cont=document.querySelector('.pop.on .pop-pg.a');
    const its=[...cont.querySelectorAll('.it')], cr=cont.getBoundingClientRect();
    let inteiros=0; its.forEach(e=>{const r=e.getBoundingClientRect();if(r.top>=cr.top-1&&r.bottom<=cr.bottom+1)inteiros++});
    const cs=getComputedStyle(cont);
    return {colunas:cs.gridTemplateColumns, notas_visiveis:inteiros, de:its.length,
      fio_pintado: (()=>{const l=document.getElementById('popFio');return l?Math.round(l.getBoundingClientRect().width)+'px':'(sem fio)'})()};
  });
  await p.screenshot({path:S+'CHECK_'+nome+'.png'});
  // FLIP no meio do caminho
  await p.evaluate(()=>document.querySelectorAll('.pop .it')[2].click());
  await p.waitForTimeout(140);
  const flip=await p.evaluate(()=>{
    const its=[...document.querySelectorAll('.pop .it')];
    const movendo=its.filter(e=>{const t=getComputedStyle(e).transform;return t!=='none'&&t!=='matrix(1, 0, 0, 1, 0, 0)'});
    return {vizinhas_em_movimento:movendo.length, exemplo:movendo[0]?getComputedStyle(movendo[0]).transform:null};
  });
  await p.screenshot({path:S+'CHECK_'+nome+'_flip140ms.png'});
  await p.waitForTimeout(600);
  const depois=await p.evaluate(()=>{
    const cont=document.querySelector('.pop .pop-pg.a'), cr=cont.getBoundingClientRect();
    const its=[...cont.querySelectorAll('.it')];
    return {lista_opacidade:getComputedStyle(cont).opacity,
      ainda_legiveis:its.filter(e=>{const r=e.getBoundingClientRect();return r.bottom>cr.top&&r.top<cr.bottom&&r.height>4}).length,
      aberta_altura:Math.round(document.querySelector('.it.aberta').getBoundingClientRect().height)};
  });
  await ctx.close();
  return {nome, ...m, flip_aos_140ms:flip, depois, erros};
}
(async()=>{
  const c=await chromium.launch({executablePath:CHROME});
  const out=[];
  out.push(await roda('chromium_1320',c,{viewport:{width:1320,height:880}}));
  out.push(await roda('chromium_360',c,{viewport:{width:360,height:760}}));
  await c.close();
  const w=await webkit.launch({executablePath:WK});
  out.push(await roda('webkit_1320',w,{viewport:{width:1320,height:880}}));
  await w.close();
  console.log(JSON.stringify(out,null,1));
})();
