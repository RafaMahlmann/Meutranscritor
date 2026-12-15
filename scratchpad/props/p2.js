// P2 — "O maço": as notas soltas viram um objeto físico visível na órbita.
module.exports = {
  arquivo: 'proposta_2_maco_de_notas.html',
  n: 2,
  titulo: 'O maço de notas',
  ideia: 'as notas que moram na pasta deixam de ser um gesto escondido e viram um <i>objeto</i> — um maço de fichas preso embaixo da bolha, sempre à vista, do lado das subpastas.',
  rodape: 'Movimento: o maço abre em leque no toque e a lista nasce daquele ponto (não do centro da tela). No Modo Lista, cada pasta é um maço que se abre em cascata de 26&nbsp;ms.',
  css: `
/* ── maço preso à bolha central ── */
.maco{
  position:absolute;left:0;top:0;width:104px;height:40px;margin:-20px 0 0 -52px;
  appearance:none;border:0;background:none;padding:0;cursor:pointer;z-index:7;
  transition:transform 430ms var(--cv),opacity 300ms var(--cv);
  will-change:transform;font-family:inherit;
}
.palco.estreito .maco{width:92px;margin-left:-46px}
.maco .fi{
  position:absolute;inset:0;border-radius:9px;
  background:linear-gradient(168deg,#2f3441,#20242e);
  border:1px solid rgba(255,255,255,.13);
  box-shadow:0 6px 14px -6px rgba(0,0,0,.8);
  transition:transform 340ms var(--cv),opacity 300ms var(--cv);
}
/* Fichas de trás abrem pros LADOS, não pra cima: medindo no WebKit, o
   translateY(-7px) enfiava a borda clara delas por dentro da bolha e o
   conjunto lia como um rasgo horizontal no círculo, não como um maço. */
.maco .fi:nth-child(1){transform:translate(-9px,-2px) rotate(-4.5deg) scale(.94);opacity:.5}
.maco .fi:nth-child(2){transform:translate(-4px,-1px) rotate(2.5deg) scale(.97);opacity:.75}
.maco .fi:nth-child(3){transform:none;opacity:1;border-color:var(--cor,rgba(255,255,255,.2));
  box-shadow:0 8px 18px -7px rgba(0,0,0,.85),0 0 18px -8px var(--brilho,transparent)}
.maco .rot{
  position:absolute;inset:0;display:flex;align-items:center;justify-content:center;gap:5px;
  font-size:11.5px;font-weight:750;color:var(--tx2);letter-spacing:-.005em;z-index:2;
  transition:transform 340ms var(--cv)}
.maco .rot b{color:var(--cor,var(--tx));font-variant-numeric:tabular-nums;font-size:13px}
@media(hover:hover){
  .maco:hover .fi:nth-child(1){transform:translate(-16px,-3px) rotate(-8.5deg) scale(.94);opacity:.62}
  .maco:hover .fi:nth-child(2){transform:translate(-8px,-1.5px) rotate(4.5deg) scale(.97);opacity:.85}
  .maco:hover .fi:nth-child(3){transform:translateY(1px)}
}
.maco:active{transform:var(--mtr) scale(.955);transition-duration:120ms}
.maco.on .fi:nth-child(1){transform:translate(-13px,-9px) rotate(-11deg) scale(.94);opacity:.55}
.maco.on .fi:nth-child(2){transform:translate(-6px,-4px) rotate(-4deg) scale(.97);opacity:.8}
.maco.on .fi:nth-child(3){border-color:var(--cor)}
.maco.nasce{animation:macoNasce 460ms var(--cv) 210ms both}
@keyframes macoNasce{
  from{opacity:0;transform:var(--mtr) translateY(-14px) scale(.8)}
  to{opacity:1;transform:var(--mtr) scale(1)}
}
/* painel nasce do ponto do maço */
.fcp.p2{transform-origin:var(--org,50% 0);transform:scale(.94) translateY(10px)}
.fcp.p2.on{transform:none}
.palco.estreito .fcp.p2{transform:scale(.96) translateY(24px)}
.palco.estreito .fcp.p2.on{transform:none}
.it{display:flex;gap:10px;width:100%;text-align:left;appearance:none;border:0;background:none;
  font:inherit;color:inherit;padding:10px;border-radius:10px;cursor:pointer;
  transition:background-color 160ms var(--cv),transform 120ms var(--cv)}
.it:hover{background:rgba(255,255,255,.05)}
.it:active{transform:scale(.985)}
.it .ic{width:22px;height:28px;border-radius:4px;flex-shrink:0;margin-top:2px;
  background:linear-gradient(168deg,#343a48,#22262f);border:1px solid rgba(255,255,255,.12);
  box-shadow:2px 2px 0 -1px var(--c,rgba(255,255,255,.14))}
.it .col{min-width:0;flex:1}
.it .nm{font-size:12.5px;font-weight:600;color:var(--tx);display:block}
.it .nm.sem{opacity:.5;font-weight:500;font-style:italic}
.it .pv{font-size:11.5px;line-height:1.45;color:var(--tx4);display:-webkit-box;
  -webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden;margin-top:2px}
.it.entra{animation:itEntra 280ms var(--cv) backwards}
@keyframes itEntra{from{opacity:0;transform:translateY(10px) scale(.97)}to{opacity:1;transform:none}}
.fcp-hd .sub{font-size:10.5px;color:var(--tx4);display:block;margin-top:2px;font-weight:500}

/* ── Modo Lista: cada pasta é um maço que abre em cascata ── */
.lst{padding:16px 16px 60px;max-width:760px;margin:0 auto}
.pil{margin-bottom:12px}
.pil-cab{display:flex;align-items:center;gap:10px;width:100%;text-align:left;appearance:none;
  border:1px solid var(--bd);background:var(--card);border-radius:13px;padding:12px 14px;
  font:inherit;color:inherit;cursor:pointer;box-shadow:var(--sh);position:relative;z-index:2;
  transition:transform 150ms var(--cv),box-shadow 220ms var(--cv)}
.pil-cab:active{transform:scale(.99);transition-duration:110ms}
.pil-cab .pt{width:11px;height:11px;border-radius:50%;background:var(--c);box-shadow:0 0 0 3.5px var(--cg)}
.pil-cab .nm{font-size:14px;font-weight:700;letter-spacing:-.012em}
.pil-cab .qt{margin-left:auto;font-size:11.5px;font-weight:650;color:var(--t4);font-variant-numeric:tabular-nums}
.pil-cab .ch{font-size:13px;color:var(--t4);transition:transform 300ms var(--cv)}
.pil.on .pil-cab .ch{transform:rotate(90deg)}
.pil-corpo{position:relative;overflow:hidden;height:0;
  transition:height 380ms var(--cv);contain:layout paint}
.pil-in{padding:9px 0 2px 14px}
.nc{position:relative;display:block;width:100%;text-align:left;appearance:none;
  background:var(--card);border:1px solid var(--bd);border-left:3px solid var(--c);
  border-radius:11px;box-shadow:var(--sh);padding:10px 13px 11px 12px;margin-bottom:8px;
  font:inherit;color:inherit;cursor:pointer;
  transition:transform 340ms var(--cv),opacity 300ms var(--cv),box-shadow 220ms var(--cv);
  will-change:transform}
.nc:hover{box-shadow:var(--shH)}
.nc:active{transform:scale(.988)!important;transition-duration:110ms}
.pil:not(.on) .nc{opacity:0;transform:translateY(-16px) scale(.97)}
.pil.on .nc{opacity:1;transform:none}
.nc .top{display:flex;align-items:baseline;gap:8px;margin-bottom:3px}
.nc .nm{font-size:13px;font-weight:650;color:var(--t1)}
.nc .nm.sem{opacity:.5;font-weight:500;font-style:italic}
.nc .hh{margin-left:auto;font-size:10.5px;color:var(--t4);flex-shrink:0}
.nc .tx{font-size:13.5px;line-height:1.5;color:var(--t2);
  display:-webkit-box;-webkit-line-clamp:3;-webkit-box-orient:vertical;overflow:hidden}
.fio{position:absolute;left:5px;top:0;bottom:8px;width:1.5px;background:var(--c);opacity:.28;border-radius:1px}
`,
  corpoOrb: `<div class="orb-dica" id="dica">o maço embaixo da bolha são as notas desta pasta · as bolinhas são as subpastas</div>`,
  js: `
/* O maço mora logo abaixo da bolha; sem empurrar o anel das subpastas ele
   encosta na linha que desce pro satélite de baixo (medido: 5px de folga).
   +30px de piso resolve sem mudar a leitura do desenho. */
function posicoes(n){
  if(!n)return[];
  const m=medidas(),{teto}=tetoPiso(m);
  const piso=m.rFoco+m.rSat+m.folga+30;
  const preciso=(m.porNo*n)/(2*Math.PI);
  const base=Math.max(piso,preciso);
  const raio=teto>base?base+(teto-base)*0.38:Math.max(m.rFoco+m.rSat+16,Math.min(base,teto));
  return Array.from({length:n},(_,i)=>{
    const a=-Math.PI/2+(i*2*Math.PI/n);
    return {x:Math.cos(a)*raio,y:Math.sin(a)*raio,raio};
  });
}
function extras(foco){
  const el=ELEMS.get(chave(foco)); if(!el)return;
  const m=medidas(), d=diretas(foco);
  let mc=document.getElementById('maco');
  if(!d.length){ if(mc){mc.style.opacity='0';mc.style.pointerEvents='none'} return }
  if(!mc){
    mc=document.createElement('button');mc.type='button';mc.id='maco';mc.className='maco';
    mc.innerHTML='<span class="fi"></span><span class="fi"></span><span class="fi"></span><span class="rot"></span>';
    mc.addEventListener('click',e=>{e.stopPropagation();aoTocarCentro()});
    mundo.appendChild(mc);
  }
  mc.style.pointerEvents='';
  const y=m.rFoco+17;
  mc.style.setProperty('--mtr','translate(0px,'+y+'px)');
  mc.style.transform='translate(0px,'+y+'px)';
  mc.style.opacity='1';
  const cor=acha(foco).cor||'#9aa1b8';
  mc.style.setProperty('--cor',cor);
  mc.style.setProperty('--brilho',alfa(cor,.5));
  mc.querySelector('.rot').innerHTML='<b>'+d.length+'</b> '+(d.length===1?'nota aqui':'notas aqui');
  mc.classList.remove('nasce');void mc.offsetWidth;mc.classList.add('nasce');
  const p=document.querySelector('.fcp');
  if(p&&p.classList.contains('on'))painel(foco);
}
function aoTocarCentro(){
  const p=document.querySelector('.fcp');
  if(p&&p.classList.contains('on'))fecha(); else painel(FOCO);
}
function fecha(){
  const p=document.querySelector('.fcp'); if(p)p.classList.remove('on');
  document.getElementById('maco')?.classList.remove('on');
  reenquadrar(0,0);
}
function painel(id){
  let p=document.querySelector('.fcp');
  if(!p){p=document.createElement('div');p.className='fcp p2';document.getElementById('orbPalco').appendChild(p)}
  const pasta=acha(id), aqui=diretas(id), cor=pasta.cor||'#9aa1b8';
  const nSub=filhos(id).length;
  p.innerHTML='<div class="fcp-hd"><strong>'+esc(pasta.nome)+
    '<span class="sub">'+aqui.length+' '+(aqui.length===1?'nota':'notas')+' aqui'+
    (nSub?' · '+nSub+' '+(nSub===1?'subpasta continua na órbita':'subpastas continuam na órbita'):'')+'</span></strong>'+
    '<button onclick="fecha()">✕</button></div><div class="fcp-body">'+
    aqui.map((n,i)=>'<button class="it entra" style="--c:'+cor+';animation-delay:'+(i*26)+'ms">'+
      '<span class="ic"></span><span class="col"><span class="nm'+(n.nome?'':' sem')+'">'+esc(n.nome||'sem nome')+
      '</span><span class="pv">'+esc(n.t)+'</span></span></button>').join('')+'</div>';
  /* o painel nasce do ponto do maço, não do centro da tela */
  const mc=document.getElementById('maco'), pr=document.getElementById('orbPalco').getBoundingClientRect();
  if(mc){const r=mc.getBoundingClientRect();
    p.style.setProperty('--org',((r.left+r.width/2-pr.left)/pr.width*100)+'% '+((r.top+r.height/2-pr.top)/pr.height*100)+'%')}
  requestAnimationFrame(()=>p.classList.add('on'));
  mc?.classList.add('on');
  const est=document.querySelector('.palco').classList.contains('estreito');
  const r=p.getBoundingClientRect();
  reenquadrar(est?0:-r.width/2, est?-r.height/2:0);
}
function aoNavegar(){ const p=document.querySelector('.fcp'); if(p&&p.classList.contains('on'))painel(FOCO) }

/* ─── Modo Lista: pastas como maços ─── */
const abertos=new Set(['']);
function listaNova(){
  const w=document.getElementById('listaWrap'); w.className='lst';
  const grupos=[{id:'',nome:'Sem pasta',cor:'#b9b9c2',notas:diretas(null)}];
  PASTAS.forEach(p=>{const n=diretas(p.id);if(n.length)grupos.push({id:p.id,nome:(p.pai?acha(p.pai).nome+' › ':'')+p.nome,cor:p.cor,notas:n})});
  w.innerHTML=grupos.filter(g=>g.notas.length).map(g=>{
    const on=abertos.has(g.id);
    return '<div class="pil'+(on?' on':'')+'" data-pid="'+g.id+'" style="--c:'+g.cor+';--cg:'+alfa(g.cor,.2)+'">'+
      '<button class="pil-cab" onclick="alternaPil(\\''+g.id+'\\')"><span class="pt"></span>'+
      '<span class="nm">'+esc(g.nome)+'</span><span class="qt">'+g.notas.length+'</span><span class="ch">›</span></button>'+
      '<div class="pil-corpo"><div class="pil-in"><span class="fio"></span>'+
      g.notas.map((n,i)=>'<button class="nc" style="transition-delay:'+(on?i*26:(g.notas.length-1-i)*14)+'ms">'+
        '<span class="top"><span class="nm'+(n.nome?'':' sem')+'">'+esc(n.nome||'sem nome')+'</span><span class="hh">'+esc(n.h)+'</span></span>'+
        '<span class="tx">'+esc(n.t)+'</span></button>').join('')+
      '</div></div></div>';
  }).join('');
  w.querySelectorAll('.pil').forEach(p=>{
    const c=p.querySelector('.pil-corpo');
    c.style.height=p.classList.contains('on')?c.firstElementChild.offsetHeight+'px':'0px';
  });
}
function alternaPil(id){
  const p=document.querySelector('.pil[data-pid="'+id+'"]'); if(!p)return;
  const on=!p.classList.contains('on');
  if(on)abertos.add(id); else abertos.delete(id);
  const c=p.querySelector('.pil-corpo'), alvo=c.firstElementChild.offsetHeight;
  p.classList.toggle('on',on);
  p.querySelectorAll('.nc').forEach((el,i,arr)=>{
    el.style.transitionDelay=(on?i*26:(arr.length-1-i)*14)+'ms';
  });
  c.style.height=(on?alvo:0)+'px';
}
function aoIniciar(){}
function aposLargura(){ if(window.VER!=='hoje')listaNova() }
`
};
