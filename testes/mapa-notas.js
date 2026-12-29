// Notas dentro do Mapa e da Órbita (lote 3): Folhas, Fio e Luas, no Chromium e no WebKit (motor do Safari).
//   node testes/mapa-notas.js [chromium|webkit]   (sem argumento: os dois)
const http=require('http'),fs=require('fs'),path=require('path'),pw=require('playwright');
const RAIZ=path.join(__dirname,'..'),FOTOS=process.env.FOTOS||'fotos-leigo';fs.mkdirSync(FOTOS,{recursive:true});
const TIPO={'.html':'text/html','.js':'text/javascript','.css':'text/css','.json':'application/json','.woff2':'font/woff2'};
const srv=http.createServer((q,r)=>{const f=path.join(RAIZ,decodeURIComponent(q.url.split('?')[0]).replace(/\/$/,'/index.html'));
  if(!f.startsWith(RAIZ)||!fs.existsSync(f)||fs.statSync(f).isDirectory()){r.writeHead(404);return r.end()}
  r.writeHead(200,{'Content-Type':TIPO[path.extname(f)]||'application/octet-stream'});fs.createReadStream(f).pipe(r)});
let ruim=0,base='';
async function roda(mot,cel,lg){const C=cel==='cel',S=`${mot}-${cel}-${lg}`,falhas=[],ok=(n,v,x)=>{if(!v){falhas.push(n);ruim++}console.log(v?'OK    ':'FALHOU',S,n,x===undefined?'':JSON.stringify(x))};
const b=await pw[mot].launch();try{const c=await b.newContext(C?{viewport:{width:390,height:844},hasTouch:true,isMobile:true,deviceScaleFactor:1}:{viewport:{width:1280,height:800}});
await c.addInitScript(lg=>{if(localStorage.ja)return;const s=(k,v)=>localStorage.setItem(k,v);s('ja','1');s('vox_intro_seen','1');s('vox_theme','light');s('vox_lang',lg);s('vox_1a_entrada','{"etapa":"feita"}');s('vox_presente_nao','1');s('vox_dicas_off','1');s('vox_cfg',JSON.stringify({provider:'groqwhisper',apiKeyGroq:'simulada',lang:lg,assist:false}))},lg);
const p=await c.newPage();p.setDefaultTimeout(6000);const er=[];p.on('pageerror',e=>er.push(e.message));await p.route(u=>!u.href.startsWith('http://localhost'),r=>r.abort());
await p.goto(base);await p.waitForTimeout(1500);
const limpa=()=>p.evaluate(()=>{try{_dicaFila=[];_dicaFechar(true)}catch(e){}});
await p.evaluate(()=>{const P=[['casa','Casa',4],['ref','Reforma da cozinha',4,'casa'],['rec','Receitas da família',4,'casa'],['trab','Trabalho',8],['cheia','Ideias do livro',1],['vazia','Vazia',2]];
P.forEach(([k,n,q,pai])=>folders.push({id:'f_'+k,name:n,color:FOLDER_COLORS[q%FOLDER_COLORS.length],parentId:pai?'f_'+pai:null}));saveFolders();
const N=(t,f,d)=>{const id=addCard('Texto de '+t+'. Mais um pouco de texto para ler aqui dentro.',null,0,'texto','groq',true,null,new Date(Date.now()-d*864e5-Math.random()*1e6).toISOString(),[],t,'livre',false,'f_'+f);return document.getElementById(id)};
const m=N('Medir a cozinha','ref',6),o=N('Pedir três orçamentos','ref',5),e=N('Escolher o azulejo','ref',4),x=N('Marcar o pedreiro','ref',3);N('Cor da parede <b>x</b>','ref',2);
o.dataset.depende=JSON.stringify([m.dataset.dt]);e.dataset.depende=JSON.stringify([m.dataset.dt]);x.dataset.depende=JSON.stringify([o.dataset.dt,e.dataset.dt]);
N('Bolo de fubá da vó','rec',1);N('Pão de queijo','rec',50);for(let i=0;i<30;i++)N('Capítulo '+(i+1),'cheia',i*3);N('Reunião de segunda','trab',2);N('Ligar para a Ana','casa',9);
const s=document.getElementById(addCard('Solta',null,0,'texto','groq',true,null,new Date().toISOString(),[],'Nota solta','livre',false,''));saveHistory();renderFolders();applyFolderFilter()});
await p.evaluate(()=>abrirFluxograma());await p.waitForTimeout(1200);await limpa();
// A foto é só registro. Se ela não sair, o que reprova é a tela ter parado de desenhar.
const foto=async n=>{try{await p.screenshot({path:path.join(FOTOS,`mapa-${S}-${n}.png`)})}catch(e){
  const q=await Promise.race([p.evaluate(()=>new Promise(r=>{let n=0;const t=performance.now(),f=()=>{n++;performance.now()-t<1000?requestAnimationFrame(f):r(n)};f()})),new Promise(r=>setTimeout(()=>r(0),8000))]);
  console.log('aviso ',S,'sem foto',n,'·',q,'quadros/s');ok('tela viva depois da foto '+n,q>3,q)}};
const no=n=>p.locator('.fc-node',{hasText:n}).first(),fo=n=>p.locator('.fcf:not(.fcf-fora)',{hasText:n}).first();
const toca=async l=>{C?await l.tap():await l.click();await p.waitForTimeout(800)};
const caixa=async l=>{const r=await l.boundingBox();return{x:r.x+r.width/2,y:r.y+r.height/2,...{w:r.width,h:r.height}}};
const arr=async(a,b)=>{await p.mouse.move(a.x,a.y);await p.mouse.down();for(let i=1;i<=12;i++){await p.mouse.move(a.x+(b.x-a.x)*i/12,a.y+(b.y-a.y)*i/12);await p.waitForTimeout(16)}};
await foto('1mapa');
// 15 s: a primeira abertura do WebKit numa máquina fria do GitHub atrasa uns segundos (medido 29/12, 3 de 3).
await toca(no('Casa'));{const t0=Date.now(),v=await fo('Ligar para a Ana').waitFor({timeout:15000}).then(()=>true,()=>false);let x;
 if(!v)x=await p.evaluate(()=>new Promise(r=>{let n=0;const t=performance.now(),f=()=>{n++;performance.now()-t<1000?requestAnimationFrame(f):r({quadros:n,visivel:document.visibilityState,folhas:[..._fcFolhas],abertas:[...folderExpanded],classes:[...document.querySelectorAll('.fcf')].map(e=>e.className+' '+e.textContent)})};f()}));
 ok('casa abriu com nota',v,x||(Date.now()-t0+' ms'))}
await toca(no('Reforma da cozinha'));await p.waitForTimeout(500);await foto('2folhas');
ok('5 folhas da reforma',await p.evaluate(()=>_fcUltimoLayout.nos.filter(n=>n.tipo==='folha'&&n.paiId==='f_ref').length)===5);
ok('html escapado',await p.locator('.fcf b').count()===0);
ok('setas',await p.locator('.fc-seta').count()===4,await p.locator('.fc-seta').count());
const vis=await p.evaluate(()=>{const W=innerWidth;return ['f_ref'].map(id=>_fcElems.get(id).getBoundingClientRect()).concat([...document.querySelectorAll('.fcf')].filter(e=>/Medir|Cor da/.test(e.textContent)).map(e=>e.getBoundingClientRect())).every(r=>r.left>=0&&r.right<=W+1&&r.top>=50&&r.bottom<=innerHeight)});ok('pasta e folhas na tela',vis);
const est=n=>p.evaluate(n=>[...document.querySelectorAll('.fcf')].find(e=>e.textContent.includes(n)).className,n);
ok('pedreiro espera',/espera/.test(await est('Marcar o pedreiro')));
const marca=async n=>{await p.evaluate(n=>[...document.querySelectorAll('.fcf')].find(e=>e.textContent.includes(n)).querySelector('.fcf-marca').click(),n);await p.waitForTimeout(500)};
await marca('Marcar o pedreiro');ok('travada avisa',/Antes vem|First comes/.test(await p.locator('#toastMsg').textContent()),await p.locator('#toastMsg').textContent());ok('continua aberta',!/feita/.test(await est('Marcar o pedreiro')));
if(C){const r=await fo('Medir').locator('.fcf-marca').boundingBox();await p.touchscreen.tap(r.x+r.width/2,r.y+r.height/2);await p.waitForTimeout(500)}else await toca(fo('Medir').locator('.fcf-marca'));
ok('concluiu Medir',/feita/.test(await est('Medir')),await p.locator('#toastMsg').textContent());ok('orçamentos livre',!/espera/.test(await est('orçamentos')));
await marca('orçamentos');await marca('azulejo');ok('liberou pedreiro',!/espera/.test(await est('pedreiro')),await p.locator('#toastMsg').textContent());await foto('3fio');
// ligar e círculo
await p.evaluate(()=>{const f=n=>_flCardsVivos().find(c=>c.dataset.sessionName.includes(n)).id;_fcfLigar(f('pedreiro'),f('Medir'))});await p.waitForTimeout(300);ok('círculo barrado',/sempre|forever/.test(await p.locator('#toastMsg').textContent()));
await p.evaluate(()=>{_fcS=.9;_fcX=innerWidth<500?-480:20;_fcAplicarTransform()});
let A=await caixa(fo('Medir').locator('.fcf-elo')),B=await caixa(fo('Cor da parede'));
await arr(A,B);await foto('4puxa');await p.mouse.up();await p.waitForTimeout(600);ok('ligou arrastando',await p.evaluate(()=>{const f=n=>_flCardsVivos().find(c=>c.dataset.sessionName.includes(n));return _fcfDeps(f('Cor da')).includes(f('Medir').dataset.dt)}),await p.locator('#toastMsg').textContent());
await p.locator('#toastUndo').click();await p.waitForTimeout(500);ok('desfez ligação',await p.evaluate(()=>!_flCardsVivos().find(c=>c.dataset.sessionName.includes('Cor da')).dataset.depende));
// modo toque
await toca(fo('Cor da parede').locator('.fcf-elo'));ok('modo ligar',await p.locator('.fcf-aviso').count()===1);if(C)ok('aviso de ligar cabe em até 3 linhas',(await p.locator('.fcf-aviso').boundingBox()).height<80);await foto('5ligar');await p.locator('.fcf-aviso button').click();ok('cancelou',await p.locator('.fcf-aviso').count()===0);
// arrastar para outra pasta
A=await caixa(fo('Cor da parede'));B=await caixa(no('Casa'));if(C)B.x=Math.max(20,B.x);
// aparelho lento: salvar demora meio segundo, e mesmo assim soltar a nota não pode abri-la
await p.evaluate(()=>{const f=saveHistory;saveHistory=function(){const t=performance.now();while(performance.now()-t<600);saveHistory=f;return f.apply(this,arguments)}});
await arr({x:A.x-20,y:A.y},B);if(C)await p.waitForTimeout(700);{const q=await caixa(no('Casa'));await p.mouse.move(q.x,q.y);await p.waitForTimeout(60);const q2=await caixa(no('Casa'));await p.mouse.move(q2.x,q2.y)}await foto('6arrasta');await p.mouse.up();await p.waitForTimeout(700);
const pasta=n=>p.evaluate(n=>_flCardsVivos().find(c=>c.dataset.sessionName.includes(n)).dataset.folder,n);
ok('mudou de pasta',await pasta('Cor da')==='f_casa',await p.locator('#toastMsg').textContent());ok('não abriu janela',await p.locator('.float-window').count()===0);
await p.locator('#toastUndo').click();await p.waitForTimeout(500);ok('desfez mudança',await pasta('Cor da')==='f_ref');
// menu
await fo('azulejo').dispatchEvent('contextmenu',{clientX:200,clientY:300});await p.waitForTimeout(500);ok('menu',await p.locator('.mapa-menu button').count()>=6,await p.locator('.mapa-menu').innerText());await foto('7menu');await p.keyboard.press('Escape');await p.waitForTimeout(300);
// pasta cheia
await p.evaluate(()=>_fcEnquadrar());await toca(no('Ideias do livro'));await p.waitForTimeout(500);await foto('8cheia');ok('teto',await p.evaluate(()=>_fcUltimoLayout.nos.filter(n=>n.paiId==='f_cheia'&&n.tipo==='folha').length)===(C?8:12));
await p.locator('.fcf-lista',{hasText:/mais|more/}).evaluate(e=>e.click());await p.waitForTimeout(600);ok('lista abre',await p.locator('.fc-card-panel.on').count()>0);await p.evaluate(()=>_fcFecharPainel());await p.waitForTimeout(400);
await toca(no('Ideias do livro'));ok('fecha a pasta',await p.evaluate(()=>!_fcUltimoLayout.nos.some(n=>n.paiId==='f_cheia')));
// Trava do WebKit (28/12/2026): animar translate com px e % junto prendia a página.
{let vivo=true,i=0;for(const id of ['f_casa','f_ref','f_cheia','f_ref','f_cheia','f_casa','f_casa','f_ref','f_cheia','f_cheia','f_ref','f_ref']){i++;
  const q=await Promise.race([p.evaluate(id=>new Promise(r=>{const e=_fcElems.get(id);if(e)e.click();setTimeout(()=>{let n=0;const t=performance.now(),f=()=>{n++;performance.now()-t<250?requestAnimationFrame(f):r(n)};f()},450)}),id),new Promise(r=>setTimeout(()=>r(0),8000))]);if(q<2){vivo=false;break}}
 ok('abre e fecha pastas 12 vezes sem travar',vivo,vivo?undefined:'parou na '+i);if(!vivo)throw Error('página presa')
 await p.evaluate(()=>{if(!_fcFolhas.has('f_casa')||!_fcElems.has('f_ref')){_fcFolhas.delete('f_casa');folderExpanded.add('f_casa');_fcFolhas.add('f_casa')}_fcFolhas.add('f_ref');_fcFolhas.delete('f_cheia');_fcRender()});await p.waitForTimeout(600)}
// abrir nota
await p.evaluate(()=>{_fcfMostrar('f_ref')});await p.waitForTimeout(600);await toca(fo('Medir'));ok('abre a nota',await p.locator('.float-window').count()===1);await foto('9nota');
await p.evaluate(()=>fecharFluxograma());await p.waitForTimeout(500);
// salvar e voltar
await p.waitForTimeout(500);await p.reload();await p.waitForTimeout(1800);ok('feito volta depois de recarregar',await p.evaluate(()=>!!_flTodosCards().find(c=>c.dataset.sessionName.includes('Medir'))?.dataset.feito));
// órbita
await p.evaluate(()=>abrirOrbital());await p.waitForTimeout(1500);await limpa();await foto('o1');ok('lua solta',await p.locator('.orb-lua').count()===1);
const vai=async id=>{await p.evaluate(id=>_orbIrPara(id),id);await p.waitForTimeout(1300)};
{const r=await p.locator('#orbOverlay .fc-close-btn').boundingBox(),m=await p.locator('#orbModal').boundingBox();ok('X da Órbita inteiro na tela',r.x+r.width<=m.x+m.width,Math.round(m.x+m.width-r.x-r.width))}
await vai('f_casa');await foto('o2');await vai('f_ref');await foto('o3');ok('5 luas',await p.locator('.orb-lua').count()===5);
const an=await p.evaluate(()=>getComputedStyle(document.querySelector('.orb-luas')).animationName);ok('gira',an==='orbGira');
await p.waitForTimeout(400);{const q=await caixa(p.locator('.orb-lua').first());C?await p.touchscreen.tap(q.x,q.y):await p.mouse.click(q.x,q.y)}await p.waitForTimeout(400);ok('fala',await p.locator('.orb-lua-fala').count()===1);await foto('o4');
if(await p.locator('.orb-lua-fala').count()){const r=await p.locator('.orb-lua-fala').boundingBox();ok('fala na tela',r.x>=0&&r.x+r.width<=(C?390:1280)&&r.y+r.height<=(C?844:800));await p.locator('.orb-lua-fala button').click();await p.waitForTimeout(700);ok('abre da lua',await p.locator('.float-window').count()===1);await p.evaluate(()=>[..._flAbertas].forEach(j=>_flFecharJanela(j.id)));await p.waitForTimeout(400)}
await vai('f_cheia');await foto('o5');ok('teto luas',await p.locator('.orb-lua').count()===(C?8:12));{const nomes=await p.evaluate(()=>{const r=[...document.querySelectorAll('.orb-lua')].map(e=>e.getBoundingClientRect()),f=document.querySelector('.orb-no-foco').getBoundingClientRect();return r.filter(q=>q.left<0||q.right>innerWidth).length});ok('luas na tela',nomes===0,nomes)}
await p.locator('.orb-lua-mais').evaluate(e=>e.click());await p.waitForTimeout(700);ok('mais abre mural',await p.evaluate(()=>_orbMuralAberto));await foto('o6');
await vai('f_vazia');ok('sem luas na vazia',await p.locator('.orb-lua').count()===0);
await p.evaluate(()=>fecharOrbital());
if(lg==='en')console.log('sem tradução:',await p.evaluate(()=>['Puxe até a nota que vem depois','Escolher a nota que vem depois','Antes vem: {x}','Reabrir','Concluir','Concluída','Abrir a nota','Arquivar','Cancelar','Mandar pra lixeira','a nota','Ver em lista','Ligação tirada','📦 Nota arquivada','↩ Nota de volta'].filter(k=>t(k)===k)));
ok('sem erros na tela',er.length===0,er.slice(0,3));
}catch(e){ruim++;console.log('FALHOU',S,'parou:',e.message.slice(0,300))}finally{await Promise.race([b.close(),new Promise(r=>setTimeout(r,5000))])}}
srv.listen(0,async()=>{base='http://localhost:'+srv.address().port+'/index.html',so=process.argv[2];
  const lista=[];(so?[so]:['chromium','webkit']).forEach(m=>lista.push([m,'pc','pt'],[m,'cel','en']));
  await Promise.all(lista.map(x=>roda(...x)));
  srv.close();console.log(ruim?ruim+' problema(s)':'tudo certo');process.exit(ruim?1:0)});
