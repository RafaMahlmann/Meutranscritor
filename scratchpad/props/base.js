// Base compartilhada dos 5 mockups de proposta (Órbita + Modo Lista).
// Cada proposta injeta CSS/JS próprios; o motor de órbita, os dados, o
// baseline "como é hoje" e o cromo (tema, largura) vêm daqui.

const DADOS = `
const PASTAS=[
 {id:'f1',nome:'Consultas',cor:'#4fd6a0',pai:null},
 {id:'f2',nome:'Reuniões',cor:'#5fa2f7',pai:null},
 {id:'f3',nome:'Projetos',cor:'#a58ff5',pai:null},
 {id:'f3a',nome:'Vox',cor:'#f59b53',pai:'f3'},
 {id:'f3b',nome:'Casa',cor:'#f56565',pai:'f3'},
 {id:'f4',nome:'Pessoal',cor:'#ecc94b',pai:null}
];
const NOTAS=[
 {id:'n1',nome:'',pasta:'',t:'Podcast que quero ouvir depois: episódio sobre arquitetura de software em times pequenos. Alguém citou na thread do fórum.',h:'ontem 22:14'},
 {id:'n2',nome:'Mercado',pasta:'',t:'Café, leite sem lactose, pão de forma integral, ovos, tomate, cebola roxa, azeite, papel toalha, sabão de coco.',h:'ontem 19:02'},
 {id:'n3',nome:'',pasta:'',t:'Nota curta.',h:'ontem 18:40'},
 {id:'n4',nome:'Consulta Dra. Helena',pasta:'',t:'Consulta com a Dra. Helena hoje de manhã. Pediu hemograma completo e vitamina D. Falou que a dor no ombro provavelmente é postural e sugeriu fisioterapia duas vezes por semana.',h:'ontem 09:31'},
 {id:'n5',nome:'Exames',pasta:'f1',t:'Levar os exames antigos na próxima. A recepção pediu pra chegar 15 minutos antes.',h:'seg 14:20'},
 {id:'n6',nome:'Retorno',pasta:'f1',t:'Retorno marcado pro dia 12, de manhã. Anotar as dúvidas antes de ir, senão esqueço tudo na hora.',h:'seg 11:05'},
 {id:'n7',nome:'Terça',pasta:'f2',t:'Reunião de terça — o cliente quer o relatório em PDF, não em planilha. Prazo empurrado pro dia 12. Ana fica com a parte de dados, eu fico com o texto.',h:'ter 16:44'},
 {id:'n8',nome:'Aprendizados',pasta:'f3',t:'Coisas que aprendi essa semana: dá pra medir cor computada com getComputedStyle e isso resolve metade das discussões de design.',h:'qua 21:10'},
 {id:'n9',nome:'',pasta:'f3',t:'Rascunho do e-mail pro suporte: descrever o erro que aparece quando tento exportar mais de 200 notas de uma vez. Tela trava e não volta.',h:'qua 15:33'},
 {id:'n10',nome:'Relatório do cliente',pasta:'f3',t:'Estrutura: resumo de uma página, depois os números, depois o que eu recomendo. Sem anexo gigante — ninguém abre.',h:'qua 10:02'},
 {id:'n11',nome:'Bug do export',pasta:'f3a',t:'Quando passa de 200 notas o export trava. Testar com 50, 100, 150 pra achar onde vira.',h:'qui 19:58'},
 {id:'n12',nome:'Ideia da pastinha',pasta:'f3a',t:'Quando a pessoa arrasta um card pra cima de uma pasta, a pasta devia dar um pulinho pra confirmar que recebeu. Hoje só muda a cor da borda e é fácil não perceber.',h:'qui 08:12'},
 {id:'n13',nome:'Torneira',pasta:'f3b',t:'Pauta do fim de semana: consertar a torneira, levar o carro na revisão, responder a mensagem da tia Cida.',h:'sex 20:30'},
 {id:'n14',nome:'',pasta:'f3b',t:'Receita do bolo da vó: 3 ovos, 2 xícaras de açúcar, 1 de óleo, 3 de farinha, 1 colher de fermento. Forno 180 por 40 minutos.',h:'sex 12:00'},
 {id:'n15',nome:'Pedro',pasta:'f4',t:'Anotação rápida antes de dormir: aquela conversa com o Pedro sobre mudar de área. Ele tem razão que eu venho adiando isso há uns dois anos.',h:'sáb 23:47'},
 {id:'n16',nome:'',pasta:'f4',t:'Telefonema com o banco: o cartão foi bloqueado por suspeita de fraude. Vão mandar outro em 5 dias úteis.',h:'sáb 10:15'}
];
const RAIZ={id:null,nome:'Tudo',cor:null,pai:undefined};
function acha(id){return id===null?RAIZ:PASTAS.find(p=>p.id===id)||RAIZ}
function filhos(id){return PASTAS.filter(p=>p.pai===(id===null?null:id))}
function diretas(id){return NOTAS.filter(n=>n.pasta===(id===null?'':id))}
function totalRec(id){let n=diretas(id).length;filhos(id).forEach(f=>{n+=totalRec(f.id)});return n}
function caminho(id){const c=[];let cur=id;while(true){const p=acha(cur);c.unshift(p);if(p.pai===undefined)break;cur=p.pai}return c}
function esc(s){return String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]))}
function alfa(hex,a){const h=(hex||'#9aa1b8').replace('#','');const c=h.length===3?h.split('').map(x=>x+x).join(''):h;const n=parseInt(c,16);return 'rgba('+((n>>16)&255)+','+((n>>8)&255)+','+(n&255)+','+a+')'}
`;

