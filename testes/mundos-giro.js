// O céu dos Mundos gira a volta completa, sem trava. node testes/mundos-giro.js [chromium|webkit]
const pw=require('playwright'),http=require('http'),fs=require('fs'),path=require('path');
const F=process.env.FOTOS||'fotos-leigo';fs.mkdirSync(F,{recursive:true});let ruim=0;
const srv=http.createServer((q,r)=>{if(q.url.startsWith('/sw.js')){r.writeHead(200,{'Content-Type':'text/javascript'});return r.end('')}
 if(q.url.split('?')[0]!=='/index.html'){r.writeHead(404);return r.end()}r.writeHead(200,{'Content-Type':'text/html'});r.end(fs.readFileSync(path.join(__dirname,'../index.html')))});
async function um(mot,b,cel,base){const nome=mot+(cel?'-cel':'-pc'),ok=(n,v,x)=>{if(!v)ruim++;console.log((v?'OK    ':'FALHOU'),nome,n,x===undefined?'':JSON.stringify(x))};
 const c=await b.newContext(cel?{viewport:{width:390,height:780},hasTouch:true,isMobile:true}:{viewport:{width:1280,height:800}});
 try{await c.addInitScript(()=>{const s=(k,v)=>localStorage.setItem(k,v);s('vox_intro_seen','1');s('vox_lang','pt');s('vox_1a_entrada','{"etapa":"feita"}');s('vox_presente_nao','1');s('vox_dicas_off','1');s('vox_worlds',JSON.stringify([{id:'w1',name:'Trabalho'},{id:'w2',name:'Família'},{id:'w3',name:'Estudos'}]))});
 const p=await c.newPage();const erros=[];p.on('pageerror',e=>erros.push(e.message));await p.route(u=>!u.href.startsWith('http://localhost'),r=>r.abort());await p.goto(base);await p.waitForTimeout(1500);
 await p.evaluate(()=>abrirGalaxia());await p.waitForTimeout(3000);
 const le=()=>p.evaluate(()=>{const g=document.querySelector('[style*="--pitch"]');return{p:parseFloat(g.style.getPropertyValue('--pitch')),y:parseFloat(g.style.getPropertyValue('--yaw'))}});
 const W=cel?390:1280,H=cel?780:800;
 // eventos de ponteiro direto na cena: o mesmo caminho do dedo e do mouse
 const arrasta=(dx,dy)=>p.evaluate(async([x,y,dx,dy,tipo])=>{const alvo=document.elementFromPoint(x,y),cena=document.querySelector('[style*="--pitch"]').parentElement,t=cena.contains(alvo)?alvo:cena;
  const ev=(n,X,Y)=>t.dispatchEvent(new PointerEvent(n,{bubbles:true,cancelable:true,pointerId:7,isPrimary:true,pointerType:tipo,clientX:X,clientY:Y,button:0,buttons:1}));
  ev('pointerdown',x,y);for(let i=1;i<=10;i++){ev('pointermove',x+dx*i/10,y+dy*i/10);await new Promise(r=>requestAnimationFrame(r))}await new Promise(r=>setTimeout(r,60));ev('pointermove',x+dx,y+dy);ev('pointerup',x+dx,y+dy);await new Promise(r=>setTimeout(r,250))},[W/2,H*.45,dx,dy,cel?'touch':'mouse']);
 const tela=()=>p.evaluate(()=>[...document.querySelectorAll('.pw')].map(e=>{const q=(e.querySelector('.pin')||e).getBoundingClientRect();return[Math.round(q.x+q.width/2),Math.round(q.y+q.height/2),Math.round(q.width)]}));
 const a0=await le();ok('abriu de frente',a0.p===0&&a0.y===0,a0);
 let max=0,i=0;for(;i<12&&max<400;i++){await arrasta(0,-300);max=Math.max(max,Math.abs((await le()).p));
   if(i===0||i===1||i===2||i===4)await p.screenshot({path:F+'/giro-'+nome+'-'+i+'.png'});}
 ok('dá a volta completa para um lado',max>=360,Math.round(max));
 let min=9e9;for(i=0;i<20&&min>-400;i++){await arrasta(0,300);min=Math.min(min,(await le()).p)}
 const fim=await le();ok('e para o outro',Math.abs(fim.p-max)>700||min<=-360,Math.round(min));
 // de cabeça pra baixo, arrastar pra direita leva a cena pra direita
 const poe=async g=>{for(let n=0;n<40;n++){const d=((g-(await le()).p+180)%360+360)%360-180;if(Math.abs(d)<12)return;await arrasta(0,-Math.max(-300,Math.min(300,d/(cel?.42:.28))))}};
 for(const g of [0,180]){await poe(g);const y0=(await le()).y,p0=(await le()).p;await arrasta(60,0);const dy=(await le()).y-y0;ok('arrastar pra direita com a cena em '+g+'°',g?dy<0:dy>0,[Math.round(p0),Math.round(dy)])}
 if(cel){const pe=await p.evaluate(()=>{let y=1e9;for(const e of document.querySelectorAll('button')){if(/Voltar pra este mundo/.test(e.textContent)){let n=e;while(n&&n.getBoundingClientRect().height<150)n=n.parentElement;if(n)y=n.getBoundingClientRect().top}}return y});const fora=[];for(const g of [45,90,135,180,225,270,315]){await poe(g);for(const q of await tela())if(q[1]>pe)fora.push([g,q[1]])}ok('nenhum planeta desce para trás da ficha na volta toda',pe<1e9&&!fora.length,[Math.round(pe),fora])}
 ok('planetas existem e têm tamanho',(await tela()).every(x=>x[2]>4),await tela());
 await p.evaluate(()=>document.activeElement&&document.activeElement.blur());const t0=await le();await p.keyboard.press('Home');await p.waitForTimeout(900);const f=await le();
 ok('enquadrar volta de frente pelo caminho curto',Math.abs(f.p)<.5&&Math.abs(f.y)<.5,[t0,f]);
 for(i=0;i<15;i++)await p.keyboard.press('Shift+ArrowDown');await p.waitForTimeout(300);const s=await le();ok('teclado também não trava',s.p>100,s.p);
 ok('sem erros',!erros.length,erros.slice(0,3));
 }catch(e){ok('parou: '+e.message.slice(0,120),false)}finally{await c.close()}}
srv.listen(0,async()=>{const base='http://localhost:'+srv.address().port+'/index.html';
 await Promise.all((process.argv[2]?[process.argv[2]]:['chromium','webkit']).map(async m=>{const b=await pw[m].launch();await Promise.all([um(m,b,false,base),um(m,b,true,base)]);await b.close()}));
 console.log(ruim?'com falhas':'tudo certo');process.exit(ruim?1:0)});
