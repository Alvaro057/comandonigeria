// Gran Hotel Valcárcel: doce plantas, un ascensor y el secreto más largo de Ztarders. Cada planta es un sitio aparte del plano; solo se pinta la que pisas
const T = 32, ANCHO = 34, ALTO = 20;
export const PLANTAS = 12, CABINA = 12;
// Dónde cae cada planta en el plano, y la zona que se pinta a su alrededor
export const org = (p) => (p === CABINA ? [58, 138] : [6 + (p % 3) * 50, 6 + ((p / 3) | 0) * 34]);
export const zona = (p) => { const [x, y] = org(p); return p === CABINA ? { x: x - 14, y: y - 6, w: 40, h: 18 } : { x: x - 6, y: y - 5, w: ANCHO + 12, h: ALTO + 9 }; };
const ROOMS = [], DOORS = [], WINDOWS = [], HOLES = [], FURN = [], SPOTS = [];
const sala = (p, x, y, w, h, o = {}) => { const [a, b] = org(p); return ROOMS.push({ name: "", x: a + x, y: b + y, w, h, p, ...o }) - 1; };
const puerta = (p, a, b, cost, x, y, vert, o = {}) => { const [X, Y] = org(p); return DOORS.push({ a, b, cost, t: vert ? [[X + x, Y + y], [X + x, Y + y + 1]] : [[X + x, Y + y], [X + x + 1, Y + y]], ...o }) - 1; };
const vent = (p, room, l) => { const [X, Y] = org(p); for (const [x, y, dx, dy] of l) WINDOWS.push({ room, x: X + x, y: Y + y, dx, dy }); };
const hoyo = (p, room, l) => { const [X, Y] = org(p); for (const [x, y] of l) HOLES.push({ room, x: X + x, y: Y + y }); };
const mueble = (p, l) => { const [X, Y] = org(p); for (const [k, x, y, w, h, tall] of l) FURN.push({ k, x: X + x, y: Y + y, w, h, tall: !!tall, p }); };
const pon = (p, room, k, x, y, o = {}) => { const [X, Y] = org(p); SPOTS.push({ k, x: X + x, y: Y + y, room, ...o }); };
const arma = (p, room, id, x, y) => pon(p, room, "gun", x, y, { id }), vend = (p, room, id, x, y) => pon(p, room, "perk", x, y, { id, solid: 1 }), caja = (p, room, x, y) => pon(p, room, "box", x, y, { w: 2, solid: 1 });
const asc = (p, room) => pon(p, room, "ascensor", 16, -1, { w: 2, p });
// Escaleras: ocupan 3 por 2 casillas y no se pisan. SALES, dónde apareces al usarlas
const escal = (p, room, x, y, i) => { pon(p, room, "escalera", x, y, { i, w: 3 }); mueble(p, [["hueco", x, i < 2 ? y - 1 : y, 3, 2]]); }, SALES = [[1.5, 1.7], [1.5, 1.7], [3.7, 1], [-0.7, 1]];

