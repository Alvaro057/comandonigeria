// Ztarders: la oscuridad y lo que la abre. La linterna no atraviesa paredes ni muebles altos, y todo lo que ilumina echa sombra
import { T } from "./ztreglas.js";
const PI2 = Math.PI * 2, C = Math.cos, S = Math.sin;
export function luces(W, M) {
  const { COLS, ROWS } = M, c = document.createElement("canvas"), g = c.getContext("2d"), low = M.FURN.filter((f) => !f.tall && !["fuente", "mesa", "planta", "hoguera", "farola", "arbol", "nieve", "pino", "trineo", "baliza", "arbolito", "paja", "carbon", "ruleta", "poker"].includes(f.k));
  // Lo que alumbra por sí solo: [x, y, radio, necesita corriente]
  const FIJAS = [...M.FURN.flatMap((f) => { const x = (f.x + f.w / 2) * T, y = (f.y + f.h / 2) * T; return { hoguera: [[x, y, 150]], chimenea: [[x, y + 20, 190]], estufa: [[x, y, 110]], horno: [[x, y, 100]], farola: [[x, y - 20, 130, 1]], arbol: [[x, y, 260, 1]], baliza: [[x, y, 60]], tragaperras: [[x, y + 14, 110, 1]], fuente: [[x, y, 150]], ruleta: [[x, y, 90, 1]], blackjack: [[x, y, 90, 1]], poker: [[x, y, 100, 1]], billar: [[x, y, 110, 1]], barra: [[x, y, 150, 1]], estante: [[x, y + 20, 130, 1]], oro: [[x, y, 70]], mostrador: [[x, y, 90, 1]], banqueta: [[x, y, 100, 1]], archivo: [[x, y, 90, 1]], banquete: [[x, y, 120, 1]], cinta: [[x, y, 120, 1]], estante2: [] }[f.k] || []; }), ...M.SPOTS.flatMap((s) => (s.k === "gun" ? [[(s.x + 0.5) * T, (s.y + 0.6) * T, 64]] : s.k === "perk" ? [[(s.x + 0.5) * T, (s.y + 0.5) * T, 84, 1]] : s.k === "up" ? [[(s.x + 1) * T, s.y * T, 100, 1]] : s.k === "tienda" ? [[(s.x + 1.5) * T, s.y * T, 120]] : []))].map(([x, y, r, p]) => ({ x, y, r, p, room: M.ROOMS.findIndex((q) => x >= q.x * T - 4 && x <= (q.x + q.w) * T + 4 && y >= (q.y - 1) * T && y <= (q.y + q.h) * T + 4) }));
  // Hasta dónde llega un rayo sin topar con algo alto
  const hits = new Float32Array(400);
  function ray(x, y, a, far) {
    const dx = C(a), dy = S(a); let cx = (x / T) | 0, cy = (y / T) | 0; const sx = dx < 0 ? -1 : 1, sy = dy < 0 ? -1 : 1, tx = Math.abs(T / (dx || 1e-9)), ty = Math.abs(T / (dy || 1e-9)); let nx = Math.abs(((dx < 0 ? cx : cx + 1) * T - x) / (dx || 1e-9)), ny = Math.abs(((dy < 0 ? cy : cy + 1) * T - y) / (dy || 1e-9)), d = 0;
    while (d < far) { if (nx < ny) { d = nx; nx += tx; cx += sx; } else { d = ny; ny += ty; cy += sy; } if (cx < 0 || cy < 0 || cx >= COLS || cy >= ROWS || W.G[cy * COLS + cx] === 2) return Math.min(far, d + (dy < -0.2 ? 30 : 13)); } return far;
  }
  // El rayo se mide a ras de suelo, desde los pies, pero la luz sale de la boca del arma: up la sube a su altura
  const poly = (q, x, y, a0, a1, n, far, up = 0) => { q.beginPath(); if (a1 - a0 < 6) { const m = (a0 + a1) / 2; q.moveTo(x + C(m) * 15, y - up + S(m) * 9); } for (let i = 0; i <= n; i++) { const a = a0 + ((a1 - a0) * i) / n, d = Math.max(16, ray(x, y, a, far)); q.lineTo(x + C(a) * d, y - up + S(a) * d); } q.closePath(); };
  const hole = (x, y, r, k, q = g) => { const h = q.createRadialGradient(x, y, 0, x, y, r); h.addColorStop(0, `rgba(0,0,0,${k})`); h.addColorStop(0.45, `rgba(0,0,0,${k * 0.62})`); h.addColorStop(1, "rgba(0,0,0,0)"); return h; };
  const hull = (p) => { p.sort((a, b) => a[0] - b[0] || a[1] - b[1]); const f = (l) => { const o = []; for (const q of l) { while (o.length > 1 && (o[o.length - 1][0] - o[o.length - 2][0]) * (q[1] - o[o.length - 2][1]) - (o[o.length - 1][1] - o[o.length - 2][1]) * (q[0] - o[o.length - 2][0]) <= 0) o.pop(); o.push(q); } o.pop(); return o; }; return [...f(p), ...f(p.slice().reverse())]; };
  return {
    // Sombras en el suelo, antes de dibujar a nadie
    suelo(q, F, on, foes) {
      q.fillStyle = "#04020a"; for (const f of low) { const x = f.x * T, y = f.y * T, w = f.w * T, h = f.h * T, mx = x + w / 2, my = y + h / 2; if (!on(mx, my, 90)) continue; const dx = mx - F.x, dy = my - F.y, d = Math.hypot(dx, dy) || 1; if (d > 420) continue; const k = Math.min(24, 5 + d * 0.09), vx = (dx / d) * k, vy = (dy / d) * k; q.globalAlpha = 0.42 * (1 - d / 480); q.beginPath(); hull([[x, y], [x + w, y], [x + w, y + h], [x, y + h], [x + vx, y + vy], [x + w + vx, y + vy], [x + w + vx, y + h + vy], [x + vx, y + h + vy]].map((p) => p)).forEach((p, i) => (i ? q.lineTo(p[0], p[1]) : q.moveTo(p[0], p[1]))); q.closePath(); q.rect(x, y, w, h); q.fill("evenodd"); }
      for (const z of foes) { if (z.st === "rise" || z.mode === "gone") continue; const dx = z.x - F.x, dy = z.y - F.y, d = Math.hypot(dx, dy); if (d > 330 || d < 12 || !on(z.x, z.y, 60)) continue; const a = Math.atan2(dy, dx), l = (24 + d * 0.16) * (z.r > 20 ? 1.900 : 1), w = z.r * 0.55; q.save(); q.translate(z.x, z.y + 9); q.rotate(a); const h = q.createLinearGradient(0, 0, l, 0); h.addColorStop(0, "#04020a"); h.addColorStop(1, "#04020a00"); q.fillStyle = h; q.globalAlpha = 0.5 * (1 - d / 380); q.beginPath(); q.moveTo(0, -w); q.lineTo(l, -w * 1.900); q.quadraticCurveTo(l * 1.100, 0, l, w * 1.900); q.lineTo(0, w); q.fill(); q.restore(); q.fillStyle = "#04020a"; }
      q.globalAlpha = 1;
    },
    // El velo oscuro, con sus agujeros. Se pinta pequeño y se estira: sale suave y cuesta poco
    velo(q, o) {
      const { cw, ch, L, U, Z, F, dark, power, t, lite, others, extra, warm, flash } = o, k = lite ? 0.14 : 0.2, w = Math.ceil(cw * k), h = Math.ceil(ch * k), z = Z * k; if (c.width !== w || c.height !== h) { c.width = w; c.height = h; } const vw = cw / Z, vh = ch / Z;
      g.setTransform(1, 0, 0, 1, 0, 0); g.globalCompositeOperation = "source-over"; g.clearRect(0, 0, w, h); g.fillStyle = `rgba(5,4,10,${dark})`; g.fillRect(0, 0, w, h); g.setTransform(z, 0, 0, z, -L * z, -U * z); g.globalCompositeOperation = "destination-out";
      const y0 = F.y, up = 19, hx = F.x + C(F.a) * 15, hy = y0 - up + S(F.a) * 9; g.fillStyle = hole(F.x, y0 - 12, 250 + flash * 90, 0.8); poly(g, F.x, y0, 0, PI2, lite ? 72 : 132, 250 + flash * 90, 10); g.fill(); const wob = S(t * 7.3) * 0.006 + S(t * 2.1) * 0.01; if (!o.flat) { g.fillStyle = hole(hx, hy, 470, 0.95); poly(g, F.x, y0, F.a - 0.46 + wob, F.a + 0.46 + wob, lite ? 24 : 44, 470, up); g.fill(); g.fillStyle = hole(hx, hy, 430, 0.5); poly(g, F.x, y0, F.a - 0.62 + wob, F.a + 0.62 + wob, lite ? 20 : 36, 430, up); g.fill(); }
      for (const p of others) { if (p.x < L - 260 || p.x > L + vw + 260 || p.y < U - 260 || p.y > U + vh + 260) continue; g.fillStyle = hole(p.x, p.y - 12, 190, 0.7); poly(g, p.x, p.y, 0, PI2, 60, 190, 10); g.fill(); g.fillStyle = hole(p.x + C(p.a) * 15, p.y - 19 + S(p.a) * 9, 360, 0.75); poly(g, p.x, p.y, p.a - 0.42, p.a + 0.42, 22, 360, 19); g.fill(); }
      const lamp = (x, y, r, a) => { if (x < L - r || x > L + vw + r || y < U - r || y > U + vh + r) return; g.fillStyle = hole(x, y, r, a); g.fillRect(x - r, y - r, r * 2, r * 2); };
      for (const f of FIJAS) if ((!f.p || power) && (f.room < 0 || W.open.has(f.room))) lamp(f.x, f.y, f.r * (f.p ? 1 : 1 + S(t * 8 + f.x) * 0.04), 0.72); for (const [x, y, r, a = 0.7] of extra) lamp(x, y, r, a);
      g.globalCompositeOperation = "source-over"; q.imageSmoothingEnabled = true; q.drawImage(c, 0, 0, cw, ch);
      // El haz, con el color de la linterna
      if (!lite && !o.flat) { q.save(); q.setTransform(o.dpr * Z, 0, 0, o.dpr * Z, -L * Z * o.dpr, -U * Z * o.dpr); q.globalCompositeOperation = "lighter"; const e = q.createRadialGradient(hx, hy, 2, hx, hy, 330); e.addColorStop(0, `${warm}12`); e.addColorStop(0.5, `${warm}0a`); e.addColorStop(1, `${warm}00`); q.fillStyle = e; for (let i = 1; i < 6; i++) { poly(q, F.x, y0, F.a - 0.1 * i + wob, F.a + 0.1 * i + wob, 5 * i, 330, up); q.fill(); } q.restore(); }
    },
  };
}
