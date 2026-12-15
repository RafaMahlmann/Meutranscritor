const path = require('path');
const pw = require('playwright-core');

const ok = [], ruim = [];
function conf(nome, valor, esperado) {
  const bate = JSON.stringify(valor) === JSON.stringify(esperado);
  (bate ? ok : ruim).push(nome + (bate ? '' : '  -> ' + JSON.stringify(valor) + ' (esperava ' + JSON.stringify(esperado) + ')'));
}

async function roda(nome, tipo, exe) {
  console.log('\n========== ' + nome + ' ==========');
  const b = await tipo.launch({ executablePath: exe });
  const c = await b.newContext({ viewport: { width: 1280, height: 900 } });
  await c.addInitScript(() => {
    localStorage.setItem('vox_mic_granted', '1'); localStorage.setItem('vox_onboarded', '1');
    localStorage.setItem('vox_intro_seen', '1'); localStorage.setItem('vox_pular_porta_simples', '1');
  });
  const page = await c.newPage();
  const erros = [];
  page.on('pageerror', e => erros.push('pageerror: ' + e.message));
  page.on('console', m => { if (m.type() === 'error') erros.push('console: ' + m.text().slice(0, 150)); });
  await page.goto('http://localhost:8010/index.html', { waitUntil: 'domcontentloaded' });
  await page.waitForTimeout(1500);

  // ── 1) CONFIG: padrão, gravação e a migração de quem já tinha desligado ──
  const r1 = await page.evaluate(() => {
    localStorage.removeItem('vox_bkp_cfg'); localStorage.removeItem('vox_lembrete_backup_off');
    const padrao = _bkpCfg();
    localStorage.setItem('vox_lembrete_backup_off', '1');
    const migrado = _bkpCfg().ligado;
    localStorage.removeItem('vox_lembrete_backup_off'); localStorage.removeItem('vox_bkp_cfg');
    _bkpSalvar({ notas: 5, dias: 0 });
    const salvo = _bkpCfg();
    // lixo no localStorage não pode derrubar o app
    localStorage.setItem('vox_bkp_cfg', '{{{nao e json');
    const resistiu = _bkpCfg().notas;
    localStorage.removeItem('vox_bkp_cfg');
    return { padrao, migrado, salvo: { notas: salvo.notas, dias: salvo.dias }, resistiu };
  });
  conf('1a padrão = 15 notas / 7 dias / ligado',
    [r1.padrao.ligado, r1.padrao.notas, r1.padrao.dias, r1.padrao.freq, r1.padrao.hora], [true, 15, 7, 'semana', 19]);
  conf('1b quem já tinha desligado continua desligado', r1.migrado, false);
  conf('1c grava o que foi escolhido', r1.salvo, { notas: 5, dias: 0 });
  conf('1d json corrompido volta pro padrão em vez de quebrar', r1.resistiu, 15);

  // ── 2) O GATILHO obedece a config (era constante fixa no código) ──
  const r2 = await page.evaluate(() => {
    document.getElementById('voxConvite').style.display = 'none';
    const palavras = ['alfa', 'bravo', 'charlie', 'delta', 'eco', 'fox'];
    for (let i = 0; i < 6; i++) addCard('nota ' + palavras[i] + ' ' + i, null, 0, 'texto', '', true, null, null, [], '', 'livre', false, '');
    saveHistory();
    const haDezDias = new Date(Date.now() - 10 * 86400000).toISOString();
    const testar = (cfg) => {
      _voxFecharLembrete();
      localStorage.removeItem('vox_lembrete_adiado_ate');
      localStorage.setItem('vox_last_backup', haDezDias);
      localStorage.setItem('vox_bkp_cfg', JSON.stringify(Object.assign(_bkpCfg(), cfg)));
      _voxCheckLembreteBackup();
      return document.getElementById('voxLembrete').style.display === 'flex';
    };
    return {
      poucasNotas: testar({ ligado: true, notas: 5, dias: 0 }),   // 6 notas >= 5 -> avisa
      muitasNotas: testar({ ligado: true, notas: 50, dias: 0 }),  // 6 notas < 50 -> cala
      porTempo: testar({ ligado: true, notas: 0, dias: 7 }),      // 10 dias >= 7 -> avisa
      tempoLongo: testar({ ligado: true, notas: 0, dias: 30 }),   // 10 dias < 30 -> cala
      ambosNunca: testar({ ligado: true, notas: 0, dias: 0 }),    // "nunca" nos dois -> cala
      desligado: testar({ ligado: false, notas: 5, dias: 1 })     // desligado -> cala
    };
  });
  conf('2a 6 notas com gatilho em 5 -> avisa', r2.poucasNotas, true);
  conf('2b 6 notas com gatilho em 50 -> cala', r2.muitasNotas, false);
  conf('2c 10 dias com gatilho em 7 -> avisa', r2.porTempo, true);
  conf('2d 10 dias com gatilho em 30 -> cala', r2.tempoLongo, false);
  conf('2e os dois em "nunca" -> cala', r2.ambosNunca, false);
  conf('2f lembretes desligados -> cala', r2.desligado, false);

  // ── 3) O BOTÃO NOVO leva mesmo à seção certa, e ela acende ──
  const r3 = await page.evaluate(async () => {
    localStorage.setItem('vox_bkp_cfg', JSON.stringify({ ligado: true, notas: 5, dias: 7 }));
    _voxFecharLembrete();
    localStorage.removeItem('vox_lembrete_adiado_ate');
    _voxCheckLembreteBackup();
    const temBotao = !!document.querySelector('#voxLembrete button[onclick="_voxLembreteConfigurar()"]');
    const rotulo = (document.querySelector('#voxLembrete button[onclick="_voxLembreteConfigurar()"]') || {}).textContent || null;
    document.querySelector('.modal').scrollTop = 0;
    document.querySelector('#voxLembrete button[onclick="_voxLembreteConfigurar()"]').click();
    await new Promise(r => setTimeout(r, 350));
    const sec = document.getElementById('bkpSecao');
    const acendeu = !!sec && sec.classList.contains('bkp-acende');
    // a mira se corrige enquanto o painel assenta (ResizeObserver, até 2s)
    await new Promise(r => setTimeout(r, 1600));
    const caixa = document.querySelector('.modal');
    const abas = document.querySelector('.cfg-tabs');
    const topoDaSecao = sec.getBoundingClientRect().top - caixa.getBoundingClientRect().top;
    return {
      temBotao, rotulo, acendeu,
      abriuConfig: document.getElementById('overlay').classList.contains('on'),
      abaGeral: document.getElementById('cfgPaneGeral').style.display === 'block',
      secaoExiste: !!sec,
      // o título tem que ficar logo abaixo da barra de abas (que é sticky),
      // nem escondido atrás dela nem no meio da seção
      rolouAteOTitulo: topoDaSecao > 0 && topoDaSecao < abas.getBoundingClientRect().height + 25,
      naoFicouParado: caixa.scrollTop > 100,
      _medidas: { topoDaSecao: Math.round(topoDaSecao), abasH: Math.round(abas.getBoundingClientRect().height), scrollTop: Math.round(caixa.scrollTop) },
      // o rótulo muda conforme o aparelho conseguir ou não automatizar
      podeAutomatizar: _bkpPodeAutomatizar()
    };
  });
  conf('3a o aviso ganhou o botão', r3.temBotao, true);
  conf('3b o rótulo combina com o aparelho', r3.rotulo, r3.podeAutomatizar ? 'Fazer sozinho' : 'Configurar');
  conf('3c abriu as configurações', r3.abriuConfig, true);
  conf('3d parou na aba Geral', r3.abaGeral, true);
  conf('3e a seção existe', r3.secaoExiste, true);
  conf('3f a seção acendeu pra não ter que caçar', r3.acendeu, true);
  conf('3g rolou de verdade, não ficou no topo da aba', r3.naoFicouParado, true);
  conf('3h parou no título, não atrás da barra de abas nem no meio', r3.rolouAteOTitulo, true);
  if (!r3.rolouAteOTitulo) console.log('     medidas:', JSON.stringify(r3._medidas));

  // ── 4) OS CONTROLES refletem e gravam o estado ──
  const r4 = await page.evaluate(() => {
    localStorage.setItem('vox_bkp_cfg', JSON.stringify({ ligado: true, notas: 25, dias: 3, freq: 'mes', hora: 8 }));
    _bkpInit();
    const lido = {
      chk: document.getElementById('bkpLigadoChk').checked,
      notas: document.getElementById('bkpNotasSel').value,
      dias: document.getElementById('bkpDiasSel').value,
      freq: document.getElementById('bkpFreqSel').value,
      hora: document.getElementById('bkpHoraSel').value,
      horasNoSeletor: document.getElementById('bkpHoraSel').options.length
    };
    // desligar pelo interruptor apaga o aviso da tela e apaga os gatilhos
    _voxMostrarLembrete('tempo', 9, 4);
    document.getElementById('bkpLigadoChk').checked = false;
    document.getElementById('bkpLigadoChk').dispatchEvent(new Event('change'));
    const aposDesligar = {
      gravou: _bkpCfg().ligado,
      avisoSumiu: document.getElementById('voxLembrete').style.display === 'none',
      gatilhosApagados: document.getElementById('bkpGatilhos').classList.contains('bkp-off')
    };
    // os dois em "nunca" precisam avisar que ficou mudo
    _bkpSalvar({ ligado: true, notas: 0, dias: 0 });
    const mudo = document.getElementById('bkpMudoAviso').style.display === 'block';
    _bkpSalvar({ notas: 15, dias: 7 });
    const mudoSumiu = document.getElementById('bkpMudoAviso').style.display === 'none';
    // os dois caminhos: só um aparece de cada vez
    const auto = document.getElementById('pastaBackupSection').style.display !== 'none';
    const manual = document.getElementById('bkpManualWrap').style.display !== 'none';
    // a linha de estado tem que dizer onde a pessoa está hoje
    localStorage.setItem('vox_last_backup', new Date(Date.now() - 10 * 86400000).toISOString());
    _bkpPintar();
    const comCopia = document.getElementById('bkpAgoraInfo').textContent;
    localStorage.removeItem('vox_last_backup');
    _bkpPintar();
    const semCopia = document.getElementById('bkpAgoraInfo').textContent;
    localStorage.setItem('vox_last_backup', new Date(Date.now() - 10 * 86400000).toISOString());
    return { lido, aposDesligar, mudo, mudoSumiu, umCaminhoSo: auto !== manual, comCopia, semCopia };
  });
  conf('4a os controles mostram o que está salvo',
    [r4.lido.chk, r4.lido.notas, r4.lido.dias, r4.lido.freq, r4.lido.hora], [true, '25', '3', 'mes', '8']);
  conf('4b o seletor de horas tem 06:00..23:00', r4.lido.horasNoSeletor, 18);
  conf('4c desligar grava', r4.aposDesligar.gravou, false);
  conf('4d desligar apaga o aviso que estava na tela', r4.aposDesligar.avisoSumiu, true);
  conf('4e desligado apaga os gatilhos', r4.aposDesligar.gatilhosApagados, true);
  conf('4f "nunca" nos dois avisa que ficou mudo', r4.mudo, true);
  conf('4g e o aviso some quando volta a valer', r4.mudoSumiu, true);
  conf('4h só um dos dois caminhos aparece', r4.umCaminhoSo, true);
  conf('4i diz onde a pessoa está hoje', /notas novas desde o último backup · Faz 10 dias/.test(r4.comCopia), true);
  conf('4j e diz quando ela nunca salvou', r4.semCopia, 'Você ainda não tem nenhuma cópia do seu Vox');

  // ── 5) O .ics: o despertador que toca com o app fechado ──
  const r5 = await page.evaluate(() => {
    let pego = null;
    const orig = window.dl;
    window.dl = (conteudo, nome, tipo) => { pego = { conteudo, nome, tipo } };
    _bkpSalvar({ freq: 'quinzena', hora: 7 });
    _bkpBaixarIcs();
    window.dl = orig;
    if (!pego) return { falhou: 'dl nao foi chamado' };
    const txt = pego.conteudo;
    const linhas = txt.split('\r\n');
    const enc = new TextEncoder();
    const dtstart = (txt.match(/DTSTART:(\d{8}T\d{6})/) || [])[1] || null;
    const amanha = new Date(); amanha.setDate(amanha.getDate() + 1);
    const esperadoDia = amanha.getFullYear() +
      String(amanha.getMonth() + 1).padStart(2, '0') + String(amanha.getDate()).padStart(2, '0');
    return {
      nome: pego.nome, tipo: pego.tipo,
      abreFecha: txt.startsWith('BEGIN:VCALENDAR\r\n') && txt.trim().endsWith('END:VCALENDAR'),
      usaCRLF: txt.indexOf('\n') > 0 && !/[^\r]\n/.test(txt),
      temRrule: (txt.match(/RRULE:(.+)/) || [])[1] || null,
      temAlarme: txt.includes('BEGIN:VALARM') && txt.includes('TRIGGER:-PT5M'),
      temUid: /UID:vox-backup-[a-z0-9]+@/.test(txt),
      dtstart,
      comecaAmanhaNaHora: dtstart === esperadoDia + 'T070000',
      // nenhuma linha pode passar de 75 octetos: alguns calendários recusam
      // o arquivo inteiro, sem dizer por quê
      linhaLonga: linhas.filter(l => enc.encode(l).length > 75).length,
      mensal: (() => {
        let p = null; const o = window.dl; window.dl = (x) => { p = x };
        _bkpSalvar({ freq: 'mes' }); _bkpBaixarIcs(); window.dl = o;
        return (p.match(/RRULE:(.+)/) || [])[1];
      })(),
      semanal: (() => {
        let p = null; const o = window.dl; window.dl = (x) => { p = x };
        _bkpSalvar({ freq: 'semana' }); _bkpBaixarIcs(); window.dl = o;
        return (p.match(/RRULE:(.+)/) || [])[1];
      })()
    };
  });
  conf('5a nome e tipo do arquivo', [r5.nome, r5.tipo], ['vox_lembrete_backup.ics', 'text/calendar;charset=utf-8']);
  conf('5b abre e fecha o VCALENDAR', r5.abreFecha, true);
  conf('5c quebra de linha em CRLF, como o RFC exige', r5.usaCRLF, true);
  conf('5d "a cada 15 dias" vira FREQ=WEEKLY;INTERVAL=2', r5.temRrule, 'FREQ=WEEKLY;INTERVAL=2');
  conf('5e "todo mês" vira FREQ=MONTHLY', r5.mensal, 'FREQ=MONTHLY');
  conf('5f "toda semana" vira FREQ=WEEKLY', r5.semanal, 'FREQ=WEEKLY');
  conf('5g tem alarme 5 min antes', r5.temAlarme, true);
  conf('5h tem UID próprio', r5.temUid, true);
  conf('5i começa amanhã, na hora escolhida', r5.comecaAmanhaNaHora, true);
  conf('5j nenhuma linha passa de 75 octetos', r5.linhaLonga, 0);

  // ── 6) REGRESSÃO: o outro .ics do app (exportar cards pro calendário) ──
  //     Este teste existe porque as funções _icsEsc/_icsDobrar são as mesmas
  //     nos dois lugares — e eu quase criei uma segunda cópia delas.
  const r6 = await page.evaluate(() => ({
    esc: _icsEsc('a;b,c\\d\ne'),
    dobra: _icsDobrar('X'.repeat(200)).split('\r\n').every((l, i) => new TextEncoder().encode(l).length <= (i ? 75 : 75)),
    carimbo: /^\d{8}T\d{6}Z$/.test(_icsCarimbo(new Date()))
  }));
  conf('6a _icsEsc continua escapando na ordem certa', r6.esc, 'a\\;b\\,c\\\\d\\ne');
  conf('6b _icsDobrar continua dobrando por octeto', r6.dobra, true);
  conf('6c _icsCarimbo continua carimbando em UTC', r6.carimbo, true);

  console.log('  ok:', ok.length, '| falhas:', ruim.length);
  ruim.forEach(x => console.log('   X ' + x));
  console.log('  erros de console:', erros.length ? JSON.stringify(erros.slice(0, 6)) : '(nenhum)');
  await b.close();
  return ruim.length + erros.length;
}

(async () => {
  const ch = path.join(process.env.USERPROFILE, 'AppData/Local/ms-playwright/chromium-1232/chrome-win64/chrome.exe');
  const wk = path.join(process.env.USERPROFILE, 'AppData/Local/ms-playwright/webkit-2336/Playwright.exe');
  let e = 0;
  e += await roda('CHROMIUM', pw.chromium, ch);
  ok.length = 0; ruim.length = 0;
  e += await roda('WEBKIT', pw.webkit, wk);
  console.log('\n>>> problemas:', e);
  if (e) process.exit(1);
})().catch(e => { console.error('FALHOU:', e); process.exit(1); });
