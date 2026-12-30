// Ztarders: las reglas. Aquí no se dibuja nada; el dibujo y los controles están en ztarders.js.
export const T = 32;
const R = Math.random, clamp = (v, a, b) => Math.max(a, Math.min(b, v)), hyp = Math.hypot;

// ── Armas ── d daño, r segundos entre tiros, m cargador, s reserva, l recarga, p perdigones, a abanico, g alcance, t atraviesa
export const GUNS = {
  pistola: { n: "Pistola", up: "Verdugo", d: 30, r: 0.21, m: 10, s: 90, l: 1, p: 1, a: 0.04, g: 380 },
  recortada: { n: "Escopeta", up: "Destripadora", d: 32, r: 0.68, m: 6, s: 48, l: 1.5, p: 7, a: 0.3, g: 210, cost: 500 },
  subfusil: { n: "Subfusil", up: "Avispero", d: 25, r: 0.08, m: 32, s: 224, l: 1.4, p: 1, a: 0.09, g: 340, cost: 1000 },
  fusil: { n: "Fusil de asalto", up: "Ejecutor", d: 44, r: 0.12, m: 30, s: 210, l: 1.7, p: 1, a: 0.045, g: 430, cost: 1200 },
  barredora: { n: "Escopeta automática", up: "Carnicera", d: 30, r: 0.3, m: 10, s: 70, l: 2, p: 7, a: 0.28, g: 230, cost: 1500 },
  as: { n: "Francotirador", up: "Juicio Final", d: 340, r: 0.72, m: 6, s: 54, l: 1.9, p: 1, a: 0.01, g: 620, t: 5, cost: 1500 },
  ases: { n: "Pistolas dobles", up: "Gemelas Malditas", d: 48, r: 0.1, m: 24, s: 192, l: 1.6, p: 1, a: 0.07, g: 360, box: 3 },
  casa: { n: "Ametralladora", up: "Segadora", d: 46, r: 0.075, m: 100, s: 300, l: 3.2, p: 1, a: 0.08, g: 420, box: 2 },
  baraja: { n: "Lanzacuchillas", up: "Guillotina", d: 85, r: 0.2, m: 40, s: 200, l: 1.5, p: 3, a: 0.2, g: 360, t: 3, card: true, box: 2 },
  fichas: { n: "Lanzagranadas", up: "Artillero", d: 330, r: 0.62, m: 6, s: 42, l: 2.2, p: 1, a: 0.03, g: 380, boom: 78, box: 2 },
  rayo: { n: "Arma de rayos", up: "Ira Eléctrica", d: 520, r: 0.5, m: 16, s: 96, l: 2, p: 1, a: 0, g: 330, chain: 6, box: 1 },
  carbon: { n: "Escopeta de carbón", up: "Mala Noche", d: 30, r: 0.72, m: 6, s: 48, l: 1.6, p: 8, a: 0.34, g: 205, el: "fuego", cost: 500, map: "navidad" },
  ballesta: { n: "Ballesta de caramelo", up: "Última Dulzura", d: 390, r: 0.8, m: 5, s: 50, l: 1.7, p: 1, a: 0.01, g: 560, t: 6, cost: 1500, map: "navidad" },
  extintor: { n: "Extintor", up: "Aliento Blanco", d: 13, r: 0.13, m: 40, s: 240, l: 2, p: 3, a: 0.26, g: 165, t: 2, el: "hielo", cost: 500, map: "metro" },
  remachadora: { n: "Remachadora", up: "Hierro Candente", d: 62, r: 0.15, m: 26, s: 182, l: 1.6, p: 1, a: 0.03, g: 400, t: 3, cost: 1250, map: "metro" },
  bengalas: { n: "Lanzabengalas", up: "Hora Punta", d: 240, r: 0.5, m: 8, s: 56, l: 2, p: 1, a: 0.03, g: 420, boom: 70, el: "fuego", box: 2, map: "metro" },
  arpon: { n: "Arpón del farero", up: "Marea Negra", d: 430, r: 0.85, m: 5, s: 45, l: 1.8, p: 1, a: 0.01, g: 520, t: 7, solo: 1, map: "penal" },
  pincel: { n: "El Pincel", up: "Obra Maestra", d: 150, r: 0.34, m: 12, s: 96, l: 1.6, p: 1, a: 0.03, g: 420, boom: 52, solo: 1, map: "pinaco" },
  bolas: { n: "Lanzador de bolas heladas", up: "Cero Absoluto", d: 210, r: 0.42, m: 9, s: 63, l: 2, p: 1, a: 0.04, g: 380, boom: 66, el: "hielo", box: 2, map: "navidad" },
};
export const PERKS = {
  vida: { n: "Coloso", x: "Más del doble de salud", cost: 2500, c: "#ff4a6a" }, recarga: { n: "Manos Rápidas", x: "Recargas el doble de rápido", cost: 2000, c: "#ff9a3c" }, correr: { n: "Adrenalina", x: "Corres más", cost: 2000, c: "#5cff8a" },
  gatillo: { n: "Doble Cadencia", x: "Disparas más rápido", cost: 2500, c: "#ffd24a" }, caldo: { n: "Segunda Vida", x: "Te levantas una vez", cost: 1500, c: "#5cc8ff" },
  ojo: { n: "Ojo de Halcón", x: "Muchos más disparos críticos", cost: 2000, c: "#c8a0ff" }, mula: { n: "Tercera Mano", x: "Llevas tres armas. Si caes, pierdes la tercera", cost: 3000, c: "#b8d84a" }, botin: { n: "Avaricia", x: "Ganas un 25 % más de puntos", cost: 2500, c: "#ffb0d0" }, chispa: { n: "Cortocircuito", x: "Al recargar sueltas una descarga", cost: 2000, c: "#4af0e0" },
};
// Segunda mejora: el arma ya mejorada gana un efecto al azar. Repetir lo cambia por otro
export const ELS = { fuego: { n: "Fuego", x: "Los zombis arden", c: "#ff7a2a" }, hielo: { n: "Hielo", x: "Los zombis se congelan y van lentos", c: "#8ae0ff" }, rayo: { n: "Rayo", x: "A veces salta a los de al lado", c: "#b08aff" }, sangre: { n: "Sangre", x: "Cada baja te cura", c: "#ff4a6a" } };
export const TWIST = { apagon: ["Apagón", "Solo tienes tu linterna"], niebla: ["Niebla", "No los verás venir"], gas: ["Fuga de gas", ""], estampida: ["Estampida", "Vienen corriendo"], ventisca: ["Ventisca", "Busca una hoguera"], hielo: ["Suelo helado", "Todo resbala"], avalancha: ["Avalancha", ""], expreso: ["Hora punta", "Los trenes no paran de pasar"], temporal: ["Temporal de levante", "El mar entra por el muelle"], alarma: ["Salta la alarma", "Rayos en la galería: queman a todos"] };
// Puesto de contrabando: [nombre, qué hace, precio]
export const TIENDA = { chaleco: ["Chaleco antibalas", "Para la mayor parte de cada golpe hasta que se rompe", 1500], machete: ["Machete", "Golpea solo a quien se te pegue", 1500], hacha: ["Hacha", "Más lenta, pero alcanza a varios a la vez", 3500], fuego: ["3 cócteles molotov", "Dejan el suelo ardiendo", 900], hielo: ["3 granadas de hielo", "Congelan a todos los de alrededor", 900], senuelo: ["2 señuelos", "Una radio que los atrae y luego estalla", 1200], efecto: ["Otro efecto", "Cambia el efecto del arma que llevas", 4000], plaza: ["Hueco para una ventaja más", "Hasta tres huecos de más", 12000], entreno: ["Entrenamiento", "Un 10 % más de daño toda la partida. Cada vez cuesta más", 6000] };
// En rondas altas todo lo de usar y tirar sube de precio
export const sube = (n, r) => Math.round((n * (1 + 0.05 * Math.max(0, r - 12))) / 50) * 50;
// Niveles de un arma que ya tiene efecto: cada uno pega un 35 % más
export const NIVEL = 5, precioNivel = (n) => 7500 + n * 2500;
// Encargos: suena un teléfono y alguien pide algo. Cumplirlo mejora a todo el equipo para el resto de la partida
export const ENCARGOS = { zona: ["Que nadie entre aquí", "Quédate dentro del círculo"], presa: ["Uno que se me escapó", "Acaba con el señalado"], racha: ["Haz limpieza", "Cuantos más, mejor"], cabezas: ["Con buena puntería", "Solo cuentan los críticos"], paquetes: ["Se me han caído", "Recoge los paquetes"] };
export const MUTA = [null, ["Blindado", "#c8d0dc"], ["Explosivo", "#ff8a2a"], ["Rabioso", "#c86aff"]];
export const CHAPA = 600, PERRO = { casino: "Naipe", navidad: "Turrón", metro: "Andén", penal: "Grillete", pinaco: "Barniz" };
export const BOX = 950, UP = 5000, UP2 = 7500, BOARDS = 5, TRAP = 1000;
export const DROPS = { rojo: ["Muerte instantánea", "", 20], doble: ["Puntos dobles", "", 25], jackpot: ["Bomba nuclear", "", 0], barra: ["Munición máxima", "", 0], rebaja: ["Liquidación", "", 25], tablas: ["Todo tapiado", "Ventanas reparadas", 0] };
export const FOE = { normal: { hp: 1, sp: 1, r: 12, pts: 10, pay: 60, hit: 30 }, portero: { hp: 3.4, sp: 0.72, r: 17, pts: 30, pay: 120, hit: 45 }, cobrador: { hp: 0.42, sp: 1.5, r: 10, pts: 12, pay: 70, hit: 20 }, crupier: { hp: 1.3, sp: 0.8, r: 12, pts: 20, pay: 90, hit: 28 }, jefe: { hp: 9, sp: 0.78, r: 26, pts: 250, pay: 500, hit: 45 }, perro: { hp: 0.34, sp: 1.7, r: 10, pts: 12, pay: 70, hit: 18 },
  galleta: { hp: 0.45, sp: 1.45, r: 10, pts: 14, pay: 70, hit: 30 }, muneco: { hp: 1.25, sp: 0.7, r: 13, pts: 20, pay: 90, hit: 26 }, soldado: { hp: 3.2, sp: 0.66, r: 16, pts: 30, pay: 120, hit: 42 }, reno: { hp: 0.6, sp: 1.75, r: 13, pts: 14, pay: 70, hit: 24 },
  rata: { hp: 0.22, sp: 1.8, r: 8, pts: 10, pay: 60, hit: 14 }, carterista: { hp: 0.5, sp: 1.55, r: 10, pts: 14, pay: 70, hit: 14 }, vigilante: { hp: 3.6, sp: 0.7, r: 16, pts: 30, pay: 120, hit: 44 }, musico: { hp: 1.2, sp: 0.72, r: 12, pts: 20, pay: 90, hit: 22 },
  fugado: { hp: 0.5, sp: 1.55, r: 10, pts: 14, pay: 70, hit: 18 }, guardia: { hp: 3.6, sp: 0.7, r: 16, pts: 30, pay: 120, hit: 44 }, cantero: { hp: 1.3, sp: 0.72, r: 12, pts: 20, pay: 90, hit: 24 },
  boceto: { hp: 0.46, sp: 1.55, r: 10, pts: 14, pay: 70, hit: 18 }, armadura: { hp: 3.9, sp: 0.66, r: 16, pts: 30, pay: 120, hit: 44 }, paletero: { hp: 1.3, sp: 0.72, r: 12, pts: 20, pay: 90, hit: 24 }, ladron: { hp: 5, sp: 1.6, r: 12, pts: 80, pay: 200, hit: 0 } };
// Un jefe cada 5 rondas, cada uno con lo suyo. sp velocidad, hp aguante, s tamaño, tip cómo esquivarlo
export const BOSS = {
  verdugo: { n: "El Verdugo", tip: "Embiste en línea recta", hp: 1, sp: 1, s: 2, c: "#ff2a1a" }, viuda: { n: "La Viuda", tip: "Desaparece y llama a los suyos", hp: 0.8, sp: 1.35, s: 1.8, c: "#b06aff" },
  gloton: { n: "El Glotón", tip: "No pises lo que escupe", hp: 1.5, sp: 0.72, s: 2.45, c: "#8adf3a" }, ruletero: { n: "El Ruletero", tip: "Gira y lanza cuchillas", hp: 1.05, sp: 0.95, s: 2.05, c: "#ffc24a" },
  electrico: { n: "El Electrocutado", tip: "Ponte a cubierto de sus descargas", hp: 1.1, sp: 0.9, s: 2.05, c: "#4ac8ff" },
  cascanueces: { n: "El Cascanueces", tip: "Dispara en fila. Sal de la línea", hp: 1.05, sp: 0.8, s: 2.1, c: "#ff4a3a" }, primer: { n: "El Primer Reno", tip: "Embiste dos veces y deja hielo", hp: 1, sp: 1.15, s: 2, c: "#ff3a2a" },
  gigante: { n: "El Gigante de Nieve", tip: "Al romperse, se parte en dos", hp: 1.35, sp: 0.62, s: 2.4, c: "#a8e4ff" }, mama: { n: "Mamá Noel", tip: "Su voz te atrae y cura a los demás", hp: 0.95, sp: 0.95, s: 1.95, c: "#ff9ac0" },
  krampus: { n: "Krampus", tip: "Si te mete en el saco, dispárale", hp: 1.2, sp: 1.1, s: 2.2, c: "#ff7a1a" }, papa: { n: "Papá Noel", tip: "Ya no trae regalos", hp: 1, sp: 1, s: 2.7, c: "#ff2a2a" },
  // Los del Penal
  cabo: { n: "El Cabo de Varas", tip: "Embiste en línea recta", hp: 1.1, sp: 0.95, s: 2.1, c: "#ff8a3a", as: "verdugo" }, enlutada: { n: "La Enlutada del Muelle", tip: "Desaparece y sale a tu espalda", hp: 0.85, sp: 1.3, s: 1.8, c: "#b8d8e8", as: "viuda" },
  ranchero: { n: "El Ranchero", tip: "No pises el rancho hirviendo", hp: 1.5, sp: 0.72, s: 2.4, c: "#ffb04a", as: "gloton" }, redero: { n: "El Redero", tip: "Gira y suelta anzuelos", hp: 1.05, sp: 0.95, s: 2, c: "#7ae0d0", as: "ruletero" },
  telegrafista: { n: "El Telegrafista", tip: "Ponte a cubierto de sus descargas", hp: 1.1, sp: 0.9, s: 2, c: "#8ad8ff", as: "electrico" }, farero: { n: "El Farero", tip: "Cúbrete de sus destellos", hp: 1, sp: 1, s: 2.6, c: "#ffe9b0", as: "electrico" },
  // Los de La Pinacoteca
  guarda: { n: "El Guarda Mayor", tip: "Embiste en línea recta", hp: 1.1, sp: 0.95, s: 2.1, c: "#ffd24a", as: "verdugo" }, dama: { n: "La Dama del Velo", tip: "Sale del lienzo a tu espalda", hp: 0.85, sp: 1.3, s: 1.8, c: "#d8c8ff", as: "viuda" },
  despensero: { n: "El Despensero", tip: "No pises la fruta podrida", hp: 1.5, sp: 0.72, s: 2.4, c: "#c8d84a", as: "gloton" }, cincel: { n: "El Cincel", tip: "Gira y suelta esquirlas", hp: 1.1, sp: 0.9, s: 2.05, c: "#e8e4d8", as: "ruletero" },
  iluminador: { n: "El Iluminador", tip: "Ponte a cubierto de sus destellos", hp: 1.1, sp: 0.9, s: 2, c: "#ffe9a0", as: "electrico" }, copista: { n: "El Copista", tip: "Se copia a sí mismo", hp: 1, sp: 1, s: 2.5, c: "#c86aff", as: "viuda" },
  // Los del Metro. as: pelea con el mismo estilo que otro
  maquinista: { n: "El Maquinista", tip: "Embiste sin frenos", hp: 1.05, sp: 0.95, s: 2.1, c: "#ffd24a", as: "verdugo" }, taquillera: { n: "La Taquillera", tip: "Desaparece y sale a tu espalda", hp: 0.85, sp: 1.3, s: 1.8, c: "#8ad8ff", as: "viuda" },
  fogonero: { n: "El Fogonero", tip: "No pises las brasas que lanza", hp: 1.45, sp: 0.75, s: 2.35, c: "#ff7a1a", as: "gloton" }, revisor: { n: "El Revisor", tip: "Gira y reparte billetes afilados", hp: 1.05, sp: 0.95, s: 2, c: "#c8ff6a", as: "ruletero" },
  catenario: { n: "El Catenario", tip: "Ponte a cubierto de sus descargas", hp: 1.1, sp: 0.9, s: 2.05, c: "#5ae0ff", as: "electrico" }, jefeest: { n: "El Jefe de Estación", tip: "Llévalo a la vía", hp: 1, sp: 1, s: 2.5, c: "#ff3a2a" },
};
const BIDS = Object.keys(BOSS);
export const TONIC = 1500;   // lo que cuesta la bebida que devuelve la vida a un compañero
export const hpOf = (r) => (r < 10 ? 80 + (r - 1) * 58 : 544 * 1.1 ** (r - 9)), countOf = (r) => Math.min(80, Math.round(5 + r * 2.4 + r * r * 0.13));