// ─────────────────────────────────────────────────────────── CSS do cromo
const CROMO_CSS = `
*{box-sizing:border-box}
html,body{margin:0;height:100%}
body{
  font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Inter,system-ui,sans-serif;
  background:#e9e9ef;color:#1c1c1e;display:flex;flex-direction:column;
  -webkit-font-smoothing:antialiased;overflow:hidden;
}
body[data-tema=escuro]{background:#0a0a0c;color:#f0f0f4}
.topo{
  flex-shrink:0;display:flex;align-items:center;gap:14px;flex-wrap:wrap;
  padding:10px 16px;background:#fff;border-bottom:1px solid rgba(0,0,0,.08);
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
  transition:opacity 160ms cubic-bezier(.22,1,.36,1),transform 120ms cubic-bezier(.22,1,.36,1);
}
.grupo button:active{transform:scale(.96)}
.grupo button[aria-pressed=true]{
  opacity:1;background:#fff;box-shadow:0 1px 2px rgba(0,0,0,.12),0 2px 6px rgba(0,0,0,.06);
}
body[data-tema=escuro] .grupo button[aria-pressed=true]{background:#33333a;box-shadow:0 1px 2px rgba(0,0,0,.5)}
.arena{flex:1;min-height:0;display:flex;align-items:center;justify-content:center;padding:14px;overflow:hidden}
.palco{
  position:relative;width:100%;height:100%;border-radius:16px;overflow:hidden;
  box-shadow:0 4px 14px rgba(0,0,0,.1),0 24px 60px -20px rgba(0,0,0,.28);
  transition:width 420ms cubic-bezier(.22,1,.36,1),height 420ms cubic-bezier(.22,1,.36,1);
}
body[data-tema=escuro] .palco{box-shadow:0 4px 14px rgba(0,0,0,.6),0 24px 60px -20px rgba(0,0,0,.8)}
.palco.estreito{width:375px;height:min(760px,100%);border-radius:26px}
.rodape{
  flex-shrink:0;padding:9px 16px;font-size:11.5px;line-height:1.5;
  background:#fff;border-top:1px solid rgba(0,0,0,.08);color:#5b5b63;
}
body[data-tema=escuro] .rodape{background:#141417;border-top-color:rgba(255,255,255,.09);color:#9a9aa6}
.rodape b{color:#0a7d72}
body[data-tema=escuro] .rodape b{color:#4fd6c1}
.cena{position:absolute;inset:0;opacity:0;pointer-events:none;transition:opacity 200ms cubic-bezier(.22,1,.36,1)}
.cena.on{opacity:1;pointer-events:auto}
`;

