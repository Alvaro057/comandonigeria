// Busca fotos repetidas comparando su contenido: las encuentra aunque estén recortadas, ampliadas o con otra luz.
import { photo } from "./api.js";
import { $, $$, esc, sheet, loadPhotos, toast, ask, run } from "./ui.js";

const S = 72, breathe = () => new Promise((r) => setTimeout(r));
async function read(path) {   // → grises en pequeño, con su proporción
  const u = await photo(path); if (!u) return null;
  const i = new Image(); i.src = u; await i.decode();
  const k = S / Math.sqrt(i.naturalWidth * i.naturalHeight), w = Math.max(12, Math.round(i.naturalWidth * k)), h = Math.max(12, Math.round(i.naturalHeight * k));
  // Reducir a pasos evita que la imagen salga con ruido
  let c = document.createElement("canvas"), g; c.width = w * 4; c.height = h * 4; g = c.getContext("2d"); g.imageSmoothingQuality = "high"; g.drawImage(i, 0, 0, w * 4, h * 4);
  const d2 = document.createElement("canvas"); d2.width = w; d2.height = h; g = d2.getContext("2d", { willReadFrequently: true }); g.imageSmoothingQuality = "high"; g.drawImage(c, 0, 0, w * 2, h * 2, 0, 0, w / 2, h / 2); g.drawImage(c, 0, 0, w, h);
  const d = g.getImageData(0, 0, w, h).data, v = new Uint8Array(w * h); for (let q = 0; q < v.length; q++) v[q] = d[q * 4] * 0.3 + d[q * 4 + 1] * 0.59 + d[q * 4 + 2] * 0.11;
  return { w, h, v };
}
// Lo ya leído se guarda en el dispositivo: la segunda vez no hay que volver a abrir las fotos
const db = () => new Promise((ok) => { try { const r = indexedDB.open("repes", 1); r.onupgradeneeded = () => r.result.createObjectStore("g"); r.onsuccess = () => ok(r.result); r.onerror = () => ok(null); r.onblocked = () => ok(null); } catch { ok(null); } });
const old = (d, k) => new Promise((ok) => { if (!d) return ok(null); try { const r = d.transaction("g").objectStore("g").get(k); r.onsuccess = () => ok(r.result || null); r.onerror = () => ok(null); } catch { ok(null); } });
const keep = (d, k, v) => { try { d?.transaction("g", "readwrite").objectStore("g").put(v, k); } catch {} };
// fresh: si se da, solo se miran las parejas en las que al menos una es nueva. stop: para dejarlo a medias
export async function compare(items, tell = () => {}, fresh = null, stop = {}) {
  const L = [], d = await db(); let n = 0;
  for (let i = 0; i < items.length; i += 6) {
    if (stop.on) throw new Error("STOP");
    (await Promise.all(items.slice(i, i + 6).map(async (o) => { let m = await old(d, o.path); if (!m) { m = await read(o.path).catch(() => null); if (m) keep(d, o.path, m); } return { o, m }; }))).forEach((q) => q.m && L.push(q));
    tell(0.45 * Math.min(1, (n += 6) / items.length)); await breathe();
  }
  const list = L.map((q) => q.m), flags = fresh && L.map((q) => (fresh.has(q.o.id) ? 1 : 0)), say = (p) => tell(0.45 + 0.55 * p);
  const pairs = await new Promise((ok, no) => {
    const here = async () => { const { match } = await import("./repes.js"), it = match(list, flags); let t = Date.now(); for (;;) { const r = it.next(); if (r.done) return ok(r.value); if (Date.now() - t > 30) { if (stop.on) return no(new Error("STOP")); say(r.value); await breathe(); t = Date.now(); } } };
    const of = Math.max(1, Math.min(3, (navigator.hardwareConcurrency || 2) - 1)), W = [], got = new Map(), prog = Array(of).fill(0); let left = of, broke = false;
    const quit = () => W.forEach((w) => w.terminate()), fail = () => { if (broke) return; broke = true; quit(); here().catch(no); }; stop.kill = () => { broke = true; quit(); no(new Error("STOP")); };
    try { for (let k = 0; k < of; k++) W.push(new Worker(new URL("./repes.js", import.meta.url), { type: "module" })); } catch { return fail(); }
    W.forEach((w, k) => { w.onerror = fail; w.onmessage = (e) => { if (broke) return; if (!e.data.pairs) { prog[k] = e.data.p; return say(prog.reduce((a, b) => a + b, 0) / of); } prog[k] = 1; e.data.pairs.forEach(([a, b, v]) => { const q = `${a}|${b}`; if (!(got.get(q)?.[2] > v)) got.set(q, [a, b, v]); }); if (!--left) { quit(); ok([...got.values()].sort((a, b) => b[2] - a[2])); } }; w.postMessage({ list, fresh: flags, part: k, of }); });
  });
  return { pairs: pairs.map(([i, j, v]) => ({ a: L[i].o, b: L[j].o, v })), read: L.length };
}

