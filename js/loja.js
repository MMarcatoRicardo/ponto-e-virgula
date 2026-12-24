/* Ponto e Vírgula; núcleo da loja: dados, tema, capas, lombadas, sacola e pedido.
   Para usar em outra livraria, troque dados/loja.json e dados/livros.json. */
(function () {
  "use strict";

  const CHAVE_SACOLA = "pev-sacola";
  let dados = null;

  /* ---------- dados ---------- */
  function carregar() {
    if (!dados) {
      dados = Promise.all([
        fetch("dados/loja.json").then(r => r.json()),
        fetch("dados/livros.json").then(r => r.json())
      ]).then(([loja, livros]) => {
        aplicarTema(loja);
        return { loja, livros, porId: Object.fromEntries(livros.map(l => [l.id, l])) };
      });
    }
    return dados;
  }

  function aplicarTema(loja) {
    const raiz = document.documentElement.style;
    Object.entries(loja.cores || {}).forEach(([k, v]) => raiz.setProperty("--" + k, v));
    document.querySelectorAll("[data-loja='nome']").forEach(el => { el.textContent = loja.nome; });
    document.querySelectorAll("[data-loja='sinal']").forEach(el => { el.textContent = loja.sinal; });
    document.querySelectorAll("[data-loja='frase']").forEach(el => { el.textContent = loja.frase; });
    document.querySelectorAll("[data-loja='endereco']").forEach(el => { el.textContent = loja.endereco; });
    document.querySelectorAll("[data-loja='horario']").forEach(el => { el.textContent = loja.horario; });
    document.querySelectorAll("[data-loja='cidade']").forEach(el => { el.textContent = loja.cidade; });
  }

  const real = v => "R$ " + v.toFixed(2).replace(".", ",");
  const esc = s => String(s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

  /* ---------- capa em SVG (cada livro ganha uma "edição da casa") ---------- */
  function quebrar(titulo, max) {
    const linhas = []; let atual = "";
    titulo.split(" ").forEach(p => {
      if ((atual + " " + p).trim().length > max && atual) { linhas.push(atual); atual = p; }
      else atual = (atual + " " + p).trim();
    });
    if (atual) linhas.push(atual);
    return linhas;
  }

  function motivo(nome, c) {
    const o = `fill="none" stroke="${c}" stroke-width="3" stroke-linecap="round"`;
    switch (nome) {
      case "olho": return `<path d="M30 200 Q100 130 170 200 Q100 270 30 200Z" ${o}/><circle cx="100" cy="200" r="26" fill="${c}"/><circle cx="92" cy="192" r="6" fill="currentColor" opacity=".5"/>` +
        [0, 1, 2].map(i => `<path d="M20 ${252 + i * 10} q20 -8 40 0 t40 0 t40 0 t40 0 t40 0" ${o} opacity=".55"/>`).join("");
      case "pontos": { let s = ""; for (let y = 0; y < 6; y++) for (let x = 0; x < 7; x++) if (!(x === 3 && y === 2)) s += `<circle cx="${28 + x * 24}" cy="${140 + y * 22}" r="${y === 2 && x === 4 ? 7 : 3.5}" fill="${c}"/>`; return s + `<path d="M88 184 l24 0" ${o}/>`; }
      case "espiral": { let d = "M100 200"; for (let a = 0; a < 26; a += .25) { const r = 3 + a * 2.6; d += ` L${(100 + r * Math.cos(a)).toFixed(1)} ${(200 + r * Math.sin(a)).toFixed(1)}`; } return `<path d="${d}" ${o}/>`; }
      case "batatas": return [[60, 230, 34, 22, -10], [130, 236, 30, 20, 15], [96, 196, 32, 21, 5], [70, 170, 20, 14, -20], [138, 182, 22, 15, 25]]
        .map(([x, y, rx, ry, r]) => `<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" transform="rotate(${r} ${x} ${y})" fill="${c}"/><circle cx="${x - 8}" cy="${y - 4}" r="2" fill="currentColor" opacity=".4"/>`).join("");
      case "janelas": { let s = ""; for (let y = 0; y < 4; y++) for (let x = 0; x < 5; x++) s += `<rect x="${24 + x * 32}" y="${140 + y * 30}" width="22" height="20" rx="2" ${(x * 3 + y * 5) % 4 === 0 ? `fill="${c}"` : o}/>`; return s + `<path d="M14 262 H186" ${o}/>`; }
      case "ondas": return [0, 1, 2, 3, 4, 5].map(i => `<path d="M0 ${150 + i * 20} q25 -14 50 0 t50 0 t50 0 t50 0" ${o} opacity="${1 - i * .12}"/>`).join("");
      case "estrelas": { const e = (x, y, r) => `<path d="M${x} ${y - r} Q${x} ${y} ${x + r} ${y} Q${x} ${y} ${x} ${y + r} Q${x} ${y} ${x - r} ${y} Q${x} ${y} ${x} ${y - r}Z" fill="${c}"/>`; return e(100, 196, 34) + e(44, 160, 9) + e(156, 150, 12) + e(160, 240, 7) + e(40, 246, 11) + e(70, 220, 5) + e(136, 210, 5); }
      case "bandeira": return `<path d="M100 140 L176 200 L100 260 L24 200Z" ${o}/><circle cx="100" cy="200" r="30" fill="${c}"/><path d="M70 196 Q100 184 130 204" stroke="currentColor" stroke-width="4" fill="none" opacity=".45"/>`;
      case "colunas": return `<path d="M30 150 H170 L100 128Z" fill="${c}"/>` + [44, 78, 112, 146].map(x => `<rect x="${x}" y="156" width="10" height="92" fill="${c}"/>`).join("") + `<rect x="26" y="250" width="148" height="8" fill="${c}"/>`;
      case "folhas": return [[60, 210, -30], [100, 180, 0], [140, 214, 30], [84, 246, -60], [124, 248, 60]].map(([x, y, r]) =>
        `<g transform="rotate(${r} ${x} ${y})"><path d="M${x} ${y - 34} Q${x + 22} ${y} ${x} ${y + 34} Q${x - 22} ${y} ${x} ${y - 34}Z" fill="${c}"/><path d="M${x} ${y - 30} V${y + 30}" stroke="currentColor" stroke-width="2" opacity=".35"/></g>`).join("");
      case "velas": return [[56, 190, 70], [100, 170, 90], [144, 200, 60]].map(([x, y, h]) =>
        `<rect x="${x - 10}" y="${y}" width="20" height="${h}" fill="${c}"/><path d="M${x} ${y - 26} Q${x + 10} ${y - 10} ${x} ${y - 4} Q${x - 10} ${y - 10} ${x} ${y - 26}Z" fill="${c}"/>`).join("") + `<path d="M20 262 H180" ${o}/>`;
      case "losangos": { let s = ""; for (let y = 0; y < 4; y++) for (let x = 0; x < 5; x++) s += `<path d="M${28 + x * 36 + (y % 2) * 18} ${140 + y * 32} l14 14 l-14 14 l-14 -14Z" ${(x + y) % 3 ? o : `fill="${c}"`}/>`; return s; }
      case "lua": return `<path d="M120 140 A60 60 0 1 0 120 260 A46 46 0 1 1 120 140Z" fill="${c}"/>` + [[150, 160], [160, 236], [44, 152]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="3" fill="${c}"/>`).join("");
      case "gemeos": return `<circle cx="78" cy="200" r="46" ${o}/><circle cx="122" cy="200" r="46" ${o}/><path d="M100 162 A46 46 0 0 1 100 238 A46 46 0 0 1 100 162Z" fill="${c}"/>`;
      case "arcos": return [70, 56, 42, 28, 14].map((r, i) => `<path d="M${100 - r} 260 A${r} ${r} 0 0 1 ${100 + r} 260" ${o} ${i === 2 ? `stroke-width="8"` : ""}/>`).join("") + `<path d="M16 260 H184" ${o}/>`;
      case "sacas": return [[60, 226], [100, 226], [140, 226], [80, 186], [120, 186], [100, 148]].map(([x, y]) =>
        `<rect x="${x - 20}" y="${y - 18}" width="40" height="36" rx="10" fill="${c}"/><path d="M${x - 10} ${y - 6} h20 M${x - 10} ${y + 2} h20" stroke="currentColor" stroke-width="2" opacity=".35"/>`).join("");
      case "sol": return `<circle cx="100" cy="206" r="34" fill="${c}"/>` + Array.from({ length: 14 }, (_, i) => { const a = i / 14 * Math.PI * 2; return `<path d="M${(100 + 44 * Math.cos(a)).toFixed(1)} ${(206 + 44 * Math.sin(a)).toFixed(1)} L${(100 + 64 * Math.cos(a)).toFixed(1)} ${(206 + 64 * Math.sin(a)).toFixed(1)}" ${o} stroke-width="5"/>`; }).join("");
      case "rio": return `<path d="M40 132 C140 150 40 186 120 200 S60 240 150 270" ${o} stroke-width="14" opacity=".9"/>` + [[50, 230], [160, 170], [150, 236]].map(([x, y]) => `<path d="M${x} ${y} l10 -26 l10 26Z" fill="${c}"/>`).join("");
      case "correntes": return [[44, 200], [78, 200], [130, 200], [164, 200]].map(([x, y], i) => `<ellipse cx="${x}" cy="${y}" rx="20" ry="12" ${o} stroke-width="6" ${i === 2 ? `transform="rotate(-25 ${x} ${y})"` : ""}/>`).join("") + `<path d="M98 188 l6 -8 M108 214 l6 8" ${o}/>`;
      case "sertao": return `<circle cx="140" cy="168" r="22" fill="${c}"/><path d="M10 250 H190" ${o}/><path d="M64 250 V176 M64 206 H46 V188 M64 216 H82 V196" ${o} stroke-width="9"/><path d="M120 250 V214 M120 228 H132 V218" ${o} stroke-width="6"/>`;
      case "verme": return `<path d="M30 230 C60 160 90 270 120 200 S170 150 176 180" ${o} stroke-width="9"/><circle cx="176" cy="180" r="7" fill="${c}"/>` + [[50, 160], [150, 250], [90, 150]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="4" ${o}/>`).join("");
      case "ilha": return `<path d="M40 238 Q100 196 160 238Z" fill="${c}"/><path d="M100 222 Q96 186 104 160" ${o} stroke-width="5"/><path d="M104 160 q-26 -4 -36 14 M104 160 q24 -8 38 8 M104 160 q-6 -20 -26 -24 M104 160 q12 -20 32 -18" ${o}/>` +
        [0, 1].map(i => `<path d="M14 ${250 + i * 12} q22 -8 44 0 t44 0 t44 0 t44 0" ${o} opacity=".6"/>`).join("");
      default: return "";
    }
  }

  function capaSVG(l) {
    const f = l.capa.fundo, c = l.capa.tinta;
    const max = l.titulo.length > 22 ? 13 : 11;
    const linhas = quebrar(l.titulo, max);
    const maior = Math.max(...linhas.map(s => s.length));
    const tam = Math.min(30, Math.round(168 / (maior * .56)));
    const t = linhas.map((s, i) => `<tspan x="18" dy="${i ? tam * 1.05 : 0}">${esc(s)}</tspan>`).join("");
    return `<svg viewBox="0 0 200 300" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="Capa de ${esc(l.titulo)}, de ${esc(l.autor)}" style="color:${f}">
<rect width="200" height="300" fill="${f}"/>
<rect x="10" y="10" width="180" height="280" fill="none" stroke="${c}" stroke-width="1" opacity=".5"/>
<text x="18" y="${36 + tam * .8}" fill="${c}" font-family="Fraunces, Georgia, serif" font-weight="650" font-size="${tam}">${t}</text>
<g>${motivo(l.capa.motivo, c)}</g>
<text x="18" y="282" fill="${c}" font-family="Literata, Georgia, serif" font-style="italic" font-size="11">${esc(l.autor)}</text>
<text x="182" y="284" fill="${c}" font-family="Fraunces, Georgia, serif" font-weight="700" font-size="20" text-anchor="end">;</text>
</svg>`;
  }

  const capaHTML = l => `<div class="capa">${capaSVG(l)}</div>`;

  function lombadaHTML(l) {
    const larg = Math.round(26 + l.paginas / 18);
    const alt = 168 + (l.id.length * 7 % 34);
    return `<button type="button" class="lombada" data-id="${l.id}" style="--cor:${l.capa.fundo};--tinta-lombada:${l.capa.tinta};--larg:${Math.min(larg, 54)}px;--alt:${alt}px"
      aria-label="${esc(l.titulo)}, de ${esc(l.autor)}. Tirar da estante"><span class="titulo-lombada">${esc(l.titulo)}</span><span class="sinal-lombada">;</span></button>`;
  }

  /* ---------- recado ---------- */
  let tRecado;
  function recado(msg) {
    let el = document.querySelector(".recado");
    if (!el) { el = document.createElement("div"); el.className = "recado"; el.setAttribute("role", "status"); document.body.appendChild(el); }
    el.textContent = msg; el.classList.add("visivel");
    clearTimeout(tRecado); tRecado = setTimeout(() => el.classList.remove("visivel"), 2600);
  }

  /* ---------- sacola ---------- */
  const lerSacola = () => { try { return JSON.parse(localStorage.getItem(CHAVE_SACOLA)) || {}; } catch (e) { return {}; } };
  const gravarSacola = s => localStorage.setItem(CHAVE_SACOLA, JSON.stringify(s));
  const contar = s => Object.values(s).reduce((a, b) => a + b, 0);

  function atualizarContador() {
    const n = contar(lerSacola());
    document.querySelectorAll(".botao-sacola .conta").forEach(el => { el.textContent = n; el.toggleAttribute("data-zero", n === 0); });
    document.querySelectorAll(".botao-sacola").forEach(b => b.setAttribute("aria-label", `Sacola ${n} ${n === 1 ? "livro" : "livros"}`));
  }

  function voar(origem) {
    const alvo = [...document.querySelectorAll(".botao-sacola")].find(b => b.offsetParent);
    if (!origem || !alvo || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const a = origem.getBoundingClientRect(), b = alvo.getBoundingClientRect();
    const clone = origem.cloneNode(true);
    clone.classList.add("voando");
    Object.assign(clone.style, { left: a.left + "px", top: a.top + "px", width: a.width + "px", height: a.height + "px", margin: 0 });
    document.body.appendChild(clone);
    requestAnimationFrame(() => {
      const dx = b.left + b.width / 2 - (a.left + a.width / 2), dy = b.top + b.height / 2 - (a.top + a.height / 2);
      clone.style.transform = `translate(${dx}px, ${dy}px) scale(${Math.max(.08, 28 / a.width)}) rotate(-20deg)`;
      clone.style.opacity = ".6";
    });
    setTimeout(() => { clone.remove(); alvo.classList.remove("pulo"); void alvo.offsetWidth; alvo.classList.add("pulo"); }, 720);
  }

  async function adicionar(id, origem) {
    const { porId } = await carregar();
    const s = lerSacola(); s[id] = (s[id] || 0) + 1; gravarSacola(s);
    voar(origem);
    setTimeout(atualizarContador, origem ? 650 : 0);
    recado(`"${porId[id].titulo}" foi para a sacola`);
    if (gaveta && gaveta.classList.contains("aberta")) desenharSacola();
  }

  function mudar(id, delta) {
    const s = lerSacola(); s[id] = (s[id] || 0) + delta;
    if (s[id] <= 0) delete s[id];
    gravarSacola(s); atualizarContador(); desenharSacola();
  }

  /* gaveta */
  let gaveta, ultimoFoco, etapa = "itens";
  const icone = {
    sacola: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round" aria-hidden="true"><path d="M5 8h14l-1 13H6L5 8Z"/><path d="M9 8V6a3 3 0 0 1 6 0v2"/><path d="M10.5 14.5h3" stroke-linecap="round"/></svg>`,
    x: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg>`
  };

  function ecobagSVG(n) {
    const nivel = Math.min(n, 8) / 8;
    const h = 66 * nivel, y = 106 - h;
    return `<svg viewBox="0 0 100 112" aria-hidden="true">
      <path d="M34 34 C34 6 66 6 66 34" fill="none" stroke="var(--tinta)" stroke-width="4"/>
      <clipPath id="sacoClip"><path d="M16 34 H84 L90 106 H10Z"/></clipPath>
      <path d="M16 34 H84 L90 106 H10Z" fill="var(--papel-3)" stroke="var(--tinta)" stroke-width="3" stroke-linejoin="round"/>
      <g clip-path="url(#sacoClip)"><rect class="enchimento" x="0" y="${y}" width="100" height="${h + 2}" fill="var(--destaque)" opacity=".85"/>
      ${n ? Array.from({ length: Math.min(n, 8) }, (_, i) => `<rect x="${18 + (i % 4) * 17}" y="${y - 10 + (i > 3 ? 12 : 0)}" width="12" height="22" rx="1" fill="var(--sinal)" transform="rotate(${(i * 23 % 20) - 10} ${24 + (i % 4) * 17} ${y})"/>`).join("") : ""}</g>
      <text x="50" y="78" text-anchor="middle" font-family="Fraunces, serif" font-weight="700" font-size="22" fill="var(--tinta)">;</text>
    </svg>`;
  }

  function montarGaveta() {
    gaveta = document.createElement("aside");
    gaveta.className = "gaveta"; gaveta.id = "sacola";
    gaveta.setAttribute("role", "dialog"); gaveta.setAttribute("aria-modal", "true"); gaveta.setAttribute("aria-labelledby", "sacola-titulo");
    gaveta.innerHTML = `<div class="gaveta-topo"><h2 id="sacola-titulo">Sua sacola</h2><button type="button" class="fechar" data-fechar-sacola aria-label="Fechar a sacola">${icone.x}</button></div>
      <div class="gaveta-corpo" tabindex="-1"></div><div class="gaveta-pe"></div>`;
    document.body.appendChild(gaveta);
    gaveta.addEventListener("click", e => {
      const b = e.target.closest("button"); if (!b) return;
      if (b.hasAttribute("data-fechar-sacola")) fecharSacola();
      else if (b.dataset.mais) mudar(b.dataset.mais, 1);
      else if (b.dataset.menos) mudar(b.dataset.menos, -1);
      else if (b.dataset.tirar) { const s = lerSacola(); delete s[b.dataset.tirar]; gravarSacola(s); atualizarContador(); desenharSacola(); }
      else if (b.dataset.etapa) { etapa = b.dataset.etapa; desenharSacola(); gaveta.querySelector(".gaveta-corpo").scrollTop = 0; }
    });
    gaveta.addEventListener("submit", enviarPedido);
    gaveta.addEventListener("input", e => {
      const campo = e.target.closest(".campo.invalido");
      if (campo && e.target.value.trim().length >= (e.target.minLength > 0 ? e.target.minLength : 1)) { campo.classList.remove("invalido"); e.target.removeAttribute("aria-invalid"); }
    });
    gaveta.addEventListener("change", e => { if (e.target.name === "entrega") { desenharTotais(); alternarEndereco(); } });
    document.addEventListener("keydown", e => {
      if (e.key === "Escape" && gaveta.classList.contains("aberta")) fecharSacola();
      if (e.key === "Tab" && gaveta.classList.contains("aberta")) prenderFoco(e, gaveta);
    });
  }

  function prenderFoco(e, caixa) {
    const f = [...caixa.querySelectorAll("button, a[href], input, select, textarea")].filter(x => !x.disabled && x.offsetParent);
    if (!f.length) return;
    if (e.shiftKey && document.activeElement === f[0]) { e.preventDefault(); f[f.length - 1].focus(); }
    else if (!e.shiftKey && document.activeElement === f[f.length - 1]) { e.preventDefault(); f[0].focus(); }
  }

  function abrirSacola() {
    ultimoFoco = document.activeElement; etapa = "itens";
    desenharSacola(); gaveta.classList.add("aberta");
    document.body.style.overflow = "hidden";
    setTimeout(() => gaveta.querySelector(".fechar").focus(), 50);
  }
  function fecharSacola() {
    gaveta.classList.remove("aberta"); document.body.style.overflow = "";
    if (ultimoFoco) ultimoFoco.focus();
  }

  function valorEntrega(loja) {
    const m = gaveta.querySelector("input[name=entrega]:checked");
    return m ? (loja.entrega[m.value] || 0) : 0;
  }
  function subtotal(livrosPorId) {
    return Object.entries(lerSacola()).reduce((a, [id, q]) => a + (livrosPorId[id] ? livrosPorId[id].preco * q : 0), 0);
  }
  async function desenharTotais() {
    const { loja, porId } = await carregar();
    const sub = subtotal(porId), ent = valorEntrega(loja);
    const el = gaveta.querySelector("[data-total]"); if (el) el.textContent = real(sub + ent);
    const ce = gaveta.querySelector("[data-comanda-entrega]"); if (ce) ce.textContent = ent ? real(ent) : "grátis";
    const ct = gaveta.querySelector("[data-comanda-total]"); if (ct) ct.textContent = real(sub + ent);
  }
  function alternarEndereco() {
    const m = gaveta.querySelector("input[name=entrega]:checked");
    const bloco = gaveta.querySelector("[data-bloco-endereco]");
    if (bloco) { const precisa = m && m.value !== "retirada"; bloco.hidden = !precisa; bloco.querySelector("input").required = precisa; }
  }

  async function desenharSacola() {
    const { loja, porId } = await carregar();
    const s = lerSacola(), n = contar(s);
    const corpo = gaveta.querySelector(".gaveta-corpo"), pe = gaveta.querySelector(".gaveta-pe");
    const itens = Object.entries(s).filter(([id]) => porId[id]);
    const sub = subtotal(porId);
    gaveta.querySelector("#sacola-titulo").textContent = etapa === "itens" ? "Sua sacola" : etapa === "pedido" ? "Fechar pedido" : "Pedido pronto";

    if (!n) {
      etapa = "itens";
      corpo.innerHTML = `<div class="ecobag">${ecobagSVG(0)}<p>A ecobag está vazia.</p></div>
        <div class="vazia"><p>Que tal começar pela estante? Puxe uma lombada e veja se o livro é para você.</p>
        <a class="botao" href="catalogo">Ver o catálogo</a></div>`;
      pe.innerHTML = ""; pe.hidden = true; return;
    }
    pe.hidden = false;

    if (etapa === "itens") {
      corpo.innerHTML = `<div class="ecobag">${ecobagSVG(n)}<p><strong>${n} ${n === 1 ? "livro" : "livros"}</strong> na ecobag.<br>${n < 3 ? "Ainda cabe mais um." : n < 8 ? "Ela já está pesando." : "Cheia! Ainda bem que é de lona."}</p></div>
        <ul class="itens">${itens.map(([id, q]) => { const l = porId[id]; return `<li class="item">${capaHTML(l)}
          <div><h3>${esc(l.titulo)}</h3><div class="autor">${esc(l.autor)}</div>
          <div class="qtd" role="group" aria-label="Quantidade de ${esc(l.titulo)}"><button type="button" data-menos="${id}" aria-label="Tirar um">−</button><span aria-live="polite">${q}</span><button type="button" data-mais="${id}" aria-label="Pôr mais um">+</button></div></div>
          <div><div class="valor">${real(l.preco * q)}</div><button type="button" class="tirar" data-tirar="${id}">tirar</button></div></li>`; }).join("")}</ul>`;
      pe.innerHTML = `<div class="linha-total"><span>Subtotal</span><strong>${real(sub)}</strong></div>
        <button type="button" class="botao quente" data-etapa="pedido">Fechar pedido</button>`;
    } else if (etapa === "pedido") {
      const op = (v, rot, desc) => `<label class="opcao"><input type="radio" name="entrega" value="${v}" ${v === "retirada" ? "checked" : ""}> <span>${rot}<br><small>${desc}</small></span><span class="preco-opcao">${loja.entrega[v] ? real(loja.entrega[v]) : "grátis"}</span></label>`;
      corpo.innerHTML = `<form class="form-pedido" novalidate id="form-pedido">
        <div class="comanda" aria-label="Resumo do pedido"><div class="cab"><strong>${esc(loja.nome)}${esc(loja.sinal)}</strong>comanda de pedido</div>
          ${itens.map(([id, q]) => `<div class="l"><span>${q}× ${esc(porId[id].titulo)}</span><span>${real(porId[id].preco * q)}</span></div>`).join("")}
          <div class="l"><span>entrega</span><span data-comanda-entrega>grátis</span></div>
          <div class="l tot"><span>TOTAL</span><span data-comanda-total>${real(sub)}</span></div></div>
        <div class="campo"><label for="p-nome">Seu nome</label><input id="p-nome" name="nome" autocomplete="name" required minlength="2" maxlength="60"><div class="erro">Diga como podemos te chamar.</div></div>
        <fieldset class="campo"><legend>Como o livro chega até você</legend><div class="opcoes">
          ${op("retirada", "Retirar na loja", esc(loja.horario))}${op("motoboy", "Motoboy", "Mesmo dia, em " + esc(loja.cidade))}${op("correios", "Correios", "De 3 a 8 dias úteis")}</div></fieldset>
        <div class="campo" data-bloco-endereco hidden><label for="p-end">Endereço de entrega</label><input id="p-end" name="endereco" autocomplete="street-address" maxlength="140"><div class="erro">Precisamos do endereço para entregar.</div></div>
        <div class="campo"><label for="p-obs">Observação <small>(opcional)</small></label><textarea id="p-obs" name="obs" rows="2" maxlength="200" placeholder="É presente? Quer dedicatória no marcador?"></textarea></div>
      </form>`;
      pe.innerHTML = `<div class="linha-total"><span>Total</span><strong data-total>${real(sub)}</strong></div>
        <button type="submit" form="form-pedido" class="botao quente">Montar mensagem do pedido</button>
        <button type="button" class="botao vazado pequeno" data-etapa="itens" style="margin-top:10px">Voltar para a sacola</button>`;
      desenharTotais();
    }
  }

  async function enviarPedido(e) {
    e.preventDefault();
    const form = e.target, { loja, porId } = await carregar();
    let ok = true;
    form.querySelectorAll(".campo input[required]").forEach(i => {
      const valido = i.value.trim().length >= (i.minLength > 0 ? i.minLength : 1);
      i.closest(".campo").classList.toggle("invalido", !valido);
      i.setAttribute("aria-invalid", !valido);
      if (!valido && ok) { i.focus(); ok = false; }
    });
    if (!ok) return;
    const d = Object.fromEntries(new FormData(form));
    const s = lerSacola(), ent = loja.entrega[d.entrega] || 0, sub = subtotal(porId);
    const nomes = { retirada: "Retirar na loja", motoboy: "Motoboy", correios: "Correios" };
    const msg = [`Olá, ${loja.nome}${loja.sinal} Quero fazer um pedido:`, "",
      ...Object.entries(s).filter(([id]) => porId[id]).map(([id, q]) => `• ${q}× ${porId[id].titulo} (${porId[id].autor}): ${real(porId[id].preco * q)}`),
      "", `Entrega: ${nomes[d.entrega]}${ent ? " (" + real(ent) + ")" : ""}`, d.endereco ? `Endereço: ${d.endereco.trim()}` : null,
      `Total: ${real(sub + ent)}`, "", `Nome: ${d.nome.trim()}`, d.obs && d.obs.trim() ? `Obs.: ${d.obs.trim()}` : null].filter(x => x !== null).join("\n");
    etapa = "pronto";
    const corpo = gaveta.querySelector(".gaveta-corpo"), pe = gaveta.querySelector(".gaveta-pe");
    gaveta.querySelector("#sacola-titulo").textContent = "Pedido pronto";
    const link = linkZap(loja, msg);
    corpo.innerHTML = `<p style="margin-top:18px">É esta a mensagem que vai para o WhatsApp da livraria:</p>
      <div class="balao-zap">${esc(msg)}</div>
      ${link ? "" : `<p class="aviso-demo">${AVISO_DEMO}</p>`}`;
    pe.innerHTML = link
      ? `<a class="botao quente" href="${link}" target="_blank" rel="noopener">Enviar pelo WhatsApp</a>`
      : `<button type="button" class="botao quente" data-copiar="${esc(msg)}">Copiar a mensagem</button>`;
    pe.innerHTML += `<button type="button" class="botao vazado pequeno" data-etapa="pedido" style="margin-top:10px">Corrigir o pedido</button>`;
    corpo.scrollTop = 0;
  }

  /* ---------- mensagem pronta para o WhatsApp (pedido, assinatura, clube, contato) ---------- */
  const AVISO_DEMO = "<strong>Esta é uma livraria de demonstração.</strong> Numa livraria de verdade, o botão abaixo abre o WhatsApp dela com a mensagem pronta. Basta cadastrar o número da loja.";
  function linkZap(loja, msg) {
    const numero = String(loja.whatsapp || "").replace(/\D/g, "");
    return numero ? `https://wa.me/${numero}?text=${encodeURIComponent(msg)}` : null;
  }
  /* devolve o balão com a mensagem e o botão certo: abrir o WhatsApp (loja com número) ou copiar (demo) */
  function mensagemPronta(loja, msg, rotulo) {
    const link = linkZap(loja, msg);
    return `<div class="balao-zap">${esc(msg)}</div>
      ${link ? `<a class="botao quente" href="${link}" target="_blank" rel="noopener">${esc(rotulo || "Enviar pelo WhatsApp")}</a>`
        : `<p class="aviso-demo">${AVISO_DEMO}</p><button type="button" class="botao quente" data-copiar="${esc(msg)}">Copiar a mensagem</button>`}`;
  }
  document.addEventListener("click", e => {
    const b = e.target.closest("[data-copiar]"); if (!b) return;
    const ok = () => recado("Mensagem copiada");
    if (navigator.clipboard) navigator.clipboard.writeText(b.dataset.copiar).then(ok, () => recado("Não deu para copiar; selecione o texto do balão"));
  });

  /* ---------- livro na mão (modal da capa que abre) ---------- */
  let veu;
  async function abrirNaMao(id, origem) {
    const { porId } = await carregar(); const l = porId[id];
    if (!veu) {
      veu = document.createElement("div"); veu.className = "veu";
      veu.innerHTML = `<div class="na-mao" role="dialog" aria-modal="true" aria-labelledby="mao-titulo"></div>`;
      document.body.appendChild(veu);
      veu.addEventListener("click", e => {
        if (e.target === veu || e.target.closest("[data-fechar-mao]")) fecharNaMao();
        const add = e.target.closest("[data-adicionar]");
        if (add) { adicionar(add.dataset.adicionar, veu.querySelector(".capa-mini .capa")); }
      });
      document.addEventListener("keydown", e => {
        if (!veu.classList.contains("aberto")) return;
        if (e.key === "Escape") fecharNaMao();
        if (e.key === "Tab") prenderFoco(e, veu);
      });
    }
    ultimoFoco = origem || document.activeElement;
    const caixa = veu.querySelector(".na-mao");
    caixa.innerHTML = `<button type="button" class="fechar" data-fechar-mao aria-label="Devolver à estante">${icone.x}</button>
      <div class="livro-aberto">
        <div class="folha-rosto">
          <div class="capa-mini">${capaHTML(l)}</div>
          <span class="miudo">${esc(l.genero)} · ${esc(l.movimento)} · ${l.ano}</span>
          <h2 id="mao-titulo">${esc(l.titulo)}</h2>
          <div class="autor">${esc(l.autor)}</div>
          <p>${esc(l.sinopse)}</p>
          <div class="preco">${real(l.preco)}</div>
          <div class="acoes">
            <button type="button" class="botao quente" data-adicionar="${l.id}">Pôr na sacola</button>
            <a class="botao vazado" href="livro?id=${l.id}">${l.trecho ? "Ler o começo" : "Ver o livro"}</a>
          </div>
        </div>
        <div class="tampa">${capaHTML(l)}<div class="verso"></div></div>
      </div>`;
    veu.classList.add("aberto"); document.body.style.overflow = "hidden";
    const livro = caixa.querySelector(".livro-aberto");
    const reduzir = matchMedia("(prefers-reduced-motion: reduce)").matches;
    setTimeout(() => livro.classList.add("abre"), reduzir ? 0 : 380);
    setTimeout(() => { livro.classList.add("fim"); caixa.querySelector("[data-adicionar]").focus(); }, reduzir ? 20 : 1400);
  }
  function fecharNaMao() {
    veu.classList.remove("aberto"); document.body.style.overflow = "";
    if (ultimoFoco) ultimoFoco.focus();
  }

  /* ---------- topo ---------- */
  function montarTopo() {
    const b = document.querySelector(".abrir-menu"), m = document.querySelector(".menu");
    if (b && m) b.addEventListener("click", () => {
      const aberto = m.classList.toggle("aberto"); b.setAttribute("aria-expanded", aberto);
    });
    document.querySelectorAll(".botao-sacola").forEach(x => x.addEventListener("click", abrirSacola));
    atualizarContador();
  }

  document.addEventListener("DOMContentLoaded", () => { montarGaveta(); montarTopo(); carregar(); });
  window.addEventListener("storage", e => { if (e.key === CHAVE_SACOLA) atualizarContador(); });

  window.Loja = { carregar, aplicarTema, capaSVG, capaHTML, lombadaHTML, real, esc, adicionar, abrirSacola, abrirNaMao, recado, mensagemPronta, prenderFoco };
})();
