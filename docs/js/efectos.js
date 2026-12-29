// Golpes y remates del Tatami: los de serie y los de la tienda. Solo son aspecto.
import { sound, calm, wait } from "./ui.js";
import { sparks } from "./pack.js";
const PATH = ["M12.500 2c.8 3.200-.9 4.700-2.500 6.500C8.300 10.400 6.500 12.300 6.500 15.300A5.700 5.700 0 0 0 12.200 21.500a5.600 5.600 0 0 0 5.600-5.800c0-2.600-1.300-4.400-2.300-5.900-.3 1.500-1 2.300-2 2.700.7-3.700.6-7.400-1-10.500z", "M20.500 3.500C11 3.500 4.500 7.500 4.500 14c0 1.500.4 2.800 1 3.800L3.500 20.500l1.500 1 2-2.600c1 .6 2.200.9 3.500.9 7 0 10-7.300 10-16.300zM8 16.800C10 13 13 10.300 16.500 8.500 13.500 11 11 14 9.200 17.500z", "M12 2.500c3.500 4.500 6.300 8 6.300 11.700a6.300 6.300 0 0 1-12.600 0C5.700 10.500 8.500 7 12 2.500zM8.700 14.200c0 2 1.400 3.500 3.300 3.700-1.100-1-1.800-2.200-1.900-3.900z"];
export const EL = [["Fuego", "#ff6a2b", PATH[0], ["#ffb02e", "#ff6a2b", "#ff3b1f", "#fff0b0"]], ["Planta", "#3fbf5a", PATH[1], ["#8df06a", "#3fbf5a", "#1f8a3c", "#e2ffd0"]], ["Agua", "#2f9dff", PATH[2], ["#8fe0ff", "#2f9dff", "#1766d0", "#ffffff"]]];
export const elIcon = (e, cls = "") => `<svg class="eli ${cls}" viewBox="0 0 24 24" aria-hidden="true"><path fill-rule="evenodd" d="${PATH[e]}"/></svg>`;
const PIX = [["...1....", "..11....", "..111.1.", ".11111..", ".111111.", "11122111", "11222211", ".112211."], ["......11", "...11111", "..111211", ".1112111", ".1121111", ".1211111", "12.111..", "2......."], ["...1....", "...11...", "..1111..", ".111111.", ".1211111", "11211111", ".1121111", "..1111.."]];
const pixel = (e) => `<svg class="eli" viewBox="0 0 8 8" shape-rendering="crispEdges" aria-hidden="true">${PIX[e].flatMap((r, y) => [...r].map((v, x) => (v === "." ? "" : `<rect x="${x}" y="${y}" width="1" height="1" fill="${v === "2" ? EL[e][3][3] : "currentColor"}"/>`))).join("")}</svg>`;
const STYLE = { neon: [["#ff2bd6", "#ff7a2b", "#ffe45c", "#fff"], ["#39ff88", "#00f0a0", "#d4ff3a", "#fff"], ["#00f0ff", "#4d7bff", "#a86bff", "#fff"]], pixel: EL.map((x) => x[3]), sombra: [["#ff5a3c", "#4a0a12", "#1a0410", "#ff9a7a"], ["#7de06a", "#0c3a20", "#061510", "#c8ffb0"], ["#6aa8ff", "#101a4a", "#070a20", "#c0d8ff"]], dorado: [["#ffd257", "#ffb02e", "#c98a17", "#fff3c0"], ["#ffe08a", "#d9b45c", "#8a9a2a", "#fff8d8"], ["#fff3c0", "#ffd257", "#8fb8d8", "#ffffff"]] };
export const glyph = (e, st) => (st === "pixel" ? pixel(e) : elIcon(e));

