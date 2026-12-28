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
  const d = g.getImageData(0, 0, w, h).data, v = new Float32Array(w * h); for (let q = 0; q < v.length; q++) v[q] = d[q * 4] * 0.3 + d[q * 4 + 1] * 0.59 + d[q * 4 + 2] * 0.11;
  return { w, h, v };
}
const px = (m, x, y) => { const a = Math.max(0, Math.min(m.w - 1.001, x)), b = Math.max(0, Math.min(m.h - 1.001, y)), i = a | 0, j = b | 0, u = a - i, t = b - j, q = j * m.w + i; return (m.v[q] * (1 - u) + m.v[q + 1] * u) * (1 - t) + (m.v[q + m.w] * (1 - u) + m.v[q + m.w + 1] * u) * t; };
function grab(m, x, y, side, n) {   // cuadrado normalizado (media 0, norma 1); null si es liso
  const o = new Float32Array(n * n), st = side / n, T = n < 10 ? [0.17, 0.5, 0.83] : [0.25, 0.75]; let s = 0; for (let j = 0, q = 0; j < n; j++) for (let i = 0; i < n; i++, q++) { let v = 0; for (const b of T) for (const a of T) v += px(m, x + (i + a) * st - 0.5, y + (j + b) * st - 0.5); s += o[q] = v / (T.length * T.length); }
  s /= n * n; let e = 0; for (let q = 0; q < o.length; q++) { o[q] -= s; e += o[q] * o[q]; } if (e / o.length < 60) return null; e = 1 / Math.sqrt(e); for (let q = 0; q < o.length; q++) o[q] *= e; return o;
}
// Solo el detalle fino: cada punto menos la media de su alrededor. Dos cielos o dos fotos oscuras se parecen en bulto, no en esto
function fine(m, x, y, side) {
  const n = 28, o = new Float32Array(n * n), f = new Float32Array(n * n), st = side / n; for (let j = 0, q = 0; j < n; j++) for (let i = 0; i < n; i++, q++) o[q] = px(m, x + (i + 0.5) * st - 0.5, y + (j + 0.5) * st - 0.5);
  let e = 0; for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { let t = 0, c = 0; for (let b = Math.max(0, j - 2); b <= Math.min(n - 1, j + 2); b++) for (let a = Math.max(0, i - 2); a <= Math.min(n - 1, i + 2); a++) { t += o[b * n + a]; c++; } const v = o[j * n + i] - t / c; f[j * n + i] = v; e += v * v; }
  e = 1 / Math.sqrt(e || 1); for (let q = 0; q < f.length; q++) f[q] *= e; return f;
}
const dot = (a, b) => { let s = 0; for (let i = 0; i < a.length; i++) s += a[i] * b[i]; return s; };
const core = (m) => { const side = Math.min(m.w, m.h) * 0.62; return [(m.w - side) / 2, (m.h - side) * 0.42, side]; };
// ¿Está el centro de a en algún sitio de b, a cualquier tamaño razonable?
function seek(a, b) {
  let best = -1, at = null; const M = Math.min(b.m.w, b.m.h);
  for (const w of b.win) { const v = dot(a.t8, w.v); if (v > best) { best = v; at = w; } }
  if (best < 0.75) return 0;
  let { x, y, s } = at, step = s / 7, ds = 1.090, top = -1;
  for (let r = 0; r < 5; r++) { let nx = x, ny = y, ns = s; for (const k of [1 / ds, 1, ds]) for (const i of [-1, 0, 1]) for (const j of [-1, 0, 1]) { const z = Math.min(M, s * k), v = grab(b.m, x + i * step, y + j * step, z, 16), c = v ? dot(a.t16, v) : -1; if (c > top) { top = c; nx = x + i * step; ny = y + j * step; ns = z; } } x = nx; y = ny; s = ns; step *= 0.6; ds = 1 + (ds - 1) * 0.65; }
  if (top < 0.85) return 0;
  // Último ajuste al detalle, moviendo muy poco
  let hit = -1; for (const k of [0.97, 1, 1.030]) for (const i of [-0.5, 0, 0.5]) for (const j of [-0.5, 0, 0.5]) { const z = Math.min(M, s * k); hit = Math.max(hit, dot(a.f, fine(b.m, x + (s - z) / 2 + i, y + (s - z) / 2 + j, z))); }
  return hit;
}
// fresh: si se da, solo se miran las parejas en las que al menos una es nueva
export async function compare(items, tell = () => {}, fresh = null) {
  const L = []; let n = 0;
  for (let i = 0; i < items.length; i += 8) {
    (await Promise.all(items.slice(i, i + 8).map((o) => read(o.path).then((m) => ({ o, m })).catch(() => null)))).forEach((q) => q?.m && L.push(q)); tell(0.7 * Math.min(1, (n += 8) / items.length)); await breathe();
  }
  for (const q of L) {
    const [x, y, s] = core(q.m), M = Math.min(q.m.w, q.m.h); q.t8 = grab(q.m, x, y, s, 8); q.t16 = grab(q.m, x, y, s, 16); q.f = fine(q.m, x, y, s); q.win = [];
    for (let z = M; z > M * 0.3; z /= 1.130) for (let b = 0; b <= q.m.h - z + 0.01; b += Math.max(1, z / 7)) for (let a = 0; a <= q.m.w - z + 0.01; a += Math.max(1, z / 7)) { const v = grab(q.m, a, b, z, 8); if (v) q.win.push({ x: a, y: b, s: z, v }); }
  }
  const out = [];
  for (let i = 0; i < L.length; i++) {
    for (let j = i + 1; j < L.length; j++) { const a = L[i], b = L[j]; if (fresh && !fresh.has(a.o.id) && !fresh.has(b.o.id)) continue; const v = Math.max(a.t8 ? seek(a, b) : -1, b.t8 ? seek(b, a) : -1); if (v > 0.5) out.push({ a: a.o, b: b.o, v }); }
    if (i % 6 === 0) { tell(0.7 + (0.3 * i) / L.length); await breathe(); }
  }
  return { pairs: out.sort((a, b) => b.v - a.v), read: L.length };
}

