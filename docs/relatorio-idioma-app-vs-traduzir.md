# Relatório Complementar: Idioma do App × Lente Traduzir — Análise de Acoplamento

> Data: 2026-07-31
> Escopo: investigar como `currentLang` (idioma global do app) e a lente `LENSES.traduzir` se acoplam hoje, onde isso pode quebrar, e propor um modelo de dados **por card** que desacople totalmente os dois.
> Status: PROPOSTA (complementa o relatório `RELATORIO_TRADUTOR_SELETOR_IDIOMAS_2026-07-31.md`)

---

## 1. MAPEAMENTO DO CÓDIGO ATUAL

### 1.1 `currentLang` — definido, lido, persistido

| Onde | Linha | O quê |
|------|-------|-------|
| **Definição / boot** | `index.html:2724` | `let currentLang=localStorage.getItem('vox_lang')\|\|((navigator.language\|\|'').toLowerCase().startsWith('pt')?'pt':'en');` — lê de `localStorage` ou auto-detecta pelo navegador. |
| **Persistência** | `index.html:2732` (`setLang`) | `localStorage.setItem('vox_lang',lang)` — **única** escrita. |
| **Mudança** | `index.html:2730-2734` (`setLang`) | Se o idioma mudou, grava e faz **`location.reload()`** — recarrega a página inteira. |
| **Leitura na tradução** | `index.html:9835` | `const alvo=_traduzirAlvo\|\|(currentLang==='en'?'English':'português do Brasil');` — usado como **fallback** de alvo quando ninguém escolheu nada. |
| **Outras leituras** | `index.html:2726` (`t`), `2729` (`getLocale`), `3336` (`_promptLang`), `2737-2739` (UI) | `currentLang` define o idioma de TODA a interface e de TODO prompt de lente (`Respond in English` vs `Responda em português`). |

**Ponto crítico:** `currentLang` é uma **variável global única**. Não há noção de "idioma por card" nem "idioma por conversa".

### 1.2 `cfg.traduzirAlvo` — definido, lido, persistido

| Onde | Linha | O quê |
|------|-------|-------|
| **Declaração no objeto `cfg`** | `index.html:3325` | `traduzirAlvo:''` — campo dentro do `cfg` global. |
| **Escrita (painel comum)** | `index.html:10360` (`runTraduzir`) | `_traduzirAlvo=langName; cfg.traduzirAlvo=langName; localStorage.setItem('vox_cfg',JSON.stringify(cfg));` |
| **Escrita (modo Avançado)** | `index.html:10752` (`runTraduzirAdv`) | idem. |
| **Leitura** | `index.html:10351`, `10742` (`last=cfg.traduzirAlvo\|\|''`) | só serve para marcar o ⭐ no último usado no menu de chips. |
| **Variável volátil** | `index.html:9759` | `let _traduzirAlvo=null;` — valor efetivo **só durante a chamada**; é zerado no `finally` (`10361`, `10754`). |

**Ponto crítico:** `cfg.traduzirAlvo` é **global** e guarda **apenas o último idioma escolhido uma vez** — não há separação por card, nem origem vs destino.

### 1.3 Como `currentLang` e `cfg.traduzirAlvo` interagem no getter `prompt` (linha 9835)

```js
get prompt(){
  const alvo=_traduzirAlvo||(currentLang==='en'?'English':'português do Brasil');
  const alt=/ingl|english/i.test(alvo)?'português do Brasil':'inglês';
  return `Traduza o texto para ${alvo}. Se o texto JÁ estiver em ${alvo}, traduza para ${alt}. ...`;
}
```

- Se o usuário **escolheu** um idioma no menu → `_traduzirAlvo` vale e `currentLang` é ignorado.
- Se **não escolheu** → o alvo cai no idioma da **interface** (`currentLang`).
- O `alt` (idioma de "escape") é derivado por regex do alvo — e é aqui que nasce o bug PT→PT (ver relatório anterior).

Ou seja: **o idioma do app vaza para dentro da tradução como fallback implícito**, sem o usuário perceber. Essa é a forma concreta do acoplamento perigoso que o Rafa apontou.

### 1.4 O `cfg` é global ou por card?

**Global único.** Confirmado em `index.html:3321` (`let cfg={...}`) e `5682` (`cfg={...cfg,...JSON.parse(s)}` no boot). Não existe `cfg` por card.

