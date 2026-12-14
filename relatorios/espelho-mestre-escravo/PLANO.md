# Espelho: mestre e escravo (14/12/2026)

Pedido do Rafa, em cinco passos, nesta ordem. Cada passo é marcado aqui quando fica pronto.

- [ ] **1. Primeiro passo = escolher o papel.** Tocar no Espelho sem papel escolhido abre a escolha
  "Este aparelho é o mestre de todos" / "Este aparelho segue o mestre (escravo)". O mestre é a Base
  que já existe; o escravo é um aparelho da família. Se a escolha muda quem é o mestre, aparece um aviso
  antes, dizendo que nada é apagado. Depois da escolha, o menu mostra só o que serve ao papel, em
  linguagem simples (Copiar tudo, Atualizar e Comparar continuam lá dentro).
- [ ] **2. Etiqueta sob o Espelho:** "mestre" ou "escravo", embaixo do nome.
- [ ] **3. Limite de aparelhos:** hoje é `ESP_LIMITES = {gratis:2, pago:5}`, anotado como "decidir no
  fim" e nunca decidido. Não há motivo técnico (a ponte só apresenta os dois aparelhos; a cópia é direta
  entre eles) nem custo que cresça com o número de aparelhos. Sobe para 20 em todos os planos, com frase
  clara quando chegar lá.
- [ ] **4. "Aparelhos da família"** em Seus aparelhos: Adicionar, Trocar (tira um antigo e liga o novo)
  e Procurar (lista os da família com quando foram vistos; o navegador não deixa varrer a rede, então
  "procurar" mostra o código para o outro ler).
- [ ] **5. QR nos dois sentidos:** ao adicionar, escolher se este aparelho mostra o QR ou lê com a
  câmera. Sem câmera, sugere mostrar.

Testes: Chromium e WebKit, 375 e 1280 px, dois aparelhos no banco. Depois, publicar e conferir no ar.
