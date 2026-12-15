// Revisão independente do Plano 20 (armazenamento duravel) - script MEU.
// Foco pesado na Etapa 4 (OPFS) por ser a de maior risco de perda de dado.
const path = require('path');
const pw = require('playwright-core');

async function roda(nome, browserType, exePath) {
  console.log(`\n========== ${nome} ==========`);
  const browser = await browserType.launch({ executablePath: exePath, headless: true });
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
  await page.goto('http://127.0.0.1:8010/index.html', { waitUntil: 'domcontentloaded' });
  await page.waitForTimeout(400);

  console.log('0) Backup completo: dicionario/regras/tags/stats vao e voltam (exportProject/_restoreProject DE VERDADE)');
  const r0 = await page.evaluate(async () => {
    localStorage.setItem('vox_personal_dict', JSON.stringify(['palavraTeste']));
    localStorage.setItem('vox_learned_rules', JSON.stringify(['regraTeste']));
    localStorage.setItem('vox_tag_nomes', JSON.stringify(['tagTeste']));
    stats.count = 999; updateStats();
    let jsonCapturado = null;
    const dlOriginal = window.dl;
    window.dl = (conteudo) => { jsonCapturado = conteudo; };
    await exportProject();
    window.dl = dlOriginal;
    const backup = JSON.parse(jsonCapturado);
    const antes = {dict:localStorage.getItem('vox_personal_dict'), rules:localStorage.getItem('vox_learned_rules'), tags:localStorage.getItem('vox_tag_nomes')};
    localStorage.removeItem('vox_personal_dict'); localStorage.removeItem('vox_learned_rules'); localStorage.removeItem('vox_tag_nomes');
    stats.count = 0; updateStats();
    await _restoreProject(backup);
    await new Promise(r=>setTimeout(r,150));
    return {
      backupTinhaOsCampos: !!(backup.personalDict && backup.learnedRules && backup.tagNomes),
      dictVoltou: localStorage.getItem('vox_personal_dict') === antes.dict,
      rulesVoltou: localStorage.getItem('vox_learned_rules') === antes.rules,
      tagsVoltou: localStorage.getItem('vox_tag_nomes') === antes.tags,
      statsEmMemoriaAtualizou: stats.count === 999
    };
  });
  console.log('  ', JSON.stringify(r0), '-- todos devem ser true');

  console.log('\n1) OPFS disponivel? e chave nova nasce com prefixo certo');
  const r1 = await page.evaluate(() => {
    const temOpfs = typeof _temOpfs === 'function' ? _temOpfs() : null;
    const chave = typeof _imgNovaChave === 'function' ? _imgNovaChave() : null;
    return { temOpfs, chave, prefixoBate: chave ? chave.startsWith(temOpfs ? 'opfs_' : 'img_') : null };
  });
  console.log('  ', JSON.stringify(r1));

  console.log('\n2) Foto nova: grava, confere no OPFS de verdade (nao so via abstracao), le de volta igual');
  const r2 = await page.evaluate(async () => {
    if (!_temOpfs()) return { pulado: 'sem OPFS neste motor' };
    const bytes = new Uint8Array(50000); for (let i=0;i<bytes.length;i++) bytes[i]=i%256;
    const blob = new Blob([bytes], {type:'image/png'});
    const chave = await imgSalvar(blob, 10, 10);
    // confere DIRETO no OPFS, sem passar pela abstracao do app
    const root = await navigator.storage.getDirectory();
    let existeNoOpfsDeVerdade = false, tamanhoBate = false;
    try {
      const fh = await root.getFileHandle(chave);
      const f = await fh.getFile();
      existeNoOpfsDeVerdade = true;
      tamanhoBate = f.size === bytes.length;
    } catch(e) {}
    const blobLido = await imgCarregar(chave);
    const bufLido = new Uint8Array(await blobLido.arrayBuffer());
    let conteudoBate = bufLido.length === bytes.length;
    if (conteudoBate) for (let i=0;i<bufLido.length;i+=997) if (bufLido[i]!==bytes[i]) { conteudoBate=false; break; }
    await imgApagar(chave);
    let apagouDeVerdade = false;
    try { await root.getFileHandle(chave); } catch(e) { apagouDeVerdade = true; }
    return { chave, existeNoOpfsDeVerdade, tamanhoBate, conteudoBate, apagouDeVerdade };
  });
  console.log('  ', JSON.stringify(r2), '-- (se nao pulado) todos true');

  console.log('\n3) FALHA FORÇADA na escrita do OPFS -> cai pro IndexedDB, ZERO perda');
  const r3 = await page.evaluate(async () => {
    if (!_temOpfs()) return { pulado: 'sem OPFS neste motor' };
    // quebra a escrita de propósito, sem tocar na leitura/apagar
    const original = window._opfsEscrever;
    window._opfsEscrever = () => Promise.reject(new Error('falha simulada de proposito'));
    const bytes = new Uint8Array([9,8,7,6,5]);
    const blob = new Blob([bytes], {type:'image/png'});
    const chave = await imgSalvar(blob, 1, 1); // deve cair pro IndexedDB mesmo assim
    window._opfsEscrever = original; // restaura
    const blobLido = await imgCarregar(chave); // precisa achar via fallback
    const bufLido = blobLido ? new Uint8Array(await blobLido.arrayBuffer()) : null;
    const recuperouTudo = bufLido && bufLido.length===5 && [...bufLido].every((v,i)=>v===bytes[i]);
    // confirma que NAO foi pro OPFS (a escrita falhou de proposito)
    const root = await navigator.storage.getDirectory();
    let foiParaOpfsMesmoAssim = false;
    try { await root.getFileHandle(chave); foiParaOpfsMesmoAssim = true; } catch(e) {}
    await imgApagar(chave);
    return { chave, recuperouTudo, foiParaOpfsMesmoAssim };
  });
  console.log('  ', JSON.stringify(r3), '-- (se nao pulado) recuperouTudo=true, foiParaOpfsMesmoAssim=false');

  console.log('\n4) Restaurar backup com foto "opfs_" NUM APARELHO SEM OPFS -> cai pro IndexedDB e continua legivel');
  const r4 = await page.evaluate(async () => {
    // Se este motor JA não tem OPFS (ex.: WebKit local), o cenário já está
    // naturalmente montado — não precisa fingir nada, só confirmar que uma
    // chave "opfs_" vinda de fora funciona aqui do mesmo jeito.
    // Se este motor TEM OPFS (ex.: Chromium), simula a ausência de forma
    // segura: sobrescreve _temOpfs (função do próprio app), não o navigator.
    let restaurar = null;
    if (typeof _temOpfs === 'function' && _temOpfs()) {
      const orig = window._temOpfs;
      window._temOpfs = () => false;
      restaurar = () => { window._temOpfs = orig; };
    }
    const bytes = new Uint8Array([1,1,2,3,5,8]);
    const blob = new Blob([bytes], {type:'image/png'});
    const chaveDoBackup = 'opfs_simulada_'+Date.now();
    const chaveSalva = await imgSalvar(blob, 1, 1, chaveDoBackup);
    const lido = await imgCarregar(chaveSalva);
    const bufLido = lido ? new Uint8Array(await lido.arrayBuffer()) : null;
    const recuperou = bufLido && bufLido.length===6 && [...bufLido].every((v,i)=>v===bytes[i]);
    await imgApagar(chaveSalva);
    if (restaurar) restaurar();
    return { chaveSalva, mesmaChave: chaveSalva===chaveDoBackup, recuperou };
  });
  console.log('  ', JSON.stringify(r4), '-- todos devem ser true');

  console.log('\n5) Etapa 1: gatilho de 3 notas + persist() + convite (nao dispara antes da 3a)');
  const r5 = await page.evaluate(async () => {
    localStorage.removeItem('vox_storage_persisted');
    localStorage.removeItem('vox_convite_recusado');
    addCard('nota 1', null, 0, 'texto', 'whisper');
    addCard('nota 2', null, 0, 'texto', 'whisper');
    const antesDe3 = document.querySelector('.convite')?.offsetParent !== null;
    addCard('nota 3', null, 0, 'texto', 'whisper');
    await new Promise(r=>setTimeout(r,200));
    const persistFoiChamado = localStorage.getItem('vox_storage_persisted') !== null;
    return { antesDe3, persistFoiChamado };
  });
  console.log('  ', JSON.stringify(r5), '-- antesDe3 deve ser false, persistFoiChamado deve ser true');

  console.log('\n6) Etapa 2: lembrete de backup respeita "nao lembrar mais"');
  const r6 = await page.evaluate(() => {
    localStorage.setItem('vox_last_backup', new Date(Date.now()-8*86400000).toISOString());
    localStorage.removeItem('vox_lembrete_backup_off');
    if (typeof _voxCheckLembreteBackup === 'function') _voxCheckLembreteBackup();
    const apareceu1 = !!document.querySelector('.lembrete');
    localStorage.setItem('vox_lembrete_backup_off', '1');
    document.querySelector('.lembrete')?.remove();
    if (typeof _voxCheckLembreteBackup === 'function') _voxCheckLembreteBackup();
    const naoApareceu2 = !document.querySelector('.lembrete');
    return { apareceu1, naoApareceu2 };
  });
  console.log('  ', JSON.stringify(r6), '-- ambos devem ser true');

  console.log('\nerros de console/página:', erros.length ? JSON.stringify(erros.slice(0, 15)) : '(nenhum)');
  await browser.close();
}

(async () => {
  const chromiumExe = path.join(process.env.USERPROFILE, 'AppData/Local/ms-playwright/chromium-1232/chrome-win64/chrome.exe');
  const webkitExe = path.join(process.env.USERPROFILE, 'AppData/Local/ms-playwright/webkit-2336/Playwright.exe');
  await roda('CHROMIUM', pw.chromium, chromiumExe);
  await roda('WEBKIT', pw.webkit, webkitExe);
})().catch(e => { console.error('FALHOU:', e); process.exit(1); });
