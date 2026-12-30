// La Horda: un jugador lleva a los zombis y los demás tienen que escapar del mapa. Aquí van sus reglas
export const TROPA = { normal: ["Normal", 6], rapido: ["Rápido", 10], perro: ["Animal", 8], tirador: ["Tirador", 14], blindado: ["Blindado", 26], capitan: ["Capitán", 55], jefe: ["Jefe", 110] };
export const PODER = { furia: ["Furia", 30, 25], romper: ["Reventar", 18, 15], niebla: ["Niebla", 25, 30], apagon: ["Apagón", 35, 30] };
export const LLAVES = 3, SALIDA = 75, LEJOS = 185, TOPE_E = 120;
// Lo que hace falta para irse
export const mision = (S) => { const h = S.horda, k = h.ll.filter((o) => !o.got); return S.fuga ? null : !S.power ? ["Dad la corriente", ""] : k.length ? [`Llaves: ${LLAVES - k.length} de ${LLAVES}`, k.map((o) => S.M.ROOMS[o.room].name).join(", ")] : ["Id a la salida", ""]; };

export function horda(S, A, bots) {
  const { M, G } = S, { T, R, hyp, clamp, at, live, many, fire, as, wound, slide, FOE, BOSS, SAL } = A, { COLS, ROWS, ROOMS, SPOTS } = M, HZ = S.hz, rapida = { rapido: M.fast, perro: M.dog, tirador: M.shooter, blindado: M.heavy, capitan: M.heavy, jefe: "jefe", normal: "normal" };
  // Tres llaves en salas distintas, nunca en la de salida
  const pasos = [0], cola = [0]; while (cola.length) { const c = cola.shift(); for (const d of M.DOORS) if (!d.acto) for (const [a, b] of [[d.a, d.b], [d.b, d.a]]) if (a === c && pasos[b] == null) { pasos[b] = pasos[c] + 1; cola.push(b); } }
  const salas = ROOMS.map((r, i) => i).filter((i) => i && !ROOMS[i].oculta && pasos[i] > 1).sort((a, b) => pasos[b] + R() * 2.2 - pasos[a] - R() * 2.2), ll = []; for (const room of salas) { if (ll.length >= LLAVES) break; const r = ROOMS[room]; for (let i = 0; i < 200; i++) { const x = r.x + 2 + ((R() * (r.w - 4)) | 0), y = r.y + 2 + ((R() * (r.h - 4)) | 0); if (at(x, y) || at(x + 1, y) || at(x - 1, y) || at(x, y + 1)) continue; ll.push({ room, x: (x + 0.5) * T, y: (y + 0.5) * T, got: false }); break; } }
  S.horda = { ll, t: 0, fu: 0, tw: 0 }; const H = () => S.horda; Object.assign(HZ, { ene: 40, pos: 0, cds: {} }); S.round = 3; let goteo = 6, gr = 0;
  const gana = (n) => (HZ.ene = clamp(HZ.ene + n, 0, TOPE_E)), z0 = () => HZ.pos && S.foes.find((z) => z.id === HZ.pos && !z.dead);
  const libre = (x, y) => { const cx = (x / T) | 0, cy = (y / T) | 0, r = S.roomAt(x, y); return r >= 0 && S.open.has(r) && !at(cx, cy); };
  function saca(k, x, y) {
    const kind = rapida[k], q = FOE[kind], n = many(); if (k === "jefe") S.boss = M.TURN[(R() * M.TURN.length) | 0]; const B = k === "jefe" ? BOSS[S.boss] : null, hp = Math.round(A.hpOf(S.round) * q.hp * (B ? 1.3 * (0.4 + n * 0.6) * B.hp : 1) * (k === "capitan" ? 3 : 1));
    A.foe({ kind, boss: B ? S.boss : undefined, capi: k === "capitan" ? 1 : 0, x, y, hp, max: hp, sp: A.speed() * q.sp * (B?.sp || 1), r: q.r, face: (R() * 1e6) | 0, act: 3 }); fire("spawn", S.foes[S.foes.length - 1]);
  }
  // ── Órdenes de quien lleva la horda ──
  const cmd = {
    pon(a) { const [k, x, y] = a || [], c = TROPA[k]?.[1]; if (HZ.pos || !c) return; if (HZ.ene < c || S.foes.length >= 34 || (k === "jefe" && S.foes.some((z) => z.kind === "jefe"))) return fire("noPon", x, y, HZ.ene < c ? "Falta energía" : k === "jefe" ? "Ya hay un jefe" : "Demasiados a la vez"); if (!libre(x, y)) return fire("noPon", x, y, "Ahí no"); if (live().some((p) => hyp(p.x - x, p.y - y) < LEJOS)) return fire("noPon", x, y, "Demasiado cerca"); HZ.ene -= c; saca(k, x, y); fire("puesto", x, y); },
    entra(id) { const z = S.foes.find((z) => z.id === id && !z.dead && z.kind !== "jefe" && !z.fila && !z.huye); if (!z) return; HZ.pos = z.id; HZ.jump++; HZ.nx = null; z.sal = 0.6; fire("dentro", z.x, z.y); },
    sal() { HZ.pos = 0; HZ.jump++; HZ.nx = null; },
    poder(k) { const p = PODER[k]; if (!p || HZ.ene < p[1] || HZ.cds[k] > 0) return fire("noPon", HZ.x, HZ.y, HZ.cds[k] > 0 ? "Aún no" : "Falta energía"); if (k === "romper") { const r = S.wins.filter((w) => S.open.has(w.room) && w.b > 0).sort((a, b) => hyp(a.x * T - HZ.x, a.y * T - HZ.y) - hyp(b.x * T - HZ.x, b.y * T - HZ.y)).slice(0, 4); if (!r.length) return fire("noPon", HZ.x, HZ.y, "No hay ventanas"); for (const w of r) { w.b = 0; w.m = 0; w.shake = 0.4; fire("board", w, false); } } HZ.ene -= p[1]; HZ.cds[k] = p[2]; if (k === "furia") H().fu = 8; if (k === "niebla" || k === "apagon") { S.twist = { k }; H().tw = k === "niebla" ? 15 : 10; } fire("poder", k); },
  };
  // Vuela por el mapa o va dentro de uno
  function mando(dt) {
    const p = HZ, z = z0(); if (p.pos && !z) { p.pos = 0; fire("fuera"); } if (z) { p.x = z.x; p.y = z.y; return; }
    if (p.nx != null) { p.x = p.nx; p.y = p.ny; } else vuela(p, dt);
  }
  // El zombi que lleva el jugador: anda, golpea a quien tenga delante y salta
  function mio(z, dt) {
    const i = HZ.inp, l = hyp(i.mx, i.my), q = FOE[z.kind], b = hyp(HZ.nzx || 0, HZ.nzy || 0); let sp = Math.min(150, Math.max(92, z.sp * 1.45)) * (z.ice > 0 ? 0.5 : 1) * (H().fu > 0 ? 1.3 : 1), mx = l > 0.12 ? i.mx / Math.max(1, l) : 0, my = l > 0.12 ? i.my / Math.max(1, l) : 0; z.sal = Math.max(0, (z.sal || 0) - dt); if (l > 0.12) z.rumbo = Math.atan2(my, mx);
    if (i.fire && z.sal <= 0) { const a = i.aim ?? z.rumbo ?? 0; z.sal = 2.4; if (z.kind === M.shooter) S.cards.push({ x: z.x, y: z.y - 6, vx: Math.cos(a) * 210, vy: Math.sin(a) * 210, t: 2, hit: q.hit * 1.2, k: 0 }); else z.imp = { t: z.kind === M.heavy ? 0.42 : 0.3, a }; fire("zarpa", z); }
    if (z.imp) { z.imp.t -= dt; mx = Math.cos(z.imp.a) * 3.4; my = Math.sin(z.imp.a) * 3.4; if (z.imp.t <= 0) z.imp = null; }
    z.vx *= 0.86; z.vy *= 0.86; slide(z, (mx * sp + z.vx) * dt, (my * sp + z.vy) * dt, Math.min(z.r, 13)); if (Math.abs(mx) > 0.1) z.dir = mx < 0 ? -1 : 1; z.wob += hyp(mx, my) * sp * dt * 0.1; z.bite = Math.max(0, (z.bite || 0) - dt);
    const p = live().sort((a, b) => hyp(a.x - z.x, a.y - z.y) - hyp(b.x - z.x, b.y - z.y))[0]; if (p && z.cd <= 0 && hyp(p.x - z.x, p.y - z.y) < z.r + 18) { z.cd = 0.7; z.bite = 0.28; z.imp = null; as(p, () => wound(q.hit * 1.15, z)); }
  }
  // ── Supervivientes que lleva el juego ──
  const F = new Map();
  function campo(p, tx, ty) {   // distancia a la meta, contando con las puertas que se pueden comprar
    const key = `${tx},${ty},${S.doors.filter((d) => d.open).length},${S.power}`; let f = F.get(p.n); if (f?.key === key) return f; const D = new Int16Array(COLS * ROWS).fill(-1), P = new Map(); for (const d of S.doors) if (!d.open && !d.acto && (!d.power || S.power)) for (const [x, y] of d.t) P.set(y * COLS + x, d); const Q = new Int32Array(COLS * ROWS); let h = 0, n = 0; const s = ty * COLS + tx; D[s] = 0; Q[n++] = s;
    while (h < n) { const c = Q[h++], x = c % COLS; for (const e of [x > 0 ? c - 1 : -1, x < COLS - 1 ? c + 1 : -1, c - COLS, c + COLS]) if (e >= 0 && e < D.length && D[e] < 0 && (!G[e] || P.has(e))) { D[e] = D[c] + 1; Q[n++] = e; } } f = { key, D, P }; F.set(p.n, f); return f;
  }
  const junto = (s) => { for (const [a, b] of [[0, 1], [0, -1], [1, 0], [-1, 0], [0, 2]]) if (!at(s.x + a, s.y + b)) return [s.x + a, s.y + b]; return [s.x, s.y]; };
  function meta(p) {
    const c = S.ps.find((o) => o !== p && o.out === 1 && !o.hor); if (c) return [(c.x / T) | 0, (c.y / T) | 0, "ayuda"]; const f = S.fuga; if (f) return [(SAL[0] / T) | 0, (SAL[1] / T) | 0, "sale"]; if (!S.power) return [...junto(SPOTS.find((s) => s.k === "power")), "luz"];
    const k = H().ll.filter((o) => !o.got).sort((a, b) => hyp(a.x - p.x, a.y - p.y) - hyp(b.x - p.x, b.y - p.y))[0]; return k ? [(k.x / T) | 0, (k.y / T) | 0, "llave"] : [(SAL[0] / T) | 0, (SAL[1] / T) | 0, "huir"];
  }
  function cerebro(p, dt) {
    const i = { mx: 0, my: 0, aim: null, fire: false, auto: true }; p.inp = i; if (p.out || p.off) return; p.money += 12 * dt; if ((p.bt = (p.bt || 0) - dt) <= 0 || !p.meta) { p.bt = 0.5; p.meta = meta(p); }
    if (p.money > 2600 && p.guns[p.i].id === "pistola") { p.money -= 1200; p.guns[p.i] = A.gun("fusil"); } if (p.money > 5200 && !p.perks.has("vida")) { p.money -= 2500; p.perks.add("vida"); p.max = p.hp = 220; } if (p.money > 7500 && !p.guns[p.i].up) { p.money -= 5000; const g = p.guns[p.i]; g.up = true; Object.assign(g, S.full(g)); }
    { const g = p.guns[p.i]; if (!g.m && !g.s) Object.assign(g, S.full(g)); }
    const [tx, ty, que] = p.meta, f = campo(p, tx, ty), cx = (p.x / T) | 0, cy = (p.y / T) | 0, d0 = f.D[cy * COLS + cx]; let gx = 0, gy = 0;
    if (d0 > (que === "sale" ? 1 : 0)) { let b = d0, bx = cx, by = cy; for (const [x, y] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const v = f.D[(cy + y) * COLS + cx + x]; if (v >= 0 && v < b) { b = v; bx = cx + x; by = cy + y; } } const D = f.P.get(by * COLS + bx); if (D) { const o = as(p, () => A.lista()).find((o) => o.key === `d${D.a}${D.b}`); if (o) { const l = live(), falta = o.cost - p.money; if (falta > 0 && l.reduce((n, q) => n + q.money, 0) >= o.cost) for (const q of l) { if (q === p || p.money >= o.cost) continue; const c = Math.min(q.money, o.cost - p.money); q.money -= c; p.money += c; } if (p.money >= o.cost) as(p, o.go); } } else { const ex = (bx + 0.5) * T - p.x, ey = (by + 0.5) * T - p.y, l = hyp(ex, ey) || 1; gx = ex / l; gy = ey / l; } }
    if ((que === "luz" || que === "huir") && d0 <= 1) { const o = as(p, () => A.lista()).find((o) => o.key === (que === "luz" ? "luz" : "huir")); if (o) as(p, o.go); }
    // Apartarse de los que vienen encima, y no pisarse entre ellos
    let ax = 0, ay = 0, cerca = 0; for (const q of live()) { const ex = p.x - q.x, ey = p.y - q.y, l = hyp(ex, ey); if (q !== p && l < 34) { ax += l ? (ex / l) * 0.5 : p.n - 1.5; ay += l ? (ey / l) * 0.5 : 0; } } for (const z of S.foes) { if (z.dead || z.st === "out") continue; const ex = p.x - z.x, ey = p.y - z.y, l = hyp(ex, ey) || 1; if (l > 112) continue; const w = (1 - l / 112) * (z.kind === "jefe" ? 2 : 1); ax += (ex / l) * w; ay += (ey / l) * w; cerca++; }
    for (const o of S.pools) { const l = hyp(p.x - o.x, p.y - o.y) || 1; if (l < o.r + 16) { ax += ((p.x - o.x) / l) * 2; ay += ((p.y - o.y) / l) * 2; } } if (cerca && !at(((p.x + ax * 40) / T) | 0, ((p.y + ay * 40) / T) | 0) === false) { const t = ax; ax = -ay; ay = t; }
    i.mx = gx * (cerca ? 0.75 : 1) + ax * 1.5; i.my = gy * (cerca ? 0.75 : 1) + ay * 1.5; const l = hyp(i.mx, i.my); if (l > 1) { i.mx /= l; i.my /= l; } if (cerca > 4 && p.nades && R() < dt * 0.8) as(p, () => A.nade());
  }
  function step(dt) {
    const h = H(), n = many(); h.t += dt; h.fu = Math.max(0, h.fu - dt); if (S.twist && (h.tw -= dt) <= 0) S.twist = null; for (const k in HZ.cds) HZ.cds[k] = Math.max(0, HZ.cds[k] - dt);
    if (!HZ.off) gana(dt * 3.1 * ({ casino: 1.4, penal: 1.2 }[M.id] || 1) * (0.55 + 0.45 * n) * (1 + h.t / 420)); const r = 3 + Math.floor(h.t / 42); if (r > S.round) { S.round = r; S.dropN = 0; for (const p of S.ps) { p.fixed = 0; p.nades = Math.min(4, p.nades + 1); } }
    // Unos pocos vienen solos, para que nunca falte de qué ganar puntos
    if ((goteo -= dt) <= 0) { goteo = S.fuga ? 2.4 : 5; if (S.foes.length < 5 + n * 2) A.spawn("normal"); }
    for (const o of h.ll) if (!o.got) { const p = live().find((p) => hyp(p.x - o.x, p.y - o.y) < 26); if (p) as(p, () => { o.got = true; me20(p); fire("llave", o.x, o.y, h.ll.filter((q) => q.got).length); }); }
    if (bots) for (const p of S.ps) if (!p.hor) cerebro(p, dt);
  }
  const me20 = (p) => { p.score += 100; p.money += 500; };
  if (many() === 1) for (const p of S.ps) if (!p.hor) { p.guns.push(A.gun("subfusil")); p.perks.add("caldo"); } for (const p of S.ps) p.money = 1000;
  return { step, mando, mio, cmd, gana, es: (z) => HZ.pos === z.id, listo: () => S.power && H().ll.every((o) => o.got) };
}
export const vuela = (p, dt, w) => { const i = p.inp, l = Math.hypot(i.mx, i.my); if (l > 0.12) { p.x += (i.mx / Math.max(1, l)) * 560 * dt; p.y += (i.my / Math.max(1, l)) * 560 * dt; } p.mv = false; };
