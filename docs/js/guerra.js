// Defensa del Garito, solo las reglas (sin dibujo): mapas, torres, enemigos y oleadas.
export const CELL = 40, COLS = 9, ROWS = 10, TOPY = 78;
// Caminos por casillas: entran por arriba y acaban en el garito. Cambian cada semana, el mismo para todos
export const MAPS = [
  ["El callejón", [[1, -1], [1, 1], [7, 1], [7, 4], [1, 4], [1, 7], [7, 7], [7, 9]]],
  ["La rotonda", [[4, -1], [4, 1], [1, 1], [1, 4], [7, 4], [7, 7], [3, 7], [3, 9]]],
  ["El polígono", [[7, -1], [7, 3], [4, 3], [4, 1], [1, 1], [1, 6], [7, 6], [7, 8], [2, 8], [2, 9]]],
  ["El parking", [[1, -1], [1, 4], [3, 4], [3, 1], [6, 1], [6, 6], [1, 6], [1, 8], [5, 8], [5, 9]]],
];
export const mapOf = (day) => { const d = new Date(`${day || "2026-12-28"}T00:00:00Z`); return Math.floor((d / 864e5 + 3) / 7) % MAPS.length; };
export const TOWERS = [
  { key: "tiro", name: "Lanzador", what: "Rápido y barato", tier: 1, cost: 50, range: 92, dmg: 10, rate: 30 },
  { key: "frio", name: "Heladero", what: "Frena a los que toca", tier: 2, cost: 70, range: 84, dmg: 5, rate: 42, splash: 34, slow: 0.5 },
  { key: "bomba", name: "Petardero", what: "Explota y da a varios", tier: 3, cost: 110, range: 100, dmg: 22, rate: 78, splash: 46 },
  { key: "rayo", name: "Calambre", what: "Salta entre enemigos", tier: 4, cost: 150, range: 96, dmg: 20, rate: 54, chain: 3 },
  { key: "mira", name: "Puntería", what: "Llega lejos y pega fuerte", tier: 5, cost: 200, range: 178, dmg: 95, rate: 118 },
];
export const MAXLV = 5;
// Cada torre repetida sale un poco más cara: compensa variar y mejorar
export const price = (S, k) => Math.round((TOWERS[k].cost * (1 + 0.16 * S.towers.filter((x) => x.k === k).length)) / 5) * 5;
export const FOES = {
  cut: { hp: 30, v: 0.72, r: 12, pay: 5, p: 1, hurt: 1 }, bat: { hp: 18, v: 1.250, r: 10, pay: 4, p: 1, hurt: 1 }, glue: { hp: 120, v: 0.46, r: 15, pay: 11, p: 3, hurt: 1 },
  lata: { hp: 62, v: 0.66, r: 13, pay: 8, p: 2, hurt: 1, armor: 8 }, big: { hp: 560, v: 0.38, r: 24, pay: 80, p: 20, hurt: 4, armor: 3 },
};
export const upCost = (tw) => Math.round((TOWERS[tw.k].cost * [0.7, 1.150, 1.900, 3.200][tw.lv - 1]) / 5) * 5;
export const stat = (k, lv) => { const q = TOWERS[k], n = lv - 1; return { dmg: q.dmg * 1.620 ** n, range: q.range + n * 7, rate: q.rate * 0.94 ** n, slow: q.slow ? q.slow - n * 0.04 : 0, splash: q.splash ? q.splash + n * 4 : 0, chain: q.chain ? q.chain + n : 0 }; };
// Lo que trae cada oleada: siempre lo mismo, para que la clasificación sea justa
export function wave(w) {
  const l = [], many = (k, n) => { for (let i = 0; i < n; i++) l.push(k); };
  if (w % 5 === 0 && w % 10) many("bat", 8 + w); else many("cut", Math.round(5 + Math.min(w, 24) * 1.100));
  if (w >= 3) many("bat", Math.round(Math.min(w, 26) * 0.6)); if (w >= 5) many("glue", Math.round((Math.min(w, 28) - 3) * 0.38)); if (w >= 8) many("lata", Math.round((Math.min(w, 30) - 6) * 0.5));
  // Mezcla repartida, sin azar
  const out = l.map((k, i) => [(i * 0.618034) % 1, k]).sort((a, b) => a[0] - b[0]).map((q) => q[1]); if (w % 10 === 0) for (let i = 0; i < Math.min(4, w / 10); i++) out.splice(Math.floor((out.length * (i + 1)) / (w / 10 + 1)), 0, "big"); return out;
}
export const tough = (w) => 1.160 ** (w - 1) * 1.035 ** Math.max(0, w - 12);

