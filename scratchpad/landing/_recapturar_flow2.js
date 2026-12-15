/* Recaptura SÓ o fluxograma (04-flow) — a v1 abriu 2 cards flutuantes em
   tamanho de edição e eles tomaram a tela inteira, escondendo a árvore.
   Desta vez: 1 card só, redimensionado e posicionado num canto vazio do
   canvas, pra árvore inteira continuar visível ao lado. */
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
    ['Design review — new empty states',"The blank list looked broken, not empty.",work.id,3,18,13,0],
    ['Hiring — backend round 2 notes',"Strong on system design, thin on postmortems.",work.id,2,21,16,45],
    ['Roadmap Q3 — what we are cutting',"Cutting the analytics dashboard.",work.id,1,14,9,30],
    ['Feature request pattern — three customers, same ask',"Bulk export by date range, unprompted, three separate calls this month. Worth building.",work.id,0,11,14,10],
    ['Standup — Tuesday blockers',"Migration script needs a review before Saturday's window.",work.id,7,9,9,5],
    ['Migration checklist — before Saturday',"Backup first, dry run on staging.",work.id,6,17,18,20],
    ['Postmortem — Friday outage',"Root cause: unbounded memory on a two-gigabyte upload.",work.id,5,19,10,0],
    ['1:1 notes — career chat',"Wants more ownership on the export flow end to end.",work.id,4,10,15,40],
    ['Demo prep — investor walkthrough',"Lead with the folder view, not the settings screen.",work.id,3,16,12,25],
    ['Client call recap — Northwind',"Alex wants the pilot extended by a month. Budget is approved on their side.",clients.id,3,9,16,5],
    ['Podcast ep. 14 — raw take',"Intro is too long. Cut everything before the part where Sam explains why they left.",podcast.id,2,19,18,55]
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
  window._vCard=function(nome){return porNome(nome)?.id};
  return work.id;
})()`;

(async()=>{
  const EXE=path.join(process.env.LOCALAPPDATA,'ms-playwright','chromium-1232','chrome-win64','chrome.exe');
  const b=await chromium.launch({executablePath:require('fs').existsSync(EXE)?EXE:undefined});
  const ctx=await b.newContext({viewport:{width:1440,height:900},deviceScaleFactor:1.5,locale:'en-US'});
  const p=await ctx.newPage();
  p.on('console',m=>{console.log('  [console]',m.text().slice(0,300))});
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
  await p.waitForTimeout(600);

  await p.evaluate(()=>{ abrirFluxograma(); });
  await p.waitForTimeout(1200);
  await p.evaluate(()=>{ try{_fcEnquadrar()}catch(e){} });
  await p.waitForTimeout(600);

  // Painel fixo de cards (igual ao mural da Órbita, não janela arrastável):
  // clicar no nó "Work" já abre isso sozinho via _fcNodeClick — chamando a
  // função direto, sem precisar simular o clique.
  await p.evaluate((wid)=>{ _fcListarCards(wid, 'Work'); }, workId);
  await p.waitForTimeout(500);
  // Defesa: garante que nenhuma janela flutuante de edição ficou aberta
  // por baixo do painel (encontrada por acidente na captura anterior).
  await p.evaluate(()=>{
    document.querySelectorAll('.float-window').forEach(w=>w.remove());
    const layer=document.getElementById('floatLayer');
    if(layer)layer.classList.remove('on');
    // Só a bolha de diarização que vazava no canto por baixo do overlay —
    // #fcCardPanel É o próprio painel de cards que acabamos de abrir
    // (_fcListarCards reaproveita o mesmo elemento), não mexer nele.
    // #cardsList inteiro escondido (SEM tocar em #fcCardPanel — esse é o
    // próprio painel que acabamos de abrir, reaproveitado; mexer nele
    // apaga o painel junto, já vi isso acontecer numa tentativa anterior).
    const cardsList=document.getElementById('cardsList');
    if(cardsList)cardsList.style.visibility='hidden';
  });
  await p.waitForTimeout(500);
  // Corta ANTES do canto inferior esquerdo onde um card de outra tela
  // vaza por baixo do overlay (bug visual pré-existente do app, não desta
  // captura — não consegui isolar a causa em várias tentativas, então
  // corto a faixa de baixo em vez de arriscar mais remendo malfeito).
  // clip é em pixels de CSS (o viewport é 1440x900), não em pixels de
  // dispositivo — por isso 720, não 1100 (isso não cortava nada, já que
  // passava da altura real do viewport).
  const clip={x:0,y:0,width:1440,height:720};
  await p.screenshot({path:path.join(OUT,'04-flow.png'),clip});
  await p.screenshot({path:path.join(OUT,'04-flow.jpg'),type:'jpeg',quality:86,clip});
  console.log('gerado 04-flow (cortado em 1100px de altura, sem o canto vazando)');

  await b.close();
})().catch(e=>{console.error(e.stack);process.exit(1)});
