// Los efectos se generan al vuelo. La banda sonora y el estribillo son dos archivos (audio/).
// Cada voz va a una mezcla común con compresor (nada satura) y, en parte, a una sala con eco.
let ac, bus, room, hiss, vivos = 0;
const R = Math.random, semi = (f, n) => f * 2 ** (n / 12);
const SCALE = [0, 0, 3, 5, 7, 10, 12, 15];   // pentatónica de Sol menor: la misma tonalidad que la canción

function boot() {
  ac = new (window.AudioContext || window.webkitAudioContext)();
  try { navigator.audioSession.type = "ambient"; } catch {}   // en iPhone no corta la música que esté sonando
  const comp = ac.createDynamicsCompressor(), wet = ac.createConvolver(), back = ac.createGain();
  comp.threshold.value = -18; comp.ratio.value = 6; comp.attack.value = 0.004; comp.release.value = 0.24;
  bus = ac.createGain(); bus.gain.value = 0.9; bus.connect(comp).connect(ac.destination);
  const sr = ac.sampleRate, n = sr * 2.4, ir = ac.createBuffer(2, n, sr);
  for (let c = 0; c < 2; c++) { const d = ir.getChannelData(c); let y = 0; for (let i = 0; i < n; i++) { const t = i / n; y += (R() * 2 - 1 - y) * (0.75 - t * 0.6); d[i] = y * (1 - t) ** 3.2; } }
  wet.buffer = ir; back.gain.value = 0.8;
  room = ac.createGain(); room.connect(wet).connect(back).connect(bus);
  hiss = ac.createBuffer(1, sr * 2, sr); const h = hiss.getChannelData(0); for (let i = 0; i < h.length; i++) h[i] = R() * 2 - 1;
}
// Salida de una voz: seco a la mezcla y una parte a la sala
function out(node, send = 0.15, pan = 0) {
  let last = node;
  if (pan && ac.createStereoPanner) { last = ac.createStereoPanner(); last.pan.value = pan; node.connect(last); }
  last.connect(bus);
  if (send) { const g = ac.createGain(); g.gain.value = send; last.connect(g).connect(room); }
}
const env = (t, vol, attack, dur) => { const g = ac.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(Math.max(vol, 0.0002), t + attack); g.gain.exponentialRampToValueAtTime(0.0001, t + dur); return g; };
const filter = (type, f, q = 0.7) => { const x = ac.createBiquadFilter(); x.type = type; x.frequency.value = f; x.Q.value = q; return x; };
const osc = (type, f, t, dur) => { const o = ac.createOscillator(); o.type = type; o.frequency.setValueAtTime(f, t); o.start(t); o.stop(t + dur + 0.05); return o; };

