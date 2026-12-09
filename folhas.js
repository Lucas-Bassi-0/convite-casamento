/* Folhas secas, pequenas e leves, levadas por um vento que não se vê. */
(function () {
  "use strict";
  var cv = document.getElementById("vento");
  if (!cv || !cv.getContext || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  var ctx = cv.getContext("2d"), W = 0, H = 0, folhas = [], antes = 0, rodando = false;
  var CORES = [["#b27c36", "#7a4f20"], ["#cba24d", "#8c6a27"], ["#9b6b2d", "#68431d"], ["#bb8c3f", "#795323"], ["#8e5b27", "#5c3a1a"], ["#cfae62", "#9a7a31"]];

  function ajustar() {
    var d = Math.min(window.devicePixelRatio || 1, 2);
    W = window.innerWidth; H = window.innerHeight;
    cv.width = Math.round(W * d); cv.height = Math.round(H * d);
    ctx.setTransform(d, 0, 0, d, 0, 0);
    var n = Math.max(7, Math.min(15, Math.round(W / 85)));
    while (folhas.length < n) folhas.push(nova(true));
    folhas.length = n;
  }

  function nova(inicial) {
    var r = Math.random, c = CORES[Math.floor(r() * CORES.length)];
    var l = {
      tam: 5 + r() * 7,            // meia-largura: folhas pequenas
      cor: c, alpha: 0.5 + r() * 0.38, prof: 0.55 + r() * 0.45,
      fase: r() * 6.28, freq: 0.7 + r() * 1.1, giro: r() * 6.28, rot: r() * 6.28, vira: 1 + r() * 2.2,
      curva: 0.7 + r() * 0.5, vx: 0, vy: 0, x: 0, y: 0
    };
    if (inicial) { l.x = r() * W; l.y = r() * H; }
    else if (r() < 0.6) { l.x = -30; l.y = r() * H * 0.85; }
    else { l.x = r() * W * 0.9 - W * 0.1; l.y = -30; }
    return l;
  }

  // o vento: corrente suave, ondas lentas e rajadas ocasionais (nunca desenhado)
  function vento(t, x, y) {
    var raj = Math.pow(Math.max(0, Math.sin(t * 0.21 + 1.3)), 3);
    return {
      x: 30 + 22 * Math.sin(t * 0.31 + y * 0.0035) + 12 * Math.sin(t * 0.83 + x * 0.002) + 70 * raj,
      y: 6 * Math.sin(t * 0.5 + x * 0.003) - 26 * raj
    };
  }

  function desenhar(l) {
    var t = l.tam, sx = 0.2 + 0.8 * Math.abs(Math.cos(l.giro)), verso = Math.cos(l.giro) < 0;
    ctx.save();
    ctx.translate(l.x, l.y); ctx.rotate(l.rot); ctx.scale(1, sx);
    ctx.globalAlpha = l.alpha * (verso ? 0.85 : 1);
    ctx.beginPath();
    ctx.moveTo(-t, 0);
    ctx.bezierCurveTo(-t * 0.35, -t * 0.72 * l.curva, t * 0.35, -t * 0.8, t * 1.05, t * 0.08);
    ctx.bezierCurveTo(t * 0.4, t * 0.62, -t * 0.4, t * 0.74 * l.curva, -t, 0);
    ctx.closePath();
    ctx.fillStyle = verso ? l.cor[1] : l.cor[0]; ctx.fill();
    ctx.lineWidth = 0.7; ctx.strokeStyle = l.cor[1]; ctx.globalAlpha *= 0.7; ctx.stroke();
    ctx.globalAlpha = l.alpha * 0.8;                       // nervuras
    ctx.beginPath(); ctx.moveTo(-t * 1.25, 0); ctx.lineTo(t * 0.85, t * 0.04);
    ctx.moveTo(-t * 0.1, 0); ctx.lineTo(t * 0.35, -t * 0.34); ctx.moveTo(-t * 0.1, 0); ctx.lineTo(t * 0.3, t * 0.32);
    ctx.lineWidth = 0.6; ctx.strokeStyle = l.cor[1]; ctx.stroke();
    ctx.restore();
  }

  function passo(agora) {
    if (!rodando) return;
    var t = agora / 1000, dt = Math.min(0.05, antes ? t - antes : 0.016); antes = t;
    ctx.clearRect(0, 0, W, H);
    for (var i = 0; i < folhas.length; i++) {
      var l = folhas[i], w = vento(t, l.x, l.y);
      var alvoX = w.x * l.prof + Math.sin(t * l.freq + l.fase) * 14;
      var alvoY = 15 + l.tam * 1.3 + w.y * l.prof - Math.cos(t * l.freq * 0.9 + l.fase) * 11;
      var k = 1 - Math.exp(-dt * 1.4);
      l.vx += (alvoX - l.vx) * k; l.vy += (alvoY - l.vy) * k;
      l.x += l.vx * dt; l.y += l.vy * dt;
      l.rot += (l.vx * 0.004 + Math.sin(t * l.freq * 1.3 + l.fase) * 0.9) * dt;
      l.giro += l.vira * dt * (1 + Math.abs(w.x) * 0.012);
      if (l.x > W + 40 || l.y > H + 40 || l.x < -90 || l.y < -90) folhas[i] = nova(false);
      else desenhar(l);
    }
    requestAnimationFrame(passo);
  }

  function iniciar() { if (rodando) return; rodando = true; antes = 0; requestAnimationFrame(passo); }
  document.addEventListener("visibilitychange", function () { rodando = false; if (!document.hidden) iniciar(); });
  window.addEventListener("resize", ajustar);
  ajustar(); iniciar();
})();
