// Ztarders: todo lo que se dibuja una vez (el casino, los cuerpos, las armas) y se reutiliza en cada fotograma.
import { T, COLS, ROWS, ROOMS, FURN, SPOTS, WINDOWS, HOLES, GUNS, PERKS, DOORS } from "./ztreglas.js";

const PI2 = Math.PI * 2, S = Math.sin, C = Math.cos;
export const cv = (w, h, fn, s = 1) => { const c = document.createElement("canvas"); c.width = Math.ceil(w * s); c.height = Math.ceil(h * s); const g = c.getContext("2d"); g.scale(s, s); fn(g); return c; };
const P = {}, path = (d) => (P[d] ||= new Path2D(d));
export const sh = (g, d, f, st, w = 1.5) => { const p = path(d); if (f) { g.fillStyle = f; g.fill(p, "evenodd"); } if (st) { g.strokeStyle = st; g.lineWidth = w; g.lineJoin = "round"; g.stroke(p); } };
export const ball = (g, x, y, r, c) => { g.fillStyle = c; g.beginPath(); g.arc(x, y, r, 0, PI2); g.fill(); };
export const box = (g, x, y, w, h, r, f, st, lw = 1.5) => { g.beginPath(); g.roundRect(x, y, w, h, r); if (f) { g.fillStyle = f; g.fill(); } if (st) { g.strokeStyle = st; g.lineWidth = lw; g.stroke(); } };
const glow = (g, x, y, r, c, a = 0.5) => { const k = g.createRadialGradient(x, y, 0, x, y, r); k.addColorStop(0, c); k.addColorStop(1, c + "00"); g.globalAlpha = a; g.fillStyle = k; g.fillRect(x - r, y - r, r * 2, r * 2); g.globalAlpha = 1; };
export const CHIP = ["#ff4a6a", "#35c8ff", "#ffd24a", "#5cff8a", "#c47dff", "#ffffff"];
export function chip(g, x, y, r, c) { ball(g, x, y, r, c); g.strokeStyle = "#fff"; g.lineWidth = r * 0.32; g.setLineDash([r * 0.6, r * 0.6]); g.beginPath(); g.arc(x, y, r * 0.8, 0, PI2); g.stroke(); g.setLineDash([]); ball(g, x, y, r * 0.48, "#ffffff55"); }

