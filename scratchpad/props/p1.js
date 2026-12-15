// P1 — "Aqui / Lá dentro": separar por origem, dentro do painel que já existe.
module.exports = {
  arquivo: 'proposta_1_aqui_e_la_dentro.html',
  n: 1,
  titulo: 'Aqui / Lá dentro',
  ideia: 'a bolha do meio passa a dizer, parada na tela, quantas notas moram <i>ali mesmo</i> — e a lista separa "aqui nesta pasta" de "nas subpastas", com a cor de cada subpasta em cada linha.',
  rodape: 'Movimento: o chip da bolha nasce depois dos satélites; abrir "nas subpastas" não mexe nas linhas de cima (elas persistem), só as novas entram escalonadas de 24&nbsp;ms.',
  css: `
/* chip "N aqui" dentro da bolha de foco — presença em repouso, não dica que some */
.orb-chip{
  position:relative;z-index:1;display:none;align-items:center;gap:4px;
  margin-top:3px;padding:3px 9px 3px 8px;border-radius:999px;
  font-size:10.5px;font-weight:750;letter-spacing:.01em;line-height:1;
  color:#fff;background:var(--cor,#9aa1b8);
  box-shadow:0 2px 8px -2px var(--brilho,transparent),inset 0 1px 0 rgba(255,255,255,.28);
  transition:transform 260ms var(--cv),opacity 260ms var(--cv),filter 200ms var(--cv);
}
.orb-foco .orb-chip{display:inline-flex}
.orb-chip.nasce{animation:chipNasce 520ms var(--cv) 180ms both}
@keyframes chipNasce{
  from{opacity:0;transform:translateY(7px) scale(.86)}
  60%{opacity:1;transform:translateY(0) scale(1.06)}
  to{opacity:1;transform:none}
}
.orb-no:active .orb-chip{filter:brightness(1.15)}
.orb-chip.aceso{filter:brightness(1.18)}
/* contagem total sai da bolha e vira sufixo da trilha: um número, um lugar */
.orb-trilha .tot{color:var(--tx4);font-size:11px;font-weight:650;padding-left:6px;white-space:nowrap}
.orb-foco .orb-cont{display:none}

/* painel com duas seções */
.sec{display:block;width:100%;text-align:left;appearance:none;border:0;background:none;
  font:inherit;color:var(--tx4);font-size:10px;font-weight:800;letter-spacing:.09em;
  text-transform:uppercase;padding:12px 10px 6px;cursor:default}
.sec.clica{cursor:pointer;color:var(--tx3);transition:color 160ms var(--cv)}
.sec.clica:hover{color:var(--tx)}
.sec .ch{display:inline-block;transition:transform 260ms var(--cv);margin-right:5px}
.sec.aberta .ch{transform:rotate(90deg)}
.it{display:flex;gap:9px;width:100%;text-align:left;appearance:none;border:0;background:none;
  font:inherit;color:inherit;padding:9px 10px;border-radius:10px;cursor:pointer;
  transition:background-color 160ms var(--cv),transform 120ms var(--cv)}
.it:hover{background:rgba(255,255,255,.05)}
.it:active{transform:scale(.985)}
.it .bol{width:7px;height:7px;border-radius:50%;flex-shrink:0;margin-top:5px;background:var(--c)}
.it .bol.vazia{background:none;box-shadow:inset 0 0 0 1.5px var(--tx4)}
.it .col{min-width:0;flex:1}
.it .nm{font-size:12.5px;font-weight:600;color:var(--tx);display:block}
.it .nm.sem{opacity:.5;font-weight:500;font-style:italic}
.it .pv{font-size:11.5px;line-height:1.45;color:var(--tx4);display:-webkit-box;
  -webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden;margin-top:2px}
.it .de{font-size:10px;font-weight:700;color:var(--c);letter-spacing:.02em}
.it.entra{animation:itEntra 260ms var(--cv) backwards}
@keyframes itEntra{from{opacity:0;transform:translateY(8px)}to{opacity:1;transform:none}}

/* ── Modo Lista: agrupado por pasta, lombada de cor, altura de verdade ── */
.lst{padding:14px 16px 40px;max-width:820px;margin:0 auto}
.gtit{position:sticky;top:0;z-index:3;display:flex;align-items:center;gap:8px;
  padding:10px 4px 8px;margin-top:10px;
  background:linear-gradient(180deg,var(--bg) 62%,rgba(0,0,0,0));
  font-size:11px;font-weight:800;letter-spacing:.08em;text-transform:uppercase;color:var(--t3)}
.gtit .pt{width:9px;height:9px;border-radius:50%;background:var(--c);box-shadow:0 0 0 3px var(--cg)}
.gtit .qt{margin-left:auto;font-weight:700;letter-spacing:0;text-transform:none;color:var(--t4);font-size:11px}
.nc{position:relative;display:block;width:100%;text-align:left;appearance:none;
  background:var(--card);border:1px solid var(--bd);border-left:3px solid var(--c);
  border-radius:12px;box-shadow:var(--sh);padding:11px 14px 12px 13px;margin-bottom:9px;
  font:inherit;color:inherit;cursor:pointer;
  transition:transform 150ms var(--cv),box-shadow 220ms var(--cv);will-change:transform}
.nc:hover{box-shadow:var(--shH);transform:translateY(-1px)}
.nc:active{transform:scale(.988);box-shadow:var(--sh);transition-duration:110ms}
.nc .top{display:flex;align-items:baseline;gap:8px;margin-bottom:3px}
.nc .nm{font-size:13.5px;font-weight:650;letter-spacing:-.01em;color:var(--t1)}
.nc .nm.sem{opacity:.5;font-weight:500;font-style:italic}
.nc .hh{margin-left:auto;font-size:10.5px;color:var(--t4);font-variant-numeric:tabular-nums;flex-shrink:0}
.nc .tx{font-size:13.5px;line-height:1.5;color:var(--t2);
  display:-webkit-box;-webkit-line-clamp:3;-webkit-box-orient:vertical;overflow:hidden}
.nc.mov{transition:transform 420ms var(--cv),box-shadow 220ms var(--cv)}
.nc.entra{animation:ncEntra 300ms var(--cv) backwards}
@keyframes ncEntra{from{opacity:0;transform:translateY(10px) scale(.985)}to{opacity:1;transform:none}}
.filtro{position:sticky;top:0;z-index:6;display:flex;gap:6px;overflow-x:auto;padding:10px 16px;
  background:color-mix(in srgb,var(--bg) 86%,transparent);backdrop-filter:blur(12px);
  border-bottom:1px solid var(--bd);scrollbar-width:none}
.filtro::-webkit-scrollbar{display:none}
.filtro button{appearance:none;border:1px solid var(--bd);background:var(--card);font:inherit;
  font-size:11.5px;font-weight:650;color:var(--t2);padding:5px 11px;border-radius:999px;cursor:pointer;
  white-space:nowrap;display:flex;align-items:center;gap:6px;
  transition:transform 120ms var(--cv),background-color 180ms var(--cv),color 180ms var(--cv)}
.filtro button:active{transform:scale(.95)}
.filtro button[aria-pressed=true]{background:var(--accg);color:var(--acc);border-color:transparent}
.filtro button .pt{width:7px;height:7px;border-radius:50%;background:var(--c)}
`,
  corpoOrb: `<div class="orb-dica" id="dica">toque na plaquinha pra ver só as notas desta pasta · toque numa bolinha pra entrar</div>`,
  corpoLista: `<div class="filtro" id="filtro"></div><div class="lst" id="listaWrap"></div>`,
  js: `
let secAberta=false;
/* o motor chama isto ao fim de cada desenho */
function extras(foco){
  const el=ELEMS.get(chave(foco)); if(!el)return;
  let chip=el.querySelector('.orb-chip');
  const d=diretas(foco).length;
  if(!chip){chip=document.createElement('span');chip.className='orb-chip';el.appendChild(chip)}
  chip.textContent=d?(d+' '+(d===1?'nota aqui':'notas aqui')):'';
  chip.style.display=d?'':'none';
  if(d){chip.classList.remove('nasce');void chip.offsetWidth;chip.classList.add('nasce')}
  /* total recursivo migra pra trilha — um número, um lugar */
  const t=document.getElementById('trilha');
  if(t&&!t.querySelector('.tot')){const s=document.createElement('span');s.className='tot';t.appendChild(s)}
  const s=t.querySelector('.tot'); if(s)s.textContent='· '+totalRec(foco)+' no total';
  const p=document.querySelector('.fcp');
  if(p&&p.classList.contains('on'))painel(foco,true);
}
function aoTocarCentro(){
  const p=document.querySelector('.fcp');
  if(p&&p.classList.contains('on')){fecha()}else{painel(FOCO,false)}
}
function fecha(){
  const p=document.querySelector('.fcp'); if(p)p.classList.remove('on');
  document.querySelectorAll('.orb-chip').forEach(c=>c.classList.remove('aceso'));
  reenquadrar(0,0);
}
function itemHTML(nota,cor,dePasta,entra,i){
  return '<button class="it'+(entra?' entra':'')+'" style="--c:'+(cor||'transparent')+';animation-delay:'+(i*24)+'ms">'+
    '<span class="bol'+(cor?'':' vazia')+'"></span><span class="col">'+
    (dePasta?'<span class="de">'+esc(dePasta)+'</span>':'')+
    '<span class="nm'+(nota.nome?'':' sem')+'">'+esc(nota.nome||'sem nome')+'</span>'+
    '<span class="pv">'+esc(nota.t)+'</span></span></button>';
}
function subNotas(id){
  let out=[];
  filhos(id).forEach(f=>{
    diretas(f.id).forEach(n=>out.push({n,p:f}));
    out=out.concat(subNotas(f.id));
  });
  return out;
}
function painel(id,manter){
  let p=document.querySelector('.fcp');
  if(!p){p=document.createElement('div');p.className='fcp';document.getElementById('orbPalco').appendChild(p)}
  const pasta=acha(id), aqui=diretas(id), sub=subNotas(id);
  const corAqui=pasta.cor||'';
  let h='<div class="fcp-hd"><strong>'+esc(pasta.nome)+'</strong>'+
    '<span class="n">'+aqui.length+' aqui · '+sub.length+' dentro</span>'+
    '<button onclick="fecha()">✕</button></div><div class="fcp-body">';
  h+='<div class="sec">Aqui nesta pasta</div>';
  h+=aqui.length?aqui.map((n,i)=>itemHTML(n,corAqui,'',!manter,i)).join('')
    :'<div class="sec" style="text-transform:none;letter-spacing:0;font-weight:500;font-size:12px;padding:4px 10px 10px">Nenhuma nota solta aqui — está tudo nas subpastas.</div>';
  if(sub.length){
    h+='<button class="sec clica'+(secAberta?' aberta':'')+'" onclick="alternaSec()"><span class="ch">›</span>Nas subpastas ('+sub.length+')</button>';
    if(secAberta)h+='<div id="secSub">'+sub.map((o,i)=>itemHTML(o.n,o.p.cor,o.p.nome,true,i)).join('')+'</div>';
  }
  h+='</div>';
  p.innerHTML=h;
  p.classList.add('on');
  document.querySelectorAll('.orb-foco .orb-chip').forEach(c=>c.classList.add('aceso'));
  const est=document.querySelector('.palco').classList.contains('estreito');
  const r=p.getBoundingClientRect();
  reenquadrar(est?0:-r.width/2, est?-r.height/2:0);
}
/* Abrir "nas subpastas" NÃO redesenha as linhas de cima: elas continuam
   existindo no DOM e não se mexem. Só o bloco novo entra, escalonado. */
function alternaSec(){
  secAberta=!secAberta;
  const p=document.querySelector('.fcp'); if(!p)return;
  const bt=p.querySelector('.sec.clica'); bt.classList.toggle('aberta',secAberta);
  const velho=document.getElementById('secSub');
  if(!secAberta){ if(velho){velho.style.transition='opacity 180ms var(--cv)';velho.style.opacity='0';setTimeout(()=>velho.remove(),180)} return }
  const sub=subNotas(FOCO);
  const d=document.createElement('div'); d.id='secSub';
  d.innerHTML=sub.map((o,i)=>itemHTML(o.n,o.p.cor,o.p.nome,true,i)).join('');
  p.querySelector('.fcp-body').appendChild(d);
}
function aoNavegar(){ const p=document.querySelector('.fcp'); if(p&&p.classList.contains('on'))painel(FOCO,false) }

/* ─── Modo Lista ─── */
let filtroAtivo='todas';
function listaNova(){
  const f=document.getElementById('filtro');
  if(f){
    f.innerHTML='<button data-v="todas" onclick="setFiltro(\\'todas\\')">Todas</button>'+
      PASTAS.filter(p=>!p.pai).map(p=>'<button data-v="'+p.id+'" style="--c:'+p.cor+'" onclick="setFiltro(\\''+p.id+'\\')"><span class="pt"></span>'+esc(p.nome)+'</button>').join('')+
      '<button data-v="soltas" onclick="setFiltro(\\'soltas\\')">Sem pasta</button>';
    [...f.querySelectorAll('button')].forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.v===filtroAtivo)));
  }
  const w=document.getElementById('listaWrap'); w.className='lst';
  const grupos=[];
  const push=(nome,cor,notas)=>{if(notas.length)grupos.push({nome,cor,notas})};
  const dentro=id=>[id].concat(filhos(id).map(x=>x.id));
  if(filtroAtivo==='todas'){
    push('Sem pasta','',diretas(null));
    PASTAS.filter(p=>!p.pai).forEach(p=>{push(p.nome,p.cor,diretas(p.id));filhos(p.id).forEach(s=>push(p.nome+' › '+s.nome,s.cor,diretas(s.id)))});
  }else if(filtroAtivo==='soltas'){ push('Sem pasta','',diretas(null)) }
  else{
    const p=acha(filtroAtivo);
    push(p.nome,p.cor,diretas(p.id));
    filhos(p.id).forEach(s=>push(p.nome+' › '+s.nome,s.cor,diretas(s.id)));
  }
  let i=0;
  w.innerHTML=grupos.map(g=>
    '<div class="gtit" style="--c:'+(g.cor||'#b9b9c2')+';--cg:'+alfa(g.cor||'#b9b9c2',.18)+'"><span class="pt"></span>'+esc(g.nome)+'<span class="qt">'+g.notas.length+'</span></div>'+
    g.notas.map(n=>'<button class="nc entra" data-nid="'+n.id+'" style="--c:'+(g.cor||'#c8c8d0')+';animation-delay:'+(Math.min(i++,10)*26)+'ms">'+
      '<span class="top"><span class="nm'+(n.nome?'':' sem')+'">'+esc(n.nome||'sem nome')+'</span><span class="hh">'+esc(n.h)+'</span></span>'+
      '<span class="tx">'+esc(n.t)+'</span></button>').join('')
  ).join('');
}
/* FLIP: o card que continua na tela desliza pra posição nova em vez de piscar */
function setFiltro(v){
  const w=document.getElementById('listaWrap');
  const vis=document.querySelector('.cena-lista').getBoundingClientRect();
  const antes=new Map();
  w.querySelectorAll('.nc').forEach(el=>antes.set(el.dataset.nid,el.getBoundingClientRect()));
  filtroAtivo=v; listaNova();
  w.querySelectorAll('.nc').forEach(el=>{
    const a=antes.get(el.dataset.nid); if(!a)return;
    const b=el.getBoundingClientRect();
    const dx=a.left-b.left, dy=a.top-b.top;
    if(!dx&&!dy)return;
    /* Medido: sem teto, um card vinha deslizando de 669px de distância em
       420ms — vira borrão, não leitura. Só desliza o card cuja posição ANTIGA
       a pessoa realmente enxergava; o resto entra pela cascata normal. */
    if(a.bottom<vis.top||a.top>vis.bottom)return;
    el.classList.remove('entra');
    el.style.transition='none';
    el.style.transform='translate('+dx+'px,'+dy+'px)';
    requestAnimationFrame(()=>{el.classList.add('mov');el.style.transition='';el.style.transform=''});
  });
}
function aoIniciar(){}
`
};
