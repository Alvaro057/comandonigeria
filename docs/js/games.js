// Los minijuegos diarios (el fijo, Asedio, está en asedio.js). Todos usan un lienzo de 360 × 640 y 60 pasos por segundo,
// así van igual en cualquier móvil. Cada uno recibe "k", con lo que comparten.
import { sound } from "./ui.js";
import { photo } from "./api.js";
import { asedio } from "./asedio.js";
import { fusion } from "./fusion.js";
import { defensa } from "./defensa.js";

export const W = 360, H = 640;
const R = Math.random, PI2 = Math.PI * 2, clamp = (v, a, b) => Math.max(a, Math.min(b, v)), lerp = (a, b, t) => a + (b - a) * t;
const ease = (t) => (t < 0.5 ? 2 * t * t : 1 - (-2 * t + 2) ** 2 / 2);
const CROWN = new Path2D("M12 62L2 18l27 17L50 2l21 33 27-17-10 44c-25-7-51-7-76 0z");
const note = (i) => 262 * 2 ** ([0, 2, 4, 7, 9][i % 5] / 12 + Math.floor(i / 5));

// ── Piezas dibujadas ──
function rr(g, x, y, w, h, r) { g.beginPath(); g.roundRect(x, y, w, h, Math.min(r, w / 2, h / 2)); }
function crown(g, x, y, s, fill = "#f0c968", stroke = "#7a4f0c") { g.save(); g.translate(x - 50 * s, y - 33 * s); g.scale(s, s); g.fillStyle = fill; g.fill(CROWN); if (stroke) { g.strokeStyle = stroke; g.lineWidth = 5; g.lineJoin = "round"; g.stroke(CROWN); } g.restore(); }
// Las cartas del jugador, con su foto y su marco. La elegida es la protagonista.
let CARDS = [], HERO = null, frames = {};
const picture = async (u) => { const i = new Image(); i.src = u; await i.decode(); return i; };
export async function loadCards(list, apart = false) {
  const css = getComputedStyle(document.documentElement);
  const out = await Promise.all(list.map(async (c) => {
    const have = CARDS.find((x) => x.id === c.id); if (have) return have;
    try {
      const u = await photo(c.thumb_path); if (!u) return null; const img = await picture(u);
      frames[c.tier] ??= picture(css.getPropertyValue(`--frame-${c.tier}`).trim().replace(/^url\(["']?|["']?\)$/g, ""));
      const fr = await frames[c.tier], k = document.createElement("canvas"); k.width = 180; k.height = 240; const g = k.getContext("2d", { willReadFrequently: true });
      rr(g, 0, 0, 180, 240, 14); g.fillStyle = "#0b0b0d"; g.fill(); const r = Math.max(158 / img.naturalWidth, 218 / img.naturalHeight), w = img.naturalWidth * r, h = img.naturalHeight * r;
      g.save(); g.beginPath(); g.rect(11, 11, 158, 218); g.clip(); g.drawImage(img, 90 - w / 2, 120 - h / 2, w, h); g.restore();
      if (c.market) { const px = g.getImageData(0, 0, 180, 240), d = px.data; for (let i = 0; i < d.length; i += 4) { d[i] = 255 - d[i]; d[i + 1] = 255 - d[i + 1]; d[i + 2] = 255 - d[i + 2]; } g.putImageData(px, 0, 0); }
      g.drawImage(fr, 0, 0, 180, 240); return { id: c.id, c: k };
    } catch { return null; }
  }));
  if (apart) return out.filter(Boolean); CARDS = out.filter(Boolean); return CARDS.length;
}
export const setHero = (id) => (HERO = id);
// Carta del jugador centrada en el origen. Sin número, la protagonista; con número, otra cualquiera de las suyas
function mine(g, w, h, n) { const c = n === undefined ? CARDS.find((x) => x.id === HERO) || CARDS[0] : CARDS[n % (CARDS.length || 1)]; c ? g.drawImage(c.c, -w / 2, -h / 2, w, h) : cardFront(g, w, h, true); }
// Una loncha de carta: la torre va montando la foto entera, de abajo arriba
const ROWS = 8;
function slab(g, x, y, w, h, n, o) {
  if (w < 1) return; const s = CARDS.length && CARDS[Math.floor(n / ROWS) % CARDS.length].c, sh = 240 / ROWS; g.save(); rr(g, x, y, w, h, 4); g.clip(); g.fillStyle = "#1a0d2e"; g.fillRect(x, y, w, h);
  if (s) { const a = clamp(o, 0, 179); g.drawImage(s, a, 240 - sh * ((n % ROWS) + 1), Math.max(1, Math.min(180 - a, w)), sh, x, y, w, h); } else { const [a, b] = FOIL[n % FOIL.length], k = g.createLinearGradient(0, y, 0, y + h); k.addColorStop(0, a); k.addColorStop(1, b); g.fillStyle = k; g.fillRect(x, y, w, h); if (w > 46) crown(g, x + w / 2, y + h / 2, 0.19, "#ffe9a8", null); }
  g.fillStyle = "#ffffff38"; g.fillRect(x, y, w, 2); g.fillStyle = "#0005"; g.fillRect(x, y + h - 3, w, 3); g.restore(); g.strokeStyle = "#ffffff40"; g.lineWidth = 1; rr(g, x, y, w, h, 4); g.stroke();
}
const FOIL = [["#a24bf5", "#5b1fa0"], ["#f0c14a", "#9a6410"], ["#3a8cff", "#0d3f9e"], ["#2bd473", "#0a6a35"], ["#ff4d6a", "#8c0f28"], ["#35c8ff", "#0f6590"]];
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

// ── 1. Torre de cartas ──
function torre(k) {
  const BH = 30, Y = (n) => H - 96 - n * BH + cam;
  let st = [{ x: 90, w: 180, i: 0, o: 0 }], cur, cam = 0, combo = 0, cuts = [], fall = 0, glow = 0;
  const next = () => { const t = st.at(-1), n = st.length; cur = { x: n % 2 ? -t.w * 0.7 : W - t.w * 0.3, w: t.w, v: (n % 2 ? 1 : -1) * Math.min(6.800, 2.600 + n * 0.085), i: n, o: t.o }; };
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
        st.push({ x: clamp(t.x - grow / 2, 0, W - t.w - grow), w: t.w + grow, i: n, o: Math.max(0, t.o - grow / 2) }); glow = 1; k.add(2, W / 2, y - 14, grow ? "¡Más ancho!" : combo > 1 ? `Clavado ×${combo}` : "Clavado");
        k.burst(t.x + t.w / 2, y + BH / 2, "#ffd968", 14 + combo * 3, t.w / 2); sound.tone(note(Math.min(combo + 2, 14)), 0, 0.5, 0.13); k.buzz(18);
      } else {
        const x = Math.max(cur.x, t.x), w = t.w - Math.abs(off); st.push({ x, w, i: n, o: t.o + Math.max(0, -off) }); combo = 0; k.add(1);
        cuts.push({ x: off > 0 ? t.x + t.w : cur.x, w: Math.abs(off), i: n, o: off > 0 ? t.o + w : t.o, y, vx: Math.sign(off) * 1.500, vy: 0, a: 0, va: Math.sign(off) * 0.06 }); sound.tone(note(1), 0, 0.2, 0.09); sound.noise(0.07, 700, 0.2); k.buzz(8);
      }
      next();
    },
    off: () => (cur ? cur.x - st.at(-1).x : 0),   // para las pruebas
    update() {
      cam = lerp(cam, Math.max(0, (st.length - 9) * BH), 0.1); glow = Math.max(0, glow - 0.04);
      if (cur) { cur.x += cur.v; if ((cur.x < -cur.w * 0.7 && cur.v < 0) || (cur.x > W - cur.w * 0.3 && cur.v > 0)) cur.v *= -1; }
      for (const c of cuts) { c.vy += 0.38; c.y += c.vy; c.x += c.vx; c.a += c.va; } cuts = cuts.filter((c) => c.y < H + 80);
    },
    draw(g) {
      g.fillStyle = "#1b1030"; g.fillRect(-200, Y(0) + BH, W + 400, H); g.fillStyle = "#a24bf566"; g.fillRect(-200, Y(0) + BH, W + 400, 2);
      st.forEach((s, n) => { const y = Y(n); if (y < H + 30) slab(g, s.x, y, s.w, BH - 2, s.i, s.o); });
      if (glow) { const s = st.at(-1), e = (1 - glow) * 26; g.strokeStyle = `rgba(255,217,104,${glow})`; g.lineWidth = 4; rr(g, s.x - e, Y(st.length - 1) - e / 2, s.w + e * 2, BH + e, 8); g.stroke(); }
      if (cur) { g.fillStyle = "#ffffff0c"; g.fillRect(cur.x, Y(st.length) + BH, cur.w, H); slab(g, cur.x, Y(st.length), cur.w, BH - 2, cur.i, cur.o); }
      for (const c of cuts) { g.save(); g.translate(c.x + c.w / 2, c.y + BH / 2); g.rotate(c.a); slab(g, -c.w / 2, -BH / 2, c.w, BH - 2, c.i, c.o); g.restore(); }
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

// ── 3. Carta voladora ──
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
      g.save(); g.translate(X, y); g.rotate(clamp(vy * 0.06, -0.5, 1.300)); g.shadowColor = "#ffc94a"; g.shadowBlur = 18; mine(g, 33, 44, 0); g.restore();
      if (!on) k.hint(g, "Toca para volar", 400);
    },
  };
}

// ── 4. De salto en salto ──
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
      g.save(); g.translate(px - cam, GY - 30 * sq - py + (land * 7)); g.rotate(rot); g.scale(2 - sq, sq); g.shadowColor = "#c98bff"; g.shadowBlur = 16; mine(g, 45, 60); g.restore();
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
        s < 0 ? (i === gold ? mine(g, CW, CH) : cardFront(g, CW, CH, false)) : cardBack(g, CW, CH); g.restore();
      });
      k.hint(g, phase === "show" ? "Fíjate en tu carta" : phase === "mix" ? "No la pierdas de vista" : phase === "pick" ? "¿Dónde está?" : "", 535, true);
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
      if (!dead) { g.save(); g.translate(x, PY); g.rotate((L[lane] - x) * 0.006); g.shadowColor = "#c98bff"; g.shadowBlur = 20; mine(g, 57, 76); g.restore(); }
      else for (const s of [-1, 1]) { g.save(); g.translate(x + s * 14, PY + 6); g.rotate(s * 0.35); rr(g, s < 0 ? -36 : 0, -40, 36, 80, 0); g.clip(); mine(g, 57, 76); g.restore(); }
      if (!on) k.hint(g, "Toca para cambiar de carril", 300);
    },
  };
}

