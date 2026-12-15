/* Gera as 5 propostas do Fluxograma como HTML autocontido (CSP: tudo inline).
   Motor comum + camada de cada proposta. Rode: node scratchpad/gerar_fluxo.js */
const fs = require('fs');
const path = require('path');
const DIR = __dirname;

/* ═══════════════════════════════════════════════════════════════════════
   CSS COMUM
   ═══════════════════════════════════════════════════════════════════════ */
const CSS = `
*{box-sizing:border-box}
html,body{margin:0;height:100%}
body{
  font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Inter,system-ui,sans-serif;
  background:#e9e9ef;color:#1c1c1e;display:flex;flex-direction:column;
  -webkit-font-smoothing:antialiased;overflow:hidden;
}
body[data-tema=escuro]{background:#0a0a0c;color:#f0f0f4}

/* ─── chrome do mockup ─── */
.topo{
  flex-shrink:0;display:flex;align-items:center;gap:12px;flex-wrap:wrap;
  padding:9px 16px;background:#fff;border-bottom:1px solid rgba(0,0,0,.08);
}
body[data-tema=escuro] .topo{background:#141417;border-bottom-color:rgba(255,255,255,.09)}
.topo h1{font-size:13.5px;font-weight:700;margin:0;letter-spacing:-.01em}
.topo h1 b{color:#0a7d72}
body[data-tema=escuro] .topo h1 b{color:#4fd6c1}
.topo .sep{flex:1}
.grupo{display:flex;background:rgba(0,0,0,.055);border-radius:9px;padding:2px;gap:2px}
body[data-tema=escuro] .grupo{background:rgba(255,255,255,.07)}
.grupo button{
  appearance:none;border:0;background:none;font:inherit;font-size:11.5px;font-weight:650;
  color:inherit;opacity:.55;padding:5px 11px;border-radius:7px;cursor:pointer;
  transition:opacity 160ms cubic-bezier(.22,1,.36,1),transform 110ms cubic-bezier(.22,1,.36,1),background-color 160ms cubic-bezier(.22,1,.36,1);
}
.grupo button:active{transform:scale(.96)}
.grupo button[aria-pressed=true]{opacity:1;background:#fff;box-shadow:0 1px 2px rgba(0,0,0,.12),0 2px 6px rgba(0,0,0,.06)}
body[data-tema=escuro] .grupo button[aria-pressed=true]{background:#33333a;box-shadow:0 1px 2px rgba(0,0,0,.5)}
a.voltar{font-size:11.5px;font-weight:650;color:#0a7d72;text-decoration:none;opacity:.8}
body[data-tema=escuro] a.voltar{color:#4fd6c1}
a.voltar:hover{opacity:1;text-decoration:underline}

/* ── TAMANHO DA LEITURA ──
   Esta página é lida dentro de um painel, onde o Ctrl+ do navegador aumenta só
   a moldura e não mexe no conteúdo. Então o tamanho é controle da própria
   página. zoom só no topo e no rodapé; a arena recebe altura explícita medida
   ANTES da escala — aplicar zoom no body inteiro espremia a maquete. */
.topo,.rodape{zoom:var(--esc,1)}
body.ampliado{height:auto;min-height:100%;overflow-y:auto}
.rodape{max-height:none}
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

.arena{flex:1;min-height:0;display:flex;align-items:center;justify-content:center;padding:14px;overflow:hidden}
.palco{
  position:relative;width:100%;height:100%;border-radius:16px;overflow:hidden;
  box-shadow:0 4px 14px rgba(0,0,0,.1),0 24px 60px -20px rgba(0,0,0,.28);
  transition:width 420ms cubic-bezier(.22,1,.36,1),height 420ms cubic-bezier(.22,1,.36,1);
  display:flex;flex-direction:column;
}
body[data-tema=escuro] .palco{box-shadow:0 4px 14px rgba(0,0,0,.6),0 24px 60px -20px rgba(0,0,0,.85)}
.palco.estreito{width:375px;height:min(760px,100%);border-radius:26px}

.rodape{
  flex-shrink:0;padding:10px 16px;font-size:11.5px;line-height:1.55;
  background:#fff;border-top:1px solid rgba(0,0,0,.08);color:#5b5b63;
  display:flex;gap:18px;align-items:flex-start;flex-wrap:wrap;
}
body[data-tema=escuro] .rodape{background:#141417;border-top-color:rgba(255,255,255,.09);color:#9a9aa6}
.rodape b{color:#0a7d72}
body[data-tema=escuro] .rodape b{color:#4fd6c1}
.rodape .col{flex:1;min-width:210px}
.rodape .corta{color:#b0472f}
body[data-tema=escuro] .rodape .corta{color:#ff9c85}
.rodape h4{margin:0 0 3px;font-size:11.5px;color:inherit;opacity:.75;font-weight:750;
  text-transform:uppercase;letter-spacing:.05em}

/* ═══ MUNDO VISUAL DO PALCO ═══
   Claro por padrão: o Fluxograma é a tela de TRABALHO do Vox (ele herda o tema
   do app, ao contrário da Órbita, que tem noite própria). Os dois temas existem
   e os dois foram medidos. */
.palco{
  --f:#f2f2f7;              /* fundo do mapa */
  --no:#ffffff;             /* superfície do nó */
  --no-bd:rgba(22,26,44,.14);
  --no-sh:0 1px 2px rgba(22,26,44,.07),0 4px 12px -4px rgba(22,26,44,.14);
  --no-sh-hv:0 2px 4px rgba(22,26,44,.09),0 10px 24px -8px rgba(22,26,44,.24);
  --tx:#191b21;--tx2:#3f4450;--tx3:#6b7080;--tx4:#8b90a0;
  --lin:rgba(40,48,80,.34);
  --barra:#ffffff;--barra-bd:rgba(22,26,44,.10);
  --painel:#ffffff;--painel-bd:rgba(22,26,44,.11);
  --hov:rgba(22,26,44,.05);--sel:rgba(10,125,114,.09);
  --acc:#0a7d72;--acc-fraco:rgba(10,125,114,.14);
  --sombra-alta:0 18px 46px -14px rgba(22,26,44,.34),0 4px 12px -4px rgba(22,26,44,.16);
  --cv:cubic-bezier(0.22,1,0.36,1);
  --cvf:cubic-bezier(0.2,1.26,0.36,1);
  background:var(--f);color:var(--tx);color-scheme:light;
}
body[data-tema=escuro] .palco{
  --f:#111116;
  --no:#1e2028;
  --no-bd:rgba(255,255,255,.13);
  --no-sh:0 1px 2px rgba(0,0,0,.5),0 6px 16px -6px rgba(0,0,0,.7);
  --no-sh-hv:0 2px 5px rgba(0,0,0,.55),0 14px 30px -10px rgba(0,0,0,.85);
  --tx:#f0f0f4;--tx2:#c9cdd9;--tx3:#8d92a2;--tx4:#767b8b;
  --lin:rgba(255,255,255,.30);
  --barra:#17181d;--barra-bd:rgba(255,255,255,.08);
  --painel:#1b1c22;--painel-bd:rgba(255,255,255,.10);
  --hov:rgba(255,255,255,.06);--sel:rgba(90,210,189,.13);
  --acc:#5ad2bd;--acc-fraco:rgba(90,210,189,.16);
  --sombra-alta:0 20px 50px -14px rgba(0,0,0,.9),0 4px 14px -4px rgba(0,0,0,.6);
  color-scheme:dark;
}

/* barra de cima do app */
.barra{
  flex-shrink:0;display:flex;align-items:center;gap:8px;padding:10px 13px;
  background:var(--barra);border-bottom:1px solid var(--barra-bd);
  font-size:12.5px;font-weight:650;color:var(--tx);z-index:6;
}
.barra .tit{flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.barra button{
  appearance:none;width:30px;height:30px;border-radius:9px;border:1px solid var(--no-bd);
  background:transparent;color:var(--tx3);cursor:pointer;display:flex;align-items:center;
  justify-content:center;padding:0;flex-shrink:0;
  transition:background-color 160ms var(--cv),color 160ms var(--cv),transform 110ms var(--cv);
}
.barra button:hover{background:var(--hov);color:var(--tx)}
.barra button:active{transform:scale(.94)}
.barra button.on{background:var(--acc-fraco);color:var(--acc);border-color:var(--acc)}
.barra button svg{width:15px;height:15px}

/* mapa */
.mapa{position:relative;flex:1;min-height:0;overflow:hidden;touch-action:none;cursor:grab;background:var(--f)}
.mapa:active{cursor:grabbing}
.linhas{position:absolute;left:0;top:0;transform-origin:0 0;pointer-events:none;overflow:visible}
.nos{position:absolute;left:0;top:0;transform-origin:0 0}

/* AVISO DE BORDA — hoje a árvore some pela direita sem nenhum sinal.
   Medido no app real em 375: dois nós cortados, zero indicação. */
.beira{position:absolute;top:0;bottom:0;width:34px;pointer-events:none;opacity:0;z-index:4;
  transition:opacity 260ms var(--cv)}
.beira.on{opacity:1}
.beira-d{right:0;background:linear-gradient(90deg,transparent,color-mix(in srgb,var(--f) 82%,transparent))}
.beira-e{left:0;background:linear-gradient(270deg,transparent,color-mix(in srgb,var(--f) 82%,transparent))}

/* ── O NÓ ──
   Duas camadas de propósito: .slot só posiciona (transform de translate, que é
   o que anima quando a árvore se reacomoda) e .no só é o botão (scale do clique
   e do nascimento). Misturar as duas fazia o clique cancelar o deslize. */
.slot{position:absolute;left:0;top:0;transition:transform 420ms var(--cv)}
.slot.sem-anim{transition:none}
.no{
  position:relative;display:flex;align-items:center;gap:7px;
  width:var(--nw);min-height:44px;padding:9px 11px;border-radius:12px;
  border:1px solid var(--no-bd);background:var(--no);color:var(--tx);
  box-shadow:var(--no-sh);
  cursor:pointer;text-align:left;font-family:inherit;overflow:hidden;
  transition:box-shadow 200ms var(--cv),transform 130ms var(--cv),
             border-color 200ms var(--cv),background-color 200ms var(--cv);
}
.no::before{ /* faixa da família na lateral: a cor da pasta com PESO, não um ponto de 10px */
  content:'';position:absolute;left:0;top:0;bottom:0;width:4px;
  background:var(--c,transparent);
  transition:width 220ms var(--cv),opacity 220ms var(--cv);
}
.no:hover{box-shadow:var(--no-sh-hv);border-color:color-mix(in srgb,var(--c,var(--acc)) 55%,var(--no-bd))}
.no:active{transform:scale(.972);transition-duration:110ms}
.no.sel{border-color:var(--c,var(--acc));background:color-mix(in srgb,var(--c,var(--acc)) 7%,var(--no));
  box-shadow:var(--no-sh-hv),0 0 0 2.5px color-mix(in srgb,var(--c,var(--acc)) 22%,transparent)}
.no.sel::before{width:6px}
.no.raiz{--c:var(--acc);font-weight:750}
.no-nasce{animation:noNasce 340ms var(--cv) backwards}
@keyframes noNasce{from{opacity:0;transform:scale(.95) translateX(-8px)}to{opacity:1;transform:none}}
.seta{flex-shrink:0;width:13px;height:13px;display:flex;align-items:center;justify-content:center;
  color:var(--tx4);transition:transform 300ms var(--cv),color 200ms var(--cv)}
.seta svg{width:9px;height:9px}
.seta.ab{transform:rotate(90deg);color:var(--tx3)}
.rot{flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;
  font-size:12.5px;line-height:1.25}
.palco.estreito .rot{font-size:12px}

/* ── A CONTAGEM HONESTA (todas as 5 propostas) ──
   Hoje o nó mostra o total RECURSIVO. Medido no app: "Estudos" mostra 8 e não
   tem nenhuma nota dentro dela — as 8 estão em "Direito", que mostra 8 do lado.
   O mesmo 8 duas vezes na mesma tela. Aqui: o número grande é o que mora AQUI.
   O que está lá dentro vira um sinal separado, e só quando o galho está
   FECHADO — com o galho aberto as subpastas já dizem o próprio número. */
.qtd{flex-shrink:0;display:flex;align-items:baseline;gap:3px;font-variant-numeric:tabular-nums}
.qtd .n{font-size:12.5px;font-weight:750;color:var(--tx2);line-height:1}
.qtd .n.zero{color:var(--tx4);font-weight:600;opacity:.6}
.dentro{flex-shrink:0;display:flex;align-items:center;gap:3px;
  font-size:10px;font-weight:700;color:var(--tx4);
  background:var(--hov);border-radius:20px;padding:2px 6px;line-height:1;
  font-variant-numeric:tabular-nums;
  transition:opacity 240ms var(--cv),transform 240ms var(--cv)}
.dentro.some{opacity:0;transform:scale(.9)}
.dentro i{font-style:normal;opacity:.65;font-size:9px}

/* linhas da árvore */
.lin{fill:none;stroke:var(--lin);stroke-width:1.7;stroke-linecap:round}
.lin.cresce{animation:linCresce 380ms var(--cv) backwards}
@keyframes linCresce{from{stroke-dashoffset:var(--len)}to{stroke-dashoffset:0}}
.fio{fill:none;stroke:var(--c,var(--acc));stroke-width:1.6;stroke-linecap:round;
  opacity:.5;stroke-dasharray:5 5}

/* ── janela flutuante (existe nas 5; o FIO até o nó é novo) ── */
.camada{position:absolute;inset:0;overflow:hidden;pointer-events:none;z-index:5}
.mundoJan{position:absolute;left:0;top:0;transform-origin:0 0}
.janela{
  position:absolute;pointer-events:auto;width:214px;border-radius:14px;
  background:var(--painel);border:1px solid var(--painel-bd);
  box-shadow:var(--sombra-alta);display:flex;flex-direction:column;overflow:hidden;
  animation:janNasce 300ms var(--cv) backwards;
}
@keyframes janNasce{from{opacity:0;transform:scale(.94)}to{opacity:1;transform:none}}
.janela.indo{transition:transform 120ms linear}
.jan-hd{display:flex;align-items:center;gap:6px;padding:8px 9px 6px;cursor:grab;
  border-bottom:1px solid var(--painel-bd);background:color-mix(in srgb,var(--c,var(--acc)) 8%,var(--painel))}
.jan-hd:active{cursor:grabbing}
.jan-pt{width:7px;height:7px;border-radius:50%;background:var(--c,var(--acc));flex-shrink:0}
.jan-tt{flex:1;min-width:0;font-size:11.5px;font-weight:700;color:var(--tx);
  overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.jan-x{appearance:none;border:0;background:none;color:var(--tx4);cursor:pointer;
  font-size:14px;line-height:1;padding:0 2px;flex-shrink:0;border-radius:5px;
  transition:color 160ms var(--cv),transform 110ms var(--cv)}
.jan-x:hover{color:var(--tx)}
.jan-x:active{transform:scale(.9)}
.jan-bd{padding:9px 10px 11px;font-size:11.5px;line-height:1.5;color:var(--tx2);
  max-height:150px;overflow:auto}

/* rótulo de estado vazio, honesto */
.vazio{font-size:11.5px;color:var(--tx4);text-align:center;padding:16px 12px;line-height:1.5}
`;

