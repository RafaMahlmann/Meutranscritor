const path = require('path');
const pw = require('playwright-core');

(async () => {
  const exe = path.join(process.env.USERPROFILE, 'AppData/Local/ms-playwright/chromium-1232/chrome-win64/chrome.exe');
  const browser = await pw.chromium.launch({ executablePath: exe });

  for (const vp of [{ width: 1200, height: 820, nome: 'desktop' }, { width: 390, height: 780, nome: 'iphone' }]) {
    const ctx = await browser.newContext({ viewport: { width: vp.width, height: vp.height } });
    await ctx.addInitScript(() => {
      localStorage.setItem('vox_mic_granted', '1'); localStorage.setItem('vox_onboarded', '1');
      localStorage.setItem('vox_intro_seen', '1'); localStorage.setItem('vox_lang', 'pt');
    });
    const page = await ctx.newPage();
    await page.goto('http://localhost:8010/index.html');
    await page.waitForTimeout(800);

    console.log('\n===== ' + vp.nome + ' ' + vp.width + 'x' + vp.height + ' =====');
    for (let n = 1; n <= 6; n++) {
      const r = await page.evaluate((qtd) => {
        const l = [{ id: 'm1', nome: 'Meu espaco', desc: '' }];
        for (let i = 1; i < qtd; i++) l.push({ id: 'mz' + i, nome: 'Mundo ' + i, desc: '' });
        _mundosSalvar(l);
        if (typeof aberta !== 'undefined' && aberta) fecharGalaxia(true);
        _mundosMontar(); medirCeu(); escalar(); montar();
        // camera no enquadramento de abertura
        cam.yaw = 0; cam.pitch = 0; cam.dolly = 0; aplicarCam();

        const vw = innerWidth, vh = innerHeight;
        const alvos = [...document.querySelectorAll('#orbe .pw')].map(p => {
          const pin = p.querySelector('.pin'), b = pin.getBoundingClientRect();
          return { id: p.dataset.id, x: Math.round(b.left + b.width / 2), y: Math.round(b.top + b.height / 2), d: Math.round(b.width) };
        });
        // sobreposicao: pra cada par, quanto a distancia entre centros e menor
        // que a soma dos raios (0 = separados, 1 = centro em cima do centro)
        let pior = 0, parPior = null;
        for (let i = 0; i < alvos.length; i++) for (let j = i + 1; j < alvos.length; j++) {
          const a = alvos[i], b = alvos[j];
          const dist = Math.hypot(a.x - b.x, a.y - b.y), soma = (a.d + b.d) / 2;
          const cob = Math.max(0, 1 - dist / soma);
          if (cob > pior) { pior = cob; parPior = a.id + '/' + b.id; }
        }
        return {
          qtd, foraDaTela: alvos.filter(a => a.x < 0 || a.x > vw || a.y < 0 || a.y > vh).map(a => a.id),
          piorSobreposicao: +pior.toFixed(2), par: parPior,
          alvos: alvos.map(a => a.id + '(' + a.x + ',' + a.y + ' d' + a.d + ')').join(' ')
        };
      }, n);
      console.log(' ' + n + ' mundo(s): pior sobreposicao ' + r.piorSobreposicao + (r.par ? ' em ' + r.par : '') +
        (r.foraDaTela.length ? ' | FORA DA TELA: ' + r.foraDaTela.join(',') : ''));
      console.log('     ' + r.alvos);
    }
    await page.evaluate(() => _mundosSalvar([{ id: 'm1', nome: 'Meu espaço', desc: '' }]));
    await ctx.close();
  }
  await browser.close();
})().catch(e => { console.error('FALHOU:', e); process.exit(1); });
