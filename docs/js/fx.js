// Efectos de las cartas especiales. En grande se animan; en miniatura
// se dibuja un solo fotograma para no gastar batería.
export const FX = { holo: "Holográfica", cosmos: "Cosmos", prisma: "Prisma", arcoiris: "Arcoíris", diamante: "Diamante", inversa: "Holo inversa",
  rayo: "Eléctrica", fuego: "En llamas", hielo: "Congelada", galaxia: "Galaxia", oro: "Baño de oro", glitch: "Glitch", negro: "Mercado Negro" };
export const FOILS = new Set(["holo", "cosmos", "prisma", "arcoiris", "diamante", "inversa", "negro"]);   // acabados de brillo (CSS); el resto se dibuja
export const FX_COLOR = { holo: "#7fe9ff", cosmos: "#9d8bff", prisma: "#8ff0ff", arcoiris: "#ff8be6", diamante: "#e8f6ff", inversa: "#c9d6ff",
  rayo: "#ffe94d", fuego: "#ff8a2b", hielo: "#a8e8ff", galaxia: "#b48bff", oro: "#ffd25e", glitch: "#ff3df0", negro: "#7dffd8" };

const W = 240, H = 320, R = Math.random;
const sprites = {};
function sprite(color) {
  if (sprites[color]) return sprites[color];
  const c = document.createElement("canvas"); c.width = c.height = 64;
  const g = c.getContext("2d"), r = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  r.addColorStop(0, color); r.addColorStop(0.35, color + "99"); r.addColorStop(1, color + "00");
  g.fillStyle = r; g.fillRect(0, 0, 64, 64);
  return (sprites[color] = c);
}
const dot = (g, color, x, y, s, a) => { g.globalAlpha = Math.max(0, Math.min(1, a)); g.drawImage(sprite(color), x - s, y - s, s * 2, s * 2); };
const star = (g, x, y, s) => { g.beginPath(); g.moveTo(x, y - s); g.quadraticCurveTo(x, y, x + s, y); g.quadraticCurveTo(x, y, x, y + s); g.quadraticCurveTo(x, y, x - s, y); g.quadraticCurveTo(x, y, x, y - s); g.fill(); };

