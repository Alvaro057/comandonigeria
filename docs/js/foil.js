// Marcos y texturas de las cartas. Todo se dibuja aquí una vez y se guarda
// como variable CSS: --frame-1…8 y --tx-*.
import { hasFrame, cardFrame } from "./marcos.js";
const root = document.documentElement.style;

// claro, oscuro, medio, sombra, destello
const METAL = {
  1: ["#f6f8fa", "#767d86", "#c3c9d0", "#3d4249", "#ffffff"],
  2: ["#8dffc0", "#0a7a3b", "#2bd473", "#06401d", "#e6fff0"],
  3: ["#9ccfff", "#0d4cc2", "#3a8cff", "#06225f", "#eaf5ff"],
  4: ["#e3bbff", "#6426b4", "#a55cf2", "#330e63", "#fdf0ff"],
  5: ["#fff0b0", "#a96f10", "#f5c348", "#5e3904", "#fffdea"],
  6: ["#ff7a6b", "#80040f", "#da1420", "#330005", "#ffe0d8"],
  7: ["#ffb3f0", "#6a4cff", "#35c8ff", "#1d1150", "#ffffff"],
  9: ["#ffffff", "#aebbd4", "#eef3ff", "#5f6b86", "#ffffff"],
};
const RAINBOW = ["#8a5cff", "#35d6ff", "#4dffb0", "#fff07a", "#ff9a4d", "#ff4fc3", "#8a5cff", "#35d6ff", "#58ffa8", "#ffe45c", "#ff4fc3", "#8a5cff"];

