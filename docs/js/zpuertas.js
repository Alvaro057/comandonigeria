// Las puertas de Ztarders: cada mapa tiene las suyas. Se abren girando o corriéndose, y se quedan abiertas pegadas al marco
import { cv, sh, ball, box } from "./ztarte.js";
const T = 32, INK = "#0d0a09", PI2 = Math.PI * 2, ALTO = 58, SUBE = 26;   // de frente, la hoja sobresale por encima del muro
// c madera o chapa, o oscuro, l claro, m herrajes, s suelo del paso; corre: se desliza en vez de girar
const TEMA = {
  casino: { c: "#7a1a34", o: "#4c0e20", l: "#a83050", m: "#e8b84a", s: "#3a1422" }, navidad: { c: "#6e4326", o: "#452814", l: "#8e5a36", m: "#c8d4de", s: "#33261c" }, metro: { c: "#747c88", o: "#474d57", l: "#9aa2ae", m: "#e8b81a", s: "#34363c", corre: 1 },
  penal: { c: "#4c525a", o: "#262a30", l: "#8a929c", m: "#8a5a34", s: "#3e382e" }, pinaco: { c: "#5a3420", o: "#341c10", l: "#7c4c30", m: "#d0a850", s: "#6e6656" }, hotel: { c: "#6a3420", o: "#3e1c10", l: "#8e4c30", m: "#c8a050", s: "#4a2a1c" },
};
const linea = (g, c, w, ...p) => { g.strokeStyle = c; g.lineWidth = w; g.beginPath(); p.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.stroke(); };
// Una hoja de frente, de 32 por ALTO, con el tirador a la derecha
const HOJA = {
  casino(g, q) { box(g, 1, 1, 30, ALTO - 2, 2, q.c, INK, 2); g.save(); g.beginPath(); g.rect(3, 20, 26, ALTO - 23); g.clip(); for (let i = -7; i < 9; i++) { linea(g, q.o, 1.2, [i * 9 + 2, 20], [i * 9 + 42, 60]); linea(g, q.o, 1.2, [i * 9 + 42, 20], [i * 9 + 2, 60]); } g.restore(); for (let y = 0; y < 4; y++) for (let x = 0; x < 3; x++) ball(g, 6.5 + x * 9, 24.5 + y * 9, 1.1, q.m); ball(g, 15, 12, 7, q.m); ball(g, 15, 12, 5.3, "#1a1220"); sh(g, "M11.500 12a4 4 0 014-3.500", null, "#8a9ac0", 1.2); box(g, 26, 25, 3, 18, 1.5, q.m, INK, 0.8); box(g, 2, ALTO - 6, 28, 3.5, 0, q.m); },
  navidad(g, q) { box(g, 1, 1, 30, ALTO - 2, 2, q.c, INK, 2); for (const x of [9, 17, 25]) linea(g, q.o, 1.3, [x, 3], [x, ALTO - 3]); for (const y of [6, ALTO - 10]) { box(g, 2, y, 28, 5, 0, q.o); ball(g, 5, y + 2.5, 1.1, q.m); ball(g, 27, y + 2.5, 1.1, q.m); } for (let i = 0; i < 14; i++) { const a = (i / 14) * PI2; ball(g, 15 + Math.cos(a) * 7, 25 + Math.sin(a) * 7, 2.7, i % 2 ? "#1f6a42" : "#2f8a54"); } for (const a of [0.4, 2.2, 4.1]) ball(g, 15 + Math.cos(a) * 7, 25 + Math.sin(a) * 7, 1.5, "#d8303a"); sh(g, "M15 32l-5-2v5zM15 32l5-2v5z", "#c82a34", INK, 0.6); ball(g, 28, 34, 1.9, q.m); g.fillStyle = "#e8f2f8"; g.beginPath(); g.moveTo(1, 1); g.lineTo(31, 1); g.lineTo(31, 4); g.quadraticCurveTo(26, 7, 21, 4); g.quadraticCurveTo(15, 8, 10, 4); g.quadraticCurveTo(5, 7, 1, 4); g.fill(); },
  metro(g, q) { box(g, 1, 1, 30, ALTO - 2, 1, q.c, INK, 2); g.fillStyle = "#ffffff24"; g.fillRect(3, 3, 3, ALTO - 7); box(g, 6, 6, 19, 25, 3, "#101a24", "#2a3038", 1.6); sh(g, "M8 28L18 8h4L12 28Z", "#5a7a94"); g.save(); g.beginPath(); g.rect(2, ALTO - 12, 28, 7); g.clip(); g.fillStyle = q.m; g.fillRect(2, ALTO - 12, 28, 7); for (let i = -1; i < 6; i++) sh(g, `M${i * 8} ${ALTO - 4}l6-9h4l-6 9Z`, "#1a1a1c"); g.restore(); g.fillStyle = "#16181c"; g.fillRect(28, 2, 3, ALTO - 4); box(g, 21, 35, 4, 5, 1, "#2a2e34"); },
  penal(g, q) { g.fillStyle = "#0008"; g.fillRect(1, 1, 30, ALTO - 2); for (let i = 0; i < 5; i++) { const x = 4 + i * 6; linea(g, INK, 5, [x, 1], [x, ALTO - 1]); linea(g, q.c, 3, [x, 1], [x, ALTO - 1]); linea(g, q.l, 0.9, [x - 0.8, 2], [x - 0.8, ALTO - 2]); } for (const y of [3, 26, ALTO - 7]) { box(g, 0.5, y, 31, 5, 0.5, q.c, INK, 1.3); g.fillStyle = q.l; g.fillRect(2, y + 0.8, 28, 1); ball(g, 4, y + 2.5, 1.1, q.m); ball(g, 28, y + 2.5, 1.1, q.m); } box(g, 21, 22, 10, 14, 1, "#3a3e46", INK, 1.4); ball(g, 26, 27.5, 1.8, INK); g.fillStyle = INK; g.fillRect(25.2, 28, 1.6, 5); g.globalAlpha = 0.5; for (const [x, y, r] of [[8, 30, 3], [15, 10, 2.4], [27, 34, 2.6]]) ball(g, x, y, r, "#7a4020"); g.globalAlpha = 1; },
  pinaco(g, q) { box(g, 1, 1, 30, ALTO - 2, 1, q.c, INK, 2); for (const [y, h] of [[4, 16], [23, 30]]) { box(g, 5, y, 20, h, 1, q.o, q.m, 1.2); box(g, 8, y + 3, 14, h - 6, 0.5, q.l, INK, 0.7); } ball(g, 15, 12, 2.4, q.m); sh(g, "M15 31l4 7-4 7-4-7Z", q.m, INK, 0.6); ball(g, 28, 29, 2, q.m); g.strokeStyle = q.m; g.lineWidth = 1.3; g.beginPath(); g.arc(28, 32.5, 2.4, 0, PI2); g.stroke(); },
  hotel(g, q) { box(g, 1, 1, 30, ALTO - 2, 2, q.c, INK, 2); box(g, 5, 4, 20, 31, 2, q.m, INK, 0.9); box(g, 6.6, 5.6, 16.8, 27.8, 1.4, "#c8b890"); g.fillStyle = "#fff5d850"; g.fillRect(8, 7, 5, 25); linea(g, "#7a6238", 1.6, [10, 13], [15, 25], [20, 13]); box(g, 5, 40, 20, 12, 1, q.o, q.l, 1); box(g, 27, 20, 2.6, 20, 1.3, q.m, INK, 0.8); },
};
const cache = {};
function piezas(id) {
  if (cache[id]) return cache[id]; const q = TEMA[id], K = 2.5, reja = id === "penal";
  const hoja = cv(32, ALTO, (g) => HOJA[id](g, q), K);
  // Marco de frente: 84 por ALTO + 16, con la puerta en (10, 14)
  const marco = cv(84, ALTO + 18, (g) => { g.translate(10, 14); for (const x of [-7, 63]) { box(g, x, -3, 8, ALTO + 5, 1, reja ? "#5e584c" : q.o, INK, 1.8); g.fillStyle = reja ? "#827a6a" : q.l; g.fillRect(x + 1.6, -1, 1.8, ALTO + 1); box(g, x - 1.5, ALTO - 4, 11, 6, 1, reja ? "#4a453b" : q.c, INK, 1.4); } box(g, -9, -9, 82, 8, 1.5, reja ? "#6e675a" : q.c, INK, 1.8); g.fillStyle = reja ? "#918874" : q.m; g.fillRect(-7, -3.6, 78, 1.4); if (id === "navidad") { sh(g, "M-10-9Q-6-14 2-12 12-15 22-12 34-15 44-12 56-15 66-12 73-14 74-9Q70-5 64-8 54-4 44-8 32-4 20-8 8-4 0-8-6-5-10-9Z", "#e4eef6", "#8aa0b4", 1); } if (id === "pinaco" || id === "hotel") { sh(g, "M20-9Q32-17 44-9Z", q.m, INK, 1.4); } if (id === "casino") for (let i = 0; i < 9; i++) ball(g, -4 + i * 9, -6.4, 1.5, i % 2 ? "#ffe9a8" : "#d89a2a"); if (id === "metro") { g.fillStyle = "#1c3f8a"; g.fillRect(-8, -8, 80, 4); } }, K);
  // De canto: una hoja vista desde arriba, 32 de largo por 14 de grueso, con la bisagra a la izquierda
  const canto = cv(34, 18, (g) => { g.translate(1, 2); g.fillStyle = "#0007"; g.fillRect(1, 4, 31, 12); if (reja) { box(g, 0, 4, 32, 6, 1, q.c, INK, 1.6); for (let i = 0; i < 5; i++) ball(g, 4 + i * 6, 7, 2.5, INK), ball(g, 4 + i * 6, 7, 1.7, q.l); } else { box(g, 0, 2, 32, 11, 1.4, q.o, INK, 1.7); g.fillStyle = q.c; g.fillRect(1.2, 3, 29.6, 5.4); g.fillStyle = q.l; g.fillRect(1.2, 3, 29.6, 1.6); if (id === "metro") { g.fillStyle = "#1a2632"; g.fillRect(6, 4.6, 18, 3); g.fillStyle = q.m; g.fillRect(27, 3, 4, 9); } else if (id === "hotel") { g.fillStyle = "#c8b890"; g.fillRect(6, 4.6, 17, 2.4); } } for (const y of reja ? [2.5] : [-0.4, 11.4]) box(g, 24, y, 5.5, 3, 1.4, q.m, INK, 0.8); box(g, -0.5, 4, 4, 7, 1, q.m, INK, 0.9); }, K);
  // Marco de canto: 40 por 78, con la puerta en (4, 7)
  const jamba = cv(40, 80, (g) => { g.translate(4, 7); for (const y of [-6, 62]) { g.fillStyle = "#0008"; g.fillRect(-2, y + 7, 36, 4); box(g, -3, y, 38, 8, 1.4, reja ? "#5e584c" : q.o, INK, 1.8); g.fillStyle = reja ? "#827a6a" : q.c; g.fillRect(-1.4, y + 1.4, 34.8, 3); g.fillStyle = reja ? "#918874" : q.m; g.fillRect(-1.4, y + 4.6, 34.8, 1.2); } }, K);
  return (cache[id] = { q, hoja, marco, canto, jamba });
}
const suave = (p) => { const u = 1 - p; return Math.min(1.06, 1 - u * u * u + Math.sin(p * Math.PI) * 0.08); };
// Cada puerta va en dos capas: el fondo, que se pisa, y el frente, que tapa a quien está detrás o cruzando por debajo del dintel
// x, y: esquina del hueco; vert: el muro va de arriba abajo; p de 0 (cerrada) a 1 (abierta); luz: color del piloto
const abre = (p) => (p <= 0 ? 0 : p >= 1 ? 1 : suave(p));
function canto1(g, z, x, y, k, i) {
  g.save(); if (z.q.corre) { g.beginPath(); g.rect(x, y, 32, 64); g.clip(); g.translate(x + 16, i ? y + 64 + k * 27 : y - k * 27); g.scale(1, i ? -1 : 1); g.rotate(Math.PI / 2); } else { g.translate(x + 16 - 14.5 * k, i ? y + 63 - 6 * k : y + 1 + 6 * k); g.scale(1, i ? -1 : 1); g.rotate((Math.PI / 2) * (1 - k)); } g.drawImage(z.canto, -1, -9, 34, 18); g.restore();
}
export function fondo(g, id, x, y, vert, p) {
  const z = piezas(id), q = z.q, k = abre(p);
  if (vert) { g.fillStyle = q.s; g.fillRect(x, y, 32, 64); g.fillStyle = "#0005"; g.fillRect(x, y, 32, 12); g.fillStyle = `${q.m}70`; g.fillRect(x, y, 2, 64); g.fillRect(x + 30, y, 2, 64); canto1(g, z, x, y, k, 0); g.save(); g.beginPath(); g.rect(x - 4, y - 7, 40, 40); g.clip(); g.drawImage(z.jamba, x - 4, y - 7, 40, 80); g.restore(); return; }
  g.fillStyle = q.s; g.fillRect(x, y, 64, 32); g.fillStyle = "#0006"; g.fillRect(x, y, 64, 13); g.fillStyle = `${q.m}70`; g.fillRect(x, y + 30, 64, 2); g.fillStyle = p > 0 ? "#07050670" : "#070506"; g.fillRect(x, y - SUBE, 64, SUBE); g.fillStyle = "#0009"; g.fillRect(x - 7, y + 31, 78, 5);
}
export function frente(g, id, x, y, vert, p, luz) {
  const z = piezas(id), q = z.q, k = abre(p);
  if (vert) { canto1(g, z, x, y, k, 1); g.save(); g.beginPath(); g.rect(x - 4, y + 34, 40, 42); g.clip(); g.drawImage(z.jamba, x - 4, y - 7, 40, 80); g.restore(); if (luz) { ball(g, x + 16, y - 2, 3.4, INK); ball(g, x + 16, y - 2, 2.2, luz); } return; }
  const Y = y - SUBE;
  for (const i of [0, 1]) { g.save(); if (q.corre) { g.beginPath(); g.rect(x, Y - 1, 64, ALTO + 2); g.clip(); g.translate(i ? x + 64 + k * 27 : x - k * 27, Y); g.scale(i ? -1 : 1, 1); g.drawImage(z.hoja, 0, 0, 32, ALTO); } else {
    const a = k * Math.PI * 0.5, w = 32 * Math.cos(Math.min(a, 1.36)), dy = Math.sin(a) * 5; g.translate(i ? x + 64 : x, Y); g.scale(i ? -1 : 1, 1); g.transform(1, dy / Math.max(6, w), 0, 1, 0, 0); g.drawImage(z.hoja, 0, 0, w, ALTO); g.fillStyle = `rgba(0,0,0,${(0.45 * Math.min(1, k)).toFixed(2)})`; g.fillRect(0, 1, w, ALTO - 2); } g.restore(); }
  g.drawImage(z.marco, x - 10, Y - 14, 84, ALTO + 18); if (luz) { ball(g, x + 32, Y - 5, 3.8, INK); ball(g, x + 32, Y - 5, 2.5, luz); }
}
// El precio, en una chapa con candado (o un rayo si falta la corriente)
export function precio(g, x, y, txt, puede, luz, a) {
  g.globalAlpha = a; g.font = "700 10.500px Outfit, sans-serif"; g.textAlign = "left"; g.textBaseline = "middle"; const w = g.measureText(txt).width + 24; box(g, x - w / 2, y - 8.500, w, 17, 4, "#100b0aee", puede ? "#e8b84a" : "#5e5446", 1.6); const c = puede ? "#ffdf96" : "#a29684", X = x - w / 2 + 5;
  if (luz) sh2(g, X, y, c); else { g.strokeStyle = c; g.lineWidth = 1.7; g.beginPath(); g.arc(X + 4.5, y - 2, 2.8, Math.PI, 0); g.stroke(); box(g, X, y - 1.5, 9, 7, 1.4, c); } g.fillStyle = c; g.fillText(txt, X + 14, y + 0.8); g.globalAlpha = 1;
}
const sh2 = (g, x, y, c) => { g.fillStyle = c; g.beginPath(); g.moveTo(x + 6, y - 7); g.lineTo(x, y + 1); g.lineTo(x + 4, y + 1); g.lineTo(x + 3, y + 7); g.lineTo(x + 9.5, y - 2); g.lineTo(x + 5.2, y - 2); g.closePath(); g.fill(); };
