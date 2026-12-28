// Compara las fotos en segundo plano, para que la pantalla no se quede pillada. Recibe cada foto en gris y pequeña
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
const LOW = 0.75;
// De 8×8 a 4×4 y lo que se pierde: con eso se descartan casi todas las ventanas sin mirar los 64 puntos, y sin saltarse ninguna buena
function pack(v) { const o = new Float32Array(17); let e = 0; for (let j = 0, q = 0; j < 4; j++) for (let i = 0; i < 4; i++, q++) { const k = j * 16 + i * 2; o[q] = (v[k] + v[k + 1] + v[k + 8] + v[k + 9]) / 2; e += o[q] * o[q]; } o[16] = Math.sqrt(Math.max(0, 1 - e)); return o; }
// Ajuste fino alrededor del mejor sitio
function refine(a, b, at) {
  const M = Math.min(b.m.w, b.m.h);
  let { x, y, s } = at, step = s / 7, ds = 1.090, top = -1;
  for (let r = 0; r < 5; r++) { let nx = x, ny = y, ns = s; for (const k of [1 / ds, 1, ds]) for (const i of [-1, 0, 1]) for (const j of [-1, 0, 1]) { const z = Math.min(M, s * k), v = grab(b.m, x + i * step, y + j * step, z, 16), c = v ? dot(a.t16, v) : -1; if (c > top) { top = c; nx = x + i * step; ny = y + j * step; ns = z; } } x = nx; y = ny; s = ns; if (r === 1 && top < 0.72) return 0; step *= 0.6; ds = 1 + (ds - 1) * 0.65; }
  if (top < 0.85) return 0;
  // Último ajuste al detalle, moviendo muy poco
  let hit = -1; for (const k of [0.97, 1, 1.030]) for (const i of [-0.5, 0, 0.5]) for (const j of [-0.5, 0, 0.5]) { const z = Math.min(M, s * k); hit = Math.max(hit, dot(a.f, fine(b.m, x + (s - z) / 2 + i, y + (s - z) / 2 + j, z))); }
  return hit;
}
export function* match(list, fresh, part = 0, of = 1) {   // list: [{ w, h, v }]; fresh: 1 si es nueva (o null para todas); part/of: el trozo que le toca
  const L = list.map((m) => { const [x, y, s] = core(m), t8 = grab(m, x, y, s, 8); return { m, t8, p: t8 && pack(t8), t16: t8 && grab(m, x, y, s, 16), f: t8 && fine(m, x, y, s) }; }), n = L.length, got = new Map();
  for (let j = part; j < n; j += of) {
    const b = L[j], M = Math.min(b.m.w, b.m.h), who = [], best = [], at = []; for (let i = 0; i < n; i++) if (i !== j && L[i].t8 && L[i].t16 && (!fresh || fresh[i] || fresh[j])) { who.push(L[i]); best.push(LOW); at.push(null); }
    if (who.length) for (let z = M; z > M * 0.38; z /= 1.15) for (let y = 0; y <= b.m.h - z + 0.01; y += Math.max(1, z / 7)) for (let x = 0; x <= b.m.w - z + 0.01; x += Math.max(1, z / 7)) {
      const v = grab(b.m, x, y, z, 8); if (!v) continue; const q = pack(v), rq = q[16];
      for (let k = 0; k < who.length; k++) { const p = who[k].p; let d = p[16] * rq; for (let i = 0; i < 16; i++) d += p[i] * q[i]; if (d < best[k]) continue; const t = who[k].t8; d = 0; for (let i = 0; i < 64; i++) d += t[i] * v[i]; if (d > best[k]) { best[k] = d; at[k] = { x, y, s: z }; } }
    }
    for (let k = 0; k < who.length; k++) if (at[k]) { const h = refine(who[k], b, at[k]); if (h > 0.5) { const i = L.indexOf(who[k]), key = i < j ? i * n + j : j * n + i; got.set(key, Math.max(got.get(key) || 0, h)); } }
    yield (j + 1) / n;
  }
  return [...got].map(([k, v]) => [Math.floor(k / n), k % n, v]).sort((a, b) => b[2] - a[2]);
}
if (typeof document === "undefined") self.onmessage = (e) => { const it = match(e.data.list, e.data.fresh, e.data.part, e.data.of); let last = 0; for (;;) { const r = it.next(); if (r.done) return postMessage({ pairs: r.value }); if (Date.now() - last > 120) { last = Date.now(); postMessage({ p: r.value }); } } };