// ── 7. Corta cartas ──
function bomb(g, r, t) {
  g.fillStyle = "#17131f"; g.beginPath(); g.arc(0, 0, r, 0, PI2); g.fill(); g.strokeStyle = "#ff4d6a"; g.lineWidth = 3; g.stroke(); g.fillStyle = "#ffffff30"; g.beginPath(); g.arc(-r * 0.35, -r * 0.4, r * 0.22, 0, PI2); g.fill();
  g.strokeStyle = "#c9a36a"; g.lineWidth = 3; g.beginPath(); g.moveTo(r * 0.5, -r * 0.8); g.quadraticCurveTo(r * 0.8, -r * 1.400, r * 1.200, -r * 1.200); g.stroke(); g.fillStyle = t % 8 < 4 ? "#ffe08a" : "#ff8a3c"; g.beginPath(); g.arc(r * 1.200, -r * 1.200, 5, 0, PI2); g.fill();
  g.strokeStyle = "#ff4d6a"; g.lineWidth = 5; g.lineCap = "round"; const s = r * 0.32; g.beginPath(); g.moveTo(-s, -s); g.lineTo(s, s); g.moveTo(s, -s); g.lineTo(-s, s); g.stroke();
}
const lives = (g, n, max = 3) => { for (let i = 0; i < max; i++) crown(g, W / 2 + (i - (max - 1) / 2) * 34, 138, 0.24, i < n ? "#f0c968" : "#ffffff1c", null); };
function tajo(k) {
  let objs = [], cuts = [], trail = [], life = 3, t = 0, wait = 30, n = 0, dead = 0, swipe = 0, cx = 0, cy = 0, lastCut = 0;
  const toss = (i, b) => { const x = 50 + R() * 260; objs.push({ x, y: H + 60 + i * 26, vx: (W / 2 - x) * 0.007 + (R() - 0.5) * 1.300, vy: -(15.200 + R() * 2.600), a: R() * PI2, va: (R() - 0.5) * 0.12, i: (R() * 60) | 0, b }); };
  const wave = () => { const m = 1 + Math.min(4, (R() * (1.600 + n / 14)) | 0), bad = n > 5 && R() < Math.min(0.62, 0.22 + n / 170); for (let i = 0; i < m; i++) toss(i, false); if (bad) toss(R() * m, true); sound.whoosh(0.15); wait = Math.max(46, 104 - n * 0.55); };
  const end = () => { dead = 1; k.slow(0.4); setTimeout(k.over, 1100); };
  const slash = (x0, y0, x1, y1) => {
    const L = Math.hypot(x1 - x0, y1 - y0) || 1;
    for (const o of objs) {
      if (o.cut || dead) continue;
      const q = clamp(((o.x - x0) * (x1 - x0) + (o.y - y0) * (y1 - y0)) / (L * L), 0, 1);
      if (Math.hypot(o.x - lerp(x0, x1, q), o.y - lerp(y0, y1, q)) > (o.b ? 23 : 37)) continue;
      o.cut = 1;
      if (o.b) { k.shake(20); k.flash("#ff5a3c"); k.burst(o.x, o.y, "#ff8a3c", 90, 12); sound.boom(1.200); k.buzz([90, 40, 160]); end(); return; }
      const d = Math.atan2(y1 - y0, x1 - x0); n++; swipe++; cx = o.x; cy = o.y; lastCut = t; k.add(1);
      for (const s of [-1, 1]) cuts.push({ x: o.x, y: o.y, s, d, a: o.a, va: o.va + s * 0.05, vx: o.vx + Math.cos(d + s * 1.570) * 2.600, vy: o.vy * 0.4 + Math.sin(d + s * 1.570) * 2.600, i: o.i, a0: o.a });
      k.burst(o.x, o.y, FOIL[o.i % FOIL.length][0], 14, 10); sound.noise(0.07, 3200, 0.22); sound.tone(note(Math.min(14, 2 + swipe * 2)), 0, 0.25, 0.1); k.buzz(10);
    }
  };
  const bonus = () => { if (swipe >= 3) { k.add(swipe, cx, cy - 34, `¡${swipe} de un tajo!`); sound.reveal(3); } swipe = 0; };
  return {
    tap(x, y) { trail = [{ x, y, l: 1 }]; swipe = 0; },
    move(x, y) { const p = trail.at(-1); if (p && !dead && Math.hypot(x - p.x, y - p.y) > 3) slash(p.x, p.y, x, y); trail.push({ x, y, l: 1 }); if (trail.length > 16) trail.shift(); },
    release() { bonus(); },
    update() {
      t++; trail.forEach((p) => (p.l -= 0.09)); while (trail.length > 1 && trail[0].l <= 0) trail.shift(); if (swipe && t - lastCut > 16) bonus();
      if (!dead && --wait <= 0) wave();
      for (const o of [...objs, ...cuts]) { o.vy += 0.21; o.x += o.vx; o.y += o.vy; o.a += o.va; }
      for (const o of objs) if (!o.cut && o.vy > 0 && o.y > H + 70) { o.cut = 1; if (!o.b && !dead) { life--; k.shake(7); sound.sweep(240, 90, 0.3, 0.2); k.buzz(40); if (life <= 0) end(); } }
      objs = objs.filter((o) => !o.cut); cuts = cuts.filter((o) => o.y < H + 120);
    },
    draw(g) {
      lives(g, life);
      for (const o of objs) { g.save(); g.translate(o.x, o.y); g.rotate(o.a); if (o.b) bomb(g, 25, t); else mine(g, 60, 80, o.i); g.restore(); }
      for (const c of cuts) { g.save(); g.translate(c.x, c.y); g.rotate(c.a - c.a0 + c.d); g.beginPath(); g.rect(-90, c.s > 0 ? 0 : -90, 180, 90); g.clip(); g.rotate(c.a0 - c.d); mine(g, 60, 80, c.i); g.restore(); }
      if (trail.length > 1) { g.lineCap = "round"; g.shadowColor = "#d29bff"; g.shadowBlur = 14; for (let i = 1; i < trail.length; i++) { const p = trail[i], q = trail[i - 1]; g.globalAlpha = Math.max(0, p.l); g.strokeStyle = "#fff"; g.lineWidth = 1 + 7 * Math.max(0, p.l) * (i / trail.length); g.beginPath(); g.moveTo(q.x, q.y); g.lineTo(p.x, p.y); g.stroke(); } g.globalAlpha = 1; g.shadowBlur = 0; }
      if (!n && t < 220) k.hint(g, "Desliza para cortar", 540);
    },
  };
}

