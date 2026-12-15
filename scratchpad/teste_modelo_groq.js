const path = require('path');
const pw = require('playwright-core');

async function roda(nome, tipo, exe) {
  console.log('\n========== ' + nome + ' ==========');
  const b = await tipo.launch({ executablePath: exe });
  const c = await b.newContext({ viewport: { width: 1280, height: 860 } });
  await c.addInitScript(() => {
    localStorage.setItem('vox_mic_granted', '1'); localStorage.setItem('vox_onboarded', '1');
    localStorage.setItem('vox_intro_seen', '1');
  });
  const page = await c.newPage();
  const erros = [];
  page.on('pageerror', e => erros.push('pageerror: ' + e.message));
  page.on('console', m => { if (m.type() === 'error') erros.push('console: ' + m.text().slice(0, 140)); });
  await page.goto('http://localhost:8010/index.html', { waitUntil: 'domcontentloaded' });
  await page.waitForTimeout(1500);

  console.log('1) modelo padrao do Groq (cfg nova, sem nada salvo) nao e mais o aposentado');
  console.log('   ', JSON.stringify(await page.evaluate(() => {
    const tgt = _txtAITargets('groq');
    return { cfgPadrao: cfg.txtModelGroq, aposentado70b: cfg.txtModelGroq === 'llama-3.3-70b-versatile', aposentado8b: cfg.txtModelGroq === 'llama-3.1-8b-instant' };
  })));

  console.log('2) as opcoes do <select> na tela de Configuracoes nao oferecem mais o modelo morto');
  console.log('   ', JSON.stringify(await page.evaluate(() => {
    const opts = [...document.querySelectorAll('#txtModelGroq option')].map(o => o.value);
    return { opcoes: opts, temAposentado: opts.some(v => v === 'llama-3.3-70b-versatile' || v === 'llama-3.1-8b-instant') };
  })));

  console.log('3) erro de "modelo aposentado" da Groq agora vira mensagem clara, nao a generica');
  console.log('   ', JSON.stringify(await page.evaluate(() => {
    const tgt = { name: 'Groq' };
    const erroBruto = new Error('The model `llama-3.3-70b-versatile` has been decommissioned and is no longer supported');
    const amigavel = _friendlyAIError(erroBruto, tgt);
    return { mensagem: amigavel.message, ehAGenerica: amigavel.message.includes('não respondeu corretamente') };
  })));

  console.log('4b) quem ja tinha o modelo morto SALVO em vox_cfg tambem e migrado ao carregar');
  console.log('   ', JSON.stringify(await page.evaluate(() => {
    localStorage.setItem('vox_cfg', JSON.stringify({ txtModelGroq: 'llama-3.3-70b-versatile' }));
    loadCfg();
    const migrado70b = cfg.txtModelGroq;
    localStorage.setItem('vox_cfg', JSON.stringify({ txtModelGroq: 'llama-3.1-8b-instant' }));
    loadCfg();
    const migrado8b = cfg.txtModelGroq;
    return { migrado70b, migrado8b, selectReflete: document.getElementById('txtModelGroq').value === migrado8b };
  })));

  console.log('4) as outras classificacoes de erro continuam funcionando (nao quebrou nada)');
  console.log('   ', JSON.stringify(await page.evaluate(() => {
    const tgt = { name: 'Groq' };
    const rede = _friendlyAIError(new Error('failed to fetch'), tgt).message;
    const chave = _friendlyAIError(new Error('401 unauthorized'), tgt).message;
    const credito = _friendlyAIError(new Error('insufficient_quota billing'), tgt).message;
    const generico = _friendlyAIError(new Error('something truly unexpected happened'), tgt).message;
    return {
      redeCerta: rede.includes('Não conseguimos falar'),
      chaveCerta: chave.includes('não foi aceita'),
      creditoCerta: credito.includes('créditos'),
      genericoAindaExiste: generico.includes('não respondeu corretamente')
    };
  })));

  console.log('  erros:', erros.length ? JSON.stringify(erros.slice(0, 6)) : '(nenhum)');
  await b.close();
  return erros.length;
}

(async () => {
  const ch = path.join(process.env.USERPROFILE, 'AppData/Local/ms-playwright/chromium-1232/chrome-win64/chrome.exe');
  const wk = path.join(process.env.USERPROFILE, 'AppData/Local/ms-playwright/webkit-2336/Playwright.exe');
  let e = 0;
  e += await roda('CHROMIUM', pw.chromium, ch);
  e += await roda('WEBKIT', pw.webkit, wk);
  console.log('\n>>> erros:', e);
  if (e) process.exit(1);
})().catch(e => { console.error('FALHOU:', e); process.exit(1); });