/* ═══════════════════════════════════════════════════════════════════════
   HTML COMUM
   ═══════════════════════════════════════════════════════════════════════ */
const ICO = {
  enq: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M8 3H5a2 2 0 0 0-2 2v3"/><path d="M21 8V5a2 2 0 0 0-2-2h-3"/><path d="M3 16v3a2 2 0 0 0 2 2h3"/><path d="M16 21h3a2 2 0 0 0 2-2v-3"/></svg>',
  x: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>',
  cam: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polygon points="12 2 2 7 12 12 22 7 12 2"/><polyline points="2 17 12 22 22 17"/><polyline points="2 12 12 17 22 12"/></svg>',
  seta: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M9 5l7 7-7 7z"/></svg>',
};

/* ═══════════════════════════════════════════════════════════════════════
   JS COMUM — motor da árvore
   ═══════════════════════════════════════════════════════════════════════ */
const JS = `
const $=id=>document.getElementById(id);

/* ── dados: montados pra que a mentira da contagem fique visível ──
   Estudos tem ZERO nota própria e hoje o app escreve 8 nela. */
const PASTAS=[
  {id:'proj',nome:'Projetos',cor:'#3b82f6',pai:null},
  {id:'aurora',nome:'Cliente Aurora',cor:'#3b82f6',pai:'proj'},
  {id:'bravo',nome:'Cliente Bravo',cor:'#3b82f6',pai:'proj'},
  {id:'est',nome:'Estudos',cor:'#f59e0b',pai:null},
  {id:'dir',nome:'Direito',cor:'#f59e0b',pai:'est'},
  {id:'proc',nome:'Processo Civil',cor:'#f59e0b',pai:'dir'},
  {id:'pes',nome:'Pessoal',cor:'#10b981',pai:null},
  {id:'rec',nome:'Receitas',cor:'#10b981',pai:'pes'},
];
const T=[
  ['raiz','Ideia solta do ônibus','Pensei num jeito de organizar as gravações por pessoa, não por data. Ver isso depois com calma.'],
  ['raiz','Ligar pro dentista','Remarcar a limpeza. Segunda de manhã não dá, ele só atende à tarde.'],
  ['proj','Reunião de abertura','Combinamos escopo, prazo e valor. Falta o contrato assinado — cobrar na sexta se não chegar.'],
  ['proj','O que sobrou de ontem','Três pendências: logo em alta, texto da home e o prazo do jurídico.'],
  ['proj','Ligação com o financeiro','Nota fiscal sai só no dia 10. Avisar os dois clientes pra não cobrarem antes.'],
  ['aurora','Ajuste que ela pediu','Quer o menu do lado esquerdo e a foto maior. Disse que o azul ficou frio demais.'],
  ['aurora','Prazo novo','Empurrou pra dia 22. Confirmar por escrito.'],
  ['bravo','Orçamento revisado','Cortei duas telas e o valor caiu 18%. Mandar hoje ainda.'],
  ['bravo','Reclamação do suporte','O time deles não achou o botão de exportar. É o terceiro que fala isso.'],
  ['bravo','Follow-up de quinta','Sem resposta há seis dias. Ligar em vez de mandar e-mail.'],
  ['bravo','Contrato — versão 3','Mudou a cláusula de rescisão. Ler o parágrafo 4 com atenção.'],
  ['dir','Aula 1 — prescrição','Prazo começa a correr da lesão, não do conhecimento dela. Exceção: incapaz.'],
  ['dir','Aula 2 — decadência','Decadência não se interrompe. Prescrição se interrompe. Essa é a pegadinha da prova.'],
  ['dir','Resumo do capítulo 3','Boa-fé objetiva tem três funções. Anotei as três com exemplo de cada.'],
  ['dir','Dúvida pro professor','Se o prazo cai no feriado, prorroga pro dia seguinte útil ou não?'],
  ['dir','Revisão da semana','Refazer os exercícios 4, 7 e 11. Errei os três pelo mesmo motivo.'],
  ['proc','Petição inicial','Requisitos do art. 319. Faltando um, o juiz manda emendar em 15 dias.'],
  ['proc','Contestação','Toda a matéria de defesa numa peça só. O que não alegar, precluiu.'],
  ['proc','Audiência de conciliação','Não comparecer é ato atentatório. Multa de até 2% do valor da causa.'],
  ['pes','Lista do mercado','Café, arroz, o sabão que a Ana gosta e pilha pro controle.'],
];
const NOTAS=T.map((r,i)=>({id:'n'+i,pasta:r[0]==='raiz'?null:r[0],nome:r[1],txt:r[2]}));

/* ── consultas ── */
const filhos=id=>PASTAS.filter(p=>p.pai===id);
const diretas=id=>NOTAS.filter(n=>n.pasta===id);
function recursivas(id){let o=diretas(id).slice();filhos(id).forEach(f=>{o=o.concat(recursivas(f.id))});return o}
const dentroDe=id=>recursivas(id).length-diretas(id).length;
const nomeDe=id=>id===null?'Tudo':(PASTAS.find(p=>p.id===id)||{}).nome;
const corDe=id=>id===null?'var(--acc)':(PASTAS.find(p=>p.id===id)||{}).cor;
const chave=id=>id===null?'raiz':id;
const paiDe=id=>id===null?undefined:(PASTAS.find(p=>p.id===id)||{}).pai;
function trilha(id){const c=[];let x=id;while(x!==null&&x!==undefined){c.unshift(x);x=paiDe(x)}c.unshift(null);return c}
function esc(s){return String(s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;')}

/* ── estado ── */
let aberta=new Set(['proj','est','dir']);
let sel=null;            // pasta selecionada (null = raiz)
let camX=40,camY=0,camS=1;
let estreito=false;
const abertasJan=new Map();
let zTopo=20;

function M(){return estreito?{COL:150,NW:126,ALT:40,GAP:11}:{COL:216,NW:186,ALT:44,GAP:12}}

/* ── hooks de cada proposta ── */
const API={
  extraAltura(){return 0},
  filhosVirtuais(){return[]},
  htmlVirtual(){return''},
  enfeiteDoNo(){return''},
  aoTocarNo(id){selecionar(id)},
  aoRender(){},
  init(){},
  aoTrocarTela(){},
  aoMoverCam(){},
};

/* ═══ LAYOUT ═══
   Mesma recursão do app (uma passada, pai centraliza entre o primeiro e o
   último filho), com duas diferenças: altura por nó é variável (pra proposta em
   que o nó cresce) e existe filho VIRTUAL (pra proposta em que as notas viram
   uma coluna da árvore). */
function layout(){
  const {COL,NW,ALT,GAP}=M();
  const nos=[];let cur=0;
  function posVirt(v,nivel,pai){
    const y0=cur;cur=y0+v.alt+GAP;
    nos.push({id:v.id,virt:v.tipo,dados:v.dados,x:nivel*COL,yTopo:y0,alt:v.alt,pai,
              yAnc:y0+v.alt/2});
    return y0+v.alt/2;
  }
  function pos(id,nivel){
    const ab=(id===null)||aberta.has(id);
    const vs=ab?API.filhosVirtuais(id):[];
    const fs=ab?filhos(id).map(f=>f.id):[];
    const extra=API.extraAltura(id);
    const alt=ALT+extra;
    const y0=cur;
    let ancs=[];
    vs.forEach(v=>ancs.push(posVirt(v,nivel+1,id)));
    fs.forEach(f=>ancs.push(pos(f,nivel+1)));
    let yTopo,yAnc;
    if(!ancs.length){yTopo=y0;cur=y0+alt+GAP;yAnc=y0+ALT/2}
    else{
      const centro=(ancs[0]+ancs[ancs.length-1])/2;
      yTopo=centro-ALT/2;yAnc=centro;
      if(yTopo+alt+GAP>cur)cur=yTopo+alt+GAP;
    }
    nos.push({id,x:nivel*COL,yTopo,alt,yAnc,nivel,pai:paiDe(id),aberta:ab,
              temFilhos:filhos(id).length>0});
    return yAnc;
  }
  pos(null,0);
  const niveis=Math.max(...nos.map(n=>n.x))/COL+1;
  return {nos,largura:niveis*COL+NW,altura:Math.max(cur,ALT)};
}

/* ═══ RENDER — a regra do elemento que persiste ═══
   O app faz nos.innerHTML=... a cada expansão. Medido: dos 4 nós na tela, ZERO
   sobrevivem ao redesenho, e 4 deles mudam de posição (até 54px). Ou seja: hoje
   a árvore PISCA. Aqui cada nó é um elemento com dono fixo num Map; expandir só
   troca o transform, e a transição do CSS faz o deslize sozinha. */
const elems=new Map(),linhas=new Map();
let ultimoLayout=null;
function render(opc){
  opc=opc||{};
  const L=layout();ultimoLayout=L;
  const {NW}=M();
  const svg=$('linhas'),cont=$('nos');
  svg.setAttribute('width',L.largura+80);svg.setAttribute('height',L.altura+80);
  cont.style.setProperty('--nw',NW+'px');

  const vivos=new Set();
  /* nós */
  L.nos.forEach((n,ordem)=>{
    const k=chave(n.id);vivos.add(k);
    let slot=elems.get(k),novo=false;
    if(!slot){
      novo=true;
      slot=document.createElement('div');slot.className='slot sem-anim';
      slot.innerHTML=n.virt?API.htmlVirtual(n):noHtml(n);
      cont.appendChild(slot);elems.set(k,slot);
    }else if(!n.virt){
      atualizaNo(slot.firstElementChild,n);
    }else{
      slot.innerHTML=API.htmlVirtual(n);
    }
    slot.style.transform='translate('+n.x+'px,'+n.yTopo+'px)';
    slot.dataset.k=k;
    if(novo){
      const el=slot.firstElementChild;
      el.classList.add('no-nasce');
      /* cascata de 26ms: é o que faz ler como "o galho abriu", não como
         "apareceram uns retângulos" */
      el.style.animationDelay=(ordem%8)*26+'ms';
      requestAnimationFrame(()=>slot.classList.remove('sem-anim'));
      setTimeout(()=>{el.classList.remove('no-nasce');el.style.animationDelay=''},700);
    }
  });
  /* nós que saíram: encolhem no lugar, não somem de uma vez */
  elems.forEach((slot,k)=>{
    if(vivos.has(k)){return}
    const el=slot.firstElementChild;
    if(el){el.style.transition='opacity 180ms var(--cv),transform 180ms var(--cv)';
      el.style.opacity='0';el.style.transform='scale(.94)'}
    elems.delete(k);
    setTimeout(()=>slot.remove(),200);
  });

  /* linhas — mesmo tratamento: path com dono fixo, só o "d" muda */
  const vivasL=new Set();
  const porId=new Map(L.nos.map(n=>[chave(n.id),n]));
  L.nos.forEach(n=>{
    if(n.pai===undefined&&!n.virt)return;
    const pai=porId.get(chave(n.pai===undefined?null:n.pai));
    if(!pai||chave(n.id)==='raiz')return;
    const kl=chave(n.pai)+'>'+chave(n.id);vivasL.add(kl);
    const x1=pai.x+NW,y1=pai.yAnc,x2=n.x,y2=n.yAnc;
    const d='M'+x1+' '+y1+' C '+(x1+54)+' '+y1+', '+(x2-54)+' '+y2+', '+x2+' '+y2;
    let p=linhas.get(kl),novo=false;
    if(!p){novo=true;p=document.createElementNS('http://www.w3.org/2000/svg','path');
      p.setAttribute('class','lin');svg.appendChild(p);linhas.set(kl,p)}
    p.setAttribute('d',d);
    p.style.stroke=n.virt?'var(--lin)':'color-mix(in srgb,'+corDe(n.id)+' 46%,var(--lin))';
    if(novo){
      const len=p.getTotalLength();
      p.style.setProperty('--len',len);p.style.strokeDasharray=len;
      p.classList.add('cresce');
      setTimeout(()=>{p.classList.remove('cresce');p.style.strokeDasharray=''},430);
    }
  });
  linhas.forEach((p,k)=>{if(!vivasL.has(k)){p.remove();linhas.delete(k)}});

  aplicarCam();
  atualizaBeiras();
  API.aoRender(L);
}
function noHtml(n){
  const el=document.createElement('button');
  el.type='button';el.className='no';
  el.dataset.id=chave(n.id);
  el.innerHTML='<span class="seta">'+${JSON.stringify(ICO.seta)}+'</span>'+
    '<span class="rot"></span><span class="enf"></span><span class="qtd"><span class="n"></span></span>'+
    '<span class="dentro"><i>+</i><b></b></span>';
  atualizaNo(el,n);
  return el.outerHTML;
}
function atualizaNo(el,n){
  if(!el||!el.classList.contains('no'))return;
  const d=diretas(n.id).length,dd=dentroDe(n.id);
  el.style.setProperty('--c',corDe(n.id));
  el.classList.toggle('raiz',n.id===null);
  el.classList.toggle('sel',chave(sel)===chave(n.id));
  const seta=el.querySelector('.seta');
  seta.style.visibility=n.temFilhos?'visible':'hidden';
  seta.classList.toggle('ab',!!n.aberta);
  el.querySelector('.rot').textContent=nomeDe(n.id);
  const qn=el.querySelector('.qtd .n');
  qn.textContent=d;qn.classList.toggle('zero',d===0);
  /* o "+N" só existe com o galho FECHADO: aberto, as subpastas já se anunciam */
  const dt=el.querySelector('.dentro');
  const mostra=dd>0&&!n.aberta;
  dt.classList.toggle('some',!mostra);
  dt.style.display=dd>0?'':'none';
  dt.querySelector('b').textContent=dd;
  el.title=nomeDe(n.id)+' · '+d+(d===1?' nota aqui':' notas aqui')+(dd>0?' · '+dd+' nas subpastas':'');
  const enf=el.querySelector('.enf');
  if(enf)enf.innerHTML=API.enfeiteDoNo(n);
}

/* ═══ CÂMERA ═══ */
function aplicarCam(){
  const tr='translate('+camX+'px,'+camY+'px) scale('+camS+')';
  $('linhas').style.transform=tr;$('nos').style.transform=tr;
  const mj=$('mundoJan');if(mj)mj.style.transform=tr;
  API.aoMoverCam();
}
function enquadrar(){
  const r=$('mapa').getBoundingClientRect();
  if(!ultimoLayout)return;
  const {largura,altura}=ultimoLayout;const pad=26;
  const cabe=Math.min((r.width-pad*2)/largura,(r.height-pad*2)/altura);
  const PISO=estreito?0.72:0.8;
  camS=cabe>=PISO?Math.min(cabe,1.15):Math.max(Math.min((r.width-pad*2)/largura,1.15),PISO);
  camX=pad;
  camY=(altura*camS<=r.height-pad*2)?(r.height-altura*camS)/2:pad;
  $('linhas').style.transition='transform 420ms var(--cv)';
  $('nos').style.transition='transform 420ms var(--cv)';
  const mj=$('mundoJan');if(mj)mj.style.transition='transform 420ms var(--cv)';
  aplicarCam();atualizaBeiras();
  setTimeout(()=>{$('linhas').style.transition='';$('nos').style.transition='';if(mj)mj.style.transition=''},440);
}
/* Sinal de que a árvore continua fora da tela — hoje ela simplesmente some
   cortada, e no iPhone isso foi medido: dois nós fora, nenhum aviso. */
function atualizaBeiras(){
  if(!ultimoLayout)return;
  const r=$('mapa').getBoundingClientRect();
  $('beiraD').classList.toggle('on',camX+ultimoLayout.largura*camS>r.width+6);
  $('beiraE').classList.toggle('on',camX<-6);
}

/* ═══ INTERAÇÃO ═══ */
function selecionar(id){sel=id;render()}
function alternar(id){
  if(aberta.has(id))aberta.delete(id);else aberta.add(id);
  render();
}
$('nos').addEventListener('click',e=>{
  const b=e.target.closest('.no');
  if(!b)return;
  const k=b.dataset.id;const id=k==='raiz'?null:k;
  if(e.target.closest('.seta')&&filhos(id).length){alternar(id);return}
  if(filhos(id).length)aberta.add(id);
  API.aoTocarNo(id,b);
});

/* pan e zoom */
(function(){
  const m=$('mapa');let arr=null;
  m.addEventListener('pointerdown',e=>{
    if(e.target.closest('.no,.janela,[data-nao-pan]'))return;
    arr={ox:e.clientX,oy:e.clientY,x0:camX,y0:camY};
    $('linhas').style.transition='';$('nos').style.transition='';
  });
  window.addEventListener('pointermove',e=>{
    if(!arr)return;camX=arr.x0+e.clientX-arr.ox;camY=arr.y0+e.clientY-arr.oy;
    aplicarCam();atualizaBeiras();
  });
  window.addEventListener('pointerup',()=>{arr=null});
  m.addEventListener('wheel',e=>{
    e.preventDefault();
    camS=Math.min(2.2,Math.max(0.4,camS*(e.deltaY<0?1.08:0.926)));
    aplicarCam();atualizaBeiras();
  },{passive:false});
})();

/* ═══ JANELA FLUTUANTE + O FIO ATÉ O NÓ ═══
   O fio hoje só existe na Órbita. Numa árvore ele vale MAIS: com a árvore
   inteira na tela, uma nota solta no meio do mapa sem fio parece lixo caído. */
function pontoDoNo(id){
  const n=(ultimoLayout&&ultimoLayout.nos.find(x=>chave(x.id)===chave(id)));
  if(!n)return null;const {NW}=M();
  return {x:n.x+NW/2,y:n.yAnc};
}
function abrirNota(idNota,origemEl){
  if(abertasJan.has(idNota)){piscar(abertasJan.get(idNota).el);return}
  const nota=NOTAS.find(n=>n.id===idNota);if(!nota)return;
  const p=pontoDoNo(nota.pasta)||{x:0,y:0};
  /* nasce ao lado do nó dono, não no centro da tela — e desviando das que já
     estão abertas, senão a segunda tapa a primeira */
  const {NW}=M();
  let x=p.x+NW/2+42,y=p.y-30;
  let tent=0;
  while([...abertasJan.values()].some(j=>Math.abs(j.x-x)<40&&Math.abs(j.y-y)<40)&&tent<8){
    x+=26;y+=34;tent++;
  }
  const el=document.createElement('div');
  el.className='janela';el.style.setProperty('--c',corDe(nota.pasta));
  el.style.left=x+'px';el.style.top=y+'px';el.style.zIndex=++zTopo;
  el.innerHTML='<div class="jan-hd"><span class="jan-pt"></span>'+
    '<span class="jan-tt">'+esc(nota.nome)+'</span>'+
    '<button type="button" class="jan-x" data-fechar="'+nota.id+'">&#10005;</button></div>'+
    '<div class="jan-bd">'+esc(nota.txt)+'</div>';
  $('mundoJan').appendChild(el);
  /* o nascimento sai DO ponto onde a pessoa tocou */
  if(origemEl){
    const ro=origemEl.getBoundingClientRect(),rj=el.getBoundingClientRect();
    el.style.transformOrigin=Math.max(0,Math.min(100,((ro.left+ro.width/2-rj.left)/rj.width)*100))+'% '+
      Math.max(0,Math.min(100,((ro.top+ro.height/2-rj.top)/rj.height)*100))+'%';
  }
  abertasJan.set(nota.id,{el,x,y,pasta:nota.pasta});
  arrastavel(el,nota.id);
  desenharFios();
  API.aoRender(ultimoLayout);
  return el;
}
function fecharNota(id){
  const j=abertasJan.get(id);if(!j)return;
  j.el.style.transition='opacity 180ms var(--cv),transform 180ms var(--cv)';
  j.el.style.opacity='0';j.el.style.transform='scale(.95)';
  abertasJan.delete(id);setTimeout(()=>j.el.remove(),200);
  desenharFios();API.aoRender(ultimoLayout);
}
function piscar(el){
  el.style.zIndex=++zTopo;
  el.animate([{transform:'scale(1)'},{transform:'scale(1.035)'},{transform:'scale(1)'}],
    {duration:280,easing:'cubic-bezier(.22,1,.36,1)'});
}
function arrastavel(el,id){
  const hd=el.querySelector('.jan-hd');
  hd.addEventListener('pointerdown',e=>{
    e.preventDefault();e.stopPropagation();
    const j=abertasJan.get(id);if(!j)return;
    el.style.zIndex=++zTopo;
    const ox=e.clientX,oy=e.clientY,x0=j.x,y0=j.y;
    let alvo=null;
    const mv=ev=>{
      j.x=x0+(ev.clientX-ox)/camS;j.y=y0+(ev.clientY-oy)/camS;
      el.style.left=j.x+'px';el.style.top=j.y+'px';
      desenharFios();
      /* soltar em cima de um nó move a nota de pasta — não pode quebrar */
      const alvoEl=document.elementFromPoint(ev.clientX,ev.clientY);
      const no=alvoEl&&alvoEl.closest?alvoEl.closest('.no'):null;
      if(no!==alvo){
        if(alvo)alvo.classList.remove('sel-drop');
        alvo=no;if(alvo)alvo.classList.add('sel-drop');
      }
    };
    const up=()=>{
      window.removeEventListener('pointermove',mv);window.removeEventListener('pointerup',up);
      if(alvo){
        const k=alvo.dataset.id;const novo=k==='raiz'?null:k;
        const nota=NOTAS.find(n=>n.id===id);
        if(nota&&chave(nota.pasta)!==chave(novo)){
          nota.pasta=novo;j.pasta=novo;
          el.style.setProperty('--c',corDe(novo));
          alvo.animate([{transform:'scale(1)'},{transform:'scale(1.05)'},{transform:'scale(1)'}],
            {duration:280,easing:'cubic-bezier(.22,1,.36,1)'});
        }
        alvo.classList.remove('sel-drop');
      }
      render();desenharFios();
    };
    window.addEventListener('pointermove',mv);window.addEventListener('pointerup',up);
  });
}
function desenharFios(){
  const svg=$('linhas');
  svg.querySelectorAll('.fio').forEach(f=>f.remove());
  abertasJan.forEach((j,id)=>{
    const p=pontoDoNo(j.pasta);if(!p)return;
    const cx=j.x+107,cy=j.y+34;
    const l=document.createElementNS('http://www.w3.org/2000/svg','path');
    l.setAttribute('class','fio');
    l.setAttribute('d','M'+p.x+' '+p.y+' L '+cx+' '+cy);
    l.style.setProperty('--c',corDe(j.pasta));
    svg.insertBefore(l,svg.firstChild);
  });
}
document.addEventListener('click',e=>{
  const f=e.target.closest('[data-fechar]');
  if(f){fecharNota(f.dataset.fechar);return}
  const a=e.target.closest('[data-abrir]');
  if(a){abrirNota(a.dataset.abrir,a);return}
});
`;

