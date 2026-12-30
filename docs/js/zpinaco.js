// La Pinacoteca: un museo de noche, sus cuadros y su secreto
const T = 32;
const ROOMS = [
  { name: "Vestíbulo", x: 26, y: 54, w: 34, h: 13 }, { name: "Taquillas y ropero", x: 2, y: 54, w: 23, h: 13 }, { name: "Tienda y café", x: 61, y: 54, w: 25, h: 13 }, { name: "Galería central", x: 21, y: 38, w: 46, h: 15 },
  { name: "Sala oscura", x: 2, y: 38, w: 18, h: 15 }, { name: "Esculturas", x: 68, y: 38, w: 18, h: 15 }, { name: "Sala de retratos", x: 2, y: 22, w: 22, h: 15 }, { name: "Bodegones", x: 25, y: 22, w: 17, h: 15 },
  { name: "Taller de restauración", x: 43, y: 22, w: 20, h: 15 }, { name: "Claustro", x: 64, y: 22, w: 22, h: 15 }, { name: "Almacén de cuadros", x: 2, y: 6, w: 34, h: 15 }, { name: "Cámara acorazada", x: 37, y: 6, w: 24, h: 15 }, { name: "Sala de copistas", x: 62, y: 6, w: 24, h: 15 },
];
const D = (a, b, cost, x, y, vert, power) => ({ a, b, cost, t: vert ? [[x, y], [x, y + 1]] : [[x, y], [x + 1, y]], ...(power ? { power: true } : {}) });
const DOORS = [
  D(0, 1, 750, 25, 59, 1), D(0, 2, 750, 60, 59, 1), D(0, 3, 1000, 42, 53), D(1, 4, 1000, 10, 53), D(2, 5, 1000, 76, 53), D(4, 3, 1000, 20, 45, 1), D(5, 3, 1000, 67, 45, 1), D(4, 6, 1250, 8, 37), D(3, 7, 1250, 32, 37), D(3, 8, 1250, 52, 37), D(5, 9, 1250, 76, 37),
  D(6, 7, 1250, 24, 29, 1), D(7, 8, 1250, 42, 29, 1), D(8, 9, 1250, 63, 29, 1), D(6, 10, 1500, 12, 21), D(9, 12, 1500, 74, 21), D(8, 11, 2000, 52, 21, 0, 1), D(10, 11, 1500, 36, 13, 1), D(12, 11, 1500, 61, 13, 1),
  // Paredes que caen solas al llegar a cada acto
  { ...D(1, 3, 0, 22, 53), acto: 1 }, { ...D(10, 7, 0, 32, 21), acto: 2 }, { ...D(2, 3, 0, 64, 53), acto: 3 },
];
const WINDOWS = [[0, 32, 67, 0, 1], [0, 53, 67, 0, 1], [1, 1, 57, -1, 0], [1, 5, 67, 0, 1], [1, 21, 67, 0, 1], [2, 86, 57, 1, 0], [2, 69, 67, 0, 1], [2, 80, 67, 0, 1], [4, 1, 42, -1, 0], [4, 1, 49, -1, 0], [5, 86, 42, 1, 0], [5, 86, 49, 1, 0], [6, 1, 25, -1, 0], [6, 1, 33, -1, 0], [9, 86, 25, 1, 0], [9, 86, 31, 1, 0], [10, 1, 10, -1, 0], [10, 8, 5, 0, -1], [10, 30, 5, 0, -1], [11, 45, 5, 0, -1], [11, 52, 5, 0, -1], [12, 66, 5, 0, -1], [12, 80, 5, 0, -1], [12, 86, 14, 1, 0]].map(([room, x, y, dx, dy]) => ({ room, x, y, dx, dy }));
// Charcos de óleo por los que salen donde no hay ventanas
const HOLES = [[3, 22, 48], [3, 65, 42], [3, 45, 48], [7, 27, 30], [7, 39, 25], [8, 45, 30], [8, 60, 28], [11, 39, 19]].map(([room, x, y]) => ({ room, x, y }));
const FURN = [
  ["columna", 31, 57, 1, 1, 1], ["columna", 31, 63, 1, 1, 1], ["columna", 54, 57, 1, 1, 1], ["columna", 54, 63, 1, 1, 1], ["mostrador", 46, 62, 5, 2], ["divan", 34, 65, 4, 1], ["divan", 47, 65, 4, 1], ["cordon", 38, 56, 1, 1], ["cordon", 47, 56, 1, 1], ["busto", 27, 55, 1, 1, 1], ["busto", 57, 55, 1, 1, 1],
  ["mostrador", 5, 59, 6, 2], ["ropero", 15, 58, 7, 1, 1], ["ropero", 15, 62, 7, 1, 1], ["maletas", 4, 64, 3, 1], ["divan", 9, 64, 3, 1],
  ["vitrina", 64, 57, 4, 2], ["vitrina", 70, 57, 4, 2], ["barra", 79, 57, 5, 2], ["velador", 65, 62, 2, 2], ["velador", 72, 62, 2, 2], ["velador", 79, 62, 2, 2],
  ...[24, 36, 49, 61].flatMap((x) => [["columna", x, 41, 1, 1, 1], ["columna", x, 50, 1, 1, 1]]), ["divan", 28, 41, 4, 2], ["divan", 55, 41, 4, 2], ["divan", 28, 49, 4, 2], ["divan", 55, 49, 4, 2],
  ["mampara", 5, 41, 1, 3, 1], ["mampara", 14, 41, 1, 3, 1], ["mampara", 5, 48, 1, 3, 1], ["mampara", 14, 48, 1, 3, 1], ["divan", 8, 45, 4, 2],
  ["busto", 69, 39, 1, 1, 1], ["busto", 84, 40, 1, 1, 1], ["busto", 84, 51, 1, 1, 1],
  ["divan", 6, 28, 4, 2], ["divan", 15, 28, 4, 2], ["mampara", 6, 32, 5, 1, 1], ["mampara", 14, 32, 5, 1, 1], ["busto", 3, 30, 1, 1, 1], ["busto", 21, 26, 1, 1, 1], ["busto", 21, 34, 1, 1, 1],
  ["bodegon", 31, 27, 5, 2], ["vitrina", 27, 32, 3, 1], ["vitrina", 36, 32, 3, 1],
  ["caballete", 47, 27, 2, 2], ["caballete", 56, 26, 2, 2], ["mesa", 49, 32, 5, 2], ["mesa", 58, 32, 3, 2], ["estante", 48, 22, 3, 1, 1],
  ["fuente", 73, 27, 4, 4], ["cipres", 68, 25, 1, 1, 1], ["cipres", 81, 25, 1, 1, 1], ["cipres", 68, 33, 1, 1, 1], ["cipres", 81, 33, 1, 1, 1], ["seto", 70, 25, 3, 1], ["seto", 78, 25, 2, 1], ["seto", 70, 33, 4, 1], ["seto", 78, 33, 2, 1],
  ...[5, 10, 15, 23, 28].map((x) => ["peine", x, 9, 1, 8, 1]), ["cajon", 18, 16, 3, 2], ["cajon", 32, 8, 3, 2], ["cajon", 32, 17, 2, 2],
  ["cajas", 38, 6, 6, 1, 1], ["cajas", 54, 6, 6, 1, 1], ["vitrina", 41, 10, 3, 2], ["vitrina", 54, 10, 3, 2], ["vitrina", 41, 16, 3, 2], ["vitrina", 54, 16, 3, 2],
  ["caballete", 65, 9, 2, 2], ["caballete", 69, 12, 2, 2], ["caballete", 77, 9, 2, 2], ["caballete", 81, 12, 2, 2], ["caballete", 66, 16, 2, 2], ["caballete", 78, 16, 2, 2], ["mesa", 71, 16, 4, 2],
].map(([k, x, y, w, h, tall]) => ({ k, x, y, w, h, tall: !!tall }));
const W = (id, x, y, room) => ({ k: "gun", id, x, y, room }), P = (id, x, y, room) => ({ k: "perk", id, x, y, room, solid: 1 }), B = (x, y, room) => ({ k: "box", x, y, w: 2, room, solid: 1 });
// Diez retratos de la misma casa: cinco son copias. Cuatro estatuas alrededor del centro. Dos parejas de cuadros que comunican
const CU = [[24, 37, 3], [38, 37, 3], [62, 37, 3], [5, 37, 4], [14, 37, 4], [5, 21, 6], [17, 21, 6], [28, 21, 7], [36, 21, 7], [57, 21, 8]];
export const CENTRO = [76.5 * T, 45.5 * T];
const SPOTS = [
  W("recortada", 35, 53, 0), W("subfusil", 1, 62, 1), W("fusil", 86, 62, 2), W("barredora", 58, 37, 3), W("remachadora", 42, 33, 8), W("as", 86, 34, 9),
  P("caldo", 59, 54, 0), P("recarga", 2, 54, 1), P("correr", 85, 54, 2), P("vida", 21, 38, 3), P("gatillo", 2, 38, 4), P("botin", 85, 38, 5), P("chispa", 2, 22, 6), P("mula", 41, 22, 7), P("ojo", 85, 22, 9),
  { k: "trap", i: 0, d: 5, x: 20, y: 43, room: 3 }, { k: "trap", i: 1, d: 6, x: 67, y: 43, room: 3 }, { k: "bench", x: 21, y: 54, room: 1, solid: 1 }, { k: "tienda", x: 13, y: 54, w: 2, room: 1, solid: 1 }, { k: "power", x: 18, y: 6, room: 10, solid: 1 }, { k: "up", x: 48, y: 6, w: 2, room: 11, solid: 1 },
  { k: "paleta", x: 45, y: 22, room: 8, solid: 1 }, { k: "marco", x: 48, y: 13, room: 11, solid: 1 }, { k: "hueco", x: 44, y: 37, w: 2, room: 3 },
  ...CU.map(([x, y, room], i) => ({ k: "cuadro", i, x, y, w: 2, room })), ...[[76, 41], [81, 45], [76, 49], [71, 45]].map(([x, y], i) => ({ k: "estatua", i, x, y, room: 5, solid: 1 })),
  ...[[21, 21, 6], [71, 37, 5], [17, 53, 1], [71, 5, 12]].map(([x, y, room], i) => ({ k: "salto", i, x, y, w: 2, room })),
  B(14, 66, 1), B(64, 66, 2), B(15, 52, 4), B(69, 52, 5), B(29, 36, 7), B(25, 20, 10), B(81, 20, 12),
];
export const COPIAS = 5, PIGMENTO = 10, PIEZAS = ["El mango", "La virola", "Las cerdas"], COLORES = [[4, "Negro de hueso", "#6a6478"], [9, "Verde de cobre", "#5ac08a"], [5, "Rojo de cochinilla", "#e0483a"]];
// Los rayos de la alarma: unos barren de lado y otros de arriba abajo. [vertical, dónde]
export function rayos(t, i) {
  const r = ROOMS[i], X = r.x * T, Y = r.y * T, w = r.w * T, h = r.h * T, v = (p, f) => 0.5 + 0.46 * Math.sin(t * f + p);
  return i === 11 ? [[1, X + w * (0.06 + 0.36 * v(0, 0.8))], [1, X + w * (0.94 - 0.36 * v(1.3, 0.7))], [0, Y + h * (0.1 + 0.34 * v(2.2, 0.9))], [0, Y + h * (0.94 - 0.34 * v(0.7, 1))]] : [[1, X + w * v(0, 0.35)], [1, X + w * v(2.4, 0.28)], [1, X + w * v(4.2, 0.42)], [0, Y + h * v(1, 0.6)]];
}
function hooks(S, A) {
  const { fire, spawn, glory, live, many, R, hyp } = A, mez = (n) => Array.from({ length: n }, (_, i) => i).sort(() => R() - 0.5);
  Object.assign(S.egg, { falsos: mez(10).slice(0, COPIAS), quit: [], est: [0, 0, 0, 0], pig: [0, 0, 0], lleva: -1, salto: 0, rel: 0, pin: [[30, 64, 0], [66, 60, 2], [34, 25, 7]].map(([x, y, room]) => ({ x: (x + 0.5) * T, y: (y + 0.5) * T, room, got: false })), hay: false });
  // Las estatuas se desordenan girándolas igual que lo hará el jugador: así siempre tiene solución
  const gira = (i) => { const q = S.egg.est; q[i] = (q[i] + 1) % 4; q[(i + 1) % 4] = (q[(i + 1) % 4] + 1) % 4; }; do { for (let k = 0; k < 9; k++) gira((R() * 4) | 0); } while (S.egg.est.filter(Boolean).length < 3);
  let ref = 9, robo = 0, copias = 0, ult = 0; const E = () => S.egg, corta = (i, daño) => {
    const L = rayos(S.t, i); for (const p of live()) if (S.roomAt(p.x, p.y) === i && p.safe <= 0 && L.some(([v, q]) => Math.abs((v ? p.x : p.y) - q) < 11)) A.as(p, () => { A.wound(daño, null); fire("rayo", p.x, p.y); if (i === 11 && S.t - ult > 4) { ult = S.t; for (let k = 0; k < 3 && S.foes.length < 24; k++) spawn(S.M.fast); } }); return L; };
  return {
    resume() { const e = E(); e.pin ||= []; e.salto = 0; e.rel = 0; if (e.step === 5 && !S.foes.some((z) => z.banca)) e.step = 4; if (S.ps.length <= e.lleva) e.lleva = 0; },
    kill(z) { const e = E(); if (z.kind === "ladron") { A.drop(z.x, z.y, ["barra", "rojo", "doble", "jackpot"][(R() * 4) | 0]); fire("devuelto", z.x, z.y); for (const p of live()) A.as(p, () => A.pay(500, p.x, p.y - 20, true)); }
      if (e.step === 2) { const r = S.roomAt(z.x, z.y), i = COLORES.findIndex((c) => c[0] === r); if (i >= 0 && e.pig[i] < PIGMENTO) { e.pig[i]++; fire("pigmento", z, i, e.pig[i]); if (e.pig.every((n) => n >= PIGMENTO)) { e.step = 3; glory(250); fire("pigmentos"); } } } },
    options(L, me, hot) {
      const e = E(); for (const s of S.M.SPOTS) { if (!S.open.has(s.room)) continue; const m = hot(s.x, s.y, s.w || 1); if (m > 40) continue;
        if (s.k === "cuadro" && S.power && e.step === 0 && !e.quit.includes(s.i)) L.push({ m: m - 12, key: "cuadro", txt: "Descolgar el retrato", sub: `${e.quit.length} de ${COPIAS} copias`, cost: 0, go() { if (e.falsos.includes(s.i)) { e.quit.push(s.i); fire("copia", s, e.quit.length); if (e.quit.length >= COPIAS) { e.step = 1; glory(150); fire("copias"); } } else { if (S.t - ult < 3) return; ult = S.t; fire("original", s); for (let k = 0; k < 4 + many(); k++) spawn(k % 2 ? "normal" : S.M.fast); } } });
        if (s.k === "estatua" && e.step === 1) L.push({ m: m - 12, key: "estatua", txt: "Girar la estatua", sub: "La siguiente gira con ella", cost: 0, go() { gira(s.i); fire("gira", s, e.est.filter((q) => !q).length); if (e.est.every((q) => !q)) { e.step = 2; e.pig = [0, 0, 0]; glory(200); fire("estatuas"); } } });
        if (s.k === "marco" && e.step === 3 && e.lleva < 0) L.push({ m: m - 12, key: "marco", txt: "Coger el marco vacío", sub: "", cost: 0, go() { e.lleva = me.n; glory(150); fire("marco", s); } });
        if (s.k === "hueco" && e.step === 3 && e.lleva === me.n) L.push({ m: m - 12, key: "hueco", txt: "Colgar el marco", sub: "Falta algo dentro", cost: 0, go() { e.lleva = -1; e.step = 4; fire("cuelga", s); } });
        if (s.k === "hueco" && e.step === 4) L.push({ m: m - 12, key: "firma", txt: "Firmar con su nombre", sub: "Vendrá a reclamarlo", cost: 0, go() { e.step = 5; copias = 0; ref = 7; glory(300); fire("bet"); const hp = Math.round(A.hpOf(S.round) * 36 * (0.4 + many() * 0.6)); A.foe({ kind: "jefe", boss: "copista", banca: true, x: 45 * T, y: 44 * T, hp, max: hp, sp: 62, r: 28, help: 8 }); } });
        if (s.k === "paleta") { const n = e.pin.filter((p) => p.got).length, tiene = me.guns.some((g) => g.id === "pincel"), q = tiene && me.guns.find((g) => g.id === "pincel"); if (!e.hay) L.push({ m, key: "paleta", txt: n < 3 ? `Piezas del pincel: ${n} de 3` : "Montar el pincel", sub: n < 3 ? "Están repartidas por el museo" : "", cost: 0, no: n < 3, go() { if (n < 3) return; e.hay = true; A.give("pincel"); glory(200); fire("pincel", s); } }); else L.push({ m, key: "paleta2", txt: tiene ? "Rellenar el pincel" : "Otro pincel", sub: "", cost: tiene ? 2500 : 4000, no: me.money < (tiene ? 2500 : 4000), go() { if (!A.spend(tiene ? 2500 : 4000)) return; if (tiene) Object.assign(q, S.full(q)); else A.give("pincel"); fire("pincel2", s); } }); }
        if (s.k === "salto" && S.power) { const o = S.M.SPOTS.find((q) => q.k === "salto" && q.i === (s.i ^ 1)), ok = S.open.has(o.room); L.push({ m: m + 2, key: "salto", txt: ok ? "Cruzar el cuadro" : "El otro lado está cerrado", sub: ok ? (e.salto > S.t ? "La pintura aún está húmeda" : S.M.ROOMS[o.room].name) : S.M.ROOMS[o.room].name, cost: 0, no: !ok || e.salto > S.t, go() { if (!ok || e.salto > S.t) return; e.salto = S.t + 20; fire("cruza", me.x, me.y); me.x = (o.x + 1) * T; me.y = (o.y + 1.7) * T; me.vx = me.vy = 0; me.jump++; me.nx = null; me.safe = Math.max(me.safe, 1.2); fire("cruza", me.x, me.y); } }); } }
    },
    step(dt) {
      const e = E(), l = live(); e.rel = Math.round(S.t * 100) / 100; if (e.lleva >= 0 && !l.some((p) => p.n === e.lleva)) { e.lleva = -1; fire("marcoVuelve"); }
      if (S.power) for (const o of e.pin) if (!o.got && S.open.has(o.room)) { const p = l.find((p) => hyp(p.x - o.x, p.y - o.y) < 25); if (p) A.as(p, () => { o.got = true; fire("piezaPincel", o, e.pin.indexOf(o), e.pin.filter((q) => q.got).length); }); }
      if (e.step === 3) corta(11, 26); if (S.twist?.k === "alarma" && S.open.has(3)) { const L = corta(3, 18); for (const z of [...S.foes]) if (!z.dead && z.st === "in" && z.kind !== "jefe" && !z.huye && S.roomAt(z.x, z.y) === 3 && !(z.quema > S.t) && L.some(([v, q]) => Math.abs((v ? z.x : z.y) - q) < 8)) { z.quema = S.t + 1; A.hurt(z, z.max * 0.3, { area: true, quiet: true }); } }
      // Un ladrón cruza la galería con un cuadro bajo el brazo. Si lo paras, hay premio
      if (S.round >= 3 && S.round % 4 === 3 && robo !== S.round && S.open.has(3) && S.left < S.all * 0.6 && !S.big) { robo = S.round; const hp = Math.round(A.hpOf(S.round) * 5 * (0.5 + many() * 0.5)); A.foe({ kind: "ladron", huye: 24, st: "in", x: 23 * T, y: 45.5 * T, hp, max: hp, sp: 120, r: 12, act: 9, dir: 1 }); fire("robado"); }
      for (const z of S.foes) if (z.huye && !z.dead) { z.huye -= dt; const v = 128 * (z.ice > 0 ? 0.5 : 1) * dt * z.dir; z.x += v; z.y = (45.5 + Math.sin(S.t * 2.2) * 0.5) * T; z.wob += Math.abs(v) * 0.13; if (z.x > 65 * T) z.dir = -1; if (z.x < 23 * T) z.dir = 1; if (z.huye <= 0) { z.dead = true; fire("escapa", z.x, z.y); } }
      if (e.step === 5) { const z = S.foes.find((z) => z.banca); if (z && copias < 2 && z.hp < z.max * (copias ? 0.33 : 0.66)) { copias++; for (const k of [-1, 1]) A.foe({ kind: "jefe", boss: "copista", mini: true, x: z.x + k * 40, y: z.y, hp: Math.round(z.max * 0.07), max: Math.round(z.max * 0.07), sp: 74, r: 22, act: 2 + R() * 2 }); fire("desdobla", z.x, z.y); }
        if ((ref -= dt) <= 0) { ref = 9; if (S.foes.length < 18 + many() * 4) for (let i = 0; i < 2 + many(); i++) spawn(R() < 0.3 ? S.M.fast : "normal"); } }
    },
  };
}
export const PINACO = {
  id: "pinaco", COLS: 88, ROWS: 70, ROOMS, DOORS, WINDOWS, HOLES, FURN, SPOTS, start: [42, 60], WELL: [45 * T, 45 * T], WHEEL: [42 * T, 60 * T], SOULS: 0, steps: 6, maxQ: 1.3, prize: [45 * T, 46 * T], hooks,
  focos: ROOMS.flatMap((r, i) => { if (i === 9) return []; const n = Math.max(2, Math.round(r.w / 9)); return Array.from({ length: n }, (_, k) => [(r.x + (k + 0.5) * (r.w / n)) * T, (r.y + (k % 2 ? 0.72 : 0.3) * r.h) * T, 165, 1]); }),
  TURN: ["guarda", "dama", "despensero", "cincel", "iluminador"], TWISTS: ["apagon", "niebla", "alarma", "estampida"], dog: "perro", fast: "boceto", heavy: "armadura", shooter: "paletero",
  out: [9], partRooms: [2, 4, 7], shoeRooms: [0, 1, 5], tonicWord: "bebida",
  txt: { power: "Encender las salas", noPower: "Hay que encender las salas", box: "Caja de embalaje", trap: "Reja de seguridad", turret: "torreta", parts: ["Trípode", "Motor", "Cañón"], bench: "Móntala en el banco del ropero", dogs: "Los galgos salen de sus cuadros", boxGone: "La caja se va", boxMoved: "La caja ha cambiado de sala" },
};