export const sound = {
  get on() { try { return localStorage.getItem("mute") !== "1"; } catch { return true; } },
  set on(v) { try { localStorage.setItem("mute", v ? "0" : "1"); } catch {} },
  ctx() { if (!this.on) return null; if (!ac) boot(); if (ac.state !== "running") ac.resume(); return ac; },

  // Volumen de los efectos, para los juegos que lo regulan (1 = normal). dip: bajan un momento para que se oiga otra cosa
  trim(v) { if (!this.ctx()) return; const g = bus.gain, t = ac.currentTime; g.cancelScheduledValues(t); g.setTargetAtTime(0.9 * v, t, 0.03); },
  dip(v, secs) { if (!this.ctx()) return; const g = bus.gain, t = ac.currentTime; g.cancelScheduledValues(t); g.setTargetAtTime(0.9 * v * 0.35, t, 0.05); g.setTargetAtTime(0.9 * v, t + secs, 0.25); },

  // ── Piezas ──
  noise(dur = 0.3, freq = 3000, vol = 0.2, { to = freq, at = 0, q = 0.7, send = 0.1, pan = 0, type = "bandpass", attack = 0.004 } = {}) {
    if (!this.ctx()) return;
    const t = ac.currentTime + at, s = ac.createBufferSource(), f = filter(type, freq, q), g = env(t, vol, Math.min(attack, dur * 0.8), dur);
    s.buffer = hiss; s.loop = true; f.frequency.setValueAtTime(freq, t); f.frequency.exponentialRampToValueAtTime(to, t + dur);
    s.connect(f).connect(g); out(g, send, pan); s.start(t, R() * 1.5); s.stop(t + dur + 0.05);
  },
  // Un trozo de un audio ya cargado
  // Con mucho jaleo, lo flojo no suena: así el móvil no se ahoga
  play(buf, from, dur, { vol = 1, rate = 1, pan = 0, send = 0.1, cut = 0, at = 0 } = {}) {
    if (!this.ctx() || (vivos > 14 && vol < 0.7) || vivos > 26) return; vivos++; const t = ac.currentTime + at, s = ac.createBufferSource(), g = ac.createGain(); s.buffer = buf; s.playbackRate.value = rate; g.gain.value = vol; let n = s; if (cut) { n = filter("lowpass", cut); s.connect(n); } n.connect(g); out(g, vivos > 10 ? 0 : send, pan); s.onended = () => { vivos--; g.disconnect(); }; s.start(t, from, dur);
  },
  tone(freq, at = 0, dur = 0.5, vol = 0.1, type = "triangle") {
    if (!this.ctx()) return;
    const t = ac.currentTime + at, g = env(t, vol, 0.012, dur), f = filter("lowpass", Math.min(9000, freq * 5));
    osc(type, freq, t, dur).connect(f).connect(g); out(g, 0.16);
  },
  sweep(from, to, dur, vol = 0.15, type = "sine", at = 0) {
    if (!this.ctx()) return;
    const t = ac.currentTime + at, o = osc(type, from, t, dur), g = env(t, vol, dur * (to > from ? 0.8 : 0.04), dur), f = filter("lowpass", 5000);
    o.frequency.exponentialRampToValueAtTime(to, t + dur); o.connect(f).connect(g); out(g, 0.12);
  },
  // Campana (FM): el brillo del ataque se apaga antes que la nota
  bell(freq, at = 0, dur = 1.2, vol = 0.1, { ratio = 3.5, bright = 1.4, send = 0.4, pan = 0 } = {}) {
    if (!this.ctx()) return;
    const t = ac.currentTime + at, o = osc("sine", freq, t, dur), m = osc("sine", freq * ratio, t, dur), d = ac.createGain(), g = env(t, vol, 0.004, dur);
    d.gain.setValueAtTime(freq * bright, t); d.gain.exponentialRampToValueAtTime(1, t + dur * 0.4);
    m.connect(d).connect(o.frequency); o.connect(g); out(g, send, pan);
  },
  // Acorde ancho y cálido que se abre
  pad(notes, at = 0, dur = 1.5, vol = 0.1, cut = 2400) {
    if (!this.ctx()) return;
    const t = ac.currentTime + at, f = filter("lowpass", 300, 0.9), g = env(t, vol, 0.03, dur);
    f.frequency.setValueAtTime(cut, t); f.frequency.exponentialRampToValueAtTime(320, t + dur);
    for (const n of notes) for (const d of [-6, 7]) { const o = osc("sawtooth", n, t, dur), v = ac.createGain(); o.detune.value = d; v.gain.value = 0.9 / notes.length; o.connect(v).connect(f); }
    f.connect(g); out(g, 0.4);
  },

  // ── Papel y cartas ──
  whoosh(pan = 0) { this.noise(0.26, 500, 0.4, { to: 2600, attack: 0.12, q: 0.9, pan }); },
  slide(pan = 0) { this.noise(0.13, 2200, 0.34, { to: 5200, attack: 0.05, pan }); this.noise(0.03, 3800, 0.24, { at: 0.1, pan }); },
  page() { this.noise(0.32, 700, 0.4, { to: 3400, attack: 0.16, pan: -0.3 }); this.noise(0.05, 2600, 0.3, { at: 0.27, pan: -0.5 }); },
  snap() { this.noise(0.025, 4200, 0.5, { type: "highpass", send: 0.2 }); this.noise(0.07, 900, 0.5, { at: 0.006 }); this.sweep(190, 80, 0.09, 0.3); },
  thud() { this.sweep(130, 48, 0.2, 0.4); this.noise(0.12, 500, 0.3, { to: 160, type: "lowpass" }); },
  // Rasgado continuo: suena según la velocidad del dedo
  tear() {
    if (!this.ctx()) return { move() {}, stop() {} };
    const s = ac.createBufferSource(), hp = filter("highpass", 900), f = filter("bandpass", 1800, 0.8), g = ac.createGain();
    s.buffer = hiss; s.loop = true; g.gain.value = 0; s.connect(hp).connect(f).connect(g); out(g, 0.12); s.start();
    return {
      move: (p, speed) => {
        const t = ac.currentTime, v = Math.min(1, speed);
        g.gain.cancelScheduledValues(t); g.gain.setTargetAtTime(0.12 + v * 0.7, t, 0.012); g.gain.setTargetAtTime(0, t + 0.06, 0.035);
        f.frequency.setTargetAtTime(1500 + p * 2600 + v * 900, t, 0.03);
        for (let i = 0; i < 1 + v * 3; i++) this.noise(0.008 + R() * 0.014, 2500 + R() * 4500, 0.2 + R() * 0.45, { at: R() * 0.04, q: 2, pan: p * 1.2 - 0.6 });
      },
      stop: () => { g.gain.cancelScheduledValues(ac.currentTime); g.gain.setTargetAtTime(0, ac.currentTime, 0.02); s.stop(ac.currentTime + 0.3); },
    };
  },
  rip(p = 0) { this.noise(0.34, 1500 + p * 1500, 0.95, { to: 5600, attack: 0.04, send: 0.25 }); for (let i = 0; i < 22; i++) this.noise(0.012, 2500 + R() * 5000, 0.7 * R(), { at: R() * 0.32, q: 2, pan: i / 11 - 1 }); },

  // ── Tensión y golpe ──
  drone() {
    if (!this.ctx()) return { rise() {}, stop() {} };
    const t = ac.currentTime, g = ac.createGain(), f = filter("lowpass", 150, 3), o = [[49, "sawtooth"], [49.5, "sawtooth"], [98, "triangle"]].map(([n, type]) => { const x = ac.createOscillator(); x.type = type; x.frequency.value = n; x.connect(f); x.start(); return [x, n]; });
    g.gain.setValueAtTime(0.0001, t); g.gain.setTargetAtTime(0.07, t, 0.25); f.connect(g); out(g, 0.3);
    return {
      rise: (k) => { const n = ac.currentTime; o.forEach(([x, b]) => x.frequency.setTargetAtTime(semi(b, SCALE[k]), n, 0.07)); f.frequency.setTargetAtTime(170 * 1.55 ** k, n, 0.08); g.gain.setTargetAtTime(0.07 + k * 0.012, n, 0.08); },
      stop: (s = 0.03) => { const n = ac.currentTime; g.gain.cancelScheduledValues(n); g.gain.setTargetAtTime(0, n, s); o.forEach(([x]) => x.stop(n + s * 8 + 0.1)); },
    };
  },
  step(k) { [0, 7, 12].forEach((n, i) => this.bell(semi(196, SCALE[k] + n), i * 0.03, 0.7, 0.06 + k * 0.008)); this.sweep(90, 48, 0.2, 0.3); },
  suck(dur = 0.3) { this.noise(dur, 300, 0.32, { to: 6500, attack: dur * 0.94, send: 0 }); this.sweep(110, 700, dur, 0.1, "triangle"); },
  boom(k = 1) {
    this.sweep(165, 30, 0.75 + k * 0.35, 0.55 + k * 0.15); this.noise(0.03, 3000, 0.4, { type: "highpass", send: 0.4 });
    this.noise(0.7 + k * 0.5, 2600, 0.36, { to: 90, type: "lowpass", send: 0.5 });
  },
  beat() { this.sweep(82, 40, 0.18, 0.6); this.sweep(68, 34, 0.2, 0.42, "sine", 0.16); },

  // ── Revelar ── En Si bemol; las altas resuelven la cadencia de lead(): Mi bemol, Fa, Si bemol
  lead(dur = 0.85) {
    this.pad([155.6, 196, 233.1, 311.1], 0, dur * 0.62, 0.24, 1700); this.pad([174.6, 220, 261.6, 349.2], dur * 0.5, dur * 0.6, 0.32, 2600);
    this.noise(dur, 400, 0.3, { to: 7000, attack: dur * 0.95 });
  },
  reveal(tier) {
    const A = 466.2, arp = (ns, gap, dur, vol, x) => ns.forEach((n, i) => this.bell(semi(A, n), i * gap, dur, vol, { pan: (i % 2 ? 1 : -1) * Math.min(0.5, i * 0.1), ...x }));
    if (tier === 1) return arp([0, 7], 0.05, 0.8, 0.15, { bright: 0.8 });
    if (tier === 2) return arp([0, 4, 7], 0.065, 1, 0.16);
    if (tier === 3) return arp([0, 4, 7, 12], 0.065, 1.2, 0.16);
    if (tier === 4) { this.pad([233.1, 293.7, 349.2, 440], 0, 1.7, 0.16, 2600); return arp([0, 4, 7, 11, 16], 0.07, 1.5, 0.15); }
    this.pad([116.5, 233.1, 293.7, 349.2, 466.2], 0, 2.8, 0.24, 4200); this.sweep(59, 57, 1.6, 0.35);
    arp([0, 4, 7, 12, 16, 19, 24], 0.075, 2.2, 0.1);
    if (tier >= 6) { this.pad([155.6, 311.1, 392, 466.2], 0.95, 1.3, 0.15, 3000); this.pad([116.5, 233.1, 349.2, 587.3], 1.75, 2.8, 0.2, 4200); this.bell(116.5, 0, 3, 0.2, { ratio: 1.41, bright: 2 }); }
    if (tier === 7) for (let i = 0; i < 18; i++) this.bell(semi(932.3, [0, 4, 7, 11, 14][i % 5] + 12 * ((i / 5) | 0) * 0.5), 0.6 + i * 0.07, 1, 0.035, { pan: R() * 1.6 - 0.8 });
  },
  // Un toque propio para cada efecto especial
  effect(name) {
    const spark = (n, hi, vol = 0.04) => { for (let i = 0; i < n; i++) this.bell(semi(hi, [0, 4, 7, 11, 14, 19][i % 6]), 0.18 + i * 0.06, 0.8, vol, { pan: R() * 1.4 - 0.7, bright: 0.7 }); };
    if (name === "fuego") { this.noise(1.3, 700, 0.5, { to: 260, attack: 0.25, at: 0.05 }); for (let i = 0; i < 16; i++) this.noise(0.015, 1500 + R() * 3500, 0.7 * R(), { at: 0.1 + R() * 1.1, q: 3, pan: R() * 1.4 - 0.7 }); }
    else if (name === "hielo") { for (let i = 0; i < 7; i++) this.bell(1500 + R() * 2600, 0.1 + i * 0.055, 0.7, 0.045, { ratio: 2.76, bright: 1.8, pan: R() * 1.6 - 0.8 }); this.noise(0.7, 7000, 0.06, { type: "highpass", at: 0.1 }); }
    else if (name === "rayo") for (const t of [0.08, 0.16, 0.34]) { this.noise(0.09, 5200, 0.34, { at: t, to: 1100, send: 0.35 }); this.sweep(1700, 90, 0.1, 0.09, "sawtooth", t); }
    else if (name === "glitch") for (let i = 0; i < 8; i++) this.tone([110, 1760, 220, 880, 1320, 165, 2640, 440][i], 0.1 + i * 0.045, 0.035, 0.07, "square");
    else if (name === "negro") { this.pad([116.5, 138.6, 174.6, 233.1], 0, 2.4, 0.26, 900); this.sweep(420, 46, 1.1, 0.3, "sawtooth"); this.noise(1.4, 5200, 0.12, { to: 300, attack: 0.9, send: 0.5 }); spark(7, 554.4, 0.05); }
    else if (name === "oro") { [0, 5, 12, 17].forEach((n, i) => this.bell(semi(1318, n), 0.18 + i * 0.075, 1, 0.055, { ratio: 1.5 })); }
    else if (name === "galaxia" || name === "cosmos") { this.pad([233.1, 349.2, 523.3], 0.1, 2, 0.08, 1300); spark(7, 932.3, 0.03); }
    else if (name) spark(7, 932.3);
  },
};

