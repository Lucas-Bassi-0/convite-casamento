/* Lista de convidados (cerimonialista): mostra todos os convidados por família,
   quem já confirmou (lido do Google Sheets) e o telefone com copiar / WhatsApp. */
(function () {
  "use strict";
  var cfg = window.CASAMENTO || {};
  var $ = function (id) { return document.getElementById(id); };
  var campo = $("busca"), limpar = $("limpar"), status = $("status"), semRes = $("sem-resultado"), resumo = $("resumo");
  var colunas = { noiva: { ul: $("lista-noiva"), n: $("n-noiva") }, noivo: { ul: $("lista-noivo"), n: $("n-noivo") } };
  var fora = { box: $("fora"), ul: $("lista-fora"), n: $("n-fora") };
  var filtro = "todos", sheet = {}, foraLista = [], temDados = false, ultimaAtualizacao = null, temporizador = null, assinatura = "";
  var INTERVALO = cfg.intervaloLista || 15000;
  var GRUPOS = window.CONVIDADOS || [];

  function norm(t) { return String(t).normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().replace(/\s+/g, " ").trim(); }
  function fone(p) { var d = p.t; if (p.f) return p.f; return "(" + d.slice(0, 2) + ") " + d.slice(2, d.length - 4) + "-" + d.slice(-4); }
  function zap(p) { return p.f || p.t.length > 11 ? p.t : "55" + p.t; }
  function quando(iso) {
    var d = new Date(iso); if (isNaN(d)) return "";
    var s = d.toLocaleString("pt-BR", { timeZone: "America/Sao_Paulo", day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit" });
    return s.replace(", ", " às ").replace(/(\d{2}\/\d{2}) (\d)/, "$1 às $2");
  }

  // todos os nomes da lista, para descobrir quem na planilha está fora dela
  var conhecidos = {};
  GRUPOS.forEach(function (g) { g.p.forEach(function (p) { conhecidos[norm(p.n)] = true; }); });

  function el(tag, cls, txt) { var e = document.createElement(tag); if (cls) e.className = cls; if (txt != null) e.textContent = txt; return e; }

  function copiar(texto, botao) {
    var ok = function () {
      var rot = botao.querySelector(".t"), antes = rot.textContent;
      botao.classList.add("feito"); rot.textContent = "Copiado";
      setTimeout(function () { botao.classList.remove("feito"); rot.textContent = antes; }, 1600);
    };
    if (navigator.clipboard && navigator.clipboard.writeText) { navigator.clipboard.writeText(texto).then(ok, legado); } else legado();
    function legado() {
      var t = document.createElement("textarea"); t.value = texto; t.setAttribute("readonly", ""); t.style.cssText = "position:fixed;top:0;left:0;opacity:0";
      document.body.appendChild(t); t.select(); try { document.execCommand("copy"); ok(); } catch (e) {} document.body.removeChild(t);
    }
  }

  var ICONE_COPIAR = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 3h9a2 2 0 0 1 2 2v11h-2V5H8V3Zm-3 4h9a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V9a2 2 0 0 1 2-2Zm0 2v10h9V9H5Z"/></svg>';
  var ICONE_ZAP = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2.5a9.4 9.4 0 0 0-8 14.3L2.6 21.5l4.8-1.3A9.4 9.4 0 1 0 12 2.5Zm0 1.9a7.5 7.5 0 1 1-3.9 13.9l-.4-.2-2.8.8.8-2.7-.3-.4A7.5 7.5 0 0 1 12 4.4Zm-2.600 3.600c-.2 0-.5.1-.7.4-.3.300-.9.900-.9 2.200s.9 2.500 1 2.700c.1.200 1.800 2.900 4.500 4 2.200.9 2.700.7 3.200.7.500-.1 1.600-.7 1.800-1.300.2-.6.2-1.200.2-1.300-.1-.1-.2-.2-.5-.3l-1.700-.8c-.2-.1-.4-.1-.6.100l-.8 1c-.1.200-.3.200-.5.100-.3-.1-1.100-.4-2.100-1.300-.8-.7-1.300-1.500-1.400-1.800-.2-.3 0-.4.100-.5l.4-.5c.1-.1.2-.3.300-.4.100-.2 0-.3 0-.4l-.8-1.900c-.2-.5-.4-.4-.6-.4h-.5Z"/></svg>';

  function linhaPessoa(p, termos) {
    var conf = sheet[norm(p.n)];
    var li = el("li", "p-linha " + (conf ? "sim" : "nao"));
    var topo = el("div", "p-topo");
    var est = el("span", "estado", conf ? "Confirmou" : "Pendente");
    est.insertBefore(el("i", "bola"), est.firstChild);
    var nome = el("span", "nome"); destacar(nome, p.n, termos);
    topo.appendChild(nome); topo.appendChild(est);
    li.appendChild(topo);
    var sub = el("div", "p-sub");
    if (conf) sub.appendChild(el("span", "quando", "Confirmou em " + quando(conf)));
    if (p.c) sub.appendChild(el("span", "cat " + p.c, p.c === "np" ? "Não pagante" : "Meio pagante"));
    if (!p.t) sub.appendChild(el("span", "idade", "sem telefone"));
    if (sub.childNodes.length) li.appendChild(sub);
    if (p.t) {
      var cx = el("div", "p-fone");
      cx.appendChild(el("span", "numero", fone(p)));
      var bc = el("button", "acao"); bc.type = "button"; bc.setAttribute("aria-label", "Copiar telefone de " + p.n);
      bc.innerHTML = ICONE_COPIAR + '<span class="t">Copiar</span>';
      bc.addEventListener("click", function () { copiar(fone(p), bc); });
      var bw = el("a", "acao zap"); bw.href = "https://wa.me/" + zap(p); bw.target = "_blank"; bw.rel = "noopener"; bw.setAttribute("aria-label", "Chamar " + p.n + " no WhatsApp");
      bw.innerHTML = ICONE_ZAP + '<span class="t">WhatsApp</span>';
      cx.appendChild(bc); cx.appendChild(bw);
      li.appendChild(cx);
    }
    return li;
  }

  // texto com os trechos pesquisados em destaque, montado sem innerHTML
  function destacar(e, texto, termos) {
    var sem = texto.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();
    if (!termos.length || sem.length !== texto.length) { e.textContent = texto; return; }
    var marcas = [];
    termos.forEach(function (t) { var i = sem.indexOf(t); while (i !== -1) { marcas.push([i, i + t.length]); i = sem.indexOf(t, i + t.length); } });
    marcas.sort(function (a, b) { return a[0] - b[0]; });
    var f = [];
    marcas.forEach(function (m) { var u = f[f.length - 1]; if (u && m[0] <= u[1]) u[1] = Math.max(u[1], m[1]); else f.push(m.slice()); });
    var pos = 0; e.textContent = "";
    f.forEach(function (m) {
      if (m[0] > pos) e.appendChild(document.createTextNode(texto.slice(pos, m[0])));
      var mk = el("mark", null, texto.slice(m[0], m[1])); e.appendChild(mk); pos = m[1];
    });
    if (pos < texto.length) e.appendChild(document.createTextNode(texto.slice(pos)));
  }

  function bate(p, termos, digitos) {
    if (digitos.length >= 3 && p.t && p.t.indexOf(digitos) !== -1) return true;
    if (!termos.length) return !digitos.length;
    var n = norm(p.n);
    return termos.every(function (t) { return n.indexOf(t) !== -1; });
  }

  function desenhar() {
    var texto = campo.value.trim(), digitos = texto.replace(/\D/g, ""), soNumero = digitos.length && !/[a-zA-ZÀ-ÿ]/.test(texto);
    var termos = soNumero ? [] : norm(texto).split(" ").filter(Boolean);
    var totalPessoas = 0, totalConf = 0, visiveis = 0;
    ["noiva", "noivo"].forEach(function (lado) {
      var col = colunas[lado], grupos = GRUPOS.filter(function (g) { return g.l === lado; });
      var pessoas = 0, conf = 0;
      col.ul.textContent = "";
      grupos.forEach(function (g) {
        g.p.forEach(function (p) { pessoas++; if (sheet[norm(p.n)]) conf++; });
        var vis = g.p.filter(function (p) {
          if (filtro === "sim" && !sheet[norm(p.n)]) return false;
          if (filtro === "nao" && sheet[norm(p.n)]) return false;
          return (texto === "") || bate(p, termos, soNumero ? digitos : "");
        });
        if (!vis.length) return;
        var li = el("li", "grupo-l"), ul = el("ul", "pessoas-l");
        vis.forEach(function (p) { ul.appendChild(linhaPessoa(p, termos)); visiveis++; });
        li.appendChild(ul); col.ul.appendChild(li);
      });
      if (!col.ul.children.length) {
        col.ul.appendChild(el("li", "vazio", !grupos.length ? "A lista desta família ainda não foi adicionada." : (texto || filtro !== "todos" ? "Ninguém aqui com esse filtro." : "")));
      }
      col.n.textContent = grupos.length ? conf + " de " + pessoas : "0";
      totalPessoas += pessoas; totalConf += conf;
    });
    resumo.textContent = temDados ? totalConf + " de " + totalPessoas + " convidados já confirmaram" : totalPessoas + " convidados na lista";
    semRes.hidden = visiveis > 0 || !GRUPOS.length;
    limpar.hidden = !campo.value;
    // confirmações que não correspondem a ninguém da lista
    fora.ul.textContent = "";
    var visFora = foraLista.filter(function (x) { return !texto || norm(x.nome).indexOf(norm(texto)) !== -1; });
    visFora.forEach(function (x) {
      var li = el("li", "p-linha sim"), t = el("div", "p-topo");
      t.appendChild(el("span", "nome", x.nome)); t.appendChild(el("span", "estado", (x.familia === "noivo" ? "Família do noivo" : "Família da noiva")));
      li.appendChild(t); li.appendChild(el("div", "p-sub")).appendChild(el("span", "quando", "Confirmou em " + quando(x.quando)));
      fora.ul.appendChild(li);
    });
    fora.n.textContent = foraLista.length;
    fora.box.hidden = !foraLista.length || (texto && !visFora.length);
  }

  function atualizarStatus(erro) {
    status.classList.toggle("erro", !!erro);
    if (erro) { status.textContent = erro; return; }
    var h = ultimaAtualizacao.toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" });
    status.textContent = "Atualizada às " + h + " e se atualiza sozinha.";
  }

  function carregar() {
    clearTimeout(temporizador);
    if (!cfg.appsScript) { status.textContent = "As confirmações ainda não foram ativadas."; status.classList.add("erro"); desenhar(); return; }
    var ctrl = typeof AbortController !== "undefined" ? new AbortController() : null;
    var corte = setTimeout(function () { if (ctrl) ctrl.abort(); }, 15000);
    var url = cfg.appsScript + (cfg.appsScript.indexOf("?") === -1 ? "?" : "&") + "acao=lista&t=" + Date.now();
    fetch(url, { signal: ctrl ? ctrl.signal : undefined })
      .then(function (r) { if (!r.ok) throw new Error(); return r.json(); })
      .then(function (j) {
        clearTimeout(corte);
        if (!j.ok || !Array.isArray(j.convidados)) throw new Error();
        var mapa = {}, extras = [];
        j.convidados.forEach(function (x) {
          var k = norm(x.nome);
          if (!mapa[k] || new Date(x.quando) < new Date(mapa[k])) mapa[k] = x.quando;
          if (!conhecidos[k]) extras.push({ familia: x.familia, nome: String(x.nome), quando: x.quando });
        });
        var ass = JSON.stringify([mapa, extras]);
        sheet = mapa; foraLista = extras; temDados = true; ultimaAtualizacao = new Date();
        if (ass !== assinatura || !assinatura) { assinatura = ass; desenhar(); }
        atualizarStatus();
      })
      .catch(function () {
        clearTimeout(corte);
        atualizarStatus(ultimaAtualizacao ? "Sem conexão agora. Mostrando a última atualização; tentando de novo…" : "Não foi possível carregar as confirmações. Tentando de novo…");
      })
      .then(function () { if (!document.hidden) temporizador = setTimeout(carregar, INTERVALO); });
  }

  Array.prototype.forEach.call(document.querySelectorAll(".filtros button"), function (b) {
    b.addEventListener("click", function () {
      filtro = b.getAttribute("data-f");
      Array.prototype.forEach.call(document.querySelectorAll(".filtros button"), function (o) { o.setAttribute("aria-pressed", o === b ? "true" : "false"); });
      desenhar();
    });
  });
  campo.addEventListener("input", desenhar);
  limpar.addEventListener("click", function () { campo.value = ""; desenhar(); campo.focus(); });
  document.addEventListener("visibilitychange", function () { if (!document.hidden) carregar(); else clearTimeout(temporizador); });
  window.addEventListener("online", carregar);
  desenhar(); carregar();
})();
