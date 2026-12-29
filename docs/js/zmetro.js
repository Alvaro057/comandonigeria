// Metro de Madrid: el mapa, sus dos líneas y su secreto
const T = 32;
const ROOMS = [
  { name: "Vestíbulo de Sol", x: 37, y: 45, w: 22, h: 11 }, { name: "Galería comercial", x: 13, y: 45, w: 23, h: 11 }, { name: "Puesto de control", x: 60, y: 45, w: 23, h: 11 }, { name: "Andén de Sol", x: 24, y: 29, w: 48, h: 15 },
  { name: "Túnel de Ópera", x: 1, y: 29, w: 22, h: 15 }, { name: "Túnel de Sevilla", x: 73, y: 29, w: 22, h: 15 }, { name: "Cocheras", x: 1, y: 15, w: 22, h: 13 }, { name: "Nave de motores", x: 73, y: 15, w: 22, h: 13 },
  { name: "Pasillo de correspondencia", x: 24, y: 18, w: 48, h: 10 }, { name: "Andén de Chamberí", x: 24, y: 3, w: 48, h: 14 }, { name: "Túnel de Bilbao", x: 1, y: 3, w: 22, h: 11 }, { name: "Objetos perdidos", x: 73, y: 3, w: 22, h: 11 },
  { name: "El vagón", x: 35, y: 59, w: 26, h: 5, oculta: true },
];
export const VAGON = 12;
const DOORS = [
  { a: 0, b: 1, cost: 750, t: [[36, 50], [36, 51]] }, { a: 0, b: 2, cost: 750, t: [[59, 50], [59, 51]] }, { a: 0, b: 3, cost: 1000, t: [[47, 44], [48, 44]] }, { a: 1, b: 4, cost: 1000, t: [[17, 44], [18, 44]] }, { a: 2, b: 5, cost: 1000, t: [[76, 44], [77, 44]] },
  { a: 4, b: 3, cost: 1000, t: [[23, 40], [23, 41]] }, { a: 5, b: 3, cost: 1000, t: [[72, 40], [72, 41]] }, { a: 4, b: 6, cost: 1250, t: [[11, 28], [12, 28]] }, { a: 5, b: 7, cost: 1250, t: [[83, 28], [84, 28]] }, { a: 3, b: 8, cost: 1250, t: [[47, 28], [48, 28]] },
  { a: 6, b: 8, cost: 1250, t: [[23, 22], [23, 23]] }, { a: 7, b: 8, cost: 1250, t: [[72, 22], [72, 23]] }, { a: 6, b: 10, cost: 1500, t: [[11, 14], [12, 14]] }, { a: 7, b: 11, cost: 1500, t: [[83, 14], [84, 14]] }, { a: 8, b: 9, cost: 2000, power: true, t: [[47, 17], [48, 17]] },
  { a: 10, b: 9, cost: 1500, t: [[23, 12], [23, 13]] }, { a: 11, b: 9, cost: 1500, t: [[72, 12], [72, 13]] },
];
const WINDOWS = [[0, 41, 56, 0, 1], [0, 54, 56, 0, 1], [1, 12, 48, -1, 0], [1, 18, 56, 0, 1], [1, 30, 56, 0, 1], [2, 83, 48, 1, 0], [2, 65, 56, 0, 1], [2, 77, 56, 0, 1], [4, 0, 31, -1, 0], [4, 0, 42, -1, 0], [5, 95, 31, 1, 0], [5, 95, 42, 1, 0], [6, 0, 18, -1, 0], [6, 0, 25, -1, 0], [7, 95, 18, 1, 0], [7, 95, 25, 1, 0], [9, 30, 2, 0, -1], [9, 42, 2, 0, -1], [9, 54, 2, 0, -1], [9, 66, 2, 0, -1], [10, 0, 5, -1, 0], [10, 6, 2, 0, -1], [10, 16, 2, 0, -1], [11, 95, 5, 1, 0], [11, 79, 2, 0, -1], [11, 89, 2, 0, -1],
  [12, 40, 58, 0, -1], [12, 47, 58, 0, -1], [12, 55, 58, 0, -1], [12, 40, 64, 0, 1], [12, 48, 64, 0, 1], [12, 56, 64, 0, 1]].map(([room, x, y, dx, dy]) => ({ room, x, y, dx, dy }));