**Os cards não são objetos JS** — são **nós do DOM** (ver `addCard` em `index.html:10388`): cada card é um `<div class="card" id=...>` e todo o seu estado vive em `el.dataset.*` (type, prov, dt, tags, folder, chatHistory, utterances…). O texto é o `value` do `<textarea>` interno.

Persistência de card: `saveHistory()` (`index.html:6426`) varre `.card:not(.proc-card)`, lê `dataset` + `textarea.value`, e grava em `vox_history` (IndexedDB). **Não há nenhum campo de estado de lente por card** hoje — a tradução aplicada vira só mais texto no card, sem memória de "de/para" usados.

### 1.5 Mudar `currentLang` dispara re-render de lentes abertas?

**Não, porque `setLang` recarrega a página** (`location.reload()` em `index.html:2733`). Não existe listener de `currentLang` que re-renderize cards ou lentes — a mudança de idioma **mata e reinicia tudo**.

Consequência dupla:
- **Bom:** não há "lente aberta no meio de uma tradução" que sobreviva a uma troca de idioma do app — o estado some no reload.
- **Ruim:** o histórico de escolha de tradução (`cfg.traduzirAlvo`) persiste em `localStorage`, mas o card traduzido não "lembra" com que par foi feito. E qualquer menu de lente em aberto é destruído pelo reload (sem aviso de que estava a meio caminho).

---

## 2. CENÁRIOS DE CONFLITO

### Cenário A — App em PT → traduz card para EN → muda app para EN → novo card
1. App em PT. Usuário traduz um card PT→EN (escolhe "English" no menu). `cfg.traduzirAlvo='English'`.
2. Usuário troca app para EN (`setLang('en')` → **reload**).
3. Abre novo card em PT, clica Traduzir.
4. Resultado: como `cfg.traduzirAlvo` **persistiu** como `'English'`, o menu abre com ⭐ em English e o fallback de `currentLang` nem chega a ser usado. O novo card (PT) é traduzido para EN **sem o usuário escolher de novo** — comportamento surpreendente, mas "funciona".
5. **Onde quebra de fato:** se o usuário *não* tivesse escolhido nada (usasse o fallback), mudar o app para EN faria o fallback virar `'English'` e a tradução PT→PT silenciosa (o bug do relatório anterior, agora mascarado porque o app está em EN).

### Cenário B — Dois cards, um traduzido para ES, outro para FR
1. `cfg.traduzirAlvo` é **global**: guarda só o último valor. Se o usuário traduziu card 1 para ES e card 2 para FR, `cfg.traduzirAlvo==='Français'` no fim.
2. Reabre o card 1 (ES) sem escolher de novo → o menu mostra ⭐ em FR, não em ES. O app "esqueceu" que aquele card foi pra ES.
3. Pior: nada no card 1 registra que ele está em espanhol. Se o usuário reaplicar "Traduzir" pensando em "traduzir de novo pro meu idioma", o app não sabe a origem — e com o fallback por `currentLang`, pode gerar ES→ES ou ES→EN inesperado.

### Cenário C — Trocar idioma do app durante streaming de tradução
1. Usuário clica Traduzir (destino EN), a chamada `callAI` está em andamento.
2. Ele abre Configurações e troca o idioma do app para PT.
3. `setLang` → `location.reload()` **imediatamente**. A página recarrega, a promise da `callAI` é abortada pelo navegador (contexto da página morto). O card **não** recebe a tradução.
4. **Sem perda de dado** (o texto original segue no card), mas: (a) o usuário perde a tradução que pagou/esperou; (b) se houvesse código que lesse `currentLang` *depois* do reload para rotular o card, ele rotularia errado (o card estaria em EN mas o app agora em PT). Hoje não há esse rótulo, então o dano é só a tradução perdida.

> Nota de arquitetura: o reload em `setLang` é o que *esconde* a maioria dos conflitos de concorrência — mas transforma o acoplamento em "estado global silencioso" que volta a morder assim que a tradução passar a lembrar par por card (o que esta proposta introduz).

---

## 3. MODELO DE DADOS PROPOSTO (por card)

O objetivo é **desacoplar totalmente**: o idioma do app (`currentLang`) nunca mais deve decidir o destino de uma tradução. Cada card guarda o seu próprio par de tradução.

### 3.1 Onde guardar (aproveitando o padrão DOM do app)

