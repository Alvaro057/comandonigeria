// Celebración al completar una colección.
import { $, esc, crown, packArt, loadPhotos, sound, calm } from "./ui.js";
import { sparks } from "./pack.js";
export function celebrate(list, hues) {
  if (!list.length) return; const k = list[0], el = document.createElement("div"); el.id = "party"; el.tabIndex = -1; el.setAttribute("role", "dialog"); el.setAttribute("aria-modal", "true"); el.setAttribute("aria-label", "Colección completada");
  const hue = hues.get(k.id) ?? 275; el.style.setProperty("--k", `hsl(${hue} 80% 62%)`);
  el.innerHTML = `<canvas></canvas><div class="sglow"></div><div class="pbody"><div class="ppack">${packArt(k.cover, k.name, hues.get(k.id) ?? null)}${crown("pcrown")}</div><p>Colección completada</p><h2>${esc(k.name)}</h2><p class="pwin">+3 sobres de colección</p></div><button class="btn big">${list.length > 1 ? "Siguiente" : "¡Qué grande!"}</button>`;
  document.body.append(el); el.focus({ preventScroll: true }); loadPhotos(el);
  const fx = sparks($("canvas", el)), b = $(".ppack", el).getBoundingClientRect(), x = b.left + b.width / 2, y = b.top + b.height / 2;
  sound.reveal(5); sound.boom?.(0.8); navigator.vibrate?.([40, 60, 90]);
  if (!calm()) [0, 420, 900].forEach((t, i) => setTimeout(() => { if (!el.isConnected) return; fx.ring(x, y, i % 2 ? "#ffffff" : "#ffd467", 8); fx.burst(x + (i - 1) * 60, y - i * 20, ["#ffd467", "#fff", getComputedStyle(el).getPropertyValue("--k")], 70, 1); }, t));
  const bye = () => { el.classList.add("bye"); document.removeEventListener("keydown", key); setTimeout(() => { el.remove(); celebrate(list.slice(1), hues); }, 350); }, key = (e) => e.key === "Escape" && bye();
  document.addEventListener("keydown", key); $(".btn", el).onclick = bye;
}
