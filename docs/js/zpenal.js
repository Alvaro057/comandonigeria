// El Penal del Levante: un presidio en un islote, su faro y su secreto
const T = 32;
const ROOMS = [
  { name: "Embarcadero", x: 29, y: 58, w: 24, h: 12 }, { name: "Cuerpo de guardia", x: 2, y: 58, w: 26, h: 12 }, { name: "Almacén de salazones", x: 54, y: 58, w: 28, h: 12 }, { name: "Patio del pozo", x: 25, y: 40, w: 34, h: 17 },
  { name: "Cocina de ranchos", x: 2, y: 40, w: 22, h: 17 }, { name: "Taller de redes", x: 60, y: 40, w: 22, h: 17 }, { name: "Galería de celdas", x: 21, y: 24, w: 42, h: 15 }, { name: "Enfermería", x: 2, y: 24, w: 18, h: 15 },
  { name: "Capilla", x: 64, y: 24, w: 18, h: 15 }, { name: "Aljibe", x: 2, y: 6, w: 24, h: 17 }, { name: "Archivo", x: 27, y: 6, w: 28, h: 17 }, { name: "Faro", x: 56, y: 6, w: 26, h: 17 },
];
export const FUERA = [0, 3, 11];
const DOORS = [
  { a: 0, b: 1, cost: 750, t: [[28, 63], [28, 64]] }, { a: 0, b: 2, cost: 750, t: [[53, 63], [53, 64]] }, { a: 0, b: 3, cost: 1000, t: [[41, 57], [42, 57]] }, { a: 1, b: 4, cost: 1000, t: [[12, 57], [13, 57]] }, { a: 2, b: 5, cost: 1000, t: [[70, 57], [71, 57]] },
  { a: 4, b: 3, cost: 1000, t: [[24, 47], [24, 48]] }, { a: 5, b: 3, cost: 1000, t: [[59, 47], [59, 48]] }, { a: 4, b: 7, cost: 1250, t: [[10, 39], [11, 39]] }, { a: 5, b: 8, cost: 1250, t: [[72, 39], [73, 39]] }, { a: 3, b: 6, cost: 1250, t: [[41, 39], [42, 39]] },
  { a: 7, b: 6, cost: 1250, t: [[20, 30], [20, 31]] }, { a: 8, b: 6, cost: 1250, t: [[63, 30], [63, 31]] }, { a: 7, b: 9, cost: 1500, t: [[10, 23], [11, 23]] }, { a: 8, b: 11, cost: 1500, t: [[72, 23], [73, 23]] }, { a: 6, b: 10, cost: 2000, power: true, t: [[41, 23], [42, 23]] },
  { a: 9, b: 10, cost: 1500, t: [[26, 13], [26, 14]] }, { a: 11, b: 10, cost: 1500, t: [[55, 13], [55, 14]] },
  // Muros que caen solos al llegar a cada acto
  { a: 1, b: 3, cost: 0, acto: 1, t: [[26, 57], [27, 57]] }, { a: 6, b: 11, cost: 0, acto: 2, t: [[61, 23], [62, 23]] },
];
const WINDOWS = [[0, 33, 70, 0, 1], [0, 48, 70, 0, 1], [1, 1, 61, -1, 0], [1, 9, 70, 0, 1], [1, 21, 70, 0, 1], [2, 82, 61, 1, 0], [2, 61, 70, 0, 1], [2, 74, 70, 0, 1], [4, 1, 43, -1, 0], [4, 1, 53, -1, 0], [5, 82, 43, 1, 0], [5, 82, 53, 1, 0], [7, 1, 27, -1, 0], [7, 1, 36, -1, 0], [8, 82, 27, 1, 0], [8, 82, 36, 1, 0], [9, 1, 9, -1, 0], [9, 7, 5, 0, -1], [9, 19, 5, 0, -1], [10, 33, 5, 0, -1], [10, 48, 5, 0, -1], [11, 82, 9, 1, 0], [11, 62, 5, 0, -1], [11, 76, 5, 0, -1]].map(([room, x, y, dx, dy]) => ({ room, x, y, dx, dy }));
const HOLES = [[3, 28, 42], [3, 55, 54], [3, 55, 42], [6, 24, 31], [6, 59, 31], [10, 30, 20], [10, 52, 20], [11, 60, 20]].map(([room, x, y]) => ({ room, x, y }));
const FURN = [
  ["barca", 31, 66, 5, 2], ["barca", 45, 59, 5, 2], ["nasa", 38, 59, 2, 1], ["nasa", 50, 67, 2, 2], ["noray", 40, 69, 1, 1], ["noray", 44, 69, 1, 1], ["bidon", 30, 59, 1, 1], ["bidon", 31, 59, 1, 1], ["rollo", 36, 62, 1, 1], ["rollo", 47, 65, 1, 1],
  ["mesa", 6, 62, 4, 2], ["mesa", 17, 65, 4, 2], ["taquillas", 3, 58, 5, 1, 1], ["taquillas", 20, 58, 5, 1, 1], ["banco", 13, 61, 3, 1], ["estufa", 24, 68, 1, 1, 1], ["bidon", 3, 68, 1, 1],
  ["tina", 57, 60, 3, 2], ["tina", 62, 60, 3, 2], ["tina", 74, 60, 3, 2], ["tina", 57, 66, 3, 2], ["tina", 74, 66, 3, 2], ["barril", 67, 59, 1, 1], ["barril", 68, 59, 1, 1], ["barril", 80, 68, 1, 1], ["barril", 80, 67, 1, 1], ["ganchos", 65, 66, 5, 1],
  ["pozo", 40, 47, 4, 3, 1], ["pilar", 29, 45, 1, 1, 1], ["pilar", 54, 45, 1, 1, 1], ["pilar", 29, 51, 1, 1, 1], ["pilar", 54, 51, 1, 1, 1], ["banco", 33, 41, 3, 1], ["banco", 48, 41, 3, 1], ["banco", 33, 55, 3, 1], ["banco", 48, 55, 3, 1], ["olivo", 35, 50, 1, 1, 1], ["olivo", 49, 45, 1, 1, 1],
  ["fogon", 4, 41, 6, 2, 1], ["fogon", 13, 41, 6, 2, 1], ["mesalarga", 5, 47, 7, 2], ["mesalarga", 14, 51, 7, 2], ["perol", 5, 53, 2, 2], ["saco", 21, 42, 1, 2], ["saco", 3, 50, 1, 1],
  ["telar", 63, 42, 5, 2, 1], ["telar", 73, 42, 5, 2, 1], ["redes", 65, 49, 4, 3], ["redes", 74, 50, 4, 3], ["rollo", 61, 54, 1, 1], ["rollo", 80, 46, 1, 1], ["mesa", 66, 54, 4, 1],
  ...[22, 27, 32, 47, 52, 57].flatMap((x) => [["celda", x, 24, 4, 3, 1], ["celda", x, 36, 4, 3, 1]]), ["pilar", 36, 31, 1, 1, 1], ["pilar", 47, 31, 1, 1, 1], ["banco", 40, 28, 3, 1],
  ["cama", 4, 25, 2, 3], ["cama", 8, 25, 2, 3], ["cama", 15, 25, 2, 3], ["cama", 4, 34, 2, 3], ["cama", 15, 34, 2, 3], ["vitrina", 12, 25, 2, 1, 1], ["camilla", 8, 32, 3, 1],
  ["bancada", 67, 29, 5, 1], ["bancada", 74, 29, 5, 1], ["bancada", 67, 32, 5, 1], ["bancada", 74, 32, 5, 1], ["bancada", 67, 35, 5, 1], ["bancada", 75, 35, 4, 1], ["altar", 71, 24, 4, 2, 1], ["velero", 66, 25, 1, 1], ["velero", 79, 25, 1, 1],
  ["pilar", 7, 11, 1, 1, 1], ["pilar", 14, 11, 1, 1, 1], ["pilar", 21, 11, 1, 1, 1], ["pilar", 7, 17, 1, 1, 1], ["pilar", 21, 17, 1, 1, 1], ["bomba", 13, 16, 3, 2, 1], ["cubo", 4, 7, 1, 1], ["cubo", 23, 20, 1, 1],
  ["estante", 30, 8, 5, 1, 1], ["estante", 30, 12, 5, 1, 1], ["estante", 30, 16, 5, 1, 1], ["estante", 48, 8, 5, 1, 1], ["estante", 48, 12, 5, 1, 1], ["estante", 48, 16, 5, 1, 1], ["mesa", 38, 17, 4, 2], ["cajas", 45, 20, 2, 1], ["cajas", 36, 8, 2, 1],
  ["torre", 66, 9, 6, 5, 1], ["roca", 57, 7, 2, 2], ["roca", 79, 19, 3, 2], ["roca", 58, 18, 2, 2], ["barca", 74, 20, 4, 2], ["rollo", 64, 19, 1, 1], ["banco", 75, 8, 3, 1],
].map(([k, x, y, w, h, tall]) => ({ k, x, y, w, h, tall: !!tall }));
const SPOTS = [
  { k: "gun", id: "recortada", x: 35, y: 57, room: 0 }, { k: "gun", id: "subfusil", x: 1, y: 65, room: 1 }, { k: "gun", id: "fusil", x: 82, y: 65, room: 2 }, { k: "gun", id: "barredora", x: 46, y: 39, room: 3 }, { k: "gun", id: "as", x: 63, y: 34, room: 8 }, { k: "gun", id: "remachadora", x: 79, y: 39, room: 5 },
  { k: "perk", id: "caldo", x: 52, y: 58, room: 0, solid: 1 }, { k: "perk", id: "recarga", x: 2, y: 58, room: 1, solid: 1 }, { k: "perk", id: "correr", x: 81, y: 58, room: 2, solid: 1 }, { k: "perk", id: "vida", x: 25, y: 40, room: 3, solid: 1 }, { k: "perk", id: "gatillo", x: 2, y: 40, room: 4, solid: 1 }, { k: "perk", id: "botin", x: 81, y: 40, room: 5, solid: 1 }, { k: "perk", id: "chispa", x: 2, y: 24, room: 7, solid: 1 }, { k: "perk", id: "ojo", x: 81, y: 24, room: 8, solid: 1 }, { k: "perk", id: "mula", x: 27, y: 6, room: 10, solid: 1 },
  { k: "trap", i: 0, d: 5, x: 24, y: 45, room: 3 }, { k: "trap", i: 1, d: 6, x: 59, y: 45, room: 3 }, { k: "bench", x: 25, y: 62, room: 1, solid: 1 }, { k: "tienda", x: 10, y: 58, w: 2, room: 1, solid: 1 }, { k: "power", x: 69, y: 14, room: 11, solid: 1 }, { k: "up", x: 40, y: 6, w: 2, room: 10, solid: 1 },
  { k: "yunque", x: 70, y: 46, room: 5, solid: 1 }, { k: "buzon", x: 15, y: 58, room: 1, solid: 1 }, { k: "campana", x: 66, y: 37, room: 8, solid: 1 }, { k: "lampara", x: 67, y: 14, room: 11, solid: 1 },
  { k: "box", x: 55, y: 69, w: 2, room: 2, solid: 1 }, { k: "box", x: 14, y: 69, w: 2, room: 1, solid: 1 }, { k: "box", x: 21, y: 56, w: 2, room: 4, solid: 1 }, { k: "box", x: 61, y: 56, w: 2, room: 5, solid: 1 }, { k: "box", x: 12, y: 38, w: 2, room: 7, solid: 1 }, { k: "box", x: 4, y: 22, w: 2, room: 9, solid: 1 }, { k: "box", x: 50, y: 22, w: 2, room: 10, solid: 1 },
];
// El faro: dónde está la lámpara, a qué velocidad gira y hacia dónde cae la capilla
export const LAMPARA = [69 * T, 11.5 * T], GIRO = 0.62, CARTAS = 5, TOQUES = 3, BOMBEO = 40, REDES = 20, PIEZAS = ["El asta", "El cabo", "La punta"], AFORO = [14.5 * T, 19.6 * T];
const VENTANA = Math.atan2(28 * T - LAMPARA[1], 73 * T - LAMPARA[0]);
export const haz = (t) => (((t * GIRO) % (Math.PI * 2)) + Math.PI * 2) % (Math.PI * 2);
const lejos = (a, b) => Math.abs(Math.atan2(Math.sin(a - b), Math.cos(a - b)));
export const enCapilla = (t, m = 0.42) => lejos(haz(t), VENTANA) < m;

