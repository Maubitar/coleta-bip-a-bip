# Coleta Bip-a-Bip — Pet's Go (3.3)

Inventário físico por leitura de código de barras. Funciona sem internet e, quando há internet, soma sozinho as contagens de todos os computadores.

Endereço: https://maubitar.github.io/coleta-bip-a-bip/

## Como começar (uma vez só)

1. **Firebase**: já está criado e configurado (projeto gratuito e exclusivo deste app). O primeiro acesso do gestor está no roteiro de 5 passos do [GUIA_FIREBASE.md](GUIA_FIREBASE.md).
2. **Computador do gestor**: abrir o endereço acima → **Configurações** → importar o CSV do Onepet.
3. **Painel ao vivo** → senha do Gerente → e-mail e senha da conta do gestor. A lista de produtos (sem preços) é enviada sozinha e aparece o **código de pareamento**.
4. **Cada computador da loja**: abrir o mesmo endereço e digitar o código. Só na primeira vez. Não precisa importar CSV.

Se a nuvem estiver fora do ar, o app continua funcionando pelo plano B.

## Correção 3.3.3 — "Finalizar sessão" sem efeito em notebook

- **Causa do botão:** ao clicar, o campo de leitura retomava o foco e rolava a tela antes de o mouse soltar; o botão saía de debaixo do ponteiro e o clique se perdia. Só acontece em tela baixa, onde o botão fica fora da primeira dobra. Agora o foco volta sem rolar.
- **Botão "Finalizar" nas listas** (tela inicial, Coleta e Histórico): não depende da tela de contagem nem do F12.
- **Nunca fica mudo:** resumo em mais de 3 s mostra aviso com "Esperar" e "Finalizar mesmo assim"; banco preso por outra aba mostra aviso vermelho.
- **"Está tudo certo?"** ganhou o item "Teclas e cliques do app" e o botão "Testar teclas".
- **Voltar atrás:** tag `v3.3.2-estavel`. Não muda as regras do Firestore nem o formato do envio.

## Correção 3.3.2

- **Tocar num item da lista** respondia "Esse item não está mais na contagem" quando o SKU estava gravado como número (base antiga). Corrigido: abre o quadro para ajustar ou excluir. Item sem SKU mostra o motivo. Para voltar: etiqueta `v3.3.1-estavel`.

## Correção 3.3.1

- **"Finalizar sessão" (botão e F12) não fazia nada** em computador com base antiga, em que algum item da contagem tinha o SKU gravado como número ou vazio. Corrigido. Os itens sem SKU aparecem no resumo como "(sem SKU)".
- Se a finalização der algum erro, agora aparece um aviso vermelho com o botão **Finalizar mesmo assim**.
- Contagem, leitura, modo venda, envio à nuvem e regras do Firestore não mudaram. Para voltar: etiqueta `v3.3.0-estavel`.

## Novidades da 3.3.0

- **A gerente corrige o código na hora, de qualquer computador.** O dono cria a senha da gerente no **Painel ao vivo → Outras ações → Acesso da gerente para corrigir código** (mínimo 6 letras ou números; pode trocar ou desligar). Na nuvem fica só uma "impressão" da senha (SHA-256), nunca a senha. Quando um bip dá **Código desconhecido**, aparece o botão **Gerente: corrigir este código** (o operador pode ignorar). Também há **Corrigir código (gerente)** na tela inicial. A gerente digita a senha (vale 30 minutos naquele computador, com **Sair**), busca o produto por nome ou SKU (sem preço) e confirma **Ligar o código X a NOME (SKU Y)?**.
- **Todos os computadores recebem a correção.** Os bips antigos do código passam a contar no SKU certo no Painel, no Dashboard e no relatório, e o próximo bip, em qualquer computador, já sai com o nome. Isso funciona mesmo com o Painel em segundo plano ou com o computador do gestor desligado. Com o Painel aberto, a lista dos computadores é republicada em até 1 minuto ("Lista dos computadores atualizada às HH:MM").
- **Correções feitas** (Painel): código, produto, quem corrigiu, quando e em qual computador, com **Desfazer**. Se o mesmo código for corrigido 2 vezes, vale a mais nova e o Painel avisa.
- **Marcar um item da lista** (tela de contagem): toque na linha para marcar (fica dourada) e use **Ajustar quantidade**, **Excluir** (pede confirmação) ou, num desconhecido, **Gerente: corrigir este código**. **Procurar na lista** acha qualquer item da sessão por nome, SKU ou código, mesmo os que não cabem na tela. Ajustes e exclusões ficam no registro como ajuste manual e aparecem no Painel ("ajustes manuais: N"). No modo venda (F8) tocar na linha não faz nada.
- **Desconhecido que já foi reconhecido:** a linha fica verde, "NOME (SKU) — bipado antes da lista; já conta certo no Painel". É só exibição; nada muda na gravação nem no envio.
- **Atenção — regras do Firestore:** esta versão tem regras novas (`firestore.rules`). **Elas precisam ser publicadas no console** (passo 7 do [GUIA_FIREBASE.md](GUIA_FIREBASE.md)). Enquanto não forem, o botão de correção mostra o aviso amarelo "Correção pela nuvem ainda não liberada: peça ao dono" e todo o resto funciona normalmente.

