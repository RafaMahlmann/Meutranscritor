// Gera a proposta 3 a partir da 1, trocando só os pedaços que mudam. Assim o
// "chrome" do mockup (topo, A A A, rodapé, painel de pastas medido em px
// reais) fica byte a byte igual entre as três — o que muda é o efeito.
const fs=require('fs'),path=require('path');
const dir=__dirname;
let s=fs.readFileSync(path.join(dir,'proposta_brilho_1_vidro.html'),'utf8');
function troca(de,para){
  if(s.indexOf(de)<0){console.error('NÃO ACHEI:\n'+de.slice(0,120));process.exit(1)}
  s=s.replace(de,para);
}
function trocaBloco(ini,fim,para){
  const i=s.indexOf(ini),j=s.indexOf(fim);
  if(i<0||j<0||j<i){console.error('BLOCO NÃO ACHADO: '+ini.slice(0,60));process.exit(1)}
  s=s.slice(0,i)+para+s.slice(j);
}

troca('<title>1 · O reflexo de vidro — Vox</title>','<title>3 · A faísca — Vox</title>');
troca('<h1>Vox · <b>1 · O reflexo de vidro</b></h1>','<h1>Vox · <b>3 · A faísca</b></h1>');
troca('<span class="legenda">a proposta 1</span>','<span class="legenda">a proposta 3</span>');
troca('<div class="aviso ok">reflexo diagonal por cima da tinta</div>',
      '<div class="aviso ok">a cor já chegou; a luz é que viaja</div>');
troca('<div class="aviso">a “pluma” de hoje pinta <b>0 pixels</b> — medido</div>',
      '<div class="aviso">a cor leva 300 ms pra chegar do outro lado</div>');

// ── CSS dos efeitos ──
trocaBloco('/* ── OS EFEITOS DESTA PROPOSTA ── */','.aviso{',
`/* ── OS EFEITOS DESTA PROPOSTA ──
   Aqui a lógica é invertida. Em vez de a cor viajar (e a luz acompanhar), a
   COR CHEGA NA HORA — troca em 110ms, que é rápido demais pra ler como
   viagem — e quem viaja é só a luz: um clarão macio que nasce embaixo do
   dedo, atravessa a linha esticando (feito rastro) e sai pela direita,
   batendo na quina antes de acabar.
   Vantagem: a resposta ao clique é imediata, a linha já está da cor certa
   antes do movimento terminar. É o modelo de "flash de estado" do iOS. */
.fx{position:absolute;pointer-events:none}
.fx-clarao{top:-50%;height:200%;width:128px;left:0;z-index:3;background:var(--gc);will-change:transform,opacity}
body[data-tema=escuro] .fx-clarao{mix-blend-mode:screen}
/* o encosto na quina da direita quando o clarão sai — é a luz batendo no
   fim da placa. É o primeiro item a cortar se ficar demais. */
.fx-quina-d{top:0;bottom:0;right:0;width:26px;z-index:4;opacity:0;background:var(--gq)}
body[data-tema=escuro] .fx-quina-d{mix-blend-mode:screen}
/* modo "como é hoje" — a varredura e a pluma reais do app */
.fx-varre{inset:0;z-index:1}
.fx-pluma-hoje{top:0;bottom:0;width:24px;z-index:2;background:linear-gradient(90deg,var(--pl),transparent)}

`);

// ── guarda em que instante o congelamento está (a camada B anda por
//    transition de CSS, não por WAAPI, então ela não se congela sozinha) ──
troca('var cor=0, modoPico=false, lento=1;','var cor=0, modoPico=false, lento=1, _picoF=0.45;');
troca('  pico:function(f){\n    modoPico=true;lento=8;','  pico:function(f){\n    modoPico=true;lento=8;_picoF=f;');

// ── limpar() precisa devolver a camada B ──
troca(`  pl.querySelectorAll('.fx').forEach(function(e){e.remove()});`,
      `  pl.querySelectorAll('.fx').forEach(function(e){e.remove()});
  var cb=pl.querySelector('.camB');if(cb){cb.style.transition='none';cb.style.opacity='0'}`);

