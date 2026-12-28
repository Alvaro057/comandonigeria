// Saca las notas de una canción escuchándola: golpes de energía, tempo y tres dificultades.
export async function listen(buf, from, secs) {   // trozo en mono a 22050 Hz
  const SR = 22050, off = new OfflineAudioContext(1, Math.ceil(secs * SR), SR), s = off.createBufferSource(); s.buffer = buf; s.connect(off.destination); s.start(0, from, secs); return (await off.startRendering()).getChannelData(0);
}
export function chart(x, SR = 22050) {
  const N = 1024, HOP = 256, H = N / 2, n = Math.max(1, Math.floor((x.length - N) / HOP)), win = Float32Array.from({ length: N }, (_, i) => 0.5 - 0.5 * Math.cos((2 * Math.PI * i) / N)), re = new Float32Array(N), im = new Float32Array(N), cos = Float32Array.from({ length: H }, (_, i) => Math.cos((2 * Math.PI * i) / N)), sin = Float32Array.from({ length: H }, (_, i) => Math.sin((2 * Math.PI * i) / N));
  const fft = () => { for (let i = 1, j = 0; i < N; i++) { let b = N >> 1; for (; j & b; b >>= 1) j ^= b; j ^= b; if (i < j) { let t = re[i]; re[i] = re[j]; re[j] = t; t = im[i]; im[i] = im[j]; im[j] = t; } }
    for (let L = 2; L <= N; L <<= 1) { const h = L >> 1, st = N / L; for (let i = 0; i < N; i += L) for (let k = 0; k < h; k++) { const c = cos[k * st], s = sin[k * st], a = i + k, b = a + h, tr = re[b] * c + im[b] * s, ti = im[b] * c - re[b] * s; re[b] = re[a] - tr; im[b] = im[a] - ti; re[a] += tr; im[a] += ti; } } };
  const env = new Float32Array(n), cen = new Float32Array(n), prev = new Float32Array(H);
  for (let f = 0; f < n; f++) { for (let i = 0; i < N; i++) { re[i] = x[f * HOP + i] * win[i]; im[i] = 0; } fft(); let e = 0, a = 0, b = 0;
    for (let k = 2; k < H; k++) { const m = Math.log1p(60 * Math.hypot(re[k], im[k]) / 40), d = m - prev[k]; prev[k] = m; if (d > 0) { const w = k < 12 ? 2.2 : 1; e += d * w; a += d * Math.log2(k); b += d; } } env[f] = f ? e : 0; cen[f] = b ? a / b : 0; }
  const fr = SR / HOP, r = Math.round(fr * 0.35), avg = new Float32Array(n); let sum = 0; for (let i = 0; i < Math.min(n, r); i++) sum += env[i];
  for (let i = 0; i < n; i++) { if (i + r < n) sum += env[i + r]; if (i - r - 1 >= 0) sum -= env[i - r - 1]; avg[i] = sum / (Math.min(n - 1, i + r) - Math.max(0, i - r) + 1); }
  const on = []; for (let i = 4; i < n - 4; i++) { let top = true; for (let j = -4; j <= 4; j++) if (env[i + j] > env[i]) { top = false; break; } if (top && env[i] > avg[i] * 1.35 + 1.5) on.push({ t: (i * HOP + N / 2) / SR, v: env[i] / (avg[i] + 1), c: cen[i] }); }
  // Tempo: el retardo en el que la energía más se repite
  let bpm = 120, best = -1; for (let b = 76; b <= 168; b += 0.5) { const lag = (60 / b) * fr; let s = 0; for (let i = 0; i + 4 * lag + 1 < n; i += 2) s += env[i] * (env[Math.round(i + lag)] + 0.6 * env[Math.round(i + 2 * lag)] + 0.5 * env[Math.round(i + 4 * lag)]); s *= Math.exp(-(((Math.log2(b / 118)) / 0.9) ** 2)); if (s > best) { best = s; bpm = b; } }
  const beat = 60 / bpm; let phase = 0, pb = -1; for (let p = 0; p < 40; p++) { let s = 0; for (let t = (p / 40) * beat; t < n / fr; t += beat) { const i = Math.round(t * fr - N / 2 / HOP); if (i > 1 && i < n - 1) s += Math.max(env[i - 1], env[i], env[i + 1]); } if (s > pb) { pb = s; phase = (p / 40) * beat; } }
  const dur = x.length / SR, grid = beat / 4;
  for (const o of on) { const q = Math.round((o.t - phase) / grid), t = phase + q * grid; if (Math.abs(t - o.t) < 0.035) o.t = t; o.v *= q % 4 === 0 ? 1.5 : q % 2 === 0 ? 1.2 : 1; }
  const cs = on.map((o) => o.c).sort((a, b) => a - b), rank = (c) => { let lo = 0, hi = cs.length; while (lo < hi) { const m = (lo + hi) >> 1; cs[m] < c ? (lo = m + 1) : (hi = m); } return cs.length ? lo / cs.length : 0.5; };
  const level = (gap, rate, twin) => {
    const got = [], cap = Math.floor(dur * rate), far = (t, g) => got.every((o) => Math.abs(o.t - t) >= g - 0.004);
    for (const o of [...on].sort((a, b) => b.v - a.v)) { if (got.length >= cap) break; if (o.t > 0.4 && o.t < dur - 0.6 && far(o.t, gap)) got.push(o); }
    for (let t = phase + beat * 2; t < dur - 1; t += beat) if (far(t, Math.max(gap, beat * 1.6))) got.push({ t, v: 0.5, c: cs[cs.length >> 1] || 5 });   // ningún hueco largo
    got.sort((a, b) => a.t - b.t); const out = []; let last = -1, same = 0, k = 7;
    got.forEach((o, i) => { let l = Math.min(3, Math.floor(rank(o.c) * 4)); k = (k * 73 + 41) % 997; if (l === last && ++same > 1) { l = (l + 1 + (k % 3)) % 4; same = 0; } else if (l !== last) same = 0; last = l; const ms = Math.round(o.t * 1000); out.push([ms, l]); if (twin && o.v > 3.2 && i % 4 === 0) out.push([ms, (l + 2) % 4]); });
    return out;
  };
  return { bpm: Math.round(bpm * 10) / 10, charts: { e: level(0.46, 1.5), n: level(0.25, 2.6), h: level(0.14, 4.4, true), x: level(0.1, 6.4, true) } };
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
