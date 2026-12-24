/* Página do livro: ficha, capa 3D que acompanha o mouse, leitor que vira páginas e estante relacionada. */
(async function () {
  "use strict";
  const { livros, porId } = await Loja.carregar();
  const $ = id => document.getElementById(id);
  const id = new URLSearchParams(location.search).get("id");
  const l = porId[id];
  const ficha = $("ficha");
  ficha.removeAttribute("aria-busy");

  if (!l) {
    ficha.innerHTML = `<div style="grid-column:1/-1;padding:40px 0"><h1>Este livro não está na estante<span class="sinal">;</span></h1>
      <p>Pode ter mudado de lugar. Procure no catálogo, que lá estão todos.</p><a class="botao" href="catalogo">Ir para o catálogo</a></div>`;
    document.querySelector(".mesma-estante").hidden = true;
    return;
  }

  /* ---------- ficha ---------- */
  document.title = `${l.titulo}, de ${l.autor} · Ponto e Vírgula; livraria`;
  document.querySelector('meta[name="description"]').setAttribute("content", l.sinopse);
  $("capa3d").innerHTML = Loja.capaHTML(l);
  $("capa3d").style.setProperty("--grossura", Math.round(14 + l.paginas / 14) + "px");
  $("l-meta").textContent = `${l.genero} · ${l.movimento} · ${l.ano}`;
  $("l-titulo").textContent = l.titulo;
  $("l-autor").innerHTML = `de <a href="catalogo?q=${encodeURIComponent(l.autor)}">${Loja.esc(l.autor)}</a>`;
  $("l-sinopse").textContent = l.sinopse;
  $("l-tecnica").innerHTML = [["Páginas", l.paginas], ["1ª edição", l.ano], ["Gênero", l.genero], ["Edição", "da casa"]]
    .map(([k, v]) => `<div><dt>${k}</dt><dd>${Loja.esc(v)}</dd></div>`).join("");
  $("l-preco").textContent = Loja.real(l.preco);
  $("l-sacola").addEventListener("click", () => Loja.adicionar(l.id, document.querySelector("#capa3d .capa")));

  const vitrine = document.querySelector(".vitrine"), capa3d = $("capa3d");
  if (matchMedia("(hover: hover)").matches) {
    vitrine.addEventListener("pointermove", e => {
      const r = vitrine.getBoundingClientRect();
      const x = (e.clientX - r.left) / r.width - .5, y = (e.clientY - r.top) / r.height - .5;
      capa3d.style.transform = `rotateY(${-22 + x * 30}deg) rotateX(${4 - y * 12}deg)`;
    });
    vitrine.addEventListener("pointerleave", () => { capa3d.style.transform = ""; });
  }

  /* ---------- leitor ---------- */
  const secaoLer = $("ler");
  if (!l.trecho) {
    $("l-ler").remove();
  } else {
    secaoLer.hidden = false;
    const texto = $("leitor-texto"), janela = document.querySelector(".leitor-janela"), folha = document.querySelector(".folha-virando");
    texto.innerHTML = `<p class="cap">${Loja.esc(l.trecho.titulo)}</p><h3>${Loja.esc(l.titulo)}</h3>` +
      l.trecho.paragrafos.map((p, i) => `<p${i ? "" : ' class="primeiro"'}>${Loja.esc(p)}</p>`).join("") +
      `<div class="fim-trecho"><span class="sinal" style="font:700 2.4rem var(--serif)">;</span><h4>Gostou do começo?</h4>
       <p>O resto da história está na edição da casa.</p>
       <button type="button" class="botao quente" data-fim-sacola>Pôr na sacola · ${Loja.real(l.preco)}</button><br>
       <small>Texto: <a href="${Loja.esc(l.trecho.fonte)}" target="_blank" rel="noopener">Wikisource</a>, domínio público.</small></div>`;
    texto.querySelector("[data-fim-sacola]").addEventListener("click", e => Loja.adicionar(l.id, document.querySelector("#capa3d .capa")));

    let pagina = 0, total = 1, porVez = 2, passo = 0;
    const reduzir = matchMedia("(prefers-reduced-motion: reduce)").matches;
    function medir() {
      const largura = janela.clientWidth;
      porVez = largura > 700 ? 2 : 1;
      const vao = porVez === 2 ? 92 : 40;
      const coluna = porVez === 2 ? (largura - vao) / 2 : largura;
      texto.style.columnWidth = coluna + "px"; texto.style.columnGap = vao + "px";
      texto.style.transform = "none";
      const paginas = Math.max(1, Math.round((texto.scrollWidth + vao) / (coluna + vao)));
      passo = porVez * (coluna + vao);
      total = Math.ceil(paginas / porVez);
      pagina = Math.min(pagina, total - 1);
      mostrar();
    }
    function mostrar() {
      texto.style.transform = `translateX(${-pagina * passo}px)`;
      const a = pagina * porVez + 1;
      $("pag").textContent = porVez === 2 ? `Páginas ${a}–${a + 1} de ${total * 2}` : `Página ${a} de ${total}`;
      $("ant").disabled = pagina === 0; $("prox").disabled = pagina >= total - 1;
    }
    function virar(d) {
      const nova = pagina + d; if (nova < 0 || nova >= total) return;
      if (reduzir) { pagina = nova; mostrar(); return; }
      folha.classList.remove("vai", "volta"); void folha.offsetWidth;
      folha.classList.add(d > 0 ? "vai" : "volta");
      setTimeout(() => { pagina = nova; mostrar(); }, 280);
      setTimeout(() => folha.classList.remove("vai", "volta"), 620);
    }
    $("prox").addEventListener("click", () => virar(1));
    $("ant").addEventListener("click", () => virar(-1));
    const leitor = $("leitor");
    leitor.addEventListener("keydown", e => {
      if (e.key === "ArrowRight") { e.preventDefault(); virar(1); }
      if (e.key === "ArrowLeft") { e.preventDefault(); virar(-1); }
    });
    let x0 = null;
    leitor.addEventListener("pointerdown", e => { x0 = e.clientX; });
    leitor.addEventListener("pointerup", e => { if (x0 === null) return; const dx = e.clientX - x0; x0 = null; if (Math.abs(dx) > 45) virar(dx < 0 ? 1 : -1); });
    let tr; addEventListener("resize", () => { clearTimeout(tr); tr = setTimeout(medir, 150); });
    document.fonts.ready.then(medir);
    medir();
    if (location.hash === "#ler") setTimeout(() => secaoLer.scrollIntoView({ behavior: "smooth" }), 200);
  }

  /* ---------- da mesma estante ---------- */
  const mesmos = livros.filter(x => x.id !== l.id && (x.movimento === l.movimento || x.autor === l.autor));
  const outros = livros.filter(x => x.id !== l.id && !mesmos.includes(x));
  const lista = [...mesmos, ...outros].slice(0, 10);
  $("titulo-mesma").textContent = mesmos.length ? `Da mesma estante: ${l.movimento}` : "Outros da estante";
  const mesma = $("mesma");
  mesma.closest(".mesma-estante").hidden = false;
  mesma.innerHTML = lista.map(x => `<div class="vaga">${Loja.lombadaHTML(x)}</div>`).join("");
  mesma.querySelectorAll(".lombada").forEach(b => b.setAttribute("aria-label", b.getAttribute("aria-label").replace("Tirar da estante", "Ver o livro")));
  mesma.addEventListener("click", e => {
    const b = e.target.closest(".lombada"); if (!b) return;
    b.classList.add("puxada");
    setTimeout(() => { location.href = "livro?id=" + b.dataset.id; }, 300);
  });
})();
