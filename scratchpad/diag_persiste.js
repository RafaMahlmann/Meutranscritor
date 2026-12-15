// Mede: os nos do Fluxograma sobrevivem a uma expansao, ou sao recriados?
const path = require('path');
const pw = require('playwright-core');
const EXE = path.join(process.env.USERPROFILE, 'AppData/Local/ms-playwright/chromium-1232/chrome-win64/chrome.exe');
const SEED = () => {
  folders.length = 0;
  folders.push({ id: 'f_proj', name: 'Projetos', color: '#3b82f6', parentId: null });
  folders.push({ id: 'f_sub', name: 'Cliente Aurora', color: '#3b82f6', parentId: 'f_proj' });
  folders.push({ id: 'f_sub2', name: 'Cliente Bravo', color: '#3b82f6', parentId: 'f_proj' });
  folders.push({ id: 'f_est', name: 'Estudos', color: '#f59e0b', parentId: null });
  folders.push({ id: 'f_pes', name: 'Pessoal', color: '#10b981', parentId: null });
  saveFolders(); renderFolders();
};
(async () => {
  const b = await pw.chromium.launch({ executablePath: EXE });
  const c = await b.newContext({ viewport: { width: 1320, height: 880 } });
  await c.addInitScript(() => { localStorage.setItem('vox_mic_granted', '1'); localStorage.setItem('vox_onboarded', '1'); localStorage.setItem('vox_intro_seen', '1') });
  const p = await c.newPage();
  await p.goto('http://localhost:8843/index.html'); await p.waitForTimeout(400);
  await p.evaluate(SEED);
  await p.evaluate(() => abrirFluxograma()); await p.waitForTimeout(600);

  const r = await p.evaluate(async () => {
    const pega = () => [...document.querySelectorAll('#fcNodes .fc-node')].map(n => ({ id: n.dataset.fcId || 'raiz', top: n.style.top, el: n }));
    const antes = pega();
    const marca = antes.map(a => { a.el.dataset.marcaTeste = a.id; return { id: a.id, top: a.top } });
    // expande Projetos
    document.querySelector('.fc-node[data-fc-id="f_proj"]').click();
    await new Promise(r => setTimeout(r, 50));
    const depois = pega();
    const sobreviveram = depois.filter(d => d.el.dataset.marcaTeste).map(d => d.id);
    const moveram = depois.filter(d => {
      const a = marca.find(m => m.id === d.id); return a && a.top !== d.top;
    }).map(d => { const a = marca.find(m => m.id === d.id); return d.id + ': top ' + a.top + ' -> ' + d.top });
    const cs = getComputedStyle(document.querySelector('.fc-node'));
    return {
      nosAntes: marca.length, nosDepois: depois.length,
      sobreviveramAoRedesenho: sobreviveram,
      nosQueMudaramDePosicao: moveram,
      transitionDoNo: cs.transitionProperty + ' / ' + cs.transitionDuration,
      hoverDefinido: [...document.styleSheets].some(s => { try { return [...s.cssRules].some(r => r.selectorText && /\.fc-node:hover/.test(r.selectorText)) } catch (e) { return false } }),
      activeDefinido: [...document.styleSheets].some(s => { try { return [...s.cssRules].some(r => r.selectorText && /\.fc-node:active/.test(r.selectorText)) } catch (e) { return false } }),
    };
  });
  console.log(JSON.stringify(r, null, 1));
  await b.close();
})();
