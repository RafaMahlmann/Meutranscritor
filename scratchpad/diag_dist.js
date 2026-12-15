const path=require('path');const pw=require('playwright-core');
const EXE=path.join(process.env.USERPROFILE,'AppData/Local/ms-playwright/chromium-1232/chrome-win64/chrome.exe');
(async()=>{
  const browser=await pw.chromium.launch({executablePath:EXE});
  const context=await browser.newContext({viewport:{width:1320,height:880}});
  await context.addInitScript(()=>{localStorage.setItem('vox_mic_granted','1');localStorage.setItem('vox_onboarded','1');localStorage.setItem('vox_intro_seen','1')});
  const page=await context.newPage();
  await page.goto('http://localhost:8843/index.html');
  await page.waitForTimeout(400);
  await page.evaluate(()=>{
    folders.length=0;
    folders.push({id:'f_hub',name:'Central',color:'#f97316',parentId:null});
    for(let i=1;i<=7;i++)folders.push({id:'f_s'+i,name:'Sub '+i,color:'#f97316',parentId:'f_hub'});
    saveFolders();
    for(let i=1;i<=5;i++)addCard('Nota direta '+i+' com texto.',null,0,'text','',true,null,null,[],'Direta '+i,'livre',false,'f_hub');
    renderFolders();abrirOrbital();
  });
  await page.waitForTimeout(600);
  await page.evaluate(()=>_orbIrPara('f_hub'));
  await page.waitForTimeout(800);
  await page.evaluate(()=>_orbAbrirMural('f_hub'));
  await page.waitForTimeout(600);
  console.log(JSON.stringify(await page.evaluate(()=>{
    const wrap=document.getElementById('orbMural');
    const f=wrap._forma;
    const r=_orbMuralRect||_orbPalco.getBoundingClientRect();
    const m=_orbMedidas();
    const cx=r.width/2+_orbCamX, cy=r.height/2+_orbCamY;
    const a=_orbMuralAngulo();
    const alt=wrap.offsetHeight;
    const raioOrb=_orbMuralPos.length?_orbMuralPos[0].raio*_orbCamS:0;
    const distDentro=m.rFoco*_orbCamS+34+f.w/2;
    const distFora=raioOrb+m.rSat*_orbCamS+22+f.w/2;
    const px=cx+Math.cos(a)*distFora, py=cy+Math.sin(a)*distFora;
    return{
      palco:{w:Math.round(r.width),h:Math.round(r.height)},
      anguloGraus:Math.round(a*180/Math.PI),
      cartao:{w:f.w,alt:Math.round(alt)},
      raioOrb:Math.round(raioOrb), rSat:Math.round(m.rSat), rFoco:Math.round(m.rFoco),
      distDentro:Math.round(distDentro), distFora:Math.round(distFora),
      posFora:{x:Math.round(px),y:Math.round(py)},
      cabeFora:px-f.w/2>=10&&px+f.w/2<=r.width-10&&py-alt/2>=10&&py+alt/2<=r.height-10,
      porQueNao:{esq:Math.round(px-f.w/2),dir:Math.round(px+f.w/2),topo:Math.round(py-alt/2),base:Math.round(py+alt/2)},
    };
  }),null,1));
  await browser.close();
})().catch(e=>{console.error('FALHOU:',e);process.exit(1)});
