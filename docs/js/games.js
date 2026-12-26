// Los seis minijuegos. Todos usan un lienzo de 360 × 640 y 60 pasos por segundo,
// así van igual en cualquier móvil. Cada uno recibe "k", con lo que comparten.
import { sound } from "./ui.js";

export const W = 360, H = 640;
const R = Math.random, PI2 = Math.PI * 2, clamp = (v, a, b) => Math.max(a, Math.min(b, v)), lerp = (a, b, t) => a + (b - a) * t;
const ease = (t) => (t < 0.5 ? 2 * t * t : 1 - (-2 * t + 2) ** 2 / 2);
const CROWN = new Path2D("M12 62L2 18l27 17L50 2l21 33 27-17-10 44c-25-7-51-7-76 0z");
const note = (i) => 262 * 2 ** ([0, 2, 4, 7, 9][i % 5] / 12 + Math.floor(i / 5));

// ── Piezas dibujadas ──
function rr(g, x, y, w, h, r) { g.beginPath(); g.roundRect(x, y, w, h, Math.min(r, w / 2, h / 2)); }
function crown(g, x, y, s, fill = "#f0c968", stroke = "#7a4f0c") { g.save(); g.translate(x - 50 * s, y - 33 * s); g.scale(s, s); g.fillStyle = fill; g.fill(CROWN); if (stroke) { g.strokeStyle = stroke; g.lineWidth = 5; g.lineJoin = "round"; g.stroke(CROWN); } g.restore(); }
const FOIL = [["#a24bf5", "#5b1fa0"], ["#f0c14a", "#9a6410"], ["#3a8cff", "#0d3f9e"], ["#2bd473", "#0a6a35"], ["#ff4d6a", "#8c0f28"], ["#35c8ff", "#0f6590"]];
function pack(g, x, y, w, h, i) {                      // sobre tumbado
  if (w < 1) return;
  const [a, b] = FOIL[i % FOIL.length], k = g.createLinearGradient(0, y, 0, y + h);
  k.addColorStop(0, a); k.addColorStop(0.5, b); k.addColorStop(1, a);
  g.fillStyle = k; rr(g, x, y, w, h, 4); g.fill();
  g.fillStyle = "#ffffff30"; g.fillRect(x + 2, y + 3, Math.max(0, w - 4), 3);
  g.save(); rr(g, x, y, w, h, 4); g.clip();
  const c = Math.min(11, w / 4); g.fillStyle = "#0003"; g.fillRect(x, y, c, h); g.fillRect(x + w - c, y, c, h);
  g.fillStyle = "#ffffff38"; for (let j = y + 3; j < y + h; j += 6) { g.fillRect(x, j, c, 2); g.fillRect(x + w - c, j, c, 2); }
  g.restore();
  if (w > 46) crown(g, x + w / 2, y + h / 2, 0.19, "#ffe9a8", null);
}
function cardBack(g, w, h) {
  const k = g.createLinearGradient(-w / 2, -h / 2, w / 2, h / 2); k.addColorStop(0, "#7a33c4"); k.addColorStop(0.3, "#2c1250"); k.addColorStop(0.7, "#1a0d2e"); k.addColorStop(1, "#5a2199");
  g.fillStyle = "#0a0810"; rr(g, -w / 2, -h / 2, w, h, 8); g.fill(); g.strokeStyle = "#c98bff"; g.lineWidth = 2.500; g.stroke();
  g.fillStyle = k; rr(g, -w / 2 + 5, -h / 2 + 5, w - 10, h - 10, 5); g.fill(); g.strokeStyle = "#8a4fd0"; g.lineWidth = 1; g.stroke(); crown(g, 0, 0, w / 190, "#e0b95c", null);
}
function cardFront(g, w, h, gold) {
  const [a, b, c] = gold ? ["#fff0b0", "#c98a1c", "#5e3904"] : ["#aab2bd", "#5d6570", "#23272d"], k = g.createLinearGradient(-w / 2, -h / 2, w / 2, h / 2);
  k.addColorStop(0, a); k.addColorStop(0.5, b); k.addColorStop(1, a);
  g.fillStyle = k; rr(g, -w / 2, -h / 2, w, h, 8); g.fill(); g.fillStyle = c; rr(g, -w / 2 + 6, -h / 2 + 6, w - 12, h - 12, 5); g.fill();
  if (gold) crown(g, 0, 0, w / 150, "#ffe08a", null); else { g.strokeStyle = "#aab2bd"; g.lineWidth = 5; g.lineCap = "round"; const s = w / 6; g.beginPath(); g.moveTo(-s, -s); g.lineTo(s, s); g.moveTo(s, -s); g.lineTo(-s, s); g.stroke(); }
}
function dust(g, x, y, s, t) { const a = 0.8 + Math.sin(t / 9) * 0.2; g.save(); g.translate(x, y); g.fillStyle = "#8fdcff"; g.shadowColor = "#5cc8ff"; g.shadowBlur = 12; g.beginPath(); for (let i = 0; i < 4; i++) { g.rotate(Math.PI / 2); g.moveTo(0, -s * a); g.quadraticCurveTo(s * 0.12, -s * 0.12, s * a, 0); g.lineTo(0, 0); } g.fill(); g.restore(); }

