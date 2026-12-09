# Convite de casamento · L & L

## O que há nesta pasta
- `index.html` e arquivos ao lado: o livro do convite (capa, páginas 1 a 3, confirmação de presença e presentes)
- `lista/`: site independente com a lista de presença (outro endereço: `.../lista/`)
- `apps-script/Code.gs`: o código que liga o convite e a lista à planilha do Google
- `config.js`: o único arquivo de configuração (endereço do Apps Script e links dos botões)

## 1. Criar a planilha e ativar o Google Apps Script (uma vez, uns 5 minutos)
1. Em https://sheets.google.com crie uma planilha em branco (o nome é livre, ex.: "Casamento").
2. Menu **Extensões > Apps Script**. Apague o que estiver no editor e cole todo o conteúdo de `apps-script/Code.gs`. Salve.
3. Clique em **Implantar > Nova implantação > Tipo: Aplicativo da Web**.
   - *Executar como*: **Eu**
   - *Quem tem acesso*: **Qualquer pessoa**
4. Autorize quando o Google pedir (aparece "app não verificado": é o seu próprio script; use *Avançado > Acessar*).
5. Copie o **URL do aplicativo da Web** (termina em `/exec`) e cole em `config.js`, em `appsScript: "..."`.
6. As abas **Confirmacoes** e **Presentes** não precisam ser criadas: o script cria a primeira ao receber a primeira confirmação.

Se mudar o `Code.gs` depois, use **Implantar > Gerenciar implantações > Editar > Nova versão**; o URL continua o mesmo.

## 2. Publicar no GitHub Pages
Envie o conteúdo desta pasta para o repositório `convite-casamento` (mesma raiz de `presentes.html`). **Não apague nem substitua o `presentes.html` que já existe.**
- Convite: https://lucas-bassi-0.github.io/convite-casamento/
- Lista de presença: https://lucas-bassi-0.github.io/convite-casamento/lista/

## 3. Conferir
1. Abra o convite, vá até a página de confirmação e confirme um nome de teste.
2. Veja se a linha apareceu na planilha (aba Confirmacoes) e na página `/lista/`.
3. Apague as linhas de teste da planilha.

## Onde editar
- Links dos botões e endereço do Apps Script: `config.js`
- Textos, data, restaurante: `index.html` (procure por "22 de janeiro")
- Cada confirmação registra uma pessoa (um campo de nome); quem confirma por mais gente usa "Confirmar outras pessoas" depois de enviar.

## Observações
- A lista de presença é pública para quem tem o link (mostra nomes e horário da confirmação).
- Um mesmo nome na mesma família não é gravado duas vezes; cliques repetidos e reenvios após falha de rede também não duplicam.
- Fontes: Cinzel, Cormorant Garamond e Pinyon Script (licença SIL OFL), em `assets/fontes/`.
