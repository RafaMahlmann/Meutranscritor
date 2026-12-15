/* ═══ 1. Vidro furado ═══
   Uma linha de CSS é o coração: .camada{pointer-events:none} + .janela{auto}.
   O palco nunca congela, então mural e bolhas continuam vivos o tempo todo. */
const abertas = new Map();   // id -> elemento da janela
let zTopo = 30, modoHoje = false;

/* Onde a nota nasce: do lado OPOSTO ao mural, e — se couber — AO LADO da
   janela que já está aberta, não por cima dela. Cascata cega era o que fazia
   a segunda nota tapar a primeira. */
function pontoNascimento() {
  const r = $('orbpalco').getBoundingClientRect();
  const est = $('palco').classList.contains('estreito');
  if (est) return { x: 12, y: 10 };
  const a = (muralAberto ? anguloVao() : 0) + Math.PI;
  const dist = 66 + 44 + 164;
  const cx = r.width / 2, cy = r.height / 2;   // já estamos dentro do mundo da câmera
  const base = { x: cx + Math.cos(a) * dist - 164, y: cy + Math.sin(a) * dist - 110 };
  const W = 328, H = 190, gap = 14;
  // ocupado = as outras janelas, o mural E a bolha em foco. Nascer em cima de
  // qualquer um dos três é exatamente o erro que a proposta existe pra corrigir.
  const paraMundo = el => { const b = el.getBoundingClientRect(); return { x: b.left - r.left - camX, y: b.top - r.top - camY, w: b.width, h: b.height } };
  const ocupadas = [...abertas.values()].map(e => ({ x: parseFloat(e.style.left) || 0, y: parseFloat(e.style.top) || 0, w: e.offsetWidth || W, h: e.offsetHeight || H }));
  if (muralAberto && $('mural').offsetWidth) ocupadas.push(paraMundo($('mural')));
  const bolhaFoco = document.querySelector('#mundo .no.foco');
  if (bolhaFoco) ocupadas.push(paraMundo(bolhaFoco));
  const bate = (x, y) => ocupadas.some(o => x < o.x + o.w + 6 && x + W + 6 > o.x && y < o.y + o.h + 6 && y + H + 6 > o.y);
  // o teto de baixo é 130px, não a altura cheia da janela: uma nota pode
  // descer um pouco além da borda (o ✕ e o cabeçalho continuam alcançáveis)
  const limpa = (x, y) => ({ x: Math.max(10, Math.min(r.width - W - 10, x)), y: Math.max(10, Math.min(r.height - 130, y)) });
  for (let lin = 0; lin < 4; lin++) {
    for (let col = 0; col < 4; col++) {
      for (const s of [1, -1]) {
        const p = limpa(base.x + s * col * (W + gap), base.y + lin * (H + gap));
        if (!bate(p.x, p.y)) return p;
      }
    }
  }
  return limpa(base.x + abertas.size * 26, base.y + abertas.size * 26);
}