## Correção 3.2.1

- Depois de ligar um código de barras ao SKU certo em **Corrigir Código (EAN divergente)**, os bips **antigos** desse código (que estavam como "desconhecido") passam a entrar no produto certo no Painel ao vivo, no Dashboard e no relatório, sem F5. A lista enviada à loja é republicada sozinha (com o Painel aberto, em cerca de 15 segundos). A tela confirma em verde. Nada mudou na contagem dos computadores da loja nem nas regras do Firestore.

## Novidades da 3.2.0

- **Link único da loja.** No Painel ao vivo, o gestor copia o **link** (ou mostra o **QR**). Quem abre já entra ligado à loja, sem digitar nada. O link e o código valem até o gestor tocar em **Gerar outro código**. Digitar o código na tela inicial continua funcionando.
- **Começar a contar** é o botão grande da tela inicial: abre a contagem já com o último operador e setor preenchidos.
- **Pode contar antes da lista chegar.** O que for bipado fica guardado como "aguardando a lista" (aviso amarelo) e o Painel do gestor reconhece sozinho com a lista dele.
- **Está tudo certo?** (tela inicial): semáforo verde/amarelo/vermelho para internet, nuvem, ligação à loja, lista de produtos, leituras esperando envio e versão do app. Cada item vermelho diz o que fazer.
- **Painel no celular:** abaixo de 700 px as tabelas viram cartões, com os números grandes no topo (unidades, SKUs, computadores ativos, vendas, % da lista já contada).
- **Quanto falta:** barra geral e por grupo, bips por minuto de cada computador e previsão simples de término ("calculando…" enquanto não há dados).
- **Avisos no topo do Painel** (só avisam, com botão **Entendi**; som e vibração opcionais): computador sem bipar há mais de 10 min (ajustável), leituras esperando envio há mais de 5 min, quantidade suspeita (acima de 100 de uma vez, ou o mesmo código mais de 20 vezes em 1 minuto), venda maior que a contagem e grupos ainda sem contagem. **Os avisos só aparecem com o Painel aberto** (o plano gratuito não tem aviso por mensagem).
- **Atalho "Painel"** ao segurar o ícone do app na tela inicial do celular.
- Com a aba do Painel escondida, o app para de ouvir a nuvem (economiza o plano gratuito) e volta quando a aba reaparece.
- Para voltar à versão anterior, veja `VOLTAR_PARA_3.1.0.md`.

## Passo a passo do balanço

1. Gestor: importe o CSV do Onepet do dia e, se for um balanço novo, **Painel ao vivo → Abrir um balanço novo**.
2. Operadores: **Contagem** → nome e setor → bipar. Atalhos: `Enter` lê, `Backspace` desfaz, `F2` quantidade, `F9` pausa, `F12` finaliza.
3. O alto da tela mostra **Sincronizado**, **Sincronizando** ou **Offline com N pendentes**. Sem internet, continue contando: nada se perde.
4. Gestor acompanha no **Painel ao vivo** (quem conta, onde, quem parou) e vê valores no **Dashboard do Estoque**, já com o consolidado automático e a **Prioridade de Ajuste**.
5. No fim, confira se todos estão "Sincronizado" e sem aviso de "sem contato", e aplique no Onepet, à mão, a lista **Pronto para lançar no Onepet** (SKU + quantidade final).

## Como registrar venda durante o balanço

O balanço roda com a loja aberta. Quando um item **que já foi contado** é vendido, o caixa emite **duas vias** do cupom fiscal. A **segunda via vem para o balanço**, e o operador registra no app o que está nela, para descontar da contagem. O estoque do Onepet **não** entra nessa conta: vale o que foi bipado.