// ── 8. Eco de colores ──
function eco(k) {
  const T = [[0, "#a24bf5", "#3d1a66"], [2, "#f0c14a", "#5c4010"], [4, "#3a8cff", "#12305e"], [7, "#2bd473", "#0c4a28"]], S = 142, G = 12, X0 = W / 2 - S - G / 2, Y0 = 190;
  let seq = [], phase = "show", t = -30, i = 0, lit = [0, 0, 0, 0], at = 0, wrong = -1, wait = 0;
  const beat = () => Math.max(15, 38 - seq.length * 1.500), tone = (q, d = 0.35) => sound.tone(262 * 2 ** (T[q][0] / 12) * (q === 3 ? 1 : 1), 0, d, 0.16, "triangle");
  const more = () => { seq.push((R() * 4) | 0); phase = "show"; t = -26; i = 0; };
  more();
  return {
    tap(x, y) {
      if (phase !== "play") return;
      const c = Math.floor((x - X0 + G / 2) / (S + G)), r = Math.floor((y - Y0 + G / 2) / (S + G)); if (c < 0 || c > 1 || r < 0 || r > 1) return;
      const q = r * 2 + c; lit[q] = 1; wait = 0;
      if (q !== seq[at]) { phase = "end"; wrong = seq[at]; t = 0; k.shake(12); k.flash("#ff3b5c"); sound.sweep(260, 60, 0.6, 0.3, "sawtooth"); k.buzz([60, 40, 90]); setTimeout(k.over, 1500); return; }
      tone(q); k.buzz(10);
      if (++at === seq.length) { phase = "ok"; t = 0; k.add(1, W / 2, Y0 - 22, seq.length % 5 ? null : `¡${seq.length} seguidas!`); k.burst(X0 + c * (S + G) + S / 2, Y0 + r * (S + G) + S / 2, T[q][1], seq.length % 5 ? 20 : 70, 30); if (seq.length % 5 === 0) setTimeout(() => sound.reveal(4), 200); }
    },
    update() {
      t++; lit = lit.map((v) => Math.max(0, v - (phase === "show" ? 0.055 : 0.07)));
      if (phase === "show" && t >= 0 && t % beat() === 0) { if (i < seq.length) { lit[seq[i]] = 1; tone(seq[i++]); } else { phase = "play"; at = 0; wait = 0; } }
      if (phase === "ok" && t > 34) more();
      if (phase === "play" && ++wait > 480) { phase = "end"; wrong = seq[at]; t = 0; sound.sweep(260, 60, 0.6, 0.3); setTimeout(k.over, 1500); }
      if (phase === "end" && t % 18 === 1 && t < 70) lit[wrong] = 1;
    },
    draw(g) {
      T.forEach(([, a, b], q) => {
        const x = X0 + (q % 2) * (S + G), y = Y0 + (q >> 1) * (S + G), l = lit[q], z = l * 5, m = g.createRadialGradient(x + S / 2, y + S / 2, 8, x + S / 2, y + S / 2, S * 0.8);
        m.addColorStop(0, l > 0.05 ? "#fff" : b); m.addColorStop(l > 0.05 ? 0.25 : 0.01, l > 0.05 ? a : b); m.addColorStop(1, l > 0.05 ? a : "#0d0818");
        g.shadowColor = a; g.shadowBlur = l * 40; g.fillStyle = b; rr(g, x - z / 2, y - z / 2, S + z, S + z, 24); g.fill(); g.globalAlpha = 0.35 + l * 0.65; g.fillStyle = m; g.fill(); g.globalAlpha = 1; g.shadowBlur = 0; g.strokeStyle = a; g.lineWidth = 3; g.stroke();
        if (CARDS.length > 3) { g.save(); g.translate(x + S / 2, y + S / 2); g.globalAlpha = 0.62 + l * 0.38; mine(g, 78 + l * 10, 104 + l * 13, q); g.restore(); } else crown(g, x + S / 2, y + S / 2, 0.5 + l * 0.08, l > 0.3 ? "#ffffff" : a, null);
      });
      if (phase === "play") for (let j = 0; j < seq.length && j < 24; j++) { g.fillStyle = j < at ? "#ffe08a" : "#ffffff2a"; g.beginPath(); g.arc(W / 2 + (j - (Math.min(24, seq.length) - 1) / 2) * 13, Y0 + S * 2 + 44, 4, 0, PI2); g.fill(); }
      k.hint(g, phase === "show" ? "Mira y escucha" : phase === "play" ? "Te toca" : phase === "end" ? "Era esta" : "", 560, true);
    },
  };
}

