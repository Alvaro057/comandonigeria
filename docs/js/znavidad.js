// Última Navidad: el mapa del Polo Norte y su secreto
const T = 32;
const ROOMS = [
  { name: "Dormitorio", x: 23, y: 49, w: 24, h: 12 }, { name: "Oficina de cartas", x: 1, y: 49, w: 21, h: 12 }, { name: "Cocina", x: 48, y: 49, w: 21, h: 12 }, { name: "Plaza del Gran Árbol", x: 23, y: 21, w: 24, h: 27 },
  { name: "Almacén de regalos", x: 1, y: 33, w: 21, h: 15 }, { name: "Casa de Papá y Mamá Noel", x: 48, y: 33, w: 21, h: 15 }, { name: "Taller de juguetes", x: 1, y: 17, w: 21, h: 15 }, { name: "Establo de los renos", x: 48, y: 17, w: 21, h: 15 },
  { name: "Bosque helado", x: 48, y: 3, w: 21, h: 13 }, { name: "Mina de carbón", x: 1, y: 3, w: 21, h: 13 }, { name: "Pista de despegue", x: 23, y: 3, w: 24, h: 17 },
];
const DOORS = [
  { a: 0, b: 1, cost: 750, t: [[22, 54], [22, 55]] }, { a: 0, b: 2, cost: 750, t: [[47, 54], [47, 55]] }, { a: 0, b: 3, cost: 1000, t: [[34, 48], [35, 48]] }, { a: 1, b: 4, cost: 1000, t: [[10, 48], [11, 48]] }, { a: 2, b: 5, cost: 1000, t: [[58, 48], [59, 48]] },
  { a: 4, b: 3, cost: 1000, t: [[22, 40], [22, 41]] }, { a: 5, b: 3, cost: 1000, t: [[47, 40], [47, 41]] }, { a: 4, b: 6, cost: 1250, t: [[10, 32], [11, 32]] }, { a: 5, b: 7, cost: 1250, t: [[58, 32], [59, 32]] }, { a: 3, b: 6, cost: 1250, t: [[22, 24], [22, 25]] }, { a: 3, b: 7, cost: 1250, t: [[47, 24], [47, 25]] },
  { a: 6, b: 9, cost: 1500, t: [[10, 16], [11, 16]] }, { a: 7, b: 8, cost: 1500, t: [[58, 16], [59, 16]] }, { a: 3, b: 10, cost: 2000, power: true, t: [[34, 20], [35, 20]] }, { a: 9, b: 10, cost: 1500, t: [[22, 9], [22, 10]] }, { a: 8, b: 10, cost: 1500, t: [[47, 9], [47, 10]] },
];
const WINDOWS = [[0, 28, 61, 0, 1], [0, 41, 61, 0, 1], [1, 0, 53, -1, 0], [1, 7, 61, 0, 1], [1, 17, 61, 0, 1], [2, 69, 53, 1, 0], [2, 52, 61, 0, 1], [2, 64, 61, 0, 1], [4, 0, 37, -1, 0], [4, 0, 44, -1, 0], [5, 69, 37, 1, 0], [5, 69, 44, 1, 0], [6, 0, 22, -1, 0], [6, 0, 28, -1, 0], [7, 69, 21, 1, 0], [7, 69, 28, 1, 0], [9, 0, 8, -1, 0], [9, 6, 2, 0, -1], [9, 16, 2, 0, -1], [8, 69, 8, 1, 0], [8, 53, 2, 0, -1], [8, 64, 2, 0, -1], [10, 28, 2, 0, -1], [10, 41, 2, 0, -1]].map(([room, x, y, dx, dy]) => ({ room, x, y, dx, dy }));
const HOLES = [[3, 26, 26], [3, 43, 26], [3, 25, 45], [3, 44, 45], [8, 57, 7], [10, 26, 17], [10, 43, 17]].map(([room, x, y]) => ({ room, x, y }));
const FURN = [
  ["cama", 25, 50, 2, 3], ["cama", 29, 50, 2, 3], ["cama", 39, 50, 2, 3], ["cama", 43, 50, 2, 3], ["baul", 24, 58, 2, 1], ["baul", 44, 58, 2, 1], ["estufa", 34, 58, 2, 1],
  ["archivo", 3, 52, 5, 1, 1], ["archivo", 13, 52, 5, 1, 1], ["archivo", 3, 56, 5, 1, 1], ["archivo", 13, 56, 5, 1, 1],
  ["horno", 50, 49, 3, 1, 1], ["horno", 55, 49, 3, 1, 1], ["encimera", 51, 53, 5, 2], ["encimera", 60, 53, 5, 2], ["mesa", 56, 57, 2, 2], ["mesa", 62, 57, 2, 2],
  ["arbol", 33, 32, 4, 4, 1], ["hoguera", 27, 30, 1, 1], ["hoguera", 42, 30, 1, 1], ["hoguera", 27, 41, 1, 1], ["hoguera", 42, 41, 1, 1], ["banco", 30, 39, 3, 1], ["banco", 37, 39, 3, 1], ["farola", 30, 24, 1, 1, 1], ["farola", 39, 24, 1, 1, 1], ["farola", 30, 45, 1, 1, 1], ["farola", 39, 45, 1, 1, 1], ["nieve", 24, 35, 3, 1], ["nieve", 43, 35, 3, 1], ["regalos", 31, 34, 1, 2], ["regalos", 38, 33, 1, 2],
  ["estante", 3, 36, 6, 1, 1], ["estante", 13, 36, 6, 1, 1], ["estante", 3, 44, 6, 1, 1], ["estante", 13, 44, 6, 1, 1], ["cinta", 5, 40, 12, 1],
  ["chimenea", 62, 33, 4, 1, 1], ["sofa", 53, 38, 3, 1], ["sofa", 62, 38, 3, 1], ["banquete", 55, 42, 7, 2], ["mecedora", 51, 45, 1, 1], ["arbolito", 66, 35, 1, 1, 1], ["reloj", 50, 33, 1, 1, 1],
  ["banqueta", 3, 20, 5, 2], ["banqueta", 13, 20, 5, 2], ["banqueta", 3, 28, 5, 2], ["banqueta", 13, 28, 5, 2],
  ["cuadra", 50, 20, 5, 1], ["cuadra", 61, 20, 5, 1], ["cuadra", 50, 28, 5, 1], ["cuadra", 61, 28, 5, 1], ["paja", 51, 23, 2, 2], ["paja", 64, 24, 2, 2], ["abrevadero", 56, 24, 4, 1],
  ...[[50, 5], [55, 4], [61, 5], [66, 5], [52, 9], [66, 11], [55, 12], [63, 13], [50, 13], [61, 9]].map(([x, y]) => ["pino", x, y, 1, 1, 1]), ["hoguera", 58, 11, 1, 1],
  ["carbon", 3, 5, 2, 2], ["carbon", 17, 5, 2, 2], ["vagoneta", 8, 9, 2, 1], ["vagoneta", 14, 12, 2, 1], ["viga", 6, 7, 1, 1, 1], ["viga", 15, 8, 1, 1, 1], ["viga", 5, 13, 1, 1, 1],
  ["trineo", 32, 8, 6, 3], ["hoguera", 27, 9, 1, 1], ["hoguera", 42, 9, 1, 1], ["nieve", 29, 14, 3, 1], ["nieve", 38, 14, 3, 1], ["baliza", 31, 17, 1, 1], ["baliza", 38, 17, 1, 1], ["baliza", 31, 5, 1, 1], ["baliza", 38, 5, 1, 1],
].map(([k, x, y, w, h, tall]) => ({ k, x, y, w, h, tall: !!tall }));
const SPOTS = [
  { k: "gun", id: "carbon", x: 26, y: 48, room: 0 }, { k: "gun", id: "subfusil", x: 0, y: 57, room: 1 }, { k: "gun", id: "fusil", x: 69, y: 57, room: 2 }, { k: "gun", id: "barredora", x: 6, y: 16, room: 6 }, { k: "gun", id: "ballesta", x: 63, y: 16, room: 7 }, { k: "gun", id: "as", x: 69, y: 5, room: 8 },
  { k: "perk", id: "caldo", x: 46, y: 49, room: 0, solid: 1 }, { k: "perk", id: "recarga", x: 1, y: 49, room: 1, solid: 1 }, { k: "perk", id: "correr", x: 68, y: 49, room: 2, solid: 1 }, { k: "perk", id: "vida", x: 23, y: 21, room: 3, solid: 1 }, { k: "perk", id: "gatillo", x: 1, y: 33, room: 4, solid: 1 }, { k: "perk", id: "botin", x: 68, y: 33, room: 5, solid: 1 }, { k: "perk", id: "chispa", x: 1, y: 17, room: 6, solid: 1 }, { k: "perk", id: "ojo", x: 68, y: 17, room: 7, solid: 1 }, { k: "perk", id: "mula", x: 23, y: 3, room: 10, solid: 1 },
  { k: "trap", i: 0, d: 5, x: 22, y: 38, room: 3 }, { k: "trap", i: 1, d: 6, x: 47, y: 38, room: 3 }, { k: "bench", x: 21, y: 17, room: 6, solid: 1 },
  { k: "tienda", x: 39, y: 21, w: 2, room: 3, solid: 1 }, { k: "power", x: 28, y: 20, room: 3 }, { k: "up", x: 10, y: 23, w: 2, room: 6, solid: 1 },
  { k: "mail", i: 0, x: 5, y: 52, room: 1 }, { k: "mail", i: 1, x: 15, y: 52, room: 1 }, { k: "mail", i: 2, x: 5, y: 56, room: 1 }, { k: "mail", i: 3, x: 15, y: 56, room: 1 },
  { k: "box", x: 11, y: 60, w: 2, room: 1, solid: 1 }, { k: "box", x: 58, y: 60, w: 2, room: 2, solid: 1 }, { k: "box", x: 17, y: 47, w: 2, room: 4, solid: 1 }, { k: "box", x: 51, y: 47, w: 2, room: 5, solid: 1 }, { k: "box", x: 50, y: 15, w: 2, room: 8, solid: 1 }, { k: "box", x: 18, y: 15, w: 2, room: 9, solid: 1 },
];
// Los sitios del secreto
export const VETA = [11 * T, 4.4 * T], FUEGO = [64 * T, 34.6 * T], TRINEO = [35 * T, 11.6 * T], COLOR = ["#ff4a4a", "#4ad07a", "#4aa8ff", "#ffd24a"], CAMPANAS = 5, QUEMA = 60;

