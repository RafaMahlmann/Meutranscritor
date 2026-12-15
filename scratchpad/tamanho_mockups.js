// Põe o mesmo controle de tamanho do índice nos 5 mockups.
//
// Eles são layout de tela cheia: body flex-column com .topo (fixo), .arena
// (flex:1) e .rodape (fixo). O palco dentro da arena é height:100%.
//
// Duas armadilhas medidas antes de chegar nesta versão:
//  1. encolher a altura do body na proporção do zoom (pra "caber numa tela")
//     zerava a arena — o topo e o rodapé, que crescem junto, comiam todo o
//     espaço e o palco ia a 0px de altura;
//  2. dar min-height à arena não resolvia: o palco é height:100% e isso só
//     resolve contra um pai com altura EXPLÍCITA. Com min-height o palco
//     caía pra altura do conteúdo (96px de 528 disponíveis).
// Por isso a arena recebe height explícita, calculada a partir da altura que
// ela tinha antes de ampliar, e o body cresce e rola em vez de cortar.
const fs = require('fs');
const path = require('path');

const DIR = __dirname;
const ARQS = [
  'proposta_fl_1_vidro_furado.html',
  'proposta_fl_2_doca.html',
  'proposta_fl_3_no_mapa.html',
  'proposta_fl_4_leitor_unico.html',
  'proposta_fl_5_mesa.html',
];

const CSS = `
/* ── TAMANHO DA LEITURA (29/08) ──
   Esta página costuma ser lida dentro de um painel, onde o Ctrl+ do navegador
   aumenta só a moldura e não mexe no conteúdo. Então o tamanho é controle da
   própria página. Ver tamanho_mockups.js pro porquê da altura explícita. */
body{zoom:var(--esc,1)}
body.ampliado{height:auto;min-height:100%;overflow-y:auto}
.tam{display:flex;align-items:baseline;gap:0}
.tam button{
  appearance:none;border:0;background:none;font-family:inherit;color:inherit;opacity:.5;
  cursor:pointer;padding:3px 9px;border-radius:7px;font-weight:750;line-height:1;
  transition:opacity 160ms cubic-bezier(.22,1,.36,1),transform 110ms cubic-bezier(.22,1,.36,1);
}
.tam button:active{transform:scale(.94)}
.tam button[aria-pressed=true]{opacity:1;background:#fff;box-shadow:0 1px 2px rgba(0,0,0,.12)}
body[data-tema=escuro] .tam button[aria-pressed=true]{background:#33333a}
.tam button:nth-child(1){font-size:12px}
.tam button:nth-child(2){font-size:15px}
.tam button:nth-child(3){font-size:19px}
`;

const HTML = `  <div class="grupo tam" role="group" aria-label="Tamanho">
    <button type="button" data-esc="1" aria-pressed="true" title="Tamanho normal">A</button>
    <button type="button" data-esc="1.3" aria-pressed="false" title="Maior">A</button>
    <button type="button" data-esc="1.6" aria-pressed="false" title="Bem maior">A</button>
  </div>
`;

const JS = `
// ── tamanho da leitura ──
(function(){
  var bTam=[].slice.call(document.querySelectorAll('.tam button'));
  var arena=document.querySelector('.arena');
  var alturaBase=0;   // altura da arena no tamanho normal, medida uma vez só
  function setEsc(v,botao){
    v=parseFloat(v)||1;
    if(!alturaBase&&arena)alturaBase=Math.round(arena.getBoundingClientRect().height);
    document.documentElement.style.setProperty('--esc',v);
    document.body.classList.toggle('ampliado',v>1);
    if(arena){
      if(v>1){arena.style.height=alturaBase+'px';arena.style.flex='0 0 auto'}
      else{arena.style.height='';arena.style.flex=''}
    }
    bTam.forEach(function(b){b.setAttribute('aria-pressed',String(b===botao))});
    try{localStorage.setItem('vox_props_esc',String(v))}catch(e){}
    // o mockup mede o palco pra posicionar as bolinhas: precisa remedir
    setTimeout(function(){
      if(typeof desenhar==='function'){try{desenhar()}catch(e){}}
      window.dispatchEvent(new Event('resize'));
    },80);
  }
  bTam.forEach(function(b){b.onclick=function(){setEsc(b.dataset.esc,b)}});
  try{
    var salvo=localStorage.getItem('vox_props_esc');
    var alvo=salvo&&bTam.filter(function(b){return b.dataset.esc===salvo})[0];
    if(alvo)setTimeout(function(){setEsc(salvo,alvo)},120);
  }catch(e){}
})();
`;

let n = 0;
for (const nome of ARQS) {
  const p = path.join(DIR, nome);
  let s = fs.readFileSync(p, 'utf8');
  if (s.includes('TAMANHO DA LEITURA')) { console.log('  (já tinha) ' + nome); continue; }
  s = s.replace('</style>', CSS + '</style>');
  s = s.replace('  <span class="sep"></span>\n', '  <span class="sep"></span>\n' + HTML);
  const ult = s.lastIndexOf('</script>');
  s = s.slice(0, ult) + JS + s.slice(ult);
  fs.writeFileSync(p, s, 'utf8');
  console.log('  ok ' + nome);
  n++;
}
console.log(n + ' mockups ajustados');