// ── 9. Lluvia de coronas ──
function lluvia(k) {
  const PY = 540;
  let x = W / 2, to = W / 2, objs = [], life = 3, t = 0, wait = 20, n = 0, combo = 0, dead = 0, squash = 0, mag = 0;
  const hurt = (px, py) => { life--; combo = 0; k.shake(11); k.flash("#ff3b5c"); sound.sweep(260, 70, 0.4, 0.25, "sawtooth"); k.buzz([50, 30, 70]); if (life <= 0 && !dead) { dead = 1; k.burst(px, py, "#f0c968", 60, 20); setTimeout(k.over, 1000); } };
  return {
    tap(a) { to = a; }, move(a) { to = a; }, key(dx) { to = clamp(x + dx * 60, 34, W - 34); },
    update() {
      t++; squash = Math.max(0, squash - 0.09); mag = Math.max(0, mag - 1); x = lerp(x, clamp(to, 34, W - 34), 0.28);
      if (dead) { objs.forEach((o) => (o.y += o.v)); return; }
      if (--wait <= 0) {
        const p = R(), sc = Math.min(0.42, 0.14 + n / 320), kind = p < sc ? "cut" : p > 0.965 && n > 12 ? "mag" : p > 0.9 ? "card" : "crown";
        objs.push({ x: clamp(objs.at(-1) ? objs.at(-1).x + (R() - 0.5) * 300 : W / 2, 28, W - 28), y: -40, v: (2.900 + Math.min(4.200, n * 0.026)) * (0.88 + R() * 0.3), kind, i: (R() * 60) | 0, a: R() * 6, va: (R() - 0.5) * 0.08 }); wait = Math.max(15, 46 - n * 0.2);
      }
      for (const o of objs) {
        o.y += o.v; o.a += o.va; if (mag && o.kind !== "cut" && o.y > 120) o.x = lerp(o.x, x, 0.09);
        if (o.y > PY - 22 && o.y < PY + 20 && Math.abs(o.x - x) < (o.kind === "cut" ? 32 : 46)) {
          o.got = 1; squash = 1;
          if (o.kind === "cut") hurt(x, PY); else if (o.kind === "mag") { mag = 360; k.pop(x, PY - 60, "¡Imán!"); sound.reveal(3); }
          else { n++; combo++; const v = o.kind === "card" ? 3 : 1; k.add(v, o.x, PY - 50, v > 1 ? "+3" : combo % 20 === 0 ? `¡${combo} seguidas!` : null); k.burst(o.x, PY - 14, "#ffd968", v > 1 ? 26 : 8, 8); sound.tone(note(combo % 15), 0, 0.22, 0.1); k.buzz(6); }
        } else if (o.y > PY + 60 && !o.lost) { o.lost = 1; if (o.kind === "crown") hurt(o.x, PY); }
      }
      objs = objs.filter((o) => !o.got && o.y < H + 160);
    },
    draw(g) {
      lives(g, life); g.fillStyle = "#170d29"; g.fillRect(-200, PY + 30, W + 400, 500); g.fillStyle = "#a24bf5"; g.fillRect(-200, PY + 30, W + 400, 2);
      for (const o of objs) {
        g.save(); g.translate(o.x, o.y); g.rotate(o.kind === "cut" ? 0 : Math.sin(o.a) * 0.4);
        if (o.kind === "crown") { g.shadowColor = "#ffc94a"; g.shadowBlur = 12; crown(g, 0, 0, 0.4); } else if (o.kind === "card") { g.shadowColor = "#ffe08a"; g.shadowBlur = 18; mine(g, 45, 60, o.i); }
        else if (o.kind === "mag") { g.shadowColor = "#5cc8ff"; g.shadowBlur = 18; g.strokeStyle = "#ff4d6a"; g.lineWidth = 11; g.beginPath(); g.arc(0, 0, 13, 0, Math.PI, true); g.stroke(); g.fillStyle = "#ff4d6a"; g.fillRect(-18.500, 0, 11, 9); g.fillRect(7.500, 0, 11, 9); g.fillStyle = "#fff"; g.fillRect(-18.500, 9, 11, 7); g.fillRect(7.500, 9, 11, 7); }
        else scissors(g, t, o.y);
        g.restore();
      }
      if (mag) { g.strokeStyle = `rgba(92,200,255,${Math.min(1, mag / 60) * 0.6})`; g.lineWidth = 2; for (let i = 0; i < 3; i++) { g.beginPath(); g.arc(x, PY, 40 + ((t * 1.500 + i * 30) % 90), Math.PI, 0); g.stroke(); } }
      if (dead && life <= 0) g.globalAlpha = 0.5;
      g.save(); g.translate(x, PY + 28); g.rotate(clamp((to - x) * 0.003, -0.2, 0.2)); g.scale(1 + squash * 0.1, 1 - squash * 0.14);   // cofre
      const m = g.createLinearGradient(0, -44, 0, 0); m.addColorStop(0, "#a3622a"); m.addColorStop(1, "#4b2509"); g.fillStyle = "#1a0b02"; rr(g, -40, -46, 80, 16, 6); g.fill(); g.fillStyle = "#ffd96855"; g.fillRect(-34, -43, 68, 8);
      g.fillStyle = m; rr(g, -42, -36, 84, 36, 7); g.fill(); g.fillStyle = "#e0a93c"; for (const q of [-42, -5, 33]) g.fillRect(q, -36, 9, 36); g.fillRect(-42, -36, 84, 5); g.fillStyle = "#fff0b0"; g.beginPath(); g.arc(-0.5, -18, 6, 0, PI2); g.fill(); g.restore(); g.globalAlpha = 1;
      if (!n && t < 240) k.hint(g, "Arrastra el cofre", 420);
    },
  };
}
export function scissors(g, t, seed = 0, s = 1) {
  const a = 0.32 + Math.abs(Math.sin(t / 7 + seed / 90)) * 0.42;
  g.save(); g.scale(s, s);
  for (const q of [1, -1]) { g.save(); g.rotate(q * a); g.fillStyle = "#e8edf5"; g.beginPath(); g.moveTo(-5, 4); g.lineTo(0, 36); g.lineTo(5, 4); g.fill(); g.strokeStyle = "#ff4d6a"; g.lineWidth = 6; g.beginPath(); g.arc(0, -17, 9.500, 0, PI2); g.stroke(); g.fillStyle = "#ff4d6a"; g.fillRect(-3, -8, 6, 14); g.restore(); }
  g.fillStyle = "#8b93a1"; g.beginPath(); g.arc(0, 4, 4, 0, PI2); g.fill(); g.restore();
}

// ── 10. Por el filo ──
function zigzag(k) {
  const S = 27, DEEP = 300, BY = 400;
  let tiles = [], set = new Map(), u = 0, v = 0, dir = 0, on = false, dead = 0, fall = 0, n = 0, t = 0, roll = 0, cam = 0, gold = 0, trail = [], turns = 0;
  const put = (a, b, gem) => { const q = { a, b, gem, drop: 0 }; tiles.push(q); set.set(`${a},${b}`, q); };
  for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) put(a, b);
  let ea = 1, eb = 0, ed = 0; put(2, 0); ea = 2;
  const grow = () => { const len = 1 + ((R() * 4) | 0); ed = 1 - ed; for (let i = 0; i < len; i++) { if ((ed ? -1 : 1) * (ea - eb) >= 3) break; ed ? eb++ : ea++; put(ea, eb, R() < 0.17); } };
  while (tiles.length < 46) grow();
  const P = (a, b, h = 0) => [W / 2 + (a - b) * S, BY - ((a + b) * S - cam) * 0.62 - h];
  return {
    tap() { if (dead) return; if (!on) { on = true; return; } dir = 1 - dir; sound.tone(note(++turns % 15), 0, 0.14, 0.08); k.buzz(6); },
    update() {
      t++; if (!on) return; const sp = Math.min(0.105, 0.05 + n * 0.00016);
      if (dead) { fall += 0.5; u += dir ? 0 : 0.03; v += dir ? 0.03 : 0; gold += fall; return; }
      dir ? (v += sp) : (u += sp); roll += sp; cam = lerp(cam, (u + v) * S, 0.12);
      if (Math.floor(u + v) > n) { n = Math.floor(u + v); k.add(1); } trail.push([u, v]); if (trail.length > 16) trail.shift();
      const q = set.get(`${Math.round(u)},${Math.round(v)}`);
      if (!q) { dead = 1; trail = []; k.shake(9); sound.sweep(500, 60, 0.9, 0.28); k.buzz([40, 40, 90]); setTimeout(k.over, 950); return; }
      if (q.gem) { q.gem = 0; const [x, y] = P(u, v, 20); k.add(2, x, y - 24); k.burst(x, y, "#8fdcff", 16, 6); sound.reveal(1); }
      for (const w of tiles) if (w.a + w.b < u + v - 3.500) w.drop += 0.35 + w.drop * 0.08;
      if (tiles[0].drop > 200) { const w = tiles.shift(); set.delete(`${w.a},${w.b}`); } while (tiles.length < 46) grow();
    },
    draw(g) {
      for (const w of [...tiles].sort((p, q) => q.a + q.b - p.a - p.b)) {
        const [x, y] = P(w.a, w.b, -w.drop), h = S * 0.62, D = DEEP, c = ((Math.floor((w.a + w.b) / 14) % 4) + 4) % 4, pal = [["#c98bff", "#6a2bb0", "#3b1766"], ["#ffd968", "#a8741c", "#5e3904"], ["#7ab8ff", "#1d5fc4", "#0d2f6b"], ["#6fe8a4", "#128a48", "#07482a"]][c];
        if (y > H + 260) continue;
        const bd = g.createLinearGradient(0, y, 0, y + D); bd.addColorStop(0, pal[1]); bd.addColorStop(1, "#08051000");
        g.fillStyle = bd; g.beginPath(); g.moveTo(x - S, y); g.lineTo(x, y + h); g.lineTo(x, y + h + D); g.lineTo(x - S, y + D); g.fill();
        const be = g.createLinearGradient(0, y, 0, y + D); be.addColorStop(0, pal[2]); be.addColorStop(1, "#08051000"); g.fillStyle = be; g.beginPath(); g.moveTo(x + S, y); g.lineTo(x, y + h); g.lineTo(x, y + h + D); g.lineTo(x + S, y + D); g.fill();
        g.fillStyle = pal[0]; g.beginPath(); g.moveTo(x, y - h); g.lineTo(x + S, y); g.lineTo(x, y + h); g.lineTo(x - S, y); g.fill();
        if (w.gem) dust(g, x, y - 15 + Math.sin(t / 12 + w.a) * 3, 12, t);
      }
      const coin = (a, b, r, al, dy = 0) => { const [x, y] = P(a, b, 13); g.globalAlpha = al; g.fillStyle = "#f0c14a"; g.beginPath(); g.ellipse(x, y + dy, r, r, 0, 0, PI2); g.fill(); return [x, y + dy]; };
      trail.forEach(([a, b], i) => coin(a, b, 4 + i * 0.3, i / 60)); g.globalAlpha = 1;
      if (dead) g.globalAlpha = Math.max(0, 1 - gold / 420); else { const [sx, sy] = P(u, v, 0); g.fillStyle = "#0006"; g.beginPath(); g.ellipse(sx, sy + 2, 11, 6, 0, 0, PI2); g.fill(); }
      const [x, y] = P(u, v, 13 - gold), m = g.createRadialGradient(x - 4, y - 5, 1, x, y, 13); m.addColorStop(0, "#fff8d8"); m.addColorStop(0.5, "#f0c14a"); m.addColorStop(1, "#8a5a0c");
      g.shadowColor = "#ffc94a"; g.shadowBlur = 14; g.fillStyle = m; g.beginPath(); g.arc(x, y, 12.500, 0, PI2); g.fill(); g.shadowBlur = 0; crown(g, x, y, 0.13 * Math.max(0.3, Math.abs(Math.cos(roll * 2))), "#7a4f0c", null); g.globalAlpha = 1;
      if (!on) k.hint(g, "Toca para girar", 540);
    },
  };
}