// ── 1. Torre de sobres ──
function torre(k) {
  const BH = 30, Y = (n) => H - 96 - n * BH + cam;
  let st = [{ x: 90, w: 180, i: 0 }], cur, cam = 0, combo = 0, cuts = [], fall = 0, glow = 0;
  const next = () => { const t = st.at(-1), n = st.length; cur = { x: n % 2 ? -t.w * 0.7 : W - t.w * 0.3, w: t.w, v: (n % 2 ? 1 : -1) * Math.min(6.800, 2.600 + n * 0.085), i: n }; };
  next();
  return {
    tap() {
      if (!cur || fall) return;
      const t = st.at(-1), n = st.length, off = cur.x - t.x, y = Y(n);
      if (Math.abs(off) >= t.w) {                      // fuera: se derrumba todo a cámara lenta
        cuts.push({ ...cur, y, vx: cur.v * 0.4, vy: 0, a: 0, va: cur.v * 0.01 }); cur = null; fall = 1; k.slow(0.35); k.shake(12); sound.sweep(300, 50, 0.9, 0.3, "sawtooth"); sound.boom(1);
        st.splice(1).forEach((s, j) => cuts.push({ ...s, y: Y(j + 1), vx: (R() - 0.5) * 3 + Math.sign(off) * j * 0.09, vy: -R() * 2.500, a: 0, va: (R() - 0.5) * 0.09 }));
        return setTimeout(k.over, 1500);
      }
      if (Math.abs(off) < 5.500) {
        combo++; const grow = combo >= 5 && t.w < 180 ? Math.min(12, 180 - t.w) : 0;
        st.push({ x: clamp(t.x - grow / 2, 0, W - t.w - grow), w: t.w + grow, i: n }); glow = 1; k.add(2, W / 2, y - 14, grow ? "¡Más ancho!" : combo > 1 ? `Clavado ×${combo}` : "Clavado");
        k.burst(t.x + t.w / 2, y + BH / 2, "#ffd968", 14 + combo * 3, t.w / 2); sound.tone(note(Math.min(combo + 2, 14)), 0, 0.5, 0.13); k.buzz(18);
      } else {
        const x = Math.max(cur.x, t.x), w = t.w - Math.abs(off); st.push({ x, w, i: n }); combo = 0; k.add(1);
        cuts.push({ x: off > 0 ? t.x + t.w : cur.x, w: Math.abs(off), i: n, y, vx: Math.sign(off) * 1.500, vy: 0, a: 0, va: Math.sign(off) * 0.06 }); sound.tone(note(1), 0, 0.2, 0.09); sound.noise(0.07, 700, 0.2); k.buzz(8);
      }
      next();
    },
    update() {
      cam = lerp(cam, Math.max(0, (st.length - 9) * BH), 0.1); glow = Math.max(0, glow - 0.04);
      if (cur) { cur.x += cur.v; if ((cur.x < -cur.w * 0.7 && cur.v < 0) || (cur.x > W - cur.w * 0.3 && cur.v > 0)) cur.v *= -1; }
      for (const c of cuts) { c.vy += 0.38; c.y += c.vy; c.x += c.vx; c.a += c.va; } cuts = cuts.filter((c) => c.y < H + 80);
    },
    draw(g) {
      g.fillStyle = "#1b1030"; g.fillRect(-200, Y(0) + BH, W + 400, H); g.fillStyle = "#a24bf566"; g.fillRect(-200, Y(0) + BH, W + 400, 2);
      st.forEach((s, n) => { const y = Y(n); if (y < H + 30) pack(g, s.x, y, s.w, BH - 2, s.i); });
      if (glow) { const s = st.at(-1), e = (1 - glow) * 26; g.strokeStyle = `rgba(255,217,104,${glow})`; g.lineWidth = 4; rr(g, s.x - e, Y(st.length - 1) - e / 2, s.w + e * 2, BH + e, 8); g.stroke(); }
      if (cur) { g.fillStyle = "#ffffff0c"; g.fillRect(cur.x, Y(st.length) + BH, cur.w, H); pack(g, cur.x, Y(st.length), cur.w, BH - 2, cur.i); }
      for (const c of cuts) { g.save(); g.translate(c.x + c.w / 2, c.y + BH / 2); g.rotate(c.a); pack(g, -c.w / 2, -BH / 2, c.w, BH - 2, c.i); g.restore(); }
    },
  };
}

