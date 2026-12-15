// O indice monta as miniaturas por JS, com caminho relativo
// (`fl-shots/p1_desktop_escuro.png`). Quando o HTML viaja sozinho pro Rafa a
// pasta de prints fica pra tras e todas as miniaturas aparecem em branco.
// Aqui as 10 imagens (5 propostas x 2 temas) viram data: URI dentro do
// proprio arquivo — encolhidas e em JPEG, senao o indice passaria de 2MB.
const fs = require('fs');
const path = require('path');
const pw = require('playwright-core');
const EXE = path.join(process.env.USERPROFILE, 'AppData/Local/ms-playwright/chromium-1232/chrome-win64/chrome.exe');

const DIR = __dirname;
const INDICE = path.join(DIR, 'PROPOSTAS_FLUTUANTE.html');

(async () => {
  let html = fs.readFileSync(INDICE, 'utf8');
  // roda de novo por cima: tira a tabela antiga antes de escrever a nova
  html = html.replace(/const IMGS=\{[\s\S]*?\};\r?\n/, '');

  const browser = await pw.chromium.launch({ executablePath: EXE });
  const page = await browser.newPage();

  const encolhe = async (abs) => {
    const b64 = fs.readFileSync(abs).toString('base64');
    return page.evaluate(async (dados) => {
      const img = new Image();
      img.src = 'data:image/png;base64,' + dados;
      await img.decode();
      const esc = Math.min(1, 1280 / img.width);
      const c = document.createElement('canvas');
      c.width = Math.round(img.width * esc);
      c.height = Math.round(img.height * esc);
      const ctx = c.getContext('2d');
      ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, c.width, c.height);
      ctx.drawImage(img, 0, 0, c.width, c.height);
      return c.toDataURL('image/jpeg', 0.8);
    }, b64);
  };

  const IMGS = { claro: [], escuro: [] };
  for (const tema of ['claro', 'escuro']) {
    for (let n = 1; n <= 5; n++) {
      const abs = path.join(DIR, 'fl-shots', `p${n}_desktop_${tema}.png`);
      if (!fs.existsSync(abs)) { console.log('  FALTA:', abs); IMGS[tema].push(''); continue; }
      const d = await encolhe(abs);
      console.log(`  p${n}_${tema}: ${(fs.statSync(abs).size / 1024) | 0}KB -> ${(d.length / 1024) | 0}KB`);
      IMGS[tema].push(d);
    }
  }
  await browser.close();

  // injeta a tabela de imagens e troca as duas montagens de src por ela
  const decl = 'const IMGS=' + JSON.stringify(IMGS) + ';\nconst PROPS = [';
  html = html.replace('const PROPS = [', decl);
  html = html.replace('<img src="fl-shots/p${p.n}_desktop_escuro.png" alt="">',
                      '<img src="${IMGS.escuro[i]}" alt="">');
  html = html.replace('im.src = `fl-shots/p${i + 1}_desktop_${t}.png`;',
                      'im.src = IMGS[t][i];');

  fs.writeFileSync(INDICE, html, 'utf8');
  console.log('indice regravado:', ((fs.statSync(INDICE).size / 1024) | 0) + 'KB');
  const sobrou = [...html.matchAll(/src="(?!data:|\$\{)([^"]+)"/g)].map(m => m[1]);
  console.log('imagens externas que sobraram:', sobrou.length ? sobrou : 'nenhuma');
})().catch(e => { console.error('FALHOU:', e); process.exit(1); });
