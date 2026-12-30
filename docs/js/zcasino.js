// El mapa del casino: salas, puertas, ventanas, muebles y lo que se puede tocar
const T = 32;
// ── El casino ──
const ROOMS = [
  { name: "Recepción", x: 17, y: 33, w: 16, h: 11 }, { name: "Tragaperras", x: 1, y: 27, w: 15, h: 17 }, { name: "Mesas de ruleta", x: 34, y: 27, w: 15, h: 17 },
  { name: "Gran Salón", x: 17, y: 17, w: 16, h: 15 }, { name: "El bar", x: 1, y: 9, w: 15, h: 17 }, { name: "Sala VIP", x: 34, y: 9, w: 15, h: 17 }, { name: "Cámara acorazada", x: 17, y: 3, w: 16, h: 13 },
];
const DOORS = [
  { a: 0, b: 1, cost: 750, t: [[16, 38], [16, 39]] }, { a: 0, b: 2, cost: 750, t: [[33, 38], [33, 39]] }, { a: 0, b: 3, cost: 1000, t: [[24, 32], [25, 32]] },
  { a: 1, b: 4, cost: 1000, t: [[7, 26], [8, 26]] }, { a: 2, b: 5, cost: 1000, t: [[41, 26], [42, 26]] }, { a: 1, b: 3, cost: 1000, t: [[16, 29], [16, 30]] }, { a: 2, b: 3, cost: 1000, t: [[33, 29], [33, 30]] },
  { a: 3, b: 4, cost: 1250, t: [[16, 22], [16, 23]] }, { a: 3, b: 5, cost: 1250, t: [[33, 22], [33, 23]] }, { a: 3, b: 6, cost: 2000, power: true, t: [[24, 16], [25, 16]] },
];
// Ventanas: por dónde entran. [sala, x, y, hacia fuera]
const WINDOWS = [[0, 20, 44, 0, 1], [0, 29, 44, 0, 1], [1, 0, 31, -1, 0], [1, 0, 41, -1, 0], [1, 8, 44, 0, 1], [2, 49, 31, 1, 0], [2, 49, 41, 1, 0], [2, 41, 44, 0, 1], [4, 0, 14, -1, 0], [4, 0, 22, -1, 0], [4, 13, 8, 0, -1], [5, 49, 13, 1, 0], [5, 49, 22, 1, 0], [5, 41, 8, 0, -1], [6, 20, 2, 0, -1], [6, 29, 2, 0, -1]].map(([room, x, y, dx, dy]) => ({ room, x, y, dx, dy }));
const HOLES = [[3, 19, 25], [3, 30, 25]].map(([room, x, y]) => ({ room, x, y }));   // el Gran Salón no tiene ventanas: salen del suelo
// Muebles: [tipo, x, y, ancho, alto, tapa las balas]
const FURN = [
  ["mostrador", 18, 35, 4, 1], ["mostrador", 28, 35, 4, 1], ["sofa", 18, 40, 3, 1], ["sofa", 29, 40, 3, 1], ["planta", 17, 43, 1, 1], ["planta", 32, 43, 1, 1],
  ...[30, 34, 38].flatMap((y) => [["tragaperras", 3, y, 4, 1, 1], ["tragaperras", 9, y, 4, 1, 1]]),
  ["ruleta", 37, 30, 4, 2], ["ruleta", 43, 30, 4, 2], ["blackjack", 37, 35, 4, 2], ["blackjack", 43, 35, 4, 2], ["ruleta", 40, 40, 4, 2],
  ["fuente", 23, 23, 4, 3], ["columna", 20, 20, 1, 1, 1], ["columna", 29, 20, 1, 1, 1], ["columna", 20, 28, 1, 1, 1], ["columna", 29, 28, 1, 1, 1],
  ["estante", 4, 9, 8, 1, 1], ["barra", 4, 12, 8, 1], ["mesa", 4, 16, 2, 2], ["mesa", 10, 16, 2, 2], ["mesa", 4, 21, 2, 2], ["mesa", 10, 21, 2, 2],
  ["poker", 37, 12, 3, 2], ["poker", 43, 12, 3, 2], ["billar", 39, 18, 5, 2], ["sofa", 36, 23, 3, 1], ["sofa", 44, 23, 3, 1],
  ["oro", 19, 6, 2, 2], ["oro", 29, 6, 2, 2], ["caja", 18, 11, 3, 1, 1], ["caja", 29, 11, 3, 1, 1],
].map(([k, x, y, w, h, tall]) => ({ k, x, y, w, h, tall: !!tall }));

