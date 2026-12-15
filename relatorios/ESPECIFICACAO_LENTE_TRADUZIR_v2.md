---
title: "Lente Traduzir v2 — Especificação de Execução"
subtitle: "Auto (ELD) + Manual (De/Para)"
projeto: "Vox Transcriber"
branch: "opencode/tradutor-seletor-idiomas"
versao: "2026.07.31.2"
autor: "Arquiteto de Software (IA)"
aprovador: "Rafa (CEO)"
status: "APROVADO PARA EXECUÇÃO"
---

# 1. Contexto e Escopo

A lente `LENSES.traduzir` será reformada para operar em **duas modalidades**:

| Modalidade | Comportamento | Gatilho |
|-----------|---------------|---------|
| **🤖 Automático (padrão)** | ELD detecta o idioma do texto em tempo real (vanilla JS, zero token) e traduz para o idioma do app (`currentLang`) | Clicar em "Traduzir" |
| **⚙️ Manual** | Usuário escolhe explicitamente De: [idioma] → Para: [idioma] | Clicar na engrenagem ⚙️ |

A lente continua sendo um **efeito pontual** (uma bala). Não guarda estado no card. Não muda a dinâmica do app.

---

# 2. Decisões de Arquitetura (NÃO NEGOCIÁVEIS)

1. **Detector:** ELD (`github.com/nitotm/efficient-language-detector-js`). É o melhor em precisão/velocidade para vanilla JS. Embutir o código minificado direto no `index.html`. Expor como `window.eld.detect(text)`.
2. **Zero estado no card.** Não criar `dataset.lens`, `dataset.traduzirDe`, ou qualquer persistência no DOM do card.
3. **A engrenagem ⚙️ é só um toggle de UI.** Abre/fecha o painel manual. Não muda "modo" do card. Fechou o painel, volta pro Automático.
4. **Persistência leve (UX apenas):** `cfg.traduzirUltimoDe` e `cfg.traduzirUltimoPara` guardam o último par manual — só pra pré-selecionar o dropdown da próxima vez. NUNCA afetam o Automático.
5. **Prompt em português**, curto, máximo 2 sentenças de instrução. Consistência com outras lentes.
6. **Ícones SVG** no objeto `ICO`. Zero emoji.
7. **`currentLang` NUNCA é lido dentro do getter `prompt`.** O destino no Automático é resolvido na função de execução, não no prompt.

---

# 3. Tarefas de Execução (ordem obrigatória)

## 3.1 Embutir ELD no index.html

Incluir o código minificado do Efficient Language Detector antes do bloco principal do app. Garantir:

- `eld.detect(texto)` retorna código ISO 639-1 (`pt`, `en`, `es`, `fr`, `de`, `it`, `nl`, `pl`, `ru`, `uk`, `ar`, `hi`, `zh`, `ja`, `ko`, `tr`).
- Se retornar `'und'` ou código fora da lista: tratar como falha de detecção.
- Não carregar de CDN. Código embutido inline.

## 3.2 Reformar TRANSLATE_LANGS

Local aproximado: `index.html:~9758`

Substituir o array de strings por dicionário:

```js
const TRANSLATE_LANGS = [
  {code:'auto',  native:'Automático',       en:'auto'},
  {code:'pt',    native:'Português (Brasil)', en:'Portuguese (Brazil)'},
  {code:'en',    native:'English',          en:'English'},
  {code:'es',    native:'Español',          en:'Spanish'},
  {code:'fr',    native:'Français',         en:'French'},
  {code:'de',    native:'Deutsch',          en:'German'},
  {code:'it',    native:'Italiano',         en:'Italian'},
  {code:'nl',    native:'Nederlands',       en:'Dutch'},
  {code:'pl',    native:'Polski',           en:'Polish'},
  {code:'ru',    native:'Русский',          en:'Russian'},
  {code:'uk',    native:'Українська',       en:'Ukrainian'},
  {code:'ar',    native:'العربية',          en:'Arabic'},
  {code:'hi',    native:'हिन्दी',            en:'Hindi'},
  {code:'zh',    native:'中文',             en:'Chinese'},
  {code:'ja',    native:'日本語',           en:'Japanese'},
  {code:'ko',    native:'한국어',           en:'Korean'},
  {code:'tr',    native:'Türkçe',           en:'Turkish'}
];
```

## 3.3 Adicionar Ícones SVG ao objeto ICO

Local aproximado: `index.html:~9287`

Adicionar ao objeto `ICO`, seguindo EXATAMENTE o padrão dos ícones existentes (`viewBox`, `fill="currentColor"`, tamanho):

```js
ICO.globe: `<svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"/><line x1="2" y1="12" x2="22" y2="12"/><path d="M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z"/></svg>`,

