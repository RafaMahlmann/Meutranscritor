// P3 — "Espiada": anel segmentado (uma fatia por nota) + popover ancorado à bolha.
module.exports = {
  arquivo: 'proposta_3_espiada_ancorada.html',
  n: 3,
  titulo: 'Espiada ancorada',
  ideia: 'o anel da bolha vira <i>fatiado</i> — uma fatia por nota que mora ali — e o toque abre um cartãozinho preso à bolha, no maior vão livre da órbita, em vez de um painel que cobre metade da tela.',
  rodape: 'Movimento: o anel se desenha fatia por fatia (55&nbsp;ms cada) quando a pasta entra em foco; o cartão nasce do ponto da bolha; tocar numa nota desliza pro texto sem trocar de tela.',
  css: `
/* anel fatiado: uma fatia por nota direta — presença em repouso */
.segsvg{position:absolute;inset:-7px;pointer-events:none;overflow:visible;opacity:0;
  transition:opacity 300ms var(--cv)}
.orb-foco .segsvg{opacity:1}
.segsvg circle{fill:none;stroke:var(--cor,#9aa1b8);stroke-width:2.6;stroke-linecap:round;
  transform:rotate(-90deg);transform-origin:50% 50%;
  filter:drop-shadow(0 0 5px var(--brilho,transparent));
  transition:stroke-dashoffset 620ms var(--cv),stroke-dasharray 300ms var(--cv)}
.orb-foco .orb-anel{opacity:.16}
.seg-legenda{position:absolute;left:50%;bottom:-25px;transform:translateX(-50%);
  font-size:10px;font-weight:700;letter-spacing:.02em;color:var(--tx4);white-space:nowrap;
  pointer-events:none;opacity:0;transition:opacity 300ms var(--cv) 260ms}
.orb-foco .seg-legenda{opacity:1}

/* popover ancorado */
.pop{
  position:absolute;left:0;top:0;width:272px;max-height:262px;margin:-131px 0 0 -136px;
  display:flex;flex-direction:column;overflow:hidden;z-index:14;
  background:linear-gradient(168deg,#2b303c,#20242d);
  border:1px solid rgba(255,255,255,.13);border-radius:15px;
  box-shadow:0 18px 44px -14px rgba(0,0,0,.9),0 4px 12px -4px rgba(0,0,0,.6),
    inset 0 1px 0 rgba(255,255,255,.07);
  opacity:0;visibility:hidden;transform:scale(.9);transform-origin:var(--org,50% 50%);
  transition:opacity 220ms var(--cv),transform 340ms var(--cv),visibility 340ms;
  will-change:transform;
}
.pop.on{opacity:1;visibility:visible;transform:none}
.pop .seta{position:absolute;width:11px;height:11px;background:#2b303c;
  border-left:1px solid rgba(255,255,255,.13);border-top:1px solid rgba(255,255,255,.13);
  transform:rotate(var(--rot,45deg));border-radius:2px}
.palco.estreito .pop{position:absolute;left:12px;right:12px;top:auto;bottom:12px;width:auto;
  margin:0;max-height:52%;transform:scale(.94) translateY(12px)}
.palco.estreito .pop.on{transform:none}
.palco.estreito .pop .seta{display:none}
.pop-hd{display:flex;align-items:center;gap:8px;padding:11px 13px 9px;flex-shrink:0;
  border-bottom:1px solid rgba(255,255,255,.08)}
.pop-hd .vb{appearance:none;border:0;background:rgba(255,255,255,.07);color:var(--tx2);
  width:22px;height:22px;border-radius:7px;cursor:pointer;font-size:13px;line-height:1;flex-shrink:0;
  display:none;align-items:center;justify-content:center;transition:transform 120ms var(--cv)}
.pop.dentro .pop-hd .vb{display:flex}
.pop-hd .vb:active{transform:scale(.92)}
.pop-hd strong{flex:1;font-size:12.5px;font-weight:700;color:var(--tx);min-width:0;
  overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.pop-hd .n{font-size:10.5px;color:var(--tx4);font-weight:650;white-space:nowrap}
.pop-hd .x{appearance:none;border:0;background:none;color:var(--tx3);cursor:pointer;font-size:14px;padding:0 2px}
/* A página A fica em FLUXO (é ela que dá altura ao cartão) e a B sobrepõe.
   Achado medindo: com as duas absolutas, .pop-tr colapsava pra 0px de altura
   e o cartão abria só com cabeçalho e rodapé — a lista não aparecia. */
.pop-tr{position:relative;min-height:0;overflow:hidden;flex:0 1 auto}
.pop-pg{overflow-y:auto;padding:5px;
  transition:transform 340ms var(--cv),opacity 240ms var(--cv)}
.pop-pg.a{position:relative;max-height:186px}
.pop-pg.b{position:absolute;inset:0;padding:12px 14px 16px;font-size:12.5px;
  line-height:1.58;color:var(--tx2);transform:translateX(100%);opacity:0}
.pop.dentro .pop-pg.a{transform:translateX(-24%);opacity:0}
.pop.dentro .pop-pg.b{transform:none;opacity:1}
.it{display:block;width:100%;text-align:left;appearance:none;border:0;background:none;
  font:inherit;color:inherit;padding:8px 9px;border-radius:9px;cursor:pointer;
  transition:background-color 150ms var(--cv),transform 120ms var(--cv)}
.it:hover{background:rgba(255,255,255,.055)}
.it:active{transform:scale(.98)}
.it .nm{font-size:12.5px;font-weight:650;color:var(--tx);display:block}
.it .nm.sem{opacity:.5;font-weight:500;font-style:italic}
.it .pv{font-size:11px;line-height:1.4;color:var(--tx4);display:-webkit-box;
  -webkit-line-clamp:1;-webkit-box-orient:vertical;overflow:hidden;margin-top:1px}
.it.entra{animation:itEntra 250ms var(--cv) backwards}
@keyframes itEntra{from{opacity:0;transform:translateY(7px)}to{opacity:1;transform:none}}
.pop .rodape-sub{padding:8px 13px 10px;border-top:1px solid rgba(255,255,255,.07);
  font-size:10.5px;color:var(--tx4);flex-shrink:0}

/* ── Modo Lista: mesma ideia, espiada que nasce do card ── */
.lst{padding:14px 16px 60px;max-width:800px;margin:0 auto;display:flex;flex-direction:column;gap:8px}
.nc{position:relative;display:block;width:100%;text-align:left;appearance:none;
  background:var(--card);border:1px solid var(--bd);border-radius:12px;box-shadow:var(--sh);
  padding:11px 14px 12px;font:inherit;color:inherit;cursor:pointer;overflow:hidden;
  transition:transform 150ms var(--cv),box-shadow 220ms var(--cv),opacity 220ms var(--cv);
  will-change:transform}
.nc::before{content:'';position:absolute;left:0;top:0;bottom:0;width:3px;background:var(--c);opacity:.9}
.nc:hover{box-shadow:var(--shH);transform:translateY(-1px)}
.nc:active{transform:scale(.986);box-shadow:var(--sh);transition-duration:110ms}
.nc .top{display:flex;align-items:baseline;gap:8px;margin-bottom:3px}
.nc .nm{font-size:13.5px;font-weight:650;letter-spacing:-.01em;color:var(--t1)}
.nc .nm.sem{opacity:.5;font-weight:500;font-style:italic}
.nc .hh{margin-left:auto;font-size:10.5px;color:var(--t4);flex-shrink:0}
.nc .pasta{font-size:10.5px;font-weight:700;color:var(--c);letter-spacing:.01em}
.nc .tx{font-size:13.5px;line-height:1.5;color:var(--t2);
  display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden}
.nc.entra{animation:ncEntra 300ms var(--cv) backwards}
@keyframes ncEntra{from{opacity:0;transform:translateY(9px) scale(.99)}to{opacity:1;transform:none}}
.veu{position:absolute;inset:0;background:rgba(0,0,0,.34);opacity:0;pointer-events:none;z-index:20;
  transition:opacity 240ms var(--cv);backdrop-filter:blur(2px)}
.veu.on{opacity:1;pointer-events:auto}
.espia{
  position:absolute;z-index:21;background:var(--card);border:1px solid var(--bd);
  border-radius:15px;box-shadow:0 22px 60px -18px rgba(0,0,0,.5),0 6px 18px -6px rgba(0,0,0,.25);
  display:flex;flex-direction:column;overflow:hidden;
  opacity:0;visibility:hidden;transform:scale(.9);transform-origin:var(--org,50% 50%);
  transition:opacity 200ms var(--cv),transform 360ms var(--cv),visibility 360ms}
.espia.on{opacity:1;visibility:visible;transform:none}
.espia-hd{display:flex;align-items:center;gap:9px;padding:13px 15px 10px;border-bottom:1px solid var(--bd)}
.espia-hd .pt{width:9px;height:9px;border-radius:50%;background:var(--c)}
.espia-hd strong{flex:1;font-size:14px;letter-spacing:-.012em}
.espia-hd button{appearance:none;border:0;background:none;color:var(--t3);font-size:16px;cursor:pointer;padding:0 3px}
.espia-tx{padding:14px 16px 18px;overflow-y:auto;font-size:14.5px;line-height:1.62;color:var(--t2)}
`,
  corpoOrb: `<div class="orb-dica" id="dica">as fatias do anel são as notas desta pasta · toque na bolha pra espiar</div>`,
  corpoLista: `<div class="lst" id="listaWrap"></div><div class="veu" id="veu" onclick="fechaEspia()"></div><div class="espia" id="espia"></div>`,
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
  /* desenha fatia por fatia ao entrar na pasta */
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
function fechaPop(){document.getElementById('pop')?.classList.remove('on')}
/* maior vão angular entre satélites — é ali que o cartão cabe sem tapar nada */
function melhorAngulo(){
  if(!angs.length)return Math.PI/2;
  const s=[...angs].sort((a,b)=>a-b);
  let melhor=0,tam=-1;
  for(let i=0;i<s.length;i++){
    const a=s[i], b=(i+1<s.length)?s[i+1]:s[0]+2*Math.PI;
    if(b-a>tam){tam=b-a;melhor=(a+b)/2}
  }
  return melhor;
}
function abrePop(id){
  let p=document.getElementById('pop');
  if(!p){p=document.createElement('div');p.id='pop';p.className='pop';document.getElementById('orbPalco').appendChild(p)}
  const pasta=acha(id), d=diretas(id), nSub=filhos(id).length;
  p.classList.remove('dentro');
  p.innerHTML='<span class="seta"></span>'+
    '<div class="pop-hd"><button class="vb" onclick="voltaPop()">‹</button>'+
    '<strong id="popTit">'+esc(pasta.nome)+'</strong><span class="n">'+d.length+' aqui</span>'+
    '<button class="x" onclick="fechaPop()">✕</button></div>'+
    '<div class="pop-tr"><div class="pop-pg a">'+
    (d.length?d.map((n,i)=>'<button class="it entra" style="animation-delay:'+(i*22)+'ms" onclick="entraNota(\\''+n.id+'\\')">'+
      '<span class="nm'+(n.nome?'':' sem')+'">'+esc(n.nome||'sem nome')+'</span>'+
      '<span class="pv">'+esc(n.t)+'</span></button>').join('')
     :'<div style="padding:16px 12px;font-size:12px;color:var(--tx4);text-align:center">Nada solto aqui — tudo mora nas subpastas.</div>')+
    '</div><div class="pop-pg b" id="popTexto"></div></div>'+
    (nSub?'<div class="rodape-sub">'+nSub+' '+(nSub===1?'subpasta continua':'subpastas continuam')+' na órbita, atrás deste cartão</div>':'');
  const est=document.querySelector('.palco').classList.contains('estreito');
  if(!est){
    const m=medidas(), a=melhorAngulo();
    const dist=m.rFoco+150;
    const x=Math.cos(a)*dist, y=Math.sin(a)*dist;
    p.style.transform='';
    p.style.left='0';p.style.top='0';
    p.style.marginLeft=(x-136)+'px';p.style.marginTop=(y-131)+'px';
    /* nasce do lado que aponta pra bolha */
    const ox=50-Math.cos(a)*50, oy=50-Math.sin(a)*50;
    p.style.setProperty('--org',ox+'% '+oy+'%');
    const s=p.querySelector('.seta');
    s.style.left=(136-Math.cos(a)*142)+'px';
    s.style.top=(131-Math.sin(a)*136)+'px';
    s.style.setProperty('--rot',(a*180/Math.PI+225)+'deg');
    /* o cartão vive no mundo: acompanha o pan da órbita */
    if(p.parentElement!==mundo)mundo.appendChild(p);
  }else{
    if(p.parentElement!==document.getElementById('orbPalco'))document.getElementById('orbPalco').appendChild(p);
    p.style.marginLeft='';p.style.marginTop='';p.style.left='';p.style.top='';
    p.style.setProperty('--org','50% 0%');
  }
  requestAnimationFrame(()=>p.classList.add('on'));
}
function entraNota(nid){
  const n=NOTAS.find(x=>x.id===nid), p=document.getElementById('pop');
  document.getElementById('popTexto').textContent=n.t;
  document.getElementById('popTit').textContent=n.nome||'sem nome';
  p.classList.add('dentro');
}
function voltaPop(){
  const p=document.getElementById('pop');
  p.classList.remove('dentro');
  document.getElementById('popTit').textContent=acha(FOCO).nome;
}
function aoNavegar(){const p=document.getElementById('pop');if(p&&p.classList.contains('on'))abrePop(FOCO)}

/* ─── Modo Lista: a espiada nasce do card tocado ─── */
function listaNova(){
  const w=document.getElementById('listaWrap'); w.className='lst';
  w.innerHTML=NOTAS.map((n,i)=>{
    const p=n.pasta?acha(n.pasta):null;
    return '<button class="nc entra" style="--c:'+(p?p.cor:'#c8c8d0')+';animation-delay:'+(Math.min(i,10)*26)+'ms" onclick="abreEspia(this,\\''+n.id+'\\')">'+
      '<span class="top">'+(p?'<span class="pasta">'+esc(p.nome)+'</span>':'')+
      '<span class="nm'+(n.nome?'':' sem')+'">'+esc(n.nome||'sem nome')+'</span>'+
      '<span class="hh">'+esc(n.h)+'</span></span>'+
      '<span class="tx">'+esc(n.t)+'</span></button>';
  }).join('');
}
function abreEspia(bt,nid){
  const n=NOTAS.find(x=>x.id===nid), p=n.pasta?acha(n.pasta):null;
  const cena=document.querySelector('.cena-lista'), e=document.getElementById('espia');
  const cr=cena.getBoundingClientRect(), r=bt.getBoundingClientRect();
  const larg=Math.min(560,cr.width-40), alt=Math.min(360,cr.height-60);
  const L=(cr.width-larg)/2, T=Math.max(20,Math.min(cr.height-alt-20,r.top-cr.top-30));
  e.style.left=L+'px';e.style.top=T+'px';e.style.width=larg+'px';e.style.maxHeight=alt+'px';
  /* origem = o ponto exato do card tocado, em % do cartão de espiada */
  const ox=(r.left+r.width/2-cr.left-L)/larg*100, oy=(r.top+r.height/2-cr.top-T)/alt*100;
  e.style.setProperty('--org',ox.toFixed(1)+'% '+oy.toFixed(1)+'%');
  e.style.setProperty('--c',p?p.cor:'#c8c8d0');
  e.innerHTML='<div class="espia-hd"><span class="pt"></span><strong>'+esc(n.nome||'sem nome')+'</strong>'+
    '<button onclick="fechaEspia()">✕</button></div><div class="espia-tx">'+esc(n.t)+'</div>';
  document.getElementById('veu').classList.add('on');
  requestAnimationFrame(()=>e.classList.add('on'));
}
function fechaEspia(){
  document.getElementById('espia')?.classList.remove('on');
  document.getElementById('veu')?.classList.remove('on');
}
function aoIniciar(){}
`
};
