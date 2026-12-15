/* ══════════ base compartilhada das 5 propostas ══════════
   Órbita simplificada mas fiel: bolha em foco no centro, subpastas em volta,
   mural de notas ancorado no maior vão. Tudo o que cada proposta muda entra
   pelos ganchos em API (ver o fim do arquivo). */

const CV = 'cubic-bezier(.22,1,.36,1)';

const PASTAS = [
  { id: 'raiz', nome: 'Tudo', pai: null, cor: '#8b94ff' },
  { id: 'proj', nome: 'Projetos', pai: 'raiz', cor: '#3b82f6' },
  { id: 'vox', nome: 'Vox', pai: 'proj', cor: '#a78bfa' },
  { id: 'casa', nome: 'Casa', pai: 'proj', cor: '#f59e0b' },
  { id: 'arq', nome: 'Arquivo', pai: 'raiz', cor: '#34d399' },
];
const NOTAS = [
  { id: 'n1', pasta: 'proj', nome: 'Contrato', txt: 'Revisar a cláusula 7 antes de assinar. O prazo de rescisão está diferente do que foi combinado na reunião de terça com o jurídico, e isso muda bastante o risco da operação inteira. Precisa de resposta até sexta, senão a proposta vence e a gente volta pra estaca zero.' },
  { id: 'n2', pasta: 'proj', nome: 'Ideia do app', txt: 'Uma nota curta.' },
  { id: 'n3', pasta: 'proj', nome: 'Reunião terça', txt: 'Ficou definido que a entrega do módulo de exportação fica pra depois do carnaval. O Marcos assume a parte de importação e a Ana fecha o desenho das telas até dia 12.' },
  { id: 'n4', pasta: 'proj', nome: '', txt: 'Sem nome mesmo, só pra ver como fica a ficha sem título.' },
  { id: 'n5', pasta: 'proj', nome: 'Compras', txt: 'Café, filtro, pilha AA.' },
  { id: 'n6', pasta: 'proj', nome: 'Ligar pro dentista', txt: 'Remarcar a consulta de quinta pra semana que vem, de manhã se der.' },
  { id: 'n7', pasta: 'proj', nome: 'Livro', txt: 'Terminar o capítulo 4 e anotar as três ideias sobre memória espacial: o lugar lembra melhor que a lista, o caminho lembra melhor que o lugar, e o cheiro lembra melhor que os dois.' },
  { id: 'n8', pasta: 'vox', nome: 'Bug do gravador', txt: 'Trava quando o fone desconecta no meio.' },
  { id: 'n9', pasta: 'vox', nome: 'Preço', txt: 'Testar 29 contra 39 por mês.' },
  { id: 'n10', pasta: 'casa', nome: 'Conta de luz', txt: 'Vence dia 20.' },
];

let foco = 'proj';
let muralAberto = false;
let camX = 0, camY = 0, camS = 1;
const $ = id => document.getElementById(id);

const pasta = id => PASTAS.find(p => p.id === id);
const filhos = id => PASTAS.filter(p => p.pai === id);
const notasDe = id => NOTAS.filter(n => n.pasta === id);
const contaFundo = id => notasDe(id).length + filhos(id).reduce((s, f) => s + contaFundo(f.id), 0);

/* ─── trilha ─── */
function renderTrilha() {
  const cam = [];
  let p = pasta(foco);
  while (p) { cam.unshift(p); p = p.pai ? pasta(p.pai) : null }
  $('trilha').innerHTML = cam.map((f, i) =>
    (i ? '<i>›</i>' : '') + `<button type="button" data-ir="${f.id}">${f.nome || 'Tudo'}</button>`).join('');
}

/* ─── órbita ─── */
const raioOrbita = () => $('palco').classList.contains('estreito') ? 132 : 196;

