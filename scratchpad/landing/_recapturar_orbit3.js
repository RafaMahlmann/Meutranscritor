/* Recaptura SÓ a órbita (03-orbit) — pedido do Rafa (10/09): o anel em
   volta de "Work" tinha só 2 balões (Team syncs, Client calls) e ficou
   pobre perto do painel de cards, que ele gostou. Acrescenta mais 5
   subpastas (Design, QA, Onboarding, Marketing, Support), cada uma com
   1 nota, só pra encher o anel — as 15 notas direto em Work continuam
   as mesmas (não mexer no que já foi aprovado). Não toca no Fluxograma. */
const {chromium}=require('playwright-core');
const path=require('path');
const OUT=path.join(__dirname,'shots');
const URL_APP='http://localhost:8010/index.html';

const DEMO=`(()=>{
  const work=_mapaNovaPasta(null,'Work');
  const syncs=_mapaNovaPasta(work.id,'Team syncs');
  const clients=_mapaNovaPasta(work.id,'Client calls');
  const design=_mapaNovaPasta(work.id,'Design');
  const qa=_mapaNovaPasta(work.id,'QA');
  const onboarding=_mapaNovaPasta(work.id,'Onboarding');
  const marketing=_mapaNovaPasta(work.id,'Marketing');
  const support=_mapaNovaPasta(work.id,'Support');
  const inter=_mapaNovaPasta(null,'Interviews');
  const health=_mapaNovaPasta(null,'Health');
  const ideas=_mapaNovaPasta(null,'Ideas');
  const podcast=_mapaNovaPasta(ideas.id,'Podcast');
  activeFolderId=null;saveFolders();renderFolders();

  const hoje=new Date();
  const D=(dia,h,m)=>new Date(hoje.getFullYear(),hoje.getMonth(),dia,h,m,0).toISOString();

  const notas=[
    ['Voice memo — Monday planning',"Three things that actually matter this week. First, ship the export flow. Second, call Northwind back before Thursday.",work.id,7,17,9,12],
    ['Product spec — offline mode',"The app should keep working with the network off.",work.id,1,12,14,40],
    ['Sprint retro — what slowed us down',"Too many context switches mid-sprint. Next time, no new tickets land on anyone already carrying two.",work.id,7,16,11,5],
    ['Pricing page rewrite — first pass',"Led with the outcome, not the feature list.",work.id,6,20,15,30],
    ['Bug triage — export flow edge case',"Empty folder exports a zero-byte file with no message.",work.id,5,13,10,50],
    ['API rate limits — decision needed',"Groq free tier caps at 30 req/min. Fine for now.",work.id,4,15,17,15],
    ['Roadmap Q3 — what we are cutting',"Cutting the analytics dashboard.",work.id,1,14,9,30],
    ['Feature request pattern — three customers, same ask',"Bulk export by date range, unprompted, three separate calls this month. Worth building.",work.id,0,11,14,10],
    ['Standup — Tuesday blockers',"Migration script needs a review before Saturday's window.",work.id,7,9,9,5],
    ['Migration checklist — before Saturday',"Backup first, dry run on staging.",work.id,6,17,18,20],
    ['1:1 notes — career chat',"Wants more ownership on the export flow end to end.",work.id,4,10,15,40],
    ['Demo prep — investor walkthrough',"Lead with the folder view, not the settings screen.",work.id,3,16,12,25],
    ['Client call recap — Northwind',"Alex wants the pilot extended by a month. Budget is approved on their side.",clients.id,3,9,16,5],
    ['Podcast ep. 14 — raw take',"Intro is too long. Cut everything before the part where Sam explains why they left.",podcast.id,2,19,18,55],
    ['Design system audit — button states',"Hover and disabled states are inconsistent across three screens. Worth a single pass.",design.id,2,14,10,20],
    ['Regression pass — export flow',"Ran the full suite against the new empty-state fix. Clean.",qa.id,1,17,15,0],
    ['New hire checklist — week one',"Accounts, repo access, first pairing session booked for Wednesday.",onboarding.id,3,10,9,45],
    ['Launch copy — first draft',"Led with the outcome, not the feature list. Same note the pricing team made.",marketing.id,4,13,11,30],
    ['Ticket patterns — this week',"Three tickets about the same export edge case — same one already in the fix queue.",support.id,0,16,14,50],
    ['Hiring — backend round 2 notes',"Strong on system design, thin on postmortems.",work.id,2,21,16,45],
    ['Design review — new empty states',"The blank list looked broken, not empty.",work.id,3,18,13,0],
    ['Postmortem — Friday outage',"Root cause: unbounded memory on a two-gigabyte upload.",work.id,5,19,10,0]
  ];
  notas.forEach(n=>{ addCard(n[1],null,0,'texto','whisper',true,null,D(n[4],n[5],n[6]),[],n[0],'livre',false,n[2]); });
  const porNome=n=>[...document.querySelectorAll('#cardsList .card')].find(c=>c.dataset.sessionName===n);
  notas.forEach(n=>{const c=porNome(n[0]);if(c&&n[3]!==null)c.dataset.tc=String(n[3]);});

  const U=(spk,txt,ini,dur)=>({speaker:spk,text:txt,start:ini,end:ini+dur});
  let tt=0;const seq=(spk,txt,dur)=>{const u=U(spk,txt,tt,dur);tt+=dur;return u};
  tt=0;
  const reuniao=[seq('A',"Alright, quick round. Priya, where are we on the export flow?",4),seq('B',"Backend is done, staging is live.",4)];
  addDiarCard(reuniao,{A:'Alex',B:'Priya'},0,'whisper',true,null,D(hoje.getDate()>4?hoje.getDate()-2:8,10,0),[],'Monday team sync','reuniao',false,'bolhas',syncs.id);
  tt=0;
  const entrevista=[seq('A',"Tell me about a system you built that broke in production.",5),seq('B',"The image processing queue.",4)];
  addDiarCard(entrevista,{A:'Dana',B:'Marcus'},0,'whisper',true,null,D(hoje.getDate()>6?hoje.getDate()-4:11,15,30),[],'Interview — backend engineer','entrevista',false,'bolhas',inter.id);
  tt=0;
  const consulta=[seq('A',"How have the mornings been since we changed the dose?",4),seq('B',"Better.",2)];
  addDiarCard(consulta,{A:'Dr. Patel',B:'Jordan'},0,'whisper',true,null,D(hoje.getDate()>2?hoje.getDate()-1:14,9,15),[],'Follow-up appointment','consulta',false,'roteiro',health.id);

  saveHistory&&saveHistory();
  renderFolders();
  return work.id;
})()`;

