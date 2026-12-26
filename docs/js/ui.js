import { photo } from "./api.js";
import { FX, FOILS, startFx } from "./fx.js";
import "./foil.js";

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
  wall: '<path d="M4 4h16v12H10l-4 4v-4H4z"/><path d="M8 8.500h8M8 12h5"/>',
  people: '<circle cx="9" cy="8" r="3.500"/><path d="M2.500 20c.4-4 2.800-6 6.500-6s6.100 2 6.500 6M15.500 4.800a3.500 3.500 0 010 6.400M18 14.500c2.200.8 3.300 2.700 3.500 5.500"/>',
  camera: '<path d="M3 7h4l2-3h6l2 3h4v13H3z"/><circle cx="12" cy="13" r="4"/>',
  bell: '<path d="M6 17V11a6 6 0 0112 0v6l2 2H4zM10 21h4M12 3v2"/>',
  target: '<circle cx="11" cy="13" r="8"/><circle cx="11" cy="13" r="4"/><path d="M11 13l8-8M17 3v4h4"/>',
  back: '<path d="M15 4l-8 8 8 8"/>', next: '<path d="M9 5l7 7-7 7"/>', close: '<path d="M5 5l14 14M19 5L5 19"/>',
  play: '<path d="M7 4.500v15l12-7.500z" fill="currentColor"/>',
  replay: '<path d="M5 12a7 7 0 107-7H7M10 1.500L6.500 5 10 8.500"/>',
  game: '<path d="M7.500 7h9A5.500 5.500 0 0122 12.500c0 3.500-1 5.500-2.800 5.500-1.700 0-2.200-2.500-3.700-2.500h-7C7 15.500 6.500 18 4.800 18 3 18 2 16 2 12.500A5.500 5.500 0 017.500 7zM7 10v4M5 12h4M15.500 11h.01M18 13h.01"/>',
  crown2: '<path d="M4 18L3 8l5 4 4-7 4 7 5-4-1 10z"/>',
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

// ── Carta ──
const SIL = `<svg class="sil" viewBox="0 0 300 400" aria-hidden="true"><path d="M150 92c36 0 60 28 60 66 0 28-11 51-28 64v22c0 10 8 15 22 20 44 16 68 42 72 136H24c4-94 28-120 72-136 14-5 22-10 22-20v-22c-17-13-28-36-28-64 0-38 24-66 60-66z"/></svg>`;
// Nombre de cada colección, para la placa de las cartas en grande
export const colNames = new Map();
const plate = (c) => { const n = colNames.get(c.collection_id); return n ? `<span class="plate ${n.length > 17 ? "long" : ""}"><b>${esc(n)}</b></span>` : ""; };
export function cardHTML(c, { full = false } = {}) {
  const has = c.owned !== false;
  // Acabado holográfico: el del efecto o, si no lleva, el propio de su rareza
  const foil = !has ? "" : FOILS.has(c.effect) ? c.effect : !c.effect && (c.tier >= 5 || (full && c.tier >= 3)) ? `t${c.tier}` : "";
  return `<div class="card t${c.tier} ${has ? "" : "missing"} ${has && c.effect ? `fx-${c.effect}` : ""} ${full ? "live" : ""}"><div class="ph">${has
    ? `<img alt="${esc(c.name)}" data-photo="${esc(full ? c.photo_path : c.thumb_path)}">${c.effect && !FOILS.has(c.effect) ? `<canvas class="fx" data-fx="${c.effect}"></canvas>` : ""}`
    : SIL}${foil ? `<i class="foil f-${foil}"></i>` : ""}${has && full ? '<i class="glare"></i>' : ""}</div><i class="fr"></i>${full ? plate(c) : ""}${has && c.tier >= 4 ? '<i class="sheen"></i>' : ""}</div>`;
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