export const GAMES = {
  torre: { short: "Torre", name: "Torre de cartas", how: "Toca para soltar cada trozo y monta tus cartas. Lo que sobresale se corta. Un acierto perfecto puntúa doble.", make: torre, tint: "#a24bf5" },
  caja: { short: "Caja", name: "Caja fuerte", how: "Toca justo cuando la aguja pase por la marca dorada. Cada acierto cambia el sentido.", make: caja, tint: "#e0a93c" },
  corona: { short: "Vuelo", name: "Carta voladora", how: "Cada toque hace saltar tu mejor carta. Pasa entre las columnas sin rozarlas.", make: corona, tint: "#35a0ff" },
  salto: { short: "Salto", name: "De salto en salto", how: "Mantén pulsado para coger fuerza y suelta para saltar. Caer en el centro puntúa doble.", make: salto, tint: "#2bd473" },
  trilero: { short: "Trilero", name: "El trilero", how: "Mira dónde está tu carta, síguela mientras se mezcla y tócala.", make: trilero, tint: "#3fae6a" },
  carril: { short: "Carril", name: "Cambio de carril", how: "Toca para cambiar de lado. Coge el polvo y esquiva las tijeras.", make: carril, tint: "#ff4d6a" },
  tajo: { short: "Tajo", name: "Corta cartas", how: "Desliza el dedo para cortar las cartas en el aire. Tres o más de un corte puntúan doble. No toques las bombas.", make: tajo, tint: "#ff7a3c" },
  eco: { short: "Eco", name: "Eco de colores", how: "Mira la secuencia y repítela. Cada ronda tiene un color más y va más rápido.", make: eco, tint: "#3a8cff" },
  lluvia: { short: "Lluvia", name: "Lluvia de coronas", how: "Arrastra el cofre y coge las coronas. Tus cartas valen 3. Esquiva las tijeras.", make: lluvia, tint: "#e0a93c" },
  zigzag: { short: "Filo", name: "Por el filo", how: "Toca para girar y mantén la moneda en el camino.", make: zigzag, tint: "#2bd473" },
  asedio: { short: "Asedio", name: "Asedio al Comando", how: "Arrastra el dedo para moverte: las cartas se lanzan solas. Recoge el polvo, sube de nivel y elige mejoras.", make: (k) => asedio(k, { W, H, R, PI2, clamp, lerp, rr, crown, cardFront, cardBack, dust, scissors, bomb, mine, note }), tint: "#ff3b5c" },
  ztarders: { short: "Ztarders", name: "Ztarders", how: "El casino cerró hace años, pero sus clientes nunca se fueron. Sobrevive a cada ronda, abre salas, compra armas y descubre qué esconde.", own: true, tint: "#a82014" },
  defensa: { short: "Defensa", name: "Defensa del Garito", how: "Pon tus cartas junto al camino para frenar a los enemigos antes de que lleguen al garito. Mejóralas entre oleadas. El mapa cambia cada semana.", make: (k) => defensa(k, { W, H, R, PI2, clamp, lerp, rr, crown, scissors }, SEED), tint: "#2bd48a" },
  fusion: { short: "Fusión", name: "Fusión", how: "Suelta las bolas en el bote. Dos iguales se juntan en una más rara, hasta llegar al Comando. Que no pasen de la raya.", make: (k) => fusion(k, { W, R, clamp, lerp, crown, note }), tint: "#4fb0ff" },
  fusiondia: { short: "Reto", name: "Reto de Fusión", how: "Las bolas de hoy salen en el mismo orden para todo el grupo. Puedes repetir: cuenta tu mejor partida.", make: (k) => fusion(k, { W, R, clamp, lerp, crown, note }, `reto${SEED}`), tint: "#ffb02e" },
};
let SEED = ""; export const setSeed = (d) => (SEED = d);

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
  const down = (e) => { e.preventDefault(); if (!over) { sound.ctx(); game.tap?.(...at(e)); } }, up = () => game.release?.(), move = (e) => { if (!over && (game.hover || e.buttons || e.pointerType === "touch")) game.move?.(...at(e)); };
  const WASD = { KeyA: "ArrowLeft", KeyD: "ArrowRight", KeyW: "ArrowUp", KeyS: "ArrowDown" };
  const key_ = (ev) => { const e = { code: WASD[ev.code] || ev.code, type: ev.type, repeat: ev.repeat, preventDefault: () => ev.preventDefault() }; if (/^Arrow/.test(e.code)) e.preventDefault(); if (game.arrows && !over) game.arrows(e.code, e.type === "keydown"); if (e.type === "keydown" && !over && /^Arrow(Left|Right)$/.test(e.code)) game.key?.(e.code === "ArrowLeft" ? -1 : 1); if (e.code !== "Space" || over) return; e.preventDefault(); if (e.repeat) return; if (game.space) return void (e.type === "keydown" && game.space()); e.type === "keydown" ? game.tap?.(W / 2, H / 2) : up(); };
  canvas.addEventListener("pointerdown", down); addEventListener("pointermove", move); addEventListener("pointerup", up); addEventListener("pointercancel", up); addEventListener("keydown", key_); addEventListener("keyup", key_);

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
  function stop() { cancelAnimationFrame(raf); ro.disconnect(); removeEventListener("pointermove", move); removeEventListener("pointerup", up); removeEventListener("pointercancel", up); removeEventListener("keydown", key_); removeEventListener("keyup", key_); canvas.removeEventListener("pointerdown", down); }
  return { stop };
}

