/* ═══ 4. Um leitor só, que segue o clique ═══
   Clicar em outra nota TROCA o que está no leitor. A moldura é o mesmo nó do
   DOM do começo ao fim — só o miolo vira a folha. Quem quiser duas ao mesmo
   tempo aperta "soltar": aí aquele mesmo nó vira cartão livre. */
let leitorEl = null, lendo4 = null;
const soltos = new Map();
let zTopo4 = 20;

function posLeitor() {
  const r = $('orbpalco').getBoundingClientRect();
  const est = $('palco').classList.contains('estreito');
  if (est) return { x: 10, y: 10, org: '50% 100%' };
  const a = (muralAberto ? anguloVao() : 0) + Math.PI;
  const rFoco = 66;
  const dist = rFoco * camS + 44 + 164;
  const cx = r.width / 2 + camX, cy = r.height / 2 + camY;
  const w = 328, h = 330, off = soltos.size * 26;   // não nasce em cima do que já foi solto
  const x = Math.max(10, Math.min(r.width - w - 10, cx + Math.cos(a) * dist - w / 2 + off));
  const y = Math.max(10, Math.min(r.height - h - 10, cy + Math.sin(a) * dist - h / 2 + off));
  return { x, y, org: (50 - Math.cos(a) * 50) + '% ' + (50 - Math.sin(a) * 50) + '%' };
}
function moldura(n) {
  return `<div class="lhd"><i></i><strong class="${n.nome ? '' : 'sem'}" data-nome>${n.nome || '+ nome'}</strong>
      <button type="button" data-soltar="1">⤢ soltar</button>
      <button type="button" class="fechar" data-fecharleitor="1" aria-label="Fechar">✕</button></div>
    <div class="lcorpo"><div class="ltx entra" data-tx>${n.txt}</div></div>
    <div class="lrod"><span data-pastanome>${pasta(n.pasta).nome}</span><span class="conta" data-conta></span></div>`;
}
function abrirNota(id) {
  const n = NOTAS.find(x => x.id === id);
  if (soltos.has(id)) { const el = soltos.get(id); el.style.zIndex = ++zTopo4; el.classList.add('descolou'); setTimeout(() => el.classList.remove('descolou'), 270); return }
  if (!leitorEl) {
    leitorEl = document.createElement('div');
    leitorEl.className = 'leitor';
    leitorEl.innerHTML = moldura(n);
    $('orbpalco').appendChild(leitorEl);
    const p = posLeitor();
    leitorEl.style.left = p.x + 'px'; leitorEl.style.top = p.y + 'px';
    leitorEl.style.setProperty('--lorg', p.org);
    requestAnimationFrame(() => leitorEl.classList.add('on'));
  } else if (lendo4 !== id) {
    // TROCA: a moldura não se move, nem pisca. Só a folha vira.
    const velho = leitorEl.querySelector('[data-tx]');
    const novo = document.createElement('div');
    novo.className = 'ltx entra'; novo.setAttribute('data-tx', ''); novo.textContent = n.txt;
    velho.removeAttribute('data-tx'); velho.classList.add('sai');
    velho.parentElement.appendChild(novo);
    setTimeout(() => { velho.remove(); novo.classList.remove('entra') }, 340);
    const nome = leitorEl.querySelector('[data-nome]');
    nome.textContent = n.nome || '+ nome';
    nome.className = n.nome ? '' : 'sem';
    leitorEl.querySelector('[data-pastanome]').textContent = pasta(n.pasta).nome;
  }
  leitorEl.style.setProperty('--lcor', pasta(n.pasta).cor);
  lendo4 = id;
  const total = notasDe(foco).length, i = notasDe(foco).findIndex(x => x.id === id) + 1;
  leitorEl.querySelector('[data-conta]').textContent = i + ' de ' + total;
  if ($('palco').classList.contains('estreito')) $('mural').classList.add('faixa');
  atualizarFichas();
}
function fecharLeitor() {
  if (!leitorEl) return;
  const el = leitorEl; leitorEl = null; lendo4 = null;
  el.classList.add('saindo');
  setTimeout(() => el.remove(), 220);
  if (!soltos.size) $('mural').classList.remove('faixa');
  atualizarFichas();
}
function soltar() {
  if (!leitorEl || !lendo4) return;
  const el = leitorEl, id = lendo4;
  el.classList.add('solto', 'descolou');
  el.style.zIndex = ++zTopo4;
  el.querySelector('[data-soltar]').remove();
  const btn = el.querySelector('[data-fecharleitor]');
  btn.removeAttribute('data-fecharleitor');
  btn.setAttribute('data-fecharsolto', id);
  setTimeout(() => el.classList.remove('descolou'), 280);
  soltos.set(id, el);
  const n = NOTAS.find(x => x.id === id);
  arrastavel(el.querySelector('.lhd'), el, {
    aoPegar: () => { el.style.zIndex = ++zTopo4 },
    aoSoltarEmPasta: fid => {
      el.classList.add('engolida');
      setTimeout(() => { el.remove(); soltos.delete(id); atualizarFichas() }, 310);
      n.pasta = fid;
      setTimeout(() => { renderOrbita(); if (muralAberto) abrirMural(foco) }, 60);
    }
  });
  leitorEl = null; lendo4 = null;
  atualizarFichas();
}
document.addEventListener('click', e => {
  if (e.target.closest('[data-soltar]')) { soltar(); return }
  if (e.target.closest('[data-fecharleitor]')) { fecharLeitor(); return }
  const fs = e.target.closest('[data-fecharsolto]');
  if (fs) {
    const id = fs.dataset.fecharsolto, el = soltos.get(id);
    if (el) { el.classList.add('saindo'); setTimeout(() => el.remove(), 220); soltos.delete(id) }
    if (!soltos.size && !leitorEl) $('mural').classList.remove('faixa');
    atualizarFichas(); return;
  }
});
Object.assign(API, {
  abrirNota,
  notasAbertas: () => new Set([...soltos.keys(), ...(lendo4 ? [lendo4] : [])]),
  notaEmLeitura: () => lendo4,
  // trocar de pasta NÃO fecha o que você estava lendo: a nota é sua, a pasta
  // é só onde ela mora. O leitor só se muda de lugar pra não cobrir o mural novo.
  aoTrocarFoco: () => { if (leitorEl) setTimeout(() => { const p = posLeitor(); leitorEl.style.left = p.x + 'px'; leitorEl.style.top = p.y + 'px' }, 30) },
  aoAbrirMural() { if (leitorEl) { const p = posLeitor(); leitorEl.style.left = p.x + 'px'; leitorEl.style.top = p.y + 'px' } },
  aoTrocarTela() { $('mural').classList.toggle('faixa', !!(leitorEl || soltos.size) && $('palco').classList.contains('estreito')); if (leitorEl) { const p = posLeitor(); leitorEl.style.left = p.x + 'px'; leitorEl.style.top = p.y + 'px' } },
  init() {
    setTimeout(() => abrirMural('proj'), 300);
    setTimeout(() => abrirNota('n1'), 950);
    setTimeout(() => abrirNota('n7'), 1900);
  }
});
