const path = require('path');
const pw = require('playwright-core');

async function roda(nome, browserType, exePath) {
  console.log(`\n========== ${nome} ==========`);
  const browser = await browserType.launch({ executablePath: exePath });
  const context = await browser.newContext({ viewport: { width: 900, height: 600 } });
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
  await page.evaluate(() => {
    folders.length = 0;
    folders.push({ id: 'f_a', name: 'Raiz', color: '#10b981', parentId: null });
    folders.push({ id: 'f_a_sub', name: 'Sub', color: '#10b981', parentId: 'f_a' });
    folders.push({ id: 'f_b', name: 'Pasta B', color: '#eab308', parentId: null });
    saveFolders(); renderFolders(); folderExpanded.add('f_a'); saveFolders(); renderFolders();
    selectFolder('f_a');
  });
  await page.waitForTimeout(300);

  const clicaDot = async (fid) => {
    return page.evaluate((fid) => {
      const elm = document.querySelector(`.folder-item[data-fid="${fid}"]`);
      const btn = elm.querySelector('.folder-dot-btn');
      const r = btn.getBoundingClientRect();
      const opts = { bubbles: true, clientX: r.left + r.width / 2, clientY: r.top + r.height / 2, button: 0, pointerId: 1, pointerType: 'mouse' };
      btn.dispatchEvent(new PointerEvent('pointerdown', opts));
      btn.dispatchEvent(new PointerEvent('pointerup', opts));
    }, fid);
  };

  console.log('1) Pasta B (NAO ativa): clique real, cascata pra familia, varredura na linha');
  await clicaDot('f_b'); // amarelo -> amarelo+contorno
  await page.waitForTimeout(700);
  await clicaDot('f_b'); // contorno -> azul (cor real muda)
  await page.waitForTimeout(60);
  const midB = await page.evaluate(() => {
    const elm = document.querySelector('.folder-item[data-fid="f_b"]');
    const v = elm.querySelector('.folder-fx-varre');
    return { temCam: !!elm.querySelector('.folder-fx-cam'), vScale: v ? getComputedStyle(v).transform : null };
  });
  console.log('  no meio da animacao (60ms):', JSON.stringify(midB), '-- deve ter cam e transform != identidade/zero');
  await page.waitForTimeout(950);
  const endB = await page.evaluate(() => {
    const elm = document.querySelector('.folder-item[data-fid="f_b"]');
    const f = folders.find(f=>f.id==='f_b');
    return { temCam: !!elm.querySelector('.folder-fx-cam'), bg: elm.style.background, cor: f.color, contorno: !!f.contorno };
  });
  console.log('  depois de terminar (~1010ms):', JSON.stringify(endB), '-- cam deve ter sumido, bg deve bater com contorno');

  console.log('\n1b) Mais um clique: sai do contorno (liga->desliga). bg tem que voltar a ficar em branco, nao preso na cor velha');
  await clicaDot('f_b');
  await page.waitForTimeout(950);
  const semContorno = await page.evaluate(() => {
    const elm = document.querySelector('.folder-item[data-fid="f_b"]');
    const f = folders.find(f=>f.id==='f_b');
    return { temCam: !!elm.querySelector('.folder-fx-cam'), bg: elm.style.background, contorno: !!f.contorno };
  });
  console.log('  ', JSON.stringify(semContorno), '-- bg deve ser "" e contorno false');

  console.log('\n2) Cliques rapidos (mais rapido que a animacao) na Pasta B: nao pode sobrar lixo');
  for (let i = 0; i < 6; i++) { await clicaDot('f_b'); await page.waitForTimeout(70); }
  await page.waitForTimeout(900);
  const lixo = await page.evaluate(() => {
    const elm = document.querySelector('.folder-item[data-fid="f_b"]');
    return { camsSobrando: elm.querySelectorAll('.folder-fx-cam').length };
  });
  console.log('  sobras (deve ser 0):', JSON.stringify(lixo));

  console.log('\n3) Cascata de familia: Raiz (ativa) muda cor -> Sub acompanha');
  await clicaDot('f_a'); // troca real na ativa
  await page.waitForTimeout(700);
  const familia = await page.evaluate(() => ({
    raiz: folders.find(f=>f.id==='f_a').color,
    sub: folders.find(f=>f.id==='f_a_sub').color,
    iguais: folders.find(f=>f.id==='f_a').color === folders.find(f=>f.id==='f_a_sub').color,
  }));
  console.log('  ', JSON.stringify(familia));

  console.log('\nerros de pagina/console:', erros.length ? JSON.stringify(erros) : '(nenhum)');
  await browser.close();
}

(async () => {
  const chromiumExe = path.join(process.env.USERPROFILE, 'AppData/Local/ms-playwright/chromium-1232/chrome-win64/chrome.exe');
  const webkitExe = path.join(process.env.USERPROFILE, 'AppData/Local/ms-playwright/webkit-2336/Playwright.exe');
  await roda('CHROMIUM', pw.chromium, chromiumExe);
  await roda('WEBKIT', pw.webkit, webkitExe);
})().catch(e => { console.error('FALHOU:', e); process.exit(1); });
