# Ponte do Vox

O Vox não tem servidor: a chave de cada pessoa vai direto do aparelho para o
serviço de IA. A ponte é a **única exceção**, e é opcional: ela faz as
primeiras transcrições "por nossa conta", antes de a pessoa ter chave própria.

A chave do Vox não pode morar no app, porque o código do app é público. Então
ela mora aqui, como segredo do Cloudflare.

## O que ela faz

1. Recebe o áudio de uma gravação feita no app.
2. Pede a transcrição ao Groq (`whisper-large-v3-turbo`) com a chave do Vox.
3. Devolve o texto e esquece.

Desde 07/10/2026 também faz as primeiras **lentes** por nossa conta: recebe a
instrução da lente e o texto da nota, pede ao Groq (`openai/gpt-oss-120b`),
devolve a resposta e esquece. É o que deixa a pessoa sentir o "o Vox pensa com
você" antes de ter chave.

E informa ao app quantos **dias de Pro de presente** quem começa a usar ganha
(ajuste `pro_dias`; 0 desliga a promoção pra quem chegar depois).

**Não guarda** áudio, **não guarda** texto e não registra conteúdo em log.

**Conta só números** (tabelas em `schema.sql`):
- um código sorteado no próprio aparelho, sem nome nem e-mail, e quantas
  cortesias ele usou;
- totais por dia: transcrições, minutos, recusas;
- quantas lentes cada aparelho usou, e quantas por dia (sem o texto);
- se o aparelho depois conectou a própria chave (um sinal único, sem conteúdo);
- o endereço de internet, só embaralhado com o dia, para limitar abuso. É
  apagado no dia seguinte.

## Medição da landing

A landing (voxcharmai.com) avisa a ponte quando a página abre e quando alguém
clica em "Comece grátis" ou "Assinar" (`POST /v1/landing/evento`). Sem cookie e
sem código de terceiros. Fica guardado só:
- totais por dia: visitas, visitantes únicos, cliques em cada botão e pessoas
  que clicaram em cada botão (uma vez por visitante por dia, desde 08/10/2026:
  antes, uma pessoa que clicava 3 vezes fazia a taxa passar de 100%);
- de que site a visita veio (ou o `utm_source` do link), uma vez por visitante;
- o endereço de internet embaralhado com o dia, pra contar visitante único e
  frear abuso (60 eventos por endereço por dia). Apagado no dia seguinte.

Robôs conhecidos são ignorados. O painel junta isso com a cortesia num funil:
visitaram → clicaram em "Comece grátis" → usaram a cortesia → conectaram a
própria chave. As vendas ficam no painel do Freemius.

## Medição opcional do uso do app (08/10/2026)