function renderOrbita() {
  const mundo = $('mundo');
  const svg = $('osvg');
  const antigos = new Map();
  mundo.querySelectorAll('.no').forEach(n => antigos.set(n.dataset.id, n));
  const f = pasta(foco);
  const subs = filhos(foco);
  const r = raioOrbita();
  const pos = { [foco]: { x: 0, y: 0, e: 1 } };
  subs.forEach((s, i) => {
    const a = -Math.PI / 2 + (i * 2 * Math.PI) / Math.max(subs.length, 1);
    pos[s.id] = { x: Math.cos(a) * r, y: Math.sin(a) * r, e: 0.62 };
  });
  svg.innerHTML = subs.length
    ? `<circle class="oorbita" cx="0" cy="0" r="${r}"/>` +
      subs.map(s => `<line class="olinha" x1="0" y1="0" x2="${pos[s.id].x.toFixed(1)}" y2="${pos[s.id].y.toFixed(1)}"/>`).join('')
    : '';

  const usados = new Set();
  const monta = (p, dados) => {
    let el = antigos.get(p.id);
    if (!el) {
      el = document.createElement('button');
      el.type = 'button';
      el.className = 'no';
      el.dataset.id = p.id;
      // nasce onde vai ficar, sem piscar: a escala entra na transição
      el.style.setProperty('--tr', `translate(${dados.x}px,${dados.y}px)`);
      el.style.setProperty('--e', dados.e);
      el.style.transform = `translate(${dados.x}px,${dados.y}px) scale(${dados.e * .8})`;
      el.style.opacity = '0';
      mundo.appendChild(el);
      requestAnimationFrame(() => { el.style.opacity = ''; el.style.transform = `translate(${dados.x}px,${dados.y}px) scale(${dados.e})` });
    }
    usados.add(p.id);
    const ehFoco = p.id === foco;
    el.classList.toggle('foco', ehFoco);
    el.classList.toggle('sat', !ehFoco);
    el.style.setProperty('--cor', p.cor);
    el.style.setProperty('--brilho', p.cor + '66');
    el.style.setProperty('--tinta', p.cor + '1f');
    el.style.setProperty('--tinta2', p.cor + '33');
    el.style.setProperty('--tr', `translate(${dados.x}px,${dados.y}px)`);
    el.style.setProperty('--e', dados.e);
    el.style.transform = `translate(${dados.x}px,${dados.y}px) scale(${dados.e})`;
    const nSub = filhos(p.id).length;
    el.innerHTML =
      (ehFoco && p.pai ? '<span class="subir">↑</span>' : '') +
      `<span class="anel"></span>` +
      `<span class="rot">${p.nome}</span>` +
      `<span class="cont">${ehFoco ? notasDe(p.id).length : contaFundo(p.id)}</span>` +
      (nSub && !ehFoco ? `<span class="pontos">${'<i></i>'.repeat(Math.min(nSub, 3))}</span>` : '');
    return el;
  };
  monta(f, pos[foco]);
  subs.forEach(s => monta(s, pos[s.id]));
  // some quem não pertence mais a esta vista — o mesmo nó, encolhendo
  antigos.forEach((el, id) => {
    if (usados.has(id)) return;
    el.style.transition = `transform 300ms ${CV},opacity 220ms ease-out`;
    el.style.opacity = '0';
    el.style.transform = el.style.transform.replace(/scale\([^)]*\)/, 'scale(.5)');
    setTimeout(() => el.remove(), 320);
  });
}

