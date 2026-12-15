# Coleta Bip-a-Bip — Pet's Go

Inventário físico por leitura de código de barras. Site estático, offline-first, sem instalação, sem dependências externas, sem servidor.

## Como abrir (é só isso)

1. Copie a pasta `SOGI  BIP a BIP` inteira para cada PC coletor (pendrive, rede, etc.) — não precisa instalar nada nela.
2. Dentro da pasta, dê **2 cliques** em `Criar atalho na Area de Trabalho.bat` (só uma vez, por PC). Isso cria um ícone **"Coleta Bip-a-Bip"** na Área de Trabalho.
3. Do dia a dia em diante: **2 cliques no ícone** abre o app direto no navegador padrão. Não tem servidor, não tem janela de terminal, não precisa de Python nem de internet.

Se preferir não usar o `.bat`, dá pra abrir manualmente: dois cliques direto no `index.html` dentro da pasta funciona igual (é só um atalho de conveniência a mais).

### Publicar num endereço de internet (opcional, não necessário hoje)
Também é possível publicar este app no GitHub Pages (endereço público, ex.: `https://petsgo.github.io/bip-a-bip/`) — nesse caso ele também funciona offline depois do primeiro acesso, via Service Worker. Isso é só uma alternativa para quando/se fizer sentido; hoje o fluxo padrão é o `file://` local acima, mais simples e sem depender de internet nenhuma hora.

## Fluxo de uso

1. **Configurações** → importar o relatório de produtos do Onepet, direto, sem abrir no Excel (também aceita a planilha simples `ean,sku,descricao,custo,venda`). Antes de gravar, a tela mostra 5 produtos lidos e a conferência do total de linhas. Custo e venda são sigilosos: importar a base e exportar o backup pedem a senha do Gerente, e o `.zip` das sessões não leva preços (o Consolidador e o Dashboard buscam os preços só na base do computador do gerente; preços em arquivos antigos são ignorados).
2. **Contagem** → Nova Sessão (Operador + Setor) → bipar continuamente.
   - `ENTER` processa a leitura (o leitor sem fio já manda isso sozinho)
   - `BACKSPACE` (com o campo vazio) desfaz a última leitura
   - `F2` define quantidade manual do item atual
   - `F9` marca uma pausa no log (não trava a contagem)
   - `F12` vai para a checagem final → "Finalizar e Exportar" baixa 1 arquivo `.zip` com os 3 CSVs da sessão
   - Leitura repetida do mesmo EAN mais de 15x em menos de 10s dispara um alerta visual/sonoro (não bloqueia)
   - EAN não encontrado, mas parecido (1 caractere de diferença) com um EAN da base sugere "Você quis dizer...?" com Aceitar/Ignorar
3. Envie o `.zip` de cada setor para o PC do gerente (pendrive, WhatsApp, e-mail, pasta de rede — como preferir).
4. No PC do gerente, abra **Consolidador** (pede senha — a primeira vez que abrir, cria a senha ali mesmo). Selecione todos os `.zip` das sessões do dia:
   - Mostra o **valor total do estoque a custo e a venda**, com detalhamento por setor (desconhecidos não entram nesse valor).
   - Opcional: importe `estoque_onepet_atual.csv` (`sku,qtd_sistema`) para ver a **divergência** entre o que foi contado e o que o Onepet tem registrado, em quantidade e em R$.
   - "Gerar Resumo do Balanço" monta um texto com os números principais, pronto pra copiar/baixar (funciona sem internet).
   - **💰 Dashboard do Estoque** (botão no topo): valor a custo e a venda, margem, cobertura, comparação com o Onepet, setores, grupos, Top 20, Prioridade de Ajuste e a lista "Pronto para lançar no Onepet". Funciona com as sessões deste computador (inclusive em andamento, marcadas como parciais) ou com os `.zip` importados. Exporta CSV e PDF (pela impressão do navegador).
   - "Gerar e baixar" → baixa 1 `.zip` com os 4 arquivos finais (sem valores em R$, só quantidade — mesmo formato de sempre).
