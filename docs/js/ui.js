import { photo } from "./api.js";
import { FX, startFx } from "./fx.js";

export const $ = (s, el = document) => el.querySelector(s);
export const $$ = (s, el = document) => [...el.querySelectorAll(s)];
export const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
export const fmt = (n) => Number(n).toLocaleString("es-ES", { useGrouping: "always" });
export const wait = (ms) => new Promise((r) => setTimeout(r, ms));
export const calm = () => matchMedia("(prefers-reduced-motion: reduce)").matches;

// ── Iconos (trazo) ──
const I = {
  home: '<path d="M3 11l9-8 9 8M5.5 9.5V21h4.5v-6h4v6h4.500V9.500"/>',
  cards: '<path d="M8.500 7.500l9-2 3 13-9 2z"/><path d="M8.300 6.500L3 8.500l3.500 11.500 3-.8"/><path d="M14.200 10.500l1.700 2.500-.8 3-1.700-2.500z"/>',
  pack: '<path d="M6 3h12l-.6 3 .6 3v9l.4 3H5.600L6 18V9l.6-3z"/><path d="M6.600 6h10.800M6 18h12"/><path d="M9 13l1.300 1L12 11.500l1.700 2.500 1.300-1-.5 2.700h-5z"/>',
  forge: '<path d="M4 9h11v2.500c2.500 0 4-1 5-2.500 0 4-2.500 6-6 6v2.500h2V20H7v-2.500h2V15c-3 0-5-2-5-6z"/><path d="M9 6l1-3M13 6l2-2.500"/>',
  user: '<circle cx="12" cy="8" r="4"/><path d="M4.500 21c.5-4.500 3.500-7 7.500-7s7 2.500 7.500 7"/>',
  ticket: '<path d="M3 6h18v4a2 2 0 000 4v4H3v-4a2 2 0 000-4z"/><path d="M12 9.500v5M9.500 12h5"/>',
  target: '<circle cx="11" cy="13" r="8"/><circle cx="11" cy="13" r="4"/><path d="M11 13l8-8M17 3v4h4"/>',
  back: '<path d="M15 4l-8 8 8 8"/>', next: '<path d="M9 5l7 7-7 7"/>', close: '<path d="M5 5l14 14M19 5L5 19"/>',
  swap: '<path d="M4 8h15M15 4l4 4-4 4M20 16H5M9 12l-4 4 4 4"/>',
  sound: '<path d="M4 9.5v5h3.500L12 19V5L7.500 9.500zM15.500 9a4 4 0 010 6M18 6.500a8 8 0 010 11"/>',
  dust: '<path d="M12 2l2.200 7.800L22 12l-7.800 2.200L12 22l-2.200-7.800L2 12l7.800-2.200z"/>',
  check: '<path d="M4 12.500l5.500 5.500L20 6.500"/>', plus: '<path d="M12 5v14M5 12h14"/>',
  share: '<path d="M12 15V3M8 6.500L12 3l4 3.500M6 11H4v10h16V11h-2"/>',
  shield: '<path d="M12 3l8 3v6c0 5-3.500 8-8 9.500C7.500 20 4 17 4 12V6z"/>',
};
export const icon = (n, cls = "") => `<svg class="i ${cls}" viewBox="0 0 24 24" aria-hidden="true">${I[n]}</svg>`;
const CROWN = "M12 62L2 18l27 17L50 2l21 33 27-17-10 44c-25-7-51-7-76 0z";
export const crown = (cls = "") => `<svg class="crown ${cls}" viewBox="0 0 100 66" aria-hidden="true"><path d="${CROWN}"/></svg>`;
export const logo = (tag = "div") => `<${tag} class="logo" aria-label="Comando Nigeria TCG">${crown()}<span class="l1">COMANDO</span><span class="l2">NIGERIA</span><span class="l3">TCG</span></${tag}>`;

