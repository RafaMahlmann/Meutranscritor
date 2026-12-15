const path = require('path');
const pw = require('playwright-core');

// Varre combinacoes de (raio base, crescimento, achatamento vertical, passo em Z)
// e mede a PIOR sobreposicao entre planetas, de 1 a 7 mundos, em duas telas.
// O criterio: nenhum planeta pode ficar com o centro coberto por outro.
const CAND = [];
for (const base of [170, 190])
  for (const cres of [44, 58, 72, 86])
    for (const achat of [0.40, 0.55, 0.70])
      for (const pz of [116, 96, 140])
        CAND.push({ base, cres, achat, pz });

(async () => {
  const exe = path.join(process.env.USERPROFILE, 'AppData/Local/ms-playwright/chromium-1232/chrome-win64/chrome.exe');
  const browser = await pw.chromium.launch({ executablePath: exe });
  const paginas = [];
  for (const vp of [{ width: 1200, height: 820 }, { width: 390, height: 780 }]) {
    const ctx = await browser.newContext({ viewport: vp });
    await ctx.addInitScript(() => {
      localStorage.setItem('vox_mic_granted', '1'); localStorage.setItem('vox_onboarded', '1');
      localStorage.setItem('vox_intro_seen', '1'); localStorage.setItem('vox_lang', 'pt');
    });
    const p = await ctx.newPage();
    await p.goto('http://localhost:8010/index.html');
    await p.waitForTimeout(800);
    paginas.push(p);
  }

  const notas = [];
  for (const c of CAND) {
    let piorGeral = 0, foraGeral = 0;
    for (const page of paginas) {
      const r = await page.evaluate((cfg) => {
        _mundoPos = function (i) {
          var ang = i * 2.399963, raio = cfg.base + i * cfg.cres;
          return [Math.round(Math.cos(ang) * raio),
          Math.round(Math.sin(ang) * raio * cfg.achat) - 8,
          Math.round(-i * cfg.pz + 80)];
        };
        let pior = 0, fora = 0;
        for (let qtd = 1; qtd <= 7; qtd++) {
          const l = [{ id: 'm1', nome: 'A', desc: '' }];
          for (let i = 1; i < qtd; i++) l.push({ id: 'mz' + i, nome: 'M' + i, desc: '' });
          _mundosSalvar(l);
          _mundosMontar(); medirCeu(); escalar(); montar();
          cam.yaw = 0; cam.pitch = 0; cam.dolly = 0; aplicarCam();
          const vw = innerWidth, vh = innerHeight;
          const a = [...document.querySelectorAll('#orbe .pw')].map(p => {
            const b = p.querySelector('.pin').getBoundingClientRect();
            return { x: b.left + b.width / 2, y: b.top + b.height / 2, d: b.width };
          });
          a.forEach(p => { if (p.x < 8 || p.x > vw - 8 || p.y < 8 || p.y > vh - 8) fora++; });
          for (let i = 0; i < a.length; i++) for (let j = i + 1; j < a.length; j++) {
            const cob = Math.max(0, 1 - Math.hypot(a[i].x - a[j].x, a[i].y - a[j].y) / ((a[i].d + a[j].d) / 2));
            if (cob > pior) pior = cob;
          }
        }
        return { pior, fora };
      }, c);
      piorGeral = Math.max(piorGeral, r.pior); foraGeral += r.fora;
    }
    notas.push({ ...c, pior: +piorGeral.toFixed(3), fora: foraGeral });
  }

  notas.sort((a, b) => (a.fora - b.fora) || (a.pior - b.pior));
  console.log('melhores (fora-da-tela primeiro, depois sobreposicao):');
  notas.slice(0, 12).forEach(n => console.log('  base', n.base, 'cres', n.cres, 'achat', n.achat, 'z', n.pz,
    '-> sobrep', n.pior, '| fora', n.fora));
  console.log('\natual (170/44/0.40/116):', JSON.stringify(notas.find(n => n.base === 170 && n.cres === 44 && n.achat === 0.40 && n.pz === 116)));
  await browser.close();
})().catch(e => { console.error('FALHOU:', e); process.exit(1); });
