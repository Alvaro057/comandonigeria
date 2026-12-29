// Saca las notas de una canción escuchándola: sigue el pulso de principio a fin y coloca las pisadas por compases.
export async function listen(buf, from, secs) {   // trozo en mono a 22050 Hz
  const SR = 22050, off = new OfflineAudioContext(1, Math.ceil(secs * SR), SR), s = off.createBufferSource(); s.buffer = buf; s.connect(off.destination); s.start(0, from, secs); return (await off.startRendering()).getChannelData(0);
}
const HOP = 128, N = 1024, H = N / 2;
// Fuerza de los golpes en graves, medios y agudos, y lo agudo o grave que suena cada uno
function hits(x, SR) {
  const n = Math.max(1, Math.floor((x.length - N) / HOP)), win = Float32Array.from({ length: N }, (_, i) => 0.5 - 0.5 * Math.cos((2 * Math.PI * i) / N)), re = new Float32Array(N), im = new Float32Array(N), cos = Float32Array.from({ length: H }, (_, i) => Math.cos((2 * Math.PI * i) / N)), sin = Float32Array.from({ length: H }, (_, i) => Math.sin((2 * Math.PI * i) / N));
  const rev = new Uint16Array(N); for (let i = 1, j = 0; i < N; i++) { let b = N >> 1; for (; j & b; b >>= 1) j ^= b; j ^= b; rev[i] = j; }
  // Dos ventanas por transformada: una en la parte real y otra en la imaginaria
  const fft = () => { for (let L = 2; L <= N; L <<= 1) { const h = L >> 1, st = N / L; for (let i = 0; i < N; i += L) for (let k = 0; k < h; k++) { const c = cos[k * st], s = sin[k * st], a = i + k, b = a + h, tr = re[b] * c + im[b] * s, ti = im[b] * c - re[b] * s; re[b] = re[a] - tr; im[b] = im[a] - ti; re[a] += tr; im[a] += ti; } } };
  const env = new Float32Array(n), low = new Float32Array(n), cen = new Float32Array(n), rms = new Float32Array(n), mag = [0, 1, 2, 3].map(() => new Float32Array(H)), now = new Float32Array(H), nx = new Float32Array(H);
  const put = (f, m) => { const p = mag[(f + 2) & 3]; let e = 0, l = 0, a = 0, b = 0; for (let k = 1; k < 372; k++) { const q = Math.max(p[k - 1], p[k], p[k + 1] || 0), d = m[k] - q; if (d > 0) { const w = k < 7 ? 2.4 : k < 24 ? 1.2 : k < 140 ? 0.9 : 0.7; e += d * w; if (k < 7) l += d; a += d * Math.log2(k + 1); b += d; } } env[f] = f > 1 ? e : 0; low[f] = f > 1 ? l : 0; cen[f] = b ? a / b : 0; mag[f & 3].set(m); };
  for (let f = 0; f < n; f += 2) {
    const two = f + 1 < n; let s0 = 0, s1 = 0; for (let i = 0; i < N; i++) { const j = rev[i], v = x[f * HOP + i], w = two ? x[(f + 1) * HOP + i] : 0; re[j] = v * win[i]; im[j] = w * win[i]; s0 += v * v; s1 += w * w; } fft(); rms[f] = Math.sqrt(s0 / N); if (two) rms[f + 1] = Math.sqrt(s1 / N);
    for (let k = 0; k < H; k++) { const j = (N - k) & (N - 1), ar = (re[k] + re[j]) / 2, ai = (im[k] - im[j]) / 2, br = (im[k] + im[j]) / 2, bi = (re[j] - re[k]) / 2; now[k] = Math.log1p(1.500 * Math.hypot(ar, ai)); nx[k] = Math.log1p(1.500 * Math.hypot(br, bi)); }
    put(f, now); if (two) put(f + 1, nx);
  }
  // Cada golpe, comparado con lo que suena a su alrededor
  const fr = SR / HOP, r = Math.round(fr * 0.6), out = new Float32Array(n); let sum = 0, top = 0; for (let i = 0; i < Math.min(n, r); i++) sum += env[i];
  for (let i = 0; i < n; i++) { if (i + r < n) sum += env[i + r]; if (i - r - 1 >= 0) sum -= env[i - r - 1]; const m = sum / (Math.min(n - 1, i + r) - Math.max(0, i - r) + 1); out[i] = Math.max(0, env[i] - m); top += env[i]; } top /= n;
  for (let i = 0; i < n; i++) out[i] /= top + 1e-6; return { env: out, low, cen, rms, n, fr };
}
// A qué instante corresponde cada cuadro (el golpe se nota antes de llegar al centro de la ventana)
const LAG = (N / 2 + 72) / 22050;
// El pulso: tempo de partida, afinado con toda la canción, y luego golpe a golpe
function pulse({ env, low, n, fr }) {
  const at = (i) => { const k = Math.floor(i), q = i - k; return k >= 0 && k + 1 < n ? env[k] * (1 - q) + env[k + 1] * q : 0; };
  const sm = new Float32Array(n); for (let i = 2; i < n - 2; i++) sm[i] = (env[i - 2] + 2 * env[i - 1] + 3 * env[i] + 2 * env[i + 1] + env[i + 2]) / 9;
  const ac = (lag) => { let s = 0; const k = Math.floor(lag), q = lag - k; for (let i = 0; i + k + 1 < n; i += 2) s += sm[i] * (sm[i + k] * (1 - q) + sm[i + k + 1] * q); return s / Math.max(1, n - k); };
  const base = ac(0), T = []; for (let b = 70; b <= 180; b += 0.5) { const L = (60 / b) * fr, v = (ac(L) + 0.7 * ac(2 * L) + 0.6 * ac(4 * L) + 0.35 * ac(L / 2)) / base; T.push([v * Math.exp(-(((Math.log2(b / 122)) / 1.050) ** 2)), b]); } T.sort((p, q) => q[0] - p[0]);
  // Afinado: el tempo cuyo compás se mantiene en fase de punta a punta
  const spin = (b) => { let t = 0; for (const [m, w] of [[1, 1], [2, 0.8], [4, 0.6]]) { const om = (2 * Math.PI * b * m) / 60 / fr, c = Math.cos(om), s = Math.sin(om); let x = 1, y = 0, a = 0, d = 0; for (let i = 0; i < n; i++) { a += sm[i] * x; d += sm[i] * y; const z = x * c - y * s; y = x * s + y * c; x = z; if (!(i & 4095)) { const h = Math.hypot(x, y); x /= h; y /= h; } } t += w * Math.hypot(a, d); } return t; };
  // Entre los tempos con más papeletas, el que mejor explica los golpes de toda la canción
  const tops = []; for (const [v, b] of T) { if (tops.length >= 6) break; if (tops.every((o) => Math.abs(o[1] / b - 1) > 0.04)) tops.push([v, b]); }
  for (const o of tops) { let m = 0; for (let b = o[1] - 0.600; b <= o[1] + 0.600; b += 0.1) m = Math.max(m, spin(b)); o[2] = m; } const m2 = Math.max(...tops.map((o) => o[2])); tops.sort((p, q) => q[0] * (0.25 + q[2] / m2) - p[0] * (0.25 + p[2] / m2));
  let bpm = tops[0][1], bv = -1; const c0 = bpm; for (let b = c0 - 1.500; b <= c0 + 1.500; b += 0.05) { const v = spin(b); if (v > bv) { bv = v; bpm = b; } } { const c1 = bpm; for (let b = c1 - 0.05; b <= c1 + 0.05; b += 0.005) { const v = spin(b); if (v > bv) { bv = v; bpm = b; } } }
  // Golpe a golpe, por programación dinámica: cada pulso busca su anterior, sin salirse mucho del tempo
  const per = (60 / bpm) * fr, sc = new Float32Array(n), bk = new Int32Array(n).fill(-1), a0 = Math.round(per * 0.8), a1 = Math.round(per * 1.250);
  for (let i = 0; i < n; i++) { let m = 0, w = -1; for (let L = a0; L <= a1 && i - L >= 0; L++) { const v = sc[i - L] - 60 * Math.log(L / per) ** 2; if (v > m) { m = v; w = i - L; } } sc[i] = sm[i] + m; bk[i] = w; }
  let e = n - 1; for (let i = Math.max(0, n - Math.round(per)); i < n; i++) if (sc[i] > sc[e]) e = i; const raw = []; for (; e >= 0; e = bk[e]) raw.push(e); raw.reverse();
  // Se alisa: cada pulso cae en la recta que mejor pasa por sus vecinos, pesando los golpes claros
  const W = 12, beats = raw.map((_, i) => { const lo = Math.max(0, i - W), hi = Math.min(raw.length - 1, i + W); let s = 0, sx = 0, sy = 0, xx = 0, xy = 0; for (let j = lo; j <= hi; j++) { let p = raw[j], v = sm[p]; for (let d = -4; d <= 4; d++) if (sm[p + d] > v) { v = sm[p + d]; p += d; } const w = 0.05 + Math.min(3, v), u = j - i; s += w; sx += w * u; sy += w * p; xx += w * u * u; xy += w * u * p; } const D = s * xx - sx * sx; return D ? (sy * xx - sx * xy) / D : raw[i]; });
  // Si un metrónomo fijo encaja igual de bien, mejor el metrónomo: no baila en las partes sin batería
  const near = (p) => { let v = 0; for (let d = -4; d <= 4; d++) v = Math.max(v, sm[Math.round(p) + d] || 0); return v; }, fit = (l) => l.reduce((t, p) => t + near(p), 0) / Math.max(1, l.length); let ph = 0, pv = -1; for (let o = 0; o < per; o += 0.5) { let v = 0; for (let p = o; p < n; p += per) v += sm[Math.round(p)] || 0; if (v > pv) { pv = v; ph = o; } } const fixed = []; for (let p = ph; p < n; p += per) fixed.push(p); if (fit(fixed) > fit(beats) * 0.94) beats.splice(0, beats.length, ...fixed);
  while (beats.length > 1 && beats[0] - (beats[1] - beats[0]) > 0) beats.unshift(2 * beats[0] - beats[1]); while (beats.length > 1 && beats.at(-1) + per < n) beats.push(2 * beats.at(-1) - beats.at(-2));
  // ¿Los golpes fuertes caen entre pulsos? Entonces el pulso va a contratiempo: se corre medio
  const pw = (o) => beats.reduce((t, b, i) => { const g = (beats[i + 1] ?? b + per) - b, c = Math.round(b + g * o); let v = 0; for (let d = -3; d <= 3; d++) v = Math.max(v, (low[c + d] || 0) * 0.12 + (env[c + d] || 0)); return t + v; }, 0); if (pw(0.5) > pw(0) * 1.150) for (let i = 0; i < beats.length; i++) beats[i] += ((beats[i + 1] ?? beats[i] + per) - beats[i]) / 2;
  return { bpm: beats.length > 9 ? (60 * fr * (beats.length - 1)) / (beats.at(-1) - beats[0]) : bpm, beats, per };
}
export function chart(x, SR = 22050) {
  const h = hits(x, SR), { env, low, cen, rms, n, fr } = h, { bpm, beats, per } = pulse(h), dur = x.length / SR, sec = (i) => i / fr + LAG;
  const peak = (c, w, a = env) => { let v = 0, p = Math.round(c); for (let i = Math.max(0, Math.round(c - w)); i <= Math.min(n - 1, Math.round(c + w)); i++) if (a[i] > v) { v = a[i]; p = i; } return [v, p]; };
  // ¿Binario o ternario? Se mira en qué huecos del pulso suenan cosas
  let q4 = 0, q3 = 0; beats.forEach((b, i) => { const g = (beats[i + 1] ?? b + per) - b; for (const o of [0.25, 0.75]) q4 += peak(b + g * o, 2)[0]; for (const o of [1 / 3, 2 / 3]) q3 += peak(b + g * o, 2)[0]; }); const DIV = q3 > q4 * 1.300 ? 3 : 4, OFF = DIV === 4 ? 2 : -1;
  // Primer tiempo del compás: donde más pesan los graves
  const bar = [0, 0, 0, 0]; beats.forEach((b, i) => { bar[i & 3] += peak(b, 3, low)[0]; }); const one = bar.indexOf(Math.max(...bar));
  // Todos los huecos de la canción, con lo que suena en cada uno
  const S = [], loud = [...rms].sort((a, b) => a - b)[Math.floor(n * 0.9)] || 1; beats.forEach((b, i) => { const g = (beats[i + 1] ?? b + per) - b; for (let s = 0; s < DIV; s++) { const c = b + (g * s) / DIV; if (c < 2 || c > n - 3) continue; const w = Math.min(5, (g / DIV) * 0.35), [v, p] = peak(c, w), bt = (((i - one) % 4) + 4) % 4; S.push({ c, t: sec(c), v, l: peak(c, w, low)[0], cen: cen[p], k: s, pos: bt * DIV + s, bar: Math.floor((i - one) / 4), r: rms[Math.round(c)] / loud }); } });
  // Lo que se repite de compás en compás pesa más que un golpe suelto: el ritmo sale reconocible
  const P = DIV * 4, rows = new Map(); for (const s of S) { if (!rows.has(s.bar)) rows.set(s.bar, new Float32Array(P)); rows.get(s.bar)[s.pos] = s.v; }
  for (const s of S) { let a = 0, m = 0; for (let d = -4; d <= 4; d++) { const o = rows.get(s.bar + d); if (!o || !d) continue; const w = d % 2 ? 0.6 : 1; a += o[s.pos] * w; m += w; } s.p = m ? a / m : s.v; const beat = s.k === 0, half = s.k === OFF; s.w = beat ? 1.550 : half ? 1.150 : 0.8; if (s.pos === 0) s.w *= 1.100; if (bpm > 138 && s.pos % (DIV * 2) === 0) s.w *= 1.400; /* en las rápidas, a pulso de dos en dos */ s.f = (0.6 * s.v + 0.4 * s.p) * s.w; s.beat = beat; s.half = half; }
  const sort = S.map((s) => s.cen).sort((a, b) => a - b), rank = (c) => { let lo = 0, hi = sort.length; while (lo < hi) { const m = (lo + hi) >> 1; sort[m] < c ? (lo = m + 1) : (hi = m); } return lo / Math.max(1, sort.length); };
  const mid = [...S].map((s) => s.v).sort((a, b) => a - b)[S.length >> 1] || 0.5;
  // El golpe final: el último acento de verdad, antes de que la canción se apague. Ahí acaban las notas, con los cuatro carriles a la vez
  const fin = (() => {
    const bv = S.filter((s) => s.beat).map((s) => s.v).sort((a, b) => a - b), top = bv[Math.floor(bv.length * 0.7)] || 1, L = []; for (let i = n - 2; i > n * 0.6; i--) { if (env[i] < env[i - 1] || env[i] <= env[i + 1]) continue; const t = sec(i); if (t > dur - 0.2 || env[i] < top * 0.45) continue; const near = Math.round(fr * 0.05); if (peak(i, near)[0] > env[i]) continue; let q = 0; for (let k = i; k < Math.min(n, i + fr * 0.12); k++) q = Math.max(q, rms[k]); if (q < loud * 0.22) continue; if (L.length && L[0].t - t > (60 / bpm) * 1.100) break; const c = S.reduce((a, s) => (Math.abs(s.c - i) < Math.abs(a.c - i) ? s : a), S[0]); L.push({ t, v: env[i] * (1 + 0.8 * Math.min(1, low[i] / (Math.max(...bar) / Math.max(1, beats.length / 4) + 1e-6))) * (c.beat ? 1.500 : c.half ? 1.100 : 0.8) }); }
    if (!L.length) return S.filter((s) => s.beat && s.r > 0.2).at(-1)?.t ?? dur - 1; const late = (o) => o.v * 0.45 ** ((L[0].t - o.t) / (60 / bpm));   /* a igualdad de fuerza, el que suena más tarde */ return L.reduce((a, o) => (late(o) > late(a) ? o : a)).t;
  })();
  // Los últimos compases, pegados a lo que suena: si el grupo frena o el pulso se ha ido un poco, las notas también
  for (const s of S) if (s.t > fin - 8 && s.t < fin) { const g = per / DIV, w = Math.min(fr * 0.06, g * 0.4), [v, p] = peak(s.c, w); s.near = v > mid * 0.8 ? sec(p) - s.t : null; }
  { const l = S.filter((s) => s.near != null); for (const s of l) { const o = l.filter((q) => Math.abs(q.t - s.t) < (60 / bpm) * 1.100).map((q) => q.near).sort((a, b) => a - b); s.fix = o[o.length >> 1]; } for (const s of l) s.t += s.fix; }
  const level = (gap, rate, ok, floor, twin) => {
    // Por ventanas de 8 pulsos: las partes con más fuerza llevan más notas y las tranquilas, menos
    const got = [], pool = S.filter((s) => ok(s) && s.t > 0.6 && s.t < fin - Math.max(gap, 0.13) * 0.98 && s.r > 0.02), win = new Map(); for (const s of pool) { const k = Math.floor(s.t / 4); (win.get(k) || win.set(k, []).get(k)).push(s); } const E = [...win.values()].map((l) => l.reduce((a, s) => a + s.r, 0) / l.length), Em = E.reduce((a, b) => a + b, 0) / Math.max(1, E.length); let q = 0;
    for (const l of win.values()) { const cap = Math.round(4 * rate * Math.max(0.55, Math.min(1.250, 0.45 + (0.55 * E[q++]) / Em))), t0 = got.length; for (const s of l.sort((a, b) => b.f - a.f)) { if (got.length - t0 >= cap) break; if (s.v < mid * floor && !(s.beat && s.p > mid * floor)) continue; if (got.every((o) => Math.abs(o.t - s.t) >= gap - 0.004 || Math.abs(o.t - s.t) > 5)) got.push(s); } }
    got.sort((a, b) => a.t - b.t); for (let i = got.length - 1; i > 0; i--) if (got[i].t - got[i - 1].t < 0.06) got.splice(got[i].f > got[i - 1].f ? i - 1 : i, 1);
    // Ningún hueco largo mientras suena música: se rellena, siempre a pulso
    const add = [], lim = Math.max(1.500, (60 / bpm) * 3); for (let i = 0; i <= got.length; i++) { const a = got[i - 1]?.t ?? 0.4, b = got[i]?.t ?? fin; if (b - a < lim) continue; let last = a; for (const s of S) if (s.beat && s.t > last + (60 / bpm) * 1.700 && s.t < b - Math.max(gap, (60 / bpm) * 0.9) && s.r > 0.06) { add.push(s); last = s.t; } } if (add.length) { got.push(...add); got.sort((a, b) => a.t - b.t); }
    // Carriles: cada frase lleva un dibujo (escalera, S, cruce, vaivén o la melodía) y si el ritmo se repite, el dibujo también
    const out = [], pair = [], beatT = 60 / bpm, long = rate < 3 ? 2 : 1, parts = []; for (const s of got) { const f = Math.floor(s.bar / long), l = parts.at(-1), p = l?.l.at(-1); if (l && l.f === f && s.t - p.t < beatT * 2.600) l.l.push(s); else parts.push({ f, l: [s] }); }
    const DRAW = { sube: [0, 1, 2, 3], baja: [3, 2, 1, 0], ese: [0, 1, 2, 3, 2, 1], ese2: [3, 2, 1, 0, 1, 2], cruce: [0, 2, 1, 3], cruce2: [3, 1, 2, 0], abre: [1, 2, 0, 3], cierra: [0, 3, 1, 2], vaiven: [0, 2, 0, 2, 1, 3, 1, 3] };
    // Por turnos, para que salga de todo; las muy rápidas, siempre cambiando de mano
    const ORDER = ["escalera", "melodia", "ese", "cruce", "escalera", "abre", "ese", "vaiven", "melodia", "escalera", "cierra", "ese"], FAST = ["cruce", "escalera", "vaiven", "ese", "cierra", "escalera", "cruce2", "abre"], memo = new Map(); let turn = 0, quickTurn = 0, last = -1, lt = -9, flip = 0;
    for (const { l } of parts) {
      const gaps = l.slice(1).map((s, i) => s.t - l[i].t).sort((a, b) => a - b), med = gaps[gaps.length >> 1] || 9, key = l.map((s) => `${s.bar % long}.${s.pos}`).join(), old = memo.get(key), mine = [];
      if (old && old.n < 2) { old.n++; mine.push(...old.l); if (mine[0] === last && l[0].t - lt < 0.25) for (let i = 0; i < mine.length; i++) mine[i] = 3 - mine[i]; }
      else {
        // Trozos de 4 a 8 notas: uno por dibujo
        for (let i = 0; i < l.length; ) {
          let n = l.length - i <= 9 ? l.length - i : 8, kind = med < 0.105 ? FAST[quickTurn++ % FAST.length] : n < 3 ? "melodia" : ORDER[turn++ % ORDER.length]; const cut = l.slice(i, i + n), hi = (q) => q.reduce((a, s) => a + rank(s.cen), 0) / Math.max(1, q.length), up = hi(cut.slice(cut.length >> 1)) - hi(cut.slice(0, cut.length >> 1));
          const goUp = Math.abs(up) > 0.12 ? up > 0 : (flip ^= 1) === 1; if (kind === "escalera") kind = goUp ? "sube" : "baja"; if (kind === "ese" && !goUp) kind = "ese2"; const p = DRAW[kind], prev = i ? mine[i - 1] : last, near = (i ? l[i].t - l[i - 1].t : l[0].t - lt) < 0.3;
          if (!p) for (const [j, s] of cut.entries()) { const w = j ? mine[i + j - 1] : prev; let g = Math.min(3, Math.floor(rank(s.cen) * 4)); if (g === w) { const w2 = (j > 1 ? mine[i + j - 2] : -1); const quick = (j ? s.t - cut[j - 1].t : 1) < 0.24; if (quick || w2 === w) g = g === 0 ? 1 : g === 3 ? 2 : (turn + j) % 2 ? g + 1 : g - 1; } mine.push(g); }
          else { let from = 0; if (near && p[0] === prev) from = p.length === 6 ? 1 : kind === "sube" || kind === "baja" ? 1 : 2; for (let j = 0; j < n; j++) mine.push(p[(j + from) % p.length]); }
          i += n;
        }
        memo.set(key, { l: [...mine], n: 0 });
      }
      l.forEach((s, i) => { let g = mine[i]; const d = s.t - lt; if (g === last && d < 0.15) g = ((last >> 1) ^ 1) * 2 + (g & 1); mine[i] = g; last = g; lt = s.t; out.push([Math.round(s.t * 1000), g]); });
      // A dos pies: solo en los acentos que abren compás o cierran un dibujo, para no romper las escaleras
      if (twin) l.forEach((s, i) => { const o = (l[i + 1]?.t ?? 1e9) - s.t, p = i ? s.t - l[i - 1].t : 1, edge = i === 0 || i === l.length - 1 || i % 8 === 0 || i % 8 === 7; if (s.beat && (s.pos === 0 || s.pos === DIV * 2 || edge) && edge && Math.min(o, p) > (twin > 0.08 ? 0.11 : 0.16)) pair.push([s.f, Math.round(s.t * 1000), (mine[i] + 2) % 4]); });
    }
    if (twin) pair.sort((a, b) => b[0] - a[0]).slice(0, Math.round(out.length * twin)).forEach(([, t, l]) => out.push([t, l]));
    for (let l = 0; l < 4; l++) out.push([Math.round(fin * 1000), l]);
    return out.sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  };
  const slow = bpm < 96; return { bpm: Math.round(bpm * 100) / 100, div: DIV, beats: beats.map(sec), fin, charts: { e: level(0.42, 1.500, (s) => (bpm > 138 ? s.pos % (DIV * 2) === 0 : s.beat || (slow && s.half)), 0.35), n: level(0.24, 2.700, (s) => s.beat || s.half || (DIV === 3 && s.k), 0.55), h: level(0.135, 4.100, () => true, 0.7, 0.05), x: level(0.08, 9.4, () => true, 0.12, 0.09) } };
}

