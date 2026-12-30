// Torreverso: reglas. Sin dibujo ni sonido, para poder jugarla igual en varios móviles.
import { NIVELES, nivelDe, C, COLS, ROWS, W, H } from "./tvmapas.js";

const hyp = Math.hypot, clamp = (v, a, b) => Math.max(a, Math.min(b, v));
export const MAXV = 20, VELOCIDADES = [1, 2, 3];
export const DIF = [{ k: "normal", n: "Normal", hp: 1, cash: 1 }, { k: "dificil", n: "Difícil", hp: 1.45, cash: 0.9 }, { k: "leyenda", n: "Leyenda", hp: 2.05, cash: 0.8 }];

// ── Torres ── coste, alcance, daño por golpe, segundos entre golpes y tipo de daño. Del nivel 4 en adelante se elige camino
// tipo: fis lo para el blindaje, exp la mitad; el resto lo atraviesa. m: el universo del que viene
export const TORRES = {
  hondero: { m: 0, n: "Hondero", x: "Barato y rápido. También da a los que vuelan", cost: 70, range: 165, dmg: 9, rate: 0.55, tipo: "fis", aire: 1, c: "#f2b64e",
    a: { n: "Ojo de lince", x: "Muchos golpes hacen el triple de daño", m: { dmg: 1.5, crit: 0.3 }, m2: { dmg: 2.2, crit: 0.45 } }, b: { n: "Lluvia de piedras", x: "Lanza varias a la vez, cada una a un enemigo", m: { multi: 3, dmg: 0.95 }, m2: { multi: 5, dmg: 1.1 } } },
  tribu: { m: 0, n: "Tribu", x: "Dos guerreros salen al camino y los paran", cost: 110, range: 150, dmg: 7, rate: 0.8, tipo: "fis", guardia: 2, hp: 95, c: "#d9704a",
    a: { n: "Rompehuesos", x: "Pegan muchísimo más fuerte", m: { dmg: 3, hpx: 1.3 }, m2: { dmg: 5.5, hpx: 1.8, rate: 0.75 } }, b: { n: "Piel de mamut", x: "Aguantan casi todo y paran a varios cada uno", m: { hpx: 2.8, dobla: 2 }, m2: { hpx: 5, dobla: 3, dmg: 1.4 } } },
  mamut: { m: 0, n: "Mamut", x: "Su aliento helado frena a todos los que alcanza", cost: 90, range: 140, dmg: 5, rate: 1, tipo: "hie", aire: 1, splash: 52, slow: 0.45, c: "#8fdcff",
    a: { n: "Glaciar", x: "Uno de cada tres soplidos los congela", m: { hiela: 3, dmg: 1.4 }, m2: { hiela: 2, dmg: 2.4, splash: 14 } }, b: { n: "Ventisca", x: "Nieva sin parar sobre todo su alcance", m: { nube: 1, dmg: 0.62, rate: 0.5 }, m2: { nube: 1, dmg: 1.25, rate: 0.5, range: 20 } } },
  rocas: { m: 0, n: "Lanzarrocas", x: "Explota y da a varios. No llega a los que vuelan", cost: 130, range: 165, dmg: 26, rate: 1.55, tipo: "exp", splash: 60, c: "#ff6a3c",
    a: { n: "Huevos de fuego", x: "Cada roca se rompe en otras cuatro", m: { racimo: 4 }, m2: { racimo: 6, dmg: 1.45 } }, b: { n: "Meteorito", x: "Una explosión enorme que los aturde", m: { dmg: 2.4, splash: 34, rate: 1.35, aturde: 0.8 }, m2: { dmg: 4.4, splash: 52, rate: 1.35, aturde: 1.3 } } },
  hoguera: { m: 0, n: "Hoguera", x: "Llamas de cerca que los dejan ardiendo", cost: 140, range: 112, dmg: 5, rate: 0.2, tipo: "fue", quema: 12, cono: 0.5, c: "#ff8a2c",
    a: { n: "Volcán", x: "Arden mucho más y durante más tiempo", m: { quema: 2.8, dmg: 1.4 }, m2: { quema: 6, dmg: 2.2 } }, b: { n: "Incendio", x: "Quien cae ardiendo prende a los de al lado", m: { contagia: 85, range: 26, dmg: 1.5, quema: 1.6 }, m2: { contagia: 125, range: 44, dmg: 2.6, quema: 3 } } },
  tambor: { m: 0, n: "Tambor", x: "Golpea a todos a su alrededor y descubre a los invisibles", cost: 160, range: 128, dmg: 15, rate: 1.4, tipo: "son", aire: 1, pulso: 1, ve: 1, c: "#c98a5a",
    a: { n: "Terremoto", x: "Uno de cada tres golpes los aturde", m: { dmg: 1.7, graves: 0.8 }, m2: { dmg: 3.1, graves: 1.2, range: 16 } }, b: { n: "Grito de guerra", x: "Las torres de alrededor van más rápido", m: { himno: 0.2, dmg: 1.2, range: 14 }, m2: { himno: 0.35, dmg: 1.8, range: 30 } } },
  zeus: { m: 1, n: "Zeus", x: "Su rayo salta de uno a otro", cost: 150, range: 155, dmg: 17, rate: 1, tipo: "ele", aire: 1, salta: 3, c: "#b99aff",
    a: { n: "Tormenta", x: "Salta entre muchos más", m: { salta: 3, dmg: 1.35 }, m2: { salta: 6, dmg: 2 } }, b: { n: "Ira divina", x: "Todo a uno solo: cuanto más dura, más daño", m: { salta: -9, carga: 6, dmg: 1.1, rate: 0.35 }, m2: { salta: -9, carga: 10, dmg: 1.5, rate: 0.35 } } },
  posei: { m: 1, n: "Poseidón", x: "Los moja: el rayo les hace más y el frío los congela", cost: 100, range: 145, dmg: 4, rate: 0.4, tipo: "agua", aire: 1, moja: 3.5, c: "#3fa8f0",
    a: { n: "Maremoto", x: "El agua los empuja hacia atrás", m: { empuja: 9, dmg: 1.8 }, m2: { empuja: 15, dmg: 3.2 } }, b: { n: "Aguas negras", x: "Les quita el blindaje y los frena", m: { ablanda: 0.5, slow: 0.25, dmg: 1.5 }, m2: { ablanda: 0.85, slow: 0.4, dmg: 3 } } },
  artemis: { m: 1, n: "Artemisa", x: "Llega lejísimos y pega muy fuerte a uno", cost: 190, range: 330, dmg: 72, rate: 2.2, tipo: "fis", aire: 1, fuerte: 1, c: "#9be08a",
    a: { n: "Flecha de plata", x: "Atraviesa el blindaje y hace el doble a los jefes", m: { dmg: 1.8, rompe: 1, jefe: 2 }, m2: { dmg: 3.4, rompe: 1, jefe: 2.4 } }, b: { n: "Cacería", x: "Remata a los débiles y cobra el doble", m: { dmg: 1.35, remata: 0.18, cobra: 2, rate: 0.8 }, m2: { dmg: 2.1, remata: 0.28, cobra: 2.5, rate: 0.65 } } },
  atenea: { m: 1, n: "Atenea", x: "No ataca. Las torres de alrededor pegan más y ven a los invisibles", cost: 120, range: 135, dmg: 0, rate: 9, tipo: "luz", luz: 0.15, ve: 1, c: "#f0e2b0",
    a: { n: "Diosa de la guerra", x: "Mucho más daño y algo más de alcance", m: { luz: 0.42, lejos: 0.08 }, m2: { luz: 0.65, lejos: 0.16, range: 20 } }, b: { n: "Botín sagrado", x: "Los que caen cerca pagan más", m: { luz: 0.3, feliz: 0.35 }, m2: { luz: 0.36, feliz: 0.7, range: 24 } } },
  midas: { m: 1, n: "Midas", x: "Da oro al acabar cada oleada. Máximo 3", cost: 160, range: 0, dmg: 0, rate: 9, tipo: "luz", paga: 42, tope: 3, c: "#ffd24a",
    a: { n: "Fiebre del oro", x: "A veces nada, a veces un dineral", m: { gordo: 190 }, m2: { gordo: 420 } }, b: { n: "Tesoro real", x: "Además da intereses por lo que tengas guardado", m: { paga: 95, interes: 0.05 }, m2: { paga: 150, interes: 0.1 } } },
  apolo: { m: 1, n: "Apolo", x: "Rayos de sol que queman más cuanto más duran", cost: 220, range: 150, dmg: 15, rate: 0.25, tipo: "luz", aire: 1, haz: 2, sube: 2.5, ve: 1, c: "#ffe27a",
    a: { n: "Mediodía", x: "Muchos más rayos a la vez", m: { haz: 3, dmg: 1.2 }, m2: { haz: 6, dmg: 1.6 } }, b: { n: "Eclipse", x: "Un solo rayo que no deja de subir", m: { haz: -1, sube: 7, dmg: 1.5 }, m2: { haz: -1, sube: 12, dmg: 2.3 } } },
};
// ── Fusiones ── dos torres de universos distintos, las dos de nivel 4 o más y cerca. Se quedan en una
export const FUSIONES = {
  trueno: { de: ["zeus", "tambor"], n: "Dios del trueno", x: "Cada golpe electrocuta y aturde a todos los de alrededor", c: "#c9a4ff", s: { range: 185, dmg: 185, rate: 1.1, tipo: "ele", aire: 1, pulso: 1, ve: 1, graves: 0.9 } },
  glacial: { de: ["posei", "mamut"], n: "Era glacial", x: "Todo lo que entra en su alcance se moja, se frena y se congela", c: "#a8f0ff", s: { range: 190, dmg: 62, rate: 0.5, tipo: "hie", aire: 1, nube: 1, slow: 0.6, moja: 2, splash: 60 } },
  supernova: { de: ["apolo", "hoguera"], n: "Supernova", x: "Rayos de sol que además los dejan ardiendo", c: "#ffb03c", s: { range: 200, dmg: 58, rate: 0.25, tipo: "luz", aire: 1, haz: 7, sube: 4, ve: 1, quema: 90 } },
  cazadora: { de: ["artemis", "hondero"], n: "Cazadora del tiempo", x: "Dispara a cinco a la vez, estén donde estén", c: "#c8f58a", s: { range: 420, dmg: 330, rate: 1.7, tipo: "fis", aire: 1, fuerte: 1, rompe: 1, jefe: 1.6, multi: 5 } },
  falange: { de: ["atenea", "tribu"], n: "Falange eterna", x: "Cinco guerreros casi inmortales que dan fuerza a las torres cercanas", c: "#ffcf9a", s: { range: 190, dmg: 85, rate: 0.6, tipo: "fis", guardia: 5, hp: 1500, dobla: 2, luz: 0.5, ve: 1 } },
  oro: { de: ["midas", "rocas"], n: "Meteoro de oro", x: "Explosiones enormes. Todo lo que mata paga el triple", c: "#ffdc50", s: { range: 215, dmg: 330, rate: 1.5, tipo: "exp", splash: 115, aturde: 0.7, cobra: 3 } },
};
for (const [k, f] of Object.entries(FUSIONES)) f.k = k;
export const CLAVES = Object.keys(TORRES), TOPE = 5, FUNDIR = 350;
const SUMA = new Set(["range", "splash", "crit", "salta", "haz"]), POR = new Set(["dmg", "rate"]);
// Lo que hace una torre a un nivel y por un camino
export function dato(k, lv, via) {
  const q = TORRES[k], n = Math.min(lv, 3) - 1, s = { ...q, dmg: q.dmg * [1, 1.6, 2.5][n], range: q.range ? q.range + n * 9 : 0, rate: q.rate * [1, 0.94, 0.88][n] };
  if (q.salta) s.salta = q.salta + n * 0.5 | 0; if (q.guardia) { s.hp = q.hp * [1, 1.6, 2.5][n]; s.guardia = n === 2 ? 3 : 2; } if (q.luz) s.luz = [0.15, 0.22, 0.3][n]; if (q.paga) s.paga = [42, 62, 90][n]; if (q.quema) s.quema = q.quema * [1, 1.7, 2.7][n]; if (q.slow) s.slow = [0.45, 0.5, 0.55][n]; if (q.haz) s.haz = [2, 2, 3][n]; if (q.splash) s.splash = q.splash + n * 6;
  if (lv > 3 && via) { const m = q[via][lv > 4 ? "m2" : "m"]; for (const [c, v] of Object.entries(m)) { if (POR.has(c)) s[c] *= v; else if (c === "quema") s.quema *= v; else if (c === "hpx") s.hp *= v; else if (SUMA.has(c)) s[c] = (s[c] || 0) + v; else s[c] = v; } if (s.salta < 1) s.salta = 1; }
  return s;
}
const r5 = (n) => Math.round(n / 5) * 5;
export const subir = (k, lv) => (lv >= TOPE ? 0 : r5(TORRES[k].cost * [0.9, 1.5, 2.6, 4.6][lv - 1]));

