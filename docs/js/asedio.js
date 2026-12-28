// Asedio al Comando: el juego fijo. Te mueves con el dedo, las cartas se lanzan solas
// y al subir de nivel eliges una de tres mejoras. Cada minuto llega la Gran Tijera.
import { sound } from "./ui.js";

const UP = {
  mazo: ["Mazo cargado", "Lanzas una carta más", 5], mano: ["Manos rápidas", "Lanzas más seguido", 6], filo: ["Filo dorado", "Tus cartas hacen más daño", 7], pasa: ["Atraviesa", "Cada carta corta a uno más", 4],
  guarda: ["Coronas guardianas", "Otra corona gira a tu alrededor", 5], aura: ["Aura del Comando", "Quema a quien se te acerque", 5], rayo: ["Rayo", "Cae cada poco sobre varios", 5], sobre: ["Carta bomba", "Sueltas cartas que explotan", 4],
  pies: ["Zapatillas nuevas", "Corres más", 4], iman: ["Imán", "Atraes el polvo desde más lejos", 4], vida: ["Una vida más", "Ganas una corona y te curas", 4],
};
export function asedio(k, kit) {
  const { W, H, R, PI2, clamp, lerp, rr, crown, dust, scissors, mine } = kit, CX = W / 2, CY = 330;
  const lv = Object.fromEntries(Object.keys(UP).map((q) => [q, 0]));
  let mode = "ready", t = 0, px = 0, py = 0, dx = 0, dy = 0, face = 0, stick = null, E = [], S = [], G = [], B = [], zaps = [], rings = [];
  let hp = 4, max = 4, inv = 0, xp = 0, need = 4, level = 1, fire = 0, boss = 60 * 60, bosses = 0, opts = [], pickAt = 0, spin = 0, kills = 0, quiet = 0, banner = null;
  const keys = {}, MAXE = 130;
  const sprite = (w, h, fn) => { const c = document.createElement("canvas"); c.width = w * 3; c.height = h * 3; const g = c.getContext("2d"); g.scale(3, 3); g.translate(w / 2, h / 2); fn(g); return c; };
  const IMG = {
    card: sprite(20, 26, (g) => mine(g, 19, 25)), throws: Array.from({ length: 6 }, (_, i) => sprite(20, 26, (g) => mine(g, 19, 25, i))), hero: sprite(62, 78, (g) => { g.shadowColor = "#c98bff"; g.shadowBlur = 24; mine(g, 46, 61); }),
    cut: Array.from({ length: 6 }, (_, i) => sprite(56, 90, (g) => scissors(g, (i / 6) * 22, 0, 0.8))),
    big: Array.from({ length: 6 }, (_, i) => sprite(170, 250, (g) => scissors(g, (i / 6) * 22, 0, 2.600))),
    glue: sprite(46, 46, (g) => { g.fillStyle = "#2a8f5c"; g.beginPath(); for (let i = 0; i <= 24; i++) { const a = (i / 24) * PI2, r = 17 + Math.sin(a * 5) * 2.500; g.lineTo(Math.cos(a) * r, Math.sin(a) * r); } g.fill(); g.strokeStyle = "#7dffb8"; g.lineWidth = 2; g.stroke(); g.fillStyle = "#fff"; for (const s of [-6, 6]) { g.beginPath(); g.arc(s, -3, 4.500, 0, PI2); g.fill(); } g.fillStyle = "#06140d"; for (const s of [-5, 7]) { g.beginPath(); g.arc(s, -2, 2, 0, PI2); g.fill(); } g.strokeStyle = "#06140d"; g.beginPath(); g.arc(0, 9, 5, Math.PI, 0); g.stroke(); }),
    bat: sprite(40, 30, (g) => { g.fillStyle = "#ff7a3c"; g.beginPath(); g.moveTo(0, 6); g.quadraticCurveTo(-8, -4, -18, -8); g.quadraticCurveTo(-14, 6, -6, 9); g.lineTo(0, 12); g.lineTo(6, 9); g.quadraticCurveTo(14, 6, 18, -8); g.quadraticCurveTo(8, -4, 0, 6); g.fill(); g.fillStyle = "#fff0b0"; for (const s of [-3, 3]) { g.beginPath(); g.arc(s, 6, 1.800, 0, PI2); g.fill(); } }),
    crown: sprite(34, 26, (g) => crown(g, 0, 0, 0.28)), gem: sprite(16, 16, (g) => dust(g, 0, 0, 6, 0)), gem5: sprite(24, 24, (g) => { g.shadowColor = "#ffe08a"; g.shadowBlur = 8; g.fillStyle = "#ffd968"; g.beginPath(); g.moveTo(0, -9); g.lineTo(6, 0); g.lineTo(0, 9); g.lineTo(-6, 0); g.fill(); }),
  };
  const put = (g, c, x, y, w, h, a = 0) => { if (a) { g.save(); g.translate(x, y); g.rotate(a); g.drawImage(c, -w / 2, -h / 2, w, h); g.restore(); } else g.drawImage(c, x - w / 2, y - h / 2, w, h); };
  const KIND = { cut: { r: 15, hp: 1, v: 0.86, p: 1 }, bat: { r: 11, hp: 0.7, v: 1.350, p: 1 }, glue: { r: 18, hp: 5, v: 0.55, p: 3 }, big: { r: 46, hp: 90, v: 0.68, p: 30 } };
  const add = (kind, x, y) => { const q = KIND[kind], m = (1 + (t / 3600) * 0.42 + (t / 3600) ** 2 * 0.14) * 1.420 ** Math.max(0, t / 3600 - 5); E.push({ kind, x, y, r: q.r, hp: q.hp * (kind === "big" ? 1 + bosses * 0.9 : m), v: q.v * (0.88 + R() * 0.24) * Math.min(2.300, 1 + t / 22000), p: q.p, hit: 0, kx: 0, ky: 0, f: R() * 6, orb: 0, au: 0 }); };
  const spawn = () => {
    const min = t / 3600, p = R(), kind = min > 0.5 && p < 0.16 + Math.min(0.16, min * 0.03) ? "glue" : min > 0.25 && p < 0.55 ? "bat" : "cut", a = R() * PI2;
    const n = kind === "bat" ? 1 + ((R() * (1.600 + min * 0.8)) | 0) : 1 + ((R() * (1 + min * 0.7)) | 0);
    for (let i = 0; i < n && E.length < MAXE; i++) add(kind, px + Math.cos(a + i * 0.09) * (430 + i * 12), py + Math.sin(a + i * 0.09) * (430 + i * 12));
  };
  const drop = (x, y, v) => { if (G.length > 160) { G[(R() * G.length) | 0].v += v; return; } G.push({ x, y, v, s: 0 }); };
  const scr = (x, y) => [x - px + CX, y - py + CY];
  const hurt = (e, d, kx = 0, ky = 0) => {
    if (e.hp <= 0) return; e.hp -= d; e.hit = 5; if (e.kind !== "big") { e.kx += kx; e.ky += ky; }
    if (e.hp > 0) { if (t - quiet > 4) { quiet = t; sound.noise(0.03, 2600, 0.07); } return; }
    kills++; const [x, y] = scr(e.x, e.y); e.p > 1 ? k.add(e.p, x, y - 14, e.kind === "big" ? "¡Derrotada! +30" : null) : k.add(1);
    k.burst(x, y, e.kind === "glue" ? "#7dffb8" : e.kind === "bat" ? "#ff9a5c" : "#ff6b84", e.kind === "big" ? 120 : 6, 6);
    if (e.kind === "big") { for (let i = 0; i < 14; i++) drop(e.x + (R() - 0.5) * 90, e.y + (R() - 0.5) * 90, 5); hp = Math.min(max, hp + 1); k.shake(18); k.flash("#ffe08a"); sound.boom(1.200); sound.reveal(5); k.buzz([80, 40, 160]); }
    else { drop(e.x, e.y, e.kind === "glue" ? 3 : 1); if (t - quiet > 3) { quiet = t; sound.tone(330 + R() * 260, 0, 0.09, 0.05, "triangle"); } }
  };
  const blast = (x, y, r, d, c) => { rings.push({ x, y, r, l: 1, c }); for (const e of E) { const D = Math.hypot(e.x - x, e.y - y); if (D < r + e.r) hurt(e, d, ((e.x - x) / (D || 1)) * 4, ((e.y - y) / (D || 1)) * 4); } };
  const offer = () => {
    const free = Object.keys(UP).filter((q) => lv[q] < UP[q][2]); opts = []; while (opts.length < 3 && free.length) opts.push(free.splice((R() * free.length) | 0, 1)[0]);
    if (!opts.length) { k.add(10, CX, CY - 60, "+10"); hp = Math.min(max, hp + 1); return; }
    mode = "pick"; pickAt = 0; stick = null; dx = dy = 0; sound.reveal(3); k.buzz(25);
  };
  const choose = (q) => { lv[q]++; if (q === "vida") { max++; hp = Math.min(max, hp + 2); } mode = "play"; inv = Math.max(inv, 45); sound.reveal(4); k.buzz(20); rings.push({ x: px, y: py, r: 150, l: 1, c: "#ffd968" }); for (const e of E) { const D = Math.hypot(e.x - px, e.y - py) || 1; if (D < 150) { e.kx += ((e.x - px) / D) * 9; e.ky += ((e.y - py) / D) * 9; } } };
  const BOX = (i) => [30, 218 + i * 104, W - 60, 92];
  const near = (n) => E.filter((e) => Math.abs(e.x - px) < 230 && Math.abs(e.y - py) < 330 && e.hp > 0).map((e) => [Math.hypot(e.x - px, e.y - py), e]).sort((a, b) => a[0] - b[0]).slice(0, n).map((q) => q[1]);

  return {
    debug: () => ({ px, py, E, G, mode, opts, hp, level, t, lv, kills }), choose: (i) => opts[i] && choose(opts[i]),   // para las pruebas
    tap(x, y) {
      if (mode === "ready") mode = "play";
      if (mode === "pick") { if (pickAt > 18) { const i = opts.findIndex((_, j) => { const [a, b, c, d] = BOX(j); return x > a && x < a + c && y > b && y < b + d; }); if (i >= 0) choose(opts[i]); } return; }
      stick = { x, y, cx: x, cy: y };
    },
    move(x, y) { if (!stick) return; stick.cx = x; stick.cy = y; const l = Math.hypot(x - stick.x, y - stick.y); if (l > 52) { stick.x = x - ((x - stick.x) / l) * 52; stick.y = y - ((y - stick.y) / l) * 52; } dx = clamp((x - stick.x) / 34, -1, 1); dy = clamp((y - stick.y) / 34, -1, 1); if (l < 5) dx = dy = 0; },
    release() { stick = null; dx = dy = 0; },
    arrows(code, on) {
      const m = { ArrowLeft: "l", KeyA: "l", ArrowRight: "r", KeyD: "r", ArrowUp: "u", KeyW: "u", ArrowDown: "d", KeyS: "d" }[code];
      if (on && mode === "pick" && /^(Digit|Numpad)[123]$/.test(code) && opts[+code.at(-1) - 1] && pickAt > 18) return choose(opts[+code.at(-1) - 1]);
      if (!m) return; if (on && mode === "ready") mode = "play"; keys[m] = on; dx = (keys.r ? 1 : 0) - (keys.l ? 1 : 0); dy = (keys.d ? 1 : 0) - (keys.u ? 1 : 0);
    },
    update() {
      if (mode === "pick") return void pickAt++; if (mode === "ready") { t++; return; }
      for (const r of rings) r.l -= 0.05; rings = rings.filter((r) => r.l > 0); for (const z of zaps) z.l -= 0.07; zaps = zaps.filter((z) => z.l > 0); if (banner && --banner.l <= 0) banner = null;
      if (mode === "dead") return void E.forEach((e) => { e.x += (e.x - px) * 0.004; e.y += (e.y - py) * 0.004; });
      t++; inv = Math.max(0, inv - 1);
      const l = Math.hypot(dx, dy), v = 1.950 * (1 + lv.pies * 0.11); if (l > 0.12) { const q = Math.min(1, l) / l; px += dx * q * v; py += dy * q * v; face = lerp(face, clamp(dx, -1, 1) * 0.22, 0.2); } else face = lerp(face, 0, 0.2);
      if (t % Math.max(11, Math.round(66 - t / 270)) === 0) spawn();
      if (t % 1800 === 0 && t > 2000) { banner = { txt: "¡Te rodean!", l: 90 }; const n = Math.min(26, 10 + t / 900); for (let i = 0; i < n && E.length < MAXE; i++) add("cut", px + Math.cos((i / n) * PI2) * 330, py + Math.sin((i / n) * PI2) * 330); sound.sweep(180, 90, 0.5, 0.2); }
      if (--boss <= 0) { boss = 60 * 60; const a = R() * PI2; add("big", px + Math.cos(a) * 400, py + Math.sin(a) * 400); bosses++; banner = { txt: "La Gran Tijera", l: 130 }; k.shake(10); sound.boom(0.8); sound.beat(); k.buzz([60, 60, 60]); }

      // Cartas
      if (--fire <= 0) {
        const n = 1 + lv.mazo, T = near(n);
        if (T.length) {
          fire = 30 * 0.87 ** lv.mano;
          for (let i = 0; i < n; i++) { const e = T[i % T.length], a = Math.atan2(e.y - py, e.x - px) + (i >= T.length ? (R() - 0.5) * 0.7 : 0); S.push({ x: px, y: py, vx: Math.cos(a) * 6.200, vy: Math.sin(a) * 6.200, a, l: 64, c: (R() * 6) | 0, n: 1 + lv.pasa, had: new Set() }); }
          if (t - quiet > 2) sound.noise(0.05, 2100, 0.06, { to: 4200 });
        } else fire = 8;
      }
      for (const s of S) { s.x += s.vx; s.y += s.vy; s.a += 0.45; s.l--; for (const e of E) if (e.hp > 0 && !s.had.has(e) && Math.abs(e.x - s.x) < e.r + 9 && Math.abs(e.y - s.y) < e.r + 9) { s.had.add(e); hurt(e, 1 + lv.filo * 0.8, s.vx * 0.45, s.vy * 0.45); if (--s.n <= 0) { s.l = 0; break; } } } S = S.filter((s) => s.l > 0);
      // Coronas que giran, aura, rayo y sobres bomba
      spin += 0.045 + lv.guarda * 0.004;
      for (let i = 0; i < lv.guarda; i++) { const a = spin + (i / lv.guarda) * PI2, ox = px + Math.cos(a) * 66, oy = py + Math.sin(a) * 66; for (const e of E) if (t - e.orb > 22 && Math.hypot(e.x - ox, e.y - oy) < e.r + 13) { e.orb = t; hurt(e, 1.500 + lv.filo * 0.4, Math.cos(a) * 4, Math.sin(a) * 4); } }
      if (lv.aura && t % 20 === 0) { const r = 52 + lv.aura * 13; for (const e of E) if (Math.hypot(e.x - px, e.y - py) < r + e.r) hurt(e, 0.45 + lv.aura * 0.3); }
      if (lv.rayo && t % Math.round(150 - lv.rayo * 12) === 0) { const T = near(40); for (let i = 0; i < lv.rayo && T.length; i++) { const e = T.splice((R() * T.length) | 0, 1)[0]; zaps.push({ x: e.x, y: e.y, l: 1, s: R() * 99 }); blast(e.x, e.y, 26, 4 + lv.rayo, "#9adfff"); } if (zaps.length) sound.noise(0.18, 3800, 0.2, { to: 500 }); }
      if (lv.sobre && t % Math.round(200 - lv.sobre * 22) === 0) B.push({ x: px, y: py, l: 70, i: (R() * 6) | 0 });
      for (const b of B) if (--b.l === 0) { blast(b.x, b.y, 62 + lv.sobre * 9, 5 + lv.sobre * 2, "#ffb14a"); const [x, y] = scr(b.x, b.y); k.burst(x, y, "#ffb14a", 22, 10); sound.boom(0.15); } B = B.filter((b) => b.l > 0);

      // Enemigos
      for (let i = 0; i < E.length; i++) {
        const e = E[i]; let D = Math.hypot(px - e.x, py - e.y) || 1, w = e.kind === "bat" ? Math.sin(t / 14 + e.f) * 0.7 : 0, ax = (px - e.x) / D, ay = (py - e.y) / D;
        e.x += (ax - ay * w) * e.v + e.kx; e.y += (ay + ax * w) * e.v + e.ky; e.kx *= 0.8; e.ky *= 0.8; if (e.hit) e.hit--;
        for (let j = i + 1; j < E.length; j++) { const f = E[j], a = f.x - e.x, b = f.y - e.y, m = (e.r + f.r) * 0.8; if (Math.abs(a) < m && Math.abs(b) < m) { const d = Math.hypot(a, b) || 1; if (d < m) { const p = ((m - d) / d) * 0.25; if (e.kind !== "big") { e.x -= a * p; e.y -= b * p; } if (f.kind !== "big") { f.x += a * p; f.y += b * p; } } } }
        if (D > 620) { const a = R() * PI2; e.x = px + Math.cos(a) * 430; e.y = py + Math.sin(a) * 430; }   // los que se quedan atrás vuelven por otro lado
        if (!inv && D < e.r + 13 && e.hp > 0) {
          hp--; inv = 75; k.shake(13); k.flash("#ff3b5c"); sound.sweep(240, 70, 0.35, 0.28, "sawtooth"); k.buzz([50, 30, 70]); for (const f of E) { const d = Math.hypot(f.x - px, f.y - py) || 1; if (d < 110) { f.kx += ((f.x - px) / d) * 8; f.ky += ((f.y - py) / d) * 8; } }
          if (hp <= 0) { mode = "dead"; k.slow(0.35); k.burst(CX, CY, "#ffd968", 120, 10); sound.boom(1.200); sound.sweep(400, 50, 1.200, 0.3); k.buzz([100, 50, 220]); setTimeout(k.over, 1500); return; }
        }
      }
      E = E.filter((e) => e.hp > 0);
      const pull = 62 + lv.iman * 34;
      for (const q of G) { const D = Math.hypot(px - q.x, py - q.y) || 1; if (D < pull || q.s) { q.s = Math.min(9, q.s + 0.45); q.x += ((px - q.x) / D) * q.s; q.y += ((py - q.y) / D) * q.s; } if (D < 16) { xp += q.v; q.v = 0; if (t - quiet > 2) { quiet = t; sound.tone(900 + Math.min(500, xp * 14), 0, 0.05, 0.035); } } } G = G.filter((q) => q.v);
      if (xp >= need) { xp -= need; level++; need = Math.round(4 + level * 2.600 + level ** 1.700 * 0.5); offer(); }
    },
    draw(g) {
      const X = (x) => x - px + CX, Y = (y) => y - py + CY, vis = (x, y, m = 60) => x > -140 - m && x < W + 140 + m && y > -240 - m && y < H + 240 + m;
      const s = 84, ox = ((-px % s) + s) % s, oy = ((-py % s) + s) % s; g.fillStyle = "#ffffff0b";
      for (let i = -3; i < 8; i++) for (let j = -4; j < 12; j++) { const x = ox + i * s, y = oy + j * s, z = (i + j + Math.floor(px / s) + Math.floor(py / s)) & 1 ? 3 : 5; g.beginPath(); g.moveTo(x, y - z); g.lineTo(x + z, y); g.lineTo(x, y + z); g.lineTo(x - z, y); g.fill(); }
      if (lv.aura) { const r = 52 + lv.aura * 13, m = g.createRadialGradient(CX, CY, r * 0.3, CX, CY, r); m.addColorStop(0, "#a24bf500"); m.addColorStop(0.85, "#a24bf540"); m.addColorStop(1, "#d29bff90"); g.fillStyle = m; g.beginPath(); g.arc(CX, CY, r + Math.sin(t / 9) * 2, 0, PI2); g.fill(); }
      for (const q of G) { const x = X(q.x), y = Y(q.y); if (vis(x, y)) q.v > 2 ? put(g, IMG.gem5, x, y, 24, 24) : put(g, IMG.gem, x, y, 16, 16); }
      for (const b of B) { const z = 1 + Math.sin(b.l * (b.l < 25 ? 0.9 : 0.3)) * 0.08; g.save(); g.translate(X(b.x), Y(b.y)); g.scale(z, z); if (b.l < 25 && b.l % 6 < 3) g.filter = "brightness(2)"; mine(g, 27, 36, b.i); g.restore(); }
      for (const e of E) {
        const x = X(e.x), y = Y(e.y); if (!vis(x, y, 90)) continue; const f = (Math.floor(t / 4 + e.f) % 6 + 6) % 6, a = e.kind === "cut" || e.kind === "big" ? Math.atan2(py - e.y, px - e.x) - Math.PI / 2 : 0;
        if (e.hit) g.globalAlpha = 0.45;
        if (e.kind === "cut") put(g, IMG.cut[f], x, y, 56, 90, a); else if (e.kind === "big") { put(g, IMG.big[Math.floor(f / 2) * 2], x, y, 170, 250, a); } else if (e.kind === "glue") put(g, IMG.glue, x, y + Math.sin(t / 10 + e.f) * 1.500, 46, 46); else { const z = 0.75 + Math.abs(Math.sin(t / 5 + e.f)) * 0.35; g.save(); g.translate(x, y); g.scale(1, z); put(g, IMG.bat, 0, 0, 40, 30); g.restore(); }
        g.globalAlpha = 1; if (e.kind === "big") { const M = KIND.big.hp * (1 + (bosses - 1) * 0.9); g.fillStyle = "#000a"; rr(g, x - 45, y - 74, 90, 8, 4); g.fill(); g.fillStyle = "#ff4d6a"; rr(g, x - 45, y - 74, 90 * clamp(e.hp / M, 0.03, 1), 8, 4); g.fill(); }
      }
      for (const q of S) put(g, IMG.throws[q.c], X(q.x), Y(q.y), 24, 31, q.a);
      for (let i = 0; i < lv.guarda; i++) { const a = spin + (i / lv.guarda) * PI2; put(g, IMG.crown, CX + Math.cos(a) * 66, CY + Math.sin(a) * 66, 34, 26); }
      for (const z of zaps) { const x = X(z.x), y = Y(z.y); g.globalAlpha = z.l; g.strokeStyle = "#dff4ff"; g.lineWidth = 3.500 * z.l; g.beginPath(); g.moveTo(x + 20, y - 420); for (let i = 1; i < 8; i++) g.lineTo(x + Math.sin(z.s + i * 9) * 17, y - 420 + i * 52); g.lineTo(x, y); g.stroke(); g.globalAlpha = 1; }
      for (const r of rings) { g.globalAlpha = r.l; g.strokeStyle = r.c; g.lineWidth = 5 * r.l; g.beginPath(); g.arc(X(r.x), Y(r.y), r.r * (1.100 - r.l * 0.6), 0, PI2); g.stroke(); g.globalAlpha = 1; }
      if (mode !== "dead" && !(inv && t % 8 < 4)) put(g, IMG.hero, CX, CY + Math.sin(t / 8) * 1.500, 62, 78, face);
      if (stick && mode === "play") { g.strokeStyle = "#ffffff30"; g.lineWidth = 2; g.beginPath(); g.arc(stick.x, stick.y, 44, 0, PI2); g.stroke(); g.fillStyle = "#ffffff38"; g.beginPath(); g.arc(clamp(stick.cx, stick.x - 44, stick.x + 44), clamp(stick.cy, stick.y - 44, stick.y + 44), 19, 0, PI2); g.fill(); }

      // Marcador: vida, tiempo, nivel
      for (let i = 0; i < max; i++) crown(g, 26 + i * 27, 598, 0.21, i < hp ? "#f0c968" : "#ffffff22", null);
      const sec = Math.floor(t / 60); g.textAlign = "right"; g.fillStyle = "#fff"; g.font = "500 17px Outfit, sans-serif"; if (mode !== "ready") g.fillText(`${Math.floor(sec / 60)}:${String(sec % 60).padStart(2, "0")}`, W - 14, 604);
      g.fillStyle = "#ffffff1c"; rr(g, 14, 618, W - 28, 8, 4); g.fill(); g.fillStyle = "#8fdcff"; if (xp) { rr(g, 14, 618, Math.max(8, (W - 28) * clamp(xp / need, 0, 1)), 8, 4); g.fill(); } g.font = "400 13px Outfit, sans-serif"; g.fillStyle = "#cdbfe6"; g.textAlign = "center"; g.fillText(`Nivel ${level}`, CX, 604);
      if (banner && mode === "play") { g.globalAlpha = Math.min(1, banner.l / 30); g.font = "34px Marcellus, serif"; g.fillStyle = "#ffb3c0"; g.shadowColor = "#000"; g.shadowBlur = 12; g.fillText(banner.txt, CX, 200); g.shadowBlur = 0; g.globalAlpha = 1; }
      if (mode === "ready") { k.hint(g, matchMedia("(hover: hover) and (pointer: fine)").matches ? "Flechas o WASD para moverte" : "Arrastra el dedo para moverte", 440); }
      if (mode === "pick") {
        const q = Math.min(1, pickAt / 14); g.fillStyle = `rgba(6,3,12,${0.78 * q})`; g.fillRect(-900, -900, 2200, 2600); g.textAlign = "center"; g.fillStyle = "#ffe08a"; g.font = "32px Marcellus, serif"; g.globalAlpha = q; g.fillText(`Nivel ${level}`, CX, 160); g.font = "400 16px Outfit, sans-serif"; g.fillStyle = "#cdbfe6"; g.fillText("Elige una mejora", CX, 188);
        opts.forEach((o, i) => {
          const [x, y, w, h] = BOX(i), z = clamp((pickAt - i * 4) / 12, 0, 1), e = 1 - (1 - z) ** 3; g.globalAlpha = e; g.save(); g.translate((1 - e) * 120, 0);
          const m = g.createLinearGradient(x, y, x + w, y + h); m.addColorStop(0, "#2a1547"); m.addColorStop(1, "#130a22"); g.fillStyle = m; rr(g, x, y, w, h, 18); g.fill(); g.strokeStyle = "#c98bff"; g.lineWidth = 2; g.stroke();
          g.save(); g.translate(x + 46, y + h / 2); art(g, o); g.restore();
          g.textAlign = "left"; g.fillStyle = "#fff"; g.font = "21px Marcellus, serif"; g.fillText(UP[o][0], x + 88, y + 36); g.fillStyle = "#cdbfe6"; g.font = "400 14px Outfit, sans-serif"; g.fillText(UP[o][1], x + 88, y + 57);
          for (let j = 0; j < UP[o][2]; j++) { g.fillStyle = j < lv[o] ? "#ffd968" : j === lv[o] ? "#c98bff" : "#ffffff22"; rr(g, x + 88 + j * 19, y + 69, 14, 6, 3); g.fill(); }
          g.restore(); g.globalAlpha = 1;
        });
      }
    },
  };
  // Dibujo de cada mejora
  function art(g, o) {
    g.lineCap = "round"; g.lineJoin = "round";
    if (o === "mazo") for (const a of [-0.35, 0, 0.35]) { g.save(); g.rotate(a); put(g, IMG.card, 0, -4, 30, 39); g.restore(); }
    else if (o === "mano") { put(g, IMG.card, 9, 0, 28, 36, 0.3); g.strokeStyle = "#8fdcff"; g.lineWidth = 3; for (const y of [-10, 0, 10]) { g.beginPath(); g.moveTo(-24, y); g.lineTo(-10 + Math.abs(y) * 0.2, y); g.stroke(); } }
    else if (o === "filo") { put(g, IMG.card, 0, 0, 32, 42, 0.5); g.strokeStyle = "#fff"; g.lineWidth = 3; g.beginPath(); g.moveTo(-20, 18); g.lineTo(20, -20); g.stroke(); }
    else if (o === "pasa") { put(g, IMG.card, 14, 0, 24, 31, 1.570); g.strokeStyle = "#ff8a9d"; g.lineWidth = 3; for (const x of [-18, -6]) { g.beginPath(); g.arc(x, 0, 9, -1.200, 1.200); g.stroke(); } }
    else if (o === "guarda") { g.strokeStyle = "#ffd96866"; g.lineWidth = 2; g.beginPath(); g.arc(0, 0, 20, 0, PI2); g.stroke(); for (let i = 0; i < 3; i++) put(g, IMG.crown, Math.cos(i * 2.094 - 1.570) * 20, Math.sin(i * 2.094 - 1.570) * 20, 27, 20); }
    else if (o === "aura") { const m = g.createRadialGradient(0, 0, 4, 0, 0, 26); m.addColorStop(0, "#a24bf500"); m.addColorStop(1, "#d29bffcc"); g.fillStyle = m; g.beginPath(); g.arc(0, 0, 26, 0, PI2); g.fill(); put(g, IMG.card, 0, 0, 18, 23); }
    else if (o === "rayo") { g.fillStyle = "#9adfff"; g.beginPath(); g.moveTo(6, -26); g.lineTo(-13, 4); g.lineTo(-1, 4); g.lineTo(-6, 26); g.lineTo(14, -6); g.lineTo(2, -6); g.closePath(); g.fill(); }
    else if (o === "sobre") { mine(g, 33, 44, 1); g.fillStyle = "#ff8a3c"; g.beginPath(); g.arc(20, -16, 6, 0, PI2); g.fill(); }
    else if (o === "pies") { g.fillStyle = "#fff"; g.beginPath(); g.moveTo(-20, -12); g.lineTo(-4, -12); g.quadraticCurveTo(0, -2, 20, 2); g.quadraticCurveTo(24, 10, 20, 12); g.lineTo(-20, 12); g.fill(); g.fillStyle = "#a24bf5"; rr(g, -22, 11, 45, 6, 3); g.fill(); g.strokeStyle = "#a24bf5"; g.lineWidth = 2.500; g.beginPath(); g.moveTo(-6, -4); g.lineTo(2, -7); g.moveTo(-2, 2); g.lineTo(7, -2); g.stroke(); }
    else if (o === "iman") { g.strokeStyle = "#ff4d6a"; g.lineWidth = 12; g.lineCap = "butt"; g.beginPath(); g.arc(0, -2, 15, Math.PI, 0); g.stroke(); g.fillStyle = "#ff4d6a"; g.fillRect(-21, -3, 12, 12); g.fillRect(9, -3, 12, 12); g.fillStyle = "#fff"; g.fillRect(-21, 9, 12, 8); g.fillRect(9, 9, 12, 8); }
    else if (o === "vida") crown(g, 0, 0, 0.5);
  }
}