const HOLES = [[3, 27, 30], [3, 68, 30], [3, 27, 42], [3, 68, 42], [8, 28, 19], [8, 67, 26], [9, 27, 15], [9, 68, 15]].map(([room, x, y]) => ({ room, x, y }));
const FURN = [
  ["torno", 39, 48, 3, 1], ["torno", 43, 48, 3, 1], ["torno", 50, 48, 3, 1], ["torno", 54, 48, 3, 1], ["taquilla", 38, 53, 3, 2, 1], ["maquina", 55, 53, 3, 1, 1], ["pilar", 44, 53, 1, 1, 1], ["pilar", 51, 53, 1, 1, 1],
  ["churreria", 23, 46, 5, 2, 1], ["quiosco", 14, 50, 3, 2, 1], ["fotomaton", 30, 48, 2, 2, 1], ["banco", 20, 53, 3, 1], ["banco", 26, 53, 3, 1], ["velador", 22, 50, 1, 1], ["velador", 26, 50, 1, 1], ["maceta", 13, 55, 1, 1], ["maceta", 35, 55, 1, 1],
  ["consola", 63, 47, 5, 1], ["consola", 71, 47, 4, 1], ["mesa", 65, 51, 4, 2], ["mesa", 74, 51, 4, 2], ["taquillas", 61, 55, 3, 1, 1], ["taquillas", 79, 55, 3, 1, 1],
  ...[31, 41, 54, 64].flatMap((x) => [["banco", x - 1, 30, 3, 1], ["banco", x - 1, 42, 3, 1]]), ...[36, 46, 49, 59].flatMap((x) => [["pilar", x, 32, 1, 1, 1], ["pilar", x, 39, 1, 1, 1]]), ["papelera", 38, 30, 1, 1], ["papelera", 57, 42, 1, 1],
  ["bobina", 4, 31, 2, 2], ["valla", 9, 40, 3, 1], ["bidon", 18, 31, 1, 1], ["bidon", 19, 32, 1, 1], ["traviesas", 3, 40, 3, 2], ["escombro", 13, 30, 2, 2],
  ["bobina", 89, 40, 2, 2], ["valla", 84, 31, 3, 1], ["bidon", 76, 40, 1, 1], ["bidon", 77, 39, 1, 1], ["traviesas", 90, 31, 3, 2], ["escombro", 79, 30, 2, 2],
  ["coche", 4, 18, 13, 2, 1], ["coche", 6, 23, 13, 2, 1], ["bidon", 20, 18, 1, 1], ["traviesas", 2, 26, 3, 1],
  ["motor", 76, 18, 5, 3, 1], ["motor", 86, 18, 5, 3, 1], ["motor", 80, 23, 6, 2, 1], ["cuadro", 74, 26, 4, 1, 1], ["cuadro", 89, 26, 4, 1, 1],
  ...[32, 42, 53, 63].flatMap((x) => [["pilar", x, 20, 1, 1, 1], ["pilar", x, 25, 1, 1, 1]]), ["banco", 36, 18, 3, 1], ["banco", 57, 27, 3, 1], ["acordeon", 38, 26, 1, 1], ["papelera", 50, 18, 1, 1],
  ...[31, 41, 54, 64].flatMap((x) => [["bancoviejo", x - 1, 5, 3, 1], ["bancoviejo", x - 1, 15, 3, 1]]), ...[36, 59].flatMap((x) => [["pilarviejo", x, 6, 1, 1, 1], ["pilarviejo", x, 13, 1, 1, 1]]), ["garita", 50, 14, 3, 2, 1],
  ["escombro", 3, 4, 2, 2], ["escombro", 18, 4, 3, 2], ["bobina", 4, 12, 2, 1], ["valla", 16, 12, 3, 1], ["bidon", 9, 5, 1, 1],
  ["perdidos", 75, 5, 7, 1, 1], ["perdidos", 86, 5, 7, 1, 1], ["perdidos", 75, 9, 7, 1, 1], ["perdidos", 86, 9, 7, 1, 1], ["maletas", 77, 12, 2, 1], ["maletas", 90, 12, 2, 1],
  ["asiento", 36, 59, 3, 1], ["asiento", 42, 59, 4, 1], ["asiento", 49, 59, 5, 1], ["asiento", 57, 59, 3, 1], ["asiento", 36, 63, 3, 1], ["asiento", 42, 63, 5, 1], ["asiento", 50, 63, 5, 1], ["asiento", 58, 63, 2, 1],
].map(([k, x, y, w, h, tall]) => ({ k, x, y, w, h, tall: !!tall }));
const SPOTS = [
  { k: "gun", id: "extintor", x: 40, y: 44, room: 0 }, { k: "gun", id: "subfusil", x: 12, y: 52, room: 1 }, { k: "gun", id: "fusil", x: 83, y: 52, room: 2 }, { k: "gun", id: "remachadora", x: 4, y: 28, room: 4 }, { k: "gun", id: "barredora", x: 62, y: 28, room: 3 }, { k: "gun", id: "as", x: 95, y: 21, room: 7 },
  { k: "perk", id: "caldo", x: 58, y: 45, room: 0, solid: 1 }, { k: "perk", id: "recarga", x: 13, y: 45, room: 1, solid: 1 }, { k: "perk", id: "correr", x: 82, y: 45, room: 2, solid: 1 }, { k: "perk", id: "vida", x: 24, y: 29, room: 3, solid: 1 }, { k: "perk", id: "gatillo", x: 1, y: 29, room: 4, solid: 1 }, { k: "perk", id: "botin", x: 94, y: 29, room: 5, solid: 1 }, { k: "perk", id: "chispa", x: 1, y: 15, room: 6, solid: 1 }, { k: "perk", id: "ojo", x: 94, y: 15, room: 7, solid: 1 }, { k: "perk", id: "mula", x: 71, y: 3, room: 9, solid: 1 },
  { k: "trap", i: 0, d: 5, x: 23, y: 38, room: 3 }, { k: "trap", i: 1, d: 6, x: 72, y: 38, room: 3 }, { k: "bench", x: 70, y: 55, room: 2, solid: 1 },
  { k: "tienda", x: 32, y: 45, w: 2, room: 1, solid: 1 }, { k: "power", x: 88, y: 14, room: 7 }, { k: "up", x: 47, y: 3, w: 2, room: 9, solid: 1 },
  { k: "reloj", i: 0, x: 52, y: 44, room: 0 }, { k: "reloj", i: 1, x: 39, y: 28, room: 3 }, { k: "reloj", i: 2, x: 59, y: 17, room: 8 },
  { k: "box", x: 23, y: 55, w: 2, room: 1, solid: 1 }, { k: "box", x: 62, y: 45, w: 2, room: 2, solid: 1 }, { k: "box", x: 6, y: 43, w: 2, room: 4, solid: 1 }, { k: "box", x: 88, y: 43, w: 2, room: 5, solid: 1 }, { k: "box", x: 18, y: 27, w: 2, room: 6, solid: 1 }, { k: "box", x: 84, y: 13, w: 2, room: 11, solid: 1, off: 1 }, { k: "box", x: 27, y: 3, w: 2, room: 9, solid: 1 },
].filter((s) => !s.off);
// Las líneas: y arriba de la vía, h su alto; el tren va siempre hacia la derecha. sol y cham: dónde te deja
export const TRENES = [{ n: "Sol", y: 34, h: 4, x0: 0, x1: 96, room: 3, rooms: [3, 4, 5], sube: 39, c: "#4ab0ff" }, { n: "Chamberí", y: 8, h: 4, x0: 0, x1: 72.5, room: 9, rooms: [9, 10], sube: 12.6, luz: 1, c: "#ffcf6a" }];
export const LARGO = 30 * T, HORA = 3, CARGA = 25, VIAJE = 50, PERDIDO = ["Un sombrero", "Un paraguas", "Una maleta pequeña", "Una muñeca", "Un reloj de bolsillo"];