// Primero, la carta 4.112. Después cinco cascabeles contra el reloj, una brasa que se apaga, el fuego que no puede morir y un deseo nuevo
function hooks(S, A) {
  const { fire, spawn, glory, as, live, R, T, at, hyp } = A, e = S.egg; Object.assign(e, { col: (R() * 4) | 0, bell: null, bellT: 0, ember: null, emberT: 0, prog: 0 }); let bt = 0, et = 0, pr = 0, sp = 0;
  const E = () => S.egg, cell = (not) => { const l = [...S.open].filter((r) => r !== not), room = l[(R() * l.length) | 0], q = S.M.ROOMS[room]; for (let i = 0; i < 300; i++) { const x = q.x + 1 + ((R() * (q.w - 2)) | 0), y = q.y + 1 + ((R() * (q.h - 2)) | 0); if (!at(x, y) && !at(x + 1, y) && !at(x, y + 1)) return { x: (x + 0.5) * T, y: (y + 0.5) * T, room }; } return { x: 35 * T, y: 45 * T, room: 3 }; };
  return {
    resume() { const e = E(); bt = e.bellT || 0; et = e.emberT || 0; pr = e.prog || 0; if (e.step === 1 && !e.bell) e.bell = { i: 0, ...cell(-1) }; if (e.step === 2) { e.ember = null; for (const p of S.ps) p.ember = 0; } },
    options(L, me, hot) {
      const e = E(); if (e.step === 0 && S.power) for (const s of S.M.SPOTS) if (s.k === "mail" && S.open.has(1)) { const m = hot(s.x, s.y, 2); if (m < 40) L.push({ m, key: `m${s.i}`, txt: "Buscar en este archivo", sub: "Hay miles de cartas", cost: 0, go() { if (s.i === e.col) { e.step = 1; e.bell = { i: 0, ...cell(1) }; glory(100); fire("letter", { x: (s.x + 1) * T, y: s.y * T }); } else { fire("wrong"); for (let i = 0; i < 4; i++) spawn(S.M.fast); } } }); }
      if (e.step === 2 && e.ember == null && S.open.has(9) && hyp(me.x - VETA[0], me.y - VETA[1]) < 62) L.push({ m: 0, key: "veta", txt: "Coger la brasa", sub: "Llévala a la chimenea antes de que se apague", cost: 0, go() { e.ember = me.n; me.ember = 1; et = 50; fire("ember", { n: me.n }); } });
      if (e.step === 2 && e.ember === me.n && hyp(me.x - FUEGO[0], me.y - FUEGO[1]) < 78) L.push({ m: 0, key: "quema", txt: "Quemar la carta", sub: "Que no se apague el fuego", cost: 0, go() { e.ember = null; me.ember = 0; e.step = 3; pr = 0; e.prog = 0; glory(200); fire("burn"); } });
      if (e.step === 4 && S.open.has(10) && Math.abs(me.x - TRINEO[0]) < 130 && Math.abs(me.y - TRINEO[1] + 32) < 76) L.push({ m: 0, key: "deseo", txt: "Escribir un deseo nuevo", sub: "No hay vuelta atrás", cost: 0, go() { e.step = 5; fire("bet"); const hp = Math.round(A.hpOf(S.round) * 36 * (0.4 + A.many() * 0.6)); A.foe({ kind: "jefe", boss: "papa", banca: true, x: 35 * T, y: 14 * T, hp, max: hp, sp: 60, r: 32, help: 6 }); } });
    },
    step(dt) {
      const e = E(); if (e.step === 1 && e.bell) { const b = e.bell; if (b.i > 0) { bt -= dt; e.bellT = Math.ceil(bt); if (bt <= 0) { e.bell = { i: 0, ...cell(b.room) }; e.bellT = 0; fire("late"); return; } }
        const p = live().find((p) => hyp(p.x - b.x, p.y - b.y) < 28); if (p) as(p, () => { const i = b.i + 1; fire("bell", b, i); if (i >= CAMPANAS) { e.bell = null; e.bellT = 0; e.step = 2; glory(200); fire("bells"); } else { e.bell = { i, ...cell(b.room) }; bt = 38; e.bellT = 38; } }); }
      if (e.step === 2 && e.ember != null) { const p = S.ps[e.ember]; et -= dt; e.emberT = Math.ceil(et); if (et <= 0 || !p || p.out || p.off) { if (p) p.ember = 0; e.ember = null; e.emberT = 0; fire("cold"); } }
      if (e.step === 3) { const on = live().some((p) => S.roomAt(p.x, p.y) === 5); pr = Math.max(0, pr + (on ? dt : -dt * 1.500)); e.prog = Math.floor(pr); if ((sp -= dt) <= 0) { sp = 1.7; if (S.foes.length < 28) spawn(R() < 0.25 ? S.M.fast : "normal"); } if (pr >= QUEMA) { e.step = 4; glory(300); fire("ash"); } }
    },
  };
}
export const NAVIDAD = {
  id: "navidad", COLS: 70, ROWS: 63, ROOMS, DOORS, WINDOWS, HOLES, FURN, SPOTS, start: [35, 55], WELL: [35 * T, 34 * T], WHEEL: [0, 0], SOULS: 0, steps: 6, maxQ: 1.35, prize: [35 * T, 16 * T], hooks,
  TURN: ["cascanueces", "primer", "gigante", "mama", "krampus"], TWISTS: ["ventisca", "hielo", "avalancha", "apagon", "estampida"], dog: "reno", fast: "galleta", heavy: "soldado", shooter: "muneco",
  out: [3, 8, 10], fires: FURN.filter((f) => ["hoguera", "estufa", "chimenea"].includes(f.k)).map((f) => [(f.x + f.w / 2) * T, (f.y + f.h / 2) * T]),
  partRooms: [4, 6, 7], shoeRooms: [0, 4, 5], tonicWord: "chocolate",
  txt: { power: "Encender el Gran Árbol", noPower: "Hay que encender el Gran Árbol", box: "Regalo sorpresa", trap: "Cinta de empaquetar", turret: "soldadito", parts: ["Tambor", "Muelle", "Cañón"], bench: "Móntalo en el banco del Taller", dogs: "Los renos se han soltado", boxGone: "El regalo desaparece", boxMoved: "El regalo ha cambiado de sitio" },
};
