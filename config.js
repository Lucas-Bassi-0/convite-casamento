/*
 * CONFIGURAÇÃO DO CASAMENTO — único arquivo para editar depois de publicar.
 * O convite e a lista de presença leem este arquivo.
 */
window.CASAMENTO = {
  // Endereço do Apps Script publicado como "Aplicativo da Web" (termina em /exec).
  // Sem ele, a confirmação de presença e a lista não funcionam.
  appsScript: "https://script.google.com/macros/s/AKfycbzCpLlHfYBJ2fh8Z-QKR0aQpbMsSta_2_hHNmQ80T6Ger6ZACmURMZSR4sgV_41eVfO0Q/exec",

  // Música de fundo (opcional): caminho de um arquivo de áudio, ex.: assets/musica.mp3.
  // Vazio = sem música. Toca em volume baixo depois do primeiro toque no livro e respeita o botão de som.
  musica: "assets/musica.mp3",

  // Botão "Presentear o casal" (última página do convite): site de presentes que já existe.
  linkPresentear: "https://lucas-bassi-0.github.io/convite-casamento/presentes.html",

  // Botão "Verificar se meu nome já está na lista": site independente da lista de presença.
  linkLista: "lista/"
};
