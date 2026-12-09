/* Lista de presença: lê o Google Sheets (via Apps Script), pesquisa por nome e atualiza sozinha. */
(function () {
  "use strict";
  var cfg = window.CASAMENTO || {};
  var $ = function (id) { return document.getElementById(id); };
  var campo = $("busca"), limpar = $("limpar"), status = $("status"), semRes = $("sem-resultado");
  var colunas = { noiva: { ul: $("lista-noiva"), n: $("n-noiva"), box: $("col-noiva") }, noivo: { ul: $("lista-noivo"), n: $("n-noivo"), box: $("col-noivo") } };
  var dados = [], conhecidos = {}, primeira = true, ultimaAtualizacao = null, temporizador = null;
  var INTERVALO = cfg.intervaloLista || 15000;

  function norm(t) { return String(t).normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().replace(/\s+/g, " ").trim(); }
  function quando(iso) {
    var d = new Date(iso); if (isNaN(d)) return "";
    return "confirmado em " + d.toLocaleString("pt-BR", { timeZone: "America/Sao_Paulo", day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit" }).replace(", ", " às ").replace(/(\d{2}\/\d{2}) (\d)/, "$1 às $2");
  }

  // texto com os trechos pesquisados em destaque, montado sem innerHTML
  function destacar(el, texto, termos) {
    if (!termos.length) { el.textContent = texto; return; }
    var base = norm(texto), marcas = [];
    // a normalização remove acentos sem mudar o tamanho do texto, então os índices coincidem
    var semAcento = texto.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();
    if (semAcento.length !== texto.length) { el.textContent = texto; return; }
    termos.forEach(function (t) { var i = semAcento.indexOf(t); while (i !== -1) { marcas.push([i, i + t.length]); i = semAcento.indexOf(t, i + t.length); } });
    marcas.sort(function (a, b) { return a[0] - b[0]; });
    var fundidas = [];
    marcas.forEach(function (m) { var u = fundidas[fundidas.length - 1]; if (u && m[0] <= u[1]) u[1] = Math.max(u[1], m[1]); else fundidas.push(m.slice()); });
    var pos = 0; el.textContent = "";
    fundidas.forEach(function (m) {
      if (m[0] > pos) el.appendChild(document.createTextNode(texto.slice(pos, m[0])));
      var mk = document.createElement("mark"); mk.textContent = texto.slice(m[0], m[1]); el.appendChild(mk); pos = m[1];
    });
    if (pos < texto.length) el.appendChild(document.createTextNode(texto.slice(pos)));
  }

  function desenhar() {
    var termos = norm(campo.value).split(" ").filter(Boolean), total = 0;
    ["noiva", "noivo"].forEach(function (f) {
      var col = colunas[f], itens = dados.filter(function (x) { return x.familia === f; });
      var vis = itens.filter(function (x) { var n = norm(x.nome); return termos.every(function (t) { return n.indexOf(t) !== -1; }); });
      total += vis.length;
      col.ul.textContent = "";
      vis.forEach(function (x) {
        var li = document.createElement("li"), nome = document.createElement("span"), q = document.createElement("span");
        nome.className = "nome"; destacar(nome, x.nome, termos);
        q.className = "quando"; q.textContent = quando(x.quando);
        li.appendChild(nome); li.appendChild(q);
        if (!primeira && x._novo) li.className = "novo";
        col.ul.appendChild(li);
      });
      if (!vis.length) {
        var v = document.createElement("li"); v.className = "vazio";
        v.textContent = termos.length ? "Nenhum nome encontrado aqui." : "Ninguém confirmou ainda.";
        col.ul.appendChild(v);
      }
      col.n.textContent = termos.length ? vis.length + " de " + itens.length : itens.length;
    });
    semRes.hidden = !(termos.length && total === 0 && dados.length >= 0 && ultimaAtualizacao);
    limpar.hidden = !campo.value;
  }

  function atualizarStatus(erro) {
    status.classList.toggle("erro", !!erro);
    if (erro) { status.textContent = erro; return; }
    var h = ultimaAtualizacao.toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" });
    status.textContent = dados.length + (dados.length === 1 ? " pessoa confirmada" : " pessoas confirmadas") + ". Atualizada às " + h + ", e se atualiza sozinha.";
  }

  function carregar() {
    clearTimeout(temporizador);
    if (!cfg.appsScript) { status.textContent = "A lista ainda não foi ativada. Fale com os noivos."; status.classList.add("erro"); return; }
    var ctrl = typeof AbortController !== "undefined" ? new AbortController() : null;
    var corte = setTimeout(function () { if (ctrl) ctrl.abort(); }, 15000);
    var url = cfg.appsScript + (cfg.appsScript.indexOf("?") === -1 ? "?" : "&") + "acao=lista&t=" + Date.now();
    fetch(url, { signal: ctrl ? ctrl.signal : undefined })
      .then(function (r) { if (!r.ok) throw new Error(); return r.json(); })
      .then(function (j) {
        clearTimeout(corte);
        if (!j.ok || !Array.isArray(j.convidados)) throw new Error();
        // a planilha já entrega do mais recente para o mais antigo; reforçamos aqui
        var itens = j.convidados.map(function (x, i) { return { familia: x.familia === "noivo" ? "noivo" : "noiva", nome: String(x.nome), quando: x.quando, _i: i }; });
        itens.sort(function (a, b) { var ta = new Date(a.quando).getTime(), tb = new Date(b.quando).getTime(); return tb - ta || a._i - b._i; });
        itens.forEach(function (x) {
          var chave = x.familia + "|" + norm(x.nome) + "|" + x.quando;
          x._novo = !primeira && !conhecidos[chave]; conhecidos[chave] = true;
        });
        dados = itens; ultimaAtualizacao = new Date();
        desenhar(); atualizarStatus(); primeira = false;
        itens.forEach(function (x) { x._novo = false; });
      })
      .catch(function () {
        clearTimeout(corte);
        atualizarStatus(ultimaAtualizacao ? "Sem conexão agora. Mostrando a última lista; tentando de novo…" : "Não foi possível carregar a lista. Tentando de novo…");
      })
      .then(function () { if (!document.hidden) temporizador = setTimeout(carregar, INTERVALO); });
  }

  campo.addEventListener("input", desenhar);
  limpar.addEventListener("click", function () { campo.value = ""; desenhar(); campo.focus(); });
  document.addEventListener("visibilitychange", function () { if (!document.hidden) carregar(); else clearTimeout(temporizador); });
  window.addEventListener("online", carregar);
  desenhar(); carregar();
})();
