/* Troca a imagem única do hero pela vitrine de capturas reais.
   Roda uma vez; é idempotente (aborta se a vitrine já existir). */
const fs=require('fs'),path=require('path');
const ARQ=path.join(__dirname,'index.html');
let s=fs.readFileSync(ARQ,'utf8');
const CR=String.fromCharCode(13),LF=String.fromCharCode(10);
const CRLF=s.indexOf(CR+LF)>=0;
if(CRLF)s=s.split(CR+LF).join(LF);

if(s.indexOf('vox-vitrine')>=0){console.log('vitrine já aplicada — nada a fazer');process.exit(0)}

/* ─── 1. bloco de CSS novo, logo depois do </style> do hero ─────────────── */
const ANCORA_CSS=`}   /* <- fecha o @media acima; sem isso, qualquer CSS colado
       depois deste ponto fica preso na regra de tela pequena */

</style>`;
if(s.indexOf(ANCORA_CSS)<0){console.error('âncora do CSS não encontrada');process.exit(1)}

const CSS=`

<style>
/* =====================================================
   VOX - VITRINE DE CAPTURAS (dentro da janela do hero)
   Substitui a imagem única por 8 telas reais do app.
   ===================================================== */

.vox-vitrine {
    position: relative;
    z-index: 2;
}
/* Os dois balões flutuantes agora se penduram na MOLDURA, não na coluna
   inteira — senão o de baixo cairia em cima da fileira de abas. */
.vox-frame-wrap {
    position: relative;
}

/* ── o palco: proporção travada em 1440x900, igual às capturas ── */
.vox-stage {
    position: relative;
    width: 100%;
    aspect-ratio: 1440 / 900;
    background: #0f1013;
    overflow: hidden;
}
.vox-shot {
    position: absolute;
    inset: 0;
    width: 100%;
    height: 100%;
    display: block;
    object-fit: cover;
    object-position: top left;
    opacity: 0;
    /* quem sai, sai rápido e sem chamar atenção */
    transition: opacity .18s linear, transform .18s cubic-bezier(.22, 1, .36, 1);
    will-change: transform, opacity;
}
.vox-shot.is-active {
    opacity: 1;
    transform: none;
    /* quem entra é o evento: mais tempo e curva de saída forte */
    transition: opacity .42s cubic-bezier(.22, 1, .36, 1),
                transform .42s cubic-bezier(.22, 1, .36, 1);
}

/* ── a fileira de abas ── */
.vox-shot-tabs {
    position: relative;
    display: grid;
    grid-template-columns: repeat(8, 1fr);
    gap: 0;
    margin-top: 14px;
    padding: 4px;
    border-radius: 14px;
    background: rgba(255, 255, 255, .05);
    border: 1px solid rgba(255, 255, 255, .09);
}
/* A pílula é UM nó só: ela escorrega até a aba escolhida em vez de sumir de
   uma e nascer na outra. Mesmo padrão da chave de preços mais abaixo. */
.vox-shot-pill {
    position: absolute;
    top: 4px;
    left: 4px;
    bottom: 4px;
    width: 0;
    border-radius: 10px;
    background: rgba(72, 215, 210, .17);
    border: 1px solid rgba(72, 215, 210, .42);
    box-shadow: 0 0 18px rgba(72, 215, 210, .16);
    transition: transform .34s cubic-bezier(.22, 1, .36, 1);
    pointer-events: none;
}
.vox-shot-tab {
    position: relative;
    z-index: 1;
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    gap: 5px;
    min-width: 0;
    padding: 9px 2px 8px;
    border: 0;
    background: transparent;
    color: var(--vox-muted);
    font-family: inherit;
    font-size: 9.5px;
    font-weight: 700;
    letter-spacing: .01em;
    line-height: 1;
    white-space: nowrap;
    cursor: pointer;
    border-radius: 10px;
    /* clique afunda — curto, porque é o gesto mais repetido daqui */
    transition: color .18s ease-out, transform .11s cubic-bezier(.22, 1, .36, 1);
}
.vox-shot-tab svg {
    width: 17px;
    height: 17px;
    stroke-width: 1.7;
    opacity: .72;
    transition: opacity .18s ease-out;
}
.vox-shot-tab:hover {
    color: var(--vox-text);
}
.vox-shot-tab:hover svg {
    opacity: 1;
}
.vox-shot-tab:active {
    transform: scale(.97);
}
.vox-shot-tab[aria-selected="true"] {
    color: var(--vox-white);
}
.vox-shot-tab[aria-selected="true"] svg {
    opacity: 1;
    color: var(--vox-teal);
}
.vox-shot-tab:focus-visible {
    outline: 2px solid var(--vox-teal);
    outline-offset: -2px;
}

/* ── legenda: muda junto com a captura, não é um momento à parte ── */
.vox-shot-caption {
    margin: 11px 2px 0;
    min-height: 17px;
    font-size: 12px;
    font-weight: 600;
    line-height: 1.4;
    color: var(--vox-muted);
    text-align: center;
    transition: opacity .18s linear, transform .18s cubic-bezier(.22, 1, .36, 1);
}
.vox-shot-caption.is-swapping {
    opacity: 0;
    transform: translateY(3px);
}

/* ── entrada única, uma vez só, ao carregar ── */
@keyframes voxTabIn {
    from { opacity: 0; transform: translateY(7px); }
    to   { opacity: 1; transform: none; }
}
.vox-vitrine.is-in .vox-tab-in {
    animation: voxTabIn .34s cubic-bezier(.22, 1, .36, 1) both;
    animation-delay: calc(var(--vox-tab-i) * 26ms);
}
.vox-tab-in {
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 5px;
    opacity: 0;
}
.vox-vitrine.is-in .vox-shot-pill {
    animation: voxTabIn .34s cubic-bezier(.22, 1, .36, 1) 210ms both;
}

/* Tablet: a moldura estreita, os rótulos ficam menores antes de rolar. */
@media (max-width: 980px) {
    .vox-shot-tab { font-size: 9px; }
    .vox-shot-tab svg { width: 16px; height: 16px; }
}

/* Celular: oito abas não cabem em 360px — a fileira rola de lado, com as
   abas em largura fixa (a pílula continua batendo certo porque ela é medida
   no próprio botão, não calculada em porcentagem). */
@media (max-width: 720px) {
    .vox-shot-tabs {
        display: flex;
        overflow-x: auto;
        overflow-y: hidden;
        scrollbar-width: none;
        -webkit-overflow-scrolling: touch;
        scroll-snap-type: x proximity;
    }
    .vox-shot-tabs::-webkit-scrollbar { display: none; }
    .vox-shot-tab {
        flex: 0 0 78px;
        scroll-snap-align: center;
        font-size: 9.5px;
    }
    .vox-shot-caption { font-size: 11.5px; }
}

/* Quem pediu menos movimento no sistema recebe a troca seca. */
@media (prefers-reduced-motion: reduce) {
    .vox-shot,
    .vox-shot.is-active,
    .vox-shot-pill,
    .vox-shot-caption,
    .vox-shot-tab { transition-duration: .01ms !important; }
    .vox-vitrine.is-in .vox-tab-in,
    .vox-vitrine.is-in .vox-shot-pill { animation: none; }
    .vox-tab-in { opacity: 1; }
}
</style>`;

