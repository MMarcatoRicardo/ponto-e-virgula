/* Página 404 que vira jogo: empilhar livros.
   Um livro desliza por cima da pilha; espaço (ou toque) solta. O que passar da borda do livro de baixo cai no chão,
   e o próximo vem mais estreito. Acertar na mosca três vezes seguidas devolve um pouco de largura.
   Sem dependências. Uso: Jogo404.mount(elemento, { placar: elementoAriaLive }). */
(function () {
  "use strict";

  var REC_KEY = "pev:404:recorde";
  var ALT = 26;                       /* espessura de cada livro deitado */
  var RESERVA = [                     /* usado se dados/livros.json não carregar */
    { titulo: "Dom Casmurro", capa: { fundo: "#6E2C3A", tinta: "#E8C9A0" } },
    { titulo: "Iracema", capa: { fundo: "#2F5D50", tinta: "#F1E3C2" } },
    { titulo: "O Cortiço", capa: { fundo: "#8A5A2B", tinta: "#F4E6CC" } },
    { titulo: "Senhora", capa: { fundo: "#3B4A6B", tinta: "#EADDC0" } },
    { titulo: "Memórias Póstumas", capa: { fundo: "#4A3A2A", tinta: "#E9D3A8" } }
  ];

  function lerRecorde() { try { return parseInt(localStorage.getItem(REC_KEY), 10) || 0; } catch (e) { return 0; } }
  function salvarRecorde(v) { try { localStorage.setItem(REC_KEY, String(v)); } catch (e) { /* sem armazenamento */ } }
  function cor(nome, padrao) { return getComputedStyle(document.documentElement).getPropertyValue(nome).trim() || padrao; }
  function embaralhar(a) { for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)); var t = a[i]; a[i] = a[j]; a[j] = t; } return a; }

  function mount(host, opcoes) {
    opcoes = opcoes || {};
    if (!host || host.dataset.montado) return;
    host.dataset.montado = "1";

    var estreito = host.clientWidth < 460;
    var W = estreito ? 380 : 560, H = estreito ? 400 : 440;
    var CHAO = H - 46, LARG0 = estreito ? 170 : 210;
    var toque = window.matchMedia && matchMedia("(pointer: coarse)").matches;
    var calmo = window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches;

    host.innerHTML = '<canvas class="jogo-canvas" tabindex="0" role="img" aria-label="Pilha de livros sobre uma mesa, com um livro chamado Página 404 solto no ar. ' +
      (toque ? "Toque" : "Aperte espaço") + ' para jogar: solte cada livro em cima da pilha sem deixar sobrar pela borda."></canvas>';
    var cv = host.querySelector("canvas"), ctx = cv.getContext("2d");
    var dpr = Math.min(window.devicePixelRatio || 1, 2);
    cv.width = W * dpr; cv.height = H * dpr; cv.style.aspectRatio = W + " / " + H;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    var livros = RESERVA.slice(), fila = [], recorde = lerRecorde(), ultimo = 0;
    fetch("dados/livros.json").then(function (r) { return r.json(); })
      .then(function (l) { if (Array.isArray(l) && l.length) { livros = l; fila = []; if (s.modo === "parado") s = cenaParada(); } })
      .catch(function () { /* fica com a reserva */ });

    function proximoLivro() {
      if (!fila.length) fila = embaralhar(livros.slice());
      var l = fila.pop();
      return { titulo: l.titulo, fundo: l.capa.fundo, tinta: l.capa.tinta };
    }

    function base(i, w) { var l = proximoLivro(); l.w = w; l.x = (W - w) / 2 + (i % 2 ? 6 : -4); return l; }

    function cenaParada() {
      var pilha = [base(0, LARG0 + 24), base(1, LARG0 + 8), base(2, LARG0)];
      pilha[2].x = (W - LARG0) / 2;
      var solto = { titulo: "Página 404", fundo: cor("--destaque", "#9C3D24"), tinta: cor("--papel", "#F4ECDD"), w: LARG0, x: (W - LARG0) / 2 + 30 };
      return { modo: "parado", t: 0, tm: 0, pilha: pilha, mov: solto, dir: 1, vel: 0, cam: 0, camAlvo: 0, caindo: [], pontos: 0, seguidos: 0, avisos: [], novoRecorde: false, queda: null };
    }

    function novoMovel() {
      var topo = s.pilha[s.pilha.length - 1], l = proximoLivro();
      s.dir = s.pilha.length % 2 ? 1 : -1;
      l.w = topo.w; l.x = s.dir > 0 ? -l.w * 0.6 : W - l.w * 0.4;
      s.mov = l; s.queda = null;
    }

    function comecar() {
      s.modo = "jogando"; s.tm = 0; s.pontos = 0; s.seguidos = 0; s.vel = estreito ? 150 : 180;
      s.pilha[2].x = (W - LARG0) / 2; s.pilha[2].w = LARG0;
      novoMovel();
    }

    function acao() {
      if (s.modo === "parado") { comecar(); return; }
      if (s.modo === "caiu") { if (s.tm > 0.6) { s = cenaParada(); comecar(); } return; }
      if (s.modo === "pausado") { s.modo = "jogando"; return; }
      if (s.modo === "jogando" && !s.queda) s.queda = { y: yTopo() - ALT - 70, alvo: yTopo() - ALT };
    }

    function yTopo() { return CHAO - s.pilha.length * ALT; }        /* y (sem câmera) do topo da pilha */

    function assentar() {
      var topo = s.pilha[s.pilha.length - 1], m = s.mov;
      var esq = Math.max(m.x, topo.x), dir = Math.min(m.x + m.w, topo.x + topo.w);
      var y = yTopo() - ALT;
      if (dir - esq <= 2) {                                         /* errou o livro inteiro */
        s.caindo.push({ x: m.x, y: y, w: m.w, l: m, vx: m.x < topo.x ? -60 : 60, vy: 0, ang: 0, va: m.x < topo.x ? -2.2 : 2.2 });
        s.mov = null; perder(); return;
      }
      if (Math.abs(m.x - topo.x) < 5) {                             /* na mosca */
        m.x = topo.x; s.seguidos++;
        if (s.seguidos >= 3 && m.w < LARG0) { m.w = Math.min(LARG0, m.w + 14); m.x = topo.x - 7; s.avisos.push({ txt: "na mosca · +largura", t: 0, y: y }); }
        else s.avisos.push({ txt: "na mosca", t: 0, y: y });
      } else {
        s.seguidos = 0;
        var sobraX = m.x < esq ? m.x : dir, sobraW = m.w - (dir - esq);
        s.caindo.push({ x: sobraX, y: y, w: sobraW, l: m, vx: m.x < esq ? -40 : 40, vy: -40, ang: 0, va: m.x < esq ? -3 : 3 });
        m.x = esq; m.w = dir - esq;
      }
      s.pilha.push(m); s.pontos++;
      s.vel = Math.min(estreito ? 330 : 400, s.vel + 9);
      s.camAlvo = Math.max(0, (s.pilha.length * ALT) - (CHAO - 150));
      novoMovel();
    }

    function perder() {
      s.modo = "caiu"; s.tm = 0;
      if (s.pontos > recorde) { recorde = s.pontos; salvarRecorde(recorde); s.novoRecorde = true; }
      if (opcoes.placar) opcoes.placar.textContent = "A pilha ficou com " + s.pontos + (s.pontos === 1 ? " livro" : " livros") + (s.novoRecorde ? ", novo recorde." : ". Recorde: " + recorde + ".");
    }

    function atualizar(dt) {
      s.t += dt; s.tm += dt;
      s.cam += (s.camAlvo - s.cam) * Math.min(1, dt * 6);
      if (s.modo === "jogando" && s.mov) {
        if (s.queda) {
          s.queda.y += 900 * dt;
          if (s.queda.y >= s.queda.alvo) assentar();
        } else {
          s.mov.x += s.dir * s.vel * dt;
          if (s.mov.x > W - s.mov.w * 0.4) { s.mov.x = W - s.mov.w * 0.4; s.dir = -1; }
          if (s.mov.x < -s.mov.w * 0.6) { s.mov.x = -s.mov.w * 0.6; s.dir = 1; }
        }
      }
      s.caindo.forEach(function (c) { c.vy += 1500 * dt; c.x += c.vx * dt; c.y += c.vy * dt; c.ang += c.va * dt; });
      s.caindo = s.caindo.filter(function (c) { return c.y - s.cam < H + 80; });
      s.avisos.forEach(function (a) { a.t += dt; });
      s.avisos = s.avisos.filter(function (a) { return a.t < 1; });
    }

    /* ---------- desenho ---------- */

    function rr(x, y, w, h, r) {
      ctx.beginPath(); ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r);
      ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath();
    }

    /* lombada de um livro deitado: cor da capa, dois filetes e o título */
    function livro(l, x, y, w, sinal) {
      if (w < 1) return;
      ctx.fillStyle = l.fundo; rr(x, y, w, ALT - 1, 3); ctx.fill();
      ctx.fillStyle = "rgba(0,0,0,.18)"; ctx.fillRect(x + 1, y + ALT - 5, w - 2, 3);
      ctx.globalAlpha = 0.55; ctx.fillStyle = l.tinta;
      if (w > 40) { ctx.fillRect(x + 8, y + 4, 2, ALT - 9); ctx.fillRect(x + w - 10, y + 4, 2, ALT - 9); }
      ctx.globalAlpha = 1;
      if (w > 60) {
        ctx.save(); ctx.beginPath(); ctx.rect(x + 14, y, w - 28, ALT); ctx.clip();
        ctx.fillStyle = l.tinta; ctx.font = "italic 600 13px Fraunces, Georgia, serif"; ctx.textAlign = "center"; ctx.textBaseline = "middle";
        var t = l.titulo;
        while (t.length > 3 && ctx.measureText(t).width > w - 34) t = t.slice(0, -2).trim() + "…";
        if (ctx.measureText(t).width <= w - 30) ctx.fillText(t, x + w / 2, y + ALT / 2);
        ctx.restore();
      }
      if (sinal) { ctx.fillStyle = sinal; ctx.font = "700 16px Fraunces, Georgia, serif"; ctx.textAlign = "left"; ctx.textBaseline = "middle"; ctx.fillText(";", x + w + 6, y + ALT / 2); }
    }

    function texto(l1, l2) {
      var cx = W / 2, papel = cor("--papel", "#F4ECDD"), tinta = cor("--tinta", "#221D18");
      ctx.save(); ctx.font = "600 " + (estreito ? 22 : 26) + "px Fraunces, Georgia, serif";
      var lw = Math.max(ctx.measureText(l1).width, 200) + 40;
      ctx.fillStyle = papel; ctx.strokeStyle = tinta; ctx.lineWidth = 1.5;
      rr(cx - lw / 2, 76, lw, 68, 10); ctx.fill(); ctx.stroke();
      ctx.fillStyle = tinta; ctx.textAlign = "center"; ctx.textBaseline = "alphabetic"; ctx.fillText(l1, cx, 108);
      ctx.font = "500 14px system-ui, 'Segoe UI', sans-serif"; ctx.fillText(l2, cx, 130);
      ctx.restore();
    }

    function desenhar() {
      var madeira = cor("--madeira", "#6B4A2F"), tinta = cor("--tinta", "#221D18"), sinal = cor("--sinal", "#D19A2A");
      ctx.clearRect(0, 0, W, H);
      ctx.save(); ctx.translate(0, s.cam);

      /* mesa: tampo de madeira esfumado nas pontas */
      var g = ctx.createLinearGradient(0, 0, W, 0);
      g.addColorStop(0, "rgba(0,0,0,0)"); g.addColorStop(0.12, madeira); g.addColorStop(0.88, madeira); g.addColorStop(1, "rgba(0,0,0,0)");
      ctx.fillStyle = g; ctx.fillRect(0, CHAO, W, 14);
      ctx.globalAlpha = 0.35; ctx.fillRect(0, CHAO + 14, W, 32); ctx.globalAlpha = 1;

      s.pilha.forEach(function (l, i) { livro(l, l.x, CHAO - (i + 1) * ALT, l.w); });

      if (s.mov) {
        var y;
        if (s.modo === "parado") y = yTopo() - ALT - 54 + (calmo ? 0 : Math.sin(s.t * 2.2) * 5);
        else y = s.queda ? s.queda.y : yTopo() - ALT - 70;
        if (s.modo === "parado") {
          ctx.save(); var cx = s.mov.x + s.mov.w / 2; ctx.translate(cx, y + ALT / 2); ctx.rotate(calmo ? -0.05 : Math.sin(s.t * 1.6) * 0.05 - 0.04);
          livro(s.mov, -s.mov.w / 2, -ALT / 2, s.mov.w); ctx.restore();
        } else {
          /* sombra-guia de onde o livro vai cair */
          ctx.fillStyle = "rgba(0,0,0,.08)"; ctx.fillRect(s.mov.x, yTopo() - 4, s.mov.w, 4);
          livro(s.mov, s.mov.x, y, s.mov.w);
        }
      }

      s.caindo.forEach(function (c) {
        ctx.save(); ctx.translate(c.x + c.w / 2, c.y + ALT / 2); ctx.rotate(c.ang);
        livro(c.l, -c.w / 2, -ALT / 2, c.w); ctx.restore();
      });

      s.avisos.forEach(function (a) {
        ctx.globalAlpha = 1 - a.t; ctx.fillStyle = sinal; ctx.font = "italic 700 15px Fraunces, Georgia, serif"; ctx.textAlign = "center";
        ctx.fillText(a.txt, W / 2, a.y - 10 - a.t * 26); ctx.globalAlpha = 1;
      });
      ctx.restore();

      /* placar fixo no canto, como etiqueta de preço */
      if (s.modo !== "parado") {
        ctx.fillStyle = tinta; ctx.textAlign = "right"; ctx.textBaseline = "alphabetic";
        ctx.font = "600 30px Fraunces, Georgia, serif"; ctx.fillText(String(s.pontos), W - 16, 40);
        ctx.font = "500 12px system-ui, 'Segoe UI', sans-serif";
        ctx.fillText((s.pontos === 1 ? "livro" : "livros") + " · recorde " + recorde, W - 16, 58);
        ctx.textAlign = "left";
      }
      var de = toque ? "Toque" : "Espaço";
      if (s.modo === "caiu") texto(s.novoRecorde ? "Novo recorde: " + s.pontos + (s.pontos === 1 ? " livro" : " livros") + "!" : "Caiu! Ficou com " + s.pontos + (s.pontos === 1 ? " livro" : " livros"), de + " para empilhar de novo");
      else if (s.modo === "pausado") texto("Pausado", de + " para continuar");
    }

    var s = cenaParada();

    function passo(ts) {
      if (!document.body.contains(cv)) return;
      var dt = ultimo ? Math.min(0.05, (ts - ultimo) / 1000) : 0;
      ultimo = ts;
      if (!document.hidden) { atualizar(dt); desenhar(); }
      requestAnimationFrame(passo);
    }

    cv.addEventListener("pointerdown", function (e) { e.preventDefault(); acao(); });
    document.addEventListener("keydown", function (e) {
      var alvo = e.target;
      if (alvo && alvo !== cv && alvo.closest && alvo.closest("a, button, input, textarea, select")) return; /* não rouba links e botões */
      if (e.code === "Space" || e.key === " " || e.code === "ArrowDown") { e.preventDefault(); acao(); }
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
