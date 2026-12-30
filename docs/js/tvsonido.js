// Torreverso: la música por capas (calma, batalla y jefe). Se compone en banda-sonora/tv.py
import { sound, music } from "./ui.js";
const FIN = { prehistoria: ["tpre", 28.192308], mitologia: ["tmit", 29.3] }, lee = (k) => { try { const v = parseInt(localStorage.getItem(`tv-${k}`)); return v >= 0 && v <= 100 ? v : 60; } catch { return 60; } }, fuerza = (k) => (lee(k) / 100) ** 1.7;
const trae = (n) => fetch(`audio/z/${n}.mp3?1`).then((r) => { if (!r.ok) throw new Error(r.status); return r.arrayBuffer(); }).then((b) => music.context().decodeAudioData(b));
export function banda(k) {
  const [p, fin] = FIN[k], ac = music.context(), S = [], va = [0, 0, 0]; let off = false, G = null, out = null, quieta = false, filt = null; sound.trim(fuerza("fx") * 1.6);
  (async () => { try { out = ac.createGain(); out.gain.value = 0; filt = ac.createBiquadFilter(); filt.type = "lowpass"; filt.frequency.value = 18000; filt.connect(out).connect(ac.destination); const L = await Promise.all([1, 2, 3].map((n) => trae(p + n))); if (off) return; const t = ac.currentTime + 0.1; G = L.map((b) => { const s = ac.createBufferSource(), g = ac.createGain(); s.buffer = b; s.loop = true; s.loopStart = 0.5; s.loopEnd = fin; g.gain.value = 0; s.connect(g).connect(filt); s.start(t, 0.5); S.push(s); return g; }); } catch (e) { console.error(e); } })();
  const llano = (c) => filt?.frequency.setTargetAtTime(c, ac.currentTime, 0.2);
  return {
    despierta() { if (ac.state !== "running") ac.resume(); },
    // calor de 0 a 1: cuántos enemigos hay
    tick(dt, { calor, jefe, fin: f }) { if (!G) return; const q = f ? [0.5, 0, 0] : jefe ? [0.2, 0.5, 1] : [1 - calor * 0.4, calor > 0 ? 0.35 + calor * 0.65 : 0, 0], t = ac.currentTime; q.forEach((w, i) => { va[i] += (w - va[i]) * Math.min(1, dt * (w > va[i] ? 1.6 : 0.7)); G[i].gain.setTargetAtTime(va[i], t, 0.08); }); out.gain.setTargetAtTime(sound.on && music.on ? fuerza("mus") * 1.5 : 0, t, 0.15); },
    pausa(v) { quieta = v; llano(v ? 600 : 18000); },
    vol(c, v) { if (v === undefined) return lee(c); try { localStorage.setItem(`tv-${c}`, v); } catch {} if (c === "fx") { sound.trim(fuerza("fx") * 1.6); sound.bell(660, 0, 0.3, 0.08); } else if (out) out.gain.setTargetAtTime(sound.on && music.on ? fuerza("mus") * 1.5 : 0, ac.currentTime, 0.1); },
    stop() { off = true; sound.trim(1); const t = ac.currentTime; out?.gain.setTargetAtTime(0, t, 0.2); for (const s of S) try { s.stop(t + 1.2); } catch {} },
  };
}
