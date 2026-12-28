// TEMPORÁRIO: acha qual peça para o desenho do Mapa no WebKit. node testes/sonda-mapa.js [reps]
const {webkit}=require('playwright'),http=require('http'),fs=require('fs');
const NOVO=fs.readFileSync('index.html'),ANTIGO=fs.existsSync('antigo.html')?fs.readFileSync('antigo.html'):null;
const srv=http.createServer((q,r)=>{const u=q.url.split('?')[0];if(u==='/index.html'||u==='/antigo.html'){r.writeHead(200,{'Content-Type':'text/html'});return r.end(u==='/index.html'?NOVO:ANTIGO)}r.writeHead(404);r.end()});
const css=c=>({css:c});
const V={base:{},no_ar:{antigo:1},no_ar_semfoto:{antigo:1,semfoto:1},semfoto:{semfoto:1},clique_js:{js:1},sem_camera:css('.fc-camera{transition:none!important}'),sem_transicao:css('.fcf,.fc-node{transition:none!important}'),
 sem_escala:css('.fcf-fora{scale:none!important}'),sem_mistura:css('.fcf{background:#fee!important;border-color:#fbb!important}'),sem_clamp:css('.fcf-tit{display:block!important;-webkit-line-clamp:none!important}'),
 sem_linha:css('.fc-lines-troca{animation:none!important}'),sem_rolagem:{rol:1},sem_folhas:css('.fcf{display:none!important}'),sem_dicas:css('#toastWrap,.trq-aviso,[class*=truque]{display:none!important}')};
async function um(nome,o,base){const b=await webkit.launch();let passo=0;try{const c=await b.newContext({viewport:{width:1280,height:800}});
 await c.addInitScript(o=>{const s=(k,v)=>localStorage.setItem(k,v);s('vox_intro_seen','1');s('vox_theme','light');s('vox_lang','pt');s('vox_1a_entrada','{"etapa":"feita"}');s('vox_presente_nao','1');s('vox_dicas_off','1');s('vox_cfg',JSON.stringify({provider:'groqwhisper',apiKeyGroq:'x',lang:'pt',assist:false}));
  if(o.rol){const f=EventTarget.prototype.addEventListener;EventTarget.prototype.addEventListener=function(t,...a){if(t==='scroll'&&this.id==='fcCanvasWrap')return;return f.call(this,t,...a)}}},o);
 const p=await c.newPage();p.setDefaultTimeout(5000);await p.route(u=>!u.href.startsWith('http://localhost'),r=>r.abort());await p.goto(base+(o.antigo?'/antigo.html':'/index.html'));await p.waitForTimeout(1500);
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