s=s.replace(ANCORA_CSS,ANCORA_CSS+CSS);

/* ─── 2. markup: troca o miolo do .vox-visual ────────────────────────────── */
const A='<div class="vox-glow"></div>';
const iA=s.indexOf(A);
const marcaFloat2='Transcrição pronta</span>';
const iF=s.indexOf(marcaFloat2,iA);
const iB=s.indexOf('</div>',iF)+6;
if(iA<0||iF<0||iB<6){console.error('região do .vox-visual não encontrada');process.exit(1)}

const ICONES={
  list:'<line x1="9" y1="6" x2="20" y2="6"/><line x1="9" y1="12" x2="20" y2="12"/><line x1="9" y1="18" x2="20" y2="18"/><circle cx="4.5" cy="6" r="1"/><circle cx="4.5" cy="12" r="1"/><circle cx="4.5" cy="18" r="1"/>',
  mosaic:'<rect x="3" y="3" width="8" height="11" rx="2"/><rect x="13" y="3" width="8" height="7" rx="2"/><rect x="13" y="13" width="8" height="8" rx="2"/><rect x="3" y="17" width="8" height="4" rx="2"/>',
  orbit:'<circle cx="12" cy="12" r="2.6"/><ellipse cx="12" cy="12" rx="9.5" ry="4.2" transform="rotate(-25 12 12)"/><circle cx="20.3" cy="8.5" r="1.4"/>',
  flow:'<circle cx="4" cy="12" r="2.3"/><circle cx="18" cy="5" r="2.3"/><circle cx="18" cy="19" r="2.3"/><path d="M6.1 11.1 15.9 6"/><path d="M6.1 12.9 15.9 18"/>',
  calendar:'<rect x="3" y="4.5" width="18" height="17" rx="2"/><line x1="16" y1="2.5" x2="16" y2="6.5"/><line x1="8" y1="2.5" x2="8" y2="6.5"/><line x1="3" y1="10" x2="21" y2="10"/>',
  users:'<path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M23 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/>',
  mic:'<rect x="9" y="2" width="6" height="12" rx="3"/><path d="M5 11a7 7 0 0 0 14 0"/><line x1="12" y1="18" x2="12" y2="22"/>',
  stetho:'<path d="M4.8 2.3A.3.3 0 1 0 5 2H4a2 2 0 0 0-2 2v5a6 6 0 0 0 6 6 6 6 0 0 0 6-6V4a2 2 0 0 0-2-2h-1a.2.2 0 1 0 .3.3"/><path d="M8 15v1a6 6 0 0 0 6 6 6 6 0 0 0 6-6v-4"/><circle cx="20" cy="10" r="2"/>'
};

