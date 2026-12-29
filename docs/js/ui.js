import { goldArt } from "./oro.js";
import { gild } from "./gild.js";
import { photo, hecho, guarda } from "./api.js";
import { FX, FOILS, startFx } from "./fx.js";
import "./foil.js";
import { picture, BACK_FX } from "./cuadros.js";

export const $ = (s, el = document) => el.querySelector(s);
export const $$ = (s, el = document) => [...el.querySelectorAll(s)];
export const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
export const fmt = (n) => Number(n).toLocaleString("es-ES", { useGrouping: "always" });
export const wait = (ms) => new Promise((r) => setTimeout(r, ms));
// Menos movimiento: lo pide el móvil o lo elige cada uno en su perfil
export const calm = () => matchMedia("(prefers-reduced-motion: reduce)").matches || document.documentElement.classList.contains("suave");
export const soft = (on) => { document.documentElement.classList.toggle("suave", on); try { localStorage.setItem("suave", on ? "1" : "0"); } catch {} };
try { if (localStorage.getItem("suave") === "1") document.documentElement.classList.add("suave"); } catch {}

// ── Iconos (trazo) ──
const I = {
  eye: '<path d="M2.500 12c2.500-4.300 5.700-6.500 9.500-6.500s7 2.200 9.500 6.500c-2.500 4.300-5.700 6.500-9.500 6.500S5 16.300 2.500 12z"/><circle cx="12" cy="12" r="3"/>',
  gift: '<path d="M4 11h16v9.500H4zM3 7.500h18V11H3zM12 7.500v13M12 7.500C10 3 5.500 3.500 7 6.500c.6 1 3 1 5 1zM12 7.500c2-4.500 6.500-4 5-1-.6 1-3 1-5 1z"/>',
  wheel: '<circle cx="12" cy="13" r="8.500"/><circle cx="12" cy="13" r="1.800"/><path d="M12 4.500v6.700M12 14.800v6.700M4.600 8.800l5.800 3.300M13.600 13.900l5.800 3.300M19.400 8.800l-5.800 3.300M10.400 13.900l-5.800 3.300M10 1.500h4l-2 3.200z"/>',
  trophy: '<path d="M7 3h10v6.500a5 5 0 0 1-10 0zM7 5H3.500c0 3.500 1.200 5.500 3.900 6M17 5h3.500c0 3.500-1.200 5.500-3.900 6M12 14.500V18M8 21h8M9.500 18h5l.8 3h-6.600z"/>',
  scroll: '<path d="M7 3h11.500a2 2 0 0 1 2 2v2H17M7 3a2 2 0 0 1 2 2v12.500M17 7v11a3 3 0 0 1-3 3H5.500A2.500 2.500 0 0 1 3 18.500V17.500h11V18.500M11.500 10.500l1.300 1.300 2.200-2.500"/>',
  home: '<path d="M3 11l9-8 9 8M5.5 9.5V21h4.5v-6h4v6h4.500V9.500"/>',
  cards: '<path d="M8.500 7.500l9-2 3 13-9 2z"/><path d="M8.300 6.500L3 8.500l3.500 11.500 3-.8"/><path d="M14.200 10.500l1.700 2.500-.8 3-1.700-2.500z"/>',
  pack: '<path d="M6 3h12l-.6 3 .6 3v9l.4 3H5.600L6 18V9l.6-3z"/><path d="M6.600 6h10.800M6 18h12"/><path d="M9 13l1.300 1L12 11.500l1.700 2.500 1.300-1-.5 2.700h-5z"/>',
  forge: '<path d="M4 9h11v2.500c2.500 0 4-1 5-2.500 0 4-2.500 6-6 6v2.500h2V20H7v-2.500h2V15c-3 0-5-2-5-6z"/><path d="M9 6l1-3M13 6l2-2.500"/>',
  user: '<circle cx="12" cy="8" r="4"/><path d="M4.500 21c.5-4.500 3.500-7 7.500-7s7 2.500 7.500 7"/>',
  ticket: '<path d="M3 6h18v4a2 2 0 000 4v4H3v-4a2 2 0 000-4z"/><path d="M12 9.500v5M9.500 12h5"/>',
  wall: '<path d="M4 4h16v12H10l-4 4v-4H4z"/><path d="M8 8.500h8M8 12h5"/>',
  news: '<path d="M4 10v4h3l8 4.500V5.500L7 10z"/><path d="M7.500 14l1.200 5h2.300l-1-4M18.500 9.500a3.500 3.500 0 010 5"/>',
  list: '<path d="M4 6h16M4 12h16M4 18h16"/>', book: '<path d="M5 4h12.500a1.500 1.500 0 011.500 1.500V20H6.500A1.500 1.500 0 015 18.500z"/><path d="M8.500 4v16M12 8.500h4M12 12h4"/>',
  people: '<circle cx="9" cy="8" r="3.500"/><path d="M2.500 20c.4-4 2.800-6 6.500-6s6.100 2 6.500 6M15.500 4.800a3.500 3.500 0 010 6.400M18 14.500c2.200.8 3.300 2.700 3.500 5.500"/>',
  camera: '<path d="M3 7h4l2-3h6l2 3h4v13H3z"/><circle cx="12" cy="13" r="4"/>',
  bulb: '<path d="M9 18h6M10 21h4M12 3a6 6 0 00-3.500 10.900c.6.5 1 1.200 1 2.100h5c0-.9.4-1.600 1-2.100A6 6 0 0012 3z"/>',
  bell: '<path d="M6 17V11a6 6 0 0112 0v6l2 2H4zM10 21h4M12 3v2"/>',
  target: '<circle cx="11" cy="13" r="8"/><circle cx="11" cy="13" r="4"/><path d="M11 13l8-8M17 3v4h4"/>',
  back: '<path d="M15 4l-8 8 8 8"/>', next: '<path d="M9 5l7 7-7 7"/>', close: '<path d="M5 5l14 14M19 5L5 19"/>',
  play: '<path d="M7 4.500v15l12-7.500z" fill="currentColor"/>',
  replay: '<path d="M5 12a7 7 0 107-7H7M10 1.500L6.500 5 10 8.500"/>',
  game: '<path d="M7.500 7h9A5.500 5.500 0 0122 12.500c0 3.500-1 5.500-2.800 5.500-1.700 0-2.200-2.500-3.700-2.500h-7C7 15.500 6.500 18 4.800 18 3 18 2 16 2 12.500A5.500 5.500 0 017.500 7zM7 10v4M5 12h4M15.500 11h.01M18 13h.01"/>',
  crown2: '<path d="M4 18L3 8l5 4 4-7 4 7 5-4-1 10z"/>',
  swap: '<path d="M4 8h15M15 4l4 4-4 4M20 16H5M9 12l-4 4 4 4"/>',
  pause: '<path d="M7 5h3.500v14H7zM13.500 5H17v14h-3.500z" fill="currentColor"/>',
  ff: '<path d="M6 5.500v13l9.500-6.500z" fill="currentColor"/><path d="M18 5.500v13"/>',
  rw: '<path d="M18 5.500v13L8.500 12z" fill="currentColor"/><path d="M6 5.500v13"/>',
  shuf: '<path d="M3 7h3.500c5 0 6 10 11 10H21M3 17h3.500c1.700 0 2.900-1.200 3.900-2.700M13.600 9.700C14.600 8.200 15.800 7 17.500 7H21M18.500 4.500L21 7l-2.500 2.500M18.500 14.500L21 17l-2.500 2.500"/>',
  loop: '<path d="M4 11V9.500a3 3 0 013-3h12.500M17 4l2.500 2.500L17 9M20 13v1.500a3 3 0 01-3 3H4.500M7 20l-2.500-2.500L7 15"/>',
  cake: '<path d="M4 20.500V13h16v7.500zM4 16.500c1.500 1.500 2.700 1.500 4 0 1.300 1.500 2.700 1.500 4 0 1.300 1.500 2.700 1.500 4 0 1.300 1.500 2.500 1.500 4 0M8 13V9.500M12 13V9.500M16 13V9.500M8 6.500V6M12 6.500V6M16 6.500V6M3 20.500h18"/>',
  music: '<path d="M9 18V6l11-2v12M9 18a2.700 2.700 0 11-5.400 0 2.700 2.700 0 015.400 0zM20 16a2.700 2.700 0 11-5.400 0 2.700 2.700 0 015.400 0z"/>',
  sound: '<path d="M4 9.5v5h3.500L12 19V5L7.500 9.500zM15.500 9a4 4 0 010 6M18 6.500a8 8 0 010 11"/>',
  dust: '<path d="M12 2l2.200 7.800L22 12l-7.800 2.200L12 22l-2.200-7.800L2 12l7.800-2.200z"/>',
  bit: '<path d="M12 2.500l8 4.700v9.600l-8 4.700-8-4.700V7.200z"/><path d="M12 8v8M8.500 10.200v3.600M15.500 10.200v3.600"/>',
  shop: '<path d="M4 9l1.500-5h13L20 9M4 9v11h16V9M4 9c0 3.500 5.300 3.500 5.300 0 0 3.500 5.400 3.500 5.400 0 0 3.500 5.300 3.500 5.300 0"/><path d="M10 20v-5h4v5"/>',
  hanger: '<path d="M9.500 6.500a2.500 2.500 0 113.700 2.200c-.8.500-1.200 1-1.200 1.800L21 17c.8.700.4 2-.8 2H3.800C2.600 19 2.200 17.700 3 17l9-6.500"/>',
  swords: '<path d="M4 3l11 11M4 3v4l9 9M4 3h4l9 9M13 17l4-4M16 15.500L20.500 20M20 3L9 14M20 3v4l-9 9M20 3h-4l-3 3M11 17l-4-4M8 15.500L3.500 20"/>',
  relic: '<path d="M12 2l7 5-2 8-5 7-6-5-1-9z"/><path d="M12 2l-1 8 6 5M11 10l-6-2M11 10l-5 7"/>',
  smile: '<circle cx="11" cy="13" r="8.500"/><path d="M7.500 15.500c1.800 2.400 5.200 2.400 7 0M8.200 10.800v.4M13.800 10.800v.4M20 2v6M17 5h6"/>',
  chest: '<path d="M3 11c0-4 2-6 5-6h8c3 0 5 2 5 6v8H3zM3 11h18"/><path d="M10 9.500h4v4h-4z"/>',
  box: '<path d="M3 7.500L12 3l9 4.500v9L12 21l-9-4.500zM3 7.500l9 4.500 9-4.500M12 12v9M7.500 5.200l9 4.600"/>',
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
export const colHue = new Map();   // color de cada sobre de colección
// Fotos de perfil del grupo, por nombre
export const avatars = {};
// Aspecto de cada uno (marco, título, efecto, fondo) y el mío completo (también dorso y marco de cartas)
export const looks = {}, my = { look: {} };
export const ava = (name, cls = "sm", fr = looks[name]?.frame?.s) => `<div class="ava ${cls} ${fr ? `fr-${fr}` : ""} ${looks[name]?.prem ? "prem" : ""} ${looks[name]?.nombre ? `nm-${looks[name].nombre.s}` : ""}">${esc((name || "?")[0].toUpperCase())}${avatars[name] ? `<img alt="" data-photo="${esc(avatars[name])}">` : ""}</div>`;
// Marco propio de Lealtad: si el admin ha subido uno, sustituye al dibujado
let framed = null;
export async function useFrame(path) {
  if (!path || path === framed) return;
  const u = await photo(path); if (u) { framed = path; document.documentElement.style.setProperty("--frame-8", `url("${u}")`); }
}
const plate = (c) => { const n = c.edition || colNames.get(c.collection_id);   /* las reliquias llevan el nombre de su versión */ return n ? `<span class="plate ${n.length > 17 ? "long" : ""}"><b>${esc(n)}</b></span>` : ""; };
export function cardHTML(c, { full = false } = {}) {
  const has = c.owned !== false;
  // Acabado holográfico: el del efecto o, si no lleva, el propio de su rareza
  const foil = !has ? "" : FOILS.has(c.effect) ? c.effect : !c.effect && (c.tier >= 5 || (full && c.tier >= 3)) ? `t${c.tier}` : "";
  return `<div class="card t${c.tier} ${has ? "" : "missing"} ${has && c.effect ? `fx-${c.effect}` : ""} ${c.market ? "market" : ""} ${full ? "live" : ""}"><div class="ph">${has
    ? `<img alt="${esc(c.name)}" data-photo="${esc(full ? c.photo_path : c.thumb_path)}">${c.effect && !FOILS.has(c.effect) ? `<canvas class="fx" data-fx="${c.effect}"></canvas>` : ""}`
    : SIL}${foil ? `<i class="foil f-${foil}"></i>` : ""}${has && full ? '<i class="glare"></i>' : ""}</div><i class="fr"></i>${full ? plate(c) : ""}${has && c.tier >= 4 ? '<i class="sheen"></i>' : ""}</div>`;
}
export const label = (c, rarity) => `<p class="rar t${c.tier}">${esc(rarity)}</p>${c.market ? `<p class="fxn mn">Mercado Negro</p>` : c.effect ? `<p class="fxn">${FX[c.effect]}</p>` : ""}`;
// El dorso es un cuadro entero: el de la casa o el que lleve puesto. Los caros, además, se mueven
export const backHTML = (b = my.look.back) => { const s = b?.s || "comando"; return `<div class="card back whole ${b?.p ? "bk-img" : ""}"><div class="ph">${b?.p ? `<img alt="" data-photo="${esc(b.p)}">` : `${crown()}<img alt="" data-paint="${esc(s)}">`}</div>${!b?.p && BACK_FX[s] ? `<i class="bkfx b-${BACK_FX[s]}"></i>` : ""}</div>`; };
// Tapete de combate
export const matHTML = (m) => `<div class="mat"><img alt="" ${m?.p ? `data-photo="${esc(m.p)}"` : `data-paint="mat-${esc(m?.s || "clasico")}"`}></div>`;
// Medalla de nivel: el metal cambia al 10, 25, 50 y 75
export const metal = (lv) => (lv >= 75 ? "maestro" : lv >= 50 ? "diamante" : lv >= 25 ? "oro" : lv >= 10 ? "plata" : "bronce"), lvBadge = (lv, cls = "") => `<span class="lvb ${metal(lv)} ${cls}" role="img" aria-label="Nivel ${lv}"><i>${lv}</i></span>`;
export const titleHTML = (t, tag = "p") => (t ? `<${tag} class="ttl tc-${esc(t.c || "t1")}">${esc(t.s)}</${tag}>` : "");
// Efecto que envuelve la carta al inspeccionarla y en combate: una capa detrás y otra delante
export const glowHTML = (g = my.look.glow) => { if (!g?.s) return ""; const n = { petalos: 9, ventisca: 14, llamas: 21, humo: 7 }[g.s] || 0; return `<div class="cglow g-${esc(g.s)}" aria-hidden="true"><i class="gb"></i>${Array.from({ length: n }, (_, i) => `<b style="--n:${i};--x:${(i * 37) % 100}%;--d:${(-(i * 0.61) % 4).toFixed(2)}s;--t:${(2.4 + ((i * 7) % 5) * 0.45).toFixed(2)}s;--z:${(0.7 + ((i * 5) % 6) * 0.12).toFixed(2)}"></b>`).join("")}</div>`; };
// Etiquetas de carta. «Nuevo»: es tuya y aún no la has abierto. «Estreno»: publicada hoy y te falta
export const tags = (c) => (c.owned !== false && c.fresh ? `<em class="nw">Nuevo</em>` : c.owned === false && c.recent ? `<em class="nw red">Estreno</em>` : "");

// Imágenes de un aviso o una novedad: se pasan con el dedo y se tocan para verlas enteras
export const picsHTML = (l) => (l?.length ? `<div class="pics ${l.length > 1 ? "many" : ""}"><div class="pxrow">${l.map((x, i) => `<button type="button" aria-label="Ver imagen ${i + 1} de ${l.length}"><img alt="" ${/^blob:/.test(x) ? `src="${esc(x)}" class="on"` : `data-photo="${esc(x)}"`}></button>`).join("")}</div>${l.length > 1 ? `<div class="pdots" aria-hidden="true">${l.map((_, i) => `<i class="${i ? "" : "on"}"></i>`).join("")}</div>` : ""}</div>` : "");
export function wirePics(el) {
  $$(".pics", el).forEach((p) => {
    const t = $(".pxrow", p), d = $$(".pdots i", p); t.onscroll = () => { const k = Math.round(t.scrollLeft / Math.max(1, t.clientWidth)); d.forEach((x, i) => x.classList.toggle("on", i === k)); };
    $$("button", t).forEach((b) => (b.onclick = () => {
      const src = $("img", b).src; if (!src) return; const z = document.createElement("div"); z.className = "bigpic"; z.tabIndex = -1; z.setAttribute("role", "dialog"); z.setAttribute("aria-modal", "true"); z.setAttribute("aria-label", "Imagen ampliada"); z.innerHTML = `<img alt="" src="${esc(src)}"><button class="x" aria-label="Cerrar">${icon("close")}</button>`;
      const out = () => { z.remove(); b.focus({ preventScroll: true }); }; z.onclick = out; z.onkeydown = (e) => { e.stopPropagation(); if (e.key === "Escape") out(); }; document.body.append(z); z.focus();
    }));
  }); loadPhotos(el);
}

// Carga las fotos solo cuando están a punto de verse
const io = new IntersectionObserver((es) => es.forEach((e) => {
  if (!e.isIntersecting) return;
  io.unobserve(e.target);
  e.target.dataset.fx ? startFx(e.target, !!e.target.closest(".live")) : setPhoto(e.target);
}), { rootMargin: "300px" });
// Los diseños de sobre son morados: a los de colección se les cambia el morado por su color.
// Solo se toca esa franja de tonos, así la piel, el dorado y los blancos quedan igual.
const dyes = new Map();
function dyed(path, tone) {
  const key = `${path}|${tone}`, gold = tone === "oro", hue = +tone;
  if (!dyes.has(key)) dyes.set(key, (async () => {
    const ya = await hecho(`tinte1|${key}`); if (ya) return URL.createObjectURL(ya);
    const u = await photo(path); if (!u) { dyes.delete(key); return null; }
    try {
      const img = new Image(); img.src = u; await img.decode();
      const c = document.createElement("canvas"), g = c.getContext("2d", { willReadFrequently: true });
      c.width = img.naturalWidth; c.height = img.naturalHeight; g.drawImage(img, 0, 0);
      const px = g.getImageData(0, 0, c.width, c.height), d = px.data, edge = (x) => (x <= 0 ? 0 : x >= 1 ? 1 : x * x * (3 - 2 * x));
      if (gold) gild(d); else for (let i = 0; i < d.length; i += 4) {
        const R = d[i], G = d[i + 1], B = d[i + 2], hi = R > G ? (R > B ? R : B) : G > B ? G : B, lo = R < G ? (R < B ? R : B) : G < B ? G : B, k = hi - lo;
        if (k < 6 || !d[i + 3]) continue;
        const h = 60 * (hi === R ? ((G - B) / k + 6) % 6 : hi === G ? (B - R) / k + 2 : (R - G) / k + 4);
        const w = edge((h - 228) / 18) * edge((338 - h) / 18); if (!w) continue;
        const t = (((hue + (h - 278) * 0.22) % 360) + 360) % 360 / 60, x = k * (1 - Math.abs((t % 2) - 1)), n = Math.floor(t);
        const q = n === 0 ? [k, x, 0] : n === 1 ? [x, k, 0] : n === 2 ? [0, k, x] : n === 3 ? [0, x, k] : n === 4 ? [x, 0, k] : [k, 0, x];
        d[i] = R + (q[0] + lo - R) * w; d[i + 1] = G + (q[1] + lo - G) * w; d[i + 2] = B + (q[2] + lo - B) * w;
      }
      g.putImageData(px, 0, 0);
      const b = await new Promise((ok) => c.toBlob(ok, "image/webp", 0.92)); if (b) guarda(`tinte1|${key}`, b); return b ? URL.createObjectURL(b) : u;
    } catch (e) { console.error(e); return u; }
  })());
  return dyes.get(key);
}
export async function setPhoto(img) {
  const u = await (img.dataset.paint ? picture(img.dataset.paint) : img.dataset.hue ? dyed(img.dataset.photo, img.dataset.hue) : photo(img.dataset.photo));
  if (u) { img.onload = () => img.classList.add("on"); img.src = u; }
  else img.closest(".ava") ? img.remove() : img.closest(".card,.pack,.banner")?.classList.add("nophoto");
}
export const loadPhotos = (el) => $$("img[data-photo]:not([src]), img[data-paint]:not([src]), canvas[data-fx]:not([width])", el).forEach((i) => io.observe(i));

// Listas largas: se pintan por tandas según se baja, para que miles de cartas no atasquen el móvil. Un solo clic para todas
export function pour(box, list, html, pick, step = 90) {
  let n = 0; box.pouring?.disconnect(); box.innerHTML = "";
  const see = (box.pouring = new IntersectionObserver((es) => es.some((e) => e.isIntersecting) && more(), { rootMargin: "1500px" }));
  const more = () => { see.disconnect(); box.insertAdjacentHTML("beforeend", list.slice(n, (n += step)).map(html).join("")); loadPhotos(box); if (n < list.length && box.lastElementChild) see.observe(box.lastElementChild); };
  more(); box.onclick = (e) => { const b = e.target.closest("[data-id]"); if (b && box.contains(b)) pick(b.dataset.id, b); };
}

// ── Lazos de Sangre ──
// Dos anillos enlazados y una gota
export const bondMark = (cls = "bmark") => `<svg class="${cls}" viewBox="0 0 200 140" aria-hidden="true"><g fill="none" stroke-width="11"><circle cx="72" cy="62" r="44" stroke="#c4163a"/><circle cx="128" cy="62" r="44" stroke="#d9a441"/><path d="M89.600 21.700A44 44 0 0 1 115.900 60" stroke="#c4163a"/></g><path d="M100 82c10 15 16 23 16 33a16 16 0 0 1-32 0c0-10 6-18 16-33z" fill="#e11d48" stroke="#12040a" stroke-width="4"/></svg>`;
export const bondCover = (name) => `<div class="bondcover">${bondMark()}<b>${esc(name)}</b><span>Lealtad</span></div>`;

// ── Sobre ──
// Cartas mías que busca alguien: { id de carta: [{ id, name }] }
let wanted = {}; export const setWanted = (w) => (wanted = w?.by || {}), seekers = (id) => wanted[id] || [], seekHTML = (id) => { const l = seekers(id); return l.length ? `<span class="seek">${icon("eye")}La ${l.length === 1 ? "busca" : "buscan"} ${esc(new Intl.ListFormat("es").format(l.map((x) => x.name)))}</span>` : ""; };
// El dorado lleva la portada del sobre general bañada en oro; sin portada, su dibujo
let goldCover = null; export const setGold = (p) => (goldCover = p || null);
export function packArt(cover, title, hue = null) {
  if (cover === "oro") return goldCover ? `<img class="art" alt="" draggable="false" data-photo="${esc(goldCover)}" data-hue="oro">` : goldArt();
  if (cover) return `<img class="art" alt="" draggable="false" data-photo="${esc(cover)}"${hue === null ? "" : ` data-hue="${hue}"`}>`;
  const teeth = (y) => Array.from({ length: 27 }, (_, i) => `<rect x="${64 + i * 32.8}" y="${y}" width="15" height="92" fill="url(#pt)"/>`).join("");
  return `<svg class="art" viewBox="0 0 1024 1536" aria-hidden="true"${hue === null ? "" : ` style="filter:hue-rotate(${hue - 275}deg)"`}><defs><linearGradient id="pb" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#4b1a80"/><stop offset=".3" stop-color="#150b24"/><stop offset=".7" stop-color="#0d0817"/><stop offset="1" stop-color="#5a2199"/></linearGradient><linearGradient id="pt" x1="0" x2="1"><stop offset="0" stop-color="#2a0f49"/><stop offset=".5" stop-color="#d59bff"/><stop offset="1" stop-color="#2a0f49"/></linearGradient></defs>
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
  const panel = $(".panel", el), scrim = $(".scrim", el);
  let closed = false, pull = 0;
  const close = () => {
    if (closed) return; closed = true;
    document.removeEventListener("keydown", key); from?.focus?.(); onclose?.();
    if (calm()) return el.remove();
    el.classList.add("closing");
    scrim.animate([{ opacity: getComputedStyle(scrim).opacity }, { opacity: 0 }], { duration: 200, fill: "forwards" });
    panel.animate([{ transform: `translateY(${pull}px)` }, { transform: "translateY(105%)" }], { duration: 220, easing: "cubic-bezier(.4,0,1,.8)", fill: "forwards" });
    setTimeout(() => el.remove(), 220);
  };
  const key = (e) => e.key === "Escape" && el === $$("#overlay > .sheet:not(.closing)").at(-1) && close();
  document.addEventListener("keydown", key);
  scrim.onclick = close; $(".x", el).onclick = close;
  // Se cierra arrastrándola hacia abajo
  let t0 = null;
  panel.addEventListener("touchstart", (e) => { t0 = e.touches.length === 1 && panel.scrollTop <= 0 && !e.target.closest("input, select, textarea") ? { x: e.touches[0].clientX, y: e.touches[0].clientY, at: e.timeStamp, on: false } : null; }, { passive: true });
  panel.addEventListener("touchmove", (e) => {
    if (!t0) return;
    const dx = e.touches[0].clientX - t0.x, dy = e.touches[0].clientY - t0.y;
    if (!t0.on) { if (Math.hypot(dx, dy) < 8) return; if (dy < Math.abs(dx) * 1.2) return (t0 = null); t0.on = true; }
    if (e.cancelable) e.preventDefault();
    pull = Math.max(0, dy); panel.style.animation = "none"; panel.style.transform = `translateY(${pull}px)`; scrim.style.opacity = Math.max(0.15, 1 - pull / 420);
  }, { passive: false });
  const let_go = (e) => {
    if (!t0?.on) return (t0 = null);
    const fast = pull / Math.max(1, e.timeStamp - t0.at) > 0.55; t0 = null;
    if (pull > 120 || (fast && pull > 30)) return close();
    panel.animate([{ transform: `translateY(${pull}px)` }, { transform: "none" }], { duration: 260, easing: "cubic-bezier(.2,1.3,.4,1)" });
    pull = 0; panel.style.transform = ""; scrim.style.opacity = "";
  };
  panel.addEventListener("touchend", let_go); panel.addEventListener("touchcancel", let_go);
  $("#overlay").append(el); panel.focus({ preventScroll: true }); loadPhotos(el);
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
export { sound, music, autoplay } from "./sound.js";

// Premios del juego: nombre e icono
const GIFT = { dust: ["de polvo", "de polvo", "dust", "gem"], crowns: ["corona", "coronas", "crown2", "coin"], bits: ["bit", "bits", "bit", "bitc"], pack: ["sobre del Comando", "sobres del Comando", "pack", "gold"], special: ["sobre de colección", "sobres de colección", "pack", "gem"], chest: ["cofre", "cofres", "chest", "gold"], relic: ["sobre de reliquia", "sobres de reliquia", "relic", "gem"], gold: ["sobre dorado", "sobres dorados", "pack", "coin"], mix: ["sobre de reliquia al azar", "sobres de reliquia al azar", "relic", "gem"] };
export const gift = (k, n) => `${fmt(n)} ${GIFT[k][n === 1 ? 0 : 1]}`, giftIcon = (k) => icon(GIFT[k][2], GIFT[k][3]), GIFTS = Object.keys(GIFT).filter((k) => k !== "mix" && k !== "gold");   // el dorado no se regala: se compra o sale en la parte de pago del pase
// Botón para elegir un archivo dentro de un formulario; enseña cuál se ha elegido
export const filePick = (name, text, accept = "image/*") => `<label class="btn line pickf">${icon("camera")}<span>${text}</span><input name="${name}" type="file" accept="${accept}"></label>`;
document.addEventListener("change", (e) => { const l = e.target.closest?.(".pickf"); if (l) $("span", l).textContent = e.target.files[0]?.name || "Elegir imagen"; });