// ── Marcos: un SVG por rareza, guardado como variable CSS (--frame-N) ──
const METAL = {
  1: ["#f4f6f8", "#7d848c", "#c9ced4", "#4d5258", "#ffffff"],
  2: ["#7dffb0", "#0c7a3a", "#2fd673", "#07491f", "#d8ffe6"],
  3: ["#8cc4ff", "#0f4fc4", "#3b8dff", "#082a75", "#e2f1ff"],
  4: ["#dcb0ff", "#6a2bb8", "#a45cf0", "#3b1170", "#fbeaff"],
  5: ["#ffe9a0", "#a86f12", "#f3c14a", "#6b4207", "#fffbe0"],
  6: ["#ff6a5e", "#7a0410", "#d5121f", "#3a0006", "#ffd8d0"],
  7: ["#ff5fd0", "#7a5cff", "#35c8ff", "#4dffb0", "#ffffff"],
};
function frame(t) {
  const [a, b, c, d, hot] = METAL[t];
  const stops = t === 7
    ? ["#7a5cff", "#35d6ff", "#4dffb0", "#ffe45c", "#ff8a4d", "#ff4fc3", "#8a5cff", "#35d6ff", "#58ffa8", "#ffe45c", "#ff4fc3"]
    : [a, b, c, d, a, c, b, d, c, a, b];
  const grad = (id, x1, y1, x2, y2) => `<linearGradient id="${id}" gradientUnits="userSpaceOnUse" x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}">${stops.map((s, i) => `<stop offset="${i / (stops.length - 1)}" stop-color="${s}"/>`).join("")}</linearGradient>`;
  const corner = `<g><path d="M19 19H61L19 61Z" fill="#0b0910"/><g fill="none" stroke="url(#h)" stroke-linecap="round"><path d="M62 18L18 62" stroke-width="3"/><path d="M54 18L18 54" stroke-width="1.300"/><path d="M22 44C24 32 32 24 44 22M22 34C30 34 34 30 34 22M22 22L36 36M27 41C27 33 33 27 41 27" stroke-width="1.700"/></g></g>`;
  const glint = (x, y, rx, ry) => `<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" fill="url(#k)"/>`;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 300 400"><defs>${grad("g", 0, 0, 300, 400)}${grad("h", 300, 0, 0, 400)}<radialGradient id="k"><stop offset="0" stop-color="${hot}"/><stop offset=".35" stop-color="${hot}" stop-opacity=".65"/><stop offset="1" stop-color="${hot}" stop-opacity="0"/></radialGradient></defs>` +
    `<g fill="none"><rect x="9" y="9" width="282" height="382" rx="19" stroke="#08060c" stroke-width="18"/><rect x="2.500" y="2.500" width="295" height="395" rx="24" stroke="url(#g)" stroke-width="4"/><rect x="8.500" y="8.500" width="283" height="383" rx="19" stroke="url(#h)" stroke-width="2.500"/><rect x="17" y="17" width="266" height="366" rx="10" stroke="url(#g)" stroke-width="3"/></g>` +
    corner + `<g transform="translate(300)scale(-1 1)">${corner}</g><g transform="translate(0 400)scale(1 -1)">${corner}</g><g transform="translate(300 400)scale(-1 -1)">${corner}</g>` +
    glint(196, 3, 46, 4) + glint(3, 262, 4, 56) + glint(297, 132, 4, 50) + glint(96, 397, 44, 4) + `</svg>`;
}
for (const t in METAL) document.documentElement.style.setProperty(`--frame-${t}`, `url("data:image/svg+xml,${encodeURIComponent(frame(t))}")`);

// ── Carta ──
const SIL = `<svg class="sil" viewBox="0 0 300 400" aria-hidden="true"><path d="M150 92c36 0 60 28 60 66 0 28-11 51-28 64v22c0 10 8 15 22 20 44 16 68 42 72 136H24c4-94 28-120 72-136 14-5 22-10 22-20v-22c-17-13-28-36-28-64 0-38 24-66 60-66z"/></svg>`;
// Nombre de cada colección, para la placa de las cartas en grande
export const colNames = new Map();
const plate = (c) => { const n = colNames.get(c.collection_id); return n ? `<span class="plate ${n.length > 17 ? "long" : ""}"><b>${esc(n)}</b></span>` : ""; };
export function cardHTML(c, { full = false } = {}) {
  const has = c.owned !== false;
  return `<div class="card t${c.tier} ${has ? "" : "missing"} ${has && c.effect ? `fx-${c.effect}` : ""} ${full ? "live" : ""}"><div class="ph">${has
    ? `<img alt="${esc(c.name)}" data-photo="${esc(full ? c.photo_path : c.thumb_path)}">${c.effect ? `<canvas class="fx" data-fx="${c.effect}"></canvas>` : ""}`
    : SIL}</div>${has && c.tier >= 5 && !c.effect ? '<i class="holo"></i>' : ""}<i class="fr"></i>${full ? plate(c) : ""}${has && c.tier >= 4 ? '<i class="sheen"></i>' : ""}</div>`;
}
export const label = (c, rarity) => `<p class="rar t${c.tier}">${esc(rarity)}</p>${c.effect ? `<p class="fxn">${FX[c.effect]}</p>` : ""}`;
export const backHTML = () => `<div class="card back t4"><div class="ph">${crown()}</div><i class="fr"></i></div>`;