export const palette = (e, st) => (STYLE[st] || EL.map((q) => q[3]))[e];
const RND = Math.random, blob = new Map();
// Bolitas de luz ya pintadas: así caben cientos sin que el móvil sufra
function dot(c, sq) {
  const k = c + sq; if (blob.has(k)) return blob.get(k); const o = document.createElement("canvas"), g = o.getContext("2d"); o.width = o.height = 64;
  if (sq) { g.fillStyle = c; g.fillRect(8, 8, 48, 48); } else { const r = g.createRadialGradient(32, 32, 0, 32, 32, 32); r.addColorStop(0, c); r.addColorStop(0.35, c + "cc"); r.addColorStop(1, c + "00"); g.fillStyle = r; g.fillRect(0, 0, 64, 64); } blob.set(k, o); return o;
}
// El elemento a lo grande: incendio, ola o enredaderas sobre la carta que pierde. dir: hacia dónde pega (1 derecha, -1 izquierda)
export function storm(el, e, st, box, dir, big) {
  if (calm()) return; const cv = document.createElement("canvas"), g = cv.getContext("2d"), W = innerWidth, H = innerHeight, s = Math.min(devicePixelRatio || 1, 1.5), pal = palette(e, st), sq = st === "pixel", x = box.left + box.width / 2, y = box.top + box.height / 2, w = box.width, h = box.height, life = (big ? 1350 : 950);
  cv.className = "efx"; cv.width = W * s; cv.height = H * s; el.append(cv); g.scale(s, s); const t0 = performance.now(), P = []; let last = t0;
  // Cada enredadera sube desde abajo y se enrosca alrededor de la carta
  const vines = e === 1 ? Array.from({ length: big ? 9 : 6 }, (_, i) => ({ a: (i / 6) * Math.PI * 2, spin: i % 2 ? 1 : -1, turns: 1.15 + (i % 3) * 0.3, r0: 1.25 + (i % 3) * 0.22, r1: 0.18 + (i % 4) * 0.13, d: i * 42, w: 6 + (i % 3) * 2.5, wob: RND() * 6 })) : null;
  const at = (v, u) => { const a = v.a + v.spin * v.turns * Math.PI * 2 * u, r = v.r0 + (v.r1 - v.r0) * (1 - (1 - u) ** 1.6), wb = 1 + 0.07 * Math.sin(u * 15 + v.wob); return [x + Math.cos(a) * w * 0.72 * r * wb, y + Math.sin(a) * h * 0.62 * r * wb + (1 - u) ** 2 * h * 0.35]; };
  (function loop(now) {
    if (!cv.isConnected) return; const t = now - t0, q = t / life, f = Math.min(2.5, (now - last) / 16.7); last = now; if (q >= 1) return cv.remove(); g.clearRect(0, 0, W, H); const fade = q > 0.7 ? (1 - q) / 0.3 : 1;
    if (e === 0) {
      if (q < 0.66) for (let i = 0; i < (big ? 11 : 7) * f; i++) P.push({ x: x + (RND() - 0.5) * w * (big ? 2 : 1.35), y: y + h * (0.55 - RND() * 0.25), vx: (RND() - 0.5) * 2 + dir * 0.8, vy: -(3 + RND() * (big ? 10 : 7)), r: 20 + RND() * 34, l: 1, c: pal[(RND() * 3) | 0] });
      g.globalCompositeOperation = "lighter"; for (const p of P) { p.x += (p.vx + Math.sin(p.y / 26 + t / 90) * 1.3) * f; p.y += p.vy * f; p.l -= 0.028 * f; if (p.l <= 0) continue; const r = p.r * p.l; g.globalAlpha = p.l * fade; g.drawImage(dot(p.c, sq), p.x - r, p.y - r * 1.3, r * 2, r * 2.6); }
    } else if (e === 2) {
      // Ola con cresta que se enrosca hacia delante
      const from = dir > 0 ? -0.3 : 1.3, X = W * (from + dir * 1.95 * Math.min(1, q / 0.82) ** 0.9), top = y - h * (big ? 1.05 : 0.82), bot = y + h * (big ? 1.15 : 0.92), HH = bot - top;
      for (let k = 2; k >= 0; k--) {
        const o = -dir * k * 34, X1 = X + o, tp = top + k * 24 + Math.sin(t / 90 + k) * 7, c = [pal[1], pal[2], pal[0]][k]; g.globalAlpha = [0.92, 0.85, 0.55][k] * fade; g.fillStyle = c; g.beginPath(); g.moveTo(X1 - dir * W * 1.2, bot); g.bezierCurveTo(X1 - dir * W * 0.75, bot - HH * 0.12, X1 - dir * W * 0.42, tp + HH * 0.1, X1 - dir * 14, tp);
        g.bezierCurveTo(X1 + dir * 44, tp - 6, X1 + dir * 92, tp + HH * 0.12, X1 + dir * 84, tp + HH * 0.3); g.bezierCurveTo(X1 + dir * 66, tp + HH * 0.17, X1 + dir * 26, tp + HH * 0.2, X1 + dir * 12, tp + HH * 0.42); g.bezierCurveTo(X1, tp + HH * 0.64, X1 + dir * 26, bot - HH * 0.12, X1 + dir * 70, bot); g.closePath(); g.fill();
      }
      g.lineCap = "round"; g.strokeStyle = pal[3]; g.globalAlpha = 0.7 * fade; for (let i = 0; i < 5; i++) { g.lineWidth = 5 - i * 0.7; g.beginPath(); const z = i * HH * 0.13; g.moveTo(X - dir * (W * 0.46 - i * 18), top + HH * 0.22 + z); g.bezierCurveTo(X - dir * W * 0.28, top + HH * 0.1 + z, X - dir * 60, top + HH * 0.05 + z, X - dir * (2 + i * 8), top + HH * 0.14 + z); g.stroke(); }
      g.globalAlpha = 0.95 * fade; for (let i = 0; i < 15; i++) { const u = i / 14, a = -2.5 + u * 2.7, r = 9 + ((i * 7) % 5) * 3.4; g.drawImage(dot(pal[3], sq), X + dir * (34 + Math.cos(a) * 58) - r, top + HH * 0.13 + Math.sin(a) * HH * 0.13 + Math.sin(t / 60 + i) * 4 - r, r * 2, r * 2); }
      // La base se deshace en espuma en vez de cortarse
      g.globalAlpha = 1; g.globalCompositeOperation = "destination-out"; const m = g.createLinearGradient(0, bot - HH * 0.3, 0, bot); m.addColorStop(0, "#0000"); m.addColorStop(1, "#000"); g.fillStyle = m; g.fillRect(0, bot - HH * 0.3, W, HH * 0.3 + 2); g.globalCompositeOperation = "source-over";
      if (q < 0.82) for (let i = 0; i < 9 * f; i++) P.push({ x: X + dir * (40 + RND() * 50), y: top + RND() * HH * 0.5, vx: dir * (1 + RND() * 6), vy: -2 - RND() * 5, r: 4 + RND() * 11, l: 1 });
      for (const p of P) { p.x += p.vx * f; p.y += p.vy * f; p.vy += 0.34 * f; p.l -= 0.026 * f; if (p.l <= 0) continue; g.globalAlpha = p.l * fade; g.drawImage(dot(pal[3], sq), p.x - p.r, p.y - p.r, p.r * 2, p.r * 2); }
    } else {
      g.lineCap = g.lineJoin = "round"; for (const [n, v] of vines.entries()) {
        const k = Math.max(0, Math.min(1, (t - v.d) / 460)), e2 = 1 - (1 - k) ** 2; if (!k) continue; const M = 34, seg = []; for (let i = 0; i <= M; i++) seg.push(at(v, (i / M) * e2));
        for (const [c, x0] of [["#08240e", 5], [n % 2 ? pal[1] : pal[2], 0], [pal[0], -v.w + 2]]) { g.globalAlpha = fade * (x0 < 0 ? 0.55 : 1); g.strokeStyle = c; for (let i = 1; i <= M; i++) { g.lineWidth = Math.max(1.5, v.w * (1.15 - (i / M) * 0.75) + x0); g.beginPath(); g.moveTo(...seg[i - 1]); g.lineTo(...seg[i]); g.stroke(); } }
        for (let i = 3; i < M; i += 4) { const [a, b] = seg[i], [c, d] = seg[i - 1], z = Math.min(1, Math.max(0, e2 * M - i) / 5) * (11 + (i % 3) * 4); if (z < 1) continue; g.save(); g.globalAlpha = fade; g.translate(a, b); g.rotate(Math.atan2(b - d, a - c) + (i % 8 < 4 ? 0.95 : -0.95) + Math.sin(t / 120 + i) * 0.15); g.fillStyle = i % 8 < 4 ? pal[0] : pal[1]; g.strokeStyle = "#08240e"; g.lineWidth = 1.5; g.beginPath(); if (sq) g.rect(0, -z / 2, z * 1.4, z); else { g.moveTo(0, 0); g.quadraticCurveTo(z * 0.8, -z * 0.95, z * 1.9, 0); g.quadraticCurveTo(z * 0.8, z * 0.95, 0, 0); } g.fill(); g.stroke(); g.restore(); }
      }
    }
    g.globalAlpha = 1; g.globalCompositeOperation = "source-over"; requestAnimationFrame(loop);
  })(t0);
}
export const shake = (el, k, ms = 380) => { if (calm()) return; const n = Math.round(ms / 34); el.animate(Array.from({ length: n + 1 }, (_, i) => ({ transform: i === n ? "none" : `translate(${((RND() - 0.5) * k * (1 - i / n)).toFixed(1)}px, ${((RND() - 0.5) * k * (1 - i / n)).toFixed(1)}px) rotate(${((RND() - 0.5) * k * 0.045 * (1 - i / n)).toFixed(2)}deg)` })), ms); };
export const flash = (el, c, o = 0.8, ms = 240) => { if (calm()) return; const d = document.createElement("div"); d.className = "tflash"; d.style.background = c; el.append(d); d.animate([{ opacity: o }, { opacity: 0 }], { duration: ms, easing: "ease-out", fill: "both" }).onfinish = () => d.remove(); };
export const word = (el, t, c, y = 42, ms = 900) => { const d = document.createElement("div"); d.className = "tword"; d.style.cssText = `top:${y}%;--c:${c}`; d.innerHTML = `<b>${t}</b>`; el.append(d); d.animate([{ transform: "scale(3) rotate(-10deg)", opacity: 0 }, { transform: "scale(1) rotate(-5deg)", opacity: 1, offset: 0.17 }, { transform: "scale(1.05) rotate(-5deg)", opacity: 1, offset: 0.78 }, { transform: "scale(1.35) rotate(-3deg)", opacity: 0 }], { duration: ms, fill: "both" }).onfinish = () => d.remove(); };
const SHOUT = [["¡QUEMADA!", "¡A LA HOGUERA!", "¡CHURRASCADA!"], ["¡ABSORBIDA!", "¡ENREDADA!", "¡A CRIAR MALVAS!"], ["¡APAGADA!", "¡AL AGUA!", "¡OLÓN!"]];

