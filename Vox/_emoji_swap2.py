# -*- coding: utf-8 -*-
import re
P=r'C:\Users\xrafa\Programas\Meutranscritor\index.html'
src=open(P,encoding='utf-8').read()
ico={}
for m in re.finditer(r"(\w+):'(<svg[^']*?)',",src): ico[m.group(1)]=m.group(2)
def sp(k): return '<span class="svgi" aria-hidden="true">'+ico[k]+'</span>'
def T(k): return '<span class="svgi">${ICO.'+k+'}</span>'

# 0) chaves que este lote precisa
need_keys=["Consulta","Reunião","Entrevista","Livre","Diarização","O que é diarização?"]
missing=[k for k in need_keys if ('"'+k+'":"') not in src]

R=[]
def add(old,new,exp=1): R.append((old,new,exp))

# 1) helper de ícone do modo, logo após o fechamento de SESSION_MODES
#    (precisa vir ANTES das trocas de rótulo, que mexem dentro desse bloco)
anchor="const SESSION_MODES={"
i=src.find(anchor)
j=src.find("\n};",i)
print('SESSION_MODES fecha na linha:', src.count('\n',0,j)+1)
helper="\nconst _MODE_ICOS={consulta:'stetho',reuniao:'users',entrevista:'mic',livre:'fileText'};\nfunction _modeIco(m){const k=_MODE_ICOS[m];return k?'<span class=\"svgi\">'+ICO[k]+'</span> ':'';}"
add(src[i:j+3], src[i:j+3]+helper)  # insere após o "};" que fecha SESSION_MODES

# 2) SESSION_MODES: rótulos viram texto puro (ícone entra no render)
add("label:t('🩺 Consulta')","label:t('Consulta')")
add("label:t('👥 Reunião')","label:t('Reunião')")
add("label:t('🎙️ Entrevista')","label:t('Entrevista')")
add("label:t('📝 Livre')","label:t('Livre')")
add("||t('📝 Livre')","||t('Livre')",3)

# 3) badge de modo ganha o ícone
add('<span class="ch-mode-badge-label">${modeLabel}</span>',
    '<span class="ch-mode-badge-label">${_modeIco(mode)}${modeLabel}</span>',2)

# 4) provLabel: 🤖 Whisper vira ícone bot
add("provStr==='grok'?'🟠 Grok':provStr==='groqwhisper'?'🟢 Groq':'🤖 Whisper'",
    "provStr==='grok'?'🟠 Grok':provStr==='groqwhisper'?'🟢 Groq':'<span class=\"svgi\">'+ICO.bot+'</span> Whisper'",2)
add("prov==='grok'?'🟠 Grok':prov==='groqwhisper'?'🟢 Groq':'🤖 Whisper'",
    "prov==='grok'?'🟠 Grok':prov==='groqwhisper'?'🟢 Groq':'<span class=\"svgi\">'+ICO.bot+'</span> Whisper'")

# 5) sname-badge: 📌 do template vira pinOutline
add("${sn?'📌 '+escHtml(sn):t('+ nome')}",
    "${sn?'<span class=\"svgi\">'+ICO.pinOutline+'</span> '+escHtml(sn):t('+ nome')}")

# 6) 🔮 → msgs
add('<span style="font-size:22px;flex-shrink:0">🔮</span>',
    '<span class="svgi" style="width:22px;height:22px;flex-shrink:0;vertical-align:0" aria-hidden="true">'+ico['msgs']+'</span>')
add('<div class="section-title" data-i18n>🔮 Diarização</div>',
    '<div class="section-title">'+sp('msgs')+' <span data-i18n>Diarização</span></div>')
add('<div class="tx-title">🔮 ${t(\'O que é diarização?\')}</div>',
    '<div class="tx-title">'+T('msgs')+' ${t(\'O que é diarização?\')}</div>')
add("${t('🔮 Diarizado')}",T('msgs')+" ${t('Diarizado')}")
add("${t('🔮 Diarizando')}",T('msgs')+" ${t('Diarizando')}")
add("${t('🔮 Relatório para o Obsidian')}",T('msgs')+" ${t('Relatório para o Obsidian')}")
add("${t('🔮 Relatório pronto!')}",T('msgs')+" ${t('Relatório pronto!')}")

errs=list(missing)
for old,new,exp in R:
    c=src.count(old)
    if c!=exp: errs.append('esperado %d achado %d :: %s'%(exp,c,old[:90]))
    else: src=src.replace(old,new)
if errs:
    print('ABORTADO:')
    for e in errs: print(' ',e)
else:
    open(P,'w',encoding='utf-8',newline='').write(src)
    print('OK —',len(R),'padrões aplicados')
