async (page) => await page.evaluate(() => {
  localStorage.setItem('vox_mic_granted','1');
  localStorage.setItem('vox_onboarded','1');
  document.getElementById('micOverlay')?.remove();
  const cores=['#4fd6a0','#5fa2f7','#a58ff5','#f59b53'];
  folders.length=0;
  const defs=[
    {id:'f1',name:'Consultas',color:cores[0],parentId:null},
    {id:'f2',name:'Reuniões',color:cores[1],parentId:null},
    {id:'f3',name:'Projetos',color:cores[2],parentId:null},
    {id:'f3a',name:'Vox — My Transcriber',color:cores[3],parentId:'f3'},
  ];
  defs.forEach(d=>folders.push(d));
  saveFolders();
  renderFolders();
  const list=document.getElementById('cardsList');
  const mk=(id,sn,txt,folder)=>{
    if(document.getElementById(id))return;
    const el=document.createElement('div');
    el.className='card';el.id=id;
    el.dataset.folder=folder;el.dataset.sessionName=sn;el.dataset.dt=new Date().toISOString();
    el.innerHTML='<textarea>'+txt+'</textarea>';
    list.appendChild(el);
  };
  mk('wk1','Card 1','texto 1','f1');
  mk('wk2','Card 2','texto 2','f2');
  mk('wk3','Card solto','sem pasta','');
  return {folders:folders.length, cards:document.querySelectorAll('#cardsList .card').length};
})
