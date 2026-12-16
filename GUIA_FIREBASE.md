# Nuvem do Bip-a-Bip — guia do gestor

**O Firebase já está criado e configurado** (projeto `bipabip-petsgo`, plano gratuito Spark). Você **não precisa criar nada no console**. Falta só entrar no app uma vez, pelo roteiro abaixo.

## Roteiro de 5 passos (15 minutos)

Faça com internet, pelo endereço https://maubitar.github.io/coleta-bip-a-bip/

| # | O que fazer | O que deve aparecer |
| --- | --- | --- |
| 1 | No **seu** computador, abra o endereço. Entre em **Configurações** e importe o CSV do Onepet de hoje (pede a senha do Gerente). | No rodapé da tela inicial, **Versão 3.0.0**. Depois de importar, o resumo com o total de produtos. |
| 2 | Volte ao início, abra **Painel ao vivo (gestor)**, digite a senha do Gerente e, no quadro **Entrar na conta do gestor**, o seu e-mail e a senha da conta. Se perguntar sobre contagens antigas deste computador, marque só as deste balanço. | Aviso **Computador ligado ao balanço**, o nome do balanço e um **código** de 8 letras e números. |
| 3 | No mesmo painel, role até **Lista de produtos dos computadores da loja** e espere. | **Enviada: N produtos**, com data e hora. N é o mesmo total do passo 1. |
| 4 | Em **um** computador da loja, abra o mesmo endereço e, em **Ligar este computador ao balanço**, digite o código. Depois abra **Contagem**, escreva um nome de teste, escolha o setor e bipe 3 produtos. | No alto da tela, **Sincronizado**. O produto aparece pelo nome, sem ter importado CSV, e **sem nenhum valor em R$**. |
| 5 | Volte ao seu computador, no **Painel ao vivo**. Depois apague o teste: no computador da loja, **Histórico / Auditoria → Excluir**, deixando marcado **Tirar também esta contagem do consolidado automático**. | O computador da loja aparece como **Contando**, com 3 unidades, em até uns 10 segundos. Depois de excluir, o total volta ao que era. |

Se algum passo não der o resultado esperado, **pare**, anote o passo e a mensagem que apareceu e continue o balanço pelo plano B (`.zip`). A contagem fica salva em cada computador.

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
