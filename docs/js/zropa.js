// Ztarders: los cosméticos. Trajes, camuflajes, muertes y linternas. "s" = solo se consiguen completando el secreto.
import { cv, sh, ball, box, drawGun, heroHead, bodies } from "./ztarte.js";

const PI2 = Math.PI * 2, S = Math.sin, C = Math.cos;
const head = (fn) => () => cv(120, 120, (g) => { g.translate(60, 60); ball(g, 0, 0, 55, "#0c0a08"); fn(g); });
const body = (a, b, fn) => () => cv(60, 48, (g) => { g.translate(30, 22); sh(g, "M-19-6Q-20-16-8-17H8Q20-16 19-6L16 17Q0 22-16 17Z", a, "#0009", 2); sh(g, "M-7-17H7L2 6H-2Z", b); fn?.(g); sh(g, "M-16 17L-14 12H14L16 17Q0 22-16 17Z", "#0006"); }, 2);
const eyes = (g, c, y = 0, r = 6) => { for (const x of [-14, 14]) { ball(g, x, y, r, c); ball(g, x, y, r * 0.4, "#fff"); } };
export const TRAJES = {
  soldado: { n: "Soldado", head: () => heroHead(null), body: () => bodies("yo")[0] },
  superviviente: { n: "Superviviente", p: 200, head: head((g) => { ball(g, 0, 0, 47, "#c08e68"); sh(g, "M-48-2Q-50-50 0-50 50-50 48-2 26-16 0-16-26-16-48-2Z", "#7a1c18"); box(g, -47, -14, 94, 11, 5, "#5a1210"); ball(g, -15, 6, 5, "#17110d"); ball(g, 15, 6, 5, "#17110d"); sh(g, "M-34 16Q0 4 34 16L28 42Q0 54-28 42Z", "#2a2a30"); sh(g, "M-22 26H22M-20 34H20", null, "#45454e", 2); }), body: body("#5a3a26", "#b0a084", (g) => { g.fillStyle = "#3a2416"; g.fillRect(-19, -2, 38, 4); g.fillRect(-13, -16, 4, 32); g.fillRect(9, -16, 4, 32); }) },
  medico: { n: "Médico de guardia", p: 220, head: head((g) => { ball(g, 0, 0, 47, "#c89a74"); sh(g, "M-48-6Q-46-50 0-50 46-50 48-6 0-22-48-6Z", "#4f8a80"); ball(g, -15, -1, 5, "#17110d"); ball(g, 15, -1, 5, "#17110d"); sh(g, "M-40 10Q0 0 40 10L32 38Q0 52-32 38Z", "#cfe0dc"); sh(g, "M-34 18H34M-30 27H30", null, "#9ab0ac", 2); ball(g, 26, -32, 9, "#d8dcd8"); ball(g, 26, -32, 5, "#8fa8a4"); }), body: body("#c9ccc4", "#5a8a82", (g) => { sh(g, "M8-6h3v-3h3v3h3v3h-3v3h-3v-3H8Z", "#a01c18"); sh(g, "M-14 4Q-8 8-9 15L-15 12Z", "#6a100ecc"); }) },
  crupier: { n: "Crupier maldito", p: 250, head: head((g) => { ball(g, 0, 0, 47, "#a8a493"); sh(g, "M-46-10Q-40-50 0-50 40-50 46-10 26-30 0-30-26-30-46-10Z", "#15110f"); sh(g, "M-50-6Q0-34 50-6L44 6Q0-14-44 6Z", "#1d6a48"); eyes(g, "#d02a1a", 8, 5.5); sh(g, "M-20 26Q0 18 20 26L15 32Q0 26-15 32Z", "#2a0a08"); }), body: body("#17131a", "#d0c8b8", (g) => { sh(g, "M-7-15L0-11 7-15V-8L0-11-7-8Z", "#a01c18"); ball(g, 0, -3, 1.3, "#17131a"); ball(g, 0, 2, 1.3, "#17131a"); }) },
  hazmat: { n: "Traje antirradiación", s: 1, head: head((g) => { ball(g, 0, 0, 52, "#c8a01c"); ball(g, 0, 0, 46, "#e0b82a"); box(g, -34, -24, 68, 40, 16, "#1a1a14"); box(g, -30, -20, 60, 32, 13, "#3a5a4a"); sh(g, "M-22-16L-4-16-18 8-28 8Z", "#ffffff40"); for (const x of [-20, 20]) { ball(g, x, 32, 11, "#2a2a24"); ball(g, x, 32, 6, "#5a5a50"); } }), body: body("#d0a820", "#a8841a", (g) => { ball(g, 10, -1, 5.5, "#1a1a14"); for (let i = 0; i < 3; i++) { const a = i * 2.09 - 1.57; g.fillStyle = "#e0b82a"; g.beginPath(); g.moveTo(10, -1); g.arc(10, -1, 4.6, a - 0.5, a + 0.5); g.fill(); } g.fillStyle = "#1a1a14"; g.fillRect(-18, 9, 36, 3); }) },
  espectro: { n: "Espectro", s: 1, head: head((g) => { ball(g, 0, 0, 52, "#0a1a24"); sh(g, "M-48 34Q-54-48 0-52 54-48 48 34 28 52 0 52-28 52-48 34Z", "#101c28", "#2ad8ff", 2.5); sh(g, "M-30 22Q-34-28 0-34 34-28 30 22 12 38 0 38-12 38-30 22Z", "#02060a"); eyes(g, "#5af0ff", -2, 8); }), body: body("#0e1a26", "#17303f", (g) => sh(g, "M-14-10L-8 14M14-10L8 14M-3-2L0 12 3-2", null, "#2ad8ffb0", 1.6)) },
  rey: { n: "Rey del casino", s: 1, head: head((g) => { ball(g, 0, 0, 50, "#7a5210"); ball(g, 0, 0, 46, "#d8a42a"); sh(g, "M-30-8L-6-2-10 8-28 6ZM30-8L6-2 10 8 28 6Z", "#120a04"); ball(g, -17, 1, 3, "#ff3a1a"); ball(g, 17, 1, 3, "#ff3a1a"); sh(g, "M-4 4L0 16 4 4ZM-22 24Q0 34 22 24L16 34Q0 42-16 34Z", "#3a2206"); sh(g, "M-40-22L-46-54-22-40 0-60 22-40 46-54 40-22Q0-36-40-22Z", "#ffd45c", "#7a4f0c", 3); for (const x of [-24, 0, 24]) ball(g, x, -34, 4, "#b01c1c"); }), body: body("#5a0e18", "#e0b040", (g) => { sh(g, "M-19-6Q-20-16-8-17L-12 18-16 17ZM19-6Q20-16 8-17L12 18 16 17Z", "#7a1622"); g.fillStyle = "#e0b040"; g.fillRect(-17, 8, 34, 3); }) },
};
const spots = (g, n, f) => { let s = 11; const r = () => (s = (s * 16807) % 2147483647) / 2147483647; for (let i = 0; i < n; i++) f(r() * 80 - 26, r() * 36 - 17, r); };
export const CAMOS = {
  oxido: { n: "Óxido", p: 150, c: ["#6a4a38", "#3a261c", "#4a3020"], f: (g) => spots(g, 40, (x, y, r) => ball(g, x, y, 1 + r() * 4, r() < 0.5 ? "#a0582a" : "#7a3a1a")) },
  selva: { n: "Selva", p: 150, c: ["#4f5a38", "#2a3020", "#3a4028"], f: (g) => spots(g, 26, (x, y, r) => { g.fillStyle = ["#2c3a20", "#7a7a48", "#1a2214"][(r() * 3) | 0]; g.beginPath(); g.ellipse(x, y, 3 + r() * 6, 2 + r() * 3, r() * 3, 0, PI2); g.fill(); }) },
  nieve: { n: "Ártico", p: 150, c: ["#d8e2ea", "#8a9aa8", "#aab8c4"], f: (g) => spots(g, 22, (x, y, r) => { g.fillStyle = r() < 0.5 ? "#9ab0c0" : "#f8fcff"; g.beginPath(); g.ellipse(x, y, 3 + r() * 6, 1.5 + r() * 3, r() * 3, 0, PI2); g.fill(); }) },
  tigre: { n: "Tigre", p: 200, c: ["#d8842a", "#5a2c10", "#a05818"], f: (g) => { g.strokeStyle = "#1a0e08"; g.lineWidth = 2.6; for (let x = -30; x < 54; x += 7) { g.beginPath(); g.moveTo(x, -16); g.quadraticCurveTo(x + 6, 0, x - 1, 16); g.stroke(); } } },
  lava: { n: "Magma", s: 1, c: ["#2a100c", "#170806", "#2a100c"], f: (g) => { for (const [w, c] of [[3.6, "#ff5a1a90"], [1.4, "#ffd24a"]]) { g.strokeStyle = c; g.lineWidth = w; let s = 3; const r = () => (s = (s * 16807) % 2147483647) / 2147483647; for (let i = 0; i < 12; i++) { let x = r() * 80 - 26, y = r() * 30 - 15; g.beginPath(); g.moveTo(x, y); for (let k = 0; k < 4; k++) g.lineTo((x += r() * 12 - 4), (y += r() * 12 - 6)); g.stroke(); } } } },
  hueso: { n: "Osario", s: 1, c: ["#cfc4a4", "#6a5e48", "#8a7c60"], f: (g) => { for (let x = -22; x < 50; x += 11) { ball(g, x, (x / 11) & 1 ? 3 : -3, 3.4, "#f4ecd4"); ball(g, x - 1.2, ((x / 11) & 1 ? 3 : -3) - 0.4, 0.9, "#2a2014"); ball(g, x + 1.2, ((x / 11) & 1 ? 3 : -3) - 0.4, 0.9, "#2a2014"); } } },
  diamante: { n: "Diamante", s: 1, c: ["#a8e4f8", "#4a8aa8", "#78bcd4"], f: (g) => { for (let x = -28; x < 54; x += 6) for (let y = -16; y < 16; y += 6) { sh(g, `M${x} ${y}l3-3 3 3-3 3z`, (x + y) % 12 ? "#e8fcff" : "#7ac8e8"); } } },
  vacio: { n: "Vacío", s: 1, c: ["#1a0e2e", "#0c0618", "#241040"], f: (g) => { spots(g, 46, (x, y, r) => ball(g, x, y, 0.5 + r() * 1.3, r() < 0.6 ? "#fff" : "#c08aff")); spots(g, 7, (x, y, r) => ball(g, x, y, 5 + r() * 4, "#8a3aff50")); } },
};
export const MUERTES = {
  azul: { n: "Llama azul", p: 150, c: ["#2a6aff", "#5ac8ff", "#d8f4ff", "#1a3a9a"], m: "#0c1a3a" }, toxica: { n: "Residuo tóxico", p: 150, c: ["#7ad02a", "#c8ff5a", "#3a7a14", "#e8ffb0"], m: "#1c3a0c" },
  infierno: { n: "Fuego infernal", s: 1, c: ["#ff4a0a", "#ffb01f", "#fff0a0", "#8a1404"], m: "#2a0c04", r: "#ff5a1a" }, abismo: { n: "Al abismo", s: 1, c: ["#7a2aff", "#c08aff", "#1a0830", "#ffffff"], m: "#140626", r: "#8a3aff" },
};
export const LUCES = { fria: { n: "Luz fría", p: 100, c: "#b8dcff" }, verde: { n: "Visión nocturna", p: 120, c: "#7aff8a" }, roja: { n: "Luz de emergencia", p: 120, c: "#ff6a5a" }, espectral: { n: "Luz espectral", s: 1, c: "#b07aff" } };
export const ROPA = { zpiel: TRAJES, zarma: CAMOS, zmuerte: MUERTES, zluz: LUCES };
export const TIPO = { zpiel: "Trajes", zarma: "Camuflajes", zmuerte: "Muertes", zluz: "Linternas" };

