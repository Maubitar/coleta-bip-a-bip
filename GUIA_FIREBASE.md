# Guia do Firebase — ligar a nuvem do Bip-a-Bip

Faça **uma única vez**, no computador do gestor. Leva uns 15 minutos. É tudo no plano gratuito (**Spark**):
**não cadastre cartão e nunca clique em "Fazer upgrade" / "Blaze"**.

O console pode aparecer em português ou inglês; os dois nomes estão abaixo.

## 1. Criar o projeto
1. Abra https://console.firebase.google.com e entre com a sua conta Google.
2. Clique em **Criar um projeto** (*Create a project*).
3. Nome: `coleta-bip-a-bip`. É um projeto **novo, só deste app**.
4. Se perguntar sobre Google Analytics ou Gemini, **desative**. Clique em **Criar projeto** e espere.

## 2. Criar o banco (Firestore)
1. No menu da esquerda, abra **Firestore Database** (fica em *Criação/Build* ou em *Bancos de dados e armazenamento*).
2. **Criar banco de dados** (*Create database*).
3. Se perguntar a edição, escolha **Standard**. Local: **southamerica-east1 (São Paulo)**.
4. Escolha **Modo de produção** (*Production mode*) e conclua.

## 3. Colar as regras de segurança
1. Ainda no Firestore, abra a aba **Regras** (*Rules*).
2. Apague tudo que estiver na caixa.
3. Abra o arquivo `firestore.rules` (está na pasta do app) com o Bloco de Notas, copie **tudo** e cole na caixa.
4. Clique em **Publicar** (*Publish*).

## 4. Ligar os dois tipos de login
1. No menu, abra **Authentication** (*Autenticação*) e clique em **Vamos começar** (*Get started*).
2. Aba **Método de login** (*Sign-in method*):
   - **Anônimo** (*Anonymous*): ative e salve. É o login dos computadores da loja.
   - **E-mail/senha** (*Email/Password*): ative **só a primeira chave** e salve. É o seu login.

## 5. Criar a sua conta de gestor
1. Em **Authentication**, aba **Usuários** (*Users*) → **Adicionar usuário** (*Add user*).
2. Digite o seu e-mail e uma **senha nova e forte**. Guarde essa senha. **Não mande para ninguém** (nem para mim).
3. Na lista, copie o **UID do usuário** (*User UID*) — um código comprido.

## 6. Dizer que essa conta é a do gestor
1. Volte em **Firestore Database**, aba **Dados** (*Data*).
2. **Iniciar coleção** (*Start collection*). ID da coleção: `gestores` → **Próximo**.
3. **ID do documento**: cole o **UID** do passo 5.
4. Campo: `ativo` — tipo **boolean** — valor **true**. Clique em **Salvar**.

## 7. Copiar a configuração do app
1. Clique na engrenagem ⚙ ao lado de "Visão geral do projeto" → **Configurações do projeto** (*Project settings*).
2. Aba **Geral** (*General*), role até **Seus apps** (*Your apps*) e clique no ícone **`</>`** (Web).
3. Apelido: `Bip-a-Bip`. **Não** marque "Firebase Hosting". Clique em **Registrar app**.
4. Copie o trecho que começa em `const firebaseConfig = {` e termina em `};`.

Esse trecho **não é senha**. Ele vai no arquivo `nuvem-config.js`, assim:

```js
window.BIPABIP_FIREBASE = {
  apiKey: "...",
  authDomain: "...",
  projectId: "...",
  storageBucket: "...",
  messagingSenderId: "...",
  appId: "..."
};
```

Se preferir, mande só esse trecho para quem cuida do app colocar e publicar.

**Nunca** copie "chave de conta de serviço" / *service account* nem senha para o app.

## 8. Depois de publicado
1. No computador do gestor: abra o app → **Configurações** → importe o CSV do Onepet.
2. Abra **Painel ao vivo** → digite a senha do Gerente → entre com o e-mail e a senha do passo 5.
3. Aparece o **código** dos computadores. Em cada computador da loja, abra o app e digite o código.

## Limites do plano gratuito
Por dia: 20 mil gravações e 50 mil leituras. Um balanço com até 5 computadores fica dentro disso.
Se um dia a cota acabar, o app avisa, a contagem continua salva em cada computador e é enviada depois;
o plano B (.zip) também continua valendo.