/* ─── mural ─── */
const larguraMural = qtd => {
  const estreito = $('palco').classList.contains('estreito');
  if (estreito) return 0;
  return qtd >= 5 ? 392 : 268;
};
function anguloVao() {
  const subs = filhos(foco);
  if (!subs.length) return 0;
  const r = raioOrbita();
  const angs = subs.map((s, i) => -Math.PI / 2 + (i * 2 * Math.PI) / subs.length).sort((a, b) => a - b);
  let melhor = 0, tam = -1;
  for (let i = 0; i < angs.length; i++) {
    const a = angs[i], b = i + 1 < angs.length ? angs[i + 1] : angs[0] + 2 * Math.PI;
    if (b - a > tam) { tam = b - a; melhor = (a + b) / 2 }
  }
  return melhor;
}
function fichasHTML(cards) {
  if (!cards.length) return `<div class="mural-vazio">Nada solto aqui — tudo mora nas subpastas.</div>`;
  return cards.map((c, i) => {
    const abertas = API.notasAbertas();
    const lendo = API.notaEmLeitura && API.notaEmLeitura() === c.id;
    return `<div class="it${abertas.has(c.id) ? ' aberta' : ''}${lendo ? ' lendo' : ''}${i < 10 ? ' entra' : ''}" data-nid="${c.id}" style="animation-delay:${i * 24}ms">
      <button type="button" class="it-corpo" data-abrir="${c.id}">
        <span class="nm${c.nome ? '' : ' sem'}">${c.nome || '+ nome'}</span>
        <span class="pv">${c.txt}</span>
      </button>
    </div>`;
  }).join('');
}
function abrirMural(id) {
  foco = id;
  muralAberto = true;
  const w = $('mural');
  const cards = notasDe(id);
  const p = pasta(id);
  const nSub = filhos(id).length;
  const cols = larguraMural(cards.length) >= 392 ? 2 : 1;
  w.style.setProperty('--cols', cols);
  w.innerHTML = `<div class="mural-hd"><strong>${p.nome}</strong>
      <span class="n">${cards.length} ${cards.length === 1 ? 'nota aqui' : 'notas aqui'}</span>
      <button type="button" class="x" data-fecharmural="1" aria-label="Fechar">✕</button></div>
    <div class="mural-body" id="muralBody">${fichasHTML(cards)}</div>
    ${nSub ? `<div class="mural-rod">${nSub} ${nSub === 1 ? 'subpasta continua' : 'subpastas continuam'} na órbita, atrás deste cartão</div>` : ''}`;
  w.classList.add('viva');
  posicionarMural();
  requestAnimationFrame(() => {
    w.classList.add('on');
    if ($('palco').classList.contains('estreito') && !(API.muralLivre && API.muralLivre())) {
      const r = w.getBoundingClientRect();
      camY = -r.height / 2; aplicarCam();
    }
  });
  $('dica').classList.add('off');
  API.aoAbrirMural && API.aoAbrirMural();
}
function atualizarFichas() {
  const body = $('muralBody');
  if (!body || !muralAberto) return;
  const its = [...body.querySelectorAll('.it')];
  const cards = notasDe(foco);
  // reaproveita: nunca recria a lista inteira só pra trocar um estado
  its.forEach(el => {
    const c = cards.find(x => x.id === el.dataset.nid);
    if (!c) return;
    el.classList.toggle('aberta', API.notasAbertas().has(c.id));
    el.classList.toggle('lendo', !!(API.notaEmLeitura && API.notaEmLeitura() === c.id));
  });
}
function posicionarMural() {
  const w = $('mural');
  if (!muralAberto) return;
  if (API.muralLivre && API.muralLivre()) return;   // proposta 5: quem manda é a mão
  const est = $('palco').classList.contains('estreito');
  const fio = $('fio');
  if (est) { w.style.left = ''; w.style.top = ''; w.style.width = ''; w.style.setProperty('--org', '50% 100%'); fio.style.opacity = '0'; return }
  const r = $('orbpalco').getBoundingClientRect();
  const cards = notasDe(foco);
  const lw = larguraMural(cards.length);
  const a = API.anguloMural ? API.anguloMural() : anguloVao();
  const util = API.larguraUtil ? API.larguraUtil(r.width) : r.width;
  const cx = r.width / 2 + camX, cy = r.height / 2 + camY;
  const alt = w.offsetHeight || 240;
  const rFoco = ($('palco').classList.contains('estreito') ? 106 : 132) / 2;
  const dist = rFoco * camS + 40 + lw / 2;
  const lim = (v, meia, tot) => Math.max(meia + 10, Math.min(tot - meia - 10, v));
  const x = lim(cx + Math.cos(a) * dist, lw / 2, util);
  const y = lim(cy + Math.sin(a) * dist, alt / 2, r.height);
  w.style.width = lw + 'px';
  w.style.left = (x - lw / 2) + 'px';
  w.style.top = (y - alt / 2) + 'px';
  w.style.setProperty('--org', (50 - Math.cos(a) * 50) + '% ' + (50 - Math.sin(a) * 50) + '%');
  desenhaFio(cx, cy, x, y, (rFoco + 4) * camS, Math.min(lw, alt) / 2);
}
function desenhaFio(cx, cy, mx, my, de, recuo) {
  const svg = $('fio');
  const dx = mx - cx, dy = my - cy, d = Math.hypot(dx, dy);
  const ate = d - recuo;
  if (!d || ate - de < 14) { svg.style.opacity = '0'; return }
  const ux = dx / d, uy = dy / d;
  let l = svg.querySelector('line');
  if (!l) { l = document.createElementNS('http://www.w3.org/2000/svg', 'line'); svg.appendChild(l) }
  l.setAttribute('x1', (cx + ux * de).toFixed(1)); l.setAttribute('y1', (cy + uy * de).toFixed(1));
  l.setAttribute('x2', (cx + ux * ate).toFixed(1)); l.setAttribute('y2', (cy + uy * ate).toFixed(1));
  svg.style.opacity = '1';
}
function fecharMural() {
  muralAberto = false;
  const w = $('mural');
  $('fio').style.opacity = '0';
  w.classList.remove('on');
  setTimeout(() => { if (!muralAberto) { w.classList.remove('viva'); w.innerHTML = '' } }, 360);
  camX = 0; camY = 0; aplicarCam();
  API.aoFecharMural && API.aoFecharMural();
}
function aplicarCam() {
  $('mundo').style.transform = `translate(${camX}px,${camY}px) scale(${camS})`;
  if (muralAberto) posicionarMural();
  API.aoMoverCam && API.aoMoverCam();
}

