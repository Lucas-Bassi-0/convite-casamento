(function () {
  "use strict";
  var livro = document.getElementById("livro");
  var folhas = Array.prototype.slice.call(livro.querySelectorAll(".folha"));
  var voltar = document.getElementById("voltar");
  var avancar = document.getElementById("avancar");
  var marcas = document.querySelectorAll("#marcas li");
  var aviso = document.getElementById("aviso");
  var reduz = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var N = folhas.length;
  var atual = 0;                       // folha à mostra (0 = livro fechado)
  var giro = folhas.map(function () { return 0; });  // 0 = deitada à direita, 1 = virada
  var quadro = null;
  var mesa = document.getElementById("mesa");
  var palco = document.getElementById("palco");
  var largo = window.matchMedia("(min-aspect-ratio: 5/4)");
  var olhar = { x: 0, y: 0, ax: 0, ay: 0 };
  var arraste = null;

  /* ---------- peças pop-up ---------- */
  // z: altura do recorte; a: inclinação; base: linha da dobra (% da própria imagem)
  var cenas = {
    1: { quadro: ".aquarela", pecas: [
      { n: "capa-casal", z: 8, a: -7, base: 98 },
      { n: "capa-flores", z: 15, a: -12, base: 99 } ] },
    3: { quadro: ".aquarela", pecas: [
      { n: "final-arvores", z: 5, a: -7, base: 57 },
      { n: "final-casal", z: 10, a: -8, base: 99 },
      { n: "final-flores", z: 15, a: -14, base: 83 } ] }
  };
  var grupos = {};
  var fontes = {
    "capa-casal": ["assets/capa-casal.webp", "assets/capa-casal-s.webp"],
    "capa-flores": ["assets/capa-flores.webp", "assets/capa-flores-s.webp"],
    "final-arvores": ["assets/final-arvores.webp", "assets/final-arvores-s.webp"],
    "final-casal": ["assets/final-casal.webp", "assets/final-casal-s.webp"],
    "final-flores": ["assets/final-flores.webp", "assets/final-flores-s.webp"]
  };
  function peca(cls, src, p, k) {
    var d = document.createElement("div");
    d.className = cls + (p.dobra && cls === "pop" ? " dobrado" : "");
    var img = new Image(); img.alt = ""; img.src = src; d.appendChild(img);
    d.style.setProperty("--z", p.z);
    d.style.setProperty("--a", p.a + "deg");
    d.style.setProperty("--atraso", (k * 0.18) + "s");
    d.style.transformOrigin = "50% " + p.base + "%";
    return d;
  }
  Object.keys(cenas).forEach(function (i) {
    var g = document.createElement("div"); g.className = "grupo"; palco.appendChild(g);
    var itens = [];
    cenas[i].pecas.forEach(function (p, k) {
      var s = peca("sombra", fontes[p.n][1], p, k), o = peca("pop", fontes[p.n][0], p, k);
      g.appendChild(s); g.appendChild(o); itens.push({ p: p, els: [s, o] });
    });
    grupos[i] = { el: g, itens: itens };
  });
  function posicionar() {
    var u = mesa.offsetWidth / 100, alt = mesa.offsetHeight;
    Object.keys(grupos).forEach(function (i) {
      var q = cenas[i].quadro && folhas[i].querySelector(cenas[i].quadro);
      grupos[i].itens.forEach(function (it) {
        var c = it.p.caixa;
        var x = q ? q.offsetLeft : c[0] * u, y = q ? q.offsetTop : alt - (c[1] + c[3]) * u;
        var w = q ? q.offsetWidth : c[2] * u, h = q ? q.offsetHeight : c[3] * u;
        it.els.forEach(function (e) { e.style.left = x + "px"; e.style.top = y + "px"; e.style.width = w + "px"; e.style.height = h + "px"; });
      });
    });
  }
  var relogio;
  function dobrar() {
    clearTimeout(relogio);
    Object.keys(grupos).forEach(function (i) { grupos[i].el.classList.remove("erguido"); });
    folhas.forEach(function (f) { f.classList.remove("erguida"); });
  }
  function erguer(ms) {
    clearTimeout(relogio);
    relogio = setTimeout(function () {
      posicionar();
      if (grupos[atual]) { grupos[atual].el.classList.add("erguido"); folhas[atual].classList.add("erguida"); }
    }, reduz ? 0 : ms);
  }

  /* ---------- o livro em pé: ângulo, balanço suave e profundidade ---------- */
  function posar(t) {
    var o = giro[0], s = reduz ? 0 : Math.max(0, 1 - o * 4);   // aberto, o livro fica firme para preencher o formulário
    var mouse = Math.max(0, 1 - o * 4);
    olhar.ax += (olhar.x * mouse - olhar.ax) * 0.06; olhar.ay += (olhar.y * mouse - olhar.ay) * 0.06;
    var ry = 25 * (1 - o) - 6 * o + s * Math.sin(t / 2300) * 3.6 + olhar.ax * 6;
    var rx = -5 * (1 - o) - 4 * o + s * Math.sin(t / 3100) * 1.1 + olhar.ay * 3;
    var fundo = mesa.offsetWidth * 0.14;
    livro.style.transform = "translateX(" + (largo.matches ? 50 * o : 0) + "%) rotateX(" + rx.toFixed(2) + "deg) rotateY(" + ry.toFixed(2) + "deg) translateZ(" + (-fundo).toFixed(1) + "px)";
  }
  function respirar(t) { posar(t); requestAnimationFrame(respirar); }
  window.addEventListener("pointermove", function (e) {
    if (e.pointerType !== "mouse") return;
    olhar.x = e.clientX / window.innerWidth - 0.5; olhar.y = 0.5 - e.clientY / window.innerHeight;
  });
  window.addEventListener("resize", posicionar);

  function pintar(i) {
    var p = giro[i];
    var f = folhas[i];
    var onda = Math.sin(p * Math.PI);
    // a folha se ergue e inclina de leve no meio do giro, como papel de verdade
    var u = mesa.offsetWidth / 100;
    var direita = u * 14 + (i === 0 ? u * 2.4 : (N - i) * 0.9);
    var esquerda = u * 12.5 + i * 0.9;
    var z = direita + (esquerda - direita) * p + onda * 3;
    f.style.transform = "translateZ(" + z.toFixed(2) + "px) rotateY(" + (-180 * p) + "deg) skewY(" + (-1.4 * onda) + "deg)";
    f.style.setProperty("--s", (onda * (i === 0 ? 0.7 : 0.95)).toFixed(3));
    if (i > 0) f.classList.toggle("virando", onda > 0.03);
    var sombra = onda > 0.02 ? (18 * onda).toFixed(0) + "px 0 " + (36 * onda).toFixed(0) + "px rgba(40,66,96," + (0.3 * onda).toFixed(2) + ")" : "";
    f.querySelector(".verso").style.boxShadow = sombra;
  }

  function estado() {
    folhas.forEach(function (f, i) {
      var ativa = i === atual;
      f.querySelector(".frente").setAttribute("aria-hidden", ativa ? "false" : "true");
      if (ativa) f.removeAttribute("inert"); else f.setAttribute("inert", "");
      f.querySelector(".frente").style.pointerEvents = ativa ? "" : "none";
      f.classList.toggle("pagina-atual", ativa);
    });
    livro.classList.toggle("aberto", atual > 0);
    voltar.disabled = atual === 0;
    avancar.disabled = false;
    var fim = atual === N - 1;
    avancar.setAttribute("aria-label", atual === 0 ? "Abrir o convite" : fim ? "Fechar o livro" : "Próxima página");
    avancar.innerHTML = fim
      ? '<svg viewBox="0 0 24 24"><path d="M5 12a7 7 0 1 0 2.2-5.1M7 3v4.2h4.2"/></svg>'
      : '<svg viewBox="0 0 24 24"><path d="M9 5l7 7-7 7"/></svg>';
    Array.prototype.forEach.call(marcas, function (m, i) { m.classList.toggle("atual", i === atual); });
    aviso.textContent = atual === 0 ? "Livro fechado" : "Página " + atual + " de " + (N - 1);
  }

  function revelar() {
    folhas.forEach(function (f, i) {
      if (i === atual) f.classList.add("visivel");
      else if (i > atual) f.classList.remove("visivel");
    });
  }

  function animar(lista, duracao, aoFim) {
    var ini = null;
    var de = lista.map(function (m) { return giro[m.i]; });
    function passo(t) {
      if (ini === null) ini = t;
      var tudo = true;
      lista.forEach(function (m, k) {
        var x = Math.min(1, Math.max(0, (t - ini - (m.atraso || 0)) / duracao));
        if (x < 1) tudo = false;
        var e = x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2;
        giro[m.i] = de[k] + (m.para - de[k]) * e;
        pintar(m.i);
      });
      if (tudo) { quadro = null; if (aoFim) aoFim(); }
      else quadro = requestAnimationFrame(passo);
    }
    quadro = requestAnimationFrame(passo);
  }

  function ir(destino) {
    if (quadro !== null || destino === atual || destino < 0 || destino >= N) return;
    var lista = [], i;
    if (destino > atual) for (i = atual; i < destino; i++) lista.push({ i: i, para: 1, atraso: (i - atual) * 140 });
    else for (i = atual - 1; i >= destino; i--) lista.push({ i: i, para: 0, atraso: (atual - 1 - i) * 140 });
    var capa = lista.some(function (m) { return m.i === 0; });
    var antes = grupos[atual] && grupos[atual].el.classList.contains("erguido") && !reduz ? 330 : 0;
    var dur = reduz ? 1 : capa ? 1600 : 1100;
    dobrar();
    atual = destino;
    estado();
    quadro = 0; // ocupado enquanto as peças se deitam
    setTimeout(function () {
      revelarEm(capa ? 650 : 380);
      erguer(dur * (capa ? 0.72 : 0.82));
      if (window.SomLivro) SomLivro.virar(dur / 1000);
      animar(lista, dur);
    }, antes);
  }

  var espera;
  function revelarEm(ms) {
    clearTimeout(espera);
    espera = setTimeout(revelar, reduz ? 0 : ms);
  }

  avancar.addEventListener("click", function () { ir(atual === N - 1 ? 0 : atual + 1); });
  voltar.addEventListener("click", function () { ir(atual - 1); });

  document.addEventListener("keydown", function (e) {
    if (e.target.closest && e.target.closest("input,select,textarea")) return;
    if (e.key === "ArrowRight" || e.key === "PageDown") ir(atual + 1);
    else if (e.key === "ArrowLeft" || e.key === "PageUp") ir(atual - 1);
    else if ((e.key === "Enter" || e.key === " ") && !e.target.closest("a,button,input,select,textarea")) { e.preventDefault(); ir(atual === N - 1 ? 0 : atual + 1); }
  });

  // toque e arraste: a folha acompanha o dedo
  livro.addEventListener("pointerdown", function (e) {
    if (quadro !== null || e.button > 0 || e.target.closest("a,button,input,select,textarea,label,[data-sem-arraste]")) return;
    arraste = { x: e.clientX, y: e.clientY, folha: null, dir: 0, ux: e.clientX, ut: e.timeStamp, v: 0 };
    try { livro.setPointerCapture(e.pointerId); } catch (err) {}
  });

  livro.addEventListener("pointermove", function (e) {
    if (!arraste) return;
    var dx = e.clientX - arraste.x;
    if (arraste.folha === null) {
      if (Math.abs(dx) < 10 || Math.abs(dx) < Math.abs(e.clientY - arraste.y)) return;
      arraste.dir = dx < 0 ? 1 : -1;
      if ((arraste.dir === 1 && atual < N - 1) || (arraste.dir === -1 && atual > 0)) dobrar();
      if (arraste.dir === 1 && atual < N - 1) arraste.folha = atual;
      else if (arraste.dir === -1 && atual > 0) arraste.folha = atual - 1;
      else return;
    }
    var d = Math.min(1, Math.max(0, (-dx * arraste.dir > 0 ? Math.abs(dx) : 0) / (livro.offsetWidth * 1.15)));
    giro[arraste.folha] = arraste.dir === 1 ? d : 1 - d;
    var dt = e.timeStamp - arraste.ut;
    if (dt > 0) arraste.v = (e.clientX - arraste.ux) / dt;
    arraste.ux = e.clientX; arraste.ut = e.timeStamp;
    pintar(arraste.folha);
  });

  // na folha de confirmação, o toque só vira a página enquanto nada foi preenchido
  function formIniciado(f) {
    var campos = f.querySelectorAll("#rsvp input, #rsvp select, #rsvp textarea");
    for (var k = 0; k < campos.length; k++) {
      var c = campos[k];
      if (c.type === "checkbox" ? c.checked : c.value) return true;
    }
    return false;
  }

  function soltar(e, cancelado) {
    if (!arraste) return;
    var a = arraste; arraste = null;
    if (a.folha === null) {
      if (cancelado || Math.abs(e.clientX - a.x) > 10 || Math.abs(e.clientY - a.y) > 10) return;
      var r = livro.getBoundingClientRect();
      if (atual === 0) ir(1);
      else if (e.clientX < r.left) ir(atual - 1);          // toque na página da esquerda: volta
      else if (folhas[atual].classList.contains("sem-toque") || formIniciado(folhas[atual])) return;
      else if (e.clientX < r.left + r.width * 0.3) ir(atual - 1);
      else if (atual < N - 1) ir(atual + 1);
      return;
    }
    var andou = a.dir === 1 ? giro[a.folha] : 1 - giro[a.folha];
    var completa = !cancelado && (andou > 0.32 || (-a.v * a.dir > 0.45 && andou > 0.04));
    var para = completa ? (a.dir === 1 ? 1 : 0) : (a.dir === 1 ? 0 : 1);
    if (completa) { atual += a.dir; estado(); revelarEm(250); if (window.SomLivro) SomLivro.virar(0.6); }
    erguer(560);
    animar([{ i: a.folha, para: para }], reduz ? 1 : 600);
  }
  livro.addEventListener("pointerup", function (e) { soltar(e, false); });
  livro.addEventListener("pointercancel", function (e) { soltar(e, true); });
  livro.addEventListener("dragstart", function (e) { e.preventDefault(); });

  window.Livro = { proxima: function () { ir(atual + 1); }, atual: function () { return atual; } };
  // links dos botões da última página vêm de config.js
  (function () {
    var c = window.CASAMENTO || {}, p = document.getElementById("presentear");
    if (p && c.linkPresentear) p.href = c.linkPresentear;
    var s = document.getElementById("som");
    if (s && window.SomLivro) {
      var pintarSom = function () { var on = SomLivro.ligado(); s.classList.toggle("mudo", !on); s.setAttribute("aria-pressed", on ? "true" : "false"); s.setAttribute("aria-label", "Som das páginas: " + (on ? "ligado" : "desligado")); };
      s.addEventListener("click", function () { SomLivro.alternar(); pintarSom(); });
      pintarSom();
    }
  })();
  // pontas da folha: ao virar, os dois cantos livres se dobram para dentro
  folhas.forEach(function (f, i) {
    if (i === 0) return;
    Array.prototype.forEach.call(f.querySelectorAll(".face"), function (face) {
      ["a", "b"].forEach(function (lado) {
        var c = document.createElement("i"); c.className = "curva " + lado; c.setAttribute("aria-hidden", "true");
        c.appendChild(document.createElement("b")); face.appendChild(c);
      });
    });
  });
  function montar() { folhas.forEach(function (_, i) { pintar(i); }); posicionar(); posar(0); }
  window.addEventListener("resize", montar);
  window.addEventListener("load", montar);
  montar();
  estado();
  revelar();
  if (!reduz) requestAnimationFrame(respirar);
  else (function parado() { posar(0); requestAnimationFrame(parado); })();
})();
