/* Recaptura SÓ a órbita (03-orbit), agora dentro da pasta "Work" com o
   painel de cards (mural) aberto do lado — pedido do Rafa (10/09): mostrar
   "vários cardizinhos no nosso estilo" junto com os grupos orbitando, não
   só os balões de pasta vazios. Mesma população de dados de
   _capturar_vitrine.js (copiada aqui pra não arriscar mexer no script já
   aprovado das outras 7 capturas). */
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
    ['Voice memo — Monday planning',"Three things that actually matter this week. First, ship the export flow: it is 80% done and the last 20% is copy, not code. Second, call Northwind back before Thursday, they asked twice already. Third, block two hours on Wednesday morning for the pricing page rewrite — no meetings, no Slack.",work.id,7,17,9,12],
    ['Product spec — offline mode',"The app should keep working with the network off. Everything the user typed lives on the device first and syncs later, never the other way around. If a recording fails to upload we keep the audio and retry quietly instead of throwing an error at someone who is in the middle of a meeting.",work.id,1,12,14,40],
    ['Client call recap — Northwind',"Alex from Northwind wants the pilot extended by a month. Budget is approved on their side, so the only blocker is our onboarding doc. Sam offered to write it. Next check-in is in two weeks and they asked for a short written summary before it.",clients.id,3,9,16,5],
    ['Reading notes — attention',"The chapter argues that focus is not a personality trait, it is a schedule. You do not become a deep worker by wanting it; you become one by protecting the same two hours every day until nobody bothers to ask for them anymore.",ideas.id,5,21,10,30],
    ['Podcast ep. 14 — raw take',"Intro is too long. Cut everything before the part where Sam explains why they left the agency — that is the actual hook. Keep the tangent about the broken microphone, it is the funniest thing in the episode and it lands better after the serious part.",ideas.id,2,19,18,55],
    ['Lecture — intro to statistics',"A confidence interval does not say there is a 95% chance the true value is in this range. It says that if you repeated the whole experiment many times, 95% of the intervals you built that way would contain it. Almost everyone gets this backwards, including me until last week.",ideas.id,6,14,11,20],
    ['Errands and groceries',"Olive oil, coffee, the good bread from the corner place. Pick up the package before six. Call the landlord about the kitchen tap — it has been dripping since Sunday and it is getting worse.",'',null,26,8,45],
    ['Pharmacy instructions',"One tablet in the morning with food, one at night. Skip the evening dose if there is any dizziness and write down the day it happened. Blood pressure once a week, same time of day, always sitting down.",health.id,0,23,19,10]
  ];
  notas.forEach(n=>{ addCard(n[1],null,0,'texto','whisper',true,null,D(n[4],n[5],n[6]),[],n[0],'livre',false,n[2]); });
  const porNome=n=>[...document.querySelectorAll('#cardsList .card')].find(c=>c.dataset.sessionName===n);
  notas.forEach(n=>{const c=porNome(n[0]);if(c&&n[3]!==null)c.dataset.tc=String(n[3]);});

  const U=(spk,txt,ini,dur)=>({speaker:spk,text:txt,start:ini,end:ini+dur});
  let tt=0;const seq=(spk,txt,dur)=>{const u=U(spk,txt,tt,dur);tt+=dur;return u};
  tt=0;
  const reuniao=[
    seq('A',"Alright, quick round. Priya, where are we on the export flow?",4),
    seq('B',"Backend is done and deployed to staging. What is missing is the empty state — right now if you export a folder with nothing in it you get a zero-byte file and no message.",11),
    seq('A',"That is the kind of thing people report as data loss. Can we ship a message this week?",6),
    seq('B',"Yes, it is an afternoon of work.",3),
    seq('C',"I can take it if Priya is on the migration. I already have that file open.",5),
    seq('A',"Do that. Sam, what happened with the Northwind pilot?",4),
    seq('C',"They want another month. Their budget is approved, so the only thing holding it up is our onboarding doc, which does not exist yet.",9),
    seq('A',"Write the short version first. Two pages, screenshots, no theory. We can make it pretty after they say yes.",7),
    seq('B',"One more thing before we close. The migration script needs a maintenance window on Saturday, about twenty minutes.",8),
    seq('A',"Saturday morning is fine. Post it in the channel so nobody is surprised.",5)
  ];
  addDiarCard(reuniao,{A:'Alex',B:'Priya',C:'Sam'},0,'whisper',true,null,D(hoje.getDate()>4?hoje.getDate()-2:8,10,0),[],'Monday team sync','reuniao',false,'bolhas',syncs.id);
  tt=0;
  const entrevista=[
    seq('A',"Thanks for making time. Tell me about a system you built that broke in production.",6),
    seq('B',"The queue we wrote for image processing. It worked perfectly until a customer uploaded a two-gigabyte file and one worker held the whole thing in memory.",11),
    seq('A',"What did you do in the first ten minutes?",3),
    seq('B',"Stopped the bleeding. I capped the upload size at the edge so nothing new could come in, then restarted the workers. The real fix — streaming instead of buffering — took three days, but the site was back in about fifteen minutes.",14),
    seq('A',"And what did you change so it could not happen again?",4),
    seq('B',"We added a load test with a deliberately absurd file. It runs on every deploy. It is not clever, but it would have caught this one.",9),
    seq('A',"Last question. What do you want to be doing that you are not doing today?",5),
    seq('B',"Talking to the people who use the thing. I have shipped features for two years based on tickets written by someone else.",8)
  ];
  addDiarCard(entrevista,{A:'Dana (hiring)',B:'Marcus (candidate)'},0,'whisper',true,null,D(hoje.getDate()>6?hoje.getDate()-4:11,15,30),[],'Interview — backend engineer','entrevista',false,'bolhas',inter.id);
  tt=0;
  const consulta=[
    seq('A',"How have the mornings been since we changed the dose?",4),
    seq('B',"Better. The dizziness is mostly gone. It came back once, last Tuesday, right after I stood up too fast.",8),
    seq('A',"Once in three weeks is what I hoped for. Are you still taking it with food?",5),
    seq('B',"Every morning, yes. The evening one I sometimes take late, around eleven.",5),
    seq('A',"Try to move that earlier — nine, if you can. Same gap between doses matters more than the exact hour.",7),
    seq('B',"Should I keep writing the readings down?",3),
    seq('A',"Please do. Once a week, sitting, same time of day. Bring the list next time and we will decide about the dose then.",9),
    seq('B',"And the walking?",2),
    seq('A',"Keep it. Thirty minutes, most days. That is doing more for these numbers than anything I prescribe.",7)
  ];
  addDiarCard(consulta,{A:'Dr. Patel',B:'Jordan'},0,'whisper',true,null,D(hoje.getDate()>2?hoje.getDate()-1:14,9,15),[],'Follow-up appointment','consulta',false,'roteiro',health.id);

  saveHistory&&saveHistory();
  renderFolders();
  window._vIds={work:work.id,clients:clients.id,inter:inter.id,health:health.id,ideas:ideas.id};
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
  console.log('gerado 03-orbit (dentro de Work, mural aberto)');
  await b.close();
})().catch(e=>{console.error(e.stack);process.exit(1)});
