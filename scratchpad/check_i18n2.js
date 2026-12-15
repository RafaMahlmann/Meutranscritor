const fs = require('fs');
const h = fs.readFileSync('index.html', 'utf8');
const alvos = [
  'aqui', 'no total',
  'subpasta continua na árvore, atrás deste painel',
  'subpastas continuam na árvore, atrás deste painel',
];
alvos.forEach(a => {
  const chave = '"' + a + '":';
  console.log((h.includes(chave) ? 'JA TEM   ' : 'FALTA    ') + a);
});