// ── Armas de lado, mirando a la derecha; el puño queda en el origen ──
const BODY = {
  pistola: (g, m, d, w) => { box(g, -2, -5, 19, 6, 1.5, m); box(g, -1, 0, 6, 8, 1.5, w); box(g, 15, -4, 4, 3, 0, d); },
  recortada: (g, m, d, w) => { box(g, -12, -2, 13, 6, 2, w); box(g, 0, -5, 25, 4, 1, m); box(g, 0, -1, 25, 4, 1, d); box(g, 9, 2, 10, 4, 2, w); },
  subfusil: (g, m, d, w) => { box(g, -10, -4, 28, 7, 2, m); box(g, 17, -3, 8, 3, 0, d); box(g, 7, 2, 5, 12, 1, d); box(g, -1, 2, 5, 7, 1, w); },
  fusil: (g, m, d, w) => { box(g, -17, -3, 14, 7, 2, w); box(g, -4, -5, 27, 8, 2, m); box(g, 22, -3, 13, 3, 0, d); sh(g, "M9 2h6l3 11h-6z", d); box(g, 1, -9, 9, 3, 1, d); },
  barredora: (g, m, d, w) => { box(g, -14, -3, 14, 7, 2, w); box(g, -1, -6, 30, 5, 1, m); ball(g, 9, 4, 6.5, d); box(g, 14, -1, 13, 5, 2, w); },
  as: (g, m, d, w) => { box(g, -19, -3, 19, 7, 3, w); box(g, -1, -4, 22, 6, 2, m); box(g, 20, -3, 23, 2.6, 0, d); box(g, 1, -11, 15, 5, 2, d); ball(g, 16, -8.5, 2.6, "#7ff0ff"); },
  ases: (g, m, d, w) => { for (const y of [-6, 4]) { box(g, -2, y - 3, 18, 5, 1.5, m); box(g, -1, y + 1, 5, 5, 1, w); box(g, 14, y - 2, 4, 2.5, 0, d); } },
  casa: (g, m, d, w) => { box(g, -16, -4, 15, 9, 2, w); box(g, -2, -7, 27, 11, 2, m); for (const y of [-6, -2.5, 1]) box(g, 24, y, 15, 2.4, 0, d); box(g, 2, 3, 13, 10, 3, d); },
  baraja: (g, m) => { [-0.5, -0.17, 0.17, 0.5].forEach((a, i) => { g.save(); g.rotate(a); box(g, 6, -5, 17, 11, 2, "#fff", "#2a1440", 1); ball(g, 14, 0.5, 2.6, i % 2 ? "#e0243f" : "#1a1a24"); g.restore(); }); ball(g, 3, 0, 5, m); },
  fichas: (g, m, d, w) => { box(g, -12, -3, 12, 7, 2, w); box(g, -1, -8, 30, 13, 5, m); ball(g, 28, -1.5, 6, d); chip(g, 28, -1.5, 4.5, "#ff4a6a"); chip(g, 8, 6, 4.5, "#35c8ff"); },
  rayo: (g, m, d) => { box(g, -10, -4, 24, 9, 4, m); g.strokeStyle = "#35f0ff"; g.lineWidth = 2; for (let i = 0; i < 3; i++) { g.beginPath(); g.ellipse(15 + i * 6, 0, 2.4, 7 - i * 1.4, 0, 0, PI2); g.stroke(); } ball(g, 33, 0, 3.4, "#c8ffff"); box(g, -2, 3, 5, 8, 1, d); },
};
export const drawGun = (g, id, up) => BODY[id](g, up ? "#ffd24a" : "#7f8aa3", up ? "#a86a08" : "#39415a", up ? "#fff0b0" : "#8a5428");
export const gunURL = (id, up) => cv(66, 34, (g) => { g.translate(23, 17); drawGun(g, id, up); }, 3).toDataURL();

// ── Cabezas: la foto de una carta recortada en redondo, o un zombi de dibujo si aún no hay ──
const TOON = [["#8fd06a", "#3a6a2a"], ["#7ac8a0", "#2a5a4a"], ["#a8c85c", "#5a6a1c"], ["#8ab4d0", "#2a4a6a"], ["#c0a0d8", "#5a3a7a"]];
export const toonHead = (i) => cv(96, 96, (g) => { const [a, b] = TOON[i % 5]; g.translate(48, 48); ball(g, -40, 4, 8, a); ball(g, 40, 4, 8, a); ball(g, 0, 0, 40, a); g.lineWidth = 5; g.strokeStyle = b; g.stroke(); sh(g, "M-38-14Q-30-46 0-44 30-46 38-14 20-28 8-24-6-30-18-22-30-24-38-14Z", b); ball(g, -15, 0, 12, "#fff"); ball(g, 15, -1, i % 2 ? 9 : 13, "#fff"); ball(g, -13, 1, 5, "#1a1020"); ball(g, 14, 0, 5, "#1a1020"); sh(g, i % 2 ? "M-18 20Q0 34 18 20L14 30Q0 38-14 30Z" : "M-18 26Q0 14 18 26L14 30Q0 22-14 30Z", "#3a1020"); box(g, -7, 20, 6, 6, 1, "#fff"); });
export const photoHead = (img, ring = "#7dff6a") => cv(120, 120, (g) => { g.translate(60, 60); for (let i = 0; i < 14; i++) { const a = (i / 14) * PI2; ball(g, C(a) * 50, S(a) * 50, 8.5, "#3d8a3a"); } ball(g, 0, 0, 53, ring); g.save(); g.beginPath(); g.arc(0, 0, 48, 0, PI2); g.clip(); const s = Math.min(img.naturalWidth || img.width, img.naturalHeight || img.height); g.drawImage(img, ((img.naturalWidth || img.width) - s) / 2, ((img.naturalHeight || img.height) - s) / 2, s, s, -48, -48, 96, 96); g.restore(); });
export const heroHead = (img) => cv(120, 120, (g) => { g.translate(60, 60); ball(g, 0, 0, 55, "#7a4f0c"); ball(g, 0, 0, 52, "#ffd24a"); if (img) { g.save(); g.beginPath(); g.arc(0, 0, 46, 0, PI2); g.clip(); const w = img.naturalWidth, h = img.naturalHeight, s = Math.min(w, h); g.drawImage(img, (w - s) / 2, (h - s) / 2, s, s, -46, -46, 92, 92); g.restore(); } else { ball(g, 0, 0, 46, "#e8b48a"); sh(g, "M-46-6Q-40-48 0-46 40-48 46-6 20-24-46-6Z", "#3a2010"); box(g, -34, -8, 30, 18, 8, "#120a1c"); box(g, 4, -8, 30, 18, 8, "#120a1c"); box(g, -6, -4, 12, 4, 0, "#120a1c"); sh(g, "M-16 22Q4 34 20 18", null, "#6a2a1c", 5); } });

