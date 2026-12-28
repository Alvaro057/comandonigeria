// Elegir rarezas de una tanda: arriba lo que queda de cada una, se escoge una y se tocan las fotos.
import { $, $$, esc, loadPhotos, sheet, toast } from "./ui.js";
const SHARE = { 2: 0.27, 3: 0.14, 4: 0.06, 5: 0.02, 6: 0.007, 7: 0.003 }, WHEEL = { 4: 0.5, 5: 0.35, 6: 0.15 };
// Cuántas de cada para n fotos nuevas, contando las que la colección ya tiene. Si por número no toca legendaria, no sale
export function plan(n, have = {}, wheel = false) {
  const total = n + Object.values(have).reduce((a, b) => a + b, 0), out = {};
  if (wheel) { let left = n; for (const t of [6, 5]) { out[t] = Math.min(left, Math.max(0, Math.round(WHEEL[t] * total) - (have[t] || 0))); left -= out[t]; } out[4] = left; return out; }
  for (const t of [7, 6, 5, 4, 3, 2]) out[t] = Math.max(0, Math.round(SHARE[t] * total) - (have[t] || 0));
  let over = Object.values(out).reduce((a, b) => a + b, 0) - n; for (const t of [2, 3, 4, 5, 6, 7]) while (over > 0 && out[t] > 0) { out[t]--; over--; }
  out[1] = Math.max(0, n - Object.values(out).reduce((a, b) => a + b, 0)); return out;
}
export const merge = (a, b) => { for (const t in b) a[t] = (a[t] || 0) + b[t]; return a; };
// Las que faltan por elegir, al azar y según lo que queda
export function fillRest(items, want) { const left = { ...want }; items.forEach((i) => i.tier && (left[i.tier] = (left[i.tier] || 0) - 1)); const bag = Object.entries(left).flatMap(([t, n]) => Array(Math.max(0, n)).fill(+t)); for (let i = bag.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [bag[i], bag[j]] = [bag[j], bag[i]]; } items.forEach((i) => { if (!i.tier) i.tier = bag.pop() || 1; }); }
// items: [{ art: lienzo o ruta, name, tier }]. Devuelve true si se ha terminado; false si se cierra a medias
export const pickTiers = (items, want, rarities, note = "", part = false) => new Promise((done) => {
  const R = rarities.filter((r) => r.tier < 8).sort((a, b) => b.tier - a.tier), used = (t) => items.filter((i) => i.tier === t).length, rest = (t) => (want[t] || 0) - used(t); let brush = (R.find((r) => rest(r.tier) > 0) || R.at(-1)).tier, ok = false;
  const s = sheet(`<h2>Elegir rarezas</h2><p class="hint">Escoge una rareza y toca sus fotos. Empieza por las mejores.${note ? ` ${note}` : ""}</p><div class="brush"><div class="brow" role="group" aria-label="Te quedan"></div><p class="bleft" aria-live="polite"></p></div><div class="tpick">${items.map((it, i) => `${it.col && it.col !== items[i - 1]?.col ? `<h3>${esc(it.col)}</h3>` : ""}<button data-i="${i}">${typeof it.art === "string" ? `<img alt="" data-photo="${esc(it.art)}">` : ""}<b></b></button>`).join("")}</div><div class="row stick bdone"><button class="btn line" data-rnd>El resto al azar</button><button class="btn" data-ok>Listo</button></div>`, { cls: "rtiers", onclose: () => done(ok) });
  $$(".tpick button", s).forEach((b, i) => { const a = items[i].art; if (typeof a !== "string") { const c = document.createElement("canvas"), k = Math.max(180 / a.width, 240 / a.height); c.width = 180; c.height = 240; c.getContext("2d").drawImage(a, (180 - a.width * k) / 2, (240 - a.height * k) * 0.4, a.width * k, a.height * k); b.prepend(c); } });
  const paint = () => {
    $(".brow", s).innerHTML = R.filter((r) => want[r.tier] || used(r.tier) || r.tier === brush || r.tier <= 5).map((r) => { const n = rest(r.tier); return `<button data-t="${r.tier}" class="t${r.tier} ${n < 0 ? "over" : n === 0 ? "full" : ""}" aria-pressed="${r.tier === brush}"><span>${esc(r.name)}</span><b>${n < 0 ? `+${-n}` : n}</b></button>`; }).join("");
    $$("[data-t]", s).forEach((b) => (b.onclick = () => { brush = +b.dataset.t; paint(); }));
    const free = items.filter((i) => !i.tier).length, l = R.filter((r) => rest(r.tier) > 0).map((r) => { const n = rest(r.tier), w = r.name.toLowerCase(); return `${n} ${n === 1 ? w : /ún$/.test(w) ? w.replace(/ún$/, "unes") : `${w}s`}`; }); $(".bleft", s).textContent = free ? `Te quedan por elegir: ${new Intl.ListFormat("es").format(l) || `${free} fotos`}` : "Todas elegidas"; $("[data-ok]", s).disabled = part ? free === items.length : free > 0; if (part) $("[data-ok]", s).textContent = free && free < items.length ? `Guardar ${items.length - free}` : "Listo"; $("[data-rnd]", s).disabled = !free;
    $$(".tpick button", s).forEach((b, i) => { const t = items[i].tier; b.className = t ? `t${t}` : ""; $("b", b).textContent = t ? R.find((r) => r.tier === t).name : ""; b.setAttribute("aria-label", `Foto ${i + 1}: ${t ? R.find((r) => r.tier === t).name : "sin elegir"}`); });
  };
  $$(".tpick button", s).forEach((b, i) => (b.onclick = () => { const it = items[i]; it.tier = it.tier === brush ? null : brush; if (it.tier && rest(brush) === 0) { const nx = R.find((r) => rest(r.tier) > 0); if (nx) brush = nx.tier; } paint(); }));
  $("[data-rnd]", s).onclick = () => { fillRest(items, want); paint(); toast("Repartidas. Cambia las que quieras"); }; $("[data-ok]", s).onclick = () => { ok = true; s.close(); };
  paint(); loadPhotos(s);
});