// ── Portadas ──
const C = "M12 62L2 18l27 17L50 2l21 33 27-17-10 44c-25-7-51-7-76 0z", cr = (x, y, s, f = "#f0c968") => `<path transform="translate(${x - 50 * s} ${y - 33 * s})scale(${s})" d="${C}" fill="${f}"/>`;
const pk = (x, y, w, i, r = 0) => `<g transform="rotate(${r} ${x + w / 2} ${y + 11})"><rect x="${x}" y="${y}" width="${w}" height="21" rx="3" fill="url(#f${i})"/><rect x="${x + 3}" y="${y + 3}" width="${w - 6}" height="15" rx="2" fill="none" stroke="#fff0b0" stroke-opacity=".55" stroke-width="1.200"/>${cr(x + w / 2, y + 10.500, 0.15, "#ffe9a8")}</g>`;
const cardS = (x, y, r, gold, s = 1) => `<g transform="translate(${x} ${y})rotate(${r})scale(${s})"><rect x="-21" y="-28" width="42" height="56" rx="5" fill="${gold ? "url(#f1)" : "#0a0810"}" stroke="${gold ? "#fff0b0" : "#c98bff"}" stroke-width="1.500"/><rect x="-17" y="-24" width="34" height="48" rx="3" fill="${gold ? "#5e3904" : "url(#f0)"}"/>${cr(0, 0, 0.24, gold ? "#ffe08a" : "#e0b95c")}</g>`;
const spark = (x, y, s, c = "#fff") => `<path d="M${x} ${y - s}Q${x} ${y} ${x + s} ${y}Q${x} ${y} ${x} ${y + s}Q${x} ${y} ${x - s} ${y}Q${x} ${y} ${x} ${y - s}" fill="${c}"/>`;
const orb = (x, y, r, c, s = 0) => `<g transform="translate(${x} ${y})"><circle r="${r}" fill="${c}"/><circle r="${r * 0.8}" fill="#12081f"/><circle r="${r * 0.8}" fill="${c}" fill-opacity=".45"/>${cr(0, 0, (r * 1.050) / 100, s ? "#ffe08a" : "#ffffffd0")}<ellipse cx="${-r * 0.3}" cy="${-r * 0.52}" rx="${r * 0.36}" ry="${r * 0.16}" fill="#fff" fill-opacity=".45" transform="rotate(-24 ${-r * 0.3} ${-r * 0.52})"/></g>`;
const jar = (o) => `<path d="M34 52V166Q34 184 52 184H148Q166 184 166 166V52" fill="#0a0416a0" stroke="#c98bff" stroke-width="5" stroke-linecap="round"/>${o}`;
const ART = {
  coches: () => `<rect x="-200" y="-100" width="600" height="400" fill="#0d1722"/><path d="M-60 -20H26V104H-60ZM174 -34H260V104H174Z" fill="#5b3426"/><path d="M26 22H56V104H26ZM144 12H174V104H144Z" fill="#6a5536"/><path d="M56 48H76V104H56ZM124 42H144V104H124Z" fill="#46302a"/><g fill="#ffcf87">${[[-6, 4], [10, 4], [10, 26], [-6, 48], [32, 34], [42, 34], [42, 52], [32, 70], [184, -4], [200, 18], [184, 40], [152, 26], [162, 44], [152, 62], [60, 60], [68, 74], [130, 56], [137, 72]].map(([x, y]) => `<rect x="${x}" y="${y}" width="7" height="11"/>`).join("")}</g><path d="M-6 74H22V90H-6Z" fill="#0c0f12" stroke="#ff3b46" stroke-width="2.500"/><path d="M178 66H204V84H178Z" fill="#0c0f12" stroke="#6fe3e0" stroke-width="2.500"/><path d="M-200 200V150L76 104H124L400 150V300H-200Z" fill="#141b22"/><path d="M97 108H103L105 122H95ZM93 132H107L110 152H90Z" fill="#e8d9b0"/><g><path d="M22 128Q24 116 36 115H52Q62 116 64 128V141H22Z" fill="#13294f"/><path d="M28 117H58L55 108H32Z" fill="#0a1117"/><rect x="33" y="103" width="10" height="5" fill="#ff3b46"/><rect x="43" y="103" width="11" height="5" fill="#4f90ff"/><circle cx="43" cy="104" r="22" fill="#4f90ff" opacity=".28"/><path d="M24 127H31V132H24ZM55 127H62V132H55Z" fill="#ff2230"/></g><path d="M58 176Q59 152 70 147L78 128Q80 123 88 122H118Q126 123 128 128L136 147Q147 152 148 176V190H58Z" fill="#d8202c"/><path d="M80 146L86 129H120L126 146Z" fill="#0a1117"/><path d="M64 158H142V168H64Z" fill="#14060a"/><path d="M66 160H140V165H66Z" fill="#ff5a62"/><rect x="84" y="172" width="38" height="11" fill="#f1efe6"/><path d="M84 172H88V183H84Z" fill="#1f4fb0"/><path d="M62 190H82V198H62ZM124 190H144V198H124Z" fill="#050505"/><path d="M103 72L117 90H109V100H97V90H89Z" fill="#ffd23f" stroke="#14181b" stroke-width="3"/>`,
  torreverso: () => `<rect x="-200" y="-100" width="600" height="400" fill="#1c0f38"/><circle cx="100" cy="80" r="120" fill="#4a2060" opacity=".8"/><g fill="#fff">${[[18, 22], [182, 30], [160, 12], [40, 60], [190, 96], [8, 104]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="1.600"/>`).join("")}</g><path d="M8 138L40 116 100 122 98 200 60 212 20 186Z" fill="#5a4048"/><path d="M8 138L40 112 102 120 100 150 58 160 26 156Z" fill="#8fb04e" stroke="#1b1026" stroke-width="3"/><path d="M106 124L150 108 194 126 186 178 140 206 108 196Z" fill="#8a7898"/><path d="M106 124L150 106 194 126 176 152 130 158 104 150Z" fill="#f2e8d0" stroke="#1b1026" stroke-width="3"/><path d="M103 116L98 134 106 144 99 162 105 206" fill="none" stroke="#6ae8ff" stroke-width="5"/><path d="M103 116L98 134 106 144 99 162 105 206" fill="none" stroke="#fff" stroke-width="1.800"/><g stroke="#1b1026" stroke-width="3" stroke-linejoin="round"><path d="M80 136L85 84H119L124 136Z" fill="#5a3a78"/><path d="M93 136V118Q102 106 111 118V136Z" fill="#ffd24a"/><circle cx="102" cy="68" r="36" fill="#ffd24a"/><circle cx="102" cy="68" r="28" fill="#fff6e0"/><path d="M82 36L77 14 90 24 102 6 114 24 127 14 122 36Q102 26 82 36Z" fill="#ffd24a"/></g><path d="M102 68V48M102 68L116 76" stroke="#1b1026" stroke-width="4.500" stroke-linecap="round"/><circle cx="102" cy="68" r="4" fill="#ff4a8a"/><path d="M78 56L92 66 86 80" fill="none" stroke="#1b1026" stroke-width="2.500"/><g transform="translate(36 134)scale(.74)" stroke="#1b1026" stroke-width="3" stroke-linejoin="round"><path d="M-8-28Q-22-26-28-27-18-16-4-12 8-10 12-20 14-30 18-36L8-46Q-1-40-8-28Z" fill="#4fae6a"/><path d="M4-48Q8-58 20-56 34-53 35-46 35-43 30-43L18-41Q10-38 5-42Z" fill="#4fae6a"/><path d="M-2-14L-4 0H6L5-13" fill="#2a6e52"/><circle cx="18" cy="-50" r="3" fill="#ffe04a"/></g><path d="M176 74L152 104H166L150 132 186 98H171L186 74Z" fill="#fff3a0" stroke="#1b1026" stroke-width="3" stroke-linejoin="round"/>`,
  ztarders: () => `<rect x="-200" y="-100" width="600" height="400" fill="#0c0504"/><circle cx="100" cy="74" r="66" fill="#7a120c"/><circle cx="100" cy="74" r="56" fill="#a82014"/><circle cx="82" cy="58" r="11" fill="#8a160e"/><circle cx="121" cy="86" r="15" fill="#8a160e"/><path d="M-60 118H20V92H34V80H42V92H58V118H142V96H156V78H164V96H180V118H260V260H-60Z" fill="#140807"/><g transform="translate(26 140)scale(0.72)" opacity="1"><path d="M-46 74Q-52 30-24 22L-20 6Q-30-34 0-36 30-34 20 6L24 22Q52 30 46 74Z" fill="#070404"/><circle cx="-9" cy="-8" r="4.4" fill="#ff8a1f"/><circle cx="9" cy="-8" r="4.4" fill="#ff8a1f"/><circle cx="-9" cy="-8" r="1.8" fill="#fff3c0"/><circle cx="9" cy="-8" r="1.8" fill="#fff3c0"/><path d="M-10 8L-6 5-3 9 0 5 3 9 6 5 10 8 8 14 4 11 0 15-4 11-8 14Z" fill="#3a0a06"/></g><g transform="translate(174 140)scale(0.72)" opacity="1"><path d="M-46 74Q-52 30-24 22L-20 6Q-30-34 0-36 30-34 20 6L24 22Q52 30 46 74Z" fill="#070404"/><circle cx="-9" cy="-8" r="4.4" fill="#ff8a1f"/><circle cx="9" cy="-8" r="4.4" fill="#ff8a1f"/><circle cx="-9" cy="-8" r="1.8" fill="#fff3c0"/><circle cx="9" cy="-8" r="1.8" fill="#fff3c0"/><path d="M-10 8L-6 5-3 9 0 5 3 9 6 5 10 8 8 14 4 11 0 15-4 11-8 14Z" fill="#3a0a06"/></g><g transform="translate(100 134)scale(1.05)" opacity="1"><path d="M-46 74Q-52 30-24 22L-20 6Q-30-34 0-36 30-34 20 6L24 22Q52 30 46 74Z" fill="#070404"/><circle cx="-9" cy="-8" r="4.4" fill="#ff8a1f"/><circle cx="9" cy="-8" r="4.4" fill="#ff8a1f"/><circle cx="-9" cy="-8" r="1.8" fill="#fff3c0"/><circle cx="9" cy="-8" r="1.8" fill="#fff3c0"/><path d="M-10 8L-6 5-3 9 0 5 3 9 6 5 10 8 8 14 4 11 0 15-4 11-8 14Z" fill="#3a0a06"/></g><path d="M-60 176H260V260H-60Z" fill="#050202"/><text x="100" y="193" text-anchor="middle" font-family="Marcellus, serif" font-size="34" letter-spacing="2" fill="#e8dcc8" stroke="#6a0d08" stroke-width="1">ZTARDERS</text>`,
  defensa: () => `<path d="M30 -10V60H150V112H52V210" fill="none" stroke="#c08cff" stroke-width="40" stroke-linejoin="round"/><path d="M30 -10V60H150V112H52V210" fill="none" stroke="#33264f" stroke-width="34" stroke-linejoin="round"/><path d="M30 -10V60H150V112H52V210" fill="none" stroke="#ffe9a8" stroke-opacity=".5" stroke-width="2" stroke-dasharray="8 9"/>${cardS(90, 27, -6, 1, 0.72)}${cardS(104, 150, 7, 1, 0.95)}${cardS(182, 90, 5, 0, 0.72)}<circle cx="104" cy="150" r="47" fill="none" stroke="#7dffb0" stroke-opacity=".5" stroke-width="2" stroke-dasharray="4 6"/><path d="M104 122L118 110" stroke="#ffe08a" stroke-width="5" stroke-linecap="round"/><g transform="translate(140 62)"><circle r="14" fill="#2a8f5c" stroke="#7dffb8" stroke-width="2"/><circle cx="-5" cy="-2" r="4" fill="#fff"/><circle cx="5" cy="-2" r="4" fill="#fff"/><circle cx="-4" cy="-1" r="2"/><circle cx="6" cy="-1" r="2"/></g><g transform="translate(66 60)rotate(90)"><path d="M-4 2L0 24 4 2Z" fill="#e8edf5" transform="rotate(16)"/><path d="M-4 2L0 24 4 2Z" fill="#e8edf5" transform="rotate(-16)"/><circle cx="-5" cy="-7" r="6" fill="none" stroke="#ff4d6a" stroke-width="4"/><circle cx="6" cy="-7" r="6" fill="none" stroke="#ff4d6a" stroke-width="4"/></g>${spark(126, 100, 9, "#ffe08a")}${spark(160, 160, 7)}`,
  fusion: () => jar(orb(68, 150, 29, "#b05cff") + orb(124, 144, 36, "#ffb02e", 1) + orb(88, 98, 24, "#3f93ff") + orb(142, 90, 17, "#3fd07a") + orb(56, 102, 11, "#b4bcc8")) + orb(104, 30, 17, "#3fd07a") + spark(168, 36, 9, "#ffe08a") + spark(36, 26, 7),
  fusiondia: () => jar(orb(100, 132, 46, "#ff4560", 1) + orb(52, 164, 14, "#3fd07a") + orb(149, 165, 14, "#3f93ff")) + [40, 80, 120, 160].map((x, i) => orb(x, 30, 13, ["#b4bcc8", "#3f93ff", "#3fd07a", "#b05cff"][i])).join("") + spark(150, 74, 9, "#ffe08a"),
  torre: () => pk(46, 158, 108, 0) + pk(48, 136, 104, 1) + pk(52, 114, 98, 2) + pk(52, 92, 92, 3) + pk(55, 70, 86, 4) + pk(74, 26, 82, 0, -7) + pk(150, 104, 24, 1, 38) + spark(40, 62, 9, "#ffe08a") + spark(166, 60, 6),
  caja: () => `<circle cx="100" cy="100" r="74" fill="#2a1d47" stroke="#a884e0" stroke-width="3"/><circle cx="100" cy="100" r="56" fill="none" stroke="#0b0615" stroke-width="17"/><path d="M137 58A56 56 0 0 1 155 90" stroke="#f0c968" stroke-width="13" fill="none" stroke-linecap="round"/><path d="M100 100L144 72" stroke="#fff" stroke-width="5" stroke-linecap="round"/><circle cx="100" cy="100" r="31" fill="url(#f0)" stroke="#d8c0ff" stroke-width="2"/>${cr(100, 99, 0.34)}${Array.from({ length: 12 }, (_, i) => `<circle cx="${100 + 68 * Math.cos(i * 0.5236)}" cy="${100 + 68 * Math.sin(i * 0.5236)}" r="2" fill="#c9b2ee"/>`).join("")}${spark(158, 62, 11, "#ffe08a")}`,
  corona: () => `<g fill="url(#f0)"><rect x="24" y="-10" width="32" height="66"/><rect x="24" y="142" width="32" height="70"/><rect x="142" y="-10" width="32" height="96"/><rect x="142" y="168" width="32" height="40"/></g><g fill="#c98bff"><rect x="19" y="48" width="42" height="12" rx="3"/><rect x="19" y="140" width="42" height="12" rx="3"/><rect x="137" y="78" width="42" height="12" rx="3"/><rect x="137" y="164" width="42" height="12" rx="3"/></g><path d="M20 118Q60 66 96 98" stroke="#ffe08a" stroke-width="3" stroke-dasharray="2 8" stroke-linecap="round" fill="none"/>${cardS(104, 98, -14, 1, 0.9)}${spark(84, 52, 7)}${spark(124, 138, 6, "#ffe08a")}`,
  salto: () => `<rect x="14" y="138" width="54" height="80" rx="4" fill="url(#f0)"/><rect x="92" y="150" width="34" height="80" rx="4" fill="url(#f2)"/><rect x="150" y="126" width="44" height="90" rx="4" fill="url(#f3)"/><g fill="#fff6d0"><rect x="32" y="136" width="18" height="4" rx="2"/><rect x="101" y="148" width="16" height="4" rx="2"/><rect x="163" y="124" width="18" height="4" rx="2"/></g><path d="M41 112Q104 -14 170 98" stroke="#ffe08a" stroke-width="3" stroke-dasharray="2 9" stroke-linecap="round" fill="none"/>${cardS(108, 60, 24, 1, 0.95)}${spark(172, 108, 10, "#ffe08a")}`,
  trilero: () => `<ellipse cx="100" cy="122" rx="92" ry="66" fill="#12331f" stroke="#c9973a" stroke-width="3"/>${cardS(48, 116, -8, 0, 1.100)}${cardS(152, 116, 8, 0, 1.100)}${cardS(100, 98, 0, 1, 1.250)}<path d="M52 66Q100 22 148 66" stroke="#fff" stroke-opacity=".7" stroke-width="3" fill="none" stroke-linecap="round"/><path d="M140 56L149 67 135 69" stroke="#fff" stroke-opacity=".7" stroke-width="3" fill="none" stroke-linecap="round" stroke-linejoin="round"/>${spark(128, 60, 8, "#ffe08a")}`,
  carril: () => `<path d="M70 -5H130L178 205H22Z" fill="#130a22" stroke="#a24bf5" stroke-width="2.500"/><path d="M100 0V200" stroke="#fff" stroke-opacity=".35" stroke-width="4" stroke-dasharray="16 14"/><g transform="translate(124 66)rotate(8)"><g transform="rotate(22)"><path d="M-5 3L0 40 5 3Z" fill="#e8edf5"/><circle cy="-14" r="9" fill="none" stroke="#ff4d6a" stroke-width="6"/></g><g transform="rotate(-22)"><path d="M-5 3L0 40 5 3Z" fill="#e8edf5"/><circle cy="-14" r="9" fill="none" stroke="#ff4d6a" stroke-width="6"/></g></g>${cardS(68, 142, -7, 1, 1.100)}${spark(80, 78, 13, "#8fdcff")}${spark(84, 40, 9, "#8fdcff")}`,
  tajo: () => `<clipPath id="tja"><path d="M-40 -60H60V-14L-40 22Z"/></clipPath><clipPath id="tjb"><path d="M60 -10L-40 26V60H60Z"/></clipPath><g transform="translate(56 78)rotate(-14)"><g clip-path="url(#tja)">${cardS(0, 0, 0, 1, 1.350)}</g></g><g transform="translate(66 98)rotate(-4)"><g clip-path="url(#tjb)">${cardS(0, 0, 0, 1, 1.350)}</g></g>${cardS(146, 58, 20, 0, 1)}<g transform="translate(142 142)"><circle r="25" fill="#17131f" stroke="#ff4d6a" stroke-width="3"/><path d="M-8 -8L8 8M8 -8L-8 8" stroke="#ff4d6a" stroke-width="5" stroke-linecap="round"/><path d="M12 -21Q20 -36 30 -30" stroke="#c9a36a" stroke-width="3" fill="none"/><circle cx="30" cy="-30" r="5" fill="#ffe08a"/></g><path d="M4 150Q80 96 196 14Q96 108 4 150Z" fill="#fff"/>${spark(64, 90, 13, "#ffe08a")}`,
  eco: () => [[0, 0, "#a24bf5"], [1, 0, "#5c4010"], [0, 1, "#12305e"], [1, 1, "#0c4a28"]].map(([a, b, c]) => `<rect x="${28 + a * 76}" y="${28 + b * 76}" width="68" height="68" rx="14" fill="${c}" stroke="${["#d29bff", "#f0c14a", "#3a8cff", "#2bd473"][a + b * 2]}" stroke-width="3"/>${cr(62 + a * 76, 62 + b * 76, 0.3, ["#fff", "#f0c14a", "#3a8cff", "#2bd473"][a + b * 2])}`).join("") + `<circle cx="62" cy="62" r="46" fill="none" stroke="#d29bff" stroke-opacity=".6" stroke-width="3"/><circle cx="62" cy="62" r="58" fill="none" stroke="#d29bff" stroke-opacity=".3" stroke-width="3"/>`,
  lluvia: () => `<g transform="rotate(-12 52 52)">${cr(52, 52, 0.42)}</g><g transform="rotate(14 146 40)">${cr(146, 40, 0.34)}</g>${cardS(104, 88, 10, 1, 0.8)}<g transform="translate(162 104)scale(.8)"><g transform="rotate(22)"><path d="M-5 3L0 36 5 3Z" fill="#e8edf5"/><circle cy="-14" r="9" fill="none" stroke="#ff4d6a" stroke-width="6"/></g><g transform="rotate(-22)"><path d="M-5 3L0 36 5 3Z" fill="#e8edf5"/><circle cy="-14" r="9" fill="none" stroke="#ff4d6a" stroke-width="6"/></g></g><rect x="48" y="138" width="92" height="14" rx="5" fill="#1a0b02"/><rect x="46" y="148" width="96" height="40" rx="7" fill="#7a4518"/><g fill="#e0a93c"><rect x="46" y="148" width="96" height="6"/><rect x="46" y="148" width="9" height="40"/><rect x="89" y="148" width="9" height="40"/><rect x="133" y="148" width="9" height="40"/></g><circle cx="93.500" cy="168" r="6" fill="#fff0b0"/>`,
  zigzag: () => [[0, 0], [1, 0], [2, 0], [2, 1], [2, 2], [2, 3], [3, 3], [4, 3]].reverse().map(([a, b]) => { const x = 82 + (a - b) * 26, y = 172 - (a + b) * 17; return `<path d="M${x - 26} ${y}L${x} ${y + 17}V${y + 90}L${x - 26} ${y + 73}Z" fill="#6a2bb0"/><path d="M${x + 26} ${y}L${x} ${y + 17}V${y + 90}L${x + 26} ${y + 73}Z" fill="#3b1766"/><path d="M${x} ${y - 17}L${x + 26} ${y} ${x} ${y + 17} ${x - 26} ${y}Z" fill="#c98bff"/>`; }).join("") + `<circle cx="134" cy="124" r="14" fill="url(#f1)" stroke="#fff0b0" stroke-width="2"/>${cr(134, 124, 0.15, "#7a4f0c")}${spark(108, 74, 10, "#8fdcff")}`,
  asedio: () => `<circle cx="100" cy="104" r="62" fill="none" stroke="#f0c968" stroke-opacity=".35" stroke-width="3" stroke-dasharray="5 7"/>${cardS(100, 104, 0, 1, 1.150)}${[[30, 40, 130], [172, 44, 225], [26, 158, 50], [176, 160, -50], [100, 18, 180]].map(([x, y, r]) => `<g transform="translate(${x} ${y})rotate(${r + 180})scale(.8)"><g transform="rotate(22)"><path d="M-5 3L0 36 5 3Z" fill="#e8edf5"/><circle cy="-14" r="9" fill="none" stroke="#ff4d6a" stroke-width="6"/></g><g transform="rotate(-22)"><path d="M-5 3L0 36 5 3Z" fill="#e8edf5"/><circle cy="-14" r="9" fill="none" stroke="#ff4d6a" stroke-width="6"/></g></g>`).join("")}<g transform="rotate(20 60 78)"><rect x="52" y="66" width="14" height="20" rx="2" fill="#fff0b0"/></g><g transform="rotate(-30 144 82)"><rect x="137" y="72" width="14" height="20" rx="2" fill="#fff0b0"/></g>${cr(62, 144, 0.2)}${cr(138, 144, 0.2)}`,
};
let uid = 0;
export function cover(key) {
  if (key === "coches" || key === "chapas") return `<img class="cover" src="${key === "chapas" ? "chapas" : "huida/m"}/portada.webp" alt="" decoding="async">`;
  const p = `g${uid++}`, body = ART[key]().replace(/url\(#f/g, `url(#${p}f`);
  return `<svg class="cover" viewBox="0 0 200 200" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><defs>${FOIL.map(([a, b], i) => `<linearGradient id="${p}f${i}" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${a}"/><stop offset="1" stop-color="${b}"/></linearGradient>`).join("")}<radialGradient id="${p}b" cy=".4"><stop offset="0" stop-color="${GAMES[key]?.tint || "#7a4ae0"}" stop-opacity=".75"/><stop offset="1" stop-color="#0c0717"/></radialGradient></defs><rect x="-200" y="-100" width="600" height="400" fill="#0c0717"/><rect x="-60" y="-60" width="320" height="320" fill="url(#${p}b)"/>${body}</svg>`;
}