// Carga las fotos solo cuando están a punto de verse
const io = new IntersectionObserver((es) => es.forEach((e) => {
  if (!e.isIntersecting) return;
  io.unobserve(e.target);
  e.target.dataset.fx ? startFx(e.target, !!e.target.closest(".live")) : setPhoto(e.target);
}), { rootMargin: "300px" });
async function setPhoto(img) {
  const u = await photo(img.dataset.photo);
  if (u) { img.onload = () => img.classList.add("on"); img.src = u; }
  else img.closest(".card,.pack,.banner")?.classList.add("nophoto");
}
export const loadPhotos = (el) => $$("img[data-photo]:not([src]), canvas[data-fx]:not([width])", el).forEach((i) => io.observe(i));

// ── Sobre ──
export function packArt(cover, title) {
  if (cover) return `<img class="art" alt="" draggable="false" data-photo="${esc(cover)}">`;
  const teeth = (y) => Array.from({ length: 27 }, (_, i) => `<rect x="${64 + i * 32.8}" y="${y}" width="15" height="92" fill="url(#pt)"/>`).join("");
  return `<svg class="art" viewBox="0 0 1024 1536" aria-hidden="true"><defs><linearGradient id="pb" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#4b1a80"/><stop offset=".3" stop-color="#150b24"/><stop offset=".7" stop-color="#0d0817"/><stop offset="1" stop-color="#5a2199"/></linearGradient><linearGradient id="pt" x1="0" x2="1"><stop offset="0" stop-color="#2a0f49"/><stop offset=".5" stop-color="#d59bff"/><stop offset="1" stop-color="#2a0f49"/></linearGradient></defs>
  <path d="M90 28H934V122C905 190 908 300 908 460V1150C908 1290 912 1360 938 1420V1510H78V1420C112 1360 116 1290 116 1150V460C116 300 118 190 90 122Z" fill="url(#pb)" stroke="#b267ff" stroke-width="5"/>
  <g clip-path="inset(0)">${teeth(28)}${teeth(1420)}</g><path d="M90 124H934M78 1418H938" stroke="#c98bff" stroke-width="4"/>
  <g stroke="#b45cff" stroke-width="4" opacity=".28"><path d="M116 300L470 128M116 830L908 400M116 1080L908 690M116 1300L908 1000"/></g>
  <g transform="translate(402 500)scale(2.200)"><path d="${CROWN}" fill="none" stroke="#e0b95c" stroke-width="4"/></g>
  <g text-anchor="middle" font-family="Marcellus" fill="#fff"><text x="512" y="760" font-size="64" letter-spacing="12">COMANDO</text><text x="512" y="870" font-size="112" letter-spacing="6">NIGERIA</text><text x="512" y="940" font-size="48" letter-spacing="10" fill="#e0b95c">TCG</text><text x="512" y="1340" font-size="42" letter-spacing="4" fill="#e9dcff">${esc(title)}</text></g></svg>`;
}

