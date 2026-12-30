// Mundos no celular: nomes legíveis em qualquer zoom, sem atropelo, pinça que segue os dedos,
// toque no nome escolhe o mundo, puxar o céu não cria card. node testes/mundos-nomes.js [chromium|webkit]
const pw=require('playwright'),http=require('http'),fs=require('fs'),path=require('path');let ruim=0;
const F=process.env.FOTOS||'fotos-leigo';fs.mkdirSync(F,{recursive:true});
const srv=http.createServer((q,r)=>{if(q.url.startsWith('/sw.js')){r.writeHead(200,{'Content-Type':'text/javascript'});return r.end('')}
 if(q.url.split('?')[0]!=='/index.html'){r.writeHead(404);return r.end()}r.writeHead(200,{'Content-Type':'text/html'});r.end(fs.readFileSync(path.join(__dirname,'../index.html')))});
const NOMES=['Trabalho','Família','Consultas da clínica','Estudos','Blog','Receitas da vó','Viagens 2027'];
async function um(mot,b,base,[W,H,n,grupos]){const nome=[mot,W+'x'+H,n+(grupos?'g':'')].join(' '),ok=(t,v,x)=>{if(!v)ruim++;console.log((v?'OK    ':'FALHOU'),nome,t,x===undefined?'':JSON.stringify(x))};
 const cel=W<700,c=await b.newContext({viewport:{width:W,height:H},hasTouch:cel,isMobile:cel,deviceScaleFactor:cel?2:1});
 try{await c.addInitScript(ws=>{const s=(k,v)=>localStorage.setItem(k,v);s('vox_mic_granted','1');s('vox_intro_seen','1');s('vox_lang','pt');s('vox_1a_entrada','{"etapa":"feita"}');s('vox_presente_nao','1');s('vox_dicas_off','1');if(!localStorage.getItem('vox_mundos'))s('vox_mundos',JSON.stringify(ws))},
  NOMES.slice(0,n).map((x,i)=>({id:'m'+(i+1),nome:x,grupo:grupos?(i<3?'Profissional':i<5?'Pessoal':'Lazer'):'',criado:1})));
 const p=await c.newPage(),erros=[];p.on('pageerror',e=>erros.push(e.message));await p.route(u=>!u.href.startsWith('http://127.0.0.1'),r=>r.abort());await p.goto(base);await p.waitForTimeout(1500);
 await p.evaluate(()=>abrirGalaxia());await p.waitForTimeout(2300);
 const le=()=>p.evaluate(()=>{const v=[...document.querySelectorAll('.gn')].filter(e=>e.style.opacity==='1').map(e=>{const r=e.getBoundingClientRect();return{n:e.textContent,px:parseFloat(getComputedStyle(e).fontSize),l:r.left,t:r.top,r:r.right,b:r.bottom}});
   const g=[...document.querySelectorAll('.gx-gnome button')].map(e=>{const r=e.getBoundingClientRect();return parseFloat(getComputedStyle(e).fontSize)*r.width/e.offsetWidth});
   let bate=[];for(let i=0;i<v.length;i++)for(let j=i+1;j<v.length;j++){const a=v[i],b=v[j];if(a.l<b.r-1&&a.r>b.l+1&&a.t<b.b-1&&a.b>b.t+1)bate.push(a.n+' × '+b.n)}return{v,g,bate}});
 const pino=id=>p.evaluate(id=>{const r=document.querySelector('.pw[data-id="'+id+'"] .pin').getBoundingClientRect();return{x:r.x+r.width/2,y:r.y+r.height/2,d:r.width}},id);
 const roda=async(d,x=W/2,y=H*.4)=>{await p.evaluate(([d,x,y])=>document.querySelector('.cena').dispatchEvent(new WheelEvent('wheel',{deltaY:d,clientX:x,clientY:y,bubbles:true,cancelable:true})),[d,x,y]);await p.waitForTimeout(700)};
 const confere=async(q)=>{const a=await le(),m=Math.min(...a.v.map(o=>o.px));ok(q+': nenhum nome abaixo de 13px',m>=13,m);ok(q+': nomes não se atropelam',!a.bate.length,a.bate);if(a.g.length)ok(q+': nome do grupo legível',Math.min(...a.g)>=12,a.g.map(x=>+x.toFixed(1)));return a};
 const a=await confere('ao abrir');ok('ao abrir: todos os nomes aparecem',a.v.length===n+1,a.v.map(o=>o.n));
 if(cel)ok('ao abrir: nomes dentro da tela',a.v.every(o=>o.l>=0&&o.r<=W),a.v.map(o=>[Math.round(o.l),Math.round(o.r)]));
 const tr0=a.v.find(o=>o.n==='Trabalho').px,d0=(await pino('m1')).d;await p.screenshot({path:F+'/nomes-'+nome.replace(/ /g,'-')+'.png'});
 await roda(-300);const b1=await confere('aproximado');const d1=(await pino('m1')).d,tr1=(b1.v.find(o=>o.n==='Trabalho')||{}).px;
 if(d1>d0*1.2&&tr1)ok('o nome cresce junto com o planeta',tr1>tr0,[tr0,tr1]);
 await roda(2500);await confere('afastado');
 await p.evaluate(()=>enquadrar());await p.waitForTimeout(900);
 if(cel){
  const id='m2',ln=(await le()).v.find(o=>o.n==='Família');
  await p.touchscreen.tap((ln.l+ln.r)/2,(ln.t+ln.b)/2);await p.waitForTimeout(900);
  ok('tocar no NOME escolhe o mundo',await p.evaluate(()=>document.querySelector('.pw.sel').dataset.id)===id);
  await p.evaluate(()=>enquadrar());await p.waitForTimeout(900);
  if(mot==='chromium'){const cdp=await c.newCDPSession(p),tp=(t,pts)=>cdp.send('Input.dispatchTouchEvent',{type:t,touchPoints:pts.map(([x,y],i)=>({x,y,id:i+1}))});
   // pinça em cima do planeta: ele fica sob os dedos e cresce na proporção
   const q=await pino('m2'),x=q.x,y=q.y;await tp('touchStart',[[x-30,y]]);await tp('touchStart',[[x-30,y],[x+30,y]]);
   for(let i=1;i<=12;i++){await tp('touchMove',[[x-30-i*2.5,y],[x+30+i*2.5,y]]);await p.waitForTimeout(16)}
   await p.waitForTimeout(80);const z=await pino('m2');await tp('touchEnd',[]);
   ok('na pinça o planeta não foge dos dedos',Math.hypot(z.x-x,z.y-y)<14,[Math.round(z.x-x),Math.round(z.y-y)]);ok('na pinça ele cresce com os dedos (2×)',z.d/q.d>1.7&&z.d/q.d<2.7,+(z.d/q.d).toFixed(2));
   await p.waitForTimeout(700);await confere('depois da pinça');
   ok('"Voltar pro centro" aparece escrito',await p.evaluate(()=>getComputedStyle(document.getElementById('gxVolta')).visibility==='visible'));
   const v=await p.evaluate(()=>{const r=document.getElementById('gxVolta').getBoundingClientRect();return[r.x+r.width/2,r.y+r.height/2]});await p.touchscreen.tap(...v);await p.waitForTimeout(1000);
   const f=await pino('m2');ok('e volta tudo pro lugar',Math.hypot(f.x-q.x,f.y-q.y)<3&&Math.abs(f.d-q.d)<2,[Math.round(f.x-q.x),Math.round(f.y-q.y)]);
   const cards=()=>p.evaluate(()=>document.querySelectorAll('#cardsList .card').length),c0=await cards();
   for(let k=0;k<3;k++){await tp('touchStart',[[60,160]]);for(let i=1;i<=10;i++){await tp('touchMove',[[60,160+i*25]]);await p.waitForTimeout(12)}await tp('touchEnd',[]);await p.waitForTimeout(350)}
   ok('puxar o céu pra baixo não cria card',await cards()===c0,[c0,await cards()]);
  }
  await p.evaluate(()=>enquadrar());await p.waitForTimeout(800);
  await p.evaluate(()=>document.getElementById('gxAlcaTopo').click());await p.waitForTimeout(900);await confere('com a barra de cima aberta');await p.screenshot({path:F+'/nomes-barra-'+nome.replace(/ /g,'-')+'.png'});
 }
 ok('sem erros',!erros.length,erros.slice(0,3));
 }catch(e){ok('parou: '+e.message.slice(0,160),false)}finally{await c.close()}}
srv.listen(0,'127.0.0.1',async()=>{const base='http://127.0.0.1:'+srv.address().port+'/index.html';
 const casos=[[390,760,3],[390,760,7],[390,760,7,true],[375,667,7],[430,850,7],[1280,800,7]];
 await Promise.all((process.argv[2]?[process.argv[2]]:['chromium','webkit']).map(async m=>{const b=await pw[m].launch();for(let i=0;i<casos.length;i+=3)await Promise.all(casos.slice(i,i+3).map(k=>um(m,b,base,k)));await b.close()}));
 console.log(ruim?ruim+' falhas':'tudo certo');process.exit(ruim?1:0)});