function abrirNota(id, origemEl) {
  if (abertas.has(id)) { levantar(id); return }
  const n = NOTAS.find(x => x.id === id);
  const est = $('palco').classList.contains('estreito');
  // No toque, uma nota por vez — a mesma regra que o app já tem em _voxToque()
  if (est) { [...abertas.keys()].forEach(k => fecharNota(k, true)); $('mural').classList.add('faixa'); if (muralAberto) { camY = -46; aplicarCam() } }
  const el = document.createElement('div');
  el.className = 'janela';
  el.dataset.nota = id;
  el.innerHTML = `<div class="jhd"><span class="alca">⠿</span>
      <strong class="${n.nome ? '' : 'sem'}">${n.nome || '+ nome'}</strong>
      <button type="button" data-fechar="${id}" aria-label="Fechar">✕</button></div>
    <div class="jtx">${n.txt}</div>
    <div class="jrod"><span>TAGS</span><span>${pasta(n.pasta).nome.toUpperCase()}</span></div>`;
  const p = pontoNascimento();
  el.style.left = p.x + 'px'; el.style.top = p.y + 'px';
  el.style.zIndex = ++zTopo;
  $('camadaMundo').appendChild(el);
  abertas.set(id, el);
  marcarRecuadas();
  atualizarFichas();

  // nasce da ficha clicada — não do centro da tela
  if (origemEl && !matchMedia('(prefers-reduced-motion:reduce)').matches) {
    const o = origemEl.getBoundingClientRect(), d = el.getBoundingClientRect();
    el.style.transition = 'none';
    el.style.opacity = '0';
    el.style.transform = `translate(${o.left - d.left}px,${o.top - d.top}px) scale(${Math.max(.2, o.width / d.width)},${Math.max(.2, o.height / d.height)})`;
    requestAnimationFrame(() => requestAnimationFrame(() => {
      el.style.transition = `opacity .2s ease,transform .3s ${CV}`;
      el.style.opacity = '1'; el.style.transform = 'none';
      setTimeout(() => { el.style.transition = '' }, 320);
    }));
  }
  arrastavel(el.querySelector('.jhd'), el, {
    pai: $('camadaMundo'),
    aoPegar: () => levantar(id),
    aoSoltarEmPasta: fid => {
      el.classList.add('engolida');
      setTimeout(() => fecharNota(id, true), 300);
      const p2 = pasta(fid); n.pasta = fid;
      renderOrbita(); if (muralAberto) abrirMural(foco);
      recado(`“${n.nome || 'nota'}” foi pra ${p2.nome}`);
    }
  });
}
function levantar(id) {
  const el = abertas.get(id); if (!el) return;
  el.style.zIndex = ++zTopo;
  el.classList.remove('levantou'); void el.offsetWidth; el.classList.add('levantou');
  marcarRecuadas();
}
function marcarRecuadas() {
  const zs = [...abertas.values()].map(e => +e.style.zIndex);
  const topo = Math.max(...zs, 0);
  abertas.forEach(e => e.classList.toggle('recuada', +e.style.zIndex !== topo && abertas.size > 1));
}
function fecharNota(id, jaSaindo) {
  const el = abertas.get(id); if (!el) return;
  abertas.delete(id);
  if (!jaSaindo) el.classList.add('saindo');
  setTimeout(() => el.remove(), 200);
  if (!abertas.size) { $('mural').classList.remove('faixa'); if (muralAberto && $('palco').classList.contains('estreito')) setTimeout(() => { const r = $('mural').getBoundingClientRect(); camY = -r.height / 2; aplicarCam() }, 30) }
  marcarRecuadas(); atualizarFichas();
}
function recado(txt) {
  const a = $('avisoHoje');
  a.textContent = txt; a.style.background = 'rgba(20,110,98,.95)';
  a.classList.add('on');
  clearTimeout(recado._t);
  recado._t = setTimeout(() => { a.classList.remove('on'); setTimeout(() => { a.style.background = ''; a.textContent = 'modo “como é hoje”: o mapa e o mural estão trancados' }, 240) }, 1700);
}

document.addEventListener('click', e => {
  const f = e.target.closest('[data-fechar]');
  if (f) { fecharNota(f.dataset.fechar); return }
  const j = e.target.closest('.janela');
  if (j) levantar(j.dataset.nota);
});

/* botão de comparação: devolve o vidro sólido de hoje */
$('bHoje').onclick = () => {
  modoHoje = !modoHoje;
  $('camada').classList.toggle('hoje', modoHoje);
  $('camada').classList.toggle('camada-morta', modoHoje);
  $('cena').classList.toggle('congelado', modoHoje);
  $('bHoje').textContent = modoHoje ? 'voltar pra proposta' : 'como é hoje';
  $('avisoHoje').classList.toggle('on', modoHoje);
  if (raioxLigado) setTimeout(desenharRaiox, 60);
};

Object.assign(API, {
  abrirNota,
  notasAbertas: () => new Set(abertas.keys()),
  aoTrocarTela: () => { [...abertas.keys()].forEach(k => fecharNota(k, true)); $('mural').classList.remove('faixa') },
  init() {
    setTimeout(() => { abrirMural('proj') }, 300);
    setTimeout(() => { const b = document.querySelector('[data-abrir="n1"]'); if (b) abrirNota('n1', b) }, 950);
  }
});
/* as janelas viajam junto com a câmera do palco — uma câmera só.
   No iPhone a nota é folha ancorada na tela, então ali ela não viaja. */
const aplicarCamOrig = aplicarCam;
aplicarCam = function () {
  aplicarCamOrig();
  const est = $('palco').classList.contains('estreito');
  $('camadaMundo').style.transform = est ? 'none' : `translate(${camX}px,${camY}px)`;
};
