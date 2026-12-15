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
    folders.push({ id: 'f_a', name: 'Pasta Ativa', color: '#10b981', parentId: null });
    folders.push({ id: 'f_b', name: 'Pasta B Fechada', color: '#eab308', parentId: null });
    saveFolders(); renderFolders(); selectFolder('f_a');
  });
  await page.waitForTimeout(300);

  const clicaDot = (fid) => page.evaluate((fid) => {
    const elm = document.querySelector(`.folder-item[data-fid="${fid}"]`);
    const btn = elm.querySelector('.folder-dot-btn');
    const r = btn.getBoundingClientRect();
    const opts = { bubbles: true, clientX: r.left + r.width / 2, clientY: r.top + r.height / 2, button: 0, pointerId: 1, pointerType: 'mouse' };
    btn.dispatchEvent(new PointerEvent('pointerdown', opts));
    btn.dispatchEvent(new PointerEvent('pointerup', opts));
  }, fid);

  console.log('1) Pasta B (fechada): nome da pasta continua LEGÍVEL (z-index) durante a varredura');
  await clicaDot('f_b'); await page.waitForTimeout(700);
  await clicaDot('f_b'); // cor real muda
  await page.waitForTimeout(60);
  const zcheck = await page.evaluate(() => {
    const elm = document.querySelector('.folder-item[data-fid="f_b"]');
    const nome = elm.querySelector('.folder-name');
    const cam = elm.querySelector('.folder-fx-cam');
    const jan = elm.querySelector('.folder-fx-jan');
    const tinta = elm.querySelector('.folder-fx-tinta');
    return {
      temJan: !!jan, temTinta: !!tinta,
      nomeZ: getComputedStyle(nome).zIndex, nomePos: getComputedStyle(nome).position,
      camZ: cam ? getComputedStyle(cam).zIndex : null,
      janTransform: jan ? getComputedStyle(jan).transform : null,
      tintaTransform: tinta ? getComputedStyle(tinta).transform : null,
      nomeTexto: nome.textContent,
    };
  });
  console.log('  ', JSON.stringify(zcheck), '-- nomeZ deve ser 2 > camZ 0; tinta parada (matrix a=1,e=1,f=0)');

  console.log('\n2) Progressão quadro a quadro (tem que sair de 0, nao pular pro fim)');
  await page.evaluate(() => { const f=folders.find(x=>x.id==='f_b'); f.color='#eab308'; delete f.contorno; saveFolders(); renderFolders(); });
  await page.waitForTimeout(200);
  await clicaDot('f_b'); // amarelo -> amarelo+contorno (real, sem risco de cair no "sem cor")
  const trace = await page.evaluate(async () => {
    const elm = document.querySelector('.folder-item[data-fid="f_b"]');
    const out = [];
    for (let i = 0; i < 8; i++) {
      await new Promise(r => requestAnimationFrame(r));
      const jan = elm.querySelector('.folder-fx-jan');
      out.push(jan ? getComputedStyle(jan).transform : '(sumiu)');
    }
    return out;
  });
  console.log('  transforms:', JSON.stringify(trace));

  console.log('\n3) Limpeza depois de terminar (440ms + ate 260ms de fade)');
  await page.waitForTimeout(800);
  const limpo = await page.evaluate(() => {
    const elm = document.querySelector('.folder-item[data-fid="f_b"]');
    return { temCam: !!elm.querySelector('.folder-fx-cam'), bg: elm.style.background };
  });
  console.log('  ', JSON.stringify(limpo));

  console.log('\n4) Cliques em rajada: zero sobra');
  for (let i = 0; i < 6; i++) { await clicaDot('f_b'); await page.waitForTimeout(70); }
  await page.waitForTimeout(900);
  const rajada = await page.evaluate(() => {
    const elm = document.querySelector('.folder-item[data-fid="f_b"]');
    return { cams: elm.querySelectorAll('.folder-fx-cam').length };
  });
  console.log('  ', JSON.stringify(rajada));

  console.log('\n5) Pasta ATIVA: mesma coisa, na plaqueta');
  await clicaDot('f_a'); await page.waitForTimeout(700);
  await clicaDot('f_a');
  await page.waitForTimeout(50);
  const ativa = await page.evaluate(() => {
    const pl = document.getElementById('folderPlaqueta');
    const jan = pl.querySelector('.folder-pl-jan');
    return { temJan: !!jan, janTransform: jan ? getComputedStyle(jan).transform : null };
  });
  console.log('  ', JSON.stringify(ativa));
  await page.waitForTimeout(700);

  console.log('\n6) Trocar de tema com pasta NAO ativa colorida: fundo tem que virar do tema novo (nao ficar preso)');
  await page.evaluate(() => { const f=folders.find(x=>x.id==='f_b'); f.color='#8b5cf6'; f.contorno=true; saveFolders(); renderFolders(); });
  await page.waitForTimeout(200);
  await page.evaluate(() => { setTheme('dark'); });
  await page.waitForTimeout(200);
  const escuro = await page.evaluate(() => {
    const elm = document.querySelector('.folder-item[data-fid="f_b"]');
    return { theme: document.documentElement.getAttribute('data-theme'), bg: elm.style.background };
  });
  console.log('  apos ir pro escuro:', JSON.stringify(escuro));
  await page.evaluate(() => { setTheme('light'); });
  await page.waitForTimeout(200);
  const claro = await page.evaluate(() => {
    const elm = document.querySelector('.folder-item[data-fid="f_b"]');
    return { theme: document.documentElement.getAttribute('data-theme'), bg: elm.style.background };
  });
  console.log('  apos voltar pro claro:', JSON.stringify(claro), '-- os dois bg devem ser DIFERENTES entre si e nao vazios');

  console.log('\nerros:', erros.length ? JSON.stringify(erros) : '(nenhum)');
  await page.screenshot({ path: `scratchpad/revisa-${nome.toLowerCase()}-light.png` });
  await browser.close();
}

(async () => {
  const chromiumExe = path.join(process.env.USERPROFILE, 'AppData/Local/ms-playwright/chromium-1232/chrome-win64/chrome.exe');
  const webkitExe = path.join(process.env.USERPROFILE, 'AppData/Local/ms-playwright/webkit-2336/Playwright.exe');
  await roda('CHROMIUM', pw.chromium, chromiumExe);
  await roda('WEBKIT', pw.webkit, webkitExe);
})().catch(e => { console.error('FALHOU:', e); process.exit(1); });
