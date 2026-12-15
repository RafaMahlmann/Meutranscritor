const path = require('path');
const pw = require('playwright-core');

function lum(c) { const s = c.map(v => { v /= 255; return v <= .03928 ? v / 12.92 : Math.pow((v + .055) / 1.055, 2.4) }); return .2126 * s[0] + .7152 * s[1] + .0722 * s[2] }
function razao(a, b) { const l1 = lum(a), l2 = lum(b); return (Math.max(l1, l2) + .05) / (Math.min(l1, l2) + .05) }
function rgb(s) { const m = String(s).match(/[\d.]+/g); return m ? [+m[0], +m[1], +m[2], m.length > 3 ? +m[3] : 1] : [0, 0, 0, 1] }

async function roda(larg, alt, tema, skin) {
  const chr = path.join(process.env.USERPROFILE, 'AppData/Local/ms-playwright/chromium-1232/chrome-win64/chrome.exe');
  const browser = await pw.chromium.launch({ executablePath: chr });
  const ctx = await browser.newContext({ viewport: { width: larg, height: alt } });
  await ctx.addInitScript(() => {
    localStorage.setItem('vox_mic_granted', '1');
    localStorage.setItem('vox_onboarded', '1');
    localStorage.setItem('vox_intro_seen', '1');
  });
  const page = await ctx.newPage();
  const erros = [];
  page.on('pageerror', e => erros.push(e.message));
  await page.goto('http://localhost:8010/index.html');
  await page.waitForTimeout(450);
  const r = await page.evaluate(async ({ tema, skin }) => {
    const espera = ms => new Promise(r => setTimeout(r, ms));
    document.documentElement.setAttribute('data-theme', tema);
    if (skin) document.documentElement.setAttribute('data-skin', skin); else document.documentElement.removeAttribute('data-skin');
    const hj = new Date();
    const k = d => d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
    for (let i = 0; i < 20; i++) {
      const id = addCard('n' + i, null, 0, 'texto', '', true, null, null, [], '', 'livre', false, null);
      const d = new Date(hj); d.setDate(d.getDate() - i * 5);
      document.getElementById(id).dataset.quando = k(d);
    }
    saveHistory(); renderFolders();
    abrirCalendario(); await espera(600);
    _calZoomFora(); await espera(380); _calZoomFora(); await espera(380);
    const mms = [...document.querySelectorAll('.cal-mm')].filter(x => x.style.display !== 'none');
    const hoje = mms.find(x => x.classList.contains('hoje'));
    const outro = mms.find(x => x !== hoje);
    const h = () => +hoje.getBoundingClientRect().height.toFixed(3);
    const o = () => +outro.getBoundingClientRect().height.toFixed(3);
    const base = { hoje: h(), outro: o() };
    const st = document.createElement('style'); document.head.appendChild(st);
    // 1) desliga SO a minha regra nova (borda 2px + padding compensado)
    st.textContent = '.cal-mm.hoje{border-width:1px!important;padding:inherit!important}' +
      '.cal-mm.hoje{padding:' + getComputedStyle(outro).padding + '!important}';
    const semMinhaRegra = { hoje: h(), outro: o() };
    // 2) desliga SO o peso 800 do cabecalho (regra que ja existia antes de mim)
    st.textContent = '.cal-mm.hoje .cal-mm-t{font-weight:700!important}';
    const semPeso800 = { hoje: h(), outro: o() };
    // 3) desliga as duas
    st.textContent = '.cal-mm.hoje{border-width:1px!important;padding:' + getComputedStyle(outro).padding + '!important}' +
      '.cal-mm.hoje .cal-mm-t{font-weight:700!important}';
    const semNada = { hoje: h(), outro: o() };
    st.remove();
    const cs = getComputedStyle(hoje);
    // sao da mesma FILEIRA do grid? (linhas do grid tem altura propria)
    const mesmaFileira = Math.abs(hoje.getBoundingClientRect().top - outro.getBoundingClientRect().top) < 1;
    const irmao = mms.find(x => x !== hoje && Math.abs(x.getBoundingClientRect().top - hoje.getBoundingClientRect().top) < 1);
    return {
      base, semMinhaRegra, semPeso800, semNada, mesmaFileira,
      vizinhoDaMesmaFileira: irmao ? +irmao.getBoundingClientRect().height.toFixed(3) : null,
      borda: cs.borderTopWidth + ' ' + cs.borderTopColor,
      card: cs.backgroundColor,
      palco: getComputedStyle(document.getElementById('calPalco')).backgroundColor,
      // pastilha do mes, pra fechar as 4 peles
      pastilha: (() => {
        _calVoltarPraMesDoPeriodo();
        const cel = [..._calGradeEl.children].find(c => c.classList.contains('hoje'));
        if (!cel) return null;
        const sp = cel.querySelector('.cal-dnum span'), s = getComputedStyle(sp);
        // e o ANEL do "hoje de outro mes": manda a grade pro mes anterior
        _calAndar(-1);
        const cf = [..._calGradeEl.children].find(c => c.classList.contains('hoje'));
        const anelInfo = cf ? (() => {
          const sf = getComputedStyle(cf.querySelector('.cal-dnum span'));
          const m = sf.boxShadow.match(/rgba?\([^)]+\)/);
          return { anel: m ? m[0] : sf.boxShadow, celFora: getComputedStyle(cf).backgroundColor, fora: cf.classList.contains('fora') };
        })() : null;
        _calAndar(1);
        return { bg: s.backgroundColor, bgi: s.backgroundImage, cor: s.color, cel: getComputedStyle(cel).backgroundColor, anelInfo };
      })()
    };
  }, { tema, skin });
  const nome = `${larg}px · ${tema} · skin ${skin || 'padrao'}`;
  console.log(`\n--- ${nome} ---`);
  console.log('  altura hoje/outro       :', r.base.hoje, '/', r.base.outro, '| vizinho da MESMA fileira:', r.vizinhoDaMesmaFileira);
  console.log('  sem a MINHA regra       :', r.semMinhaRegra.hoje, '/', r.semMinhaRegra.outro);
  console.log('  sem o peso 800 (ja era) :', r.semPeso800.hoje, '/', r.semPeso800.outro);
  console.log('  sem as duas             :', r.semNada.hoje, '/', r.semNada.outro);
  console.log('  => a minha regra custa  :', (r.base.hoje - r.semMinhaRegra.hoje).toFixed(3), 'px de altura');
  console.log('  borda:', r.borda, '| vs card:', razao(rgb(r.borda.split(' ').slice(1).join(' ')), rgb(r.card)).toFixed(2) + ':1',
    '| vs fundo:', razao(rgb(r.borda.split(' ').slice(1).join(' ')), rgb(r.palco)).toFixed(2) + ':1');
  if (r.pastilha) {
    // resolve o gradiente branco 34% na mao quando ele existe
    let bg = rgb(r.pastilha.bg).slice(0, 3);
    // o gradiente de uma cor so mora no background-IMAGE; o acento fica no
    // background-COLOR. Compoe um sobre o outro pra medir a cor que se ve.
    const g = r.pastilha.bgi && r.pastilha.bgi.match(/rgba?\([^)]+\)/g);
    if (g && g.length) {
      const veu = rgb(g[0]);
      const a = veu.length > 3 ? veu[3] : 1;
      bg = [0, 1, 2].map(i => veu[i] * a + bg[i] * (1 - a));
    }
    const rNum = razao(rgb(r.pastilha.cor), bg), rCel = razao(bg, rgb(r.pastilha.cel));
    console.log('  pastilha bg resolvido   : rgb(' + bg.map(v => Math.round(v)).join(',') + ')',
      '| numero dentro:', rNum.toFixed(2) + ':1', rNum >= 4.5 ? 'OK' : '*** REPROVA (min 4,5) ***',
      '| vs celula:', rCel.toFixed(2) + ':1', rCel >= 3 ? 'OK' : '*** REPROVA (min 3) ***');
    const ai = r.pastilha.anelInfo;
    if (ai && ai.fora) {
      const ra = razao(rgb(ai.anel), rgb(ai.celFora));
      console.log('  anel (hoje de outro mes): ', ai.anel, 'vs celula-de-fora', ra.toFixed(2) + ':1', ra >= 3 ? 'OK' : '*** REPROVA (min 3) ***');
    } else if (ai) console.log('  anel: hoje nao cai no mes anterior nesta data');
  }
  if (erros.length) console.log('  ERROS:', erros.slice(0, 5));
  await browser.close();
}

(async () => {
  for (const tema of ['light', 'dark'])
    for (const skin of [null, 'amber', 'indigo', 'teal'])
      await roda(1280, 800, tema, skin);
  await roda(360, 740, 'light', null);
  await roda(360, 740, 'dark', null);
})().catch(e => { console.error('FALHOU:', e); process.exit(1); });
