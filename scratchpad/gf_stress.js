const path = require('path');
const pw = require('playwright-core');
const chromiumExe = path.join(process.env.USERPROFILE, 'AppData/Local/ms-playwright/chromium-1232/chrome-win64/chrome.exe');

const setup = `
  folders.length = 0;
  folders.push({id:'f0',name:'Raiz verde',color:'#10b981',parentId:null,contorno:true});
  folders.push({id:'f0s',name:'Subpasta funda',color:'#10b981',parentId:'f0',contorno:true});
  folders.push({id:'f1',name:'Azul contorno',color:'#3b82f6',parentId:null,contorno:true});
  folders.push({id:'f2',name:'Sem cor nenhuma',parentId:null});
  saveFolders(); folderExpanded.add('f0'); saveFolders(); renderFolders(); selectFolder('f0');
`;
const clica = fid => `(()=>{const b=document.querySelector('.folder-item[data-fid="${fid}"] .folder-dot-btn');
  const r=b.getBoundingClientRect();const o={bubbles:true,clientX:r.left+r.width/2,clientY:r.top+r.height/2,button:0,pointerId:1,pointerType:'mouse'};
  b.dispatchEvent(new PointerEvent('pointerdown',o));b.dispatchEvent(new PointerEvent('pointerup',o));})()`;

async function cena(nome, w, h, reduz) {
  const browser = await pw.chromium.launch({ executablePath: chromiumExe, args: reduz ? ['--force-prefers-reduced-motion'] : [] });
  const ctx = await browser.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 2, reducedMotion: reduz ? 'reduce' : 'no-preference' });
  await ctx.addInitScript(() => { localStorage.setItem('vox_mic_granted','1');localStorage.setItem('vox_onboarded','1');localStorage.setItem('vox_intro_seen','1'); });
  const page = await ctx.newPage();
  const erros = []; page.on('pageerror', e => erros.push('' + e)); page.on('console', m => { if (m.type() === 'error') erros.push(m.text()) });
  await page.goto('http://localhost:8010/index.html');
  await page.waitForTimeout(800);
  await page.evaluate(() => { if (document.getElementById('folderList').getBoundingClientRect().width === 0 && typeof toggleFolders === 'function') toggleFolders(); });
  await page.waitForTimeout(500);
  await page.evaluate(setup);
  await page.waitForTimeout(500);
  console.log('\n===== ' + nome + ' =====');

  // 1) subpasta: origem da varredura tem que nascer na bolinha DELA (recuada)
  await page.evaluate(clica('f0s'));
  await page.waitForTimeout(90);
  const sub = await page.evaluate(() => {
    const e = document.querySelector('.folder-item[data-fid="f0s"]');
    const j = e.querySelector('.folder-fx-jan'), pt = e.querySelector('.folder-dot-pt');
    if (!j) return { semJanela: true };
    const r = e.getBoundingClientRect(), jr = j.getBoundingClientRect(), pr = pt.getBoundingClientRect();
    return { dotX: Math.round(pr.left - r.left + pr.width / 2), frente: Math.round(jr.right - r.left), largura: Math.round(r.width) };
  });
  console.log('subpasta @90ms:', JSON.stringify(sub), '(frente deve ter passado do dotX e ficar < largura)');
  await page.waitForTimeout(800);

  // 2) 5 cliques em rajada de 70ms: nao pode sobrar camada boiando
  for (let k = 0; k < 5; k++) { await page.evaluate(clica('f1')); await page.waitForTimeout(70); }
  await page.waitForTimeout(1400);
  const rajada = await page.evaluate(() => {
    const e = document.querySelector('.folder-item[data-fid="f1"]');
    const f = folders.find(x => x.id === 'f1');
    return { cams: e.querySelectorAll('.folder-fx-cam').length, jans: e.querySelectorAll('.folder-fx-jan').length,
      bgInline: e.style.background.slice(0, 42), cor: f.color, contorno: !!f.contorno,
      plJans: document.querySelectorAll('#folderPlaqueta .folder-pl-jan').length };
  });
  console.log('depois de 5 cliques rapidos:', JSON.stringify(rajada), '(cams/jans/plJans devem ser 0)');

  // 3) pasta aberta (plaqueta)
  await page.evaluate(clica('f0'));
  await page.waitForTimeout(90);
  const ab = await page.evaluate(() => {
    const j = document.querySelector('#folderPlaqueta .folder-pl-jan');
    const t = document.querySelector('#folderPlaqueta .folder-pl-tinta');
    if (!j) return { semJanela: true };
    const pr = document.getElementById('folderPlaqueta').getBoundingClientRect(), jr = j.getBoundingClientRect(), tr = t.getBoundingClientRect();
    return { frente: Math.round(jr.right - pr.left), tintaEsq: Math.round(tr.left - pr.left), largura: Math.round(pr.width) };
  });
  console.log('plaqueta @90ms:', JSON.stringify(ab), '(tintaEsq deve ser 0 = tinta parada)');
  await page.waitForTimeout(900);

  // 4) troca de tema com pastas coloridas
  await page.evaluate(() => setTheme('dark', false));
  await page.waitForTimeout(500);
  const tema = await page.evaluate(() => [...document.querySelectorAll('#folderListInner .folder-item[data-contorno]')]
    .map(e => ({ fid: e.dataset.fid, bg: e.style.background.slice(0, 46), fca: getComputedStyle(e).getPropertyValue('--fca').trim() })));
  console.log('apos setTheme(dark):', JSON.stringify(tema));
  await page.locator('#folderList').screenshot({ path: `scratchpad/gf-stress-${nome}-dark.png` });
  await page.evaluate(() => setTheme('light', false));
  await page.waitForTimeout(400);
  await page.locator('#folderList').screenshot({ path: `scratchpad/gf-stress-${nome}-light.png` });
  console.log('ERROS:', erros.length ? erros : 'nenhum');
  await browser.close();
}
(async () => {
  await cena('largo', 1280, 860, false);
  await cena('360', 360, 780, false);
  await cena('reduzmov', 1280, 860, true);
})();
