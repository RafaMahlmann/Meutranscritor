const fs=require('fs');
const s=fs.readFileSync('index.html','utf8');
const chaves=new Set();
const re=/\bt\(\s*'((?:[^'\\]|\\.)*)'/g;
let m;
while((m=re.exec(s)))chaves.add(m[1].replace(/\\'/g,"'"));
const i=s.indexOf('I18N_EN=');
const fim=s.indexOf('\n};',i);
const bloco=s.slice(i,fim);
const novas=['Ver o mês','Ver o semestre','Ver o ano','Semestre anterior','Próximo semestre',
 'Ano anterior','Próximo ano','1º semestre de {a}','2º semestre de {a}',
 'toque num mês pra ver os dias','Abrir este mês','Nota nova neste mês',
 'Pintar por cor da etiqueta','Pintar por quantidade de notas','menos','mais notas por dia',
 'sem etiqueta','as outras pegam a cor da etiqueta que mais apareceu no dia','1 nota','{n} notas'];
const semTraducao=novas.filter(k=>!bloco.includes('"'+k+'"'));
const naoUsadas=novas.filter(k=>!chaves.has(k));
console.log('chaves novas declaradas:',novas.length);
console.log('sem traducao no I18N_EN:',semTraducao.length?semTraducao:'nenhuma');
console.log('no I18N mas nunca chamadas por t():',naoUsadas.length?naoUsadas:'nenhuma');
console.log('"Voltar pro mes" ainda chamada:',chaves.has('Voltar pro mês'));
// duplicatas dentro do I18N_EN
const dup={};
const rk=/^\s*"((?:[^"\\]|\\.)*)"\s*:/gm;
let k;while((k=rk.exec(bloco)))dup[k[1]]=(dup[k[1]]||0)+1;
const repetidas=Object.keys(dup).filter(x=>dup[x]>1);
console.log('chaves repetidas no I18N_EN:',repetidas.length?repetidas.slice(0,10):'nenhuma');
