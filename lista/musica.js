/* Música de fundo da lista de presença (mesmo arquivo e mesma preferência do convite). */
(function () {
  "use strict";
  var cfg = window.CASAMENTO || {}, btn = document.getElementById("som");
  if (!cfg.musica || !btn) { if (btn) btn.hidden = true; return; }
  var ligado = true, audio = null;
  try { ligado = localStorage.getItem("som") !== "0"; } catch (e) {}
  function mostrar() {
    btn.classList.toggle("mudo", !ligado);
    btn.setAttribute("aria-pressed", ligado ? "true" : "false");
    btn.setAttribute("aria-label", ligado ? "Desligar a música" : "Ligar a música");
  }
  function tocar() {
    if (!ligado) return;
    if (!audio) { audio = new Audio("../" + cfg.musica); audio.loop = true; audio.volume = 0.8; }
    var p = audio.play(); if (p && p.catch) p.catch(function () {});
  }
  var eventos = ["pointerup", "touchend", "click", "keydown"];
  function primeiro() {
    if (!ligado) return;
    tocar();
    if (audio && !audio.paused) eventos.forEach(function (ev) { document.removeEventListener(ev, primeiro, true); });
  }
  // o navegador só libera o som depois de um toque/clique de verdade; tenta a cada um até tocar
  eventos.forEach(function (ev) { document.addEventListener(ev, primeiro, true); });
  btn.addEventListener("click", function (e) {
    e.stopPropagation(); ligado = !ligado;
    try { localStorage.setItem("som", ligado ? "1" : "0"); } catch (x) {}
    if (ligado) tocar(); else if (audio) audio.pause();
    mostrar();
  });
  document.addEventListener("visibilitychange", function () { if (!audio) return; if (document.hidden) audio.pause(); else if (ligado) tocar(); });
  mostrar(); tocar();
})();