// ── Avisos y paneles ──
let tt;
export function toast(msg, bad = false) {
  const t = $("#toast");
  t.textContent = msg; t.className = bad ? "on bad" : "on";
  clearTimeout(tt); tt = setTimeout(() => (t.className = ""), 3600);
}
// Ejecuta una acción bloqueando su botón y enseñando el error si falla
export async function run(btn, fn) {
  if (btn?.disabled) return;
  if (btn) { btn.disabled = true; btn.classList.add("busy"); }
  try { return await fn(); }
  catch (e) { console.error(e); toast(e.code ? e.message : "Algo ha fallado. Vuelve a probar en un momento.", true); }
  finally { if (btn) { btn.disabled = false; btn.classList.remove("busy"); } }
}
export function sheet(html, { cls = "", onclose } = {}) {
  const el = document.createElement("div");
  const from = document.activeElement;
  el.className = `sheet ${cls}`;
  el.innerHTML = `<div class="scrim"></div><div class="panel" role="dialog" aria-modal="true" tabindex="-1"><button class="x" aria-label="Cerrar">${icon("close")}</button>${html}</div>`;
  const close = () => { document.removeEventListener("keydown", key); el.remove(); from?.focus?.(); onclose?.(); };
  const key = (e) => e.key === "Escape" && el === $("#overlay").lastElementChild && close();
  document.addEventListener("keydown", key);
  $(".scrim", el).onclick = close; $(".x", el).onclick = close;
  $("#overlay").append(el); $(".panel", el).focus(); loadPhotos(el);
  el.close = close;
  return el;
}
export const ask = (title, text, yes, danger = false) => new Promise((res) => {
  let r = false;
  const s = sheet(`<h2>${esc(title)}</h2><p>${esc(text)}</p><div class="row"><button class="btn ghost" data-n>Cancelar</button><button class="btn ${danger ? "danger" : ""}" data-y>${esc(yes)}</button></div>`, { onclose: () => res(r) });
  $("[data-n]", s).onclick = () => s.close();
  $("[data-y]", s).onclick = () => { r = true; s.close(); };
});
export async function shareText(text, url) {
  if (navigator.share) { try { await navigator.share({ text, url }); return; } catch (e) { if (e.name === "AbortError") return; } }
  try { await navigator.clipboard.writeText(url || text); toast("Copiado"); }
  catch { sheet(`<h2>Copia esto</h2><p class="copy">${esc(url || text)}</p>`); }
}

// ── Sonido (sintetizado, sin archivos) ──
let ac;
export const sound = {
  get on() { try { return localStorage.getItem("mute") !== "1"; } catch { return true; } },
  set on(v) { try { localStorage.setItem("mute", v ? "0" : "1"); } catch {} },
  ctx() { if (!this.on) return null; ac ??= new (window.AudioContext || window.webkitAudioContext)(); if (ac.state === "suspended") ac.resume(); return ac; },
  noise(dur = 0.3, freq = 3000, vol = 0.2) {
    const a = this.ctx(); if (!a) return;
    const b = a.createBuffer(1, a.sampleRate * dur, a.sampleRate), d = b.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / d.length) * (Math.random() > 0.4 ? 1 : 0.2);
    const s = a.createBufferSource(), f = a.createBiquadFilter(), g = a.createGain();
    s.buffer = b; f.type = "bandpass"; f.frequency.value = freq; f.Q.value = 0.7; g.gain.value = vol;
    s.connect(f).connect(g).connect(a.destination); s.start();
  },
  tone(freq, at = 0, dur = 0.5, vol = 0.1, type = "triangle") {
    const a = this.ctx(); if (!a) return;
    const o = a.createOscillator(), g = a.createGain(), t = a.currentTime + at;
    o.type = type; o.frequency.value = freq;
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + 0.015); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g).connect(a.destination); o.start(t); o.stop(t + dur);
  },
  sweep(from, to, dur, vol = 0.15, type = "sine", at = 0) {
    const a = this.ctx(); if (!a) return;
    const o = a.createOscillator(), g = a.createGain(), t = a.currentTime + at;
    o.type = type; o.frequency.setValueAtTime(from, t); o.frequency.exponentialRampToValueAtTime(to, t + dur);
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + dur * (to > from ? 0.85 : 0.04)); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g).connect(a.destination); o.start(t); o.stop(t + dur);
  },
  boom(k = 1) { this.sweep(150, 32, 0.7 + k * 0.3, 0.3 + k * 0.12); this.noise(0.5 + k * 0.3, 900, 0.25); this.noise(0.3, 5000, 0.12); },
  whoosh() { this.noise(0.2, 1400, 0.16); },
  beat() { this.sweep(75, 40, 0.16, 0.45); this.sweep(65, 36, 0.18, 0.32, "sine", 0.17); },
  reveal(tier) {
    const notes = { 1: [392], 2: [392, 494], 3: [440, 554, 659], 4: [440, 554, 659, 880], 5: [262, 330, 392, 523, 659, 784, 1047], 6: [220, 262, 330, 440, 523, 659, 880, 1047], 7: [262, 330, 415, 523, 659, 831, 1047, 1319, 1661] }[tier];
    notes.forEach((n, i) => this.tone(n, i * 0.075, tier >= 5 ? 1.600 : 0.6, tier >= 5 ? 0.12 : 0.08));
    if (tier >= 5) { this.tone(65, 0, 1.400, 0.35, "sine"); this.noise(0.9, 6000, 0.08); }
  },
};