1. Na tela **Contagem**, toque em **Venda durante o balanço (F8)**. A tela muda de cor e aparece a faixa dourada **MODO VENDA: o que você bipar será DESCONTADO da contagem**. Ao abrir o app o modo começa sempre desligado.
2. Se quiser, digite o **Nº do cupom** (ele fica preenchido para os outros itens do mesmo cupom).
3. Para cada item da segunda via: **bipe** o código de barras ou **digite o código de barras ou o SKU** impresso no cupom e aperte `Enter`. A quantidade é 1; para outra, aperte `F2`, digite e `Enter`.
4. Se aparecer um aviso (item ainda sem contagem, quantidade maior que a contada, código desconhecido ou repetido, cupom já lançado), leia: é só um aviso. `Enter` ou **Registrar mesmo assim** registra; `Esc` cancela.
5. Errou? `Backspace` (ou **Desfazer venda**) desfaz a última venda.
6. Terminou o cupom: `F8` volta para a contagem normal.
7. O gestor confere no **Painel ao vivo** e no **Dashboard**: por produto aparecem **Contado**, **Vendido** e **Final** (Final = Contado − Vendido, somando todos os computadores). O **Final** é o número que vale e entra na Prioridade de Ajuste. Se vendeu mais do que contou, o Final fica 0 e o produto vai para a lista **Vendas maiores que a contagem**, para conferir.

## Plano B (sem internet)

1. No computador da loja, finalize a sessão e use **Baixar .zip** (computador não ligado ao balanço baixa sozinho).
2. Leve o `.zip` ao computador do gestor → **Consolidador** → selecione os arquivos.
3. A mesma sessão nunca é somada duas vezes, mesmo que depois chegue pela nuvem.

## O que vai para a nuvem

| Vai | Nunca vai |
| --- | --- |
| Correções de código feitas pela gerente: código de barras, SKU, nome, quem e quando | Senha da gerente (só uma impressão SHA-256 que os computadores da loja não leem) |
| Ajustes manuais: item, de quanto para quanto, hora | Custo, preço de venda, margem |
| Contagem: SKU, quantidade, setor, operador, computador, datas | Estoque do Onepet |
| Códigos desconhecidos bipados | Valor (R$) de qualquer item |
| Vendas do balanço: SKU, quantidade, nº do cupom e hora | Valor (R$) de qualquer venda |
| Lista de produtos: SKU, nome, grupo, códigos de barras | Senha do Gerente |

As regras em `firestore.rules` recusam qualquer outro campo. Computador da loja só escreve no próprio documento e só lê a lista de produtos; só a conta cadastrada em `gestores` vê o consolidado.

## Como o CSV do Onepet é lido

- **Codificação**: UTF-8 (com ou sem BOM), ISO-8859-1/Windows-1252 e a antiga codificação DOS.
- **Formato**: vírgula, ponto e vírgula ou tabulação. Linha que não dá para ler é listada com o motivo.
- **Cabeçalho**: ignora maiúscula, acento e espaços. Sem `Cód`, `Código de barras`, `Nome`, `Preço Tabela` e `Custo`, nada é importado.
- **Códigos**: sempre texto. Notação científica (`7,89E+12`, passou pelo Excel) é recusada.
- **Preços**: vazio é "sem custo / sem venda", nunca zero escondido.
- **Repetidos**: código de barras em mais de um produto fica com o primeiro do arquivo, marcado "código repetido".

## Logo

`logo-petsgo.png` é o arquivo original e não deve ser editado. Os arquivos em `icons/` são só redimensionamentos dele (no cabeçalho e no favicon, com a margem azul vazia aparada). Se a logo mudar, gere esses arquivos de novo.

## Senha do Gerente

Protege Painel, Consolidador, Dashboard, Histórico e Corrigir Código. É uma trava local de cada computador (hash no navegador), não uma proteção contra quem tem acesso técnico à máquina.

## Para quem for mexer no código

Fontes em `js/src/`; o navegador carrega os pacotes gerados em `js/`. `js/nuvem.js` leva o SDK do Firebase.

```
npm install
node build.mjs
npx firebase-tools emulators:exec --only firestore --project demo-bipabip "node tests/regras.mjs"
```

`build.mjs` carimba a versão, troca o `CACHE_NAME` do `sw.js` e grava `versao.json` — é o que faz os computadores se atualizarem sozinhos. Rode antes de publicar. O emulador precisa de Java 21 ou mais novo.

Abrir pela pasta (`index.html`, ou o atalho do `.bat`) continua funcionando; para a nuvem, prefira o endereço da internet, que se atualiza sozinho.

## Regra de ouro

O estoque físico contado é a verdade. Este app **só conta e consolida** — nunca mexe no Onepet. A aplicação final é sempre manual, feita pelo gerente.