const KEY = "norepetidas", SEEN = "repe-vistas", PAIRS = "repe-pares", get = (k) => { try { return JSON.parse(localStorage.getItem(k)) || []; } catch { return []; } }, put = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch {} };
const tag = (id) => id.slice(0, 13), idOf = (a, b) => [a, b].sort().join("|");
// Cuántas no se han mirado todavía en este dispositivo
export const unseen = (ids) => { const s = new Set(get(SEEN)); return ids.filter((id) => !s.has(tag(id))); };
const many = (n, a, b) => `${n} ${n === 1 ? a : b}`;

// items: [{ id, path, name, where, state: "published" | "draft" | "withdrawn" | "idea", col }]. drop(lista) las quita; open(item) la abre
export async function repeats(items, { open, drop, cols, col }) {
  const fresh = unseen(items.map((o) => o.id)), first = fresh.length === items.length;
  const s = sheet(`<h2>Fotos repetidas</h2><div data-r></div>`, { cls: "reps" }), box = $("[data-r]", s);
  box.innerHTML = `<p class="hint">Compara el contenido de las fotos, aunque estén recortadas o con otra luz. No quita nada sin preguntarte.</p>
    ${!first && fresh.length ? `<button class="btn big" data-new>Mirar ${many(fresh.length, "foto nueva", "fotos nuevas")}</button>` : ""}<button class="btn big ${!first && fresh.length ? "line" : ""}" data-every>Mirar las ${items.length}</button>
    <div class="row repcol"><label>Solo una colección<select>${cols.map((k) => `<option value="${k.id}" ${k.id === col ? "selected" : ""}>${esc(k.name)}</option>`).join("")}</select></label><button class="btn line" data-one>Mirar</button></div>
    ${saved(items).length ? `<button class="link center" data-old>Ver las que quedaron pendientes</button>` : ""}`;
  $("[data-new]", box)?.addEventListener("click", () => go(items, new Set(fresh))); $("[data-every]", box).onclick = () => go(items, null); $("[data-old]", box)?.addEventListener("click", () => show(saved(items), items.length));
  $("[data-one]", box).onclick = () => { const l = items.filter((o) => o.col === $("select", box).value); l.length > 1 ? go(l, null, true) : toast("Esa colección no tiene fotos que comparar", true); };

  async function go(list, only, part) {
    const t0 = Date.now(); box.innerHTML = `<p class="hint" role="status">Comparando ${only ? many(only.size, "foto nueva", "fotos nuevas") + ` con ${list.length}` : `${list.length} fotos`}</p><div class="bar"><i style="width:0"></i></div><p class="hint" data-left></p>`;
    let res; try { res = await compare(list, (p) => { const i = $(".bar i", box); if (!i) return; i.style.width = `${p * 100}%`; const sec = (Date.now() - t0) / 1000, left = Math.round((sec / p) * (1 - p)); $("[data-left]", box).textContent = sec > 3 && p > 0.05 ? (left > 90 ? `Quedan unos ${Math.round(left / 60)} minutos` : `Quedan unos ${Math.max(1, left)} segundos`) : ""; }, only); } catch { s.close(); return toast("No se han podido comparar. Prueba otra vez.", true); }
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
