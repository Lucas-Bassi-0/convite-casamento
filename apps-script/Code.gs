/**
 * Banco de dados do casamento: Google Sheets + Google Apps Script.
 * Cole este arquivo em Extensões > Apps Script de uma planilha nova.
 * Passo a passo completo no LEIA-ME.md.
 */
var ABA_CONFIRMACOES = 'Confirmacoes';
var CAB_CONFIRMACOES = ['Data e horário', 'Família', 'Nome', 'Chave', 'Id do envio'];
var FAMILIAS = { noiva: 'Família da noiva', noivo: 'Família do noivo' };
var MAX_PESSOAS = 10;
var MAX_ENVIOS_POR_MINUTO = 40;

/* ---------- entrada ---------- */
function doGet(e) {
  var acao = (e && e.parameter && e.parameter.acao) || 'lista';
  if (acao === 'lista') return resposta({ ok: true, convidados: listarConvidados() });
  return resposta({ ok: false, erro: 'Ação desconhecida.' });
}

function doPost(e) {
  var corpo;
  try { corpo = JSON.parse(e.postData.contents); }
  catch (err) { return resposta({ ok: false, erro: 'Pedido inválido.' }); }

  var trava = LockService.getScriptLock();
  try { trava.waitLock(20000); }
  catch (err) { return resposta({ ok: false, erro: 'Servidor ocupado. Tente novamente em instantes.' }); }
  try {
    if (limiteExcedido()) return resposta({ ok: false, erro: 'Muitos envios ao mesmo tempo. Tente novamente em um minuto.' });
    if (corpo.acao === 'confirmar') return resposta(confirmar(corpo));
    return resposta({ ok: false, erro: 'Ação desconhecida.' });
  } catch (err) {
    console.error(err);
    return resposta({ ok: false, erro: 'Erro interno. Tente novamente.' });
  } finally {
    trava.releaseLock();
  }
}

function resposta(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(ContentService.MimeType.JSON);
}

/* ---------- utilidades ---------- */
function aba(nome, cabecalho) {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  var s = ss.getSheetByName(nome);
  if (!s) {
    s = ss.insertSheet(nome);
    s.appendRow(cabecalho);
    s.getRange(1, 1, 1, cabecalho.length).setFontWeight('bold');
    s.setFrozenRows(1);
    s.getRange('A:A').setNumberFormat('dd/MM/yyyy HH:mm:ss');
  }
  return s;
}

/** Evita que um texto digitado vire fórmula na planilha. */
function seguro(texto) {
  texto = String(texto == null ? '' : texto).replace(/[\u0000-\u001f\u007f]/g, ' ').replace(/\s+/g, ' ').trim();
  return /^[=+\-@]/.test(texto) ? "'" + texto : texto;
}

function normalizar(texto) {
  return String(texto).normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/\s+/g, ' ').trim();
}

function idValido(id) { return typeof id === 'string' && /^[A-Za-z0-9_-]{8,64}$/.test(id); }

function limiteExcedido() {
  var cache = CacheService.getScriptCache();
  var n = Number(cache.get('envios') || 0) + 1;
  cache.put('envios', String(n), 60);
  return n > MAX_ENVIOS_POR_MINUTO;
}

/* ---------- confirmação de presença ---------- */
function confirmar(corpo) {
  if (!FAMILIAS[corpo.familia]) return { ok: false, erro: 'Selecione a família.' };
  if (!idValido(corpo.id)) return { ok: false, erro: 'Envio inválido. Recarregue a página.' };
  var nomes = corpo.nomes;
  if (!Array.isArray(nomes) || nomes.length < 1 || nomes.length > MAX_PESSOAS) return { ok: false, erro: 'Informe de 1 a ' + MAX_PESSOAS + ' pessoas.' };
  var limpos = [];
  for (var i = 0; i < nomes.length; i++) {
    var n = seguro(nomes[i]);
    if (n.length < 2 || n.length > 80) return { ok: false, erro: 'Confira o nome da pessoa ' + (i + 1) + '.' };
    limpos.push(n);
  }

  var s = aba(ABA_CONFIRMACOES, CAB_CONFIRMACOES);
  var ultima = s.getLastRow();
  var existentes = ultima > 1 ? s.getRange(2, 4, ultima - 1, 2).getValues() : [];
  var chaves = {}, ids = {};
  existentes.forEach(function (l) { chaves[l[0]] = true; ids[l[1]] = true; });

  // mesmo envio repetido (duplo clique, reenvio após falha de rede): nada é gravado de novo
  if (ids[corpo.id]) return { ok: true, duplicado: true, gravados: 0 };

  var agora = new Date(), linhas = [], jaExistiam = 0;
  limpos.forEach(function (nome) {
    var chave = corpo.familia + '|' + normalizar(nome);
    if (chaves[chave]) { jaExistiam++; return; }
    chaves[chave] = true;
    linhas.push([agora, FAMILIAS[corpo.familia], nome, chave, corpo.id]);
  });
  if (linhas.length) {
    s.getRange(ultima + 1, 1, linhas.length, 5).setValues(linhas);
    SpreadsheetApp.flush();
  } else {
    // todos já estavam na lista: guarda o id para que um novo clique não reprocesse
    s.getRange(ultima + 1, 1, 1, 5).setValues([[agora, FAMILIAS[corpo.familia], '(já confirmados)', '-', corpo.id]]);
  }
  return { ok: true, gravados: linhas.length, jaExistiam: jaExistiam };
}

/** Lista pública: só família, nome e horário. Mais recentes primeiro. */
function listarConvidados() {
  var s = aba(ABA_CONFIRMACOES, CAB_CONFIRMACOES);
  var ultima = s.getLastRow();
  if (ultima < 2) return [];
  var dados = s.getRange(2, 1, ultima - 1, 5).getValues();
  var lista = [];
  dados.forEach(function (l, i) {
    if (l[3] === '-') return;
    lista.push({ familia: l[3].split('|')[0], nome: l[2], quando: l[0] instanceof Date ? l[0].toISOString() : String(l[0]), ordem: i });
  });
  lista.sort(function (a, b) {
    if (a.quando !== b.quando) return a.quando < b.quando ? 1 : -1;
    return a.ordem - b.ordem; // mesmo envio: mantém a ordem em que foram digitados
  });
  return lista.map(function (x) { return { familia: x.familia, nome: x.nome, quando: x.quando }; });
}