Só de quem respondeu "sim" à pergunta do app ("Podemos contar como você usa o
Vox?", com "Sim" e "Não" do mesmo tamanho; muda no menu ⋯ › "Contar meu uso").
Sem cookie, sem Google, sem terceiros. O app manda `POST /v1/uso/eventos` só
com **nomes** de eventos de uma lista fechada (a ponte confere de novo e
ignora o resto) e o dia:
`abriu`, `gravou`, `arquivo`, `lente:<nome da lente do app>` (lente criada pela
pessoa vira `lente:propria`), `chave`, `presente_inicio`, `presente_fim`,
`tela_pro`, `assinou`, `limite_gravacao`, `limite_arquivo`,
`limite_diarizacao`, `limite_pasta`, `limite_recurso_pro`.

O aparelho entra com um código sorteado só pra isto (não é o da cortesia). Fica:
- `uso_aparelhos`: o código, o primeiro e o último dia contado;
- `uso_ativos`: em que dias ele abriu o app (é o que mostra quem volta);
- `uso_marcos`: a primeira vez em cada passo do funil;
- `uso_eventos`: totais por dia e por evento, de todo mundo somado.

As três primeiras somem 90 dias depois do último uso, e na hora se a pessoa
desligar no app (`POST /v1/uso/apagar`). Os totais por dia ficam. O endereço de
internet não é usado aqui. O painel mostra: quantos disseram sim, quem abriu em
7 e 30 dias, onde as pessoas param no funil, quem volta na semana 1, 2 e 3,
lentes mais usadas e limites do grátis batidos.

## Por que a conta não chega

- A chave é de uma conta **grátis** do Groq, **sem cartão**. Quando o limite
  do dia acaba, o Groq recusa. Não cobra.
- A ponte para antes disso, no teto escolhido no painel.
- A ponte roda no plano grátis do Cloudflare (Workers + D1), que bloqueia em
  vez de cobrar quando passa do limite.

Se um dia um cartão for colocado na conta do Groq, o teto do painel continua
valendo: ele é o máximo que a cortesia gasta por dia.

## As travas, na ordem

1. Cortesia ligada? (painel)
2. Arquivo até 5 MB (sobra para ~2 min no formato mais pesado que o app grava).
3. Teto de minutos do dia, somando todo mundo.
4. Pedidos por endereço de internet por dia.
5. Cortesias por aparelho. Aumentar vale para todos; diminuir só para
   aparelhos novos (quem já viu um número fica com ele).
6. Áudio muito mais longo que o permitido não veio do app: devolve o texto,
   mas fecha aquele endereço pelo resto do dia.

Falha do Groq não gasta a cortesia da pessoa.

## Painel

`https://<endereço-da-ponte>/painel`: pede a senha (`PAINEL_SENHA`). Cada endereço
de internet pode errar a senha 10 vezes por dia; depois disso o painel recusa
esse endereço até o dia seguinte, mesmo com a senha certa (desde 06/11/2026; teste
em `testes/painel.mjs`, que roda no Node sem conta da Cloudflare). Use uma senha
longa e aleatória. Mostra os
minutos de hoje, quantos aparelhos usaram, quantos chegaram ao fim, quantos
conectaram a própria chave, os últimos 30 dias, e os ajustes (liga/desliga,
cortesias por aparelho, minutos por gravação, teto do dia, limite por
endereço). Ajuste salvo vale na hora, sem publicar nada.

## Pulso (19/12/2026, plano 47)

O resumo do dia do Vox, para o widget do Rafa no celular e para a telinha
`/pulso`. Só números somados: nunca nome, e-mail, valor em dinheiro nem código
de aparelho.

- `GET /v1/pulso` → JSON público (sem senha, CORS aberto, guardado 2 minutos):
  `{v, dia, hoje:{visitas, visitantes, quer_gratis, quer_assinar, comecaram,
  chaves, instalaram, abriram, tela_pro, vendas, renovacoes}, semana:[7 dias],
  vendas_total, atualizado}`. Desliga com a caixa "Pulso ligado" do painel
  (aí responde 404).
- `GET /pulso` → a mesma coisa como página, sem JavaScript, que se atualiza
  sozinha a cada 2 minutos e pode ir para a tela inicial (tem ícone e manifesto).
- `POST /freemius` → aviso de venda do Freemius (webhook). Confere a assinatura
  `x-signature` (HMAC-SHA256 com `FREEMIUS_SECRET_KEY`); sem o segredo responde
  503. Conta só `payment.created` com valor maior que zero, uma vez por aviso.
  Se houver `NTFY_TOPICO`, manda o "plim" para o celular pelo app ntfy.
- `instalaram`, `abriram` e `tela_pro` vêm só de quem disse sim à medição do app:
  o número de verdade é maior.

Segredos novos (os valores nunca entram em arquivo nem em conversa):

```bash
npx wrangler secret put FREEMIUS_SECRET_KEY   # a "Secret Key" do produto no Freemius
npx wrangler secret put NTFY_TOPICO           # nome de tópico aleatório, 16 a 64 letras/números
```

`NTFY_URL` (opcional) troca o servidor do ntfy; sem ele, `https://ntfy.sh`.
Teste: `node --no-warnings testes/pulso.mjs`.

## Colocar no ar

```bash
npx wrangler login
npx wrangler d1 create vox-ponte        # copie o database_id pro wrangler.toml
npx wrangler d1 execute vox-ponte --remote --file schema.sql
npx wrangler deploy
npx wrangler secret put GROQ_KEY        # a chave do Groq (conta grátis, sem cartão)
npx wrangler secret put PAINEL_SENHA    # a senha do painel
npx wrangler secret put SAL_IP          # qualquer texto aleatório longo
```

Depois, o endereço publicado (`https://vox-ponte.<conta>.workers.dev`) entra em
`VOX_PONTE_URL`, no `index.html`.

## Endereços

- `POST /v1/cortesia/estado` `{aparelho}` → se ainda há cortesia para este aparelho.
- `POST /v1/cortesia/transcrever` (form: `audio`, `aparelho`, `idioma`) → `{texto, restantes, ultima}`.
- `POST /v1/cortesia/formou` `{aparelho}` → "este aparelho conectou a própria chave".
- `POST /v1/cortesia/lente` `{aparelho, messages, max_tokens, temperature}` → resposta no formato do OpenAI (`choices[0].message.content`) + `{restantes, ultima}`. Recusa: `esgotada` (402), `teto_dia`/`limite_ip`/`ocupado` (429), `grande` (413).
- `POST /v1/landing/evento` `{tipo:"visita",origem}` ou `{tipo:"clique",alvo:"gratis"|"assinar"}` → medição da landing (só aceita a origem voxcharmai.com).
- `POST /v1/uso/eventos` `{id, eventos:[{e, dia}]}` (até 50 por pedido, 400 por código por dia) → medição opcional do app.
- `POST /v1/uso/apagar` `{id}` → apaga tudo deste código (a pessoa desligou a medição).
- `POST /v1/sinal` → apresentação pelo Wi-Fi (passar pasta entre aparelhos, 11/12/2026). Só os endereços pra um aparelho achar o outro, nunca o conteúdo, que vai direto entre os dois (WebRTC). `{acao:"abrir"}` → `{sala, chave}` (quem recebe); `{acao:"oferta", sala, sdp}` → `{chave}` (quem manda); `{acao:"ler", sala, chave}` → `{oferta}` pro dono ou `{resposta}` pra quem mandou (lida a resposta, a sala some); `{acao:"resposta", sala, chave, sdp}` (só o dono); `{acao:"fechar", sala, chave}`. A sala vale 10 minutos. Recusa: `sala` (404, código que não existe ou venceu), `ocupada` (409), `chave` (403), `limite_ip` (429: 300 salas ou 40 erros por endereço por dia). Tabelas `sinais` e `sinais_ips`, criadas sozinhas.
- `GET /v1/pulso`, `GET /pulso`, `POST /freemius` → ver "Pulso" acima.
- `GET /painel` → painel (com senha).

Só aceita pedidos com `Origin` do app (`ORIGENS` no `wrangler.toml`) ou de
`localhost`, para testes.
