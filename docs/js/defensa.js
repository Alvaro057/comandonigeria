// Defensa del Garito: dibujo y controles. Las reglas están en guerra.js.
import { sound } from "./ui.js";
import { face } from "./fusion.js";
import { war, mapOf, MAPS, TOWERS, FOES, CELL, COLS, ROWS, TOPY, MAXLV, upCost, price, stat } from "./guerra.js";

const COL = ["#b4bcc8", "#3fd07a", "#3f93ff", "#b05cff", "#ffb02e"], GOLD = "#ffd968", FY = TOPY + ROWS * CELL, BY = 530;
let fast = 1;
// Símbolo de cada torre, centrado y de unos 16 px
function sign(g, k, c = "#fff") {
  g.strokeStyle = g.fillStyle = c; g.lineWidth = 2; g.lineCap = g.lineJoin = "round"; g.beginPath();
  if (k === 0) { for (const x of [-4, 1]) { g.moveTo(x, -5); g.lineTo(x + 5, 0); g.lineTo(x, 5); } g.stroke(); }
  else if (k === 1) { for (let i = 0; i < 3; i++) { const a = (i * Math.PI) / 3; g.moveTo(Math.cos(a) * 6, Math.sin(a) * 6); g.lineTo(-Math.cos(a) * 6, -Math.sin(a) * 6); } g.stroke(); }
  else if (k === 2) { g.arc(-0.5, 1.500, 4.800, 0, 7); g.fill(); g.beginPath(); g.moveTo(3, -2.500); g.quadraticCurveTo(4, -6, 7, -6); g.stroke(); }
  else if (k === 3) { g.moveTo(2, -7); g.lineTo(-4.500, 1); g.lineTo(-0.5, 1); g.lineTo(-2, 7); g.lineTo(4.500, -1); g.lineTo(0.5, -1); g.closePath(); g.fill(); }
  else { g.arc(0, 0, 4.500, 0, 7); for (let i = 0; i < 4; i++) { const a = (i * Math.PI) / 2; g.moveTo(Math.cos(a) * 3, Math.sin(a) * 3); g.lineTo(Math.cos(a) * 7.500, Math.sin(a) * 7.500); } g.stroke(); }
}
const canvas = (w, h, fn, s = 3) => { const c = document.createElement("canvas"); c.width = w * s; c.height = h * s; const g = c.getContext("2d"); g.scale(s, s); fn(g); return c; };

