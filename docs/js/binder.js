// El álbum como archivador: tapa, páginas de nueve fundas y vuelta de hoja con el dedo.
import { marketCover } from "./market.js";
import { $, $$, esc, bondCover, icon, cardHTML, tags, packArt, loadPhotos, calm, sound } from "./ui.js";

const PER = 9;
export function binder(host, { col, hue, cards, market, start = 0, onOpen, onPage }) {
  const chunk = (list, dark) => Array.from({ length: Math.ceil(list.length / PER) }, (_, i) => ({ dark, cards: list.slice(i * PER, i * PER + PER) }));
  const normal = chunk(cards, false), black = chunk(market, true);
  const pages = [{ cover: 1 }, ...normal, ...(black.length ? [{ divider: 1 }, ...black] : [])];
  let at = Math.min(start, pages.length - 1), busy = false;
  const got = (l) => l.filter((c) => c.owned).length;

  const art = () => (col.secret && !col.cover_path ? bondCover(col.name) : packArt(col.cover_path, col.name, col.secret ? null : hue));
  const pocket = (c, i) => (c ? `<button class="pocket" data-id="${c.id}" aria-label="${c.owned ? esc(c.name) : c.loose ? "Te falta una carta suelta" : `Te falta la ${c.no || c.number}`}">${cardHTML(c)}${c.copies > 1 ? `<em class="x2">×${c.copies}</em>` : ""}${tags(c)}${c.owned ? "" : `<span>${c.loose ? "Suelta" : c.no ? +c.no.split("/")[0] : c.number}</span>`}</button>` : `<div class="pocket none"></div>`);
  const face = (p, i) => {
    if (!p) return "";
    if (p.cover) return `<div class="bcover art-cover" role="img" aria-label="Tapa de ${esc(col.name)}"><div class="cback">${art()}</div><div class="cart">${art()}</div><i class="vinyl"></i></div>`;
    if (p.divider) return `<div class="bcover black mn">${marketCover(got(market), market.length, col.name)}<i class="vinyl"></i></div>`;
    return `<div class="bpage ${p.dark ? "black" : ""}">${Array.from({ length: PER }, (_, k) => pocket(p.cards[k], k)).join("")}</div>`;
  };
  host.innerHTML = `<div class="binder" style="--k:hsl(${hue ?? 275} 70% 55%)"><div class="spine" aria-hidden="true">${"<i></i>".repeat(4)}</div><div class="leaves"></div></div>
    <div class="bnav"><button data-b="-1" aria-label="Página anterior">${icon("back")}</button><span aria-live="polite"></span><button data-b="1" aria-label="Página siguiente">${icon("next")}</button></div>`;
  const box = $(".leaves", host);
  const leaf = (i, cls) => `<div class="leaf ${cls}" data-i="${i}"><div class="front">${face(pages[i], i)}<i class="shade"></i></div><div class="rear"></div></div>`;

  function draw() {
    box.innerHTML = (pages[at + 1] ? leaf(at + 1, "under") : "") + leaf(at, "top") + (pages[at - 1] ? leaf(at - 1, "turned") : "");
    const p = pages[at];
    $(".bnav span", host).textContent = p.cover ? "Tapa" : p.divider ? "Mercado Negro" : `Página ${at - (at > normal.length ? 1 : 0)} de ${pages.length - 1 - (black.length ? 1 : 0)}`;
    $('[data-b="-1"]', host).disabled = !at; $('[data-b="1"]', host).disabled = at === pages.length - 1;
    $$(".leaf.top [data-id]", box).forEach((b) => (b.onclick = () => !moved && onOpen(b.dataset.id)));
    $$(".leaf:not(.top) button", box).forEach((b) => (b.tabIndex = -1));
    loadPhotos(box); onPage?.(at);
  }
  // k = 0 hoja plana, 1 hoja pasada del todo
  const pose = (el, k) => { el.style.transform = `rotateY(${-k * 178}deg)`; el.style.setProperty("--s", Math.sin(Math.min(1, k) * Math.PI).toFixed(3)); };
  function glide(el, from, to, done) {
    if (calm()) { pose(el, to); return done(); }
    const ms = 120 + Math.abs(to - from) * 380, t0 = performance.now(); busy = true;
    (function step(t) {
      const q = Math.min(1, Math.max(0, (t - t0) / ms)); pose(el, from + (to - from) * (1 - (1 - q) ** 3));
      q < 1 ? requestAnimationFrame(step) : (busy = false, done());
    })(t0);
  }
  function turn(d, from = null) {
    if (busy || !pages[at + d]) return;
    sound.page();
    d > 0 ? glide($(".leaf.top", box), from ?? 0, 1, () => { at++; draw(); }) : glide($(".leaf.turned", box), from ?? 1, 0, () => { at--; draw(); });
  }
  $$("[data-b]", host).forEach((b) => (b.onclick = () => turn(+b.dataset.b)));

  let t0 = null, moved = false;
  box.addEventListener("pointerdown", () => (moved = false));
  box.addEventListener("touchstart", (e) => { moved = false; t0 = busy || e.touches.length > 1 ? null : { x: e.touches[0].clientX, y: e.touches[0].clientY, at: e.timeStamp, d: 0 }; }, { passive: true });
  box.addEventListener("touchmove", (e) => {
    if (!t0) return;
    const dx = e.touches[0].clientX - t0.x, dy = e.touches[0].clientY - t0.y;
    if (!t0.d) {
      if (Math.hypot(dx, dy) < 9) return;
      if (Math.abs(dy) > Math.abs(dx)) return (t0 = null);
      const d = dx < 0 ? 1 : -1; moved = true; if (!pages[at + d]) return (t0 = null);
      t0.d = d; t0.el = $(d > 0 ? ".leaf.top" : ".leaf.turned", box);
    }
    if (e.cancelable) e.preventDefault();
    const q = Math.min(1, Math.max(0, (t0.d > 0 ? -dx : dx) / (box.offsetWidth * 0.95)));
    t0.k = t0.d > 0 ? q : 1 - q; pose(t0.el, t0.k);
  }, { passive: false });
  const end = (e) => {
    if (!t0?.d) return (t0 = null);
    const { d, el, k, at: when } = t0, q = d > 0 ? k : 1 - k, fast = q / Math.max(1, e.timeStamp - when) > 0.0011; t0 = null;
    if (q > 0.38 || (fast && q > 0.06)) return turn(d, k);
    glide(el, k, d > 0 ? 0 : 1, () => {});
  };
  box.addEventListener("touchend", end); box.addEventListener("touchcancel", end);
  draw();
  return { go(i) { at = Math.max(0, Math.min(pages.length - 1, i)); draw(); }, market: black.length ? normal.length + 1 : null };
}
