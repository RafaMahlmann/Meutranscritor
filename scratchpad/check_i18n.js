const fs = require('fs');
const h = fs.readFileSync('index.html', 'utf8');
const alvos = [
  'nota aqui', 'notas aqui',
  'Nada solto aqui — tudo mora nas subpastas.',
  'subpasta continua na órbita, atrás deste cartão',
  'subpastas continuam na órbita, atrás deste cartão',
  'Abrir flutuante', 'Clique para nomear este card', '+ nome', '(card vazio)',
  'Excluir "{name}"?', '🗑️ Nota excluída', 'Fechar', 'Excluir', 'Tudo',
];
alvos.forEach(a => {
  const chave = '"' + a + '":';
  console.log((h.includes(chave) ? 'JA TEM   ' : 'FALTA    ') + a);
});
