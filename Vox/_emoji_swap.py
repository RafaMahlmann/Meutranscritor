# -*- coding: utf-8 -*-
import re, urllib.parse
P=r'C:\Users\xrafa\Programas\Meutranscritor\index.html'
src=open(P,encoding='utf-8').read()
ico={}
for m in re.finditer(r"(\w+):'(<svg[^']*?)',",src): ico[m.group(1)]=m.group(2)
def sp(k): return '<span class="svgi" aria-hidden="true">'+ico[k]+'</span>'
R=[]
def add(old,new,exp=1): R.append((old,new,exp))

# ── HTML estático ──
add('<button class="gbtn" id="btnLang" onclick="setLang(currentLang===\'pt\'?\'en\':\'pt\')" title="Language / Idioma">🌐 PT</button>',
    '<button class="gbtn" id="btnLang" onclick="setLang(currentLang===\'pt\'?\'en\':\'pt\')" title="Language / Idioma">'+sp('globe')+' <span class="btn-lang-txt">PT</span></button>')
add('<button class="gbtn" id="themeBtn" onclick="toggleSkinPop()" title="Aparência" data-i18n-title>🎨 <span data-i18n>Aparência</span></button>',
    '<button class="gbtn" id="themeBtn" onclick="toggleSkinPop()" title="Aparência" data-i18n-title>'+sp('palette')+' <span data-i18n>Aparência</span></button>')
add('<button class="skin-mode" data-mode="light" onclick="setTheme(\'light\')" data-i18n>☀️ Claro</button>',
    '<button class="skin-mode" data-mode="light" onclick="setTheme(\'light\')">'+sp('sun')+' <span data-i18n>Claro</span></button>')
add('<button class="skin-mode" data-mode="dark" onclick="setTheme(\'dark\')" data-i18n>🌙 Escuro</button>',
    '<button class="skin-mode" data-mode="dark" onclick="setTheme(\'dark\')">'+sp('moon')+' <span data-i18n>Escuro</span></button>')
add('<button class="btn-go" id="btnGo" onclick="confirmTranscribe()" data-i18n>▶ Transcrever</button>',
    '<button class="btn-go" id="btnGo" onclick="confirmTranscribe()">'+sp('play')+' <span data-i18n>Transcrever</span></button>')
add('white-space:nowrap" data-i18n>⚙️ Configurar agora</button>',
    'white-space:nowrap">'+sp('gear')+' <span data-i18n>Configurar agora</span></button>')
add('<div class="stat" id="statTime">⏱️ <strong id="stime">0 min</strong></div>',
    '<div class="stat" id="statTime">'+sp('clock')+' <strong id="stime">0 min</strong></div>')
add('<div class="section-title" data-i18n>✨ IA de texto — os cérebros do Vox</div>',
    '<div class="section-title">'+sp('sparkles')+' <span data-i18n>IA de texto — os cérebros do Vox</span></div>')
add('<a href="https://console.groq.com/keys" target="_blank" rel="noopener noreferrer" data-i18n>🌐 criar chave Groq</a>',
    '<a href="https://console.groq.com/keys" target="_blank" rel="noopener noreferrer">'+sp('globe')+' <span data-i18n>criar chave Groq</span></a>')
add('<a href="https://z.ai" target="_blank" rel="noopener noreferrer" data-i18n>🌐 site oficial</a>',
    '<a href="https://z.ai" target="_blank" rel="noopener noreferrer">'+sp('globe')+' <span data-i18n>site oficial</span></a>')
add('<summary data-i18n>⚙️ Avançado — endereço e modelo</summary>',
    '<summary>'+sp('gear')+' <span data-i18n>Avançado — endereço e modelo</span></summary>')
add('<button class="gbtn" onclick="exportSummaryObsidian()" id="btnSummaryObs" style="display:none" data-i18n>📗 Exportar Obsidian</button>',
    '<button class="gbtn" onclick="exportSummaryObsidian()" id="btnSummaryObs" style="display:none;align-items:center;gap:5px">'+sp('obsidian')+' <span data-i18n>Exportar Obsidian</span></button>')
