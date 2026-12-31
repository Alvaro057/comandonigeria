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
  hielo: [["#8ff0ff", "#ffffff", "#5ca8ff", "#c9a8ff"], "#c8f4ff", "#ffffff"],
  oro: [["#ffd45c", "#fff0b0", "#ffb01f", "#ffe58a"], "#ffc93c", "#fff3c0"],
  menta: [["#8af0d0", "#ffffff", "#3fc8a0", "#c8ffe8"], "#5ae0b8", "#e8fff6"],
  ciruela: [["#c04a9a", "#ff8ad0", "#8a4ae0", "#e8b0ff"], "#a83a90", "#ffb8ec"],
  piscina: [["#2fd8ff", "#ffffff", "#ffd24a", "#2f9aff"], "#2fc8f0", "#c8f8ff"],
  circo: [["#ff3a4a", "#ffe04a", "#ffffff", "#3f8aff"], "#ff3a4a", "#ffe04a"],
  arcade: [["#5aff6a", "#ff4ae0", "#ffe14a", "#4ae0ff"], "#5aff6a", "#ff8af0"],
  plasma: [["#b04aff", "#ff5ae0", "#5ae0ff", "#ffe0ff"], "#b04aff", "#ff9af4"],
  aurora: [["#5affc0", "#8a9aff", "#c47dff", "#a8ffe0"], "#5affc0", "#c49aff"],
  platino: [["#f4f8ff", "#b8c4d8", "#dfe8f8", "#9aa8c4"], "#dfe8f8", "#ffffff"],
  diamante: [["#d8f8ff", "#8ae4ff", "#ffffff", "#5ab8ff"], "#a8ecff", "#ffffff"],
  // Las de los Desafíos
  metronomo: [["#ffb52e", "#12d8c0", "#ff5a36", "#fff1d6"], "#12d8c0", "#ffd98a"],
  doblenada: [["#ff2438", "#ffffff", "#ffffff", "#ff2438"], "#ff2438", "#ffd24a"],
};
// Las de cada temporada salen de sus propios colores, aclarados si hace falta para que se vean bien sobre negro
const clear = (c) => { let v = [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16)); for (let n = 0; n < 12 && 0.3 * v[0] + 0.59 * v[1] + 0.11 * v[2] < 105; n++) v = v.map((x) => Math.min(255, Math.round(x * 1.1 + 9))); return `#${v.map((x) => x.toString(16).padStart(2, "0")).join("")}`; };
for (const [k, s] of Object.entries(SEASONS)) { const p = s.pal.map((c) => clear(c.length === 4 ? `#${[...c.slice(1)].map((x) => x + x).join("")}` : c)); PISTAS[k] = [p, p[0], p[1] === "#ffffff" ? p[3] : p[1]]; }
const KEY = "pisa-colores", hex = (x) => typeof x === "string" && /^#[0-9a-f]{6}$/i.test(x);
export const mine = () => { try { const c = JSON.parse(localStorage.getItem(KEY)); if (Array.isArray(c) && c.length === 6 && c.every(hex)) return c; } catch {} return [...BASE[0], BASE[1], BASE[2]]; };
export const keep = (c) => { try { localStorage.setItem(KEY, JSON.stringify(c)); } catch {} };
export const colours = (s) => { if (s === "libre") { const c = mine(); return [c.slice(0, 4), c[4], c[5]]; } return PISTAS[s] || BASE; };
// Pistas con suelo propio: colores de lejos a cerca y una textura que avanza a la vez que las notas
let sd = 5; const rnd = () => (sd = (sd * 16807) % 2147483647) / 2147483647;
export const SUELOS = { hielo: { col: ["#04101f", "#0b3355", "#1d6a96"], snow: "#e8f6ff", tex: () => {
  const w = 360, h = 900, c = document.createElement("canvas"); c.width = w; c.height = h; const g = c.getContext("2d"), rep = (fn) => { for (const y of [-h, 0, h]) { g.save(); g.translate(0, y); fn(); g.restore(); } }; sd = 5;
  for (let i = 0; i < 26; i++) { const x = rnd() * w, y = rnd() * h, r = 40 + rnd() * 80, a = rnd() < 0.5; rep(() => { const k = g.createRadialGradient(x, y, 0, x, y, r); k.addColorStop(0, a ? "#bdf0ff38" : "#02122450"); k.addColorStop(1, a ? "#bdf0ff00" : "#02122400"); g.fillStyle = k; g.fillRect(x - r, y - r, r * 2, r * 2); }); }
  for (let i = 0; i < 17; i++) { const pts = [[rnd() * w, rnd() * h]]; let a = rnd() * 6.3; for (let k = 0; k < 7; k++) { a += (rnd() - 0.5) * 1.2; const p = pts.at(-1); pts.push([p[0] + Math.cos(a) * 24, p[1] + Math.sin(a) * 34]); } const arms = pts.filter((_, k) => k % 2).map((p) => [p, a + (rnd() - 0.5) * 3, 14 + rnd() * 26]); rep(() => { for (const [lw, col] of [[5, "#9fe6ff22"], [1.5, "#e8fbffa0"]]) { g.strokeStyle = col; g.lineWidth = lw; g.lineJoin = "bevel"; g.beginPath(); pts.forEach((p, k) => (k ? g.lineTo(...p) : g.moveTo(...p))); arms.forEach(([p, b, l]) => { g.moveTo(...p); g.lineTo(p[0] + Math.cos(b) * l, p[1] + Math.sin(b) * l); }); g.stroke(); } }); }
  for (let i = 0; i < 26; i++) { const x = rnd() * w, y = rnd() * h, l = 26 + rnd() * 60; rep(() => { g.strokeStyle = "#ffffff1c"; g.lineWidth = 5 + (i % 4) * 3; g.lineCap = "round"; g.beginPath(); g.moveTo(x, y); g.lineTo(x + l * 0.35, y - l); g.stroke(); }); }
  for (let i = 0; i < 90; i++) { const x = rnd() * w, y = rnd() * h, r = 0.8 + rnd() * 1.8; rep(() => { g.fillStyle = "#ffffff90"; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); }); }
  for (const s of [0, 1]) for (let i = 0; i < 40; i++) { const y = (i / 40) * h, r = 7 + rnd() * 13; rep(() => { g.fillStyle = "#e8f6ffb0"; g.beginPath(); g.ellipse(s ? w : 0, y, r, 17, 0, 0, 7); g.fill(); }); } return c;
} } };
const hieloHTML = () => { const [l] = PISTAS.hielo; return `<svg class="psk" viewBox="0 0 120 100" aria-hidden="true"><defs><linearGradient id="phi" x2="0" y2="1"><stop stop-color="#0b3355"/><stop offset="1" stop-color="#2f8fc0"/></linearGradient></defs><rect width="120" height="100" rx="12" fill="#071a2e"/><path d="M50 12Q38 20 34 40 20 56 14 78 0 84 0 100H20L54 12ZM70 12Q82 20 86 40 100 56 106 78 120 84 120 100H100L66 12Z" fill="#eaf7ff"/><path d="M52 12H68L108 100H12Z" fill="url(#phi)"/><path d="M58 20L52 34 60 44 46 60M60 44L70 50M80 58L70 72 78 86M70 72L56 78 44 92M56 78L50 70" fill="none" stroke="#e8fbff" stroke-width="1.400" opacity=".85"/><path d="M36 74L42 58M88 88L84 76" stroke="#fff" stroke-width="3" opacity=".3" stroke-linecap="round"/>${l.map((c, i) => { const y = [70, 46, 58, 80][i], k = (y - 12) / 88, x = 60 + (i - 1.5) * (4 + k * 22); return `<ellipse cx="${x}" cy="${y}" rx="${4 + k * 7}" ry="${2 + k * 3.6}" fill="#04101f" stroke="${c}" stroke-width="2.400"/><ellipse cx="${x}" cy="${y}" rx="${1.6 + k * 2.4}" ry="${0.8 + k * 1.2}" fill="#fff"/>`; }).join("")}</svg>`; };
// Muestra: la pista en pequeño, con sus cuatro notas
export const pistaHTML = (s) => { if (s === "hielo") return hieloHTML(); const [l, e, u] = colours(s); return `<svg class="psk" viewBox="0 0 120 100" aria-hidden="true"><rect width="120" height="100" rx="12" fill="#050507"/><path d="M52 12H68L112 100H8Z" fill="#14141c"/><path d="M42 30a18 18 0 0 1 36 0M28 58a32 34 0 0 1 64 0" fill="none" stroke="${u}" stroke-width="1.500" opacity=".55"/><path d="M52 12L8 100M68 12L112 100" stroke="${e}" stroke-width="3"/>${l.map((c, i) => { const y = [70, 48, 58, 78][i], k = (y - 12) / 88, x = 60 + (i - 1.5) * (4 + k * 22); return `<path d="M${60 + (i - 1.5) * 4} 14L${x} ${y}" stroke="${c}" stroke-width="${2 + k * 3}" opacity=".35"/><ellipse cx="${x}" cy="${y}" rx="${4 + k * 7}" ry="${2 + k * 3.6}" fill="${c}"/><ellipse cx="${x}" cy="${y}" rx="${1.500 + k * 3}" ry="${1 + k * 1.500}" fill="#050507"/>`; }).join("")}</svg>`; };
