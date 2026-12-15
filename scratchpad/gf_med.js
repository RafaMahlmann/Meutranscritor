const path = require('path');
const pw = require('playwright-core');
const chromiumExe = path.join(process.env.USERPROFILE, 'AppData/Local/ms-playwright/chromium-1232/chrome-win64/chrome.exe');
(async () => {
  const browser = await pw.chromium.launch({ executablePath: chromiumExe });
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 860 }, deviceScaleFactor: 3 });
  await ctx.addInitScript(() => { localStorage.setItem('vox_mic_granted','1');localStorage.setItem('vox_onboarded','1');localStorage.setItem('vox_intro_seen','1'); });
  const page = await ctx.newPage();
  const erros=[]; page.on('pageerror',e=>erros.push(''+e)); page.on('console',m=>{if(m.type()==='error')erros.push(m.text())});
  await page.goto('http://localhost:8010/index.html');
  await page.waitForTimeout(700);
  await page.evaluate(() => {
    folders.length = 0;
    [['#10b981','Verde'],['#3b82f6','Azul'],['#f97316','Laranja'],['#06b6d4','Ciano']].forEach(([c,n],k)=>folders.push({id:'f'+k,name:n,color:c,parentId:null,contorno:true}));
    saveFolders(); renderFolders(); selectFolder('f0');
  });
  await page.waitForTimeout(400);
  for (const tema of ['light','dark']) {
    await page.evaluate(t=>setTheme(t,false),tema);
    await page.waitForTimeout(400);
    const m = await page.evaluate(()=>[...document.querySelectorAll('#folderListInner .folder-item[data-contorno]')].map(e=>{
      const cs=getComputedStyle(e);
      return {fid:e.dataset.fid,borda:cs.borderTopColor,fca:cs.getPropertyValue('--fca').trim(),bg:e.style.background.slice(0,60)};
    }));
    console.log('\n'+tema, JSON.stringify(m,null,1));
  }
  // congela no meio da varredura e faz zoom
  await page.evaluate(t=>setTheme(t,false),'light');
  await page.waitForTimeout(300);
  await page.evaluate(()=>{
    const btn=document.querySelector('.folder-item[data-fid="f2"] .folder-dot-btn');
    const r=btn.getBoundingClientRect();
    const o={bubbles:true,clientX:r.left+r.width/2,clientY:r.top+r.height/2,button:0,pointerId:1,pointerType:'mouse'};
    btn.dispatchEvent(new PointerEvent('pointerdown',o));btn.dispatchEvent(new PointerEvent('pointerup',o));
  });
  await page.waitForTimeout(170);
  await page.locator('.folder-item[data-fid="f2"]').screenshot({path:'scratchpad/gf-zoom-crista-claro.png'});
  await page.waitForTimeout(900);
  await page.evaluate(t=>setTheme(t,false),'dark');
  await page.waitForTimeout(300);
  await page.evaluate(()=>{
    const btn=document.querySelector('.folder-item[data-fid="f2"] .folder-dot-btn');
    const r=btn.getBoundingClientRect();
    const o={bubbles:true,clientX:r.left+r.width/2,clientY:r.top+r.height/2,button:0,pointerId:1,pointerType:'mouse'};
    btn.dispatchEvent(new PointerEvent('pointerdown',o));btn.dispatchEvent(new PointerEvent('pointerup',o));
  });
  await page.waitForTimeout(170);
  await page.locator('.folder-item[data-fid="f2"]').screenshot({path:'scratchpad/gf-zoom-crista-escuro.png'});
  await page.waitForTimeout(900);
  await page.locator('#folderList').screenshot({path:'scratchpad/gf-depois-lista-dark2.png'});
  console.log('\nERROS:',erros.length?erros:'nenhum');
  await browser.close();
})();
