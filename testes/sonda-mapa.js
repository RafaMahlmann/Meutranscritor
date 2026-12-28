// TEMPORÁRIO: acha qual peça para o desenho do Mapa no WebKit. node testes/sonda-mapa.js [reps]
const {webkit}=require('playwright'),http=require('http'),fs=require('fs');
const NOVO=fs.readFileSync('index.html'),ANTIGO=fs.existsSync('antigo.html')?fs.readFileSync('antigo.html'):null;
const srv=http.createServer((q,r)=>{const u=q.url.split('?')[0],k=u.slice(3);if(u.startsWith('/v/')&&V[k]&&V[k].html){r.writeHead(200,{'Content-Type':'text/html'});return r.end(V[k].html(NOVO.toString()))}if(u==='/index.html'||u==='/antigo.html'){r.writeHead(200,{'Content-Type':'text/html'});return r.end(u==='/index.html'?NOVO:ANTIGO)}r.writeHead(404);r.end()});
const css=c=>({css:c});const todos=(a,b)=>h=>{if(!h.includes(a))throw Error('nao achei '+a);return h.split(a).join(b)};
// px: a posição inteira em pixels, sem a conta "menos 50%" dentro da animação
const px=h=>{h=h.replace(/calc\(\$\{([^}]*)\}px - 50%\)/g,(m,y)=>'${('+y+')-_MEIO}px');
 return h.replace('function _fcfAtualizar(el,n,nasceu,ordem){','function _fcfAtualizar(el,n,nasceu,ordem){const _MEIO=el.classList.contains("fcf-lista")||n.tipo==="folha-lista"?16:22;')
 .replace('function _fcAtualizarNo(el,n,nasceu){','function _fcAtualizarNo(el,n,nasceu){let _MEIO=20;').replace('const posicionar=()=>{','const posicionar=()=>{_MEIO=el.offsetHeight/2;')
 .replace('function _fcfSair(el,destino){','function _fcfSair(el,destino){const _MEIO=22;').replace('function _fcfPointerDown(e){','function _fcfPointerDown(e){const _MEIO=22;')
 .replace('function _fcBrotoPointerDown(e){','function _fcBrotoPointerDown(e){const _MEIO=20;').split('translate:0 -50%;').join('translate:0px 0px;')};
const V={base:{},so_folha_parada:css('.fcf{transition:none!important}'),so_pasta_parada:css('.fc-node{transition:none!important}'),px:{html:px},linear:css('.fcf,.fc-node{transition-timing-function:linear!important}'),
 so_posicao:css('.fcf{transition:translate 430ms var(--fc-curva)!important}'),sem_atraso:css('.fcf{transition-delay:0s!important}'),sem_sombra:css('.fcf,.fc-node{box-shadow:none!important}'),px_sem_escala:{html:px,css:'.fcf-fora{scale:none!important}'}};
async function um(nome,o,base){const b=await webkit.launch();let passo=0;try{const c=await b.newContext({viewport:{width:1280,height:800}});
 await c.addInitScript(o=>{const s=(k,v)=>localStorage.setItem(k,v);s('vox_intro_seen','1');s('vox_theme','light');s('vox_lang','pt');s('vox_1a_entrada','{"etapa":"feita"}');s('vox_presente_nao','1');s('vox_dicas_off','1');s('vox_cfg',JSON.stringify({provider:'groqwhisper',apiKeyGroq:'x',lang:'pt',assist:false}));
  if(o.rol){const f=EventTarget.prototype.addEventListener;EventTarget.prototype.addEventListener=function(t,...a){if(t==='scroll'&&this.id==='fcCanvasWrap')return;return f.call(this,t,...a)}}},o);
 const p=await c.newPage();p.setDefaultTimeout(5000);await p.route(u=>!u.href.startsWith('http://localhost'),r=>r.abort());await p.goto(base+(o.html?'/v/'+nome:o.antigo?'/antigo.html':'/index.html'));await p.waitForTimeout(1500);
 if(o.css)await p.addStyleTag({content:o.css});
 await p.evaluate(()=>{[['casa','Casa'],['ref','Reforma','casa'],['cheia','Livro']].forEach(([k,n,q],i)=>folders.push({id:'f_'+k,name:n,color:FOLDER_COLORS[i],parentId:q?'f_'+q:null}));saveFolders();
  const N=(t,f,d)=>document.getElementById(addCard('Texto '+t,null,0,'texto','groq',true,null,new Date(Date.now()-d*864e5).toISOString(),[],t,'livre',false,'f_'+f));
  const m=N('Medir','ref',6),x=N('Orçar','ref',5);x.dataset.depende=JSON.stringify([m.dataset.dt]);N('Ana','casa',1);for(let i=0;i<30;i++)N('Capítulo '+i,'cheia',i*3);saveHistory();renderFolders();applyFolderFilter();abrirFluxograma()});await p.waitForTimeout(900);
 const vivo=async()=>{const corre=(f,ms)=>Promise.race([f.catch(()=>'erro'),new Promise(r=>setTimeout(()=>r('PRESO'),ms))]);
  const q=await corre(p.evaluate(()=>new Promise(r=>{let n=0;const t=performance.now(),f=()=>{n++;performance.now()-t<250?requestAnimationFrame(f):r(n)};f()})),5000);
  if(typeof q==='number'&&q>1)return '';return 'quadros='+q+' js='+await corre(p.evaluate(()=>1),2500)};
 for(const id of ['casa','ref','cheia','ref','cheia','casa','casa','ref','cheia','cheia','ref','ref']){passo++;const s='[data-fc-id=f_'+id+']';
  if(!await p.locator(s).count())continue;
  await p.evaluate(id=>{const n=_fcUltimoLayout.nos.find(x=>x.id===id);_fcS=.8;_fcX=500-n.x*.8;_fcY=330-n.y*.8;_fcAplicarTransform()},'f_'+id);await p.waitForTimeout(100);
  if(o.js)await p.evaluate(s=>document.querySelector(s).click(),s);else await p.locator(s).click({position:{x:40,y:14}}).catch(e=>{throw Error('clique '+e.message.slice(0,60).replace(/\n/g,' '))});
  await p.waitForTimeout(500);if(!o.semfoto&&passo%3===0)await p.screenshot().catch(()=>{});
  const v=await vivo();if(v)return `TRAVOU no passo ${passo} (${id}) ${v}`}
 return 'ok'}catch(e){return `TRAVOU no passo ${passo}: ${e.message.slice(0,80).replace(/\n/g,' ')}`}finally{await Promise.race([b.close(),new Promise(r=>setTimeout(r,4000))])}}
srv.listen(0,async()=>{const base='http://localhost:'+srv.address().port,fila=[];for(let i=0;i<(+process.argv[2]||3);i++)for(const k in V)if(!V[k].antigo||ANTIGO)fila.push(k);const R={};
 await Promise.all([0,1].map(async()=>{while(fila.length){const k=fila.shift();(R[k]=R[k]||[]).push(await um(k,V[k],base))}}));
 for(const k in V)if(R[k])console.log('SONDA',k.padEnd(14),R[k].join(' | '));process.exit()});
