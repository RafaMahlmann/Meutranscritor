/* ═══ 5. Mesa de cartas ═══
   Mural e notas são a mesma coisa: carta. Uma pilha só, uma física só. Como
   nenhuma delas é uma camada de tela cheia, o tampo (a órbita) nunca deixa
   de responder. */
const cartas = new Map();
let zTopo5 = 14, muralMovido = false;

const estreito5 = () => $('palco').classList.contains('estreito');

function posMesa(i) {
  const r = $('orbpalco').getBoundingClientRect();
  const cols = Math.max(1, Math.floor((r.width - 24) / 282));
  return { x: 12 + (i % cols) * 282, y: 12 + Math.floor(i / cols) * 216 };
}
function posSolta(i) {
  const r = $('orbpalco').getBoundingClientRect();
  const a = (muralAberto ? anguloVao() : 0) + Math.PI + (i % 3 - 1) * 0.5;
  const d = raioOrbita() * 0.62 + 190;
  return {
    x: Math.max(10, Math.min(r.width - 276, r.width / 2 + Math.cos(a) * d - 133 + i * 22)),
    y: Math.max(10, Math.min(r.height - 180, r.height / 2 + Math.sin(a) * d - 90 + i * 22))
  };
}
function abrirNota(id, origemEl) {
  if (cartas.has(id)) { levantar5(cartas.get(id)); return }
  const n = NOTAS.find(x => x.id === id);
  const el = document.createElement('div');
  el.className = 'carta caiu'; el.dataset.nota = id;
  el.style.setProperty('--ccor', pasta(n.pasta).cor);
  el.innerHTML = `<div class="chd"><span class="alca">⠿</span><i></i>
      <strong class="${n.nome ? '' : 'sem'}">${n.nome || '+ nome'}</strong>
      <button type="button" data-fechar5="${id}" aria-label="Fechar">✕</button></div>
    <div class="ctx">${n.txt}</div>`;
  const p = posSolta(cartas.size);
  el.style.left = p.x + 'px'; el.style.top = p.y + 'px';
  el.style.zIndex = ++zTopo5;
  // no iPhone a carta nova entra no topo da coluna — senão nasceria fora da
  // vista, embaixo do mural, e a pessoa não veria que abriu
  if (estreito5()) { $('mesaCol').appendChild(el); requestAnimationFrame(() => el.scrollIntoView({ behavior: 'smooth', block: 'center' })) }
  else $('orbpalco').appendChild(el);
  cartas.set(id, el);
  setTimeout(() => el.classList.remove('caiu'), 400);
  atualizarFichas();
  arrastavel(el.querySelector('.chd'), el, {
    pai: $('orbpalco'),
    aoPegar: () => { levantar5(el); el.style.setProperty('--tilt', (Math.random() * 2 - 1).toFixed(2) + 'deg') },
    aoSoltar: () => encaixar(el),
    aoSoltarEmPasta: fid => {
      el.classList.add('engolida');
      setTimeout(() => { el.remove(); cartas.delete(id); atualizarFichas() }, 330);
      n.pasta = fid;
      setTimeout(() => { renderOrbita(); if (muralAberto) abrirMural(foco) }, 60);
    }
  });
}
function levantar5(el) {
  el.style.zIndex = ++zTopo5;
  document.querySelectorAll('.carta.levantada,.mural.levantada').forEach(c => c.classList.remove('levantada'));
  el.classList.add('levantada');
}
/* soltar uma carta em cima de outra: elas grudam em leque (16px de degrau),
   como uma mão de cartas na mesa */
function encaixar(el) {
  if (estreito5()) return;
  const r = el.getBoundingClientRect();
  const cx = r.left + 40, cy = r.top + 20;
  for (const outra of [...cartas.values(), $('mural')]) {
    if (outra === el || !outra.offsetParent) continue;
    const o = outra.getBoundingClientRect();
    if (cx < o.left || cx > o.right || cy < o.top || cy > o.bottom) continue;
    const pai = $('orbpalco').getBoundingClientRect();
    el.style.left = (o.left - pai.left + 16) + 'px';
    el.style.top = (o.top - pai.top + 16) + 'px';
    outra.classList.add('cutucada');
    setTimeout(() => outra.classList.remove('cutucada'), 220);
    return;
  }
}
function arrumar() {
  const lista = [$('mural'), ...cartas.values()].filter(e => e && e.offsetParent);
  const pai = $('orbpalco').getBoundingClientRect();
  lista.forEach((el, i) => {
    const p = posMesa(i);
    el.style.transitionDelay = (i * 26) + 'ms';
    el.style.left = p.x + 'px';
    el.style.top = p.y + 'px';
    if (el.id === 'mural') { muralMovido = true; el.style.width = '266px'; el.style.setProperty('--cols', 1) }
    setTimeout(() => { el.style.transitionDelay = '' }, 420 + i * 26);
  });
}
document.addEventListener('click', e => {
  const f = e.target.closest('[data-fechar5]');
  if (f) {
    const el = cartas.get(f.dataset.fechar5);
    if (el) { el.classList.add('saindo'); setTimeout(() => el.remove(), 230); cartas.delete(f.dataset.fechar5) }
    atualizarFichas(); return;
  }
  const c = e.target.closest('.carta');
  if (c) { levantar5(c); return }
  if (e.target.closest('#mural')) levantar5($('mural'));
});
$('bArrumar').onclick = arrumar;

Object.assign(API, {
  abrirNota,
  notasAbertas: () => new Set(cartas.keys()),
  muralLivre: () => muralMovido || estreito5(),
  aoAbrirMural() {
    const m = $('mural');
    m.classList.add('como-carta');
    m.style.zIndex = ++zTopo5;
    if (estreito5() && m.parentElement !== $('mesaCol')) $('mesaCol').appendChild(m);
    if (m.dataset.pronto) return;
    m.dataset.pronto = '1';
    // o mural ganha a MESMA física das cartas: uma alça, e é isso
    arrastavel(m, m, {
      pai: $('orbpalco'),
      aoPegar: () => { levantar5(m); muralMovido = true },
      aoSoltar: () => encaixar(m)
    });
  },
  aoTrocarTela(est) {
    const destino = est ? $('mesaCol') : $('orbpalco');
    const m = $('mural');
    destino.appendChild(m);                 // o mural é carta: vai junto
    cartas.forEach(el => destino.appendChild(el));
    muralMovido = false;
    m.style.width = ''; m.style.left = ''; m.style.top = '';
    camX = 0; camY = 0; aplicarCam();
    if (!est && muralAberto) posicionarMural();
  },
  init() {
    setTimeout(() => abrirMural('proj'), 300);
    setTimeout(() => { const b = document.querySelector('[data-abrir="n1"]'); if (b) abrirNota('n1', b) }, 950);
    setTimeout(() => { const b = document.querySelector('[data-abrir="n7"]'); if (b) abrirNota('n7', b) }, 1600);
  }
});