5. Abra `CONSOLIDADO_TOTAL_*.csv` e aplique manualmente no Onepet: SKU + quantidade final, um por um, na tela de ajuste.
6. **Corrigir Código** (dentro da Área do Gerente, mesma senha): quando o código de barras físico do produto é diferente do EAN da nota fiscal, bipe o EAN físico → busque o produto certo por SKU/descrição → salva o mapeamento em `correcoes_ean.csv` (não mexe no `base_produtos.csv` original). A contagem passa a checar essa camada automaticamente antes de marcar como desconhecido.
7. **Histórico** permite consultar sessões antigas e reexportar arquivos a qualquer momento.

## Como o CSV do Onepet é lido

- **Codificação**: UTF-8 (com ou sem BOM), ISO-8859-1/Windows-1252 e a antiga codificação DOS. Caractere inválido gera aviso.
- **Formato**: vírgula, ponto e vírgula ou tabulação; aspas e quebras de linha do Windows ou Unix. Linha que não dá para ler é listada com o número e o motivo.
- **Cabeçalho**: ignora maiúscula, acento e espaços sobrando. Sem `Cód`, `Código de barras`, `Nome`, `Preço Tabela` e `Custo`, nada é importado.
- **Códigos**: sempre texto (zeros à esquerda ficam). Notação científica (`7,89E+12`, sinal de que passou pelo Excel) é recusada em vermelho.
- **Preços**: vazio é "sem custo / sem venda", nunca zero escondido.
- **Repetidos**: código de barras em mais de um produto fica com o primeiro do arquivo; os envolvidos aparecem como "código repetido" para revisar.
- **Leitura no balcão**: se o código não for achado, tenta com/sem o zero à esquerda (EAN-13 x UPC de 12 dígitos), só quando há um único resultado, e anota no log.

## Logo

Coloque o arquivo **`logo-petsgo.png`** na pasta do app (ao lado do `index.html`) e publique. Ele aparece sozinho no cabeçalho e no PDF do Dashboard. Sem o arquivo, aparece o selo "PG" nas cores da marca.

## Senha da Área do Gerente

Protege o Consolidador e o Corrigir Código (onde aparecem valores em R$ e mapeamentos de produto). Guardada como hash SHA-256 + salt no próprio navegador — nunca em texto puro no código. Pode ser definida/trocada em Configurações. **Importante**: isso é uma trava de UX, não segurança real — como é tudo local no navegador, alguém com acesso ao DevTools do PC consegue ler os dados de qualquer forma.

## Por que os exports viram `.zip`

Baixar 3-4 arquivos automaticamente de uma vez faz o Chrome bloquear os downloads depois do primeiro ("este site está tentando baixar vários arquivos"), e isso derrubaria silenciosamente parte dos dados. Por isso a exportação sempre gera **um único `.zip`** por ação. O Consolidador também aceita `.zip` diretamente (não precisa extrair antes).

## Nota técnica (só para quem for mexer no código depois)

O código-fonte editável fica em `js/src/*.js` (com `import`/`export`, organizado em módulos). Os arquivos que o navegador realmente carrega são `js/*.js` (ex.: `js/coleta.js`), gerados a partir de `js/src/` com [esbuild](https://esbuild.github.io/), num único arquivo por página, sem `import`/`export`. Isso existe porque o Chrome/Edge bloqueia (por CORS) o carregamento de módulos ES em páginas abertas via `file://` — sem esse empacotamento, o app não funcionaria com duplo-clique direto, e exigiria manter um servidor local rodando (o que já foi tentado e descartado por ser mais frágil e menos prático no dia a dia da loja). IndexedDB, que é toda a base de dados do app, funciona normalmente em `file://` — só os módulos ES é que não.

Se editar algo em `js/src/` (ou em qualquer `.html`/CSS), rode **`node build.mjs`** antes de publicar: ele regenera `js/*.js`, carimba a versão, troca o `CACHE_NAME` do `sw.js` e grava `versao.json`. É isso que faz os computadores se atualizarem sozinhos. Para mudar o número da versão, edite `VERSAO` no `build.mjs`.

## Regra de ouro

O estoque físico contado é a verdade. Este app **só conta e consolida** — nunca integra nem mexe no Onepet sozinho (os valores em R$ são só para leitura do gerente). A aplicação final é sempre manual, feita pelo gerente.
