// Ztarders: los cosméticos. Trajes, camuflajes, muertes y linternas. "s" = solo se consiguen completando el secreto.
import { cv, sh, ball, box, drawGun, SUITS } from "./ztarte.js";
import { fig, traje } from "./zcuerpo.js";
import { GORROS, PACKS, GESTOS, LAPIDAS, lapida } from "./zvestir.js";

const PI2 = Math.PI * 2, S = Math.sin, C = Math.cos;
export const TRAJES = {
  soldado: { n: "Soldado" }, superviviente: { n: "Superviviente", p: 200 }, medico: { n: "Médico de guardia", p: 220 }, crupier: { n: "Crupier maldito", p: 250 },
  motero: { n: "Motero", p: 220 }, bombero: { n: "Bombero", p: 240 }, antidisturbios: { n: "Antidisturbios", p: 240 }, carnicero: { n: "Carnicero", p: 240 }, polar: { n: "Explorador polar", p: 240 }, torero: { n: "Matador", p: 300 }, novia: { n: "Novia plantada", p: 300 },
  hazmat: { n: "Traje antirradiación", s: 1 }, duende: { n: "Duende del turno de noche", s: 1 }, krampus: { n: "Krampus", s: 1 }, espectro: { n: "Espectro", s: 1 }, rey: { n: "Rey del casino", s: 1 },
};
// El personaje de cuerpo entero, con los pies en (x, y)
export const posa = (g, st, x, y, k, a = 1.250, arms = "quieto", more = {}) => { g.save(); g.translate(x, y); g.scale(k, k); fig(g, traje(st), a, { ph: 0.5, mv: 0.35, arms, ...more }); g.restore(); };
const spots = (g, n, f) => { let s = 11; const r = () => (s = (s * 16807) % 2147483647) / 2147483647; for (let i = 0; i < n; i++) f(r() * 80 - 26, r() * 36 - 17, r); };
const curl = (g, c, w) => { g.strokeStyle = c; g.lineWidth = w; for (let x = -24; x < 54; x += 10) for (const d of [-1, 1]) { g.beginPath(); g.moveTo(x, d * 9); g.bezierCurveTo(x + 3, d * -3, x + 9, d * 2, x + 6, d * 6); g.bezierCurveTo(x + 4, d * 8, x + 2, d * 5, x + 4, d * 4); g.stroke(); } };
export const CAMOS = {
  oxido: { n: "Óxido", p: 150, c: ["#6a4a38", "#3a261c", "#4a3020"], f: (g) => spots(g, 40, (x, y, r) => ball(g, x, y, 1 + r() * 4, r() < 0.5 ? "#a0582a" : "#7a3a1a")) },
  selva: { n: "Selva", p: 150, c: ["#4f5a38", "#2a3020", "#3a4028"], f: (g) => spots(g, 26, (x, y, r) => { g.fillStyle = ["#2c3a20", "#7a7a48", "#1a2214"][(r() * 3) | 0]; g.beginPath(); g.ellipse(x, y, 3 + r() * 6, 2 + r() * 3, r() * 3, 0, PI2); g.fill(); }) },
  nieve: { n: "Ártico", p: 150, c: ["#d8e2ea", "#8a9aa8", "#aab8c4"], f: (g) => spots(g, 22, (x, y, r) => { g.fillStyle = r() < 0.5 ? "#9ab0c0" : "#f8fcff"; g.beginPath(); g.ellipse(x, y, 3 + r() * 6, 1.5 + r() * 3, r() * 3, 0, PI2); g.fill(); }) },
  tigre: { n: "Tigre", p: 200, c: ["#d8842a", "#5a2c10", "#a05818"], f: (g) => { g.strokeStyle = "#1a0e08"; g.lineWidth = 2.6; for (let x = -30; x < 54; x += 7) { g.beginPath(); g.moveTo(x, -16); g.quadraticCurveTo(x + 6, 0, x - 1, 16); g.stroke(); } } },
  urbano: { n: "Asfalto", p: 150, c: ["#6a6e74", "#33363c", "#50545a"], f: (g) => spots(g, 40, (x, y, r) => { g.fillStyle = ["#2a2c32", "#9a9ea4", "#44484e"][(r() * 3) | 0]; g.fillRect(x, y, 3 + r() * 7, 2 + r() * 4); }) },
  mantel: { n: "Mantel de bar", p: 180, c: ["#f0ece4", "#8a1c1c", "#d8d0c4"], f: (g) => { g.fillStyle = "#c8282890"; for (let x = -30; x < 54; x += 8) g.fillRect(x, -20, 4, 40); for (let y = -20; y < 20; y += 8) g.fillRect(-30, y, 90, 4); } },
  azulejo: { n: "Azulejo", p: 200, c: ["#f0f4f8", "#1c4a8a", "#c8d8e8"], f: (g) => { for (let x = -26; x < 54; x += 9) for (let y = -14; y < 18; y += 9) { g.strokeStyle = "#1c5ab0"; g.lineWidth = 1.100; g.strokeRect(x - 4.500, y - 4.500, 9, 9); for (let i = 0; i < 4; i++) ball(g, x + C(i * 1.571) * 2.200, y + S(i * 1.571) * 2.200, 1.300, "#1c5ab0"); ball(g, x, y, 1, "#f0b020"); } } },
  cobra: { n: "Piel de cobra", p: 200, c: ["#c8b07a", "#4a3818", "#9a8248"], f: (g) => { for (let y = -16, k = 0; y < 18; y += 4, k++) for (let x = -28 + (k & 1) * 3.500; x < 54; x += 7) sh(g, `M${x - 3} ${y}l3-3.500 3 3.500-3 3.500z`, (x + k * 3) % 5 < 2 ? "#3a2a10" : "#d8c48c", "#2a1c08", 0.6); } },
  noche: { n: "Medianoche", p: 200, c: ["#1a2440", "#0a0f1e", "#24325a"], f: (g) => { spots(g, 34, (x, y, r) => ball(g, x, y, 0.4 + r(), "#e8f0ff")); ball(g, 14, -2, 5, "#f4ecc8"); ball(g, 16, -3.500, 4.300, "#1a2440"); } },
  cromo: { n: "Cromado", p: 240, c: ["#e8eef4", "#5a6470", "#a8b4c0"], f: (g) => { for (let y = -18, i = 0; y < 18; y += 3, i++) { g.fillStyle = ["#ffffff", "#8a98a8", "#c8d4e0", "#3a4450"][i % 4]; g.globalAlpha = 0.55; g.fillRect(-30, y, 90, 2.400); } g.globalAlpha = 0.85; } },
  lava: { n: "Magma", s: 1, c: ["#2a100c", "#170806", "#2a100c"], f: (g) => { for (const [w, c] of [[3.6, "#ff5a1a90"], [1.4, "#ffd24a"]]) { g.strokeStyle = c; g.lineWidth = w; let s = 3; const r = () => (s = (s * 16807) % 2147483647) / 2147483647; for (let i = 0; i < 12; i++) { let x = r() * 80 - 26, y = r() * 30 - 15; g.beginPath(); g.moveTo(x, y); for (let k = 0; k < 4; k++) g.lineTo((x += r() * 12 - 4), (y += r() * 12 - 6)); g.stroke(); } } } },
  hueso: { n: "Osario", s: 1, c: ["#cfc4a4", "#6a5e48", "#8a7c60"], f: (g) => { for (let x = -22; x < 50; x += 11) { ball(g, x, (x / 11) & 1 ? 3 : -3, 3.4, "#f4ecd4"); ball(g, x - 1.2, ((x / 11) & 1 ? 3 : -3) - 0.4, 0.9, "#2a2014"); ball(g, x + 1.2, ((x / 11) & 1 ? 3 : -3) - 0.4, 0.9, "#2a2014"); } } },
  diamante: { n: "Diamante", s: 1, c: ["#a8e4f8", "#4a8aa8", "#78bcd4"], f: (g) => { for (let x = -28; x < 54; x += 6) for (let y = -16; y < 16; y += 6) { sh(g, `M${x} ${y}l3-3 3 3-3 3z`, (x + y) % 12 ? "#e8fcff" : "#7ac8e8"); } } },
  vacio: { n: "Vacío", s: 1, c: ["#1a0e2e", "#0c0618", "#241040"], f: (g) => { spots(g, 46, (x, y, r) => ball(g, x, y, 0.5 + r() * 1.3, r() < 0.6 ? "#fff" : "#c08aff")); spots(g, 7, (x, y, r) => ball(g, x, y, 5 + r() * 4, "#8a3aff50")); } },
  caramelo: { n: "Bastón de caramelo", s: 1, c: ["#f4ece4", "#a81e2a", "#e8dcd0"], f: (g) => { for (const [w, c, o] of [[5, "#c81e2c", 0], [1.2, "#1f8a4a", 5.5]]) { g.strokeStyle = c; g.lineWidth = w; for (let x = -50; x < 70; x += 11) { g.beginPath(); g.moveTo(x + o, 18); g.lineTo(x + o + 16, -18); g.stroke(); } } } },
  m_carbon: { n: "Carbón encendido", s: 1, m: 1, c: ["#1c1a1e", "#0a090c", "#2a262c"], f: (g) => { spots(g, 24, (x, y, r) => sh(g, `M${x | 0} ${y | 0}l5-3 4 4-3 5-5-1Z`, "#0c0b0e", r() < 0.6 ? "#ff7a1a" : "#ffd24a", 1)); } },
  m_ballesta: { n: "Menta y fresa", s: 1, m: 1, c: ["#d8f4e4", "#2a8a5a", "#f0a8b8"], f: (g) => { g.lineWidth = 3; for (let x = -40, i = 0; x < 64; x += 7, i++) { g.strokeStyle = i % 2 ? "#e84a6a" : "#3ac88a"; g.beginPath(); g.moveTo(x, -16); g.quadraticCurveTo(x + 9, 0, x, 16); g.stroke(); } } },
  m_bolas: { n: "Hielo antiguo", s: 1, m: 1, c: ["#b8e4f4", "#3a7a9a", "#80c0dc"], f: (g) => { g.strokeStyle = "#f4fdff"; g.lineWidth = 1; spots(g, 14, (x, y, r) => { const l = 3 + r() * 4; for (let i = 0; i < 3; i++) { const a = (i * Math.PI) / 3; g.beginPath(); g.moveTo(x - C(a) * l, y - S(a) * l); g.lineTo(x + C(a) * l, y + S(a) * l); g.stroke(); } }); } },
  // Acabados de arma dominada
  m_pistola: { n: "Plata grabada", s: 1, m: 1, c: ["#e4eaf0", "#66707c", "#aab6c2"], f: (g) => curl(g, "#4a5460", 1.200) },
  m_recortada: { n: "Brasas", s: 1, m: 1, c: ["#2a1410", "#120806", "#3a1a10"], f: (g) => spots(g, 60, (x, y, r) => { ball(g, x, y, 0.6 + r() * 2.2, r() < 0.4 ? "#ffd24a" : r() < 0.6 ? "#ff6a1a" : "#8a1c0a"); }) },
  m_subfusil: { n: "Panal", s: 1, m: 1, c: ["#f0b01f", "#6a3c08", "#d08a14"], f: (g) => { g.strokeStyle = "#4a2804"; g.lineWidth = 1.300; for (let y = -16, k = 0; y < 18; y += 5.2, k++) for (let x = -26 + (k & 1) * 3; x < 54; x += 6) { g.beginPath(); for (let i = 0; i < 7; i++) { const a = (i / 6) * PI2 + 0.52; i ? g.lineTo(x + C(a) * 3.400, y + S(a) * 3.400) : g.moveTo(x + C(a) * 3.400, y + S(a) * 3.400); } g.stroke(); } } },
  m_fusil: { n: "Escamas de dragón", s: 1, m: 1, c: ["#2f8a4a", "#0e3a20", "#1f6a38"], f: (g) => { for (let y = 16, k = 0; y > -20; y -= 4, k++) for (let x = -28 + (k & 1) * 3; x < 54; x += 6) { g.beginPath(); g.arc(x, y, 3.600, 0, Math.PI); g.fillStyle = (x + y) % 5 > 1 ? "#4ad07a" : "#c8f04a"; g.globalAlpha *= 0.999; g.fill(); g.strokeStyle = "#06200f"; g.lineWidth = 1; g.stroke(); } } },
  m_barredora: { n: "Circuito", s: 1, m: 1, c: ["#0c3a3a", "#041616", "#0a2c30"], f: (g) => { g.strokeStyle = "#35f0d0"; g.lineWidth = 1.200; spots(g, 22, (x, y, r) => { const l = 4 + r() * 9, v = r() < 0.5 ? 4 : -4; g.beginPath(); g.moveTo(x, y); g.lineTo(x + l, y); g.lineTo(x + l + 3, y + v); g.stroke(); ball(g, x, y, 1.300, "#d8fff4"); }); } },
  m_as: { n: "Constelación", s: 1, m: 1, c: ["#101a4a", "#060a20", "#1a2a6a"], f: (g) => { let q = null; spots(g, 30, (x, y, r) => { if (q && Math.abs(q[0] - x) < 24) { g.strokeStyle = "#8ab0ff90"; g.lineWidth = 0.8; g.beginPath(); g.moveTo(...q); g.lineTo(x, y); g.stroke(); } ball(g, x, y, 0.7 + r() * 1.400, "#fff"); q = [x, y]; }); } },
  m_ases: { n: "Baraja marcada", s: 1, m: 1, c: ["#f4ead4", "#a88a5a", "#e0d0ac"], f: (g) => { for (let x = -24, i = 0; x < 52; x += 7, i++) for (let y = -12; y < 16; y += 9) { g.save(); g.translate(x + (y > -5 ? 3.500 : 0), y); g.scale(0.3, 0.3); sh(g, SUITS[(i + (y > -5 ? 1 : 0)) % 4], (i + (y > -5 ? 1 : 0)) % 2 ? "#1a1210" : "#c8201a"); g.restore(); } } },
  m_casa: { n: "Oro viejo", s: 1, m: 1, c: ["#e8b84a", "#6a4410", "#c08a24"], f: (g) => curl(g, "#fff0b0", 1.400) },
  m_baraja: { n: "Filo de sangre", s: 1, m: 1, c: ["#c8ccd4", "#4a4e58", "#8a8f9a"], f: (g) => { for (let x = -26; x < 54; x += 6) { const h = 5 + ((x * 7) % 11 + 11) % 11; g.fillStyle = "#a01018"; g.beginPath(); g.moveTo(x, -18); g.lineTo(x + 6, -18); g.lineTo(x + 4.500, -14 + h); g.arc(x + 3, -14 + h, 1.600, 0, Math.PI); g.fill(); } } },
  m_fichas: { n: "Peligro", s: 1, m: 1, c: ["#ffc81a", "#5a4204", "#e0a80a"], f: (g) => { g.strokeStyle = "#14100a"; g.lineWidth = 4; for (let x = -50; x < 70; x += 9) { g.beginPath(); g.moveTo(x, 18); g.lineTo(x + 20, -18); g.stroke(); } } },
  m_rayo: { n: "Plasma", s: 1, m: 1, c: ["#5a1aa8", "#1c0640", "#8a3ae0"], f: (g) => { for (const [w, c] of [[3.4, "#ff5ae080"], [1.200, "#ffe0ff"]]) { g.strokeStyle = c; g.lineWidth = w; for (let i = 0; i < 5; i++) { g.beginPath(); for (let x = -28; x < 54; x += 3) { const y = S(x * 0.2 + i * 1.7) * 8 + (i - 2) * 3; x === -28 ? g.moveTo(x, y) : g.lineTo(x, y); } g.stroke(); } } } },
};
export const MUERTES = {
  azul: { n: "Llama azul", p: 150, c: ["#2a6aff", "#5ac8ff", "#d8f4ff", "#1a3a9a"], m: "#0c1a3a" }, toxica: { n: "Residuo tóxico", p: 150, c: ["#7ad02a", "#c8ff5a", "#3a7a14", "#e8ffb0"], m: "#1c3a0c" },
  tinta: { n: "Tinta negra", p: 120, c: ["#0c0c14", "#24243a", "#06060a", "#5a5a80"], m: "#08080e" }, petalos: { n: "Pétalos", p: 150, c: ["#e05a7a", "#ffc0d0", "#a81c40", "#fff0f4"], m: "#3a0c1a" }, purpurina: { n: "Purpurina", p: 180, c: ["#ff7ad0", "#ffe08a", "#8af0ff", "#ffffff"], m: "#3a1a3a", r: "#ffc0f0" }, confeti: { n: "Confeti", p: 180, c: ["#ff4a4a", "#ffd24a", "#4ad07a", "#4a9aff"], m: "#2a2a3a" }, monedas: { n: "Lluvia de monedas", p: 240, c: ["#ffd24a", "#fff0a0", "#c8901a", "#8a5a0c"], m: "#3a2608", r: "#ffd24a" },
  infierno: { n: "Fuego infernal", s: 1, c: ["#ff4a0a", "#ffb01f", "#fff0a0", "#8a1404"], m: "#2a0c04", r: "#ff5a1a" }, ventisca: { n: "Ventisca", s: 1, c: ["#e8f6ff", "#9adfff", "#ffffff", "#4a9ac8"], m: "#1a3444", r: "#c8f0ff" }, abismo: { n: "Al abismo", s: 1, c: ["#7a2aff", "#c08aff", "#1a0830", "#ffffff"], m: "#140626", r: "#8a3aff" },
};
export const LUCES = { ambar: { n: "Farol antiguo", p: 100, c: "#ffb04a" }, turquesa: { n: "Turquesa", p: 120, c: "#5af0e0" }, violeta: { n: "Ultravioleta", p: 140, c: "#9a7aff" }, rosa: { n: "Neón rosa", p: 140, c: "#ff8ac8" }, fria: { n: "Luz fría", p: 100, c: "#b8dcff" }, verde: { n: "Visión nocturna", p: 120, c: "#7aff8a" }, roja: { n: "Luz de emergencia", p: 120, c: "#ff6a5a" }, espectral: { n: "Luz espectral", s: 1, c: "#b07aff" }, aurora: { n: "Aurora boreal", s: 1, c: "#5affc0" } };
export const ROPA = { zpiel: TRAJES, zarma: CAMOS, zmuerte: MUERTES, zluz: LUCES, zgorro: GORROS, zmoch: PACKS, zgesto: GESTOS, zlapida: LAPIDAS };
export const TIPO = { zpiel: "Trajes", zarma: "Camuflajes", zmuerte: "Muertes", zluz: "Linternas", zgorro: "Cabeza", zmoch: "Espalda", zgesto: "Gestos", zlapida: "Lápidas" };
// Lo que lleva puesto un jugador, en una sola palabra
export const vestido = (l = {}) => [TRAJES[l.zpiel?.s] ? l.zpiel.s : "soldado", PACKS[l.zmoch?.s] ? l.zmoch.s : "", GORROS[l.zgorro?.s] ? l.zgorro.s : ""].join("+");

