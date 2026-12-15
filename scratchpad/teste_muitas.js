const path=require('path');const pw=require('playwright-core');
const motor=process.argv[2]||'chromium';
const EXE={chromium:path.join(process.env.USERPROFILE,'AppData/Local/ms-playwright/chromium-1232/chrome-win64/chrome.exe'),
webkit:path.join(process.env.USERPROFILE,'AppData/Local/ms-playwright/webkit-2336/Playwright.exe')};
(async()=>{
  const browser=await pw[motor].launch({executablePath:EXE[motor]});
  const erros=[];
  for(const tela of [{n:'desktop',w:1320,h:880},{n:'iphone',w:375,h:720}]){
    const context=await browser.newContext({viewport:{width:tela.w,height:tela.h}});
    await context.addInitScript(()=>{localStorage.setItem('vox_mic_granted','1');localStorage.setItem('vox_onboarded','1');localStorage.setItem('vox_intro_seen','1')});
    const page=await context.newPage();
    page.on('pageerror',e=>erros.push(`[${tela.n}] `+e.message));
    page.on('console',m=>{const t=m.text();if(m.type()==='error'&&!t.includes('ServiceWorker')&&!t.includes('fetching the script'))erros.push(`[${tela.n}] `+t)});
    await page.goto('http://localhost:8843/index.html');
    await page.waitForTimeout(400);
    // pasta com 7 SUBPASTAS (orbita cheia, pouco vao livre) + 5 notas diretas
    await page.evaluate(()=>{
      folders.length=0;
      folders.push({id:'f_hub',name:'Central',color:'#f97316',parentId:null});
      for(let i=1;i<=7;i++)folders.push({id:'f_s'+i,name:'Sub '+i,color:'#f97316',parentId:'f_hub'});
      saveFolders();
      for(let i=1;i<=5;i++)addCard('Nota direta '+i+' da pasta central, com texto pra ocupar duas linhas na ficha.',null,0,'text','',true,null,null,[],'Direta '+i,'livre',false,'f_hub');
      renderFolders();abrirOrbital();
    });
    await page.waitForTimeout(600);
    await page.evaluate(()=>_orbIrPara('f_hub'));
    await page.waitForTimeout(800);
    await page.evaluate(()=>_orbAbrirMural('f_hub'));
    await page.waitForTimeout(800);
    const d=await page.evaluate(()=>{
      const w=document.getElementById('orbMural');
      const palco=document.getElementById('orbPalco').getBoundingClientRect();
      const r=w.getBoundingClientRect();
      const sats=[...document.querySelectorAll('.orb-no-sat')];
      const cob=sats.filter(s=>{const x=s.getBoundingClientRect();return !(r.right<x.left||r.left>x.right||r.bottom<x.top||r.top>x.bottom)});
      const f=document.querySelector('.orb-no-foco').getBoundingClientRect();
      return{
        subpastas:sats.length,
        dentroDoPalco:r.left>=palco.left-1&&r.right<=palco.right+1&&r.top>=palco.top-1&&r.bottom<=palco.bottom+1,
        satsCobertos:cob.length, nomesCobertos:cob.map(s=>s.querySelector('.orb-no-rotulo').textContent),
        cobreFoco:!(r.right<f.left||r.left>f.right||r.bottom<f.top||r.top>f.bottom),
        pct:+((r.width*r.height)/(palco.width*palco.height)*100).toFixed(1),
        fichasVisiveis:(()=>{const b=document.getElementById('orbMuralBody');const br=b.getBoundingClientRect();
          return [...b.querySelectorAll('.orb-mural-it')].filter(e=>{const x=e.getBoundingClientRect();return x.top>=br.top-1&&x.bottom<=br.bottom+1}).length})(),
        totalFichas:document.querySelectorAll('.orb-mural-it').length,
      };
    });
    console.log(`${motor}/${tela.n} — 7 subpastas + 5 notas:`,JSON.stringify(d));
    await page.screenshot({path:`scratchpad/tudo-shots/${motor}_${tela.n}_muitas.png`});
    await context.close();
  }
  console.log('ERROS:',erros.length?erros:'nenhum');
  await browser.close();
})().catch(e=>{console.error('FALHOU:',e);process.exit(1)});