/* ─── navegação ─── */
function irPara(id) {
  const era = foco;
  foco = id;
  renderTrilha(); renderOrbita();
  if (muralAberto) { if (notasDe(id).length || !filhos(id).length) abrirMural(id); else fecharMural() }
  $('dica').classList.add('off');
  API.aoTrocarFoco && API.aoTrocarFoco(id, era);
}

/* ─── arrastar qualquer coisa, com drop em cima de pasta ─── */
function arrastavel(alca, alvoEl, opc) {
  opc = opc || {};
  alca.addEventListener('pointerdown', e => {
    if (e.button) return;
    if (e.target.closest('button')) return;   // ✕ e afins continuam sendo botão
    e.preventDefault();
    const r = alvoEl.getBoundingClientRect();
    const pai = (opc.pai || alvoEl.offsetParent).getBoundingClientRect();
    const ox = e.clientX, oy = e.clientY;
    // Em espaço com zoom (proposta 3) o delta de tela precisa virar delta de
    // mundo: a 60% de zoom, 10px de mouse são ~17px de mundo.
    const esc = opc.escala ? opc.escala() : 1;
    const l0 = esc !== 1 ? (parseFloat(alvoEl.style.left) || 0) : r.left - pai.left;
    const t0 = esc !== 1 ? (parseFloat(alvoEl.style.top) || 0) : r.top - pai.top;
    let ativo = false, bolhaAtual = null;
    opc.aoPegar && opc.aoPegar();
    const mover = ev => {
      if (!ativo) { if (Math.hypot(ev.clientX - ox, ev.clientY - oy) < 4) return; ativo = true; alvoEl.classList.add('arrastando') }
      const nx = l0 + (ev.clientX - ox) / esc, ny = t0 + (ev.clientY - oy) / esc;
      alvoEl.style.left = nx + 'px'; alvoEl.style.top = ny + 'px';
      const b = bolhaEmPonto(ev.clientX, ev.clientY);
      if (bolhaAtual && bolhaAtual !== b) bolhaAtual.classList.remove('alvo');
      bolhaAtual = b; if (b) b.classList.add('alvo');
      opc.aoMover && opc.aoMover(nx, ny);
    };
    const soltar = ev => {
      document.removeEventListener('pointermove', mover); document.removeEventListener('pointerup', soltar);
      alvoEl.classList.remove('arrastando');
      bolhaAtual && bolhaAtual.classList.remove('alvo');
      if (!ativo) { opc.aoClicar && opc.aoClicar(); return }
      const b = bolhaEmPonto(ev.clientX, ev.clientY);
      if (b) { b.classList.add('engoliu'); setTimeout(() => b.classList.remove('engoliu'), 340); opc.aoSoltarEmPasta && opc.aoSoltarEmPasta(b.dataset.id) }
      else opc.aoSoltar && opc.aoSoltar();
    };
    document.addEventListener('pointermove', mover); document.addEventListener('pointerup', soltar);
  });
}
// hit-test por retângulo: funciona mesmo se a bolha estiver atrás de algo
function bolhaEmPonto(x, y) {
  for (const no of document.querySelectorAll('#mundo .no')) {
    const r = no.getBoundingClientRect();
    const cx = r.left + r.width / 2, cy = r.top + r.height / 2;
    if (Math.hypot(x - cx, y - cy) <= r.width / 2) return no;
  }
  return null;
}

