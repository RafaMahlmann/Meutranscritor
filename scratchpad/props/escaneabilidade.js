// Mede ESCANEABILIDADE: quantas notas dá pra ver ao mesmo tempo, sem rolar,
// depois de "entrar" numa pasta com 10 notas variadas.
const { chromium } = require('playwright-core');
const CHROME = 'C:/Users/xrafa/AppData/Local/ms-playwright/chromium-1232/chrome-win64/chrome.exe';
const A = {
  1: 'proposta_1_aqui_e_la_dentro.html',
  2: 'proposta_2_maco_de_notas.html',
  3: 'proposta_3_espiada_ancorada.html',
  4: 'proposta_4_lombada_em_degraus.html',
  5: 'proposta_5_luas.html'
};
const SHOTS = 'C:/Users/xrafa/Programas/Meutranscritor/scratchpad/escan-shots/';
require('fs').mkdirSync(SHOTS, { recursive: true });

// 7 notas extras em Projetos (f3), conteúdo bem variado — curtas e longas
const EXTRAS = `
NOTAS.push(
 {id:'x1',nome:'Orçamento',pasta:'f3',t:'Pedir três orçamentos antes de fechar. O último veio 40% acima do primeiro e ninguém explicou a diferença.',h:'qua 09:12'},
 {id:'x2',nome:'',pasta:'f3',t:'Ligar pro Marcos.',h:'ter 22:03'},
 {id:'x3',nome:'Roteiro da apresentação',pasta:'f3',t:'Abrir com o problema, não com a solução. Três slides de contexto, um de número, um de pedido. Ensaiar em voz alta pelo menos duas vezes — sempre me perco na transição do meio.',h:'ter 15:40'},
 {id:'x4',nome:'Senhas do servidor',pasta:'f3',t:'Trocar tudo depois que o estagiário sair. Anotar no gerenciador, não no papel.',h:'seg 18:22'},
 {id:'x5',nome:'',pasta:'f3',t:'ideia solta: e se a busca mostrasse o trecho que casou em vez do começo da nota?',h:'seg 08:05'},
 {id:'x6',nome:'Contrato — revisar cláusula 7',pasta:'f3',t:'A cláusula 7 fala em exclusividade por 24 meses. Isso trava tudo. Pedir pra reduzir pra 6 ou tirar. O resto do contrato está ok, o pagamento em 30 dias eu aceito.',h:'dom 11:47'},
 {id:'x7',nome:'Livros',pasta:'f3',t:'Pra ler nas férias: o do arquiteto dinamarquês, o de sistemas complexos e aquele romance que a Bia insistiu.',h:'sáb 16:30'}
);`;

const abrir = () => {
  if (document.querySelector('.fcp.on,.pop.on,.balao.on')) return;
  const mc = document.getElementById('maco'); if (mc && mc.offsetWidth) { mc.click(); return }
  const l = document.getElementById('lomb'); if (l) { if (!l.classList.contains('aberta')) document.getElementById('lombFace').click(); return }
  const lua = document.querySelector('.lua:not(.mais)'); if (lua) { lua.click(); return }
  document.querySelector('.orb-foco').click();
};

// conta itens de nota TOTALMENTE visíveis dentro do container rolável
function medir() {
  const cont = document.querySelector('.fcp.on .fcp-body, .pop.on .pop-pg.a, .lomb.aberta .lomb-body, .balao.on .balao-tx');
  const out = { container: null, itens_no_dom: 0, itens_inteiros: 0, itens_parciais: 0, alt_item: 0, linhas_previa: 0, titulos_legiveis: [] };
  if (cont) {
    const cr = cont.getBoundingClientRect();
    out.container = Math.round(cr.width) + 'x' + Math.round(cr.height);
    out.rolagem_total = cont.scrollHeight;
    const its = [...cont.querySelectorAll('.it')];
    out.itens_no_dom = its.length;
    its.forEach(el => {
      const r = el.getBoundingClientRect();
      if (r.top >= cr.top - 1 && r.bottom <= cr.bottom + 1) { out.itens_inteiros++; out.titulos_legiveis.push((el.querySelector('.nm') || el).textContent.trim()) }
      else if (r.bottom > cr.top && r.top < cr.bottom) out.itens_parciais++;
    });
    if (its[0]) {
      out.alt_item = Math.round(its[0].getBoundingClientRect().height);
      const pv = its[0].querySelector('.pv');
      if (pv) { const cs = getComputedStyle(pv); out.linhas_previa = cs.webkitLineClamp || cs.lineClamp || '(sem clamp)'; out.fonte_previa = cs.fontSize }
    }
  }
  // P5: luas
  const luas = [...document.querySelectorAll('.lua:not(.mais)')];
  if (luas.length) {
    out.container = 'luas na órbita';
    out.itens_no_dom = luas.length + (document.querySelector('.lua.mais') ? 1 : 0);
    out.itens_inteiros = luas.length;
    out.linhas_previa = '0 (só rótulo)';
    out.titulos_legiveis = luas.map(l => {
      const r = l.querySelector('.rot');
      return r && getComputedStyle(r).display !== 'none' ? r.textContent.trim() : '(sem rótulo)';
    });
    const b = document.querySelector('.balao.on');
    if (b) out.balao_texto_de_1_nota = true;
  }
  return out;
}