add('<button class="ob-lang" onclick="_obToggleLang()" title="Language / Idioma" data-i18n-title>🌐 <span id="obLangLabel">PT</span></button>',
    '<button class="ob-lang" onclick="_obToggleLang()" title="Language / Idioma" data-i18n-title>'+sp('globe')+' <span id="obLangLabel">PT</span></button>')
add('class="ob-link" data-i18n>🔗 Abrir console.groq.com/keys</a>',
    'class="ob-link">'+sp('link')+' <span data-i18n>Abrir console.groq.com/keys</span></a>')
add('class="ob-link" data-i18n>🔗 Criar conta grátis no AssemblyAI</a>',
    'class="ob-link">'+sp('link')+' <span data-i18n>Criar conta grátis no AssemblyAI</span></a>')
add('<span>🔗</span><span data-i18n>Compartilhe com seus amigos</span>',
    sp('link')+'<span data-i18n>Compartilhe com seus amigos</span>')
add('<div style="font-size:42px">⚙️</div>',
    '<div style="color:var(--text3)"><span class="svgi" style="width:42px;height:42px;vertical-align:0" aria-hidden="true">'+ico['gear']+'</span></div>')

# CSS ::before do card arquivado: emoji 📦 vira máscara SVG
arc=ico['archive'].replace('currentColor','black')
if 'xmlns' not in arc: arc=arc.replace('<svg ',"<svg xmlns='http://www.w3.org/2000/svg' ",1)
du=urllib.parse.quote(arc,safe="/:'()=,;")
add(".card.achado-arquivado::before{content:'📦';position:absolute;top:8px;right:10px;font-size:12px;z-index:3;opacity:.75;pointer-events:none}",
    ".card.achado-arquivado::before{content:'';position:absolute;top:8px;right:10px;width:12px;height:12px;z-index:3;opacity:.75;pointer-events:none;background:var(--text3);-webkit-mask:url(\"data:image/svg+xml;utf8,"+du+"\") center/contain no-repeat;mask:url(\"data:image/svg+xml;utf8,"+du+"\") center/contain no-repeat}")

# ── JS: setters e código fora de template ──
add("if(btn)btn.textContent=currentLang==='en'?'🌐 EN':'🌐 PT';",
    "if(btn){const _l=btn.querySelector('.btn-lang-txt');if(_l)_l.textContent=currentLang==='en'?'EN':'PT';}")
add("h.textContent='⠿';","h.innerHTML='<span class=\"svgi\">'+ICO.grip+'</span>';")
add("badge.textContent=trimmed?(card.dataset.diarized==='true'?'📌 ':'')+trimmed:t('+ nome');",
    "badge.innerHTML=trimmed?(card.dataset.diarized==='true'?'<span class=\"svgi\">'+ICO.pinOutline+'</span> ':'')+escHtml(trimmed):escHtml(t('+ nome'));")
add("star.textContent=nowFav?'★':'☆';","star.innerHTML='<span class=\"svgi\">'+(nowFav?ICO.starFill:ICO.star)+'</span>';")
add("gear.textContent=t('⚙ extrair');","gear.innerHTML='<span class=\"svgi\">'+ICO.gear+'</span> '+escHtml(t('extrair'));")
add("vbtn.textContent=t('🎤 falar');","vbtn.innerHTML='<span class=\"svgi\">'+ICO.mic+'</span> '+escHtml(t('falar'));")
add("if(btn){btn.textContent=t('⏹ parar');","if(btn){btn.innerHTML='<span class=\"svgi\">'+ICO.stop+'</span> '+escHtml(t('parar'));")
add("btn.textContent=t('🎤 falar');","btn.innerHTML='<span class=\"svgi\">'+ICO.mic+'</span> '+escHtml(t('falar'));",2)
add("btn.textContent=t('🤖 Perguntar à IA sobre as palavras marcadas');","btn.innerHTML='<span class=\"svgi\">'+ICO.bot+'</span> '+escHtml(t('Perguntar à IA sobre as palavras marcadas'));")
add("copyBtn.textContent=t('✓ Copiado!');","copyBtn.innerHTML='<span class=\"svgi\">'+ICO.check+'</span> '+escHtml(t('Copiado!'));")
add("b.innerHTML='✨ '+t('Nova versão disponível')+'","b.innerHTML='<span class=\"svgi\">'+ICO.sparkles+'</span> '+t('Nova versão disponível')+'")

