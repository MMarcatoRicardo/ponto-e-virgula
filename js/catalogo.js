/* Catálogo: busca sem acento, gênero, movimento, ordem e filtro "dá para folhear". O estado fica no endereço. */
(async function () {
  "use strict";
  const { livros } = await Loja.carregar();
  const $ = id => document.getElementById(id);
  const sem = s => s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
  const url = new URLSearchParams(location.search);
  const estado = { q: url.get("q") || "", genero: url.get("genero") || "", movimento: url.get("movimento") || "", ordem: url.get("ordem") || "vendidos", trecho: url.get("trecho") === "1" };

  const generos = [...new Set(livros.map(l => l.genero))];
  const movimentos = [...new Set(livros.map(l => l.movimento))].sort();
  $("generos").innerHTML = [["", "Todos", livros.length], ...generos.map(g => [g, g, livros.filter(l => l.genero === g).length])]
    .map(([v, r, n]) => `<button type="button" class="ficha" data-genero="${v}" aria-pressed="${estado.genero === v}">${r}<small>${n}</small></button>`).join("");
  $("movimento").insertAdjacentHTML("beforeend", movimentos.map(m => `<option>${m}</option>`).join(""));
  $("busca").value = estado.q; $("movimento").value = estado.movimento; $("ordem").value = estado.ordem; $("so-trecho").checked = estado.trecho;

  const top3 = [...livros].sort((a, b) => b.vendasMes - a.vendasMes).slice(0, 3).map(l => l.id);
  const iconeSacola = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round" aria-hidden="true"><path d="M5 8h14l-1 13H6L5 8Z"/><path d="M9 8V6a3 3 0 0 1 6 0v2"/><path d="M12 12v5M9.5 14.5h5" stroke-linecap="round"/></svg>`;

  function marcar(texto, q) {
    const e = Loja.esc(texto); if (!q) return e;
    const i = sem(texto).indexOf(sem(q)); if (i < 0) return e;
    return Loja.esc(texto.slice(0, i)) + "<mark>" + Loja.esc(texto.slice(i, i + q.length)) + "</mark>" + Loja.esc(texto.slice(i + q.length));
  }

  function desenhar() {
    const q = estado.q.trim();
    let lista = livros.filter(l =>
      (!q || sem(l.titulo + " " + l.autor).includes(sem(q))) &&
      (!estado.genero || l.genero === estado.genero) &&
      (!estado.movimento || l.movimento === estado.movimento) &&
      (!estado.trecho || l.trecho));
    const ordens = { vendidos: (a, b) => b.vendasMes - a.vendasMes, menor: (a, b) => a.preco - b.preco, maior: (a, b) => b.preco - a.preco, antigos: (a, b) => a.ano - b.ano, az: (a, b) => a.titulo.localeCompare(b.titulo, "pt") };
    lista.sort(ordens[estado.ordem] || ordens.vendidos);

    $("prateleira").innerHTML = lista.map(l => `<li class="livro-em-pe">
        <a class="link-capa" href="livro?id=${l.id}" tabindex="-1" aria-hidden="true">${Loja.capaHTML(l)}${top3.includes(l.id) ? `<span class="selo">mais vendido</span>` : ""}</a>
        <h2><a href="livro?id=${l.id}">${marcar(l.titulo, q)}</a></h2>
        <div class="autor">${marcar(l.autor, q)} · ${l.ano}</div>
        <div class="rodape-livro"><span class="preco">${Loja.real(l.preco)}</span>
          <button type="button" class="por-na-sacola" data-id="${l.id}" aria-label="Pôr ${Loja.esc(l.titulo)} na sacola" title="Pôr na sacola">${iconeSacola}</button></div>
      </li>`).join("");
    $("nada").hidden = lista.length > 0;
    const filtrado = q || estado.genero || estado.movimento || estado.trecho;
    $("resumo").textContent = filtrado
      ? `${lista.length} de ${livros.length} livros${q ? ` com "${q}"` : ""}.`
      : `${livros.length} clássicos brasileiros, todos em domínio público e em edições da casa.`;
    document.querySelectorAll(".ficha").forEach(b => b.setAttribute("aria-pressed", b.dataset.genero === estado.genero));

    const p = new URLSearchParams();
    if (q) p.set("q", q); if (estado.genero) p.set("genero", estado.genero); if (estado.movimento) p.set("movimento", estado.movimento);
    if (estado.ordem !== "vendidos") p.set("ordem", estado.ordem); if (estado.trecho) p.set("trecho", "1");
    history.replaceState(null, "", location.pathname + (p.toString() ? "?" + p : ""));
  }

  let t;
  $("busca").addEventListener("input", e => { clearTimeout(t); t = setTimeout(() => { estado.q = e.target.value; desenhar(); }, 120); });
  $("generos").addEventListener("click", e => { const b = e.target.closest(".ficha"); if (b) { estado.genero = b.dataset.genero; desenhar(); } });
  $("movimento").addEventListener("change", e => { estado.movimento = e.target.value; desenhar(); });
  $("ordem").addEventListener("change", e => { estado.ordem = e.target.value; desenhar(); });
  $("so-trecho").addEventListener("change", e => { estado.trecho = e.target.checked; desenhar(); });
  $("limpar").addEventListener("click", () => {
    Object.assign(estado, { q: "", genero: "", movimento: "", trecho: false });
    $("busca").value = ""; $("movimento").value = ""; $("so-trecho").checked = false; desenhar(); $("busca").focus();
  });
  $("prateleira").addEventListener("click", e => {
    const b = e.target.closest(".por-na-sacola"); if (!b) return;
    Loja.adicionar(b.dataset.id, b.closest(".livro-em-pe").querySelector(".capa"));
  });
  desenhar();
})();
