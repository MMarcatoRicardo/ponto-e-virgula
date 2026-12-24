/* Sobre: número de títulos do acervo e o comparador antes × depois (régua ou arrastando na imagem). */
(async function () {
  "use strict";
  const regua = document.getElementById("regua"), antes = document.getElementById("lado-antes"), divisa = document.getElementById("divisa");
  const quadro = antes.parentElement;
  const mover = v => {
    v = Math.max(0, Math.min(100, v));
    regua.value = v;
    antes.style.clipPath = `inset(0 ${100 - v}% 0 0)`;
    divisa.style.left = v + "%";
  };
  regua.addEventListener("input", () => mover(+regua.value));
  let arrastando = false;
  const porPonteiro = ev => { const r = quadro.getBoundingClientRect(); mover((ev.clientX - r.left) / r.width * 100); };
  quadro.addEventListener("pointerdown", ev => { arrastando = true; quadro.setPointerCapture(ev.pointerId); porPonteiro(ev); });
  quadro.addEventListener("pointermove", ev => { if (arrastando) porPonteiro(ev); });
  quadro.addEventListener("pointerup", () => { arrastando = false; });
  quadro.addEventListener("pointercancel", () => { arrastando = false; });
  mover(50);

  const { livros } = await Loja.carregar();
  document.getElementById("n-titulos").textContent = livros.length;
})();