function frame(t, style) {
  const [a, b, c, d, hot] = METAL[t];
  const metal = t === 9 ? ["#ffffff", "#dfe8ff", "#fff3f8", "#c4d2ee", "#ffffff", "#e6fff7", "#ffffff", "#f3e8ff", "#b9c8e6", "#ffffff", "#fff6e4", "#ffffff"] : t === 7 ? RAINBOW : [a, c, b, d, b, a, hot, c, b, d, c, a, b, c, hot, a, b, d, c];
  const grad = (id, x1, y1, x2, y2, s = metal) => `<linearGradient id="${id}" gradientUnits="userSpaceOnUse" x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}">${s.map((k, i) => `<stop offset="${(i / (s.length - 1)).toFixed(3)}" stop-color="${k}"/>`).join("")}</linearGradient>`;
  const box = (i, r, w, s, x = "") => `<rect x="${i}" y="${i}" width="${300 - i * 2}" height="${400 - i * 2}" rx="${r}" stroke="${s}" stroke-width="${w}" ${x}/>`;
  // Esquina moderna: corte limpio en diagonal, con un filo de luz y dos muescas
  const corner = `<path d="M18.500 18.500H${t > 4 ? 62 : 50}L18.500 ${t > 4 ? 62 : 50}Z" fill="#0a0810"/><path d="M${t > 4 ? 65 : 53} 17.500L17.500 ${t > 4 ? 65 : 53}" stroke="url(#h)" stroke-width="4" fill="none"/><path d="M${t > 4 ? 63 : 51} 17.500L17.500 ${t > 4 ? 63 : 51}" stroke="${hot}" stroke-opacity=".8" stroke-width=".9" fill="none"/>
    <path d="M4 27L27 4H${t > 2 ? 47 : 39}L4 ${t > 2 ? 47 : 39}Z" fill="url(#g)"/><path d="M4 27L27 4" stroke="${hot}" stroke-width="1" fill="none"/>${t > 2 ? `<path d="M56 4H66L4 66V56Z" fill="${c}" opacity=".85"/>` : ""}${t > 4 ? `<path d="M75 4H80L4 80V75Z" fill="${hot}" opacity=".75"/>` : ""}`;
  if (hasFrame(style)) return cardFrame(style, METAL[t], grad("g", 0, 0, 300, 400) + grad("h", 300, 0, 0, 400));
  const flip = (x, y) => `<g transform="translate(${x ? 300 : 0} ${y ? 400 : 0})scale(${x ? -1 : 1} ${y ? -1 : 1})">${corner}</g>`;
  // Laterales: barras finas de luz en vez de remaches
  const bar = (x, y, h, w = 3.4) => `<rect x="${x - w / 2}" y="${y - h / 2}" width="${w}" height="${h}" rx="${w / 2}" fill="${hot}"/><rect x="${x - w / 2 - 2}" y="${y - h / 2 - 2}" width="${w + 4}" height="${h + 4}" rx="${w / 2 + 2}" fill="none" stroke="url(#g)" stroke-width="1"/>`;
  // Remate superior: placa angular que crece con la rareza
  const W = t > 4 ? 46 : 28, top = t < 4 ? "" : `<g transform="translate(150 0)"><path d="M-${W + 12} 2H${W + 12}L${W - 4} ${t > 4 ? 27 : 23}H-${W - 4}Z" fill="#0a0810" stroke="url(#h)" stroke-width="2.400"/>
    ${t > 4 ? `<g fill="${hot}">${Array.from({ length: Math.min(4, t - 3) }, (_, i) => `<path d="M${19 + i * 7} 9h4l-5 11h-4z" opacity="${1 - i * 0.2}"/><path d="M-${19 + i * 7} 9h-4l5 11h4z" opacity="${1 - i * 0.2}"/>`).join("")}</g><path d="M-13 21L-15 8-7 13 0 5 7 13 15 8 13 21Z" fill="url(#cr)" stroke="${hot}" stroke-width="1" stroke-linejoin="miter"/>` : `<path d="M-9 8H3L9 17H-3Z" fill="url(#cr)"/><path d="M-17 8h4l6 9h-4zM10 8h4l6 9h-4z" fill="${hot}" opacity=".7"/>`}</g>`;
  const glint = (x, y, rx, ry) => `<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" fill="url(#k)"/>`;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 300 400"><defs>${grad("g", 0, 0, 300, 400)}${grad("h", 300, 0, 0, 400)}${grad("cr", 0, 0, 0, 34, [hot, a, c, b])}
    <linearGradient id="in" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${b}" stop-opacity=".75"/><stop offset=".5" stop-color="${d}" stop-opacity=".3"/></linearGradient>
    <radialGradient id="k"><stop offset="0" stop-color="${hot}"/><stop offset=".3" stop-color="${hot}" stop-opacity=".6"/><stop offset="1" stop-color="${hot}" stop-opacity="0"/></radialGradient><filter id="s" x="-10%" y="-10%" width="120%" height="120%"><feGaussianBlur stdDeviation="5"/></filter></defs>
    <g fill="none"><rect x="21" y="21" width="258" height="358" rx="9" stroke="#000" stroke-opacity=".75" stroke-width="9" filter="url(#s)"/>
    ${box(9, 19, 18, "#0a0810")}${box(3, 24, 6, "url(#g)")}${box(1, 26, 0.9, hot, 'stroke-opacity=".6"')}${box(5.400, 22, 0.8, d)}${box(6.600, 21, 0.7, hot, 'stroke-opacity=".45"')}
    ${box(11, 17, 1.700, "url(#h)")}${box(13.500, 15, 0.6, d)}${box(17.500, 11, 4, "url(#g)")}${box(16, 12, 0.7, hot, 'stroke-opacity=".7"')}${box(19.600, 9, 0.7, "#000", 'stroke-opacity=".8"')}</g>
    ${flip(0, 0)}${flip(1, 0)}${flip(0, 1)}${flip(1, 1)}
    ${t >= 3 ? bar(10.5, 200, 44) + bar(289.5, 200, 44) : ""}${t >= 5 ? [148, 252].map((y) => bar(10.5, y, 18) + bar(289.5, y, 18)).join("") + bar(150, 390, 3.4, 44) : ""}${top}
    ${glint(214, 3, 50, 4.500)}${glint(3, 268, 4.500, 62)}${glint(297, 122, 4.500, 54)}${glint(92, 397, 48, 4.500)}${t >= 5 ? glint(27, 27, 13, 13) + glint(273, 373, 13, 13) : ""}</svg>`;
}

// Lealtad (8): dos cordones, rojo y dorado, trenzados por todo el borde
export function bondFrame() {
  const strand = (len, s, from = 0, to = len, p = 26) => { let d = ""; for (let x = from; x <= to + 0.01; x += 1.3) d += `${d ? "L" : "M"}${x.toFixed(1)} ${(s * 5 * Math.sin((x / p) * 6.2832)).toFixed(2)}`; return d; };
  const cord = (d, c) => `<path d="${d}" stroke="#12040a" stroke-width="7.600"/><path d="${d}" stroke="${c[0]}" stroke-width="5.200"/><path d="${d}" stroke="${c[1]}" stroke-width="1.500" transform="translate(-.5 -1)"/><path d="${d}" stroke="${c[2]}" stroke-width="5" stroke-dasharray=".9 3.200" stroke-opacity=".55"/>`;
  const RED = ["#c4163a", "#ff8a9d", "#5a0418"], GOLD = ["#d9a441", "#fff3c0", "#7a4a08"];
  const side = (n) => { const len = n * 26, o = []; for (let k = 0; k < n; k++) o.push(cord(strand(len, 1, k * 26 + 9, k * 26 + 17), RED)); return cord(strand(len, 1), RED) + cord(strand(len, -1), GOLD) + o.join(""); };
  const knot = `<g fill="none"><circle r="10.500" fill="#12040a"/><circle r="8" stroke="#d9a441" stroke-width="3"/><circle r="8" stroke="#fff3c0" stroke-width=".8"/></g><path d="M0 -6C3 -2 4.400 0 4.400 2.200A4.400 4.400 0 0 1 -4.400 2.200C-4.400 0 -3 -2 0 -6Z" fill="#e11d48"/><path d="M-2 1.800A2.200 2.200 0 0 0 -.6 4" stroke="#ffc2cc" stroke-width=".9" fill="none"/>`;
  const at = (x, y, r = 0, k = 1) => `<g transform="translate(${x} ${y})rotate(${r})scale(${k})">`;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 300 400"><g fill="none"><rect x="21" y="21" width="258" height="358" rx="8" stroke="#000" stroke-opacity=".5" stroke-width="7"/><rect x="10.500" y="10.500" width="279" height="379" rx="17" stroke="#1a060d" stroke-width="21"/><rect x="1" y="1" width="298" height="398" rx="25" stroke="#d9a441" stroke-width="1.600"/><rect x="20.500" y="20.500" width="259" height="359" rx="8" stroke="#d9a441" stroke-width="1.400"/>
    ${at(20, 10.700)}${side(10)}</g>${at(20, 389.300)}${side(10)}</g>${at(10.700, 18, 90)}${side(14)}</g>${at(289.300, 18, 90)}${side(14)}</g></g>
    ${[[13, 13], [287, 13], [13, 387], [287, 387]].map(([x, y]) => `${at(x, y)}${knot}</g>`).join("")}${at(150, 15, 0, 1.900)}${knot}</g></svg>`;
}
root.setProperty("--frame-8", `url("data:image/svg+xml,${encodeURIComponent(bondFrame())}")`);
export const frameURL = (t, style) => `url("data:image/svg+xml,${encodeURIComponent(frame(+t, style))}")`;
let worn;
export function wearFrames(style = "") { if (style === worn) return; worn = style; for (const t in METAL) root.setProperty(`--frame-${t}`, frameURL(t, style)); }
wearFrames();

