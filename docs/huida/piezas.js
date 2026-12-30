// Lo que comparten todos los dibujos: números, azar con semilla y lienzos
export const PI = Math.PI, clamp = (v, a, b) => Math.max(a, Math.min(b, v)), lerp = (a, b, t) => a + (b - a) * t, giro = (a) => Math.atan2(Math.sin(a), Math.cos(a)), hyp = Math.hypot, TINTA = "#0b090e";
let sem = 7; export const siembra = (n) => (sem = n || 1), rnd = () => ((sem = (sem * 16807) % 2147483647) - 1) / 2147483646, de = (a) => a[Math.floor(rnd() * a.length)];
export function lienzo(w, h, f) { const c = document.createElement("canvas"); c.width = Math.ceil(w); c.height = Math.ceil(h); f?.(c.getContext("2d"), w, h); return c; }
export const mezcla = (a, b, t) => { const p = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16)), x = p(a), y = p(b); return `#${x.map((v, i) => Math.round(lerp(v, y[i], t)).toString(16).padStart(2, "0")).join("")}`; }, oscuro = (c, t) => mezcla(c, "#07060c", t), claro = (c, t) => mezcla(c, "#ffffff", t);