// ── 2. Caja fuerte ──
function caja(k) {
  const CX = W / 2, CY = 300, RR = 118;
  let a = -Math.PI / 2, dir = 1, on = false, dead = false, n = 0, target, tol, spin = 0, hit = 0, seen = 0, open = 0;
  const norm = (x) => ((x % PI2) + PI2 * 1.500) % PI2 - Math.PI;
  const place = () => { tol = Math.max(0.15, 0.29 - n * 0.0035); target = a + dir * (1 + R() * 1.900); seen = 0; };
  place();
  const lose = () => { dead = true; k.shake(14); k.flash("#ff3b5c"); sound.sweep(220, 60, 0.5, 0.3, "sawtooth"); k.buzz([60, 40, 90]); setTimeout(k.over, 850); };
  return {
    tap() {
      if (dead) return;
      if (!on) { on = true; return; }
      if (Math.abs(norm(a - target)) <= tol) {
        const x = CX + Math.cos(target) * RR, y = CY + Math.sin(target) * RR, fine = Math.abs(norm(a - target)) < tol * 0.3;
        n++; hit = 1; k.add(1, x, y, fine ? "¡Clic!" : null); k.burst(x, y, "#ffd968", fine ? 26 : 13, 4); sound.tone(note((n - 1) % 15), 0, 0.35, 0.13, "square"); sound.noise(0.04, 5000, 0.2); k.buzz(14);
        if (n % 10 === 0) { open = 1; k.burst(CX, CY, "#ffe08a", 90, 20); k.pop(CX, CY - 175, "¡Caja abierta!"); sound.reveal(5); k.shake(6); }
        dir *= -1; place();
      } else lose();
    },
    update() {
      hit = Math.max(0, hit - 0.06); open = Math.max(0, open - 0.012);
      if (!on || dead) return;
      a += dir * Math.min(0.088, 0.034 + n * 0.0011); spin += dir * 0.01;
      const d = norm(a - target) * dir;
      if (Math.abs(d) < tol) seen = 1; else if (seen && d > 0) lose();
    },
    draw(g) {
      const m = g.createRadialGradient(CX - 40, CY - 50, 10, CX, CY, 165); m.addColorStop(0, "#5a4a80"); m.addColorStop(0.7, "#2a1d47"); m.addColorStop(1, "#130b22");
      g.fillStyle = m; g.beginPath(); g.arc(CX, CY, 158, 0, PI2); g.fill(); g.strokeStyle = "#8d6bc4"; g.lineWidth = 4; g.stroke();
      for (let i = 0; i < 12; i++) { const q = (i / 12) * PI2; g.fillStyle = "#c9b2ee"; g.beginPath(); g.arc(CX + Math.cos(q) * 147, CY + Math.sin(q) * 147, 3.500, 0, PI2); g.fill(); }
      g.strokeStyle = "#0b0615"; g.lineWidth = 32; g.beginPath(); g.arc(CX, CY, RR, 0, PI2); g.stroke();
      g.save(); g.translate(CX, CY); g.rotate(spin * 2); for (let i = 0; i < 60; i++) { g.rotate(PI2 / 60); g.fillStyle = i % 5 ? "#4b3a6b" : "#8d78b8"; g.fillRect(-0.8, -RR - 12, 1.600, i % 5 ? 6 : 10); } g.restore();
      g.lineCap = "round"; g.strokeStyle = "#f0c968"; g.shadowColor = "#ffc94a"; g.shadowBlur = 16; g.lineWidth = 24; g.beginPath(); g.arc(CX, CY, RR, target - tol + 0.09, target + tol - 0.09); g.stroke(); g.shadowBlur = 0; g.strokeStyle = "#fff6d0"; g.lineWidth = 6; g.beginPath(); g.arc(CX, CY, RR, target - 0.02, target + 0.02); g.stroke();
      g.save(); g.translate(CX, CY); g.rotate(a); g.strokeStyle = dead ? "#ff4d6a" : "#fff"; g.shadowColor = dead ? "#ff4d6a" : "#d29bff"; g.shadowBlur = 14; g.lineWidth = 6; g.beginPath(); g.moveTo(RR - 17, 0); g.lineTo(RR + 17, 0); g.stroke(); g.restore();
      const s = 1 + hit * 0.12, gd = g.createLinearGradient(0, CY - 60, 0, CY + 60); gd.addColorStop(0, open ? "#ffe9a8" : "#6b4fa0"); gd.addColorStop(1, open ? "#a8741c" : "#2b1b4c");
      g.fillStyle = gd; g.beginPath(); g.arc(CX, CY, 66 * s, 0, PI2); g.fill(); g.strokeStyle = "#d8c0ff"; g.lineWidth = 2; g.stroke(); crown(g, CX, CY - 2, 0.62 * s, open ? "#5e3904" : "#f0c968", null);
      if (!on) k.hint(g, "Toca para empezar", 500);
    },
  };
}

// ── 3. Corona voladora ──
function corona(k) {
  let y = 270, vy = 0, on = false, dead = 0, cols = [], n = 0, t = 0, trail = [];
  const X = 105, FLOOR = H - 56, gap = () => Math.max(132, 194 - n * 1.800), v = () => Math.min(3.700, 2.350 + n * 0.035);
  const add = (x) => { const h = gap(); cols.push({ x, y: 80 + R() * (FLOOR - 160 - h), h }); };
  const flap = () => { vy = -6.900; sound.sweep(380, 620, 0.09, 0.09, "triangle"); k.buzz(6); };
  const die = () => { if (dead) return; dead = 1; vy = -7; k.shake(13); k.flash("#fff"); sound.noise(0.25, 900, 0.4); sound.sweep(400, 70, 0.6, 0.25); k.burst(X, y, "#f0c968", 40, 8); k.buzz([50, 30, 80]); setTimeout(k.over, 1000); };
  return {
    tap() { if (dead) return; if (!on) { on = true; add(W + 60); } flap(); },
    update() {
      t++;
      if (!on) { y = 270 + Math.sin(t / 16) * 9; return; }
      vy += 0.40; y += vy; if (y < 16) { y = 16; vy = 0; }
      if (y > FLOOR - 14) { y = FLOOR - 14; die(); vy = 0; }
      if (dead) return;
      if (t % 3 === 0) trail.push({ x: X, y, l: 1 }); trail.forEach((q) => { q.x -= v(); q.l -= 0.05; }); trail = trail.filter((q) => q.l > 0);
      for (const c of cols) {
        c.x -= v();
        if (!c.ok && c.x + 58 < X - 14) { c.ok = 1; n++; k.add(1, X, y - 34); sound.tone(note(n % 15), 0, 0.3, 0.1); }
        const px = clamp(X, c.x, c.x + 58); for (const [a, b] of [[-50, c.y], [c.y + c.h, FLOOR]]) if (Math.hypot(X - px, y - clamp(y, a, b)) < 14) die();
      }
      if (cols.at(-1).x < W - 152) add(W + 6); cols = cols.filter((c) => c.x > -70);
    },
    draw(g) {
      for (const c of cols) {
        const m = g.createLinearGradient(c.x, 0, c.x + 58, 0); m.addColorStop(0, "#3b1870"); m.addColorStop(0.3, "#a35df0"); m.addColorStop(0.5, "#d3a4ff"); m.addColorStop(0.75, "#6a2bb0"); m.addColorStop(1, "#250d48");
        g.fillStyle = m; g.fillRect(c.x, -300, 58, c.y + 300); g.fillRect(c.x, c.y + c.h, 58, FLOOR - c.y - c.h);
        for (const [cy, d] of [[c.y - 20, 0], [c.y + c.h, 1]]) { g.fillStyle = m; rr(g, c.x - 6, cy, 70, 20, 5); g.fill(); g.fillStyle = "#f0c968"; g.fillRect(c.x - 6, d ? cy : cy + 17, 70, 3); }
      }
      g.fillStyle = "#170d29"; g.fillRect(-200, FLOOR, W + 400, 400); g.fillStyle = "#f0c968"; g.fillRect(-200, FLOOR, W + 400, 2); g.fillStyle = "#ffffff12"; for (let i = 0; i < 12; i++) g.fillRect(((i * 40 - (dead ? 0 : t * (on ? v() : 1.500))) % 480 + 480) % 480 - 40, FLOOR + 10, 20, 5);
      for (const q of trail) { g.globalAlpha = q.l * 0.35; crown(g, q.x, q.y, 0.26 * q.l + 0.1, "#ffd968", null); } g.globalAlpha = 1;
      g.save(); g.translate(X, y); g.rotate(clamp(vy * 0.06, -0.5, 1.300)); g.shadowColor = "#ffc94a"; g.shadowBlur = 18; crown(g, 0, 0, 0.42); g.restore();
      if (!on) k.hint(g, "Toca para volar", 400);
    },
  };
}

