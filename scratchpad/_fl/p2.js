/* ═══ 2. Estante na borda ═══
   Não existe camada porque não existe sobreposição: a nota aberta encosta na
   borda e o mapa se afasta pra dar lugar. Não tem como o clique morrer no
   caminho — não há nada invisível entre o dedo e o mural. */
const naDoca = [];        // ids na ordem em que entraram
let lendo = null;

const larguraPainel = () => {
  const est = $('palco').classList.contains('estreito');
  if (est) return 0;
  return Math.min(322, $('orbpalco').getBoundingClientRect().width * 0.46);
};
function ajustarCamera() {
  const est = $('palco').classList.contains('estreito');
  if (est) { camX = 0; camY = muralAberto ? -46 : 0; aplicarCam(); return }
  const desloc = (naDoca.length ? 48 : 0) + (lendo ? larguraPainel() : 0);
  camX = -desloc / 2;
  aplicarCam();
}
function renderDoca() {
  const d = $('doca');
  const vivos = new Map();
  d.querySelectorAll('.lomba').forEach(l => vivos.set(l.dataset.nota, l));
  naDoca.forEach(id => {
    const n = NOTAS.find(x => x.id === id);
    let el = vivos.get(id);
    if (!el) {
      // div, não <button>: a lombada é uma coisa que se PEGA (o arrasto ignora
      // botões de propósito, pra não roubar o ✕ de dentro dela)
      el = document.createElement('div');
      el.tabIndex = 0; el.setAttribute('role', 'button');
      el.className = 'lomba chegou'; el.dataset.nota = id;
      el.style.setProperty('--lcor', pasta(n.pasta).cor);
      el.innerHTML = `<span class="rot">${n.nome || 'sem nome'}</span><button type="button" class="x" data-tirar="${id}" aria-label="Tirar da estante">✕</button>`;
      d.appendChild(el);
      setTimeout(() => el.classList.remove('chegou'), 360);
      arrastavel(el, el, {
        aoSoltarEmPasta: fid => {
          n.pasta = fid;
          tirar(id);
          renderOrbita(); if (muralAberto) abrirMural(foco);
        },
        aoSoltar: () => { el.style.left = ''; el.style.top = ''; el.classList.remove('arrastando') }
      });
    }
    vivos.delete(id);
    el.classList.toggle('ativa', lendo === id);
  });
  vivos.forEach(el => el.remove());
  d.classList.toggle('on', naDoca.length > 0);
}
function renderPainel(direcao) {
  const p = $('dp');
  if (!lendo) { p.classList.remove('on'); return }
  const n = NOTAS.find(x => x.id === lendo);
  const jaTinha = p.classList.contains('on');
  if (!jaTinha) {
    p.innerHTML = `<div class="dp-hd"><strong class="${n.nome ? '' : 'sem'}" id="dpNome">${n.nome || '+ nome'}</strong>
        <button type="button" data-fecharpainel="1" aria-label="Fechar">✕</button></div>
      <div class="dp-corpo"><div class="dp-tx entra" id="dpTx">${n.txt}</div></div>
      <div class="dp-rod"><span>TAGS</span><span id="dpPasta">${pasta(n.pasta).nome.toUpperCase()}</span>
        <span class="dica-arrasta">arraste a lombada pra cima de uma pasta pra mover</span></div>`;
    requestAnimationFrame(() => p.classList.add('on'));
  } else {
    // MOLDURA PERSISTE: só a folha de texto vira. Nada é recriado além do miolo.
    const velho = $('dpTx');
    $('dpNome').textContent = n.nome || '+ nome';
    $('dpNome').className = n.nome ? '' : 'sem';
    $('dpPasta').textContent = pasta(n.pasta).nome.toUpperCase();
    velho.classList.add('sai');
    const novo = document.createElement('div');
    novo.className = 'dp-tx entra'; novo.id = 'dpTxNovo'; novo.textContent = n.txt;
    velho.parentElement.appendChild(novo);
    setTimeout(() => { velho.remove(); novo.id = 'dpTx'; novo.classList.remove('entra') }, 340);
  }
}
function abrirNota(id) {
  if (!naDoca.includes(id)) naDoca.push(id);
  const trocou = lendo && lendo !== id;
  lendo = id;
  renderDoca(); renderPainel(trocou);
  ajustarCamera(); atualizarFichas();
  if ($('palco').classList.contains('estreito')) $('mural').classList.add('faixa');
  if (muralAberto) posicionarMural();
}
function tirar(id) {
  const i = naDoca.indexOf(id); if (i >= 0) naDoca.splice(i, 1);
  if (lendo === id) lendo = naDoca.length ? naDoca[naDoca.length - 1] : null;
  if (!lendo) { $('dp').classList.remove('on'); $('mural').classList.remove('faixa') }
  else renderPainel(true);
  renderDoca(); ajustarCamera(); atualizarFichas();
  if (muralAberto) posicionarMural();
}
document.addEventListener('click', e => {
  const t = e.target.closest('[data-tirar]');
  if (t) { e.stopPropagation(); tirar(t.dataset.tirar); return }
  if (e.target.closest('[data-fecharpainel]')) {
    lendo = null; $('dp').classList.remove('on'); $('mural').classList.remove('faixa');
    renderDoca(); ajustarCamera(); atualizarFichas(); if (muralAberto) posicionarMural(); return;
  }
  const l = e.target.closest('.lomba');
  if (l) {
    if (lendo === l.dataset.nota) { lendo = null; $('dp').classList.remove('on'); $('mural').classList.remove('faixa') }
    else { lendo = l.dataset.nota; renderPainel(true) }
    renderDoca(); ajustarCamera(); atualizarFichas(); if (muralAberto) posicionarMural();
  }
});
Object.assign(API, {
  abrirNota,
  notasAbertas: () => new Set(naDoca),
  notaEmLeitura: () => lendo,
  larguraUtil: w => w - (naDoca.length ? 48 : 0) - (lendo ? larguraPainel() : 0),
  aoAbrirMural: ajustarCamera,
  aoFecharMural: () => setTimeout(ajustarCamera, 10),
  aoTrocarTela: () => { $('mural').classList.toggle('faixa', !!lendo && $('palco').classList.contains('estreito')); ajustarCamera() },
  init() {
    setTimeout(() => abrirMural('proj'), 300);
    setTimeout(() => abrirNota('n1'), 950);
    setTimeout(() => abrirNota('n7'), 1750);
  }
});
