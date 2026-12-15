// Compara card colorido vs linha de pasta colorida, lado a lado, no app real.
const path = require('path');
const pw = require('playwright-core');
const chromiumExe = path.join(process.env.USERPROFILE, 'AppData/Local/ms-playwright/chromium-1232/chrome-win64/chrome.exe');
const OUT = process.argv[2] || 'antes';

(async () => {
  const browser = await pw.chromium.launch({ executablePath: chromiumExe });
  const ctx = await browser.newContext({ viewport: { width: 1400, height: 900 }, deviceScaleFactor: 2 });
  await ctx.addInitScript(() => {
    localStorage.setItem('vox_mic_granted', '1');
    localStorage.setItem('vox_onboarded', '1');
    localStorage.setItem('vox_intro_seen', '1');
  });
  const page = await ctx.newPage();
  const erros = [];
  page.on('pageerror', e => erros.push('pageerror: ' + e.message));
  page.on('console', m => { if (m.type() === 'error') erros.push('console: ' + m.text()); });
  await page.goto('http://localhost:8010/index.html');
  await page.waitForTimeout(700);

  await page.evaluate(() => {
    folders.length = 0;
    [['#10b981','Verde'],['#3b82f6','Azul'],['#f97316','Laranja'],['#06b6d4','Ciano']].forEach(([c,n],k)=>{
      folders.push({ id:'f'+k, name:n, color:c, parentId:null, contorno:true });
    });
    saveFolders(); renderFolders();
    // cards com as mesmas 4 cores
    document.querySelectorAll('.card').forEach(c=>c.remove());
    ['Verde','Azul','Laranja','Ciano'].forEach((n,k)=>{
      addCard('Card '+n+' — texto de exemplo pra ver a cor de fundo.', null, 0, 'text', '', false);
    });
    const cs=[...document.querySelectorAll('.card')].slice(0,4);
    [0,1,3,5].forEach((tc,k)=>{ if(cs[k]) cs[k].dataset.tc=String(tc); });
  });
  await page.waitForTimeout(600);

  for (const tema of ['light','dark']) {
    await page.evaluate(t=>{document.documentElement.setAttribute('data-theme',t);renderFolders();_folderAtualizaPlaqueta(true);},tema);
    await page.waitForTimeout(500);
    await page.screenshot({ path: `scratchpad/gf-${OUT}-cmp-${tema}.png` });
    const amostras = await page.evaluate(() => {
      const px = (el, fx, fy) => {
        const r = el.getBoundingClientRect();
        return [Math.round(r.left + r.width * fx), Math.round(r.top + r.height * fy)];
      };
      const out = [];
      document.querySelectorAll('#folderListInner .folder-item[data-cor]').forEach(el => {
        out.push({ tipo: 'pasta', id: el.dataset.fid, p25: px(el, .25, .5), p60: px(el, .6, .5), p90: px(el, .9, .5) });
      });
      document.querySelectorAll('.card[data-tc]').forEach(el => {
        out.push({ tipo: 'card', id: el.dataset.tc, p25: px(el, .25, .5), p60: px(el, .6, .5), p90: px(el, .9, .5) });
      });
      return out;
    });
    console.log('\n=== ' + tema + ' — pontos amostrados ===');
    console.log(JSON.stringify(amostras));
  }
  console.log('\nERROS:', erros.length ? erros : 'nenhum');
  await browser.close();
})();
