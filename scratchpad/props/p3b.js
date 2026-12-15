// P3-B — "Espiada em mural": a Proposta 3 com UM ajuste — o cartãozinho deixa de
// ser uma coluna de 3 linhas que some quando você abre uma nota, e vira um mural
// que se dimensiona pelo conteúdo. A nota abre NO LUGAR; as vizinhas continuam
// na tela e deslizam (FLIP). Todo o resto (anel fatiado, nascer do ponto da
// bolha, cascata de 22 ms) é o mesmo da Proposta 3.
const p3 = require('./p3.js');

module.exports = {
  arquivo: 'proposta_3b_espiada_em_mural.html',
  n: '3-B',
  titulo: 'Espiada em mural',
  ideia: 'igual à Proposta 3 — anel fatiado, cartão preso à bolha — só que o cartão <i>cresce com o que tem dentro</i>: 3 notas cabem numa coluna, 10 notas abrem em duas. E tocar numa nota não faz a lista sumir: a ficha cresce no lugar e as vizinhas descem.',
  rodape: 'Medido: no lugar de <b>3</b> notas legíveis por vez, <b>10</b>. Movimento: mesma cascata de 22&nbsp;ms; a ficha aberta usa FLIP — as vizinhas são os mesmos nós do DOM, só mudam de posição.',
  css: p3.css + `
/* ─────── o ajuste ─────── */
/* o cartão não tem mais largura/altura fixas: o JS mede e escreve */
.pop{width:var(--w,272px);max-height:none}
/* BUG achado na Proposta 3: a setinha que "ancora" o cartão à bolha é
   posicionada em left:-6px dentro de um .pop com overflow:hidden — ela nunca
   pintou um pixel. Medido: seta_dentro_do_cartao = false nas duas telas.
   Troco por um fio, igual ao que já liga a bolha aos satélites: vive no mesmo
   SVG do mundo (overflow:visible), então some o problema de recorte. */
.pop .seta{display:none}
.pop-fio{stroke:rgba(255,255,255,.26);stroke-width:1.4;stroke-linecap:round;fill:none}
.pop-pg.a{max-height:var(--maxa,186px)}
/* mural: 1 ou 2 colunas, decidido pela quantidade de notas */
.pop-pg.a{display:grid;grid-template-columns:repeat(var(--cols,1),minmax(0,1fr));
  gap:4px;align-content:start}
/* a prévia volta a ter 2 linhas — 1 linha só não dá pra reconhecer nota sem nome */
.pop .it .pv{-webkit-line-clamp:2}
.pop .it{align-self:start;will-change:transform}
/* a ficha aberta ocupa a linha inteira e mostra o texto todo, no lugar */
.pop .it.aberta{grid-column:1/-1;background:rgba(255,255,255,.07);
  box-shadow:inset 0 0 0 1px rgba(255,255,255,.09)}
.pop .it.aberta .pv{-webkit-line-clamp:unset;display:block;color:var(--tx2);
  font-size:12px;line-height:1.55;margin-top:4px;
  animation:txAbre 220ms var(--cv) 60ms both}
@keyframes txAbre{from{opacity:0}to{opacity:1}}
.pop .it.desliza{transition:transform 380ms var(--cv)}
/* no celular o cartão é gaveta: a lista usa a altura toda que sobrou */
.palco.estreito .pop{width:auto;max-height:52%}
.palco.estreito .pop-pg.a{max-height:none;flex:1;min-height:0}
.palco.estreito .pop-tr{flex:1 1 auto;display:flex}
`,
  corpoOrb: `<div class="orb-dica" id="dica">as fatias do anel são as notas desta pasta · toque na bolha pra espiar</div>`,
  corpoLista: p3.corpoLista,
  js: `
let angs=[];
function extras(foco,pos){
  angs=pos.map(p=>Math.atan2(p.y,p.x));
  const el=ELEMS.get(chave(foco)); if(!el)return;
  const d=diretas(foco).length;
  let svg=el.querySelector('.segsvg');
  if(!svg){
    svg=document.createElementNS('http://www.w3.org/2000/svg','svg');
    svg.setAttribute('class','segsvg');svg.setAttribute('viewBox','0 0 100 100');
    svg.innerHTML='<circle cx="50" cy="50" r="48"></circle>';
    el.appendChild(svg);
    const lg=document.createElement('span');lg.className='seg-legenda';el.appendChild(lg);
  }
  const c=svg.querySelector('circle'), C=2*Math.PI*48;
  const lg=el.querySelector('.seg-legenda');
  if(!d){c.style.strokeDasharray='0 '+C;lg.textContent='';return}
  const gap=d>1?Math.min(7,C*0.055):0, seg=C/d-gap;
  c.style.strokeDasharray=seg.toFixed(2)+' '+gap.toFixed(2);
  c.style.transition='none';c.style.strokeDashoffset=C;
  requestAnimationFrame(()=>{c.style.transition='';c.style.strokeDashoffset=0});
  lg.textContent=d+' '+(d===1?'nota aqui':'notas aqui');
  const p=document.getElementById('pop');
  if(p&&p.classList.contains('on'))abrePop(foco);
}
function aoTocarCentro(){
  const p=document.getElementById('pop');
  if(p&&p.classList.contains('on'))fechaPop(); else abrePop(FOCO);
}
function fechaPop(){document.getElementById('pop')?.classList.remove('on');apagaFio();reenquadrar(0,0)}
/* o fio que liga a bolha ao cartão — mesmo traço dos satélites, mesmo SVG */
function fio(a,de,ate){
  let l=document.getElementById('popFio');
  if(!l){l=document.createElementNS('http://www.w3.org/2000/svg','line');
    l.id='popFio';l.setAttribute('class','pop-fio');svg.appendChild(l)}
  if(ate-de<14){l.style.opacity='0';return}
  l.style.opacity='1';
  l.setAttribute('x1',(Math.cos(a)*de).toFixed(1));l.setAttribute('y1',(Math.sin(a)*de).toFixed(1));
  l.setAttribute('x2',(Math.cos(a)*ate).toFixed(1));l.setAttribute('y2',(Math.sin(a)*ate).toFixed(1));
}
function apagaFio(){const l=document.getElementById('popFio');if(l)l.style.opacity='0'}
function melhorAngulo(){
  if(!angs.length)return 0;
  const s=[...angs].sort((a,b)=>a-b);
  let melhor=0,tam=-1;
  for(let i=0;i<s.length;i++){
    const a=s[i], b=(i+1<s.length)?s[i+1]:s[0]+2*Math.PI;
    if(b-a>tam){tam=b-a;melhor=(a+b)/2}
  }
  return melhor;
}
/* AJUSTE 1 — o tamanho vem do conteúdo, não de uma constante.
   Pasta com 3 notas: 1 coluna, cartão pequeno (mesma pegada da Proposta 3).
   Pasta com 8+: 2 colunas, e a altura cresce até o teto que o palco permite. */
const TILE=66, CHROME_V=92, COL=190;
function forma(qtd,est){
  const pal=document.getElementById('orbPalco').getBoundingClientRect();
  if(est) return {cols:2,w:0,maxa:0};
  /* 1 coluna mantém a largura da Proposta 3 (272 px); 2 colunas só entram
     quando há nota bastante pra justificar o espaço a mais — e só se o palco
     comportar. Medido: sem este teto, numa janela de 360 px o cartão de 396 px
     vazava pra fora do palco e sobrava nota cortada na direita. */
  const cabe2=pal.width-24>=COL*2+16;
  const cols=(qtd>=5&&cabe2)?2:1;
  const w=Math.min(cols===1?272:(cols*COL+(cols-1)*4+12), pal.width-24);
  const linhas=Math.ceil(qtd/cols);
  const teto=Math.max(140,Math.min(pal.height-70,pal.height*0.86)-CHROME_V);
  const maxa=Math.min(linhas*TILE+6,teto);
  return {cols,w,maxa};
}
function abrePop(id){
  let p=document.getElementById('pop');
  if(!p){p=document.createElement('div');p.id='pop';p.className='pop';document.getElementById('orbPalco').appendChild(p)}
  const pasta=acha(id), d=diretas(id), nSub=filhos(id).length;
  const est=document.querySelector('.palco').classList.contains('estreito');
  const f=forma(d.length,est);
  p.style.setProperty('--cols',est?2:f.cols);
  if(!est){p.style.setProperty('--w',f.w+'px');p.style.setProperty('--maxa',f.maxa+'px')}
  else{p.style.removeProperty('--w');p.style.removeProperty('--maxa')}
  p.innerHTML='<span class="seta"></span>'+
    '<div class="pop-hd"><strong id="popTit">'+esc(pasta.nome)+'</strong>'+
    '<span class="n">'+d.length+' aqui</span>'+
    '<button class="x" onclick="fechaPop()">✕</button></div>'+
    '<div class="pop-tr"><div class="pop-pg a" id="mural">'+
    (d.length?d.map((n,i)=>'<button class="it entra" data-nid="'+n.id+'" style="animation-delay:'+(i*22)+'ms" onclick="alternaNota(\\''+n.id+'\\')">'+
      '<span class="nm'+(n.nome?'':' sem')+'">'+esc(n.nome||'sem nome')+'</span>'+
      '<span class="pv">'+esc(n.t)+'</span></button>').join('')
     :'<div style="padding:16px 12px;font-size:12px;color:var(--tx4);text-align:center;grid-column:1/-1">Nada solto aqui — tudo mora nas subpastas.</div>')+
    '</div></div>'+
    (nSub?'<div class="rodape-sub">'+nSub+' '+(nSub===1?'subpasta continua':'subpastas continuam')+' na órbita, atrás deste cartão</div>':'');
  if(!est){
    const m=medidas(), a=melhorAngulo();
    /* empurra o cartão pra fora na proporção da largura dele, senão o mural
       de 2 colunas encosta na bolha central */
    const dist=m.rFoco+34+f.w/2;
    const x=Math.cos(a)*dist, y=Math.sin(a)*dist;
    const alt=f.maxa+CHROME_V+(nSub?26:0);
    /* o cartão vive em coordenadas do mundo (centro do palco = 0,0). Sem este
       grampo ele saía pra fora do palco quando o vão livre apontava pro lado
       estreito — medido numa janela de 360 px: 362 px de borda direita num
       palco de 360. A Proposta 3 original tem o mesmo buraco. */
    const pl=document.getElementById('orbPalco').getBoundingClientRect();
    const lim=(v,meia,total)=>Math.max(-total/2+meia+10,Math.min(total/2-meia-10,v));
    const cx=lim(x,f.w/2,pl.width), cy=lim(y,alt/2,pl.height);
    p.style.transform='';p.style.left='0';p.style.top='0';
    p.style.marginLeft=(cx-f.w/2)+'px';p.style.marginTop=(cy-alt/2)+'px';
    const ox=50-Math.cos(a)*50, oy=50-Math.sin(a)*50;
    p.style.setProperty('--org',ox+'% '+oy+'%');
    fio(a,m.rFoco+9,Math.hypot(cx,cy)-Math.min(f.w,alt)/2);
    if(p.parentElement!==mundo)mundo.appendChild(p);
  }else{
    apagaFio();
    if(p.parentElement!==document.getElementById('orbPalco'))document.getElementById('orbPalco').appendChild(p);
    p.style.marginLeft='';p.style.marginTop='';p.style.left='';p.style.top='';
    p.style.setProperty('--org','50% 100%');
  }
  requestAnimationFrame(()=>{
    p.classList.add('on');
    /* no celular a gaveta ficou mais alta e passou a cobrir a bolha. Em vez de
       encolher a gaveta de novo, o mundo sobe — a bolha é o MESMO nó, só muda
       de posição, então ela desliza pra cima em vez de sumir por baixo. */
    if(est){const r=p.getBoundingClientRect();reenquadrar(0,-r.height/2)}
  });
}
/* AJUSTE 2 — abrir uma nota não faz as outras sumirem.
   A ficha cresce no lugar; as vizinhas são os MESMOS nós do DOM e só mudam de
   posição — FLIP em transform, nada de recriar (recriar pisca). */
function alternaNota(nid){
  const mural=document.getElementById('mural'); if(!mural)return;
  const its=[...mural.querySelectorAll('.it')];
  const antes=new Map(); its.forEach(e=>antes.set(e,e.getBoundingClientRect()));
  const alvo=its.find(e=>e.dataset.nid===nid);
  const jaEstava=alvo.classList.contains('aberta');
  its.forEach(e=>{e.classList.remove('aberta');e.classList.remove('entra')});
  if(!jaEstava)alvo.classList.add('aberta');
  its.forEach(e=>{
    const a=antes.get(e), b=e.getBoundingClientRect();
    const dx=a.left-b.left, dy=a.top-b.top;
    if(!dx&&!dy)return;
    e.classList.remove('desliza');
    e.style.transition='none';
    e.style.transform='translate('+dx.toFixed(1)+'px,'+dy.toFixed(1)+'px)';
    requestAnimationFrame(()=>{
      e.classList.add('desliza');e.style.transition='';e.style.transform='';
    });
  });
  if(!jaEstava){
    const r=alvo.getBoundingClientRect(), cr=mural.getBoundingClientRect();
    if(r.bottom>cr.bottom)mural.scrollTop+=r.bottom-cr.bottom+6;
  }
}
function aoNavegar(){const p=document.getElementById('pop');if(p&&p.classList.contains('on'))abrePop(FOCO)}
function aposLargura(){const p=document.getElementById('pop');if(p&&p.classList.contains('on'))abrePop(FOCO)}
` + p3.js.split('/* ─── Modo Lista')[1].replace(/^/, '/* ─── Modo Lista')
};
