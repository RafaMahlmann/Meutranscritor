// Confere os 5 mockups do estudo do Fluxograma: abrem sem erro, o controle
// de tamanho funciona, e tira os prints que faltaram (o agente morreu no
// limite de uso logo depois de gerar os arquivos).
const path = require('path');
const motor = process.argv[2] || 'chromium';
const pw = require('playwright-core');
const EXE = {
  chromium: path.join(process.env.USERPROFILE, 'AppData/Local/ms-playwright/chromium-1232/chrome-win64/chrome.exe'),
  webkit: path.join(process.env.USERPROFILE, 'AppData/Local/ms-playwright/webkit-2336/Playwright.exe'),
};
const BASE = 'http://localhost:8843/scratchpad/';
const ARQS = [
  'proposta_fx_1_ramo_vivo.html',
  'proposta_fx_2_mural_coluna.html',
  'proposta_fx_3_no_gaveta.html',
  'proposta_fx_4_aqui_e_dentro.html',
  'proposta_fx_5_regua.html',
];

(async () => {
  const browser = await pw[motor].launch({ executablePath: EXE[motor] });
  const todosErros = [];
  for (const arq of ARQS) {
    const nome = arq.replace('proposta_fx_', '').replace('.html', '');
    for (const tela of [{ n: 'desktop', w: 1320, h: 880 }, { n: '375', w: 375, h: 720 }]) {
      const context = await browser.newContext({ viewport: { width: tela.w, height: tela.h } });
      const page = await context.newPage();
      const erros = [];
      page.on('pageerror', e => erros.push(`[${nome}/${tela.n}] pageerror: ${e.message}`));
      page.on('console', m => { const t = m.text(); if (m.type() === 'error' && !t.includes('404')) erros.push(`[${nome}/${tela.n}] ${t}`) });
      await page.goto(BASE + arq);
      await page.evaluate(() => { try { localStorage.removeItem('vox_props_esc') } catch (e) {} });
      await page.reload();
      await page.waitForTimeout(700);

      const info = await page.evaluate(() => {
        const tam = document.querySelectorAll('.tam button').length;
        const rod = document.querySelector('.rodape');
        const palco = document.getElementById('palco');
        return {
          temControleTamanho: tam,
          temPalco: !!palco,
          palco: palco ? Math.round(palco.getBoundingClientRect().width) + 'x' + Math.round(palco.getBoundingClientRect().height) : null,
          rodapeH: rod ? Math.round(rod.getBoundingClientRect().height) : 0,
          // a contagem mentirosa foi corrigida no mockup?
          textoTemContagem: document.body.textContent.includes('aqui'),
        };
      });

      if (tela.n === 'desktop') {
        // testa o controle de tamanho
        const antes = info.rodapeH;
        await page.evaluate(() => document.querySelectorAll('.tam button')[2]?.click());
        await page.waitForTimeout(450);
        const dep = await page.evaluate(() => {
          const rod = document.querySelector('.rodape');
          const palco = document.getElementById('palco');
          return {
            rodapeH: rod ? Math.round(rod.getBoundingClientRect().height) : 0,
            palco: palco ? Math.round(palco.getBoundingClientRect().width) + 'x' + Math.round(palco.getBoundingClientRect().height) : null,
            rolagemLateral: document.documentElement.scrollWidth > document.documentElement.clientWidth + 2,
          };
        });
        console.log(`${nome}: palco ${info.palco} | texto ${antes}px -> ${dep.rodapeH}px (${(dep.rodapeH / antes).toFixed(2)}x)`,
          `| maquete ${info.palco === dep.palco ? 'INTACTA' : 'MUDOU'} | rolagem lateral: ${dep.rolagemLateral}`);
        await page.evaluate(() => document.querySelectorAll('.tam button')[0]?.click());
        await page.waitForTimeout(350);
      }

      // prints nos dois temas
      for (const tema of ['claro', 'escuro']) {
        await page.evaluate((t) => {
          const b = document.getElementById(t === 'claro' ? 'bClaro' : 'bEscuro');
          if (b) b.click(); else document.body.dataset.tema = t;
        }, tema);
        await page.waitForTimeout(400);
        await page.screenshot({ path: `scratchpad/fluxo-shots/fx_${nome}_${tela.n}_${tema}.png` });
      }
      todosErros.push(...erros);
      await context.close();
    }
  }
  console.log('\nERROS:', todosErros.length ? todosErros : 'nenhum');
  await browser.close();
})().catch(e => { console.error('FALHOU:', e); process.exit(1) });