const TELAS=[
  {arq:'01-list.jpg',    ico:'list',    aba:'List',        leg:'Every note in one column, newest first.',                      alt:'VOX in list view: notes stacked in one column, dark theme'},
  {arq:'02-masonry.jpg', ico:'mosaic',  aba:'Mosaic',      leg:'Notes side by side, each one as tall as it needs to be.',      alt:'VOX in mosaic view: colour-coded notes laid out in columns'},
  {arq:'03-orbit.jpg',   ico:'orbit',   aba:'Orbit',       leg:'Folders as planets. Tap one to go inside it.',                 alt:'VOX orbit view: folders drawn as glowing circles around a centre'},
  {arq:'04-flow.jpg',    ico:'flow',    aba:'Flowchart',   leg:'The whole shape of your folders, in one map.',                 alt:'VOX flowchart view: folders and subfolders drawn as a branching tree'},
  {arq:'05-calendar.jpg',ico:'calendar',aba:'Calendar',    leg:'Your notes sitting on the day they happened.',                 alt:'VOX calendar view: a month grid with notes placed on their days'},
  {arq:'06-meeting.jpg', ico:'users',   aba:'Meeting',     leg:'A team meeting, turn by turn — and how long each person spoke.',alt:'VOX diarised card of a team meeting, with one bubble per speaker'},
  {arq:'07-interview.jpg',ico:'mic',    aba:'Interview',   leg:'A job interview, split by voice: question here, answer there.', alt:'VOX diarised card of a job interview, questions and answers separated'},
  {arq:'08-consult.jpg', ico:'stetho',  aba:'Consultation',leg:'A medical visit written down, speaker by speaker.',            alt:'VOX diarised card of a medical consultation, doctor and patient separated'}
];