// ── 4. Salto de sobre en sobre ──
function salto(k) {
  const GY = 430, MAXD = 270;
  let P = [{ x: 70, w: 96, i: 0 }], px = 70, py = 0, pow = 0, hold = false, j = null, cam = 0, n = 0, combo = 0, dead = 0, rot = 0, land = 0;
  const add = () => { const l = P.at(-1); P.push({ x: l.x + 100 + R() * Math.min(150, 70 + n * 6), w: Math.max(40, 92 - n * 1.900) * (0.85 + R() * 0.3), i: P.length }); };
  add(); add();
  let at = 0, osc;
  return {
    tap() { if (j || dead || hold) return; hold = true; pow = 0; osc = 0; },
    release() {
      if (!hold) return; hold = false;
      if (pow < 0.04) { pow = 0; return; }
      j = { t: 0, from: px, to: px + pow * MAXD, d: 24 + pow * 14, h: 70 + pow * 85 }; sound.sweep(220 + pow * 200, 520 + pow * 500, 0.18, 0.14, "triangle"); k.buzz(12);
    },
    update() {
      land = Math.max(0, land - 0.07);
      if (hold) { pow = Math.min(1, pow + 0.0135); if (++osc % 6 === 0) sound.tone(170 + pow * 420, 0, 0.07, 0.03); }
      if (j) {
        const q = ++j.t / j.d; px = lerp(j.from, j.to, q); py = Math.sin(q * Math.PI) * j.h; rot = q * PI2;
        if (q >= 1) {
          py = 0; rot = 0; j = null; pow = 0;
          const hit = P.findIndex((p) => Math.abs(px - p.x) < p.w / 2 + 5);
          if (hit < 0) { dead = 1; k.shake(9); sound.sweep(420, 60, 0.8, 0.28); k.buzz([40, 40, 80]); setTimeout(k.over, 950); }
          else if (hit > at) {
            const p = P[hit], mid = Math.abs(px - p.x) < 9; combo = mid ? combo + 1 : 0; at = hit; n++; land = 1;
            k.add(mid ? 2 : 1, px - cam, GY - 80, mid ? (combo > 1 ? `Centro ×${combo}` : "¡Centro!") : null); k.burst(px - cam, GY, mid ? "#ffd968" : "#c98bff", mid ? 26 : 10, 14); sound.tone(note(mid ? Math.min(14, 4 + combo * 2) : 2), 0, 0.4, 0.13); k.buzz(mid ? 24 : 10);
            while (P.length < at + 4) add();
          } else land = 0.5;
        }
      } else if (dead) { py -= 9; rot += 0.12; }
      cam = lerp(cam, P[at].x - 80, 0.09);
    },
    draw(g) {
      P.forEach((p, i) => {
        const x = p.x - cam; if (x < -260 || x > W + 260) return;
        const [a, b] = FOIL[p.i % FOIL.length], dip = i === at ? land * 7 : 0, m = g.createLinearGradient(x - p.w / 2, 0, x + p.w / 2, 0); m.addColorStop(0, b); m.addColorStop(0.35, a); m.addColorStop(1, b);
        g.fillStyle = m; rr(g, x - p.w / 2, GY + dip, p.w, 560, 6); g.fill(); g.fillStyle = "#ffffff45"; for (let c = x - p.w / 2 + 4; c < x + p.w / 2 - 4; c += 7) g.fillRect(c, GY + dip + 3, 3, 11);
        g.fillStyle = "#fff6d0"; rr(g, x - 9, GY + dip - 1, 18, 4, 2); g.fill(); if (p.w > 40) crown(g, x, GY + 60 + dip, p.w / 210, "#ffe9a8", null);
      });
      const sq = hold ? 1 - pow * 0.32 : 1 - land * 0.18;
      g.save(); g.translate(px - cam, GY - 24 * sq - py + (land * 7)); g.rotate(rot); g.scale(2 - sq, sq); g.shadowColor = "#c98bff"; g.shadowBlur = 16; cardFront(g, 35, 47, true); g.restore();
      if (hold) { const x = px - cam; g.fillStyle = "#0008"; rr(g, x - 34, GY - 92, 68, 9, 5); g.fill(); g.fillStyle = `hsl(${50 - pow * 50} 95% 62%)`; rr(g, x - 34, GY - 92, 68 * pow, 9, 5); g.fill(); }
      if (!n && !hold && !j) k.hint(g, "Mantén pulsado y suelta", 250);
    },
  };
}