// El choque: cogen carrerilla, se estampan, y el elemento que gana se lleva por delante a la otra
export async function clash(el, fx, { W, L, win, lose, me, st, hold }) {
  const a = W.getBoundingClientRect(), b = L.getBoundingClientRect(), [wx, wy, lx, ly] = [a.left + a.width / 2, a.top + a.height / 2, b.left + b.width / 2, b.top + b.height / 2], dir = lx > wx ? 1 : -1, gap = Math.abs(lx - wx) / 2, pal = palette(win.el, st), pl = palette(lose.el), same = win.el === lose.el, cx = (wx + lx) / 2, hot = win.t >= 5;
  const move = (x, fr, ms, ease = "ease-in-out") => x.animate(fr, { duration: ms, easing: ease, fill: "forwards" }), T = (x, sc = 1, r = 0, y = 0) => ({ transform: `translate(${x}px, ${y}px) scale(${sc}) rotate(${r}deg)` });
  W.style.zIndex = 4; L.style.zIndex = 3; el.classList.add("choca");
  // 1. Carrerilla
  sound.suck(0.3); fx.suck(wx, wy, pal[0], 26); fx.suck(lx, ly, pl[0], 26); move(W, [T(0), T(-dir * 9, 0.95, -dir * 8)], 260, "cubic-bezier(.2,.7,.3,1)"); move(L, [T(0), T(dir * 9, 0.95, dir * 8)], 260, "cubic-bezier(.2,.7,.3,1)"); await hold(270); if (!el.isConnected) return;
  // 2. Encontronazo
  sound.whoosh(); move(W, [T(-dir * 9, 0.95, -dir * 8), T(dir * gap * 0.62, 1.2, dir * 5)], 120, "cubic-bezier(.7,0,1,.6)"); move(L, [T(dir * 9, 0.95, dir * 8), T(-dir * gap * 0.62, 1.14, -dir * 5)], 120, "cubic-bezier(.7,0,1,.6)"); await hold(118); if (!el.isConnected) return;
  flash(el, "#fff", 0.6, 170); shake(el, 24, 360); sound.boom(0.7); sound.thud(); navigator.vibrate?.([40, 30, 60]); fx.ring(cx, wy, "#ffffff", 15); fx.burst(cx, wy, [pal[0], pl[0], "#fff"], 90, 1.4); await hold(same ? 130 : 95); if (!el.isConnected) return;
  if (same) {   // forcejeo: los dos empujan hasta que uno cede
    for (let i = 0; i < 3; i++) { const z = i % 2 ? 11 : -9; sound.tone(150 + i * 55, 0, 0.09, 0.16, "sawtooth"); move(W, [T(dir * (gap * 0.62 + z), 1.2, dir * 5)], 90); move(L, [T(-dir * (gap * 0.62 - z), 1.14, -dir * 5)], 90); fx.burst(cx, wy + (RND() - 0.5) * 60, [pal[0], "#fff"], 16, 0.8); await hold(120); if (!el.isConnected) return; }
    sound.boom(0.6); shake(el, 20, 300);
  }
  // 3. El elemento arrasa
  move(W, [T(dir * gap * 0.62, 1.2, dir * 5), T(dir * gap * 0.3, 1.32, 0, -6), T(0, 1.08)], hot ? 1050 : 820, "cubic-bezier(.2,.8,.3,1)"); storm(el, win.el, st, b, dir, hot); setTimeout(() => el.isConnected && flash(el, pal[1], 0.42, 420), 60); fx.ring(lx, ly, pal[1], 12); fx.burst(lx, ly, pal, hot ? 120 : 70, 1.25);
  if (st === "dorado") fx.foil(lx, ly, 40, true); if (st === "pixel") [660, 880, 1320].forEach((f, i) => sound.tone(f, i * 0.06, 0.07, 0.1, "square"));
  if (win.el === 0) { sound.sweep(90, 420, 0.55, 0.2, "sawtooth"); sound.boom(0.5); move(L, [{ ...T(-dir * gap * 0.4, 1.08), filter: "none", clipPath: "inset(0 0 0 0)" }, { ...T(0, 1, dir * 3), filter: "brightness(2.4) sepia(1) saturate(5) hue-rotate(-18deg)", clipPath: "inset(0 0 12% 0)", offset: 0.3 }, { ...T(dir * 8, 0.94, dir * 8, 10), filter: "brightness(.12)", clipPath: "inset(0 0 100% 0)" }], 860); }
  else if (win.el === 1) { sound.sweep(320, 130, 0.5, 0.15); [0, 90, 180].forEach((t) => setTimeout(() => sound.thud(), t)); move(L, [{ ...T(-dir * gap * 0.4, 1.08), filter: "none", opacity: 1 }, { ...T(0, 0.96, -dir * 5), filter: "sepia(1) saturate(4) hue-rotate(60deg) brightness(.75)", opacity: 1, offset: 0.45 }, { ...T(0, 0.3, dir * 40, 70), filter: "sepia(1) saturate(4) hue-rotate(60deg) brightness(.25)", opacity: 0 }], 880); }
  else { sound.sweep(1100, 140, 0.7, 0.2); sound.whoosh(); move(L, [{ ...T(-dir * gap * 0.4, 1.08), filter: "none", opacity: 1 }, { ...T(0, 1, dir * 6), filter: "saturate(.3) brightness(1.5) hue-rotate(160deg)", opacity: 1, offset: 0.32 }, { ...T(dir * innerWidth * 0.75, 0.75, dir * 130, 60), filter: "saturate(.3) brightness(.8)", opacity: 0 }], 780, "cubic-bezier(.4,0,.8,.7)"); }
  shake(el, hot ? 30 : 17, 460); word(el, same ? `¡${win.n} CONTRA ${lose.n}!` : SHOUT[win.el][(RND() * 3) | 0], pal[0], 30, 1000);
  await hold(hot ? 1050 : 860); el.classList.remove("choca"); W.style.zIndex = L.style.zIndex = "";
}

