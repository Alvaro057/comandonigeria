// Decoración de Navidad. Se enciende y se apaga sola por fecha: hasta el 6 de enero incluido.
import { $, calm } from "./ui.js";

const now = new Date(), UNTIL = new Date(2027, 0, 7);
export const xmas = now < UNTIL;
const day = now.getMonth() * 100 + now.getDate();   // 1131 = 31 de diciembre
export const greeting = !xmas ? "Bienvenido al Comando" : day >= 1131 || day <= 4 ? "Feliz año nuevo, Comando" : day <= 6 ? "Felices Reyes, Comando" : "Feliz Navidad, Comando";

// Guirnalda: un cable que cuelga entre clavos, con bombillas
const BULBS = ["#ff4d5e", "#ffd467", "#3ddc84", "#b267ff", "#5cc8ff"];
export function garland() {
  let wire = "M0 3", out = ""; const span = 86, n = 7;
  for (let i = 0; i < n; i++) {
    const x = i * span, dip = 26; wire += `Q${x + span / 2} ${3 + dip * 1.600} ${x + span} 3`;
    for (let k = 0; k < 4; k++) { const t = (k + 0.5) / 4, bx = x + span * t, by = 3 + 2 * t * (1 - t) * dip * 1.600, c = BULBS[(i * 4 + k) % BULBS.length], a = (0.5 - t) * -34; out += `<g transform="translate(${bx.toFixed(1)} ${by.toFixed(1)})rotate(${a.toFixed(0)})"><rect x="-2.200" y="-1" width="4.400" height="5" rx="1" fill="#2d6a45"/><g class="bulb" style="--c:${c};--d:${((i * 4 + k) % 5) * -0.55}s"><path d="M0 3.500C4 6 5 10 3.200 13.500 2 16 -2 16 -3.200 13.500 -5 10 -4 6 0 3.500Z" fill="${c}"/><ellipse cx="-1.200" cy="9" rx=".9" ry="2.200" fill="#fff" opacity=".7"/></g></g>`; }
  }
  return `<div class="garland" aria-hidden="true"><svg viewBox="0 0 602 48" width="602" height="48"><path d="${wire}" fill="none" stroke="#2d6a45" stroke-width="1.800"/>${out}</svg></div>`;
}
export const hat = (cls) => `<svg class="hat ${cls}" viewBox="0 0 60 46" aria-hidden="true"><path d="M8 36C10 16 24 4 38 6C50 8 55 18 54 27C48 21 44 20 41 21C44 27 45 31 45 36Z" fill="#d8223f"/><path d="M24 12C31 6 42 7 48 14C42 11 33 12 28 18Z" fill="#ff6b7e" opacity=".6"/><rect x="3" y="32" width="47" height="11" rx="5.500" fill="#fff"/><circle cx="54" cy="29" r="5.500" fill="#fff"/><path d="M6 39c8 3 30 3 41 0" stroke="#c9d3e2" stroke-width="2" fill="none" stroke-linecap="round"/></svg>`;

// Nieve: pocos copos, a 30 por segundo, y quieta si no se ve o se está jugando
export function snow(host, count = 46) {
  if (!xmas || calm()) return;
  const c = document.createElement("canvas"); c.className = "snow"; c.setAttribute("aria-hidden", "true"); host.prepend(c);
  const g = c.getContext("2d"), dpr = Math.min(2, devicePixelRatio || 1); let w, h, last = 0, raf;
  const size = () => { w = innerWidth; h = innerHeight; c.width = w * dpr; c.height = h * dpr; g.setTransform(dpr, 0, 0, dpr, 0, 0); };
  size(); addEventListener("resize", size);
  const f = Array.from({ length: count }, () => ({ x: Math.random(), y: Math.random() * h, r: 0.8 + Math.random() ** 2 * 2.600, s: Math.random() * 6.283 }));
  let live = false;
  (function tick(t) {
    live ||= c.isConnected; if (live && !c.isConnected) { cancelAnimationFrame(raf); removeEventListener("resize", size); return; }
    raf = requestAnimationFrame(tick); if (t - last < 32 || document.querySelector(".play, .reveal")) return; const k = Math.min(3, (t - last) / 32 || 1); last = t;
    g.clearRect(0, 0, w, h); g.fillStyle = "#fff";
    for (const q of f) { q.y += (0.45 + q.r * 0.42) * k; q.s += 0.016 * k; if (q.y > h + 5) { q.y = -5; q.x = Math.random(); } g.globalAlpha = 0.25 + q.r * 0.16; g.beginPath(); g.arc(q.x * w + Math.sin(q.s) * 14, q.y, q.r, 0, 6.283); g.fill(); }
  })(0);
}
export function decorate() {
  if (!xmas) return;
  document.documentElement.classList.add("navidad"); snow(document.body); document.body.insertAdjacentHTML("afterbegin", garland());
  const tip = () => { const b = $("#app .brand"); if (b && !$(".hat", b)) { b.insertAdjacentHTML("beforeend", hat("on-brand")); b.style.setProperty("--hx", `${$(".crown", b).getBoundingClientRect().left - b.getBoundingClientRect().left + 13}px`); } };
  new MutationObserver(tip).observe($("#app"), { childList: true, subtree: true }); tip();
}
