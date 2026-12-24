/* Assinatura: a caixa que abre, as caixas que já saíram e o pedido de assinatura. */
(async function () {
  "use strict";
  const { loja, livros } = await Loja.carregar();
  const e = Loja.esc, real = Loja.real;
  const precos = Object.assign({ mensal: 69.9, trimestral: 189.9 }, loja.assinatura);
  const meses = ["janeiro", "fevereiro", "março", "abril", "maio", "junho", "julho", "agosto", "setembro", "outubro", "novembro", "dezembro"];
  const reduzir = matchMedia("(prefers-reduced-motion: reduce)").matches;

  document.getElementById("preco-mensal").textContent = real(precos.mensal);
  document.querySelectorAll(".nome-caixa").forEach(t => {
    const ts = document.createElementNS("http://www.w3.org/2000/svg", "tspan");
    ts.setAttribute("fill", loja.cores.sinal); ts.textContent = loja.sinal;
    t.textContent = loja.nome; t.appendChild(ts);
  });

  /* ---------- abrir e fechar a caixa ---------- */
  const caixa = document.getElementById("caixa"), botao = document.getElementById("abrir-caixa"), lista = document.getElementById("na-caixa");
  botao.addEventListener("click", () => {
    const aberta = caixa.classList.toggle("aberta");
    lista.classList.toggle("mostrar", aberta);
    botao.setAttribute("aria-expanded", aberta);
    botao.textContent = aberta ? "Fechar a caixa" : "Abrir a caixa";
    if (aberta) caixa.parentElement.scrollIntoView({ block: "nearest", behavior: reduzir ? "auto" : "smooth" });
  });

  /* ---------- caixas anteriores: o livro de cada mês, e a deste ainda embrulhada ---------- */
  const hoje = new Date();
  const livroDoMes = (a, m) => livros[((a * 12 + m) * 5) % livros.length];
  const itens = [];
  for (let k = 4; k >= 0; k--) {
    const d = new Date(hoje.getFullYear(), hoje.getMonth() - k, 1);
    const l = livroDoMes(d.getFullYear(), d.getMonth());
    itens.push(k === 0
      ? `<li class="desta"><div class="embrulho" aria-hidden="true"><span>?</span></div><span class="mes-caixa">${meses[d.getMonth()]}</span><span class="titulo-caixa">surpresa até o dia 15</span></li>`
      : `<li><a href="livro?id=${l.id}"><span class="oculto">Caixa de ${meses[d.getMonth()]}: ${e(l.titulo)}</span><span aria-hidden="true">${Loja.capaHTML(l)}</span></a><span class="mes-caixa">${meses[d.getMonth()]}</span><span class="titulo-caixa">${e(l.titulo)}</span></li>`);
  }
  document.getElementById("anteriores").innerHTML = itens.join("");

  /* ---------- montar a assinatura ---------- */
  const economia = precos.mensal * 3 - precos.trimestral;
  document.getElementById("planos").innerHTML = `
    <label class="plano"><input type="radio" name="plano" value="mensal" checked><span><strong>Mensal</strong><small>uma caixa por mês</small></span><span class="preco-plano">${real(precos.mensal)}<small>/mês</small></span></label>
    <label class="plano"><input type="radio" name="plano" value="trimestral"><span><strong>Trimestral</strong><small>${economia > 0 ? `economiza ${real(economia)}` : "três caixas de uma vez"}</small></span><span class="preco-plano">${real(precos.trimestral)}<small>/3 meses</small></span></label>`;
  const movimentos = [...new Set(livros.map(l => l.movimento))];
  const gostos = document.getElementById("gostos");
  gostos.innerHTML = movimentos.map(m => `<button type="button" class="ficha" aria-pressed="false">${e(m)}</button>`).join("");
  gostos.addEventListener("click", ev => {
    const b = ev.target.closest(".ficha"); if (b) b.setAttribute("aria-pressed", b.getAttribute("aria-pressed") !== "true");
  });

  const form = document.getElementById("form-assinar"), pronto = document.getElementById("assinar-pronto");
  form.addEventListener("input", ev => {
    if (ev.target.id === "a-nome" && ev.target.value.trim().length >= 2) { ev.target.closest(".campo").classList.remove("invalido"); ev.target.removeAttribute("aria-invalid"); }
  });
  form.addEventListener("submit", ev => {
    ev.preventDefault();
    const nome = form.querySelector("#a-nome");
    const ok = nome.value.trim().length >= 2;
    nome.closest(".campo").classList.toggle("invalido", !ok); nome.setAttribute("aria-invalid", !ok);
    if (!ok) { nome.focus(); return; }
    const plano = form.querySelector("input[name=plano]:checked").value;
    const escolhidos = [...gostos.querySelectorAll("[aria-pressed=true]")].map(b => b.textContent);
    const obs = form.querySelector("#a-obs").value.trim();
    const msg = [`Olá, ${loja.nome}${loja.sinal} Quero assinar a caixa do mês.`, "",
      `Plano: ${plano === "mensal" ? `mensal (${real(precos.mensal)} por mês)` : `trimestral (${real(precos.trimestral)} a cada 3 meses)`}`,
      escolhidos.length ? `Gosto de: ${escolhidos.join(", ")}` : "Gosto de: podem me surpreender",
      obs ? `Para a curadoria: ${obs}` : null, `Nome: ${nome.value.trim()}`].filter(Boolean).join("\n");
    pronto.innerHTML = `<p><strong>Quase lá, ${e(nome.value.trim().split(" ")[0])}.</strong> É esta a mensagem que vai para a livraria:</p>
      ${Loja.mensagemPronta(loja, msg, "Assinar pelo WhatsApp")}
      <button type="button" class="botao vazado pequeno" id="corrigir">Corrigir</button>`;
    form.hidden = true; pronto.hidden = false;
    pronto.querySelector("p").setAttribute("tabindex", "-1"); pronto.querySelector("p").focus();
  });
  pronto.addEventListener("click", ev => {
    if (!ev.target.closest("#corrigir")) return;
    pronto.hidden = true; form.hidden = false; form.querySelector("#a-nome").focus();
  });
})();