// ── 5. El trilero ──
function trilero(k) {
  const CW = 84, CH = 112;
  let round = 0, cards, gold, phase, t, swaps, speed, sw, pick = -1;
  const slots = (n) => (n <= 3 ? [n] : n === 4 ? [2, 2] : n === 5 ? [3, 2] : [3, 3]).flatMap((m, r, a) => Array.from({ length: m }, (_, i) => [W / 2 + (i - (m - 1) / 2) * 108, 320 + (r - (a.length - 1) / 2) * 140]));
  const deal = () => {
    const n = Math.min(6, 3 + Math.floor(round / 3)); cards = slots(n).map(([x, y]) => ({ x, y, f: 1 })); gold = (R() * n) | 0;
    phase = "show"; t = 0; swaps = 3 + round; speed = Math.max(9, 27 - round * 1.700); sw = null; pick = -1;
  };
  deal();
  return {
    tap(x, y) {
      if (phase !== "pick") return;
      const i = cards.findIndex((c) => Math.abs(c.x - x) < CW / 2 + 6 && Math.abs(c.y - y) < CH / 2 + 6); if (i < 0) return;
      pick = i; phase = "open"; t = 0; sound.whoosh();
    },
    update() {
      t++;
      if (phase === "show" && t > 62) { cards.forEach((c) => (c.f = Math.max(0, c.f - 0.09))); if (t > 80) phase = "mix"; }
      else if (phase === "mix") {
        if (!sw) { if (!swaps--) { phase = "pick"; t = 0; return; } const a = (R() * cards.length) | 0, b = (a + 1 + ((R() * (cards.length - 1)) | 0)) % cards.length; sw = { a, b, t: 0, A: { ...cards[a] }, B: { ...cards[b] } }; sound.noise(0.06, 1700, 0.13); }
        const q = ease(++sw.t / speed), arc = Math.sin(q * Math.PI) * 34, { A, B } = sw, dx = B.y - A.y, dy = A.x - B.x, l = Math.hypot(dx, dy) || 1;
        Object.assign(cards[sw.a], { x: lerp(A.x, B.x, q) + (dx / l) * arc, y: lerp(A.y, B.y, q) + (dy / l) * arc }); Object.assign(cards[sw.b], { x: lerp(B.x, A.x, q) - (dx / l) * arc, y: lerp(B.y, A.y, q) - (dy / l) * arc });
        if (sw.t >= speed) { Object.assign(cards[sw.a], { x: B.x, y: B.y }); Object.assign(cards[sw.b], { x: A.x, y: A.y }); sw = null; }
      } else if (phase === "open") {
        cards[pick].f = Math.min(1, cards[pick].f + 0.08);
        if (t === 14) {
          const c = cards[pick];
          if (pick === gold) { round++; k.add(1, c.x, c.y - 76, "¡Ahí estaba!"); k.burst(c.x, c.y, "#ffd968", 50, 20); sound.reveal(4); k.buzz(35); }
          else { k.shake(9); k.flash("#ff3b5c"); sound.sweep(300, 70, 0.6, 0.28, "sawtooth"); k.buzz([50, 40, 80]); }
        }
        if (pick !== gold && t > 26) cards[gold].f = Math.min(1, cards[gold].f + 0.08);
        if (t > 62 && pick === gold) deal(); else if (t === 84 && pick !== gold) k.over();
      }
    },
    draw(g) {
      g.fillStyle = "#12331f"; rr(g, 14, 150, W - 28, 340, 26); g.fill(); g.strokeStyle = "#c9973a"; g.lineWidth = 3; g.stroke(); g.strokeStyle = "#ffffff14"; g.lineWidth = 1.500; rr(g, 24, 160, W - 48, 320, 18); g.stroke();
      cards.forEach((c, i) => {
        const s = Math.cos(c.f * Math.PI); g.save(); g.translate(c.x, c.y); g.shadowColor = "#0009"; g.shadowBlur = 12; g.shadowOffsetY = 5; g.scale(Math.max(0.03, Math.abs(s)) * (cards.length > 3 ? 0.94 : 1), cards.length > 3 ? 0.94 : 1);
        s < 0 ? cardFront(g, CW, CH, i === gold) : cardBack(g, CW, CH); g.restore();
      });
      k.hint(g, phase === "show" ? "Fíjate en la dorada" : phase === "mix" ? "No la pierdas de vista" : phase === "pick" ? "¿Dónde está?" : "", 535, true);
    },
  };
}