const shots=TELAS.map(function(v,i){
  return '                        <img class="vox-shot'+(i===0?' is-active':'')+'" id="voxShot'+i+'"\n'+
         '                             src="shots/'+v.arq+'" width="1440" height="900"\n'+
         '                             '+(i===0?'fetchpriority="high"':'loading="lazy" decoding="async"')+'\n'+
         '                             alt="'+v.alt+'">';
}).join('\n');

const abas=TELAS.map(function(v,i){
  return '                    <button type="button" class="vox-shot-tab" role="tab" style="--vox-tab-i:'+i+'"\n'+
         '                            id="voxShotTab'+i+'" aria-controls="voxShot'+i+'" aria-selected="'+(i===0?'true':'false')+'" tabindex="'+(i===0?'0':'-1')+'">\n'+
         '                        <span class="vox-tab-in">\n'+
         '                            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+ICONES[v.ico]+'</svg>\n'+
         '                            <span>'+v.aba+'</span>\n'+
         '                        </span>\n'+
         '                    </button>';
}).join('\n');

const MARKUP=`<div class="vox-glow"></div>

            <div class="vox-vitrine" id="voxVitrine">

                <div class="vox-frame-wrap">

                    <div class="vox-floating vox-float-1">
                        <span class="vox-wave">
                            <i></i><i></i><i></i><i></i><i></i>
                        </span>
                        Áudio → <span>Texto</span>
                    </div>

                    <div class="vox-browser">

                        <div class="vox-browser-top">
                            <span class="vox-browser-dot"></span>
                            <span class="vox-browser-dot"></span>
                            <span class="vox-browser-dot"></span>
                            <span class="vox-browser-title">
                                VOX · My Transcriber
                            </span>
                        </div>

                        <!-- Capturas REAIS do app rodando (modo escuro, inglês).
                             Geradas por scratchpad/landing/_capturar_vitrine.js. -->
                        <div class="vox-stage" id="voxStage">
${shots}
                        </div>

                    </div>

                    <div class="vox-floating vox-float-2">
                        ✓ <span>Transcrição pronta</span>
                    </div>

                </div>

                <div class="vox-shot-tabs" id="voxShotTabs" role="tablist" aria-label="Ways to see your notes">
                    <span class="vox-shot-pill" id="voxShotPill" aria-hidden="true"></span>
${abas}
                </div>

                <p class="vox-shot-caption" id="voxShotCaption">${TELAS[0].leg}</p>

            </div>`;

s=s.slice(0,iA)+MARKUP+s.slice(iB);

/* ─── 3. o script da vitrine, logo antes de </section> do hero ───────────── */
const FIMSEC='</section>';
const iSec=s.indexOf(FIMSEC,s.indexOf('vox-vitrine'));

const LEGENDAS=JSON.stringify(TELAS.map(function(v){return v.leg}));

