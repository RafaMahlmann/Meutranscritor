const fs = require('fs');
const path = require('path');
const { montar } = require('./motor.js');
const OUT = path.join(__dirname, '..');
['p1', 'p2', 'p3', 'p4', 'p5'].forEach(k => {
  const p = require('./' + k + '.js');
  const html = montar(p);
  // validação de sintaxe do bloco <script>, igual à regra do projeto
  const m = html.match(/<script>([\s\S]*?)<\/script>/);
  try { new Function(m[1]); } catch (e) { console.log('!! ' + k + ' SINTAXE: ' + e.message); }
  fs.writeFileSync(path.join(OUT, p.arquivo), html, 'utf8');
  console.log('ok ' + p.arquivo + '  (' + Math.round(html.length / 1024) + ' KB)');
});
