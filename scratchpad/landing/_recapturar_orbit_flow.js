/* Recaptura Órbita (com 15 notas na pasta Work, mural aberto) e Fluxograma
   (com cards flutuantes reais em cima do mapa) — pedido do Rafa (10/09):
   as duas telas pareciam "pobres" porque só mostravam contagem de pasta,
   sem notas de verdade visíveis. Mesma base de dados de _capturar_vitrine.js,
   Work engordada de 2 pra 15 notas. Não altera o app — só o dirige. */
const {chromium}=require('playwright-core');
const path=require('path');
const OUT=path.join(__dirname,'shots');
const URL_APP='http://localhost:8010/index.html';

const DEMO=`(()=>{
  const work=_mapaNovaPasta(null,'Work');
  const syncs=_mapaNovaPasta(work.id,'Team syncs');
  const clients=_mapaNovaPasta(work.id,'Client calls');
  const inter=_mapaNovaPasta(null,'Interviews');
  const health=_mapaNovaPasta(null,'Health');
  const ideas=_mapaNovaPasta(null,'Ideas');
  _mapaNovaPasta(ideas.id,'Podcast');
  activeFolderId=null;saveFolders();renderFolders();

  const hoje=new Date();
  const D=(dia,h,m)=>new Date(hoje.getFullYear(),hoje.getMonth(),dia,h,m,0).toISOString();

  const notas=[
    ['Voice memo — Monday planning',"Three things that actually matter this week. First, ship the export flow. Second, call Northwind back before Thursday. Third, block two hours Wednesday for the pricing rewrite.",work.id,7,17,9,12],
    ['Product spec — offline mode',"The app should keep working with the network off. Everything typed lives on the device first and syncs later, never the other way around.",work.id,1,12,14,40],
    ['Sprint retro — what slowed us down',"Too many context switches mid-sprint. Next time, no new tickets land on anyone already carrying two.",work.id,7,16,11,5],
    ['Pricing page rewrite — first pass',"Led with the outcome, not the feature list. Cut the comparison table to three rows — nobody read all nine.",work.id,6,20,15,30],
    ['Bug triage — export flow edge case',"Empty folder exports a zero-byte file with no message. Small fix, ships this week.",work.id,5,13,10,50],
    ['API rate limits — decision needed',"Groq free tier caps at 30 req/min. Fine for now — revisit if usage triples.",work.id,4,15,17,15],
    ['Design review — new empty states',"The blank list looked broken, not empty. Added one line explaining what goes there.",work.id,3,18,13,0],
    ['Hiring — backend round 2 notes',"Strong on system design, thin on postmortems. Ask about the outage story next round.",work.id,2,21,16,45],
    ['Roadmap Q3 — what we are cutting',"Cutting the analytics dashboard. Nobody asked for it twice.",work.id,1,14,9,30],
    ['Feature request pattern — three customers, same ask',"Bulk export by date range, unprompted, three separate calls this month. Worth building.",work.id,0,11,14,10],
    ['Standup — Tuesday blockers',"Migration script needs a review before Saturday's window. Sam has time this afternoon.",work.id,7,9,9,5],
    ['Migration checklist — before Saturday',"Backup first, dry run on staging, twenty-minute window, post in the channel after.",work.id,6,17,18,20],
    ['Postmortem — Friday outage',"Root cause: unbounded memory on a two-gigabyte upload. Load test added, ships with the fix.",work.id,5,19,10,0],
    ['1:1 notes — career chat',"Wants more ownership on the export flow end to end, not just backend. Good fit for Q4.",work.id,4,10,15,40],
    ['Demo prep — investor walkthrough',"Lead with the folder view, not the settings screen. Keep it under six minutes.",work.id,3,16,12,25]
  ];
  notas.forEach(n=>{ addCard(n[1],null,0,'texto','whisper',true,null,D(n[4],n[5],n[6]),[],n[0],'livre',false,n[2]); });
  const porNome=n=>[...document.querySelectorAll('#cardsList .card')].find(c=>c.dataset.sessionName===n);
  notas.forEach(n=>{const c=porNome(n[0]);if(c&&n[3]!==null)c.dataset.tc=String(n[3]);});

  const U=(spk,txt,ini,dur)=>({speaker:spk,text:txt,start:ini,end:ini+dur});
  let tt=0;const seq=(spk,txt,dur)=>{const u=U(spk,txt,tt,dur);tt+=dur;return u};
  tt=0;
  const reuniao=[
    seq('A',"Alright, quick round. Priya, where are we on the export flow?",4),
    seq('B',"Backend is done and deployed to staging. What is missing is the empty state.",8),
    seq('C',"I can take it if Priya is on the migration.",5),
    seq('A',"Do that. Sam, what happened with the Northwind pilot?",4)
  ];
  addDiarCard(reuniao,{A:'Alex',B:'Priya',C:'Sam'},0,'whisper',true,null,D(hoje.getDate()>4?hoje.getDate()-2:8,10,0),[],'Monday team sync','reuniao',false,'bolhas',syncs.id);
  tt=0;
  const entrevista=[
    seq('A',"Thanks for making time. Tell me about a system you built that broke in production.",6),
    seq('B',"The queue we wrote for image processing. It worked until a customer uploaded a two-gigabyte file.",11)
  ];
  addDiarCard(entrevista,{A:'Dana (hiring)',B:'Marcus (candidate)'},0,'whisper',true,null,D(hoje.getDate()>6?hoje.getDate()-4:11,15,30),[],'Interview — backend engineer','entrevista',false,'bolhas',inter.id);
  tt=0;
  const consulta=[
    seq('A',"How have the mornings been since we changed the dose?",4),
    seq('B',"Better. The dizziness is mostly gone.",5)
  ];
  addDiarCard(consulta,{A:'Dr. Patel',B:'Jordan'},0,'whisper',true,null,D(hoje.getDate()>2?hoje.getDate()-1:14,9,15),[],'Follow-up appointment','consulta',false,'roteiro',health.id);

  saveHistory&&saveHistory();
  renderFolders();
  window._vIds={work:work.id,clients:clients.id,inter:inter.id,health:health.id,ideas:ideas.id};
  window._vCard=function(nome){return porNome(nome)?.id};
  return work.id;
})()`;

