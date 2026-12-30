// Volumen de Ztarders: efectos, ambiente y voces por separado, guardado en cada móvil
import { sound } from "./ui.js";
let suena = null; import("./zaudio.js").then((m) => (suena = m.suena)).catch(() => {});
const BASE = { mus: 60, fx: 60, amb: 60, voz: 100 }, NAME = { mus: "Música", fx: "Efectos", amb: "Ambiente", voz: "Voces" };
const read = (k) => { try { const v = parseInt(localStorage.getItem(`zs-${k}`)); return v >= 0 && v <= 100 ? v : k === "voz" && localStorage.getItem("zvoz") === "0" ? 0 : BASE[k]; } catch { return BASE[k]; } };
// A mitad del recorrido suena a la mitad para el oído, no para el número
export const level = (k) => (read(k) / 100) ** 1.700;
export const mixHTML = () => `<div class="zmix">${Object.keys(NAME).map((k) => `<label><span>${NAME[k]}</span><input type="range" min="0" max="100" step="5" data-mix="${k}" value="${read(k)}" aria-label="Volumen: ${NAME[k]}"><output>${read(k)} %</output></label>`).join("")}</div>`;
export function mixWire(box, after) {
  box.querySelectorAll("[data-mix]").forEach((i) => { const k = i.dataset.mix; i.oninput = () => { i.nextElementSibling.textContent = `${i.value} %`; try { localStorage.setItem(`zs-${k}`, i.value); } catch {} after?.(k); };
    i.onchange = () => { sound.trim(level("fx")); if (k === "fx" && !suena?.("fusil", { gap: 60 })) { sound.noise(0.05, 1900, 0.2, { to: 420, type: "lowpass" }); sound.sweep(240, 80, 0.05, 0.12); sound.noise(0.13, 520, 0.42, { to: 110, type: "lowpass", at: 0.12 }); } if (k === "voz") import("./zvoces.js").then((m) => m.loadVoices().then(() => m.voice("inicio"))); if (!document.querySelector(".play .zt-low")) setTimeout(() => sound.trim(1), 2500); }; });
}
// Disparo automático o a mano. El Clásico lleva su propio ajuste: en ordenador empieza con el ratón y en móvil, en automático. Con v lo cambia
export const dedo = () => matchMedia("(pointer: coarse)").matches;
export const tiro = (clas, v) => { const k = clas ? "zauto-c" : "zauto"; try { if (v === undefined) { const x = localStorage.getItem(k); return x === null ? !clas || dedo() : x === "1"; } localStorage.setItem(k, v ? "1" : "0"); } catch {} return !clas || dedo(); };
