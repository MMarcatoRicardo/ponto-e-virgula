/* Mais vendidos: os cinco primeiros viram pilhas no balcão (altura = vendas); o resto vai para o caderno. */
(async function () {
  "use strict";
  const { livros } = await Loja.carregar();
  const e = Loja.esc;
  const meses = ["janeiro", "fevereiro", "março", "abril", "maio", "junho", "julho", "agosto", "setembro", "outubro", "novembro", "dezembro"];
  const mes = meses[new Date().getMonth()];
  document.getElementById("mes").textContent = `de ${mes}`;
  document.title = `Mais vendidos de ${mes}; Ponto e Vírgula`;

  const pilhas = document.getElementById("pilhas"), linhas = document.getElementById("linhas"), totais = document.getElementById("totais");
  const generos = document.getElementById("generos");
  const reduzir = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const iconeSacola = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round" aria-hidden="true"><path d="M5 8h14l-1 13H6L5 8Z"/><path d="M9 8V6a3 3 0 0 1 6 0v2"/><path d="M12 12v5M9.5 14.5h5" stroke-linecap="round"/></svg>`;
  const POR_LIVRO = 26; // cada livro deitado na pilha vale ~26 exemplares vendidos
  let genero = new URLSearchParams(location.search).get("genero") || "";

  const lista = ["", ...new Set(livros.map(l => l.genero))];
  generos.innerHTML = lista.map(g => `<button type="button" class="ficha" data-g="${e(g)}" aria-pressed="${g === genero}">${g ? e(g) : "Todos"}</button>`).join("");
  generos.addEventListener("click", ev => {
    const b = ev.target.closest(".ficha"); if (!b) return;
    genero = b.dataset.g;
    generos.querySelectorAll(".ficha").forEach(x => x.setAttribute("aria-pressed", x === b));
    history.replaceState(null, "", genero ? `?genero=${encodeURIComponent(genero)}` : location.pathname);
    desenhar();
  });

  /* um livro deitado: a cor é a da capa, com um leve vaivém para a pilha não ficar reta demais */
  const deitado = (l, i) => {
    const desvio = ((i * 37 + l.id.length * 11) % 13) - 6;
    const larg = 78 + ((i * 29 + l.paginas) % 18);
    return `<span class="deitado" style="--cor:${l.capa.fundo};--tinta-l:${l.capa.tinta};--desvio:${desvio}px;--larg:${larg}%;--i:${i}"></span>`;
  };

  function desenhar() {
    const ranking = livros.filter(l => !genero || l.genero === genero).sort((a, b) => b.vendasMes - a.vendasMes);
    const topo = ranking.slice(0, 5), resto = ranking.slice(5);

    pilhas.innerHTML = topo.map((l, i) => {
      const n = Math.max(2, Math.round(l.vendasMes / POR_LIVRO));
      return `<li class="pilha" style="--n:${n}">
        <button type="button" class="pegar" data-id="${l.id}">
          <span class="oculto">${i + 1}º lugar: ${e(l.titulo)}, ${l.vendasMes} exemplares. Pegar o livro</span>
          <span class="etiqueta-pos" aria-hidden="true">${i + 1}º</span>
          <span class="capa-topo" aria-hidden="true">${Loja.capaHTML(l)}</span>
          <span class="monte" aria-hidden="true">${Array.from({ length: n }, (_, k) => deitado(l, k)).join("")}</span>
        </button>
        <div class="legenda-pilha"><strong>${e(l.titulo)}</strong><span>${e(l.autor)}</span><span class="vendas">${l.vendasMes} exemplares</span></div>
      </li>`;
    }).join("");
    pilhas.removeAttribute("aria-busy");
    pilhas.classList.remove("montada");
    if (!reduzir) requestAnimationFrame(() => requestAnimationFrame(() => pilhas.classList.add("montada")));
    else pilhas.classList.add("montada");

    linhas.innerHTML = resto.length ? resto.map((l, i) => `<li class="linha-venda">
        <span class="pos">${i + 6}º</span>
        <span class="lombadinha" style="--cor:${l.capa.fundo}" aria-hidden="true"></span>
        <a class="quem" href="livro?id=${l.id}"><strong>${e(l.titulo)}</strong> <span>${e(l.autor)}</span></a>
        <span class="pontilhado" aria-hidden="true"></span>
        <span class="qtd-venda">${l.vendasMes}</span>
        <button type="button" class="por-na-sacola" data-sacola="${l.id}" aria-label="Pôr ${e(l.titulo)} na sacola" title="Pôr na sacola">${iconeSacola}</button>
      </li>`).join("") : `<li class="linha-vazia">Só esses ${topo.length} no gênero ${e(genero)}. O resto do caderno está em branco.</li>`;

    const soma = ranking.reduce((a, l) => a + l.vendasMes, 0);
    const porGenero = {};
    ranking.forEach(l => { porGenero[l.genero] = (porGenero[l.genero] || 0) + l.vendasMes; });
    const generoTop = Object.entries(porGenero).sort((a, b) => b[1] - a[1])[0];
    totais.innerHTML = `<span><strong>${soma.toLocaleString("pt-BR")}</strong> exemplares em ${mes}</span>` +
      (genero ? "" : `<span>gênero que mais saiu: <strong>${e(generoTop[0])}</strong></span>`) +
      `<span>maior pilha: <strong>${e(topo[0].titulo)}</strong></span>`;
  }

  pilhas.addEventListener("click", ev => {
    const b = ev.target.closest(".pegar"); if (!b) return;
    Loja.abrirNaMao(b.dataset.id, b);
  });
  linhas.addEventListener("click", ev => {
    const b = ev.target.closest("[data-sacola]"); if (b) Loja.adicionar(b.dataset.sacola, b);
  });

  desenhar();
})();