// ── o efeito ──
trocaBloco('// ── PROPOSTA 1: a tinta + o reflexo diagonal ──','function trocar(){',
`// ── PROPOSTA 3: a cor entra de uma vez; a luz é que atravessa ──
function efeitoNovo(i){
  var p=pNovo,pl=plaqDe(p);limpar(p);
  var W=pl.clientWidth,x=dotX(p),L=luz(i);
  // 1. a cor: crossfade de 110ms. Não é corte seco (degradê não interpola
  //    sozinho de uma cor pra outra), mas é rápido o bastante pra ler como
  //    "já está lá".
  var cb=pl.querySelector('.camB');
  cb.style.background=degrade(i);
  cb.style.transition='none';cb.style.opacity='0';void cb.offsetWidth;
  if(modoPico){
    // quadro congelado: põe a opacidade que a camada teria naquele instante
    var pp=Math.min(1,Math.max(0,(_picoF*360)/110));
    cb.style.opacity=String(1-Math.pow(1-pp,2.5));
  }else{
    cb.style.transition='opacity '+D(110)+'ms cubic-bezier(.22,1,.36,1)';
    requestAnimationFrame(function(){cb.style.opacity='1'});
  }
  // 2. o clarão: nasce embaixo do dedo, estica enquanto atravessa (o esticão
  //    é o que faz ler como rastro e não como bolha andando), e apaga.
  var c=fx(p,'fx-clarao');
  c.style.left=(x-64)+'px';
  // Medido: a 1ª versão do clarão usava closest-side num nó alto, e a
  // maior parte da luz caía FORA dos 36px da faixa — amplitude de só 27
  // no tema claro (a proposta 1 fazia 89). Raio explícito e menor, mais um
  // aro escuro de fora no tema claro, é o que dá corpo ao brilho.
  c.style.setProperty('--gc', esc()
    ? 'radial-gradient(62px 42px at 50% 50%,rgba(255,255,255,.98) 0%,'+rgba(L.ca,.80)+' 32%,'
      +rgba(L.ca,.30)+' 60%,rgba(0,0,0,0) 82%)'
    : 'radial-gradient(62px 42px at 50% 50%,rgba(255,255,255,1) 0%,rgba(255,255,255,.72) 32%,'
      +'rgba(255,255,255,.10) 56%,rgba(26,32,58,.12) 70%,rgba(26,32,58,0) 90%)');
  // transform e opacity em duas animações: assim cada um tem a própria curva
  // sem inventar keyframe intermediário de posição.
  anim(p,c,[
    {transform:'translateX(0px) scaleX(.45)',easing:'cubic-bezier(.22,1,.36,1)'},
    {transform:'translateX(6px) scaleX(1)',offset:.13,easing:'cubic-bezier(.25,.8,.3,1)'},
    {transform:'translateX('+(W-x+66)+'px) scaleX(2.25)'}
  ],D(360),'linear');
  anim(p,c,[{opacity:0},{opacity:1,offset:.13},{opacity:1,offset:.62},{opacity:0}],D(360),'linear');
  // 3. a luz batendo na quina da direita, no fim do trajeto
  var q=fx(p,'fx-quina-d');
  q.style.setProperty('--gq', esc()
    ? 'linear-gradient(90deg,rgba(0,0,0,0),'+rgba(L.ca,.75)+')'
    : 'linear-gradient(90deg,rgba(255,255,255,0),rgba(255,255,255,.9))');
  anim(p,q,[{opacity:0,easing:'cubic-bezier(.22,1,.36,1)'},{opacity:0,offset:.5},
            {opacity:1,offset:.74,easing:'cubic-bezier(.3,.7,.3,1)'},{opacity:0}],D(360),'linear');
  soco(p);
  if(!modoPico)pl._t=setTimeout(function(){pintarPlaq(p,i);limpar(p)},D(380));
}

`);

// ── textos do rodapé ──
trocaBloco('  <div class="col">\n    <h4>a ideia</h4>','</div>\n\n<script>',
`  <div class="col">
    <h4>a ideia</h4>
    Nas outras duas a <b>cor</b> viaja. Aqui ela chega de uma vez — 110&nbsp;ms,
    rápido demais pra parecer viagem — e quem atravessa a linha é só
    <b>a luz</b>: um clarão macio que nasce embaixo do dedo, estica enquanto
    corre e sai pela direita. A linha já está da cor certa antes do
    movimento acabar.
  </div>
  <div class="col">
    <h4>por que isso muda a sensação</h4>
    <span class="corta">Medido:</span> hoje a cor só termina de chegar do
    outro lado da linha aos 300&nbsp;ms. Aqui a resposta ao dedo é de
    110&nbsp;ms e o resto é enfeite que <i>não faz esperar</i>. É a mais
    “rápida no dedo” das três — e a que mais lembra o flash de estado do iOS.
  </div>
  <div class="col">
    <h4>o que fica de fora</h4>
    Sem partícula, sem faísca literal, sem eco repetido. São <b>quatro</b>
    movimentos (cor, clarão, quina, soco da bolinha) — já é o limite. Se
    ficar demais, o primeiro a cair é o encosto na quina da direita.
  </div>
  <div class="col">
    <h4>custo e risco</h4>
    Barato: 2 nós temporários, <code>transform</code> e <code>opacity</code>.
    <span class="corta">Risco:</span> como a cor troca junto, num ciclo
    rápido de cliques vira quase um piscar. E perde-se a leitura de
    <i>direção</i> — a varredura de hoje conta melhor “a cor saiu daqui”.
  </div>
`);

fs.writeFileSync(path.join(dir,'proposta_brilho_3_faisca.html'),s);
console.log('proposta_brilho_3_faisca.html gerada:',s.length,'chars');
