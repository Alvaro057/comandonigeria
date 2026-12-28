// Temáticas de temporada: guirnalda, algo que cae y un saludo. Van solas por fecha; el admin puede fijar una o crear días del grupo.
import { $, calm } from "./ui.js";

const now = new Date(), Y = now.getFullYear(), md = (now.getMonth() + 1) * 100 + now.getDate();
// Domingo de Pascua (Gauss)
const easter = (() => { const a = Y % 19, b = Math.floor(Y / 100), c = Y % 100, d = Math.floor(b / 4), e = b % 4, f = Math.floor((b + 8) / 25), g = Math.floor((b - f + 1) / 3), h = (19 * a + b - d - g + 15) % 30, i = Math.floor(c / 4), k = c % 4, l = (32 + 2 * e + 2 * i - h - k) % 7, m = Math.floor((a + 11 * h + 22 * l) / 451), n = h + l - 7 * m + 114; return new Date(Y, Math.floor(n / 31) - 1, (n % 31) + 1); })();
const off = Math.round((new Date(Y, now.getMonth(), now.getDate()) - easter) / 864e5), between = (a, b) => (a <= b ? md >= a && md <= b : md >= a || md <= b);
export const THEMES = {
  navidad: { name: "Navidad", when: "Del 1 de diciembre al 6 de enero", on: () => between(1201, 106), hang: "bulb", colors: ["#ff4d5e", "#ffd467", "#3ddc84", "#b267ff", "#5cc8ff"], wire: "#2d6a45", fall: "snow", hi: () => (md >= 1231 || md <= 104 ? "Feliz año nuevo, Comando" : md <= 106 ? "Felices Reyes, Comando" : "Feliz Navidad, Comando") },
  valentin: { name: "San Valentín", when: "Del 10 al 15 de febrero", on: () => between(210, 215), hang: "heart", colors: ["#ff5c8a", "#ff8fb0", "#e0315f", "#ffc2d4"], wire: "#8a2a4a", fall: "hearts", hi: () => "Feliz San Valentín, Comando" },
  carnaval: { name: "Carnaval", when: "Los cinco días antes del Miércoles de Ceniza", on: () => off >= -51 && off <= -46, hang: "flag", colors: ["#ff4fc3", "#ffd24a", "#35d6ff", "#8aff80", "#a86bff"], wire: "#7a5a9a", fall: "confetti", hi: () => "¡Feliz Carnaval, Comando!" },
  semanasanta: { name: "Semana Santa", when: "Del Domingo de Ramos al de Resurrección", on: () => off >= -7 && off <= 0, hang: "candle", colors: ["#ffd98a", "#ffe9c0"], wire: "#5a3a7a", fall: "embers", hi: () => "Buena Semana Santa, Comando" },
  sanjuan: { name: "San Juan", when: "23 y 24 de junio", on: () => between(623, 624), hang: "flame", colors: ["#ff8a2c", "#ffcf4d", "#ff5a1f"], wire: "#5a2a12", fall: "embers", hi: () => "Feliz noche de San Juan, Comando" },
  hispanidad: { name: "Día de la Hispanidad", when: "Del 10 al 12 de octubre", on: () => between(1010, 1012), hang: "flag", colors: ["#d8223f", "#ffc93c", "#d8223f"], wire: "#8a5a1a", fall: "confetti", hi: () => "Feliz puente, Comando" },
  halloween: { name: "Halloween", when: "Del 24 de octubre al 2 de noviembre", on: () => between(1024, 1102), hang: "pumpkin", colors: ["#ff8a1f", "#ff6a00", "#ffa53c"], wire: "#3a2a1a", fall: "bats", hi: () => "Feliz Halloween, Comando" },
  primavera: { name: "Primavera", when: "Del 20 de marzo al 20 de junio", on: () => between(320, 620), hang: "flower", colors: ["#ff8fc0", "#ffd24a", "#b98aff", "#ffffff"], wire: "#3f8a4a", fall: "petals", hi: () => "Buena primavera, Comando" },
  verano: { name: "Verano", when: "Del 21 de junio al 15 de septiembre", on: () => between(621, 915), hang: "lantern", colors: ["#ff9a3c", "#35d6ff", "#ffd24a", "#ff5fa8"], wire: "#3a6a8a", fall: "bubbles", hi: () => "Buen verano, Comando" },
};
const STYLES = { fiesta: { hang: "flag", fall: "confetti" }, cumple: { hang: "balloon", fall: "confetti" }, noche: { hang: "lantern", fall: "embers" } };
export const STYLE_NAMES = { fiesta: "Fiesta con banderines", cumple: "Cumpleaños con globos", noche: "Noche con farolillos" };
const auto = (out = []) => Object.keys(THEMES).find((k) => !out.includes(k) && THEMES[k].on()) || null;
// Qué toca hoy según lo que diga el admin: día del grupo, una fija, ninguna o la de la fecha
export function todays(conf) {
  const iso = `${Y}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(now.getDate()).padStart(2, "0")}`, d = conf?.days?.find((x) => x.from <= iso && x.to >= iso);
  if (d) { const s = STYLES[d.style] || STYLES.fiesta, h = d.hue ?? 45; return { key: `d:${d.name}`, ...s, colors: [0, 40, -40, 80].map((x) => `hsl(${(h + x + 360) % 360} 90% 64%)`), wire: `hsl(${h} 40% 34%)`, hi: () => d.name }; }
  if (conf?.mode === "none") return null; const k = THEMES[conf?.mode] ? conf.mode : auto(conf?.off); return k ? { key: k, ...THEMES[k] } : null;
}
let T = todays(null); export const theme = () => T, greeting = () => T?.hi() || "Bienvenido al Comando", xmas = () => T?.key === "navidad";