// Tres trofeos que se juntan: el golpe que decide el combate
export async function trioShow(el, fx, chips, win, hold) {
  if (calm() || !chips.length) return; const X = innerWidth / 2, Y = innerHeight * 0.44, els = win.map((c) => c.el), all = new Set(els).size === 3, name = all ? "¡LOS TRES ELEMENTOS!" : ["¡TRÍO DE FUEGO!", "¡TRÍO DE PLANTA!", "¡TRÍO DE AGUA!"][els[0]];
  const veil = document.createElement("div"); veil.className = "tveil"; el.append(veil); veil.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 260, fill: "forwards" }); sound.lead?.(0.9);
  const big = chips.map((c, i) => { const r = c.getBoundingClientRect(), d = document.createElement("div"); d.className = "tbigc"; d.style.cssText = c.style.cssText; d.innerHTML = c.innerHTML; el.append(d); const a = -Math.PI / 2 + (i * Math.PI * 2) / 3, tx = X + Math.cos(a) * 78, ty = Y + Math.sin(a) * 78; d.animate([{ transform: `translate(${r.left + r.width / 2}px, ${r.top + r.height / 2}px) translate(-50%, -50%) scale(.28)` }, { transform: `translate(${tx}px, ${ty}px) translate(-50%, -50%) scale(1) rotate(360deg)` }], { duration: 520, delay: i * 170, easing: "cubic-bezier(.2,.9,.3,1.1)", fill: "both" }); setTimeout(() => { if (el.isConnected) { sound.bell([523, 659, 880][i], 0, 0.8, 0.18); fx.ring(tx, ty, EL[win[i].el][1], 8); navigator.vibrate?.(30); } }, 430 + i * 170); return [d, tx, ty]; });
  await hold(1080); if (!el.isConnected) return; sound.suck(0.35);
  big.forEach(([d, tx, ty]) => d.animate([{ transform: `translate(${tx}px, ${ty}px) translate(-50%, -50%) scale(1) rotate(360deg)` }, { transform: `translate(${X}px, ${Y}px) translate(-50%, -50%) scale(.4) rotate(720deg)`, filter: "brightness(3)" }], { duration: 330, easing: "ease-in", fill: "forwards" })); await hold(330); big.forEach(([d]) => d.remove()); if (!el.isConnected) return;
  flash(el, "#fff", 0.7, 380); shake(el, 44, 700); sound.boom(1.2); navigator.vibrate?.([120, 40, 200]); const cols = els.flatMap((e) => EL[e][3]); fx.burst(X, Y, cols, 240, 1.8); [0, 90, 190, 320].forEach((t, i) => setTimeout(() => el.isConnected && fx.ring(X, Y, cols[(i * 5) % cols.length], 18 - i * 3), t));
  new Set(els).forEach((e) => storm(el, e, null, { left: X - 90, top: Y - 120, width: 180, height: 240 }, 1, true)); word(el, name, "#ffd45c", 38, 1700); await hold(1500); veil.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 240, fill: "forwards" }).onfinish = () => veil.remove();
}