// ── 6. Cambio de carril ──
function carril(k) {
  const L = [118, 242], PY = 520;
  let lane = 0, x = L[0], objs = [], v = 4.600, dist = 0, last = 0, dead = 0, t = 0, on = false, streak = 0;
  const row = () => {
    const bad = (R() * 2) | 0, p = R();
    if (p < 0.62) objs.push({ l: bad, y: -160, cut: 1 }, ...(R() < 0.72 ? [{ l: 1 - bad, y: -160 }] : [])); else objs.push({ l: bad, y: -160 }, { l: bad, y: -206 }, { l: bad, y: -252 });
    last = p < 0.62 ? 128 + v * 9 : 215 + v * 7;
  };
  return {
    tap() { if (dead) return; on = true; lane = 1 - lane; sound.sweep(300, 480, 0.07, 0.08, "triangle"); k.buzz(6); },
    update() {
      t++; if (!on) return;
      if (dead) { v *= 0.93; dist += v; objs.forEach((o) => (o.y += v)); return; }
      v = Math.min(10.500, 4.600 + dist / 5200); dist += v; last -= v; if (last <= 0) row();
      x = lerp(x, L[lane], 0.36);
      for (const o of objs) {
        o.y += v; if (o.done || Math.abs(o.y - PY) > (o.cut ? 34 : 38) || Math.abs(x - L[o.l]) > (o.cut ? 38 : 50)) continue;
        o.done = 1;
        if (o.cut) { dead = 1; k.shake(15); k.flash("#ff3b5c"); sound.noise(0.2, 3500, 0.4); sound.sweep(260, 50, 0.6, 0.3, "sawtooth"); k.burst(x, PY, "#ffd968", 45, 12); k.buzz([60, 30, 90]); setTimeout(k.over, 1000); }
        else { o.got = 1; streak++; k.add(1, x, PY - 44); k.burst(x, PY - 10, "#8fdcff", 9, 8); sound.tone(note(streak % 15), 0, 0.2, 0.09); }
      }
      for (const o of objs) if (!o.cut && !o.got && o.y > PY + 60) { if (!o.miss) streak = 0; o.miss = 1; }
      objs = objs.filter((o) => o.y < H + 200);
    },
    draw(g) {
      g.fillStyle = "#130a22"; rr(g, 56, -300, 248, H + 600, 0); g.fill();
      for (const e of [56, 302]) { g.fillStyle = "#a24bf5"; g.fillRect(e, -300, 2, H + 600); g.fillStyle = "#a24bf522"; g.fillRect(e - 5, -300, 12, H + 600); }
      g.fillStyle = "#ffffff24"; for (let i = -5; i < 15; i++) g.fillRect(W / 2 - 2, i * 64 + (dist % 64), 4, 32);
      g.fillStyle = "#ffffff0d"; for (let i = 0; i < 9; i++) { const y = (i * 97 + dist * 1.500) % (H + 90) - 90; g.fillRect([20, 336, 38, 322][i % 4], y, 2, 60); }
      for (const o of objs) {
        if (o.got) continue; const ox = L[o.l];
        if (!o.cut) { dust(g, ox, o.y, 17, t); continue; }
        const a = 0.32 + Math.abs(Math.sin(t / 7 + o.y / 90)) * 0.42; g.save(); g.translate(ox, o.y); g.shadowColor = "#ff3b5c"; g.shadowBlur = 14;
        for (const s of [1, -1]) { g.save(); g.rotate(s * a); g.fillStyle = "#e8edf5"; g.beginPath(); g.moveTo(-5, 4); g.lineTo(0, 40); g.lineTo(5, 4); g.fill(); g.strokeStyle = "#ff4d6a"; g.lineWidth = 6; g.beginPath(); g.arc(0, -17, 9.500, 0, PI2); g.stroke(); g.fillStyle = "#ff4d6a"; g.fillRect(-3, -8, 6, 14); g.restore(); }
        g.fillStyle = "#8b93a1"; g.beginPath(); g.arc(0, 4, 4, 0, PI2); g.fill(); g.restore();
      }
      if (!dead) { g.save(); g.translate(x, PY); g.rotate((L[lane] - x) * 0.006); g.shadowColor = "#c98bff"; g.shadowBlur = 20; cardFront(g, 48, 64, true); g.restore(); }
      else for (const s of [-1, 1]) { g.save(); g.translate(x + s * 14, PY + 6); g.rotate(s * 0.35); rr(g, s < 0 ? -30 : 0, -34, 30, 68, 0); g.clip(); cardFront(g, 48, 64, true); g.restore(); }
      if (!on) k.hint(g, "Toca para cambiar de carril", 300);
    },
  };
}

export const GAMES = {
  torre: { short: "Torre", name: "Torre de sobres", how: "Toca para soltar cada sobre. Lo que sobresale se corta. Si lo clavas, suma el doble.", make: torre, tint: "#a24bf5" },
  caja: { short: "Caja", name: "Caja fuerte", how: "Toca justo cuando la aguja pase por la marca dorada. Cada acierto cambia el sentido.", make: caja, tint: "#e0a93c" },
  corona: { short: "Corona", name: "Corona voladora", how: "Cada toque hace saltar la corona. Pasa entre las columnas sin rozarlas.", make: corona, tint: "#35a0ff" },
  salto: { short: "Salto", name: "De sobre en sobre", how: "Mantén pulsado para coger fuerza y suelta para saltar. En el centro suma el doble.", make: salto, tint: "#2bd473" },
  trilero: { short: "Trilero", name: "El trilero", how: "Mira dónde está la carta dorada, síguela mientras se mezcla y tócala.", make: trilero, tint: "#3fae6a" },
  carril: { short: "Carril", name: "Cambio de carril", how: "Toca para cambiar de lado. Coge el polvo y esquiva las tijeras.", make: carril, tint: "#ff4d6a" },
};