const HANG = {
  bulb: `<rect x="-2.200" y="-1" width="4.400" height="5" rx="1" fill="#2d6a45"/><g class="bulb"><path d="M0 4c4.500 2 5.500 6 4 10C3 16.500 1.500 18 0 19c-1.500-1-3-2.500-4-5-1.500-4-.500-8 4-10z" fill="var(--c)"/><path d="M-1.500 7c-1.500 1.500-1.800 3.500-1.200 5.500" stroke="#fff" stroke-opacity=".7" stroke-width="1.200" fill="none"/></g>`,
  heart: `<path d="M0 0V4" stroke="var(--c)"/><path class="bulb" d="M0 19C-9 12-9 4-4 4-1.500 4 0 6.500 0 6.500S1.500 4 4 4c5 0 5 8-4 15z" fill="var(--c)"/>`,
  flag: `<path d="M-8 0H8L0 18z" fill="var(--c)"/><path d="M-8 0H8L6 4H-6z" fill="#0003"/>`,
  candle: `<rect x="-3" y="7" width="6" height="13" rx="1" fill="#f3e6c8"/><path class="bulb" d="M0 -1C3 3 3 6 0 7-3 6-3 3 0 -1z" fill="var(--c)"/>`,
  flame: `<path class="bulb" d="M0 -2C6 5 8 10 5 15 3 19-3 19-5 15-8 10-3 8-3 3-1 4 0 2 0 -2z" fill="var(--c)"/><path d="M0 9c2 3 2 6 0 7-2-1-2-4 0-7z" fill="#fff3b0"/>`,
  pumpkin: `<path d="M0 1V5" stroke="#4a7a2a" stroke-width="2.500"/><g class="bulb"><ellipse cy="12" rx="9.500" ry="7.500" fill="var(--c)"/><path d="M-5.500 9.500l3 2.500h-4zM5.500 9.500l-3 2.500h4zM-5 14.500l2 1.500 1.500-1.300L0 16l1.500-1.300L3 16l2-1.500C3.500 18.500-3.500 18.500-5 14.500z" fill="#2a1002"/></g>`,
  flower: `<g transform="translate(0 9)">${[0, 72, 144, 216, 288].map((a) => `<ellipse cy="-5" rx="3.800" ry="5" transform="rotate(${a})" fill="var(--c)"/>`).join("")}<circle r="3" fill="#ffb52e"/></g>`,
  lantern: `<g class="bulb"><rect x="-6.500" y="4" width="13" height="13" rx="6" fill="var(--c)"/><path d="M-3 5v11M3 5v11M0 4v13" stroke="#0003"/></g><path d="M-4 3.500H4M-4 17.500H4M0 18v4" stroke="#0a0810" stroke-width="1.500"/>`,
  balloon: `<path d="M0 17q3 5 0 10" stroke="#fff8" fill="none"/><ellipse cy="8" rx="7.500" ry="9" fill="var(--c)"/><path d="M-3.500 4c-1.500 2-1.500 4-1 5" stroke="#fff" stroke-opacity=".7" stroke-width="1.600" fill="none"/>`,
};
// Un cable que cuelga entre clavos, con lo que toque
export function garland() {
  if (!T) return ""; let wire = "M0 3", out = ""; const span = 86, n = 7;
  for (let i = 0; i < n; i++) { const x = i * span, dip = 26; wire += `Q${x + span / 2} ${3 + dip * 1.600} ${x + span} 3`;
    for (let k = 0; k < 4; k++) { const t = (k + 0.5) / 4, bx = x + span * t, by = 3 + 2 * t * (1 - t) * dip * 1.600, a = (0.5 - t) * -34; out += `<g transform="translate(${bx.toFixed(1)} ${by.toFixed(1)})rotate(${a.toFixed(0)})" style="--c:${T.colors[(i * 4 + k) % T.colors.length]};--d:${((i * 4 + k) % 5) * -0.55}s">${HANG[T.hang]}</g>`; } }
  return `<div class="garland" aria-hidden="true"><svg viewBox="0 0 602 48" width="602" height="48"><path d="${wire}" fill="none" stroke="${T.wire}" stroke-width="1.800"/>${out}</svg></div>`.replace(/<svg.*<\/svg>/s, (one) => (matchMedia("(min-width: 1000px)").matches ? one.repeat(5) : one));
}
export const hat = (cls) => `<svg class="hat ${cls}" viewBox="0 0 60 46" aria-hidden="true"><path d="M8 36C10 16 24 4 38 6C50 8 55 18 54 27C48 21 44 20 41 21C44 27 45 31 45 36Z" fill="#d8223f"/><path d="M24 12C31 6 42 7 48 14C42 11 33 12 28 18Z" fill="#ff6b7e" opacity=".6"/><rect x="3" y="32" width="47" height="11" rx="5.500" fill="#fff"/><circle cx="54" cy="29" r="5.500" fill="#fff"/><path d="M6 39c8 3 30 3 41 0" stroke="#c9d3e2" stroke-width="2" fill="none" stroke-linecap="round"/></svg>`;


