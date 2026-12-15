const {webkit}=require('playwright-core');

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
      delete el.dataset.quando;el.dataset.sessionName='Nota '+m+'/'+i;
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
  // alguns MARCADOS espalhados, pra a fita do Mês existir
  ['2026-09-03','2026-09-03','2026-09-10','2026-09-18','2026-09-18','2026-09-18'].forEach(function(k,i){
    const el=base.cloneNode(true);el.id='tstmarc_'+i;
    el.dataset.dt=new Date(2026,8,1).toISOString();el.dataset.quando=k;
    el.dataset.tc=String(i%8);el.dataset.sessionName='Marcado '+i;
    lista.appendChild(el);n++;
  });
  return n;
}

(async()=>{
  const b=await webkit.launch();
  const cenas=[
    {arq:'ano_desktop_claro',  w:1280,h:860,tema:'light',visao:'ano', cor:false},
    {arq:'ano_desktop_escuro', w:1280,h:860,tema:'dark', visao:'ano', cor:false},
    {arq:'sem_desktop_claro',  w:1280,h:860,tema:'light',visao:'sem', cor:false},
    {arq:'sem_desktop_escuro', w:1280,h:860,tema:'dark', visao:'sem', cor:false},
    {arq:'ano_desktop_porcor', w:1280,h:860,tema:'light',visao:'ano', cor:true},
    {arq:'ano_360_claro',      w:360, h:740,tema:'light',visao:'ano', cor:false},
    {arq:'ano_360_escuro',     w:360, h:740,tema:'dark', visao:'ano', cor:false},
    {arq:'sem_360_claro',      w:360, h:740,tema:'light',visao:'sem', cor:false},
    {arq:'mes_360_claro',      w:360, h:740,tema:'light',visao:'mes', cor:false}
  ];
  for(const c of cenas){
    const ctx=await b.newContext({viewport:{width:c.w,height:c.h}});
    const p=await ctx.newPage();
    await p.goto('http://localhost:8010/index.html',{waitUntil:'load'});
    await p.waitForTimeout(1400);
    try{await p.getByText('Pular',{exact:true}).click({timeout:2500})}catch(e){}
    await p.waitForTimeout(700);
    await p.evaluate(semear);
    await p.evaluate(function(c){
      document.documentElement.setAttribute('data-theme',c.tema);
      _calPrefs.anoCor=c.cor;
      abrirCalendario();
      if(c.visao==='sem')_calAbrirSemestre();
      if(c.visao==='ano')_calAbrirAno();
      _calHoje();
      if(c.visao!=='mes')document.getElementById('calDica').classList.add('cal-dica-off');
    },c);
    await p.waitForTimeout(600);
    await p.screenshot({path:'scratchpad/f3_'+c.arq+'.png'});
    await ctx.close();
    console.log('gerado f3_'+c.arq+'.png');
  }
  await b.close();
})().catch(e=>{console.error(e.stack);process.exit(1)});
