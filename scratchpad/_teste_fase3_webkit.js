const {webkit,chromium}=require('playwright-core');

function semear(){
  const lista=document.getElementById('cardsList');
  const base=document.querySelector('#cardsList .card');
  if(!base)return 0;
  const plano=[[0,6],[1,3],[2,22],[3,14],[4,0],[5,9],[6,31],[7,18],[8,26],[9,4],[10,0],[11,11]];
  let n=0,seed=7;
  const rnd=()=>{seed=(seed*1103515245+12345)%2147483648;return seed/2147483648};
  plano.forEach(function(p){
    const m=p[0],qtd=p[1];
    for(let i=0;i<qtd;i++){
      const d=1+Math.floor(rnd()*28);
      const el=base.cloneNode(true);el.id='tst_'+m+'_'+i;
      el.dataset.dt=new Date(2026,m,d,9+(i%10),0,0).toISOString();
      if(rnd()<0.55)el.dataset.tc=String(Math.floor(rnd()*8));else delete el.dataset.tc;
      delete el.dataset.quando;el.dataset.sessionName='Teste '+m+'/'+i;
      lista.appendChild(el);n++;
    }
  });
  for(let i=0;i<17;i++){
    const el=base.cloneNode(true);el.id='tstpico_'+i;
    el.dataset.dt=new Date(2026,8,15,8+i%12,0,0).toISOString();
    el.dataset.tc='3';delete el.dataset.quando;el.dataset.sessionName='Pico '+i;
    lista.appendChild(el);n++;
  }
  const hj=new Date();
  for(let i=0;i<9;i++){
    const el=base.cloneNode(true);el.id='tsthoje_'+i;
    el.dataset.dt=new Date(hj.getFullYear(),hj.getMonth(),hj.getDate(),8+i,0,0).toISOString();
    el.dataset.tc='1';delete el.dataset.quando;el.dataset.sessionName='Hoje '+i;
    lista.appendChild(el);n++;
  }
  return n;
}

function testar(){
  const L=[];
  const T=(n,ok,x)=>L.push((ok?'OK   ':'FALHA ')+n+(x?' — '+x:''));
  const tit=()=>document.getElementById('calTituloTxt').textContent;
  const zoom=()=>document.getElementById('calZoom');
  abrirCalendario();
  T('abre no Mes',_calVisao==='mes');
  zoom().click();T('Mes -> Semestre',_calVisao==='sem',tit());
  T('6 mini-meses',[].filter.call(document.querySelectorAll('#calMini .cal-mm'),e=>e.style.display!=='none').length===6);
  zoom().click();T('Semestre -> Ano',_calVisao==='ano',tit());
  T('12 mini-meses',[].filter.call(document.querySelectorAll('#calMini .cal-mm'),e=>e.style.display!=='none').length===12);
  T('botao desabilitado no Ano',zoom().disabled===true);
  _calAndar(-1);T('seta = ano anterior',tit()==='2025');
  _calHoje();T('Hoje volta pro ano de agora',tit()===String(new Date().getFullYear()));
  document.querySelector('#calMini .cal-mm[data-mes="2"]').click();
  T('tocar em marco abre o Mes',_calVisao==='mes'&&_calFoco.getMonth()===2);
  _calAbrirSemestre();_calAndar(-1);
  T('semestre anterior',_calSemFoco===1&&_calAnoFoco===2025,tit());
  _calHoje();T('Hoje no Semestre',_calAnoFoco===new Date().getFullYear());
  const host=document.getElementById('calMini');
  _calAbrirAno();_calHoje();
  const q=host.querySelector('.cal-q').getBoundingClientRect();
  const alvo=host.querySelector('.cal-mm').getBoundingClientRect();
  T('quadradinho quadrado',Math.abs(q.width-q.height)<0.6,q.width.toFixed(1)+'x'+q.height.toFixed(1));
  T('aspect-ratio nao colapsou',q.height>4,q.height.toFixed(1)+'px');
  T('alvo de toque do mes >= 44px',alvo.width>=44&&alvo.height>=44,alvo.width.toFixed(0)+'x'+alvo.height.toFixed(0));
  T('ano cabe sem rolar',host.scrollHeight<=Math.ceil(host.getBoundingClientRect().height)+1,
    host.scrollHeight+'/'+Math.round(host.getBoundingClientRect().height));
  T('504 quadradinhos',document.querySelectorAll('#calMini .cal-q').length===504);
  T('legenda visivel',document.getElementById('calLegenda').getBoundingClientRect().height>8);
  const esc=_calEscadaVolume();
  T('escada resolvida',esc.length===5&&/^rgba/.test(esc[1]),String(esc[1]));
  const tx=document.getElementById('calTituloTxt');
  T('titulo do Ano nao cortado',tx.scrollWidth<=tx.clientWidth+1,tx.textContent);
  _calAbrirSemestre();
  const tx2=document.getElementById('calTituloTxt');
  T('titulo do Semestre nao cortado',tx2.scrollWidth<=tx2.clientWidth+1,tx2.textContent);
  _calAbrirMesDoMini(new Date().getMonth(),null);
  const tx3=document.getElementById('calTituloTxt');
  T('titulo do Mes nao cortado',tx3.scrollWidth<=tx3.clientWidth+1,tx3.textContent);
  const cel=document.querySelector('#calGrade .cal-cel').getBoundingClientRect();
  T('celula do Mes >= 44px de largura',cel.width>=44,cel.width.toFixed(1)+'x'+cel.height.toFixed(1));
  return L.join('\n');
}

(async()=>{
  const alvos=[['webkit',webkit]];
  const telas=[{width:1280,height:860,rot:'desktop'},{width:360,height:740,rot:'360px'}];
  let falhas=0;
  for(const [nome,tipo] of alvos){
    const b=await tipo.launch();
    for(const vp of telas){
      const ctx=await b.newContext({viewport:{width:vp.width,height:vp.height}});
      const p=await ctx.newPage();
      const erros=[];
      p.on('console',m=>{if(m.type()==='error')erros.push(m.text())});
      p.on('pageerror',e=>erros.push('PAGEERROR: '+e.message));
      await p.goto('http://localhost:8010/index.html',{waitUntil:'load'});
      await p.waitForTimeout(1400);
      // a tela de abertura fica POR CIMA em contexto novo — sem pular ela, o
      // screenshot sai preto e o teste visual não existe
      try{await p.getByText('Pular',{exact:true}).click({timeout:2500})}catch(e){}
      await p.waitForTimeout(700);
      const n=await p.evaluate(semear);
      const r=await p.evaluate(testar);
      falhas+=(r.match(/FALHA/g)||[]).length;
      console.log('\n=== '+nome+' · '+vp.rot+' ('+vp.width+'x'+vp.height+') · '+n+' cards ===');
      console.log(r);
      console.log('erros de console: '+(erros.length?erros.join(' | '):'nenhum'));
      falhas+=erros.length;
      await p.evaluate(()=>{_calAbrirAno();_calHoje();document.getElementById('calDica').classList.add('cal-dica-off')});
      await p.waitForTimeout(500);
      await p.screenshot({path:'scratchpad/fase3_'+nome+'_'+vp.rot+'.png'});
      await ctx.close();
    }
    await b.close();
  }
  console.log('\nTOTAL DE FALHAS: '+falhas);
})().catch(e=>{console.error('ERRO',e.stack);process.exit(1)});
