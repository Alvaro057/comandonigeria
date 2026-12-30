// Cuánto llevas jugado a cada juego. Cuenta solo con la partida abierta y a la vista
import { rpc } from "./api.js";
import { icon } from "./ui.js";
const NOMBRES = { ztarders: "Ztarders", pisa: "Pisa Alpargatas", tatami: "El Tatami", coches: "Carreras de noche", chapas: "Fútbol Chapa", torreverso: "Torreverso", defensa: "Defensa del Garito", asedio: "Asedio", fusion: "Fusión" };
const cual = () => { const l = document.querySelectorAll("#overlay > .play"), e = l[l.length - 1]; if (!e) return ""; if (e.classList.contains("pisa")) return "pisa"; if (e.matches(".tat, .arena")) return "tatami"; return e.dataset.game === "fusiondia" ? "fusion" : e.dataset.game || ""; };
let suma = {}, antes = 0, toque = 0, manda = 0, enviando = false;
async function envia() {
  if (enviando) return; enviando = true; manda = 0;
  try { for (const k of Object.keys(suma)) { const n = Math.floor(suma[k]); if (n < 1) continue; suma[k] -= n; try { await rpc("suma_rato", { p_juego: k, p_segs: n }); } catch { suma[k] += n; } } } finally { enviando = false; }
}
let puesto = false; export function cuenta() {
  if (puesto) return; puesto = true; for (const t of ["pointerdown", "keydown", "pointermove"]) addEventListener(t, () => (toque = Date.now()), { capture: true, passive: true });
  setInterval(() => { const a = Date.now(), dt = Math.min(3, (a - antes) / 1000); antes = a; const k = document.hidden ? "" : cual(); if (k === "coches" || k === "chapas") toque = a;   // dentro de su ventana los toques no llegan aquí
    if (k && a - toque < 120000) suma[k] = (suma[k] || 0) + dt; if ((manda += dt) > 60 || (!k && Object.values(suma).some((n) => n >= 5))) envia(); }, 1000);
  document.addEventListener("visibilitychange", () => document.hidden && envia());
}
export const rato = (s) => { const m = Math.floor(s / 60), h = Math.floor(m / 60); return h ? `${h} h${m % 60 ? ` ${m % 60} min` : ""}` : m ? `${m} min` : "Menos de 1 min"; };
export async function pintaRatos(box, nombreDe) {
  await envia(); const r = await rpc("mis_ratos"), l = Object.entries(r).filter(([k, s]) => s > 0 && (NOMBRES[k] || nombreDe(k))).sort((a, b) => b[1] - a[1]); if (!box.isConnected) return r; if (!l.length) { box.hidden = true; return r; }
  const top = l[0][1], fila = ([k, s]) => `<li><span>${NOMBRES[k] || nombreDe(k)}</span><b>${rato(s)}</b><i style="width:${Math.max(2, (100 * s) / top)}%"></i></li>`;
  box.innerHTML = `<header><h2>Tu tiempo de juego</h2><p>${rato(l.reduce((a, [, s]) => a + s, 0))} en total</p></header><ul class="ratos">${l.slice(0, 5).map(fila).join("")}</ul>${l.length > 5 ? `<details class="ratosm"><summary>Ver los otros ${l.length - 5}${icon("next")}</summary><ul class="ratos">${l.slice(5).map(fila).join("")}</ul></details>` : ""}<p class="hint">Lo jugado antes del 30 de diciembre es aproximado.</p>`; return r;
}
