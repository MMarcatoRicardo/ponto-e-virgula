/* Página inicial: estante (puxar e embaralhar), começo do dia e troca de livraria ao vivo. */
(async function () {
  "use strict";
  const { loja, livros, porId } = await Loja.carregar();
  const estante = document.getElementById("estante");

  /* ---------- estante ---------- */
  const planta = `<svg class="enfeite-estante" viewBox="0 0 46 70" aria-hidden="true"><path d="M23 40 C10 30 6 14 14 6 C18 18 22 26 23 40Z M23 40 C34 28 40 16 34 4 C28 16 24 28 23 40Z M23 42 C12 40 2 34 2 24 C12 28 20 34 23 42Z" fill="#5F7F4E"/><path d="M10 42 H36 L32 68 H14Z" fill="#B5643C"/><path d="M8 40 H38 V46 H8Z" fill="#9C5232"/></svg>`;
  const aparador = `<svg class="enfeite-estante" viewBox="0 0 46 70" aria-hidden="true"><path d="M6 68 V20 Q6 8 18 8 H24 V60 H40 V68Z" fill="#2B2A28"/><text x="15" y="44" font-family="Fraunces, serif" font-weight="700" font-size="22" fill="#D19A2A">;</text></svg>`;
  const vagas = livros.map(l => `<div class="vaga">${Loja.lombadaHTML(l)}</div>`);
  vagas.splice(7, 0, `<div class="vaga">${planta}</div>`);
  vagas.splice(16, 0, `<div class="vaga">${aparador}</div>`);
  estante.innerHTML = vagas.join("");
  estante.removeAttribute("aria-busy");
  estante.querySelectorAll(".lombada").forEach((b, i) => { if (i === 5 || i === 13) b.classList.add("inclinada"); });

  estante.addEventListener("click", e => {
    const b = e.target.closest(".lombada"); if (!b) return;
    b.classList.add("puxada");
    setTimeout(() => { Loja.abrirNaMao(b.dataset.id, b); }, 260);
    setTimeout(() => b.classList.remove("puxada"), 1400);
  });

  /* "Não sei o que ler": a estante se embaralha (FLIP) e um livro salta */
  const reduzir = matchMedia("(prefers-reduced-motion: reduce)").matches;
  document.getElementById("sortear").addEventListener("click", () => {
    const itens = [...estante.children];
    const antes = new Map(itens.map(el => [el, el.getBoundingClientRect()]));
    for (let i = itens.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [itens[i], itens[j]] = [itens[j], itens[i]]; }
    estante.classList.add("embaralhando");
    itens.forEach(el => estante.appendChild(el));
    if (!reduzir) itens.forEach(el => {
      const a = antes.get(el), d = el.getBoundingClientRect();
      el.style.transition = "none";
      el.style.transform = `translate(${a.left - d.left}px, ${a.top - d.top}px)`;
    });
    requestAnimationFrame(() => requestAnimationFrame(() => itens.forEach((el, i) => {
      el.style.transition = `transform .7s cubic-bezier(.5,0,.2,1) ${i * 12}ms`;
      el.style.transform = "";
    })));
    const lombadas = estante.querySelectorAll(".lombada");
    const escolhida = lombadas[Math.floor(Math.random() * lombadas.length)];
    setTimeout(() => {
      estante.classList.remove("embaralhando");
      escolhida.scrollIntoView({ block: "nearest", behavior: reduzir ? "auto" : "smooth" });
      escolhida.classList.add("puxada");
      setTimeout(() => Loja.abrirNaMao(escolhida.dataset.id, escolhida), reduzir ? 0 : 650);
      setTimeout(() => escolhida.classList.remove("puxada"), 1800);
    }, reduzir ? 0 : 1000);
  });

  /* ---------- começo do dia ---------- */
  const comTrecho = livros.filter(l => l.trecho);
  const hoje = new Date();
  const diaDoAno = Math.floor((hoje - new Date(hoje.getFullYear(), 0, 0)) / 864e5);
  const l = comTrecho[diaDoAno % comTrecho.length];
  document.getElementById("comeco").innerHTML = `<div class="pagina">
      <p class="cap">${Loja.esc(l.trecho.titulo)}</p>
      <h3>${Loja.esc(l.titulo)}</h3><div class="autor">${Loja.esc(l.autor)}, ${l.ano}</div>
      ${l.trecho.paragrafos.map((p, i) => `<p${i ? "" : ' class="primeiro"'}>${Loja.esc(p)}</p>`).join("")}</div>`;
  const link = document.getElementById("comeco-link");
  link.href = `livro?id=${l.id}#ler`;
  link.textContent = `Continuar lendo ${l.titulo}`;

  /* ---------- e se fosse a sua livraria? ---------- */
  const amostras = [
    { ...loja },
    { nome: "Sebo do Largo", sinal: ".", frase: "Livro bom já passou por outras mãos", endereco: "Largo da Ordem, 12 · São Francisco (fictício)", horario: "Todos os dias, das 9h às 18h",
      cores: { papel: "#EEEBDD", tinta: "#1B2620", destaque: "#2E6A4C", sinal: "#C08A2B", madeira: "#4A3826" } },
    { nome: "Livraria Maré", sinal: "~", frase: "Leitura que chega como onda", endereco: "Av. Beira-Mar, 300 · Matinhos (fictício)", horario: "Quarta a domingo, das 11h às 20h",
      cores: { papel: "#E9F0F1", tinta: "#132739", destaque: "#1C6C88", sinal: "#E2785C", madeira: "#3D5465" } }
  ];
  /* cada amostra vira uma fachada de loja, pintada com as cores dela */
  const vitrine = livros.slice(0, 7).map((l, i) => `<rect x="${44 + i * 10}" y="${108 - (i % 3) * 4}" width="8" height="${26 + (i % 3) * 4}" fill="${l.capa.fundo}"/>`).join("");
  const fachada = a => {
    const c = a.cores, e = Loja.esc, tam = a.nome.length > 14 ? 13 : 15;
    const listras = Array.from({ length: 8 }, (_, i) => `<path d="M${8 + i * 18} 52 h18 v14 a9 9 0 0 1 -18 0Z" fill="${i % 2 ? c.papel : c.destaque}"/>`).join("");
    return `<svg viewBox="0 0 160 176" aria-hidden="true">
      <rect x="6" y="20" width="148" height="152" fill="${c.papel}" stroke="${c.tinta}" stroke-width="2"/>
      <rect x="6" y="20" width="148" height="30" fill="${c.tinta}"/>
      <text x="80" y="40" text-anchor="middle" font-family="Fraunces, serif" font-weight="700" font-size="${tam}" fill="${c.papel}">${e(a.nome)}<tspan fill="${c.sinal}">${e(a.sinal)}</tspan></text>
      ${listras}<path d="M8 52 H152" stroke="${c.tinta}" stroke-width="2"/>
      <rect x="18" y="84" width="96" height="66" fill="${c.madeira}"/>
      <rect class="luz" x="24" y="90" width="84" height="54" fill="#FFF3C4"/>
      <g>${vitrine}</g><rect x="24" y="134" width="84" height="4" fill="${c.madeira}"/>
      <rect x="122" y="84" width="26" height="88" fill="${c.madeira}"/><circle cx="142" cy="130" r="2.4" fill="${c.sinal}"/>
      <rect x="0" y="170" width="160" height="6" fill="${c.tinta}" opacity=".35"/>
    </svg>`;
  };
  const caixa = document.getElementById("amostras");
  caixa.innerHTML = amostras.map((a, i) => `<button type="button" class="amostra" aria-pressed="${i === 0}" data-i="${i}">
    ${fachada(a)}<span class="nome-amostra">${Loja.esc(a.nome)}</span><span class="frase-amostra">${Loja.esc(a.frase)}</span></button>`).join("");
  caixa.addEventListener("click", e => {
    const b = e.target.closest(".amostra"); if (!b || b.getAttribute("aria-pressed") === "true") return;
    const a = amostras[+b.dataset.i];
    caixa.querySelectorAll(".amostra").forEach(x => x.setAttribute("aria-pressed", x === b));
    document.body.classList.add("tema-trocando");
    Loja.aplicarTema(a);
    setTimeout(() => document.body.classList.remove("tema-trocando"), 700);
    Loja.recado(+b.dataset.i ? `Agora o site é da ${a.nome}. Recarregue para voltar.` : `De volta à ${a.nome}.`);
  });
})();
