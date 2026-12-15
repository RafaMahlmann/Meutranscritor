// P4 — "Lombada": a gaveta nunca some, só encolhe. Descoberta por permanência.
module.exports = {
  arquivo: 'proposta_4_lombada_em_degraus.html',
  n: 4,
  titulo: 'Lombada em degraus',
  ideia: 'a lista de notas nunca some por completo: fica uma lombada fina na borda dizendo “3 aqui · 4 nas subpastas”, com o começo da nota mais recente. Um toque sobe um degrau, outro toque sobe o próximo.',
  rodape: 'Movimento: a lombada troca de conteúdo virando como painel de aeroporto quando você muda de pasta; os degraus usam 380&nbsp;ms com curva de saída forte; o cabeçalho sobe mais devagar que a lista (parallax leve).',
  css: `
/* ── lombada / gaveta em 3 degraus ── */
.lomb{
  position:absolute;top:0;right:0;bottom:0;width:var(--w,54px);z-index:14;
  display:flex;flex-direction:column;overflow:hidden;
  background:linear-gradient(180deg,#2b303c,#22262f);
  border-left:1px solid rgba(255,255,255,.12);
  box-shadow:-14px 0 40px -18px rgba(0,0,0,.8);
  transition:width 380ms var(--cv);
}
.palco.estreito .lomb{top:auto;left:0;right:0;bottom:0;width:auto;height:var(--h,62px);
  border-left:0;border-top:1px solid rgba(255,255,255,.12);border-radius:16px 16px 0 0;
  box-shadow:0 -14px 40px -18px rgba(0,0,0,.8);
  transition:height 380ms var(--cv)}
/* estado fechado: só a lombada vertical */
.lomb-face{
  position:absolute;left:0;top:0;width:54px;height:100%;
  display:flex;flex-direction:column;align-items:center;gap:12px;padding:14px 0;
  cursor:pointer;appearance:none;border:0;background:none;font:inherit;color:inherit;
  transition:opacity 220ms var(--cv);z-index:3;
}
.palco.estreito .lomb-face{width:100%;height:62px;flex-direction:row;justify-content:center;
  align-items:center;gap:10px;padding:0 16px}
.lomb.aberta .lomb-face{opacity:0;pointer-events:none}
.lomb-face .alca{width:4px;height:34px;border-radius:2px;background:rgba(255,255,255,.22);flex-shrink:0}
.palco.estreito .lomb-face .alca{width:36px;height:4px;position:absolute;top:8px;left:50%;margin-left:-18px}
.lomb-face .vert{
  writing-mode:vertical-rl;transform:rotate(180deg);font-size:11.5px;font-weight:750;
  letter-spacing:.02em;color:var(--tx2);white-space:nowrap;overflow:hidden;flex:1;
  display:flex;align-items:flex-end;gap:9px;
}
.palco.estreito .lomb-face .vert{writing-mode:horizontal-tb;transform:none;flex-direction:row;
  align-items:center;justify-content:flex-start;flex:1;min-width:0}
.lomb-face .cor{width:9px;height:9px;border-radius:50%;background:var(--c,#9aa1b8);
  box-shadow:0 0 0 3px var(--cg,transparent);flex-shrink:0}
.lomb-face .num{color:var(--c,var(--tx));font-variant-numeric:tabular-nums}
.lomb-face .pv{color:var(--tx4);font-weight:500;overflow:hidden;text-overflow:ellipsis;
  white-space:nowrap;min-width:0;flex:1}
.palco:not(.estreito) .lomb-face .pv{max-height:190px}
/* virada tipo painel de aeroporto ao trocar de pasta */
.vira{animation:viraFora 180ms var(--cv) forwards}
@keyframes viraFora{to{opacity:0;transform:translateY(-9px)}}
.palco.estreito .vira{animation-name:viraForaH}
@keyframes viraForaH{to{opacity:0;transform:translateX(-14px)}}
.entrou{animation:viraDentro 320ms var(--cv) backwards}
@keyframes viraDentro{from{opacity:0;transform:translateY(11px)}to{opacity:1;transform:none}}
.palco.estreito .entrou{animation-name:viraDentroH}
@keyframes viraDentroH{from{opacity:0;transform:translateX(16px)}to{opacity:1;transform:none}}
/* conteúdo aberto */
.lomb-corpo{position:absolute;inset:0;display:flex;flex-direction:column;
  opacity:0;pointer-events:none;transition:opacity 240ms var(--cv);
  min-width:300px}
.palco.estreito .lomb-corpo{min-width:0}
.lomb.aberta .lomb-corpo{opacity:1;pointer-events:auto}
.lomb-hd{display:flex;align-items:center;gap:9px;padding:14px 14px 10px;flex-shrink:0;
  border-bottom:1px solid rgba(255,255,255,.08);
  transform:translateY(-14px);opacity:0;
  transition:transform 420ms var(--cv) 40ms,opacity 300ms var(--cv) 40ms}
.lomb.aberta .lomb-hd{transform:none;opacity:1}
.lomb-hd .cor{width:10px;height:10px;border-radius:50%;background:var(--c,#9aa1b8);box-shadow:0 0 0 3.5px var(--cg,transparent)}
.lomb-hd strong{flex:1;font-size:13.5px;font-weight:700;color:var(--tx)}
.lomb-hd button{appearance:none;border:0;background:rgba(255,255,255,.07);color:var(--tx2);
  width:24px;height:24px;border-radius:8px;cursor:pointer;font-size:13px;
  transition:transform 120ms var(--cv)}
.lomb-hd button:active{transform:scale(.92)}
.abas{display:flex;gap:4px;padding:9px 12px;flex-shrink:0;
  transform:translateY(-8px);opacity:0;
  transition:transform 420ms var(--cv) 80ms,opacity 300ms var(--cv) 80ms}
.lomb.aberta .abas{transform:none;opacity:1}
.abas button{appearance:none;border:0;background:rgba(255,255,255,.06);font:inherit;font-size:11px;
  font-weight:700;color:var(--tx3);padding:5px 11px;border-radius:999px;cursor:pointer;
  transition:transform 120ms var(--cv),background-color 180ms var(--cv),color 180ms var(--cv)}
.abas button:active{transform:scale(.95)}
.abas button[aria-pressed=true]{background:var(--c,#4a5162);color:#fff}
.lomb-body{flex:1;overflow-y:auto;padding:2px 8px 12px}
.it{display:flex;gap:9px;width:100%;text-align:left;appearance:none;border:0;background:none;
  font:inherit;color:inherit;padding:9px 9px;border-radius:10px;cursor:pointer;
  transition:background-color 150ms var(--cv),transform 120ms var(--cv)}
.it:hover{background:rgba(255,255,255,.05)}
.it:active{transform:scale(.985)}
.it .bol{width:7px;height:7px;border-radius:50%;flex-shrink:0;margin-top:5px;background:var(--c)}
.it .col{min-width:0;flex:1}
.it .de{font-size:10px;font-weight:750;color:var(--c);letter-spacing:.02em}
.it .nm{font-size:12.5px;font-weight:650;color:var(--tx);display:block}
.it .nm.sem{opacity:.5;font-weight:500;font-style:italic}
.it .pv{font-size:11.5px;line-height:1.45;color:var(--tx4);display:-webkit-box;
  -webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden;margin-top:2px}
.it.entra{animation:itEntra 260ms var(--cv) backwards}
@keyframes itEntra{from{opacity:0;transform:translateY(9px)}to{opacity:1;transform:none}}

/* ── Modo Lista: mesma metáfora, lombada de resumo no rodapé ── */
.lst{padding:14px 16px 96px;max-width:820px;margin:0 auto;display:flex;flex-direction:column;gap:9px}
.nc{position:relative;display:block;width:100%;text-align:left;appearance:none;
  background:var(--card);border:1px solid var(--bd);border-radius:12px;box-shadow:var(--sh);
  padding:11px 14px 12px 15px;font:inherit;color:inherit;cursor:pointer;overflow:hidden;
  transition:transform 150ms var(--cv),box-shadow 220ms var(--cv);will-change:transform}
.nc::before{content:'';position:absolute;left:0;top:0;bottom:0;width:3.5px;background:var(--c);opacity:.92}
.nc:hover{box-shadow:var(--shH);transform:translateY(-1px)}
.nc:active{transform:scale(.987);box-shadow:var(--sh);transition-duration:110ms}
.nc .top{display:flex;align-items:baseline;gap:8px;margin-bottom:3px}
.nc .nm{font-size:13.5px;font-weight:650;letter-spacing:-.01em;color:var(--t1)}
.nc .nm.sem{opacity:.5;font-weight:500;font-style:italic}
.nc .hh{margin-left:auto;font-size:10.5px;color:var(--t4);flex-shrink:0}
.nc .pasta{font-size:10.5px;font-weight:750;color:var(--c)}
.nc .tx{font-size:13.5px;line-height:1.5;color:var(--t2);
  display:-webkit-box;-webkit-line-clamp:3;-webkit-box-orient:vertical;overflow:hidden}
.nc.entra{animation:ncEntra 300ms var(--cv) backwards}
@keyframes ncEntra{from{opacity:0;transform:translateY(10px)}to{opacity:1;transform:none}}
.barra{
  position:absolute;left:12px;right:12px;bottom:12px;z-index:9;
  background:var(--card);border:1px solid var(--bd);border-radius:16px;
  box-shadow:0 10px 28px -10px rgba(0,0,0,.28),0 2px 8px -2px rgba(0,0,0,.14);
  overflow:hidden;height:var(--bh,54px);transition:height 380ms var(--cv);
  display:flex;flex-direction:column}
body[data-tema=escuro] .barra{box-shadow:0 10px 30px -8px rgba(0,0,0,.8)}
.barra-face{display:flex;align-items:center;gap:10px;padding:0 16px;height:54px;flex-shrink:0;
  cursor:pointer;appearance:none;border:0;background:none;font:inherit;color:inherit;width:100%;
  transition:transform 120ms var(--cv)}
.barra-face:active{transform:scale(.994)}
.barra-face .cor{width:10px;height:10px;border-radius:50%;background:var(--c,#b9b9c2)}
.barra-face .nm{font-size:13.5px;font-weight:700;letter-spacing:-.012em}
.barra-face .qt{margin-left:auto;font-size:11.5px;font-weight:650;color:var(--t4)}
.barra-face .ch{font-size:13px;color:var(--t4);transition:transform 320ms var(--cv)}
.barra.aberta .barra-face .ch{transform:rotate(-90deg)}
.barra-lista{flex:1;overflow-y:auto;padding:4px 8px 10px;opacity:0;
  transition:opacity 240ms var(--cv)}
.barra.aberta .barra-lista{opacity:1}
.bi{display:flex;align-items:center;gap:10px;width:100%;text-align:left;appearance:none;border:0;
  background:none;font:inherit;color:inherit;padding:9px 10px;border-radius:10px;cursor:pointer;
  transition:background-color 150ms var(--cv),transform 120ms var(--cv)}
.bi:hover{background:var(--accg)}
.bi:active{transform:scale(.985)}
.bi .cor{width:9px;height:9px;border-radius:50%;background:var(--c);flex-shrink:0}
.bi .nm{font-size:13px;font-weight:650}
.bi .qt{margin-left:auto;font-size:11.5px;color:var(--t4);font-variant-numeric:tabular-nums}
.bi[aria-pressed=true]{background:var(--accg);color:var(--acc)}
`,
  corpoOrb: `<div class="orb-dica" id="dica">a faixa da borda mostra sempre o que tem nesta pasta · toque nela pra abrir</div>`,
  corpoLista: `<div class="lst" id="listaWrap"></div><div class="barra" id="barra"></div>`,
  js: `
let degrau=0;            /* 0 = lombada, 1 = meio, 2 = cheia */
let aba='aqui';
const DEG_W=[54,340,520], DEG_H=[62,300,540];
function extras(foco){ lombada(foco,true) }
function aoNavegar(){ /* extras já cuida */ }
function aoTocarCentro(){ passoDegrau() }
function passoDegrau(){ degrau=(degrau+1)%3; aplicaDegrau() }
function fechaLomb(){ degrau=0; aplicaDegrau() }
function aplicaDegrau(){
  const l=document.getElementById('lomb'); if(!l)return;
  const est=document.querySelector('.palco').classList.contains('estreito');
  const pal=document.getElementById('orbPalco').getBoundingClientRect();
  const w=Math.min(DEG_W[degrau],pal.width-40), h=Math.min(DEG_H[degrau],pal.height-70);
  l.style.setProperty('--w',w+'px'); l.style.setProperty('--h',h+'px');
  l.classList.toggle('aberta',degrau>0);
  reenquadrar(est?0:-(w-54)/2, est?-(h-62)/2:0);
}
function lombada(foco,animaTroca){
  let l=document.getElementById('lomb');
  const primeira=!l;
  if(!l){
    l=document.createElement('div');l.id='lomb';l.className='lomb';
    l.innerHTML='<button class="lomb-face" id="lombFace" onclick="passoDegrau()"></button>'+
      '<div class="lomb-corpo" id="lombCorpo"></div>';
    document.getElementById('orbPalco').appendChild(l);
  }
  const p=acha(foco), aqui=diretas(foco), sub=subNotas(foco);
  const cor=p.cor||'#9aa1b8';
  l.style.setProperty('--c',cor); l.style.setProperty('--cg',alfa(cor,.22));
  const face=document.getElementById('lombFace');
  const recente=aqui[0]||(sub[0]&&sub[0].n);
  const novo='<span class="alca"></span><span class="vert"><span class="cor"></span>'+
    '<b>'+esc(p.nome)+'</b><span class="num">'+aqui.length+' aqui</span>'+
    (sub.length?'<span style="color:var(--tx4);font-weight:600">'+sub.length+' nas subpastas</span>':'')+
    (recente?'<span class="pv">'+esc((recente.nome?recente.nome+' — ':'')+recente.t)+'</span>':'')+'</span>';
  if(primeira||!animaTroca){face.innerHTML=novo}
  else{
    /* vira como painel de aeroporto: o velho sai, o novo entra por trás */
    const velho=face.querySelector('.vert');
    if(velho){velho.classList.add('vira');setTimeout(()=>velho.remove(),180)}
    setTimeout(()=>{
      const tmp=document.createElement('div');tmp.innerHTML=novo;
      const nv=tmp.querySelector('.vert');nv.classList.add('entrou');
      if(!face.querySelector('.alca'))face.insertAdjacentHTML('afterbegin','<span class="alca"></span>');
      face.appendChild(nv);
    },140);
  }
  const c=document.getElementById('lombCorpo');
  const lista=aba==='aqui'?aqui.map(n=>({n,p})):sub;
  c.innerHTML='<div class="lomb-hd"><span class="cor"></span><strong>'+esc(p.nome)+'</strong>'+
    '<button onclick="fechaLomb()">✕</button></div>'+
    '<div class="abas"><button data-a="aqui" aria-pressed="'+(aba==='aqui')+'" onclick="setAba(\\'aqui\\')">Aqui ('+aqui.length+')</button>'+
    (sub.length?'<button data-a="sub" aria-pressed="'+(aba==='sub')+'" onclick="setAba(\\'sub\\')">Nas subpastas ('+sub.length+')</button>':'')+'</div>'+
    '<div class="lomb-body">'+(lista.length?lista.map((o,i)=>
      '<button class="it entra" style="--c:'+(o.p.cor||'#9aa1b8')+';animation-delay:'+(i*24)+'ms">'+
      '<span class="bol"></span><span class="col">'+
      (aba==='sub'?'<span class="de">'+esc(o.p.nome)+'</span>':'')+
      '<span class="nm'+(o.n.nome?'':' sem')+'">'+esc(o.n.nome||'sem nome')+'</span>'+
      '<span class="pv">'+esc(o.n.t)+'</span></span></button>').join('')
      :'<div style="padding:18px 12px;font-size:12px;color:var(--tx4);text-align:center">Nada aqui.</div>')+'</div>';
  aplicaDegrau();
}
function setAba(a){aba=a;lombada(FOCO,false)}
function subNotas(id){let out=[];filhos(id).forEach(f=>{diretas(f.id).forEach(n=>out.push({n,p:f}));out=out.concat(subNotas(f.id))});return out}

/* ─── Modo Lista: barra de resumo no rodapé, mesmos degraus ─── */
let filtro='todas', barraAberta=false;
function listaNova(){
  const w=document.getElementById('listaWrap'); w.className='lst';
  let notas;
  if(filtro==='todas')notas=NOTAS;
  else if(filtro==='')notas=diretas(null);
  else{const ids=new Set([filtro].concat(filhos(filtro).map(f=>f.id)));notas=NOTAS.filter(n=>ids.has(n.pasta))}
  w.innerHTML=notas.map((n,i)=>{
    const p=n.pasta?acha(n.pasta):null;
    return '<button class="nc entra" style="--c:'+(p?p.cor:'#c8c8d0')+';animation-delay:'+(Math.min(i,10)*26)+'ms">'+
      '<span class="top">'+(p?'<span class="pasta">'+esc(p.nome)+'</span>':'')+
      '<span class="nm'+(n.nome?'':' sem')+'">'+esc(n.nome||'sem nome')+'</span>'+
      '<span class="hh">'+esc(n.h)+'</span></span><span class="tx">'+esc(n.t)+'</span></button>';
  }).join('');
  barra(notas.length);
}
function barra(qt){
  const b=document.getElementById('barra'); if(!b)return;
  const alvo=filtro==='todas'?{nome:'Todas as notas',cor:'#b9b9c2'}:(filtro===''?{nome:'Sem pasta',cor:'#b9b9c2'}:acha(filtro));
  const opc=[{id:'todas',nome:'Todas as notas',cor:'#b9b9c2',q:NOTAS.length},
    {id:'',nome:'Sem pasta',cor:'#b9b9c2',q:diretas(null).length}]
    .concat(PASTAS.map(p=>({id:p.id,nome:(p.pai?acha(p.pai).nome+' › ':'')+p.nome,cor:p.cor,q:totalRec(p.id)})));
  b.style.setProperty('--c',alvo.cor||'#b9b9c2');
  b.innerHTML='<button class="barra-face" onclick="alternaBarra()"><span class="cor"></span>'+
    '<span class="nm">'+esc(alvo.nome)+'</span><span class="qt">'+qt+' '+(qt===1?'nota':'notas')+'</span>'+
    '<span class="ch">›</span></button><div class="barra-lista">'+
    opc.map(o=>'<button class="bi" style="--c:'+o.cor+'" aria-pressed="'+(String(o.id)===String(filtro))+'" onclick="setFiltro(\\''+o.id+'\\')">'+
      '<span class="cor"></span><span class="nm">'+esc(o.nome)+'</span><span class="qt">'+o.q+'</span></button>').join('')+'</div>';
  b.classList.toggle('aberta',barraAberta);
  b.style.setProperty('--bh',(barraAberta?Math.min(340,document.querySelector('.cena-lista').clientHeight-80):54)+'px');
}
function alternaBarra(){barraAberta=!barraAberta;listaNova()}
function setFiltro(v){filtro=v;barraAberta=false;listaNova()}
function aoIniciar(){}
function aposLargura(){aplicaDegrau()}
`
};