// Primero las cartas que nunca salieron. Después la campana, el aljibe, las redes y apagar el faro
function hooks(S, A) {
  const { fire, spawn, glory, live, many, R, T, hyp } = A; Object.assign(S.egg, { carta: null, lleva: -1, ent: 0, toque: 0, agua: 0, redes: 0, arp: [[33, 64, 0], [79, 55, 5], [69, 27, 8]].map(([x, y, room]) => ({ x: x * T, y: y * T, room, got: false })), hay: false }); let sp = 0, ref = 9, fila = 0, ult = 0, ola = 5;
  const E = () => S.egg, posa = () => { const l = [...S.open].filter((r) => r !== 1), q = ROOMS[l[(R() * l.length) | 0] ?? 0]; for (let i = 0; i < 60; i++) { const x = (q.x + 1.5 + R() * (q.w - 3)) * T, y = (q.y + 1.5 + R() * (q.h - 3)) * T; if (!A.at((x / T) | 0, (y / T) | 0)) return { x, y }; } return { x: (q.x + q.w / 2) * T, y: (q.y + q.h / 2) * T }; };
  const suelta = () => { for (const z of S.foes) if (z.fila) { z.fila = 0; z.sp *= 1.5; } fila = 0; fire("revuelta"); };
  return {
    suelta, resume() { const e = E(); e.arp ||= []; if (e.step === 5 && !S.foes.some((z) => z.banca)) e.step = 4; if (e.step === 0 && S.power && !e.carta && e.lleva < 0) e.carta = posa(); if (S.ps.length <= e.lleva) e.lleva = -1; },
    kill(z, crit, o) { const e = E(); if (e.step === 3 && o?.gun === "arpon" && S.roomAt(z.x, z.y) === 0) { e.redes++; fire("pesca", z, e.redes); if (e.redes >= REDES) { e.step = 4; glory(300); fire("redesLlenas"); } } },
    options(L, me, hot) {
      const e = E(); for (const s of S.M.SPOTS) { if (!S.open.has(s.room)) continue; const m = hot(s.x, s.y); if (m > 40) continue;
        if (s.k === "buzon" && e.step === 0 && e.lleva === me.n) L.push({ m: m - 20, key: "carta", txt: "Echar la carta", sub: `${e.ent} de ${CARTAS} enviadas`, cost: 0, go() { e.lleva = -1; e.ent++; fire("carta", s, e.ent); if (e.ent >= CARTAS) { e.step = 1; e.carta = null; glory(150); fire("correo"); } else e.carta = posa(); } });
        if (s.k === "campana" && e.step === 1) L.push({ m: m - 20, key: "campana", txt: "Tocar la campana", sub: "Solo cuando entre la luz del faro", cost: 0, go() { if (S.t - ult < 2.5) return; ult = S.t; const ok = enCapilla(S.t, S.ps.length > 1 ? 0.8 : 0.5); e.toque = ok ? e.toque + 1 : 0; fire("campanada", s, e.toque, ok); if (e.toque >= TOQUES) { e.step = 2; e.agua = 0; glory(200); fire("aljibe"); } } });
        if (s.k === "yunque") { const n = e.arp.filter((p) => p.got).length, tiene = me.guns.some((g) => g.id === "arpon"); if (!e.hay) L.push({ m, key: "yunque", txt: n < 3 ? `Piezas del arpón: ${n} de 3` : "Forjar el arpón", sub: n < 3 ? "Están repartidas por el penal" : "", cost: 0, no: n < 3, go() { if (n < 3) return; e.hay = true; A.give("arpon"); glory(200); fire("arpon", s); } }); else L.push({ m, key: "yunque", txt: tiene ? "Ya llevas el arpón" : "Coger otro arpón", sub: "", cost: tiene ? 0 : 2000, no: tiene, go() { if (tiene || !A.spend(2000)) return; A.give("arpon"); } }); }
        if (s.k === "lampara" && e.step === 4) L.push({ m: m - 20, key: "lampara", txt: "Apagar el faro", sub: "Alguien no va a querer", cost: 0, go() { e.step = 5; glory(300); fire("bet"); const hp = Math.round(A.hpOf(S.round) * 40 * (0.4 + many() * 0.6)); ref = 7; A.foe({ kind: "jefe", boss: "farero", banca: true, x: 69 * T, y: 17.5 * T, hp, max: hp, sp: 58, r: 30, help: 7 }); } }); }
    },
    step(dt) {
      const e = E(), l = live(); if (S.power && e.step === 0 && !e.carta && e.lleva < 0) e.carta = posa(); if (e.lleva >= 0 && !l.some((p) => p.n === e.lleva)) { const p = S.ps[e.lleva]; e.carta = p ? { x: p.x, y: p.y } : posa(); e.lleva = -1; }
      if (e.step === 0 && e.carta) { const p = l.find((p) => hyp(p.x - e.carta.x, p.y - e.carta.y) < 25); if (p) A.as(p, () => { e.lleva = p.n; e.carta = null; fire("cogeCarta", p.x, p.y, e.ent); }); }
      if (S.power) for (const o of e.arp) if (!o.got && S.open.has(o.room)) { const p = l.find((p) => hyp(p.x - o.x, p.y - o.y) < 25); if (p) A.as(p, () => { o.got = true; fire("piezaArpon", o, e.arp.indexOf(o), e.arp.filter((q) => q.got).length); }); }
      // La luz del faro deslumbra a los que pilla fuera
      if (S.power && S.twist?.k !== "apagon" && e.step !== 6) { const h = haz(S.t); for (const z of S.foes) if (!z.dead && z.st === "in" && !z.banca && !z.fila && FUERA.includes(S.roomAt(z.x, z.y)) && lejos(Math.atan2(z.y - LAMPARA[1], z.x - LAMPARA[0]), h) < 0.13) z.ice = Math.max(z.ice || 0, 1.3); }
      // Con temporal, el mar entra por el muelle: se resbala y cada ola echa hacia dentro
      if (S.twist?.k === "temporal") { for (const p of l) if ([0, 2].includes(S.roomAt(p.x, p.y))) p.ice = 0.3; if ((ola -= dt) <= 0) { ola = 6; fire("ola"); for (const p of l) if (S.roomAt(p.x, p.y) === 0 && p.y > 62 * T) A.as(p, () => A.wound(18, null)); for (const z of S.foes) if (!z.dead && S.roomAt(z.x, z.y) === 0) z.ice = Math.max(z.ice || 0, 1.5); } }
      // El recuento: una fila de presos cruza el patio. Si nadie los toca, pasan de largo
      if (S.round >= 4 && S.round % 4 === 0 && fila !== S.round && S.open.has(3) && S.left < S.all * 0.7 && !S.big && !S.foes.some((z) => z.fila)) { fila = S.round; const hp = A.hpOf(S.round) * 1.2; for (let i = 0; i < 8; i++) A.foe({ kind: "normal", fila: i + 1, st: "in", x: (26.5 - i * 0.05) * T, y: 53 * T, fx: -i * 34, hp, max: hp, sp: 74, r: 12, face: 64 + i, act: 9 }); fire("recuento"); }
      { const f = S.foes.filter((z) => z.fila && !z.dead); if (f.length) { for (const z of f) { z.fx += 52 * dt; z.x = Math.max(26.4 * T, 26.4 * T + z.fx); z.y = 53 * T; z.dir = 1; z.wob += z.fx > 0 ? 7 * dt : 0; } if (l.some((p) => f.some((z) => z.fx > 0 && hyp(p.x - z.x, p.y - z.y) < 30))) suelta(); else for (const z of f) if (z.x > 57.6 * T) { z.dead = true; z.pasa = 1; if (f.length === 1) { A.drop(56 * T, 52 * T, ["barra", "doble", "tablas"][(R() * 3) | 0]); fire("recuentoFin"); } } } }
      if (e.step === 2 && S.open.has(9)) { const n = l.filter((p) => hyp(p.x - AFORO[0], p.y - AFORO[1]) < 118).length; if (n) { e.agua = Math.min(BOMBEO, e.agua + dt * (0.8 + n * 0.2)); if ((sp -= dt) <= 0) { sp = 1.5 / (0.7 + many() * 0.3); if (S.foes.length < 20 + many() * 3) spawn(R() < 0.2 ? S.M.fast : "normal"); } if (e.agua >= BOMBEO) { e.step = 3; e.redes = 0; glory(250); fire("vaciado"); } } else e.agua = Math.max(0, e.agua - dt * 0.4); }
      if (e.step === 5 && (ref -= dt) <= 0) { ref = 9; if (S.foes.length < 18 + many() * 4) for (let i = 0; i < 2 + many(); i++) spawn(R() < 0.3 ? S.M.fast : "normal"); }
    },
  };
}
export const PENAL = {
  id: "penal", COLS: 84, ROWS: 72, ROOMS, DOORS, WINDOWS, HOLES, FURN, SPOTS, start: [41, 63], WELL: [69 * T, 16 * T], WHEEL: [41 * T, 63 * T], SOULS: 0, steps: 6, maxQ: 1.3, prize: [69 * T, 17 * T], hooks,
  focos: [1, 2, 4, 5, 6, 7, 8, 9, 10].flatMap((i) => { const r = ROOMS[i], n = Math.max(2, Math.round(r.w / 9)); return Array.from({ length: n }, (_, k) => [(r.x + (k + 0.5) * (r.w / n)) * T, (r.y + (k % 2 ? 0.72 : 0.3) * r.h) * T, 165, 1]); }),
  TURN: ["cabo", "enlutada", "ranchero", "redero", "telegrafista"], TWISTS: ["apagon", "niebla", "temporal", "estampida"], dog: "rata", fast: "fugado", heavy: "guardia", shooter: "cantero",
  out: FUERA, partRooms: [2, 4, 7], shoeRooms: [0, 1, 5], tonicWord: "bebida",
  txt: { power: "Encender el faro", noPower: "Hay que encender el faro", box: "Baúl del contramaestre", trap: "Reja electrificada", turret: "torreta", parts: ["Trípode", "Motor", "Cañón"], bench: "Móntala en el banco del Cuerpo de guardia", dogs: "Las ratas suben de los sótanos", boxGone: "El baúl se va", boxMoved: "El baúl ha cambiado de sitio" },
};