// Arma con su camuflaje
export const paintGun = (id, up, camo, k = 2.4) => cv(66, 34, (g) => { g.translate(23, 17); const c = CAMOS[camo]; drawGun(g, id, up, c?.c); if (c) { g.globalCompositeOperation = "source-atop"; g.globalAlpha = 0.85; c.f(g); g.globalAlpha = 0.35; const q = g.createLinearGradient(0, -12, 0, 14); q.addColorStop(0, "#fff"); q.addColorStop(0.35, "#fff0"); q.addColorStop(1, "#000"); g.fillStyle = q; g.fillRect(-30, -20, 80, 44); g.globalAlpha = 1; g.globalCompositeOperation = "source-over"; } }, k);
// Muestra de cada artículo para la tienda
const cache = {};
export function muestra(kind, st) {
  const key = `${kind}-${st}`; if (cache[key]) return cache[key];
  const c = cv(120, 92, (g) => {
    const k = g.createRadialGradient(60, 50, 4, 60, 50, 66); k.addColorStop(0, "#2a2320"); k.addColorStop(1, "#0a0807"); g.fillStyle = k; g.fillRect(0, 0, 120, 92);
    if (kind === "zpiel") { g.fillStyle = "#0008"; g.beginPath(); g.ellipse(60, 83, 21, 6, 0, 0, PI2); g.fill(); posa(g, st, 60, 83, 1.480); }
    if (kind === "zgorro") posa(g, `soldado++${st}`, 58, 160, 2.700, 1);
    if (kind === "zmoch") { g.fillStyle = "#0008"; g.beginPath(); g.ellipse(60, 84, 21, 6, 0, 0, PI2); g.fill(); posa(g, `soldado+${st}+`, 60, 84, 1.420, -2.150); }
    if (kind === "zgesto") { const q = GESTOS[st].f({ sevillanas: 0.35, reverencia: 1.300, victoria: 0.2, baile: 0.2 }[st] ?? 0.14); g.fillStyle = "#0008"; g.beginPath(); g.ellipse(60, 85, 20, 6, 0, 0, PI2); g.fill(); posa(g, "superviviente", 60, 85 - (q.hop || 0), 1.300, 1 + (q.da || 0), q.arms, { mv: 0.2, ...q }); }
    if (kind === "zlapida") lapida(g, st, 60, 80, 1.560);
    if (kind === "zarma") g.drawImage(paintGun("fusil", false, st, 4), 2, 16, 116, 60);
    if (kind === "zmuerte") { const m = MUERTES[st]; ball(g, 60, 62, 22, m.m); let s = 9; const r = () => (s = (s * 16807) % 2147483647) / 2147483647; for (let i = 0; i < 46; i++) { const a = r() * PI2, d = 6 + r() * 38; ball(g, 60 + C(a) * d, 50 + S(a) * d * 0.8, 1.4 + r() * 4, m.c[(r() * m.c.length) | 0]); } if (m.r) { g.strokeStyle = m.r; g.lineWidth = 3; g.beginPath(); g.arc(60, 48, 38, 0, PI2); g.stroke(); } }
    if (kind === "zluz") { const q = g.createRadialGradient(20, 78, 2, 20, 78, 100); q.addColorStop(0, "#fff"); q.addColorStop(0.2, LUCES[st].c); q.addColorStop(1, LUCES[st].c + "00"); g.fillStyle = q; g.beginPath(); g.moveTo(18, 80); g.lineTo(82, -8); g.lineTo(128, 44); g.fill(); g.save(); g.translate(18, 80); g.rotate(-0.7); box(g, -12, -5, 22, 10, 3, "#3a3a38"); box(g, 8, -7, 8, 14, 2, "#5a5a55"); g.restore(); }
  }, 2.5); return (cache[key] = c.toDataURL());
}
