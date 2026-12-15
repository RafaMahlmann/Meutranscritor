// Motor de órbita compartilhado + cromo (tema/largura/cena) + baseline "hoje".
// Reaproveita nós (Map id->elemento): elemento que continua existindo NÃO é
// recriado, só ganha posição nova — a transição do CSS faz o movimento.

const MOTOR_JS = `
let FOCO=null;
const ELEMS=new Map(), SAINDO=new Map();
let subindo=false;
const chave=id=>id===null?'__raiz__':id;
let mundo,svg,palcoOrb,grupoRaios=null;

function medidas(){
  const est=document.querySelector('.palco').classList.contains('estreito');
  const cx=est?108:136;
  return {est,cx,eSat:0.72,rFoco:cx/2,rSat:cx*0.72/2,porNo:est?60:78,folga:est?41:40};
}
function tetoPiso(m){
  const r=palcoOrb.getBoundingClientRect();
  return {teto:Math.min(r.width,r.height)/2-m.rSat-14, piso:m.rFoco+m.rSat+m.folga};
}
function posicoes(n){
  if(!n)return[];
  const m=medidas(),{teto,piso}=tetoPiso(m);
  const preciso=(m.porNo*n)/(2*Math.PI);
  const base=Math.max(piso,preciso);
  const raio=teto>base?base+(teto-base)*0.38:Math.max(piso,Math.min(base,teto));
  return Array.from({length:n},(_,i)=>{
    const a=-Math.PI/2+(i*2*Math.PI/n);
    return {x:Math.cos(a)*raio,y:Math.sin(a)*raio,raio};
  });
}
function no(id,dados,x,y,ehFoco,ordem){
  const k=chave(id);let el=ELEMS.get(k),nasceu=false;
  if(!el){
    el=SAINDO.get(k);
    if(el){clearTimeout(el._t);SAINDO.delete(k);el.style.pointerEvents='';}
    else{
      nasceu=true;
      el=document.createElement('button');el.type='button';el.className='orb-no';
      el.innerHTML='<span class="orb-anel"></span><span class="orb-subir"></span>'+
        '<span class="orb-rot"></span><span class="orb-cont"></span><span class="orb-pontos"></span>';
      el.addEventListener('click',()=>tocar(id));
      mundo.appendChild(el);
    }
    ELEMS.set(k,el);
  }
  const m=medidas();
  const e=ehFoco?1:m.eSat, tr='translate('+x+'px,'+y+'px)';
  el.dataset.x=x;el.dataset.y=y;el.dataset.e=e;el.dataset.id=id===null?'':id;
  el.style.setProperty('--tr',tr);el.style.setProperty('--e',e);
  el.classList.toggle('orb-foco',ehFoco);el.classList.toggle('orb-sat',!ehFoco);
  const cor=(dados&&dados.cor)||'#9aa1b8';
  el.style.setProperty('--cor',cor);
  el.style.setProperty('--brilho',alfa(cor,ehFoco?0.6:0.35));
  el.style.setProperty('--tinta',alfa(cor,0.115));
  el.style.setProperty('--tinta2',alfa(cor,0.16));
  el.querySelector('.orb-rot').textContent=(dados&&dados.nome)||'';
  const n=totalRec(id);
  el.querySelector('.orb-cont').textContent=n?n+' '+(n===1?'card':'cards'):'';
  el.querySelector('.orb-subir').textContent=(ehFoco&&dados&&dados.pai!==undefined)?'↑':'';
  const nf=filhos(id).length;
  el.querySelector('.orb-pontos').innerHTML=(!ehFoco&&nf)?'<i></i>'.repeat(Math.min(nf,5)):'';
  if(nasceu){
    let nx,ny,ne;
    if(ehFoco){nx=0;ny=0;ne=subindo?1.18:0.94}
    else if(subindo){nx=x*1.14;ny=y*1.14;ne=e*1.04}
    else{nx=x*0.34;ny=y*0.34;ne=e*0.9}
    el.style.transition='none';el.style.opacity='0';
    el.style.transform='translate('+nx+'px,'+ny+'px) scale('+ne+')';
    const atraso=ehFoco?0:50+(ordem||0)*26;
    requestAnimationFrame(()=>requestAnimationFrame(()=>{
      el.style.transition='';el.style.transitionDelay=atraso+'ms';
      el.style.opacity='1';el.style.transform=tr+' scale('+e+')';
      clearTimeout(el._d);el._d=setTimeout(()=>{el.style.transitionDelay=''},atraso+520);
    }));
  }else{
    el.style.opacity='1';el.style.transitionDelay='';
    el.style.transform=tr+' scale('+e+')';
  }
  return el;
}
function despachar(el,k,oX,oY){
  const x=+el.dataset.x||0,y=+el.dataset.y||0,dx=x-oX,dy=y-oY,d=Math.hypot(dx,dy);
  const fuga=d>1?70:0, fx=x+(d?dx/d:0)*fuga, fy=y+(d?dy/d:0)*fuga;
  el.style.pointerEvents='none';el.style.transitionDelay='';el.style.opacity='0';
  el.style.transform='translate('+fx+'px,'+fy+'px) scale('+((+el.dataset.e||1)*0.82)+')';
  SAINDO.set(k,el);clearTimeout(el._t);
  el._t=setTimeout(()=>{el.remove();if(SAINDO.get(k)===el)SAINDO.delete(k)},320);
}
function linhas(pos){
  const m=medidas(),fF=m.rFoco+(m.est?7:9),fS=m.rSat+(m.est?6:8);
  const g=document.createElementNS('http://www.w3.org/2000/svg','g');
  if(pos.length){
    const c=document.createElementNS('http://www.w3.org/2000/svg','circle');
    c.setAttribute('class','orb-orbita');c.setAttribute('r',pos[0].raio.toFixed(1));
    c.style.animationDelay='40ms';g.appendChild(c);
  }
  pos.forEach((p,i)=>{
    const d=Math.hypot(p.x,p.y),comp=d-fF-fS;
    if(comp<18)return;
    const ux=p.x/d,uy=p.y/d;
    const l=document.createElementNS('http://www.w3.org/2000/svg','line');
    l.setAttribute('class','orb-linha');
    l.setAttribute('x1',(ux*fF).toFixed(1));l.setAttribute('y1',(uy*fF).toFixed(1));
    l.setAttribute('x2',(ux*(d-fS)).toFixed(1));l.setAttribute('y2',(uy*(d-fS)).toFixed(1));
    l.style.animationDelay=(50+i*26)+'ms';g.appendChild(l);
  });
  svg.appendChild(g);
  if(grupoRaios){const v=grupoRaios;v.style.transition='opacity 240ms cubic-bezier(.22,1,.36,1)';v.style.opacity='0';setTimeout(()=>v.remove(),260)}
  grupoRaios=g;
}
function trilha(){
  const c=caminho(FOCO);
  const el=document.getElementById('trilha');
  el.innerHTML=c.map((p,i)=>(i?'<i>›</i>':'')+'<button data-id="'+(p.id===null?'':esc(p.id))+'">'+esc(p.nome)+'</button>').join('');
  [...el.querySelectorAll('button')].forEach(b=>b.onclick=()=>irPara(b.dataset.id||null));
  el.scrollLeft=el.scrollWidth;
}
function desenhar(){
  const p=acha(FOCO), fs=filhos(FOCO), pos=posicoes(fs.length), vistos=new Set();
  const jaEra=ELEMS.get(chave(FOCO));
  const oX=jaEra?(+jaEra.dataset.x||0):0, oY=jaEra?(+jaEra.dataset.y||0):0;
  vistos.add(chave(FOCO)); no(FOCO,p,0,0,true,0);
  fs.forEach((f,i)=>{vistos.add(chave(f.id)); no(f.id,f,pos[i].x,pos[i].y,false,i)});
  ELEMS.forEach((el,k)=>{if(vistos.has(k))return;ELEMS.delete(k);despachar(el,k,oX,oY)});
  linhas(pos); trilha(); subindo=false;
  if(typeof extras==='function')extras(FOCO,pos);
}
function irPara(id){
  if(id===FOCO)return;
  const at=acha(FOCO);
  subindo=!!(at&&at.pai===id);
  FOCO=id;desenhar();
  if(typeof aoNavegar==='function')aoNavegar(id);
  const d=document.getElementById('dica');if(d)d.style.opacity='0';
  if(navigator.vibrate){try{navigator.vibrate(8)}catch(e){}}
}
function tocar(id){
  if(id===FOCO){ if(typeof aoTocarCentro==='function')aoTocarCentro(); return }
  irPara(id);
}
function reenquadrar(px,py){
  mundo.style.transform='translate('+(px||0)+'px,'+(py||0)+'px)';
}
`;

