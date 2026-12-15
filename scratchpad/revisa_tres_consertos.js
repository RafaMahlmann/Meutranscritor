const path = require('path');
const pw = require('playwright-core');

async function roda(nome, browserType, exePath) {
  console.log(`\n========== ${nome} ==========`);
  const browser = await browserType.launch({ executablePath: exePath });
  const context = await browser.newContext({ viewport: { width: 1200, height: 900 } });
  await context.addInitScript(() => {
    localStorage.setItem('vox_mic_granted', '1');
    localStorage.setItem('vox_onboarded', '1');
    localStorage.setItem('vox_intro_seen', '1');
  });
  const page = await context.newPage();
  const erros = [];
  page.on('pageerror', e => erros.push('pageerror: ' + e.message));
  page.on('console', m => { if (m.type() === 'error') erros.push('console: ' + m.text()); });

  await page.goto('http://localhost:8010/index.html');
  await page.waitForTimeout(400);

  console.log('1) Calendario: nota "aconteceu" planta na hora real (dt menos duracao do audio)');
  const r1 = await page.evaluate(() => {
    folders.length = 0;
    folders.push({ id: 'f_x', name: 'Teste', color: '#4885df', parentId: null });
    const hj = new Date();
    const inicioReal = new Date(hj); inicioReal.setHours(14, 0, 0, 0);
    const durSegs = 5 * 60; // 5 minutos de audio
    const dtArquivamento = new Date(inicioReal.getTime() + durSegs * 1000); // 14:05
    const id = addCard('reuniao de teste', null, 0, 'texto', '', true, null, dtArquivamento.toISOString(), [], '', 'livre', false, 'f_x');
    document.getElementById(id).dataset.durAudio = String(durSegs);
    saveHistory(); renderFolders();
    abrirCalendario();
    _calAbrirDia(_calChave(hj));
    const ev = document.querySelector(`#calDiaEventos .cal-ev[data-cid="${id}"]`);
    return {
      achou: !!ev,
      min: ev ? +ev.dataset.min : null,
      esperado: 14 * 60, // 14:00, nao 14:05 -- confirma que descontou os 5min de audio
      temClasseAconteceu: ev ? ev.classList.contains('aconteceu') : null,
      tooltip: ev ? ev.title : null
    };
  });
  console.log('  ', JSON.stringify(r1), '-- min deve bater com esperado (14:00 = 840), temClasseAconteceu:true, tooltip com "aconteceu"');

  console.log('\n2) AssemblyAI nunca entra na lista automatica de IA de texto');
  const r2 = await page.evaluate(() => {
    cfg.apiKeyGroq = ''; cfg.apiKey = ''; cfg.txtBaseUrl = '';
    cfg.apiKeyAssembly = 'sk-assembly-fake';
    const semNadaMaisConfig = _txtAITargets('auto').map(t => t.pv);
    cfg.apiKeyGroq = 'sk-groq-fake';
    const comGroqTambem = _txtAITargets('auto').map(t => t.pv);
    return { semNadaMaisConfig, comGroqTambem };
  });
  console.log('  ', JSON.stringify(r2), '-- esperado: semNadaMaisConfig:[], comGroqTambem:["groq"] (nunca "assembly")');

  console.log('\n3) Indicador de "transcrevendo" aparece por cima do Orbita, do Fluxograma, do Calendario e do Chat');
  const r3 = await page.evaluate(async () => {
    const resultados = {};
    // Orbita
    abrirOrbital();
    await new Promise(r => setTimeout(r, 300));
    isProc = true; setStatus('Transcrevendo…', 'proc');
    resultados.orbita = {
      pillOn: document.getElementById('ibarProcFlutuante').classList.contains('on'),
      ibarZ: getComputedStyle(document.querySelector('.ibar')).zIndex,
      mapaZ: getComputedStyle(document.getElementById('orbOverlay')).zIndex
    };
    isProc = false; setStatus('Pronto', 'ready');
    fecharOrbital();
    await new Promise(r => setTimeout(r, 200));

    // Fluxograma
    abrirFluxograma();
    await new Promise(r => setTimeout(r, 300));
    isProc = true; setStatus('Transcrevendo…', 'proc');
    resultados.fluxograma = {
      pillOn: document.getElementById('ibarProcFlutuante').classList.contains('on'),
      ibarZ: getComputedStyle(document.querySelector('.ibar')).zIndex,
      mapaZ: getComputedStyle(document.getElementById('fcOverlay')).zIndex
    };
    isProc = false; setStatus('Pronto', 'ready');
    fecharFluxograma();
    await new Promise(r => setTimeout(r, 200));

    // Calendario
    abrirCalendario();
    await new Promise(r => setTimeout(r, 300));
    isProc = true; setStatus('Transcrevendo…', 'proc');
    resultados.calendario = {
      pillOn: document.getElementById('ibarProcFlutuante').classList.contains('on'),
      ibarZ: getComputedStyle(document.querySelector('.ibar')).zIndex,
      mapaZ: getComputedStyle(document.getElementById('calOverlay')).zIndex
    };
    isProc = false; setStatus('Pronto', 'ready');
    fecharCalendario();
    await new Promise(r => setTimeout(r, 200));

    // Chat (Modo Conversa)
    cfg.apiKeyGroq = 'sk-groq-fake'; cfg.provider = 'groqwhisper';
    const card = document.querySelector('#cardsList .card:not(.proc-card)');
    openConversaMode(card.id);
    await new Promise(r => setTimeout(r, 300));
    isProc = true; setStatus('Transcrevendo…', 'proc');
    resultados.chat = {
      temOverlay: !!document.getElementById('cchat-overlay'),
      pillOn: document.getElementById('ibarProcFlutuante').classList.contains('on'),
      ibarZ: getComputedStyle(document.querySelector('.ibar')).zIndex,
      chatZ: getComputedStyle(document.getElementById('cchat-overlay')).zIndex
    };
    isProc = false; setStatus('Pronto', 'ready');
    closeConversaMode(card.id);
    await new Promise(r => setTimeout(r, 200));

    // Fora de qualquer tela cheia: a pilula NAO deve aparecer (o cabecalho normal ja mostra)
    isProc = true; setStatus('Transcrevendo…', 'proc');
    resultados.telaNormal = { pillOn: document.getElementById('ibarProcFlutuante').classList.contains('on') };
    isProc = false; setStatus('Pronto', 'ready');

    return resultados;
  });
  console.log('  ', JSON.stringify(r3, null, 1));
  const check = (o, mapaZKey) => o.pillOn === true && parseInt(o.ibarZ) > parseInt(o[mapaZKey]);
  console.log('   Orbita ok:', check(r3.orbita, 'mapaZ'));
  console.log('   Fluxograma ok:', check(r3.fluxograma, 'mapaZ'));
  console.log('   Calendario ok:', check(r3.calendario, 'mapaZ'));
  console.log('   Chat ok:', r3.chat.temOverlay && check(r3.chat, 'chatZ'));
  console.log('   Tela normal (pilula deve ficar ESCONDIDA):', r3.telaNormal.pillOn === false);

  console.log('\nerros de console/pagina:', erros.length ? JSON.stringify(erros.slice(0, 15)) : '(nenhum)');
  await browser.close();
}

(async () => {
  const chromiumExe = path.join(process.env.USERPROFILE, 'AppData/Local/ms-playwright/chromium-1232/chrome-win64/chrome.exe');
  const webkitExe = path.join(process.env.USERPROFILE, 'AppData/Local/ms-playwright/webkit-2336/Playwright.exe');
  await roda('CHROMIUM', pw.chromium, chromiumExe);
  await roda('WEBKIT', pw.webkit, webkitExe);
})().catch(e => { console.error('FALHOU:', e); process.exit(1); });
