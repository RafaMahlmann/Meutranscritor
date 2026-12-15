/* ═══ 3. A nota mora no mapa ═══
   Uma câmera só. A nota é filha de #mundo: arrastar o fundo leva bolha, fio e
   nota juntos; o zoom vale pra tudo. Não sobra nenhuma camada por cima. */
const papeis = new Map();  // id -> {el, x, y}
let zTopo3 = 9;

function posLivre(i) {
  const est = $('palco').classList.contains('estreito');
  // No iPhone não há "lado livre": a nota nasce em cascata no miolo visível,
  // com o mural já encolhido em faixa embaixo. Continua sendo mundo, não tela.
  if (est) return { x: -103 - camX + i * 16, y: -118 - camY + i * 22 };
  const r = raioOrbita();
  const a = (muralAberto ? anguloVao() : 0) + Math.PI + (i % 3 - 1) * 0.44;
  const d = r + 190 + Math.floor(i / 3) * 60;
  return { x: Math.cos(a) * d - 125, y: Math.sin(a) * d - 70 };
}
function prepararEstreito() {
  if (!$('palco').classList.contains('estreito')) return;
  $('mural').classList.add('faixa');
}
function abrirNota(id, origemEl) {
  if (papeis.has(id)) { levantar3(id); return }
  const n = NOTAS.find(x => x.id === id);
  prepararEstreito();
  const el = document.createElement('div');
  el.className = 'papel'; el.dataset.nota = id;
  el.style.setProperty('--pcor', pasta(n.pasta).cor);
  el.innerHTML = `<div class="phd"><i></i><strong class="${n.nome ? '' : 'sem'}">${n.nome || '+ nome'}</strong>
      <button type="button" data-fechar3="${id}" aria-label="Fechar">✕</button></div>
    <div class="ptx">${n.txt}</div>
    <div class="placa">${n.nome || 'sem nome'}</div>`;
  const p = posLivre(papeis.size);
  el.style.left = p.x + 'px'; el.style.top = p.y + 'px';
  el.style.zIndex = ++zTopo3;
  $('mundo').appendChild(el);
  papeis.set(id, { el, x: p.x, y: p.y });
  desenharFios(); atualizarFichas();

  if (origemEl && !matchMedia('(prefers-reduced-motion:reduce)').matches) {
    const o = origemEl.getBoundingClientRect(), d = el.getBoundingClientRect();
    el.style.transition = 'none';
    el.style.opacity = '0';
    el.style.transform = `translate(${(o.left - d.left) / camS}px,${(o.top - d.top) / camS}px) scale(${Math.max(.18, o.width / (d.width / camS) / camS)})`;
    requestAnimationFrame(() => requestAnimationFrame(() => {
      el.style.transition = `opacity .2s ease,transform .34s ${CV}`;
      el.style.opacity = '1'; el.style.transform = 'none';
      setTimeout(() => { el.style.transition = '' }, 360);
    }));
  }
  arrastavel(el.querySelector('.phd'), el, {
    escala: () => camS,
    aoPegar: () => levantar3(id),
    aoMover: (x, y) => { const p2 = papeis.get(id); if (p2) { p2.x = x; p2.y = y } desenharFios() },
    aoSoltar: () => { el.classList.add('pousou'); setTimeout(() => el.classList.remove('pousou'), 210); desenharFios() },
    aoSoltarEmPasta: fid => {
      el.classList.add('engolida');
      setTimeout(() => fecharNota3(id, true), 320);
      n.pasta = fid;
      setTimeout(() => { renderOrbita(); if (muralAberto) abrirMural(foco) }, 60);
    }
  });
}
function levantar3(id) { const p = papeis.get(id); if (p) p.el.style.zIndex = ++zTopo3 }
function fecharNota3(id, jaSaindo) {
  const p = papeis.get(id); if (!p) return;
  papeis.delete(id);
  if (!jaSaindo) p.el.classList.add('saindo');
  setTimeout(() => p.el.remove(), 240);
  if (!papeis.size) $('mural').classList.remove('faixa');
  desenharFios(); atualizarFichas();
}
/* fio da nota até a bolha da pasta dela — desenhado em coordenadas de MUNDO,
   então acompanha pan e zoom de graça */
function desenharFios() {
  const svg = $('osvg');
  svg.querySelectorAll('.fio-papel').forEach(l => l.remove());
  const subs = filhos(foco), r = raioOrbita();
  const centro = { [foco]: { x: 0, y: 0 } };
  subs.forEach((s, i) => {
    const a = -Math.PI / 2 + (i * 2 * Math.PI) / subs.length;
    centro[s.id] = { x: Math.cos(a) * r, y: Math.sin(a) * r };
  });
  papeis.forEach((p, id) => {
    const n = NOTAS.find(x => x.id === id);
    const alvo = centro[n.pasta]; if (!alvo) return;
    const w = p.el.offsetWidth || 250, h = p.el.offsetHeight || 120;
    const l = document.createElementNS('http://www.w3.org/2000/svg', 'line');
    l.setAttribute('class', 'fio-papel');
    l.setAttribute('x1', alvo.x); l.setAttribute('y1', alvo.y);
    l.setAttribute('x2', (p.x + w / 2).toFixed(1)); l.setAttribute('y2', (p.y + h / 2).toFixed(1));
    svg.insertBefore(l, svg.firstChild);
  });
}
document.addEventListener('click', e => {
  const f = e.target.closest('[data-fechar3]');
  if (f) { fecharNota3(f.dataset.fechar3); return }
  const p = e.target.closest('.papel');
  if (p) levantar3(p.dataset.nota);
});
Object.assign(API, {
  abrirNota,
  notasAbertas: () => new Set(papeis.keys()),
  aoMoverCam() {
    $('zoomTag').textContent = Math.round(camS * 100) + '%';
    $('mundo').classList.toggle('longe', camS < 0.72);
  },
  aoTrocarFoco: () => { desenharFios() },
  aoTrocarTela: () => { $('mural').classList.toggle('faixa', papeis.size > 0 && $('palco').classList.contains('estreito')); camX = 0; camY = 0; aplicarCam(); desenharFios() },
  init() {
    setTimeout(() => abrirMural('proj'), 300);
    setTimeout(() => { const b = document.querySelector('[data-abrir="n1"]'); if (b) abrirNota('n1', b) }, 950);
    setTimeout(() => { const b = document.querySelector('[data-abrir="n7"]'); if (b) abrirNota('n7', b) }, 1650);
  }
});