// ────────────────────────────────────────────── baseline "como é hoje"
const HOJE_JS = `
function listaHoje(){
  const w=document.getElementById('listaWrap');
  w.className='lista-wrap';
  w.innerHTML=NOTAS.map((n,i)=>
    '<div class="hoje-card"><div class="hoje-ch"><span>⠿</span><span class="num">'+(NOTAS.length-i)+
    '</span><span>⋮</span><span class="sn'+(n.nome?'':' vazio')+'">'+esc(n.nome||'+ nome')+'</span>'+
    '<span class="dir">◯ ✕</span></div>'+
    '<div class="hoje-ta">'+esc(n.t)+'</div>'+
    '<div class="hoje-tags">TAGS</div></div>').join('');
}
`;

const CROMO_JS = `
function setTema(v){document.body.dataset.tema=v;marcar('tema',v)}
function setLarg(v){
  document.querySelector('.palco').classList.toggle('estreito',v==='estreito');
  marcar('larg',v);
  setTimeout(()=>{desenhar();if(typeof aposLargura==='function')aposLargura()},440);
}
function setCena(v){
  document.querySelectorAll('.cena').forEach(c=>c.classList.toggle('on',c.dataset.cena===v));
  marcar('cena',v);
  if(v==='orb')setTimeout(desenhar,60); else render();
}
function setVer(v){window.VER=v;marcar('ver',v);render();if(typeof aoTrocarVersao==='function')aoTrocarVersao(v)}
function marcar(g,v){
  document.querySelectorAll('[data-g="'+g+'"] button').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.v===v)));
}
function render(){ if(window.VER==='hoje')listaHoje(); else listaNova(); }
window.addEventListener('load',()=>{
  mundo=document.getElementById('mundo');svg=document.getElementById('svg');palcoOrb=document.getElementById('orbPalco');
  window.VER='novo';
  marcar('tema','claro');marcar('larg','largo');marcar('cena','orb');marcar('ver','novo');
  desenhar();render();
  if(typeof aoIniciar==='function')aoIniciar();
});
window.addEventListener('resize',()=>desenhar());
`;

