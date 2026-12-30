// Torreverso: universos, niveles, caminos y decorado. El decorado se reparte solo, siempre igual en cada nivel.
export const C = 60, COLS = 15, ROWS = 19, W = C * COLS, H = C * ROWS;
export const ZONAS = [
  { k: "prehistoria", n: "Prehistoria rota", d: "Una versión donde el meteorito nunca cayó del todo. Sigue cayendo.", norma: "El volcán escupe rocas. Donde caen queman a los enemigos y paran las torres un momento." },
  { k: "mitologia", n: "Olimpo partido", d: "Los dioses perdieron la guerra y la historia siguió sin ellos.", norma: "Una torre puesta sobre un altar hace un 35 % más de daño y llega más lejos." },
];
export const PRONTO = [["Mar de piratas", "La marea sube y se traga el mapa"], ["Ciudad sin mañana", "Robots, neones y apagones"], ["El vacío", "Donde acaba cada versión que sale mal"]];
// fuerza: [cuántos vienen, cuánta vida tienen]. vienen: [enemigo, desde qué oleada]. torre: las que se consiguen al llegar
export const NIVELES = [
  { n: "La primera grieta", zona: 0, olas: 8, dinero: 320, fuerza: [1.1, 0.95], vienen: [["raptor", 1], ["compi", 3], ["ptero", 6]], caminos: [[[3, -1], [3, 5], [11, 5], [11, 11], [4, 11], [4, 16], [8, 16]]], torre: ["hondero", "tribu"] },
  { n: "El nido", zona: 0, olas: 10, dinero: 340, fuerza: [1.3, 1.15], vienen: [["raptor", 1], ["compi", 2], ["mama", 4], ["ptero", 7]], caminos: [[[-1, 3], [12, 3], [12, 8], [2, 8], [2, 13], [9, 13], [9, 16]]], torre: ["mamut"] },
  { n: "Dos manadas", zona: 0, olas: 11, dinero: 380, fuerza: [1.25, 1.05], vienen: [["raptor", 1], ["ptero", 3], ["mama", 4], ["trike", 6]], caminos: [[[2, -1], [2, 6], [7, 6], [7, 11], [12, 11], [12, 16], [7, 16]], [[12, -1], [12, 6], [7, 6], [7, 11], [12, 11], [12, 16], [7, 16]]], torre: ["rocas"] },
  { n: "El círculo de piedra", zona: 0, olas: 12, dinero: 400, fuerza: [1.3, 1], vienen: [["raptor", 1], ["compi", 2], ["trike", 4], ["brujo", 6], ["ptero", 8]], caminos: [[[1, -1], [1, 16], [13, 16], [13, 3], [5, 3], [5, 12], [9, 12], [9, 8]]], torre: ["zeus"] },
  { n: "Río de ceniza", zona: 0, olas: 13, dinero: 420, fuerza: [1.5, 1.2], vienen: [["raptor", 1], ["mama", 3], ["trike", 4], ["dilofo", 6], ["ptero", 7], ["brujo", 9]], caminos: [[[-1, 7], [9, 7], [9, 13], [4, 13], [4, 2], [13, 2], [13, 16], [8, 16]]], torre: ["hoguera"] },
  { n: "El Rey", zona: 0, olas: 14, dinero: 460, fuerza: [1.42, 1.12], vienen: [["raptor", 1], ["compi", 2], ["trike", 3], ["ptero", 5], ["dilofo", 7], ["brujo", 8], ["diplo", 10]], jefe: "rex", caminos: [[[7, -1], [7, 3], [2, 3], [2, 9], [12, 9], [12, 14], [7, 14], [7, 17]]], torre: ["artemis"] },
  { n: "El templo partido", zona: 1, olas: 13, dinero: 460, fuerza: [1.55, 1.25], vienen: [["esque", 1], ["satiro", 2], ["hoplita", 4], ["arpia", 7], ["sombra", 10]], caminos: [[[-1, 2], [5, 2], [5, 7], [10, 7], [10, 2], [13, 2], [13, 12], [3, 12], [3, 16], [8, 16]]], torre: ["posei"] },
  { n: "Dos juramentos", zona: 1, olas: 14, dinero: 500, fuerza: [1.5, 1.15], vienen: [["esque", 1], ["satiro", 2], ["hoplita", 3], ["sombra", 5], ["arpia", 7], ["gorgona", 9]], caminos: [[[3, -1], [3, 9], [7, 9], [7, 16]], [[15, 4], [11, 4], [11, 12], [7, 12], [7, 16]]], torre: ["tambor"] },
  { n: "El laberinto", zona: 1, olas: 15, dinero: 520, fuerza: [1.75, 1.35], vienen: [["esque", 1], ["hoplita", 2], ["sombra", 4], ["arpia", 6], ["gorgona", 7], ["mino", 9]], caminos: [[[15, 1], [2, 1], [2, 5], [12, 5], [12, 9], [2, 9], [2, 13], [12, 13], [12, 16], [8, 16]]], torre: ["atenea"] },
  { n: "Jardín de sombras", zona: 1, olas: 15, dinero: 560, fuerza: [1.6, 1.18], vienen: [["esque", 1], ["sombra", 2], ["satiro", 4], ["gorgona", 5], ["arpia", 7], ["mino", 10]], caminos: [[[-1, 8], [4, 8], [4, 3], [10, 3], [10, 10], [7, 10], [7, 16]], [[15, 14], [12, 14], [12, 10], [7, 10], [7, 16]]], torre: ["midas"] },
  { n: "La carrera de Hermes", zona: 1, olas: 16, dinero: 700, fuerza: [1.38, 1.05], vienen: [["satiro", 1], ["esque", 2], ["arpia", 4], ["hoplita", 6], ["gorgona", 8], ["mino", 11]], caminos: [[[2, -1], [2, 12], [8, 12], [8, 16]], [[13, -1], [13, 8], [8, 8], [8, 16]]], torre: ["apolo"] },
  { n: "La mirada", zona: 1, olas: 18, dinero: 720, fuerza: [1.9, 1.35], vienen: [["esque", 1], ["hoplita", 2], ["satiro", 3], ["arpia", 5], ["sombra", 6], ["gorgona", 8], ["mino", 11]], jefe: "medusa", caminos: [[[7, -1], [7, 3], [13, 3], [13, 9], [1, 9], [1, 13], [11, 13], [11, 17], [6, 17]]], torre: [] },
];
// El infinito cambia de mapa cada semana, y es el mismo para todo el grupo
export const INF = 99, semanaDe = (d = new Date()) => { const [a, m, x] = new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/Madrid" }).format(d).split("-").map(Number); return Math.floor((Date.UTC(a, m - 1, x) / 864e5 + 3) / 7); };
const CUAL = [3, 7, 4, 9, 1, 8, 2, 6]; export const nivelDe = (n, sem = semanaDe()) => { if (n !== INF) return NIVELES[n]; const b = CUAL[sem % CUAL.length]; return { ...NIVELES[b], n: "Infinito", base: b, inf: true, sem, olas: 999, dinero: 560, fuerza: [1, 1.05], jefe: null, vienen: [["raptor", 1], ["ptero", 3], ["esque", 1]] }; };
export const abiertas = (n) => n === INF ? NIVELES.flatMap((q) => q.torre) : NIVELES.slice(0, n + 1).flatMap((q) => q.torre);

// ── Decorado ── [columna, fila, ancho, alto, qué es]. Lo grande va lejos del camino; cerca solo queda algún trasto
const azar = (s) => () => { s = (s * 16807) % 2147483647; return s / 2147483647; };
NIVELES.forEach((q, n) => {
  const r = azar(n * 7919 + 101), calle = new Set(), lejos = new Map(), key = (c, f) => f * 100 + c, dentro = (c, f) => c >= 0 && f >= 0 && c < COLS && f < ROWS;
  for (const v of q.caminos) for (let i = 1; i < v.length; i++) { let [a, b] = v[i - 1]; const [c, d] = v[i]; for (;;) { calle.add(key(a, b)); if (a === c && b === d) break; a += Math.sign(c - a); b += Math.sign(d - b); } }
  const dist = (c, f) => { let m = 99; for (const k of calle) m = Math.min(m, Math.max(Math.abs((k % 100) - c), Math.abs(Math.floor(k / 100) - f))); return m; }; for (let c = 0; c < COLS; c++) for (let f = 0; f < ROWS; f++) lejos.set(key(c, f), dist(c, f));
  const [gc, gf] = q.caminos[0].at(-1), usa = new Set(), o = []; for (let a = -1; a <= 1; a++) for (let b = -2; b <= 1; b++) usa.add(key(gc + a, gf + b));
  const cabe = (c, f, w, h, m) => { for (let a = 0; a < w; a++) for (let b = 0; b < h; b++) if (!dentro(c + a, f + b) || usa.has(key(c + a, f + b)) || lejos.get(key(c + a, f + b)) < m) return false; return true; }, pon = (c, f, w, h, k) => { for (let a = 0; a < w; a++) for (let b = 0; b < h; b++) usa.add(key(c + a, f + b)); o.push([c, f, w, h, k, r()]); };
  const busca = (w, h, m, k, veces) => { for (let i = 0, p = 0; i < 260 && p < veces; i++) { const c = (r() * (COLS - w + 1)) | 0, f = (r() * (ROWS - h + 1)) | 0; if (cabe(c, f, w, h, m)) { pon(c, f, w, h, typeof k === "string" ? k : k[(r() * k.length) | 0]); p++; } } };
  if (q.zona === 0) { busca(3, 2, 2, ["volcan", "lava"], 2); busca(2, 2, 2, ["cabana", "huesos", "roca"], 3); busca(2, 1, 1, ["tronco", "costillas"], 2); busca(1, 1, 1, ["helecho", "palmera", "piedra", "cristal", "huevos", "palmera"], 11); busca(1, 1, 1, ["cabina", "semaforo"], 1); }
  else { busca(3, 2, 2, "templo", 2); busca(2, 2, 2, ["estanque", "estatua", "ruina"], 3); busca(2, 1, 1, ["caida", "muro"], 3); busca(1, 1, 1, ["columna", "olivo", "cipres", "anfora", "cristal", "rota", "olivo"], 11); busca(1, 1, 1, ["cabina", "semaforo"], 1); }
  if (q.zona === 1) { q.altares = []; for (let i = 0; i < 400 && q.altares.length < 4; i++) { const c = (r() * COLS) | 0, f = 1 + ((r() * (ROWS - 2)) | 0); if (cabe(c, f, 1, 1, 1) && lejos.get(key(c, f)) < 3 && q.altares.every(([a, b]) => Math.abs(a - c) + Math.abs(b - f) > 4)) q.altares.push([c, f]); } }
  q.tapa = o; q.calle = calle;
});
