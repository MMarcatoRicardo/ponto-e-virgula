/* Resenhas: fichas de leitura pregadas no mural; a sua ganha carimbo e fica guardada no navegador. */
(async function () {
  "use strict";
  const { livros, porId } = await Loja.carregar();
  const e = Loja.esc;
  const CHAVE = "pev-resenhas";
  const meses = ["jan", "fev", "mar", "abr", "mai", "jun", "jul", "ago", "set", "out", "nov", "dez"];
  const isoLocal = d => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
  const diasAtras = n => { const d = new Date(); d.setDate(d.getDate() - n); return isoLocal(d); };

  /* fichas da casa (leitores fictícios, como a livraria) */
  const daCasa = [
    { livro: "memorias-postumas", nome: "Rafael", nota: 5, titulo: "O defunto mais engraçado", texto: "Um narrador morto que debocha de tudo, inclusive de quem está lendo. Os capítulos são curtos: li no ônibus, um por ponto.", dias: 4 },
    { livro: "ursula", nome: "Beatriz", nota: 5, titulo: "Devia ser muito mais lido", texto: "Um dos primeiros romances escritos por uma mulher negra no Brasil, e quase ninguém conhece. A história da Preta Susana me acompanhou a semana inteira.", dias: 11 },
    { livro: "dom-casmurro", nome: "Marina", nota: 5, titulo: "Capitu continua um mistério", texto: "Li na escola e reli agora. Cada vez que leio mudo de opinião sobre Capitu, e acho que é isso que faz o livro durar tanto.", dias: 19 },
    { livro: "o-alienista", nome: "Lucas", nota: 4, titulo: "Cabe numa tarde", texto: "Curto e certeiro. O final vira tudo de cabeça para baixo e deixa a pergunta: quem decide quem é normal?", dias: 26 },
    { livro: "o-cortico", nome: "Joaquim", nota: 4, titulo: "Barulhento como um cortiço", texto: "Muita gente, muita briga, muito calor. Terminei com a sensação de ter morado lá uma semana. Algumas partes envelheceram mal, vale ler sabendo disso.", dias: 34 },
    { livro: "iracema", nome: "Teresa", nota: 3, titulo: "Prosa que quer ser poesia", texto: "A linguagem cansa no começo; depois vira música. Li alguns trechos em voz alta e funcionou melhor do que lendo em silêncio.", dias: 47 }
  ].map((r, i) => ({ ...r, id: "casa-" + i, data: diasAtras(r.dias), casa: true }));

  const lerMinhas = () => { try { return JSON.parse(localStorage.getItem(CHAVE)) || []; } catch (x) { return []; } };
  const gravarMinhas = l => localStorage.setItem(CHAVE, JSON.stringify(l));
  const todas = () => [...lerMinhas(), ...daCasa].filter(r => porId[r.livro]);

  const mural = document.getElementById("mural"), vazio = document.getElementById("mural-vazio");
  const filtro = document.getElementById("filtro"), resumo = document.getElementById("resumo");
  const opcoes = [...livros].sort((a, b) => a.titulo.localeCompare(b.titulo, "pt")).map(l => `<option value="${l.id}">${e(l.titulo)}</option>`).join("");
  filtro.insertAdjacentHTML("beforeend", opcoes);
  document.getElementById("r-livro").insertAdjacentHTML("beforeend", opcoes);
  const pedido = new URLSearchParams(location.search).get("livro");
  if (pedido && porId[pedido]) { filtro.value = pedido; document.getElementById("r-livro").value = pedido; }

  const estrelas = n => "★".repeat(n) + "☆".repeat(5 - n);
  const dataCarimbo = iso => { const [a, m, d] = iso.split("-"); return `${+d} ${meses[+m - 1]} ${a}`; };
  const giro = id => ((id.split("").reduce((a, c) => a + c.charCodeAt(0), 0) % 7) - 3) * .5;

  const fichaHTML = (r, nova) => {
    const l = porId[r.livro];
    return `<li class="ficha-r${nova ? " recem" : ""}${r.casa ? "" : " minha"}" style="--giro:${giro(r.id)}deg" data-id="${e(r.id)}">
      <span class="tacha" aria-hidden="true"></span>
      <div class="ficha-cab"><span>ficha de leitura</span><span>${e(l.genero)}</span></div>
      <a class="livro-ficha" href="livro?id=${l.id}"><span class="lombadinha" style="--cor:${l.capa.fundo}" aria-hidden="true"></span><span><strong>${e(l.titulo)}</strong><em>${e(l.autor)}</em></span></a>
      <h3>${e(r.titulo)}</h3>
      <p class="texto-ficha">${e(r.texto)}</p>
      <div class="ficha-pe-r"><span class="leitor">${e(r.nome)}</span>
        <span class="carimbo" aria-label="Nota ${r.nota} de 5, lido em ${dataCarimbo(r.data)}"><span>${estrelas(r.nota)}</span><span>lido · ${dataCarimbo(r.data)}</span></span></div>
      ${r.casa ? "" : `<button type="button" class="tirar-ficha" data-tirar="${e(r.id)}">tirar do mural</button>`}
    </li>`;
  };

  function desenhar(novaId) {
    const lista = todas().filter(r => !filtro.value || r.livro === filtro.value);
    mural.innerHTML = lista.map(r => fichaHTML(r, r.id === novaId)).join("");
    vazio.hidden = lista.length > 0;
    const media = lista.length ? lista.reduce((a, r) => a + r.nota, 0) / lista.length : 0;
    resumo.textContent = lista.length
      ? `${lista.length} ${lista.length === 1 ? "ficha" : "fichas"}${filtro.value ? ` de ${porId[filtro.value].titulo}` : " no mural"} · nota média ${media.toFixed(1).replace(".", ",")} de 5`
      : "";
    document.getElementById("numero-ficha").textContent = String(todas().length + 1).padStart(4, "0");
  }

  filtro.addEventListener("change", () => {
    history.replaceState(null, "", filtro.value ? `?livro=${filtro.value}` : location.pathname);
    if (filtro.value) document.getElementById("r-livro").value = filtro.value;
    desenhar();
  });
  mural.addEventListener("click", ev => {
    const b = ev.target.closest("[data-tirar]"); if (!b) return;
    gravarMinhas(lerMinhas().filter(r => r.id !== b.dataset.tirar));
    desenhar(); Loja.recado("Ficha tirada do mural");
  });

  /* ---------- escrever ---------- */
  const form = document.getElementById("form-resenha");
  const regras = {
    livro: v => !!porId[v], nome: v => v.trim().length >= 2, titulo: v => v.trim().length >= 4,
    texto: v => v.trim().length >= 20, nota: v => +v >= 1 && +v <= 5
  };
  const valor = nome => { const f = form.elements[nome]; return f instanceof RadioNodeList ? f.value : f.value; };
  function conferir(nome, marcar) {
    const ok = regras[nome](valor(nome));
    const campo = (nome === "nota" ? form.querySelector(".nota-campo") : form.elements[nome].closest(".campo"));
    if (marcar || ok) campo.classList.toggle("invalido", !ok);
    return ok;
  }
  form.addEventListener("input", ev => { if (ev.target.name && regras[ev.target.name]) conferir(ev.target.name, false); });
  form.addEventListener("change", ev => { if (ev.target.name && regras[ev.target.name]) conferir(ev.target.name, false); });

  form.addEventListener("submit", ev => {
    ev.preventDefault();
    let primeiro = null;
    ["livro", "nome", "nota", "titulo", "texto"].forEach(n => { if (!conferir(n, true) && !primeiro) primeiro = n; });
    if (primeiro) { (primeiro === "nota" ? form.querySelector("#n5") : form.elements[primeiro]).focus(); return; }
    const r = {
      id: "minha-" + Date.now(), livro: valor("livro"), nome: valor("nome").trim(), nota: +valor("nota"),
      titulo: valor("titulo").trim(), texto: valor("texto").trim(), data: isoLocal(new Date())
    };
    gravarMinhas([r, ...lerMinhas()]);
    const reduzir = matchMedia("(prefers-reduced-motion: reduce)").matches;
    const carimbo = form.querySelector(".carimbo-grande");
    carimbo.innerHTML = `<span>${estrelas(r.nota)}</span><span>lido · ${dataCarimbo(r.data)}</span>`;
    form.classList.add("carimbando");
    setTimeout(() => {
      form.classList.remove("carimbando");
      filtro.value = ""; history.replaceState(null, "", location.pathname);
      desenhar(r.id);
      form.reset();
      const nova = mural.querySelector(".recem");
      nova.scrollIntoView({ block: "center", behavior: reduzir ? "auto" : "smooth" });
      nova.setAttribute("tabindex", "-1"); nova.focus({ preventScroll: true });
      Loja.recado(`Obrigado, ${r.nome}! Sua ficha está no mural.`);
    }, reduzir ? 0 : 1100);
  });

  desenhar();
  if (location.hash === "#escrever") setTimeout(() => document.getElementById("r-livro").focus({ preventScroll: true }), 300);
})();
