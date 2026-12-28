// Lo que se gana se ve: las monedas salen de donde has tocado, vuelan al contador y este sube contando.
import { $, $$, fmt, icon, sound, calm } from "./ui.js";
const KIND = { dust: ["dust", "gem"], crowns: ["crown2", "coin"], bits: ["bit", "bitc"] };
let seen = null, from = null, live = {};
addEventListener("pointerdown", (e) => { from = { x: e.clientX, y: e.clientY, at: Date.now() }; }, { passive: true, capture: true });
const pill = (k) => $$(`#app [data-coin="${k}"], #coinhud [data-coin="${k}"]`).find((p) => { const r = p.getBoundingClientRect(); return r.width && r.bottom > 0 && r.top < innerHeight; });
const write = (k, v) => $$(`[data-coin="${k}"] b`).forEach((b) => (b.textContent = fmt(v)));
// Sin contador a la vista, asoma uno arriba mientras llegan
function hud(k, v) { let h = $("#coinhud"); if (!h) { h = document.createElement("div"); h.id = "coinhud"; h.setAttribute("aria-hidden", "true"); document.body.append(h); } if (!$(`[data-coin="${k}"]`, h)) h.insertAdjacentHTML("beforeend", `<span class="pill" data-coin="${k}">${icon(...KIND[k])}<b>${fmt(v)}</b></span>`); clearTimeout(h.bye); h.bye = setTimeout(() => h.remove(), 2200); return $(`[data-coin="${k}"]`, h); }
export function flow(me) {
  const now = { dust: me.dust, crowns: me.crowns, bits: me.bits }; if (!seen) return void (seen = now);
  if (document.hidden) return void (seen = now); if ($("#overlay .play, #overlay .reveal, #overlay .sheet, #party, #unseal, #story, #welcome")) return;   // cuando se cierre lo que tapa
  for (const k in now) { const a = seen[k], b = now[k]; if (a === b) { if (live[k] !== undefined) write(k, live[k]); continue; } seen[k] = b; b > a ? gain(k, a, b) : write(k, b); }
}
function gain(k, a, b) {
  if (calm()) return write(k, b); const p = pill(k) || hud(k, a), n = Math.min(12, 5 + Math.floor(Math.log2(b - a + 1))), s = from && Date.now() - from.at < 6000 ? from : { x: innerWidth / 2, y: innerHeight * 0.55 };
  live[k] = a; write(k, a); let layer = $("#coins"); if (!layer) { layer = document.createElement("div"); layer.id = "coins"; layer.setAttribute("aria-hidden", "true"); document.body.append(layer); }
  for (let i = 0; i < n; i++) {
    const c = document.createElement("i"); c.className = `cn-${k}`; c.innerHTML = icon(...KIND[k]); layer.append(c); const t = (pill(k) || p).getBoundingClientRect(), ang = (i / n) * Math.PI * 2, mx = s.x + Math.cos(ang) * (34 + (i % 3) * 16), my = s.y + Math.sin(ang) * (30 + (i % 3) * 14);
    c.animate([{ transform: `translate(${s.x}px, ${s.y}px) scale(.2)`, opacity: 0 }, { transform: `translate(${mx}px, ${my}px) scale(1.15)`, opacity: 1, offset: 0.32, easing: "cubic-bezier(.6,0,.9,.5)" }, { transform: `translate(${t.left + 18}px, ${t.top + t.height / 2}px) scale(.62)`, opacity: 1 }], { duration: 760, delay: i * 42, easing: "cubic-bezier(.2,.9,.4,1)", fill: "both" })
      .finished.then(() => { c.remove(); if (i % 2 === 0) sound.bell(1250 + i * 70, 0, 0.35, 0.05); pill(k)?.animate([{ transform: "scale(1)" }, { transform: "scale(1.12)" }, { transform: "scale(1)" }], 160); }).catch(() => c.remove());
  }
  const t0 = performance.now() + 620; (function count(t) { const q = Math.max(0, Math.min(1, (t - t0) / 650)); live[k] = Math.round(a + (b - a) * q); write(k, live[k]); if (q < 1) requestAnimationFrame(count); else delete live[k]; })(performance.now());
}
