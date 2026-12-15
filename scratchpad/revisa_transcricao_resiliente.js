const path = require('path');
const pw = require('playwright-core');

async function roda(nome, browserType, exePath) {
  console.log(`\n========== ${nome} ==========`);
  const browser = await browserType.launch({ executablePath: exePath });
  const context = await browser.newContext({ viewport: { width: 1200, height: 800 } });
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

  console.log('1) txChunk: reconecta depois de falha de rede (fetch lançando erro)');
  const r1 = await page.evaluate(async () => {
    let chamadas = 0;
    const origFetch = window.fetch;
    window.fetch = async (...args) => {
      chamadas++;
      if (chamadas < 3) throw new TypeError('Failed to fetch'); // simula queda de rede
      return new Response('texto transcrito com sucesso', { status: 200 });
    };
    cfg.provider = 'whisper'; cfg.apiKey = 'sk-teste-fake';
    let resultado, erro;
    const t0 = Date.now();
    try { resultado = await txChunk(new File(['x'], 'p1.wav'), 'sk-teste-fake'); }
    catch (e) { erro = e.message; }
    const dt = Date.now() - t0;
    window.fetch = origFetch;
    return { chamadas, resultado, erro, dt };
  });
  console.log('  ', JSON.stringify(r1), '-- esperado: chamadas:3, resultado com texto, sem erro, dt>=~4500ms (backoff 1,5s+3s)');

  console.log('\n2) txChunk: desiste depois do maximo de tentativas e da mensagem clara');
  const r2 = await page.evaluate(async () => {
    const origFetch = window.fetch;
    let chamadas = 0;
    window.fetch = async () => { chamadas++; return new Response(JSON.stringify({ error: { message: 'erro interno' } }), { status: 500 }); };
    cfg.provider = 'whisper'; cfg.apiKey = 'sk-teste-fake';
    let erro;
    try { await txChunk(new File(['x'], 'p1.wav'), 'sk-teste-fake'); }
    catch (e) { erro = e.message; }
    window.fetch = origFetch;
    return { chamadas, erro };
  });
  console.log('  ', JSON.stringify(r2), '-- esperado: chamadas:4 (MAX), erro definido (nao trava para sempre)');

  console.log('\n3) txChunk: timeout aborta e tenta de novo (nao fica esperando pra sempre)');
  const r3 = await page.evaluate(async () => {
    const origFetch = window.fetch;
    let chamadas = 0;
    window.fetch = async (url, opts) => {
      chamadas++;
      if (chamadas === 1) {
        // nunca resolve nem rejeita sozinho -- só o abort do timeout deve tirar isso do ar
        return new Promise((resolve, reject) => {
          opts.signal.addEventListener('abort', () => reject(new DOMException('aborted', 'AbortError')));
        });
      }
      return new Response('ok depois do timeout', { status: 200 });
    };
    // reduz o timeout só pra este teste não levar 90s de verdade
    const origSetTimeout = window.setTimeout;
    let capturouTimeoutGrande = false;
    window.setTimeout = (fn, ms, ...rest) => {
      if (ms === 90000) { capturouTimeoutGrande = true; return origSetTimeout(fn, 50, ...rest); } // acelera o abort pro teste
      return origSetTimeout(fn, ms, ...rest);
    };
    cfg.provider = 'whisper'; cfg.apiKey = 'sk-teste-fake';
    let resultado, erro;
    try { resultado = await txChunk(new File(['x'], 'p1.wav'), 'sk-teste-fake'); }
    catch (e) { erro = e.message; }
    window.fetch = origFetch; window.setTimeout = origSetTimeout;
    return { chamadas, resultado, erro, capturouTimeoutGrande };
  });
  console.log('  ', JSON.stringify(r3), '-- esperado: capturouTimeoutGrande:true, chamadas:2, resultado com texto (recuperou depois do abort)');

  console.log('\n4) splitChunks: bloco que falha no meio preserva os anteriores via err.partial');
  const r4 = await page.evaluate(async () => {
    // CHUNK_SEC é `const` de topo de escopo -- não dá pra sobrescrever via
    // window (é uma lexical binding, não uma propriedade redefinível). Em vez
    // de tentar trapacear a constante, gera um WAV de verdade mais longo que
    // ela (800s > 600s = CHUNK_SEC real): isso já produz 2 blocos sozinho.
    // É só silêncio (zeros), então decodeAudioData é rápido mesmo em ~25MB.
    function wavSilencio(segundos, sr) {
      const n = segundos * sr;
      const buf = new ArrayBuffer(44 + n * 2), v = new DataView(buf);
      const ws = (o, s) => { for (let i = 0; i < s.length; i++) v.setUint8(o + i, s.charCodeAt(i)) };
      ws(0, 'RIFF'); v.setUint32(4, 36 + n * 2, true); ws(8, 'WAVE'); ws(12, 'fmt ');
      v.setUint32(16, 16, true); v.setUint16(20, 1, true); v.setUint16(22, 1, true); v.setUint32(24, sr, true);
      v.setUint32(28, sr * 2, true); v.setUint16(32, 2, true); v.setUint16(34, 16, true); ws(36, 'data'); v.setUint32(40, n * 2, true);
      return new Blob([buf], { type: 'audio/wav' });
    }
    let chamada = 0;
    const origTxChunk = window.txChunk;
    window.txChunk = async (file) => {
      chamada++;
      if (chamada === 1) return 'bloco um';
      if (chamada === 2) throw new Error('falha simulada no bloco dois');
      return 'bloco tres (nunca deveria chegar aqui)';
    };

    const blob = wavSilencio(800, 16000); // 800s > CHUNK_SEC (600s) real => 2 blocos
    const file = new File([blob], 'teste.wav', { type: 'audio/wav' });
    let resultado, erroPartial;
    try {
      resultado = await splitChunks(file, 'pid_teste', 'sk-fake');
    } catch (e) {
      erroPartial = e.partial || null;
    }

    window.txChunk = origTxChunk;
    return { chamadasTxChunk: chamada, resultadoCompletouSemErro: !!resultado, erroPartial };
  });
  console.log('  ', JSON.stringify(r4), '-- esperado: chamadasTxChunk:2, resultadoCompletouSemErro:false, erroPartial.text:"bloco um", doneChunks:1, totalChunks:2');

  console.log('\n5) doTranscribe: quando splitChunks falha parcialmente, cria CARD com o texto ja feito (nao perde nada)');
  const r5 = await page.evaluate(async () => {
    // 900s (15min) > CHUNK_SEC real (600s) => 2 blocos, E o WAV resultante
    // (900*16000*2 + 44 bytes ~= 28,8MB) já passa sozinho do teto de 24MB que
    // decide se doTranscribe entra no caminho de splitChunks.
    function wavSilencio(segundos, sr) {
      const n = segundos * sr;
      const buf = new ArrayBuffer(44 + n * 2), v = new DataView(buf);
      const ws = (o, s) => { for (let i = 0; i < s.length; i++) v.setUint8(o + i, s.charCodeAt(i)) };
      ws(0, 'RIFF'); v.setUint32(4, 36 + n * 2, true); ws(8, 'WAVE'); ws(12, 'fmt ');
      v.setUint32(16, 16, true); v.setUint16(20, 1, true); v.setUint16(22, 1, true); v.setUint32(24, sr, true);
      v.setUint32(28, sr * 2, true); v.setUint16(32, 2, true); v.setUint16(34, 16, true); ws(36, 'data'); v.setUint32(40, n * 2, true);
      return new Blob([buf], { type: 'audio/wav' });
    }
    let chamada = 0;
    const origTxChunk = window.txChunk;
    window.txChunk = async () => { chamada++; if (chamada === 1) return 'texto do bloco 1'; throw new Error('falha simulada no bloco 2'); };

    const fileGrande = new File([wavSilencio(900, 16000)], 'reuniao_longa.wav', { type: 'audio/wav' });

    const cardsAntes = document.querySelectorAll('#cardsList .card:not(.proc-card)').length;
    cfg.provider = 'whisper'; cfg.apiKey = 'sk-fake';
    await doTranscribe(fileGrande, 900, false, 'Reunião de teste', 'livre');
    await new Promise(r => setTimeout(r, 200));
    const cardsDepois = [...document.querySelectorAll('#cardsList .card:not(.proc-card)')];
    const novoCard = cardsDepois[0];
    const texto = novoCard ? novoCard.querySelector('textarea')?.value : null;

    window.txChunk = origTxChunk;
    return { chamadasTxChunk: chamada, cardsAntes, cardsDepois: cardsDepois.length, texto };
  });
  console.log('  ', JSON.stringify(r5), '-- esperado: chamadasTxChunk:2, cardsDepois = cardsAntes+1, texto contem "bloco 1" e o aviso de incompleta');

  console.log('\nerros de console/pagina:', erros.length ? JSON.stringify(erros.slice(0, 15)) : '(nenhum)');
  await browser.close();
}

(async () => {
  const chromiumExe = path.join(process.env.USERPROFILE, 'AppData/Local/ms-playwright/chromium-1232/chrome-win64/chrome.exe');
  const webkitExe = path.join(process.env.USERPROFILE, 'AppData/Local/ms-playwright/webkit-2336/Playwright.exe');
  await roda('CHROMIUM', pw.chromium, chromiumExe);
  await roda('WEBKIT', pw.webkit, webkitExe);
})().catch(e => { console.error('FALHOU:', e); process.exit(1); });