// Los dos rivales, cara a cara, antes de empezar
export async function versus(el, a, b, hold) {
  if (calm()) return; const d = document.createElement("div"); d.className = "tvsin"; d.innerHTML = `<div class="ta">${a}</div><i>VS</i><div class="tb">${b}</div>`; el.append(d); sound.whoosh();
  d.children[0].animate([{ transform: "translateX(-110%)" }, { transform: "none" }], { duration: 330, easing: "cubic-bezier(.2,.9,.3,1)", fill: "both" }); d.children[2].animate([{ transform: "translateX(110%)" }, { transform: "none" }], { duration: 330, easing: "cubic-bezier(.2,.9,.3,1)", fill: "both" }); d.children[1].animate([{ transform: "scale(6) rotate(-30deg)", opacity: 0 }, { transform: "scale(1) rotate(-8deg)", opacity: 1 }], { duration: 230, delay: 330, easing: "ease-in", fill: "both" });
  await hold(555); if (!el.isConnected) return d.remove(); sound.boom(0.9); shake(el, 26, 420); flash(el, "#fff", 0.6, 220); navigator.vibrate?.(60); await hold(850); if (el.isConnected) await d.animate([{ opacity: 1 }, { opacity: 0, transform: "scale(1.15)" }], { duration: 200, fill: "forwards" }).finished; d.remove(); word(el, "¡COMBATE!", "#ffd45c", 40, 800);
}

