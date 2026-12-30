// Ztarders: la pantalla de «Has muerto». Quién te mató, de pie sobre ti, y lo que has aguantado
import { $, esc, fmt, calm } from "./ui.js";
import { GENTE, traje, fig } from "./zcuerpo.js";
import { bicho } from "./znavarte.js";
import { cv, sh, ball } from "./ztarte.js";
import { BOSS, GUNS } from "./ztreglas.js";
import { paintGun } from "./zropa.js";
import { lapida } from "./zvestir.js";

const FRASE = {
  casino: ["La casa siempre gana.", "Otro que no sale por la puerta.", "Las luces se apagan. Tú también.", "Ciento cuarenta, y ahora uno más."],
  navidad: ["Uno más para el turno de noche.", "Mañana tu cama seguirá hecha.", "La nieve lo tapa todo.", "Alguien pedirá que vuelvas. No lo hagas."],
  pinaco: ["Quedarás bien en la pared.", "Óleo sobre lienzo. Autor desconocido.", "El museo abre a las diez. Tú, no.", "Alguien ya está preparando tu marco."],
  hotel: ["Su habitación estará siempre lista.", "El ascensor sube. Tú no.", "Nadie ha pedido la cuenta en cien años.", "Han colgado tu llave detrás del mostrador."],
  penal: ["Otro que no recibe visitas.", "La marea se lleva lo que sobra.", "Mañana pasarán lista sin ti.", "Alguien guardará tu carta. No la enviará."],
  metro: ["No va a pasar otro.", "Has perdido el último tren. O te ha cogido.", "Tenga cuidado para no introducir el pie. Ni nada más.", "Alguien recogerá tus cosas en la ventanilla."],
  fuera: ["Te vas por tu propio pie. No todos pueden decirlo.", "Seguirán ahí cuando vuelvas."],
};
const NOMBRE = { normal: ["Un muerto del casino", "Un duende infectado"], crupier: ["Un crupier"], portero: ["Un portero"], cobrador: ["Un cobrador"], perro: ["Un perro"], reno: ["Un reno infectado"], galleta: ["Una galleta"], muneco: ["Un muñeco de nieve"], soldado: ["Un soldado de madera"], rata: ["Una rata"], carterista: ["Un carterista"], vigilante: ["Un vigilante"], musico: ["Un músico"], fugado: ["Un fugado"], guardia: ["Un guardia"], cantero: ["Un cantero"], boceto: ["Un boceto"], armadura: ["Una armadura"], paletero: ["Un pintor"], botones: ["Un botones"], mozo: ["Un mozo de equipajes"], camarera: ["Una camarera"] };
const COMUN = { casino: "normal", navidad: "elfo", metro: "viajero", penal: "preso", pinaco: "retratado", hotel: "huesped" };
// m: { kind, boss, banca, cold }
export const asesino = (m, map) => (!m ? "" : m.tren ? "El tren" : m.cold ? "El frío" : m.boss ? BOSS[m.boss]?.n : m.kind === "jefe" ? (m.banca ? "La Banca" : "El Verdugo") : m.kind === "normal" && map === "metro" ? "Un viajero" : m.kind === "normal" && map === "penal" ? "Un preso" : m.kind === "normal" && map === "pinaco" ? "Un retrato" : m.kind === "normal" && map === "hotel" ? "Un huésped" : m.kind ? (NOMBRE[m.kind]?.[map === "navidad" ? 1 : 0] || NOMBRE[m.kind]?.[0] || "") : m.room != null ? "El gas" : "");
const reloj = (s) => { const h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60); return h ? `${h} h ${m} min` : m ? `${m} min` : `${Math.max(1, Math.round(s))} s`; };