const JS_CHROME = `
/* ─── chrome: tema, tela, tamanho da leitura ─── */
function setTema(t){
  document.body.dataset.tema=t;
  $('bClaro').setAttribute('aria-pressed',t==='claro');
  $('bEscuro').setAttribute('aria-pressed',t==='escuro');
}
function setTela(e){
  estreito=e;
  $('palco').classList.toggle('estreito',e);
  $('bLargo').setAttribute('aria-pressed',!e);
  $('bEstreito').setAttribute('aria-pressed',e);
  API.aoTrocarTela(e);
  render();
  setTimeout(enquadrar,60);
}
$('bClaro').onclick=()=>setTema('claro');
$('bEscuro').onclick=()=>setTema('escuro');
$('bLargo').onclick=()=>setTela(false);
$('bEstreito').onclick=()=>setTela(true);
$('bEnq').onclick=enquadrar;
window.addEventListener('resize',()=>{render();atualizaBeiras()});

render();
API.init();
requestAnimationFrame(()=>requestAnimationFrame(enquadrar));

/* ── tamanho da leitura ── */
(function(){
  var bTam=[].slice.call(document.querySelectorAll('.tam button'));
  var arena=document.querySelector('.arena');
  var alturaBase=arena?Math.round(arena.getBoundingClientRect().height):0;
  function setEsc(v,botao){
    v=parseFloat(v)||1;
    document.documentElement.style.setProperty('--esc',v);
    document.body.classList.toggle('ampliado',v>1);
    if(arena){
      if(v>1){arena.style.height=alturaBase+'px';arena.style.flex='0 0 auto'}
      else{arena.style.height='';arena.style.flex=''}
    }
    bTam.forEach(function(b){b.setAttribute('aria-pressed',String(b===botao))});
    try{localStorage.setItem('vox_fl2_esc',String(v))}catch(e){}
    setTimeout(function(){render();enquadrar()},90);
  }
  bTam.forEach(function(b){b.onclick=function(){setEsc(b.dataset.esc,b)}});
  try{
    var salvo=localStorage.getItem('vox_fl2_esc');
    var alvo=salvo&&bTam.filter(function(b){return b.dataset.esc===salvo})[0];
    if(alvo)setTimeout(function(){setEsc(salvo,alvo)},140);
  }catch(e){}
})();
`;

