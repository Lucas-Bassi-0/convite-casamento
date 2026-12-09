/* Som das páginas: arquivo de áudio real, com som gerado na hora como reserva. */
(function () {
  "use strict";
  var ctx = null, ruido = null, ligado = true;
  try { ligado = localStorage.getItem("som") !== "0"; } catch (e) {}

  function criarRuido(c) {
    var n = c.sampleRate * 2, b = c.createBuffer(1, n, c.sampleRate), d = b.getChannelData(0);
    for (var i = 0; i < n; i++) d[i] = Math.random() * 2 - 1;
    return b;
  }

  // Monta o som em qualquer contexto de áudio (também usado para testar sem tocar).
  function sintetizar(c, buf, t, T) {
    // 1) o farfalhar do papel: ruído que sobe de timbre e perde força, com pequenas falhas
    var a = c.createBufferSource(); a.buffer = buf; a.loop = true;
    var bp = c.createBiquadFilter(); bp.type = "bandpass"; bp.Q.value = 0.7;
    bp.frequency.setValueAtTime(1400, t);
    bp.frequency.exponentialRampToValueAtTime(4800, t + T * 0.55);
    bp.frequency.exponentialRampToValueAtTime(2200, t + T);
    var hp = c.createBiquadFilter(); hp.type = "highpass"; hp.frequency.value = 600;
    var g = c.createGain(); g.gain.setValueAtTime(0, t);
    var passos = Math.max(8, Math.floor(T * 60));
    for (var i = 0; i <= passos; i++) {
      var x = i / passos, env = Math.sin(Math.PI * Math.pow(x, 0.8));
      g.gain.linearRampToValueAtTime(Math.max(0, env * (0.1 + Math.random() * 0.14)), t + x * T);
    }
    g.gain.linearRampToValueAtTime(0, t + T + 0.05);
    a.connect(bp); bp.connect(hp); hp.connect(g); g.connect(c.destination);
    a.start(t); a.stop(t + T + 0.1);
    // 2) a folha encostando na página: um toque surdo e curto
    var b2 = c.createBufferSource(); b2.buffer = buf;
    var lp = c.createBiquadFilter(); lp.type = "lowpass"; lp.frequency.value = 700;
    var g2 = c.createGain(), t2 = t + T * 0.82;
    g2.gain.setValueAtTime(0, t2);
    g2.gain.linearRampToValueAtTime(0.32, t2 + 0.012);
    g2.gain.exponentialRampToValueAtTime(0.001, t2 + 0.16);
    b2.connect(lp); lp.connect(g2); g2.connect(c.destination);
    b2.start(t2, Math.random()); b2.stop(t2 + 0.2);
  }

  function pronto() {
    if (ctx) { if (ctx.state === "suspended") ctx.resume(); return ctx; }
    var AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    try { ctx = new AC(); ruido = criarRuido(ctx); } catch (e) { ctx = null; }
    return ctx;
  }

  // Som real de folhear (assets/folhear.mp3). Duas cópias permitem virar páginas em sequência rápida.
  var cfg = window.CASAMENTO || {}, faltou = false, pool = [], vez = 0, musica = null;
  function copia() {
    var a = new Audio("assets/folhear.mp3"); a.preload = "auto"; a.volume = 0.9;
    a.addEventListener("error", function () { faltou = true; });
    return a;
  }
  try { pool = [copia(), copia()]; } catch (e) { faltou = true; }

  // Música de fundo opcional: só toca se config.js tiver o caminho do arquivo em "musica".
  function tocarMusica() {
    if (!cfg.musica) return;
    try {
      if (!musica) { musica = new Audio(cfg.musica); musica.loop = true; musica.volume = 0.8; }
      var p = musica.play(); if (p && p.catch) p.catch(function () {});
    } catch (e) {}
  }
  document.addEventListener("visibilitychange", function () {
    if (!musica) return;
    if (document.hidden) musica.pause(); else if (ligado) tocarMusica();
  });

  function virar(duracao) {
    if (!ligado) return;
    tocarMusica();
    if (!faltou && pool.length) {
      var a = pool[vez++ % pool.length];
      try { a.currentTime = 0; var p = a.play(); if (p && p.catch) p.catch(function () {}); return; } catch (e) {}
    }
    var c = pronto(); if (!c) return;   // reserva: som gerado na hora
    sintetizar(c, ruido, c.currentTime + 0.02, Math.min(Math.max(duracao || 1, 0.5), 1.4));
  }

  function alternar() {
    ligado = !ligado;
    try { localStorage.setItem("som", ligado ? "1" : "0"); } catch (e) {}
    if (ligado) { tocarMusica(); virar(0.7); } else if (musica) musica.pause();
    return ligado;
  }

  window.SomLivro = { virar: virar, alternar: alternar, ligado: function () { return ligado; }, _sintetizar: sintetizar };
})();
