const fs=require('fs'),path=require('path'),pw=require('playwright-core');
const EXE=path.join(process.env.USERPROFILE,'AppData/Local/ms-playwright/chromium-1232/chrome-win64/chrome.exe');
const DIR=__dirname, INDICE=path.join(DIR,'PROPOSTAS_FLUXOGRAMA.html');
const SLUGS=['1_ramo_vivo','2_mural_coluna','3_no_gaveta','4_aqui_e_dentro','5_regua'];
(async()=>{
  let html=fs.readFileSync(INDICE,'utf8');
  html=html.replace(/const IMGS=\{[\s\S]*?\};\r?\n/,'');
  const browser=await pw.chromium.launch({executablePath:EXE});
  const page=await browser.newPage();
  const encolhe=async(abs)=>{
    const b64=fs.readFileSync(abs).toString('base64');
    return page.evaluate(async d=>{
      const img=new Image(); img.src='data:image/png;base64,'+d; await img.decode();
      const esc=Math.min(1,1280/img.width);
      const c=document.createElement('canvas');
      c.width=Math.round(img.width*esc); c.height=Math.round(img.height*esc);
      const x=c.getContext('2d'); x.fillStyle='#fff'; x.fillRect(0,0,c.width,c.height);
      x.drawImage(img,0,0,c.width,c.height);
      return c.toDataURL('image/jpeg',0.8);
    },b64);
  };
  const IMGS={claro:[],escuro:[]};
  for(const tema of ['claro','escuro']){
    for(const s of SLUGS){
      const abs=path.join(DIR,'fluxo-shots',`fx_${s}_desktop_${tema}.png`);
      if(!fs.existsSync(abs)){console.log('  FALTA:',abs);IMGS[tema].push('');continue}
      const d=await encolhe(abs);
      console.log(`  ${s}_${tema}: ${(fs.statSync(abs).size/1024)|0}KB -> ${(d.length/1024)|0}KB`);
      IMGS[tema].push(d);
    }
  }
  await browser.close();
  html=html.replace('const IMGS_PLACEHOLDER = null;','const IMGS='+JSON.stringify(IMGS)+';');
  fs.writeFileSync(INDICE,html,'utf8');
  console.log('indice:',((fs.statSync(INDICE).size/1024)|0)+'KB');
  const fora=[...html.matchAll(/src="(?!data:|\$\{)([^"]+)"/g)].map(m=>m[1]);
  console.log('imagens externas:',fora.length?fora:'nenhuma');
})().catch(e=>{console.error('FALHOU:',e);process.exit(1)});