// ── Motor ──
export function play(canvas, key, { onScore, onOver }) {
  const g = canvas.getContext("2d"), info = GAMES[key];
  let score = 0, parts = [], pops = [], shake = 0, flash = null, slow = 1, slowT = 0, over = false, acc = 0, last = performance.now(), frame = 0;
  const fit = () => { const d = Math.min(2.500, devicePixelRatio); canvas.width = canvas.clientWidth * d; canvas.height = canvas.clientHeight * d; };
  fit(); const ro = new ResizeObserver(fit); ro.observe(canvas);
  const k = {
    add(n, x, y, txt) { score += n; onScore(score); if (x !== undefined) k.pop(x, y, txt || `+${n}`, !txt); },
    pop: (x, y, txt, small) => pops.push({ x: clamp(x, 60, W - 60), y, txt, l: 1, small }),
    burst(x, y, c, n, spread = 0) { for (let i = 0; i < n && parts.length < 320; i++) { const a = R() * PI2, v = 1 + R() * 6; parts.push({ x: x + (R() - 0.5) * 2 * spread, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 1, l: 1, d: 0.02 + R() * 0.03, s: 1.500 + R() * 3, c: R() > 0.3 ? c : "#fff" }); } },
    shake: (n) => (shake = Math.max(shake, n)), flash: (c) => (flash = { c, l: 1 }), slow: (n) => { slow = n; slowT = 90; }, buzz: (p) => navigator.vibrate?.(p),
    hint(g, txt, y, still) { if (!txt) return; g.save(); g.globalAlpha = still ? 1 : 0.7 + Math.sin(frame / 16) * 0.3; g.font = "500 19px Outfit, sans-serif"; g.textAlign = "center"; g.fillStyle = "#fff"; g.shadowColor = "#000"; g.shadowBlur = 8; g.fillText(txt, W / 2, y); g.restore(); },
    over() { if (over) return; over = true; onOver(score); },
  };
  const game = info.make(k);
  const at = (e) => { const r = canvas.getBoundingClientRect(), s = Math.min(r.width / W, r.height / H); return [(e.clientX - r.left - (r.width - W * s) / 2) / s, (e.clientY - r.top - (r.height - H * s) / 2) / s]; };
  const down = (e) => { e.preventDefault(); if (!over) { sound.ctx(); game.tap?.(...at(e)); } }, up = () => game.release?.();
  const key_ = (e) => { if (e.code !== "Space" || over) return; e.preventDefault(); if (e.repeat) return; e.type === "keydown" ? game.tap?.(W / 2, H / 2) : up(); };
  canvas.addEventListener("pointerdown", down); addEventListener("pointerup", up); addEventListener("pointercancel", up); addEventListener("keydown", key_); addEventListener("keyup", key_);

  function step() {
    frame++; if (slowT && !--slowT) slow = 1;
    game.update();
    for (const p of parts) { p.x += p.vx; p.y += p.vy; p.vy += 0.16; p.vx *= 0.98; p.l -= p.d; } parts = parts.filter((p) => p.l > 0);
    for (const p of pops) { p.y -= 0.9; p.l -= 0.02; } pops = pops.filter((p) => p.l > 0);
    shake *= 0.88; if (flash && (flash.l -= 0.06) <= 0) flash = null;
  }
  function paint() {
    const cw = canvas.width, ch = canvas.height, s = Math.min(cw / W, ch / H), ox = (cw - W * s) / 2, oy = (ch - H * s) / 2;
    g.setTransform(1, 0, 0, 1, 0, 0);
    const b = g.createRadialGradient(cw / 2, ch * 0.4, 0, cw / 2, ch * 0.4, ch * 0.8); b.addColorStop(0, "#23123f"); b.addColorStop(1, "#080510"); g.fillStyle = b; g.fillRect(0, 0, cw, ch);
    g.globalAlpha = 0.16; g.fillStyle = info.tint; g.beginPath(); g.moveTo(0, 0); g.lineTo(cw * 0.5, 0); g.lineTo(0, ch * 0.45); g.fill(); g.beginPath(); g.moveTo(cw, ch); g.lineTo(cw * 0.45, ch); g.lineTo(cw, ch * 0.5); g.fill(); g.globalAlpha = 1;
    g.setTransform(s, 0, 0, s, ox + (R() - 0.5) * shake * s, oy + (R() - 0.5) * shake * s);
    g.save(); game.draw(g); g.restore(); g.shadowBlur = 0; g.globalAlpha = 1;
    for (const p of parts) { g.globalAlpha = p.l; g.fillStyle = p.c; g.beginPath(); g.moveTo(p.x, p.y - p.s * 1.700); g.lineTo(p.x + p.s * 0.6, p.y); g.lineTo(p.x, p.y + p.s * 1.700); g.lineTo(p.x - p.s * 0.6, p.y); g.fill(); }
    g.textAlign = "center"; for (const p of pops) { const z = 1 + Math.max(0, p.l - 0.85) * 3; g.globalAlpha = Math.min(1, p.l * 2); g.font = `${(p.small ? 22 : 25) * z}px Marcellus, serif`; g.fillStyle = p.small ? "#fff" : "#ffe08a"; g.shadowColor = "#000"; g.shadowBlur = 7; g.fillText(p.txt, p.x, p.y); g.shadowBlur = 0; }
    g.globalAlpha = 1; if (flash) { g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = flash.l * 0.4; g.fillStyle = flash.c; g.fillRect(0, 0, cw, ch); g.globalAlpha = 1; }
  }
  let raf = requestAnimationFrame(function loop(now) {
    if (!canvas.isConnected) return stop();
    raf = requestAnimationFrame(loop);
    acc += Math.min(100, now - last) * slow; last = now;
    while (acc >= 1000 / 60) { acc -= 1000 / 60; step(); }
    paint();
  });
  function stop() { cancelAnimationFrame(raf); ro.disconnect(); removeEventListener("pointerup", up); removeEventListener("pointercancel", up); removeEventListener("keydown", key_); removeEventListener("keyup", key_); canvas.removeEventListener("pointerdown", down); }
  return { stop };
}