(async()=>{
  const EXE=path.join(process.env.LOCALAPPDATA,'ms-playwright','chromium-1232','chrome-win64','chrome.exe');
  const b=await chromium.launch({executablePath:require('fs').existsSync(EXE)?EXE:undefined});
  const ctx=await b.newContext({viewport:{width:1440,height:900},deviceScaleFactor:1.5,locale:'en-US'});
  const p=await ctx.newPage();
  p.on('console',m=>{if(m.type()==='error')console.log('  [console]',m.text().slice(0,160))});
  await p.goto(URL_APP,{waitUntil:'load'});
  await p.evaluate(()=>{
    localStorage.clear();
    localStorage.setItem('vox_lang','en');
    localStorage.setItem('vox_theme','dark');
    localStorage.setItem('vox_onboarded','1');
    localStorage.setItem('vox_welcomed','1');
    localStorage.setItem('vox_intro_seen','1');
    localStorage.setItem('vox_mic_granted','1');
    localStorage.setItem('vox_convite_dispensado','1');
    localStorage.setItem('vox_lembrete_backup_off','1');
    localStorage.setItem('vox_persist_solicitado','1');
    localStorage.setItem('vox_view','list');
  });
  await p.goto(URL_APP,{waitUntil:'load'});
  await p.waitForTimeout(1500);
  const workId=await p.evaluate(DEMO);
  console.log('work id:',workId);
  await p.waitForTimeout(600);

  // ── Órbita: dentro de Work, mural aberto — agora com 15 notas ──
  await p.evaluate(()=>{ abrirOrbital(); });
  await p.waitForTimeout(1000);
  await p.evaluate(()=>{ _orbIrPara(window._vIds.work); });
  await p.waitForTimeout(700);
  await p.evaluate(()=>{ _orbAbrirMural(window._vIds.work); });
  await p.waitForTimeout(900);
  await p.evaluate(()=>{ try{_orbEnquadrar()}catch(e){} });
  await p.waitForTimeout(700);
  await p.screenshot({path:path.join(OUT,'03-orbit.png')});
  await p.screenshot({path:path.join(OUT,'03-orbit.jpg'),type:'jpeg',quality:86});
  console.log('gerado 03-orbit (15 notas em Work, mural aberto)');

  // ── Fecha a órbita antes de abrir o fluxograma ──
  await p.evaluate(()=>{ try{fecharOrbital()}catch(e){} });
  await p.waitForTimeout(500);

  // ── Fluxograma: árvore + 2 cards flutuantes reais por cima ──
  await p.evaluate(()=>{ abrirFluxograma(); });
  await p.waitForTimeout(1200);
  await p.evaluate(()=>{ try{_fcEnquadrar()}catch(e){} });
  await p.waitForTimeout(500);
  await p.evaluate(()=>{
    const id1=window._vCard('Sprint retro — what slowed us down');
    const id2=window._vCard('Feature request pattern — three customers, same ask');
    if(id1)_flAbrirCard(id1,null,null);
    if(id2)_flAbrirCard(id2,null,null);
  });
  await p.waitForTimeout(900);
  await p.screenshot({path:path.join(OUT,'04-flow.png')});
  await p.screenshot({path:path.join(OUT,'04-flow.jpg'),type:'jpeg',quality:86});
  console.log('gerado 04-flow (com cards flutuantes)');

  await b.close();
})().catch(e=>{console.error(e.stack);process.exit(1)});