const JS=`

<script>
(function () {
    var wrap = document.getElementById("voxVitrine");
    if (!wrap) return;
    var stage = document.getElementById("voxStage");
    var tabs = [].slice.call(document.querySelectorAll("#voxShotTabs .vox-shot-tab"));
    var shots = [].slice.call(stage.querySelectorAll(".vox-shot"));
    var pill = document.getElementById("voxShotPill");
    var caption = document.getElementById("voxShotCaption");
    var legendas = ${LEGENDAS};
    var atual = 0;

    /* Cada captura fica parada do LADO a que pertence: as anteriores deslocadas
       para a esquerda, as seguintes para a direita. Assim a que entra sempre
       chega pelo lado certo, sem ninguem precisar calcular direcao. */
    function arrumar() {
        for (var i = 0; i < shots.length; i++) {
            if (i === atual) continue;
            shots[i].style.transform =
                "translateX(" + (i < atual ? "-14px" : "14px") + ") scale(.985)";
        }
    }

    /* A pilula e sempre o MESMO no do DOM: ela escorrega ate a aba escolhida.
       A largura vem medida do proprio botao (muda com o layout), so o
       translateX e animado - largura animada mandaria o navegador recalcular
       tudo a cada quadro. */
    function porPilula(animar) {
        var btn = tabs[atual];
        if (!pill || !btn) return;
        if (!animar) pill.style.transition = "none";
        pill.style.width = btn.offsetWidth + "px";
        pill.style.transform = "translateX(" + btn.offsetLeft + "px)";
        if (!animar) {
            pill.offsetWidth;
            pill.style.transition = "";
        }
    }

    function ir(n, focar) {
        if (n < 0) n = shots.length - 1;
        if (n >= shots.length) n = 0;
        if (n === atual) return;
        shots[atual].classList.remove("is-active");
        tabs[atual].setAttribute("aria-selected", "false");
        tabs[atual].tabIndex = -1;
        atual = n;
        arrumar();
        shots[atual].classList.add("is-active");
        tabs[atual].setAttribute("aria-selected", "true");
        tabs[atual].tabIndex = 0;
        if (focar) tabs[atual].focus();
        porPilula(true);
        if (caption) {
            caption.classList.add("is-swapping");
            window.setTimeout(function () {
                caption.textContent = legendas[atual];
                caption.classList.remove("is-swapping");
            }, 170);
        }
        if (tabs[atual].scrollIntoView) {
            try { tabs[atual].scrollIntoView({ block: "nearest", inline: "nearest", behavior: "smooth" }); } catch (e) {}
        }
    }

    for (var i = 0; i < tabs.length; i++) {
        (function (n) {
            tabs[n].addEventListener("click", function () { ir(n, false); });
        })(i);
    }

    document.getElementById("voxShotTabs").addEventListener("keydown", function (e) {
        if (e.key === "ArrowRight") { e.preventDefault(); ir(atual + 1, true); }
        else if (e.key === "ArrowLeft") { e.preventDefault(); ir(atual - 1, true); }
        else if (e.key === "Home") { e.preventDefault(); ir(0, true); }
        else if (e.key === "End") { e.preventDefault(); ir(tabs.length - 1, true); }
    });

    /* Arrastar de lado no palco: no celular, uma galeria que nao responde ao
       dedo parece quebrada. So horizontal, e so passando de 40px - abaixo
       disso e rolagem da pagina, nao gesto. */
    var x0 = null, y0 = null;
    stage.addEventListener("pointerdown", function (e) { x0 = e.clientX; y0 = e.clientY; });
    stage.addEventListener("pointerup", function (e) {
        if (x0 === null) return;
        var dx = e.clientX - x0, dy = e.clientY - y0;
        x0 = null;
        if (Math.abs(dx) > 40 && Math.abs(dx) > Math.abs(dy) * 1.5) ir(atual + (dx < 0 ? 1 : -1), false);
    });
    stage.addEventListener("pointercancel", function () { x0 = null; });

    window.addEventListener("resize", function () { porPilula(false); });

    arrumar();
    porPilula(false);

    /* Entrada: uma vez so, quando a vitrine aparece na tela. */
    function entrar() {
        wrap.classList.add("is-in");
        window.setTimeout(function () { porPilula(false); }, 620);
    }
    if ("IntersectionObserver" in window) {
        var obs = new IntersectionObserver(function (ents) {
            if (ents[0].isIntersecting) { entrar(); obs.disconnect(); }
        }, { threshold: .2 });
        obs.observe(wrap);
    } else {
        entrar();
    }
})();
<\/script>

`;

s=s.slice(0,iSec)+JS+s.slice(iSec);

if(CRLF)s=s.split(LF).join(CR+LF);
fs.writeFileSync(ARQ,s,'utf8');
console.log('vitrine aplicada · arquivo com',s.length,'bytes');