// ── 2 · Donde empiezas ──
const V = sala(1, 7, 0, 20, 20), VI = sala(1, 0, 0, 6, 20, { cerr: 1 }), VD = sala(1, 28, 0, 6, 20, { cerr: 1 });
const P0 = puerta(1, V, VI, 750, 6, 9, 1); puerta(1, V, VD, 750, 27, 9, 1);
vent(1, V, [[10, 20, 0, 1], [22, 20, 0, 1]]); vent(1, VI, [[-1, 5, -1, 0], [2, 20, 0, 1]]); vent(1, VD, [[34, 5, 1, 0], [31, 20, 0, 1]]);
mueble(1, [["mostrador", 9, 3, 5, 2], ["columna", 9, 8, 1, 1, 1], ["columna", 24, 8, 1, 1, 1], ["columna", 9, 15, 1, 1, 1], ["columna", 24, 15, 1, 1, 1], ["divan", 11, 11, 4, 1], ["divan", 19, 11, 4, 1], ["planta", 7, 0, 1, 1, 1], ["planta", 26, 0, 1, 1, 1], ["planta", 7, 19, 1, 1, 1], ["planta", 26, 19, 1, 1, 1], ["velador", 21, 3, 2, 2], ["maletas", 1, 2, 4, 1], ["maletas", 0, 12, 2, 1], ["estante", 0, 7, 2, 1, 1], ["maletas", 3, 15, 3, 1], ["escritorio", 29, 13, 3, 2], ["archivo", 28, 0, 3, 1, 1], ["archivo", 32, 9, 2, 1, 1]]);
asc(1, V); pon(1, V, "libro", 11, 4); pon(1, V, "campanilla", 13, 4); escal(1, V, 24, 4, 0); arma(1, V, "recortada", 14, -1); arma(1, VI, "subfusil", 4, -1); vend(1, V, "caldo", 26, 12); caja(1, V, 8, 18); pon(1, V, "vitrina", 21, -1); pon(1, VD, "bench", 33, 13, { solid: 1 });
// ── 1 · Sótano ──
const SA = sala(0, 0, 0, 21, 20), SB = sala(0, 22, 0, 12, 20, { cerr: 1 }); const P1 = puerta(0, SA, SB, 1000, 21, 9, 1);
vent(0, SA, [[-1, 4, -1, 0], [-1, 15, -1, 0], [6, 20, 0, 1]]); vent(0, SB, [[34, 6, 1, 0], [27, 20, 0, 1]]); hoyo(0, SA, [[12, 16]]); hoyo(0, SB, [[24, 3]]);
mueble(0, [["caldera", 2, 3, 4, 4, 1], ["caldera", 2, 12, 4, 4, 1], ["tubo", 7, 9, 6, 1, 1], ["tubo", 15, 6, 1, 4, 1], ["carbon", 8, 17, 3, 2], ["cajas", 17, 17, 3, 2, 1], ["lavadora", 23, 6, 2, 2, 1], ["lavadora", 26, 6, 2, 2, 1], ["lavadora", 29, 6, 2, 2, 1], ["mesa", 25, 13, 5, 2], ["cesto", 31, 16, 2, 2], ["estante", 23, 0, 4, 1, 1]]);
asc(0, SA); escal(0, SA, 18, 3, 1); pon(0, SB, "power", 31, 0, { solid: 1 }); arma(0, SB, "fusil", 29, -1); [[7, 2], [7, 14], [18, 12]].forEach(([x, y], i) => pon(0, SA, "valvula", x, y, { i, solid: 1 }));
// ── 3 · Restaurante y cocinas ──
const CO = sala(2, 0, 0, 22, 20), CK = sala(2, 23, 0, 11, 20, { cerr: 1 }); const P2 = puerta(2, CO, CK, 1250, 22, 12, 1);
vent(2, CO, [[-1, 5, -1, 0], [-1, 14, -1, 0], [8, 20, 0, 1], [18, 20, 0, 1]]); vent(2, CK, [[34, 15, 1, 0], [28, 20, 0, 1]]); hoyo(2, CO, [[2, 9]]); hoyo(2, CK, [[32, 9]]);
mueble(2, [["redonda", 2, 3, 2, 2], ["redonda", 7, 3, 2, 2], ["redonda", 12, 6, 2, 2], ["redonda", 4, 11, 2, 2], ["redonda", 9, 11, 2, 2], ["redonda", 15, 11, 2, 2], ["redonda", 6, 16, 2, 2], ["redonda", 12, 16, 2, 2], ["planta", 0, 0, 1, 1, 1], ["planta", 21, 0, 1, 1, 1], ["columna", 10, 8, 1, 1, 1], ["columna", 18, 8, 1, 1, 1], ["fogon", 26, 6, 5, 2, 1], ["mesa", 26, 11, 4, 2], ["nevera", 24, 17, 2, 2, 1], ["nevera", 31, 0, 2, 2, 1], ["mesa", 26, 15, 4, 1]]);
asc(2, CO); arma(2, CO, "barredora", 11, -1); vend(2, CO, "recarga", 21, 5); caja(2, CO, 0, 18); pon(2, CK, "tienda", 23, 5, { w: 2, solid: 1 }); [0, 1, 2, 3, 4].forEach((i) => pon(2, CK, "timbre", 24 + i * 1.5, -1, { i })); pon(2, CK, "tablero", 33, 4);
// ── 4 · Salón de baile ──
const BA = sala(3, 0, 0, 34, 20); vent(3, BA, [[-1, 3, -1, 0], [-1, 16, -1, 0], [34, 3, 1, 0], [34, 16, 1, 0], [10, 20, 0, 1], [24, 20, 0, 1]]); hoyo(3, BA, [[4, 10], [30, 10]]);
mueble(3, [["columna", 7, 4, 1, 1, 1], ["columna", 26, 4, 1, 1, 1], ["columna", 7, 15, 1, 1, 1], ["columna", 26, 15, 1, 1, 1], ["piano", 1, 6, 3, 2], ["redonda", 2, 12, 2, 2], ["redonda", 30, 12, 2, 2], ["redonda", 31, 6, 2, 2], ["divan", 11, 0, 4, 1], ["divan", 20, 0, 4, 1], ["barra", 13, 18, 8, 1]]);
asc(3, BA); pon(3, BA, "gramofono", 29, 2, { solid: 1 }); vend(3, BA, "correr", 0, 0); vend(3, BA, "vida", 33, 0); arma(3, BA, "ases", 6, -1);
export const PISTA = [(org(3)[0] + 17) * T, (org(3)[1] + 10) * T, 178];
// ── 5 · Habitaciones ── un pasillo en cruz y ocho puertas que se abren solas
const H1 = sala(4, 14, 0, 6, 20), H2 = sala(4, 0, 8, 34, 4), HAB = [];
[[0, 0], [7, 0], [21, 0], [28, 0], [0, 13], [7, 13], [21, 13], [28, 13]].forEach(([x, y], i) => { const r = sala(4, x, y, 6, 7, { cerr: 1 }); HAB.push(r); puerta(4, H2, r, 0, x + 2, y ? 12 : 7, 0, { cuarto: i }); pon(4, H2, "hab", x + 2, y ? 12 : 7, { i, w: 2 }); hoyo(4, r, [[x + 4, y ? 18 : 2]]); mueble(4, [["cama", x, y ? 17 : 0, 2, 3], ["armario", x + 3, y ? 19 : 0, 2, 1, 1]]); });
vent(4, H1, [[13, 3, -1, 0], [20, 3, 1, 0], [16, 20, 0, 1]]); vent(4, H2, [[-1, 9, -1, 0], [34, 10, 1, 0]]); mueble(4, [["planta", 14, 19, 1, 1, 1], ["planta", 19, 19, 1, 1, 1], ["carrito", 5, 9, 2, 1], ["carrito", 25, 10, 2, 1]]);
asc(4, H1); vend(4, H1, "gatillo", 19, 5); arma(4, H1, "as", 18, 20);
// ── 6 · El pasillo que cambia ──
const PH = sala(5, 13, 0, 8, 7), PA = sala(5, 0, 7, 34, 6), PL = sala(5, 9, 14, 16, 6, { cerr: 1 }); puerta(5, PA, PL, 1500, 16, 13);
vent(5, PH, [[12, 3, -1, 0], [21, 3, 1, 0]]); vent(5, PL, [[8, 17, -1, 0], [25, 17, 1, 0], [13, 20, 0, 1]]); hoyo(5, PA, [[5, 11], [28, 11], [10, 8]]);
mueble(5, [["planta", 13, 0, 1, 1, 1], ["planta", 20, 0, 1, 1, 1], ["estante", 11, 14, 4, 1, 1], ["cesto", 21, 17, 2, 2], ["mesa", 11, 17, 3, 2]]);
asc(5, PH); pon(5, PA, "salida", -1, 9, { i: 0, vert: 1 }); pon(5, PA, "salida", 34, 9, { i: 1, vert: 1 }); pon(5, PH, "cartel", 14, -1); vend(5, PL, "chispa", 24, 14); arma(5, PL, "remachadora", 19, 20);
// ── 7 · Piscina ── el vaso va antes que la sala: pisarlo es pisar agua
const PV = sala(6, 8, 6, 18, 9, { agua: 1 }), PI = sala(6, 0, 0, 34, 20); vent(6, PI, [[-1, 4, -1, 0], [-1, 15, -1, 0], [34, 4, 1, 0], [34, 15, 1, 0], [17, 20, 0, 1]]); hoyo(6, PI, [[4, 10], [30, 10]]); hoyo(6, PV, [[17, 10]]);
mueble(6, [["tumbona", 2, 2, 1, 2], ["tumbona", 5, 2, 1, 2], ["tumbona", 28, 2, 1, 2], ["tumbona", 31, 2, 1, 2], ["tumbona", 10, 17, 1, 2], ["tumbona", 13, 17, 1, 2], ["tumbona", 21, 17, 1, 2], ["columna", 5, 6, 1, 1, 1], ["columna", 5, 14, 1, 1, 1], ["columna", 28, 6, 1, 1, 1], ["columna", 28, 14, 1, 1, 1], ["taquillas", 0, 18, 4, 1, 1], ["taquillas", 29, 18, 4, 1, 1]]);
asc(6, PI); pon(6, PI, "azulejos", 10, -1, { w: 3 }); caja(6, PI, 24, 0); vend(6, PI, "ojo", 0, 0); arma(6, PI, "ballesta", 28, -1);
// ── 8 · Teatro ──
const TE = sala(7, 0, 0, 34, 20, { negra: 1 }); vent(7, TE, [[-1, 8, -1, 0], [-1, 16, -1, 0], [34, 8, 1, 0], [34, 16, 1, 0]]); hoyo(7, TE, [[3, 2], [30, 2], [17, 13]]);
mueble(7, [...[8, 11, 14].flatMap((y) => [["butacas", 3, y, 8, 1], ["butacas", 13, y, 8, 1], ["butacas", 23, y, 8, 1]]), ["decorado", 6, 0, 3, 1, 1], ["decorado", 25, 0, 3, 1, 1], ["planta", 0, 19, 1, 1, 1], ["planta", 33, 19, 1, 1, 1]]);
asc(7, TE); pon(7, TE, "up", 16, 18, { w: 2, solid: 1 }); vend(7, TE, "botin", 0, 5); arma(7, TE, "casa", 11, -1);
// ── 9 · Biblioteca, con pasadizos ──
const BI = sala(8, 0, 0, 34, 20); vent(8, BI, [[-1, 10, -1, 0], [34, 10, 1, 0], [9, 20, 0, 1], [25, 20, 0, 1]]); hoyo(8, BI, [[2, 3], [31, 3], [17, 16]]);
mueble(8, [["libros", 4, 4, 6, 1, 1], ["libros", 24, 4, 6, 1, 1], ["libros", 4, 8, 6, 1, 1], ["libros", 24, 8, 6, 1, 1], ["libros", 4, 12, 6, 1, 1], ["libros", 24, 12, 6, 1, 1], ["libros", 4, 16, 6, 1, 1], ["libros", 24, 16, 6, 1, 1], ["libros", 13, 5, 1, 4, 1], ["libros", 20, 5, 1, 4, 1], ["escritorio", 15, 8, 4, 2], ["escritorio", 12, 13, 3, 2], ["escritorio", 19, 13, 3, 2], ["globo", 17, 18, 1, 1, 1]]);
asc(8, BI); [[6, 4], [27, 4], [6, 8], [27, 8], [6, 12], [27, 12], [6, 16], [27, 16]].forEach(([x, y], i) => pon(8, BI, "tomo", x, y, { i })); pon(8, BI, "pasadizo", 1, -1, { i: 0, w: 2 }); pon(8, BI, "pasadizo", 30, -1, { i: 1, w: 2 }); escal(8, BI, 0, 18, 2); vend(8, BI, "mula", 33, 18); arma(8, BI, "bengalas", 20, -1);
// ── 10 · En obras ──
const OB = sala(9, 0, 0, 34, 20); vent(9, OB, [[-1, 5, -1, 0], [34, 14, 1, 0], [8, 20, 0, 1], [27, 20, 0, 1]]); hoyo(9, OB, [[2, 12], [31, 5]]);
mueble(9, [["andamio", 4, 3, 4, 1, 1], ["andamio", 25, 3, 4, 1, 1], ["andamio", 4, 15, 4, 1, 1], ["andamio", 25, 15, 4, 1, 1], ["sacos", 11, 1, 2, 1], ["sacos", 21, 17, 3, 1], ["ladrillos", 1, 8, 2, 2], ["ladrillos", 31, 9, 2, 2], ["hormigonera", 11, 17, 2, 2, 1]]);
asc(9, OB); escal(9, OB, 31, 18, 3); caja(9, OB, 0, 0); arma(9, OB, "extintor", 14, 20);
export const BALDOSAS = [[9, 6], [14, 6], [19, 6], [24, 7], [7, 10], [12, 10], [17, 10], [22, 10], [27, 11], [10, 14], [15, 14], [20, 14]].map(([x, y]) => [(org(9)[0] + x) * T, (org(9)[1] + y) * T]), LADO = 88;
// ── 11 · La que no sale en los botones ── la entrada, del revés
const ON = sala(10, 7, 0, 20, 20, { negra: 1 }); vent(10, ON, [[6, 4, -1, 0], [6, 15, -1, 0], [27, 4, 1, 0], [27, 15, 1, 0], [11, 20, 0, 1], [21, 20, 0, 1]]); hoyo(10, ON, [[17, 10]]);
mueble(10, [["mostrador", 20, 3, 5, 2], ["columna", 9, 8, 1, 1, 1], ["columna", 24, 8, 1, 1, 1], ["columna", 9, 15, 1, 1, 1], ["columna", 24, 15, 1, 1, 1], ["divan", 11, 16, 4, 1], ["divan", 19, 16, 4, 1], ["planta", 7, 0, 1, 1, 1], ["planta", 26, 0, 1, 1, 1]]);
asc(10, ON); [[10, 5], [23, 11], [10, 11], [16, 18]].forEach(([x, y], i) => pon(10, ON, "vela", x, y, { i, solid: 1 }));
// ── 12 · Azotea ──
const AZ = sala(11, 0, 0, 34, 20); vent(11, AZ, [[-1, 6, -1, 0], [-1, 14, -1, 0], [34, 6, 1, 0], [34, 14, 1, 0], [9, 20, 0, 1], [25, 20, 0, 1]]);
mueble(11, [["chimenea", 4, 3, 2, 2, 1], ["chimenea", 28, 3, 2, 2, 1], ["claraboya", 7, 12, 4, 3], ["claraboya", 23, 12, 4, 3], ["antena", 2, 17, 1, 1, 1], ["antena", 31, 17, 1, 1, 1], ["deposito", 14, 16, 3, 3, 1]]);
asc(11, AZ); pon(11, AZ, "firma", 20, 1, { solid: 1 });
// ── La cabina ──
const CB = sala(CABINA, 0, 0, 12, 6); hoyo(CABINA, CB, [[2, 1], [9, 1], [5, 4]]);

