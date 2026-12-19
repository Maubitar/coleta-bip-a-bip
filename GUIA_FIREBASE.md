# Nuvem do Bip-a-Bip — guia do gestor

**O Firebase já está criado e configurado** (projeto `bipabip-petsgo`, plano gratuito Spark). Você **não precisa criar nada no console**. Falta só entrar no app uma vez, pelo roteiro abaixo.

## Roteiro de 5 passos (15 minutos)

Faça com internet, pelo endereço https://maubitar.github.io/coleta-bip-a-bip/

| # | O que fazer | O que deve aparecer |
| --- | --- | --- |
| 1 | No **seu** computador, abra o endereço. Entre em **Configurações** e importe o CSV do Onepet de hoje (pede a senha do Gerente). | No rodapé da tela inicial, **Versão 3.2.0**. Depois de importar, o resumo com o total de produtos. |
| 2 | Volte ao início, abra **Painel ao vivo (gestor)**, digite a senha do Gerente e, no quadro **Entrar na conta do gestor**, o seu e-mail e a senha da conta. Se perguntar sobre contagens antigas deste computador, marque só as deste balanço. | Aviso **Computador ligado ao balanço**, o nome do balanço e um **código** de 8 letras e números. |
| 3 | No mesmo painel, role até **Lista de produtos dos computadores da loja** e espere. | **Enviada: N produtos**, com data e hora. N é o mesmo total do passo 1. |
| 4 | Em **um** computador da loja, abra o mesmo endereço e, em **Ligar este computador ao balanço**, digite o código. Depois abra **Contagem**, escreva um nome de teste, escolha o setor e bipe 3 produtos. | No alto da tela, **Sincronizado**. O produto aparece pelo nome, sem ter importado CSV, e **sem nenhum valor em R$**. |
| 5 | Volte ao seu computador, no **Painel ao vivo**. Depois apague o teste: no computador da loja, **Histórico / Auditoria → Excluir**, deixando marcado **Tirar também esta contagem do consolidado automático**. | O computador da loja aparece como **Contando**, com 3 unidades, em até uns 10 segundos. Depois de excluir, o total volta ao que era. |

Se algum passo não der o resultado esperado, **pare**, anote o passo e a mensagem que apareceu e continue o balanço pelo plano B (`.zip`). A contagem fica salva em cada computador.

**Passo 6 — só uma vez, ao passar para a 3.1.0:** as regras do Firestore ganharam um campo novo (`vendas`). Sem publicá-las, a **contagem continua chegando normalmente**, mas as vendas ficam só no computador onde foram registradas (e no `.zip`), e a tela da contagem mostra um aviso amarelo. Para publicar: [console do Firebase](https://console.firebase.google.com) → projeto `bipabip-petsgo` → **Firestore Database** → aba **Regras** → apague o texto, cole o conteúdo inteiro do arquivo `firestore.rules` (na pasta do app) e toque em **Publicar**. Faça uma venda de teste (abaixo) e confira que o aviso amarelo some; depois exclua a sessão de teste em **Histórico / Auditoria**.

**Passo 7 — ao passar para a 3.3.0 (quem cuida do app faz uma vez):** as regras do Firestore ganharam coleções novas (correção de código pela gerente e ajustes manuais). Sem publicá-las **nada trava**: a contagem, as vendas e o Painel funcionam como antes, mas o botão **Gerente: corrigir este código** mostra o aviso amarelo "Correção pela nuvem ainda não liberada: peça ao dono". Para publicar: [console do Firebase](https://console.firebase.google.com) → projeto `bipabip-petsgo` → **Firestore Database** → aba **Regras** → apague o texto, cole o conteúdo inteiro do arquivo `firestore.rules` (na pasta do app) e toque em **Publicar**. Depois, no **Painel ao vivo → Outras ações → Acesso da gerente para corrigir código**, toque em **Criar senha**, escolha uma senha com pelo menos 6 letras ou números e entregue só à gerente. Teste: num computador da loja bipe um código que não existe (um número inventado), toque em **Gerente: corrigir este código**, ligue a um produto e confira a mensagem verde. Depois desfaça no Painel, em **Correções feitas → Desfazer**. Para desligar o acesso quando o balanço acabar: **Desligar acesso**.

## Como registrar venda durante o balanço

O balanço roda com a loja aberta. Quando um item **que já foi contado** é vendido, o caixa emite **duas vias** do cupom fiscal. A **segunda via vem para o balanço**, e o operador registra no app o que está nela, para descontar da contagem. O estoque do Onepet **não** entra nessa conta: vale o que foi bipado.

1. Na tela **Contagem**, toque em **Venda durante o balanço (F8)**. A tela muda de cor e aparece a faixa dourada **MODO VENDA: o que você bipar será DESCONTADO da contagem**. Ao abrir o app o modo começa sempre desligado.
2. Se quiser, digite o **Nº do cupom** (ele fica preenchido para os outros itens do mesmo cupom).
3. Para cada item da segunda via: **bipe** o código de barras ou **digite o código de barras ou o SKU** impresso no cupom e aperte `Enter`. A quantidade é 1; para outra, aperte `F2`, digite e `Enter`.
4. Se aparecer um aviso (item ainda sem contagem, quantidade maior que a contada, código desconhecido ou repetido, cupom já lançado), leia: é só um aviso. `Enter` ou **Registrar mesmo assim** registra; `Esc` cancela.
5. Errou? `Backspace` (ou **Desfazer venda**) desfaz a última venda.
6. Terminou o cupom: `F8` volta para a contagem normal.
7. O gestor confere no **Painel ao vivo** e no **Dashboard**: por produto aparecem **Contado**, **Vendido** e **Final** (Final = Contado − Vendido, somando todos os computadores). O **Final** é o número que vale e entra na Prioridade de Ajuste. Se vendeu mais do que contou, o Final fica 0 e o produto vai para a lista **Vendas maiores que a contagem**, para conferir.

**Ligar os computadores da loja (3.2.0):** no **Painel ao vivo**, role até **Ligar um computador da loja**. Toque em **Copiar link** e mande o link pelo WhatsApp, ou deixe o **QR** na tela para o celular ler. Quem abrir já entra ligado e pode contar na hora (a lista de produtos chega sozinha). Para trocar o link, toque em **Gerar outro código**. Não é preciso mexer nas regras do Firestore na 3.2.0.

## Duas senhas diferentes

- **Senha do Gerente**: a de sempre, do app, guardada em cada computador.
- **Senha da conta do gestor**: a do Firebase, pedida uma vez no seu computador. Não digite em computador da loja e não mande para ninguém.

Esqueceu a senha da conta? No [console do Firebase](https://console.firebase.google.com) → projeto `bipabip-petsgo` → **Authentication** → **Usuários** → menu de três pontos da sua conta → **Redefinir senha**.

## Não mexa no console

- Não clique em **Fazer upgrade** / **Blaze** e não cadastre cartão.
- Não ligue a **limpeza automática** de contas anônimas: os computadores da loja perderiam a ligação.
- Não apague a coleção `gestores`.
- As **regras** publicadas são as do arquivo `firestore.rules`. Só republique se quem cuida do app mudar esse arquivo.

A configuração que identifica o projeto está em `nuvem-config.js`. Ela não é senha. **Nunca** coloque no app chave de conta de serviço ou senha.

## Limites do plano gratuito

Por dia: 20 mil gravações e 50 mil leituras. Um balanço com até 5 computadores fica dentro disso. Se a cota acabar, o app avisa, a contagem continua salva em cada computador e é enviada depois; o plano B também continua valendo.
