/* Clube do livro: livro do mês, encontros calculados pelo calendário e a mesa onde se reserva o lugar. */
(async function () {
  "use strict";
  const { loja, livros } = await Loja.carregar();
  const e = Loja.esc;
  const cfg = Object.assign({ diaSemana: 6, hora: "16h", lugares: 10 }, loja.clube);
  const meses = ["janeiro", "fevereiro", "março", "abril", "maio", "junho", "julho", "agosto", "setembro", "outubro", "novembro", "dezembro"];
  const dias = ["domingo", "segunda", "terça", "quarta", "quinta", "sexta", "sábado"];
  const CHAVE = "pev-clube";

  /* ---------- qual mês e quais encontros ---------- */
  const hoje = new Date(); hoje.setHours(0, 0, 0, 0);
  const encontrosDe = (ano, mes) => {
    const r = [];
    for (let d = new Date(ano, mes, 1); d.getMonth() === mes; d.setDate(d.getDate() + 1)) if (d.getDay() === cfg.diaSemana) r.push(new Date(d));
    return r;
  };
  let ano = hoje.getFullYear(), mes = hoje.getMonth();
  let datas = encontrosDe(ano, mes);
  if (datas.every(d => d < hoje)) { mes++; if (mes > 11) { mes = 0; ano++; } datas = encontrosDe(ano, mes); }
  const proximo = datas.find(d => d >= hoje);
  const comTrecho = livros.filter(l => l.trecho);
  const livro = comTrecho[(ano * 12 + mes) % comTrecho.length];
  const chaveMes = `${ano}-${mes}`;
  const dataCurta = d => `${dias[d.getDay()].slice(0, 3)}, ${d.getDate()} de ${meses[d.getMonth()].slice(0, 3)}`;
  const faltam = d => {
    const n = Math.round((d - hoje) / 864e5);
    return n === 0 ? "é hoje" : n === 1 ? "é amanhã" : `daqui a ${n} dias`;
  };

  /* ---------- livro do mês ---------- */
  document.getElementById("livro-mes").innerHTML = `
    <div class="capa-clube">${Loja.capaHTML(livro)}</div>
    <div>
      <p class="miudo">Clube do livro · ${meses[mes]} de ${ano}</p>
      <h1>${e(livro.titulo)}<span class="sinal">;</span></h1>
      <p class="autor">${e(livro.autor)}, ${livro.ano} · ${livro.paginas} páginas</p>
      <p>${e(livro.sinopse)}</p>
      <p class="proximo-destaque">Próximo encontro: <strong>${dataCurta(proximo)}, às ${e(cfg.hora)}</strong> (${faltam(proximo)}), na loja.</p>
      <div class="acoes-clube">
        <a class="botao quente" href="livro?id=${livro.id}#ler">Ler o começo agora</a>
        <a class="botao vazado" href="#titulo-mesa">Reservar meu lugar</a>
      </div>
    </div>`;
  document.title = `Clube do livro: ${livro.titulo}; Ponto e Vírgula`;

  /* ---------- folhinha do mês ---------- */
  const primeiro = new Date(ano, mes, 1).getDay(), total = new Date(ano, mes + 1, 0).getDate();
  const ehHoje = d => ano === hoje.getFullYear() && mes === hoje.getMonth() && d === hoje.getDate();
  const celulas = [];
  for (let i = 0; i < primeiro; i++) celulas.push(`<span></span>`);
  for (let d = 1; d <= total; d++) {
    const data = new Date(ano, mes, d), enc = datas.some(x => x.getDate() === d);
    const cls = [enc ? "encontro" : "", enc && data < hoje ? "foi" : "", proximo && proximo.getDate() === d ? "proximo" : "", ehHoje(d) ? "hoje" : ""].filter(Boolean).join(" ");
    celulas.push(`<span class="${cls}">${d}</span>`);
  }
  document.getElementById("folhinha").innerHTML = `<div class="argolas" aria-hidden="true"><i></i><i></i></div>
    <div class="folhinha-mes">${meses[mes]} <small>${ano}</small></div>
    <div class="folhinha-grade" aria-hidden="true">${["D", "S", "T", "Q", "Q", "S", "S"].map(x => `<b>${x}</b>`).join("")}${celulas.join("")}</div>
    <p class="folhinha-legenda"><span class="bolinha"></span> encontro do clube</p>`;

  /* ---------- encontros, com o livro dividido em partes ---------- */
  const partes = datas.length, porParte = Math.ceil(livro.paginas / partes);
  document.getElementById("regra-encontros").textContent = `Todo ${dias[cfg.diaSemana]} do mês, às ${cfg.hora}, na loja. ${partes} encontros, cada um com um pedaço do livro: dá umas ${Math.ceil(porParte / 7)} páginas por dia.`;
  document.getElementById("lista-encontros").innerHTML = datas.map((d, i) => {
    const de = i * porParte + 1, ate = Math.min(livro.paginas, (i + 1) * porParte);
    const estado = d < hoje ? "foi" : d === proximo ? "proximo" : "";
    return `<li class="${estado}">
      <span class="dia-enc"><strong>${d.getDate()}</strong>${meses[d.getMonth()].slice(0, 3)}</span>
      <span class="sobre-enc"><strong>${i === 0 ? "Começo" : i === partes - 1 ? "Final e conversa geral" : `Parte ${i + 1}`}</strong> · páginas ${de} a ${ate}</span>
      <span class="estado-enc">${estado === "foi" ? "já foi" : estado === "proximo" ? faltam(d) : `${dias[d.getDay()]}, ${e(cfg.hora)}`}</span>
    </li>`;
  }).join("");

  /* ---------- a mesa ---------- */
  const iniciais = ["M", "J", "A", "R", "L", "C", "T", "B", "D", "S"];
  const ocupados = Math.min(cfg.lugares - 2, 4 + ((ano * 12 + mes) * 7) % 4);
  const lerReserva = () => { try { const r = JSON.parse(localStorage.getItem(CHAVE)); return r && r.mes === chaveMes ? r : null; } catch (x) { return null; } };
  const mesa = document.getElementById("mesa");

  function desenharMesa(chegando) {
    const r = lerReserva(), n = cfg.lugares, cadeiras = [];
    for (let i = 0; i < n; i++) {
      const ang = (i / n) * Math.PI * 2 - Math.PI / 2, x = 160 + Math.cos(ang) * 122, y = 160 + Math.sin(ang) * 122;
      const dx = Math.cos(ang) * 40, dy = Math.sin(ang) * 40;
      const sou = r && i === ocupados, cheia = i < ocupados || sou;
      cadeiras.push(`<g class="cadeira${cheia ? " cheia" : ""}${sou ? " minha" : ""}${sou && chegando ? " chegando" : ""}" style="--dx:${dx.toFixed(1)}px;--dy:${dy.toFixed(1)}px">
        <circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="24"/>
        ${cheia ? `<text x="${x.toFixed(1)}" y="${(y + 6).toFixed(1)}" text-anchor="middle">${e(sou ? r.nome.trim()[0].toUpperCase() : iniciais[i])}</text>` : ""}
      </g>`);
    }
    mesa.innerHTML = `<svg viewBox="0 0 320 320">${cadeiras.join("")}
      <circle class="tampo" cx="160" cy="160" r="86"/><circle class="tampo-borda" cx="160" cy="160" r="78"/>
      <g transform="rotate(-8 160 150)">${Loja.capaSVG(livro).replace("<svg ", '<svg x="136" y="114" width="48" height="72" ')}</g>
      <g class="xicara"><ellipse cx="200" cy="196" rx="17" ry="7"/><path d="M188 180 h20 v10 a10 8 0 0 1 -20 0Z"/><path d="M208 183 a5 5 0 0 1 0 9" fill="none"/></g></svg>`;
    const livres = n - ocupados - (r ? 1 : 0);
    document.getElementById("mesa-resumo").textContent = r
      ? `A cadeira com o "${r.nome.trim()[0].toUpperCase()}" é sua. Ainda sobram ${livres} lugares em ${meses[mes]}.`
      : `${ocupados} leitores já sentaram. Sobram ${livres} lugares em ${meses[mes]}.`;
  }

  const form = document.getElementById("form-clube"), pronto = document.getElementById("clube-pronto");
  function mostrarPronto() {
    const r = lerReserva(); if (!r) { form.hidden = false; pronto.hidden = true; return; }
    const msg = [`Olá, ${loja.nome}${loja.sinal} Quero participar do clube do livro de ${meses[mes]}.`, "",
      `Livro: ${livro.titulo} (${livro.autor})`, `Meu primeiro encontro: ${dataCurta(proximo)}, às ${cfg.hora}`, `Nome: ${r.nome.trim()}`].join("\n");
    form.hidden = true; pronto.hidden = false;
    pronto.innerHTML = `<p class="reservado">Lugar reservado, <strong>${e(r.nome.trim())}</strong>. Falta só avisar a livraria:</p>
      ${Loja.mensagemPronta(loja, msg, "Confirmar pelo WhatsApp")}
      <button type="button" class="botao vazado pequeno" id="desistir">Desistir do lugar</button>`;
  }
  form.addEventListener("submit", ev => {
    ev.preventDefault();
    const i = form.querySelector("#c-nome"), ok = i.value.trim().length >= 2;
    i.closest(".campo").classList.toggle("invalido", !ok); i.setAttribute("aria-invalid", !ok);
    if (!ok) { i.focus(); return; }
    localStorage.setItem(CHAVE, JSON.stringify({ nome: i.value.trim(), mes: chaveMes }));
    desenharMesa(true); mostrarPronto();
    pronto.querySelector(".reservado").setAttribute("tabindex", "-1"); pronto.querySelector(".reservado").focus();
  });
  form.addEventListener("input", ev => {
    if (ev.target.value.trim().length >= 2) { ev.target.closest(".campo").classList.remove("invalido"); ev.target.removeAttribute("aria-invalid"); }
  });
  pronto.addEventListener("click", ev => {
    if (!ev.target.closest("#desistir")) return;
    localStorage.removeItem(CHAVE); desenharMesa(); mostrarPronto(); form.querySelector("input").focus();
    Loja.recado("Cadeira liberada");
  });

  desenharMesa(); mostrarPronto();
})();
