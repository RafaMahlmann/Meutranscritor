// Mundos no celular: girar não perde planeta, chegar perto conta mais (notas, última nota, pastas),
// e a prateleira leva a câmera de mundo em mundo. node testes/mundos-mapa.js [chromium|webkit]
const pw=require('playwright'),http=require('http'),fs=require('fs'),path=require('path');let ruim=0;
const F=process.env.FOTOS||'fotos-leigo';fs.mkdirSync(F,{recursive:true});
const srv=http.createServer((q,r)=>{if(q.url.startsWith('/sw.js')){r.writeHead(200,{'Content-Type':'text/javascript'});return r.end('')}
 if(q.url.split('?')[0]!=='/index.html'){r.writeHead(404);return r.end()}r.writeHead(200,{'Content-Type':'text/html'});r.end(fs.readFileSync(path.join(__dirname,'../index.html')))});
const NOMES=['Trabalho','Família','Consultas da clínica','Estudos','Blog','Receitas da vó','Viagens 2027'];
async function um(mot,b,base,[W,H,n]){const nome=[mot,W+'x'+H,n].join(' '),ok=(t,v,x)=>{if(!v)ruim++;console.log((v?'OK    ':'FALHOU'),nome,t,x===undefined?'':JSON.stringify(x))};
 const cel=W<1100,c=await b.newContext({viewport:{width:W,height:H},hasTouch:cel,isMobile:cel,deviceScaleFactor:cel?2:1}),foto=q=>p.screenshot({path:F+'/mapa-'+nome.replace(/ /g,'-')+'-'+q+'.png'});let p;
 try{await c.addInitScript(ws=>{const s=(k,v)=>localStorage.setItem(k,v);s('vox_mic_granted','1');s('vox_intro_seen','1');s('vox_lang','pt');s('vox_1a_entrada','{"etapa":"feita"}');s('vox_presente_nao','1');s('vox_dicas_off','1');s('vox_mundos',JSON.stringify(ws));
   s('vox_folders__m2',JSON.stringify(['Escola','Saúde <b>x</b>','Contas','Festas','Fotos'].map((n,i)=>({id:'f'+i,name:n,color:'#6a3fc2',parentId:null}))))},NOMES.slice(0,n).map((x,i)=>({id:'m'+(i+1),nome:x,grupo:'',criado:1})));
 p=await c.newPage();const erros=[];p.on('pageerror',e=>erros.push(e.message));await p.route(u=>!u.href.startsWith('http://127.0.0.1'),r=>r.abort());await p.goto(base);await p.waitForTimeout(1500);
 await p.evaluate(()=>idbSet('!vox_history'+_mundoSufixo('m2'),[{type:'texto',text:'nota velha',dt:'2026-01-02T10:00:00Z'},{type:'texto',text:'# Lista da festa\nbolo',dt:'2026-12-20T10:00:00Z'},{type:'texto',text:'apagada',del:1,dt:'2026-12-29T10:00:00Z'}]));
 await p.evaluate(()=>abrirGalaxia());await p.waitForTimeout(2300);await foto('abre');
 const arrasta=(sel,x,y,dx,dy)=>p.evaluate(async([sel,x,y,dx,dy])=>{const t=document.querySelector(sel),ev=(n,X,Y)=>t.dispatchEvent(new PointerEvent(n,{bubbles:true,cancelable:true,pointerId:7,isPrimary:true,pointerType:'touch',clientX:X,clientY:Y,button:0,buttons:1}));
   ev('pointerdown',x,y);for(let i=1;i<=10;i++){ev('pointermove',x+dx*i/10,y+dy*i/10);await new Promise(r=>requestAnimationFrame(r))}await new Promise(r=>setTimeout(r,120));ev('pointerup',x+dx,y+dy);await new Promise(r=>setTimeout(r,120))},[sel,x,y,dx,dy]);
 const pl=()=>p.evaluate(()=>{const d=det.getBoundingClientRect(),P=document.getElementById('gxPrat').getBoundingClientRect();return{pitch:cam.pitch,det:d.top,prat:P.height?P.top:0,detB:d.bottom,v:todos().map(w=>{const r=w._el.getBoundingClientRect();return{id:w.id,x:r.x+r.width/2,y:r.y+r.height/2,d:r.width,a:w._pw.classList.contains('mz-atras')}})}});
 /* ---- giro ---- */
 const g0=await pl();ok('de frente, o giro não muda nada',await p.evaluate(()=>giro.m===1&&!giro.x&&!giro.y&&!giro.z));
 await arrasta('#cena',W/2,H*.5,0,-H*.3);const g1=await pl();if(cel&&W<700)ok('uma passada de dedo vira o céu bastante',Math.abs(g1.pitch)>=80,Math.round(g1.pitch));
 ok('soltou parado, o céu fica onde o dedo deixou',Math.abs((await pl()).pitch-g1.pitch)<1);
 const fora=[];let menor=1e9;for(let i=0;i<10;i++){await arrasta('#cena',W/2,H*.4,i%3?0:70,-110);if(i===3)await foto('girado');const g=await pl(),lim=W<=640?g.det:H;for(const q of g.v){menor=Math.min(menor,q.d);if(q.x<0||q.x>W||q.y<48||q.y>lim||q.a)fora.push([Math.round(g.pitch),q.id,Math.round(q.x),Math.round(q.y)])}}
 ok('girando pra todo lado, nenhum planeta sai da área livre',!fora.length,fora.slice(0,6));ok('e nenhum vira um pontinho',menor>=20,Math.round(menor));
 ok('deu a volta completa',Math.abs((await pl()).pitch)>360,Math.round((await pl()).pitch));
 await p.evaluate(()=>enquadrar());await p.waitForTimeout(800);const g2=await pl();ok('voltar pro centro devolve o céu do começo',g2.v.every((q,i)=>Math.hypot(q.x-g0.v[i].x,q.y-g0.v[i].y)<3));
 /* ---- mapa que revela ---- */
 const txt=()=>p.evaluate(()=>{const R=e=>{const r=e.getBoundingClientRect();return{n:e.textContent,l:r.left,t:r.top,r:r.right,b:r.bottom,px:parseFloat(getComputedStyle(e).fontSize)}},vis=s=>[...document.querySelectorAll(s)].filter(e=>e.style.opacity==='1').map(R),g=vis('.gn'),l=vis('.gl'),v=g.concat(l),bate=[];
   for(let i=0;i<v.length;i++)for(let j=i+1;j<v.length;j++){const a=v[i],b=v[j];if(a.l<b.r-1&&a.r>b.l+1&&a.t<b.b-1&&a.b>b.t+1)bate.push(a.n+' × '+b.n)}
   return{g,l,bate,gm:[...document.querySelectorAll('.gn .gm')].map(e=>({n:e.textContent,px:parseFloat(getComputedStyle(e).fontSize)})),niv:_revela}});
 ok('em repouso, só os nomes',!(await txt()).gm.length&&!(await txt()).l.length,(await txt()).gm);
 const q=(await pl()).v.find(q=>q.id==='m2');let vistos={},bate=[],peq=99;
 for(let i=0;i<18;i++){await p.evaluate(([x,y])=>{const r=W('m2')._el.getBoundingClientRect();document.querySelector('.cena').dispatchEvent(new WheelEvent('wheel',{deltaY:-(PERSP-paraCamera({x:0,y:0,z:W('m2').pos[2]*kz}).z-cam.dolly)*.11/.6,clientX:r.x+r.width/2,clientY:r.y+r.height/2,bubbles:true,cancelable:true}))},[q.x,q.y]);await p.waitForTimeout(330);const s=await txt();if(s.niv.id==='m2'&&!vistos[s.niv.niv]){vistos[s.niv.niv]={gm:s.gm.map(x=>x.n),l:s.l.map(x=>x.n)};await foto('nivel'+s.niv.niv)}bate.push(...s.bate);s.gm.forEach(x=>peq=Math.min(peq,x.px));s.l.forEach(x=>peq=Math.min(peq,x.px))}
 ok('1º degrau: quantas notas e pastas',vistos[1]&&/3 notas · 5 pastas/.test(vistos[1].gm.join()),vistos[1]);
 ok('2º degrau: a última nota (sem a apagada, sem #)',vistos[2]&&/Última: Lista da festa/.test(vistos[2].gm.join()),vistos[2]);
 ok('3º degrau: as pastas em volta, com o nome literal',vistos[3]&&vistos[3].l.length>=2&&vistos[3].l.includes('Escola'),vistos[3]);
 ok('nada se atropela em nenhum degrau',!bate.length,[...new Set(bate)].slice(0,4));ok('nada abaixo de 13px',peq>=13,peq);
 await p.evaluate(()=>enquadrar());await p.waitForTimeout(900);ok('afastou, volta a ser só o nome',!(await txt()).gm.length);
 /* ---- prateleira ---- */
 const tem=await p.evaluate(()=>galaxia.classList.contains('tem-prat'));
 if(!cel||n<3){ok('sem prateleira '+(cel?'com menos de 3 mundos':'no computador'),!tem)}
 else{ok('prateleira aparece',tem&&g0.prat>0,g0.prat);if(W<=640)ok('a ficha não cobre a prateleira',g0.detB<=g0.prat+1,[g0.detB,g0.prat]);
  ok('a prateleira cabe na tela',await p.evaluate(()=>{const r=prat.el.getBoundingClientRect();return r.left>=0&&r.right<=innerWidth}));ok('todo botão tem 44px',await p.evaluate(()=>[...document.querySelectorAll('.gx-prat button')].every(b=>b.offsetHeight>=44)));
  const est=()=>p.evaluate(()=>({sel:selId,det:(det.querySelector('.dn')||{}).textContent,dona:prat.dona,x:(()=>{const b=document.querySelector('.gx-prat button.on'),r=b.getBoundingClientRect(),P=b.parentNode.getBoundingClientRect();return Math.round(r.x+r.width/2-P.x-P.width/2)})()}));
  const B=await p.locator('.gx-prat button[data-id="m2"]').boundingBox();await p.touchscreen.tap(B.x+B.width/2,B.y+B.height/2);await p.waitForTimeout(1000);let e=await est();
  ok('tocar num nome escolhe e centraliza',e.sel==='m2'&&e.det==='Família'&&Math.abs(e.x)<4,e);const m=(await pl()).v.find(q=>q.id==='m2');ok('o planeta veio pro meio e cresceu',Math.abs(m.x-W/2)<W*.1&&m.d>q.d*1.3&&(W>640||m.y<g0.det),[m,Math.round(q.d)]);await foto('escolhido');
  await p.touchscreen.tap(W/2+(W>640?155:0),B.y+B.height/2);await p.waitForTimeout(700);ok('tocar de novo não entra no mundo',await p.evaluate(()=>aberta&&selId==='m2'),await p.evaluate(()=>[aberta,selId]));
  // o dedo desliza a fila: no Chromium com toque de verdade, no WebKit pela rolagem com o dedo encostado
  const yaw0=await p.evaluate(()=>cam.yaw);
  if(mot==='chromium'){const cdp=await c.newCDPSession(p),y=B.y+B.height/2,x=W-80,tp=(t,X)=>cdp.send('Input.dispatchTouchEvent',{type:t,touchPoints:t==='touchEnd'?[]:[{x:X,y,id:1}]});await tp('touchStart',x);for(let i=1;i<=12;i++){await tp('touchMove',x-i*20);await p.waitForTimeout(16)}await tp('touchEnd')}
  else await p.evaluate(async()=>{const el=prat.el;prat.dedo=true;el.style.scrollSnapType="none";for(let i=0;i<15;i++){el.scrollLeft+=20;await new Promise(r=>requestAnimationFrame(r))}el.style.scrollSnapType="";prat.dedo=false;prat.t=performance.now()});
  await p.waitForTimeout(1200);await p.waitForFunction(()=>!prat.dona,null,{timeout:4000}).catch(()=>{});await p.waitForTimeout(200);e=await est();ok('deslizar a fila troca de mundo e o céu voa junto',e.sel!=='m2'&&Math.abs(await p.evaluate(()=>cam.yaw)-yaw0)>2,e);ok('e para certinho no nome',Math.abs(e.x)<8&&!e.dona,e);
  const z=(await pl()).v.find(q=>q.id===e.sel);ok('o planeta escolhido ficou no meio',Math.abs(z.x-W/2)<W*.1,z);
  await arrasta('#cena',W/2,H*.35,0,-90);ok('mexer no céu toma a câmera de volta',await p.evaluate(()=>!prat.dona));
  if(W<=640){await p.evaluate(()=>document.getElementById('gxAlcaDet').click());await p.waitForTimeout(700);const r=await pl();ok('recolhida, a ficha encurta e não cobre a prateleira',r.detB<=r.prat+1&&r.detB-r.det<115,[r.det,r.detB,r.prat]);await foto('recolhida')}}
 ok('sem rolagem lateral',await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));ok('sem erros',!erros.length,erros.slice(0,3));
 }catch(e){ok('parou: '+e.message.slice(0,200),false)}finally{await c.close()}}
srv.listen(0,'127.0.0.1',async()=>{const base='http://127.0.0.1:'+srv.address().port+'/index.html',casos=[[390,760,7],[375,667,4],[820,1180,7],[390,760,2],[1280,800,7]];
 await Promise.all((process.argv[2]?[process.argv[2]]:['chromium','webkit']).map(async m=>{const b=await pw[m].launch();for(let i=0;i<casos.length;i+=3)await Promise.all(casos.slice(i,i+3).map(k=>um(m,b,base,k)));await b.close()}));
 console.log(ruim?ruim+' falhas':'tudo certo');process.exit(ruim?1:0)});
