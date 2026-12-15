const path=require('path');const pw=require('playwright-core');
const motor=process.argv[2]||'chromium';
const EXE={chromium:path.join(process.env.USERPROFILE,'AppData/Local/ms-playwright/chromium-1232/chrome-win64/chrome.exe'),
webkit:path.join(process.env.USERPROFILE,'AppData/Local/ms-playwright/webkit-2336/Playwright.exe')};
const BASE='http://localhost:8843/scratchpad/soindice/';
const ARQS=['proposta_fl_1_vidro_furado.html','proposta_fl_2_doca.html','proposta_fl_3_no_mapa.html','proposta_fl_4_leitor_unico.html','proposta_fl_5_mesa.html'];
(async()=>{
  const browser=await pw[motor].launch({executablePath:EXE[motor]});
  const erros=[];
  const context=await browser.newContext({viewport:{width:900,height:620}});
  const page=await context.newPage();
  page.on('pageerror',e=>erros.push(e.message));
  page.on('console',m=>{const t=m.text();if(m.type()==='error'&&!t.includes('404'))erros.push(t)});
  for(const arq of ARQS){
    await page.goto(BASE+arq);
    await page.evaluate(()=>{try{localStorage.removeItem('vox_props_esc')}catch(e){}});
    await page.reload(); await page.waitForTimeout(500);
    const mede=()=>page.evaluate(()=>{
      const rod=document.querySelector('.rodape');
      const palco=document.getElementById('palco');
      const pr=palco.getBoundingClientRect();
      const txt=rod?rod.querySelector('b,strong,span,div'):null;
      return{
        textoRodape:txt?Math.round(txt.getBoundingClientRect().height):0,
        rodapeH:rod?Math.round(rod.getBoundingClientRect().height):0,
        palco:Math.round(pr.width)+'x'+Math.round(pr.height),
        rolagemLateral:document.documentElement.scrollWidth>document.documentElement.clientWidth+2,
      };
    });
    const a=await mede();
    await page.evaluate(()=>document.querySelectorAll('.tam button')[2].click());
    await page.waitForTimeout(450);
    const d=await mede();
    const nome=arq.replace('proposta_fl_','').replace('.html','');
    console.log(`${nome}: rodape ${a.rodapeH}px -> ${d.rodapeH}px (${(d.rodapeH/a.rodapeH).toFixed(2)}x) | palco ${a.palco} -> ${d.palco} ${a.palco===d.palco?'(INTACTO)':'(MUDOU!)'} | rolagem lateral: ${d.rolagemLateral}`);
    await page.screenshot({path:`scratchpad/fl-shots/tam2_${nome}.png`});
  }
  console.log('\nERROS:',erros.length?erros:'nenhum');
  await browser.close();
})().catch(e=>{console.error('FALHOU:',e);process.exit(1)});
