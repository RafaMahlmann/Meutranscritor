const path=require('path');const pw=require('playwright-core');
const motor=process.argv[2]||'chromium';
const EXE={chromium:path.join(process.env.USERPROFILE,'AppData/Local/ms-playwright/chromium-1232/chrome-win64/chrome.exe'),
webkit:path.join(process.env.USERPROFILE,'AppData/Local/ms-playwright/webkit-2336/Playwright.exe')};
(async()=>{
  const browser=await pw[motor].launch({executablePath:EXE[motor]});
  const erros=[];
  const context=await browser.newContext({viewport:{width:1320,height:880}});
  await context.addInitScript(()=>{localStorage.setItem('vox_mic_granted','1');localStorage.setItem('vox_onboarded','1');localStorage.setItem('vox_intro_seen','1')});
  const page=await context.newPage();
  page.on('pageerror',e=>erros.push('pageerror: '+e.message));
  page.on('console',m=>{const t=m.text();if(m.type()==='error'&&!t.includes('ServiceWorker')&&!t.includes('fetching'))erros.push(t)});
  await page.goto('http://localhost:8843/index.html');
  await page.waitForTimeout(400);
  const alvo=await page.evaluate(()=>{
    folders.length=0;
    folders.push({id:'f_a',name:'Alfa',color:'#3b82f6',parentId:null});
    folders.push({id:'f_b',name:'Beta',color:'#10b981',parentId:null});
    saveFolders();
    for(let i=1;i<=3;i++)addCard('Nota '+i,null,0,'text','',true,null,null,[],'N'+i,'livre',false,'f_a');
    renderFolders();abrirOrbital();
    return null;
  });
  await page.waitForTimeout(600);
  // entra em Alfa e abre uma nota flutuante
  await page.evaluate(()=>_orbIrPara('f_a'));
  await page.waitForTimeout(700);
  const info=await page.evaluate(()=>{
    const c=document.querySelector('#cardsList .card[data-folder="f_a"]');
    _flAbrirCard(c.id,null);
    return {id:c.id,pastaAntes:c.dataset.folder};
  });
  await page.waitForTimeout(700);
  // pega o cabecalho da janela e arrasta ate a bolha "Alfa"? nao: ate a bolha da RAIZ (subir)
  // melhor: volta pra raiz onde Beta e satelite
  await page.evaluate(()=>_orbIrPara(null));
  await page.waitForTimeout(800);
  const pts=await page.evaluate((id)=>{
    const win=document.getElementById('floatwin-'+id);
    // o arrasto da janela comeca pelo handle do card, nao pelo topo da moldura
    const h=win.querySelector('.drag-handle');
    const wr=h?h.getBoundingClientRect():win.getBoundingClientRect();
    const beta=[...document.querySelectorAll('.orb-no-sat')].find(n=>n.dataset.orbId==='f_b');
    if(!beta)return null;
    const br=beta.getBoundingClientRect();
    return {temHandle:!!h,de:{x:wr.left+wr.width/2,y:wr.top+wr.height/2},para:{x:br.left+br.width/2,y:br.top+br.height/2}};
  },info.id);
  if(!pts){console.log('nao achei a bolha Beta');process.exit(1)}
  console.log('arrastando de',JSON.stringify(pts.de),'ate a bolha Beta em',JSON.stringify(pts.para));
  await page.mouse.move(pts.de.x,pts.de.y);
  await page.mouse.down();
  for(let i=1;i<=12;i++){
    await page.mouse.move(pts.de.x+(pts.para.x-pts.de.x)*i/12, pts.de.y+(pts.para.y-pts.de.y)*i/12);
    await page.waitForTimeout(30);
  }
  await page.mouse.up();
  await page.waitForTimeout(900);
  const dep=await page.evaluate((id)=>{
    const c=document.getElementById(id);
    return {pastaDepois:c?c.dataset.folder:'(card sumiu)',janelasAbertas:document.querySelectorAll('.float-window').length};
  },info.id);
  console.log('pasta antes:',info.pastaAntes,'-> depois:',dep.pastaDepois, dep.pastaDepois==='f_b'?'MOVEU CERTO':'NAO MOVEU');
  console.log('janelas abertas depois do drop:',dep.janelasAbertas);
  console.log('ERROS:',erros.length?erros:'nenhum');
  await browser.close();
})().catch(e=>{console.error('FALHOU:',e);process.exit(1)});
