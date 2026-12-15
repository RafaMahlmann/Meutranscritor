// 1) Perfil temporal de curvas cubic-bezier  2) luminancia da paleta
function bez(x1,y1,x2,y2){
  const cx=t=>3*(1-t)*(1-t)*t*x1+3*(1-t)*t*t*x2+t*t*t;
  const cy=t=>3*(1-t)*(1-t)*t*y1+3*(1-t)*t*t*y2+t*t*t;
  return T=>{let lo=0,hi=1,m;for(let k=0;k<60;k++){m=(lo+hi)/2;cx(m)<T?lo=m:hi=m}return cy((lo+hi)/2)};
}
function perfil(nome,c){
  const f=bez(...c);
  // tempo (fracao da duracao) pra atingir X% do percurso
  const at=p=>{let lo=0,hi=1,m;for(let k=0;k<60;k++){m=(lo+hi)/2;f(m)<p?lo=m:hi=m}return (lo+hi)/2};
  console.log(nome.padEnd(30), 'p50@'+at(.5).toFixed(2), ' p90@'+at(.9).toFixed(2), ' p99@'+at(.99).toFixed(2),
    '| y(.1)='+f(.1).toFixed(2), 'y(.25)='+f(.25).toFixed(2), 'y(.5)='+f(.5).toFixed(2), 'y(.75)='+f(.75).toFixed(2));
}
console.log('=== CURVAS (fracao do TEMPO pra atingir 50/90/99% do PERCURSO) ===');
perfil('HOJE .22,1,.36,1',[.22,1,.36,1]);
perfil('easeOutCubic .33,1,.68,1',[.33,1,.68,1]);
perfil('easeOutQuad .5,1,.89,1',[.5,1,.89,1]);
perfil('cand A .2,.6,.3,1',[.2,.6,.3,1]);
perfil('cand B .25,.5,.3,1',[.25,.5,.3,1]);
perfil('cand C .3,.45,.25,1',[.3,.45,.25,1]);
perfil('cand D .35,.4,.25,1',[.35,.4,.25,1]);
perfil('cand E .28,.42,.2,1',[.28,.42,.2,1]);
perfil('cand F .4,.35,.25,1',[.4,.35,.25,1]);
perfil('linear',[1/3,1/3,2/3,2/3]);

// ---- luminancia ----
const L=h=>{const c=h.replace('#','').match(/../g).map(x=>parseInt(x,16)/255)
  .map(v=>v<=.03928?v/12.92:Math.pow((v+.055)/1.055,2.4));
  return .2126*c[0]+.7152*c[1]+.0722*c[2]};
const mix=(a,b,t)=>{const A=a.replace('#',''),B=b.replace('#','');let o='#';
  for(let k=0;k<3;k++){const x=parseInt(A.substr(k*2,2),16),y=parseInt(B.substr(k*2,2),16);
  const v=Math.round(x+(y-x)*t).toString(16);o+=(v.length<2?'0':'')+v}return o};
const CLARO=[
 {ca:'#259f56',a:'#dbf9e2',b:'#b1e9bf'},{ca:'#4885df',a:'#e8f1ff',b:'#c3dbff'},
 {ca:'#956ed2',a:'#f2edff',b:'#dfd0ff'},{ca:'#c9690c',a:'#feece1',b:'#feceae'},
 {ca:'#c35c9b',a:'#fee9f4',b:'#ffc6e5'},{ca:'#0d98a4',a:'#cefaff',b:'#96e9f3'},
 {ca:'#a18304',a:'#fbf0cf',b:'#ecd89b'},{ca:'#d15c56',a:'#feebe9',b:'#ffcbc5'}];

// media ponderada de luminancia ao longo da largura, dado (ini, fim, parada%)
const media=(ini,fim,p)=>{const li=L(ini),lf=L(fim);return p*(li+lf)/2+(1-p)*lf};
console.log('\n=== TEMA CLARO: card vs pasta HOJE vs pasta PROPOSTA ===');
console.log('cor | Lcard_med  ampl | Lpasta_hoje ampl | Lprop ampl (ini/fim)');
CLARO.forEach((c,i)=>{
  const cardMed=media(c.a,c.b,.58), cardAmp=L(c.a)-L(c.b);
  const hojeCorpo=mix(c.b,c.ca,.28);
  const hojeMed=media(c.a,hojeCorpo,.30), hojeAmp=L(c.a)-L(hojeCorpo);
  const pIni=mix(c.a,c.b,.22), pFim=c.b;
  const pMed=media(pIni,pFim,.66), pAmp=L(pIni)-L(pFim);
  console.log(i, cardMed.toFixed(3), cardAmp.toFixed(3), '|', hojeMed.toFixed(3), hojeAmp.toFixed(3),
    '(fim '+hojeCorpo+' L'+L(hojeCorpo).toFixed(3)+')', '|', pMed.toFixed(3), pAmp.toFixed(3), '('+pIni+'->'+pFim+')');
});
console.log('\n=== ESCURO: card vs pasta (nao muda) ===');
const ESC=[['#2e854d','#0c4824'],['#4371b7','#1d3b67'],['#7d5fad','#433061'],['#a65c20','#5d2d03'],
 ['#a25281','#5a2746'],['#0a818b','#04444a'],['#896f02','#493a02'],['#ad524d','#612724']];
ESC.forEach(([a,b],i)=>console.log(i,'card med',media(a,b,.58).toFixed(3),'| pasta med',media(a,b,.84).toFixed(3),'| ampl',(L(a)-L(b)).toFixed(3)));
