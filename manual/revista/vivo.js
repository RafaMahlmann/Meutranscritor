// Camada viva da revista-manual. Fora do app, funciona sozinha; dentro, o app põe a IA da pessoa em window.RV_IA = async ({system,prompt}) => texto.
(function(){
'use strict';
const PGS={pt:[["capa", "Capa", "", "por-dark-m-v"], ["primeira", "Aperte o vermelho", "Primeira nota, p. 3", "pop-light-m"], ["passos", "Quatro toques e pronto", "Passo a passo, p. 4", "gravando"], ["mundos", "Cada vida, um planeta", "Mundos, p. 5", "p-i0"], ["retratos", "O céu abre com um toque", "Criar um mundo, p. 6", "p-g2"], ["pastas", "Cada coisa no seu lugar", "Pastas, p. 7", "aza"], ["vistas", "Lado A, Lado B", "Ver de outro jeito, p. 8", "c-ladob-m"], ["lente", "Do desabafo à clareza", "Uma lente, p. 9", "arroz-dark-m-v"], ["classificados", "Classificados", "Dezesseis lentes, p. 11", "zine-light-m"], ["conversar", "Pergunte à sua nota", "Conversar, p. 12", "c-recorte-m"], ["diario", "Vista o seu dia", "Diário, p. 13", "por-light-m-v"], ["temas", "O desfile", "Quinze temas, p. 14", "vidro-dark-m"], ["trocar", "Trocar de roupa", "Mudar o tema, p. 15", "street-light-m"], ["espelho", "A mesma estampa, outro pano", "Dois aparelhos, p. 16", "carimbo"], ["painel", "Antes de a pessoa chegar", "Para quem atende, p. 17", "c-batik-m"], ["copia", "Antes de apagar a luz", "Cópia de segurança, p. 18", "agenda-light-m"], ["gratis", "Quanto cabe no grátis", "Grátis e Pro, p. 19", "fachada"]],
en:[["capa", "Cover", "", "por-dark-m-v"], ["primeira", "Press the red one", "First note, p. 3", "pop-light-m"], ["passos", "Four taps and done", "Step by step, p. 4", "gravando"], ["mundos", "Every life, a planet", "Worlds, p. 5", "p-i0"], ["retratos", "One tap opens the sky", "Create a world, p. 6", "p-g2"], ["pastas", "Everything in its place", "Folders, p. 7", "aza"], ["vistas", "Side A, Side B", "Other views, p. 8", "c-ladob-m"], ["lente", "From vent to clarity", "A lens, p. 9", "arroz-dark-m-v"], ["classificados", "Classifieds", "Sixteen lenses, p. 11", "zine-light-m"], ["conversar", "Ask your note", "Chat, p. 12", "c-recorte-m"], ["diario", "Dress your day", "Journal, p. 13", "por-light-m-v"], ["temas", "The parade", "Fifteen themes, p. 14", "vidro-dark-m"], ["trocar", "A change of clothes", "Change the theme, p. 15", "street-light-m"], ["espelho", "Same print, another cloth", "Two devices, p. 16", "carimbo"], ["painel", "Before they arrive", "For those who see clients, p. 17", "c-batik-m"], ["copia", "Before lights out", "Backup, p. 18", "agenda-light-m"], ["gratis", "How much fits in Free", "Free and Pro, p. 19", "fachada"]]};let PG=PGS.pt;
const SUGS={pt:['Como faço uma cópia de segurança?','Dá para usar no celular e no computador?','Como gravo uma reunião?','O que o grátis tem?'],en:['How do I make a backup?','Can I use it on my phone and my computer?','How do I record a meeting?','What does the free plan include?']};let SUG=SUGS.pt;
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const norm=s=>String(s).normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();
const PARA=new Set('a o e as os um uma de do da dos das em no na nos nas para pra por com que como qual quais meu minha eu voce vc se ou ao me isso esse essa este esta tem ter dar da ser sao faco faz fazer posso quero onde quando vox app uso usar usei usou outros outro outra outras amanha hoje quais sobre mais muito the an of to in on at for with how what which where when my your is are do does can it this that and or if use used using have has get want from about i we be by back me so'.split(' '));
const SIN={backup:'copia copy',salvar:'copia',perder:'copia',perdi:'copia',sincronizar:'espelho',sincroniza:'espelho',celular:'espelho aparelho',computador:'espelho aparelho',tablet:'espelho aparelho',preco:'gratis pro',pagar:'pro gratis',custa:'pro gratis',plano:'pro',microfone:'gravar permitir',falar:'gravar',audio:'gravar',gravo:'gravar',cor:'tema',aparencia:'tema roupa',ata:'decisoes reuniao',ia:'lente',senha:'mundo trancado senha',compartilhar:'mandar transferir',enviar:'mandar transferir',estudar:'flashcards cornell',prova:'flashcards',ajuda:'dicas',copy:'backup',save:'backup',lost:'backup trash',sync:'mirror',phone:'mirror device',computer:'mirror device',tablet:'mirror device',price:'free pro',pay:'pro free',cost:'pro free',plan:'pro',microphone:'record allow',talk:'record',audio:'record gravar',voice:'record voices',look:'theme',minutes:'decisions meeting',ai:'lens',password:'lock password',share:'send transfer',study:'flashcards cornell',exam:'flashcards',test:'flashcards',help:'tips',patient:'consultation appointment',client:'appointment dashboard'};
const calmo=()=>matchMedia('(prefers-reduced-motion:reduce)').matches;
const toque=n=>{try{navigator.vibrate&&navigator.vibrate(n||8)}catch(e){}};
let BASE=[];const usa=()=>{const l=window.RV_LG==='en'?'en':'pt';PG=PGS[l];SUG=SUGS[l];BASE=(window.RV_BASE||[]).map(b=>({...b,nt:norm(b.t),nx:norm(b.x+' '+(b.s||[]).join(' ')+' '+(b.k||''))}))};usa();
// Os textos daqui nascem em português; em inglês (RV_LG='en'), a palavra vem desta lista.
const EN={"Índice": "Index", "Procurar ou perguntar": "Search or ask", "Pergunte aqui": "Ask here", "Baixar em PDF": "Download as PDF", "Fechar": "Close", "O que você quer fazer?": "What do you want to do?", "Perguntar": "Ask", "Levar em PDF": "Take it as a PDF", "Para o celular": "For your phone", "Letra grande, sem precisar de zoom.": "Large print, no zooming needed.", "Para imprimir": "For printing", "Uma página por folha A4.": "One page per sheet.", "Você está aqui": "You are here", "Abrir: ": "Open: ", "Experimente perguntar": "Try asking", "No manual": "In the manual", "Não achei essa palavra no manual. Toque na seta vermelha para perguntar do seu jeito, ou tente outra palavra.": "I couldn’t find that word in the manual. Tap the red arrow to ask in your own way, or try another word.", "Esta é a amostra, sem a sua chave de IA. Dentro do Vox, a resposta aparece aqui. Por enquanto, veja o que o manual diz sobre isso:": "This is the sample, without your AI key. Inside Vox, the answer shows up here. For now, see what the manual says about it:", "Pensando": "Thinking", "A IA não respondeu agora. ": "The AI didn’t answer this time. ", "O que o manual diz está logo abaixo.": "What the manual says is right below.", "Resposta do próprio Vox.": "Vox’s own answer.", "Resposta da sua IA, a partir do manual. Se for importante, confira na página.": "Your AI’s answer, based on the manual. If it matters, check the page.", "Resposta de IA de verdade, gravada para esta amostra. Dentro do Vox, ela é feita na hora.": "A real AI answer, recorded for this sample. Inside Vox, it’s made on the spot.", "Família": "Family", "Consultoria": "Consulting", "Estudos": "Studies", "Diário": "Journal", "Reuniões": "Meetings", "Projeto do livro": "Book project", "Lembrar de comprar pão, ligar para a Ana e aquela ideia do nome da loja: podia ser Sol de Bolso.": "Remember to buy bread, call Ana, and that idea for the shop name: it could be Pocket Sun.", "Virou nota.": "It’s a note now.", "Ver de dia": "See by day", "Ver de noite": "See at night", "Acender a luminária": "Turn on the lamp", "Apagar a luminária": "Turn off the lamp", "Voltar ao grátis": "Back to Free", "Ver no Pro": "See it in Pro"};const tx=s=>window.RV_LG==='en'&&EN[s]||s;

function termos(q){const s=new Set();norm(q).split(/[^a-z0-9]+/).forEach(w=>{if(w.length<2||PARA.has(w))return;s.add(w);(SIN[w]||'').split(' ').forEach(x=>x&&s.add(x))});return[...s]}
const raiz=w=>w.length>5?w.slice(0,-2):w.length>3?w.replace(/s$/,''):w;
function buscar(q,n){
  const ts=termos(q);if(!ts.length)return[];
  return BASE.map(b=>{let p=0,hits=0;for(const w of ts){const re=new RegExp('(^|[^a-z0-9])'+raiz(w));const a=re.test(b.nt),c=re.test(b.nx);if(a)p+=5;if(c)p+=1.5;if(a||c)hits++}return{b,p:p*(1+hits/ts.length)}}).filter(x=>x.p>0).sort((a,b)=>b.p-a.p).slice(0,n||8).map(x=>x.b);
}
function marca(s,ts){
  const pos=[];const n=norm(s);if(n.length!==s.length)return esc(s);
  ts.forEach(w=>{const re=new RegExp('(^|[^a-z0-9])('+raiz(w)+'[a-z0-9]*)','g');let m;while((m=re.exec(n)))pos.push([m.index+m[1].length,m.index+m[0].length])});
  pos.sort((a,b)=>a[0]-b[0]);let o='',i=0;for(const[a,b]of pos){if(a<i)continue;o+=esc(s.slice(i,a))+'<mark>'+esc(s.slice(a,b))+'</mark>';i=b}return o+esc(s.slice(i));
}
function trecho(b,ts){const f=[b.x,...(b.s||[])].join(' ').split(/(?<=[.!?])\s+/);return f.find(x=>ts.some(w=>norm(x).includes(raiz(w))))||f[0]}

// Assunto delicado (gravar escondido, dado de paciente): a resposta é fixa, escrita por gente, e nunca vai para a IA.
const FRACAS=/^(escondid|as escondidas|sem avisar|hidden|covert|secretly|in secret)$/;
const fixa=q=>{const n=norm(q);return BASE.find(b=>b.fixa&&b.fixa.some(p=>n.includes(p)&&(!FRACAS.test(p)||/grav|record|audio|escut|conversa|call|liga/.test(n))))};
window.rvFixa=fixa;
window.rvLigar=function(rv,op){
  op=op||{};usa();if(!rv||rv.dataset.vivo)return;rv.dataset.vivo='1';rv.classList.add('rv-vivo');
  const pre=op.prefixo||'',$=(s,r)=>(r||rv).querySelector(s),$$=(s,r)=>[...(r||rv).querySelectorAll(s)],pg=id=>rv.querySelector('#'+pre+id);
  const rola=op.rolador||window,src=n=>{const i=$('img[src*="/'+n+'.webp"]')||$('img');return n&&(window.RV_IMG&&RV_IMG[n])||(op.base||'')+'img/'+(window.RV_LG==='en'&&/^(zine-light-m|street-light-m)$/.test(n)?'en/':'')+n+'.webp'};
  const el=(h)=>{const t=document.createElement('template');t.innerHTML=h.trim();return t.content.firstChild};

  // ── Doca, fio de leitura e janelas ──
  const I={ind:'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 6h16M4 12h10M4 18h13"/></svg>',lupa:'<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="11" cy="11" r="6.5"/><path d="m16 16 4.5 4.5"/></svg>',baixa:'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 4v11m-5-4.5 5 5 5-5M5 20h14"/></svg>',vai:'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12h14m-6-6 6 6-6 6"/></svg>'};
  const fio=el('<div class="rv-fio" aria-hidden="true"></div>');
  const doca=el(`<div class="rv-doca" role="toolbar" aria-label="Manual"><button type="button" data-rv="ind" aria-label="${tx('Índice')}">${I.ind}<span>${tx('Índice')}</span></button><button type="button" class="rv-d-b" data-rv="busca">${I.lupa}<span class="rv-longo">${tx('Procurar ou perguntar')}</span><span class="rv-curto">${tx('Pergunte aqui')}</span></button><button type="button" data-rv="pdf" aria-label="${tx('Baixar em PDF')}">${I.baixa}</button></div>`);
  const jInd=el(`<dialog class="rv-jan" aria-label="${tx('Índice')}"><div class="rv-jan-c"><h2>${tx('Índice')}</h2><button type="button" class="rv-x" aria-label="${tx('Fechar')}">×</button></div><div class="rv-jan-m"><div class="rv-ind-g">${PG.map((p,i)=>`<a href="#${pre+p[0]}" style="--i:${i}"><span><img src="${src(p[3])}" alt=""></span><b>${p[1]}</b><small data-s="${p[2]}">${p[2]}</small></a>`).join('')}</div></div></dialog>`);
  const jBus=el(`<dialog class="rv-jan" aria-label="${tx('Procurar ou perguntar')}"><form class="rv-jan-c" style="padding-left:14px"><label class="rv-cx"><input type="text" enterkeyhint="search" autocomplete="off" placeholder="${tx('O que você quer fazer?')}" aria-label="${tx('Procurar ou perguntar')}"><button type="submit" aria-label="${tx('Perguntar')}">${I.vai}</button></label><button type="button" class="rv-x" aria-label="${tx('Fechar')}">×</button></form><div class="rv-jan-m"><div class="rv-r-ia" aria-live="polite"></div><div class="rv-r-l"></div></div></dialog>`);
  const sf=window.RV_LG==='en'?'-en':'',nm=sf?'The-Vox-Manual':'Manual-do-Vox';
  const pdf=op.pdf||{cel:'Manual-do-Vox-celular'+sf+'.pdf',a4:'Manual-do-Vox-A4'+sf+'.pdf'};
  const jPdf=el(`<dialog class="rv-jan rv-baixa" aria-label="${tx('Baixar em PDF')}"><div class="rv-jan-c"><h2>${tx('Levar em PDF')}</h2><button type="button" class="rv-x" aria-label="${tx('Fechar')}">×</button></div><div class="rv-jan-m"><div class="rv-pdfs"><a data-p="cel" href="${pdf.cel}" download="${nm+(sf?'-phone':'-celular')}.pdf"><b>${tx('Para o celular')}</b>${tx('Letra grande, sem precisar de zoom.')}</a><a data-p="a4" href="${pdf.a4}" download="${nm}-A4.pdf"><b>${tx('Para imprimir')}</b>${tx('Uma página por folha A4.')}</a></div></div></dialog>`);
  rv.append(fio,doca,jInd,jBus,jPdf);
  if(window.RV_PDF)$$('.rv-pdfs a').forEach(a=>{const b=atob(RV_PDF[a.dataset.p]),u=new Uint8Array(b.length);for(let i=0;i<b.length;i++)u[i]=b.charCodeAt(i);a.href=URL.createObjectURL(new Blob([u],{type:'application/pdf'}))});
  const abre=j=>{toque();j.showModal();if(j===jInd)j.querySelector('[aria-current]')?.scrollIntoView({block:'center'});if(j===jBus){lista();j.querySelector('input').focus()}};
  [jInd,jBus,jPdf].forEach(j=>j.addEventListener('click',e=>{if(e.target===j||e.target.closest('.rv-x'))j.close()}));
  const ir=id=>{const a=pg(id);if(!a)return;[jInd,jBus,jPdf].forEach(j=>j.open&&j.close());a.scrollIntoView({behavior:calmo()?'auto':'smooth',block:'start'});a.tabIndex=-1;a.focus({preventScroll:true});a.style.outline='none'};
  rv.addEventListener('click',e=>{
    const b=e.target.closest('[data-rv]');if(b){abre({ind:jInd,busca:jBus,pdf:jPdf}[b.dataset.rv]);return}
    const a=e.target.closest('a[href^="#"]');if(a){e.preventDefault();e.stopPropagation();toque();ir(a.getAttribute('href').slice(1+pre.length))}
  });
  let atual='capa',pede=0;
  const mede=()=>{pede=0;const doc=rola===window?document.documentElement:rola,t=doc.scrollTop,h=doc.scrollHeight-doc.clientHeight;fio.style.transform='scaleX('+(h>0?t/h:0)+')';
    let q='capa';for(const p of PG){const e=pg(p[0]);if(e&&e.getBoundingClientRect().top<innerHeight*.45)q=p[0]}
    if(q!==atual||!jInd.querySelector('[aria-current]')){atual=q;$$('a',jInd).forEach(a=>{const on=a.getAttribute('href')==='#'+pre+q,s=a.querySelector('small');on?a.setAttribute('aria-current','true'):a.removeAttribute('aria-current');s.textContent=on?tx('Você está aqui'):s.dataset.s})}
    paralaxe(t)};
  rola.addEventListener('scroll',()=>{if(!pede)pede=requestAnimationFrame(mede)},{passive:true});
  document.addEventListener('keydown',e=>{if(!rv.isConnected||!rv.offsetWidth||document.querySelector('dialog[open]')||/INPUT|TEXTAREA|SELECT/.test(e.target.tagName)||e.ctrlKey||e.metaKey||e.altKey)return;
    if(e.key==='/'){e.preventDefault();abre(jBus)}
    if(e.key==='ArrowRight'||e.key==='ArrowLeft'){const i=PG.findIndex(p=>p[0]===atual)+(e.key==='ArrowRight'?1:-1);if(PG[i]){e.preventDefault();ir(PG[i][0])}}});

  // ── Procurar (na hora) e perguntar (IA) ──
  const inp=$('input',jBus),rIA=$('.rv-r-ia',jBus),rL=$('.rv-r-l',jBus);let vez=0;
  const ficha=(b,i,ts)=>{const p=PG.find(x=>x[0]===b.pg),cab=`<b>${marca(b.t,ts)}</b><small>${marca(trecho(b,ts),ts)}</small>`;
    return `<details class="rv-achado" style="--i:${i}"><summary>${cab}</summary><div class="rv-ficha">${b.x.split('\n').map(x=>'<p>'+esc(x)+'</p>').join('')}${b.s&&b.s.length?'<ol>'+b.s.map(x=>'<li>'+esc(x)+'</li>').join('')+'</ol>':''}${p?`<div class="rv-resp-p"><a href="#${pre+b.pg}">${tx('Abrir: ')}${esc(p[1])}</a></div>`:''}</div></details>`};
  function lista(){const q=inp.value.trim();
    if(!q){rL.innerHTML='<h3>'+tx('Experimente perguntar')+'</h3><div class="rv-chips">'+SUG.map(s=>`<button type="button">${s}</button>`).join('')+'</div>';return}
    const r=buscar(q),ts=termos(q);rL.innerHTML=r.length?'<h3>'+tx('No manual')+'</h3>'+r.map((b,i)=>ficha(b,i,ts)).join(''):'<h3>'+tx('Não achei essa palavra no manual. Toque na seta vermelha para perguntar do seu jeito, ou tente outra palavra.')+'</h3>'}
  inp.addEventListener('input',()=>{vez++;rIA.innerHTML='';lista()});
  rL.addEventListener('click',e=>{const b=e.target.closest('.rv-chips button');if(b){inp.value=b.textContent;pergunta()}});
  $('form',jBus).addEventListener('submit',e=>{e.preventDefault();pergunta()});
  async function pergunta(){
    const q=inp.value.trim();if(!q)return;const v=++vez;toque(12);inp.blur();lista();$('.rv-jan-m',jBus).scrollTop=0;
    const fx=fixa(q),ia=fx?null:op.ia?op.ia():window.RV_IA,pronta=fx?fx.x:(window.RV_PRONTAS||{})[q];
    if(!ia&&!pronta){rIA.innerHTML=`<div class="rv-resp"><p>${op.semIA||tx('Esta é a amostra, sem a sua chave de IA. Dentro do Vox, a resposta aparece aqui. Por enquanto, veja o que o manual diz sobre isso:')}</p></div>`;return}
    rIA.innerHTML=`<div class="rv-resp"><q>${esc(q)}</q><div class="rv-resp-t"><span class="rv-pensa" role="img" aria-label="${tx('Pensando')}">${[0,1,2].map(i=>`<i style="--i:${i}"></i>`).join('')}</span></div></div>`;
    let txt,erro='';try{txt=ia?await ia(rvPedido(q)):(await new Promise(r=>setTimeout(r,900)),pronta)}catch(e){txt='';erro=e&&e.jaAmigavel?e.message:''}
    if(v!==vez)return;const cx=$('.rv-resp',rIA),t=$('.rv-resp-t',rIA);
    if(!txt){t.textContent=(erro?erro+' ':tx('A IA não respondeu agora. '))+tx('O que o manual diz está logo abaixo.');return}
    const m=/\n?\s*\**P[ÁA]G(?:INA|E)S?\**\s*:\s*(.*)$/i.exec(txt),ids=m?m[1].split(/[,\s]+/).map(x=>x.replace(/[^\w-]/g,'')):[];
    const limpo=(m?txt.slice(0,m.index):txt).replace(/\*\*|__|^#+\s*/gm,'').replace(/\s*\(?(?:(?:ver|veja|see)\s+)?\[[a-z][\w-]*\]\)?/gi,'').trim();
    t.innerHTML=limpo.split(/(\s+)/).map((w,i)=>/^\s*$/.test(w)?w:`<span class="rv-pal" style="animation-delay:${Math.min(i*14,1400)}ms">${esc(w)}</span>`).join('');
    const vis=new Set(),bs=ids.map(i=>BASE.find(b=>b.id===i)).filter(b=>b&&b.pg&&!vis.has(b.pg)&&vis.add(b.pg)).slice(0,2);
    if(bs.length)cx.append(el(`<div class="rv-resp-p">${bs.map(b=>`<a href="#${pre+b.pg}">${tx('Abrir: ')}${esc(PG.find(p=>p[0]===b.pg)[1])}</a>`).join('')}</div>`));
    cx.append(el(`<small>${fx?tx('Resposta do próprio Vox.'):ia?tx('Resposta da sua IA, a partir do manual. Se for importante, confira na página.'):tx('Resposta de IA de verdade, gravada para esta amostra. Dentro do Vox, ela é feita na hora.')}</small>`));
  }

  // ── Efeitos ──
  const alvos=['primeira','mundos','lente','classificados','diario','copia','pastas','vistas','conversar','espelho','painel','gratis'].map(pg).filter(Boolean);
  if('IntersectionObserver'in window&&!calmo()){alvos.forEach(e=>e.classList.add('rv-ve'));const io=new IntersectionObserver(es=>es.forEach(x=>{if(x.isIntersecting){x.target.classList.add('rv-viu');io.unobserve(x.target)}}),{threshold:.18});alvos.forEach(e=>io.observe(e))}
  // Planetas: tremem como gelatina no toque; com o mouse, dá para puxar e soltar.
  const nomes={'rv-m-fam':tx('Família'),'rv-m-con':tx('Consultoria'),'rv-m-est':tx('Estudos'),'rv-m-dia':tx('Diário'),'rv-m-reu':tx('Reuniões'),'rv-m-liv':tx('Projeto do livro')};
  $$('.rv-capa-astro,.rv-capa-livro,.rv-mun-ceu img').forEach((p,i)=>{p.classList.add('rv-solto');p.draggable=false;p.style.setProperty('--t',5+i%4*1.3+'s');
    let x=0,y=0,vx=0,vy=0,seg=null,q=0,andou=0;const poe=()=>{p.style.setProperty('--px',x+'px');p.style.setProperty('--py',y+'px')};
    const mola=()=>{if(seg){q=0;return}vx=(vx-x*.09)*.86;vy=(vy-y*.09)*.86;x+=vx;y+=vy;poe();if(Math.abs(x)+Math.abs(y)+Math.abs(vx)+Math.abs(vy)>.3)q=requestAnimationFrame(mola);else{x=y=vx=vy=q=0;poe()}};
    p.addEventListener('pointerdown',e=>{andou=0;if(e.pointerType!=='mouse'||calmo())return;seg=[e.clientX-x,e.clientY-y];p.setPointerCapture(e.pointerId);p.classList.add('rv-seg')});
    p.addEventListener('pointermove',e=>{if(!seg)return;const nx=e.clientX-seg[0],ny=e.clientY-seg[1];andou+=Math.abs(nx-x)+Math.abs(ny-y);vx=nx-x;vy=ny-y;x=nx;y=ny;poe()});
    const larga=()=>{if(!seg)return;seg=null;p.classList.remove('rv-seg');if(!q)q=requestAnimationFrame(mola)};p.addEventListener('pointerup',larga);p.addEventListener('pointercancel',larga);
    p.addEventListener('click',e=>{if(andou>6)return;toque(10);p.classList.remove('rv-gel');void p.offsetWidth;p.classList.add('rv-gel');
      const n=nomes[p.classList[0]];if(n){const s=p.closest('.rv-pg'),r=s.getBoundingClientRect(),t=el(`<span class="rv-nomep">${n}</span>`);t.style.left=Math.max(80,Math.min(r.width-80,e.clientX-r.left))+'px';t.style.top=e.clientY-r.top-34+'px';s.append(t);setTimeout(()=>t.remove(),1500)}});
    p.addEventListener('animationend',e=>{if(e.animationName==='rv-gel')p.classList.remove('rv-gel')})});
  const logo=$('.rv-logo'),ceu=$('.rv-capa-ceu');
  function paralaxe(t){if(calmo()||t>1200||!logo)return;logo.style.transform=`translateY(${t*.22}px)`;if(ceu)ceu.style.transform=`translateY(${t*.12}px)`}
  // O botão vermelho grava um ensaio.
  const bt=$('.rv-pop-bt'),fala=$('.rv-fala');if(bt&&fala){const on=$('.rv-fala-o'),tp=$('.rv-fala-t'),p=$('p',fala);on.innerHTML='<i></i>'.repeat(16);let tm=0;
    const TX=tx('Lembrar de comprar pão, ligar para a Ana e aquela ideia do nome da loja: podia ser Sol de Bolso.');
    const para=()=>{clearInterval(tm);tm=0;bt.classList.remove('rv-on');$$('i',on).forEach(i=>i.style.height='6px')};
    bt.addEventListener('click',()=>{toque(18);if(tm){para();p.textContent=TX;tp.textContent=tx('Virou nota.');return}
      fala.hidden=false;fala.style.animation='none';void fala.offsetWidth;fala.style.animation='';p.textContent='';bt.classList.add('rv-on');const ps=TX.split(' ');let n=0;const t0=Date.now();
      tm=setInterval(()=>{n++;const s=Math.floor((Date.now()-t0)/1000);tp.textContent='00:0'+Math.min(s,9);$$('i',on).forEach(i=>i.style.height=5+Math.random()*19+'px');p.textContent=ps.slice(0,Math.floor(n/2)).join(' ');if(n/2>=ps.length+2){para();tp.textContent=tx('Virou nota.');toque(12)}},130)})}
  // Passar a lente: a noite vira manhã.
  $('.rv-passar')?.addEventListener('click',()=>{toque(14);const m=pg('manha');m.classList.remove('rv-vira');ir('manha');const io=new IntersectionObserver(es=>{if(es[0].isIntersecting){m.classList.add('rv-vira');io.disconnect()}},{threshold:.3});io.observe(m)});
  // Classificados: cada anúncio guarda uma ideia.
  const ID=window.RV_IDEIAS||{};$$('.rv-ad').forEach(a=>{const n=$('h3',a).textContent.trim(),i=ID[n];if(!i)return;a.append(el(`<div class="rv-ad-i"><p>${esc(i)}</p></div>`));a.tabIndex=0;a.setAttribute('role','button');a.setAttribute('aria-expanded','false');
    const vira=()=>{toque();a.setAttribute('aria-expanded',a.getAttribute('aria-expanded')!=='true')};a.addEventListener('click',vira);a.addEventListener('keydown',e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();vira()}})});
  // Dia e noite nos temas.
  const des=pg('temas'),an=$('.rv-anoitecer');if(an){$$('.rv-dia',des).forEach((d,i)=>d.style.setProperty('--i',i));an.addEventListener('click',()=>{toque(12);const n=des.classList.toggle('rv-anoite');an.setAttribute('aria-pressed',n);$('span',an).textContent=n?tx('Ver de dia'):tx('Ver de noite')})}
  // A luminária.
  const lp=$('.rv-lampada');lp?.addEventListener('click',()=>{toque(16);const a=pg('copia').classList.toggle('rv-apagada');lp.setAttribute('aria-pressed',!a);lp.setAttribute('aria-label',a?tx('Acender a luminária'):tx('Apagar a luminária'))});
  // Pastas: os azulejos giram. Vizinhos respondem com um tremor.
  $('.rv-parede')?.addEventListener('click',e=>{const i=e.target.closest('i');if(!i)return;toque(8);i.style.setProperty('--r',(+i.style.getPropertyValue('--r')||0)+1)});
  // Lado B: cada faixa troca a tela.
  const fx=$$('.rv-faixas li[data-v]'),tl=$$('.rv-telas figure');const troca=v=>{fx.forEach(f=>f.setAttribute('aria-pressed',f.dataset.v===v));tl.forEach(f=>f.classList.toggle('rv-on',f.dataset.v===v))};
  fx.forEach(f=>{f.tabIndex=0;f.setAttribute('role','button');const vai=()=>{toque(10);troca(f.dataset.v)};f.addEventListener('click',vai);f.addEventListener('keydown',e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();vai()}})});if(fx.length)troca(fx[0].dataset.v);
  // Conversar: o número azul acende o trecho da nota.
  $$('.rv-rec-c button').forEach(b=>b.addEventListener('click',()=>{toque(10);$$('.rv-rec-n mark').forEach(m=>{const on=m.dataset.n===b.dataset.n;m.classList.toggle('rv-acha',on);if(on){const r=m.getBoundingClientRect();if(r.top<80||r.bottom>innerHeight-110)m.scrollIntoView({behavior:calmo()?'auto':'smooth',block:'center'})}})}));
  // Espelho: toque no pano e o carimbo fica.
  const pano=pg('espelho');pano?.addEventListener('click',e=>{if(e.target.closest('a,button,.rv-pano-tx,h2'))return;toque(16);const r=pano.getBoundingClientRect(),c=el('<i class="rv-carimbo" aria-hidden="true"></i>');c.style.left=e.clientX-r.left-60+'px';c.style.top=e.clientY-r.top-71+'px';c.style.rotate=(Math.random()*16-8)+'deg';pano.insertBefore(c,pano.children[1]);const cs=$$('.rv-carimbo',pano);if(cs.length>14)cs[cs.length-1].remove()});
  // Grátis e Pro: os números viram.
  const vp=$('.rv-virapro');vp?.addEventListener('click',()=>{toque(12);const p=vp.getAttribute('aria-pressed')!=='true';vp.setAttribute('aria-pressed',p);pg('gratis').classList.toggle('rv-nopro',p);vp.textContent=p?tx('Voltar ao grátis'):tx('Ver no Pro');$$('.rv-jn').forEach((n,i)=>{n.style.setProperty('--i',i);n.classList.remove('rv-vira');void n.offsetWidth;n.classList.add('rv-vira');setTimeout(()=>n.textContent=n.dataset[p?'p':'g'],calmo()?0:250+i*55)})});
  mede();
};
// O pedido que vai para a IA: só os trechos do manual que têm a ver com a pergunta (cabe no limite grátis da Groq).
window.rvPedido=function(q){
  const r=buscar(q,6),tr=r.map(b=>`[${b.id}] ${b.t}\n${b.x}${b.s&&b.s.length?'\n'+b.s.map((x,i)=>(i+1)+'. '+x).join('\n'):''}`).join('\n\n');
  return{system:'Você é o manual do Vox, um app que transforma fala em notas. Responda à pessoa usando SOMENTE os trechos do manual abaixo. Comece direto pela resposta. Frases curtas, sem jargão, no máximo 80 palavras (listas e limites podem ir até 150). Se for um passo a passo, uma linha numerada por passo, com o nome exato dos botões. Se for uma comparação ou lista, um item por linha, em frases completas e começando com •. Cite só páginas que respondem à pergunta. Se só uma parte dos trechos ajudar, use essa parte. Se nada ajudar, diga que o manual não fala disso. Copie os números exatamente, cada um com o que ele conta, sem juntar dois num só. Nunca invente botão, tela ou função. Não use negrito nem títulos. Escreva no idioma da pergunta. Na última linha, escreva PÁGINAS: e os códigos entre colchetes dos trechos que você usou, separados por vírgula (ou nenhum).',
    prompt:'TRECHOS DO MANUAL:\n\n'+(tr||'(nenhum trecho parecido)')+'\n\nPERGUNTA: '+q+(window.RV_LG==='en'?'\n\nIMPORTANT: write the whole answer in English (unless the question is in another language), in full sentences, using only the English button names above. The last line still starts with PÁGINAS:':'')};
};
window.rvBuscar=buscar;
if(document.currentScript&&!window.RV_NOAPP)addEventListener('DOMContentLoaded',()=>{const r=document.querySelector('.rv');if(r)rvLigar(r)});
})();
