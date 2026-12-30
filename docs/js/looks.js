// Aspecto: fondos y efectos de perfil, y la muestra de cada accesorio.
import { $, $$, esc, crown, ava, backHTML, matHTML, titleHTML, glowHTML, loadPhotos, calm } from "./ui.js";
import { frameURL } from "./foil.js";
import { photo } from "./api.js";
import { picture } from "./cuadros.js";
import { disc } from "./pisa.js";
import { pistaHTML } from "./pistas.js";
import { fondoHTML } from "./fondos.js";
import { glyph, MORE } from "./efectos.js";
import { SEASONS, seasonStyles } from "./temporadas.js";
import { mascotaHTML, live } from "./mascotas.js";
import { mini, paintMini, nameStyles } from "./pisadas.js";
seasonStyles(); nameStyles();

export const KIND = { frame: "Marco de perfil", back: "Dorso de cartas", mat: "Tapete de combate", title: "Título", fx: "Efecto de perfil", banner: "Fondo de vitrina", cardframe: "Marco de cartas", glow: "Efecto de carta", golpe: "Golpes del Tatami", remate: "Remate del Tatami", pista: "Pista de Pisa Alpargatas", fondo: "Fondo animado de pista", mascota: "Mascota", zapa: "Alpargatas", nota: "Notas de pista", nombre: "Nombre con efecto", song: "Canción", zpiel: "Traje de Ztarders", zarma: "Camuflaje de Ztarders", zmuerte: "Muerte de Ztarders", zluz: "Linterna de Ztarders", zgorro: "Cabeza de Ztarders", zmoch: "Espalda de Ztarders", zgesto: "Gesto de Ztarders", zlapida: "Lápida de Ztarders", zmapa: "Mapa de Ztarders", coche: "Coche", ctecho: "Adorno de coche", cbalon: "Balón de Fútbol Chapa", cestela: "Estela de turbo", cgol: "Gol de Fútbol Chapa", kchapa: "Aro de Fútbol Chapa", kcampo: "Campo de Fútbol Chapa", kestela: "Estela de Fútbol Chapa", kflecha: "Flecha de Fútbol Chapa" };
export const KINDS = { frame: "Marcos de perfil", title: "Títulos", fx: "Efectos de perfil", banner: "Fondos de vitrina", back: "Dorsos de cartas", mat: "Tapetes de combate", cardframe: "Marcos de cartas", glow: "Efectos de carta", golpe: "Golpes del Tatami", remate: "Remates del Tatami", pista: "Colores de Pisa Alpargatas", fondo: "Fondos de Pisa Alpargatas", mascota: "Mascotas", zapa: "Alpargatas", nota: "Notas de Pisa Alpargatas", nombre: "Nombres con efecto", song: "Canciones" };
const BIT = { confeti: "", notas: "", destellos: "✦", fuego: "", corazones: "♥", burbujas: "", billetes: "", nieve: "" };
for (const k in SEASONS) BIT[k] = "";
const rain = (s) => (s in BIT ? `<div class="pfx px-${s}" aria-hidden="true">${Array.from({ length: s === "fuego" ? 18 : 12 }, (_, i) => `<i style="left:${((i * 37) % 97) + 1}%;--d:${(-(i * 0.83) % 5).toFixed(2)}s;--t:${(3.4 + ((i * 7) % 5) * 0.55).toFixed(2)}s;--s:${(0.65 + ((i * 5) % 6) * 0.13).toFixed(2)};--w:${((i % 5) - 2) * 14}px">${BIT[s]}</i>`).join("")}</div>` : "");
async function image(el, path) { const u = await photo(path).catch(() => null); if (u) el.style.setProperty("--bn", `url("${u}")`); }
// Fondo pintado: se dibuja cuando está a punto de verse. Hasta entonces hay un degradado de sus colores
const soon = new IntersectionObserver((es) => es.forEach(async (e) => { if (!e.isIntersecting) return; const x = e.target; soon.unobserve(x); const u = await picture(`ban-${x.dataset.bk}`); if (u) { x.style.setProperty("--bn", `url("${u}")`); x.classList.add("bn-pt"); } }), { rootMargin: "250px" });
const LIVE = { cosmos: "estrellas", enero: "estrellas", diciembre: "estrellas", oro: "brillo", terciopelo: "brillo", febrero: "brillo", abril: "brillo", aurora: "luces", neon: "luces", marzo: "brasas", junio: "brasas", octubre: "brasas" }, moves = (s) => (LIVE[s] === "estrellas" ? `<div class="pfx bntw"></div>` : LIVE[s] ? `<div class="pfx"><i class="bkfx b-${LIVE[s]}"></i></div>` : s === "tormenta" ? `<div class="pfx bnfl"></div>` : "");
// Viste un bloque (perfil o tarjeta de alguien) con su fondo y su efecto
export function dress(el, look) {
  if (!el || !look) return; const b = look.banner, f = look.fx;
  if (b) { el.classList.add("bn", b.p ? "bn-img" : `bn-${b.s}`); if (b.p) image(el, b.p); else { el.dataset.bk = b.s; el.insertAdjacentHTML("afterbegin", moves(b.s)); soon.observe(el); } }
  if (f) el.insertAdjacentHTML("afterbegin", rain(f.s));
  if (look.mascota) { el.insertAdjacentHTML("beforeend", `<div class="mypet">${mascotaHTML(look.mascota.s)}</div>`); el.classList.add("haspet"); $$("[data-mas]", el).forEach(live); }
}
export const deCoche = (k) => ["coche", "ctecho", "cestela"].includes(k), deChapa = (k) => ["cbalon", "cgol", "kchapa", "kcampo", "kestela", "kflecha"].includes(k), deZt = (k) => k in KIND && k[0] === "z" && !["zapa", "zmapa"].includes(k);
export function sample(a, me) {
  if (deChapa(a.kind)) return `<div class="smp sfoto"><img alt="" src="${a.kind[0] === "k" ? "chapas" : "huida"}/m/${esc(a.kind)}-${esc(a.style)}.webp"></div>`;
  if (deCoche(a.kind)) return `<div class="smp sfoto"><img alt="" src="huida/m/${esc(a.kind)}-${esc(a.style)}.webp"></div>`;
  if (deZt(a.kind)) return `<div class="smp sfoto"><img alt="" data-zm="${esc(a.kind)}|${esc(a.style)}"></div>`;
  if (a.kind === "frame") return `<div class="smp">${ava(me.display_name, "md", a.style)}</div>`;
  if (a.kind === "title") return `<div class="smp">${titleHTML({ s: a.style, c: a.c })}</div>`;
  if (a.kind === "fx") return `<div class="smp">${rain(a.style)}${ava(me.display_name, "md")}</div>`;
  if (a.kind === "banner") return `<div class="smp bn ${a.image ? "bn-img" : `bn-${a.style}`}" ${a.image ? `data-bn="${esc(a.image)}"` : `data-bk="${esc(a.style)}"`}>${a.image ? "" : moves(a.style)}</div>`;
  if (a.kind === "back") return `<div class="smp"><div class="smc">${backHTML({ s: a.style, p: a.image })}</div></div>`;
  if (a.kind === "mat") return `<div class="smp flat">${matHTML({ s: a.style, p: a.image })}</div>`;
  if (a.kind === "golpe") return `<div class="smp gsm gs-${esc(a.style)}">${[0, 1, 2].map((e) => `<i>${glyph(e, a.style)}</i>`).join("")}</div>`;
  if (a.kind === "remate" && MORE[a.style]) { const u = `data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="-1 -1 26 26">${MORE[a.style].ico}</svg>`)}`; return `<div class="smp rmore"><img alt="" src="${u}"><img alt="" src="${u}"><img alt="" src="${u}"></div>`; }
  if (a.kind === "remate" && SEASONS[a.style]) return `<div class="smp rsea px-${esc(a.style)}"><i></i><i></i><i></i></div>`;
  if (a.kind === "remate") return `<div class="smp rsm r-${esc(a.style)}"><i></i></div>`;
  if (a.kind === "pista") return `<div class="smp">${pistaHTML(a.style)}</div>`;
  if (a.kind === "fondo") return `<div class="smp">${fondoHTML(a.style)}</div>`;
  if (a.kind === "mascota") return `<div class="smp">${mascotaHTML(a.style)}</div>`;
  if (a.kind === "zapa" || a.kind === "nota") return `<div class="smp">${mini(a.kind, a.style)}</div>`;
  if (a.kind === "nombre") return `<div class="smp"><b class="nmx nm-${esc(a.style)} nmsmp">${esc(me.display_name)}</b></div>`;
  if (a.kind === "glow") return `<div class="smp"><div class="smc gls"><div class="card t5"><div class="ph">${crown()}</div><i class="fr"></i></div>${glowHTML({ s: a.style })}</div></div>`;
  if (a.kind === "cardframe") return `<div class="smp"><div class="smc two" data-cf="${a.style}">${[5, 3].map((t) => `<div class="card t${t}"><div class="ph">${crown()}</div><i class="fr"></i></div>`).join("")}</div></div>`;
  return `<div class="smp">${a.image ? `<img alt="" class="sgc" data-photo="${esc(a.image)}">` : disc(a.name)}</div>`;
}
// Lo que las muestras necesitan una vez en pantalla
export function ready(el) {
  { const z = $$("[data-zm]", el); if (z.length) import("./zropa.js").then((m) => z.forEach((i) => { const [k, s] = i.dataset.zm.split("|"); if (m.ROPA[k]?.[s]) i.src = m.muestra(k, s); })).catch(() => {}); }
  $$("[data-mas]", el).forEach(live); $$("[data-pm]", el).forEach(paintMini);
  $$("[data-cf]", el).forEach((x) => [3, 5].forEach((t) => x.style.setProperty(`--frame-${t}`, frameURL(t, x.dataset.cf))));
  $$("[data-bn]", el).forEach((x) => image(x, x.dataset.bn)); $$(".smp[data-bk]", el).forEach((x) => soon.observe(x)); loadPhotos(el);
}
