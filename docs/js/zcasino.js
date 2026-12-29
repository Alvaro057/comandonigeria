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
const WELL = [25 * T, 24.5 * T], WHEEL = [37 * T + 33, 30 * T + 32], SOULS = 15;   // la fuente y la ruleta del secreto
export const CASINO = {
  id: "casino", COLS: 50, ROWS: 46, ROOMS, DOORS, WINDOWS, HOLES, FURN, SPOTS, start: [25, 38], WELL, WHEEL, SOULS, steps: 5, maxQ: 1.75,
  TURN: ["verdugo", "viuda", "gloton", "ruletero", "electrico"], TWISTS: ["apagon", "niebla", "gas", "estampida"], dog: "perro", fast: "cobrador", heavy: "portero", shooter: "crupier", out: [],
  partRooms: [1, 3, 4], shoeRooms: [0, 1, 4], tonicWord: "bebida",
  txt: { power: "Activar la corriente", noPower: "Hay que dar la corriente", box: "Caja misteriosa", trap: "Trampa eléctrica", turret: "torreta", parts: ["Trípode", "Motor", "Cañón"], bench: "Móntala en el banco de trabajo del bar", dogs: "Han soltado a los perros", boxGone: "La caja se va", boxMoved: "La caja ha cambiado de sitio" },
};