Como o app não tem objetos `cards[]` em memória (tudo é `dataset`), o estado de lente vai para um novo atributo `data-lens` no card, serializável em JSON:

```js
// Em addCard(): cria o estado vazio no dataset
el.dataset.lens = JSON.stringify({ traduzir:{ modo:'auto', de:'auto', para:null, ultimaEscolhaManual:null } });
```

No `saveHistory()` (`index.html:6426`), o campo já é capturado automaticamente porque o loop lê `c.dataset` — basta garantir que `dataset.lens` seja repassado no `base` do item (uma linha). Persistência resolvida sem novo armazenamento.

### 3.2 Estrutura

```js
card.lensState = {            // <- lido de el.dataset.lens (JSON)
  traduzir: {
    modo: 'auto',             // 'auto' | 'manual'
    de: 'auto',               // código do idioma origem ou 'auto' (detectar)
    para: null,               // null = herda do currentLang NO MOMENTO da aplicação
    ultimaEscolhaManual: null // guarda a última escolha se o usuário trocou para manual
  }
}
```

### 3.3 Regras de desacoplamento

1. **`currentLang` nunca é fallback silencioso.** Se `para===null` no momento de aplicar, o destino é resolvido para o idioma da interface **apenas naquele clique** e o valor resultante é gravado em `para` (vira explícito). Depois disso, o card "lembra" pra onde foi.
2. **`modo:'auto'`** = origem detectada pelo modelo (`De: Automático`). **`modo:'manual'`** = origem fixada pelo usuário; `ultimaEscolhaManual` preserva a escolha quando ele volta ao modo auto e depois quer reverter.
3. **Nenhuma leitura de `currentLang` dentro do getter `prompt` da lente.** O prompt recebe `de`/`para` já resolvidos (do `card.lensState`), vindos de parâmetros, não de globals.
4. **Troca de idioma do app não afeta cards já traduzidos** — porque o par está gravado no `dataset.lens` de cada um. O `setLang` continua dando reload, mas ao recarregar, cada card mostra seu estado próprio (e o texto traduzido já está no `textarea`, independente do app).
5. **Dois cards diferentes podem ter pars diferentes** (ES vs FR) sem que um sobrescreva o outro — fim do Cenário B.

### 3.4 Adaptação mínima nas funções existentes

| Função | Mudança |
|--------|---------|
| `runTraduzir(id, de, para)` (`10358`) | ler `el.dataset.lens`, gravar `de`/`para`/`modo` antes de chamar `runLens`. |
| `runTraduzirAdv(id, de, para)` (`10749`) | idem. |
| `LENSES.traduzir.prompt` (`9835`) | receber `de`/`para` por parâmetro (via `_traduzirDe`/`_traduzirPara` ou direto do dataset), **sem** ler `currentLang`. |
| `showTraduzirSubmenu` (nova, unificando `10348`/`10740`) | ler/escrever em `el.dataset.lens`, não em `cfg.traduzirAlvo`. |
| `saveHistory` (`6426`) | incluir `lens:c.dataset.lens||''` no `base`. |
| `addCard` (`10388`) | inicializar `el.dataset.lens` com o objeto padrão. |

`cfg.traduzirAlvo` pode ser mantido **só** como "último destino usado em toda a app" para pré-selecionar o menu (qualidade de UX), mas **deixa de ser fonte de verdade** para a tradução de um card específico.

---

## 4. RESPOSTA À PREOCUPAÇÃO DO CEO

> "A lente de tradução está acoplada ao idioma global do app de forma perigosa."

**Confirmado e quantificado.** O acoplamento existe em dois pontos exatos:
- `index.html:9835` — `currentLang` como fallback de destino quando ninguém escolheu.
- `index.html:10360`/`10752` — `cfg.traduzirAlvo` global (um único valor para todos os cards).

O `location.reload()` de `setLang` mascara a concorrência, mas o estado global silencioso gera os Cenários A/B (escolha "fantasma" e card que esquece seu idioma). A proposta da Seção 3 elimina os dois pontos: cada card carrega seu par em `dataset.lens`, e `currentLang` só é consultado uma única vez, por clique, para *resolver* um `para:null` — nunca mais como fallback implícito dentro do prompt.

Próximo passo: aprovar esta proposta e fundir com o relatório anterior; aí codifico no branch `opencode/tradutor-seletor-idiomas`.
