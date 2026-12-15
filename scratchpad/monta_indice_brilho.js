// Monta o índice das 3 propostas com as miniaturas EMBUTIDAS como data URI
// (caminho relativo já quebrou antes neste projeto). Também compõe a tira de
// comparação "as três no mesmo instante" num canvas.
const fs=require('fs'),path=require('path'),pw=require('playwright-core');
const CH=path.join(process.env.USERPROFILE,'AppData/Local/ms-playwright/chromium-1232/chrome-win64/chrome.exe');
const SH=path.join(__dirname,'brilho-shots');
function b64(f){return 'data:image/png;base64,'+fs.readFileSync(path.join(SH,f)).toString('base64')}

(async()=>{
  const b=await pw.chromium.launch({executablePath:CH});
  const page=await (await b.newContext()).newPage();
  await page.setContent('<html><body></body></html>');

  // 1. miniaturas dos cartões: reduz pra 720px de largura e vira JPEG leve
  async function mini(arq,larg){
    return await page.evaluate(async([url,W])=>{
      const im=new Image();im.src=url;await im.decode();
      const c=document.createElement('canvas');
      c.width=W;c.height=Math.round(im.height*W/im.width);
      const g=c.getContext('2d');g.imageSmoothingQuality='high';
      g.drawImage(im,0,0,c.width,c.height);
      return c.toDataURL('image/jpeg',0.88);
    },[b64(arq),larg]);
  }
  // 2. tira comparativa: os três zooms empilhados, com rótulo
  async function tira(arqs,rotulos,W){
    return await page.evaluate(async([urls,rots,W])=>{
      const ims=[];
      for(const u of urls){const im=new Image();im.src=u;await im.decode();ims.push(im)}
      const hCada=Math.round(ims[0].height*W/ims[0].width);
      const rot=30,gap=8;
      const c=document.createElement('canvas');
      c.width=W;c.height=(hCada+rot)*ims.length+gap*(ims.length-1);
      const g=c.getContext('2d');
      g.fillStyle='#0d0d10';g.fillRect(0,0,c.width,c.height);
      let y=0;
      ims.forEach((im,k)=>{
        g.fillStyle='#8fe8d9';
        g.font='700 15px -apple-system,Segoe UI,sans-serif';
        g.fillText(rots[k],4,y+20);
        g.drawImage(im,0,y+rot,W,hCada);
        y+=hCada+rot+gap;
      });
      return c.toDataURL('image/jpeg',0.9);
    },[arqs.map(b64),rotulos,W]);
  }

  const cart=[
    await mini('p1_chromium_escuro_t6.png',760),
    await mini('p2_chromium_escuro_t6.png',760),
    await mini('p3_chromium_escuro_t14.png',760)
  ];
  const tiraEsc=await tira(['zoom_p1_escuro.png','zoom_p2_escuro.png','zoom_p3_escuro.png'],
    ['1 · reflexo de vidro','2 · a onda','3 · a faísca'],900);
  const tiraCla=await tira(['zoom_p1_claro.png','zoom_p2_claro.png','zoom_p3_claro.png'],
    ['1 · reflexo de vidro','2 · a onda','3 · a faísca'],900);
  const hoje=await mini('p1_chromium_claro_t6.png',760);
  await b.close();

  const html=`<!doctype html>
<html lang="pt-BR"><head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>Vox — 3 jeitos de fazer o brilho da bolinha aparecer</title>
<style>
*{box-sizing:border-box}
html,body{margin:0}
body{
  font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Inter,system-ui,sans-serif;
  background:#eceef4;color:#191b21;-webkit-font-smoothing:antialiased;line-height:1.6;
}
body[data-tema=escuro]{background:#0d0d10;color:#f0f0f4}
.topo{
  position:sticky;top:0;z-index:10;display:flex;align-items:center;gap:14px;flex-wrap:wrap;
  padding:11px 22px;background:rgba(255,255,255,.9);backdrop-filter:blur(12px);
  border-bottom:1px solid rgba(24,28,48,.09);
}
body[data-tema=escuro] .topo{background:rgba(20,20,23,.92);border-bottom-color:rgba(255,255,255,.09)}
.topo h1{font-size:14px;font-weight:750;margin:0;letter-spacing:-.012em}
.topo h1 b{color:#0a7d72}
body[data-tema=escuro] .topo h1 b{color:#4fd6c1}
.topo .sep{flex:1}
.grupo{display:flex;background:rgba(24,28,48,.06);border-radius:9px;padding:2px;gap:2px}
body[data-tema=escuro] .grupo{background:rgba(255,255,255,.07)}
.grupo button{
  appearance:none;border:0;background:none;font:inherit;font-size:11.5px;font-weight:650;
  color:inherit;opacity:.55;padding:5px 12px;border-radius:7px;cursor:pointer;
  transition:opacity 160ms cubic-bezier(.22,1,.36,1),transform 110ms cubic-bezier(.22,1,.36,1);
}
.grupo button:active{transform:scale(.96)}
.grupo button[aria-pressed=true]{opacity:1;background:#fff;box-shadow:0 1px 2px rgba(0,0,0,.12)}
body[data-tema=escuro] .grupo button[aria-pressed=true]{background:#33333a}

main{max-width:1080px;margin:0 auto;padding:30px 22px 70px}
h2{font-size:20px;font-weight:750;letter-spacing:-.02em;margin:44px 0 12px}
h2:first-child{margin-top:0}
p{margin:0 0 14px;font-size:14.5px;max-width:74ch}
.leve{color:#6b7080}
body[data-tema=escuro] .leve{color:#8d92a2}
.destaque{
  border-left:3px solid #b0472f;padding:2px 0 2px 16px;margin:18px 0;font-size:14.5px;
  color:#7c2f1e;background:linear-gradient(90deg,rgba(176,71,47,.07),transparent);
}
body[data-tema=escuro] .destaque{border-left-color:#ff9c85;color:#ffb5a1;
  background:linear-gradient(90deg,rgba(255,156,133,.09),transparent)}
figure{margin:20px 0}
figure img{width:100%;border-radius:14px;display:block;
  box-shadow:0 4px 14px rgba(24,28,48,.14),0 22px 54px -22px rgba(24,28,48,.4);
  border:1px solid rgba(24,28,48,.1)}
body[data-tema=escuro] figure img{border-color:rgba(255,255,255,.1);
  box-shadow:0 4px 14px rgba(0,0,0,.6),0 24px 60px -22px rgba(0,0,0,.9)}
figcaption{font-size:12.5px;color:#6b7080;margin-top:9px;max-width:74ch}
body[data-tema=escuro] figcaption{color:#8d92a2}

.cartoes{display:grid;grid-template-columns:repeat(auto-fill,minmax(300px,1fr));gap:16px;margin-top:18px}
.cartao{
  display:flex;flex-direction:column;text-decoration:none;color:inherit;overflow:hidden;
  background:#fff;border:1px solid rgba(24,28,48,.1);border-radius:16px;
  box-shadow:0 2px 6px rgba(24,28,48,.06),0 14px 34px -18px rgba(24,28,48,.3);
  transition:transform 260ms cubic-bezier(.22,1,.36,1),box-shadow 260ms cubic-bezier(.22,1,.36,1);
}
body[data-tema=escuro] .cartao{background:#17171b;border-color:rgba(255,255,255,.1);
  box-shadow:0 2px 6px rgba(0,0,0,.5),0 16px 40px -20px rgba(0,0,0,.9)}
.cartao:hover{transform:translateY(-4px);
  box-shadow:0 6px 14px rgba(24,28,48,.09),0 26px 54px -20px rgba(24,28,48,.42)}
body[data-tema=escuro] .cartao:hover{box-shadow:0 6px 14px rgba(0,0,0,.6),0 28px 60px -20px rgba(0,0,0,1)}
.cartao:active{transform:translateY(-1px) scale(.988);transition-duration:120ms}
.cartao img{width:100%;aspect-ratio:16/9;object-fit:cover;object-position:center right;display:block;
  border-bottom:1px solid rgba(24,28,48,.08)}
body[data-tema=escuro] .cartao img{border-bottom-color:rgba(255,255,255,.08)}
.cartao .txt{padding:14px 16px 17px}
.cartao .num{font-size:10.5px;font-weight:800;letter-spacing:.1em;color:#0a7d72}
body[data-tema=escuro] .cartao .num{color:#4fd6c1}
.cartao h3{margin:3px 0 6px;font-size:16px;font-weight:750;letter-spacing:-.015em}
.cartao p{margin:0;font-size:13px;color:#5b606e}
body[data-tema=escuro] .cartao p{color:#9a9fae}

/* Medido em 360px: a tabela de 6 colunas empurrava o documento pra 518px e
   criava barra lateral na página inteira. Ela rola sozinha agora. */
.tabela{overflow-x:auto;margin-top:14px;max-width:100%}
table{border-collapse:collapse;width:100%;min-width:720px;font-size:13.5px}
th,td{text-align:left;padding:10px 12px;border-bottom:1px solid rgba(24,28,48,.09);vertical-align:top}
body[data-tema=escuro] th,body[data-tema=escuro] td{border-bottom-color:rgba(255,255,255,.09)}
th{font-size:11px;font-weight:800;letter-spacing:.06em;text-transform:uppercase;color:#6b7080}
body[data-tema=escuro] th{color:#8d92a2}
td.sim{color:#0a7d72;font-weight:700}
body[data-tema=escuro] td.sim{color:#4fd6c1}
td.nao{color:#b0472f;font-weight:700}
body[data-tema=escuro] td.nao{color:#ff9c85}
.rec{
  margin-top:22px;padding:18px 20px;border-radius:16px;
  background:linear-gradient(150deg,rgba(10,125,114,.1),rgba(10,125,114,.03));
  border:1px solid rgba(10,125,114,.24);
}
body[data-tema=escuro] .rec{background:linear-gradient(150deg,rgba(79,214,193,.1),rgba(79,214,193,.03));
  border-color:rgba(79,214,193,.24)}
.rec h3{margin:0 0 8px;font-size:15px;font-weight:750}
.rec p:last-child{margin-bottom:0}
code{font-family:ui-monospace,SFMono-Regular,Menlo,monospace;font-size:12.5px;
  background:rgba(24,28,48,.07);padding:1px 5px;border-radius:5px}
body[data-tema=escuro] code{background:rgba(255,255,255,.09)}
ul{max-width:74ch;font-size:14.5px}
li{margin-bottom:6px}

/* ── TAMANHO DA LEITURA ──
   zoom amplia texto E miniatura juntos; o max-width encolhe na mesma
   proporção pra largura ocupada não mudar (senão ampliar cria barra
   lateral). */
main{zoom:var(--esc,1);max-width:calc(1080px / var(--esc,1))}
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
</style></head>
<body data-tema="claro">
<div class="topo">
  <h1>Vox · <b>o brilho da troca de cor da pasta</b> — 3 propostas</h1>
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
</div>

<main>

<h2>Primeiro: achei o bug</h2>
<p>Antes de propor qualquer coisa fui medir o efeito que já existe. O app tem, sim, um
elemento chamado <b>“pluma”</b> — a faixa de brilho que deveria arrastar ao lado da tinta.
Ela é criada, ela anima, e ela <b>não pinta nada</b>.</p>
<div class="destaque">
Congelei a varredura no meio do caminho e fotografei o mesmo quadro duas vezes: com a pluma e
com a pluma escondida. Resultado: <b>0 pixels diferentes de 9.648</b>, tanto no tema claro
quanto no escuro, com <b>0 de diferença máxima</b> em qualquer canal de cor.<br>
A causa: a pluma é pintada com <code>_folderCorpo(i)</code> — <i>exatamente</i> a mesma cor que
o degradê da varredura já pôs naquele ponto. No claro isso dá
<code>rgb(138,212,162)</code> sobre <code>rgb(138,212,162)</code>. Ela é invisível por
construção, não por sutileza.
</div>
<figure>
  <img src="${hoje}" alt="Como é hoje, no tema claro: a varredura corre a linha e nenhum brilho aparece">
  <figcaption>Como é hoje, congelado no meio da varredura (tema claro). A tinta nova entrou pela esquerda, a cor de antes ainda está à direita — e no encontro das duas <b>não há brilho nenhum</b>. Era exatamente ali que a pluma deveria estar.</figcaption>
</figure>
<p class="leve">Ou seja: quando você diz “faltou um brilho com reflexo, um movimento da esquerda
pra direita”, você está certo. Esse brilho existe no código e nunca chegou à tela. As três
propostas abaixo partem daí.</p>

<h2>O palco é pequeno — e isso manda no desenho</h2>
<p>Medido no app com <code>getBoundingClientRect()</code>: a linha da pasta ativa tem
<b>268 × 36 px</b>, e a bolinha fica a 32 px da borda esquerda. A diagonal dessa faixa é de
<b>7,7°</b> — praticamente uma régua. Duas consequências práticas:</p>
<ul>
<li>Um brilho “inclinado” não pode vir do ângulo do degradê (a 7,7° ele vira uma faixa
reta). Tem que vir de <code>skew</code> — a proposta 1 usa −22°, que sobre 36 px de altura
desloca 14,5 px e aí sim se lê como diagonal.</li>
<li>Uma onda redonda saindo da bolinha vira uma parede reta em uns 40 px. Por isso a
proposta 2 usa <b>elipse achatada</b>, não círculo.</li>
</ul>

<h2>As três</h2>
<div class="cartoes">
  <a class="cartao" href="proposta_brilho_1_vidro.html">
    <img src="${cart[0]}" alt="Proposta 1 congelada no pico: faixa de luz diagonal cruzando a linha da pasta">
    <div class="txt">
      <div class="num">PROPOSTA 1</div>
      <h3>O reflexo de vidro</h3>
      <p>A tinta continua correndo como hoje. Por cima dela passa uma faixa de luz inclinada,
      com núcleo branco e degrau escuro — travada 14 px na frente da tinta, feito borda molhada.</p>
    </div>
  </a>
  <a class="cartao" href="proposta_brilho_2_onda.html">
    <img src="${cart[1]}" alt="Proposta 2 congelada no pico: frente de luz curva empurrando a cor nova">
    <div class="txt">
      <div class="num">PROPOSTA 2</div>
      <h3>A onda que sai da bolinha</h3>
      <p>O anel da bolinha e a varredura viram <b>um objeto só</b>: o anel é a beirada da cor
      nova. Uma variável de raio manda nos dois — não tem como sair de sincronia.</p>
    </div>
  </a>
  <a class="cartao" href="proposta_brilho_3_faisca.html">
    <img src="${cart[2]}" alt="Proposta 3 congelada no pico: clarão macio nascendo embaixo do dedo">
    <div class="txt">
      <div class="num">PROPOSTA 3</div>
      <h3>A faísca</h3>
      <p>Inverte a lógica: a cor chega de uma vez (110 ms) e quem atravessa a linha é só a luz —
      um clarão macio que nasce embaixo do dedo e sai pela direita.</p>
    </div>
  </a>
</div>
<p class="leve" style="margin-top:14px">Cada página tem <b>como é hoje</b> do lado esquerdo e a
proposta do lado direito, trocando de cor no mesmo clique. Tem botão de <b>câmera lenta 5×</b>
e de <b>congelar no pico</b>, os dois temas e o A A A pra aumentar só o texto.</p>

<h2>As três no mesmo instante, bem de perto</h2>
<figure>
  <img src="${tiraEsc}" alt="Comparação das três propostas no tema escuro, ampliadas">
  <figcaption>Tema escuro, ampliação de 4×, cada uma congelada no seu ponto de maior brilho.
  Em todas a cor de antes (vermelho/rosa) ainda está à direita e a cor nova (verde) já entrou
  à esquerda. Repare em como a <b>2</b> tem uma frente curva e a <b>1</b> tem uma aresta reta
  inclinada — são leituras diferentes do mesmo gesto.</figcaption>
</figure>
<figure>
  <img src="${tiraCla}" alt="Comparação das três propostas no tema claro, ampliadas">
  <figcaption>O mesmo no tema claro. É aqui que se vê o problema da <b>3</b>: sobre pastel claro
  o clarão macio quase não tem onde brilhar.</figcaption>
</figure>

<h2>O que eu medi</h2>
<p>Não é opinião. Fotografei uma linha de pixels no meio da faixa da pasta e calculei a
<b>maior diferença de luminância dentro de uma janela de 40 px</b> — que é, na prática, “quanto
o brilho se destaca do fundo em que ele está”. Quanto maior, mais o olho pega. A linha parada,
sem efeito nenhum, é a base.</p>
<div class="tabela"><table>
<tr><th>&nbsp;</th><th>tema claro</th><th>tema escuro</th><th>duração</th><th>pior quadro<br><span style="font-weight:600;text-transform:none;letter-spacing:0">mediana de 12 rodadas</span></th><th>maior pico<br><span style="font-weight:600;text-transform:none;letter-spacing:0">em 12 rodadas</span></th><th>nós criados</th></tr>
<tr><td><b>linha parada</b> (base)</td><td>13</td><td>5</td><td>—</td><td>—</td><td>—</td><td>—</td></tr>
<tr><td><b>como é hoje</b></td><td class="nao">a pluma some (0 px de diferença)</td><td class="nao">a pluma some (0 px)</td><td>300 ms</td><td>—</td><td>—</td><td>2</td></tr>
<tr><td><b>1 · reflexo de vidro</b></td><td class="sim">88</td><td class="sim">164</td><td>320 ms</td><td>14,5 ms</td><td class="nao">40,1 ms</td><td>3</td></tr>
<tr><td><b>2 · a onda</b></td><td class="sim">87</td><td class="sim">139</td><td>330 ms</td><td>14,4 ms</td><td class="sim">14,5 ms</td><td>2</td></tr>
<tr><td><b>3 · a faísca</b></td><td>52</td><td>55</td><td>360 ms</td><td>14,4 ms</td><td class="sim">14,5 ms</td><td>2</td></tr>
</table></div>
<p class="leve" style="margin-top:10px">Rodei as três nas <b>8 cores</b> da paleta de pastas: a
1 fica entre 88 e 94 no claro, a 2 entre 87 e 93, a 3 entre 51 e 53. Nenhuma das três tem uma cor
em que desmorona. Testei tudo em <b>Chromium e WebKit</b> (o motor do Safari e do iPhone) — mesmos
números, nenhum erro de console nos dois.</p>

<div class="destaque">
<b>Duas medições me pegaram no contrapé — e valem mais que o resto:</b><br>
<b>1.</b> Eu ia escrever que a proposta 2 é “a mais cara”, porque ela repinta a faixa a cada
quadro em vez de rodar direto na placa de vídeo. Medi <b>uma</b> vez e o número deu a favor
dela. Desconfiei, medi <b>12</b> vezes cada, e a verdade é mais chata: <b>as três empatam</b>
(quadro típico de 13,4&nbsp;ms nas três; pior quadro de 14,4 a 14,5). Numa faixa de 268×36&nbsp;px
nenhuma delas custa nada. Desempenho <i>não é</i> critério de escolha aqui.<br>
<b>2.</b> A única diferença que sobrou: a proposta 1 às vezes dá um pico de 40&nbsp;ms no
primeiro quadro (ela cria 3 nós, com inclinação e mistura de camadas), o que as outras duas
nunca fizeram em 12 rodadas. É um tranco de um quadro só, no começo — dificilmente visível,
mas é real.
</div>

<h2>O que eu não gostei em cada uma</h2>
<ul>
<li><b>1 · reflexo de vidro</b> — é a mais conservadora: por baixo continua sendo a mesma
varredura de hoje, só que agora com a luz que ela sempre deveria ter tido. Quem quer uma
mudança <i>grande</i> pode achar pouco. E o pico de brilho acontece cedo: por causa da curva
de saída forte, a luz já andou 90% do caminho na metade do tempo.</li>
<li><b>2 · a onda</b> — a frente só é curva de verdade nos primeiros 60 px; no final da linha
ela é quase uma parede reta (limite do palco de 36 px de altura, não do desenho). E o anel
antigo da bolinha <i>desaparece</i> — se você gosta dele como está, isso é uma perda, não um
ganho.</li>
<li><b>3 · a faísca</b> — <b>é a mais fraca das três, e por diferença grande</b> (52 contra 88
no tema claro). Brilho macio tem menos contraste que aresta de luz, e não tem conserto sem virar
outra coisa. Também perde a leitura de <i>direção</i>: como a cor troca de uma vez, some a
informação “a cor saiu daqui”. Em compensação é a que responde mais rápido ao dedo.</li>
</ul>

<div class="rec">
  <h3>Minha recomendação: a 2, com o brilho da 1 dentro dela</h3>
  <p>A <b>2</b> é a única que resolve um problema real de desenho e não só de aparência: hoje o
  anel da bolinha e a varredura da linha são dois efeitos que acontecem juntos e não se conhecem.
  Ela junta os dois num objeto só, <b>tira</b> um elemento da tela em vez de somar, e não custa
  mais caro que as outras duas — medi 12 vezes pra ter certeza de que isso não era
  argumento contra ela.</p>
  <p>Se você quiser o mínimo de risco, a <b>1</b> entrega quase o mesmo brilho (88 contra 87 no
  claro) mexendo muito menos: é literalmente consertar a pluma que já existe, deixar ela branca
  em vez de invisível, e inclinar. Dá pra fazer as duas em sequência — a 1 agora, a 2 depois.</p>
  <p>A <b>3</b> eu não recomendaria como está. Ela vale como ideia se um dia a queixa for
  “demora pra responder” em vez de “não vejo o brilho”.</p>
</div>

<h2>Onde estão os arquivos</h2>
<ul>
<li><code>scratchpad/proposta_brilho_1_vidro.html</code></li>
<li><code>scratchpad/proposta_brilho_2_onda.html</code></li>
<li><code>scratchpad/proposta_brilho_3_faisca.html</code></li>
<li><code>scratchpad/PROPOSTAS_BRILHO_PASTA.html</code> — esta página</li>
</ul>
<p class="leve">Nada foi tocado no <code>index.html</code>: isto é fase de proposta.</p>

</main>
<script>
(function(){
  function grupo(ids,fn){ids.forEach(function(id){document.getElementById(id).onclick=function(){
    ids.forEach(function(o){document.getElementById(o).setAttribute('aria-pressed',String(o===id))});fn(id)}})}
  grupo(['bClaro','bEscuro'],function(id){document.body.dataset.tema=id==='bEscuro'?'escuro':'claro';
    try{localStorage.setItem('vox_props_tema',document.body.dataset.tema)}catch(e){}});
  try{if(localStorage.getItem('vox_props_tema')==='escuro'){document.body.dataset.tema='escuro';
    document.getElementById('bEscuro').setAttribute('aria-pressed','true');
    document.getElementById('bClaro').setAttribute('aria-pressed','false')}}catch(e){}
  var bTam=[].slice.call(document.querySelectorAll('.tam button'));
  function setEsc(v,botao){
    document.documentElement.style.setProperty('--esc',parseFloat(v)||1);
    bTam.forEach(function(b){b.setAttribute('aria-pressed',String(b===botao))});
    try{localStorage.setItem('vox_props_esc',String(v))}catch(e){}
  }
  bTam.forEach(function(b){b.onclick=function(){setEsc(b.dataset.esc,b)}});
  try{var s=localStorage.getItem('vox_props_esc');
    if(s&&s!=='1'){var alvo=bTam.filter(function(b){return b.dataset.esc===s})[0];if(alvo)setEsc(s,alvo)}}catch(e){}
})();
</script>
</body></html>`;
  fs.writeFileSync(path.join(__dirname,'PROPOSTAS_BRILHO_PASTA.html'),html);
  console.log('PROPOSTAS_BRILHO_PASTA.html:',(html.length/1024).toFixed(0)+' KB');
})().catch(e=>{console.error('FALHOU:',e);process.exit(1)});
