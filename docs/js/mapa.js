// Mapa de una canción: dónde sube, dónde afloja y dónde cae el drop. Se saca escuchando el audio una sola vez
const HOP = 0.1, done = new WeakMap();
const mean = (a, i, j) => { i = Math.max(0, i); j = Math.min(a.length, j); let s = 0; for (let k = i; k < j; k++) s += a[k]; return j > i ? s / (j - i) : 0; };
const pct = (a, p) => { const s = Float32Array.from(a).sort(); return s[Math.min(s.length - 1, Math.floor(s.length * p))] || 0; };
export function songMap(buf) {
  if (done.has(buf)) return done.get(buf);
  const d = buf.getChannelData(0), sr = buf.sampleRate, step = Math.max(1, Math.round(sr / 11025)), R = sr / step, n = Math.floor(HOP * R), N = Math.floor(d.length / step / n), low = new Float32Array(N), all = new Float32Array(N), k = 1 - Math.exp((-2 * Math.PI * 150) / R); let y = 0, z = 0;
  for (let i = 0; i < N; i++) { let a = 0, b = 0; for (let j = 0, p = i * n * step; j < n; j++, p += step) { const x = d[p]; y += k * (x - y); z += k * (y - z); a += x * x; b += z * z; } all[i] = Math.sqrt(a / n); low[i] = Math.sqrt(b / n); }
  const A = pct(all, 0.95) || 1, B = pct(low, 0.95) || 1, e = new Float32Array(N); for (let i = 0; i < N; i++) e[i] = Math.min(1.2, 0.45 * (all[i] / A) + 0.55 * (low[i] / B));
  // Cuánto cambia la fuerza entre los segundos de antes y los de después
  const jump = new Float32Array(N); for (let i = 20; i < N - 25; i++) jump[i] = mean(e, i, i + 30) - mean(e, i - 28, i - 1);
  const peaks = (sign, min, apart) => { const c = []; for (let i = 20; i < N - 25; i++) { const v = jump[i] * sign; if (v < min) continue; let ok = true; for (let q = i - 12; q <= i + 12 && ok; q++) if (jump[q] * sign > v || (jump[q] * sign === v && q < i)) ok = false; if (ok) c.push([v, i]); } c.sort((a, b) => b[0] - a[0]); const out = []; for (const x of c) if (out.every((o) => Math.abs(o[1] - x[1]) > apart * 10)) out.push(x); return out; };
  // El instante justo: la subida más brusca de graves cerca del pico
  const exact = (i) => { let b = i, m = -1; for (let q = Math.max(1, i - 7); q <= Math.min(N - 1, i + 7); q++) { const v = low[q] / B - low[q - 1] / B + 0.5 * (all[q] / A - all[q - 1] / A); if (v > m) { m = v; b = q; } } return b * HOP; };
  const ups = peaks(1, 0.13, 9), downs = peaks(-1, 0.16, 9), strong = ups.filter(([v, i]) => v >= 0.24 && mean(e, i, i + 40) > 0.6 && i > 60).slice(0, 4); if (!strong.length) { const x = ups.find(([v, i]) => v >= 0.16 && i > 60 && mean(e, i, i + 40) > 0.55); if (x) strong.push(x); }
  const list = [...ups.map((x) => ({ t: exact(x[1]), k: strong.includes(x) ? "drop" : "up" })), ...downs.map((x) => ({ t: x[1] * HOP, k: "down" }))].sort((a, b) => a.t - b.t).filter((x, i, l) => x.k === "drop" || !l.some((o) => o !== x && o.k === "drop" && Math.abs(o.t - x.t) < 2.5));
  const soft = new Float32Array(N); for (let i = 0; i < N; i++) soft[i] = Math.min(1, mean(e, i - 8, i + 8));
  const raw = new Float32Array(N); for (let i = 0; i < N; i++) raw[i] = Math.min(1, 0.5 * (all[i] / A) + 0.5 * (low[i] / B)); // Movimiento: cuánto cambia el sonido de un instante a otro, en ventanas de tres segundos
  const flux = new Float32Array(N), busy = new Float32Array(N); for (let i = 1; i < N; i++) flux[i] = Math.abs(raw[i] - raw[i - 1]); for (let i = 0; i < N; i++) busy[i] = mean(flux, i - 15, i + 15);
  const map = { list, busy, hop: HOP, wave: (t) => { const x = t / HOP, i = Math.floor(x); return i < 0 || i + 1 >= N ? 0 : raw[i] + (raw[i + 1] - raw[i]) * (x - i); }, at: (t) => soft[Math.max(0, Math.min(N - 1, Math.round(t / HOP)))] || 0 }; done.set(buf, map); return map;
}

// Momentos movidos: donde el ritmo cambia mucho y hay más notas, más lo que sigue a cada drop y a cada subida. El resto va recto
export function wildSpots(map, notes, secs, beat) {
  const n = Math.floor(secs * 10), v = new Float32Array(n), cnt = new Float32Array(n + 1); for (const x of notes) if (x.t * 10 < n) cnt[Math.floor(x.t * 10)]++;
  let mb = 0; for (let i = 0; i < n; i++) mb += (map.busy?.[i] || 0) / n; const md = notes.length / Math.max(1, n); for (let i = 0; i < n; i++) v[i] = 0.55 * ((map.busy?.[i] || 0) / (mb || 1)) + 0.45 * (mean(cnt, i - 15, i + 15) / (md || 1));
  const cut = Math.max(1.12, pct(v, 0.74)), on = new Uint8Array(n); for (let i = 0; i < n; i++) on[i] = v[i] > cut ? 1 : 0;
  for (const m of map.list) if (m.k !== "down") { const end = Math.min(n, Math.round((m.t + beat * (m.k === "drop" ? 24 : 12)) * 10)); for (let i = Math.round(m.t * 10); i < end; i++) on[i] = 1; }
  // Se juntan los que casi se tocan y se quitan los que no dan tiempo ni a verse
  let z = []; for (let i = 0; i < n; i++) if (on[i]) { const l = z.at(-1); if (l && i - l[1] <= 20) l[1] = i; else z.push([i, i]); } z = z.filter(([a, b]) => b - a >= 25).map(([a, b]) => [a / 10, b / 10]);
  if (!z.length) for (let t = beat * 32; t + beat * 12 < secs; t += beat * 48) z.push([t, t + beat * 12]);   // canción muy plana
  return z;
}