export function war(map, on = {}) {
  const pts = MAPS[map][1].map(([c, r]) => [c * CELL + CELL / 2, TOPY + r * CELL + CELL / 2]), legs = [], road = new Set(); let len = 0;
  MAPS[map][1].forEach(([c, r], i, a) => { if (!i) return; let [x, y] = a[i - 1]; for (;;) { road.add(`${x},${y}`); if (x === c && y === r) break; x += Math.sign(c - x); y += Math.sign(r - y); } });
  for (let i = 1; i < pts.length; i++) { const [ax, ay] = pts[i - 1], [bx, by] = pts[i], l = Math.hypot(bx - ax, by - ay); legs.push([len, l, ax, ay, (bx - ax) / l, (by - ay) / l]); len += l; }
  const spot = (d) => { let q = legs[0]; for (const l of legs) if (d >= l[0]) q = l; const k = Math.min(q[1], d - q[0]); return [q[2] + q[4] * k, q[3] + q[5] * k, q[4], q[5]]; };
  const S = { t: 0, w: 0, cash: 170, hp: 12, foes: [], towers: [], shots: [], queue: [], gap: 0, rest: 0, dead: false, kills: 0, pts, road, len, spot };
  const free = (c, r) => c >= 0 && c < COLS && r >= 0 && r < ROWS && !road.has(`${c},${r}`) && !S.towers.some((x) => x.c === c && x.r === r);
  S.free = free; S.at = (c, r) => S.towers.find((x) => x.c === c && x.r === r);
  S.build = (k, c, r) => { const cost = price(S, k); if (!free(c, r) || S.cash < cost) return null; S.cash -= cost; const tw = { k, c, r, x: c * CELL + CELL / 2, y: TOPY + r * CELL + CELL / 2, lv: 1, cool: 10, spent: cost, a: -Math.PI / 2, kick: 0, st: stat(k, 1) }; S.towers.push(tw); return tw; };
  S.up = (tw) => { const c = upCost(tw); if (tw.lv >= MAXLV || S.cash < c) return false; S.cash -= c; tw.spent += c; tw.lv++; tw.st = stat(tw.k, tw.lv); return true; };
  S.back = (tw) => Math.round((tw.spent * 0.7) / 5) * 5; S.sell = (tw) => { S.cash += S.back(tw); S.towers.splice(S.towers.indexOf(tw), 1); };
  // Llamar antes a la siguiente da monedas extra
  S.call = () => { if (S.dead || (S.w && !S.paid)) return 0; const early = S.w ? Math.ceil(Math.max(0, S.rest) / 60) : 0; S.cash += early; S.w++; S.queue = wave(S.w); S.gap = 0; S.rest = 0; S.paid = false; on.wave?.(S.w, early); return early; };
  const die = (e) => { e.gone = true; S.kills++; S.cash += FOES[e.kind].pay; on.kill?.(e); };
  const hit = (e, d) => { if (e.gone) return; const ar = FOES[e.kind].armor || 0; e.hp -= Math.max(d * 0.35, d - ar * tough(e.w) ** 0.5); e.hit = 5; if (e.hp <= 0) die(e); };
  const area = (x, y, r, fn) => { for (const e of S.foes) if (!e.gone && Math.hypot(e.x - x, e.y - y) < r + e.r) fn(e); };
  S.step = () => {
    if (S.dead) return; S.t++;
    if (S.queue.length) { if (--S.gap <= 0) { const kind = S.queue.shift(), q = FOES[kind], m = tough(S.w); S.foes.push({ kind, w: S.w, d: 0, hp: q.hp * m, max: q.hp * m, v: q.v * Math.min(1.350, 1 + S.w * 0.008), r: q.r, x: pts[0][0], y: pts[0][1], hit: 0, cold: 0, chill: 1, off: ((S.t * 7) % 13) - 6 }); S.gap = Math.max(12, (kind === "big" ? 60 : 32) - S.w * 0.7); } }
    for (const e of S.foes) { if (e.gone) continue; if (e.cold > 0) e.cold--; if (e.hit) e.hit--; e.d += e.v * (e.cold > 0 ? e.chill : 1); if (e.d >= len) { e.gone = true; S.hp = Math.max(0, S.hp - FOES[e.kind].hurt); on.leak?.(e); if (!S.hp) { S.dead = true; on.lose?.(); return; } continue; } const [x, y, ux, uy] = spot(e.d); e.x = x - uy * e.off; e.y = y + ux * e.off; e.ux = ux; e.uy = uy; }
    for (const tw of S.towers) {
      if (tw.kick > 0) tw.kick -= 0.1; if (tw.cool > 0) { tw.cool--; continue; } const s = tw.st; let best = null;
      for (const e of S.foes) { if (e.gone || Math.hypot(e.x - tw.x, e.y - tw.y) > s.range + e.r * 0.5) continue; const v = tw.k === 1 ? e.d - (e.cold > 12 ? 9999 : 0) : tw.k === 4 ? e.hp : e.d; if (!best || v > best.v) best = { v, e }; }
      if (!best) continue; const e = best.e; tw.cool = s.rate; tw.a = Math.atan2(e.y - tw.y, e.x - tw.x); tw.kick = 1; on.fire?.(tw, e);
      if (tw.k === 3) { const got = [e]; let from = e; hit(e, s.dmg); while (got.length < s.chain) { let n = null, nd = 76; for (const o of S.foes) { if (o.gone || got.includes(o)) continue; const D = Math.hypot(o.x - from.x, o.y - from.y); if (D < nd) { nd = D; n = o; } } if (!n) break; got.push(n); hit(n, s.dmg * 0.8 ** (got.length - 1)); from = n; } on.zap?.(tw, got); }
      else if (tw.k === 4) { on.beam?.(tw, e); hit(e, s.dmg); }
      else S.shots.push({ k: tw.k, x: tw.x, y: tw.y, x0: tw.x, y0: tw.y, e, tx: e.x, ty: e.y, p: 0, v: tw.k === 2 ? 3.600 : tw.k === 1 ? 5 : 7.500, s, a: 0 });
    }
    for (const b of S.shots) {
      if (!b.e.gone) { b.tx = b.e.x; b.ty = b.e.y; } const dx = b.tx - b.x, dy = b.ty - b.y, D = Math.hypot(dx, dy); b.a += 0.35; if (D > b.v) { b.x += (dx / D) * b.v; b.y += (dy / D) * b.v; continue; } b.done = true;
      if (b.k === 0) hit(b.e, b.s.dmg); else area(b.tx, b.ty, b.s.splash, (e) => { hit(e, b.s.dmg); if (b.k === 1) { e.cold = e.kind === "big" ? 45 : 95; e.chill = e.kind === "big" ? 1 - (1 - b.s.slow) * 0.5 : b.s.slow; } }); if (b.k) on.boom?.(b);
    }
    S.shots = S.shots.filter((b) => !b.done); S.foes = S.foes.filter((e) => !e.gone);
    if (S.w && !S.queue.length && !S.foes.length && !S.paid) { S.paid = true; const gain = 22 + S.w * 4; S.cash += gain; S.rest = 60 * 9; on.clear?.(S.w, gain); }
    else if (S.paid && S.rest > 0 && --S.rest <= 0) S.call();
  };
  return S;
}