// ── Cuerpos ──
const SUIT = { normal: [["#4a5a8a", "#e8e4f4"], ["#7a3a4a", "#f4e4d0"], ["#3f6a4a", "#f4f0e0"], ["#6a5a3a", "#fff"], ["#5a4a7a", "#ffe0f0"]], portero: [["#15131f", "#fff"]], crupier: [["#a01c34", "#fff"]], cobrador: [["#ffb01f", "#3a1a04"]], jefe: [["#1a0f2a", "#ffd24a"]], yo: [["#f4f0ff", "#1a1030"]] };
export const bodies = (kind) => SUIT[kind].map(([a, b], i) => cv(60, 48, (g) => { g.translate(30, 22); sh(g, "M-19-6Q-20-16-8-17H8Q20-16 19-6L16 17Q0 22-16 17Z", a, "#0009", 2); sh(g, "M-7-17H7L2 6H-2Z", b); if (kind === "crupier") { sh(g, "M-19-6Q-20-16-8-17L-3 18-16 17ZM19-6Q20-16 8-17L3 18 16 17Z", "#1f1a2a"); } sh(g, "M-7-15L0-11 7-15V-8L0-11-7-8Z", kind === "jefe" ? "#e0243f" : kind === "yo" ? "#e0243f" : "#1a1020"); if (kind === "normal") { sh(g, "M-14 5l6 3-5 4zM9 9l6-2-2 8z", "#0005"); ball(g, 11, -4, 2.6, CHIP[i]); } if (kind === "portero") box(g, -13, -3, 6, 4, 1, "#ffd24a"); }, 2));