// ─────────────────────────────────────────────── CSS da órbita (base fiel)
const ORB_CSS = `
.cena-orb{
  --f:#0d0e12;--sa:#282c37;--sb:#1b1e26;--fa:#3b4152;--fb:#242832;
  --bs:rgba(255,255,255,.10);--bf:rgba(255,255,255,.2);
  --tx:#f0f0f4;--tx2:#d6dae6;--tx3:#8d92a2;--tx4:#6e7382;
  --cv:cubic-bezier(0.22,1,0.36,1);--cvf:cubic-bezier(0.2,1.28,0.36,1);
  --tm:430ms;--cx:136px;
  background:var(--f);color:var(--tx);display:flex;flex-direction:column;
}
.palco.estreito .cena-orb{--cx:108px}
.orb-topbar{
  flex-shrink:0;display:flex;align-items:center;gap:8px;padding:11px 14px;
  background:linear-gradient(180deg,#15171e,#101218);border-bottom:1px solid rgba(255,255,255,.055);
  font-size:12.5px;font-weight:650;
}
.orb-trilha{display:flex;align-items:center;gap:1px;overflow-x:auto;flex:1;scrollbar-width:none}
.orb-trilha::-webkit-scrollbar{display:none}
.orb-trilha button{
  appearance:none;background:none;border:0;font:inherit;font-size:12.5px;font-weight:600;
  color:var(--tx3);cursor:pointer;padding:5px 9px;border-radius:9px;white-space:nowrap;
  transition:color 160ms var(--cv),background-color 160ms var(--cv);
}
.orb-trilha button:hover{color:var(--tx);background:rgba(255,255,255,.06)}
.orb-trilha button:last-child{color:var(--tx)}
.orb-trilha i{color:#474c5c;font-style:normal;font-size:12px}
.orb-palco{
  position:relative;flex:1;overflow:hidden;touch-action:none;
  background:radial-gradient(115% 95% at 50% 42%,#14161e,#101218 55%,var(--f));
}
.orb-mundo{position:absolute;left:50%;top:50%;width:0;height:0;transform-origin:0 0;
  transition:transform 380ms var(--cv)}
.orb-aura{position:absolute;left:-230px;top:-230px;width:460px;height:460px;border-radius:50%;
  pointer-events:none;
  background:radial-gradient(closest-side,rgba(146,166,255,.13),rgba(146,166,255,.045) 46%,transparent 74%)}
.orb-svg{position:absolute;left:-1200px;top:-1200px;width:2400px;height:2400px;overflow:visible;pointer-events:none}
.orb-linha{stroke-width:1.4;fill:none;stroke-linecap:round;stroke:rgba(255,255,255,.26)}
.orb-orbita{fill:none;stroke:rgba(255,255,255,.055);stroke-width:1}
@keyframes orbNasce{from{opacity:0}to{opacity:1}}
.orb-linha,.orb-orbita{animation:orbNasce 380ms var(--cv) both}
.orb-no{
  position:absolute;left:0;top:0;width:var(--cx);height:var(--cx);
  margin:calc(var(--cx)/-2) 0 0 calc(var(--cx)/-2);
  display:flex;flex-direction:column;align-items:center;justify-content:center;gap:2px;padding:12px;
  border-radius:50%;border:1.5px solid var(--bs);
  background:
    radial-gradient(122% 108% at 50% -14%,var(--tinta,transparent),transparent 68%),
    linear-gradient(168deg,var(--sa),var(--sb));
  appearance:none;font-family:inherit;font-size:17px;color:var(--tx2);
  cursor:pointer;text-align:center;touch-action:manipulation;z-index:2;will-change:transform;
  transition:transform var(--tm) var(--cv),opacity 280ms var(--cv),
    box-shadow 320ms var(--cv),border-color 320ms var(--cv),color 320ms var(--cv);
  box-shadow:inset 0 1px 0 rgba(255,255,255,.05),0 10px 20px -8px rgba(0,0,0,.7),
    0 0 20px -10px var(--brilho,transparent);
}
.palco.estreito .orb-no{font-size:15.5px;padding:10px}
.orb-no::before{content:'';position:absolute;inset:0;border-radius:50%;pointer-events:none;
  background:radial-gradient(122% 108% at 50% -14%,var(--tinta2,transparent),transparent 70%),
    linear-gradient(168deg,var(--fa),var(--fb));
  opacity:0;transition:opacity 340ms var(--cv)}
.orb-foco::before{opacity:1}
.orb-foco{z-index:6;color:var(--tx);border-color:var(--bf);
  box-shadow:inset 0 1.5px 0 rgba(255,255,255,.14),0 26px 50px -14px rgba(0,0,0,.9),
    0 6px 16px -6px rgba(0,0,0,.6),0 0 64px -10px var(--brilho,transparent);
  transition-timing-function:var(--cvf)}
@media(hover:hover){.orb-no:hover{transform:var(--tr) scale(calc(var(--e)*1.055))!important;transition-duration:200ms}}
.orb-no:active{transform:var(--tr) scale(calc(var(--e)*.955))!important;transition-duration:120ms}
.orb-rot,.orb-cont{position:relative;z-index:1}
.orb-rot{font-size:1em;font-weight:600;line-height:1.16;letter-spacing:-.015em;word-break:break-word}
.orb-cont{font-size:11.5px;font-weight:650;color:var(--tx4);font-variant-numeric:tabular-nums;
  transition:transform var(--tm) var(--cv),color 320ms var(--cv)}
.orb-no.orb-sat .orb-cont{transform:scale(1.26)}
.orb-foco .orb-cont{color:var(--tx3)}
.orb-anel{position:absolute;inset:-7px;border-radius:50%;border:2px solid var(--cor,transparent);
  opacity:.62;transform:scale(.955);box-shadow:0 0 10px -1px var(--brilho,transparent);
  transition:opacity 320ms var(--cv),transform var(--tm) var(--cv);pointer-events:none}
.orb-foco .orb-anel{opacity:1;transform:scale(1);
  box-shadow:0 0 18px -1px var(--brilho,transparent),inset 0 0 14px -4px var(--brilho,transparent)}
.orb-pontos{position:absolute;bottom:-13px;left:50%;transform:translateX(-50%);display:flex;gap:4px;pointer-events:none}
.orb-pontos i{width:4.5px;height:4.5px;border-radius:50%;background:var(--cor,var(--tx4));opacity:.7;display:block}
.orb-subir{position:absolute;top:12px;left:50%;transform:translateX(-50%);font-size:13px;
  line-height:1;color:var(--tx3);pointer-events:none;z-index:1}
.orb-dica{position:absolute;left:50%;bottom:14px;transform:translateX(-50%);
  background:linear-gradient(180deg,rgba(46,50,62,.92),rgba(28,31,39,.92));
  border:1px solid rgba(255,255,255,.09);
  box-shadow:inset 0 1px 0 rgba(255,255,255,.06),0 8px 20px -8px rgba(0,0,0,.8);
  font-size:11.5px;font-weight:500;color:var(--tx3);border-radius:18px;padding:7px 14px;
  max-width:86%;text-align:center;transition:opacity 400ms var(--cv);pointer-events:none}
/* painel lateral / gaveta — igual ao app */
.fcp{
  position:absolute;top:0;right:0;bottom:0;width:min(340px,32vw);display:flex;flex-direction:column;
  background:var(--sa);border-left:1px solid var(--bs);box-shadow:0 0 40px -6px rgba(0,0,0,.65);
  opacity:0;visibility:hidden;transform:translateX(14px);pointer-events:none;
  transition:opacity .28s var(--cv),transform .28s var(--cv),visibility .28s;
  z-index:12;
}
.fcp.on{opacity:1;visibility:visible;transform:none;pointer-events:auto}
.palco.estreito .fcp{top:auto;left:0;right:0;width:auto;height:var(--gav,42%);
  border-left:0;border-top:1px solid var(--bs);border-radius:16px 16px 0 0;transform:translateY(16px);
  transition:opacity .28s var(--cv),transform .28s var(--cv),height .32s var(--cv),visibility .28s}
.fcp-hd{display:flex;align-items:center;gap:8px;padding:14px;border-bottom:1px solid var(--bs);flex-shrink:0}
.fcp-hd strong{flex:1;font-size:13px;color:var(--tx)}
.fcp-hd .n{font-size:11px;color:var(--tx4)}
.fcp-hd button{appearance:none;background:none;border:0;color:var(--tx3);cursor:pointer;font-size:15px;padding:2px 4px}
.fcp-body{flex:1;overflow-y:auto;padding:6px}
`;

