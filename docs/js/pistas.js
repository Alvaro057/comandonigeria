// Colores de la pista de Pisa Alpargatas: [cuatro carriles, líneas, túnel del x2]
import { SEASONS } from "./temporadas.js";
export const BASE = [["#a94bff", "#ffc21f", "#ff2f7d", "#1fffa0"], "#a94bff", "#5cf2ff"];
export const PISTAS = {
  glaciar: [["#e8fbff", "#5cc8ff", "#2f7bff", "#8f8cff"], "#7fdcff", "#ffffff"],
  magma: [["#ff3b1f", "#ff8a1f", "#ffd21f", "#ff2f5e"], "#ff5a1f", "#ffb03a"],
  caramelo: [["#ff8ad4", "#8ae4ff", "#fff08a", "#c49aff"], "#ff9ee0", "#ffd0f2"],
  selva: [["#7dff4a", "#1fd98a", "#d8ff3a", "#22c7b8"], "#4aff8c", "#c6ff5c"],
  ocaso: [["#ff5e8a", "#ffa04a", "#b45cff", "#ff7a5c"], "#ff6f9c", "#ffc46b"],
  verdiblanca: [["#1fd35e", "#ffffff", "#ffffff", "#1fd35e"], "#1fd35e", "#b8ffce"],
  sandia: [["#ff5f7a", "#ffffff", "#ff8a9a", "#3fd06a"], "#3fd06a", "#ff9aa8"],
  galaxia: [["#ff7ae0", "#a87aff", "#5cc8ff", "#ffffff"], "#a87aff", "#ff9af0"],
  veneno: [["#c8ff3a", "#5cff8a", "#eaff8a", "#1fd86a"], "#8aff3a", "#d8ff5c"],
  rosa: [["#ff5fb0", "#ffb0dc", "#ffffff", "#ff8ad0"], "#ff5fb0", "#ffd0ec"],
  retro: [["#ffd24a", "#ff7a5c", "#ff5fae", "#5cd8e8"], "#ff7a5c", "#ffd24a"],
  blanco: [["#ffffff", "#c8ccdc", "#ffffff", "#c8ccdc"], "#ffffff", "#ffffff"],
  oro: [["#ffd45c", "#fff0b0", "#ffb01f", "#ffe58a"], "#ffc93c", "#fff3c0"],
};
// Las de cada temporada salen de sus propios colores, aclarados si hace falta para que se vean bien sobre negro
const clear = (c) => { let v = [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16)); for (let n = 0; n < 12 && 0.3 * v[0] + 0.59 * v[1] + 0.11 * v[2] < 105; n++) v = v.map((x) => Math.min(255, Math.round(x * 1.1 + 9))); return `#${v.map((x) => x.toString(16).padStart(2, "0")).join("")}`; };
for (const [k, s] of Object.entries(SEASONS)) { const p = s.pal.map((c) => clear(c.length === 4 ? `#${[...c.slice(1)].map((x) => x + x).join("")}` : c)); PISTAS[k] = [p, p[0], p[1] === "#ffffff" ? p[3] : p[1]]; }
const KEY = "pisa-colores", hex = (x) => typeof x === "string" && /^#[0-9a-f]{6}$/i.test(x);
export const mine = () => { try { const c = JSON.parse(localStorage.getItem(KEY)); if (Array.isArray(c) && c.length === 6 && c.every(hex)) return c; } catch {} return [...BASE[0], BASE[1], BASE[2]]; };
export const keep = (c) => { try { localStorage.setItem(KEY, JSON.stringify(c)); } catch {} };
export const colours = (s) => { if (s === "libre") { const c = mine(); return [c.slice(0, 4), c[4], c[5]]; } return PISTAS[s] || BASE; };
// Muestra: la pista en pequeño, con sus cuatro notas
export const pistaHTML = (s) => { const [l, e, u] = colours(s); return `<svg class="psk" viewBox="0 0 120 100" aria-hidden="true"><rect width="120" height="100" rx="12" fill="#050507"/><path d="M52 12H68L112 100H8Z" fill="#14141c"/><path d="M42 30a18 18 0 0 1 36 0M28 58a32 34 0 0 1 64 0" fill="none" stroke="${u}" stroke-width="1.500" opacity=".55"/><path d="M52 12L8 100M68 12L112 100" stroke="${e}" stroke-width="3"/>${l.map((c, i) => { const y = [70, 48, 58, 78][i], k = (y - 12) / 88, x = 60 + (i - 1.5) * (4 + k * 22); return `<path d="M${60 + (i - 1.5) * 4} 14L${x} ${y}" stroke="${c}" stroke-width="${2 + k * 3}" opacity=".35"/><ellipse cx="${x}" cy="${y}" rx="${4 + k * 7}" ry="${2 + k * 3.6}" fill="${c}"/><ellipse cx="${x}" cy="${y}" rx="${1.500 + k * 3}" ry="${1 + k * 1.500}" fill="#050507"/>`; }).join("")}</svg>`; };