const make = {
  rayo(g) {
    let bolts = [], next = 0;
    const bolt = () => {
      const e = (R() * 4) | 0, p = [[R() * W, 0], [W, R() * H], [R() * W, H], [0, R() * H]], a = p[e], b = p[(e + 1 + ((R() * 3) | 0)) % 4], pts = [a], n = 11;
      for (let i = 1; i < n; i++) { const k = i / n; pts.push([a[0] + (b[0] - a[0]) * k + (R() - 0.5) * 44, a[1] + (b[1] - a[1]) * k + (R() - 0.5) * 44]); }
      pts.push(b); const forks = [3, 6].map((i) => { const f = [pts[i]]; for (let j = 0; j < 4; j++) { const l = f[j]; f.push([l[0] + (R() - 0.5) * 48, l[1] + (R() - 0.3) * 38]); } return f; });
      return { lines: [pts, ...forks], l: 1 };
    };
    const ps = Array.from({ length: 34 }, () => ({ x: R() * W, y: R() * H, w: R() * 6 }));
    return (t) => {
      g.globalCompositeOperation = "lighter"; g.lineJoin = "round";
      if (t >= next) { bolts.push(bolt()); if (R() > 0.5) bolts.push(bolt()); next = t + 14 + R() * 60; }
      if (t === 0 || (t > 39 && t < 61 && !bolts.length)) bolts.push(bolt());
      bolts = bolts.filter((b) => b.l > 0);
      for (const b of bolts) {
        const a = b.l * (0.6 + R() * 0.4); b.l -= 0.055;
        for (const [w, c, k] of [[11, "#3a6bff", 0.25], [5, "#7fb4ff", 0.5], [1.800, "#fffde0", 1]]) { g.strokeStyle = c; b.lines.forEach((l, i) => { g.globalAlpha = a * k * (i ? 0.6 : 1); g.lineWidth = i ? w * 0.55 : w; g.beginPath(); l.forEach((q, j) => (j ? g.lineTo(...q) : g.moveTo(...q))); g.stroke(); }); }
        if (b.l > 0.85) { g.globalAlpha = 0.16; g.fillStyle = "#9ec4ff"; g.fillRect(0, 0, W, H); }
      }
      for (const p of ps) { p.x += (R() - 0.5) * 3; p.y += (R() - 0.5) * 3; dot(g, "#ffe94d", p.x, p.y, 2.400, Math.abs(Math.sin(t / 7 + p.w)) ** 3); }
    };
  },
  fuego(g) {
    const born = (p = {}) => { const e = R() < 0.42, side = R() < 0.5; return Object.assign(p, { x: e ? (side ? R() * 22 : W - R() * 22) : R() * W, y: H + 14 - (e ? R() * H * 0.45 : 0), v: 1 + R() * 1.8, s: 12 + R() * 22, l: 1, d: 0.013 + R() * 0.016, w: R() * 6 }); };
    const ps = Array.from({ length: 120 }, () => { const p = born(); p.l = R(); p.y -= (1 - p.l) * 80; return p; });
    const em = Array.from({ length: 26 }, () => ({ x: R() * W, y: R() * H, v: 0.6 + R() * 1.500, w: R() * 6 }));
    return (t) => {
      g.globalCompositeOperation = "lighter";
      for (const p of ps) {
        p.y -= p.v; p.x += Math.sin(t / 14 + p.w) * 0.55; p.l -= p.d; if (p.l <= 0) born(p);
        dot(g, p.l > 0.72 ? "#ffd873" : p.l > 0.4 ? "#ff7d1f" : "#c9200a", p.x, p.y, p.s * (0.35 + p.l * 0.75), p.l * 0.55);
      }
      for (const e of em) { e.y -= e.v; e.x += Math.sin(t / 20 + e.w) * 0.7; if (e.y < 0) { e.y = H; e.x = R() * W; } dot(g, "#ffb347", e.x, e.y, 2.600, 0.5 + 0.5 * Math.sin(t / 5 + e.w)); }
    };
  },
  hielo(g) {
    const ps = Array.from({ length: 60 }, () => ({ x: R() * W, y: R() * H, v: 0.25 + R() * 0.9, s: 1.500 + R() * 3.500, w: R() * 6 }));
    return (t) => {
      for (const p of ps) { p.y += p.v; p.x += Math.sin(t / 40 + p.w) * 0.35; if (p.y > H + 5) { p.y = -5; p.x = R() * W; } dot(g, "#ffffff", p.x, p.y, p.s, 0.85); }
      g.fillStyle = "#fff";
      for (let i = 0; i < 6; i++) { g.globalAlpha = Math.max(0, Math.sin(t / 26 + i * 1.9)); star(g, [18, 222, 30, 212, 120, 226][i], [40, 70, 270, 296, 306, 180][i], 9); }
    };
  },
  galaxia(g) {
    const ps = Array.from({ length: 80 }, () => ({ x: R() * W, y: R() * H, s: 0.8 + R() * 2.200, w: R() * 6, f: 14 + R() * 30, big: R() < 0.14 }));
    let sh = null;
    return (t) => {
      for (const p of ps) {
        p.x += 0.1; p.y -= 0.05; if (p.x > W) p.x = 0; if (p.y < 0) p.y = H;
        const a = 0.35 + 0.65 * Math.abs(Math.sin(t / p.f + p.w));
        if (p.big) { g.globalAlpha = a; g.fillStyle = "#fff"; star(g, p.x, p.y, 8 * a); dot(g, "#c79bff", p.x, p.y, 9, a * 0.6); } else dot(g, "#ffffff", p.x, p.y, p.s, a);
      }
      if (!sh && R() < 0.012) sh = { x: R() * W * 0.5, y: R() * H * 0.35, l: 1 };
      if (sh) { sh.x += 6; sh.y += 3.500; sh.l -= 0.03; const q = g.createLinearGradient(sh.x, sh.y, sh.x - 55, sh.y - 32); q.addColorStop(0, "#fff"); q.addColorStop(1, "#b48bff00"); g.globalAlpha = Math.max(0, sh.l); g.strokeStyle = q; g.lineWidth = 2; g.beginPath(); g.moveTo(sh.x, sh.y); g.lineTo(sh.x - 55, sh.y - 32); g.stroke(); if (sh.l <= 0) sh = null; }
    };
  },
  oro(g) {
    const ps = Array.from({ length: 55 }, () => ({ x: R() * W, y: R() * H, v: 0.2 + R() * 0.7, s: 1.500 + R() * 2.500, w: R() * 6 }));
    return (t) => {
      g.globalCompositeOperation = "lighter";
      for (const p of ps) { p.y -= p.v; p.x += Math.sin(t / 30 + p.w) * 0.3; if (p.y < -4) { p.y = H + 4; p.x = R() * W; } dot(g, "#ffd968", p.x, p.y, p.s, 0.35 + 0.65 * Math.abs(Math.sin(t / 16 + p.w))); }
      g.fillStyle = "#fffbe0";
      for (let i = 0; i < 5; i++) { g.globalAlpha = Math.max(0, Math.sin(t / 22 + i * 2.300)); star(g, [40, 200, 120, 60, 190][i], [60, 40, 200, 260, 240][i], 12); }
    };
  },
  glitch(g, src) {
    let tint;
    const prep = () => ["#ff0040", "#00fff0"].map((c) => {
      const k = document.createElement("canvas"); k.width = W; k.height = H; const q = k.getContext("2d");
      cover(q, src()); q.globalCompositeOperation = "multiply"; q.fillStyle = c; q.fillRect(0, 0, W, H); return k;
    });
    let cut = [], until = 0, off = 3;
    return (t) => {
      const s = src(); if (!s) return;
      tint ??= prep();
      if (t > until) {
        const hard = t < 2 || R() < 0.45; off = hard ? 4 + R() * 8 : 2.500; until = t + (hard ? 4 + R() * 8 : 16 + R() * 40);
        cut = hard ? Array.from({ length: 5 }, () => [R() * H, 6 + R() * 26, (R() - 0.5) * 60]) : [];
      }
      g.globalAlpha = 1; g.fillStyle = "#000"; g.fillRect(0, 0, W, H);
      g.globalCompositeOperation = "lighter"; g.drawImage(tint[0], -off, 0); g.drawImage(tint[1], off, 0);
      g.globalCompositeOperation = "source-over";
      for (const [y, h, d] of cut) g.drawImage(g.canvas, 0, y, W, h, d, y, W, h);
      g.fillStyle = "#0004"; for (let y = (t * 0.4) % 4; y < H; y += 4) g.fillRect(0, y, W, 1.500);
      if (cut.length) { g.globalAlpha = 0.7; g.fillStyle = R() < 0.5 ? "#00fff0" : "#ff2bd6"; g.fillRect(R() * W * 0.6, R() * H, 30 + R() * 90, 3); }
    };
  },
};
function cover(g, s) {
  const w = s.naturalWidth || s.width, h = s.naturalHeight || s.height, k = Math.max(W / w, H / h);
  g.drawImage(s, (W - w * k) / 2, (H - h * k) / 2, w * k, h * k);
}

export function startFx(cv, live) {
  cv.width = W; cv.height = H;
  const g = cv.getContext("2d");
  const src = () => { const i = cv.parentElement.querySelector("img, canvas:not(.fx)"); return i && (i.tagName === "CANVAS" || (i.complete && i.naturalWidth)) ? i : null; };
  const step = make[cv.dataset.fx](g, src);
  const paint = (t) => { g.globalCompositeOperation = "source-over"; g.globalAlpha = 1; g.clearRect(0, 0, W, H); step(t); };
  let t = 0, last = 0;
  if (!live) {
    const once = () => { if (!cv.isConnected) return; if (cv.dataset.fx === "glitch" && !src()) return setTimeout(once, 250); paint(40 + R() * 20); };
    return once();
  }
  const slot = cv.closest(".slot");
  (function loop(now) {
    if (!cv.isConnected) return;
    requestAnimationFrame(loop);
    if (now - last < 15 || (slot && !slot.classList.contains("up"))) return;   // máx. 60 fps
    last = now; paint(++t);
  })(performance.now());
}