// ────────────────────────────── CSS da lista (tema do app, claro + escuro)
const LISTA_CSS = `
.cena-lista{
  --bg:#f2f2f7;--card:#ffffff;--bd:rgba(0,0,0,.07);--t1:#1c1c1e;--t2:#3a3a3c;--t3:#8e8e93;--t4:#a1a1a8;
  --sh:0 1px 3px rgba(0,0,0,.07),0 5px 18px rgba(0,0,0,.07);
  --shH:0 2px 8px rgba(0,0,0,.08),0 12px 32px rgba(0,0,0,.1);
  --acc:#0a7d72;--accg:rgba(10,125,114,.14);
  --cv:cubic-bezier(0.22,1,0.36,1);
  background:var(--bg);color:var(--t1);overflow-y:auto;display:block;
}
body[data-tema=escuro] .cena-lista{
  --bg:#131315;--card:#212124;--bd:rgba(255,255,255,.11);--t1:#f0f0f4;--t2:#d6dae6;--t3:#8d92a2;--t4:#71717c;
  --sh:0 2px 12px rgba(0,0,0,.6),0 16px 48px rgba(0,0,0,.7);
  --shH:0 4px 18px rgba(0,0,0,.7),0 22px 60px rgba(0,0,0,.8);
  --acc:#4fd6c1;--accg:rgba(79,214,193,.16);
}
.lista-wrap{padding:16px;max-width:820px;margin:0 auto;display:flex;flex-direction:column;gap:14px}
/* ── baseline: exatamente como está no app hoje ── */
.hoje-card{
  background:var(--card);border:1px solid var(--bd);border-radius:14px;
  box-shadow:var(--sh);overflow:hidden;transition:box-shadow .2s,background .2s;position:relative;
}
.hoje-card:hover{box-shadow:var(--shH)}
.hoje-ch{display:flex;align-items:center;gap:8px;height:52px;padding:0 14px;font-size:12px;color:var(--t3)}
.hoje-ch .num{font-weight:700;color:var(--t3);font-variant-numeric:tabular-nums}
.hoje-ch .sn{font-size:12.5px;font-weight:600;color:var(--t1)}
.hoje-ch .sn.vazio{opacity:.55;font-weight:500;font-style:italic}
.hoje-ch .dir{margin-left:auto;display:flex;gap:10px;opacity:.35}
.hoje-ta{min-height:72px;padding:0 14px;font-size:14px;line-height:1.55;color:var(--t1);white-space:pre-wrap}
.hoje-tags{height:36px;display:flex;align-items:center;padding:0 14px;font-size:10px;
  letter-spacing:.08em;color:var(--t4);font-weight:700}
`;

module.exports = { DADOS, CROMO_CSS, ORB_CSS, LISTA_CSS };
