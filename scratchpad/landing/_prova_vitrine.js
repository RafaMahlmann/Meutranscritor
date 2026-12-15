/* Prova da vitrine: mede, clica e printa em tela larga e em 360px. */
const {chromium}=require('playwright-core');
const path=require('path');
const OUT=path.join(__dirname,'prova');
const URL='http://localhost:8010/scratchpad/landing/index.html';
const EXE=path.join(process.env.LOCALAPPDATA,'ms-playwright','chromium-1232','chrome-win64','chrome.exe');

const MEDE=`(()=>{
  const q=s=>document.querySelector(s);
  const tabs=[...document.querySelectorAll('.vox-shot-tab')];
  const pill=q('.vox-shot-pill');
  const pb=pill.getBoundingClientRect();
  const aba=tabs.find(t=>t.getAttribute('aria-selected')==='true');
  const ab=aba.getBoundingClientRect();
  const shots=[...document.querySelectorAll('.vox-shot')];
  const ativo=shots.find(s=>s.classList.contains('is-active'));
  return {
    vw:innerWidth,
    pilulaVsAba:{dx:+(pb.left-ab.left).toFixed(2),dy:+(pb.top-ab.top).toFixed(2),dw:+(pb.width-ab.width).toFixed(2),dh:+(pb.height-ab.height).toFixed(2)},
    ativoIdx:shots.indexOf(ativo),
    ativoCarregou:ativo.complete&&ativo.naturalWidth>0,
    comSrc:shots.filter(s=>s.getAttribute('src')).length,
    legenda:q('.vox-shot-caption').textContent.trim(),
    chip:[+ab.width.toFixed(1),+ab.height.toFixed(1)],
    linhas:getComputedStyle(q('.vox-shot-tabs')).gridTemplateColumns.split(' ').length,
    stage:[+q('.vox-stage').getBoundingClientRect().width.toFixed(1),+q('.vox-stage').getBoundingClientRect().height.toFixed(1)],
    docScrollW:document.documentElement.scrollWidth,
    vitrineDireita:+q('.vox-vitrine').getBoundingClientRect().right.toFixed(1)
  };
})()`;

(async()=>{
  const b=await chromium.launch({executablePath:require('fs').existsSync(EXE)?EXE:undefined});
  const erros=[];
  for(const cena of [{n:'largo',w:1440,h:920},{n:'360',w:360,h:760}]){
    const ctx=await b.newContext({viewport:{width:cena.w,height:cena.h},deviceScaleFactor:2});
    const p=await ctx.newPage();
    let bytesShots=0,nShots=0,antesLoad=0;
    p.on('response',async r=>{
      if(r.url().indexOf('/shots/')<0)return;
      nShots++;
      try{bytesShots+=(await r.body()).length}catch(e){}
    });
    p.on('console',m=>{if(m.type()==='error')erros.push(cena.n+': '+m.text())});
    p.on('pageerror',e=>erros.push(cena.n+' PAGEERROR: '+e.message));
    await p.goto(URL,{waitUntil:'load'});
    antesLoad=nShots;
    await p.waitForTimeout(2600);
    console.log('\n== '+cena.n+' · repouso ==');
    console.log(JSON.stringify(await p.evaluate(MEDE)));
    console.log('capturas baixadas ate o load:',antesLoad,'· total:',nShots,'·',Math.round(bytesShots/1024)+' KB');
    await p.screenshot({path:path.join(OUT,cena.n+'-1-repouso.png')});

    await p.click('#voxShotTab4');await p.waitForTimeout(650);
    console.log('== '+cena.n+' · Calendar ==');
    console.log(JSON.stringify(await p.evaluate(MEDE)));
    await p.screenshot({path:path.join(OUT,cena.n+'-2-calendar.png')});

    await p.click('#voxShotTab7');await p.waitForTimeout(650);
    console.log('== '+cena.n+' · Consultation ==');
    console.log(JSON.stringify(await p.evaluate(MEDE)));
    await p.screenshot({path:path.join(OUT,cena.n+'-3-consult.png')});

    await p.click('#voxShotTab2');await p.waitForTimeout(120);
    await p.screenshot({path:path.join(OUT,cena.n+'-4-meio-da-troca.png')});
    await ctx.close();
  }
  console.log('\nerros de console:',erros.length?erros:'nenhum');
  await b.close();
})().catch(e=>{console.error(e.stack);process.exit(1)});
