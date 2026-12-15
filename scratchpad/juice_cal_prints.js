const path = require('path');
const fs = require('fs');
const pw = require('playwright-core');

const DIR = path.join(__dirname, 'juice-cal-shots');
if (!fs.existsSync(DIR)) fs.mkdirSync(DIR, { recursive: true });

const SEMENTE = () => {
  folders.length = 0;
  folders.push({ id: 'f_a', name: 'Trabalho', color: '#8b5cf6', parentId: null });
  folders.push({ id: 'f_b', name: 'Pessoal', color: '#22c55e', parentId: null });
  const hj = new Date();
  const k = d => d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
  const nomes = ['Reuniao com o time', 'Diario de bordo', 'Entrega do relatorio', 'Consulta de terca',
    'Provas antigas', 'Ligacao rapida', 'Chamada com cliente', 'Roteiro do video', 'Lista de compras',
    'Resumo da reuniao', 'Ideia sobre o sonho', 'Cinco cores e etiquetas'];
  let n = 0;
  for (let off = -46; off <= 40; off += 1) {
    if ((off + 100) % 3 && (off + 100) % 5) continue;
    const q = 1 + ((off + 100) % 3);
    for (let j = 0; j < q; j++) {
      const id = addCard(nomes[n % nomes.length], null, 0, 'texto', '', true, null, null, [], '', 'livre', false, n % 2 ? 'f_a' : 'f_b');
      const c = document.getElementById(id);
      c.dataset.sessionName = nomes[n % nomes.length];
      const d = new Date(hj); d.setDate(d.getDate() + off);
      c.dataset.quando = k(d);
      c.dataset.tc = String(n % 8);
      if (n % 3 === 0) { c.dataset.quandoHora = String(8 + (n % 11)).padStart(2, '0') + ':30'; c.dataset.durAudio = String(60 * (12 + n % 50)) }
      n++;
    }
  }
  // notas que so ACONTECERAM (bolinhas)
  for (let i = 0; i < 24; i++) {
    const id = addCard('registro ' + i, null, 0, 'texto', '', true, null, null, [], '', 'livre', false, 'f_b');
    const c = document.getElementById(id);
    const d = new Date(hj); d.setDate(d.getDate() - 40 + i * 3);
    c.dataset.dt = d.toISOString();
  }
  saveHistory(); renderFolders();
};

async function roda(larg, alt, tema, prefixo, reduz) {
  const chr = path.join(process.env.USERPROFILE, 'AppData/Local/ms-playwright/chromium-1232/chrome-win64/chrome.exe');
  const browser = await pw.chromium.launch({ executablePath: chr });
  const ctx = await browser.newContext({
    viewport: { width: larg, height: alt },
    reducedMotion: reduz ? 'reduce' : 'no-preference'
  });
  await ctx.addInitScript(() => {
    localStorage.setItem('vox_mic_granted', '1');
    localStorage.setItem('vox_onboarded', '1');
    localStorage.setItem('vox_intro_seen', '1');
  });
  const page = await ctx.newPage();
  const erros = [];
  page.on('pageerror', e => erros.push('pageerror: ' + e.message));
  page.on('console', m => { if (m.type() === 'error') erros.push('console: ' + m.text()) });
  await page.goto('http://localhost:8010/index.html');
  await page.waitForTimeout(450);
  await page.evaluate(t => document.documentElement.setAttribute('data-theme', t), tema);
  await page.evaluate(SEMENTE);
  await page.evaluate(() => abrirCalendario());
  await page.waitForTimeout(900);
  const p = n => path.join(DIR, `${prefixo}_${n}.png`);

  await page.screenshot({ path: p('1_mes') });
  // mes ANTERIOR: o cenario de agosto (hoje escorrendo pro mes seguinte)
  await page.evaluate(() => _calAndar(-1));
  await page.waitForTimeout(450);
  await page.screenshot({ path: p('2_mes_anterior_hoje_de_fora') });
  await page.evaluate(() => _calHoje());
  await page.waitForTimeout(500);
  // visao Dia
  await page.evaluate(() => {
    const cel = [..._calGradeEl.children].find(c => c.classList.contains('hoje'));
    _calAbrirDia(cel.dataset.dia, cel);
  });
  await page.waitForTimeout(600);
  await page.screenshot({ path: p('3_dia') });
  // o meio da volta pro mes (o Dia encolhendo pra celula)
  await page.evaluate(() => _calVoltarPraMes());
  await page.waitForTimeout(110);
  await page.screenshot({ path: p('4_voltando_110ms') });
  await page.waitForTimeout(500);
  // Semestre e Ano
  await page.evaluate(async () => { _calZoomFora(); await new Promise(r => setTimeout(r, 400)) });
  await page.waitForTimeout(300);
  await page.screenshot({ path: p('5_semestre') });
  await page.evaluate(async () => { _calZoomFora(); await new Promise(r => setTimeout(r, 400)) });
  await page.waitForTimeout(300);
  await page.screenshot({ path: p('6_ano') });
  // volta pro mes e pega a abertura no meio
  await page.evaluate(() => { fecharCalendario() });
  await page.waitForTimeout(200);
  await page.evaluate(() => abrirCalendario());
  await page.waitForTimeout(190);
  await page.screenshot({ path: p('7_abrindo_190ms') });
  await page.waitForTimeout(700);
  console.log(prefixo, '-> erros:', erros.length ? JSON.stringify(erros.slice(0, 6)) : '(nenhum)');
  await browser.close();
}

(async () => {
  await roda(1440, 900, 'light', 'largo_claro', false);
  await roda(1440, 900, 'dark', 'largo_escuro', false);
  await roda(360, 740, 'light', 'p360_claro', false);
  await roda(360, 740, 'dark', 'p360_escuro', false);
  await roda(1440, 900, 'light', 'reduz_claro', true);
})().catch(e => { console.error('FALHOU:', e); process.exit(1); });
