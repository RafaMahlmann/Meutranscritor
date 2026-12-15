const path = require('path');
const pw = require('playwright-core');

async function roda(nome, tipo, exe) {
  const b = await tipo.launch({ executablePath: exe });
  const c = await b.newContext({ viewport: { width: 900, height: 700 } });
  await c.addInitScript(() => {
    localStorage.setItem('vox_mic_granted', '1'); localStorage.setItem('vox_onboarded', '1');
    localStorage.setItem('vox_intro_seen', '1');
  });
  const p = await c.newPage();
  await p.goto('http://localhost:8010/index.html');
  await p.waitForTimeout(800);
  const r = await p.evaluate(() => {
    const LS = window.localStorage;
    return {
      // VOX_LS sao os metodos NATIVOS, presos antes do desvio: e a unica
      // leitura crua confiavel depois que o prototipo foi trocado.
      desvioAtivo: localStorage.getItem !== Storage.prototype.getItem ? 'objeto' :
        (Storage.prototype.getItem.toString().indexOf('_mundoChave') > 0 ? 'prototipo' : 'NENHUM'),
      sessionIntocado: (() => {
        sessionStorage.setItem('vox_folders', 'sessao');
        const v = sessionStorage.getItem('vox_folders');
        sessionStorage.removeItem('vox_folders');
        return v === 'sessao';
      })(),
      // o teste que importa: uma chave de mundo grava com sufixo?
      prova: (() => {
        const antes = _mundoAtivo;
        _mundoAtivo = 'mTESTE';
        localStorage.setItem('vox_folders', '[1]');
        const cru = VOX_LS.get('vox_folders');
        const suf = VOX_LS.get('vox_folders__mTESTE');
        VOX_LS.rem('vox_folders__mTESTE');
        _mundoAtivo = antes;
        return { naChaveCrua: cru, naChaveComSufixo: suf };
      })(),
      // efeito colateral do jeito antigo: "setItem" virou um ITEM guardado?
      itemChamadoSetItem: VOX_LS.get('setItem')
    };
  });
  console.log(nome + ':', JSON.stringify(r, null, 1));
  await b.close();
}

(async () => {
  const ch = path.join(process.env.USERPROFILE, 'AppData/Local/ms-playwright/chromium-1232/chrome-win64/chrome.exe');
  const wk = path.join(process.env.USERPROFILE, 'AppData/Local/ms-playwright/webkit-2336/Playwright.exe');
  await roda('CHROMIUM', pw.chromium, ch);
  await roda('WEBKIT', pw.webkit, wk);
})().catch(e => { console.error('FALHOU:', e); process.exit(1); });
