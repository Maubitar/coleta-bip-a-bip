# Coleta Bip-a-Bip — Pet's Go (3.0)

Inventário físico por leitura de código de barras. Funciona sem internet e, quando há internet, soma sozinho as contagens de todos os computadores.

Endereço: https://maubitar.github.io/coleta-bip-a-bip/

## Como começar (uma vez só)

1. **Firebase**: já está criado e configurado (projeto gratuito e exclusivo deste app). O primeiro acesso do gestor está no roteiro de 5 passos do [GUIA_FIREBASE.md](GUIA_FIREBASE.md).
2. **Computador do gestor**: abrir o endereço acima → **Configurações** → importar o CSV do Onepet.
3. **Painel ao vivo** → senha do Gerente → e-mail e senha da conta do gestor. A lista de produtos (sem preços) é enviada sozinha e aparece o **código de pareamento**.
4. **Cada computador da loja**: abrir o mesmo endereço e digitar o código. Só na primeira vez. Não precisa importar CSV.

Se a nuvem estiver fora do ar, o app continua funcionando pelo plano B.

## Passo a passo do balanço

1. Gestor: importe o CSV do Onepet do dia e, se for um balanço novo, **Painel ao vivo → Abrir um balanço novo**.
2. Operadores: **Contagem** → nome e setor → bipar. Atalhos: `Enter` lê, `Backspace` desfaz, `F2` quantidade, `F9` pausa, `F12` finaliza.
3. O alto da tela mostra **Sincronizado**, **Sincronizando** ou **Offline com N pendentes**. Sem internet, continue contando: nada se perde.
4. Gestor acompanha no **Painel ao vivo** (quem conta, onde, quem parou) e vê valores no **Dashboard do Estoque**, já com o consolidado automático e a **Prioridade de Ajuste**.
5. No fim, confira se todos estão "Sincronizado" e sem aviso de "sem contato", e aplique no Onepet, à mão, a lista **Pronto para lançar no Onepet** (SKU + quantidade final).

## Plano B (sem internet)

1. No computador da loja, finalize a sessão e use **Baixar .zip** (computador não ligado ao balanço baixa sozinho).
2. Leve o `.zip` ao computador do gestor → **Consolidador** → selecione os arquivos.
3. A mesma sessão nunca é somada duas vezes, mesmo que depois chegue pela nuvem.

## O que vai para a nuvem

| Vai | Nunca vai |
| --- | --- |
| Contagem: SKU, quantidade, setor, operador, computador, datas | Custo, preço de venda, margem |
| Códigos desconhecidos bipados | Estoque do Onepet |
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