function montar({ arquivo, n, titulo, ideia, rodape, css, js, corpoOrb, corpoLista }) {
  const { DADOS, CROMO_CSS, ORB_CSS, LISTA_CSS } = require('./base.js');
  return `<!doctype html>
<html lang="pt-BR"><head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>Proposta ${n} — ${titulo}</title>
<style>
${CROMO_CSS}
${ORB_CSS}
${LISTA_CSS}
/* ─────────────── específico da proposta ${n} ─────────────── */
${css}
</style></head>
<body data-tema="claro">
<div class="topo">
  <h1>Proposta ${n} · <b>${titulo}</b></h1>
  <span class="sep"></span>
  <div class="grupo" data-g="cena"><button data-v="orb" onclick="setCena('orb')">Órbita</button><button data-v="lista" onclick="setCena('lista')">Modo Lista</button></div>
  <div class="grupo" data-g="ver"><button data-v="hoje" onclick="setVer('hoje')">Como é hoje</button><button data-v="novo" onclick="setVer('novo')">Proposta</button></div>
  <div class="grupo" data-g="tema"><button data-v="claro" onclick="setTema('claro')">Claro</button><button data-v="escuro" onclick="setTema('escuro')">Escuro</button></div>
  <div class="grupo" data-g="larg"><button data-v="largo" onclick="setLarg('largo')">Tela larga</button><button data-v="estreito" onclick="setLarg('estreito')">iPhone 375</button></div>
</div>
<div class="arena"><div class="palco">
  <div class="cena cena-orb on" data-cena="orb">
    <div class="orb-topbar"><span>🪐</span><nav class="orb-trilha" id="trilha"></nav></div>
    <div class="orb-palco" id="orbPalco">
      <div class="orb-mundo" id="mundo">
        <div class="orb-aura"></div>
        <svg class="orb-svg" id="svg" viewBox="-1200 -1200 2400 2400"></svg>
      </div>
      ${corpoOrb || ''}
    </div>
  </div>
  <div class="cena cena-lista" data-cena="lista">
    ${corpoLista || '<div id="listaWrap" class="lista-wrap"></div>'}
  </div>
</div></div>
<div class="rodape"><b>A ideia:</b> ${ideia} &nbsp;·&nbsp; ${rodape}</div>
<script>
${DADOS}
${MOTOR_JS}
${HOJE_JS}
/* ─────────────── específico da proposta ${n} ─────────────── */
${js}
${CROMO_JS}
</script>
</body></html>`;
}

module.exports = { montar, MOTOR_JS, HOJE_JS, CROMO_JS };