// Lo que se puede tocar en el casino
const SPOTS = [
  { k: "gun", id: "recortada", x: 17, y: 32, room: 0 }, { k: "gun", id: "subfusil", x: 0, y: 36, room: 1 }, { k: "gun", id: "fusil", x: 49, y: 36, room: 2 }, { k: "gun", id: "barredora", x: 28, y: 16, room: 3 }, { k: "gun", id: "as", x: 49, y: 17, room: 5 },
  { k: "perk", id: "caldo", x: 31, y: 33, room: 0, solid: 1 }, { k: "perk", id: "recarga", x: 1, y: 27, room: 1, solid: 1 }, { k: "perk", id: "correr", x: 48, y: 27, room: 2, solid: 1 }, { k: "perk", id: "vida", x: 31, y: 17, room: 3, solid: 1 }, { k: "perk", id: "gatillo", x: 1, y: 9, room: 4, solid: 1 },
  { k: "perk", id: "ojo", x: 48, y: 9, room: 5, solid: 1 }, { k: "perk", id: "botin", x: 34, y: 9, room: 5, solid: 1 }, { k: "perk", id: "chispa", x: 15, y: 9, room: 4, solid: 1 }, { k: "perk", id: "mula", x: 17, y: 3, room: 6, solid: 1 },
  { k: "trap", i: 0, d: 2, x: 22, y: 32, room: 3 }, { k: "trap", i: 1, d: 7, x: 16, y: 20, room: 3 }, { k: "bench", x: 1, y: 18, room: 4, solid: 1 },
  { k: "suit", i: 0, x: 28, y: 32, room: 0 }, { k: "suit", i: 1, x: 4, y: 26, room: 1 }, { k: "suit", i: 2, x: 16, y: 26, room: 3 }, { k: "suit", i: 3, x: 0, y: 11, room: 4 }, { k: "safe", x: 19, y: 11, room: 6 },
  { k: "tienda", x: 29, y: 31, w: 2, room: 3, solid: 1 }, { k: "power", x: 18, y: 16, room: 3 }, { k: "up", x: 24, y: 7, w: 2, room: 6, solid: 1 },
  { k: "box", x: 13, y: 43, w: 2, room: 1, solid: 1 }, { k: "box", x: 35, y: 43, w: 2, room: 2, solid: 1 }, { k: "box", x: 13, y: 25, w: 2, room: 4, solid: 1 }, { k: "box", x: 35, y: 25, w: 2, room: 5, solid: 1 }, { k: "box", x: 24, y: 31, w: 2, room: 3, off: 1 },
].filter((s) => !s.off);
const WELL = [25 * T, 24.5 * T], WHEEL = [37 * T + 33, 30 * T + 32], SOULS = 30;   // la fuente y la ruleta del secreto
// ── El secreto, después de los símbolos y la ruleta ──
export const DEUDORES = 4, MESAS = [[39 * T, 36 * T, 2], [38.5 * T, 13 * T, 5], [8 * T, 12.6 * T, 4]], GUARDIA = 28, PALANCAS = [[5, 30], [11, 30], [5, 38], [11, 38]].map(([x, y]) => [x * T, (y + 1.5) * T]), LINGOTES = 3, PILA = [20 * T, 7 * T];
function hooks(S, A) {
  const { fire, spawn, glory, as, live, many, R, at, hyp } = A; Object.assign(S.egg, { dig: null, deu: 0, deuR: 0, mesa: 0, prog: 0, sim: null, oro: 0, fase: 0 }); let sp = 0, sj = null;
  const E = () => S.egg, sitio = (room) => { const q = ROOMS[room]; for (let i = 0; i < 300; i++) { const x = q.x + 1 + ((R() * (q.w - 2)) | 0), y = q.y + 1 + ((R() * (q.h - 2)) | 0); if (!at(x, y) && !at(x + 1, y)) return { x: (x + 0.5) * T, y: (y + 0.5) * T, room }; } return { x: (q.x + 2) * T, y: (q.y + 2) * T, room }; };
  const secuencia = (n) => { E().sim = { n, seq: Array.from({ length: n }, () => (R() * 4) | 0), i: -1, k: 0 }; sj = 1.6; };
  return {
    resume() { const e = E(); e.deu ??= 0; e.deuR ??= 0; e.mesa ??= 0; e.prog ??= 0; e.oro ??= 0; e.fase ??= 0; if (e.step === 2 && !e.dig) e.dig = [2, 4, 5].map(sitio); if (e.step === 5) secuencia(e.sim?.n || 3); },
    // Los números de la caja están escritos por el casino
    numeros() { E().dig = [2, 4, 5].sort(() => R() - 0.5).map(sitio); },
    kill(z) { const e = E(); if (z.deu && e.step === 3) { e.deu++; fire("deudor", z, e.deu); glory(100); if (e.deu >= DEUDORES) { e.step = 4; e.mesa = 0; e.prog = 0; fire("ficha5"); } } },
    options(L, me) {
      const e = E();
      if (e.step === 5 && e.sim && e.sim.i >= e.sim.n) PALANCAS.forEach(([x, y], k) => { const m = hyp(me.x - x, me.y - y); if (m < 46) L.push({ m: m - 30, key: `pal${k}`, txt: "Tirar de la palanca", cost: 0, go() { const q = e.sim; fire("palanca", k); if (q.seq[q.k] !== k) { fire("fallo"); for (let i = 0; i < 5; i++) spawn(S.M.fast); return secuencia(q.n); } if (++q.k >= q.n) { if (q.n >= 5) { e.sim = null; e.step = 6; e.oro = 0; glory(200); fire("premioGordo"); } else { fire("bien", q.n - 2); secuencia(q.n + 1); } } } }); });
      if (e.step === 6 && !me.oro && S.open.has(6) && hyp(me.x - PILA[0], me.y - PILA[1]) < 84) L.push({ m: -5, key: "oro", txt: "Cargar un lingote", sub: "Pesa mucho. Irás despacio", cost: 0, go() { me.oro = 1; fire("carga"); } });
      if (e.step === 6 && me.oro && Math.abs(me.x - WELL[0]) < 100 && Math.abs(me.y - WELL[1]) < 84) L.push({ m: -5, key: "echa", txt: "Echar el lingote a la fuente", cost: 0, go() { me.oro = 0; e.oro++; glory(50); fire("lingote", e.oro); for (let i = 0; i < 4; i++) spawn(i ? S.M.fast : S.M.heavy); if (e.oro >= LINGOTES) { e.step = 7; for (const p of S.ps) p.oro = 0; glory(200); fire("chip"); } } });
    },
    step(dt) {
      const e = E(); for (const p of S.ps) if (p.oro && (p.out || p.off || e.step !== 6)) p.oro = 0;
      // Un deudor por ronda: aguanta mucho y lleva encima un trozo de la ficha
      if (e.step === 3 && S.round > e.deuR && S.wait <= 0 && !S.special && S.left < S.all * 0.75) { e.deuR = S.round; const o = sitio([...S.open][(R() * S.open.size) | 0]), hp = Math.round(A.hpOf(S.round) * (9 + many() * 4)); A.foe({ kind: "portero", deu: 1, ...o, hp, max: hp, sp: 58 + Math.min(30, S.round), r: 17 }); fire("deudorViene"); }
      if (e.step === 4) { const [x, y, room] = MESAS[e.mesa], on = S.open.has(room) && live().some((p) => hyp(p.x - x, p.y - y) < 118); e.prog = Math.max(0, e.prog + (on ? dt : -dt * 0.8)); if (on && (sp -= dt) <= 0) { sp = 1.3 / (0.6 + many() * 0.4); if (S.foes.length < 24 + many() * 2) spawn(R() < 0.3 ? S.M.fast : R() < 0.2 ? S.M.shooter : "normal"); } if (e.prog >= GUARDIA) { e.prog = 0; e.mesa++; glory(100); if (e.mesa >= MESAS.length) { e.mesa = 0; e.step = 5; fire("partidaFin"); secuencia(3); } else fire("mano", e.mesa); } }
      if (e.step === 5 && !e.sim) secuencia(3); if (e.sim && e.sim.i < e.sim.n && sj != null && live().some((p) => S.roomAt(p.x, p.y) === 1) && (sj -= dt) <= 0) { e.sim.i++; sj = 0.75; if (e.sim.i < e.sim.n) fire("luzPal", e.sim.seq[e.sim.i]); else { e.sim.k = 0; fire("tuTurno"); } }
      // La Banca, en tres fases: a dos tercios llama a los suyos y a un tercio apaga la luz
      if (e.step === 8) { const z = S.foes.find((z) => z.banca && !z.dead); if (z) { const v = z.hp / z.max; if (e.fase === 0 && v < 0.66) { e.fase = 1; fire("fase", z, 1); for (const b of [S.M.TURN[1], S.M.TURN[4]]) { const hp = Math.round(A.hpOf(S.round) * 7 * (0.4 + many() * 0.6)); A.foe({ kind: "jefe", boss: b, x: z.x + (b === "viuda" ? 60 : -60), y: z.y + 30, hp, max: hp, sp: 58, r: 26 }); } } else if (e.fase === 1 && v < 0.33) { e.fase = 2; fire("fase", z, 2); S.twist = { k: "apagon", t: 9 }; z.sp *= 1.3; for (let i = 0; i < 8; i++) spawn(S.M.fast); } } }
    },
  };
}
export const CASINO = {
  id: "casino", COLS: 50, ROWS: 46, ROOMS, DOORS, WINDOWS, HOLES, FURN, SPOTS, start: [25, 38], WELL, WHEEL, SOULS, steps: 9, hooks, maxQ: 1.75,
  TURN: ["verdugo", "viuda", "gloton", "ruletero", "electrico"], TWISTS: ["apagon", "niebla", "gas", "estampida"], dog: "perro", fast: "cobrador", heavy: "portero", shooter: "crupier", out: [],
  partRooms: [1, 3, 4], shoeRooms: [0, 1, 4], tonicWord: "bebida",
  txt: { power: "Activar la corriente", noPower: "Hay que dar la corriente", box: "Caja misteriosa", trap: "Trampa eléctrica", turret: "torreta", parts: ["Trípode", "Motor", "Cañón"], bench: "Móntala en el banco de trabajo del bar", dogs: "Han soltado a los perros", boxGone: "La caja se va", boxMoved: "La caja ha cambiado de sitio" },
};