export const SIMB = ["luna", "llave", "copa", "ojo", "rosa", "ancla", "torre", "sol"], HORAS = [12, 3, 6, 9], VCOL = [["Roja", "#e0483a"], ["Azul", "#4a9ae0"], ["Verde", "#5ac06a"]], NCAMB = 8, SEGUIDAS = 6, BAILE = 50, BAILAN = 30, FOCO = 60, PESOS = 3, VELA = 12;
export const PRECIO = [750, 0, 1000, 1500, 2000, 2500, 3000, 3500, 4000, 5000, 0, 0], RELOJES = [2, 3, 7, 8];
// Los relojes de pie: uno en cada una de estas plantas, con el número de su habitación
[[2, CO, 3, -1], [3, BA, 27, -1], [7, TE, 22, -1], [8, BI, 12, -1]].forEach(([p, r, x, y], i) => pon(p, r, "reloj", x, y, { i }));
// El foco del teatro: por dónde va en cada momento
export const foco = (t) => { const [x, y] = org(7); return [(x + 17 + 13 * Math.sin(t * 0.31) + 1.5 * Math.sin(t * 0.9)) * T, (y + 9.5 + 6.5 * Math.sin(t * 0.23 + 1.3)) * T, 92]; };
export const deHab = (i) => 501 + i;