/* ═══════════════════════════════════════════════════════════════════════
   AS CINCO PROPOSTAS
   ═══════════════════════════════════════════════════════════════════════ */
const PROPS = [];

/* ───────── 1. RAMO VIVO ───────── */
PROPS.push({
  arq: 'proposta_fx_1_ramo_vivo.html',
  n: 1,
  titulo: 'O galho que se mexe',
  sub: 'mesma planta, acabamento de produto',
  css: `
/* O painel lateral continua onde está — a aposta desta proposta é toda no
   peso da árvore e no movimento. */
.painel{
  position:absolute;top:0;right:0;bottom:0;width:min(300px,34%);z-index:7;
  background:var(--painel);border-left:1px solid var(--painel-bd);
  box-shadow:-10px 0 30px -12px rgba(0,0,0,.2);
  display:flex;flex-direction:column;
  transform:translateX(102%);opacity:0;pointer-events:none;
  transition:transform 340ms var(--cv),opacity 260ms var(--cv);
}
body[data-tema=escuro] .painel{box-shadow:-10px 0 30px -12px rgba(0,0,0,.7)}
.painel.on{transform:none;opacity:1;pointer-events:auto}
.pn-hd{padding:12px 13px 10px;border-bottom:1px solid var(--painel-bd);
  display:flex;align-items:flex-start;gap:8px}
.pn-hd .pt{width:9px;height:9px;border-radius:50%;background:var(--c,var(--acc));
  flex-shrink:0;margin-top:4px}
.pn-hd .tt{flex:1;min-width:0}
.pn-hd strong{display:block;font-size:12.5px;color:var(--tx);line-height:1.3}
.pn-hd small{display:block;font-size:10.5px;color:var(--tx4);margin-top:2px}
.pn-x{appearance:none;border:0;background:none;color:var(--tx4);cursor:pointer;
  font-size:14px;padding:2px;border-radius:6px;transition:color 160ms var(--cv),transform 110ms var(--cv)}
.pn-x:hover{color:var(--tx)}.pn-x:active{transform:scale(.9)}
.pn-bd{flex:1;overflow:auto;padding:6px}
.item{display:block;width:100%;text-align:left;background:none;border:0;font:inherit;
  padding:9px 10px;border-radius:10px;cursor:pointer;
  transition:background-color 170ms var(--cv),transform 110ms var(--cv)}
.item:hover{background:var(--hov)}
.item:active{transform:scale(.985)}
.item.entra{animation:itemEntra 220ms var(--cv) backwards}
@keyframes itemEntra{from{opacity:0;transform:translateY(7px)}to{opacity:1;transform:none}}
.item .nm{display:block;font-size:12px;font-weight:700;color:var(--tx);
  overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.item .pv{display:block;font-size:11px;color:var(--tx4);line-height:1.4;margin-top:2px;
  display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden}
.no.sel-drop{border-color:var(--acc)!important;box-shadow:0 0 0 3px var(--acc-fraco)!important}
/* pulso do galho: o nó tocado empurra a onda pros filhos */
.no.pulso{animation:pulsoNo 420ms var(--cv)}
@keyframes pulsoNo{0%{transform:none}35%{transform:translateX(3px)}100%{transform:none}}
.palco.estreito .painel{top:auto;left:0;right:0;width:100%;height:46%;
  border-left:none;border-top:1px solid var(--painel-bd);
  border-radius:16px 16px 0 0;transform:translateY(102%)}
.palco.estreito .painel.on{transform:none}
`,
  html: `<div class="painel" id="painel" data-nao-pan></div>`,
  js: `
/* ═══ 1. O GALHO QUE SE MEXE ═══
   Nada muda de lugar: painel lateral continua sendo painel lateral. O que muda
   é que a árvore passa a ter PESO (sombra, faixa de cor da família, linha
   visível), a expansão DESLIZA em vez de piscar, e o nó que o painel está
   mostrando fica marcado — hoje não fica. */
API.aoTocarNo=function(id,el){
  sel=id;
  el.classList.remove('pulso');void el.offsetWidth;el.classList.add('pulso');
  render();
  abrirPainel(id);
};
function abrirPainel(id){
  const p=$('painel');
  const ds=diretas(id),dd=dentroDe(id);
  const cam=trilha(id).map(nomeDe).join(' › ');
  const corpo=ds.length?ds.map((n,i)=>
    '<button type="button" class="item entra" style="animation-delay:'+Math.min(i,9)*24+'ms" data-abrir="'+n.id+'">'+
    '<span class="nm">'+esc(n.nome)+'</span><span class="pv">'+esc(n.txt)+'</span></button>').join('')
   :'<div class="vazio">'+(dd>0
      ? 'Nenhuma nota mora aqui.<br>As '+dd+' desta família estão nas subpastas — abra uma delas ao lado.'
      : 'Nenhuma nota aqui ainda.')+'</div>';
  p.innerHTML='<div class="pn-hd" style="--c:'+corDe(id)+'"><span class="pt"></span>'+
    '<span class="tt"><strong>'+esc(nomeDe(id))+'</strong><small>'+esc(cam)+' · '+
      ds.length+(ds.length===1?' nota aqui':' notas aqui')+(dd>0?' · '+dd+' nas subpastas':'')+
    '</small></span>'+
    '<button type="button" class="pn-x" onclick="fecharPainel()">&#10005;</button></div>'+
    '<div class="pn-bd">'+corpo+'</div>';
  p.classList.add('on');
}
function fecharPainel(){$('painel').classList.remove('on')}
API.init=function(){API.aoTocarNo(null,document.querySelector('.no'))};
`,
  rodape: `
<div class="col"><h4>o que é</h4>
A planta continua a mesma — árvore à esquerda, painel à direita. O que muda é
<b>o acabamento</b>. Hoje o nó não tem sombra, a borda dele tem contraste de
<b>1,05 contra o fundo</b> e a linha da árvore, <b>1,31</b>: praticamente não
existem. Aqui o nó tem peso, a cor da família vira uma faixa larga na lateral
(não um ponto de 10px) e a linha ganha a cor de quem ela liga.</div>
<div class="col"><h4>o que se mexe</h4>
Quatro coisas, só. <b>1)</b> Abrir um galho <b>desliza</b> os vizinhos: hoje eles
teleportam, porque o app recria todos os nós a cada clique — medi: dos 4 na tela,
<b>zero sobrevivem</b> e 4 mudam de lugar até 54px. <b>2)</b> A linha nova é
desenhada do pai pro filho. <b>3)</b> Clicar afunda o nó. <b>4)</b> A lista entra
em cascata de 24ms.</div>
<div class="col"><h4>a contagem, honesta</h4>
O número grande é <b>o que mora aqui</b>. O "+8" cinza é o que está nas
subpastas — e ele <b>some quando você abre o galho</b>, porque aí as subpastas já
dizem o próprio número. Clique em <b>Estudos</b>: hoje o app escreve 8 nela, e
ela não tem nenhuma. Aqui ela escreve 0 e o painel explica onde estão as 8.</div>
<div class="col"><h4>o que fica de fora</h4>
Mural, notas dentro do nó, gráfico no nó. <span class="corta">Nada de novo entra
nesta proposta</span> — é a aposta de que o Fluxograma não precisa de conceito
novo, precisa de acabamento. <b>Custo:</b> no iPhone o painel continua sendo uma
gaveta que come 46% da tela.</div>`
});