/* ─── raio-x: varre o palco e pergunta quem recebe o clique em cada ponto ─── */
let raioxLigado = false;
function desenharRaiox() {
  const cv = $('raioxC'), box = $('palco').getBoundingClientRect();
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  cv.width = box.width * dpr; cv.height = box.height * dpr;
  const g = cv.getContext('2d'); g.scale(dpr, dpr);
  g.clearRect(0, 0, box.width, box.height);
  const passo = 13;
  const cena = $('cena').getBoundingClientRect();
  for (let y = cena.top + 4; y < cena.bottom - 2; y += passo) {
    for (let x = cena.left + 4; x < cena.right - 2; x += passo) {
      const el = document.elementFromPoint(x, y);
      let cor = null;
      if (!el) cor = null;
      else if (el.closest('[data-nota],.janela,.leitor,.carta,.doca-painel,.lomba')) cor = 'rgba(74,163,255,.55)';
      else if (el.closest('#mural,.no,#trilha,.barra')) cor = 'rgba(61,220,151,.5)';
      else if (el.closest('#orbpalco,#cena,.orbpalco')) cor = 'rgba(61,220,151,.22)';
      else cor = 'rgba(255,77,77,.55)';
      // no modo "como é hoje" a folha invisível engole tudo — menos a própria
      // janela, que continua respondendo (é o único lugar que funciona)
      if (el && el.closest('.camada-morta') && !el.closest('[data-nota]')) cor = 'rgba(255,77,77,.6)';
      if (!cor) continue;
      g.fillStyle = cor;
      g.fillRect(x - box.left - 2.5, y - box.top - 2.5, 5, 5);
    }
  }
}
function toggleRaiox() {
  raioxLigado = !raioxLigado;
  $('raiox').classList.toggle('on', raioxLigado);
  $('bRaiox').setAttribute('aria-pressed', raioxLigado);
  if (raioxLigado) desenharRaiox();
}

/* ─── chrome: tema, tela, cliques globais ─── */
function setTema(t) {
  document.body.dataset.tema = t;
  $('bClaro').setAttribute('aria-pressed', t === 'claro');
  $('bEscuro').setAttribute('aria-pressed', t === 'escuro');
  if (raioxLigado) requestAnimationFrame(desenharRaiox);
}
function setTela(estreito) {
  $('palco').classList.toggle('estreito', estreito);
  $('bLargo').setAttribute('aria-pressed', !estreito);
  $('bEstreito').setAttribute('aria-pressed', estreito);
  renderOrbita();
  if (muralAberto) abrirMural(foco);
  API.aoTrocarTela && API.aoTrocarTela(estreito);
  if (raioxLigado) setTimeout(desenharRaiox, 460);
}
document.addEventListener('click', e => {
  const ir = e.target.closest('[data-ir]');
  if (ir) { irPara(ir.dataset.ir); return }
  const fm = e.target.closest('[data-fecharmural]');
  if (fm) { fecharMural(); return }
  const ab = e.target.closest('[data-abrir]');
  if (ab) { API.abrirNota(ab.dataset.abrir, ab); return }
  const no = e.target.closest('#mundo .no');
  if (no) {
    if (no.classList.contains('foco')) { muralAberto ? fecharMural() : abrirMural(foco) }
    else irPara(no.dataset.id);
    return;
  }
});
$('bClaro').onclick = () => setTema('claro');
$('bEscuro').onclick = () => setTema('escuro');
$('bLargo').onclick = () => setTela(false);
$('bEstreito').onclick = () => setTela(true);
$('bRaiox').onclick = toggleRaiox;
$('bEnquadrar').onclick = () => { $('mundo').style.transition = ''; camX = 0; camY = 0; camS = 1; aplicarCam() };
$('orbpalco').addEventListener('wheel', e => {
  e.preventDefault();
  camS = Math.min(1.8, Math.max(0.45, camS * (e.deltaY < 0 ? 1.08 : 0.926)));
  $('mundo').style.transition = 'none';
  aplicarCam();
}, { passive: false });
window.addEventListener('resize', () => { renderOrbita(); if (muralAberto) abrirMural(foco); if (raioxLigado) desenharRaiox() });

/* pan do palco (arrastar o fundo) — continua vivo em todas as propostas */
(function () {
  const p = $('orbpalco');
  p.addEventListener('pointerdown', e => {
    if (e.target.closest('.no,#mural,[data-nota],.janela,.leitor,.carta,.lomba')) return;
    const ox = e.clientX, oy = e.clientY, x0 = camX, y0 = camY;
    const mv = ev => { camX = x0 + ev.clientX - ox; camY = y0 + ev.clientY - oy; $('mundo').style.transition = 'none'; aplicarCam() };
    const up = () => { document.removeEventListener('pointermove', mv); document.removeEventListener('pointerup', up); $('mundo').style.transition = '' };
    document.addEventListener('pointermove', mv); document.addEventListener('pointerup', up);
  });
})();