// ── Portadas ──
const C = "M12 62L2 18l27 17L50 2l21 33 27-17-10 44c-25-7-51-7-76 0z", cr = (x, y, s, f = "#f0c968") => `<path transform="translate(${x - 50 * s} ${y - 33 * s})scale(${s})" d="${C}" fill="${f}"/>`;
const pk = (x, y, w, i, r = 0) => `<g transform="rotate(${r} ${x + w / 2} ${y + 11})"><rect x="${x}" y="${y}" width="${w}" height="21" rx="3" fill="url(#f${i})"/><path d="M${x + 5} ${y}v21M${x + w - 5} ${y}v21" stroke="#fff" stroke-opacity=".35" stroke-width="7" stroke-dasharray="2 3"/>${cr(x + w / 2, y + 10.500, 0.15, "#ffe9a8")}</g>`;
const cardS = (x, y, r, gold, s = 1) => `<g transform="translate(${x} ${y})rotate(${r})scale(${s})"><rect x="-21" y="-28" width="42" height="56" rx="5" fill="${gold ? "url(#f1)" : "#0a0810"}" stroke="${gold ? "#fff0b0" : "#c98bff"}" stroke-width="1.500"/><rect x="-17" y="-24" width="34" height="48" rx="3" fill="${gold ? "#5e3904" : "url(#f0)"}"/>${cr(0, 0, 0.24, gold ? "#ffe08a" : "#e0b95c")}</g>`;
const spark = (x, y, s, c = "#fff") => `<path d="M${x} ${y - s}Q${x} ${y} ${x + s} ${y}Q${x} ${y} ${x} ${y + s}Q${x} ${y} ${x - s} ${y}Q${x} ${y} ${x} ${y - s}" fill="${c}"/>`;
const ART = {
  torre: () => pk(46, 158, 108, 0) + pk(48, 136, 104, 1) + pk(52, 114, 98, 2) + pk(52, 92, 92, 3) + pk(55, 70, 86, 4) + pk(74, 26, 82, 0, -7) + pk(150, 104, 24, 1, 38) + spark(40, 62, 9, "#ffe08a") + spark(166, 60, 6),
  caja: () => `<circle cx="100" cy="100" r="74" fill="#2a1d47" stroke="#a884e0" stroke-width="3"/><circle cx="100" cy="100" r="56" fill="none" stroke="#0b0615" stroke-width="17"/><path d="M137 58A56 56 0 0 1 155 90" stroke="#f0c968" stroke-width="13" fill="none" stroke-linecap="round"/><path d="M100 100L144 72" stroke="#fff" stroke-width="5" stroke-linecap="round"/><circle cx="100" cy="100" r="31" fill="url(#f0)" stroke="#d8c0ff" stroke-width="2"/>${cr(100, 99, 0.34)}${Array.from({ length: 12 }, (_, i) => `<circle cx="${100 + 68 * Math.cos(i * 0.5236)}" cy="${100 + 68 * Math.sin(i * 0.5236)}" r="2" fill="#c9b2ee"/>`).join("")}${spark(158, 62, 11, "#ffe08a")}`,
  corona: () => `<g fill="url(#f0)"><rect x="24" y="-10" width="32" height="66"/><rect x="24" y="142" width="32" height="70"/><rect x="142" y="-10" width="32" height="96"/><rect x="142" y="168" width="32" height="40"/></g><g fill="#c98bff"><rect x="19" y="48" width="42" height="12" rx="3"/><rect x="19" y="140" width="42" height="12" rx="3"/><rect x="137" y="78" width="42" height="12" rx="3"/><rect x="137" y="164" width="42" height="12" rx="3"/></g><path d="M20 118Q60 66 96 98" stroke="#ffe08a" stroke-width="3" stroke-dasharray="2 8" stroke-linecap="round" fill="none"/><g transform="rotate(-14 104 98)">${cr(104, 98, 0.52)}</g>${spark(84, 52, 7)}${spark(124, 138, 6, "#ffe08a")}`,
  salto: () => `<rect x="14" y="138" width="54" height="80" rx="4" fill="url(#f0)"/><rect x="92" y="150" width="34" height="80" rx="4" fill="url(#f2)"/><rect x="150" y="126" width="44" height="90" rx="4" fill="url(#f3)"/><g fill="#fff6d0"><rect x="32" y="136" width="18" height="4" rx="2"/><rect x="101" y="148" width="16" height="4" rx="2"/><rect x="163" y="124" width="18" height="4" rx="2"/></g><path d="M41 112Q104 -14 170 98" stroke="#ffe08a" stroke-width="3" stroke-dasharray="2 9" stroke-linecap="round" fill="none"/>${cardS(108, 60, 24, 1, 0.95)}${spark(172, 108, 10, "#ffe08a")}`,
  trilero: () => `<ellipse cx="100" cy="122" rx="92" ry="66" fill="#12331f" stroke="#c9973a" stroke-width="3"/>${cardS(48, 116, -8, 0, 1.100)}${cardS(152, 116, 8, 0, 1.100)}${cardS(100, 98, 0, 1, 1.250)}<path d="M52 66Q100 22 148 66" stroke="#fff" stroke-opacity=".7" stroke-width="3" fill="none" stroke-linecap="round"/><path d="M140 56L149 67 135 69" stroke="#fff" stroke-opacity=".7" stroke-width="3" fill="none" stroke-linecap="round" stroke-linejoin="round"/>${spark(128, 60, 8, "#ffe08a")}`,
  carril: () => `<path d="M70 -5H130L178 205H22Z" fill="#130a22" stroke="#a24bf5" stroke-width="2.500"/><path d="M100 0V200" stroke="#fff" stroke-opacity=".35" stroke-width="4" stroke-dasharray="16 14"/><g transform="translate(124 66)rotate(8)"><g transform="rotate(22)"><path d="M-5 3L0 40 5 3Z" fill="#e8edf5"/><circle cy="-14" r="9" fill="none" stroke="#ff4d6a" stroke-width="6"/></g><g transform="rotate(-22)"><path d="M-5 3L0 40 5 3Z" fill="#e8edf5"/><circle cy="-14" r="9" fill="none" stroke="#ff4d6a" stroke-width="6"/></g></g>${cardS(68, 142, -7, 1, 1.100)}${spark(80, 78, 13, "#8fdcff")}${spark(84, 40, 9, "#8fdcff")}`,
};
let uid = 0;
export function cover(key) {
  const p = `g${uid++}`, body = ART[key]().replace(/url\(#f/g, `url(#${p}f`);
  return `<svg class="cover" viewBox="0 0 200 200" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><defs>${FOIL.map(([a, b], i) => `<linearGradient id="${p}f${i}" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${a}"/><stop offset="1" stop-color="${b}"/></linearGradient>`).join("")}<radialGradient id="${p}b" cy=".4"><stop offset="0" stop-color="${GAMES[key].tint}" stop-opacity=".75"/><stop offset="1" stop-color="#0c0717"/></radialGradient></defs><rect x="-200" y="-100" width="600" height="400" fill="#0c0717"/><rect x="-60" y="-60" width="320" height="320" fill="url(#${p}b)"/>${body}</svg>`;
}