// ── El casino entero, pintado una vez ──
const FLOOR = [["#6e1730", "#8a2140", "#d8a13c"], ["#3a1a6e", "#4a2488", "#ff5fc8"], ["#0f4a34", "#136043", "#ffd24a"], ["#2a2540", "#3a3458", "#8a7ac0"], ["#5a3218", "#6b3d1e", "#2a1408"], ["#1a2a5e", "#22367a", "#ffd24a"], ["#3a3a48", "#474758", "#ffd24a"]];
const SIGN = ["#ffd24a", "#ff5fc8", "#5cff8a", "#c49aff", "#ff9a3c", "#5cc8ff", "#ffd24a"];
export function casino(Q) {
  return cv(COLS * T, ROWS * T, (g) => {
    g.fillStyle = "#121a2e"; g.fillRect(0, 0, COLS * T, ROWS * T); g.fillStyle = "#1a2440"; for (let y = 0; y < ROWS; y++) for (let x = 0; x < COLS; x++) if ((x + y) % 2) g.fillRect(x * T + 1, y * T + 1, T - 2, T - 2);
    const solid = new Uint8Array(COLS * ROWS).fill(1); for (const r of ROOMS) for (let y = r.y; y < r.y + r.h; y++) for (let x = r.x; x < r.x + r.w; x++) solid[y * COLS + x] = 0; for (const d of DOORS) for (const [x, y] of d.t) solid[y * COLS + x] = 0;
    // Suelos
    ROOMS.forEach((r, i) => {
      const [a, b, c] = FLOOR[i], X = r.x * T, Y = r.y * T, W = r.w * T, H = r.h * T; g.fillStyle = a; g.fillRect(X, Y, W, H); g.save(); g.beginPath(); g.rect(X, Y, W, H); g.clip();
      if (i === 3 || i === 6) { for (let y = 0; y < r.h; y++) for (let x = 0; x < r.w; x++) if ((x + y) % 2) { g.fillStyle = b; g.fillRect(X + x * T, Y + y * T, T, T); } if (i === 6) { g.strokeStyle = "#0004"; g.lineWidth = 1; for (let x = 0; x <= r.w; x += 2) { g.beginPath(); g.moveTo(X + x * T, Y); g.lineTo(X + x * T, Y + H); g.stroke(); } } }
      else if (i === 4) { for (let y = 0; y < r.h * 2; y++) { g.fillStyle = y % 2 ? a : b; g.fillRect(X, Y + y * 16, W, 16); g.fillStyle = "#0003"; g.fillRect(X, Y + y * 16 + 15, W, 1); for (let x = 0; x < 6; x++) g.fillRect(X + ((x * 97 + y * 53) % W), Y + y * 16, 1.5, 16); } }
      else { for (let y = -1; y < r.h / 2 + 1; y++) for (let x = -1; x < r.w / 2 + 1; x++) { const px = X + x * 64 + (y % 2 ? 32 : 0), py = Y + y * 64 + 32; g.fillStyle = b; g.beginPath(); g.moveTo(px, py - 30); g.lineTo(px + 30, py); g.lineTo(px, py + 30); g.lineTo(px - 30, py); g.fill(); g.globalAlpha = 0.5; g.fillStyle = c; g.beginPath(); g.moveTo(px, py - 6); g.lineTo(px + 6, py); g.lineTo(px, py + 6); g.lineTo(px - 6, py); g.fill(); g.globalAlpha = 1; } }
      g.strokeStyle = c; g.globalAlpha = 0.55; g.lineWidth = 2; g.strokeRect(X + 10, Y + 10, W - 20, H - 20); g.globalAlpha = 1;
      if (i === 0) { g.fillStyle = "#b01c3c"; g.fillRect(24 * T, Y, 2 * T, H); g.fillStyle = "#ffd24a"; g.fillRect(24 * T, Y, 3, H); g.fillRect(26 * T - 3, Y, 3, H); }
      if (i === 3) { g.translate(25 * T, 24.5 * T); for (const [rr, cc] of [[150, "#8a7ac030"], [118, "#ffd24a40"]]) { ball(g, 0, 0, rr, cc); } g.strokeStyle = "#ffd24a90"; g.lineWidth = 3; g.beginPath(); g.arc(0, 0, 118, 0, PI2); g.stroke(); }
      g.restore(); const k = g.createLinearGradient(0, Y, 0, Y + 26); k.addColorStop(0, "#000a"); k.addColorStop(1, "#0000"); g.fillStyle = k; g.fillRect(X, Y, W, 26);
    });
    for (const d of DOORS) for (const [x, y] of d.t) { g.fillStyle = "#2a1a3a"; g.fillRect(x * T, y * T, T, T); g.fillStyle = "#ffd24a70"; d.t[0][0] === d.t[1][0] ? (g.fillRect(x * T, y * T, 3, T), g.fillRect(x * T + T - 3, y * T, 3, T)) : (g.fillRect(x * T, y * T, T, 3), g.fillRect(x * T, y * T + T - 3, T, 3)); }
    // Paredes: por debajo se les ve el frente
    const at = (x, y) => x < 0 || y < 0 || x >= COLS || y >= ROWS || solid[y * COLS + x];
    for (let y = 0; y < ROWS; y++) for (let x = 0; x < COLS; x++) { if (!at(x, y)) continue; let near = false; for (let b = -1; b < 2; b++) for (let a = -1; a < 2; a++) if (!at(x + a, y + b)) near = true; if (!near) continue; const X = x * T, Y = y * T; g.fillStyle = "#251640"; g.fillRect(X, Y, T, T); if (!at(x, y + 1)) { g.fillStyle = "#3b2263"; g.fillRect(X, Y + 7, T, 25); g.fillStyle = "#2a1748"; g.fillRect(X, Y + 21, T, 11); g.fillStyle = "#d8a13c"; g.fillRect(X, Y + 20, T, 1.6); g.fillStyle = "#ffffff14"; g.fillRect(X + 4, Y + 23, T - 8, 7); } g.fillStyle = "#7a4fc0"; if (!at(x, y + 1)) g.fillRect(X, Y + 6, T, 1.6); if (!at(x, y - 1)) g.fillRect(X, Y, T, 1.6); if (!at(x - 1, y)) g.fillRect(X, Y, 1.6, T); if (!at(x + 1, y)) g.fillRect(X + T - 1.6, Y, 1.6, T); }
    // Muebles
    const under = (x, y, w, h) => { g.fillStyle = "#0006"; g.beginPath(); g.roundRect(x + 3, y + 5, w, h, 8); g.fill(); };
    for (const f of FURN) { const X = f.x * T, Y = f.y * T, W = f.w * T, H = f.h * T, mx = X + W / 2, my = Y + H / 2; if (f.k !== "planta") under(X, Y, W, H);
      if (f.k === "mostrador") { box(g, X + 1, Y + 2, W - 2, H - 4, 6, "#7a4520", "#d8a13c", 2); box(g, X + 5, Y + 5, W - 10, 12, 4, "#a8642c"); ball(g, X + 26, Y + 12, 5, "#ffd24a"); ball(g, X + 26, Y + 9, 2, "#fff"); box(g, X + 60, Y + 6, 20, 10, 2, "#f4f0ff"); }
      else if (f.k === "sofa") { box(g, X + 1, Y + 2, W - 2, H - 4, 9, "#a01c4a", "#5a0c28", 2); for (let i = 0; i < f.w; i++) box(g, X + 7 + i * 29, Y + 9, 27, 17, 5, "#d0306a"); }
      else if (f.k === "planta") { ball(g, mx, my + 6, 10, "#8a4a20"); for (let i = 0; i < 8; i++) { const a = (i / 8) * PI2; g.save(); g.translate(mx, my); g.rotate(a); sh(g, "M0-3Q12-8 18 0 12 8 0 3Z", i % 2 ? "#2f9a4a" : "#4fc06a"); g.restore(); } }
      else if (f.k === "tragaperras") { for (let i = 0; i < f.w; i++) { const q = X + i * T; box(g, q + 2, Y - 3, T - 4, T + 2, 5, ["#d8246a", "#7a2fd0", "#d88a1c", "#1f8ad0"][i % 4], "#ffe08a", 1.5); box(g, q + 6, Y + 5, T - 12, 12, 2, "#0a0414"); box(g, q + 6, Y + 20, T - 12, 6, 2, "#0005"); ball(g, q + T - 4, Y + 8, 2.4, "#ff4a5c"); } }
      else if (f.k === "ruleta") { box(g, X + 2, Y + 3, W - 4, H - 6, 14, "#7a4520", "#d8a13c", 2); box(g, X + 8, Y + 9, W - 16, H - 18, 10, "#0e6b3f"); for (let a = 0; a < 6; a++) for (let b = 0; b < 3; b++) box(g, X + 58 + a * 10.5, Y + 15 + b * 12, 9, 10, 1, (a + b) % 2 ? "#d8243f" : "#15131f"); }
      else if (f.k === "blackjack") { box(g, X + 2, Y + 3, W - 4, H - 6, 28, "#7a4520", "#d8a13c", 2); box(g, X + 8, Y + 9, W - 16, H - 18, 22, "#14614a"); for (let i = 0; i < 4; i++) { box(g, X + 24 + i * 22, Y + 34, 10, 14, 2, "#fff"); ball(g, X + 29 + i * 22, Y + 41, 2, i % 2 ? "#d8243f" : "#15131f"); } for (let i = 0; i < 3; i++) chip(g, X + 40 + i * 14, Y + 20, 4.5, CHIP[i]); }
      else if (f.k === "fuente") { box(g, X, Y, W, H, 40, "#c8c0e0", "#7a6aa8", 3); box(g, X + 9, Y + 9, W - 18, H - 18, 32, "#2a8ad0"); ball(g, mx, my, 19, "#c8c0e0"); ball(g, mx, my, 14, "#5cc8ff"); }
      else if (f.k === "columna") { ball(g, mx, my, 16, "#d8d0f0"); ball(g, mx, my, 12, "#f4f0ff"); g.strokeStyle = "#ffd24a"; g.lineWidth = 2; g.beginPath(); g.arc(mx, my, 14, 0, PI2); g.stroke(); }
      else if (f.k === "estante") { box(g, X, Y, W, H, 3, "#3a1c0c", "#d8a13c", 1.5); for (let i = 0; i < 22; i++) { const c = ["#5cff8a", "#ff9a3c", "#5cc8ff", "#ffd24a", "#ff5f7a"][(i * 3) % 5]; box(g, X + 8 + i * 11.2, Y + 9, 6, 17, 2, c); box(g, X + 9.6 + i * 11.2, Y + 4, 2.8, 6, 1, c); } }
      else if (f.k === "barra") { box(g, X, Y + 3, W, H - 6, 6, "#a8642c", "#ffd24a", 2); g.fillStyle = "#ffffff28"; g.fillRect(X + 8, Y + 8, W - 16, 4); for (let i = 0; i < 6; i++) { box(g, X + 22 + i * 40, Y + 14, 7, 9, 1, "#ffd24acc"); g.fillStyle = "#fff"; g.fillRect(X + 22 + i * 40, Y + 13, 7, 3); } for (let i = 0; i < 7; i++) { ball(g, X + 18 + i * 36, Y + T + 9, 7, "#1a0f1a"); ball(g, X + 18 + i * 36, Y + T + 8, 5.5, "#d0304a"); } }
      else if (f.k === "mesa") { ball(g, mx, my, 29, "#6b3d1e"); ball(g, mx, my, 25, "#a8642c"); box(g, mx - 12, my - 9, 7, 10, 1, "#ffd24a"); ball(g, mx + 9, my + 5, 6, "#f4f0ff"); }
      else if (f.k === "poker") { box(g, X + 1, Y + 2, W - 2, H - 4, 30, "#4a1c0c", "#ffd24a", 2.5); box(g, X + 9, Y + 10, W - 18, H - 20, 22, "#1a5a9a"); for (let i = 0; i < 5; i++) box(g, mx - 30 + i * 12.5, my - 8, 10, 14, 2, "#fff", "#1a1a24", 0.8); for (let i = 0; i < 6; i++) chip(g, X + 26 + ((i * 31) % 46), Y + 47 - (i % 2) * 30, 4, CHIP[i]); }
      else if (f.k === "billar") { box(g, X + 1, Y + 2, W - 2, H - 4, 8, "#5a2c10", "#d8a13c", 2); box(g, X + 9, Y + 10, W - 18, H - 20, 3, "#0f7a5a"); for (const [a, b] of [[10, 11], [W / 2, 9], [W - 10, 11], [10, H - 11], [W / 2, H - 9], [W - 10, H - 11]]) ball(g, X + a, Y + b, 5, "#0a0410"); for (let i = 0; i < 9; i++) ball(g, X + 40 + ((i * 37) % 86), Y + 20 + ((i * 17) % 26), 3.4, ["#fff", "#ffd24a", "#d8243f", "#2f6ad0", "#15131f"][i % 5]); }
      else if (f.k === "oro") { for (let i = 0; i < 9; i++) { const a = X + 4 + (i % 3) * 19, b = Y + 38 - ((i / 3) | 0) * 15; sh(g, `M${a} ${b + 14}L${a + 4} ${b}H${a + 15}L${a + 19} ${b + 14}Z`, "#ffc93c", "#8a5a08", 1.2); g.fillStyle = "#fff3b0"; g.fillRect(a + 5, b + 2, 9, 3); } }
      else if (f.k === "caja") { for (let i = 0; i < 3; i++) { box(g, X + i * T + 1, Y + 1, T - 2, T - 2, 4, "#5a6078", "#9aa4c0", 1.5); ball(g, X + i * T + 16, Y + 16, 8, "#39415a"); g.strokeStyle = "#ffd24a"; g.lineWidth = 2; g.beginPath(); g.arc(X + i * T + 16, Y + 16, 6, 0, PI2); g.moveTo(X + i * T + 16, Y + 10); g.lineTo(X + i * T + 16, Y + 22); g.stroke(); } }
    }
    for (const h of HOLES) { const x = (h.x + 0.5) * T, y = (h.y + 0.5) * T; ball(g, x, y, 19, "#1a0f2a"); ball(g, x, y, 15, "#050208"); g.strokeStyle = "#8a7ac0"; g.lineWidth = 2; g.setLineDash([5, 4]); g.beginPath(); g.arc(x, y, 19, 0, PI2); g.stroke(); g.setLineDash([]); }
    // Peanas, bebidas y armas de la pared
    for (const s of SPOTS) { const X = s.x * T, Y = s.y * T;
      if (s.k === "box") { g.fillStyle = "#0006"; g.fillRect(X + 2, Y + 8, 60, 26); box(g, X + 2, Y + 4, 60, 25, 5, "#2a1a3a", "#7a4fc0", 1.5); }
      if (s.k === "perk") { const p = PERKS[s.id]; g.fillStyle = "#0006"; g.fillRect(X + 3, Y + 6, T - 2, T); box(g, X + 2, Y - 8, T - 4, T + 6, 5, "#1a1028", p.c, 2.5); box(g, X + 7, Y - 2, T - 14, 16, 2, p.c); ball(g, X + 16, Y + 6, 5, "#fff"); box(g, X + 8, Y + 17, T - 16, 6, 2, "#0009"); }
      if (s.k === "up") { g.fillStyle = "#0007"; g.fillRect(X, Y + 8, 68, 30); box(g, X, Y - 10, 64, 42, 8, "#3a2404", "#ffd24a", 3); ball(g, X + 32, Y + 10, 15, "#ffd24a"); ball(g, X + 32, Y + 10, 11, "#5a3408"); }
      if (s.k === "bench") { g.fillStyle = "#0006"; g.fillRect(X + 3, Y + 5, T, T); box(g, X + 1, Y + 1, T - 2, T - 3, 4, "#8a5428", "#d8a13c", 2); box(g, X + 6, Y + 6, 12, 4, 1, "#c8d0e0"); ball(g, X + 21, Y + 19, 5, "#5a6078"); box(g, X + 6, Y + 17, 8, 7, 1, "#ff9a3c"); }
      if (s.k === "gun") { const wall = s.x === 0 ? [4, 0] : s.x === 49 ? [-4, 0] : [0, 3]; g.save(); g.translate(X + 16 + wall[0], Y + 15 + wall[1]); glow(g, 0, 0, 34, "#35e0ff", 0.55); g.scale(0.72, 0.72); g.shadowColor = "#35e0ff"; g.shadowBlur = 8; g.translate(-7, 0); drawGun(g, s.id); g.restore(); } }
    // Rótulos de neón y luz de ambiente
    ROOMS.forEach((r, i) => { const x = (r.x + (i === 0 || i === 3 || i === 6 ? 4 : r.w / 2)) * T, y = (r.y - 1) * T + 18; g.font = "600 15px Outfit, sans-serif"; g.textAlign = "center"; g.textBaseline = "middle"; g.shadowColor = SIGN[i]; g.shadowBlur = 10; g.fillStyle = "#fff"; if (i === 1 || i === 2) { g.fillText(r.name, (r.x + (i === 1 ? 11.5 : 3.6)) * T, y); } else if (i === 4 || i === 5) g.fillText(r.name, (r.x + (i === 4 ? 7.5 : 3.4)) * T, y); else g.fillText(r.name, x, y); g.shadowBlur = 0; });
    g.globalCompositeOperation = "lighter"; ROOMS.forEach((r, i) => { for (let a = 0; a < 3; a++) for (let b = 0; b < 2; b++) glow(g, (r.x + r.w * (0.18 + a * 0.32)) * T, (r.y + r.h * (0.28 + b * 0.46)) * T, 120, SIGN[i], 0.12); }); g.globalCompositeOperation = "source-over";
  }, Q);
}