ICO.gear: `<svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1 0 2.83 2 2 0 0 1-2.83 0l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-2 2 2 2 0 0 1-2-2v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83 0 2 2 0 0 1 0-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1-2-2 2 2 0 0 1 2-2h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 0-2.83 2 2 0 0 1 2.83 0l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 2-2 2 2 0 0 1 2 2v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 0 2 2 0 0 1 0 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 2 2 2 2 0 0 1-2 2h-.09a1.65 1.65 0 0 0-1.51 1z"/></svg>`,

ICO.swap: `<svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M7 10h14l-4-4"/><path d="M17 14H3l4 4"/></svg>`,

ICO.chevronDown: `<svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="6 9 12 15 18 9"/></svg>`
```

## 3.4 Reescrever LENSES.TRADUZIR

Local aproximado: `index.html:~9833`

Manter: `big: true`, `cat: 'converter'`, `temp: 0.3`.

**Getter `prompt`:**

```js
get prompt(){
  const de = this._traduzirDe || 'auto';
  const para = this._traduzirPara || (currentLang === 'en' ? 'en' : 'pt');

  let origemNome, origemDetectada = null;

  if (de === 'auto') {
    try {
      origemDetectada = eld.detect(this.text);
    } catch(e) { origemDetectada = null; }

    if (origemDetectada && TRANSLATE_LANGS.find(l => l.code === origemDetectada)) {
      origemNome = TRANSLATE_LANGS.find(l => l.code === origemDetectada).native;
    } else {
      origemNome = 'o idioma em que o texto estiver (detecte automaticamente)';
    }
  } else {
    origemNome = TRANSLATE_LANGS.find(l => l.code === de)?.native || de;
  }

  const destinoNome = TRANSLATE_LANGS.find(l => l.code === para)?.native || para;

  return `Traduza o texto abaixo de ${origemNome} para ${destinoNome}. NÃO explique. NÃO comente. Responda APENAS com a tradução.

${this.text}`;
}
```

**NOTA:** Se ELD detectar que `origemDetectada === para` (texto já no idioma de destino), NÃO chamar o LLM. Economiza token e mostra o sanity check (Seção 3.8).

## 3.5 Nova UI da Lente no Card

Dentro do container da lente (`#lens-<id>`), renderizar:

```
[ICO.globe] Traduzir  [ICO.gear]
```

**Comportamento:**
- Clicar em "Traduzir" (ou ícone globo) → modo **Automático**:
  - ELD detecta origem
  - Destino = idioma do app (`currentLang` mapeado para código TRANSLATE_LANGS)
  - Executa `runLens`
- Clicar em ⚙️ (engrenagem) → **toggle** painel manual:

```
┌─────────────────────────────────────────┐
│ De: [Automático ▾]  [ICO.swap]  Para: [Português ▾] │
│                                         │
│ [✕ Cancelar]              [▶ Traduzir]  │
└─────────────────────────────────────────┘
```

- "De" inclui "Automático" no topo + os 16 idiomas.
- "Para" inclui os 16 idiomas (sem "Automático").
- Dropdowns usam os nomes `native`.
- Botão "Trocar" (ICO.swap) inverte origem/destino (se ambos forem idiomas concretos, não 'auto').
- Clicar "Traduzir" no painel manual → usa os valores selecionados.
- Clicar "Cancelar" ou clicar fora → fecha painel, NÃO executa.

## 3.6 Unificar Funções de Menu

Criar **uma única** função `showTraduzirMenu(id, mode)` onde `mode` é `'auto'` ou `'manual'`.

Eliminar:
- `showTraduzirMenu` (antiga, `index.html:~10348`)
- `showTraduzirAdvMenu` (antiga, `index.html:~10740`)

A nova função serve tanto pro painel comum quanto pro Avançado.

## 3.7 Persistência Leve (UX)

Ao escolher manualmente e clicar "Traduzir", gravar:

```js
cfg.traduzirUltimoDe = de;
cfg.traduzirUltimoPara = para;
localStorage.setItem('vox_cfg', JSON.stringify(cfg));
```

Na próxima vez que abrir o painel manual (em qualquer card), pré-selecionar esses valores.

Se `cfg.traduzirUltimoDe` não existir, defaults:
- `de: 'auto'`
- `para: currentLang === 'en' ? 'en' : 'pt'`

## 3.8 Sanity Check Pós-Tradução

Após receber resposta do LLM:

1. Comparar com texto original (`trim().toLowerCase()`).
2. Se forem idênticos ou >95% iguais:
   - Injetar no card da lente:
   ```html
   <div class="lens-warning">⚠️ A tradução ficou igual ao original. O texto já podia estar no idioma de destino.</div>
   ```
3. Se ELD detectou `origem === destino` ANTES de chamar o LLM:
   - Não chamar o LLM.
   - Mostrar aviso: *"O texto já parece estar em [idioma]. Nenhuma tradução necessária."*
   - Economiza token.

## 3.9 Strings I18N