(async () => {
  const b = await chromium.launch({ executablePath: CHROME });
  const res = [];
  for (const n of [1, 2, 3, 4, 5]) {
    const ctx = await b.newContext({ viewport: { width: 1320, height: 880 }, deviceScaleFactor: 1 });
    const p = await ctx.newPage();
    const erros = [];
    p.on('pageerror', e => erros.push(String(e)));
    p.on('console', m => { if (m.type() === 'error') erros.push(m.text()) });
    await p.goto('http://127.0.0.1:8843/scratchpad/' + A[n], { waitUntil: 'load' });
    await p.waitForTimeout(600);
    await p.evaluate(EXTRAS);
    await p.evaluate(() => irPara('f3'));
    await p.waitForTimeout(800);
    await p.evaluate(abrir);
    await p.waitForTimeout(900);
    // P4 precisa de 2 toques pra chegar no degrau cheio; medir o degrau 1 (1 toque)
    const m1 = await p.evaluate(medir);
    await p.screenshot({ path: SHOTS + 'p' + n + '_orbita_10notas.png' });
    // mobile
    await p.evaluate(() => setLarg('estreito'));
    await p.waitForTimeout(1200);
    await p.evaluate(abrir);
    await p.waitForTimeout(900);
    const m2 = await p.evaluate(medir);
    await p.screenshot({ path: SHOTS + 'p' + n + '_375_10notas.png' });
    res.push({ P: n, desktop: m1, mobile375: m2, erros });
    await ctx.close();
  }

  // baseline: lista de hoje + lista nova de cada proposta (modo lista, 16 notas originais)
  const listas = [];
  for (const n of [1, 2, 3, 4, 5]) {
    const ctx = await b.newContext({ viewport: { width: 1320, height: 880 } });
    const p = await ctx.newPage();
    await p.goto('http://127.0.0.1:8843/scratchpad/' + A[n], { waitUntil: 'load' });
    await p.waitForTimeout(500);
    await p.evaluate(() => { setCena('lista'); setVer('hoje') });
    await p.waitForTimeout(500);
    const hoje = await p.evaluate(() => {
      const c = document.querySelector('.cena-lista'), cr = c.getBoundingClientRect();
      const cs = [...document.querySelectorAll('.hoje-card')];
      let inteiros = 0, parciais = 0;
      cs.forEach(el => { const r = el.getBoundingClientRect(); if (r.top >= cr.top - 1 && r.bottom <= cr.bottom + 1) inteiros++; else if (r.bottom > cr.top && r.top < cr.bottom) parciais++ });
      return { cards: cs.length, alt: Math.round(cs[0].getBoundingClientRect().height), inteiros, parciais, rolagem: c.scrollHeight };
    });
    await p.evaluate(() => setVer('novo'));
    await p.waitForTimeout(700);
    const novo = await p.evaluate(() => {
      const c = document.querySelector('.cena-lista'), cr = c.getBoundingClientRect();
      const cs = [...document.querySelectorAll('.nc')];
      let inteiros = 0, parciais = 0, invisiveis = 0;
      cs.forEach(el => {
        const r = el.getBoundingClientRect(), o = +getComputedStyle(el).opacity;
        if (o < 0.05) { invisiveis++; return }
        if (r.top >= cr.top - 1 && r.bottom <= cr.bottom + 1) inteiros++; else if (r.bottom > cr.top && r.top < cr.bottom) parciais++;
      });
      const cl = cs[0] ? getComputedStyle(cs[0].querySelector('.tx')).webkitLineClamp : null;
      return { cards_no_dom: cs.length, alt: cs[0] ? Math.round(cs[0].getBoundingClientRect().height) : 0, inteiros, parciais, invisiveis_opacidade0: invisiveis, clamp: cl, rolagem: c.scrollHeight };
    });
    await p.screenshot({ path: SHOTS + 'p' + n + '_lista.png' });
    listas.push({ P: n, hoje, novo });
    await ctx.close();
  }
  console.log('=== ÓRBITA (pasta Projetos com 10 notas diretas) ===');
  console.log(JSON.stringify(res, null, 1));
  console.log('=== MODO LISTA (16 notas) ===');
  console.log(JSON.stringify(listas, null, 1));
  await b.close();
})();