/* ───────── 2. MURAL EM COLUNA ───────── */
PROPS.push({
  arq: 'proposta_fx_2_mural_coluna.html',
  n: 2,
  titulo: 'O mural vira galho',
  sub: 'o mural da Órbita, traduzido pra árvore',
  css: `
.mural{
  width:var(--mw);border-radius:14px;background:var(--painel);
  border:1px solid var(--painel-bd);box-shadow:var(--sombra-alta);
  overflow:hidden;display:flex;flex-direction:column;
  animation:muralNasce 360ms var(--cv) backwards;transform-origin:left center;
}
@keyframes muralNasce{from{opacity:0;transform:scale(.94) translateX(-16px)}to{opacity:1;transform:none}}
.mu-hd{display:flex;align-items:center;gap:6px;padding:7px 10px;
  border-bottom:1px solid var(--painel-bd);
  background:color-mix(in srgb,var(--c,var(--acc)) 9%,var(--painel));flex-shrink:0}
.mu-hd .pt{width:7px;height:7px;border-radius:50%;background:var(--c);flex-shrink:0}
.mu-hd b{flex:1;font-size:10.5px;font-weight:750;color:var(--tx2);
  text-transform:uppercase;letter-spacing:.05em;
  overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.mu-x{appearance:none;border:0;background:none;color:var(--tx4);cursor:pointer;
  font-size:12px;line-height:1;padding:1px 3px;border-radius:5px;
  transition:color 150ms var(--cv),transform 110ms var(--cv)}
.mu-x:hover{color:var(--tx)}.mu-x:active{transform:scale(.88)}
.mu-bd{padding:5px;display:grid;gap:4px;grid-template-columns:repeat(var(--cols,1),1fr)}
.ficha{display:block;text-align:left;background:none;border:0;font:inherit;
  padding:7px 8px;border-radius:9px;cursor:pointer;position:relative;
  transition:background-color 170ms var(--cv),transform 110ms var(--cv)}
.ficha:hover{background:var(--hov)}
.ficha:active{transform:scale(.975)}
.ficha .nm{display:block;font-size:11.5px;font-weight:700;color:var(--tx);
  overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.ficha .pv{display:block;font-size:10.5px;color:var(--tx4);line-height:1.35;margin-top:1px;
  overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.ficha.aberta{background:var(--sel)}
.ficha.entra{animation:fichaEntra 260ms var(--cv) backwards}
@keyframes fichaEntra{from{opacity:0;transform:translateX(-9px)}to{opacity:1;transform:none}}
.mu-vazio{padding:12px 10px;font-size:10.5px;color:var(--tx4);line-height:1.5;text-align:center}
.no.sel-drop{border-color:var(--acc)!important;box-shadow:0 0 0 3px var(--acc-fraco)!important}
/* o nó que está com o mural aberto ganha um "bico" apontando pra ele */
.no.commural::after{content:'';position:absolute;right:-1px;top:50%;
  width:8px;height:8px;margin-top:-4px;border-radius:2px;
  background:var(--c);opacity:.9;transform:rotate(45deg) translateX(4px)}
`,
  html: ``,
  js: `
/* ═══ 2. O MURAL VIRA GALHO ═══
   Na Órbita o mural precisa PROCURAR o maior vão livre entre satélites, porque
   lá não existe lugar reservado. Numa árvore o lugar já existe e é geométrico:
   é a coluna seguinte. As notas viram folhas de verdade — o galho da direita
   que só nasce quando você pede. E a árvore ABRE ESPAÇO pra ele: os irmãos
   descem deslizando, ninguém fica coberto. */
let muralEm=null;
const MU_LIN=34,MU_HD=30,MU_PAD=10;
function muralForma(qtd){
  const cols=(qtd>=5&&!estreito)?2:1;
  const linhas=Math.ceil(Math.max(qtd,1)/cols);
  const alt=MU_HD+MU_PAD+linhas*MU_LIN;
  return {cols,alt:qtd?alt:MU_HD+MU_PAD+42,w:estreito?170:(cols===2?300:196)};
}
API.filhosVirtuais=function(id){
  if(chave(muralEm)!==chave(id)||muralEm===undefined)return[];
  const ds=diretas(id);const f=muralForma(ds.length);
  return[{id:'mural:'+chave(id),tipo:'mural',alt:f.alt,dados:{pasta:id,f}}];
};
API.htmlVirtual=function(n){
  const {pasta,f}=n.dados;const ds=diretas(pasta);
  const corpo=ds.length?ds.map((x,i)=>
    '<button type="button" class="ficha entra" style="animation-delay:'+Math.min(i,9)*22+'ms" data-abrir="'+x.id+'">'+
    '<span class="nm">'+esc(x.nome)+'</span><span class="pv">'+esc(x.txt)+'</span></button>').join('')
   :'<div class="mu-vazio">Nenhuma nota mora nesta pasta.'+(dentroDe(pasta)>0
      ?'<br>As '+dentroDe(pasta)+' da família estão nas subpastas acima.':'')+'</div>';
  return '<div class="mural" style="--c:'+corDe(pasta)+';--mw:'+f.w+'px">'+
    '<div class="mu-hd"><span class="pt"></span><b>'+esc(nomeDe(pasta))+' · '+ds.length+
      (ds.length===1?' nota':' notas')+'</b>'+
      '<button type="button" class="mu-x" onclick="fecharMural()">&#10005;</button></div>'+
    '<div class="mu-bd" style="--cols:'+f.cols+'">'+corpo+'</div></div>';
};
API.aoTocarNo=function(id){
  if(chave(muralEm)===chave(id)&&muralEm!==undefined){fecharMural();return}
  muralEm=id;sel=id;render();
};
function fecharMural(){muralEm=undefined;render()}
API.aoRender=function(){
  document.querySelectorAll('.no').forEach(el=>{
    el.classList.toggle('commural',muralEm!==undefined&&el.dataset.id===chave(muralEm));
  });
};
API.init=function(){muralEm='proj';sel='proj';render()};
`,
  rodape: `
<div class="col"><h4>o que é</h4>
O mural da Órbita, mas <b>sem procurar lugar</b>. Lá ele tem que achar o maior
vão entre as bolinhas; aqui o vão já existe e é a <b>coluna seguinte</b>. As notas
viram um galho da árvore que só nasce quando você pede — no lugar exato onde a
sua leitura já ia parar.</div>
<div class="col"><h4>o que se mexe</h4>
<b>1)</b> O mural nasce da direita do nó, encolhido, com origem no próprio nó.
<b>2)</b> A árvore <b>abre espaço</b>: os irmãos descem deslizando, não somem nem
ficam cobertos. <b>3)</b> As fichas entram em cascata de 22ms. <b>4)</b> A nota
que você abre vira janela com <b>fio até o nó</b>. Arraste a janela pra cima de
outra pasta: o fio troca de dono.</div>
<div class="col"><h4>o que ganha</h4>
Some o painel lateral — a tela inteira vira mapa. E como o mural é <b>um nó como
outro qualquer</b>, ele anda e dá zoom junto com a árvore, sem código de câmera
próprio. O tamanho vem do conteúdo: 3 notas dão um mural pequeno, 5 ou mais
abrem em duas colunas.</div>
<div class="col"><h4>o que fica de fora / custo</h4>
Painel lateral, gráfico no nó. <span class="corta">Custo real: um mural só por
vez</span> (dois abertos empurrariam a árvore demais). E, com o mural aberto, a
árvore fica <b>uma coluna mais larga</b> — no iPhone isso quase sempre significa
arrastar o mapa pro lado. Foi por isso que no estreito o mural abre em uma coluna
de 170px.</div>`
});

