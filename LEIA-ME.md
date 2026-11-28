# 🐾 Tarefas da casa: como colocar no ar

Você vai precisar de uns 30 a 40 minutos, um computador e duas contas gratuitas: Firebase (Google) e GitHub.

**Código secreto da casa:** `IiOmcfGJBsa_7YL_uQdDcXlV`
Ele é a "chave" dos dados. Só passe pras meninas e pra Lis, dentro do link do app.

---

## Parte 1: Firebase (onde ficam os dados e de onde saem as notificações)

1. Entre em **console.firebase.google.com** com sua conta Google e clique em **Criar projeto**. Dê o nome `casa`. O Google Analytics pode ficar desativado.
2. Na página inicial do projeto, clique no ícone **`</>`** (Web). Dê o apelido `casa` e clique em **Registrar app**. Vai aparecer um bloco `firebaseConfig = { apiKey: ..., ... }`. **Copie esse bloco e mande pro Claude.**
3. No menu da esquerda, abra **Criação → Authentication → Vamos começar → Anônimo**, ative e salve.
4. Abra **Criação → Firestore Database → Criar banco de dados**:
   - Local: `southamerica-east1 (São Paulo)`
   - Modo: **produção**
   - Depois de criado, abra a aba **Regras**, apague tudo, cole o conteúdo do arquivo `firestore.rules` e clique em **Publicar**.
5. Na engrenagem ⚙️ → **Configurações do projeto → Cloud Messaging**, procure **Certificados push da Web** e clique em **Gerar par de chaves**. **Copie a chave e mande pro Claude.**
6. Ainda na engrenagem ⚙️ → **Configurações do projeto → Contas de serviço**, clique em **Gerar nova chave privada**. Vai baixar um arquivo `.json`.
   ⚠️ **Não mande esse arquivo pra ninguém, nem pro Claude.** Ele é a senha do robô e só vai entrar no GitHub.

O Claude devolve o `config.js` preenchido. Troque o arquivo antigo por ele antes da Parte 2.

## Parte 2: GitHub (onde o app fica hospedado e o robô roda)

1. Crie uma conta em **github.com**. O nome de usuário vai aparecer no link do app.
2. Clique em **+ → New repository**. Nome: `casa`. Marque **Public** e clique em **Create repository**.
3. Clique em **uploading an existing file** e arraste **tudo** desta pasta (inclusive as pastas `icons` e `notify`), menos o arquivo `.json` do Firebase. Clique em **Commit changes**.
4. Crie o robô:
   - Clique em **Add file → Create new file**.
   - No nome, digite exatamente: `.github/workflows/notificacoes.yml`
   - Cole o conteúdo do arquivo `workflow-notificacoes.yml` e clique em **Commit changes**.
5. Ligue o site: **Settings → Pages**. Em *Source*, escolha **Deploy from a branch**, depois **main** e **/(root)**, e salve. Em 1 ou 2 minutos o app fica em:
   `https://SEU-USUARIO.github.io/casa/`
6. Guarde os segredos do robô: **Settings → Secrets and variables → Actions → New repository secret**:
   - Nome `CASA_ID`, valor `IiOmcfGJBsa_7YL_uQdDcXlV`
   - Nome `FIREBASE_SERVICE_ACCOUNT`, valor: abra o `.json` no Bloco de Notas ou TextEdit e cole **o conteúdo inteiro**.
7. Volte no Firebase → **Authentication → Configurações → Domínios autorizados → Adicionar domínio** e coloque `SEU-USUARIO.github.io`.

## Parte 3: Todo mundo instala

O link da casa é este (troque SEU-USUARIO):

`https://SEU-USUARIO.github.io/casa/#casa=IiOmcfGJBsa_7YL_uQdDcXlV`

Cada uma abre o link no celular, escolhe o próprio nome e toca em **Ativar** no card das notificações.

- **Android:** no Chrome, toque nos três pontinhos ⋮ → **Adicionar à tela inicial**.
- **iPhone:** abra o link no **Safari**, toque em compartilhar → **Adicionar à Tela de Início**, abra o app **pelo ícone novo** e só então toque em **Ativar**. Precisa do iOS 16.4 ou mais novo.

## Testar as notificações

No GitHub, abra **Actions → Notificações da casa → Run workflow**, deixe `teste` e clique em **Run**. Quem ativou as notificações recebe um "Miau! 🐾".

## Horários do robô (horário da Bahia)

- **8h:** diárias da manhã. Também: tarefas da semana no sábado, a cama dos gatos no domingo, varrer de sexta a domingo e contas a até 2 dias do vencimento.
- **18h:** o que ainda falta do dia.
- **20h:** as tarefas da noite.
- **22h:** último aviso antes de valer metade. No domingo, também avisa das tarefas da semana que faltam.
- **A cada hora:** comentários e reações novos.

O GitHub às vezes atrasa o robô em 10 a 20 minutos. É normal.