# ── templates JS (backtick) ──
def T(k): return '<span class="svgi">${ICO.'+k+'}</span>'
add("${t('📋 Copiar caminho do arquivo')}</button>",T('copy')+" ${t('Copiar caminho do arquivo')}</button>")
add('aria-label="${escHtml(t(\'Mostrar senha\'))}">👁</button>','aria-label="${escHtml(t(\'Mostrar senha\'))}">'+T('eye')+'</button>')
add('>📷 ${t(\'Ler QR pela câmera\')}</button>','>'+T('camera')+' ${t(\'Ler QR pela câmera\')}</button>')
add('<div class="tx-title">📷 ${t(\'Ler QR pela câmera\')}</div>','<div class="tx-title">'+T('camera')+' ${t(\'Ler QR pela câmera\')}</div>',2)
add('>✏️ <span id="srnm-','>'+T('pen')+' <span id="srnm-',2)
add('title="${t(\'Copiar falas\')}">📋</button>','title="${t(\'Copiar falas\')}">'+T('copy')+'</button>')
add('title="${t(\'Remover locutor\')}">🗑️</button>','title="${t(\'Remover locutor\')}">'+T('trash')+'</button>')
add('<div class="drag-handle" title="${t(\'Arrastar para mesclar com outro card\')}">⠿</div>',
    '<div class="drag-handle" title="${t(\'Arrastar para mesclar com outro card\')}">'+T('grip')+'</div>',2)
add("${t('📌 Fixado')}",T('pinOutline')+" ${t('Fixado')}")
add("'<span class=\"badge pin\">📌</span>'","'<span class=\"badge pin\"><span class=\"svgi\">'+ICO.pinOutline+'</span></span>'")
add('title="${t(\'Virar card padrão\')}">💾</button>','title="${t(\'Virar card padrão\')}">'+T('save')+'</button>')
add('>📦 <span>${t(\'Arquivar\')}</span></button>','>'+T('archive')+' <span>${t(\'Arquivar\')}</span></button>',2)
add('title="${t(\'Mostrar/ocultar tempos\')}">⏱️</button>','title="${t(\'Mostrar/ocultar tempos\')}">'+T('clock')+'</button>')
add('line2.innerHTML=`⏱ <span','line2.innerHTML=`'+T('clock')+' <span')
add('el.innerHTML=`⏱ <strong','el.innerHTML=`'+T('clock')+' <strong')
add('>✨ ${t(\'Transformar\')}</button>','>'+T('magicWand')+' ${t(\'Transformar\')}</button>')
add('title="${t(\'Limpar conversa\')}">🗑️</button>','title="${t(\'Limpar conversa\')}">'+T('trash')+'</button>')
add('>💾 ${t(\'Substituir original\')}</button>','>'+T('save')+' ${t(\'Substituir original\')}</button>')
add('<button class="cchat-send" id="cchat-send-${id}" onclick="sendCchat(\'${id}\')">➤</button>',
    '<button class="cchat-send" id="cchat-send-${id}" onclick="sendCchat(\'${id}\')">'+T('send')+'</button>')