// Lo que cae (o sube): pocas piezas, a 30 por segundo, y quieto si no se ve o se está jugando
const HEART = new Path2D("M0 5C-7 0-6-6-3-6-1-6 0-4 0-4S1-6 3-6C6-6 7 0 0 5z"), BAT = new Path2D("M0 0C-2-3-3-3-4-1-6-4-10-4-13-2-10-2-9 1-9 3-7 1-5 1-4 3-3 2-1 2 0 5 1 2 3 2 4 3 5 1 7 1 9 3 9 1 10-2 13-2 10-4 6-4 4-1 3-3 2-3 0 0z");
const FALL = {
  snow: { v: (q) => 0.45 + q.r * 0.42, d: (g, q) => { g.fillStyle = "#fff"; g.beginPath(); g.arc(0, 0, q.r, 0, 6.3); g.fill(); }, a: (q) => 0.25 + q.r * 0.16 },
  hearts: { n: 0.35, v: (q) => -0.35 - q.r * 0.2, d: (g, q) => { g.scale(0.5 + q.r * 0.28, 0.5 + q.r * 0.28); g.fillStyle = q.c; g.fill(HEART); }, a: () => 0.55 },
  confetti: { n: 0.7, v: (q) => 0.7 + q.r * 0.4, d: (g, q) => { g.rotate(q.s * 1.6); g.scale(1, Math.cos(q.s * 2.4)); g.fillStyle = q.c; g.fillRect(-3, -4.5, 6, 9); }, a: () => 0.7 },
  petals: { n: 0.4, v: (q) => 0.4 + q.r * 0.25, d: (g, q) => { g.rotate(q.s); g.fillStyle = q.c; g.beginPath(); g.ellipse(0, 0, 2 + q.r, 4 + q.r * 1.6, 0, 0, 6.3); g.fill(); }, a: () => 0.55 },
  embers: { n: 0.5, v: (q) => -0.5 - q.r * 0.3, d: (g, q) => { g.fillStyle = q.c; g.beginPath(); g.arc(0, 0, 0.8 + q.r * 0.7, 0, 6.3); g.fill(); }, a: (q) => 0.35 + Math.abs(Math.sin(q.s * 2)) * 0.5 },
  bats: { n: 0.16, v: (q) => -0.25 - q.r * 0.12, d: (g, q) => { const k = 0.7 + q.r * 0.35; g.scale(k * (0.75 + 0.25 * Math.sin(q.s * 12)), k); g.fillStyle = "#8a6ab8"; g.fill(BAT); }, a: () => 0.4 },
  bubbles: { n: 0.35, v: (q) => -0.35 - q.r * 0.2, d: (g, q) => { g.strokeStyle = "#bfeaff"; g.lineWidth = 1; g.beginPath(); g.arc(0, 0, 3 + q.r * 2.4, 0, 6.3); g.stroke(); g.fillStyle = "#fff"; g.beginPath(); g.arc(-1 - q.r * 0.7, -1 - q.r * 0.7, 0.9, 0, 6.3); g.fill(); }, a: () => 0.38 },
};
export function snow(host, count = 46) {
  if (!T || calm()) return; const F = FALL[T.fall], colors = T.colors;
  const c = document.createElement("canvas"); c.className = "snow"; c.setAttribute("aria-hidden", "true"); host.prepend(c);
  const g = c.getContext("2d"), dpr = Math.min(2, devicePixelRatio || 1); let w, h, last = 0, raf;
  const size = () => { w = innerWidth; h = innerHeight; c.width = w * dpr; c.height = h * dpr; }; size(); addEventListener("resize", size);
  const f = Array.from({ length: Math.ceil(count * (F.n || 1)) }, (_, i) => ({ x: Math.random(), y: Math.random() * h, r: 0.8 + Math.random() ** 2 * 2.6, s: Math.random() * 6.283, c: colors[i % colors.length] })); let live = false;
  (function tick(t) {
    live ||= c.isConnected; if (live && !c.isConnected) { cancelAnimationFrame(raf); removeEventListener("resize", size); return; }
    raf = requestAnimationFrame(tick); if (t - last < 32 || document.documentElement.classList.contains("quiet") || document.querySelector(".play, .reveal")) return; const k = Math.min(3, (t - last) / 32 || 1); last = t;
    g.setTransform(dpr, 0, 0, dpr, 0, 0); g.clearRect(0, 0, w, h);
    for (const q of f) { q.y += F.v(q) * k; q.s += 0.016 * k; if (q.y > h + 12) { q.y = -12; q.x = Math.random(); } else if (q.y < -12) { q.y = h + 12; q.x = Math.random(); } const x = q.x * w + Math.sin(q.s) * 14; g.setTransform(dpr, 0, 0, dpr, x * dpr, q.y * dpr); g.globalAlpha = F.a(q); F.d(g, q); }
  })(0);
}
const tip = () => { const b = $("#app .brand"); if (xmas() && b && !$(".hat", b)) { b.insertAdjacentHTML("beforeend", hat("on-brand")); b.style.setProperty("--hx", `${$(".crown", b).getBoundingClientRect().left - b.getBoundingClientRect().left + 13}px`); } };
export function decorate() {
  document.documentElement.classList.toggle("fiesta", !!T); document.documentElement.classList.toggle("navidad", xmas());
  document.querySelectorAll("body > .snow, body > .garland").forEach((x) => x.remove());
  if (T) { snow(document.body); document.body.insertAdjacentHTML("afterbegin", garland()); } tip();
}
new MutationObserver(tip).observe($("#app"), { childList: true, subtree: true });
// Con lo que diga el servidor, por si el admin ha cambiado algo
export function setTheme(conf) { const n = todays(conf); if (n?.key === T?.key) return; T = n; $("#app .hat")?.remove(); decorate(); }