// Primero, los relojes. Después lo que alguien perdió en las vías, un tren lleno, el viaje de la 1:31 y el que da la salida
function hooks(S, A) {
  const { fire, spawn, glory, live, many, R, T, at, hyp } = A, e0 = S.egg; Object.assign(e0, { rel: [0, 0, 0].map(() => (R() * 3) | 0), cosa: null, van: 0, lleno: 0, vag: 0 }); let sp = 0, vt = 0;
  const E = () => S.egg, posa = () => { const via = TRENES[S.open.has(9) && R() < 0.4 ? 1 : 0], l = via.rooms.filter((r) => S.open.has(r)), q = S.M.ROOMS[l[(R() * l.length) | 0] ?? 3]; return { x: (q.x + 2 + R() * (q.w - 4)) * T, y: (via.y + 0.9 + R() * (via.h - 1.8)) * T }; };
  const dentro = () => { const e = E(); e.vag = 1; vt = VIAJE; e.van2 = VIAJE; S.open.add(VAGON); for (const z of S.foes) if (z.kind !== "jefe") z.dead = true; S.ps.forEach((p, i) => { if (p.off || p.out === 2) return; A.mueve(p, (46 + i * 2) * T, 61.5 * T); }); S.foes = S.foes.filter((z) => !z.dead); if (S.can?.st === "sigue") { S.can.x = 47 * T; S.can.y = 61.5 * T; } fire("viaje131"); };
  const fuera = () => { const e = E(); e.vag = 0; e.step = 4; S.open.delete(VAGON); S.foes = S.foes.filter((z) => z.y < 57 * T); S.ps.forEach((p, i) => { if (p.off || p.out === 2) return; A.mueve(p, (45 + i * 2) * T, 13 * T); }); if (S.can?.st === "sigue") { S.can.x = 46 * T; S.can.y = 13.4 * T; } glory(300); fire("bet"); const hp = Math.round(A.hpOf(S.round) * 38 * (0.4 + many() * 0.6)); A.foe({ kind: "jefe", boss: "jefeest", banca: true, x: 48 * T, y: 5.5 * T, hp, max: hp, sp: 60, r: 30, help: 7 }); };
  return {
    resume() { const e = E(); if (e.vag) { e.vag = 0; S.open.delete(VAGON); } if (e.step === 1 && !e.cosa) e.cosa = posa(); },
    // Lo que arrolla el tren cuenta para llenarlo
    tren(z) { const e = E(); if (e.step !== 2) return; e.lleno++; fire("viajero", z, e.lleno); if (e.lleno >= CARGA) { e.step = 3; glory(200); fire("completo"); } },
    options(L, me, hot) {
      const e = E(); if (e.step === 0 && S.power) for (const s of S.M.SPOTS) if (s.k === "reloj" && S.open.has(s.room)) { const m = hot(s.x, s.y); if (m < 40) L.push({ m, key: `r${s.i}`, txt: "Mover las agujas", cost: 0, go() { e.rel[s.i] = (e.rel[s.i] + 1) % 6; fire("aguja", s); if (e.rel.every((v) => v === HORA)) { e.step = 1; e.van = 0; e.cosa = posa(); glory(100); fire("laHora"); } } }); }
      const q = S.tren[1]; if (e.step === 3 && !e.vag && q.st === "para" && S.roomAt(me.x, me.y) === 9 && Math.abs(me.y - (TRENES[1].y + 2) * T) < 150) L.push({ m: -5, key: "131", txt: "Subir al tren de la 1:31", sub: many() > 1 ? "Os subís todos" : "No sabes dónde para", cost: 0, go: dentro });
    },
    step(dt) {
      const e = E(); if (e.step === 1 && e.cosa) { const p = live().find((p) => hyp(p.x - e.cosa.x, p.y - e.cosa.y) < 26); if (p) A.as(p, () => { const o = e.cosa; e.van++; fire("perdido", o, e.van); if (e.van >= PERDIDO.length) { e.cosa = null; e.step = 2; e.lleno = 0; glory(200); fire("todos"); } else e.cosa = posa(); }); }
      if (e.vag) { vt -= dt; e.van2 = Math.ceil(vt); if ((sp -= dt) <= 0) { sp = Math.max(0.75, 1.5 - (VIAJE - vt) * 0.014) / (0.7 + many() * 0.3); if (S.foes.length < 22 + many() * 3) spawn(R() < 0.16 ? S.M.fast : R() < 0.1 ? S.M.dog : "normal"); } if (vt <= 0) fuera(); }
    },
  };
}
export const METRO = {
  id: "metro", COLS: 96, ROWS: 66, ROOMS, DOORS, WINDOWS, HOLES, FURN, SPOTS, start: [48, 51], WELL: [48 * T, 14.4 * T], WHEEL: [0, 0], SOULS: 0, steps: 5, maxQ: 1.2, prize: [48 * T, 13.4 * T], hooks, trenes: TRENES,
  // Los fluorescentes del techo: con corriente
  focos: [0, 1, 2, 3, 8, 9].flatMap((i) => { const r = ROOMS[i], n = Math.round(r.w / 9); return Array.from({ length: n }, (_, k) => [(r.x + (k + 0.5) * (r.w / n)) * T, (r.y + (k % 2 ? 0.75 : 0.25) * r.h) * T, 170, 1]); }).concat([[48 * T, 61.5 * T, 420]]),
  // El tapiz rodante del pasillo
  cintas: [{ x: 26, y: 22, w: 44, h: 1, v: -58 }, { x: 26, y: 23, w: 44, h: 1, v: 58 }],
  TURN: ["maquinista", "taquillera", "fogonero", "revisor", "catenario"], TWISTS: ["apagon", "niebla", "expreso", "estampida"], dog: "rata", fast: "carterista", heavy: "vigilante", shooter: "musico",
  out: [], partRooms: [2, 4, 6], shoeRooms: [0, 1, 5], tonicWord: "bebida",
  txt: { power: "Dar corriente a la línea", noPower: "Hay que dar corriente a la línea", box: "Máquina de sorpresas", trap: "Catenaria caída", turret: "torreta", parts: ["Trípode", "Motor", "Cañón"], bench: "Móntala en el banco del Puesto de control", dogs: "Las ratas suben de las vías", boxGone: "La máquina se va", boxMoved: "La máquina ha cambiado de sitio" },
};
