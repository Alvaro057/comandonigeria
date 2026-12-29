// Pantalla quieta mientras se juega. En el iPhone no basta con el CSS: la página de debajo se arrastra,
// la barra de Safari sube y baja y el juego cambia de tamaño.
const over = document.getElementById("overlay"); let y = 0, on = false;
const inPlay = (t) => t instanceof Element && t.closest(".play");
// Lo que de verdad se desliza dentro de un juego (mazos, listas, deslizadores) sigue funcionando
const slides = (t) => {
  if (t.closest("input, select, textarea")) return true;
  for (let e = t; e && !e.classList.contains("play"); e = e.parentElement) {
    const s = getComputedStyle(e); if ((/auto|scroll/.test(s.overflowX) && e.scrollWidth > e.clientWidth + 1) || (/auto|scroll/.test(s.overflowY) && e.scrollHeight > e.clientHeight + 1)) return true;
  }
  return false;
};
const check = () => {
  const now = !!over.querySelector(":scope > .play"); if (now === on) return; on = now; const b = document.body;
  if (on) { y = scrollY; b.style.top = `${-y}px`; document.documentElement.classList.add("jugando"); }
  else { document.documentElement.classList.remove("jugando"); b.style.top = ""; scrollTo(0, y); }
};
export function quieta() {
  new MutationObserver(check).observe(over, { childList: true }); const hard = { passive: false };
  document.addEventListener("touchmove", (e) => { if (on && e.cancelable && (e.touches.length > 1 || (inPlay(e.target) && !slides(e.target)))) e.preventDefault(); }, hard);
  // Desde el borde, Safari vuelve a la página anterior; y al dejar el dedo quieto saca la lupa
  document.addEventListener("touchstart", (e) => { const t = e.target; if (on && e.cancelable && inPlay(t) && t.tagName === "CANVAS") e.preventDefault(); }, hard);
  for (const n of ["gesturestart", "gesturechange", "dblclick"]) document.addEventListener(n, (e) => { if (on) e.preventDefault(); }, hard);
}