// ── Texturas de los acabados ──
let seed = 7;
const R = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
function texture(name, w, h, draw) {
  const c = document.createElement("canvas"); c.width = w; c.height = h;
  draw(c.getContext("2d"), w, h);
  root.setProperty(`--tx-${name}`, `url("${c.toDataURL("image/png")}")`);
}
texture("glitter", 200, 200, (g, w, h) => {
  for (let i = 0; i < 2600; i++) { g.fillStyle = `hsla(${R() * 360},${R() * 70}%,${70 + R() * 30}%,${0.25 + R() ** 3})`; const s = 0.6 + R() * 1.700; g.fillRect(R() * w, R() * h, s, s); }
});
texture("diamante", 380, 380, (g, w, h) => {
  g.globalCompositeOperation = "lighter";
  for (let i = 0; i < 46; i++) {
    const x = 14 + R() * (w - 28), y = 14 + R() * (h - 28), s = 4 + R() ** 2 * 13; g.fillStyle = `hsl(${180 + R() * 150},90%,${84 + R() * 16}%)`; g.globalAlpha = 0.55 + R() * 0.45;
    for (const [a, b] of [[s, s * 0.13], [s * 0.13, s]]) { g.beginPath(); g.moveTo(x - a, y); g.lineTo(x, y - b); g.lineTo(x + a, y); g.lineTo(x, y + b); g.fill(); }
    const k = g.createRadialGradient(x, y, 0, x, y, s * 0.7); k.addColorStop(0, "#ffffffcc"); k.addColorStop(1, "#ffffff00"); g.fillStyle = k; g.beginPath(); g.arc(x, y, s * 0.7, 0, 6.283); g.fill();
  }
});
texture("cosmos", 360, 480, (g, w, h) => {
  g.fillStyle = "#000"; g.fillRect(0, 0, w, h); g.globalCompositeOperation = "lighter";
  for (let i = 0; i < 130; i++) {
    const x = R() * w, y = R() * h, r = 3 + R() ** 2.500 * 42, k = g.createRadialGradient(x - r * 0.25, y - r * 0.25, r * 0.05, x, y, r), a = 0.5 + R() * 0.5;
    if (R() > 0.35) { k.addColorStop(0, `rgba(255,255,255,${a})`); k.addColorStop(0.7, `rgba(255,255,255,${a * 0.35})`); k.addColorStop(0.92, `rgba(255,255,255,${a * 0.8})`); k.addColorStop(1, "rgba(255,255,255,0)"); }
    else { k.addColorStop(0, "rgba(255,255,255,0)"); k.addColorStop(0.75, "rgba(255,255,255,0)"); k.addColorStop(0.88, `rgba(255,255,255,${a})`); k.addColorStop(1, "rgba(255,255,255,0)"); }
    g.fillStyle = k; g.beginPath(); g.arc(x, y, r, 0, 6.283); g.fill();
  }
  g.fillStyle = "#fff"; for (let i = 0; i < 260; i++) { g.globalAlpha = R(); g.fillRect(R() * w, R() * h, 1.500, 1.500); }
});
texture("prisma", 360, 480, (g, w, h) => {          // cristal roto
  const n = 6, m = 8, P = [];
  for (let j = 0; j <= m; j++) for (let i = 0; i <= n; i++) P.push([(i + (i % n ? (R() - 0.5) * 0.85 : 0)) * w / n, (j + (j % m ? (R() - 0.5) * 0.85 : 0)) * h / m]);
  const tri = (a, b, c) => { const v = R() > 0.55 ? 150 + R() * 105 : 12 + R() * 70; g.fillStyle = `rgb(${v},${v},${v})`; g.beginPath(); g.moveTo(...a); g.lineTo(...b); g.lineTo(...c); g.fill(); g.strokeStyle = "rgba(255,255,255,.55)"; g.lineWidth = 0.8; g.stroke(); };
  for (let j = 0; j < m; j++) for (let i = 0; i < n; i++) { const o = j * (n + 1) + i, [a, b, c, d] = [P[o], P[o + 1], P[o + n + 1], P[o + n + 2]]; R() > 0.5 ? (tri(a, b, c), tri(b, c, d)) : (tri(a, b, d), tri(a, c, d)); }
});
texture("grabado", 240, 240, (g, w, h) => {         // surcos finos, como las cartas grabadas
  g.fillStyle = "#777"; g.fillRect(0, 0, w, h);
  for (let y = -30; y < h + 30; y += 4) { g.beginPath(); for (let x = 0; x <= w; x += 6) g.lineTo(x, y + Math.sin(x / w * 6.283 + y / 26) * 7 + Math.sin(x / w * 12.566) * 3); g.strokeStyle = (y / 4) % 2 ? "rgba(255,255,255,.55)" : "rgba(0,0,0,.5)"; g.lineWidth = 1.200; g.stroke(); }
});
