const fs = require('fs'), path = require('path');
const DIR = __dirname;
const OUT = path.join(DIR, '..');
const base = f => fs.readFileSync(path.join(DIR, f), 'utf8');
const BASE_CSS = base('base.css'), BASE_HTML = base('base.html'), BASE_JS = base('base.js');

const props = JSON.parse(base('propostas.json'));
props.forEach(p => {
  const k = 'p' + p.n;
  const css = fs.existsSync(path.join(DIR, k + '.css')) ? base(k + '.css') : '';
  const js = base(k + '.js');
  const extra = fs.existsSync(path.join(DIR, k + '.html')) ? base(k + '.html') : '';
  const [slotPalco, slotCena, barraExtra] = (() => {
    const m = { palco: '', cena: '', barra: '' };
    extra.split(/^@@(\w+)$/m).forEach((v, i, a) => { if (i % 2 === 1) m[v] = a[i + 1] || '' });
    return [m.palco, m.cena, m.barra];
  })();
  let html = BASE_HTML
    .replace('__TITULO__', p.titulo)
    .replace('__COMO__', p.como)
    .replace('__MOV__', p.mov)
    .replace('__CUSTO__', p.custo)
    .replace('<!--SLOT_PALCO-->', slotPalco)
    .replace('<!--SLOT_CENA-->', slotCena)
    .replace('<span id="barraExtra"></span>', barraExtra || '<span id="barraExtra"></span>');
  const doc = `<!doctype html>
<html lang="pt-BR"><head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>${p.n}. ${p.titulo} — Vox</title>
<style>
${BASE_CSS}
/* ══════════ ${p.titulo} ══════════ */
${css}
</style></head>
<body data-tema="escuro">
${html}
<script>
var API={notasAbertas:function(){return new Set()}};
${BASE_JS}
${js}
renderTrilha();renderOrbita();
if(API.init)API.init();
<\/script>
</body></html>`;
  const arq = path.join(OUT, `proposta_fl_${p.n}_${p.slug}.html`);
  fs.writeFileSync(arq, doc, 'utf8');
  // valida o bloco de script inteiro como o projeto exige
  try { new Function(`var API={notasAbertas:function(){return new Set()}};` + BASE_JS + js) }
  catch (e) { console.log('  !! SINTAXE em ' + p.slug + ': ' + e.message); process.exitCode = 1 }
  console.log('ok ' + path.basename(arq) + '  (' + Math.round(doc.length / 1024) + ' KB)');
});