/* ───────── 3. NÓ-GAVETA ───────── */
PROPS.push({
  arq: 'proposta_fx_3_no_gaveta.html',
  n: 3,
  titulo: 'A pasta abre no lugar',
  sub: 'as notas moram dentro do nó — e o celular ganha uma árvore só dele',
  css: `
.no{flex-wrap:wrap;align-items:flex-start}
.no .cab{display:flex;align-items:center;gap:7px;width:100%}
.gav{width:100%;overflow:hidden;display:grid;grid-template-rows:0fr;
  transition:grid-template-rows 380ms var(--cv)}
.no.ab .gav{grid-template-rows:1fr}
.gav-in{min-height:0;overflow:hidden}
.gav-lista{padding:8px 0 1px;margin-top:8px;border-top:1px solid var(--painel-bd)}
.linha{display:flex;align-items:center;gap:7px;width:100%;text-align:left;
  background:none;border:0;font:inherit;padding:6px 7px;border-radius:8px;cursor:pointer;
  transition:background-color 160ms var(--cv),transform 110ms var(--cv)}
.linha:hover{background:var(--hov)}
.linha:active{transform:scale(.98)}
.linha .tr{width:3px;height:15px;border-radius:2px;background:var(--c);opacity:.5;flex-shrink:0;
  transition:opacity 160ms var(--cv),height 160ms var(--cv)}
.linha:hover .tr{opacity:1;height:19px}
.linha .nm{flex:1;min-width:0;font-size:11.5px;font-weight:650;color:var(--tx2);
  overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.linha.entra{animation:linhaEntra 240ms var(--cv) backwards}
@keyframes linhaEntra{from{opacity:0;transform:translateY(-6px)}to{opacity:1;transform:none}}
.gav-vazio{font-size:10.5px;color:var(--tx4);padding:7px 7px 3px;line-height:1.45}
.no.ab{box-shadow:var(--no-sh-hv)}
.no.sel-drop{border-color:var(--acc)!important;box-shadow:0 0 0 3px var(--acc-fraco)!important}
.mais{font-size:10.5px;color:var(--acc);font-weight:700;padding:5px 7px;
  background:none;border:0;cursor:pointer;font-family:inherit;border-radius:7px;
  transition:background-color 150ms var(--cv)}
.mais:hover{background:var(--acc-fraco)}
/* aviso de modo no celular */
.chip{position:absolute;left:11px;bottom:11px;z-index:6;
  font-size:10px;font-weight:700;color:var(--tx4);background:var(--painel);
  border:1px solid var(--painel-bd);border-radius:20px;padding:4px 9px;
  box-shadow:var(--no-sh);pointer-events:none;opacity:0;transition:opacity 300ms var(--cv)}
.chip.on{opacity:1}
`,
  html: `<div class="chip" id="chip">modo recuado — a árvore inteira em 375px</div>`,
  js: `
/* ═══ 3. A PASTA ABRE NO LUGAR ═══
   Nem painel nem mural: a nota mora DENTRO do nó. É a única das cinco em que a
   hierarquia continua inteira na tela enquanto você lê o conteúdo — nada cobre
   nada. E é a única com uma resposta de verdade pro iPhone: abaixo de 600px a
   árvore deixa de ser horizontal e vira RECUADA (cada nível recua 16px, como o
   Finder em lista). Aí ela cabe inteira em 375, sem cortar e sem gaveta. */
const abertos=new Set(['proj']);
const TETO=5;const expandidos=new Set();
function notasVisiveis(id){
  const ds=diretas(id);
  return expandidos.has(chave(id))?ds:ds.slice(0,TETO);
}
API.extraAltura=function(id){
  if(!abertos.has(chave(id)))return 0;
  const ds=diretas(id);
  const n=notasVisiveis(id).length;
  const extraBotao=(ds.length>TETO)?26:0;
  return (n?n*29:24)+13+extraBotao;
};
API.enfeiteDoNo=function(){return''};
API.aoTocarNo=function(id,el){
  const k=chave(id);
  if(abertos.has(k))abertos.delete(k);else abertos.add(k);
  sel=id;render();
};
/* reescreve o corpo do nó pra incluir a gaveta */
const _atualiza=atualizaNo;
atualizaNo=function(el,n){
  _atualiza(el,n);
  if(!el)return;
  const k=chave(n.id);const ab=abertos.has(k);
  el.classList.toggle('ab',ab);
  let gav=el.querySelector('.gav');
  if(!gav){
    /* embrulha o conteúdo atual numa .cab e cria a gaveta uma vez só */
    const cab=document.createElement('span');cab.className='cab';
    while(el.firstChild)cab.appendChild(el.firstChild);
    el.appendChild(cab);
    gav=document.createElement('span');gav.className='gav';
    gav.innerHTML='<span class="gav-in"><span class="gav-lista"></span></span>';
    el.appendChild(gav);
  }
  const lista=gav.querySelector('.gav-lista');
  if(ab){
    const ds=diretas(n.id),vis=notasVisiveis(n.id),dd=dentroDe(n.id);
    if(lista.dataset.k!==k+':'+vis.length){
      lista.dataset.k=k+':'+vis.length;
      lista.innerHTML=vis.length?vis.map((x,i)=>
        '<button type="button" class="linha entra" style="animation-delay:'+Math.min(i,7)*24+'ms" '+
        'onclick="event.stopPropagation();abrirNota(\\''+x.id+'\\',this)">'+
        '<span class="tr"></span><span class="nm">'+esc(x.nome)+'</span></button>').join('')
        +(ds.length>vis.length?'<button type="button" class="mais" onclick="event.stopPropagation();verMais(\\''+k+'\\')">mais '+(ds.length-vis.length)+' &#8595;</button>':'')
       :'<span class="gav-vazio">Nenhuma nota aqui.'+(dd>0?' As '+dd+' da família estão nas subpastas.':'')+'</span>';
    }
  }else if(lista.dataset.k){lista.dataset.k=''}
};
function verMais(k){expandidos.add(k);render()}
/* ── modo recuado no celular ── */
const _layout=layout;
layout=function(){
  if(!estreito)return _layout();
  /* árvore recuada: 16px por nível em vez de 150px de coluna */
  const nos=[];let cur=0;const REC=16,ALT=40,GAP=9,NW=320;
  function pos(id,nivel){
    const ab=(id===null)||aberta.has(id);
    const extra=API.extraAltura(id);
    const alt=ALT+extra;
    const yTopo=cur;cur=yTopo+alt+GAP;
    nos.push({id,x:nivel*REC,yTopo,alt,yAnc:yTopo+ALT/2,nivel,pai:paiDe(id),aberta:ab,
      temFilhos:filhos(id).length>0,recuado:true});
    if(ab)filhos(id).forEach(f=>pos(f.id,nivel+1));
    return yTopo+ALT/2;
  }
  pos(null,0);
  return {nos,largura:NW+REC*3,altura:cur,recuado:true};
};
/* no recuado a linha é um cotovelo, não uma curva longa */
const _render=render;
render=function(o){
  _render(o);
  if(!ultimoLayout)return;
  const rec=!!ultimoLayout.recuado;
  $('nos').style.setProperty('--nw',rec?'318px':M().NW+'px');
  if(rec){
    const porId=new Map(ultimoLayout.nos.map(n=>[chave(n.id),n]));
    linhas.forEach((p,k)=>{
      const [kp,kf]=k.split('>');
      const pa=porId.get(kp),fi=porId.get(kf);
      if(!pa||!fi)return;
      const x=pa.x+11,y1=pa.yTopo+40,y2=fi.yAnc;
      p.setAttribute('d','M'+x+' '+y1+' L '+x+' '+(y2-8)+' Q '+x+' '+y2+' '+(x+11)+' '+y2);
    });
  }
  $('chip').classList.toggle('on',rec);
};
API.aoTrocarTela=function(){};
API.init=function(){sel='proj';render()};
`,
  rodape: `
<div class="col"><h4>o que é</h4>
Nem painel, nem mural: a nota mora <b>dentro do nó</b>. A pasta cresce e as notas
viram linhas ali mesmo. É a única das cinco em que <b>nada cobre nada</b> — a
árvore inteira continua legível enquanto você lê o conteúdo, e a contagem fica
óbvia porque as notas estão à vista.</div>
<div class="col"><h4>a resposta pro iPhone</h4>
Aperte <b>iPhone 375</b>. A árvore deixa de ser horizontal e vira <b>recuada</b>,
cada nível 16px pra dentro, como uma lista do Finder. Aí ela cabe inteira, sem
corte e sem gaveta cobrindo metade da tela. Hoje, no app real, em 375 dois nós
ficam <b>cortados pela direita sem nenhum aviso</b> — medido.</div>
<div class="col"><h4>o que se mexe</h4>
<b>1)</b> A gaveta cresce de altura de verdade (grid-template-rows: 0fr→1fr,
380ms) e os vizinhos descem junto. <b>2)</b> As linhas entram em cascata de 24ms.
<b>3)</b> Clicar afunda. <b>4)</b> A nota vira janela com fio. Pasta com muitas
notas mostra 5 e um <b>"mais N"</b> — sem teto, um nó viraria uma coluna de
2.000px.</div>
<div class="col"><h4>custo honesto</h4>
<span class="corta">Esta é a que mais mexe no layout</span>: como o nó tem altura
variável, a árvore inteira se reacomoda a cada abertura, e com dois ou três nós
abertos ela fica alta — dá pra perder o de cima de vista. Em compensação é a
única que resolve o celular sem inventar uma gaveta.</div>`
});

