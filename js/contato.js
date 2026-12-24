/* Contato: o cartão-postal. Ao postar, o carimbo marca o selo, o cartão vira e a mensagem fica pronta. */
(async function () {
  "use strict";
  const { loja } = await Loja.carregar();
  const meses = ["jan", "fev", "mar", "abr", "mai", "jun", "jul", "ago", "set", "out", "nov", "dez"];
  const form = document.getElementById("form-contato"), postal = document.getElementById("postal");
  const pronto = document.getElementById("contato-pronto"), carimbo = document.getElementById("carimbo-postal");
  const reduzir = matchMedia("(prefers-reduced-motion: reduce)").matches;
  document.getElementById("placa-postal").textContent = loja.nome + loja.sinal;

  const regras = { mensagem: v => v.trim().length >= 10, nome: v => v.trim().length >= 2 };
  const conferir = (nome, marcar) => {
    const el = form.elements[nome], ok = regras[nome](el.value);
    if (marcar || ok) { el.closest(".campo").classList.toggle("invalido", !ok); el.setAttribute("aria-invalid", !ok); }
    return ok;
  };
  form.addEventListener("input", ev => { if (regras[ev.target.name]) conferir(ev.target.name, false); });

  form.addEventListener("submit", ev => {
    ev.preventDefault();
    const okMsg = conferir("mensagem", true), okNome = conferir("nome", true);
    if (!okMsg) { form.elements.mensagem.focus(); return; }
    if (!okNome) { form.elements.nome.focus(); return; }
    const d = new Date(), cidade = (loja.cidade || "").split("/")[0].toUpperCase();
    carimbo.innerHTML = `<span>${cidade}</span><strong>${d.getDate()} ${meses[d.getMonth()].toUpperCase()}</strong><span>${d.getFullYear()}</span>`;
    const assunto = form.elements.assunto.value, nome = form.elements.nome.value.trim();
    const msg = [`Olá, ${loja.nome}${loja.sinal}`, "", `Assunto: ${assunto}`, form.elements.mensagem.value.trim(), "", `${nome}`].join("\n");
    postal.classList.add("carimbado");
    setTimeout(() => postal.classList.add("virado"), reduzir ? 0 : 700);
    setTimeout(() => {
      pronto.innerHTML = `<p><strong>Cartão postado, ${Loja.esc(nome.split(" ")[0])}.</strong> Agora é só mandar:</p>
        ${Loja.mensagemPronta(loja, msg, "Enviar pelo WhatsApp")}
        <button type="button" class="botao vazado pequeno" id="outro-postal">Escrever outro cartão</button>`;
      pronto.hidden = false;
      pronto.querySelector("p").setAttribute("tabindex", "-1"); pronto.querySelector("p").focus();
    }, reduzir ? 0 : 1500);
  });

  pronto.addEventListener("click", ev => {
    if (!ev.target.closest("#outro-postal")) return;
    postal.classList.remove("virado", "carimbado"); pronto.hidden = true; form.reset();
    setTimeout(() => form.elements.mensagem.focus(), reduzir ? 0 : 700);
  });
})();
