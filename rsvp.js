/* Página de confirmação de presença: valida, envia ao Google Sheets e só então passa a página. */
(function () {
  "use strict";
  var form = document.getElementById("rsvp");
  if (!form) return;
  var cfg = window.CASAMENTO || {};
  var familia = document.getElementById("familia");
  var nome = document.getElementById("nome");
  var erro = document.getElementById("erro");
  var botao = document.getElementById("confirmar");
  var rotulo = botao.querySelector(".rot");
  var selo = document.getElementById("selo");
  var outros = document.getElementById("outros");
  var reduz = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var enviando = false, concluido = false;
  var sessao = Math.random().toString(36).slice(2, 8);

  function nomesAtuais() { return [nome.value.replace(/\s+/g, " ").trim()]; }

  function mostrarErro(msg, campo) {
    erro.textContent = msg;
    erro.classList.add("visivel");
    if (campo) campo.focus();
  }
  function limparErro() { erro.textContent = ""; erro.classList.remove("visivel"); }

  function validar() {
    if (!familia.value) { mostrarErro("Selecione a família.", familia); return null; }
    var n = nomesAtuais();
    if (n[0].length < 2) { mostrarErro("Escreva o seu nome.", nome); return null; }
    return { familia: familia.value, nomes: n };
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

  function emEspera(sim) {
    enviando = sim;
    botao.classList.toggle("enviando", sim);
    botao.setAttribute("aria-busy", sim ? "true" : "false");
    rotulo.textContent = sim ? "Confirmando…" : "Confirmar";
    Array.prototype.forEach.call(form.querySelectorAll("input,select"), function (el) { el.disabled = sim; });
  }

  function sucesso() {
    concluido = true;
    emEspera(false);
    botao.classList.add("confirmado");
    botao.disabled = true;
    rotulo.textContent = "Presença confirmada";
    Array.prototype.forEach.call(form.querySelectorAll("input,select"), function (el) { el.disabled = true; });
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
    Array.prototype.forEach.call(form.querySelectorAll("input,select"), function (el) { el.disabled = false; });
    familia.value = ""; nome.value = ""; outros.hidden = true; limparErro();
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
      setTimeout(sucesso, reduz ? 0 : resto);
    }).catch(function (err) {
      emEspera(false);
      botao.classList.remove("falhou"); void botao.offsetWidth; botao.classList.add("falhou");
      mostrarErro(err.message + " Seus dados continuam aqui.");
    });
  });

  familia.addEventListener("change", limparErro);
  nome.addEventListener("input", limparErro);
  outros.addEventListener("click", reiniciar);
})();