/* ───────── 4. PAINEL HONESTO ───────── */
PROPS.push({
  arq: 'proposta_fx_4_aqui_e_dentro.html',
  n: 4,
  titulo: 'Aqui, e lá dentro',
  sub: 'o painel lateral não some — ele para de mentir',
  css: `
.painel{
  position:absolute;top:0;right:0;bottom:0;width:min(320px,36%);z-index:7;
  background:var(--painel);border-left:1px solid var(--painel-bd);
  box-shadow:-10px 0 30px -12px rgba(0,0,0,.2);
  display:flex;flex-direction:column;
  opacity:0;pointer-events:none;transform:scale(.97);transform-origin:left center;
  transition:transform 340ms var(--cv),opacity 240ms var(--cv);
}
body[data-tema=escuro] .painel{box-shadow:-10px 0 30px -12px rgba(0,0,0,.7)}
.painel.on{opacity:1;pointer-events:auto;transform:none}
.pn-hd{padding:11px 13px 9px;border-bottom:1px solid var(--painel-bd)}
.pn-cam{display:flex;align-items:center;gap:2px;font-size:10.5px;color:var(--tx4);
  overflow-x:auto;white-space:nowrap;scrollbar-width:none;margin-bottom:4px}
.pn-cam::-webkit-scrollbar{display:none}
.pn-cam button{appearance:none;border:0;background:none;font:inherit;font-size:10.5px;
  color:var(--tx4);cursor:pointer;padding:2px 5px;border-radius:6px;
  transition:background-color 150ms var(--cv),color 150ms var(--cv)}
.pn-cam button:hover{background:var(--hov);color:var(--tx2)}
.pn-cam button:last-child{color:var(--tx);font-weight:750}
.pn-hd .l1{display:flex;align-items:center;gap:7px}
.pn-hd .pt{width:9px;height:9px;border-radius:50%;background:var(--c,var(--acc));flex-shrink:0}
.pn-hd strong{flex:1;font-size:12.5px;color:var(--tx);min-width:0;
  overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.pn-x{appearance:none;border:0;background:none;color:var(--tx4);cursor:pointer;
  font-size:14px;padding:2px;border-radius:6px;transition:color 160ms var(--cv),transform 110ms var(--cv)}
.pn-x:hover{color:var(--tx)}.pn-x:active{transform:scale(.9)}
.pn-bd{flex:1;overflow:auto;padding:6px}
.secao{font-size:10px;font-weight:750;text-transform:uppercase;letter-spacing:.06em;
  color:var(--tx4);padding:11px 10px 5px;display:flex;align-items:center;gap:7px}
.secao::after{content:'';flex:1;height:1px;background:var(--painel-bd)}
.item{display:block;width:100%;text-align:left;background:none;border:0;font:inherit;
  padding:9px 10px;border-radius:10px;cursor:pointer;position:relative;
  transition:background-color 170ms var(--cv),transform 110ms var(--cv)}
.item:hover{background:var(--hov)}
.item:active{transform:scale(.985)}
.item.entra{animation:itemEntra 230ms var(--cv) backwards}
@keyframes itemEntra{from{opacity:0;transform:translateY(7px)}to{opacity:1;transform:none}}
.item .nm{display:block;font-size:12px;font-weight:700;color:var(--tx);
  overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.item .pv{display:block;font-size:11px;color:var(--tx4);line-height:1.4;margin-top:2px;
  display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden}
/* a linha "de onde veio" — é isto que conserta a mentira sem apagar a informação */
.deonde{display:flex;align-items:center;gap:5px;margin-top:5px;font-size:10px;
  color:var(--tx4);font-weight:650}
.deonde .pt{width:6px;height:6px;border-radius:50%;background:var(--c2);flex-shrink:0}
.deonde .ir{appearance:none;border:0;background:none;font:inherit;font-size:10px;
  color:var(--acc);font-weight:750;cursor:pointer;padding:1px 5px;border-radius:5px;
  transition:background-color 150ms var(--cv)}
.deonde .ir:hover{background:var(--acc-fraco)}
.no.sel-drop{border-color:var(--acc)!important;box-shadow:0 0 0 3px var(--acc-fraco)!important}
/* o fio do nó até o painel: a janela não é a única coisa que merece origem */
.amarra{position:absolute;pointer-events:none;z-index:6;opacity:0;
  transition:opacity 280ms var(--cv)}
.amarra.on{opacity:.55}
.palco.estreito .painel{top:auto;left:0;right:0;width:100%;height:52%;
  border-left:none;border-top:1px solid var(--painel-bd);
  border-radius:16px 16px 0 0;transform:translateY(30px)}
.palco.estreito .painel.on{transform:none}
`,
  html: `<svg class="amarra" id="amarra"></svg><div class="painel" id="painel" data-nao-pan></div>`,
  js: `
/* ═══ 4. AQUI, E LÁ DENTRO ═══
   A contagem recursiva do painel não é só um bug — ela também é ÚTIL: ver de
   uma vez tudo que existe numa família é uma coisa que a Órbita não faz. O erro
   nunca foi somar; foi somar em silêncio. Aqui a soma continua, só que dividida
   em duas seções com a origem escrita, e o número do nó volta a ser honesto. */
API.aoTocarNo=function(id,el){sel=id;render();abrirPainel(id,el)};
function abrirPainel(id,el){
  const p=$('painel');
  const ds=diretas(id);
  const outras=recursivas(id).filter(n=>chave(n.pasta)!==chave(id));
  const cam=trilha(id);
  const camHtml=cam.map((c,i)=>(i?'<span>›</span>':'')+
    '<button type="button" onclick="irPara('+(c===null?'null':"'"+c+"'")+')">'+esc(nomeDe(c))+'</button>').join('');
  let corpo='<div class="secao">aqui em '+esc(nomeDe(id))+' · '+ds.length+'</div>';
  corpo+=ds.length?ds.map((n,i)=>
    '<button type="button" class="item entra" style="animation-delay:'+Math.min(i,9)*24+'ms" data-abrir="'+n.id+'">'+
    '<span class="nm">'+esc(n.nome)+'</span><span class="pv">'+esc(n.txt)+'</span></button>').join('')
   :'<div class="vazio">Nenhuma nota mora direto nesta pasta.</div>';
  if(outras.length){
    corpo+='<div class="secao">nas subpastas · '+outras.length+'</div>';
    corpo+=outras.map((n,i)=>
      '<button type="button" class="item entra" style="animation-delay:'+Math.min(i+ds.length,11)*22+'ms" data-abrir="'+n.id+'">'+
      '<span class="nm">'+esc(n.nome)+'</span><span class="pv">'+esc(n.txt)+'</span>'+
      '<span class="deonde" style="--c2:'+corDe(n.pasta)+'"><span class="pt"></span>'+esc(nomeDe(n.pasta))+
      '<button type="button" class="ir" onclick="event.stopPropagation();irPara(\\''+n.pasta+'\\')">ir</button></span>'+
      '</button>').join('');
  }
  p.innerHTML='<div class="pn-hd" style="--c:'+corDe(id)+'">'+
    '<div class="pn-cam">'+camHtml+'</div>'+
    '<div class="l1"><span class="pt"></span><strong>'+esc(nomeDe(id))+'</strong>'+
    '<button type="button" class="pn-x" onclick="fecharPainel()">&#10005;</button></div></div>'+
    '<div class="pn-bd">'+corpo+'</div>';
  p.classList.add('on');
  requestAnimationFrame(desenharAmarra);
}
function irPara(id){
  let x=id===null?null:id;
  /* abre o caminho todo até lá — o que a trilha da Órbita faz de graça */
  trilha(x).forEach(c=>{if(c!==null)aberta.add(c)});
  sel=x;render();
  const el=document.querySelector('.no[data-id="'+chave(x)+'"]');
  abrirPainel(x,el);
  if(el)el.animate([{transform:'scale(1)'},{transform:'scale(1.045)'},{transform:'scale(1)'}],
    {duration:340,easing:'cubic-bezier(.22,1,.36,1)'});
}
function fecharPainel(){$('painel').classList.remove('on');$('amarra').classList.remove('on')}
/* a amarra: uma linha curta do nó selecionado até a beira do painel */
function desenharAmarra(){
  const sv=$('amarra'),p=$('painel'),m=$('mapa');
  const el=document.querySelector('.no.sel');
  if(!el||!p.classList.contains('on')||estreito){sv.classList.remove('on');return}
  const rm=m.getBoundingClientRect(),re=el.getBoundingClientRect(),rp=p.getBoundingClientRect();
  sv.setAttribute('width',rm.width);sv.setAttribute('height',rm.height);
  sv.style.left='0';sv.style.top=(rp.top-rm.top)+'px';
  const x1=re.right-rm.left,y1=re.top+re.height/2-rm.top;
  const x2=rp.left-rm.left,y2=rp.top+34-rm.top;
  if(x1>x2-4){sv.classList.remove('on');return}
  sv.innerHTML='<path d="M'+x1+' '+y1+' C '+(x1+(x2-x1)*0.5)+' '+y1+', '+(x2-(x2-x1)*0.5)+' '+y2+', '+x2+' '+y2+
    '" fill="none" stroke="'+corDe(sel)+'" stroke-width="1.6" stroke-dasharray="4 5" stroke-linecap="round"/>';
  sv.classList.add('on');
}
API.aoMoverCam=function(){if($('painel').classList.contains('on'))desenharAmarra()};
API.aoRender=function(){requestAnimationFrame(desenharAmarra)};
API.init=function(){API.aoTocarNo('est',document.querySelector('.no[data-id=est]'))};
`,
  rodape: `
<div class="col"><h4>o que é</h4>
Esta é a única que <b>defende</b> a soma recursiva. Ver de um golpe tudo que
existe numa família é útil e a Órbita não faz isso. O erro nunca foi somar — foi
somar <b>calado</b>. Aqui o painel tem duas seções: <b>"aqui em Estudos · 0"</b>
e <b>"nas subpastas · 8"</b>, cada nota com a pasta de origem escrita embaixo e
um <b>ir</b> que abre o caminho até lá.</div>
<div class="col"><h4>o que se mexe</h4>
<b>1)</b> O painel <b>nasce do nó</b>, não desliza da direita: origem no lado
esquerdo, escala 0,97 → 1. <b>2)</b> Uma <b>amarra</b> tracejada liga o nó
selecionado ao painel e acompanha o pan do mapa. <b>3)</b> Clicar em "ir" abre o
caminho e o nó de destino <b>pulsa</b>. <b>4)</b> As duas listas entram em
cascata.</div>
<div class="col"><h4>experimente</h4>
Comece em <b>Estudos</b> (já aberto): zero notas próprias, oito na família — hoje
o app escreve 8 no nó e "Nenhum card direto nesta pasta" logo abaixo da lista com
8 itens. Depois clique num <b>ir</b> e veja o caminho abrir sozinho.</div>
<div class="col"><h4>custo honesto</h4>
<span class="corta">É a proposta com mais texto na tela</span> — cada nota da
segunda seção carrega uma linha extra de origem, e numa pasta com 40 netas isso
vira uma lista longa. E o painel continua comendo 36% da largura no desktop e
52% da altura no iPhone: aqui ele ficou <b>mais honesto</b>, não menor.</div>`
});