export function finHTML(f) {
  const top = Object.entries(f.tally || {}).sort((a, b) => b[1] - a[1])[0], who = f.muerto ? asesino(f.mato, f.map) : "", L = f.horda ? (f.horda.yo ? (f.horda.gano ? ["No ha salido ninguno.", "El mapa es tuyo."] : ["Se te han escapado.", "Has oído cómo se cerraba la puerta."]) : f.horda.gano ? ["Fuera estaba amaneciendo.", "Nadie va a creeros."] : ["Os ha ganado la horda.", "Tan cerca de la salida."]) : f.muerto ? FRASE[f.map] : f.huido ? ["Nadie va a creerte.", "No mires atrás.", "Se acabó. Por ahora.", "Fuera estaba amaneciendo."] : FRASE.fuera;
  return `<div class="zf-esc"><canvas data-esc aria-hidden="true"></canvas><h1>${f.horda ? (f.horda.gano ? "Habéis ganado" : "Habéis perdido").replace("Habéis", f.horda.yo ? "Has" : "Habéis") : f.muerto ? "Has muerto" : f.huido ? "Has escapado" : "Te retiras"}</h1></div>
    <p class="zf-eq">${L[(f.round * 7 + f.kills) % L.length]}</p>
    <div class="zf-ronda"${f.horda ? " hidden" : ""}><span>${f.hard ? "Pesadilla, ronda" : f.clas ? "Clásico, ronda" : "Ronda"}</span><b>${f.roman}</b></div>
    <dl class="zf-num"><div><dt>Puntos</dt><dd class="total">0</dd></div><div><dt>Zombis</dt><dd>${fmt(f.kills)}</dd></div><div><dt>Mejor racha</dt><dd>${f.best}</dd></div><div><dt>Tiempo</dt><dd>${reloj(f.secs)}</dd></div></dl>
    ${who || top ? `<div class="zf-det">${who ? `<p><span>Te mató</span><b>${esc(who)}</b></p>` : ""}${top ? `<p><span>Tu arma</span><b><img alt="" src="${paintGun(top[0], false, f.camo, 3).toDataURL()}">${esc(GUNS[top[0]].n)}<small>${fmt(top[1])} ${top[1] === 1 ? "baja" : "bajas"}</small></b></p>` : ""}</div>` : ""}`;
}
// La escena: tú en el suelo y quien te ha matado mirando
export function finEscena(box, f) {
  const c = $("[data-esc]", box); if (!c) return; const w = c.clientWidth, h = c.clientHeight, d = Math.min(2.5, devicePixelRatio || 1), nav = f.map === "navidad", g = c.getContext("2d"), t0 = performance.now(), still = calm(), P2 = Math.PI * 2; c.width = w * d; c.height = h * d;
  const X = w / 2, Y = h - 46, k = Math.min(2.1, h / 100), m = f.mato || {}, key = m.cold || m.tren || m.kind === "rata" || m.room != null ? null : m.banca && !m.boss ? "jefe" : m.boss || (m.kind === "normal" ? (COMUN[f.map] || "normal") : m.kind), big = m.boss || m.kind === "jefe" ? 1.420 : 1; let r = (f.round * 31 + f.kills + 7) % 9973; const R = () => (r = (r * 16807 + 3) % 2147483647) / 2147483647;
  const pool = Array.from({ length: 15 }, () => [(R() - 0.5) * 74, (R() - 0.5) * 17, 9 + R() * 17]), flakes = Array.from({ length: 34 }, () => [R(), R(), 0.5 + R()]), rest = [0, 1, 2, 3].map((i) => ({ x: [-0.4, -0.27, 0.29, 0.42][i] * w, y: [-34, -46, -44, -30][i], s: L(i) })); function L(i) { const l = GENTE[COMUN[f.map] || "normal"]; return l[(f.kills + i * 3) % l.length]; }
  const put = (spec, x, y, s, a, o, alpha = 1) => { g.save(); g.globalAlpha = alpha; g.translate(x, y); g.scale(s, s); fig(g, spec, a, o); g.restore(); };
  (function draw(now) {
    if (!c.isConnected) return; const t = Math.max(0, now - t0) / 1000, p = still ? 1 : Math.min(1, t / 1.6), e = 1 - (1 - p) ** 3; g.setTransform(d, 0, 0, d, 0, 0); g.clearRect(0, 0, w, h);
    const l = g.createRadialGradient(X, Y - 8, 6, X, Y - 8, w * 0.56); l.addColorStop(0, nav ? "#5a7c98" : ["metro", "penal", "pinaco", "hotel"].includes(f.map) ? "#4a6a78" : "#7a2a22"); l.addColorStop(0.5, nav ? "#22384a" : ["metro", "penal", "pinaco", "hotel"].includes(f.map) ? "#182a32" : "#30100e"); l.addColorStop(1, "#08050500"); g.globalAlpha = 0.9 + (still ? 0 : Math.sin(t * 9) * 0.03 + Math.sin(t * 2.3) * 0.04); g.fillStyle = l; g.save(); g.translate(0, Y * 0.52); g.scale(1, 0.48); g.fillRect(0, -h, w, h * 3.400); g.restore(); g.globalAlpha = 1;
    if (f.muerto) {
      for (const q of rest) { const s = Math.sin(t * 1.300 + q.x) * 0.06; put(q.s, X + q.x, Y + q.y, k * 0.62, Math.atan2(-q.y, -q.x), { ph: still ? 1 : t * 0.8 + q.x, mv: 0.12, arms: "zombi", roll: s, seed: 3 }, 0.55 * e); }
      if (key === "perro" || key === "galleta" || key === "muneco" || key === "reno" || key === "primer") { if (key !== "perro") { const s0 = cv(56, 18, (q) => { q.fillStyle = "#0006"; q.beginPath(); q.ellipse(28, 9, 26, 8, 0, 0, P2); q.fill(); }); g.save(); g.globalAlpha = e; g.translate(X, Y - 40); g.scale(k * 0.9, k * 0.9); bicho(g, { kind: key === "primer" ? "jefe" : key, boss: key === "primer" ? "primer" : undefined, x: 0, y: 0, wob: 0.5, st: "in", t: 0, hit: 0, bite: 0, act: 9, mode: null, who: { x: 20, y: 20 } }, { t, aura() {}, shade: s0, me: { x: 20, y: 20 }, lite: true }); g.restore(); } }
      else if (key && GENTE[key]) put(GENTE[key][(m.face || 0) % GENTE[key].length], X + 6, Y - 25, k * 0.94 * big, 1.45, { ph: still ? 0 : Math.sin(t * 0.9) * 0.5, mv: 0.15, arms: "quieto", seed: 5, tilt: 0.12 + (still ? 0 : Math.sin(t * 0.7) * 0.05) }, e);
      g.fillStyle = nav ? "#7a1214" : "#5a0a0a"; for (const [x, y, q] of pool) { g.beginPath(); g.ellipse(X + x * e, Y + y * e, q * e, q * 0.4 * e, 0, 0, P2); g.fill(); } g.fillStyle = "#ffffff12"; g.beginPath(); g.ellipse(X - 16, Y - 3, 20 * e, 4 * e, 0, 0, P2); g.fill();
      { const q = Math.max(0, Math.min(1, (t - 0.5) / 0.7)), v = still ? 1 : 1 - (1 - q) ** 3; g.save(); g.beginPath(); g.rect(0, 0, w, Y + 6); g.clip(); lapida(g, f.lapida, X - Math.min(92, w * 0.27), Y + 2 + (1 - v) * 70, k * 0.72, still ? 1 : t); g.restore(); }
      put(traje(f.piel), X - 6, Y + 5, k * 0.95, 0.12, { fall: 1, back: true, arms: "suelto" });
    } else put(traje(f.piel), X, Y + 6, k * 1.150, still ? -1.200 : -1.200, { ph: still ? 1 : t * 3.200, mv: 0.7, arms: "suelto" });
    if (nav) { g.fillStyle = "#eaf4fa"; for (const [x, y, z] of flakes) { g.globalAlpha = 0.6 * z; g.beginPath(); g.arc(((x + Math.sin(t * 0.5 + x * 9) * 0.02) * w), ((y + (still ? 0 : t * 0.07 * z)) % 1) * h, 1.300 * z, 0, P2); g.fill(); } g.globalAlpha = 1; }
    if (!still || p < 1) requestAnimationFrame(draw);
  })(t0);
}
