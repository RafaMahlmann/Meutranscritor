/* Captura a tela de boas-vindas DE VERDADE do app (primeiro uso, histórico
   vazio → addCard injeta o card "👋 Welcome to VOX" sozinho) em modo CLARO
   (tema padrão do app) + inglês. Usada pra trocar a captura antiga e externa
   (flordeplasma.com.br) na seção "Produto" da landing. Não altera o app —
   só direciona. Mesmo padrão de _capturar_vitrine.js, sem os dados de demo
   (aqui o objetivo é o card de boas-vindas sozinho, não uma lista cheia). */
const {chromium}=require('playwright-core');
const path=require('path');
const OUT=path.join(__dirname,'shots');
const URL_APP='http://localhost:8010/index.html';

(async()=>{
  const EXE=path.join(process.env.LOCALAPPDATA,'ms-playwright','chromium-1232','chrome-win64','chrome.exe');
  const b=await chromium.launch({executablePath:require('fs').existsSync(EXE)?EXE:undefined});
  const ctx=await b.newContext({viewport:{width:1440,height:900},deviceScaleFactor:1.5,locale:'en-US'});
  const p=await ctx.newPage();
  p.on('console',m=>{if(m.type()==='error')console.log('  [console]',m.text().slice(0,160))});
  await p.goto(URL_APP,{waitUntil:'load'});
  await p.evaluate(()=>{
    localStorage.clear();
    localStorage.setItem('vox_lang','en');
    localStorage.setItem('vox_theme','light');
    localStorage.setItem('vox_onboarded','1');
    localStorage.setItem('vox_intro_seen','1');
    localStorage.setItem('vox_mic_granted','1');
    localStorage.setItem('vox_convite_dispensado','1');
    localStorage.setItem('vox_lembrete_backup_off','1');
    localStorage.setItem('vox_persist_solicitado','1');
    localStorage.setItem('vox_view','list');
    // vox_welcomed de propósito NÃO setado: é o que faz o app injetar
    // sozinho o card de boas-vindas no primeiro carregamento com histórico vazio.
  });
  await p.goto(URL_APP,{waitUntil:'load'});
  await p.waitForTimeout(1800);

  const conf=await p.evaluate(()=>({
    tema:document.documentElement.getAttribute('data-theme'),
    lang:typeof currentLang!=='undefined'?currentLang:'?',
    temCard:!!document.querySelector('#cardsList .card:not(.proc-card)')
  }));
  console.log('tema/lang/card:',JSON.stringify(conf));
  if(conf.tema==='dark'||conf.lang!=='en'||!conf.temCard){console.error('ABORTA: estado errado');process.exit(1)}

  await p.evaluate(()=>window.scrollTo(0,0));
  await p.waitForTimeout(400);
  await p.screenshot({path:path.join(OUT,'09-welcome-light.png')});
  await p.screenshot({path:path.join(OUT,'09-welcome-light.jpg'),type:'jpeg',quality:88});
  console.log('gerado 09-welcome-light');
  await b.close();
})().catch(e=>{console.error(e.stack);process.exit(1)});