// ── Enemigos ── vida, velocidad, blindaje, lo que pagan y las vidas que quitan. m: su universo
export const BICHOS = {
  raptor: { m: 0, n: "Raptor", x: "Va en manada", hp: 42, sp: 50, pay: 7, r: 15 }, compi: { m: 0, n: "Compi", x: "Pequeño, débil y muy rápido", hp: 20, sp: 88, pay: 4, r: 10 },
  trike: { m: 0, n: "Triceratops", x: "Blindado: las piedras casi no le hacen nada", hp: 90, sp: 38, arm: 0.6, pay: 11, r: 18 }, mama: { m: 0, n: "Madre dino", x: "Al caer salen sus tres crías", hp: 115, sp: 36, pay: 9, r: 18, parte: 3 }, cria: { m: 0, n: "Cría", x: "Va buscando a su madre", hp: 24, sp: 62, pay: 2, r: 9 },
  ptero: { m: 0, n: "Pterodáctilo", x: "Vuela directo al reloj", hp: 36, sp: 60, pay: 8, r: 14, aire: 1 }, brujo: { m: 0, n: "Brujo", x: "Cura a los que tiene cerca", hp: 80, sp: 42, pay: 14, r: 14, cura: 1 },
  dilofo: { m: 0, n: "Dilofosaurio", x: "Esquiva: nadie puede pararlo en el camino", hp: 85, sp: 74, pay: 13, r: 14, libre: 1 }, diplo: { m: 0, n: "Cuellolargo", x: "Enorme y se recupera solo", hp: 470, sp: 25, pay: 30, r: 27, hurt: 3, regen: 0.012 },
  esque: { m: 1, n: "Esqueleto", x: "Se levanta una vez, salvo si arde", hp: 48, sp: 48, pay: 8, r: 13, vuelve: 1 }, satiro: { m: 1, n: "Sátiro", x: "Corre y no se cansa", hp: 38, sp: 80, pay: 6, r: 12 }, hoplita: { m: 1, n: "Hoplita maldito", x: "Su escudo para casi todo lo que se lanza", hp: 125, sp: 38, arm: 0.65, pay: 13, r: 15 },
  sombra: { m: 1, n: "Sombra", x: "Invisible: solo la ven algunas torres y tu héroe", hp: 62, sp: 52, pay: 12, r: 14, oculto: 1 }, gorgona: { m: 1, n: "Gorgona", x: "Convierte en piedra un rato la torre que tenga cerca", hp: 170, sp: 33, arm: 0.2, pay: 18, r: 17, grapa: 1 },
  arpia: { m: 1, n: "Arpía", x: "Vuela y aguanta bastante", hp: 100, sp: 48, arm: 0.15, pay: 15, r: 16, aire: 1 }, mino: { m: 1, n: "Minotauro", x: "Cuando le queda media vida, embiste", hp: 520, sp: 27, pay: 32, r: 25, hurt: 3, embiste: 1 },
  rex: { m: 0, n: "El Rey", x: "Con cada rugido deja paralizadas las torres de alrededor", hp: 2500, sp: 22, pay: 300, r: 44, hurt: 20, jefe: 1, libre: 1, arm: 0.15 }, medusa: { m: 1, n: "Medusa", x: "Se cubre con un escudo y convierte en piedra lo que mira", hp: 5600, sp: 20, pay: 400, r: 42, hurt: 20, jefe: 1, libre: 1, arm: 0.3 },
};
const PESO = { raptor: 1, compi: 0.55, trike: 1.9, mama: 2.3, ptero: 1.2, brujo: 2.2, dilofo: 2.1, diplo: 7.5, esque: 1.5, satiro: 0.9, hoplita: 2.4, sombra: 1.7, gorgona: 3.4, arpia: 3, mino: 8.5 };
export const semilla = (s) => () => { s |= 0; s = (s + 0x6d2b79f5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };

// Las oleadas de un nivel: siempre las mismas. Cada una lleva una idea (muchos, blindados, por el aire…)
export function oleadas(nv) {
  const q = NIVELES[nv], r = semilla(nv * 977 + 13), out = [], base = q.zona ? "esque" : "raptor";
  for (let w = 1; w <= q.olas; w++) {
    const hay = q.vienen.filter(([, desde]) => w >= desde).map(([k]) => k), nuevo = q.vienen.find(([, desde]) => desde === w)?.[0], bolsa = (5 + w * 1.75) * q.fuerza[0] * (w % 5 === 0 ? 1.35 : 1), g = [];
    const tema = nuevo || hay[(r() * hay.length) | 0], otro = hay[(r() * hay.length) | 0]; let at = 0;
    const mete = (k, parte, junto) => { const n = clamp(Math.round((bolsa * parte) / PESO[k]), 1, 40), cada = clamp((junto ? 0.5 : 0.95) * Math.sqrt(PESO[k]), 0.32, 2.4); g.push({ k, n, cada, at, via: q.caminos.length > 1 ? (g.length + w) % q.caminos.length : 0 }); at += n * cada * (junto ? 0.5 : 0.7) + 1.2; };
    if (nuevo && w > 1) { mete(nuevo, 0.45); mete(base, 0.55); } else { mete(tema, 0.5, r() < 0.4); mete(otro, 0.35, r() < 0.3); if (w > 4) mete(hay[(r() * hay.length) | 0], 0.3, true); }
    if (nv > 1 && w % 4 === 3) { const o = q.zona ? ["raptor", "compi"] : ["esque", "satiro"], k = o[(w >> 2) % 2]; g.push({ k, n: clamp(Math.round((bolsa * 0.22) / PESO[k]), 2, 14), cada: 0.8, at: 5, via: 0, grieta: 0.22 + r() * 0.16 }); }
    if (q.jefe && w === q.olas) g.push({ k: q.jefe, n: 1, cada: 1, at: 2, via: 0, jefe: 1 });
    out.push(g);
  }
  return out;
}

// Modo infinito: vienen de los dos universos, cada diez oleadas un jefe, y nunca se acaba
const ENTRA = [["raptor", 1], ["esque", 1], ["compi", 2], ["ptero", 3], ["satiro", 4], ["trike", 5], ["mama", 6], ["hoplita", 7], ["sombra", 8], ["dilofo", 9], ["arpia", 10], ["brujo", 11], ["gorgona", 13], ["diplo", 15], ["mino", 17]];
export function olaInf(w, vias, sem = 1) {
  const r = semilla(w * 7717 + sem * 101), hay = ENTRA.filter(([, d]) => w >= d).map(([k]) => k), nuevo = ENTRA.find(([, d]) => d === w && w > 1)?.[0], bolsa = (7 + Math.min(w, 34) * 2.300) * (w % 5 === 0 ? 1.300 : 1), g = []; let at = 0;
  const mete = (k, parte, junto, extra = {}) => { const n = clamp(Math.round((bolsa * parte) / PESO[k]), 1, 34), cada = clamp((junto ? 0.42 : 0.85) * Math.sqrt(PESO[k]), 0.28, 2.200); g.push({ k, n, cada, at, via: vias > 1 ? (g.length + w) % vias : 0, ...extra }); at += n * cada * (junto ? 0.5 : 0.65) + 1; }, uno = () => hay[(r() * hay.length) | 0];
  if (w % 10 === 0) { g.push({ k: (w / 10) % 2 ? "rex" : "medusa", n: 1 + (w >= 40), cada: 9, at: 2, via: 0, jefe: 1 }); at = 6; mete(uno(), 0.45, true); } else { if (nuevo) mete(nuevo, 0.4); mete(uno(), 0.45, r() < 0.4); mete(uno(), 0.35, r() < 0.4); if (w > 5) mete(uno(), 0.3, true); if (w > 14) mete(uno(), 0.25); }
  if (w % 4 === 3) mete(uno(), 0.22, true, { via: 0, grieta: 0.2 + r() * 0.18 }); return g;
}

// ── Partida ── jugadores: cuántos; yo: cuál soy. En equipo manda un móvil y los demás son su espejo (espejo = true)
export function torreverso({ nivel, dif = 0, jugadores = 1, yo = 0, torres, semana }, hook = {}) {
  const N = nivelDe(nivel, semana), D = DIF[dif], rnd = semilla(nivel * 31 + 7), fire = (k, ...a) => { if (!hook.mudo) hook[k]?.(...a); };
  const S = { nivel, dif, t: 0, w: 0, olas: N.olas, vidas: MAXV, foes: [], towers: [], shots: [], guards: [], cola: [], rest: 0, puntos: 0, bajas: 0, fin: 0, ps: Array.from({ length: jugadores }, () => ({ cash: Math.round(N.dinero * D.cash * (jugadores > 1 ? 0.8 : 1)) })), torres: torres || CLAVES, ids: 0, pag: 0, ronda: 0, charcos: [], todas: N.inf ? null : oleadas(nivel), yo, espejo: false, N };
  const PARTE = (1 + 0.62 * (jugadores - 1)) / jugadores, hechas = new Map(), grupos = (w) => { if (S.todas) return S.todas[w]; if (!hechas.has(w)) hechas.set(w, olaInf(w + 1, N.caminos.length, N.sem)); return hechas.get(w); };
  // Caminos: puntos cada 6 px, ya con las curvas redondeadas
  const suave = (p) => { const o = []; for (let i = 0; i < p.length; i++) { const [x, y] = p[i]; if (!i || i === p.length - 1) { o.push([x, y]); continue; } const [a, b] = p[i - 1], [c, d] = p[i + 1], R = 34, l1 = hyp(a - x, b - y), l2 = hyp(c - x, d - y), P = [x + ((a - x) / l1) * R, y + ((b - y) / l1) * R], Q = [x + ((c - x) / l2) * R, y + ((d - y) / l2) * R]; for (let k = 0; k <= 8; k++) { const t = k / 8, u = 1 - t; o.push([u * u * P[0] + 2 * u * t * x + t * t * Q[0], u * u * P[1] + 2 * u * t * y + t * t * Q[1]]); } } return o; };
  const traza = (p) => { const s = suave(p), o = [[...s[0], 0, 0]]; let resto = 6; for (let i = 1; i < s.length; i++) { let [ax, ay] = s[i - 1]; const [bx, by] = s[i]; let l = hyp(bx - ax, by - ay); if (!l) continue; const ux = (bx - ax) / l, uy = (by - ay) / l; while (l >= resto) { ax += ux * resto; ay += uy * resto; l -= resto; resto = 6; o.push([ax, ay, ux, uy]); } resto -= l; } o[0][2] = o[1][2]; o[0][3] = o[1][3]; return o; };
  S.vias = N.caminos.map((c) => traza(c.map(([a, b]) => [(a + 0.5) * C, (b + 0.5) * C]))); S.aereas = S.vias.map((v) => traza([v[0].slice(0, 2), v[v.length - 1].slice(0, 2)]));
  const FIN = S.vias[0].at(-1); S.reloj0 = [FIN[0], FIN[1]];
  const viaDe = (e) => (e.q.aire ? S.aereas : S.vias)[e.via], sitio = (e) => { const v = viaDe(e), i = clamp(Math.floor(e.d / 6), 0, v.length - 1), p = v[i], f = e.d / 6 - i; e.x = p[0] + p[2] * f * 6 - p[3] * e.lado; e.y = p[1] + p[3] * f * 6 + p[2] * e.lado; e.ux = p[2]; e.uy = p[3]; };
  // Casillas ocupadas por el camino, el agua o el decorado
  const G = new Uint8Array(COLS * ROWS); for (const v of S.vias) for (const [x, y] of v) for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) { const c = Math.floor(x / C) + a, r = Math.floor(y / C) + b; if (c < 0 || r < 0 || c >= COLS || r >= ROWS) continue; if (Math.abs((c + 0.5) * C - x) < 50 && Math.abs((r + 0.5) * C - y) < 50) G[r * COLS + c] = 1; }
  for (const [c, r, w = 1, h = 1] of N.tapa) for (let a = 0; a < w; a++) for (let b = 0; b < h; b++) if (c + a >= 0 && c + a < COLS && r + b >= 0 && r + b < ROWS) G[(r + b) * COLS + c + a] = 2; { const c = Math.floor(FIN[0] / C), r = Math.floor(FIN[1] / C); for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) if (c + a >= 0 && c + a < COLS && r + b >= 0 && r + b < ROWS && !G[(r + b) * COLS + c + a]) G[(r + b) * COLS + c + a] = 2; }
  S.G = G; S.at = (c, r) => S.towers.find((t) => t.c === c && t.r === r); S.libre = (c, r) => c >= 0 && r >= 0 && c < COLS && r < ROWS && !G[r * COLS + c] && !S.at(c, r);
  S.caja = (x, y) => [Math.floor(x / C), Math.floor(y / C)];
  S.altar = (c, r) => (N.altares || []).some(([a, b]) => a === c && b === r);
  const cerca = (x, y) => { let m = 1e9, o = null; S.vias.forEach((v, k) => { for (let i = 0; i < v.length; i += 2) { const d = hyp(v[i][0] - x, v[i][1] - y); if (d < m) { m = d; o = [v[i][0], v[i][1], k, i * 6]; } } }); return [o, m]; };

  // ── Dinero ──
  S.precio = (k, p = yo) => r5(TORRES[k].cost * (1 + 0.07 * S.towers.filter((t) => t.k === k && t.own === p).length)); S.queda = (k, p = yo) => !TORRES[k].tope || S.towers.filter((t) => t.k === k && t.own === p).length < TORRES[k].tope;
  const cobra = (n, x, y) => { if (S.espejo) return; for (const p of S.ps) p.cash += n * PARTE; fire("oro", Math.round(n * PARTE) || 1, x, y); };
  S.valor = (t) => Math.floor(t.puesto * (S.w ? 0.7 : 1));
  // Los neones y el himno cambian lo que hacen las demás: se recalcula solo al tocar algo
  function luces() { for (const t of S.towers) { t.mas = 1; t.rap = 1; t.lej = 0; t.ve = !!t.s.ve; } for (const n of S.towers) if (n.s.luz || n.s.himno) for (const t of S.towers) if (t !== n && hyp(t.x - n.x, t.y - n.y) <= n.s.range + 8) { if (n.s.luz) { t.mas = Math.max(t.mas, 1 + n.s.luz); t.lej = Math.max(t.lej, n.s.lejos || 0); t.ve = true; } else t.rap = Math.max(t.rap, 1 + n.s.himno); } for (const t of S.towers) { if (S.altar(t.c, t.r)) { t.mas *= 1.35; t.lej += 0.1; } t.range = t.s.range * (1 + t.lej); } }
  S.pon = (k, c, r, p = yo) => { if (!S.torres.includes(k) || !S.libre(c, r) || (!S.gratis && !S.queda(k, p))) return null; const n = S.precio(k, p), P = S.ps[p]; if (!S.gratis && P.cash < n) return null; P.cash -= n; const t = { id: ++S.ids, k, c, r, own: p, x: (c + 0.5) * C, y: (r + 0.5) * C, lv: 1, via: null, puesto: n, cd: 0.2, a: -Math.PI / 2, modo: TORRES[k].fuerte ? "fuerte" : "primero", off: 0, tiros: 0, s: dato(k, 1), bajas: 0, haces: [] }; S.towers.push(t); luces(); if (t.s.guardia) guardia(t); fire("pon", t); return t; };
  S.sube = (t, via, p = yo) => { if (!t || t.own !== p || t.lv >= TOPE) return false; if (t.lv === 3 && !via) return false; const n = subir(t.k, t.lv), P = S.ps[p]; if (!S.gratis && P.cash < n) return false; P.cash -= n; t.puesto += n; if (t.lv === 3) t.via = via; t.lv++; t.s = dato(t.k, t.lv, t.via); luces(); if (t.s.guardia) guardia(t); fire("sube", t); return true; };
  // Fundir dos torres de universos distintos en una
  S.pareja = (t) => { if (!t || t.f || t.lv < 4) return null; for (const [k, f] of Object.entries(FUSIONES)) { const i = f.de.indexOf(t.k); if (i < 0) continue; const o = S.towers.find((z) => z !== t && !z.f && z.own === t.own && z.k === f.de[1 - i] && z.lv > 3 && hyp(z.x - t.x, z.y - t.y) < 200); if (o) return { k, f, o }; } return null; };
  S.funde = (t, p = yo) => { const q = S.pareja(t), P = S.ps[p]; if (!q || t.own !== p || (!S.gratis && P.cash < FUNDIR)) return false; P.cash -= FUNDIR; const o = q.o; S.towers = S.towers.filter((z) => z !== o); S.guards = S.guards.filter((g) => g.t !== o && g.t !== t); for (const e of S.foes) if (e.para?.t === o || e.para?.t === t) e.para = null; t.f = q.k; t.lv = TOPE + 1; t.puesto += o.puesto + FUNDIR; t.bajas += o.bajas; t.s = { ...q.f.s }; t.cd = 0.5; t.haces = []; t.tiros = 0; luces(); if (t.s.guardia) guardia(t); fire("funde", t, o, q.k); return true; };
  S.regala = (a, b, n) => { if (a === b || !S.ps[b] || !(n > 0) || S.ps[a].cash < n) return false; S.ps[a].cash -= n; S.ps[b].cash += n; fire("regala", a, b, n); return true; };
  S.vende = (t, p = yo) => { if (!S.towers.includes(t) || t.own !== p) return; S.ps[p].cash += S.valor(t); S.towers = S.towers.filter((o) => o !== t); S.guards = S.guards.filter((g) => g.t !== t); for (const e of S.foes) if (e.para?.t === t) e.para = null; luces(); fire("vende", t); return true; };
  S.apunta = (t) => { const l = ["primero", "ultimo", "fuerte", "cerca"]; t.modo = l[(l.indexOf(t.modo) + 1) % 4]; return t.modo; };

  // ── Porteros ──
  function guardia(t, x, y) {
    if (x !== undefined) { t.rx = x; t.ry = y; } if (t.rx === undefined) { const [p] = cerca(t.x, t.y); t.rx = p[0]; t.ry = p[1]; }
    const mios = S.guards.filter((g) => g.t === t); for (let i = mios.length; i < t.s.guardia; i++) { const g = { t, i, x: t.x, y: t.y, hp: t.s.hp, max: t.s.hp, cd: 0, dead: 0, mv: 0, a: 0 }; S.guards.push(g); mios.push(g); }
    mios.forEach((g, i) => { const k = g.hp / g.max; g.max = t.s.hp; if (!g.dead) g.hp = t.s.hp * k; const a = (i / mios.length) * 6.283 + 0.5; g.hx = t.rx + Math.cos(a) * 17; g.hy = t.ry + Math.sin(a) * 13; });
  }
  S.manda = (t, x, y) => { const [p, m] = cerca(x, y); if (!p || m > 60 || hyp(p[0] - t.x, p[1] - t.y) > t.range + 30) return false; for (const e of S.foes) if (e.para?.t === t) e.para = null; guardia(t, p[0], p[1]); fire("manda", t); return true; };

  // ── Héroe ──
  const P0 = S.vias[0][Math.max(0, S.vias[0].length - 26)]; S.CD = { q: 20, w: 45 };
  S.heroes = S.ps.map((_, i) => ({ heroe: 1, own: i, x: P0[0] + (i % 2) * 26 - (i > 1 ? 13 : 0), y: P0[1] + (i > 1 ? 24 : 0), tx: null, hp: 240, max: 240, lv: 1, xp: 0, cd: 0, a: -1.570, mv: 0, dead: 0, q: 0, w: 0, ph: 0, tiro: 0 })); S.heroe = S.heroes[yo];
  S.mueve = (x, y, p = yo) => { const h = S.heroes[p]; if (h.dead) return false; h.tx = clamp(x, 14, W - 14); h.ty = clamp(y, 20, H - 10); for (const e of S.foes) if (e.para === h) e.para = null; return true; };
  S.poder = (k, p = yo) => {
    const h = S.heroes[p]; if (h.dead || (h[k] > 0 && !S.gratis) || S.fin) return false; h[k] = S.CD[k];
    if (k === "q") { const R = 135; for (const e of [...S.foes]) if (hyp(e.x - h.x, e.y - h.y) < R + e.q.r) { dano(e, (55 + 28 * h.lv) * (1 + Math.min(S.w, 30) * 0.05), "exp", { hero: h }); aturde(e, 1.600); } fire("confeti", h.x, h.y, R); }
    else { S.ronda = 7; fire("ronda", p); } return true;
  };
  const xp = (n, h) => { h.xp += n; while (h.lv < 10 && h.xp >= 40 * h.lv * h.lv) { h.xp -= 40 * h.lv * h.lv; h.lv++; h.max = 240 + (h.lv - 1) * 70; h.hp = h.max; fire("nivelHeroe", h.lv, h.own); } }, junto = (x, y, d) => S.heroes.some((h) => !h.dead && hyp(x - h.x, y - h.y) < d);

  // ── Golpes ──
  const visto = (e) => !e.q.oculto || e.visto > 0;
  const aturde = (e, t) => { if (e.q.jefe) t *= 0.25; if ((e.inmune || 0) > 0) return; e.stun = Math.max(e.stun, t); };
  const hiela = (e, t) => { if (e.q.jefe) t *= 0.2; if (e.hcd > 0) return; e.ice = t; e.hcd = t + 2.2; fire("hielo", e); };
  function dano(e, d, tipo, o = {}) {
    if (e.dead || e.d < 0) return 0; const arm = (e.q.arm || 0) * (1 - (e.blandoT > 0 ? e.blando : 0)); if (tipo === "fis" && !o.rompe) d *= 1 - arm; else if (tipo === "exp") d *= 1 - arm * 0.5;
    if (e.q.jefe && o.jefe) d *= o.jefe; if (tipo === "ele" && e.moja > 0) { d *= 1.6; if (e.ccd <= 0) { e.ccd = 1.6; aturde(e, 0.45); fire("combo", "corto", e); } } if (tipo === "exp" && e.ice > 0) { d *= 2; e.ice = 0; fire("combo", "anicos", e); }
    if (e.escudo > 0) { const k = Math.min(e.escudo, d); e.escudo -= k; d -= k; if (e.escudo <= 0) fire("sinEscudo", e); }
    e.hp = S.espejo ? Math.max(Math.min(e.hp, e.max * 0.02), e.hp - d) : e.hp - d; e.hit = 0.1; if (!o.quieto) fire("golpe", e, d, tipo, o.crit); if (o.t) o.t.hecho = (o.t.hecho || 0) + d; if (S.espejo) return d; if (o.t?.s.remata && !e.q.jefe && e.hp > 0 && e.hp < e.max * o.t.s.remata) { e.hp = 0; fire("remate", e); } if (e.hp <= 0) muere(e, o); return d;
  }
  function muere(e, o = {}) {
    if (e.q.vuelve && !e.volvio && !(e.burn > 0) && o.t?.s.tipo !== "luz") { e.volvio = 1; e.hp = e.max * 0.4; e.stun = 1.6; e.inmune = 1.6; e.monton = 1.6; e.burn = 0; if (e.para) e.para = null; fire("huesos", e); return; }
    e.dead = 1; S.bajas++; const q = e.q; let pay = q.pay * (o.t?.s.cobra || 1); let fel = 0; for (const n of S.towers) if (n.s.feliz && hyp(n.x - e.x, n.y - e.y) < n.range + 10) fel = Math.max(fel, n.s.feliz); pay = Math.round(pay * (1 + fel)); cobra(pay, e.x, e.y); S.puntos += Math.round(q.pay * 2 * (1 + dif * 0.5)); if (o.t) o.t.bajas++; for (const h of S.heroes) if (o.hero === h || (!h.dead && hyp(e.x - h.x, e.y - h.y) < 200)) xp(q.pay * 0.8, h);
    if (e.para) e.para = null; if (q.parte) for (let i = 0; i < q.parte; i++) nace("cria", e.via, e.d - 14 + i * 13, e.fuerza); if (e.burn > 0 && e.bcon) for (const z of S.foes) if (!z.dead && !z.q.aire && z !== e && hyp(z.x - e.x, z.y - e.y) < e.bcon) { quema(z, e.bdps, 3, e.bcon * 0.92, e.bt); fire("prende", z); }
    fire("muere", e, o);
  }
  // El volcán escupe una roca cada poco: avisa, cae y deja lava. Daña a los enemigos y para las torres que pille
  let prox = 22; function volcan(dt) { if (!S.espejo && S.activa && S.w > 1 && (prox -= dt) <= 0) { prox = 26 + rnd() * 14; const v = S.vias[(rnd() * S.vias.length) | 0], p = v[Math.floor(v.length * (0.2 + rnd() * 0.6))], c = { x: p[0] + (rnd() - 0.5) * 50, y: p[1] + (rnd() - 0.5) * 50, r: 66, warn: 3.2, t: 7 }; S.charcos.push(c); fire("aviso", c); } for (const c of S.charcos) { if (c.warn > 0) { c.warn -= dt; if (c.warn <= 0) { fire("meteoro", c); for (const e of [...S.foes]) if (!e.dead && !e.q.aire && hyp(e.x - c.x, e.y - c.y) < c.r + e.q.r) { dano(e, e.max * (e.q.jefe ? 0.04 : 0.35), "fue"); } for (const t of S.towers) if (hyp(t.x - c.x, t.y - c.y) < c.r) t.off = Math.max(t.off, 4); } } else { c.t -= dt; for (const e of [...S.foes]) if (!e.dead && !e.q.aire && hyp(e.x - c.x, e.y - c.y) < c.r) dano(e, e.max * (e.q.jefe ? 0.004 : 0.07) * dt, "fue", { quieto: 1 }); } } S.charcos = S.charcos.filter((c) => c.t > 0); }
  const quema = (e, dps, t, con, tw) => { if (e.moja > 0) { e.moja = Math.max(0, e.moja - 0.6); return; } e.burn = Math.max(e.burn, t); e.bdps = Math.max(e.bdps * (e.burn > 0 ? 1 : 0), dps); e.bcon = con || 0; e.bt = tw; };
  const moja = (e, t) => { e.moja = Math.max(e.moja, t); if (e.burn > 0) { e.burn = 0; fire("vapor", e); } };
  const frena = (e, s, t) => { if (e.q.jefe) s *= 0.45; e.slow = Math.max(e.slowT > 0 ? e.slow : 0, s); e.slowT = Math.max(e.slowT, t); if (e.moja > 0) hiela(e, 1.3); };

  function nace(k, via, d = 0, f = 1, ya) { if (S.espejo && !ya) return null; const q = BICHOS[k], hp = q.hp * f, e = { id: ++S.ids, k, q, via, d, fuerza: f, monton: 0, lado: q.jefe ? 0 : (rnd() - 0.5) * 22, hp, max: hp, stun: 0, ice: 0, hcd: 0, ccd: 0, slow: 0, slowT: 0, burn: 0, bdps: 0, moja: 0, blando: 0, blandoT: 0, visto: 0, hit: 0, para: null, act: 3 + rnd() * 2, ph: rnd() * 6, escudo: 0, bt2: 0 }; sitio(e); S.foes.push(e); if (ya !== 2) fire("nace", e); return e; }
  S.nace = nace;
  const vida = () => N.fuerza[1] * D.hp * (1 + 0.62 * (jugadores - 1)) * (N.inf ? 1.115 : 1.125) ** (S.w - 1);
  S.sig = () => grupos(S.w); S.puede = () => !S.fin && S.w < N.olas && (!S.w || S.rest > 0);
  S.llama = () => { if (S.espejo || !S.puede()) return false; const extra = S.w && S.rest > 0 ? Math.round(S.rest * 1.4) : 0; if (extra) cobra(extra); S.w++; S.rest = 0; const f = vida(); for (const g of grupos(S.w - 1)) for (let i = 0; i < g.n; i++) S.cola.push({ k: g.k, via: g.via, gr: g.grieta, uno: !i, t: g.at + i * g.cada, f: g.jefe ? (N.inf ? f * 0.55 : f / 1.125 ** (S.w - 1) * (1 + S.w * 0.035)) : f }); S.cola.sort((a, b) => a.t - b.t); S.reloj = 0; S.cobrada = false; S.activa = true; fire("ola", S.w, extra); return true; };

  // ── Torres ──
  const mejor = (t, range, ok = () => true) => { let m = -1e9, o = null; for (const e of S.foes) { if (e.dead || e.d < 4 || (e.q.aire && !t.s.aire) || (!visto(e) && !t.ve) || !ok(e)) continue; const d = hyp(e.x - t.x, e.y - t.y); if (d > range + e.q.r * 0.5) continue; const v = t.modo === "ultimo" ? -e.d : t.modo === "fuerte" ? e.hp + e.d * 1e-4 : t.modo === "cerca" ? -d : e.d - viaDe(e).length * 6; if (v > m) { m = v; o = e; } } return o; };
  const zona = (x, y, r, f, aire = true) => { for (const e of [...S.foes]) if (!e.dead && e.d >= 0 && (aire || !e.q.aire) && hyp(e.x - x, e.y - y) < r + e.q.r * 0.6) f(e); };
  function dispara(t, dt) {
    const s = t.s; if (t.off > 0) { t.off -= dt; t.haces = []; return; } if (t.kick > 0) t.kick -= dt * 5; if (s.guardia || !s.dmg) return;
    const rap = t.rap * (S.ronda > 0 ? 1.5 : 1), D1 = s.dmg * t.mas;
    if (s.haz !== undefined) { // Bola de disco: rayos fijos que suben
      const quiero = Math.max(1, s.haz); t.haces = t.haces.filter((h) => !h.e.dead && hyp(h.e.x - t.x, h.e.y - t.y) < t.range + 14); if (t.haces.length > quiero) t.haces.length = quiero; while (t.haces.length < quiero) { const e = mejor(t, t.range, (e) => !t.haces.some((h) => h.e === e)); if (!e) break; t.haces.push({ e, t: 0 }); }
      t.cd -= dt * rap; const da = t.cd <= 0; if (da) t.cd = s.rate; for (const h of t.haces) { h.t += dt; if (da) dano(h.e, D1 * s.rate * (1 + Math.min(1, h.t / (s.sube > 5 ? 6 : 3)) * s.sube), "luz", { t, quieto: 1 }); if (da && s.quema && !h.e.dead) quema(h.e, s.quema, 2, 0, t); } if (t.haces.length && da) fire("haz", t); return;
    }
    if ((t.cd -= dt * rap) > 0) return;
    if (s.nube) { let n = 0; zona(t.x, t.y, t.range, (e) => { n++; dano(e, D1, "hie", { t, quieto: 1 }); if (s.moja) moja(e, s.moja); frena(e, s.slow, 0.8); }); if (n) fire("graniza", t); t.cd = s.rate; return; }
    if (s.pulso) { let n = 0; for (const e of S.foes) if (!e.dead && e.d > 4 && hyp(e.x - t.x, e.y - t.y) < t.range) { n = 1; break; } if (!n) return; t.tiros++; const g = s.graves && t.tiros % 3 === 0; zona(t.x, t.y, t.range, (e) => { dano(e, D1, s.tipo, { t, quieto: 1 }); e.visto = Math.max(e.visto, 2.5); if (g) aturde(e, s.graves); }); t.cd = s.rate; t.kick = 1; fire("pulso", t, g); return; }
    const e = mejor(t, t.range); if (!e) { t.carga = 0; return; } t.a = Math.atan2(e.y - t.y, e.x - t.x); t.cd = s.rate; t.kick = 1; t.tiros++;
    if (t.f === "cazadora") { const l = S.foes.filter((z) => !z.dead && z.d > 4 && (visto(z) || t.ve) && hyp(z.x - t.x, z.y - t.y) < t.range).sort((a, b) => b.hp - a.hp).slice(0, s.multi); for (const z of l) { dano(z, D1, "fis", { t, rompe: 1, jefe: s.jefe }); fire("mirilla", t, z); } }
    else if (t.k === "hondero") { const l = [e]; if (s.multi) { const o = S.foes.filter((z) => z !== e && !z.dead && z.d > 4 && (visto(z) || t.ve) && hyp(z.x - t.x, z.y - t.y) < t.range).sort((a, b) => b.d - a.d); while (l.length < s.multi) l.push(o[l.length - 1] || e); } l.forEach((z, i) => S.shots.push({ k: "hondero", t, x: t.x, y: t.y - 26, e: z, sp: 520, d: D1, n: i, cr: rnd() < (s.crit || 0) })); }
    else if (t.k === "mamut" && !t.f) S.shots.push({ k: "nieve", t, x: t.x, y: t.y - 24, e, sp: 380, d: D1, hi: s.hiela && t.tiros % s.hiela === 0 });
    else if (t.k === "rocas" || t.f === "oro") { const T = clamp(hyp(e.x - t.x, e.y - t.y) / 330, 0.3, 0.75), v = e.stun > 0 || e.ice > 0 || e.para ? 0 : e.vel || 0; const x = e.x + e.ux * v * T, y = e.y + e.uy * v * T; S.shots.push({ k: "petardo", t, x: t.x, y: t.y - 26, x0: t.x, y0: t.y - 26, tx: x, ty: y, T, l: 0, d: D1 }); }
    else if (t.k === "artemis") { const r = dano(e, D1, "fis", { t, rompe: s.rompe, jefe: s.jefe }); fire("mirilla", t, e, r); }
    else if (t.k === "zeus") {
      if (s.carga) { t.carga = t.cual === e ? Math.min(1, (t.carga || 0) + 0.07) : 0; t.cual = e; dano(e, D1 * s.rate * (1 + t.carga * s.carga), "ele", { t, quieto: 1 }); fire("arco", t, [e], 1); }
      else { const l = [e]; let z = e; while (l.length < s.salta) { let m = 118, o = null; for (const q of S.foes) if (!q.dead && q.d > 0 && !l.includes(q) && (visto(q) || t.ve)) { const d = hyp(q.x - z.x, q.y - z.y); if (d < m) { m = d; o = q; } } if (!o) break; l.push(o); z = o; } fire("arco", t, l, 0); l.forEach((q, i) => dano(q, D1 * 0.88 ** i, "ele", { t })); }
    }
    else if (t.k === "posei") { fire("chorro", t, e); zona(e.x, e.y, 26, (z) => { dano(z, D1, "agua", { t, quieto: 1 }); moja(z, s.moja); if (s.empuja && !z.q.jefe && !z.para) z.d = Math.max(0, z.d - s.empuja * (z.q.r > 20 ? 0.35 : 1)); if (s.ablanda) { z.blando = s.ablanda; z.blandoT = 3; } if (s.slow) { z.slow = Math.max(z.slowT > 0 ? z.slow : 0, s.slow); z.slowT = 1.2; } }); }
    else if (t.k === "hoguera") { fire("llama", t); for (const z of [...S.foes]) { if (z.dead || z.q.aire || z.d < 0) continue; const d = hyp(z.x - t.x, z.y - t.y); if (d > t.range + z.q.r * 0.5) continue; let b = Math.atan2(z.y - t.y, z.x - t.x) - t.a; b = Math.atan2(Math.sin(b), Math.cos(b)); if (Math.abs(b) > s.cono && d > 40) continue; dano(z, D1, "fue", { t, quieto: 1 }); if (!z.dead) quema(z, s.quema * t.mas, 2.6 * (s.quema > 60 ? 1.6 : 1), s.contagia, t); } }
  }
  function vuela(b, dt) {
    if (b.k === "petardo" || b.k === "hijo") { b.l += dt; const q = Math.min(1, b.l / b.T); b.x = b.x0 + (b.tx - b.x0) * q; b.y = b.y0 + (b.ty - b.y0) * q; b.z = Math.sin(q * Math.PI) * (b.k === "hijo" ? 30 : 70); if (q < 1) return true; const s = b.t.s, r = b.k === "hijo" ? 38 : s.splash; fire("bum", b.tx, b.ty, r, b.k === "hijo", s.aturde); zona(b.tx, b.ty, r, (e) => { dano(e, b.d, "exp", { t: b.t }); if (s.aturde) aturde(e, s.aturde); }, false); if (b.k === "petardo" && s.racimo) for (let i = 0; i < s.racimo; i++) { const a = (i / s.racimo) * 6.283 + rnd(), R = 34 + rnd() * 34; S.shots.push({ k: "hijo", t: b.t, x: b.tx, y: b.ty, x0: b.tx, y0: b.ty, tx: b.tx + Math.cos(a) * R, ty: b.ty + Math.sin(a) * R, T: 0.35 + rnd() * 0.2, l: 0, d: b.d * 0.45 }); } return false; }
    const e = b.e; if (!e.dead) { b.tx = e.x; b.ty = e.y - (e.q.aire ? 34 : 10); } else if (b.tx === undefined) return false; const dx = b.tx - b.x, dy = b.ty - b.y, d = hyp(dx, dy), v = b.sp * dt; b.a = Math.atan2(dy, dx); if (d > v) { b.x += (dx / d) * v; b.y += (dy / d) * v; return true; }
    if (b.k === "hondero" || b.k === "heroe") { if (!e.dead) dano(e, b.d * (b.cr ? 3 : 1), "fis", { t: b.t, crit: b.cr, hero: b.h }); return false; }
    const s = b.t.s; fire("escarcha", b.tx, b.ty, s.splash, b.hi); zona(b.tx, b.ty, s.splash, (z) => { dano(z, b.d, "hie", { t: b.t, quieto: 1 }); frena(z, s.slow, 1.8); if (b.hi) hiela(z, 1.5); }); return false;
  }

  // ── Un paso ──
  S.step = (dt) => {
    if (S.fin) return; S.t += dt; if (S.ronda > 0) S.ronda -= dt; if (S.grieta && (S.grieta.t -= dt) <= 0) S.grieta = null; if (!N.zona) volcan(dt);
    if (S.espejo) { S.reloj += dt; if (S.rest > 0) S.rest = Math.max(0.01, S.rest - dt); } else if (S.activa) { S.reloj += dt; while (S.cola.length && S.cola[0].t <= S.reloj) { const q = S.cola.shift(), d = q.gr ? q.gr * S.vias[q.via].length * 6 : 0; if (q.gr) { const p = S.vias[q.via][Math.floor(d / 6)]; if (q.uno) fire("grieta", p[0], p[1]); S.grieta = { x: p[0], y: p[1], t: 2.2 }; } nace(q.k, q.via, d, q.f); } if (!S.cola.length && !S.foes.length) { S.activa = false; } }
    if (!S.espejo && S.w && !S.cola.length && !S.cobrada) { // Con todos fuera ya se puede llamar a la siguiente; la paga llega al limpiar
      if (S.w < N.olas && S.rest <= 0 && S.previa !== S.w) { S.rest = 32; S.previa = S.w; } if (!S.foes.length) { S.cobrada = true; while (S.pag < S.w) paga(++S.pag); if (S.w >= N.olas) return gana(); }
    }
    if (!S.espejo && S.rest > 0 && S.previa === S.w) { S.rest -= dt; if (S.rest <= 0) { S.rest = 0.001; S.llama(); } }
    for (const e of S.foes) mueveBicho(e, dt); S.foes = S.foes.filter((e) => !e.dead); if (S.fin) return;
    for (const t of S.towers) dispara(t, dt); S.shots = S.shots.filter((b) => vuela(b, dt)); for (const g of S.guards) portero(g, dt); for (const h of S.heroes) heroe(h, dt); S.foes = S.foes.filter((e) => !e.dead);
  };
  function paga(w) { let n = 28 + w * 6; for (const t of S.towers) if (t.k === "midas") { let g = t.s.gordo ? (rnd() < 0.35 ? 0 : rnd() < 0.18 ? t.s.gordo * 2.5 : t.s.gordo * (0.5 + rnd() * 0.7)) : t.s.paga; if (t.s.interes) g += Math.min(160, S.ps[t.own].cash * t.s.interes); g = Math.round(g); if (g) S.ps[t.own].cash += g; fire("premio", t, g); } cobra(n); S.puntos += 15 * w; fire("limpia", w, Math.round(n * PARTE)); }
  function gana() { S.fin = 1; S.estrellas = S.vidas >= MAXV - 2 ? 3 : S.vidas >= 10 ? 2 : 1; S.puntos += S.vidas * 25 * (1 + dif * 0.5) | 0; fire("gana", S.estrellas); }
  function mueveBicho(e, dt) {
    const q = e.q; if (e.dead) return; for (const k of ["hit", "hcd", "ccd", "slowT", "blandoT", "visto", "moja", "inmune"]) if (e[k] > 0) e[k] -= dt; e.ph += dt;
    if (e.burn > 0) { e.burn -= dt; dano(e, e.bdps * dt, "fue", { t: e.bt, quieto: 1 }); if (e.dead) return; } if (q.regen && e.hp < e.max && !(e.burn > 0)) e.hp = Math.min(e.max, e.hp + e.max * q.regen * dt);
    if (q.oculto && junto(e.x, e.y, 120)) e.visto = Math.max(e.visto, 0.3); if (q.oculto) for (const t of S.towers) if (t.s.ve && hyp(e.x - t.x, e.y - t.y) < t.range) { e.visto = Math.max(e.visto, 0.3); break; }
    if (e.stun > 0) { e.stun -= dt; if (e.monton > 0) e.monton -= dt; e.vel = 0; return; } if (e.ice > 0) { e.ice -= dt; e.vel = 0; return; }
    if (!S.espejo && (e.act -= dt) <= 0) acto(e);
    if (e.para) { const g = e.para, vivo = !g.dead; if (!vivo || hyp(g.x - e.x, g.y - e.y) > 46 + q.r) e.para = null; else { e.vel = 0; if ((e.gcd = (e.gcd || 0) - dt) <= 0) { e.gcd = 0.9; const d = (q.jefe ? 90 : 5 + q.r * 0.55) * Math.sqrt(e.fuerza); e.pega = 0.25; if (g.heroe) { g.hit = 0.15; if (!S.espejo && (g.hp -= d * 0.7) <= 0) { g.hp = 0; g.dead = 14; g.tx = null; fire("caeHeroe", g.own); } } else { g.hp = Math.max(S.espejo ? 1 : -9, g.hp - d); g.hit = 0.15; if (g.hp <= 0) { g.dead = 9; fire("caePortero", g); } } } if (e.pega > 0) e.pega -= dt; return; } }
    if (e.monton > 0) e.monton -= dt; const v = q.sp * (e.slowT > 0 ? 1 - e.slow : 1) * (q.embiste && e.hp < e.max * 0.5 ? 2.3 : 1); e.vel = v; e.d += v * dt; sitio(e); if (S.espejo) e.d = Math.min(e.d, (viaDe(e).length - 1) * 6 - 2); if (e.d >= (viaDe(e).length - 1) * 6) { e.dead = 1; e.fuga = 1; S.vidas = Math.max(0, S.vidas - (q.hurt || 1)); fire("fuga", e); if (S.vidas <= 0 && !S.fin) { S.fin = -1; S.estrellas = 0; fire("pierde"); } }
  }
  function acto(e) {
    const q = e.q; if (q.cura) { e.act = 2.4; let n = 0; for (const z of S.foes) if (z !== e && !z.dead && z.hp < z.max && hyp(z.x - e.x, z.y - e.y) < 95) { z.hp = Math.min(z.max, z.hp + z.max * (z.q.jefe ? 0.01 : 0.13)); n++; } if (n) fire("cura", e); }
    else if (q.grapa) { e.act = 5.5; let m = 170, o = null; for (const t of S.towers) { const d = hyp(t.x - e.x, t.y - e.y); if (d < m && !(t.off > 0)) { m = d; o = t; } } if (o) { o.off = 2.6; fire("grapa", e, o); } }
    else if (e.k === "rex") { e.act = 8; const l = S.towers.filter((t) => hyp(t.x - e.x, t.y - e.y) < 165); for (const t of l) t.off = 3; fire("corte", e, l); if (e.hp < e.max * 0.6 && !e.mitad) { e.mitad = 1; for (let i = 0; i < 6; i++) nace("compi", e.via, Math.max(0, e.d - 20 - i * 16), e.fuerza); } }
    else if (e.k === "medusa") { e.act = 11; e.escudo = e.max * 0.09; e.esc0 = e.escudo; fire("escudo", e); const l = S.towers.filter((t) => hyp(t.x - e.x, t.y - e.y) < 150).slice(0, 4); for (const t of l) t.off = 2.8; if (l.length) fire("mirada", e, l); for (let i = 0; i < 2; i++) nace("arpia", 0, Math.max(0, S.aereas[0].length * 6 * 0.35 - i * 26), e.fuerza); }
    else e.act = 99;
  }
  function portero(g, dt) {
    const t = g.t, s = t.s; if (g.hit > 0) g.hit -= dt; if (g.dead > 0) { g.dead -= dt; if (g.dead <= 0) { g.dead = 0; g.hp = g.max; g.x = t.x; g.y = t.y; } return; }
    const cap = s.dobla || 1; let mios = S.foes.filter((e) => e.para === g); if (mios.length < cap && t.off <= 0) for (const e of S.foes) { if (e.para || e.dead || e.q.aire || e.q.libre || e.q.oculto && e.visto <= 0 || e.d < 10) continue; if (hyp(e.x - t.rx, e.y - t.ry) < 62 && hyp(e.x - g.x, e.y - g.y) < 90) { e.para = g; mios.push(e); if (mios.length >= cap) break; } }
    const z = mios[0], [x, y] = z ? [z.x + z.ux * (z.q.r + 12) + (g.i - 1) * 3, z.y + z.uy * (z.q.r + 12) + (g.i - 1) * 9] : [g.hx, g.hy]; anda(g, x, y, 105, dt); if (!z) { g.hp = Math.min(g.max, g.hp + g.max * 0.06 * dt); return; } g.a = Math.atan2(z.y - g.y, z.x - g.x);
    if ((g.cd -= dt * t.rap * (S.ronda > 0 ? 1.5 : 1)) <= 0 && hyp(z.x - g.x, z.y - g.y) < z.q.r + 34) { g.cd = s.rate; g.pega = 0.22; dano(z, s.dmg * t.mas, "fis", { t }); fire("punetazo", g, z); } if (g.pega > 0) g.pega -= dt;
  }
  function anda(o, x, y, v, dt) { const dx = x - o.x, dy = y - o.y, d = hyp(dx, dy); o.mv = 0; if (d < 2) return true; const k = Math.min(1, (v * dt) / d); o.x += dx * k; o.y += dy * k; if (d > 4) { o.mv = 1; o.a = Math.atan2(dy, dx); o.ph = (o.ph || 0) + dt * 9; } return k >= 1; }
  function heroe(h, dt) {
    for (const k of ["q", "w", "hit", "tiro"]) if (h[k] > 0) h[k] -= dt; if (h.dead > 0) { h.dead -= dt; if (h.dead <= 0) { h.dead = 0; h.hp = h.max; fire("vuelveHeroe", h.own); } return; } h.hp = Math.min(h.max, h.hp + h.max * 0.018 * dt);
    if (h.tx !== null) { if (anda(h, h.tx, h.ty, 165, dt)) h.tx = null; } else { h.mv = 0; if (!S.foes.some((e) => e.para === h)) { const e = S.foes.find((e) => !e.para && !e.dead && !e.q.aire && !e.q.libre && e.d > 10 && hyp(e.x - h.x, e.y - h.y) < 36 + e.q.r); if (e) e.para = h; } }
    if ((h.cd -= dt * (S.ronda > 0 ? 1.5 : 1)) > 0) return; let m = 150, o = null; for (const e of S.foes) if (!e.dead && e.d > 2) { const d = hyp(e.x - h.x, e.y - h.y) - (e.para === h ? 200 : 0); if (d < m) { m = d; o = e; } } if (!o) return; h.cd = 0.55; h.tiro = 0.18; if (!h.mv) h.a = Math.atan2(o.y - h.y, o.x - h.x); S.shots.push({ k: "heroe", x: h.x, y: h.y - 24, e: o, sp: 560, d: 13 * (1 + 0.3 * (h.lv - 1)) * (N.inf ? 1 + S.w * 0.06 : 1), t: null, h }); if (h.own === yo) fire("heroeTira");
  }
  // ── En equipo ── lo que hace cada uno se repite en todos los móviles, y cada poco llega una foto de quien lleva la partida
  const D1 = (n) => Math.round(n * 10) / 10, KS = Object.keys(BICHOS);
  S.haz = (p, op) => { const [q, ...a] = op, t = S.towers.find((z) => z.id === a[0]); if (q === "pon") { const o = S.pon(a[0], a[1], a[2], p); if (o && a[3]) o.id = a[3]; return o && ["pon", a[0], a[1], a[2], o.id]; } const ok = q === "sube" ? S.sube(t, a[1], p) : q === "funde" ? S.funde(t, p) : q === "vende" ? S.vende(t, p) : q === "modo" ? t && t.own === p && (S.apunta(t), true) : q === "manda" ? t && t.own === p && S.manda(t, a[1], a[2]) : q === "mueve" ? S.mueve(a[0], a[1], p) : q === "poder" ? S.poder(a[0], p) : q === "llama" ? S.llama() : q === "regala" ? S.regala(p, a[0], a[1]) : false; return ok ? op : null; };
  S.repite = (p, op) => { if (op[0] === "llama" || op[0] === "regala") return; S.gratis = true; try { S.haz(p, op); } finally { S.gratis = false; } };
  S.torreros = () => S.towers.map((t) => [t.id, t.k, t.c, t.r, t.lv, t.via || 0, t.f || 0, t.own, t.modo, t.puesto, t.bajas, t.rx ? Math.round(t.rx) : 0, t.ry ? Math.round(t.ry) : 0]);
  S.foto = () => ({ t: D1(S.t), w: S.w, v: S.vidas, c: S.ps.map((p) => Math.floor(p.cash)), r: D1(S.rest), rl: D1(S.reloj || 0), ac: S.activa ? 1 : 0, pu: S.puntos, b: S.bajas, ro: D1(S.ronda), ch: S.charcos.map((c) => [Math.round(c.x), Math.round(c.y), c.r, D1(c.warn), D1(c.t)]), fi: S.fin, es: S.estrellas || 0, he: S.heroes.map((h) => [Math.round(h.x), Math.round(h.y), Math.ceil(h.hp), h.max, h.lv, D1(h.dead), D1(h.q), D1(h.w)]), of: S.towers.filter((t) => t.off > 0).map((t) => [t.id, D1(t.off)]),
    f: S.foes.filter((e) => !e.dead).map((e) => [e.id, KS.indexOf(e.k), e.via, Math.round(e.d), Math.round(e.lado), Math.ceil(e.hp), Math.ceil(e.max), D1(e.fuerza), D1(e.stun), D1(e.ice), e.slowT > 0 ? D1(e.slow) : 0, D1(Math.max(0, e.moja)), D1(Math.max(0, e.burn)), Math.ceil(e.escudo), D1(Math.max(0, e.monton)), e.para ? 1 : 0]) });
  S.cuadra = (l) => { const hay = new Map(S.towers.map((t) => [t.id, t])); S.gratis = true; const f0 = hook.mudo; hook.mudo = true; try { for (const [id, t] of hay) if (!l.some((q) => q[0] === id && q[1] === t.k)) { S.towers = S.towers.filter((o) => o !== t); S.guards = S.guards.filter((g) => g.t !== t); hay.delete(id); } for (const [id, k, c, r, lv, via, fu, own, modo, puesto, baj, rx, ry] of l) { let t = hay.get(id); if (!t) { t = S.pon(k, c, r, own); if (!t) continue; t.id = id; } if (t.lv !== lv || (t.via || 0) !== via || (t.f || 0) !== fu) { t.lv = lv; t.via = via || null; t.f = fu || undefined; t.s = fu ? { ...FUSIONES[fu].s } : dato(k, lv, t.via); t.haces = []; } if (rx && t.s.guardia && (Math.round(t.rx || 0) !== rx || Math.round(t.ry || 0) !== ry)) guardia(t, rx, ry); else if (t.s.guardia) guardia(t); Object.assign(t, { own, modo, puesto, bajas: baj }); } luces(); } finally { S.gratis = false; hook.mudo = f0; } };
  S.toma = (o) => {
    const w0 = S.w; Object.assign(S, { w: o.w, vidas: o.v, rest: o.r, activa: !!o.ac, puntos: o.pu, bajas: o.b, ronda: Math.max(o.ro, 0), estrellas: o.es }); if (Math.abs((S.reloj || 0) - o.rl) > 1 || w0 !== o.w) S.reloj = o.rl; o.c.forEach((n, i) => S.ps[i] && (S.ps[i].cash = n)); S.charcos = o.ch.map(([x, y, r, warn, t]) => ({ x, y, r, warn, t }));
    o.he.forEach(([x, y, hp, max, lv, dead, q, w], i) => { const h = S.heroes[i]; if (!h) return; Object.assign(h, { hp, max, lv, q, w }); if (dead !== h.dead) h.dead = dead; const d = hyp(x - h.x, y - h.y); if (d > 90 || dead) { h.x = x; h.y = y; } else if (d > 6 && (i !== yo || h.tx === null)) { h.x += (x - h.x) * 0.25; h.y += (y - h.y) * 0.25; } });
    for (const t of S.towers) if (t.off > 0) t.off = Math.min(t.off, 0.3); for (const [id, off] of o.of) { const t = S.towers.find((z) => z.id === id); if (t) t.off = off; }
    const ya = new Map(S.foes.map((e) => [e.id, e])), sale = []; for (const [id, k, via, d, lado, hp, max, fz, stun, ice, slow, mo, bu, esc, mon, pa] of o.f) { let e = ya.get(id); if (!e) { e = nace(KS[k], via, d, fz, 1); S.foes.pop(); e.id = id; e.lado = lado; } const dd = d - e.d; e.d = Math.abs(dd) > 70 ? d : e.d + dd * 0.3; Object.assign(e, { hp, max, stun, ice, slow: slow || e.slow, slowT: slow ? 0.6 : 0, moja: mo, burn: bu, bdps: 0, bcon: 0, escudo: esc, esc0: Math.max(e.esc0 || 1, esc), monton: mon }); if (mon) e.volvio = 1; if (!pa && e.para && !e.para.heroe) e.para = null; sale.push(e); } S.foes = sale; if (o.fi && !S.fin) { S.fin = o.fi; fire(o.fi > 0 ? "gana" : "pierde", o.es); }
  };
  // Quien llevaba la partida se ha ido: este móvil pasa a llevarla
  S.asume = () => { if (!S.espejo) return; S.espejo = false; S.cola = []; if (S.w) { const f = vida(); for (const g of grupos(S.w - 1)) for (let i = 0; i < g.n; i++) { const t = g.at + i * g.cada; if (S.activa && t > S.reloj) S.cola.push({ k: g.k, via: g.via, gr: g.grieta, uno: !i, t, f }); } S.cola.sort((a, b) => a.t - b.t); S.pag = S.activa || S.foes.length ? S.w - 1 : S.w; S.cobrada = S.pag === S.w; if (S.rest > 0) S.previa = S.w; S.activa = !!(S.cola.length || S.foes.length); } S.ids += 5000; };
  S.alcance = (k, lv = 1, via) => dato(k, lv, via).range; S.cerca = cerca;
  return S;
}
