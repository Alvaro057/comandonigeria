// Plano del mapa para el menú de la partida: salas abiertas y cerradas, lo que ya conoces y dónde está cada uno
import { T, PERKS, GUNS } from "./ztreglas.js";
export function plano(cvs, S, tint) {
  const { ROOMS, SPOTS, COLS, ROWS } = S.M;
  const w = cvs.clientWidth || 320, k = w / COLS, h = ROWS * k, d = Math.min(3, devicePixelRatio || 1), g = cvs.getContext("2d"); cvs.width = w * d; cvs.height = h * d; cvs.style.height = `${h}px`; g.setTransform(d, 0, 0, d, 0, 0); g.clearRect(0, 0, w, h); g.textAlign = "center"; g.textBaseline = "middle"; g.lineJoin = "round";
  ROOMS.forEach((r, i) => { if (!S.open.has(i)) return; g.beginPath(); g.roundRect(r.x * k + 1, r.y * k + 1, r.w * k - 2, r.h * k - 2, 5); g.fillStyle = S.M.out.includes(i) ? "#24384a" : "#3a1a16"; g.fill(); g.strokeStyle = "#c8943a"; g.lineWidth = 1.6; g.stroke(); });
  for (const o of S.doors) { const [a, b] = o.t, x = ((a[0] + b[0] + 1) / 2) * k, y = ((a[1] + b[1] + 1) / 2) * k, v = a[0] === b[0]; if (o.open) { g.fillStyle = "#c8943a"; g.fillRect(x - (v ? k * 0.7 : k), y - (v ? k : k * 0.7), v ? k * 1.4 : k * 2, v ? k * 2 : k * 1.4); continue; } if (!S.open.has(o.a) && !S.open.has(o.b)) continue; const t = o.power && !S.power ? "Luz" : String(o.cost), z = t.length * 7 + 9; g.beginPath(); g.roundRect(x - z / 2, y - 8, z, 16, 8); g.fillStyle = "#c8281a"; g.fill(); g.fillStyle = "#fff"; g.font = "600 12px Outfit, sans-serif"; g.fillText(t, x, y + 0.5); }
  const dot = (x, y, c, t, f = "#0c0807") => { g.beginPath(); g.arc(x, y, 8, 0, 7); g.fillStyle = c; g.fill(); g.fillStyle = f; g.font = "700 11px Outfit, sans-serif"; g.fillText(t, x, y + 0.5); };
  for (const s of SPOTS) { if (!S.open.has(s.room)) continue; const x = Math.max(9, Math.min(w - 9, (s.x + (s.w || 1) / 2) * k)), y = Math.max(9, Math.min(h - 9, (s.y + 0.5) * k)); if (s.k === "box" && S.box.at === s) dot(x, y, "#7ad0ff", "?"); if (s.k === "perk") dot(x, y, PERKS[s.id].c, PERKS[s.id].n[0]); if (s.k === "power" && !S.power) dot(x, y, "#ffe07a", "!"); if (s.k === "up") dot(x, y, "#b08aff", "+"); if (s.k === "gun") dot(x, y, "#d8ccb4", GUNS[s.id].n[0]); }
  if (S.can?.st === "sigue") dot((S.can.x / T) * k, (S.can.y / T) * k, "#e8b070", "");
  if (S.egg.bell && S.egg.step === 1) dot((S.egg.bell.x / T) * k, (S.egg.bell.y / T) * k, "#ffd24a", "♪");
  if (S.egg.cosa && S.egg.step === 1) dot((S.egg.cosa.x / T) * k, (S.egg.cosa.y / T) * k, "#a8ffe0", "?");
  for (const q of S.M.trenes || []) { const ab = q.rooms.filter((n) => S.open.has(n)); for (const n of ab) { const r = ROOMS[n]; g.strokeStyle = q.c; g.lineWidth = 3; g.globalAlpha = 0.6; g.beginPath(); g.moveTo(r.x * k + 2, (q.y + 2) * k); g.lineTo((r.x + r.w) * k - 2, (q.y + 2) * k); g.stroke(); g.globalAlpha = 1; } }
  for (const o of S.tonics) dot((o.x / T) * k, (o.y / T) * k, "#ff4a80", "+", "#fff");
  for (const p of S.ps) { if (p.off || p.out === 2) continue; const x = (p.x / T) * k, y = (p.y / T) * k; g.beginPath(); g.arc(x, y, p === S.me ? 6.5 : 5.5, 0, 7); g.fillStyle = p === S.me ? "#fff" : tint[p.n]; g.fill(); g.lineWidth = 2.5; g.strokeStyle = "#0c0807"; g.stroke(); }
}
export const LEYENDA = `<div class="zp-key"><span style="--c:#fff">Tú</span><span style="--c:#7ad0ff">Caja misteriosa</span><span style="--c:#d8ccb4">Armas</span><span style="--c:#ff9a3c">Ventajas</span><span style="--c:#b08aff">Mejorar arma</span></div>`;