Adicionar em `I18N_PT` e `I18N_EN`:

```js
I18N_PT: {
  // ... existentes ...
  "De": "De",
  "Para": "Para",
  "Automático": "Automático",
  "Traduzir": "Traduzir",
  "Cancelar": "Cancelar",
  "Trocar": "Trocar",
  "Detectando idioma...": "Detectando idioma...",
  "Idioma detectado": "Idioma detectado",
  "Texto já no idioma de destino": "O texto já parece estar no idioma de destino. Nenhuma tradução necessária."
}

I18N_EN: {
  // ... existentes ...
  "De": "From",
  "Para": "To",
  "Automático": "Auto",
  "Traduzir": "Translate",
  "Cancelar": "Cancel",
  "Trocar": "Swap",
  "Detectando idioma...": "Detecting language...",
  "Idioma detectado": "Language detected",
  "Texto já no idioma de destino": "Text already appears to be in the target language. No translation needed."
}
```

## 3.10 Versão e Validação

- Bump `VOX_VERSION` para `2026.07.31.2`.
- Validar sintaxe dos 3 blocos `<script>` com `new Function()` no Node antes de commitar.
- Commit no branch `opencode/tradutor-seletor-idiomas`.

---

# 4. Regras Críticas (quebrar = reverter)

1. **NÃO** criar `dataset.lens`, `dataset.traduzirDe`, ou qualquer estado no card DOM.
2. **NÃO** criar campo `modo: 'auto'|'manual'` persistente.
3. A engrenagem é só um toggle de UI — abre/fecha painel. Não muda "estado" da lente.
4. `currentLang` **NUNCA** é lido dentro do getter `prompt`.
5. ELD é embutido, **NÃO** carregado de CDN.
6. Prompt em português, máximo 2 sentenças de instrução.
7. Se ELD detecta `origem === destino`, **NÃO** chamar LLM. Economiza token.

---

# 5. Testes de Validação

Executar no preview (porta 8137):

| # | Cenário | Esperado |
|---|---------|----------|
| 1 | Texto PT, app em PT → clicar "Traduzir" (automático) | ELD detecta PT. Como origem === destino, mostra aviso "já está no idioma". Não gasta token. |
| 2 | Texto EN, app em PT → automático | ELD detecta EN → traduz pra PT. |
| 3 | Texto ES, app em EN → automático | ELD detecta ES → traduz pra EN. |
| 4 | Clicar ⚙️ → escolher De:FR / Para:PT → traduzir | Traduz FR→PT manualmente. |
| 5 | Texto "Oi" (muito curto) → automático | ELD pode falhar → prompt pede pro LLM detectar (origem 'auto'). |
| 6 | Fechar app, reabrir → abrir painel manual | Deve lembrar último par escolhido (UX). |
| 7 | Dois cards abertos → card 1 EN→PT manual, card 2 ES→PT manual | Cada um independente. |
| 8 | Clicar engrenagem, fechar sem traduzir, clicar "Traduzir" | Deve executar no modo Automático (não ficar preso no manual). |
| 9 | Sanity check: tradução idêntica ao original | Mostra aviso discreto no card da lente. |
| 10 | Trocar idioma do app (PT→EN) → abrir novo card → clicar "Traduzir" | Automático deve usar EN como destino. Cards antigos não são afetados (só texto, sem estado). |

---

# 6. Balãozinho Amigável (Tooltip da Engrenagem)

Implementar como `title` do botão ⚙️ ou micro-tooltip CSS:

> **PT:** "No automático, eu detecto o idioma do texto e traduzo pro idioma do app. Clique aqui pra escolher você mesmo de qual idioma pra qual. Só vale pra esta tradução!"

> **EN:** "In auto mode, I detect the text language and translate to the app language. Click here to choose source and target yourself. Only for this translation!"

---

# 7. Checklist Pré-Commit

- [ ] ELD embutido e `eld.detect()` funciona no console do navegador
- [ ] `TRANSLATE_LANGS` reformado para dicionário
- [ ] Ícones SVG adicionados ao `ICO` e renderizam corretamente
- [ ] Getter `prompt` não lê `currentLang`
- [ ] Painel manual abre/fecha com a engrenagem
- [ ] Dropdowns populam com nomes nativos
- [ ] Botão "Trocar" inverte origem/destino
- [ ] `cfg.traduzirUltimoDe/Para` gravam e recuperam
- [ ] Sanity check detecta texto idêntico
- [ ] ELD detectando `origem === destino` evita chamada ao LLM
- [ ] Strings I18N adicionadas em PT e EN
- [ ] `VOX_VERSION` bumpado
- [ ] Validação de sintaxe com `new Function()` passou
- [ ] Todos os 10 testes de validação passaram no preview

---

> **NOTA FINAL:** Se encontrar bloqueador durante a execução, pare imediatamente e reporte antes de continuar. Não improvisar fora desta especificação.