// El estribillo: el trozo que más se repite a lo largo de la canción y suena con más fuerza. Devuelve el segundo en el que empieza
export function chorus(x, len = 15, SR = 22050) {
  const N = 4096, step = SR / 2, n = Math.floor((x.length - N) / step), secs = x.length / SR; if (secs < len + 8) return 0;
  const bins = []; for (let m = 45; m < 93; m++) bins.push([440 * 2 ** ((m - 69) / 12), m % 12]);
  const F = [], E = []; for (let i = 0; i < n; i++) { const a = Math.floor(i * step), c = new Float32Array(12); let e = 0; for (let k = 0; k < N; k++) e += x[a + k] ** 2; E.push(Math.sqrt(e / N));
    for (const [f, p] of bins) { const w = 2 * Math.cos((2 * Math.PI * f) / SR); let s1 = 0, s2 = 0; for (let k = 0; k < N; k += 1) { const s = x[a + k] + w * s1 - s2; s2 = s1; s1 = s; } c[p] += Math.sqrt(Math.max(0, s1 * s1 + s2 * s2 - w * s1 * s2)); }
    const m = c.reduce((q, v) => q + v, 0) / 12, d = Math.hypot(...c.map((v) => v - m)) || 1; F.push(c.map((v) => (v - m) / d)); }
  const L = len * 2, sim = (i, j) => { let s = 0; for (let k = 0; k < 12; k++) s += F[i][k] * F[j][k]; return s; }, max = [...E].sort((p, q) => p - q)[Math.floor(E.length * 0.95)] || 1; let best = -1, at = 0;
  for (let s = 0; s + L < n; s++) { let e = 0; for (let k = 0; k < L; k++) e += Math.min(1, E[s + k] / max); e /= L;
    const reps = []; for (let o = 0; o + L < n; o += 1) { if (Math.abs(o - s) < L) continue; let q = 0; for (let k = 0; k < L; k += 2) q += sim(s + k, o + k); reps.push(q / (L / 2)); } reps.sort((p, q) => q - p);
    const lift = e - (E.slice(Math.max(0, s - 8), s).reduce((q, v) => q + Math.min(1, v / max), 0) / Math.max(1, Math.min(8, s)) || 0), v = (reps[0] || 0) * 0.55 + (reps.find((_, i) => i === 6) || 0) * 0.25 + e * 0.9 + Math.max(0, lift) * 0.5 - (s < 16 ? 0.25 : 0) - (s > n * 0.82 ? 0.2 : 0); if (v > best) { best = v; at = s / 2; } }
  return at;
}