// team: jugadores de una partida en equipo [{ id, name }]; mine: cuál eres tú. Sin team, la partida es de uno
export function world(on, { team = null, mine = 0, map: M, hard = false } = {}) {
  const { COLS, ROWS, ROOMS, DOORS, WINDOWS, HOLES, FURN, SPOTS, WELL, WHEEL, SOULS, TURN, TWISTS } = M, H = hard ? 1.4 : 1, MAXP = hard ? 3 : 4, isCasino = M.id === "casino";
  const net = !!team, fire = (k, ...a) => (on.any ? on.any(k, me, a) : on[k]?.(...a));
  const G = new Uint8Array(COLS * ROWS).fill(2), at = (x, y) => (x < 0 || y < 0 || x >= COLS || y >= ROWS ? 2 : G[y * COLS + x]);   // 0 suelo, 1 mueble bajo, 2 pared
  for (const r of ROOMS) for (let y = r.y; y < r.y + r.h; y++) for (let x = r.x; x < r.x + r.w; x++) G[y * COLS + x] = 0;
  for (const f of FURN) for (let y = f.y; y < f.y + f.h; y++) for (let x = f.x; x < f.x + f.w; x++) G[y * COLS + x] = f.tall ? 2 : 1;
  for (const s of SPOTS) if (s.solid) for (let i = 0; i < (s.w || 1); i++) G[s.y * COLS + s.x + i] = 1;
  const boxes = SPOTS.filter((s) => s.k === "box");
  const S = {
    M, hard, G, t: 0, round: 0, left: 0, wait: 2.2, next: 0, open: new Set([0]), doors: DOORS.map((d) => ({ ...d, open: false })), wins: WINDOWS.map((w) => ({ ...w, b: BOARDS, cd: 0 })), power: false, foes: [], shots: [], drops: [], bombs: [], cards: [], pools: [], waves: [], song: null, tonics: [], can: null, fama: 0, job: null, tel: null, telR: 5, food: [], foodR: 0, lure: null, boss: TURN[0], eff: {}, net,
    box: { at: boxes[R() < 0.5 ? 0 : 1], st: "idle", t: 0, uses: 0, gun: null }, forge: null, dropN: 0, twist: null, dead: 0, over: false,
    traps: [{ t: 0, cd: 0 }, { t: 0, cd: 0 }], parts: [], built: false, taken: 0, egg: { step: 0, order: [0, 1, 2, 3].sort(() => R() - 0.5), hit: 0, souls: 0, code: [0, 0, 0].map(() => (R() * 10) | 0), wrong: 0 }, shoes: [], lucky: null, wet: false, tur: null, special: false,
    tren: (M.trenes || []).map((q, i) => ({ st: "lejos", t: 16 + i * 14, x: -9e3, v: 0 })),
  };
  const fresh = (o, n) => ({ ...o, n, money: 500, score: 0, kills: 0, near: null, combo: 0, comboT: 0, best: 0, fixed: 0, off: false, out: 0, bleed: 0, help: 0, jump: 0, inp: { mx: 0, my: 0, aim: null }, tur: 0, x: (M.start[0] + [0, 1.2, -1.2, 0][n]) * T, y: (M.start[1] + (n === 3 ? 1.2 : 0)) * T, vx: 0, vy: 0, a: -Math.PI / 2, hp: 100, max: 100, hurt: 99, safe: 0, guns: [gun("pistola")], i: 0, cd: 0, load: 0, nades: 2, nadeCd: 0, perks: new Set(), fist: 0, walk: 0, tally: {}, zap: 0, plaza: 0, ent: 0, oro: 0, arm: 0, mel: 0, esp: null, food: 0, cold: 0, held: null, ice: 0, sx: 0, sy: 0, kick: 0, fl: 0, D: new Int16Array(COLS * ROWS), from: -1, seen: -1 });
  S.ps = (team || [{}]).map(fresh); S.me = S.ps[mine];
  // «me» es quien actúa en cada momento; S.me, el de este móvil
  let me = S.me, doorN = 0, ids = 0; const as = (p, fn) => { const o = me; me = p; try { return fn(); } finally { me = o; } }, live = () => S.ps.filter((p) => !p.out && !p.off), many = () => S.ps.filter((p) => !p.off).length;
  for (const k of ["money", "score", "kills", "near", "best"]) Object.defineProperty(S, k, { get: () => S.me[k], set: (v) => (S.me[k] = v) });
  S.live = live; function gun(id, up, el) { const q = GUNS[id], k = up ? 1.5 : 1; return { id, up: !!up, el: el || undefined, m: Math.round(q.m * k), s: Math.round(q.s * k * (hard ? 0.6 : 1)) }; }
  for (const room of M.partRooms) { const r = ROOMS[room]; for (let i = 0; i < 200; i++) { const x = r.x + 1 + ((R() * (r.w - 2)) | 0), y = r.y + 2 + ((R() * (r.h - 4)) | 0); if (at(x, y)) continue; S.parts.push({ n: S.parts.length, room, x: (x + 0.5) * T, y: (y + 0.5) * T, got: false }); break; } }
  // Secretos: tres alpargatas perdidas y una tragaperras que da premio
  for (const room of M.shoeRooms) { const r = ROOMS[room]; for (let i = 0; i < 300; i++) { const x = r.x + ((R() * r.w) | 0), y = r.y + ((R() * r.h) | 0), edge = x === r.x || x === r.x + r.w - 1 || y === r.y + r.h - 1; if (!edge || at(x, y)) continue; S.shoes.push({ room, x: (x + 0.5) * T, y: (y + 0.5) * T, got: false }); break; } }
  if (isCasino) { const l = FURN.filter((f) => f.k === "tragaperras"), f = l[(R() * l.length) | 0]; S.lucky = { x: f.x + ((R() * f.w) | 0), y: f.y, done: false }; }
  const full = (g) => ({ m: Math.round(GUNS[g.id].m * (g.up ? 1.5 : 1)), s: Math.round(GUNS[g.id].s * (g.up ? 1.5 : 1) * (hard ? 0.6 : 1)) });
  const roomAt = (x, y) => ROOMS.findIndex((r) => x >= r.x * T && x < (r.x + r.w) * T && y >= r.y * T && y < (r.y + r.h) * T); S.roomAt = roomAt; let hook = {};
  S.full = full; S.gun = (p = S.me) => p.guns[p.i]; const G1 = () => me.guns[me.i], glory = (n) => S.ps.forEach((p) => (p.score += n));

  // ── Camino hasta el jugador: se llena desde su casilla ──
  const Q = new Int16Array(COLS * ROWS);
  function flow() {
    const cx = (me.x / T) | 0, cy = (me.y / T) | 0, s = cy * COLS + cx, D = me.D; if (s === me.from && me.seen === doorN) return; me.from = s; me.seen = doorN; D.fill(-1); let h = 0, n = 0; Q[n++] = s; D[s] = 0;
    while (h < n) { const c = Q[h++], x = c % COLS, d = D[c] + 1; if (x > 0 && !G[c - 1] && D[c - 1] < 0) (D[c - 1] = d), (Q[n++] = c - 1); if (x < COLS - 1 && !G[c + 1] && D[c + 1] < 0) (D[c + 1] = d), (Q[n++] = c + 1); if (c >= COLS && !G[c - COLS] && D[c - COLS] < 0) (D[c - COLS] = d), (Q[n++] = c - COLS); if (c < COLS * (ROWS - 1) && !G[c + COLS] && D[c + COLS] < 0) (D[c + COLS] = d), (Q[n++] = c + COLS); }
  }
  const dist = (x, y) => me.D[y * COLS + x];
  // ¿Se ven? min = 1 cuenta también los muebles bajos (para andar); 2, solo lo alto (para disparar)
  function sees(x0, y0, x1, y1, min = 2) { const d = hyp(x1 - x0, y1 - y0), n = Math.ceil(d / 11); for (let i = 1; i < n; i++) { const q = i / n; if (at(((x0 + (x1 - x0) * q) / T) | 0, ((y0 + (y1 - y0) * q) / T) | 0) >= min) return false; } return true; }
  S.sees = sees;
  function slide(o, dx, dy, r) {   // choca con las casillas y resbala por ellas
    o.x += dx; o.y += dy; const cx = (o.x / T) | 0, cy = (o.y / T) | 0;
    for (let y = cy - 1; y <= cy + 1; y++) for (let x = cx - 1; x <= cx + 1; x++) { if (!at(x, y)) continue; const px = clamp(o.x, x * T, x * T + T), py = clamp(o.y, y * T, y * T + T), ex = o.x - px, ey = o.y - py, d = hyp(ex, ey); if (d >= r) continue; if (d > 0.01) { o.x = px + (ex / d) * r; o.y = py + (ey / d) * r; } else { const l = o.x - x * T, rr = x * T + T - o.x, u = o.y - y * T, b = y * T + T - o.y, m = Math.min(l, rr, u, b); if (m === l) o.x = x * T - r; else if (m === rr) o.x = x * T + T + r; else if (m === u) o.y = y * T - r; else o.y = y * T + T + r; } }
  }

  const I0 = Math.round;
  // ── Zombis ──
  const speed = () => (Math.min(88, 32 + S.round * 3.6) + clamp(S.round - 18, 0, 16) * 1.6) * (0.82 + R() * 0.36) * (hard ? 1.18 : 1);
  function spawn(kind) { const l = live(); if (l.length) as(l[(R() * l.length) | 0], () => born(kind)); }
  function born(kind) {
    const near = (o) => hyp((o.x + 0.5) * T - me.x, (o.y + 0.5) * T - me.y), ws = [...S.wins.map((w) => ({ w })), ...HOLES.map((h) => ({ h }))].filter((o) => S.open.has((o.w || o.h).room)).map((o) => ({ ...o, d: near(o.w || o.h) })).sort((a, b) => a.d - b.d).slice(0, 5);
    if (kind === "cobrador" || kind === "galleta" || kind === "carterista" || kind === M.dog) for (let i = 0; i < 60; i++) { const a = R() * 7, d = 130 + R() * 130, x = me.x + Math.cos(a) * d, y = me.y + Math.sin(a) * d; if (at((x / T) | 0, (y / T) | 0) || !S.open.has(ROOMS.findIndex((r) => x > r.x * T && x < (r.x + r.w) * T && y > r.y * T && y < (r.y + r.h) * T))) continue; const dog = kind === M.dog, hp = Math.round(hpOf(S.round) * FOE[kind].hp * H), z = { id: ++ids, kind, x, y, hp, max: hp, sp: dog ? Math.min(158, 96 + S.round * 3) * (0.9 + R() * 0.2) : Math.min(122, speed() * 1.5), r: FOE[kind].r, st: "rise", t: 0, cd: 0, hit: 0, face: (R() * 1e6) | 0, wob: 0, dir: 1, act: 9, vx: 0, vy: 0, spark: true }; S.foes.push(z); return fire("spawn", z); }
    const o = ws[(R() * Math.min(ws.length, kind === "jefe" ? 2 : 5)) | 0], q = FOE[kind], hp = Math.round(hpOf(S.round) * H * (1 + 0.14 * (many() - 1)) * q.hp * (kind === "jefe" ? (1 + S.round * 0.05) * (0.4 + many() * 0.6) * BOSS[S.boss].hp : 1)), w = o.w, p = w || o.h;
    const B = kind === "jefe" ? BOSS[S.boss] : null, z = { id: ++ids, kind, boss: B ? S.boss : undefined, x: (p.x + 0.5) * T, y: (p.y + 0.5) * T, hp, max: hp, sp: speed() * q.sp * (B?.sp || 1), r: q.r, st: w ? "out" : "rise", w, t: 0, cd: 0, hit: 0, face: (R() * 1e6) | 0, wob: R() * 7, dir: 1, act: 3 + R() * 2, vx: 0, vy: 0 };
    if (kind === "normal" && S.round > 11 && R() < Math.min(0.34, (S.round - 9) * 0.02)) { z.mut = 1 + ((R() * 3) | 0); if (z.mut === 1) z.hp = z.max = hp * 3; if (z.mut === 3) z.sp = Math.min(134, z.sp * 1.55); } if (w) { z.x += w.dx * T * 1.6; z.y += w.dy * T * 1.6; z.t = 0.5; } S.foes.push(z); fire("spawn", z);
  }
  function pay(n, x, y, big) { const v = Math.round((n * (S.eff.doble > 0 ? 2 : 1) * (me.perks.has("botin") ? 1.25 : 1)) / 5) * 5; me.money += v; fire("pay", v, x, y, big); }
  function hurtFoe(z, d, o = {}) {
    if (z.dead || z.st === "melt") return; const crit = !o.area && R() < (me.perks.has("ojo") ? 0.32 : 0.12), dmg = (S.eff.rojo > 0 && z.kind !== "jefe" ? 1e9 : d * (S.eff.rojo > 0 ? 3 : 1)) * (crit ? 2 : 1); z.hp -= dmg; z.hit = 0.12; if (z.fila) hook.suelta?.(); if (o.gun === "pincel") { z.tinta = S.t + 7; z.ice = Math.max(z.ice || 0, z.kind === "jefe" ? 0.4 : 1.1); } if (o.push) { z.vx += o.push[0]; z.vy += o.push[1]; }
    fire("hit", z, Math.min(dmg, z.max), crit, o); if (!o.quiet && z.hp > 0 && (z.pag = (z.pag || 0) + 1) <= (z.kind === "jefe" ? 60 : S.round < 13 ? 9 : 5)) pay(10, z.x, z.y);   // cada zombi solo paga los primeros impactos: en rondas altas aguantan cientos
    if (z.kind === "jefe") for (const p of S.ps) if (p.held?.id === z.id && (p.held.need -= dmg) <= 0) free(p);
    if (z.hp <= 0) return kill(z, crit, o);
    if (z.hp < z.max * 0.42 && !z.crawl && z.st === "in" && o.gun && ["normal", "crupier"].includes(z.kind) && R() < 0.22) { z.crawl = true; z.sp *= 0.5; fire("limb", z); }
    if (o.el === "fuego") z.burn = { t: 3, n: z.burn?.n ?? 0.5, d: d * 0.3, by: me, gun: o.gun }; else if (o.el === "hielo") z.ice = z.kind === "jefe" ? 1 : 2.4;
    else if (o.el === "rayo" && R() < 0.2) { const p = [[z.x, z.y - 8]]; for (const q of S.foes) { if (p.length > 3) break; if (q === z || q.dead || q.st === "rise" || hyp(q.x - z.x, q.y - z.y) > 115) continue; p.push([q.x, q.y - 8]); hurtFoe(q, d * 0.6, { area: true, quiet: true, gun: o.gun }); } if (p.length > 1) fire("chain", p); }
  }
  function kill(z, crit, o) {
    if (z.kind === "muneco" && !z.again && z.st === "in" && o?.el !== "fuego" && !(S.eff.rojo > 0)) { z.again = true; z.hp = Math.round(z.max * 0.45); z.st = "melt"; z.t = 2.6; z.burn = null; pay(20, z.x, z.y); return fire("melt", z); }
    const q = FOE[z.kind]; z.dead = true; if (z.robo) { me.money += z.robo; fire("vuelta", z.robo, z.x, z.y); } for (const p of S.ps) if (p.held?.id === z.id) free(p); if (z.kind === "galleta") crumb(z); if (z.mut === 2 && !o?.nuke) { fire("crumb", z.x, z.y); for (const p of live()) if (hyp(p.x - z.x, p.y - z.y) < 62) as(p, () => wound(34, z)); for (const v of [...S.foes]) if (v !== z && !v.dead && hyp(v.x - z.x, v.y - z.y) < 70) hurtFoe(v, hpOf(S.round) * 0.6, { area: true, quiet: true }); } encargo(z, crit, o);
    if (z.boss === "gigante" && !z.mini) for (const k of [-1, 1]) S.foes.push({ ...z, id: ++ids, dead: false, mini: true, hp: Math.round(z.max * 0.24), max: Math.round(z.max * 0.24), sp: z.sp * 1.7, r: 17, x: z.x + k * 20, y: z.y, act: 1.5 + R(), burn: null, ice: 0 });
    if (z.tinta > S.t && !o?.nuke) { const p = [[z.x, z.y - 8]]; for (const v of [...S.foes]) { if (p.length > 5) break; if (v === z || v.dead || !(v.tinta > S.t) || hyp(v.x - z.x, v.y - z.y) > 190) continue; p.push([v.x, v.y - 8]); hurtFoe(v, v.kind === "jefe" ? hpOf(S.round) * 0.6 : v.max * 0.75, { area: true, quiet: true, gun: "pincel" }); } if (p.length > 1) fire("tinta", p); } S.dead++; me.kills++; if (o?.gun) me.tally[o.gun] = (me.tally[o.gun] || 0) + 1; if (o?.el === "sangre" && !me.out) me.hp = Math.min(me.max, me.hp + 7); hook.kill?.(z, crit, o); if (z.banca) win(); else if (isCasino && S.egg.step === 1 && S.open.has(2) && hyp(z.x - WHEEL[0], z.y - WHEEL[1]) < 175) { S.egg.souls++; fire("soul", z, S.egg.souls); if (S.egg.souls >= SOULS) { S.egg.step = 2; hook.numeros?.(); fire("numbers", S.egg.code); } } me.score += q.pts; pay(q.pay + (crit ? 40 : 0), z.x, z.y, true); me.combo = me.comboT > 0 ? me.combo + 1 : 1; me.comboT = 1.5; fire("kill", z, crit, o);
    me.best = Math.max(me.best, me.combo); if (me.combo > 2) { me.score += 10; pay(15 * Math.min(4, me.combo), z.x, z.y - 20); } fire("combo", me.combo);
    if (z.kind === "jefe" && z.boss === "gigante" && (!z.mini || S.foes.some((o) => o.mini && !o.dead))) return; if (z.kind === "jefe" && z.boss === "copista") return; if (z.kind === "jefe") drop(z.x, z.y, "barra"); else if (z.st === "in" && S.dropN < (hard ? 2 : 4) && R() < 0.032 + (S.dead % 40 === 39 ? 1 : 0)) { S.dropN++; const l = Object.keys(DROPS).filter((k) => (k !== "rebaja" || S.round > 3) && (k !== "tablas" || S.wins.some((w) => S.open.has(w.room) && w.b < 3))); drop(z.x, z.y, l[(R() * l.length) | 0]); }
  }
  const drop = (x, y, k) => { S.drops.push({ x, y, k, t: 22 }); fire("drop", k, x, y); };
  // Una galleta revienta: daña a quien esté cerca, zombis incluidos
  function crumb(z) { fire("crumb", z.x, z.y); for (const p of live()) if (hyp(p.x - z.x, p.y - z.y) < 54) as(p, () => wound(26, z)); for (const q of [...S.foes]) if (q !== z && !q.dead && hyp(q.x - z.x, q.y - z.y) < 62) hurtFoe(q, hpOf(S.round) * 0.5, { area: true, quiet: true }); }
  const free = (p) => { p.held = null; p.safe = 1; fire("free", { n: p.n, x: p.x, y: p.y }); };
  // El golpe final del secreto
  function win() { const e = S.egg; e.step = M.steps; glory(3000); for (const p of S.ps) { if (p.out) rise(p); for (const g of p.guns) g.up = true; p.guns.forEach((g) => Object.assign(g, full(g))); for (const k in PERKS) p.perks.add(k); p.max = p.hp = 220; } for (const z of S.foes) if (z.kind !== "jefe") { z.dead = true; me.kills++; fire("kill", z, false, { nuke: true }); } drop(M.prize?.[0] ?? WELL[0], M.prize?.[1] ?? WELL[1] + 90, "jackpot"); fire("won"); }
  const tryCode = (c) => { const e = S.egg; if (e.step !== 2) return false; if (c.join() === e.code.join()) { e.step = 3; e.deuR = S.round; glory(200); fire("abierta"); return true; } e.wrong++; fire("alarm"); for (let i = 0; i < 4; i++) spawn(M.fast); return false; };
  function blast(x, y, r, d, o = {}) { fire("boom", x, y, r, o); if (isCasino && !S.wet && S.open.has(3) && !o.nova && hyp(x - WELL[0], y - WELL[1]) < 75) { S.wet = true; const l = ["rojo", "doble", "barra", "jackpot"]; drop(WELL[0], WELL[1] + 80, l[(R() * 4) | 0]); fire("wish"); } for (const z of S.foes) { const l = hyp(z.x - x, z.y - y); if (l < r + z.r) hurtFoe(z, d * (1 - 0.5 * Math.min(1, l / r)), { area: true, gun: o.gun, el: o.el, push: [((z.x - x) / (l || 1)) * 120, ((z.y - y) / (l || 1)) * 120] }); } }
  const cap = () => (me.perks.has("mula") ? 3 : 2), sober = () => { me.perks.clear(); if (me.guns.length > 2) { me.guns.length = 2; me.i = Math.min(1, me.i); me.load = 0; } };
  function wound(n, z) {
    if (S.over || me.out || me.off || me.safe > 0) return; if (hard) n *= 1.25; if (S.round > 18) n *= 1 + Math.min(20, S.round - 18) * 0.045; if (me.arm > 0) { const k = Math.min(me.arm, n * 0.72); me.arm -= k; n -= k; if (me.arm <= 0.5) { me.arm = 0; fire("roto"); } } me.hp -= n; me.hurt = 0; me.safe = 0.6; fire("wound", n, z); if (me.hp > 0) return;
    if (me.perks.has("caldo")) { sober(); me.max = 100; me.hp = 100; me.safe = 3; fire("revive"); blast(me.x, me.y, 190, 1e5, { nova: true }); return; }
    me.hp = 0; if (net) { me.out = 1; me.bleed = 40; me.help = 0; me.load = 0; sober(); me.max = 100; fire("down"); if (live().length) return; }
    S.over = true; fire("dead");
  }
  // En equipo: levantar a un caído y volver en la ronda siguiente si nadie llega a tiempo
  function rise(p, at) { if (p.out === 2) { S.tonics = S.tonics.filter((o) => o.n !== p.n); const f = at || live()[0]; if (f && f !== p) { p.x = f.x; p.y = f.y; } p.jump++; p.nx = null; if (!at) { p.guns = [gun("pistola")]; p.i = 0; p.nades = 2; } p.money = Math.max(500, p.money); } p.out = 0; p.help = 0; p.max = 100; p.hp = 100; p.safe = 2.5; p.hurt = 0; }
  // La bebida que lo devuelve a la vida: aparece en alguna sala abierta a la que se pueda llegar
  function tonic(p) { const f = live()[0]; if (!f) return; as(f, () => { flow(); const L = []; for (let y = 1; y < ROWS - 1; y++) for (let x = 1; x < COLS - 1; x++) { const d = dist(x, y); if (d > 7 && d < 70 && !at(x, y) && !at(x + 1, y) && !at(x - 1, y) && !at(x, y + 1) && !at(x, y - 1) && ROOMS.some((r) => x > r.x && x < r.x + r.w - 1 && y > r.y && y < r.y + r.h - 1)) L.push([x, y]); } const [x, y] = L.length ? L[(R() * L.length) | 0] : [(f.x / T) | 0, (f.y / T) | 0]; S.tonics.push({ n: p.n, x: (x + 0.5) * T, y: (y + 0.5) * T }); fire("tonic", { n: p.n, x: (x + 0.5) * T, y: (y + 0.5) * T }); }); }
  function fallen(p, dt) {
    if (p.out !== 1) return; const h = live().find((o) => hyp(o.x - p.x, o.y - p.y) < 42);
    if (h) { p.help += dt / 3; if (p.help >= 1) { rise(p); as(h, () => { me.score += 50; pay(200, p.x, p.y - 20, true); fire("saved", { n: p.n, x: p.x, y: p.y }); }); } } else { p.help = Math.max(0, p.help - dt); p.bleed -= dt; if (p.bleed <= 0) { p.out = 2; tonic(p); as(p, () => fire("lost")); } }
  }

  function foe(z, dt) {
    if (net) { if ((z.re = (z.re || 0) - dt) <= 0 || !z.who || z.who.out || z.who.off) { const l = live(); if (!l.length) return; z.re = 0.5; z.who = l.reduce((a, b) => (hyp(a.x - z.x, a.y - z.y) <= hyp(b.x - z.x, b.y - z.y) ? a : b)); } } as(z.who || S.ps[0], () => foe1(z, dt));
  }
  function foe1(z, dt) {
    const q = FOE[z.kind]; z.t -= dt; z.cd -= dt * (z.ice > 0 ? 0.5 : 1); z.hit -= dt; if (z.ice > 0) z.ice -= dt; if (z.burn) { const b = z.burn; b.t -= dt; if ((b.n -= dt) <= 0) { b.n = 0.5; as(b.by, () => hurtFoe(z, b.d, { area: true, quiet: true, gun: b.gun })); if (z.dead) return; } if (b.t <= 0) z.burn = null; } const w = z.w;
    if (z.fila || z.huye) return; if (z.st === "rise") { if (z.t < -0.9) z.st = "in"; return; }
    if (z.st === "melt") { if (z.t <= 0) { z.st = "in"; fire("remake", z); } return; }
    if (z.st === "out") {   // llega a la ventana, arranca los tablones y se cuela
      const tx = (w.x + 0.5 + w.dx * 0.9) * T, ty = (w.y + 0.5 + w.dy * 0.9) * T, d = hyp(tx - z.x, ty - z.y), side = ((z.face % 3) - 1) * 9; if (d > 3) { const v = Math.max(40, z.sp) * dt; z.x += ((tx + (w.dy ? side : 0) - z.x) / (d + 9)) * v; z.y += ((ty + (w.dx ? side : 0) - z.y) / (d + 9)) * v; if (d > 14) return; }
      if (w.b > 0) { if (z.cd <= 0) { z.cd = z.kind === "jefe" ? 0.25 : Math.max(0.55, 1.25 - S.round * 0.05); if (w.m > 0) w.m -= z.kind === "jefe" ? 4 : 1; else w.b--; w.shake = 0.25; fire("board", w, false); } return; }
      z.st = "climb"; z.t = 0.55; z.fx = z.x; z.fy = z.y; return;
    }
    if (z.st === "climb") { const p = clamp(1 - z.t / 0.55, 0, 1), tx = (w.x + 0.5 - w.dx) * T, ty = (w.y + 0.5 - w.dy) * T; z.x = z.fx + (tx - z.fx) * p; z.y = z.fy + (ty - z.fy) * p; z.up = Math.sin(p * Math.PI) * 10; if (p >= 1) { z.st = "in"; z.up = 0; } return; }
    if (S.lure && z.kind !== "jefe" && !z.fuse) { const l = S.lure, ex = l.x - z.x, ey = l.y - z.y, e = hyp(ex, ey) || 1; if (e < 460 && sees(z.x, z.y, l.x, l.y, 1)) { const v = e > 26 + (z.id % 4) * 7 ? z.sp * (z.ice > 0 ? 0.42 : 1.15) * dt : 0; slide(z, (ex / e) * v, (ey / e) * v, Math.min(z.r, 13)); z.wob += v * 0.13; z.dir = ex < 0 ? -1 : 1; z.bite = 0; return; } }
    const dx = me.x - z.x, dy = me.y - z.y, d = hyp(dx, dy) || 1; let sp = z.sp * (z.ice > 0 ? (z.kind === "jefe" ? 0.75 : 0.42) : 1), mx = 0, my = 0;
    if (z.banca && (z.help -= dt) <= 0) { z.help = 7; for (let i = 0; i < 3 && S.foes.length < 26; i++) spawn(M.fast); fire("help"); }
    const bo = z.boss && (BOSS[z.boss].as || z.boss);
    if (z.kind === "jefe" && z.boss && bo !== "verdugo" && bo !== "primer") {
      z.act -= dt; const seen = d < 380 && sees(z.x, z.y, me.x, me.y, 1);
      if (bo === "viuda") {   // se esfuma, sale por tu espalda y trae compañía
        if (z.mode === "gone") { if (z.act <= 0) { for (let i = 0; i < 40; i++) { const a = me.a + Math.PI + (R() - 0.5) * (1 + i * 0.12), l = 95 + R() * 40, x = me.x + Math.cos(a) * l, y = me.y + Math.sin(a) * l; if (at((x / T) | 0, (y / T) | 0) || !sees(me.x, me.y, x, y, 1)) continue; z.x = x; z.y = y; break; } z.mode = null; z.act = 5 + R() * 2; z.cd = 0.7; fire("appear", z); if (S.foes.length < 30) { spawn(M.fast); spawn(M.fast); } } return; }
        if (z.act <= 0 && d < 520) { z.mode = "gone"; z.act = 0.9; fire("vanish", z); return; }
      }
      if (bo === "gloton" && z.act <= 0 && d < 400) { z.act = 3.4; fire("spit", z); for (let i = 0; i < 3; i++) { const a = R() * 7, l = i ? 50 + R() * 60 : 0, x = me.x + me.inp.mx * 40 + Math.cos(a) * l, y = me.y + me.inp.my * 40 + Math.sin(a) * l; if (at((x / T) | 0, (y / T) | 0) !== 2) S.pools.push({ x, y, r: 40, arm: 0.95, t: 6.5, ...(z.boss === "fogonero" ? { k: 6 } : {}) }); } if (S.pools.length > 14) S.pools.splice(0, S.pools.length - 14); }
      if (bo === "ruletero") {
        if (z.mode === "spin") { sp = 0; z.face1 = (z.face1 || 0) + dt * 1.500; if ((z.shot = (z.shot || 0) - dt) <= 0) { z.shot = 0.3; for (let i = 0; i < 5; i++) { const a = z.face1 + (i / 5) * Math.PI * 2; S.cards.push({ x: z.x, y: z.y - 8, vx: Math.cos(a) * 150, vy: Math.sin(a) * 150, t: 2.4, hit: 22 }); } fire("throw", z); } if (z.act <= 0) { z.mode = null; z.act = 4 + R() * 1.500; } }
        else if (z.act <= 0 && seen && d < 300) { z.mode = "spin"; z.act = 2.4; z.shot = 0.5; fire("aim", z); }
      }
      if (z.boss === "cascanueces") {   // tres descargas en fila
        if (z.mode === "volley") { sp = 0; if ((z.shot -= dt) <= 0) { z.shot = 0.55; const a = Math.atan2(dy, dx), px = -Math.sin(a), py = Math.cos(a); for (let k = -2; k < 3; k++) S.cards.push({ x: z.x + px * k * 21, y: z.y - 6 + py * k * 21, vx: Math.cos(a) * 225, vy: Math.sin(a) * 225, t: 2.2, hit: 24, k: 1 }); fire("volley", z); } if (z.act <= 0) { z.mode = null; z.act = 5 + R() * 2; if (S.foes.length < 28) { spawn("soldado"); spawn("normal"); } } }
        else if (z.act <= 0 && seen) { z.mode = "volley"; z.act = 2.1; z.shot = 0.8; fire("aim", z); }
      }
      if (z.boss === "gigante" && z.act <= 0 && d < 420) { z.act = z.mini ? 4.5 : 3.2; fire("spit", z); for (let i = 0; i < (z.mini ? 1 : 3); i++) { const a = R() * 7, l = i ? 45 + R() * 65 : 0, x = me.x + me.inp.mx * 45 + Math.cos(a) * l, y = me.y + me.inp.my * 45 + Math.sin(a) * l; if (at((x / T) | 0, (y / T) | 0) !== 2) S.pools.push({ x, y, r: 42, arm: 1, t: 5, k: 1 }); } }
      if (z.boss === "mama") {   // canta: atrae a los vivos y, al acabar, cura a los suyos
        if (z.mode === "sing") { sp = 0; S.song = { x: I0(z.x), y: I0(z.y) }; if (z.act <= 0) { z.mode = null; z.act = 6 + R() * 2; S.song = null; let n = 0; for (const o of S.foes) if (!o.dead && o.kind !== "jefe" && hyp(o.x - z.x, o.y - z.y) < 280) { o.hp = Math.min(o.max, o.hp + o.max * 0.6); n++; } z.hp = Math.min(z.max, z.hp + z.max * 0.03); fire("heal", z); if (n < 3 && S.foes.length < 28) { spawn("normal"); spawn(M.fast); } } }
        else if (z.act <= 0 && d < 400) { z.mode = "sing"; z.act = 2.2; fire("sing", z); }
      }
      if (z.boss === "krampus") {
        const h = S.ps.find((p) => p.held?.id === z.id); if (h) { sp = 0; if ((h.held.t -= dt) <= 0) free(h); else as(h, () => wound(7, z)); }
        else if (z.mode === "leap") { z.x += (z.cx - z.x) * Math.min(1, dt * 7); z.y += (z.cy - z.y) * Math.min(1, dt * 7); if (z.act <= 0) { z.mode = null; z.act = 5 + R() * 2; fire("land", z); for (const p of live()) if (!p.held && hyp(p.x - z.x, p.y - z.y) < 52) { p.held = { id: z.id, t: 5, need: z.max * 0.05 }; fire("grab", { n: p.n, x: z.x, y: z.y }); break; } } return; }
        else if (z.act <= 0 && seen && d < 300 && d > 34) { z.mode = "leap"; z.act = 0.75; z.cx = me.x; z.cy = me.y; fire("jump", z); }
      }
      if (z.boss === "papa" && z.act <= 0) {   // regalos que explotan, aliento helado o refuerzos
        const half = z.hp < z.max * 0.5, q = z.turn = ((z.turn || 0) + 1) % 3; z.act = (half ? 2.4 : 3.6) + R();
        if (q === 1) { fire("gifts", z); for (const p of live()) for (let i = 0; i < (half ? 5 : 3); i++) { const a = R() * 7, l = i ? 40 + R() * 90 : 0, x = p.x + Math.cos(a) * l, y = p.y + Math.sin(a) * l; if (at((x / T) | 0, (y / T) | 0) !== 2) S.pools.push({ x, y, r: 46, arm: 1.200, t: 0.1, k: 2 }); } }
        else if (q === 2) { S.waves.push({ x: z.x, y: z.y, r: 20, hit: new Set(), k: 1 }); fire("wave", z); }
        else { fire("help"); spawn(M.dog); spawn(M.dog); if (half) spawn(M.fast); }
      }
      if (z.boss === "jefeest" && z.act <= 0) {   // toca el silbato y viene el tren, reparte golpes de bandera o llama a los suyos
        const half = z.hp < z.max * 0.5, q = z.turn = ((z.turn || 0) + 1) % 3; z.act = (half ? 3 : 4.2) + R();
        if (q === 1) { fire("silbato", z); llama(1); } else if (q === 2) { S.waves.push({ x: z.x, y: z.y, r: 20, hit: new Set() }); fire("wave", z); } else { fire("help"); spawn(M.dog); spawn(M.dog); if (half) spawn(M.heavy); }
      }
      if (bo === "electrico") {
        if (z.mode === "zap") { sp = 0; if (z.act <= 0) { z.mode = null; z.act = 4.2 + R() * 1.500; S.waves.push({ x: z.x, y: z.y, r: 20, hit: new Set() }); fire("wave", z); } }
        else if (z.act <= 0 && d < 280) { z.mode = "zap"; z.act = 1.150; fire("aim", z); }
      }
    } else if (z.kind === "jefe") {   // carga en línea recta después de avisar
      z.act -= dt; if (z.mode === "aim") { if (z.act <= 0) { z.mode = "dash"; z.act = 0.75; z.trail = 0; fire("charge", z); } sp = 0; } else if (z.mode === "dash") { slide(z, z.cx * 330 * dt, z.cy * 330 * dt, z.r - 8); for (const p of live()) if (hyp(p.x - z.x, p.y - z.y) < z.r + 14) as(p, () => wound(q.hit, z)); if (z.boss === "primer" && (z.trail -= dt) <= 0) { z.trail = 0.07; S.pools.push({ x: z.x, y: z.y + 8, r: 25, arm: 0, t: 5, k: 3 }); } if (z.act <= 0) { if (z.boss === "primer" && !z.twice) { z.twice = true; z.mode = "aim"; z.act = 0.55; const e = hyp(me.x - z.x, me.y - z.y) || 1; z.cx = (me.x - z.x) / e; z.cy = (me.y - z.y) / e; fire("aim", z); } else { z.twice = false; z.mode = null; z.act = 4.5 + R() * 2; } } return; } else if (z.act <= 0 && d < 330 && sees(z.x, z.y, me.x, me.y, 1)) { z.mode = "aim"; z.act = 1; z.cx = dx / d; z.cy = dy / d; fire("aim", z); }
    }
    if (z.kind === "galleta" && d < z.r + 20) { if (z.fuse == null) { z.fuse = 0.38; fire("fuse", z); } sp = 0; } if (z.fuse != null && (z.fuse -= dt) <= 0) { z.dead = true; crumb(z); return; }
    if (z.kind === "crupier" || z.kind === "muneco" || z.kind === "musico" || z.kind === "cantero" || z.kind === "paletero") { z.act -= dt; if (d < 270 && d > 70 && sees(z.x, z.y, me.x, me.y)) { if (d < 170) sp *= 0.25; if (z.act <= 0) { z.act = 2.6; S.cards.push({ x: z.x, y: z.y - 6, vx: (dx / d) * 165, vy: (dy / d) * 165, t: 2.6, hit: q.hit, k: z.kind === "muneco" ? 2 : z.kind === "musico" ? 3 : 0 }); fire("throw", z); } } }
    if ((z.look = (z.look || 0) - dt) <= 0) { z.look = 0.2 + R() * 0.15; z.clear = d < 420 && sees(z.x, z.y, me.x, me.y, 1); }
    if (z.clear) { mx = dx / d; my = dy / d; }
    else { const cx = (z.x / T) | 0, cy = (z.y / T) | 0; let b = dist(cx, cy), bx = cx, by = cy; if (b < 0) b = 1e4; for (let y = -1; y <= 1; y++) for (let x = -1; x <= 1; x++) { if ((!x && !y) || at(cx + x, cy + y)) continue; if (x && y && (at(cx + x, cy) || at(cx, cy + y))) continue; const v = dist(cx + x, cy + y); if (v >= 0 && v + (x && y ? 0.4 : 0) < b) { b = v + (x && y ? 0.4 : 0); bx = cx + x; by = cy + y; } } const ex = (bx + 0.5) * T - z.x, ey = (by + 0.5) * T - z.y, l = hyp(ex, ey) || 1; mx = ex / l; my = ey / l; }
    for (const o of S.foes) { if (o === z || o.st !== "in") continue; const ex = z.x - o.x, ey = z.y - o.y, l = hyp(ex, ey), m = (z.r + o.r) * 0.86; if (l < m && l > 0.01) { mx += (ex / l) * (1 - l / m) * 1.5; my += (ey / l) * (1 - l / m) * 1.5; } }
    const reach = z.r + (z.crawl ? 9 : 15); if (z.kind === "galleta") z.cd = 1; if (d < reach) { sp = 0; if (z.cd <= 0) { z.cd = 0.95; z.bite = 0.28; if (z.kind === "carterista" && me.safe <= 0 && me.money > 50) { const n = Math.min(400, Math.round((me.money * 0.12) / 10) * 10); me.money -= n; z.robo = (z.robo || 0) + n; fire("robo", n); } wound(q.hit, z); } }
    z.bite = Math.max(0, (z.bite || 0) - dt); z.vx *= 0.86; z.vy *= 0.86; if (Math.abs(mx) > 0.15) z.dir = mx < 0 ? -1 : 1; slide(z, (mx * sp + z.vx) * dt, (my * sp + z.vy) * dt, Math.min(z.r, 13)); z.wob += sp * dt * 0.13; if (S.power) { const c = cinta(z); if (c) slide(z, c * dt, 0, Math.min(z.r, 13)); }
  }

  // ── Disparar ──
  const target = (range) => { let b = null, bd = range; for (const z of S.foes) { if (z.fila || z.st === "rise" || z.st === "melt" || z.mode === "gone") continue; const d = hyp(z.x - me.x, z.y - me.y) - (z.kind === "jefe" ? 30 : 0); if (d < bd && sees(me.x, me.y, z.x - (z.w && z.st === "out" ? z.w.dx * T : 0) * 1.4, z.y - (z.w && z.st === "out" ? z.w.dy * T : 0) * 1.4)) { bd = d; b = z; } } return b; };
  const reload = () => { const g = G1(), f = full(g); if (me.load > 0 || g.m >= f.m || g.s <= 0) return; me.load = me.loadT = GUNS[g.id].l * (me.perks.has("recarga") ? 0.5 : 1); fire("reload", me.load); if (me.perks.has("chispa") && me.zap <= 0) { me.zap = 3; fire("static", me.x, me.y); for (const z of S.foes) if (!z.dead && z.st === "in" && hyp(z.x - me.x, z.y - me.y) < 98 + z.r) { z.ice = Math.max(z.ice || 0, 0.8); hurtFoe(z, 60 + S.round * 24, { area: true, quiet: true }); } } };
  const swap = () => { if (me.guns.length < 2) return; me.i = (me.i + 1) % me.guns.length; me.load = 0; me.cd = 0.15; fire("swap"); };
  const nade = (a) => { const e = me.esp; if ((!me.nades && !e) || me.nadeCd > 0 || S.over || me.out) return; if (e) { if (--e.n <= 0) me.esp = null; } else me.nades--; me.nadeCd = 0.5; const z = target(260), d = z ? hyp(z.x - me.x, z.y - me.y) : 140, b = z ? Math.atan2(z.y - me.y, z.x - me.x) : a ?? me.a; S.bombs.push({ x: me.x, y: me.y, vx: Math.cos(b) * d * 1.5, vy: Math.sin(b) * d * 1.5, t: 0.68, by: me, k: e?.k }); fire("nade"); };
  function shoot(a) {
    const g = G1(), q = GUNS[g.id], k = (g.el ? 4 : g.up ? 2.5 : 1) * (1 + 0.35 * (g.lv || 0)) * (1 + 0.06 * S.fama) * (1 + 0.1 * me.ent) * (me.out ? 0.35 : me.held ? 0.6 : 1), fx = g.el || q.el; if (me.cd > 0 || me.load > 0) return;
    if (g.m <= 0) { if (g.s > 0) return reload(); me.cd = 0.45; fire("dry"); return; }
    g.m--; me.cd = q.r * (me.perks.has("gatillo") ? 0.68 : 1); const mx = me.x + Math.cos(a) * 20, my = me.y - 4 + Math.sin(a) * 20;
    if (q.chain) { let z = target(q.g), x = mx, y = my; const pts = [[x, y]], seen = new Set(); for (let i = 0; i < q.chain + (g.up ? 4 : 0) && z; i++) { seen.add(z); pts.push([z.x, z.y - 8]); x = z.x; y = z.y; const v = z; hurtFoe(v, q.d * k, { area: true, gun: g.id, el: fx }); z = null; let bd = 130; for (const o of S.foes) { const d = hyp(o.x - x, o.y - y); if (!seen.has(o) && !o.dead && o.st !== "rise" && d < bd) { bd = d; z = o; } } } if (pts.length < 2) pts.push([mx + Math.cos(a) * 150, my + Math.sin(a) * 150]); fire("chain", pts, g); fire("shot", g, a, mx, my); return; }
    for (let i = 0; i < q.p; i++) { const b = a + (q.p > 1 ? (i / (q.p - 1) - 0.5) * 2 * q.a : 0) + (R() - 0.5) * q.a * (q.p > 1 ? 0.3 : 1), v = q.boom ? 380 : q.card ? 470 : 720; S.shots.push({ x: mx, y: my, vx: Math.cos(b) * v, vy: Math.sin(b) * v, l: q.g / v, d: q.d * k, t: q.t || 1, boom: q.boom, card: q.card, up: g.up, el: fx, seen: null, id: g.id, by: me }); }
    fire("shot", g, a, mx, my); if (g.m <= 0) reload();
  }

  // ── Comprar y tocar ──
  const give = (id) => { const had = me.guns.findIndex((g) => g.id === id); if (had >= 0) { Object.assign(me.guns[had], full(me.guns[had])); me.i = had; } else if (me.guns.length < cap()) { me.guns.push(gun(id)); me.i = me.guns.length - 1; } else me.guns[me.i] = gun(id); me.load = 0; fire("gun", id); };
  const spend = (n) => { if (me.money < n) { fire("poor", n); return false; } me.money -= n; fire("spend", n); return true; };
  function options() {   // qué tiene cerca: { txt, cost, go }
    const hot = (x, y, w = 1) => hyp(clamp(me.x, x * T, (x + w) * T) - me.x, clamp(me.y, y * T, (y + 1) * T) - me.y), L = [];
    S.doors.forEach((d) => { if (d.open) return; const m = Math.min(...d.t.map(([x, y]) => hot(x, y))); if (m > 40) return; const to = ROOMS[S.open.has(d.a) && !S.open.has(d.b) ? d.b : S.open.has(d.b) && !S.open.has(d.a) ? d.a : d.b].name; L.push({ m, key: `d${d.a}${d.b}`, txt: d.power && !S.power ? M.txt.noPower : S.open.has(d.a) && S.open.has(d.b) ? "Abrir atajo" : `Abrir ${to}`, cost: d.power && !S.power ? 0 : d.cost, no: d.power && !S.power, go() { if (!spend(d.cost)) return; d.open = true; S.open.add(d.a).add(d.b); for (const [x, y] of d.t) G[y * COLS + x] = 0; doorN++; me.score += 20; fire("door", d); } }); });
    for (const s of SPOTS) {
      if (!S.open.has(s.room)) continue; const m = hot(s.x, s.y, s.w); if (m > 42) continue;
      if (s.k === "gun") { const g = me.guns.find((g) => g.id === s.id), q = GUNS[s.id], c = g ? (g.up ? sube(2500, S.round) : Math.round(q.cost / 2)) : q.cost, f = g && full(g); L.push({ m, key: s.id, txt: g ? (g.s >= f.s ? "Munición completa" : "Comprar munición") : `Comprar ${q.n}`, cost: g && g.s >= f.s ? 0 : c, no: g && g.s >= f.s, go() { if (spend(c)) give(s.id); } }); }
      if (s.k === "perk") { const p = PERKS[s.id], has = me.perks.has(s.id); if (!has && me.perks.size >= MAXP + me.plaza) L.push({ m, key: "maxp", txt: `Ya llevas ${MAXP + me.plaza} ventajas`, sub: `Aquí se vende ${p.n}`, cost: 0, no: true, go() {} }); else L.push({ m, key: s.id, txt: has ? `Ya llevas ${p.n}` : S.power || s.id === "caldo" ? p.n : M.txt.noPower, sub: has ? "" : S.power || s.id === "caldo" ? p.x : "", cost: has || !(S.power || s.id === "caldo") ? 0 : p.cost, no: has || !(S.power || s.id === "caldo"), go() { if (!spend(p.cost)) return; me.perks.add(s.id); if (s.id === "vida") me.max = me.hp = 220; fire("perk", s.id, s); } }); }
      if (s.k === "trap" && S.doors[s.d].open) { const v = S.traps[s.i]; L.push({ m, key: `tr${s.i}`, txt: !S.power ? M.txt.noPower : v.t > 0 ? "Trampa en marcha" : v.cd > 0 ? `Enfriando, ${Math.ceil(v.cd)} s` : M.txt.trap, sub: "", cost: S.power && v.t <= 0 && v.cd <= 0 ? sube(TRAP, S.round) : 0, no: !S.power || v.t > 0 || v.cd > 0, go() { if (!spend(sube(TRAP, S.round))) return; v.t = 22; v.cd = 0; v.by = me; fire("trap", s); } }); }
      if (s.k === "suit" && S.power && S.egg.step === 0 && !S.egg.order.slice(0, S.egg.hit).includes(s.i)) L.push({ m, key: `s${s.i}`, txt: "Tocar el símbolo", cost: 0, go() { const e = S.egg; if (e.order[e.hit] === s.i) { e.hit++; fire("suit", s, e.hit); if (e.hit === 4) { e.step = 1; glory(100); fire("clue"); } } else { e.hit = 0; fire("reset"); } } });
      if (s.k === "safe" && S.egg.step === 2) L.push({ m, key: "safe", txt: "Marcar la combinación", cost: 0, go() { fire("keypad"); } });
      if (s.k === "bench") { const n = S.parts.filter((p) => p.got).length; const T1 = S.ps.some((p) => p.tur); L.push(S.built ? { m, key: "tur", txt: T1 || S.tur ? `Ya hay ${M.txt.turret} en uso` : S.taken === S.round ? "Otra en la próxima ronda" : `Coger ${M.txt.turret}`, cost: 0, no: !!(T1 || S.tur || S.taken === S.round), go() { me.tur = 1; S.taken = S.round; fire("turret", 0); } } : { m, key: "bench", txt: n < 3 ? `Piezas de ${M.txt.turret}: ${n} de 3` : `Montar ${M.txt.turret}`, sub: n < 3 ? "Están por las salas" : "", cost: 0, no: n < 3, go() { S.built = true; me.tur = 1; S.taken = S.round; glory(100); fire("turret", 1); } }); }
      if (s.k === "tienda") L.push({ m, key: "tienda", txt: "Puesto de contrabando", sub: "Chaleco, granadas y armas de mano", cost: 0, go() { fire("tienda"); } });
      if (s.k === "power" && !S.power) L.push({ m, key: "luz", txt: M.txt.power, cost: 0, go() { S.power = true; me.score += 50; fire("power"); } });
      if (s.k === "box" && S.box.at === s) { const b = S.box; if (b.st === "idle") { const c = S.eff.rebaja > 0 ? 10 : sube(BOX, S.round); L.push({ m, key: "box", txt: M.txt.box, cost: c, go() { if (!spend(c)) return; b.st = "roll"; b.by = me; b.t = 2.6; b.uses++; b.paid = c; const joker = S.eff.rebaja > 0 ? false : b.uses > 3 && R() < 0.28, own = me.guns.map((g) => g.id), pool = Object.entries(GUNS).filter(([id, q]) => id !== "pistola" && !q.solo && !own.includes(id) && (!q.map || q.map === M.id)).flatMap(([id, q]) => Array(q.box || (q.cost > 900 ? 2 : 1)).fill(id)); b.gun = joker ? null : pool[(R() * pool.length) | 0]; fire("roll", b); } }); } else if (b.st === "ready" && b.by === me) L.push({ m, key: "take", txt: `Coger ${GUNS[b.gun].n}`, cost: 0, go() { give(b.gun); b.st = "idle"; } }); }
      if (s.k === "up") { const g = G1(), f = S.forge; if (f) { if (f.by !== me) L.push({ m, key: "busy", txt: "Otro compañero la está usando", cost: 0, no: true, go() {} }); else if (f.t <= 0) L.push({ m, key: "gotup", txt: `Coger ${GUNS[f.id].up}`, sub: f.el ? `Efecto: ${ELS[f.el].n}` : "", cost: 0, go() { const n = gun(f.id, true, f.el); if (me.guns.length < cap()) { me.guns.push(n); me.i = me.guns.length - 1; } else me.guns[me.i] = n; me.load = 0; S.forge = null; fire("gun", f.id, true, f.el); } }); } else L.push({ m, key: "up", txt: g.el ? ((g.lv || 0) >= NIVEL ? "Nivel máximo" : `Subir a nivel ${(g.lv || 0) + 1}`) : g.up ? "Añadir un efecto" : `Mejorar ${GUNS[g.id].n}`, sub: g.el ? ((g.lv || 0) >= NIVEL ? "" : "Un 35 % más de daño") : g.up ? "Fuego, hielo, rayo o sangre" : "", no: !!g.el && (g.lv || 0) >= NIVEL, cost: g.el ? ((g.lv || 0) >= NIVEL ? 0 : precioNivel(g.lv || 0)) : g.up ? UP2 : UP, go() { if (g.el) { if (!spend(precioNivel(g.lv || 0))) return; g.lv = (g.lv || 0) + 1; Object.assign(g, full(g)); return fire("nivel", g.id, g.lv); } if (!spend(g.up ? UP2 : UP)) return; const E = Object.keys(ELS).filter((k) => k !== g.el); S.forge = { id: g.id, t: 3, by: me, el: g.up ? E[(R() * E.length) | 0] : undefined }; me.guns.splice(me.i, 1); me.i = 0; if (!me.guns.length) me.guns.push(gun("pistola")); fire("forge", g.id); } }); }
    }
    if (S.lucky) { const u = S.lucky, m = hyp((u.x + 0.5) * T - me.x, (u.y + 0.5) * T - me.y); if (!u.done && S.open.has(1) && m < 44) L.push({ m: m - 20, key: "777", txt: "Meter una moneda", cost: 10, go() { if (!spend(10)) return; u.done = true; pay(777, me.x, me.y, true); fire("lucky", u); } }); }
    if (S.round > 2 && me.money >= CHAPA) for (const w of S.wins) if (w.b >= BOARDS && !(w.m > 0) && S.open.has(w.room)) { const m = hyp((w.x + 0.5 - w.dx) * T - me.x, (w.y + 0.5 - w.dy) * T - me.y); if (m < 34) L.push({ m: m + 12, key: `ch${w.x}${w.y}`, txt: "Reforzar con chapa", sub: "Tardarán mucho más en entrar", cost: CHAPA, go() { if (!spend(CHAPA)) return; w.m = 12; fire("chapa", w); } }); }
    if (S.can && S.can.st !== "huye") { const c = S.can, m = hyp(c.x - me.x, c.y - me.y); if (m < 48 && (c.st === "hambre" || (me.food && c.lv < 3))) L.push(me.food ? { m: m - 30, key: "come", txt: `Dar de comer a ${PERRO[M.id]}`, sub: c.lv ? "Se hará más fuerte" : "", cost: 0, go() { me.food = 0; c.lv++; c.own = me.n; c.st = "sigue"; c.hp = 100 + c.lv * 50; S.foodR = S.round + 2; glory(50); fire("amigo", c, c.lv); } } : { m: m - 10, key: "hambre", txt: "Está muerto de hambre", sub: "Búscale algo de comer", cost: 0, no: true, go() {} }); }
    for (const o of S.tonics) { const m = hyp(o.x - me.x, o.y - me.y); if (m < 48) L.push({ m: m - 30, key: `to${o.n}`, txt: `Revivir a ${S.ps[o.n].name}`, sub: "Vuelve ya, con sus armas", cost: TONIC, go() { if (!spend(TONIC)) return; rise(S.ps[o.n], o); me.score += 50; fire("drunk", { n: o.n, x: o.x, y: o.y }); } }); }
    M.trenes?.forEach((q, i) => { const o = S.tren[i], dst = M.trenes[1 - i]; if (o.st !== "para" || o.t < 0.6 || S.roomAt(me.x, me.y) !== q.room || Math.abs(me.y - (q.y + q.h / 2) * T) > 150 || me.x < o.x || me.x > o.x + TL) return; const si = S.open.has(dst.room); L.push({ m: 20, key: `tren${i}`, txt: si ? `Subir al tren hasta ${dst.n}` : `${dst.n} está cerrada`, sub: si ? "Sale enseguida" : "Abre antes esa estación", cost: 0, no: !si, go() { me.x = (46 + R() * 4) * T; me.y = dst.sube * T + 8; me.jump++; me.nx = null; me.safe = 2; fire("viaja", i); } }); });
    if (S.tel && !S.job) { const m = hyp(S.tel.x - me.x, S.tel.y - me.y); if (m < 46) L.push({ m: m - 30, key: "tel", txt: "Contestar", sub: "Alguien pide un favor", cost: 0, go() { empieza(S.tel); } }); }
    hook.options?.(L, me, hot); if (isCasino && S.egg.step === 7 && S.open.has(3) && Math.abs(me.x - WELL[0]) < 100 && Math.abs(me.y - WELL[1]) < 84) L.push({ m: 0, key: "bet", txt: "Entregar la Ficha Maestra", sub: "No hay vuelta atrás", cost: 0, go() { S.egg.step = 8; S.egg.fase = 0; fire("bet"); const hp = Math.round(hpOf(S.round) * H * 90 * (0.4 + many() * 0.6)); S.foes.push({ id: ++ids, kind: "jefe", banca: true, x: 25 * T, y: 19.5 * T, hp, max: hp, sp: 58, r: 32, st: "rise", t: 0, cd: 0, hit: 0, face: 0, wob: 0, dir: 1, act: 4, vx: 0, vy: 0, help: 6 }); } });
    return L.sort((a, b) => a.m - b.m)[0] || null;
  }
  const act = () => { if (me.out) return; const o = options(); if (!o || S.over) return; if (o.no) return fire("deny"); o.go(); me.near = options(); };

  function take(d) { fire("take", d.k, d.x, d.y); const [, , s] = DROPS[d.k]; if (s) S.eff[d.k] = s; if (d.k === "tablas") { for (const w of S.wins) if (S.open.has(w.room)) { w.b = Math.max(w.b, BOARDS); fire("board", w, true); } for (const p of S.ps) if (!p.off) as(p, () => pay(200, me.x, me.y - 30, true)); } if (d.k === "barra") for (const p of S.ps) { for (const g of p.guns) Object.assign(g, full(g)); p.nades = 4; p.load = 0; } if (d.k === "jackpot") { me.combo = -99; for (const z of [...S.foes]) if (z.kind === "jefe") hurtFoe(z, z.max * (z.banca ? 0.1 : 0.35), { area: true, quiet: true }); else { z.dead = true; me.kills++; me.score += FOE[z.kind].pts; fire("kill", z, false, { nuke: true }); } me.combo = 0; for (const p of S.ps) as(p, () => pay(400, me.x, me.y - 30, true)); } }

  const lleva = (k) => (k === "plaza" ? me.plaza >= 3 : k === "efecto" ? !G1().el : k === "chaleco" ? me.arm > 70 : k === "machete" ? me.mel > 0 : k === "hacha" ? me.mel === 2 : me.esp?.k === k); S.lleva = (k) => as(S.me, () => lleva(k));
  S.precio = (k) => (k === "entreno" ? 6000 + me.ent * 3000 : ["plaza", "efecto", "machete", "hacha"].includes(k) ? TIENDA[k][2] : sube(TIENDA[k][2], S.round));
  const compra = (k) => { const q = TIENDA[k]; if (!q || me.out || lleva(k)) return fire("deny"); if (!spend(S.precio(k))) return; if (k === "chaleco") me.arm = 100; else if (k === "machete") me.mel = 1; else if (k === "hacha") me.mel = 2; else if (k === "plaza") me.plaza++; else if (k === "entreno") me.ent++; else if (k === "efecto") { const g = G1(), E = Object.keys(ELS).filter((q) => q !== g.el); g.el = E[(R() * E.length) | 0]; } else me.esp = { k, n: k === "senuelo" ? 2 : 3 }; fire("comprado", k); };

  // ── El perro ── aparece hambriento, y quien le da de comer se lo lleva
  const hueco = (not) => { const l = [...S.open].filter((r) => r !== not); for (let i = 0; i < 200; i++) { const room = l[(R() * l.length) | 0], q = ROOMS[room]; if (!q) break; const x = q.x + 1 + ((R() * (q.w - 2)) | 0), y = q.y + 1 + ((R() * (q.h - 2)) | 0); if (at(x, y) || at(x + 1, y) || at(x - 1, y) || at(x, y + 1)) continue; const o = { room, x: (x + 0.5) * T, y: (y + 0.5) * T }; if (i < 120 && live().some((p) => hyp(p.x - o.x, p.y - o.y) < 260)) continue; return o; } return null; };
  function perro(dt) {
    let c = S.can; if (!c) { if (S.round >= 2 && S.open.size > 2 && S.wait > 0) { const o = hueco(-1); if (o) { S.can = { ...o, st: "hambre", lv: 0, hp: 100, own: 0, a: 1, wob: 0, bite: 0, cd: 0, t: 0 }; S.foodR = 0; fire("llora", S.can); } } return; }
    if (c.lv < 3 && !S.food.length && S.round >= S.foodR && !S.ps.some((p) => p.food)) { const o = hueco(c.lv ? -1 : c.room); if (o) S.food.push(o); }
    for (const f of S.food) { const p = live().find((p) => hyp(p.x - f.x, p.y - f.y) < 24 && !p.food); if (p) { f.got = true; p.food = 1; as(p, () => fire("carne", f)); } } S.food = S.food.filter((f) => !f.got);
    c.bite = Math.max(0, c.bite - dt); c.cd -= dt; if (c.st === "hambre") return; let p = S.ps[c.own]; if (!p || p.off || p.out === 2) { p = live()[0]; if (!p) return; c.own = p.n; }
    if (c.st === "huye") { if ((c.t -= dt) <= 0) { c.st = "sigue"; c.hp = 100 + c.lv * 50; c.x = p.x; c.y = p.y + 8; fire("vuelve", c); } return; }
    let z = null, bd = 210 + c.lv * 20; for (const o of S.foes) { if (o.dead || o.st !== "in" || o.mode === "gone") continue; const d = hyp(o.x - p.x, o.y - p.y); if (d < bd && sees(c.x, c.y, o.x, o.y, 1)) { bd = d; z = o; } }
    const near = S.foes.filter((o) => o.st === "in" && !o.dead && hyp(o.x - c.x, o.y - c.y) < o.r + 16); c.hp = Math.min(100 + c.lv * 50, c.hp + (near.length > 1 ? -(near.length - 1) * 16 : 10) * dt); if (c.hp <= 0) { c.st = "huye"; c.t = 22; return fire("gime", c); }
    const tx = z ? z.x : p.x - Math.cos(p.a) * 34, ty = z ? z.y : p.y - Math.sin(p.a) * 26, d = hyp(tx - c.x, ty - c.y) || 1, stop = z ? z.r + 12 : 22; let mx = 0, my = 0;
    if (z && d < stop + 8 && c.cd <= 0) { c.cd = 0.62; c.bite = 0.22; as(p, () => { fire("muerde", z); hurtFoe(z, 24 + hpOf(S.round) * (0.2 + 0.12 * c.lv), { area: true, quiet: true, push: [((z.x - c.x) / d) * 90, ((z.y - c.y) / d) * 90] }); }); }
    if (d > stop) { if (sees(c.x, c.y, tx, ty, 1)) { mx = (tx - c.x) / d; my = (ty - c.y) / d; } else as(p, () => { flow(); const cx = (c.x / T) | 0, cy = (c.y / T) | 0; let b = dist(cx, cy), bx = cx, by = cy; if (b < 0) b = 1e4; for (const [x, y] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const v = at(cx + x, cy + y) ? -1 : dist(cx + x, cy + y); if (v >= 0 && v < b) { b = v; bx = cx + x; by = cy + y; } } const ex = (bx + 0.5) * T - c.x, ey = (by + 0.5) * T - c.y, l = hyp(ex, ey) || 1; mx = ex / l; my = ey / l; }); }
    if (hyp(p.x - c.x, p.y - c.y) > 900) { c.x = p.x; c.y = p.y; } const v = (z ? 172 : Math.min(172, 40 + d * 1.6)) * dt; slide(c, mx * v, my * v, 9); if (Math.abs(mx) > 0.1) c.a = mx < 0 ? -1 : 1; else if (z) c.a = z.x < c.x ? -1 : 1; c.mv = !!(mx || my); c.wob += hyp(mx, my) * v * 0.13;
  }
  const place = () => { if (!me.tur || S.over || me.out) return; me.tur = 0; S.tur = { by: me, x: me.x, y: me.y, t: 45, a: me.a, cd: 0 }; fire("placed"); };

  // Lo que hace un jugador: moverse, apuntar, disparar y pegar. inp: { mx, my (-1..1), aim (ángulo o null), fire, auto }
  function walk(dt, inp) {
    if (me.held) { const z = S.foes.find((z) => z.id === me.held.id); if (z) { me.x += (z.x + 14 - me.x) * Math.min(1, dt * 10); me.y += (z.y + 6 - me.y) * Math.min(1, dt * 10); } me.mv = false; return; }
    const l = hyp(inp.mx, inp.my), v = (me.out ? 24 : me.perks.has("correr") ? 138 : 114) * Math.min(1, l) * (me.cold > 85 && !me.out ? 0.8 : 1) * (me.ember ? 0.88 : 1) * (me.oro ? 0.62 : 1), on = l > 0.12; let vx = on ? (inp.mx / l) * v : 0, vy = on ? (inp.my / l) * v : 0;
    if (S.twist?.k === "hielo" || me.ice > 0) { const k = Math.min(1, dt * 2.6); me.sx += (vx * 1.12 - me.sx) * k; me.sy += (vy * 1.12 - me.sy) * k; vx = me.sx; vy = me.sy; } else { me.sx = vx; me.sy = vy; } me.ice -= dt;
    if (S.song && !me.out) { const dx = S.song.x - me.x, dy = S.song.y - me.y, d = hyp(dx, dy) || 1; if (d < 340 && d > 40) { vx += (dx / d) * 74; vy += (dy / d) * 74; } }
    if (S.power && !me.out) vx += cinta(me); if (vx || vy) slide(me, vx * dt, vy * dt, 11); if (on) me.walk += v * dt * 0.12; me.mv = on;
  }
  function aim(dt, inp) {
    const l = hyp(inp.mx, inp.my), q = GUNS[G1().id]; let a = inp.aim, go = inp.fire;
    if (a == null) { const z = target(Math.min(q.g, 400)); if (z) { a = Math.atan2(z.y - 6 - me.y, z.x - me.x); go = inp.auto; } else { a = l > 0.12 ? Math.atan2(inp.my, inp.mx) : me.a; go = false; } }
    else if (!inp.exact) { let b = null, bd = 0.3; for (const z of S.foes) { const d = hyp(z.x - me.x, z.y - me.y); if (d > q.g) continue; let e = Math.atan2(z.y - 6 - me.y, z.x - me.x) - a; e = Math.atan2(Math.sin(e), Math.cos(e)); if (Math.abs(e) < bd && sees(me.x, me.y, z.x, z.y)) { bd = Math.abs(e); b = a + e; } } if (b != null) a = b; }
    let e = a - me.a; e = Math.atan2(Math.sin(e), Math.cos(e)); me.a += e * Math.min(1, dt * 22); return [a, go];
  }
  function player(dt) {
    const inp = me.inp; me.comboT -= dt; if (me.comboT <= 0) me.combo = 0; me.cd -= dt; me.safe -= dt; me.hurt += dt; me.nadeCd -= dt; me.zap -= dt; me.fist -= dt; if (me.out === 2) { me.near = null; me.mv = false; return; } if (!me.out && me.hurt > (hard ? 5 : 3.6) && me.hp < me.max) me.hp = Math.min(me.max, me.hp + 42 * dt);
    if (me.load > 0 && (me.load -= dt) <= 0) { const g = G1(), n = Math.min(full(g).m - g.m, g.s); g.m += n; g.s -= n; me.load = 0; fire("loaded"); }
    if (me.nx != null) { const k = Math.min(1, dt * 16), dx = me.nx - me.x, dy = me.ny - me.y, d = hyp(dx, dy); me.x += dx * k; me.y += dy * k; me.mv = d > 0.8; me.walk += d * k * 0.12; } else walk(dt, inp);   // los de otros móviles llegan con su posición
    if (M.fires && M.out.length && !me.out) {   // el frío: fuera te vas helando; dentro o junto al fuego, entras en calor
      const fire1 = M.fires.some(([x, y]) => hyp(x - me.x, y - me.y) < 108), cold = M.out.includes(roomAt(me.x, me.y)) && !fire1; me.cold = clamp(me.cold + dt * (cold ? 3 * (S.twist?.k === "ventisca" ? 2 : 1) * (hard ? 1.25 : 1) : fire1 ? -32 : -13), 0, 100); if (me.cold >= 100 && (me.nip = (me.nip || 0) - dt) <= 0) { me.nip = 1.3; wound(9, { cold: 1 }); }
    }
    flow(); const [a, go] = aim(dt, inp); if (go) shoot(a); if (me.out) { me.near = null; return; }
    if (me.fist <= 0) { const g = G1(), dry = !g.m && !g.s, big = me.mel === 2, z = S.foes.find((z) => z.st === "in" && z.mode !== "gone" && hyp(z.x - me.x, z.y - me.y) < z.r + (me.mel ? 32 : 24)); if (z && (dry || me.load > 0 || me.mel)) { me.fist = big ? 0.95 : 0.6; const d = hyp(z.x - me.x, z.y - me.y) || 1; fire("fist", z, me.mel); let c = big ? 3 : 1; for (const o of me.mel ? [z, ...S.foes.filter((o) => o !== z && o.st === "in" && hyp(o.x - me.x, o.y - me.y) < o.r + 34)] : [z]) { if (!c--) break; const e = hyp(o.x - me.x, o.y - me.y) || 1; hurtFoe(o, me.mel ? (big ? 150 + hpOf(S.round) * 1.1 : 90 + hpOf(S.round) * 0.65) : 70 + S.round * 12, { push: [((o.x - me.x) / e) * 260, ((o.y - me.y) / e) * 260] }); } } }
    me.near = options();
  }
  const solid = (s, hx, hy) => { const cx = (s.x / T) | 0, cy = (s.y / T) | 0; return at(cx, cy) === 2 && !S.wins.some((w) => w.x === cx && w.y === cy) && cx > 0 && cy > 2 && cx < COLS - 1 && cy < ROWS - 2; };

  // ── Encargos ──
  function empieza(tel) {
    const K = Object.keys(ENCARGOS).filter((k) => k !== S.last), k = K[(R() * K.length) | 0], n = many(); S.last = k; S.tel = null; const j = (S.job = { k, n: 0, x: tel.x, y: tel.y, t: 60, goal: 1, sp: 0 });
    if (k === "zona") { j.goal = 30; j.t = 75; } if (k === "racha") { j.goal = Math.round((14 + Math.min(16, S.round)) * (0.6 + n * 0.4)); j.t = 60; } if (k === "cabezas") { j.goal = Math.round(12 * (0.6 + n * 0.4)); j.t = 60; }
    if (k === "paquetes") { j.goal = 3 + n; j.t = 55 + n * 5; j.c = []; for (let i = 0; i < j.goal; i++) { const o = hueco(i ? j.c[i - 1].room : -1); if (o) j.c.push({ x: o.x, y: o.y, room: o.room }); } j.goal = j.c.length || 1; }
    if (k === "presa") { j.t = 80; const o = hueco(-1) || tel, hp = Math.round(hpOf(S.round) * H * (9 + n * 5)); S.foes.push({ id: ++ids, kind: M.heavy, presa: 1, x: o.x, y: o.y, hp, max: hp, sp: 74, r: 17, st: "rise", t: 0, cd: 0, hit: 0, face: (R() * 1e6) | 0, wob: 0, dir: 1, act: 4, vx: 0, vy: 0 }); }
    fire("encargo", k, j.goal);
  }
  const cierra = (ok) => { const j = S.job; S.job = null; S.telR = S.round + 2; if (!ok) { for (const z of S.foes) if (z.presa) z.presa = 0; return fire("encargoMal", j.k); } if (S.fama < 10) S.fama++; for (const p of S.ps) if (!p.off) as(p, () => { me.score += 250; pay(1000 + S.round * 60, me.x, me.y - 30, true); }); const f = live()[0]; if (f) drop(f.x + 36, f.y, ["barra", "doble", "rojo", "barra"][(R() * 4) | 0]); fire("encargoBien", j.k, S.fama); };
  function encargo(z, crit, o) { const j = S.job; if (!j) return; if (j.k === "presa" && z.presa) return cierra(true); if ((j.k === "racha" && !o?.nuke) || (j.k === "cabezas" && crit)) { j.n++; if (j.n >= j.goal) cierra(true); } }
  function trabajo(dt) {
    if (!S.job && !S.tel && S.round >= S.telR && S.open.size > 2 && S.wait > 0) { const o = hueco(-1); if (o) { S.tel = { x: o.x, y: o.y, room: o.room, r: S.round + 1 }; fire("suena", S.tel); } } if (S.tel && S.round > S.tel.r) { S.tel = null; S.telR = S.round + 1; }
    const j = S.job; if (!j) return; j.t -= dt; if (j.k === "zona") { const on = live().some((p) => hyp(p.x - j.x, p.y - j.y) < 96); if (on) { j.n += dt; if ((j.sp -= dt) <= 0) { j.sp = 1.5; if (S.foes.length < 26) spawn(R() < 0.3 ? M.fast : "normal"); } } if (j.n >= j.goal) return cierra(true); }
    if (j.k === "paquetes") { for (const c of j.c) if (!c.got && live().some((p) => hyp(p.x - c.x, p.y - c.y) < 28)) { c.got = 1; j.n++; fire("paquete", c, j.n, j.goal); } if (j.n >= j.goal) return cierra(true); } if (j.t <= 0) cierra(false);
  }
  // ── El Metro ── el tapiz rodante y los trenes: avisan, pasan arrollando o paran para que subas
  const cinta = (o) => { for (const c of M.cintas || []) if (o.x > c.x * T && o.x < (c.x + c.w) * T && o.y > c.y * T && o.y < (c.y + c.h) * T) return c.v; return 0; };
  const TL = 960, llama = (i) => { const q = S.tren[i]; if (q?.st === "lejos") { q.st = "aviso"; q.t = 2.6; q.no = true; fire("aviso", i); } };
  const orilla = (o, a, b) => { const y = o.y - a < b - o.y ? a - 13 : b + 13; const p = { x: o.x, y }; if (at((p.x / T) | 0, (p.y / T) | 0)) p.y = y < a ? b + 13 : a - 13; o.y = p.y; };
  function trenes(dt) {
    M.trenes?.forEach((L, i) => {
      const q = S.tren[i], abre = L.rooms.some((r) => S.open.has(r)) && S.round > (L.luz ? 0 : 1) && (!L.luz || S.power), a = L.y * T, b = (L.y + L.h) * T; q.t -= dt;
      if (q.st === "lejos") { if (!abre) { q.t = Math.max(q.t, 6); return; } if (q.t <= 0) { q.st = "aviso"; q.t = 3.4; q.n = (q.n || 0) + 1; q.no = false; fire("aviso", i); } return; }
      if (q.st === "aviso") { if (q.t <= 0) { q.st = "pasa"; q.x = L.x0 * T - TL - 60; q.v = 1080; q.para = !q.no && S.power && (q.n % 2 === 0 || (i && S.egg.step === 3)) && S.open.has(L.room); fire("entra", i); } return; }
      if (q.st === "para") { q.v = 0; if (q.t <= 0) { q.st = "pasa"; q.para = false; q.v = 60; fire("sale", i); } }
      if (q.st === "pasa") { const X = 48 * T - TL / 2; if (q.para) { q.v = Math.min(1080, Math.max(46, (X - q.x) * 2)); if (q.x >= X - 2) { q.x = X; q.v = 0; q.st = "para"; q.t = 9; fire("abre", i); } } else q.v = Math.min(1080, q.v + 520 * dt); q.x += q.v * dt; if (q.x > L.x1 * T + 60) { q.st = "lejos"; q.x = -9e3; q.v = 0; q.t = S.twist?.k === "expreso" ? 7 + R() * 4 : 30 + R() * 14; return; } }
      const lim = Math.min(q.x + TL, L.x1 * T), pilla = (o) => o.x > q.x && o.x < lim && o.y > a - 2 && o.y < b + 2, fuerte = q.v > 90;
      for (const z of S.foes) { if (z.dead || z.st === "rise" || !pilla(z)) continue; if (!fuerte) { orilla(z, a, b); continue; } if (z.kind === "jefe") { if (S.t - (z.trn || -9) < 2) continue; z.trn = S.t; orilla(z, a, b); as(z.who || live()[0] || S.me, () => { hurtFoe(z, z.max * (z.banca ? 0.12 : 0.3), { area: true, quiet: true }); fire("golpazo", z); }); continue; } as(z.who || live()[0] || S.me, () => { hook.tren?.(z); hurtFoe(z, 1e6, { area: true, quiet: true, tren: true }); }); }
      for (const p of live()) if (pilla(p)) { const s = p.safe; orilla(p, a, b); p.jump++; p.nx = null; if (fuerte) as(p, () => { me.safe = 0; wound(62, { tren: 1 }); fire("golpazo", me); me.safe = Math.max(me.safe, s, 1); }); }
      if (S.can && S.can.st === "sigue" && pilla(S.can)) orilla(S.can, a, b);
    });
  }
  // ── Un paso ──
  S.step = (dt, inp) => {
    S.t += dt; S.me.inp = inp; for (const k in S.eff) S.eff[k] = Math.max(0, S.eff[k] - dt); if (S.over) { S.foes.forEach((z) => (z.hit -= dt)); return; }
    if (net) { S.ps.forEach((p) => p.off || fallen(p, dt)); if (!live().length) { S.over = true; return fire("dead"); } } const mob = 1 + 0.55 * (many() - 1), total = () => Math.min(150, Math.round(countOf(S.round) * mob * (hard ? 1.15 : 1)));
    // Rondas
    if (S.wait > 0) { S.wait -= dt; if (S.wait <= 0) { S.round++; S.special = S.round > 5 && S.round % 6 === 0 && S.round % 5 !== 0; S.left = S.special ? Math.min(34, Math.round((8 + S.round) * mob)) : total(); S.all = S.left; S.big = S.round % 5 ? 0 : S.round > 25 || hard ? 2 : 1; if (S.big) S.boss = S.round > 25 ? TURN[(R() * TURN.length) | 0] : TURN[(S.round / 5 - 1) % TURN.length]; S.dropN = 0; S.next = 0.6;
      // A partir de la 15, las rondas normales traen sorpresa
      { const was = S.twist?.k, L = TWISTS.filter((k) => k !== was && (!["gas", "avalancha"].includes(k) || S.open.size > 2)); S.twist = S.round >= 15 && !S.special && !S.big && R() < 0.8 ? { k: L[(R() * L.length) | 0], t: 9 } : null; if (["gas", "avalancha"].includes(S.twist?.k)) { const l = [...S.open]; S.twist.room = l[(R() * l.length) | 0]; } }
      for (const p of S.ps) { p.fixed = 0; if (S.round > 1) p.nades = Math.min(4, p.nades + 2); if (p.out === 2 && !p.off) { rise(p); as(p, () => fire("back")); } } fire("round", S.round, S.special, S.big ? S.boss : null, S.twist?.k, S.twist?.room); } }
    else if (!S.left && !S.big && !S.foes.length) { for (const p of S.ps) if (!p.off && p.out !== 2) p.score += 50 * S.round; S.wait = 5; if (S.special) { const p = live()[0]; drop(p.x + 30, p.y, "barra"); } S.twist = null; fire("clear", S.round); }
    else if ((S.left || S.big) && S.foes.length < Math.min(26 + (many() - 1) * 2, (8 + S.round * 1.6) * (0.65 + many() * 0.35)) && (S.next -= dt) <= 0) { S.next = (Math.max(0.28, 1.7 * 0.92 ** S.round) * (0.7 + R() * 0.6) * (S.twist?.k === "estampida" ? 0.6 : 1)) / mob; if (S.big && S.left < S.all * 0.7) { S.big--; spawn("jefe"); if (S.big) S.boss = TURN[(TURN.indexOf(S.boss) + 1 + ((R() * 4) | 0)) % TURN.length]; } else if (S.left) { S.left--; const q = R(); spawn(S.special || (S.round > 12 && R() < 0.07) ? M.dog : (S.twist?.k === "estampida" && R() < 0.5) || (M.id !== "casino" && S.round > 3 && R() < 0.1) ? M.fast : S.round > 5 && q < 0.1 ? M.heavy : S.round > 7 && q < 0.2 ? M.shooter : "normal"); } }
    for (const p of S.ps) if (!p.off) as(p, () => player(dt));
    if (S.twist?.room != null && (S.twist.t -= dt) <= 0) { const r = ROOMS[S.twist.room]; for (const p of live()) if (p.x > r.x * T && p.x < (r.x + r.w) * T && p.y > r.y * T && p.y < (r.y + r.h) * T) as(p, () => wound(12, p)); }
    // Tapar ventanas: basta con acercarse
    for (const w of S.wins) { w.shake = Math.max(0, (w.shake || 0) - dt); const p = w.b < BOARDS && S.open.has(w.room) && live().find((p) => hyp((w.x + 0.5 - w.dx) * T - p.x, (w.y + 0.5 - w.dy) * T - p.y) < 30); if (p && !S.foes.some((z) => z.w === w && z.st === "climb")) { w.cd -= dt; if (w.cd <= 0) as(p, () => { w.cd = 0.5; w.b++; if (me.fixed < 12) { me.fixed++; pay(10, (w.x + 0.5) * T, (w.y + 0.5) * T); } fire("board", w, true); }); } else w.cd = 0.45; }
    const b = S.box; if (b.st === "roll" && (b.t -= dt) <= 0) as(b.by, () => { if (b.gun) { b.st = "ready"; b.t = 9; fire("prize", b.gun); } else { b.st = "joker"; b.t = 1.8; me.money += b.paid || BOX; fire("joker", b.paid || BOX); } }); else if (b.st === "ready" && (b.t -= dt) <= 0) b.st = "idle"; else if (b.st === "joker" && (b.t -= dt) <= 0) { const o = boxes.filter((x) => x !== b.at); b.at = o[(R() * o.length) | 0]; b.st = "idle"; b.uses = 0; fire("moved", b.at); }
    if (S.forge) { if (S.forge.t > 0 && (S.forge.t -= dt) <= 0) fire("forged", S.forge.id); if (net && (S.forge.by.off || S.forge.by.out === 2)) S.forge = null; }
    for (const z of S.foes) foe(z, dt);
    perro(dt); trabajo(dt); if (S.lure && (S.lure.t -= dt) <= 0) { const l = S.lure; S.lure = null; as(l.by || S.me, () => blast(l.x, l.y, 120, 300 + hpOf(S.round) * 0.9)); }
    for (const p of S.parts) { const o = !p.got && S.open.has(p.room) && live().find((o) => hyp(p.x - o.x, p.y - o.y) < 24); if (o) as(o, () => { p.got = true; fire("part", p, S.parts.filter((o) => o.got).length); }); }
    for (const p of S.shoes) { const o = !p.got && S.open.has(p.room) && live().find((o) => hyp(p.x - o.x, p.y - o.y) < 23); if (o) as(o, () => { p.got = true; const n = S.shoes.filter((o) => o.got).length; fire("shoe", p, n); if (n === 3) glory(100); }); }
    S.traps.forEach((v, i) => { if (v.t > 0) { v.t -= dt; if (v.t <= 0) v.cd = 25; const d = DOORS[SPOTS.find((s) => s.k === "trap" && s.i === i).d], inn = (o) => d.t.some(([x, y]) => o.x > x * T - 8 && o.x < (x + 1) * T + 8 && o.y > y * T - 8 && o.y < (y + 1) * T + 8); as(v.by || S.me, () => { for (const z of S.foes) if (!z.dead && z.st === "in" && inn(z)) hurtFoe(z, z.kind === "jefe" ? z.max * dt * 0.12 : 1e6, { area: true, quiet: true, volt: true }); }); for (const p of live()) if (inn(p)) as(p, () => wound(30, me)); } else if (v.cd > 0) v.cd -= dt; });
    if (S.tur) as(S.tur.by, () => { const u = S.tur; u.t -= dt; u.cd -= dt; let b = null, bd = 240; for (const z of S.foes) { if (z.dead || z.st === "rise") continue; const d = hyp(z.x - u.x, z.y - u.y); if (d < bd && sees(u.x, u.y, z.x, z.y)) { bd = d; b = z; } } if (b) { u.a = Math.atan2(b.y - 6 - u.y, b.x - u.x); if (u.cd <= 0) { u.cd = 0.13; S.shots.push({ x: u.x + Math.cos(u.a) * 18, y: u.y - 8 + Math.sin(u.a) * 18, vx: Math.cos(u.a) * 680, vy: Math.sin(u.a) * 680, l: 0.4, d: 30 + S.round * 7, t: 1, seen: null, by: me }); fire("tshot"); } } if (u.t <= 0) { S.tur = null; fire("turend", u.x, u.y); } });
    // Balas
    for (const s of S.shots) as(s.by, () => {
      const n = 2, hx = (s.vx * dt) / n, hy = (s.vy * dt) / n; s.l -= dt; if (s.l <= 0) { s.off = true; if (s.boom) blast(s.x, s.y, s.boom, s.d, { gun: s.id, el: s.el }); return; }
      for (let i = 0; i < n && !s.off; i++) { s.x += hx; s.y += hy; if (solid(s)) { s.off = true; s.boom ? blast(s.x - hx, s.y - hy, s.boom, s.d, { gun: s.id, el: s.el }) : fire("wall", s.x - hx, s.y - hy); break; }
        for (const z of S.foes) { if (z.dead || z.st === "rise" || z.st === "melt" || s.seen?.has(z)) continue; const ex = z.x - s.x, ey = z.y - 6 - s.y; if (ex * ex + ey * ey > (z.r + 5) ** 2) continue; if (s.boom) { s.off = true; blast(s.x, s.y, s.boom, s.d, { gun: s.id, el: s.el }); break; } hurtFoe(z, s.d, { gun: s.id, el: s.el, push: s.id === "arpon" ? [-s.vx * 0.42, -s.vy * 0.42] : [s.vx * 0.05, s.vy * 0.05], x: s.x, y: s.y }); (s.seen ||= new Set()).add(z); if (--s.t <= 0) { s.off = true; break; } } }
    });
    S.shots = S.shots.filter((s) => !s.off);
    for (const c of S.cards) { c.t -= dt; c.x += c.vx * dt; c.y += c.vy * dt; if (at((c.x / T) | 0, (c.y / T) | 0) === 2) c.t = 0; for (const p of live()) if (c.t > 0 && hyp(c.x - p.x, c.y - p.y) < 14) { c.t = 0; if (c.k === 2) p.cold = Math.min(100, p.cold + 20); as(p, () => wound(c.hit, c)); } } S.cards = S.cards.filter((c) => c.t > 0);
    for (const o of S.pools) { if (o.arm > 0) { o.arm -= dt; if (o.arm <= 0) { fire("splash", o); if (o.k) for (const p of live()) if (hyp(p.x - o.x, (p.y + 6 - o.y) * 1.3) < o.r + 6) { if (o.k === 1) p.cold = Math.min(100, p.cold + 28); as(p, () => wound(o.k === 2 ? 36 : 26, o)); } } continue; }
      if (o.k === 4) { o.t -= dt; if ((o.n -= dt) <= 0) { o.n = 0.5; as(o.by || S.me, () => { for (const z of S.foes) if (!z.dead && z.st !== "rise" && hyp(z.x - o.x, (z.y - o.y) * 1.3) < o.r + z.r) hurtFoe(z, hpOf(S.round) * 0.26 + 20, { area: true, quiet: true, el: "fuego" }); }); } continue; }
      if (o.k === 1 || o.k === 3) { o.t -= dt; for (const p of live()) if (hyp(p.x - o.x, (p.y + 6 - o.y) * 1.4) < o.r) { p.ice = 0.3; p.cold = Math.min(100, p.cold + 16 * dt); } continue; } o.t -= dt; for (const p of live()) if (hyp(p.x - o.x, (p.y + 6 - o.y) * 1.4) < o.r) as(p, () => wound(16, o)); } S.pools = S.pools.filter((o) => o.t > 0);
    // Las descargas crecen por el suelo: un mueble o una pared en medio te salva
    for (const o of S.waves) { o.r += 230 * dt; for (const p of live()) if (!o.hit.has(p) && Math.abs(hyp(p.x - o.x, p.y - o.y) - o.r) < 13) { o.hit.add(p); if (sees(o.x, o.y, p.x, p.y, 1)) { if (o.k) p.cold = Math.min(100, p.cold + 34); as(p, () => wound(o.k ? 26 : 38, o)); } } } S.waves = S.waves.filter((o) => o.r < 290);
    for (const n of S.bombs) { n.t -= dt; const o = { x: n.x, y: n.y }; slide(o, n.vx * dt, n.vy * dt, 5); n.x = o.x; n.y = o.y; if (n.t <= 0) as(n.by, () => { if (n.k === "fuego") { S.pools.push({ x: n.x, y: n.y, r: 74, arm: 0, t: 8, k: 4, by: me, n: 0 }); fire("molotov", n.x, n.y); } else if (n.k === "hielo") { fire("helada", n.x, n.y); for (const z of S.foes) if (!z.dead && hyp(z.x - n.x, z.y - n.y) < 140) { z.ice = z.kind === "jefe" ? 2.5 : 6; hurtFoe(z, 60 + hpOf(S.round) * 0.3, { area: true, quiet: true }); } } else if (n.k === "senuelo") { S.lure = { x: n.x, y: n.y, t: 7, by: me }; fire("senuelo", n.x, n.y); } else blast(n.x, n.y, 96, 260 + hpOf(S.round) * 0.7); }); } S.bombs = S.bombs.filter((n) => n.t > 0);
    for (const d of S.drops) { d.t -= dt; for (const p of live()) { const h = hyp(d.x - p.x, d.y - p.y); if (h < 90) { d.x += ((p.x - d.x) / (h || 1)) * 130 * dt; d.y += ((p.y - d.y) / (h || 1)) * 130 * dt; } if (h < 20) { d.t = 0; as(p, () => take(d)); break; } } } S.drops = S.drops.filter((d) => d.t > 0);
    trenes(dt); if (S.song && !S.foes.some((z) => z.mode === "sing" && !z.dead)) S.song = null; hook.step?.(dt);
    if (S.foes.some((z) => z.dead)) S.foes = S.foes.filter((z) => !z.dead);
  };
  const mueve = (p, x, y) => { p.x = x; p.y = y; p.jump++; p.nx = null; p.safe = 2.5; p.held = null; };
  hook = M.hooks?.(S, { hurt: hurtFoe, give, spend, wound, mueve, llama, fire, spawn, glory, as, live, many, pay, drop, at, T, R, hyp, clamp, hpOf: (n) => hpOf(n) * H, who: () => me, foe: (z) => S.foes.push({ id: ++ids, st: "rise", t: 0, cd: 0, hit: 0, face: 0, wob: 0, dir: 1, act: 4, vx: 0, vy: 0, ...z }) }) || {};
  // Órdenes de un jugador, sea de este móvil o de otro
  const gesto = (k) => { if (!me.out && typeof k === "string" && k.length < 14) fire("gesto", k); };
  const CMD = { act, reload, swap, nade, place, tryCode, compra, gesto }; S.cmd = (p, k, a) => (S.over || p.off || p.out === 2 || !CMD[k] ? undefined : as(p, () => CMD[k](a)));
  for (const k in CMD) S[k] = (a) => S.cmd(S.me, k, a);

  // ── En equipo: quien crea la sala lleva la partida y manda una foto de ella; los demás la pintan ──
  const KIND = Object.keys(FOE), ST = ["in", "out", "climb", "rise", "melt"], GID = Object.keys(GUNS), DID = Object.keys(DROPS), MODE = [null, "aim", "dash", "gone", "spin", "zap", "volley", "sing", "leap"], I = Math.round;
  const EL = Object.keys(ELS), U = (g) => (g.up ? 2 + EL.indexOf(g.el) : 0), V = (u) => [u > 0, EL[u - 2]];   // 0 sin mejorar, 1 mejorada, de 2 en adelante con efecto
  const ESP = ["fuego", "hielo", "senuelo"], CST = ["hambre", "sigue", "huye"], TST = ["lejos", "aviso", "pasa", "para"]; let key = "", keyT = 0;
  S.pack = () => {   // lo común para todos; lo de cada uno, en S.mine
    const o = { p: S.ps.map((p) => [I(p.x), I(p.y), I(p.a * 100), I(p.hp), p.max, p.mv ? 1 : 0, GID.indexOf(G_(p).id), U(G_(p)), p.load > 0 ? I(p.load * 100) : 0, I((p.loadT || 1) * 100), p.out, I(p.bleed), I(p.help * 100), p.off ? 1 : 0, p.money, p.score, p.kills, p.safe > 0.6 ? 1 : 0, p.jump]),
      f: S.foes.map((z) => [z.id, KIND.indexOf(z.kind), I(z.x), I(z.y), Math.ceil((z.hp / z.max) * 100), ST.indexOf(z.st), I(z.up || 0), (z.bite > 0 ? 1 : 0) + (z.hit > 0 ? 2 : 0) + (z.banca ? 4 : 0) + (z.spark ? 8 : 0) + (z.burn ? 16 : 0) + (z.ice > 0 ? 32 : 0) + (z.crawl ? 64 : 0) + (z.mini ? 128 : 0) + 256 * (z.mut || 0) + (z.deu ? 1024 : 0) + (z.presa ? 2048 : 0), z.face % 5040, MODE.indexOf(z.mode ?? null), z.w ? S.wins.indexOf(z.w) : -1, z.who ? z.who.n : 0, I(z.t * 100), I((z.cx || 0) * 100), I((z.cy || 0) * 100), z.boss ? BIDS.indexOf(z.boss) : -1]) };
    const s = S.shots.filter((s) => !s.sent); if (s.length) o.s = s.map((q) => { q.sent = true; return [I(q.x), I(q.y), I(q.vx), I(q.vy), I(q.l * 1000), q.boom || 0, q.card ? 1 : 0, U(q), q.t]; });
    if (S.cards.length) o.c = S.cards.map((c) => [I(c.x), I(c.y), I(c.vx), I(c.vy), c.k || 0]); if (S.bombs.length) o.b = S.bombs.map((c) => [I(c.x), I(c.y), I(c.vx), I(c.vy), I(c.t * 100), ESP.indexOf(c.k)]); if (S.can) o.q = [I(S.can.x), I(S.can.y), CST.indexOf(S.can.st), S.can.a, S.can.bite > 0 ? 1 : 0, S.can.lv, S.can.own, S.can.mv ? 1 : 0]; if (S.pools.length) o.g = S.pools.map((p) => [I(p.x), I(p.y), p.r, I(Math.max(0, p.arm) * 100), I(p.t * 10), p.k || 0]); if (S.waves.length) o.v = S.waves.map((p) => [I(p.x), I(p.y), I(p.r), p.k || 0]); if (S.tren.some((q) => q.st !== "lejos")) o.n = S.tren.map((q) => [TST.indexOf(q.st), I(Math.max(-2e3, q.x)), I(q.v), I(q.t * 10)]); if (S.drops.length) o.d = S.drops.map((d) => [I(d.x), I(d.y), DID.indexOf(d.k), I(d.t * 10)]);
    const b = S.box, w = { r: S.round, l: S.left, pw: S.power, dr: S.doors.map((d) => +d.open).join(""), wb: S.wins.map((w) => (w.m > 0 ? 6 : w.b)).join(""), fo: S.food, fm: S.fama, tl: S.tel, jb: S.job && { k: S.job.k, n: S.job.n, g: S.job.goal, t: Math.ceil(S.job.t), x: S.job.x, y: S.job.y, c: S.job.c }, lu: S.lure && [I(S.lure.x), I(S.lure.y)], bx: [boxes.indexOf(b.at), b.st, b.gun], fg: S.forge && [S.forge.id, S.forge.t > 0], tw: S.twist && [S.twist.k, S.twist.room, S.twist.t <= 0], pt: S.parts, sh: S.shoes, lk: S.lucky, eg: S.egg, bu: S.built, sp: S.special, to: S.tonics, sg: S.song, bg: S.big, wt: S.wait > 0 ? Math.ceil(S.wait) : 0, al: S.all, bo: S.boss, by: [b.by?.n, S.forge?.by.n, S.forge?.el, S.tur?.by?.n], ov: S.over, tr: S.traps.map((v) => (v.t > 0 ? 1 : v.cd > 0 ? 2 : 0)), ef: Object.keys(S.eff).filter((k) => S.eff[k] > 0), tu: S.tur && [I(S.tur.x), I(S.tur.y)] }, k = JSON.stringify(w);
    if (S.tur) o.u = I(S.tur.a * 100); if (k !== key || S.t - keyT > 1) { key = k; keyT = S.t; o.w = { ...w, bt: b.t, ft: S.forge?.t, tt: S.traps.map((v) => [v.t, v.cd]), et: S.eff, ut: S.tur?.t }; } return o;
  };
  const G_ = (p) => p.guns[p.i];
  S.mine = (p) => ({ pz: p.plaza, en: p.ent, or: p.oro, c: I(p.cold), v: I(p.arm), ml: p.mel, es: p.esp, fd: p.food, h: p.held?.id, em: p.ember ? 1 : 0, y: p.tally, g: p.guns.map((g) => [GID.indexOf(g.id), U(g), g.m, g.s, g.lv || 0]), i: p.i, n: p.nades, k: [...p.perks], t: p.tur, b: p.best, o: p.near && { key: p.near.key, txt: p.near.txt, sub: p.near.sub, cost: p.near.cost, no: !!p.near.no } });
  S.unpack = (o) => {
    o.p.forEach((q, n) => { const p = S.ps[n]; if (!p) return; const [x, y, a, hp, max, mv, gi, up, ld, lt, out, bl, he, off, mo, sc, ki, safe, jump] = q;
      if (p !== S.me) { p.tx = x; p.ty = y; p.ta = a / 100; p.mv = !!mv; if (p.guns[0].id !== GID[gi] || U(p.guns[0]) !== up) p.guns = [gun(GID[gi], ...V(up))]; p.i = 0; if (p.jump !== jump || hyp(x - p.x, y - p.y) > 200) { p.x = x; p.y = y; } } else if (p.jump !== jump) { p.x = x; p.y = y; }
      Object.assign(p, { jump, hp, max, load: ld / 100, loadT: lt / 100, out, bleed: bl, help: he / 100, off: !!off, money: mo, score: sc, kills: ki, safe: safe ? 1 : 0 }); });
    const old = new Map(S.foes.map((z) => [z.id, z]));
    S.foes = o.f.map((q) => { const [id, k, x, y, hp, st, u, fl, face, mode, w, who, t, cx, cy, bo] = q, z = old.get(id) || { id, x, y, wob: R() * 7, dir: 1, vx: 0, vy: 0 }, kind = KIND[k]; return Object.assign(z, { kind, tx: x, ty: y, hp, max: 100, st: ST[st], up: u, bite: fl & 1 ? 0.2 : 0, hit: fl & 2 ? 0.1 : 0, banca: !!(fl & 4), spark: !!(fl & 8), burn: fl & 16 ? { t: 1 } : null, ice: fl & 32 ? 0.3 : 0, crawl: !!(fl & 64), mini: !!(fl & 128), mut: (fl >> 8) & 3, deu: fl & 1024 ? 1 : 0, presa: fl & 2048 ? 1 : 0, face, mode: MODE[mode], w: S.wins[w], who: S.ps[who], t: t / 100, cx: cx / 100, cy: cy / 100, boss: BIDS[bo], r: fl & 4 ? 32 : FOE[kind].r }); });
    for (const q of o.s || []) S.shots.push({ x: q[0], y: q[1], vx: q[2], vy: q[3], l: q[4] / 1000, boom: q[5], card: !!q[6], up: q[7] > 0, el: V(q[7])[1], t: q[8], seen: null });
    S.cards = (o.c || []).map(([x, y, vx, vy, k]) => ({ x, y, vx, vy, k, t: 1 })); S.bombs = (o.b || []).map(([x, y, vx, vy, t, k]) => ({ x, y, vx, vy, t: t / 100, k: ESP[k] })); if (o.q) { const [x, y, st, a, b, lv, own, mv] = o.q; S.can = Object.assign(S.can || { x, y, wob: 0 }, { tx: x, ty: y, st: CST[st], a, bite: b ? 0.2 : 0, lv, own, mv: !!mv }); }; S.pools = (o.g || []).map(([x, y, r, arm, t, k]) => ({ x, y, r, k, arm: arm / 100, t: t / 10 })); S.waves = (o.v || []).map(([x, y, r, k]) => ({ x, y, r, k })); S.drops = (o.d || []).map(([x, y, k, t]) => ({ x, y, k: DID[k], t: t / 10 }));
    S.tren.forEach((q, i) => { const n = o.n?.[i]; if (!n || !n[0]) { q.st = "lejos"; q.x = -9e3; return; } const x = n[1]; q.x = q.st === "pasa" && Math.abs(x - q.x) < 260 ? q.x + (x - q.x) * 0.3 : x; q.st = TST[n[0]]; q.v = n[2]; q.t = n[3] / 10; });
    if (o.u != null && S.tur) S.tur.a = o.u / 100; const w = o.w; if (!w) return;
    if (w.eg.vag) S.open.add(12); else S.open.delete(12); Object.assign(S, { round: w.r, left: w.l, power: w.pw, parts: w.pt, shoes: w.sh, lucky: w.lk, egg: w.eg, built: w.bu, special: w.sp, tonics: w.to, song: w.sg, big: w.bg, wait: w.wt, all: w.al, boss: w.bo, owns: w.by, over: w.ov, eff: w.et, food: w.fo || [], fama: w.fm || 0, tel: w.tl, job: w.jb && { ...w.jb, goal: w.jb.g }, lure: w.lu && { x: w.lu[0], y: w.lu[1], t: 5 } }); S.box = { at: boxes[w.bx[0]], st: w.bx[1], gun: w.bx[2], t: w.bt }; S.twist = w.tw && { k: w.tw[0], room: w.tw[1], t: w.tw[2] ? 0 : 1 }; S.forge = w.fg && { id: w.fg[0], t: w.ft }; S.traps = w.tt.map(([t, cd]) => ({ t, cd })); S.tur = w.tu && { x: w.tu[0], y: w.tu[1], a: S.tur?.a || 0, t: w.ut, cd: 0 };
    [...w.wb].forEach((b, i) => { S.wins[i].b = Math.min(5, +b); S.wins[i].m = +b > 5 ? 6 : 0; }); S.doors.forEach((d, i) => { if (d.open || w.dr[i] !== "1") return; d.open = true; S.open.add(d.a).add(d.b); for (const [x, y] of d.t) G[y * COLS + x] = 0; });
  };
  S.unmine = (m) => { const p = S.me; p.tally = m.y; p.guns = m.g.map(([g, u, a, b, l]) => ({ id: GID[g], up: u > 0, el: V(u)[1], m: a, s: b, lv: l || 0 })); p.plaza = m.pz || 0; p.ent = m.en || 0; p.oro = m.or || 0; p.i = m.i; p.nades = m.n; p.perks = new Set(m.k); p.tur = m.t; p.best = m.b; p.near = m.o; p.cold = m.c; p.arm = m.v || 0; p.mel = m.ml || 0; p.esp = m.es || null; p.food = m.fd || 0; p.held = m.h != null ? { id: m.h } : null; p.ember = m.em; };
  // Relevo: quien seguía la partida pasa a llevarla. Rehace lo que solo sabía el otro
  S.promote = () => {
    ids = S.foes.reduce((a, z) => Math.max(a, z.id), 0) + 100; for (const z of S.foes) { const q = FOE[z.kind], b = z.kind === "jefe" ? (z.banca ? 90 * (0.4 + many() * 0.6) : q.hp * (1 + S.round * 0.05) * (0.4 + many() * 0.6) * (BOSS[z.boss]?.hp || 1) * (z.mini ? 0.24 : 1)) : q.hp, m = Math.max(1, Math.round(hpOf(S.round) * H * b)); Object.assign(z, { max: m, hp: Math.max(1, (z.hp / 100) * m), sp: z.banca ? 58 : z.kind === M.dog ? 130 : speed() * q.sp * (z.crawl ? 0.5 : 1), cd: 0.6, act: 2, vx: 0, vy: 0, look: 0, re: 0, burn: null, shot: 0.4, help: 6, fx: z.x, fy: z.y }); if (z.mode && z.mode !== "gone") z.mode = null; }
    const [bb, fb, fe, tb] = S.owns || []; S.box.by = S.ps[bb] || S.me; if (S.forge) { S.forge.by = S.ps[fb] || S.me; S.forge.el = fe; } if (S.tur) { S.tur.by = S.ps[tb] || S.me; S.tur.cd = 0; } for (const o of S.waves) o.hit = new Set(); for (const b of S.bombs) b.by = S.me; for (const c of S.cards) { c.t = 1.5; c.hit = 22; }
    if (S.can) Object.assign(S.can, { hp: 100, cd: 0, t: 8 }); if (S.lure) S.lure.by = S.me; S.foodR = S.round + 1; S.shots = []; S.next = 0.6; S.dropN = 1; for (const p of S.ps) { p.nx = null; p.inp = { mx: 0, my: 0, aim: null }; p.cd = 0; p.safe = 2; if (p !== S.me) p.off = true; } for (const q of S.tren) if (q.st === "lejos") q.t = 12; key = ""; hook.resume?.();
  };
  S.setMine = (p, m) => { const o = S.me; S.me = p; try { S.unmine(m); } finally { S.me = o; } };
  // Guardar al empezar cada ronda, para poder seguir otro día
  S.save = () => { const p = S.me; return { v: 1, map: M.id, hard, round: S.round, money: p.money, score: p.score, kills: p.kills, best: p.best, guns: p.guns, i: p.i, nades: p.nades, perks: [...p.perks], tally: p.tally, plaza: p.plaza, ent: p.ent, fama: S.fama, telR: S.telR, tur: p.tur, arm: p.arm, mel: p.mel, esp: p.esp, pf: p.food, can: S.can && { ...S.can, st: S.can.st === "huye" ? "sigue" : S.can.st }, food: S.food, foodR: S.foodR, met: S.wins.map((w) => w.m || 0), doors: S.doors.map((d) => (d.open ? 1 : 0)).join(""), power: S.power, parts: S.parts, built: S.built, shoes: S.shoes, lucky: S.lucky, egg: S.egg, wet: S.wet, box: boxes.indexOf(S.box.at) }; };
  S.restore = (o) => { const p = S.me; Object.assign(p, { money: o.money, score: o.score, kills: o.kills, best: o.best, guns: o.guns, i: o.i, nades: o.nades, perks: new Set(o.perks), tally: o.tally || {}, tur: o.tur, arm: o.arm || 0, mel: o.mel || 0, esp: o.esp || null, food: o.pf || 0 }); p.plaza = o.plaza || 0; p.ent = o.ent || 0; Object.assign(S, { fama: o.fama || 0, telR: o.telR || o.round, can: o.can || null, food: o.food || [], foodR: o.foodR || 0 }); if (S.can?.st === "sigue") { S.can.x = p.x; S.can.y = p.y; } (o.met || []).forEach((m, i) => (S.wins[i].m = m)); if (p.perks.has("vida")) p.max = p.hp = 220; S.round = o.round - 1; S.wait = 3.5; Object.assign(S, { power: o.power, parts: o.parts, built: o.built, shoes: o.shoes, lucky: o.lucky, egg: o.egg, wet: o.wet }); if (S.egg.step === M.steps - 1) S.egg.step--; if (S.egg.vag) S.egg.vag = 0; S.box.at = boxes[o.box] || S.box.at; [...o.doors].forEach((v, i) => { if (v !== "1") return; const d = S.doors[i]; d.open = true; S.open.add(d.a).add(d.b); for (const [x, y] of d.t) G[y * COLS + x] = 0; }); doorN++; hook.resume?.(); };
  // El paso en los móviles invitados: su propio movimiento, y suavizar lo que llega
  S.follow = (dt, inp) => {
    S.t += dt; for (const q of S.tren) if (q.st === "pasa") q.x += q.v * dt; const p = S.me; p.inp = inp; me = p; if (S.pools.some((o) => (o.k === 1 || o.k === 3) && o.arm <= 0 && hyp(p.x - o.x, (p.y + 6 - o.y) * 1.4) < o.r)) p.ice = 0.3; if (p.out !== 2 && !S.over) { walk(dt, inp); aim(dt, inp); } else p.mv = false; if (p.load > 0) p.load -= dt; for (const k in S.eff) S.eff[k] = Math.max(0, S.eff[k] - dt); for (const v of S.traps) { v.t = Math.max(0, v.t - dt); v.cd = Math.max(0, v.cd - dt); } if (S.box.t > 0) S.box.t -= dt; if (S.forge?.t > 0) S.forge.t -= dt; if (S.tur) S.tur.t -= dt;
    const k = Math.min(1, dt * 13); for (const o of S.ps) if (o !== p && o.tx != null) { const dx = o.tx - o.x, dy = o.ty - o.y; o.x += dx * k; o.y += dy * k; o.walk += hyp(dx, dy) * k * 0.12; const e = Math.atan2(Math.sin(o.ta - o.a), Math.cos(o.ta - o.a)); o.a += e * k; }
    for (const z of S.foes) { const dx = z.tx - z.x, dy = z.ty - z.y; z.x += dx * k; z.y += dy * k; z.wob += hyp(dx, dy) * k * 0.13; z.t -= dt; z.hit -= dt; } for (const w of S.wins) w.shake = Math.max(0, (w.shake || 0) - dt);
    for (const s of S.shots) { s.x += s.vx * dt; s.y += s.vy * dt; s.l -= dt; if (s.l <= 0 || solid(s)) s.off = true; else if (s.t < 2) for (const z of S.foes) if (z.st !== "rise" && (z.x - s.x) ** 2 + (z.y - 6 - s.y) ** 2 < (z.r + 3) ** 2) { s.off = true; break; } } S.shots = S.shots.filter((s) => !s.off);
    if (S.can?.tx != null) { const c = S.can, dx = c.tx - c.x, dy = c.ty - c.y; if (hyp(dx, dy) > 260) { c.x = c.tx; c.y = c.ty; } c.x += dx * k; c.y += dy * k; c.wob += hyp(dx, dy) * k * 0.13; c.bite -= dt; }
    for (const c of S.cards) { c.x += c.vx * dt; c.y += c.vy * dt; } for (const n of S.bombs) { n.x += n.vx * dt; n.y += n.vy * dt; n.t -= dt; } for (const d of S.drops) d.t -= dt; for (const o of S.pools) o.arm > 0 ? (o.arm -= dt) : (o.t -= dt); for (const o of S.waves) o.r += 230 * dt;
  };
  return S;
}
