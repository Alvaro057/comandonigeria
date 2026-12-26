// Busca fotos repetidas comparando su contenido: las encuentra aunque estén recortadas, ampliadas o con otra luz.
import { photo } from "./api.js";
import { $, $$, esc, sheet, loadPhotos, toast } from "./ui.js";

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
export async function compare(items, tell = () => {}) {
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
    for (let j = i + 1; j < L.length; j++) { const a = L[i], b = L[j], v = Math.max(a.t8 ? seek(a, b) : -1, b.t8 ? seek(b, a) : -1); if (v > 0.5) out.push({ a: a.o, b: b.o, v }); }
    if (i % 6 === 0) { tell(0.7 + (0.3 * i) / L.length); await breathe(); }
  }
  return { pairs: out.sort((a, b) => b.v - a.v), read: L.length };
}

const KEY = "norepetidas";
export async function repeats(items, open) {
  let no = []; try { no = JSON.parse(localStorage.getItem(KEY)) || []; } catch {}
  const s = sheet(`<h2>Fotos repetidas</h2><div data-r><p class="hint" role="status">Comparando ${items.length} fotos</p><div class="bar"><i style="width:0"></i></div></div>`), box = $("[data-r]", s);
  let r; try { r = await compare(items, (p) => { const i = $(".bar i", box); if (i) i.style.width = `${p * 100}%`; }); } catch (e) { s.close(); return toast("No se han podido comparar. Prueba otra vez.", true); }
  if (!s.isConnected) return;
  const id = (p) => [p.a.id, p.b.id].sort().join("|"); let list = r.pairs.filter((p) => !no.includes(id(p)));
  const paint = () => {
    const one = (o, k) => `<button data-o="${k}"><img alt="" data-photo="${esc(o.path)}"><b>${esc(o.name)}</b><span>${esc(o.where)}</span></button>`, sure = list.filter((p) => p.v >= 0.7).length;
    box.innerHTML = `<p class="hint" role="status">${list.length ? `${sure ? `${sure} ${sure === 1 ? "pareja es" : "parejas son"} casi seguro la misma foto. ` : ""}${list.length - sure ? `${list.length - sure} se ${list.length - sure === 1 ? "parece" : "parecen"} mucho: mira si son la misma o de la misma tanda.` : ""} Toca una foto para abrirla.` : `Ninguna repetida entre ${r.read} fotos.`}</p>
      ${list.map((p, i) => `<article class="rep ${p.v >= 0.7 ? "sure" : ""}"><p>${p.v >= 0.7 ? "Casi seguro, la misma" : "Se parecen"}</p><div>${one(p.a, `${i}a`)}${one(p.b, `${i}b`)}</div><button class="link center" data-no="${i}">No son la misma</button></article>`).join("")}`;
    loadPhotos(box);
    $$("[data-o]", box).forEach((b) => (b.onclick = () => { const p = list[parseInt(b.dataset.o)]; open(p[b.dataset.o.slice(-1)]); }));
    $$("[data-no]", box).forEach((b) => (b.onclick = () => { const p = list[+b.dataset.no]; no.push(id(p)); try { localStorage.setItem(KEY, JSON.stringify(no.slice(-400))); } catch {} list = list.filter((x) => x !== p); paint(); }));
  };
  paint();
}
