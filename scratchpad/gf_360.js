const path = require('path');
const pw = require('playwright-core');
const chromiumExe = path.join(process.env.USERPROFILE, 'AppData/Local/ms-playwright/chromium-1232/chrome-win64/chrome.exe');
(async () => {
  const browser = await pw.chromium.launch({ executablePath: chromiumExe });
  const ctx = await browser.newContext({ viewport: { width: 360, height: 760 }, deviceScaleFactor: 2, isMobile: false });
  await ctx.addInitScript(() => { localStorage.setItem('vox_mic_granted','1');localStorage.setItem('vox_onboarded','1');localStorage.setItem('vox_intro_seen','1'); });
  const page = await ctx.newPage();
  const erros=[];page.on('pageerror',e=>erros.push(''+e));page.on('console',m=>{if(m.type()==='error')erros.push(m.text())});
  await page.goto('http://localhost:8010/index.html');
  await page.waitForTimeout(900);
  await page.evaluate(() => { if (document.getElementById('folderList').getBoundingClientRect().width === 0) toggleFolders(); });
  await page.waitForTimeout(500);
  await page.evaluate(() => {
    folders.length=0;
    [['#10b981','Verde raiz'],['#3b82f6','Azul contorno'],['#f97316','Laranja contorno'],['#06b6d4','Ciano contorno']].forEach(([c,n],k)=>folders.push({id:'f'+k,name:n,color:c,parentId:null,contorno:true}));
    saveFolders();selectFolder('f0');
  });
  await page.waitForTimeout(400);
  await page.evaluate(() => { if (document.getElementById('folderList').getBoundingClientRect().width === 0) toggleFolders(); renderFolders(); });
  await page.waitForTimeout(500);
  for (const tema of ['light','dark']) {
    await page.evaluate(t=>setTheme(t,false),tema);
    await page.waitForTimeout(400);
    await page.screenshot({ path: `scratchpad/gf-360-${tema}.png` });
    // meio da varredura
    await page.evaluate(()=>{const b=document.querySelector('.folder-item[data-fid="f2"] .folder-dot-btn');
      const r=b.getBoundingClientRect();const o={bubbles:true,clientX:r.left+r.width/2,clientY:r.top+r.height/2,button:0,pointerId:1,pointerType:'mouse'};
      b.dispatchEvent(new PointerEvent('pointerdown',o));b.dispatchEvent(new PointerEvent('pointerup',o))});
    await page.waitForTimeout(160);
    const m = await page.evaluate(()=>{const e=document.querySelector('.folder-item[data-fid="f2"]');
      const j=e.querySelector('.folder-fx-jan'),t=e.querySelector('.folder-fx-tinta');if(!j)return{semJanela:true};
      const er=e.getBoundingClientRect();
      return{larg:Math.round(er.width),frente:Math.round(j.getBoundingClientRect().right-er.left),tintaEsq:Math.round(t.getBoundingClientRect().left-er.left)}});
    console.log(tema,'@160ms', JSON.stringify(m));
    await page.locator('#folderList').screenshot({ path: `scratchpad/gf-360-meio-${tema}.png` });
    await page.waitForTimeout(900);
  }
  console.log('ERROS:',erros.length?erros:'nenhum');
  await browser.close();
})();
