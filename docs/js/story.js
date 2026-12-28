// Novedades al entrar: tarjetas a pantalla completa, una por cambio.
// En un anuncio, cada línea "dibujo|Título|Texto" es una tarjeta. Sin ese formato, el anuncio entero es una.
import { rpc } from "./api.js";
import { $, $$, esc, icon, crown, packArt, colHue, loadPhotos, calm, sound, picsHTML, wirePics } from "./ui.js";
import { cover } from "./games.js";
import { wheel, segments } from "./evento.js";

let general = null;
const HUE = { mercado: 160, album: 32, juegos: 275, coronas: 45, sobres: 285, ruleta: 350, foto: 200, muro: 340, musica: 310, dos: 20, reliquia: 225, combate: 8, pase: 45, corona: 45 };
const medal = (i) => `<div class="medal">${icon(i)}</div>`;
const mini = (x = "") => `<div class="card back t4 ${x}"><div class="ph">${crown()}</div><i class="fr"></i></div>`;
const ART = {
  mercado: () => `<div class="sfan">${mini()}${mini("market")}${mini()}</div>`,
  album: () => `<div class="sbook">${"<i></i>".repeat(4)}<div>${"<b></b>".repeat(9)}</div></div>`,
  juegos: () => `<div class="sgames">${["torre", "corona", "salto"].map((k) => `<div>${cover(k)}</div>`).join("")}</div>`,
  sobres: () => `<div class="spk">${packArt(general, "")}</div>`,
  dos: () => `<div class="spk two">${packArt(null, "", 345)}${packArt(null, "", 170)}</div>`,
  ruleta: () => `<div class="swheel">${wheel(segments({ cards: [{ tier: 6, pct: 1 }, { tier: 5, pct: 1 }], prizes: [{ kind: "crowns", n: 5, pct: 1 }, { kind: "dust", n: 15, pct: 1 }] }), document.documentElement.classList.contains("navidad") ? "navidad" : "comando")}</div>`,
  coronas: () => medal("crown2"), reliquia: () => medal("relic"), combate: () => medal("swords"), pase: () => medal("ticket"), foto: () => medal("camera"), muro: () => medal("people"), musica: () => medal("music"),
};
export const lines = (n) => n.body.split("\n").filter(Boolean).map((l) => l.split("|")).map((p) => (p.length >= 3 ? { art: p[0].trim(), title: p[1].trim(), text: p.slice(2).join("|").trim() } : { text: p.join("|") }));
const slides = (n) => {
  if (n.kind === "cards") return [{ hue: colHue.get(n.collection_id) ?? 275, art: `<div class="spk">${packArt(n.cover, n.collection, colHue.get(n.collection_id) ?? null)}</div>`, title: n.first ? n.collection : `${n.n === 1 ? "Una carta nueva" : `${n.n} cartas nuevas`}`, tag: n.first ? "Colección nueva" : n.collection, text: `${n.first ? `Llega con ${n.n} ${n.n === 1 ? "carta" : "cartas"}. ` : ""}Ya ${n.n === 1 ? "puede" : "pueden"} salir en los sobres.` }];
  const all = lines(n), rich = all.filter((l) => l.title);
  if (n.images?.length && rich.length) rich.unshift({ pics: n.images, title: n.title, text: "" });
  if (!rich.length) return [{ hue: 275, art: picsHTML(n.images) || medal("news"), title: n.title, tag: "Anuncio", text: all.map((l) => l.text).join("\n") }];
  return rich.map((l) => ({ hue: HUE[l.art] ?? 275, art: l.pics ? picsHTML(l.pics) : (ART[l.art] || (() => medal("news")))(), title: l.title, tag: n.title, text: l.text }));
};

export async function story(done, cover_path) {
  general = cover_path;
  const list = (await rpc("get_news")).filter((n) => n.fresh).reverse().flatMap(slides).slice(-14);
  if (!list.length) return;
  const el = document.createElement("div"); let i = -1, busy = false;
  el.id = "story"; el.tabIndex = -1; el.setAttribute("role", "dialog"); el.setAttribute("aria-modal", "true"); el.setAttribute("aria-label", "Novedades");
  el.innerHTML = `<div class="sglow"></div><div class="sbars" aria-hidden="true">${list.map(() => "<i></i>").join("")}</div><button class="link sskip">Saltar</button><div class="sbody" aria-live="polite"></div><button class="btn big"></button>`;
  document.body.append(el); el.focus({ preventScroll: true });
  const body = $(".sbody", el), btn = $(".btn", el);
  const close = () => { el.classList.add("bye"); setTimeout(() => el.remove(), 380); done?.(); };
  async function go(d) {
    if (busy || !list[i + d]) return d > 0 && !busy ? close() : undefined;
    busy = true;
    if (i >= 0) { sound.page(); if (!calm()) await body.animate([{ opacity: 1, transform: "none" }, { opacity: 0, transform: `translateX(${-d * 60}px)` }], { duration: 150, easing: "ease-in" }).finished; }
    i += d; const s = list[i];
    el.style.setProperty("--k", `hsl(${s.hue} 80% 62%)`);
    body.innerHTML = `<div class="sart">${s.art}</div><div class="stxt"><p>${esc(s.tag)}</p><h2>${esc(s.title)}</h2>${s.text.split("\n").map((t) => `<p>${esc(t)}</p>`).join("")}</div>`;
    $$(".sbars i", el).forEach((b, k) => b.classList.toggle("on", k <= i)); btn.textContent = i === list.length - 1 ? "¡A jugar!" : "Siguiente"; loadPhotos(body); wirePics(body);
    if (!calm()) {
      $(".sart", body).animate([{ opacity: 0, transform: `translateX(${d * 90}px) scale(.8) rotate(${d * 5}deg)` }, { opacity: 1, transform: "none" }], { duration: 480, easing: "cubic-bezier(.2,1.25,.35,1)" });
      $(".stxt", body).animate([{ opacity: 0, transform: `translateX(${d * 50}px)` }, { opacity: 1, transform: "none" }], { duration: 340, delay: 90, easing: "cubic-bezier(.2,.8,.3,1)", fill: "backwards" });
    }
    busy = false;
  }
  btn.onclick = () => go(1); $(".sskip", el).onclick = close;
  el.addEventListener("keydown", (e) => (e.key === "Escape" ? close() : e.key === "ArrowRight" ? go(1) : e.key === "ArrowLeft" && go(-1)));
  let x = null;
  body.addEventListener("pointerdown", (e) => { x = e.target.closest(".pics.many") ? null : e.clientX; });
  addEventListener("pointerup", function up(e) { if (!el.isConnected) return removeEventListener("pointerup", up); if (x === null) return; const dx = e.clientX - x; x = null; if (Math.abs(dx) > 45 && (dx < 0 || i)) go(dx < 0 ? 1 : -1); });
  go(1);
}
