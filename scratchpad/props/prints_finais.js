const { chromium } = require('playwright-core');
const CHROME='C:/Users/xrafa/AppData/Local/ms-playwright/chromium-1232/chrome-win64/chrome.exe';
const S='C:/Users/xrafa/Programas/Meutranscritor/scratchpad/escan-shots/';
const EXTRAS=require('fs').readFileSync(__dirname+'/escaneabilidade.js','utf8').match(/const EXTRAS = `([\s\S]*?)`;/)[1];
(async()=>{
 const b=await chromium.launch({executablePath:CHROME});
 // 1) iPhone 375 antes x depois
 for(const [tag,arq] of [['ANTES_p3','proposta_3_espiada_ancorada.html'],['DEPOIS_p3b','proposta_3b_espiada_em_mural.html']]){
  const ctx=await b.newContext({viewport:{width:1320,height:880}});const p=await ctx.newPage();
  await p.goto('http://127.0.0.1:8843/scratchpad/'+arq);await p.waitForTimeout(500);
  await p.evaluate(EXTRAS);
  await p.evaluate(()=>{setLarg('estreito');irPara('f3')});await p.waitForTimeout(1400);
  await p.evaluate(()=>document.querySelector('.orb-foco').click());await p.waitForTimeout(900);
  await p.screenshot({path:S+tag+'_iphone375.png',clip:{x:460,y:50,width:400,height:800}});
  await ctx.close();
 }
 // 2) pasta pequena (3 notas) — a pegada continua pequena
 let ctx=await b.newContext({viewport:{width:1320,height:880}});let p=await ctx.newPage();
 await p.goto('http://127.0.0.1:8843/scratchpad/proposta_3b_espiada_em_mural.html');await p.waitForTimeout(500);
 await p.evaluate(()=>irPara('f3'));await p.waitForTimeout(700);
 await p.evaluate(()=>document.querySelector('.orb-foco').click());await p.waitForTimeout(800);
 await p.screenshot({path:S+'DEPOIS_p3b_pasta_pequena.png'});
 // 3) stress de navegação: raiz -> f1 -> f3 -> f3a -> volta, com o cartão aberto
 const erros=[];p.on('pageerror',e=>erros.push(String(e)));p.on('console',m=>{if(m.type()==='error')erros.push(m.text())});
 for(const id of [null,'f1','f2','f3','f3a','f3b','f4',null]){
   await p.evaluate(i=>irPara(i),id);await p.waitForTimeout(420);
 }
 const fim=await p.evaluate(()=>{
   const pop=document.querySelector('.pop.on');const pal=document.getElementById('orbPalco').getBoundingClientRect();
   if(!pop)return {aberto:false};
   const r=pop.getBoundingClientRect();
   return {aberto:true,dentro_do_palco:r.left>=pal.left-1&&r.right<=pal.right+1&&r.top>=pal.top-1&&r.bottom<=pal.bottom+1,
     itens:document.querySelectorAll('.pop .it').length};
 });
 console.log('stress de navegação:',JSON.stringify(fim),'erros:',JSON.stringify(erros));
 await ctx.close();
 // 4) 360 px de largura de janela (regra do time), com o app em modo telefone
 ctx=await b.newContext({viewport:{width:360,height:760}});p=await ctx.newPage();
 await p.goto('http://127.0.0.1:8843/scratchpad/proposta_3b_espiada_em_mural.html');await p.waitForTimeout(500);
 await p.evaluate(EXTRAS);
 await p.evaluate(()=>{setLarg('estreito');irPara('f3')});await p.waitForTimeout(1400);
 await p.evaluate(()=>document.querySelector('.orb-foco').click());await p.waitForTimeout(900);
 await p.screenshot({path:S+'DEPOIS_p3b_janela360.png'});
 await ctx.close();
 await b.close();
})();