// Arma con su camuflaje
export const paintGun = (id, up, camo, k = 2.4) => cv(66, 34, (g) => { g.translate(23, 17); const c = CAMOS[camo]; drawGun(g, id, up, c?.c); if (c) { g.globalCompositeOperation = "source-atop"; g.globalAlpha = 0.85; c.f(g); g.globalAlpha = 0.35; const q = g.createLinearGradient(0, -12, 0, 14); q.addColorStop(0, "#fff"); q.addColorStop(0.35, "#fff0"); q.addColorStop(1, "#000"); g.fillStyle = q; g.fillRect(-30, -20, 80, 44); g.globalAlpha = 1; g.globalCompositeOperation = "source-over"; } }, k);
// Muestra de cada artículo para la tienda
const cache = {};
export function muestra(kind, st) {
  const key = `${kind}-${st}`; if (cache[key]) return cache[key];
  const c = cv(120, 92, (g) => {
    const k = g.createRadialGradient(60, 50, 4, 60, 50, 66); k.addColorStop(0, "#2a2320"); k.addColorStop(1, "#0a0807"); g.fillStyle = k; g.fillRect(0, 0, 120, 92);
    if (kind === "zpiel") { const t = TRAJES[st]; g.fillStyle = "#0008"; g.beginPath(); g.ellipse(60, 84, 25, 6, 0, 0, PI2); g.fill(); g.fillStyle = "#15120f"; g.fillRect(47, 74, 10, 9); g.fillRect(63, 74, 10, 9); g.drawImage(t.body(), 32, 44, 56, 45); g.drawImage(t.head(), 34, 6, 52, 52); }
    if (kind === "zarma") g.drawImage(paintGun("fusil", false, st, 4), 2, 16, 116, 60);
    if (kind === "zmuerte") { const m = MUERTES[st]; ball(g, 60, 62, 22, m.m); let s = 9; const r = () => (s = (s * 16807) % 2147483647) / 2147483647; for (let i = 0; i < 46; i++) { const a = r() * PI2, d = 6 + r() * 38; ball(g, 60 + C(a) * d, 50 + S(a) * d * 0.8, 1.4 + r() * 4, m.c[(r() * m.c.length) | 0]); } if (m.r) { g.strokeStyle = m.r; g.lineWidth = 3; g.beginPath(); g.arc(60, 48, 38, 0, PI2); g.stroke(); } }
    if (kind === "zluz") { const q = g.createRadialGradient(20, 78, 2, 20, 78, 100); q.addColorStop(0, "#fff"); q.addColorStop(0.2, LUCES[st].c); q.addColorStop(1, LUCES[st].c + "00"); g.fillStyle = q; g.beginPath(); g.moveTo(18, 80); g.lineTo(82, -8); g.lineTo(128, 44); g.fill(); g.save(); g.translate(18, 80); g.rotate(-0.7); box(g, -12, -5, 22, 10, 3, "#3a3a38"); box(g, 8, -7, 8, 14, 2, "#5a5a55"); g.restore(); }
  }, 2.5); return (cache[key] = c.toDataURL());
}
