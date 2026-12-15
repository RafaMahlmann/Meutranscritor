const path = require('path');
const pw = require('playwright-core');

// O agente afirma: no app de HOJE, o rotulo do planeta cresce quando a camera
// se aproxima -- de 87 pra 105px ao selecionar outro planeta. Encolher com a
// distancia e informacao; crescer perto e defeito. Conferindo no app real.
async function roda(nome, tipo, exe, vp, qtd) {
  const b = await tipo.launch({ executablePath: exe });
  const c = await b.newContext({ viewport: vp });
  await c.addInitScript(() => {
    localStorage.setItem('vox_mic_granted', '1'); localStorage.setItem('vox_onboarded', '1');
    localStorage.setItem('vox_intro_seen', '1'); localStorage.setItem('vox_lang', 'pt');
  });
  const page = await c.newPage();
  await page.goto('http://localhost:8010/index.html');
  await page.waitForTimeout(1300);

  await page.evaluate((n) => {
    const l = [{ id: 'm1', nome: 'Meu espaço', desc: '' }];
    const nomes = ['Consultório', 'Estudo', 'Casa', 'Diário', 'Pessoal', 'Prompts'];
    for (let i = 1; i < n; i++) l.push({ id: 'mz' + i, nome: nomes[i - 1], desc: '' });
    _mundosSalvar(l);
    abrirGalaxia();
  }, qtd);
  await page.waitForTimeout(1700);

  const medir = () => [...document.querySelectorAll('#orbe .pw')].map(p => {
    const n = p.querySelector('.pnome');
    const r = n.getBoundingClientRect();
    return { id: p.dataset.id, larg: Math.round(r.width), fonte: getComputedStyle(n).fontSize };
  });

  const antes = await page.evaluate(medir);
  // seleciona o ultimo mundo real: a camera voa ate ele
  const alvoId = await page.evaluate(() => {
    const ids = [...document.querySelectorAll('#orbe .pw')].map(p => p.dataset.id).filter(x => x !== '__novo__');
    return ids[ids.length - 1];
  });
  const alvo = await page.evaluate((id) => {
    const el = [...document.querySelectorAll('#orbe .pw')].find(p => p.dataset.id === id);
    const q = el.querySelector('.pin').getBoundingClientRect();
    const cx = Math.round(q.left + q.width / 2), cy = Math.round(q.top + q.height / 2);
    const a = document.elementFromPoint(cx, cy);
    return { cx, cy, atende: a ? el.querySelector('.pin').contains(a) : false };
  }, alvoId);
  if (!alvo.atende) { console.log('  planeta coberto, nao dá pra medir'); await b.close(); return; }
  await page.mouse.click(alvo.cx, alvo.cy);
  await page.waitForTimeout(1400);
  const depois = await page.evaluate(medir);

  console.log('\n' + nome + ' ' + vp.width + 'x' + vp.height + ' · ' + qtd + ' mundo(s) — cliquei em ' + alvoId);
  let pior = 0, quem = null;
  antes.forEach((a, i) => {
    const d = depois[i];
    const delta = d.larg - a.larg;
    if (delta > pior) { pior = delta; quem = a.id; }
    console.log('   ' + a.id.padEnd(9) + ' ' + String(a.larg).padStart(4) + 'px -> ' + String(d.larg).padStart(4) + 'px  ' +
      (delta > 2 ? '<< CRESCEU ' + delta + 'px' : delta < -2 ? '(encolheu ' + (-delta) + 'px)' : ''));
  });
  console.log('   >> maior crescimento: ' + pior + 'px' + (quem ? ' (' + quem + ')' : ''));
  await b.close();
}

(async () => {
  const ch = path.join(process.env.USERPROFILE, 'AppData/Local/ms-playwright/chromium-1232/chrome-win64/chrome.exe');
  await roda('CHROMIUM', pw.chromium, ch, { width: 1280, height: 820 }, 3);
  await roda('CHROMIUM', pw.chromium, ch, { width: 1280, height: 820 }, 7);
  await roda('CHROMIUM', pw.chromium, ch, { width: 390, height: 780 }, 7);
})().catch(e => { console.error('FALHOU:', e); process.exit(1); });