const KEY = "norepetidas", SEEN = "repe-vistas", PAIRS = "repe-pares", get = (k) => { try { return JSON.parse(localStorage.getItem(k)) || []; } catch { return []; } }, put = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch {} };
const tag = (id) => id.slice(0, 13), idOf = (a, b) => [a, b].sort().join("|");
// Cuántas no se han mirado todavía en este dispositivo
export const unseen = (ids) => { const s = new Set(get(SEEN)); return ids.filter((id) => !s.has(tag(id))); };
const many = (n, a, b) => `${n} ${n === 1 ? a : b}`;

// items: [{ id, path, name, where, state: "published" | "draft" | "withdrawn" | "idea", col }]. drop(lista) las quita; open(item) la abre
export async function repeats(items, { open, drop, cols, col }) {
  const fresh = unseen(items.map((o) => o.id)), first = fresh.length === items.length;
  const stop = {}, s = sheet(`<h2>Fotos repetidas</h2><div data-r></div>`, { cls: "reps", onclose: () => { stop.on = true; stop.kill?.(); } }), box = $("[data-r]", s);
  box.innerHTML = `<p class="hint">Compara el contenido de las fotos, aunque estén recortadas o con otra luz. No quita nada sin preguntarte.</p>
    ${!first && fresh.length ? `<button class="btn big" data-new>Mirar ${many(fresh.length, "foto nueva", "fotos nuevas")}</button>` : ""}<button class="btn big ${!first && fresh.length ? "line" : ""}" data-every>Mirar las ${items.length}</button>
    <div class="row repcol"><label>Solo una colección<select>${cols.map((k) => `<option value="${k.id}" ${k.id === col ? "selected" : ""}>${esc(k.name)}</option>`).join("")}</select></label><button class="btn line" data-one>Mirar</button></div>
    ${saved(items).length ? `<button class="link center" data-old>Ver las que quedaron pendientes</button>` : ""}`;
  $("[data-new]", box)?.addEventListener("click", () => go(items, new Set(fresh))); $("[data-every]", box).onclick = () => go(items, null); $("[data-old]", box)?.addEventListener("click", () => show(saved(items), items.length));
  $("[data-one]", box).onclick = () => { const l = items.filter((o) => o.col === $("select", box).value); l.length > 1 ? go(l, null, true) : toast("Esa colección no tiene fotos que comparar", true); };

  async function go(list, only, part) {
    const t0 = Date.now(); box.innerHTML = `<p class="hint" role="status">Comparando ${only ? many(only.size, "foto nueva", "fotos nuevas") + ` con ${list.length}` : `${list.length} fotos`}</p><div class="bar"><i style="width:0"></i></div><p class="hint" data-left>Puedes cerrar esta ventana para dejarlo.</p>`;
    let res; try { res = await compare(list, (p) => { const i = $(".bar i", box); if (!i) return; i.style.width = `${p * 100}%`; const sec = (Date.now() - t0) / 1000, left = Math.round((sec / p) * (1 - p)); $("[data-left]", box).textContent = sec > 3 && p > 0.05 ? (left > 90 ? `Quedan unos ${Math.round(left / 60)} minutos` : `Quedan unos ${Math.max(1, left)} segundos`) : "Un momento" ; }, only, stop); } catch (e) { if (e.message === "STOP" || stop.on) return; s.close(); return toast("No se han podido comparar. Prueba otra vez.", true); }
    if (!s.isConnected) return; const old = only ? saved(items) : [], fresh = res.pairs.map((p) => ({ ...p })), keys = new Set(fresh.map((p) => idOf(p.a.id, p.b.id))), all = [...fresh, ...old.filter((p) => !keys.has(idOf(p.a.id, p.b.id)))];
    if (!part) { put(SEEN, items.map((o) => tag(o.id))); put(PAIRS, all.slice(0, 600).map((p) => [p.a.id, p.b.id, +p.v.toFixed(2)])); }
    show(all, res.read);
  }

  function show(pairs, read) {
    const no = new Set(get(KEY)); let live = pairs.filter((p) => !no.has(idOf(p.a.id, p.b.id)) && p.a.state !== "gone" && p.b.state !== "gone");
    // Las que son la misma, juntas en un solo grupo aunque haya tres o cuatro
    const up = new Map(), root = (x) => { while (up.get(x) !== x) x = up.get(x); return x; }; live.forEach((p) => [p.a, p.b].forEach((o) => up.has(o) || up.set(o, o))); live.filter((p) => p.v >= 0.7).forEach((p) => up.set(root(p.a), root(p.b)));
    const sets = new Map(); live.filter((p) => p.v >= 0.7).forEach((p) => { const k = root(p.a); if (!sets.has(k)) sets.set(k, { sure: true, l: new Set() }); sets.get(k).l.add(p.a).add(p.b); });
    const groups = [...[...sets.values()].map((g) => ({ ...g, l: [...g.l] })), ...live.filter((p) => p.v < 0.7 && root(p.a) !== root(p.b)).map((p) => ({ sure: false, l: [p.a, p.b] }))].filter((g) => g.l.filter((o) => o.state !== "withdrawn").length > 1);
    const worth = (o) => ({ published: 8, draft: 4, withdrawn: 0, idea: 2 }[o.state] + (o.name && !/^(Sin nombre|Propuesta)/.test(o.name) ? 1 : 0)); groups.forEach((g) => { g.l.sort((a, b) => worth(b) - worth(a)); g.keep ??= g.l[0]; });
    const sure = groups.filter((g) => g.sure), out = (g) => g.l.filter((o) => o !== g.keep && o.state !== "withdrawn");
    const paint = () => {
      box.innerHTML = `<p class="hint" role="status">${groups.length ? `${sure.length ? `${many(sure.length, "foto está", "fotos están")} repetidas casi seguro. ` : ""}${groups.length - sure.length ? `${many(groups.length - sure.length, "pareja se parece", "parejas se parecen")} mucho: míralas. ` : ""}Toca la que quieras conservar.`.replace("1 foto está repetidas", "1 foto está repetida") : `Ninguna repetida entre ${read} fotos.`}</p>
        ${sure.length > 1 ? `<button class="btn big" data-bulk>Quitar las repetidas seguras (${sure.reduce((n, g) => n + out(g).length, 0)})</button>` : ""}
        ${groups.map((g, i) => `<article class="rep ${g.sure ? "sure" : ""}"><p>${g.sure ? `La misma foto, ${g.l.length} veces` : "Se parecen"}</p><div class="n${Math.min(3, g.l.length)}">${g.l.map((o, k) => `<div class="${o === g.keep ? "keep" : ""}"><button data-keep="${i}/${k}" aria-pressed="${o === g.keep}"><img alt="" data-photo="${esc(o.path)}"><i>${o === g.keep ? "Se queda" : o.state === "withdrawn" ? "Ya retirada" : "Sobra"}</i></button><b>${esc(o.name)}</b><span>${esc(o.where)}</span><button class="link" data-o="${i}/${k}">Abrir</button></div>`).join("")}</div>
          <div class="row"><button class="btn line" data-no="${i}">No son la misma</button><button class="btn" data-out="${i}">Quitar ${out(g).length === 1 ? "la otra" : `las otras ${out(g).length}`}</button></div></article>`).join("")}`;
      loadPhotos(box); const at = (v) => { const [i, k] = v.split("/"); return [groups[i], groups[i].l[k]]; };
      $$("[data-keep]", box).forEach((b) => (b.onclick = () => { const [g, o] = at(b.dataset.keep), y = $(".panel", s).scrollTop; g.keep = o; paint(); $(".panel", s).scrollTop = y; }));
      $$("[data-o]", box).forEach((b) => (b.onclick = () => open(at(b.dataset.o)[1])));
      const gone = (l) => { const y = $(".panel", s).scrollTop; l.forEach((g) => groups.splice(groups.indexOf(g), 1)); l.forEach((g) => sure.includes(g) && sure.splice(sure.indexOf(g), 1)); paint(); $(".panel", s).scrollTop = y; };
      $$("[data-no]", box).forEach((b) => (b.onclick = () => { const g = groups[+b.dataset.no], l = get(KEY); g.l.forEach((a, i) => g.l.slice(i + 1).forEach((c) => l.push(idOf(a.id, c.id)))); put(KEY, l.slice(-1200)); gone([g]); }));
      const clear = async (b, l) => { const rest = l.flatMap(out), n = (st) => rest.filter((o) => o.state === st).length, what = [n("idea") && many(n("idea"), "propuesta se descarta", "propuestas se descartan"), n("draft") && many(n("draft"), "borrador se borra", "borradores se borran"), n("published") && many(n("published"), "carta publicada se retira", "cartas publicadas se retiran")].filter(Boolean);
        if (!(await ask(rest.length === 1 ? "¿Quitar la que sobra?" : `¿Quitar las ${rest.length} que sobran?`, `${new Intl.ListFormat("es").format(what)}.${n("published") ? " Las retiradas dejan de salir y de verse en los álbumes; puedes volver a publicarlas." : ""}${n("draft") ? " Los borradores no se pueden recuperar." : ""}`, "Quitar", true))) return;
        run(b, async () => { await drop(rest); rest.forEach((o) => (o.state = "gone")); gone(l); toast(rest.length === 1 ? "Repetida quitada" : `${rest.length} repetidas quitadas`); }); };
      $$("[data-out]", box).forEach((b) => (b.onclick = () => clear(b, [groups[+b.dataset.out]]))); $("[data-bulk]", box)?.addEventListener("click", (e) => clear(e.currentTarget, [...sure]));
    };
    paint();
  }
}
// Las parejas de la última vez que siguen sin resolver
function saved(items) { const by = new Map(items.map((o) => [o.id, o])), no = new Set(get(KEY)); return get(PAIRS).map(([a, b, v]) => ({ a: by.get(a), b: by.get(b), v })).filter((p) => p.a && p.b && p.a.state !== "withdrawn" && p.b.state !== "withdrawn" && !no.has(idOf(p.a.id, p.b.id))); }
