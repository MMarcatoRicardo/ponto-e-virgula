/* Página 404 que vira jogo: achar o livro na estante.
   Um leitor pede um título; a pessoa acha a lombada certa antes de o marcador do tempo acabar.
   Cada acerto embaralha a estante e o tempo diminui. Lombada errada ou tempo esgotado encerram.
   Mouse/toque escolhem a lombada; no teclado, setas andam pela estante e Enter (ou espaço) tira o livro.
   Sem dependências. Uso: Jogo404.mount(elemento, { placar: elementoAriaLive }). */
(function () {
  "use strict";

  var REC_KEY = "pev:404:recorde";
  var RESERVA = [                     /* usado se dados/livros.json não carregar */
    { titulo: "Dom Casmurro", autor: "Machado de Assis", capa: { fundo: "#6E2C3A", tinta: "#E8C9A0" } },
    { titulo: "Iracema", autor: "José de Alencar", capa: { fundo: "#2F5D50", tinta: "#F1E3C2" } },
    { titulo: "O Cortiço", autor: "Aluísio Azevedo", capa: { fundo: "#8A5A2B", tinta: "#F4E6CC" } },
    { titulo: "Senhora", autor: "José de Alencar", capa: { fundo: "#3B4A6B", tinta: "#EADDC0" } },
    { titulo: "O Alienista", autor: "Machado de Assis", capa: { fundo: "#2E5E5A", tinta: "#E6F0E8" } },
    { titulo: "A Moreninha", autor: "Joaquim Manuel de Macedo", capa: { fundo: "#B9754A", tinta: "#2A1C12" } },
    { titulo: "Lucíola", autor: "José de Alencar", capa: { fundo: "#7A3B52", tinta: "#F1D9C6" } },
    { titulo: "Helena", autor: "Machado de Assis", capa: { fundo: "#C08A6B", tinta: "#2A1C12" } }
  ];

  function lerRecorde() { try { return parseInt(localStorage.getItem(REC_KEY), 10) || 0; } catch (e) { return 0; } }
  function salvarRecorde(v) { try { localStorage.setItem(REC_KEY, String(v)); } catch (e) { /* sem armazenamento */ } }
  function cor(nome, padrao) { return getComputedStyle(document.documentElement).getPropertyValue(nome).trim() || padrao; }
  function embaralhar(a) { for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)); var t = a[i]; a[i] = a[j]; a[j] = t; } return a; }
  function suave(t) { return t < 0 ? 0 : t > 1 ? 1 : t * t * (3 - 2 * t); }

  function mount(host, opcoes) {
    opcoes = opcoes || {};
    if (!host || host.dataset.montado) return;
    host.dataset.montado = "1";

    var estreito = host.clientWidth < 460;
    var W = estreito ? 380 : 560, H = 440;
    var N = estreito ? 8 : 12;                       /* lombadas na estante */
    var EST_X = 18, EST_W = W - 36, BASE = H - 44;   /* estante: tábua de baixo em BASE */
    var TOPO_EST = BASE - 210;
    var toque = window.matchMedia && matchMedia("(pointer: coarse)").matches;
    var calmo = window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches;

    host.innerHTML = '<canvas class="jogo-canvas" tabindex="0" role="img" aria-label="Estante com uma vaga vazia e uma ficha de pedido: procura-se Página 404. ' +
      (toque ? "Toque" : "Aperte espaço") + ' para jogar: ache na estante o livro que o leitor pediu antes de o tempo acabar."></canvas>';
    var cv = host.querySelector("canvas"), ctx = cv.getContext("2d");
    var dpr = Math.min(window.devicePixelRatio || 1, 2);
    cv.width = W * dpr; cv.height = H * dpr; cv.style.aspectRatio = W + " / " + H;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    var livros = RESERVA.slice(), recorde = lerRecorde(), ultimo = 0;
    fetch("dados/livros.json").then(function (r) { return r.json(); })
      .then(function (l) { if (Array.isArray(l) && l.length >= N) { livros = l; if (s.modo === "parado") s = cenaParada(); } })
      .catch(function () { /* fica com a reserva */ });

    function lombada(l) {
      return { titulo: l.titulo, autor: l.autor, fundo: l.capa.fundo, tinta: l.capa.tinta, alt: 150 + Math.floor(Math.random() * 50), lev: 0 };
    }

    function montarEstante(alvo) {
      var outros = embaralhar(livros.filter(function (l) { return l !== alvo; })).slice(0, N - 1);
      outros.push(alvo);
      return embaralhar(outros).map(lombada);
    }

    function cenaParada() {
      var est = embaralhar(livros.slice()).slice(0, N).map(lombada);
      est[Math.floor(N / 2)] = null;                   /* a vaga do livro que sumiu */
      return { modo: "parado", t: 0, tm: 0, est: est, pedido: { titulo: "Página 404", autor: "procura-se" }, cursor: -1, pontos: 0,
               tempo: 1, limite: 1, voando: null, erro: -1, motivo: "", novoRecorde: false };
    }

    function novaRodada() {
      var alvo = livros[Math.floor(Math.random() * livros.length)];
      if (s.pedido && alvo.titulo === s.pedido.titulo) alvo = livros[(livros.indexOf(alvo) + 1) % livros.length];
      s.est = montarEstante(alvo);
      s.pedido = { titulo: alvo.titulo, autor: alvo.autor };
      s.limite = Math.max(2.2, 6.5 - s.pontos * 0.3);
      s.tempo = s.limite; s.tm = 0; s.erro = -1;
      anunciar("O leitor procura " + alvo.titulo + ", de " + alvo.autor + ".");
    }

    /* aviso para leitor de tela: o pedido de cada rodada e a lombada sob o cursor do teclado */
    function anunciar(txt) { if (opcoes.placar) opcoes.placar.textContent = txt; }

    function comecar() {
      s = cenaParada(); s.modo = "jogando"; s.cursor = toque ? -1 : Math.floor(N / 2);
      novaRodada();
    }

    function escolher(i) {
      if (s.modo !== "jogando" || s.voando || i < 0 || i >= N || !s.est[i]) return;
      var l = s.est[i];
      if (l.titulo === s.pedido.titulo) {
        s.voando = { i: i, t: 0 }; s.pontos++;
      } else {
        s.erro = i; perder("Esse é " + l.titulo + ". O leitor queria " + s.pedido.titulo + ".");
      }
    }

    function perder(motivo) {
      s.modo = "acabou"; s.tm = 0; s.motivo = motivo;
      if (s.pontos > recorde) { recorde = s.pontos; salvarRecorde(recorde); s.novoRecorde = true; }
      anunciar(motivo + " Você achou " + s.pontos + (s.pontos === 1 ? " livro" : " livros") +
        (s.novoRecorde ? ", novo recorde." : ". Recorde: " + recorde + "."));
    }

    function acao() {
      if (s.modo === "parado") { comecar(); return; }
      if (s.modo === "acabou") { if (s.tm > 0.6) comecar(); return; }
      if (s.modo === "pausado") { s.modo = "jogando"; return; }
      if (s.modo === "jogando" && s.cursor >= 0) escolher(s.cursor);
    }

    /* geometria de cada lombada */
    function larg() { return (EST_W - 24) / N; }
    function xDe(i) { return EST_X + 12 + i * larg(); }
    function indiceEm(x, y) {
      if (y < TOPO_EST - 20 || y > BASE + 4) return -1;
      var i = Math.floor((x - EST_X - 12) / larg());
      return i >= 0 && i < N ? i : -1;
    }

    function atualizar(dt) {
      s.t += dt; s.tm += dt;
      s.est.forEach(function (l, i) {
        if (!l) return;
        var alvo = (i === s.cursor && s.modo === "jogando") ? 10 : 0;
        l.lev += (alvo - l.lev) * Math.min(1, dt * 14);
      });
      if (s.modo !== "jogando") return;
      if (s.voando) {
        s.voando.t += dt * (calmo ? 4 : 1.8);
        if (s.voando.t >= 1) { s.voando = null; novaRodada(); }
        return;
      }
      s.tempo -= dt;
      if (s.tempo <= 0) { s.tempo = 0; perder("O leitor cansou de esperar por " + s.pedido.titulo + "."); }
    }

    /* ---------- desenho ---------- */

    function rr(x, y, w, h, r) {
      ctx.beginPath(); ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r);
      ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath();
    }

    function desenharLombada(l, x, y, w, h, realce) {
      ctx.fillStyle = l.fundo; rr(x, y, w, h, 3); ctx.fill();
      ctx.fillStyle = "rgba(0,0,0,.16)"; ctx.fillRect(x + w - 4, y + 2, 3, h - 4);
      ctx.globalAlpha = 0.6; ctx.fillStyle = l.tinta;
      ctx.fillRect(x + 4, y + 10, w - 8, 2); ctx.fillRect(x + 4, y + h - 14, w - 8, 2);
      ctx.globalAlpha = 1;
      ctx.save(); ctx.translate(x + w / 2, y + h / 2); ctx.rotate(-Math.PI / 2);
      ctx.fillStyle = l.tinta; ctx.font = "italic 600 " + (w < 40 ? 11 : 12) + "px Fraunces, Georgia, serif";
      ctx.textAlign = "center"; ctx.textBaseline = "middle";
      var t = l.titulo, max = h - 36;
      while (t.length > 3 && ctx.measureText(t).width > max) t = t.slice(0, -2).trim() + "…";
      ctx.fillText(t, 0, 0); ctx.restore();
      if (realce) { ctx.strokeStyle = cor("--sinal", "#D19A2A"); ctx.lineWidth = 3; rr(x - 2, y - 2, w + 4, h + 4, 5); ctx.stroke(); }
    }

    /* ficha do pedido, com a fita do tempo embaixo */
    function ficha(p, tinta, destaque) {
      var fw = estreito ? 300 : 380, fx = (W - fw) / 2, fy = 14, fh = 78;
      ctx.save(); ctx.translate(W / 2, fy + fh / 2); ctx.rotate(-0.015); ctx.translate(-W / 2, -(fy + fh / 2));
      ctx.fillStyle = "rgba(0,0,0,.10)"; rr(fx + 3, fy + 4, fw, fh, 6); ctx.fill();
      ctx.fillStyle = cor("--papel-3", "#FBF6EC"); rr(fx, fy, fw, fh, 6); ctx.fill();
      ctx.strokeStyle = destaque; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(fx + 12, fy + 26); ctx.lineTo(fx + fw - 12, fy + 26); ctx.stroke();
      ctx.fillStyle = tinta; ctx.textAlign = "left"; ctx.textBaseline = "alphabetic";
      ctx.font = "600 10px system-ui, 'Segoe UI', sans-serif"; ctx.fillText("PEDIDO DO LEITOR", fx + 12, fy + 19);
      ctx.textAlign = "center"; ctx.font = "600 " + (estreito ? 20 : 23) + "px Fraunces, Georgia, serif";
      var t = p.titulo; while (t.length > 3 && ctx.measureText(t).width > fw - 24) t = t.slice(0, -2).trim() + "…";
      ctx.fillText(t, W / 2, fy + 52);
      ctx.font = "italic 13px Literata, Georgia, serif"; ctx.fillStyle = cor("--tinta-2", "#5a5048"); ctx.fillText(p.autor, W / 2, fy + 70);
      ctx.restore();
      if (s.modo !== "parado") {
        var frac = s.limite ? s.tempo / s.limite : 0, mw = fw - 8;
        ctx.fillStyle = cor("--linha", "rgba(0,0,0,.15)"); ctx.fillRect(fx + 4, fy + fh + 10, mw, 5);
        ctx.fillStyle = frac < 0.3 ? destaque : cor("--sinal", "#D19A2A"); ctx.fillRect(fx + 4, fy + fh + 10, mw * frac, 5);
      }
    }

    /* caixa de aviso: título, texto em até duas linhas e a instrução */
    function aviso(titulo, texto, instrucao, tinta, papel) {
      ctx.save();
      var maxW = W - 64, linhas = [];
      ctx.font = "italic 14px Literata, Georgia, serif";
      if (texto) {
        var palavras = texto.split(" "), atual = "";
        palavras.forEach(function (p) {
          var tenta = atual ? atual + " " + p : p;
          if (ctx.measureText(tenta).width > maxW && atual) { linhas.push(atual); atual = p; } else atual = tenta;
        });
        if (atual) linhas.push(atual);
        linhas = linhas.slice(0, 2);
      }
      var lw = 0;
      linhas.forEach(function (l) { lw = Math.max(lw, ctx.measureText(l).width); });
      ctx.font = "600 " + (estreito ? 19 : 22) + "px Fraunces, Georgia, serif"; lw = Math.max(lw, ctx.measureText(titulo).width);
      lw = Math.min(W - 24, Math.max(lw, 200) + 36);
      var h = 62 + linhas.length * 19, cy = TOPO_EST + 20;
      ctx.fillStyle = papel; ctx.strokeStyle = tinta; ctx.lineWidth = 1.5;
      rr((W - lw) / 2, cy, lw, h, 10); ctx.fill(); ctx.stroke();
      ctx.fillStyle = tinta; ctx.textAlign = "center"; ctx.textBaseline = "alphabetic"; ctx.fillText(titulo, W / 2, cy + 30);
      ctx.font = "italic 14px Literata, Georgia, serif";
      linhas.forEach(function (l, k) { ctx.fillText(l, W / 2, cy + 52 + k * 19); });
      ctx.font = "600 12px system-ui, 'Segoe UI', sans-serif"; ctx.fillStyle = cor("--destaque", "#9C3D24");
      ctx.fillText(instrucao, W / 2, cy + h - 12);
      ctx.restore();
    }

    function desenhar() {
      var papel = cor("--papel", "#F4ECDD"), tinta = cor("--tinta", "#221D18"), madeira = cor("--madeira", "#6B4A2F"),
          destaque = cor("--destaque", "#9C3D24");
      ctx.clearRect(0, 0, W, H);

      /* estante: fundo, laterais, topo e tábua */
      ctx.fillStyle = madeira;
      ctx.globalAlpha = 0.16; ctx.fillRect(EST_X, TOPO_EST - 24, EST_W, BASE - TOPO_EST + 24); ctx.globalAlpha = 1;
      ctx.fillRect(EST_X - 8, TOPO_EST - 30, 10, BASE - TOPO_EST + 46);
      ctx.fillRect(EST_X + EST_W - 2, TOPO_EST - 30, 10, BASE - TOPO_EST + 46);
      ctx.fillRect(EST_X - 8, TOPO_EST - 34, EST_W + 16, 10);
      ctx.fillRect(EST_X - 8, BASE, EST_W + 16, 14);

      var w = larg() - 4;
      s.est.forEach(function (l, i) {
        var x = xDe(i) + 2;
        if (!l) {                                         /* vaga vazia, tracejada */
          ctx.setLineDash([5, 4]); ctx.strokeStyle = destaque; ctx.lineWidth = 1.5;
          rr(x + 1, BASE - 170, w - 2, 168, 3); ctx.stroke(); ctx.setLineDash([]);
          ctx.save(); ctx.translate(x + w / 2, BASE - 86); ctx.rotate(-Math.PI / 2);
          ctx.fillStyle = destaque; ctx.font = "italic 600 12px Fraunces, Georgia, serif"; ctx.textAlign = "center"; ctx.textBaseline = "middle";
          ctx.fillText("404", 0, 0); ctx.restore();
          return;
        }
        if (s.voando && s.voando.i === i) return;
        var dx = 0;
        if (s.modo === "acabou" && i === s.erro && !calmo) dx = Math.sin(s.tm * 40) * Math.max(0, 4 - s.tm * 8);
        desenharLombada(l, x + dx, BASE - l.alt - l.lev, w, l.alt, i === s.cursor && s.modo === "jogando" && !toque);
      });

      ficha(s.pedido, tinta, destaque);

      /* o livro certo sobe até a ficha */
      if (s.voando) {
        var l = s.est[s.voando.i], k = suave(s.voando.t);
        var x0 = xDe(s.voando.i) + 2, y0 = BASE - l.alt, x1 = W / 2 - w / 2, y1 = 20;
        ctx.save(); ctx.globalAlpha = 1 - Math.max(0, (k - 0.75) * 4);
        desenharLombada(l, x0 + (x1 - x0) * k, y0 + (y1 - y0) * k - Math.sin(k * Math.PI) * 40, w, l.alt, false);
        ctx.restore();
        ctx.fillStyle = cor("--sinal", "#D19A2A"); ctx.font = "italic 700 16px Fraunces, Georgia, serif"; ctx.textAlign = "center";
        ctx.globalAlpha = 1 - k; ctx.fillText("achou!", W / 2, TOPO_EST - 44 - k * 16); ctx.globalAlpha = 1;
      }

      /* placar */
      if (s.modo !== "parado") {
        ctx.fillStyle = tinta; ctx.textAlign = "right"; ctx.textBaseline = "alphabetic";
        var rot = (s.pontos === 1 ? "achado" : "achados") + " · recorde " + recorde;
        if (estreito) {                                  /* celular: uma linha só, abaixo da fita do tempo */
          ctx.textAlign = "center"; ctx.font = "600 12px system-ui, 'Segoe UI', sans-serif";
          ctx.fillText(s.pontos + " " + rot, W / 2, 128);
        } else {
          ctx.font = "600 26px Fraunces, Georgia, serif"; ctx.fillText(String(s.pontos), W - 14, 40);
          ctx.font = "500 11px system-ui, 'Segoe UI', sans-serif"; ctx.fillText(rot, W - 14, 56);
        }
        ctx.textAlign = "left";
      }

      var de = toque ? "Toque" : "Espaço";
      if (s.modo === "acabou") aviso(s.novoRecorde ? "Novo recorde: " + s.pontos + (s.pontos === 1 ? " livro" : " livros") + "!" : "Você achou " + s.pontos + (s.pontos === 1 ? " livro" : " livros"),
        s.motivo, de + " para procurar de novo", tinta, papel);
      else if (s.modo === "pausado") aviso("Pausado", "", de + " para continuar", tinta, papel);
    }

    var s = cenaParada();

    function passo(ts) {
      if (!document.body.contains(cv)) return;
      var dt = ultimo ? Math.min(0.05, (ts - ultimo) / 1000) : 0;
      ultimo = ts;
      if (!document.hidden) { atualizar(dt); desenhar(); }
      requestAnimationFrame(passo);
    }

    function ponto(e) {
      var r = cv.getBoundingClientRect();
      return { x: (e.clientX - r.left) * W / r.width, y: (e.clientY - r.top) * H / r.height };
    }
    cv.addEventListener("pointerdown", function (e) {
      e.preventDefault();
      if (s.modo !== "jogando") { acao(); return; }
      var p = ponto(e), i = indiceEm(p.x, p.y);
      if (i >= 0) { s.cursor = i; escolher(i); }
    });
    cv.addEventListener("pointermove", function (e) {
      if (s.modo !== "jogando" || e.pointerType === "touch") return;
      var p = ponto(e), i = indiceEm(p.x, p.y);
      cv.style.cursor = i >= 0 ? "pointer" : "default";
      if (i >= 0) s.cursor = i;
    });
    document.addEventListener("keydown", function (e) {
      var alvo = e.target;
      if (alvo && alvo !== cv && alvo.closest && alvo.closest("a, button, input, textarea, select")) return; /* não rouba links e botões */
      if (s.modo === "jogando" && (e.key === "ArrowLeft" || e.key === "ArrowRight")) {
        e.preventDefault();
        if (s.cursor < 0) s.cursor = Math.floor(N / 2);
        else s.cursor = (s.cursor + (e.key === "ArrowRight" ? 1 : -1) + N) % N;
        if (s.est[s.cursor]) anunciar((s.cursor + 1) + " de " + N + ": " + s.est[s.cursor].titulo);
        return;
      }
      if (e.code === "Space" || e.key === " " || e.key === "Enter") { e.preventDefault(); acao(); }
    });
    document.addEventListener("visibilitychange", function () {
      if (document.hidden && s.modo === "jogando") s.modo = "pausado";
      ultimo = 0;
    });
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(desenhar);
    requestAnimationFrame(passo);
  }

  window.Jogo404 = { mount: mount };
})();