add('<div class="cchat-meta">🤖 ${t(\'Assistente\')}</div>','<div class="cchat-meta">'+T('bot')+' ${t(\'Assistente\')}</div>')
add("${isFav?'★':'☆'}","${isFav?'<span class=\"svgi\">'+ICO.starFill+'</span>':'<span class=\"svgi\">'+ICO.star+'</span>'}",4)
add('title="${t(\'Lista\')}">🔲</button>','title="${t(\'Lista\')}">'+T('list')+'</button>')
add('title="${t(\'Paleta\')}">⌘</button>','title="${t(\'Paleta\')}">'+T('layoutGrid')+'</button>')
add('title="${t(\'Excluir receita\')}">🗑</button>','title="${t(\'Excluir receita\')}">'+T('trash')+'</button>')
add('padding-top:9px">⚙️</div>','padding-top:9px">'+T('gear')+'</div>')
add('title="${t(\'Link\')}">🔗</button>','title="${t(\'Link\')}">'+T('link')+'</button>')
add('title="${t(\'Lista com marcador\')}">☰</button>','title="${t(\'Lista com marcador\')}">'+T('list')+'</button>')
add('title="${t(\'Lista de tarefas\')}">☑</button>','title="${t(\'Lista de tarefas\')}">'+T('checkSquare')+'</button>')
add('title="${t(\'Citação\')}">❝</button>','title="${t(\'Citação\')}">'+T('quote')+'</button>')
add('disabled>↩</button>','disabled>'+T('undo')+'</button>')
add('disabled>↪</button>','disabled>'+T('redo')+'</button>')
add('<button class="ext-sm-btn" onclick="extUndo(\'${id}\')">↩</button>','<button class="ext-sm-btn" onclick="extUndo(\'${id}\')">'+T('undo')+'</button>')
add("<span>${t('🔍 Nenhuma repetição suspeita encontrada')}</span>",'<span>'+T('search')+" ${t('Nenhuma repetição suspeita encontrada')}</span>")
add("<span>${t('🔍 REVISÃO — {n} palavras repetidas').replace('{n}',n)}</span>",'<span>'+T('search')+" ${t('REVISÃO — {n} palavras repetidas').replace('{n}',n)}</span>")
add(">${t('🤖 Perguntar à IA sobre as palavras marcadas')}",'>'+T('bot')+" ${t('Perguntar à IA sobre as palavras marcadas')}")
add(">${t('⚙ extrair')}</button>",'>'+T('gear')+" ${t('extrair')}</button>")
add(">${t('🎤 falar')}</button>",'>'+T('mic')+" ${t('falar')}</button>")
add("${t('🎤 ouvi:')}",T('mic')+" ${t('ouvi:')}")
add("${t('✨ pensando…')}",T('sparkles')+" ${t('pensando…')}")
add("${t('✨ sugestões:')}",T('sparkles')+" ${t('sugestões:')}")
add("${t('⚙ analisando texto…')}",T('gear')+" ${t('analisando texto…')}")
add("${t('⚙ EXTRAIR TERMOS — {n} encontrados')",T('gear')+" ${t('EXTRAIR TERMOS — {n} encontrados')")
add('>📋 ${t(\'Copiar\')}</button>','>'+T('copy')+' ${t(\'Copiar\')}</button>')
add('>⬇ ${t(\'Baixar TXT\')}</button>','>'+T('download')+' ${t(\'Baixar TXT\')}</button>')
add('>🔗 ${t(\'Copiar link\')}${','>'+T('link')+' ${t(\'Copiar link\')}${')
add('>🔗 ${t(\'Copiar link\')}</button>','>'+T('link')+' ${t(\'Copiar link\')}</button>')
add('>📁 ${t(\'Mandar como arquivo\')}','>'+T('file')+' ${t(\'Mandar como arquivo\')}')
add('>📋 ${t(\'Copiar os {n} links de uma vez\')','>'+T('copy')+' ${t(\'Copiar os {n} links de uma vez\')}')
add("${t('📋 Copiar')}",T('copy')+" ${t('Copiar')}")
add("${t('⬇ Baixar .md')}",T('download')+" ${t('Baixar .md')}")
add('>🌐 ${t(\'site oficial\')}</a>','>'+T('globe')+' ${t(\'site oficial\')}</a>')

errs=[]
for old,new,exp in R:
    c=src.count(old)
    if c!=exp: errs.append((exp,c,old[:100]))
    else: src=src.replace(old,new)
if errs:
    print('ABORTADO:')
    for e in errs: print(' esperado',e[0],'achado',e[1],'::',e[2])
else:
    open(P,'w',encoding='utf-8',newline='').write(src)
    print('OK —',len(R),'padrões aplicados')