/* ───────── 5. RÉGUA DE NOTAS ───────── */
PROPS.push({
  arq: 'proposta_fx_5_regua.html',
  n: 5,
  titulo: 'A árvore mostra o conteúdo',
  sub: 'o anel fatiado da Órbita, traduzido pra um retângulo',
  css: `
.no{flex-wrap:wrap;padding-bottom:7px}
.no .cab{display:flex;align-items:center;gap:7px;width:100%}
.regua{display:flex;align-items:flex-end;gap:2px;width:100%;height:14px;
  margin-top:6px;padding-left:1px}
.tr{width:var(--w,7px);height:5px;border-radius:2px;background:var(--c);
  opacity:.42;flex-shrink:0;cursor:pointer;transform-origin:bottom;
  transition:opacity 180ms var(--cv),height 220ms var(--cv),transform 140ms var(--cv);
  animation:trCresce 320ms var(--cv) backwards}
@keyframes trCresce{from{transform:scaleY(0);opacity:0}to{transform:scaleY(1);opacity:.42}}
.tr:hover{opacity:1;height:12px}
.tr:active{transform:scaleY(.8)}
.tr.aberta{opacity:1;height:12px;box-shadow:0 0 0 1.5px color-mix(in srgb,var(--c) 40%,transparent)}
.regua .vaz{font-size:9.5px;color:var(--tx4);opacity:.55;line-height:1;padding-bottom:1px}
.regua .resto{font-size:9.5px;color:var(--tx4);font-weight:700;line-height:1;
  padding-bottom:0;margin-left:2px}
.no.sel-drop{border-color:var(--acc)!important;box-shadow:0 0 0 3px var(--acc-fraco)!important}
/* balãozinho de leitura do tracinho */
.balao{position:fixed;z-index:40;pointer-events:none;
  background:var(--painel);border:1px solid var(--painel-bd);border-radius:10px;
  box-shadow:var(--sombra-alta);padding:7px 9px;max-width:220px;
  opacity:0;transform:translateY(4px) scale(.97);transform-origin:bottom left;
  transition:opacity 160ms var(--cv),transform 160ms var(--cv)}
.balao.on{opacity:1;transform:none}
.balao b{display:block;font-size:11px;color:var(--tx);line-height:1.3}
.balao span{display:block;font-size:10.5px;color:var(--tx4);line-height:1.4;margin-top:2px;
  display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden}
.legenda{position:absolute;right:11px;bottom:11px;z-index:6;
  font-size:10px;color:var(--tx4);background:var(--painel);
  border:1px solid var(--painel-bd);border-radius:20px;padding:5px 10px;
  box-shadow:var(--no-sh);pointer-events:none;line-height:1.4;max-width:230px}
.legenda b{color:var(--tx2)}
`,
  html: `<div class="balao" id="balao"></div>
<div class="legenda">cada tracinho é <b>uma nota que mora ali</b> — o comprimento é o tamanho do texto. Toque num pra abrir.</div>`,
  js: `
/* ═══ 5. A ÁRVORE MOSTRA O CONTEÚDO ═══
   O anel fatiado da Órbita não traduz pra retângulo: um nó não tem anel. Mas a
   ideia por trás dele traduz — "a forma do nó conta quantas notas moram nele".
   Num retângulo isso vira uma RÉGUA: um tracinho por nota, comprimento pelo
   tamanho do texto. E aí aparece o que só a árvore consegue: você bate o olho na
   FAMÍLIA INTEIRA e vê de uma vez onde tem conteúdo, onde está vazio e onde tem
   nota longa. A Órbita mostra um nível por vez; ela nunca vai conseguir isso. */
const TETO=7;
API.enfeiteDoNo=function(){return''};
const _atualiza=atualizaNo;
atualizaNo=function(el,n){
  _atualiza(el,n);
  if(!el)return;
  let cab=el.querySelector('.cab');
  if(!cab){
    cab=document.createElement('span');cab.className='cab';
    while(el.firstChild)cab.appendChild(el.firstChild);
    el.appendChild(cab);
    const r=document.createElement('span');r.className='regua';el.appendChild(r);
  }
  const reg=el.querySelector('.regua');
  const ds=diretas(n.id);
  const k=chave(n.id)+':'+ds.map(x=>x.id).join(',')+':'+[...abertasJan.keys()].join(',');
  if(reg.dataset.k===k)return;
  reg.dataset.k=k;
  if(!ds.length){
    reg.innerHTML=dentroDe(n.id)>0?'<span class="vaz">nenhuma nota mora aqui</span>':'<span class="vaz">vazia</span>';
    return;
  }
  const vis=ds.slice(0,TETO);
  reg.innerHTML=vis.map((x,i)=>{
    const w=Math.max(5,Math.min(20,Math.round(x.txt.length/6)));
    return '<span class="tr'+(abertasJan.has(x.id)?' aberta':'')+'" style="--w:'+w+'px;animation-delay:'+
      (i*26)+'ms" data-nota="'+x.id+'" title="'+esc(x.nome)+'"></span>';
  }).join('')+(ds.length>TETO?'<span class="resto">+'+(ds.length-TETO)+'</span>':'');
};
/* tocar num tracinho abre AQUELA nota, direto — sem passar por lista nenhuma */
$('nos').addEventListener('click',e=>{
  const t=e.target.closest('.tr');
  if(!t)return;
  e.stopPropagation();
  const id=t.dataset.nota;
  if(abertasJan.has(id))fecharNota(id);else abrirNota(id,t);
  render();
},true);
/* balãozinho: presença em repouso não basta pra saber QUAL nota é o tracinho */
const balao=$('balao');let balaoT=null;
$('nos').addEventListener('pointerover',e=>{
  const t=e.target.closest('.tr');if(!t)return;
  const n=NOTAS.find(x=>x.id===t.dataset.nota);if(!n)return;
  balao.innerHTML='<b>'+esc(n.nome)+'</b><span>'+esc(n.txt)+'</span>';
  const r=t.getBoundingClientRect();
  balao.style.left=Math.min(window.innerWidth-236,r.left-6)+'px';
  balao.style.top=(r.top-8)+'px';
  balao.style.transform='translateY(-100%)';
  clearTimeout(balaoT);balaoT=setTimeout(()=>balao.classList.add('on'),90);
});
$('nos').addEventListener('pointerout',e=>{
  if(!e.target.closest('.tr'))return;
  clearTimeout(balaoT);balao.classList.remove('on');
});
API.aoTocarNo=function(id,el){
  sel=id;
  /* tocar no nó abre TODAS as notas dele em leque — o gesto "espalha a pasta
     na mesa". Segunda vez recolhe. */
  const ds=diretas(id);
  const todasAbertas=ds.length&&ds.every(n=>abertasJan.has(n.id));
  if(todasAbertas){ds.forEach(n=>fecharNota(n.id))}
  else{ds.slice(0,6).forEach((n,i)=>setTimeout(()=>{abrirNota(n.id,el);render()},i*55))}
  render();
};
API.init=function(){sel='bravo';aberta.add('proj');render()};
`,
  rodape: `
<div class="col"><h4>o que é</h4>
O anel fatiado da Órbita não cabe num retângulo — um nó não tem anel. Mas a ideia
cabe: <b>a forma do nó conta quantas notas moram nele</b>. Aqui isso vira uma
régua de tracinhos, um por nota, com o comprimento vindo do tamanho do texto.
Presença na tela <b>parada</b>: sem passar o mouse em nada, você já vê onde tem
conteúdo e onde está vazio.</div>
<div class="col"><h4>o que só a árvore faz</h4>
A Órbita mostra <b>um nível por vez</b> — ela nunca vai conseguir mostrar a
família inteira medida de uma vez. Aqui você bate o olho e vê: Estudos vazia,
Direito cheia, Cliente Bravo com quatro notas sendo uma bem longa. Essa é a
vantagem do Fluxograma sendo <b>usada</b>, não só preservada.</div>
<div class="col"><h4>o que se mexe</h4>
<b>1)</b> Os tracinhos crescem de baixo pra cima em cascata de 26ms quando o
galho abre. <b>2)</b> Passar o mouse levanta o tracinho e chama um balãozinho
com o nome. <b>3)</b> Tocar num tracinho abre a nota <b>daquele ponto</b>, com
fio até o nó. <b>4)</b> Tocar no nó espalha a pasta inteira na mesa, uma nota a
cada 55ms.</div>
<div class="col"><h4>custo honesto</h4>
<span class="corta">É a mais frágil das cinco no celular</span>: tracinho de 7px
não é alvo de dedo, então em 375 ele serve pra ver, não pra tocar — quem quer
abrir toca no nó. E acima de 7 notas a régua vira "+N" e para de ser exata: ela
é um <b>retrato</b>, não um contador. O número ao lado do nome continua sendo a
verdade.</div>`
});

/* ═══════════════════════════════════════════════════════════════════════
   MONTAGEM
   ═══════════════════════════════════════════════════════════════════════ */
PROPS.forEach(p => {
  const html = `<!doctype html>
<html lang="pt-BR"><head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>${p.n}. ${p.titulo} — Fluxograma do Vox</title>
<style>${CSS}${p.css}</style></head>
<body data-tema="claro">
<div class="topo">
  <h1>Fluxograma · <b>${p.n} · ${p.titulo}</b></h1>
  <a class="voltar" href="PROPOSTAS_FLUXOGRAMA.html">← as 5 propostas</a>
  <span class="sep"></span>
  <div class="grupo tam" role="group" aria-label="Tamanho">
    <button type="button" data-esc="1" aria-pressed="true" title="Tamanho normal">A</button>
    <button type="button" data-esc="1.3" aria-pressed="false" title="Maior">A</button>
    <button type="button" data-esc="1.6" aria-pressed="false" title="Bem maior">A</button>
  </div>
  <div class="grupo" role="group" aria-label="Tema">
    <button type="button" id="bClaro" aria-pressed="true">claro</button>
    <button type="button" id="bEscuro" aria-pressed="false">escuro</button>
  </div>
  <div class="grupo" role="group" aria-label="Tela">
    <button type="button" id="bLargo" aria-pressed="true">tela larga</button>
    <button type="button" id="bEstreito" aria-pressed="false">iPhone 375</button>
  </div>
</div>
<div class="arena">
  <div class="palco" id="palco">
    <div class="barra">
      <span class="tit">🗂️ Fluxograma de pastas</span>
      <button type="button" id="bEnq" title="Enquadrar">${ICO.enq}</button>
      <button type="button" title="Fechar">${ICO.x}</button>
    </div>
    <div class="mapa" id="mapa">
      <svg class="linhas" id="linhas"></svg>
      <div class="nos" id="nos"></div>
      <div class="camada"><div class="mundoJan" id="mundoJan"></div></div>
      <div class="beira beira-e" id="beiraE"></div>
      <div class="beira beira-d" id="beiraD"></div>
      ${p.html}
    </div>
  </div>
</div>
<div class="rodape">${p.rodape}</div>
<script>
${JS}
${p.js}
${JS_CHROME}
</script>
</body></html>`;
  fs.writeFileSync(path.join(DIR, p.arq), html, 'utf8');
  console.log('escrito:', p.arq, (html.length / 1024).toFixed(1) + ' KB');
});