function hooks(S, A) {
  const { fire, spawn, glory, live, many, R, hyp } = A, mez = (l) => l.map((v) => [R(), v]).sort((a, b) => a[0] - b[0]).map((q) => q[1]), rango = (n) => Array.from({ length: n }, (_, i) => i), E = () => S.egg;
  const centro = (r, m = 2) => { for (let i = 0; i < 200; i++) { const q = ROOMS[r], x = q.x + m + ((R() * (q.w - m * 2)) | 0), y = q.y + m + ((R() * (q.h - m * 2)) | 0); if (!A.at(x, y) && !A.at(x + 1, y) && !A.at(x, y + 1)) return { x: (x + 0.5) * T, y: (y + 0.5) * T, room: r }; } return { x: (ROOMS[r].x + 3) * T, y: (ROOMS[r].y + 3) * T, room: r }; };
  const hab = mez(rango(8)).slice(0, 4), cod = rango(4).map(() => 1 + ((R() * 9) | 0)), pisos = mez([2, 3, 4, 5, 6, 7, 8, 9]).slice(0, 4).sort((a, b) => a - b);
  Object.assign(S.egg, {
    ab: rango(12).map((p) => (p === 1 ? 1 : 0)), llv: rango(12).map(() => 0), kf: 0, key: null, asc: 0, baja: 0, via: null, esp: null, en: 1,
    fus: [...mez([SA, SB, VI, VD]).slice(0, 3)].map((r) => ({ ...centro(r), got: 0 })),
    hab, lla: 0, hor: hab.map(() => (R() * 4) | 0), rel: [0, 0, 0, 0], tim: [], tn: 0, bai: 0, bn: 0, pas: 0, cam: 0, val: mez([0, 1, 2]), vn: 0, seca: 0, foc: 0, lib: mez(rango(8)).slice(0, 4), ln: 0,
    pes: [], pn: 0, lle: -1, cod, dig: pisos.map((p, i) => ({ ...centro(ROOMS.findIndex((r) => r.p === p && !r.cerr && !r.agua)), n: cod[i], p })), vel: [0, 0, 0, 0], hoy: BALDOSAS.map(() => 0), fase: 0, rt: 0,
  });
  { const e = E(); while (e.rel.every((v, i) => v === e.hor[i])) e.rel = e.rel.map(() => (R() * 4) | 0); }
  let ult = -99, sp = 0, cuarto = 25, nV = 0, cola = [], hoyT = BALDOSAS.map(() => 0), rayo = 6, golpe = 3, espera = 0;
  const donde = (p) => ROOMS[S.roomAt(p.x, p.y)]?.p ?? -1, hay = (p) => live().some((q) => donde(q) === p), ataque = (n = 5) => { for (let i = 0; i < Math.round(n * (0.6 + many() * 0.4)) && S.foes.length < 30; i++) spawn(i % 3 === 2 ? S.M.fast : i % 5 === 4 ? S.M.heavy : "normal"); };
  const mal = (t) => { fire("hmal", t); ataque(6); }, bien = (k, ...a) => { const e = E(); e.step++; glory(250); fire("hpaso", k, ...a); };
  const abrePuerta = (d) => { if (d.open) return; d.open = true; S.open.add(d.a).add(d.b); for (const [x, y] of d.t) S.G[y * S.M.COLS + x] = 0; S.cambia(); fire("door", d); };
  const abrePlanta = (p) => { E().ab[p] = 1; S.M.abre(S); S.cambia(); };
  // Al ascensor se entra andando por su puerta y se sale igual. Parado, los de la planta entran detrás
  const enCab = (p) => donde(p) === CABINA; let quieto = 0, entran = 0, avisa = 0;
  const pie = () => { const [x, y] = org(E().en); return [(x + 17) * T, (y + 0.4) * T]; }, perroA = (x, y) => { if (S.can?.st === "sigue") { S.can.x = x; S.can.y = y; } };
  const estorba = () => (S.foes.some((z) => z.kind === "jefe" && !z.dead) ? "Con eso ahí fuera no se cierran las puertas" : S.job ? "Acaba antes lo que tienes entre manos" : "");
  const sal = (p) => { const [x, y] = org(E().en); A.mueve(p, (x + 17) * T + (R() - 0.5) * 30, (y + 1.6) * T); p.safe = 1; if (p === live()[0]) perroA(p.x, p.y + 14); A.as(p, () => fire("saleAsc")); };
  function puerta2(l, dt) {
    const e = E(), [cx, cy] = org(CABINA); avisa -= dt; entran -= dt;
    for (const p of l) { const f = donde(p), my = p.inp?.my || 0;
      if (f === CABINA) { if (p.y > (cy + 6) * T - 17 && my > 0.25 && Math.abs(p.x - (cx + 6) * T) < 62) sal(p); continue; } if (f < 0) continue; const [x, y] = org(f); if (my > -0.25 || p.y > y * T + 17 || Math.abs(p.x - (x + 17) * T) > 36 || e.lle === p.n) continue;
      const no = estorba(); if (no) { if (avisa <= 0) { avisa = 2.5; A.as(p, () => fire("hno", no)); } continue; }
      if (!l.some(enCab)) { e.en = f; quieto = 0; } A.mueve(p, (cx + 6) * T + (R() - 0.5) * 40, (cy + 4.7) * T); p.safe = 1; if (p === l[0]) perroA(p.x, p.y - 20); A.as(p, () => fire("entraAsc")); }
    const den = l.filter(enCab); if (!den.length) return; quieto += dt;
    const no = S.foes.some((z) => z.kind === "jefe" && !z.dead) ? estorba() : quieto > 40 ? "No puede quedarse parado tanto rato" : ""; if (no) { quieto = 0; e.esp = null; for (const p of den) { sal(p); A.as(p, () => fire("hno", no)); } return; }
    if (entran <= 0 && S.foes.filter((z) => donde(z) === CABINA).length < 8) { const [x, y] = pie(), z = S.foes.find((z) => !z.dead && !z.ali && z.st === "in" && z.kind !== "jefe" && !z.presa && !z.huye && donde(z) === e.en && hyp(z.x - x, z.y - y) < 48); if (z) { entran = 0.45; z.x = (cx + 6) * T + (R() - 0.5) * 50; z.y = (cy + 5.3) * T; z.pl = CABINA; z.re = 0; z.cd = 0.7; } }
  }
  // ── El ascensor ── se llevan a todos. Lo que queda en la planta vuelve a la cola de la ronda
  const sitio = (p, i, n) => { const [x, y] = org(p); return p === CABINA ? [(x + 4 + i * 1.4) * T, (y + 3.4) * T] : [(x + 17 + (i - (n - 1) / 2) * 1.1) * T, (y + 1.6) * T]; };
  const mudar = (p) => { const l = S.ps.filter((q) => !q.off && q.out !== 2 && !(p === CABINA && enCab(q))); l.forEach((q, i) => A.mueve(q, ...sitio(p, i, l.length))); if (S.can?.st === "sigue") { const [x, y] = sitio(p, 0, 1); S.can.x = x; S.can.y = y + 14; } S.shots = []; S.pools = []; S.cards = []; };
  function sube(a, o = {}) {
    const e = E(), de = e.en, [ox, oy] = org(de), [cx, cy] = org(CABINA); let cuela = 2 + many(); for (const z of S.foes) if (!z.dead && z.kind !== "jefe" && donde(z) === CABINA) { z.dentro = 1; cuela--; }
    // Los que estén pegados a la puerta al cerrarse se cuelan
    for (const z of S.foes.filter((z) => !z.dead && !z.dentro && !z.ali && z.st === "in" && z.kind !== "jefe" && !z.presa && !z.huye).sort((a, b) => hyp(a.x - (ox + 17) * T, a.y - (oy + 1) * T) - hyp(b.x - (ox + 17) * T, b.y - (oy + 1) * T))) { if (cuela <= 0 || hyp(z.x - (ox + 17) * T, z.y - (oy + 1) * T) > 200) break; cuela--; z.dentro = 1; z.pl = CABINA; z.x = (cx + (cuela % 2 ? 1 : 10.6) + R() * 0.4) * T; z.y = (cy + 1 + R() * 4) * T; z.cd = 0.8; z.re = 0; }
    const van = S.foes.filter((z) => z.dentro).length; for (const z of S.foes) if (!z.dead && !z.dentro && z.kind !== "jefe" && !z.presa) { z.dead = true; if (!o.fin) S.left++; } S.foes = S.foes.filter((z) => !z.dead); nV++;
    const d = Math.abs(a - de); e.via = { de, a, t: o.fin ? 32 : 3.4 + d * 0.55, m: o.fin ? 2 : nV > 2 && d > 1 && S.left > 4 && R() < 0.34 ? 1 : 0, x: 0 }; e.via.x = e.via.t; e.via.g = !o.fin && !e.via.m && S.left > 2 && R() < 0.5 ? 1 + ((R() * 2) | 0) : 0; e.esp = null; mudar(CABINA); S.open.add(CB); sp = 1; golpe = 4; fire("viajeA", de, a); if (van) fire("colado", van);
  }
  function llega() { const e = E(), v = e.via; e.via = null; const [ox, oy] = org(v.a); S.foes.forEach((z, i) => { if (z.kind === "jefe") return; z.dentro = 0; z.pl = v.a; z.st = "in"; z.t = 0; z.w = undefined; z.cd = 1; z.re = 0; z.x = (ox + 17 + (i % 2 ? 1 : -1) * (3 + (i % 3) * 0.8)) * T; z.y = (oy + 1.6 + (i % 4) * 0.5) * T; }); e.en = v.a; espera = 5; mudar(v.a); for (const p of live()) p.safe = 2.5; fire("llegaA", v.a); if (v.m === 2) director(v.a); }
  function director(p) { const e = E(), [x, y] = org(p), hp = Math.round(A.hpOf(S.round) * 60 * (0.4 + many() * 0.6)); A.foe({ kind: "jefe", boss: "director", banca: true, x: (x + 17) * T, y: (y + 11) * T, hp: Math.round(hp * [1, 0.66, 0.33][e.fase]), max: hp, sp: 62 + e.fase * 8, r: 30, help: 9, act: 3 }); fire("bet"); rayo = 4; }
  function gober() { const [x, y] = org(6), hp = Math.round(A.hpOf(S.round) * 26 * (0.4 + many() * 0.6)); A.foe({ kind: "jefe", boss: "gobernanta", gob: 1, x: (x + 17) * T, y: (y + 10) * T, hp, max: hp, sp: 66, r: 27, act: 3 }); fire("gober"); }
  const nuevaCam = (cero) => { const e = E(); e.cam = cero || R() < 0.42 ? 0 : 1 + ((R() * NCAMB) | 0); };
  const suelta = () => { const e = E(); if (e.lle >= 0) { const p = S.ps[e.lle]; p.oro = 0; const o = e.pes.find((o) => o.en === e.lle); if (o) { o.en = -1; if (donde(p) === 9) { o.x = p.x; o.y = p.y; } else Object.assign(o, centro(OB, 4)); } e.lle = -1; } };

  return {
    // Lo que manda el panel del ascensor: ["ir", planta], ["abre", planta] o ["cod", "1234"]
    orden(me, a) {
      const e = E(); if (!Array.isArray(a) || e.asc < 2 || e.via || !enCab(me)) return; const [k, v] = a;
      if (k === "ir") { const p = v | 0; if (!e.ab[p] || p === e.en) return fire("deny"); if (espera > 0) return fire("hno", "Acaba de parar. Espera un momento"); const no = estorba(); if (no) return fire("hno", no); e.esp = { a: p, t: 20 }; fire("llama", p); }
      if (k === "abre") { const p = v | 0; if (e.ab[p] || p < 2 || p > 9 || !e.ab[p - 1] || !e.llv[p]) return fire("deny"); if (!A.spend(PRECIO[p])) return; abrePlanta(p); e.kf = 0; glory(100); fire("plantaNueva", p); }
      if (k === "cod" && e.step === 12) { if (String(v) === e.cod.join("")) { abrePlanta(10); bien("codigo"); } else mal("El botón no se enciende"); }
    },
    resume() { const e = E(); e.via = null; e.esp = null; e.en = 1; e.lle = -1; e.bai = 0; e.tn = 0; e.tim = []; if (e.asc === 1) e.asc = 0; e.fase = 0; for (const o of e.pes) o.en = -1; e.hoy = BALDOSAS.map(() => 0); S.M.abre(S); S.cambia(); },
    pausa: () => !!E().via, pie: (p) => (E().asc === 2 && !E().via && enCab(p) ? pie() : null), enPlanta: () => E().en,
    kill(z) {
      const e = E(); if (z.banca && e.fase >= 2) { for (const p of S.ps) if (!p.off) A.as(p, () => A.give("candelabro")); return; } if (z.gob) { bien("gober"); return; } const f = ROOMS[S.roomAt(z.x, z.y)]?.p; if (f == null || f === CABINA) return;
      // La llave de la planta siguiente la lleva alguien de la última abierta
      const sig = e.ab.indexOf(0, 2); if (e.asc === 2 && sig > 1 && sig < 10 && f === sig - 1 && !e.llv[sig] && !e.key) { if (++e.kf >= Math.round((20 + sig * 4) * (0.7 + many() * 0.3))) { e.key = { x: z.x, y: z.y, p: sig }; fire("llaveCae", z.x, z.y); } }
      if (e.step === 5 && e.bai > 0 && hyp(z.x - PISTA[0], z.y - PISTA[1]) < PISTA[2]) { e.bn++; fire("baila", z, e.bn); if (e.bn >= A.meta(BAILAN)) { e.bai = 0; S.lure = null; bien("baile"); nuevaCam(1); e.pas = 0; } }
      if (e.step === 13) { const s = S.M.SPOTS.find((s) => s.k === "vela" && e.vel[s.i] < A.meta(VELA) && hyp((s.x + 0.5) * T - z.x, (s.y + 0.5) * T - z.y) < 132); if (s) { e.vel[s.i]++; fire("alma", z, s.i, (s.x + 0.5) * T, s.y * T); if (e.vel[s.i] === A.meta(VELA)) fire("prende", s); if (e.vel.every((n) => n >= A.meta(VELA))) { abrePlanta(11); bien("once"); } } }
    },
    options(L, me, hot) {
      const e = E(), M = S.M; if (e.via) return; if (enCab(me)) { L.push({ m: 5, key: "panel", txt: "Elegir planta", sub: e.esp ? "Falta gente dentro" : "", cost: 0, go: () => fire("botonera") }); return; }
      for (const s of M.SPOTS) {
        if (!S.open.has(s.room)) { if (s.k !== "hab") continue; } const m = hot(s.x, s.y, s.w || 1); if (m > (s.k === "ascensor" ? 84 : 42)) continue; const op = (txt, sub, go, o = {}) => L.push({ m: m - 10, key: `${s.k}${s.i ?? ""}`, txt, sub, cost: 0, go, ...o });
        if (s.k === "ascensor") { const n = e.fus.filter((f) => f.got).length;
          if (e.asc === 0) { if (n < 3) op("El ascensor no responde", `Faltan fusibles: ${n} de 3`, () => {}, { no: true }); else if (!S.power) op("Los fusibles están, la corriente no", "El cuadro de luz está abajo", () => {}, { no: true }); else op("Poner los fusibles", "Hará mucho ruido al bajar", () => { e.asc = 1; e.baja = 60; sp = 1; fire("arranca"); }); }
          else if (e.asc === 1) op("Está bajando", `Aguanta ${Math.ceil(e.baja)} segundos`, () => {}, { no: true });
          else if (e.step === 11 && e.lle === me.n && s.p === 9) op("Poner el contrapeso", `${e.pn} de ${PESOS}`, () => { const o = e.pes.find((o) => o.en === me.n); if (!o) return; o.got = 1; o.en = -1; me.oro = 0; e.lle = -1; e.pn++; fire("contrapeso", e.pn); if (e.pn >= PESOS) bien("pesos"); });
          else op(e.esp ? "Te esperan dentro" : "Ascensor", "Entra andando", () => {}, { no: true, m: m + 60 }); }
        if (s.k === "escalera") { const o = M.SPOTS.find((q) => q.k === "escalera" && q.i === (s.i ^ 1)), p = ROOMS[o.room].p, si = e.ab[p]; if (!si && p > 1) continue; op(si ? (p > ROOMS[s.room].p ? "Subir por la escalera" : "Bajar por la escalera") : "Abrir la escalera", "", () => { if (!e.ab[p]) { if (!A.spend(PRECIO[0])) return; abrePlanta(p); fire("plantaNueva", p); return; } if (e.lle === me.n) return fire("deny"); A.mueve(me, (o.x + SALES[o.i][0]) * T, (o.y + SALES[o.i][1]) * T); me.safe = 1.5; fire("escalon"); }, { cost: si ? 0 : PRECIO[0] }); }
        if (s.k === "vitrina" && me.candel && !me.guns.some((g) => g.id === "candelabro")) op(S.round < 5 ? "Tu candelabro" : "Coger tu candelabro", S.round < 5 ? "Desde la ronda 5" : "", () => A.give("candelabro"), { no: S.round < 5 });
        if (s.k === "libro" && e.step >= 1 && e.step < 3) op("Leer el libro de huéspedes", "", () => { fire("libro", e.hab.map(deHab).join(", ")); if (e.step === 1) bien("libro"); });
        if (s.k === "hab") { const d = S.doors.find((d) => d.cuarto === s.i), j = e.hab.indexOf(s.i); if (e.step === 2 && (j < 0 || j >= e.lla)) op(`Llamar a la ${deHab(s.i)}`, "", () => { if (S.t - ult < 1.2) return; ult = S.t; abrePuerta(d); if (e.hab[e.lla] === s.i) { e.lla++; fire("habOk", s, HORAS[e.hor[e.lla - 1]]); if (e.lla >= 4) bien("puertas"); } else { e.lla = 0; mal("En esa no había que llamar"); } }); else if (e.step >= 2 && e.step <= 3 && j >= 0) op(`Mirar el reloj de la ${deHab(s.i)}`, "", () => fire("habOk", s, HORAS[e.hor[j]])); }
        if (s.k === "reloj" && e.step === 3) op(`Mover el reloj de la ${deHab(e.hab[s.i])}`, "", () => { e.rel[s.i] = (e.rel[s.i] + 1) % 4; fire("aguja", s); });
        if (s.k === "campanilla" && e.step === 3) op("Tocar la campanilla", "Cuando los cuatro relojes estén en hora", () => { if (S.t - ult < 2) return; ult = S.t; fire("tilin", s); if (e.rel.every((v, i) => v === e.hor[i])) { e.tim = []; bien("relojes"); } else mal("Alguno no está en hora"); });
        if (s.k === "tablero" && e.step === 4) op("Escuchar los timbres", "Luego hay que repetirlos", () => { if (cola.length) return; if (!e.tim.length) { e.tim = rango(6).map(() => (R() * 5) | 0); } e.tn = 0; cola = e.tim.map((i, k) => [S.t + 0.5 + k * 0.62, i]); });
        if (s.k === "timbre" && e.step === 4 && e.tim.length && !cola.length) op("Tocar el timbre", `${e.tn} de ${e.tim.length}`, () => { if (S.t - ult < 0.22) return; ult = S.t; fire("timbre", s.i); if (e.tim[e.tn] === s.i) { e.tn++; if (e.tn >= e.tim.length) { e.tim = []; bien("timbres"); } } else { e.tim = []; e.tn = 0; mal("Ese timbre no era"); } });
        if (s.k === "gramofono" && e.step === 5 && e.bai <= 0) op("Poner el disco", "Vendrán todos a bailar", () => { e.bai = BAILE; e.bn = 0; fire("disco"); });
        if (s.k === "cartel" && e.step === 6) op("Leer el cartel", "", () => fire("cartel"));
        if (s.k === "salida" && e.step === 6) op(s.i ? "Seguir por la derecha" : "Seguir por la izquierda", `${e.pas} de ${SEGUIDAS}`, () => { if (S.t - ult < 1) return; ult = S.t; const ok = (e.cam === 0) === (s.i === 1); const l = live().filter((p) => donde(p) === 5); l.forEach((p, i) => A.mueve(p, (org(5)[0] + 16 + i) * T, (org(5)[1] + 5) * T)); if (ok) { e.pas++; fire("vuelta5", e.pas); if (e.pas >= SEGUIDAS) { e.cam = 0; bien("pasillo"); } else nuevaCam(); } else { e.pas = 0; nuevaCam(1); mal("Vuelves al principio"); } });
        if (s.k === "azulejos" && e.step === 7) op("Mirar los azulejos", "", () => fire("azulejos", e.val.map((i) => VCOL[i][0].toLowerCase()).join(", ")));
        if (s.k === "valvula" && e.step === 7) op(`Abrir la válvula ${VCOL[s.i][0].toLowerCase()}`, "", () => { if (S.t - ult < 0.8) return; ult = S.t; if (e.val[e.vn] === s.i) { e.vn++; fire("valvula", s, e.vn); if (e.vn >= 3) { e.seca = 1; bien("valvulas"); } } else { e.vn = 0; fire("vapor", s); for (const p of live()) if (hyp(p.x - (s.x + 0.5) * T, p.y - (s.y + 0.5) * T) < 110) A.as(p, () => A.wound(38, null)); mal("Ha reventado. Vuelta a empezar"); } });
        if (s.k === "tomo" && e.step === 10) op("Sacar el libro", "", () => { if (S.t - ult < 0.5) return; ult = S.t; if (e.lib[e.ln] === s.i) { e.ln++; fire("tomo", s, e.ln); if (e.ln >= 4) { e.pes = rango(PESOS).map(() => ({ ...centro(OB, 4), got: 0, en: -1 })); e.pn = 0; bien("libros"); } } else { e.ln = 0; mal("Se han cerrado todos de golpe"); } });
        if (s.k === "pasadizo" && S.power) { const o = M.SPOTS.find((q) => q.k === "pasadizo" && q.i === (s.i ^ 1)); op(e.pz > S.t ? "Se está abriendo" : "Entrar en el pasadizo", "", () => { if (e.pz > S.t) return; e.pz = S.t + 8; A.mueve(me, (o.x + 1) * T, (o.y + 2) * T); me.safe = 1.2; fire("escalon"); }, { no: e.pz > S.t }); }
        if (s.k === "firma" && e.step === 14 && !S.foes.some((z) => z.banca)) op("Firmar la salida", "No va a dejar que os vayáis", () => { e.fase = 0; glory(500); director(11); });
      }
      if (e.step === 11 && e.lle < 0 && !me.oro) for (const o of e.pes) if (!o.got && o.en < 0) { const m = hyp(o.x - me.x, o.y - me.y); if (m < 40) L.push({ m: m - 20, key: "peso", txt: "Cargar con el contrapeso", sub: "Irás más lento", cost: 0, go() { o.en = me.n; e.lle = me.n; me.oro = 1; fire("carga"); } }); }
    },
    step(dt) {
      const e = E(), l = live(); espera -= dt; if (!l.length) return;
      for (const f of e.fus) if (!f.got && S.open.has(f.room)) { const p = l.find((p) => hyp(p.x - f.x, p.y - f.y) < 25); if (p) A.as(p, () => { f.got = 1; fire("fusible", f, e.fus.filter((q) => q.got).length); }); }
      if (e.key) { const k = e.key, p = l.find((p) => hyp(p.x - k.x, p.y - k.y) < 27); if (p) A.as(p, () => { e.llv[k.p] = 1; e.key = null; fire("llavePlanta", k.x, k.y, k.p); }); }
      // Baja el ascensor por primera vez: ruido y todos encima
      if (e.asc === 1) { e.baja = Math.round((e.baja - dt) * 100) / 100; if ((sp -= dt) <= 0) { sp = 1.25 / (0.6 + many() * 0.4); if (S.foes.length < 20 + many() * 3) spawn(R() < 0.25 ? S.M.fast : "normal"); } if (e.baja <= 0) { e.asc = 2; e.baja = 0; S.M.abre(S); S.cambia(); bien("ascensor"); } }
      // Esperando a que estéis todos en la puerta
      if (e.esp) { e.esp.t = Math.round((e.esp.t - dt) * 100) / 100; const vivos = S.ps.filter((p) => !p.off && p.out !== 2); if (vivos.every((p) => !p.out && enCab(p))) { if (e.lle >= 0) suelta(); sube(e.esp.a); } else if (e.esp.t <= 0) { e.esp = null; fire("hno", "El ascensor no espera más"); } }
      if (e.via) { const v = e.via; v.t = Math.max(0, v.t - dt);
        if (v.m === 1 && v.t < v.x * 0.5) { v.m = 3; const n = Math.min(S.left, 5 + many() * 2); S.left -= n; v.n = n; sp = 0.8; fire("parado"); }
        if (v.m === 3) { v.t = Math.max(v.t, v.x * 0.48); if (v.n > 0 && (sp -= dt) <= 0) { sp = 0.7; v.n--; spawn(R() < 0.3 ? S.M.fast : "normal"); } if (!v.n && !S.foes.some((z) => !z.dead)) { v.m = 4; fire("sigue"); } }
        if (v.m === 2) { if ((sp -= dt) <= 0) { sp = 1.7 / (0.7 + many() * 0.3); if (S.foes.length < 9 + many() * 3) spawn(R() < 0.35 ? S.M.fast : "normal"); } if ((golpe -= dt) <= 0 && v.t > 2) { golpe = 2.6; const p = l[(R() * l.length) | 0]; S.pools.push({ x: p.x + (R() - 0.5) * 40, y: p.y + (R() - 0.5) * 30, r: 50, arm: 1.05, t: 0.1, k: 2 }); fire("techo", p.x, p.y); } }
        if (v.g > 0 && v.t < v.x * 0.72 && (sp -= dt) <= 0) { sp = 0.9; v.g--; S.left--; spawn(R() < 0.4 ? S.M.fast : "normal"); fire("trampilla"); }
        if (v.t <= 0) llega(); return; }
      if (!l.some(enCab)) e.en = donde(l[0]) >= 0 ? donde(l[0]) : e.en; if (e.asc === 2) puerta2(l, dt);
      // Las puertas de la quinta se abren solas
      if (hay(4) && S.wait <= 0 && (cuarto -= dt) <= 0) { cuarto = 16 + R() * 14; const c = S.doors.filter((d) => d.cuarto != null && !d.open); if (c.length) { const d = c[(R() * c.length) | 0]; abrePuerta(d); fire("crujido", d.t[0][0] * T, d.t[0][1] * T); } }
      for (const [k, i] of cola) if (S.t >= k) fire("timbre", i, 1); cola = cola.filter(([k]) => S.t < k);
      if (e.bai > 0) { e.bai = Math.max(0, Math.round((e.bai - dt) * 100) / 100); if (!S.lure) S.lure = { x: PISTA[0], y: PISTA[1], t: 99, by: l[0], disco: 1 }; if ((sp -= dt) <= 0) { sp = 1.05 / (0.6 + many() * 0.4); if (S.foes.length < 22 && hay(3)) spawn(R() < 0.2 ? S.M.fast : "normal"); } if (e.bai <= 0) { S.lure = null; if (e.step === 5) fire("hno", "Se acabó el disco. Ponlo otra vez"); } }
      if (e.step === 8 && !S.foes.some((z) => z.gob) && l.some((p) => ROOMS[S.roomAt(p.x, p.y)]?.p === 6 && hyp(p.x - (org(6)[0] + 17) * T, p.y - (org(6)[1] + 10) * T) < 300)) gober();
      if (e.step === 9 || hay(7)) { e.rt = Math.round(S.t * 10) / 10; if (e.step === 9) { const [x, y, r] = foco(S.t), en = l.some((p) => hyp(p.x - x, p.y - y) < r); e.foc = Math.max(0, Math.min(FOCO, e.foc + (en ? dt : -dt * 0.6))); if (en && (sp -= dt) <= 0) { sp = 1.6 / (0.6 + many() * 0.4); if (S.foes.length < 18 + many() * 3) spawn(R() < 0.3 ? S.M.fast : "normal"); } if (e.foc >= FOCO) { e.ln = 0; bien("foco"); } } }
      // El suelo de la décima: cruje, cae y tarda en volver
      if (hay(9)) BALDOSAS.forEach(([x, y], i) => { hoyT[i] -= dt; const st = e.hoy[i]; if (!st) { if (hoyT[i] <= 0 && l.some((p) => Math.abs(p.x - x) < LADO / 2 && Math.abs(p.y - y) < LADO / 2.4 && p.mv)) { e.hoy[i] = 1; hoyT[i] = 1.5; fire("cruje", x, y); } } else if (st === 1) { if (hoyT[i] <= 0) { e.hoy[i] = 2; hoyT[i] = 14; fire("cae", x, y); } } else if (hoyT[i] <= 0) { e.hoy[i] = 0; hoyT[i] = 2; } });
      BALDOSAS.forEach(([x, y], i) => { if (e.hoy[i] !== 2) return; for (const p of l) if (Math.abs(p.x - x) < LADO / 2 - 6 && Math.abs(p.y - y) < LADO / 2.4 - 6) { if (e.lle === p.n) suelta(); const [a, b] = org(8); A.mueve(p, (a + 15 + R() * 4) * T, (b + 11) * T); p.safe = 0; A.as(p, () => { A.wound(30, null); fire("caes"); }); } for (const z of S.foes) if (!z.dead && z.kind !== "jefe" && z.st === "in" && Math.abs(z.x - x) < LADO / 2 - 8 && Math.abs(z.y - y) < LADO / 2.4 - 8) A.as(z.who || l[0], () => A.hurt(z, 1e6, { area: true, quiet: true })); });
      if (e.lle >= 0) { const p = S.ps[e.lle]; if (!p || p.off || p.out) suelta(); }
      // Arriba hay tormenta: el rayo avisa antes de caer
      const jefe = S.foes.find((z) => z.banca && !z.dead); if (hay(11) && (rayo -= dt) <= 0) { rayo = jefe ? (e.fase === 2 ? 2.1 : 3.6) : 7; const p = l[(R() * l.length) | 0]; for (let i = 0; i < (jefe && e.fase === 2 ? 3 : 1); i++) S.pools.push({ x: p.x + (i ? (R() - 0.5) * 220 : p.inp.mx * 30), y: p.y + (i ? (R() - 0.5) * 160 : p.inp.my * 30), r: 46, arm: 1.15, t: 0.1, k: 2 }); fire("trueno", p.x, p.y); }
      // El Director se va con dos tercios y con uno: al ascensor, y a por él a otra planta
      if (jefe && e.fase < 2 && jefe.hp < jefe.max * (e.fase ? 0.33 : 0.66)) { e.fase++; jefe.dead = true; S.foes = S.foes.filter((z) => !z.dead); if (!enCab(l[0])) e.en = donde(l[0]); fire("huyeDir", e.fase); for (const p of S.ps) if (p.out === 1 && !p.off) { p.out = 0; p.hp = 40; } sube(e.fase === 1 ? 3 : 11, { fin: 1 }); }
    },
  };
}
export const HOTEL = {
  id: "hotel", COLS: 146, ROWS: 150, ROOMS, DOORS, WINDOWS, HOLES, FURN, SPOTS, start: [org(1)[0] + 17, org(1)[1] + 13], WELL: [(org(11)[0] + 17) * T, (org(11)[1] + 9) * T], WHEEL: [0, 0], SOULS: 0, steps: 15, maxQ: 1.5, prize: [(org(11)[0] + 17) * T, (org(11)[1] + 9) * T], hooks, pisos: true, zona,
  // Abre de golpe las salas de las plantas que ya tienen botón, menos las que van tras una puerta
  abre(S) { ROOMS.forEach((r, i) => { if (r.p !== CABINA && S.egg.ab[r.p] && !r.cerr) S.open.add(i); }); if (S.egg.via || S.egg.asc === 2) S.open.add(CB); else S.open.delete(CB); },
  focos: ROOMS.flatMap((r) => { if (r.p === 11 || r.p === 10 || r.agua) return []; const n = Math.max(1, Math.round(r.w / 9)), k0 = r.negra ? 0.5 : 1; return Array.from({ length: n }, (_, k) => [(r.x + (k + 0.5) * (r.w / n)) * T, (r.y + (r.h < 8 ? 0.5 : k % 2 ? 0.74 : 0.28) * r.h) * T, 170 * k0, r.p === CABINA ? 0 : 1]); }),
  TURN: ["conserje", "cantante", "chef", "maitre", "electricista"], TWISTS: ["apagon", "niebla", "estampida"], dog: "perro", fast: "botones", heavy: "mozo", shooter: "camarera",
  out: [AZ], partRooms: [SB, CO, H1], shoeRooms: [V, BA, BI], tonicWord: "bebida",
  txt: { power: "Dar la corriente", noPower: "No hay corriente", box: "Baúl olvidado", trap: "Puerta electrificada", turret: "torreta", parts: ["Trípode", "Motor", "Cañón"], bench: "Móntala en el banco de trabajo de abajo", dogs: "Han soltado a los perros", boxGone: "El baúl se va", boxMoved: "El baúl ha cambiado de sitio" },
};
SPOTS.push({ k: "trap", i: 0, d: P1, x: org(0)[0] + 20, y: org(0)[1] + 7, room: SA }, { k: "trap", i: 1, d: P2, x: org(2)[0] + 21, y: org(2)[1] + 10, room: CO }); void P0;