// ── Banda sonora ──
// Cada bucle trae medio segundo de más por cada lado, así el relleno que añade el mp3 no se oye al repetir
// Cada zona de la app tiene su tema (se componen en banda-sonora/)
const NOCHE = ["noche", 72.952834], VOL = 0.34, files = new Map();
const ZONES = { menu: [NOCHE], tienda: [["mercado", 59.275510]], juego: [["partida", 62.435488]], calma: [NOCHE], duelo: [["duelo", 41.642857]] };
let turn = 0, where = "menu";
// En fiestas, el menú estrena tema y se turna con el de siempre. "cumple" es para los días del grupo
const FEST = { navidad: 69.071429, valentin: 49.730771, carnaval: 60.5, semanasanta: 58.681814, sanjuan: 65.584739, hispanidad: 64.5, halloween: 55.884626, primavera: 58.1, verano: 60.5, cumple: 61.452381 }; let fest = null;
const tracks = () => (where === "menu" && fest ? [[fest, FEST[fest]], NOCHE] : ZONES[where] || ZONES.menu);
const load = (name) => {
  if (!files.has(name)) files.set(name, fetch(`audio/${name}.mp3`).then((r) => { if (!r.ok) throw new Error(r.status); return r.arrayBuffer(); }).then((b) => ac.decodeAudioData(b)).catch((e) => { files.delete(name); console.error(e); }));
  const p = files.get(name); if (name !== "hit") { files.delete(name); files.set(name, p); const old = [...files.keys()].filter((k) => k !== "hit"); if (old.length > 2) files.delete(old[0]); }   // en memoria, solo los dos últimos
  return p;
};
let live = false, track, fader, level = 1, hit, hitGain;
export const music = {
  get on() { try { return localStorage.getItem("nomusic") !== "1"; } catch { return true; } },
  set on(v) { try { localStorage.setItem("nomusic", v ? "0" : "1"); } catch {} v ? this.play() : this.stop(); },
  // La de los menús se puede quitar aparte: entonces solo suena mientras hay un juego abierto
  get menus() { try { return localStorage.getItem("nomenus") !== "1"; } catch { return true; } },
  set menus(v) { try { localStorage.setItem("nomenus", v ? "0" : "1"); } catch {} live = true; this.sync(); },
  quiet() { return !this.menus && !document.querySelector("#overlay > .play"); },
  sync() { if (this.quiet()) { if (track) this.stop(); } else if (live && !track) this.play(); },
  // Volumen de 0 a 1. En 0,7 suena como siempre; la curva imita al oído
  get volume() { try { const v = parseFloat(localStorage.getItem("musicvol")); return v >= 0 && v <= 1 ? v : 0.7; } catch { return 0.7; } },
  set volume(v) { try { localStorage.setItem("musicvol", v); } catch {} this.fade(level, 0.05); if (hit) hitGain.gain.setTargetAtTime(this.gain(0.95), ac.currentTime, 0.05); },
  gain(base) { return Math.min(1, base * (this.volume / 0.7) ** 2); },
  context() { if (!ac) boot(); if (ac.state !== "running" && !document.hidden) ac.resume(); return ac; },
  async play() {
    live = true; if (!this.on || track || this.hold || this.quiet()) return;
    this.context(); const mine = (track = {}), L = tracks(), [name, end] = L[turn++ % L.length], buf = await load(name);
    if (track !== mine) return; mine.name = name; if (this.hold || this.quiet()) return (track = null);
    if (!buf) return (track = null);
    const s = ac.createBufferSource(), g = (fader = ac.createGain()); s.buffer = buf; s.loop = true; s.loopStart = 0.5; s.loopEnd = end;
    g.gain.value = 0; s.connect(g).connect(bus); s.start(0, 0.5); track = s; s.name = name; this.fade(level, 1.2);
    // Dos vueltas y cambia de tema, con un fundido
    clearInterval(this.clock); const t0 = ac.currentTime;
    this.clock = setInterval(() => { if (track !== s) return clearInterval(this.clock); if (tracks().length > 1 && ac.currentTime - t0 > (end - 0.5) * 2 - 2) { clearInterval(this.clock); g.gain.cancelScheduledValues(ac.currentTime); g.gain.setTargetAtTime(0, ac.currentTime, 0.9); s.stop(ac.currentTime + 5); track = null; this.play(); } }, 1000);
  },
  // Cambia de zona: si lo que suena también vale para la nueva, sigue; si no, se funde con el tema de allí
  zone(z, party = fest) { const f = party?.startsWith("d:") ? "cumple" : FEST[party] ? party : null; if (where === z && f === fest) return; if (f !== fest || z === "menu") turn = 0; fest = f; where = z; if (!track || this.quiet()) return this.sync(); if (tracks().some(([n]) => n === track.name)) return; this.stop(); this.play(); },
  stop() { const s = track; track = null; if (s?.stop) { fader.gain.cancelScheduledValues(ac.currentTime); fader.gain.setTargetAtTime(0, ac.currentTime, 0.12); s.stop(ac.currentTime + 0.8); } },
  // 1 = normal, 0 = callada (mientras se abre un sobre)
  fade(to, secs = 0.4) { level = to; if (track?.stop) { fader.gain.cancelScheduledValues(ac.currentTime); fader.gain.setTargetAtTime(to * this.gain(VOL), ac.currentTime, secs); } },
  async ready() { if (this.on) { this.context(); this.buf = await load("hit"); if (this.buf) { const d = this.buf.getChannelData(0); let i = 0; while (i < d.length && Math.abs(d[i]) < 0.02) i++; this.skip = i / this.buf.sampleRate; } } },
  // El estribillo cantado. Devuelve false si no se puede y entonces suena la fanfarria
  anthem() {
    if (!this.on || !this.buf || this.hold) return false;
    this.hush(0.05); hit = ac.createBufferSource(); hitGain = ac.createGain(); hitGain.gain.value = this.gain(0.95); hit.buffer = this.buf; hit.connect(hitGain).connect(bus); hit.start(0, this.skip); return true;
  },
  hush(secs = 0.5) { if (!hit) return; try { hitGain.gain.setTargetAtTime(0, ac.currentTime, secs); hit.stop(ac.currentTime + secs * 5); } catch {} hit = null; },
};
// Los móviles solo dejan sonar tras el primer toque, y al salir de la app se calla
export function autoplay(allowed) {
  const go = () => { if (allowed()) music.play(); }, over = document.querySelector("#overlay"); if (over) new MutationObserver(() => music.menus || music.sync()).observe(over, { childList: true });
  addEventListener("pointerup", go); addEventListener("keydown", go);
  document.addEventListener("visibilitychange", () => { if (ac) document.hidden ? ac.suspend() : ac.resume(); });
}
