/* Folha de confirmação: o convidado digita nome ou telefone, escolhe seu nome na lista,
   marca quem do grupo vai, e só então o envio é feito ao Google Sheets. */
(function () {
  "use strict";
  var form = document.getElementById("rsvp");
  if (!form) return;
  var cfg = window.CASAMENTO || {};
  var familia = document.getElementById("familia");
  var nome = document.getElementById("nome");
  var sugestoes = document.getElementById("sugestoes");
  var pagina = form.closest(".p4");
  var semNome = document.getElementById("sem-nome");
  var grupoBox = document.getElementById("grupo");
  var pessoasBox = document.getElementById("pessoas");
  var erro = document.getElementById("erro");
  var botao = document.getElementById("confirmar");
  var rotulo = botao.querySelector(".rot");
  var selo = document.getElementById("selo");
  var outros = document.getElementById("outros");
  var reduz = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var enviando = false, concluido = false;
  var sessao = Math.random().toString(36).slice(2, 8);

  // ---------- lista de convidados ----------
  function norm(t) { return String(t).normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().replace(/\s+/g, " ").trim(); }
  var todos = [];
  (window.CONVIDADOS || []).forEach(function (g) {
    g.p.forEach(function (p) { todos.push({ g: g, p: p, nn: norm(p.n), tel: p.t || "" }); });
  });

  function buscar(q) {
    var texto = q.trim(), digitos = texto.replace(/\D/g, "");
    var achados;
    if (digitos.length >= 4 && !/[a-zA-ZÀ-ÿ]/.test(texto)) {
      if (digitos.indexOf("55") === 0 && digitos.length > 4) digitos = digitos.slice(2);
      achados = todos.filter(function (x) { return x.tel && x.tel.indexOf(digitos) !== -1; });
    } else {
      var termos = norm(texto).split(" ").filter(Boolean);
      if (!termos.length || norm(texto).length < 2) return [];
      achados = todos.filter(function (x) { return termos.every(function (t) { return x.nn.indexOf(t) !== -1; }); });
      achados.sort(function (a, b) {
        var pa = a.nn.indexOf(termos[0]) === 0 ? 0 : 1, pb = b.nn.indexOf(termos[0]) === 0 ? 0 : 1;
        return pa - pb;
      });
    }
    return achados.slice(0, 8);
  }

  // ---------- sugestões (dropdown) ----------
  var itens = [], ativo = -1, escolhido = null, confirmados = {}, ultimaBusca = 0;

  function fecharSugestoes() {
    sugestoes.hidden = true; sugestoes.textContent = ""; ativo = -1; itens = [];
    nome.setAttribute("aria-expanded", "false"); nome.removeAttribute("aria-activedescendant");
  }

  function destacar(el, texto, termos) {
    var sem = texto.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();
    if (sem.length !== texto.length || !termos.length) { el.textContent = texto; return; }
    var marcas = [];
    termos.forEach(function (t) { var i = sem.indexOf(t); while (i !== -1) { marcas.push([i, i + t.length]); i = sem.indexOf(t, i + t.length); } });
    marcas.sort(function (a, b) { return a[0] - b[0]; });
    var f = [];
    marcas.forEach(function (m) { var u = f[f.length - 1]; if (u && m[0] <= u[1]) u[1] = Math.max(u[1], m[1]); else f.push(m.slice()); });
    var pos = 0; el.textContent = "";
    f.forEach(function (m) {
      if (m[0] > pos) el.appendChild(document.createTextNode(texto.slice(pos, m[0])));
      var mk = document.createElement("mark"); mk.textContent = texto.slice(m[0], m[1]); el.appendChild(mk); pos = m[1];
    });
    if (pos < texto.length) el.appendChild(document.createTextNode(texto.slice(pos)));
  }

  function mostrarSugestoes() {
    var q = nome.value, achados = buscar(q);
    semNome.hidden = true;
    sugestoes.textContent = ""; itens = achados; ativo = -1;
    var texto = q.trim();
    if (norm(texto).length < 2 && texto.replace(/\D/g, "").length < 4) { fecharSugestoes(); return; }
    var termos = /[a-zA-ZÀ-ÿ]/.test(texto) ? norm(texto).split(" ").filter(Boolean) : [];
    semNome.hidden = achados.length > 0;
    if (!achados.length) { fecharSugestoes(); semNome.hidden = false; return; }
    achados.forEach(function (x, i) {
      var li = document.createElement("li"); li.setAttribute("role", "option"); li.id = "sug-" + i; li.setAttribute("aria-selected", "false");
      destacar(li, x.p.n, termos);
      li.addEventListener("mousedown", function (e) { e.preventDefault(); });
      li.addEventListener("click", function () { selecionar(x); });
      sugestoes.appendChild(li);
    });
    sugestoes.hidden = false;
    nome.setAttribute("aria-expanded", "true");
  }

  function mover(d) {
    if (!itens.length) return;
    ativo = (ativo + d + itens.length) % itens.length;
    Array.prototype.forEach.call(sugestoes.children, function (li, i) { li.setAttribute("aria-selected", i === ativo ? "true" : "false"); });
    var li = sugestoes.children[ativo];
    nome.setAttribute("aria-activedescendant", li.id);
    if (li.scrollIntoView) li.scrollIntoView({ block: "nearest" });
  }

  // ---------- grupo ----------
  function carregarConfirmados() {
    if (!cfg.appsScript || Date.now() - ultimaBusca < 8000) return Promise.resolve();
    ultimaBusca = Date.now();
    var url = cfg.appsScript + (cfg.appsScript.indexOf("?") === -1 ? "?" : "&") + "acao=lista&t=" + Date.now();
    return fetch(url).then(function (r) { return r.ok ? r.json() : null; }).then(function (j) {
      if (j && j.ok && Array.isArray(j.convidados)) {
        confirmados = {};
        j.convidados.forEach(function (c) { confirmados[norm(c.nome)] = true; });
      }
    }).catch(function () {});
  }

  function desenharGrupo() {
    pessoasBox.textContent = "";
    var antigos = grupoBox.querySelector(".aviso-grupo"); if (antigos) antigos.remove();
    var livres = 0;
    escolhido.g.p.forEach(function (p, i) {
      var ja = !!confirmados[norm(p.n)];
      var lb = document.createElement("label"); lb.className = "pessoa" + (ja ? " ja-confirmou" : "");
      var cb = document.createElement("input"); cb.type = "checkbox"; cb.value = String(i);
      var cx = document.createElement("span"); cx.className = "cx"; cx.setAttribute("aria-hidden", "true");
      var pn = document.createElement("span"); pn.className = "pn"; pn.textContent = p.n;
      lb.appendChild(cb); lb.appendChild(cx); lb.appendChild(pn);
      if (ja) { cb.checked = true; cb.disabled = true; var j = document.createElement("span"); j.className = "ja"; j.textContent = "já confirmado"; lb.appendChild(j); }
      else {
        livres++;
        if (p === escolhido.p) cb.checked = true;
        if (p.i) { var id = document.createElement("span"); id.className = "idade"; id.textContent = p.i; lb.appendChild(id); }
      }
      cb.addEventListener("change", limparErro);
      pessoasBox.appendChild(lb);
    });
    grupoBox.hidden = false; pagina.classList.add("com-grupo");
    var nota = grupoBox.querySelector(".nota-grupo");
    nota.hidden = livres === 0;
    if (livres === 0) {
      var av = document.createElement("p"); av.className = "aviso-grupo"; av.textContent = "Todos deste grupo já confirmaram presença. Obrigado!";
      grupoBox.appendChild(av);
    }
    botao.disabled = livres === 0;
  }

  function selecionar(x) {
    escolhido = x;
    nome.value = x.p.n;
    familia.value = x.g.l;
    fecharSugestoes(); limparErro();
    desenharGrupo();
    carregarConfirmados().then(function () { if (escolhido === x && !concluido) desenharGrupoPreservando(); });
  }

  // redesenha mantendo o que a pessoa já marcou ou desmarcou
  function desenharGrupoPreservando() {
    var marcado = {};
    Array.prototype.forEach.call(pessoasBox.querySelectorAll("input"), function (c) { marcado[c.value] = c.checked; });
    desenharGrupo();
    Array.prototype.forEach.call(pessoasBox.querySelectorAll("input:not(:disabled)"), function (c) { if (c.value in marcado) c.checked = marcado[c.value]; });
  }

  function esquecerEscolha() {
    escolhido = null; pagina.classList.remove("com-grupo"); grupoBox.hidden = true; pessoasBox.textContent = ""; botao.disabled = false;
    var av = grupoBox.querySelector(".aviso-grupo"); if (av) av.remove();
  }

  // ---------- validação e envio ----------
  function mostrarErro(msg, campo) {
    erro.textContent = msg;
    erro.classList.add("visivel");
    if (campo) campo.focus();
  }
  function limparErro() { erro.textContent = ""; erro.classList.remove("visivel"); }

  function validar() {
    if (!escolhido) {
      var exato = todos.filter(function (x) { return x.nn === norm(nome.value); });
      if (exato.length === 1) { selecionar(exato[0]); mostrarErro("Marque quem vai e toque em Confirmar."); return null; }
      if (norm(nome.value).length < 2) { mostrarErro("Digite seu nome ou telefone e escolha na lista.", nome); return null; }
      if (!buscar(nome.value).length) { mostrarErro("Não encontramos esse nome na lista de convidados. Fale com os noivos.", nome); return null; }
      mostrarErro("Escolha seu nome na lista que aparece enquanto você digita.", nome); mostrarSugestoes(); return null;
    }
    var nomes = [];
    Array.prototype.forEach.call(pessoasBox.querySelectorAll("input:checked:not(:disabled)"), function (c) { nomes.push(escolhido.g.p[Number(c.value)].n); });
    if (!nomes.length) { mostrarErro("Marque pelo menos uma pessoa para confirmar."); return null; }
    return { familia: escolhido.g.l, nomes: nomes };
  }

  // O mesmo conteúdo gera sempre o mesmo código de envio: reenviar após uma falha nunca duplica.
  function codigo(d) {
    var s = d.familia + "|" + d.nomes.map(function (x) { return x.toLowerCase(); }).join("|"), h = 2166136261;
    for (var i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); }
    return "e" + sessao + (h >>> 0).toString(16);
  }

  function enviar(d) {
    var ctrl = typeof AbortController !== "undefined" ? new AbortController() : null;
    var t = setTimeout(function () { if (ctrl) ctrl.abort(); }, 20000);
    // sem cabeçalho Content-Type: o Google Apps Script aceita assim, sem bloqueio entre sites
    return fetch(cfg.appsScript, { method: "POST", body: JSON.stringify({ acao: "confirmar", familia: d.familia, nomes: d.nomes, id: codigo(d) }), signal: ctrl ? ctrl.signal : undefined })
      .then(function (r) { if (!r.ok) throw new Error("http"); return r.json(); })
      .then(function (j) { clearTimeout(t); if (!j.ok) throw new Error(j.erro || "Não foi possível salvar."); return j; })
      .catch(function (e) {
        clearTimeout(t);
        if (e && e.name === "AbortError") throw new Error("A conexão demorou demais. Tente novamente.");
        if (e && e.message && e.message !== "http" && e.message !== "Failed to fetch" && !/NetworkError|Load failed/.test(e.message)) throw e;
        throw new Error("Não foi possível conectar. Verifique a internet e tente novamente.");
      });
  }

  function campos() { return form.querySelectorAll("input,select"); }

  function emEspera(sim) {
    enviando = sim;
    botao.classList.toggle("enviando", sim);
    botao.setAttribute("aria-busy", sim ? "true" : "false");
    rotulo.textContent = sim ? "Confirmando…" : "Confirmar";
    Array.prototype.forEach.call(campos(), function (el) { el.disabled = sim || (!sim && el.closest(".ja-confirmou") ? true : false); });
  }

  function sucesso(d) {
    concluido = true;
    d.nomes.forEach(function (n) { confirmados[norm(n)] = true; });
    emEspera(false);
    botao.classList.add("confirmado");
    botao.disabled = true;
    rotulo.textContent = "Presença confirmada";
    Array.prototype.forEach.call(campos(), function (el) { el.disabled = true; });
    selo.classList.remove("ativo"); void selo.offsetWidth; selo.classList.add("ativo");
    outros.hidden = false;
    // deixa o efeito ser visto e só então vira a página
    setTimeout(function () {
      selo.classList.remove("ativo");
      if (window.Livro) window.Livro.proxima();
    }, reduz ? 900 : 2300);
  }

  function reiniciar() {
    concluido = false;
    botao.classList.remove("confirmado"); botao.disabled = false; rotulo.textContent = "Confirmar";
    Array.prototype.forEach.call(campos(), function (el) { el.disabled = false; });
    familia.value = ""; nome.value = ""; outros.hidden = true; limparErro();
    esquecerEscolha(); fecharSugestoes(); semNome.hidden = true;
    sessao = Math.random().toString(36).slice(2, 8);
  }

  form.addEventListener("submit", function (e) {
    e.preventDefault();
    if (enviando || concluido) return;
    limparErro(); botao.classList.remove("falhou");
    var d = validar(); if (!d) return;
    if (!cfg.appsScript) { mostrarErro("A confirmação ainda não foi ativada. Fale com os noivos."); return; }
    emEspera(true);
    var inicio = Date.now();
    enviar(d).then(function () {
      var resto = Math.max(0, 900 - (Date.now() - inicio)); // o botão tem tempo de “respirar”
      setTimeout(function () { sucesso(d); }, reduz ? 0 : resto);
    }).catch(function (err) {
      emEspera(false);
      botao.classList.remove("falhou"); void botao.offsetWidth; botao.classList.add("falhou");
      mostrarErro(err.message + " Seus dados continuam aqui.");
    });
  });

  nome.addEventListener("input", function () {
    limparErro();
    if (escolhido && norm(nome.value) !== escolhido.nn) esquecerEscolha();
    mostrarSugestoes();
  });
  nome.addEventListener("focus", function () { if (!escolhido && nome.value.trim().length >= 2) mostrarSugestoes(); });
  nome.addEventListener("blur", function () { setTimeout(fecharSugestoes, 120); });
  nome.addEventListener("keydown", function (e) {
    if (e.key === "ArrowDown") { e.preventDefault(); if (sugestoes.hidden) mostrarSugestoes(); mover(1); }
    else if (e.key === "ArrowUp") { e.preventDefault(); mover(-1); }
    else if (e.key === "Escape") { fecharSugestoes(); }
    else if (e.key === "Enter" && !sugestoes.hidden && itens.length) {
      e.preventDefault(); selecionar(itens[ativo >= 0 ? ativo : 0]);
    }
  });
  familia.addEventListener("change", limparErro);
  outros.addEventListener("click", reiniciar);
})();
