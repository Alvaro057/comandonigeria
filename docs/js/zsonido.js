// Volumen de Ztarders: efectos, ambiente y voces por separado, guardado en cada móvil
import { sound } from "./ui.js";
const BASE = { fx: 60, amb: 60, voz: 100 }, NAME = { fx: "Efectos", amb: "Ambiente", voz: "Voces" };
const read = (k) => { try { const v = parseInt(localStorage.getItem(`zs-${k}`)); return v >= 0 && v <= 100 ? v : k === "voz" && localStorage.getItem("zvoz") === "0" ? 0 : BASE[k]; } catch { return BASE[k]; } };
// A mitad del recorrido suena a la mitad para el oído, no para el número
export const level = (k) => (read(k) / 100) ** 1.700;
export const mixHTML = () => `<div class="zmix">${Object.keys(NAME).map((k) => `<label><span>${NAME[k]}</span><input type="range" min="0" max="100" step="5" data-mix="${k}" value="${read(k)}" aria-label="Volumen: ${NAME[k]}"><output>${read(k)} %</output></label>`).join("")}</div>`;
export function mixWire(box, after) {
  box.querySelectorAll("[data-mix]").forEach((i) => { const k = i.dataset.mix; i.oninput = () => { i.nextElementSibling.textContent = `${i.value} %`; try { localStorage.setItem(`zs-${k}`, i.value); } catch {} after?.(k); };
    i.onchange = () => { sound.trim(level("fx")); if (k === "fx") { sound.noise(0.05, 1900, 0.2, { to: 420, type: "lowpass" }); sound.sweep(240, 80, 0.05, 0.12); sound.noise(0.13, 520, 0.42, { to: 110, type: "lowpass", at: 0.12 }); } if (k === "amb") wind(); if (k === "voz") import("./zvoces.js").then((m) => m.loadVoices().then(() => m.voice("inicio"))); if (!document.querySelector(".play .zt-low")) setTimeout(() => sound.trim(1), 2500); }; });
}
export function wind() { const v = level("amb") / Math.max(0.05, level("fx")), b = [41.2, 43.65, 36.7, 38.9][(Math.random() * 4) | 0]; if (v < 0.01) return; const q = Math.min(6, v); sound.pad([b, b * 1.5, b * 2.02], 0, 9, 0.11 * q, 300 + Math.random() * 200); if (Math.random() < 0.35) sound.noise(3.5, 260, 0.1 * q, { to: 620, attack: 1.8 }); if (Math.random() < 0.25) sound.bell(110 * (1 + ((Math.random() * 3) | 0)), 2 + Math.random() * 3, 4, 0.045 * q, { ratio: 2.76 }); }