(async()=>{
  const EXE=path.join(process.env.LOCALAPPDATA,'ms-playwright','chromium-1232','chrome-win64','chrome.exe');
  const b=await chromium.launch({executablePath:require('fs').existsSync(EXE)?EXE:undefined});
  const ctx=await b.newContext({viewport:{width:1440,height:900},deviceScaleFactor:1.5,locale:'en-US'});
  const p=await ctx.newPage();
  p.on('console',m=>console.log('  [console]',m.text().slice(0,300)));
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

  await p.evaluate(()=>{ abrirOrbital(); });
  await p.waitForTimeout(1000);
  await p.evaluate((wid)=>{ _orbIrPara(wid); }, workId);
  await p.waitForTimeout(700);
  await p.evaluate((wid)=>{ _orbAbrirMural(wid); }, workId);
  await p.waitForTimeout(900);
  await p.evaluate(()=>{ try{_orbEnquadrar()}catch(e){} });
  await p.waitForTimeout(1500);
  // _orbEnquadrar() enquadra o CANVAS inteiro, sem saber que o painel de
  // cards cobre boa parte da esquerda — com 7 satélites, alguns caem atrás
  // do painel. Mede a posição de verdade de cada bolha e do painel, e
  // calcula o translate/scale exatos pra caber tudo do lado livre.
  // O painel ainda cresce de largura depois desse ponto (medido: right
  // muda de ~625 pra ~870 CSS px entre a medição e o print final) — em vez
  // de perseguir esse alvo móvel, aplico uma redução bem generosa e
  // desloco bem pra direita, com folga de sobra pro painel crescer.
  await p.evaluate(()=>{
    _orbCamX+=330; _orbCamY-=20; _orbCamS*=0.58; _orbCamSManual=true; _orbAplicarCam();
  });
  await p.waitForTimeout(1400);
  await p.screenshot({path:path.join(OUT,'03-orbit.png')});
  await p.screenshot({path:path.join(OUT,'03-orbit.jpg'),type:'jpeg',quality:86});
  console.log('gerado 03-orbit (7 subpastas em orbita, 15 notas no painel)');

  await b.close();
})().catch(e=>{console.error(e.stack);process.exit(1)});