export function defensa(k, kit, day) {
  const { W, H, R, PI2, clamp, lerp, rr, crown, scissors } = kit, map = mapOf(day);
  let t = 0, pick = null, sel = null, ghost = null, drag = null, dead = 0, quiet = 0, fxs = [], tips = [], banner = { txt: MAPS[map][0], sub: "El mapa de esta semana", l: 200 }, nope = 0, coin = 0, base = 0;
  const say = (x, y, txt, c = GOLD) => { if (tips.length < 40) tips.push({ x, y, txt, c, l: 1 }); };
  const S = war(map, {
    kill(e) { const q = FOES[e.kind]; k.add(q.p); say(e.x, e.y - 12, `+${q.pay}`); k.burst(e.x, e.y, e.kind === "glue" ? "#7dffb8" : e.kind === "bat" ? "#ff9a5c" : e.kind === "lata" ? "#cfd8e6" : "#ff6b84", e.kind === "big" ? 80 : 6, e.kind === "big" ? 20 : 4); if (e.kind === "big") { k.shake(14); k.flash(GOLD); sound.boom(1); sound.reveal(5); k.buzz([60, 30, 120]); } else if (t - quiet > 4) { quiet = t; sound.tone(330 + R() * 240, 0, 0.08, 0.05); } },
    leak(e) { base = 1; k.shake(8); k.flash("#ff4560"); sound.sweep(240, 70, 0.35, 0.25, "sawtooth"); k.buzz([40, 30, 60]); say(S.pts.at(-1)[0], S.pts.at(-1)[1] - 34, `-${FOES[e.kind].hurt}`, "#ff6b84"); },
    clear(w, gain) { k.add(5 * w, W / 2, TOPY + 150, `Oleada ${w} superada`); say(44, 60, `+${gain}`); sound.reveal(3); },
    wave(w, early) { if (early) say(44, 60, `+${early}`); banner = w % 10 ? { txt: `Oleada ${w}`, l: 80 } : { txt: "La Gran Tijera", sub: `Oleada ${w}`, l: 140 }; if (w % 10 === 0) { sound.boom(0.7); sound.beat(); k.shake(8); k.buzz([60, 60, 60]); } else sound.sweep(180, 420, 0.25, 0.12); },
    fire(tw) { if (tw.k < 3 && t - quiet > 5) { quiet = t; sound.noise(0.03, [2400, 3600, 700][tw.k], 0.05); } },
    zap(tw, l) { fxs.push({ k: "zap", l: 1, p: [[tw.x, tw.y - 6], ...l.map((e) => [e.x, e.y])] }); if (t - quiet > 5) { quiet = t; sound.noise(0.07, 3200, 0.09, { to: 900 }); } },
    beam(tw, e) { fxs.push({ k: "beam", l: 1, p: [[tw.x, tw.y - 6], [e.x, e.y]] }); sound.noise(0.09, 1400, 0.14, { to: 300 }); },
    boom(b) { fxs.push({ k: b.k === 1 ? "ice" : "boom", l: 1, x: b.tx, y: b.ty, r: b.s.splash }); if (b.k === 2 && t - quiet > 5) { quiet = t; sound.noise(0.16, 400, 0.18, { to: 120, type: "lowpass" }); } },
    lose() { dead = 1; sel = pick = ghost = null; k.slow(0.6); k.shake(20); k.flash("#ff4560"); sound.sweep(300, 40, 1.100, 0.3, "sawtooth"); sound.boom(1.200); k.buzz([80, 40, 200]); },
  });
  const [EX, EY] = S.pts.at(-1);

  // ── Piezas dibujadas ──
  const FACE = TOWERS.map(() => null); const art = (i) => canvas(40, 40, (g) => {
    rr(g, 3, 3, 34, 34, 9); g.fillStyle = "#0a0416"; g.fill(); g.save(); rr(g, 4.500, 4.500, 31, 31, 8); g.clip(); const im = FACE[i];
    if (im) { const s = Math.min(im.naturalWidth, im.naturalHeight), sy = Math.max(0, (im.naturalHeight - s) * 0.3); g.drawImage(im, (im.naturalWidth - s) / 2, sy, s, s, 4, 4, 32, 32); } else { const q = g.createLinearGradient(0, 0, 40, 40); q.addColorStop(0, COL[i]); q.addColorStop(1, "#1a0d2e"); g.fillStyle = q; g.fillRect(0, 0, 40, 40); crown(g, 20, 20, 0.2, "#ffffffd0", null); }
    g.restore(); g.lineWidth = 3; g.strokeStyle = COL[i]; rr(g, 4, 4, 32, 32, 8.500); g.stroke();
  }, 4); const TW = TOWERS.map((_, i) => art(i)); TOWERS.forEach((q, i) => face(q.tier).then((im) => { if (im) { FACE[i] = im; TW[i] = art(i); art.n = (art.n || 0) + 1; } }));
  const eyes = (g, y, s) => { g.fillStyle = "#fff"; for (const x of [-s, s]) { g.beginPath(); g.arc(x, y, s * 0.72, 0, PI2); g.fill(); } g.fillStyle = "#12081f"; for (const x of [-s, s]) { g.beginPath(); g.arc(x + s * 0.12, y + s * 0.12, s * 0.34, 0, PI2); g.fill(); } }, mid = (w, h, fn) => canvas(w, h, (g) => { g.translate(w / 2, h / 2); fn(g); });
  const IMG = {
    cut: [2, 12, 22].map((a) => mid(30, 44, (g) => scissors(g, a, 0, 0.4))), big: [2, 12, 22].map((a) => mid(72, 104, (g) => scissors(g, a, 0, 0.98))),
    bat: [-7, 0, 7].map((f) => mid(34, 28, (g) => { g.fillStyle = "#ff7a3c"; g.beginPath(); g.moveTo(0, 4); g.quadraticCurveTo(-7, -3, -15, -6 + f); g.quadraticCurveTo(-12, 5, -5, 8); g.lineTo(0, 11); g.lineTo(5, 8); g.quadraticCurveTo(12, 5, 15, -6 + f); g.quadraticCurveTo(7, -3, 0, 4); g.fill(); eyes(g, 5, 2.600); })),
    glue: [0, 1.500, 3].map((f) => mid(40, 40, (g) => { g.fillStyle = "#2a8f5c"; g.strokeStyle = "#7dffb8"; g.lineWidth = 2; g.beginPath(); for (let i = 0; i <= 24; i++) { const a = (i / 24) * PI2, r = 14.500 + Math.sin(a * 5 + f) * 1.800; g.lineTo(Math.cos(a) * r, Math.sin(a) * r); } g.fill(); g.stroke(); eyes(g, -2, 4.800); g.strokeStyle = "#06140d"; g.beginPath(); g.arc(0, 8.500, 4, Math.PI, 0); g.stroke(); })),
    lata: [-1, 0, 1].map((f) => mid(34, 38, (g) => { g.translate(0, f); const q = g.createLinearGradient(-12, 0, 12, 0); q.addColorStop(0, "#6c7686"); q.addColorStop(0.35, "#f2f6fc"); q.addColorStop(1, "#5d6676"); g.fillStyle = q; rr(g, -11, -13, 22, 27, 5); g.fill(); g.strokeStyle = "#2a303a"; g.lineWidth = 1.500; g.stroke(); g.fillStyle = "#ff4560"; g.fillRect(-11, -1, 22, 8); g.strokeStyle = "#8a94a6"; for (const y of [-10, 11]) { g.beginPath(); g.moveTo(-10, y); g.lineTo(10, y); g.stroke(); } eyes(g, -4.500, 4); })),
  };
  const GROUND = canvas(W, ROWS * CELL + 8, (g) => {
    rr(g, 2, 2, W - 4, ROWS * CELL + 4, 16); g.fillStyle = "#1b1330"; g.fill(); g.save(); g.clip();
    for (let c = 0; c < COLS; c++) for (let r = 0; r < ROWS; r++) { const x = c * CELL, y = r * CELL; if ((c + r) % 2) { g.fillStyle = "#ffffff07"; g.fillRect(x, y, CELL, CELL); } if (!S.road.has(`${c},${r}`)) { g.fillStyle = "#ffffff16"; g.beginPath(); g.arc(x + 20, y + 20, 1.800, 0, PI2); g.fill(); } }
    const line = () => { g.beginPath(); S.pts.forEach(([x, y], i) => (i ? g.lineTo(x, y - TOPY) : g.moveTo(x, y - TOPY - 20))); }; g.lineJoin = "round"; g.lineCap = "butt";
    line(); g.lineWidth = 44; g.strokeStyle = "#a24bf540"; g.stroke(); line(); g.lineWidth = 36; g.strokeStyle = "#c08cff"; g.stroke(); line(); g.lineWidth = 32; g.strokeStyle = "#3a2b57"; g.stroke(); line(); g.lineWidth = 2; g.setLineDash([9, 11]); g.strokeStyle = "#ffe9a870"; g.stroke(); g.setLineDash([]); g.restore();
    g.strokeStyle = "#6a55a0"; g.lineWidth = 2; rr(g, 2, 2, W - 4, ROWS * CELL + 4, 16); g.stroke();
  }, 2.500);
  const GARITO = canvas(70, 62, (g) => { g.shadowColor = "#ff4fb0"; g.shadowBlur = 10; g.fillStyle = "#2a1140"; rr(g, 6, 20, 58, 38, 6); g.fill(); g.shadowBlur = 0; g.strokeStyle = "#ff7ac8"; g.lineWidth = 2; g.stroke(); g.fillStyle = "#ffd968"; rr(g, 27, 34, 16, 24, 3); g.fill(); g.fillStyle = "#7a4f0c"; g.beginPath(); g.arc(39, 47, 1.500, 0, PI2); g.fill(); g.fillStyle = "#6fe8ff"; for (const x of [12, 48]) { rr(g, x, 34, 10, 9, 2); g.fill(); } for (let i = 0; i < 6; i++) { g.fillStyle = i % 2 ? "#f4e4c0" : "#8b36e0"; g.beginPath(); g.moveTo(6 + i * 9.700, 20); g.lineTo(15.700 + i * 9.700, 20); g.lineTo(15.700 + i * 9.700, 27); g.quadraticCurveTo(10.850 + i * 9.700, 32, 6 + i * 9.700, 27); g.fill(); } crown(g, 35, 11, 0.24); });
  const FLAKE = "#9fe8ff";

  // ── Toques ──
  const cell = (x, y) => { const c = Math.floor(x / CELL), r = Math.floor((y - TOPY) / CELL); return c >= 0 && c < COLS && r >= 0 && r < ROWS ? [c, r] : null; }, inside = (x, y, [a, b, w, h]) => x > a && x < a + w && y > b && y < b + h;
  const CARD = (i) => [5 + i * 70, BY, 68, 104], NEXT = [8, 484, 236, 40], SPEED = [252, 484, 100, 40], UPB = [112, BY + 40, 148, 54], SELL = [268, BY + 40, 78, 54], poor = () => { nope = 1; sound.tone(150, 0, 0.14, 0.09, "square"); k.buzz(30); };
  const call = () => { if (!S.w || S.paid) S.call(); }, put = (q) => { if (!q || pick === null) return; if (!S.free(...q)) return; if (S.cash < price(S, pick)) return poor(); const tw = S.build(pick, ...q); if (tw) { fxs.push({ k: "put", l: 1, x: tw.x, y: tw.y, r: 30, c: COL[pick] }); sound.thud(); k.buzz(12); if (S.cash < price(S, pick)) pick = null; } };
  const better = () => { if (!sel || sel.lv >= MAXLV) return; if (!S.up(sel)) return poor(); fxs.push({ k: "put", l: 1, x: sel.x, y: sel.y, r: 38, c: GOLD }); k.burst(sel.x, sel.y, GOLD, 16, 8); sound.reveal(Math.min(5, sel.lv)); k.buzz(18); };
  const sell = () => { if (!sel) return; say(sel.x, sel.y, `+${S.back(sel)}`); S.sell(sel); sel = null; sound.slide(); };
  const txt = (g, s, x, y, px, c = "#fff", al = "center", w = 600) => { g.font = `${w} ${px}px Outfit, sans-serif`; g.textAlign = al; g.fillStyle = c; g.fillText(s, x, y); };
  const coinAt = (g, x, y, r) => { g.fillStyle = "#b87a1c"; g.beginPath(); g.arc(x, y + 1, r, 0, PI2); g.fill(); g.fillStyle = GOLD; g.beginPath(); g.arc(x, y, r, 0, PI2); g.fill(); crown(g, x, y, r / 66, "#8a5a12", null); };
  const btn = (g, [x, y, w, h], on, c = ["#a957fb", "#7426c8"]) => { g.fillStyle = "#0a0416"; rr(g, x, y + 3, w, h, 13); g.fill(); const q = g.createLinearGradient(0, y, 0, y + h); q.addColorStop(0, on ? c[0] : "#3a3350"); q.addColorStop(1, on ? c[1] : "#2a243c"); g.fillStyle = q; rr(g, x, y, w, h, 13); g.fill(); g.strokeStyle = on ? "#ffffff70" : "#ffffff20"; g.lineWidth = 1.500; g.stroke(); };
  const tower = (g, tw, x, y, a = 1) => { g.globalAlpha = a; g.fillStyle = "#0006"; g.beginPath(); g.ellipse(x, y + 15, 17, 6, 0, 0, PI2); g.fill(); const q = Math.max(0, tw.kick || 0), ox = -Math.cos(tw.a) * q * 3, oy = -Math.sin(tw.a) * q * 3; g.drawImage(TW[tw.k], x - 20 + ox, y - 21 + oy, 40, 40); if (tw.lv >= MAXLV) { g.strokeStyle = GOLD; g.lineWidth = 2; rr(g, x - 18.500 + ox, y - 19.500 + oy, 37, 37, 10); g.stroke(); } g.save(); g.translate(x + 12 + ox, y - 13 + oy); g.fillStyle = "#0a0416"; g.beginPath(); g.arc(0, 0, 9.500, 0, PI2); g.fill(); g.scale(0.82, 0.82); sign(g, tw.k, COL[tw.k]); g.restore(); for (let i = 0; i < tw.lv; i++) { g.fillStyle = i < 5 ? GOLD : "#fff"; g.beginPath(); g.arc(x - (tw.lv - 1) * 3 + i * 6, y + 19, 2.200, 0, PI2); g.fill(); } g.globalAlpha = 1; };

  // Los mandos de abajo se guardan pintados y solo se rehacen cuando cambia algo
  const DY = 480, bar = canvas(W, H - DY, () => {}), bg = bar.getContext("2d"); let was = "";
  const panel = (g) => {
    // Oleada y velocidad
    const ok = !S.w || S.paid, left = S.queue.length + S.foes.length; btn(g, NEXT, ok, ["#ffd968", "#e08a12"]); if (ok) { const c = "#2a1604"; if (!S.w) txt(g, "Empezar", 126, 510, 18, c); else { txt(g, `Siguiente oleada`, 22, 510, 17, c, "left"); txt(g, `+${Math.ceil(S.rest / 60)}`, 200, 510, 17, c, "right"); coinAt(g, 216, 504, 8); } } else txt(g, left === 1 ? "Queda 1 enemigo" : `Quedan ${left} enemigos`, 126, 510, 16, "#cdbfe6", "center", 500);
    btn(g, SPEED, fast > 1, fast === 5 ? ["#ff8a5c", "#d8345f"] : ["#46d6ff", "#1f7fd0"]); txt(g, `Velocidad ×${fast}`, 302, 510, 14);
    // Abajo: las cartas, o la torre tocada
    
    if (sel) { const q = TOWERS[sel.k], cost = upCost(sel), full = sel.lv >= MAXLV; g.fillStyle = "#170d2b"; rr(g, 5, BY, W - 10, 104, 16); g.fill(); g.strokeStyle = COL[sel.k]; g.lineWidth = 2; g.stroke(); tower(g, { ...sel, a: 0, kick: 0 }, 56, BY + 44); txt(g, `Nivel ${sel.lv}`, 56, BY + 86, 14, GOLD); txt(g, q.name, 112, BY + 26, 18, "#fff", "left"); txt(g, q.what, 346, BY + 25, 13, "#cdbfe6", "right", 400);
      btn(g, UPB, !full && S.cash >= cost); if (full) txt(g, "Al máximo", 186, BY + 73, 16, "#cdbfe6"); else { txt(g, "Mejorar", 128, BY + 73, 17, "#fff", "left"); coinAt(g, 210, BY + 67, 8); txt(g, String(cost), 222, BY + 73, 16, "#fff", "left"); } btn(g, SELL, true, ["#5a4a86", "#3a2f5c"]); txt(g, "Vender", 307, BY + 62, 14); txt(g, `+${S.back(sel)}`, 307, BY + 81, 14, GOLD); }
    else TOWERS.forEach((q, i) => { const [x, y, w, h] = CARD(i), c = price(S, i), can = S.cash >= c, on = pick === i; g.fillStyle = on ? "#3a1d63" : "#170d2b"; rr(g, x, y - (on ? 4 : 0), w, h, 14); g.fill(); g.strokeStyle = on ? "#fff" : COL[i]; g.lineWidth = on ? 2.500 : 1.500; g.globalAlpha = can || on ? 1 : 0.5; g.stroke(); const yy = y - (on ? 4 : 0); g.drawImage(TW[i], x + w / 2 - 22, yy + 5, 44, 44); g.save(); g.translate(x + w / 2 + 16, yy + 12); g.fillStyle = "#0a0416"; g.beginPath(); g.arc(0, 0, 9.500, 0, PI2); g.fill(); g.scale(0.85, 0.85); sign(g, i, COL[i]); g.restore(); txt(g, q.name, x + w / 2, yy + 66, 12.500, "#fff", "center", 500); coinAt(g, x + w / 2 - 14, yy + 86, 7); txt(g, String(c), x + w / 2 - 3, yy + 91, 15, can ? GOLD : "#ff8fa0", "left"); g.globalAlpha = 1; });
  };
  const mandos = (g) => {
    const key = [pick, sel && `${sel.x},${sel.y},${sel.lv},${S.cash >= upCost(sel)}`, fast, !S.w || S.paid, Math.ceil(S.rest / 60), S.queue.length + S.foes.length, art.n, ...TOWERS.map((_, i) => `${price(S, i)}${S.cash >= price(S, i)}`)].join();
    if (key !== was) { was = key; bg.setTransform(3, 0, 0, 3, 0, 0); bg.clearRect(0, 0, W, H - DY); bg.translate(0, -DY); panel(bg); } g.drawImage(bar, nope ? Math.sin(t * 1.500) * nope * 5 : 0, DY, W, H - DY);
  };

  return {
    hover: true, debug: () => ({ S, pick, sel, dead }), build: (i, c, r) => S.build(i, c, r), next: call,
    tap(x, y) {
      if (dead) return; if (inside(x, y, NEXT)) return call(); if (inside(x, y, SPEED)) { fast = { 1: 2, 2: 5, 5: 1 }[fast]; sound.slide(); return; }
      if (y >= BY) { if (sel) { if (inside(x, y, UPB)) better(); else if (inside(x, y, SELL)) sell(); else sel = null; return; } const i = TOWERS.findIndex((_, j) => inside(x, y, CARD(j))); if (i < 0) return; if (S.cash < price(S, i)) return poor(); drag = { i, x, y, was: pick === i }; pick = i; sound.slide(); return; }
      const q = cell(x, y); if (!q) return; const tw = S.at(...q); if (tw) { sel = sel === tw ? null : tw; pick = ghost = null; sound.slide(); return; } sel = null; if (pick !== null) ghost = q;
    },
    move(x, y) { if (dead || pick === null) return; if (drag) { if (Math.hypot(x - drag.x, y - drag.y) > 14) drag.on = true; ghost = drag.on ? cell(x, y - 30) : null; } else ghost = cell(x, y); },
    release() { if (dead) return; if (drag) { if (drag.on) { put(ghost); pick = null; } else if (drag.was) pick = null; drag = null; ghost = null; } else if (ghost && pick !== null) { put(ghost); ghost = null; } },
    space: call,
    arrows(code, on) { if (!on || dead) return; const n = /^(?:Digit|Numpad)([1-5])$/.exec(code); if (n) { sel = null; const i = n[1] - 1; pick = pick === i ? null : S.cash < price(S, i) ? (poor(), null) : i; } else if (code === "KeyM") better(); else if (code === "KeyV") sell(); else if (code === "KeyX") fast = { 1: 2, 2: 5, 5: 1 }[fast]; },
    update() {
      t++; for (let i = 0; i < fast; i++) S.step(); for (const f of fxs) f.l -= f.k === "boom" || f.k === "put" ? 0.05 : 0.09; fxs = fxs.filter((f) => f.l > 0); for (const p of tips) { p.y -= 0.6; p.l -= 0.025; } tips = tips.filter((p) => p.l > 0); if (banner && --banner.l <= 0) banner = null; nope = Math.max(0, nope - 0.06); base = Math.max(0, base - 0.04); coin = lerp(coin, S.cash, 0.25);
      if (dead) { dead++; if (dead % 9 === 0 && dead < 80) { k.burst(EX + (R() - 0.5) * 60, EY + (R() - 0.5) * 50, ["#ff4560", GOLD, "#ff9a5c"][dead % 3], 22, 10); sound.noise(0.16, 380, 0.16, { to: 110, type: "lowpass" }); } if (dead === 100) k.over(); }
    },
    draw(g) {
      g.drawImage(GROUND, 0, TOPY, W, ROWS * CELL + 8);
      if (pick !== null) { g.fillStyle = `rgba(125,255,176,${0.13 + Math.sin(t / 12) * 0.05})`; for (let c = 0; c < COLS; c++) for (let r = 0; r < ROWS; r++) if (S.free(c, r)) { rr(g, c * CELL + 4, TOPY + r * CELL + 4, 32, 32, 8); g.fill(); } }
      const ring = (x, y, r, c) => { g.fillStyle = `${c}22`; g.strokeStyle = `${c}aa`; g.lineWidth = 1.500; g.beginPath(); g.arc(x, y, r, 0, PI2); g.fill(); g.stroke(); };
      g.save(); g.beginPath(); g.rect(0, TOPY, W, ROWS * CELL + 4); g.clip();
      if (sel) ring(sel.x, sel.y, sel.st.range, GOLD); const gx = ghost && ghost[0] * CELL + 20, gy = ghost && TOPY + ghost[1] * CELL + 20; if (ghost) ring(gx, gy, stat(pick, 1).range, S.free(...ghost) ? "#7dffb0" : "#ff4560");
      // Enemigos, de lejos a cerca de la salida
      for (const e of S.foes) { const f = IMG[e.kind][[0, 1, 2, 1][Math.floor((t * fast) / (e.kind === "bat" ? 4 : 7) + e.off + 12) % 4]], w = f.width / 3, h = f.height / 3; g.fillStyle = "#0005"; g.beginPath(); g.ellipse(e.x, e.y + e.r, e.r * 0.9, e.r * 0.32, 0, 0, PI2); g.fill(); g.drawImage(f, e.x - w / 2, e.y - h / 2, w, h); if (e.cold > 0) { g.fillStyle = "#8fe0ff50"; g.beginPath(); g.arc(e.x, e.y, e.r + 3, 0, PI2); g.fill(); } if (e.hit > 2) { g.fillStyle = "#ffffff60"; g.beginPath(); g.arc(e.x, e.y, e.r, 0, PI2); g.fill(); } if (e.hp < e.max) { const bw = e.r * 2, y = e.y - h / 2 - 3; g.fillStyle = "#0a0416d0"; g.fillRect(e.x - bw / 2 - 1, y - 1, bw + 2, 5); g.fillStyle = e.hp / e.max > 0.5 ? "#7dffb0" : e.hp / e.max > 0.25 ? GOLD : "#ff4560"; g.fillRect(e.x - bw / 2, y, (bw * e.hp) / e.max, 3); } }
      if (dead < 40) g.drawImage(GARITO, EX - 35 + (base ? Math.sin(t) * base * 3 : 0), EY - 38, 70, 62);
      for (const tw of S.towers) tower(g, tw, tw.x, tw.y); if (sel) { g.strokeStyle = "#fff"; g.lineWidth = 2; rr(g, sel.x - 20, sel.y - 21, 40, 40, 11); g.stroke(); }
      if (ghost && S.free(...ghost)) tower(g, { k: pick, lv: 1, a: 0 }, gx, gy, 0.75);
      for (const b of S.shots) { g.save(); g.translate(b.x, b.y - (b.k === 2 ? Math.sin(clamp(Math.hypot(b.x - b.x0, b.y - b.y0) / (Math.hypot(b.tx - b.x0, b.ty - b.y0) || 1), 0, 1) * Math.PI) * 22 : 0)); if (b.k === 0) { g.rotate(b.a); g.fillStyle = "#fff"; g.fillRect(-4, -5.500, 8, 11); g.fillStyle = "#8b36e0"; g.fillRect(-2.800, -4.300, 5.600, 8.600); } else if (b.k === 1) { g.rotate(b.a); sign(g, 1, FLAKE); } else { g.fillStyle = "#17131f"; g.beginPath(); g.arc(0, 0, 6, 0, PI2); g.fill(); g.strokeStyle = "#ff6b84"; g.lineWidth = 2; g.stroke(); g.fillStyle = GOLD; g.fillRect(3, -8, 3, 3); } g.restore(); }
      for (const f of fxs) { g.globalAlpha = Math.max(0, f.l);
        if (f.k === "zap" || f.k === "beam") { for (const [c, w] of f.k === "zap" ? [["#b05cff", 5], ["#fff", 1.800]] : [["#ffb02e", 4], ["#fff", 1.500]]) { g.strokeStyle = c; g.lineWidth = w; g.beginPath(); f.p.forEach(([x, y], i) => { if (!i) return g.moveTo(x, y); if (f.k === "zap") { const [a, b] = f.p[i - 1]; for (const q of [0.3, 0.65]) g.lineTo(lerp(a, x, q) + Math.sin(f.l * 40 + q * 9 + i) * 6, lerp(b, y, q) + Math.cos(f.l * 40 + q * 7 + i) * 6); } g.lineTo(x, y); }); g.stroke(); } }
        else { const q = 1 - f.l, r = f.r * (0.35 + q * 0.75); g.fillStyle = f.k === "ice" ? "#8fe0ff50" : f.k === "boom" ? "#ff9a3c60" : `${f.c}30`; g.strokeStyle = f.k === "ice" ? FLAKE : f.k === "boom" ? GOLD : f.c; g.lineWidth = 3 * f.l; g.beginPath(); g.arc(f.x, f.y, r, 0, PI2); g.fill(); g.stroke(); } }
      g.globalAlpha = 1; g.restore();
      for (const p of tips) { g.globalAlpha = Math.min(1, p.l * 2); g.lineWidth = 3; g.strokeStyle = "#0a0416"; g.font = "600 14px Outfit, sans-serif"; g.textAlign = "center"; g.strokeText(p.txt, p.x, p.y); g.fillStyle = p.c; g.fillText(p.txt, p.x, p.y); } g.globalAlpha = 1;
      if (banner) { const a = Math.min(1, banner.l / 25); g.globalAlpha = a * 0.75; g.fillStyle = "#0a0416"; g.fillRect(0, TOPY + 168, W, banner.sub ? 62 : 46); g.globalAlpha = a; g.font = "30px Marcellus, serif"; g.textAlign = "center"; g.fillStyle = GOLD; g.fillText(banner.txt, W / 2, TOPY + 201); if (banner.sub) txt(g, banner.sub, W / 2, TOPY + 221, 14, "#cdbfe6", "center", 500); g.globalAlpha = 1; }

      // Marcadores
      crown(g, 22, 24, 0.24, S.hp > 4 ? "#ff7a9c" : t % 20 < 10 ? "#ff4560" : "#ffb0c0", null); txt(g, String(S.hp), 40, 31, 20, "#fff", "left"); coinAt(g, 22, 54, 9); txt(g, String(Math.round(coin)), 40, 61, 20, GOLD, "left"); if (S.w) txt(g, `Oleada ${S.w}`, W / 2, 68, 14, "#cdbfe6", "center", 500);
      mandos(g);
      if (!S.towers.length && !dead && !banner) k.hint(g, pick === null ? "Elige una carta de abajo" : "Ponla junto al camino", TOPY + 205); else if (S.towers.length && !S.w && !banner && !ghost) k.hint(g, "Pulsa Empezar cuando quieras", TOPY + 205);
    },
  };
}
