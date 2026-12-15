// P5 — "Luas": as notas viram corpos do próprio sistema. Nenhum painel.
module.exports = {
  arquivo: 'proposta_5_luas.html',
  n: 5,
  titulo: 'As notas viram luas',
  ideia: 'nada de painel: as subpastas vão pro anel de fora e as notas da pasta viram luas no anel de dentro. O que está “aqui” e o que está “dentro” passa a ser uma diferença de <i>órbita</i>, não de menu.',
  rodape: 'Movimento: as luas nascem de dentro da bolha e se espalham em 30&nbsp;ms de intervalo; tocar numa lua abre um balão preso a ela. No Modo Lista, o mesmo princípio vira um fio do tempo que acende conforme você rola.',
  css: `
.lua{
  position:absolute;left:0;top:0;width:15px;height:15px;margin:-7.5px 0 0 -7.5px;
  appearance:none;border:0;padding:0;border-radius:50%;cursor:pointer;z-index:4;
  background:radial-gradient(circle at 34% 30%,#f4f5fa,#b9bfd2 62%,#7b8296);
  box-shadow:0 0 0 1px rgba(255,255,255,.16),0 2px 6px -1px rgba(0,0,0,.7),
    0 0 14px -3px var(--brilho,transparent);
  transition:transform 430ms var(--cv),opacity 300ms var(--cv),box-shadow 240ms var(--cv);
  will-change:transform;font-family:inherit;
}
.lua .rot{
  position:absolute;left:22px;top:50%;transform:translateY(-50%);white-space:nowrap;
  font-size:10.5px;font-weight:650;color:var(--tx3);letter-spacing:-.005em;pointer-events:none;
  max-width:112px;overflow:hidden;text-overflow:ellipsis;
  transition:color 200ms var(--cv),opacity 220ms var(--cv);
}
.lua.esq .rot{left:auto;right:22px;text-align:right}
.palco.estreito .lua .rot{display:none}
@media(hover:hover){.lua:hover{transform:var(--ltr) scale(1.42)}.lua:hover .rot{color:var(--tx)}}
.lua:active{transform:var(--ltr) scale(1.1);transition-duration:110ms}
.lua.sel{box-shadow:0 0 0 2px rgba(255,255,255,.5),0 0 22px -2px var(--brilho,#9aa1b8)}
.lua.sel .rot{color:var(--tx)}
.lua.mais{width:26px;height:26px;margin:-13px 0 0 -13px;background:rgba(255,255,255,.09);
  border:1px dashed rgba(255,255,255,.28);font-size:9.5px;font-weight:800;color:var(--tx3);
  display:flex;align-items:center;justify-content:center;box-shadow:none}
.lua-orb{fill:none;stroke:rgba(255,255,255,.075);stroke-width:1;stroke-dasharray:2.5 5}
/* balão preso à lua */
.balao{
  position:absolute;left:0;top:0;width:250px;max-height:190px;z-index:16;
  display:flex;flex-direction:column;overflow:hidden;
  background:linear-gradient(168deg,#2c313d,#21252e);
  border:1px solid rgba(255,255,255,.14);border-radius:14px;
  box-shadow:0 18px 42px -14px rgba(0,0,0,.9),inset 0 1px 0 rgba(255,255,255,.07);
  opacity:0;visibility:hidden;transform:scale(.86);transform-origin:var(--org,0% 50%);
  transition:opacity 200ms var(--cv),transform 330ms var(--cv),visibility 330ms;
}
.balao.on{opacity:1;visibility:visible;transform:none}
.palco.estreito .balao{position:absolute;left:10px;right:10px;top:auto;bottom:10px;width:auto;
  margin:0!important;max-height:46%;transform:scale(.95) translateY(10px);transform-origin:50% 100%}
.palco.estreito .balao.on{transform:none}
.balao-hd{display:flex;align-items:center;gap:8px;padding:11px 13px 8px;flex-shrink:0}
.balao-hd strong{flex:1;font-size:12.5px;font-weight:700;color:var(--tx);min-width:0;
  overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.balao-hd .h{font-size:10px;color:var(--tx4);white-space:nowrap}
.balao-hd button{appearance:none;border:0;background:none;color:var(--tx3);cursor:pointer;font-size:13px;padding:0 2px}
.balao-tx{padding:0 13px 13px;overflow-y:auto;font-size:12px;line-height:1.55;color:var(--tx2)}
.balao .nav{display:flex;gap:6px;padding:8px 12px;border-top:1px solid rgba(255,255,255,.08);flex-shrink:0}
.balao .nav button{appearance:none;border:0;background:rgba(255,255,255,.07);color:var(--tx2);
  font:inherit;font-size:11px;font-weight:700;padding:5px 10px;border-radius:8px;cursor:pointer;
  transition:transform 120ms var(--cv),background-color 160ms var(--cv)}
.balao .nav button:active{transform:scale(.94)}
.balao .nav .cont{margin-left:auto;font-size:10.5px;color:var(--tx4);align-self:center;font-variant-numeric:tabular-nums}
.legenda{position:absolute;left:12px;bottom:12px;display:flex;flex-direction:column;gap:5px;
  font-size:10px;color:var(--tx4);pointer-events:none;z-index:8}
.legenda span{display:flex;align-items:center;gap:6px}
.legenda i{width:9px;height:9px;border-radius:50%;display:block}
.legenda i.l{background:radial-gradient(circle at 34% 30%,#f4f5fa,#b9bfd2 62%,#7b8296)}
.legenda i.p{background:none;box-shadow:inset 0 0 0 1.5px #8d92a2;width:13px;height:13px}

/* ── Modo Lista: fio do tempo ── */
.lst{padding:16px 16px 60px;max-width:800px;margin:0 auto;position:relative}
.fio{position:absolute;left:31px;top:26px;bottom:40px;width:1.5px;
  background:linear-gradient(180deg,transparent,var(--bd) 6%,var(--bd) 94%,transparent)}
.dia{display:flex;align-items:center;gap:12px;padding:16px 0 8px;position:relative;z-index:2}
.dia .no{width:31px;display:flex;justify-content:center;flex-shrink:0}
.dia .no b{width:11px;height:11px;border-radius:50%;background:var(--bg);
  box-shadow:inset 0 0 0 2px var(--t4);display:block;
  transform:scale(.7);opacity:.5;
  transition:transform 420ms var(--cv),opacity 320ms var(--cv),box-shadow 320ms var(--cv)}
.dia.vis .no b{transform:scale(1);opacity:1;box-shadow:inset 0 0 0 2.5px var(--acc),0 0 0 4px var(--accg)}
.dia .lb{font-size:11px;font-weight:800;letter-spacing:.08em;text-transform:uppercase;color:var(--t3)}
.linha{display:flex;gap:12px;position:relative;z-index:2;margin-bottom:9px}
.linha .no{width:31px;display:flex;justify-content:center;flex-shrink:0;padding-top:17px}
.linha .no i{width:7px;height:7px;border-radius:50%;background:var(--c);display:block;
  box-shadow:0 0 0 3px var(--bg),0 0 0 5px var(--cg);
  transform:scale(.6);opacity:0;transition:transform 420ms var(--cv),opacity 300ms var(--cv)}
.linha.vis .no i{transform:none;opacity:1}
.nc{position:relative;flex:1;min-width:0;display:block;text-align:left;appearance:none;
  background:var(--card);border:1px solid var(--bd);border-radius:12px;box-shadow:var(--sh);
  padding:11px 14px 12px;font:inherit;color:inherit;cursor:pointer;
  opacity:0;transform:translateY(12px);
  transition:opacity 380ms var(--cv),transform 420ms var(--cv),box-shadow 220ms var(--cv);
  will-change:transform}
.linha.vis .nc{opacity:1;transform:none}
.nc:hover{box-shadow:var(--shH)}
.nc:active{transform:scale(.987)!important;transition-duration:110ms}
.nc .top{display:flex;align-items:baseline;gap:8px;margin-bottom:3px}
.nc .nm{font-size:13.5px;font-weight:650;letter-spacing:-.01em;color:var(--t1)}
.nc .nm.sem{opacity:.5;font-weight:500;font-style:italic}
.nc .hh{margin-left:auto;font-size:10.5px;color:var(--t4);flex-shrink:0}
.nc .pasta{font-size:10.5px;font-weight:750;color:var(--c)}
.nc .tx{font-size:13.5px;line-height:1.5;color:var(--t2);
  display:-webkit-box;-webkit-line-clamp:3;-webkit-box-orient:vertical;overflow:hidden}
`,
  corpoOrb: `<div class="legenda"><span><i class="l"></i>lua = uma nota desta pasta</span><span><i class="p"></i>bolha = subpasta, entra dentro</span></div>
  <div class="orb-dica" id="dica">as luas do anel de dentro são as notas daqui · toque numa pra ler</div>`,
  js: `
const TETO_LUAS=6;
let luaSel=null;
/* nesta proposta as subpastas ficam num anel mais largo, pra abrir espaço
   pro anel de notas — sem isso as luas não teriam onde nascer */
function posicoes(n){
  if(!n)return[];
  const m=medidas(),{teto}=tetoPiso(m);
  const piso=m.rFoco+m.rSat+m.folga+46;
  const preciso=(m.porNo*n)/(2*Math.PI);
  const base=Math.max(piso,preciso);
  const raio=teto>base?base+(teto-base)*0.5:Math.max(m.rFoco+m.rSat+18,Math.min(base,teto));
  return Array.from({length:n},(_,i)=>{
    const a=-Math.PI/2+(i*2*Math.PI/n);
    return {x:Math.cos(a)*raio,y:Math.sin(a)*raio,raio};
  });
}
function extras(foco,pos){
  const m=medidas();
  const raioSat=pos.length?pos[0].raio:0;
  /* anel de notas: entre a borda da bolha e a borda interna das subpastas */
  const interno=raioSat?Math.max(m.rFoco+26,(m.rFoco+ (raioSat-m.rSat))/2):m.rFoco+34;
  const d=diretas(foco);
  const mostra=d.length>TETO_LUAS?d.slice(0,TETO_LUAS-1):d;
  const resto=d.length-mostra.length;
  const total=mostra.length+(resto?1:0);
  const vistos=new Set();
  const alvo=[];
  for(let i=0;i<total;i++){
    /* começa em 30° pra não empilhar em cima da linha de subpasta do topo */
    const a=(-Math.PI/2)+(Math.PI/6)+(i*2*Math.PI/Math.max(total,1));
    alvo.push({x:Math.cos(a)*interno,y:Math.sin(a)*interno,a});
  }
  mostra.forEach((n,i)=>{vistos.add('lua-'+n.id);lua('lua-'+n.id,n,alvo[i],i,false)});
  if(resto)  {vistos.add('lua-mais');lua('lua-mais',{id:'mais',nome:'+'+resto,t:''},alvo[total-1],total-1,true)}
  [...mundo.querySelectorAll('.lua')].forEach(el=>{
    if(vistos.has(el.dataset.k))return;
    el.style.opacity='0';el.style.transform='translate(0px,0px) scale(.4)';
    clearTimeout(el._t);el._t=setTimeout(()=>el.remove(),320);
  });
  /* anel pontilhado das notas */
  let c=document.getElementById('luaOrb');
  if(!c){c=document.createElementNS('http://www.w3.org/2000/svg','circle');c.id='luaOrb';
    c.setAttribute('class','lua-orb');svg.appendChild(c)}
  c.setAttribute('r',d.length?interno.toFixed(1):0);
  fechaBalao();
}
function lua(k,nota,p,i,ehMais){
  let el=[...mundo.querySelectorAll('.lua')].find(x=>x.dataset.k===k);
  let nasceu=false;
  if(!el){
    nasceu=true;
    el=document.createElement('button');el.type='button';el.className='lua'+(ehMais?' mais':'');
    el.dataset.k=k;
    el.innerHTML=ehMais?'':'<span class="rot"></span>';
    el.addEventListener('click',e=>{e.stopPropagation();ehMais?abreTodas():abreBalao(el,nota)});
    mundo.appendChild(el);
  }
  const tr='translate('+p.x.toFixed(1)+'px,'+p.y.toFixed(1)+'px)';
  el.style.setProperty('--ltr',tr);
  el.dataset.x=p.x;el.dataset.y=p.y;
  const cor=acha(FOCO).cor||'#c9cfe0';
  el.style.setProperty('--brilho',alfa(cor,.55));
  if(ehMais)el.textContent='+'+nota.nome.replace('+','');
  else{
    el.querySelector('.rot').textContent=nota.nome||nota.t.slice(0,22)+'…';
    el.classList.toggle('esq',p.x<-2);
  }
  if(nasceu){
    el.style.transition='none';el.style.opacity='0';el.style.transform='translate(0px,0px) scale(.35)';
    requestAnimationFrame(()=>requestAnimationFrame(()=>{
      el.style.transition='';el.style.transitionDelay=(120+i*30)+'ms';
      el.style.opacity='1';el.style.transform=tr;
      clearTimeout(el._d);el._d=setTimeout(()=>{el.style.transitionDelay=''},120+i*30+520);
    }));
  }else{el.style.transitionDelay='';el.style.opacity='1';el.style.transform=tr}
}
function abreBalao(el,nota){
  let b=document.getElementById('balao');
  if(!b){b=document.createElement('div');b.id='balao';b.className='balao';document.getElementById('orbPalco').appendChild(b)}
  document.querySelectorAll('.lua.sel').forEach(x=>x.classList.remove('sel'));
  el.classList.add('sel'); luaSel=nota.id;
  const d=diretas(FOCO), idx=d.findIndex(n=>n.id===nota.id);
  b.innerHTML='<div class="balao-hd"><strong>'+esc(nota.nome||'sem nome')+'</strong>'+
    '<span class="h">'+esc(nota.h||'')+'</span><button onclick="fechaBalao()">✕</button></div>'+
    '<div class="balao-tx">'+esc(nota.t)+'</div>'+
    '<div class="nav"><button onclick="pula(-1)">‹ anterior</button><button onclick="pula(1)">próxima ›</button>'+
    '<span class="cont">'+(idx+1)+' de '+d.length+'</span></div>';
  const est=document.querySelector('.palco').classList.contains('estreito');
  if(!est){
    if(b.parentElement!==mundo)mundo.appendChild(b);
    const x=+el.dataset.x, y=+el.dataset.y;
    /* escolhe o lado pela sobra REAL de tela, não pelo sinal de x —
       medindo, a lua da direita jogava o balão em cima do satélite vizinho */
    const pr=document.getElementById('orbPalco').getBoundingClientRect();
    const lr=el.getBoundingClientRect();
    const dir=(pr.right-lr.right>276)?1:((lr.left-pr.left>276)?-1:(x<0?-1:1));
    b.style.marginLeft=(dir>0?x+26:x-276)+'px';
    b.style.marginTop=(y-40)+'px';
    b.style.setProperty('--org',(dir>0?'0%':'100%')+' 26%');
  }else{
    if(b.parentElement!==document.getElementById('orbPalco'))document.getElementById('orbPalco').appendChild(b);
    b.style.marginLeft='';b.style.marginTop='';
  }
  requestAnimationFrame(()=>b.classList.add('on'));
}
function pula(d){
  const ns=diretas(FOCO);
  let i=ns.findIndex(n=>n.id===luaSel);
  i=(i+d+ns.length)%ns.length;
  const alvo=ns[i];
  const el=[...mundo.querySelectorAll('.lua')].find(x=>x.dataset.k==='lua-'+alvo.id);
  if(el)abreBalao(el,alvo); else abreTodas();
}
function fechaBalao(){
  document.getElementById('balao')?.classList.remove('on');
  document.querySelectorAll('.lua.sel').forEach(x=>x.classList.remove('sel'));
}
function abreTodas(){
  const d=diretas(FOCO);
  const el=[...mundo.querySelectorAll('.lua')].find(x=>x.dataset.k==='lua-mais');
  if(el&&d.length)abreBalao(el,d[TETO_LUAS-1]);
}
function aoTocarCentro(){ const d=diretas(FOCO); if(!d.length)return;
  const el=[...mundo.querySelectorAll('.lua')].find(x=>x.dataset.k==='lua-'+d[0].id);
  if(el)abreBalao(el,d[0]); }
function aoNavegar(){}

/* ─── Modo Lista: fio do tempo ─── */
let obs=null;
function listaNova(){
  const w=document.getElementById('listaWrap'); w.className='lst';
  const dias=[];
  NOTAS.forEach(n=>{
    const d=n.h.split(' ')[0];
    let g=dias.find(x=>x.d===d); if(!g){g={d,ns:[]};dias.push(g)}
    g.ns.push(n);
  });
  w.innerHTML='<div class="fio"></div>'+dias.map(g=>
    '<div class="dia"><span class="no"><b></b></span><span class="lb">'+esc(g.d)+'</span></div>'+
    g.ns.map(n=>{const p=n.pasta?acha(n.pasta):null;const c=p?p.cor:'#c8c8d0';
      return '<div class="linha" style="--c:'+c+';--cg:'+alfa(c,.3)+'"><span class="no"><i></i></span>'+
      '<button class="nc"><span class="top">'+(p?'<span class="pasta">'+esc(p.nome)+'</span>':'')+
      '<span class="nm'+(n.nome?'':' sem')+'">'+esc(n.nome||'sem nome')+'</span>'+
      '<span class="hh">'+esc(n.h.split(' ')[1]||'')+'</span></span>'+
      '<span class="tx">'+esc(n.t)+'</span></button></div>'}).join('')
  ).join('');
  if(obs)obs.disconnect();
  obs=new IntersectionObserver(es=>{es.forEach(e=>{if(e.isIntersecting)e.target.classList.add('vis')})},
    {root:document.querySelector('.cena-lista'),rootMargin:'0px 0px -8% 0px',threshold:.12});
  w.querySelectorAll('.linha,.dia').forEach(el=>obs.observe(el));
}
function aoIniciar(){}
function aposLargura(){}
`
};
