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
  await page.evaluate(()=>{
    folders.length=0;
    folders.push({id:'f_a',name:'Alfa',color:'#3b82f6',parentId:null});
    folders.push({id:'f_a1',name:'Sub de Alfa',color:'#3b82f6',parentId:'f_a'});
    folders.push({id:'f_b',name:'Beta',color:'#10b981',parentId:null});
    saveFolders();
    for(let i=1;i<=3;i++)addCard('Nota '+i,null,0,'text','',true,null,null,[],'N'+i,'livre',false,'f_a');
    renderFolders();abrirFluxograma();
  });
  await page.waitForTimeout(600);
  console.log('===== '+motor.toUpperCase()+' — Fluxograma: regressao =====\n');

  // 1) clicar na seta expande/colapsa (Alfa tem subpasta, comeca fechado)
  const antes=await page.evaluate(()=>document.querySelectorAll('.fc-node').length);
  const setaBox=await page.evaluate(()=>{const s=document.querySelector('.fc-node-arrow');const r=s.getBoundingClientRect();return{x:r.left+r.width/2,y:r.top+r.height/2}});
  await page.mouse.click(setaBox.x,setaBox.y);
  await page.waitForTimeout(400);
  const depois=await page.evaluate(()=>document.querySelectorAll('.fc-node').length);
  console.log('1) seta expande:',antes,'->',depois,depois>antes?'SIM':'NAO');

  // 2) clicar no CORPO do no (nao na seta) abre o painel
  await page.evaluate(()=>{const b=[...document.querySelectorAll('.fc-node')].find(n=>n.dataset.fcRotulo==='Alfa');b.click()});
  await page.waitForTimeout(500);
  const painelAbriu=await page.evaluate(()=>document.getElementById('fcCardPanel').classList.contains('on'));
  console.log('2) clicar no no abre o painel:',painelAbriu?'SIM':'NAO');

  // 3) pan do canvas com mouse (arrastar fundo vazio)
  const antesX=await page.evaluate(()=>_fcX);
  await page.mouse.move(200,700);
  await page.mouse.down();
  await page.mouse.move(100,700,{steps:8});
  await page.mouse.up();
  await page.waitForTimeout(300);
  const depoisX=await page.evaluate(()=>_fcX);
  console.log('3) pan do fundo move a camera:',antesX,'->',depoisX,antesX!==depoisX?'SIM':'NAO');

  // 4) abre flutuante de uma nota, arrasta pra bolha Beta, confere que moveu
  await page.evaluate(()=>{_fcX=0;_fcY=0;_fcAplicarTransform();
    const c=document.querySelector('#cardsList .card[data-folder="f_a"]');
    _flAbrirCard(c.id,null);
    window.__idAlvo=c.id;
  });
  await page.waitForTimeout(600);
  const idAlvo=await page.evaluate(()=>window.__idAlvo);
  const pts2=await page.evaluate((id)=>{
    const win=document.getElementById('floatwin-'+id);
    const h=win.querySelector('.drag-handle');
    const hr=h.getBoundingClientRect();
    const beta=[...document.querySelectorAll('.fc-node')].find(n=>n.dataset.fcRotulo==='Beta');
    const br=beta.getBoundingClientRect();
    return{de:{x:hr.left+hr.width/2,y:hr.top+hr.height/2},para:{x:br.left+br.width/2,y:br.top+br.height/2}};
  },idAlvo);
  await page.mouse.move(pts2.de.x,pts2.de.y);
  await page.mouse.down();
  for(let i=1;i<=10;i++){await page.mouse.move(pts2.de.x+(pts2.para.x-pts2.de.x)*i/10,pts2.de.y+(pts2.para.y-pts2.de.y)*i/10);await page.waitForTimeout(25)}
  await page.mouse.up();
  await page.waitForTimeout(700);
  const pastaFinal=await page.evaluate((id)=>document.getElementById(id)?.dataset.folder,idAlvo);
  console.log('4) drop da janela na bolha Beta moveu o card:',pastaFinal==='f_b'?'SIM':'NAO ('+pastaFinal+')');

  console.log('\nERROS:',erros.length?erros:'nenhum');
  await browser.close();
})().catch(e=>{console.error('FALHOU:',e);process.exit(1)});