const CROWN = "M12 62L2 18l27 17L50 2l21 33 27-17-10 44c-25-7-51-7-76 0z";
export async function finisher(el, fx, st) {
  if (calm() || !st) return; const W = innerWidth, H = innerHeight, put = (cls, html = "") => { const d = document.createElement("div"); d.className = `fin ${cls}`; d.innerHTML = html; el.append(d); return d; };
  if (st === "fuegos") { for (let i = 0; i < 7; i++) { const x = W * (0.15 + Math.random() * 0.7), y = H * (0.12 + Math.random() * 0.4), c = [["#ff5fa8", "#fff"], ["#ffd24a", "#fff"], ["#35d6ff", "#fff"], ["#8aff80", "#fff"], ["#b56bff", "#fff"]][i % 5]; sound.sweep(300, 1400, 0.18, 0.05); await wait(120); if (!el.isConnected) return; fx.burst(x, y, c, 90, 1.3); fx.ring(x, y, c[0], 6); sound.boom(0.25); await wait(130); } await wait(350); }
  if (st === "lluvia") { const d = put("rain", Array.from({ length: 34 }, (_, i) => `<svg viewBox="0 0 100 66" style="left:${(i * 37) % 97}%;--s:${20 + ((i * 13) % 26)}px;--t:${(0.9 + ((i * 7) % 9) * 0.09).toFixed(2)}s;--d:${((i * 0.043) % 0.7).toFixed(2)}s;--r:${(i % 2 ? 1 : -1) * (200 + ((i * 61) % 300))}deg"><path d="${CROWN}"/></svg>`).join("")); for (let i = 0; i < 6; i++) setTimeout(() => sound.bell(880 + i * 180, 0, 0.5, 0.1), i * 130); await wait(1500); d.remove(); }
  if (st === "terremoto") { const d = put("crack", `<svg viewBox="0 0 400 800" preserveAspectRatio="none"><path d="M200 380L168 300 206 226 150 150 188 70 160 0M200 380L262 330 300 250 372 214 400 150M200 380L120 420 84 500 10 530M200 380L236 470 200 560 262 650 230 800M200 380L300 420 340 520 400 560" fill="none" stroke="#000" stroke-width="15"/><path d="M200 380L168 300 206 226 150 150 188 70 160 0M200 380L262 330 300 250 372 214 400 150M200 380L120 420 84 500 10 530M200 380L236 470 200 560 262 650 230 800M200 380L300 420 340 520 400 560" fill="none" stroke="#ff7a2b" stroke-width="4"/></svg>`); sound.boom(1.3); navigator.vibrate?.([90, 30, 160]); el.animate(Array.from({ length: 18 }, (_, i) => ({ transform: i === 17 ? "none" : `translate(${(Math.random() - 0.5) * 34 * (1 - i / 18)}px, ${(Math.random() - 0.5) * 34 * (1 - i / 18)}px) rotate(${(Math.random() - 0.5) * 2}deg)` })), { duration: 1000 }); fx.burst(W / 2, H * 0.48, ["#c9a36a", "#6b4a2a", "#ff7a2b"], 150, 1.6); await wait(1250); await d.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 250 }).finished; d.remove(); }
  if (st === "sello") { const d = put("seal2", `<div><svg viewBox="0 0 200 200"><circle cx="100" cy="100" r="92" fill="none" stroke="#e5243c" stroke-width="10"/><circle cx="100" cy="100" r="76" fill="none" stroke="#e5243c" stroke-width="3"/><path transform="translate(58 46)scale(.84)" d="${CROWN}" fill="#e5243c"/><text x="100" y="134" text-anchor="middle" font-family="Marcellus, serif" font-size="25" fill="#e5243c">COMANDO</text><text x="100" y="155" text-anchor="middle" font-family="Marcellus, serif" font-size="15" letter-spacing="3" fill="#e5243c">NIGERIA</text></svg></div>`); d.firstElementChild.animate([{ transform: "scale(4.5) rotate(20deg)", opacity: 0 }, { transform: "scale(1) rotate(-12deg)", opacity: 1, offset: 0.7, easing: "ease-out" }, { transform: "scale(1.05) rotate(-12deg)" }], { duration: 380, fill: "forwards", easing: "ease-in" }); await wait(265); sound.boom(1); sound.thud(); navigator.vibrate?.(120); fx.ring(W / 2, H * 0.44, "#ff5a6a", 18); fx.burst(W / 2, H * 0.44, ["#e5243c", "#fff", "#ffd45c"], 120, 1.4); await wait(1100); await d.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 220 }).finished; d.remove(); }
}
// Ver uno antes de comprarlo
let showing = false;
export async function demo(kind, style) {
  if (showing) return; showing = true; const d = document.createElement("div"); d.className = "fxdemo"; d.innerHTML = `<canvas></canvas>`; document.body.append(d); const fx = sparks(d.firstElementChild), W = innerWidth, H = innerHeight;
  if (kind === "remate") await finisher(d, fx, style); else for (const e of [0, 1, 2]) { const w = Math.min(170, W * 0.4), box = { left: W / 2 - w / 2, top: H * 0.24, width: w, height: w * 1.33 }; d.insertAdjacentHTML("beforeend", `<div class="democ" style="left:${box.left}px;top:${box.top}px;width:${w}px;height:${box.height}px">${glyph((e + 1) % 3)}</div>`); const c = d.lastElementChild; await wait(200); storm(d, e, style, box, 1, false); flash(d, palette(e, style)[1], 0.4, 400); fx.burst(W / 2, box.top + box.height / 2, palette(e, style), 80, 1.3); sound.boom(0.5); c.animate([{ opacity: 1 }, { opacity: 0, transform: "scale(.7) rotate(12deg)" }], { duration: 700, delay: 150, fill: "forwards" }); await wait(1050); c.remove(); }
  await wait(300); d.remove(); showing = false;
}
