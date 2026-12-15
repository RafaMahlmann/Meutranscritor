const fs = require('fs');
const path = process.argv[2] || 'C:\\Users\\xrafa\\Programas\\Meutranscritor\\index.html';
const html = fs.readFileSync(path, 'utf8');
const re = /<script(?![^>]*\bsrc=)[^>]*>([\s\S]*?)<\/script>/gi;
let m, i = 0, errors = 0;
while ((m = re.exec(html))) {
  i++;
  const code = m[1];
  if (!code.trim()) continue;
  try {
    new Function(code);
  } catch (e) {
    errors++;
    const upto = html.slice(0, m.index).split('\n').length;
    console.log(`Bloco #${i} (linha ~${upto}): ${e.message}`);
  }
}
console.log(`Blocos verificados: ${i}, erros: ${errors}`);
process.exit(errors ? 1 : 0);
