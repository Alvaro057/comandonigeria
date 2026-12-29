// Logros: por niveles, con premio que se recoge a mano.
import { rpc } from "./api.js";
import { $, $$, esc, fmt, icon, bondMark, toast, run, sound } from "./ui.js";

const n1 = (n, a, b) => `${fmt(n)} ${n === 1 ? a : b}`;
const L = {
  open: ["pack", "Adicto al sobre", (n) => `Abre ${fmt(n)} sobres`],
  cards: ["cards", "Coleccionista", (n) => `Reúne ${fmt(n)} cartas distintas`],
  epic: ["dust", "Toque épico", (n) => `Consigue ${n1(n, "épica", "épicas distintas")}`],
  legend: ["crown2", "Leyenda viva", (n) => `Consigue ${n1(n, "legendaria", "legendarias distintas")}`],
  myth: ["dust", "De otro mundo", (n) => `Consigue ${n1(n, "mítica o secreta", "míticas o secretas distintas")}`],
  market: ["cards", "Contrabandista", (n) => `Consigue ${n1(n, "carta", "cartas distintas")} del Mercado Negro`],
  complete: ["book", "Álbum lleno", (n) => `Completa ${n1(n, "colección", "colecciones")}`],
  streak: ["check", "No falla un día", (n) => `Reclama la recompensa diaria ${n} días seguidos`],
  play: ["game", "Viciado", (n) => `Juega ${fmt(n)} partidas`],
  guard: ["shield", "Portero de discoteca", (n) => `Consigue ${fmt(n)} puntos en Defensa del Garito`],
  merge: ["dust", "Todo se junta", (n) => `Consigue ${fmt(n)} puntos en Fusión`],
  siege: ["shield", "Resistente", (n) => `Consigue ${fmt(n)} puntos en Asedio al Comando`],
  win: ["target", "Campeón del día", (n) => `Queda primero en un juego del día${n > 1 ? ` ${n} veces` : ""}`],
  trade: ["swap", "Mercader", (n) => `Cierra ${n1(n, "intercambio", "intercambios")}`],
  photo: ["camera", "Paparazzi", (n) => `Consigue que se ${n === 1 ? "apruebe" : "aprueben"} ${n1(n, "foto", "fotos")}`],
  react: ["wall", "Cotilla oficial", (n) => `Reacciona a ${n} publicaciones del muro`],
  face: ["user", "Da la cara", () => "Ponte una foto de perfil"],
  show: ["people", "De escaparate", () => "Llena tu vitrina con 3 cartas"],
  owl: ["bell", "Búho", () => "Abriste un sobre entre las 4 y las 6 de la mañana"],
  again: ["replay", "Otra vez tú", (n) => `Juntaste ${n} copias de la misma carta`],
  double: ["pack", "Doblete", () => "Dos cartas épicas o mejores en un mismo sobre"],
  rainbow: ["cards", "De todos los colores", (n) => `Ten cartas de ${n} rarezas distintas`],
  forge: ["relic", "Herrero", (n) => `Forja ${n1(n, "carta Magistral", "cartas Magistrales")}`],
  frag: ["relic", "Arqueólogo", (n) => `Reúne ${n} fragmentos de reliquia distintos`],
  mission: ["check", "Mandado hecho", (n) => `Reclama ${fmt(n)} misiones`],
  week: ["shield", "Dueño del Asedio", (n) => `Acaba primero ${n1(n, "semana", "semanas")} en Asedio al Comando`],
  fight: ["swords", "Pendenciero", (n) => `Gana ${n1(n, "combate", "combates")}`],
  duel: ["swords", "Cara a cara", (n) => `Gana ${n1(n, "combate", "combates")} contra alguien del grupo`],
  combo: ["music", "Pies ligeros", (n) => `Haz un combo de ${n} en Pisa Alpargatas`],
  expert: ["music", "Suela quemada", (n) => `Termina ${n1(n, "canción", "canciones")} en modo experto`],
  friends: ["people", "Amigo de todos", (n) => `Intercambia con ${n} personas distintas`],
  spin: ["replay", "Dale otra vez", (n) => `Gira ${n} veces la ruleta de los eventos`],
  style: ["hanger", "Presumido", (n) => `Consigue ${n1(n, "adorno", "adornos")} para tu perfil`],
  binge: ["pack", "Atracón", (n) => `Abriste ${n} sobres en un solo día`],
  early: ["bell", "Sin resaca", () => "Abriste un sobre a las 7 de la mañana en fin de semana"],
  nye: ["bulb", "Primer sobre del año", () => "Abriste un sobre el 1 de enero"],
  broke: ["dust", "Sin blanca", () => "Te quedaste con 0 de polvo"],
  bond: [null, "Lazos de Sangre", (n) => `Estuviste en ${n1(n, "quedada", "quedadas")}`],
};
const METAL = ["", "bronce", "plata", "oro", "diamante", "maestro"];
const COIN = { crowns: ["crown2", "coin"], dust: ["dust", "gem"], bits: ["bit", "bitc"] };

export async function logros(app, me, { head, refresh, route, drawNav }) {
  app.innerHTML = `${head("Logros", "#/perfil")}<div class="load"></div>`;
  const all = await rpc("achievements"), known = all.filter((a) => a.key && L[a.key]), hidden = all.filter((a) => a.hidden).length;
  const total = all.reduce((n, a) => n + (a.goals?.length || 1), 0), done = known.reduce((n, a) => n + a.done, 0);
  const item = (a) => {
    const [ic, title, text] = L[a.key], max = a.goals.length, reached = a.goals.filter((g) => a.have >= g).length, ready = reached > a.done;
    const full = a.done >= max, i = Math.min(a.done, max - 1), goal = a.goals[i], prize = a.goals.reduce((n, g, k) => n + (ready && k >= a.done && a.have >= g ? a.prizes[k] : 0), 0) || a.prizes[i];
    const rank = METAL[max === 1 ? (a.done ? 3 : 0) : a.done && Math.min(5, full ? Math.max(3, a.done) : a.done)] || "", coin = icon(...COIN[a.coin]);
    return `<article class="ach ${rank} ${ready ? "ready" : ""} ${full ? "full" : ""}"><div class="amed">${ic ? icon(ic) : bondMark()}</div><div class="atx"><h3>${title}</h3><p>${text(goal)}</p>${full ? "" : `<div class="bar" role="progressbar" aria-label="${title}" aria-valuenow="${Math.min(a.have, goal)}" aria-valuemin="0" aria-valuemax="${goal}"><i style="width:${Math.min(100, (100 * a.have) / goal)}%"></i></div>`}${max > 1 ? `<div class="lv" aria-label="Nivel ${a.done} de ${max}">${a.goals.map((_, k) => `<i class="${k < a.done ? "on" : ""}"></i>`).join("")}</div>` : ""}</div>
      ${ready ? `<button class="btn" data-k="${a.key}" aria-label="Reclamar ${prize}">+${prize} ${coin}</button>` : full ? icon("check", "gold") : `<span class="apz">${fmt(Math.min(a.have, goal))}/${fmt(goal)}<em>+${prize} ${coin}</em></span>`}</article>`;
  };
  const sort = (a) => (a.goals.filter((g) => a.have >= g).length > a.done ? 0 : a.done >= a.goals.length ? 2 : 1), ready = known.filter((a) => !sort(a));
  app.innerHTML = `${head("Logros", "#/perfil")}<div class="prog"><span><b>${done}</b> de ${total}</span><div class="bar"><i style="width:${(100 * done) / total}%"></i></div></div>
    ${ready.length > 1 ? `<button class="btn big" data-k="">Reclamar todos</button>` : ""}
    ${known.map((a, i) => [sort(a), i, a]).sort((a, b) => a[0] - b[0] || a[1] - b[1]).map((x) => item(x[2])).join("")}
    ${hidden ? `<article class="ach secret"><div class="amed">?</div><div class="atx"><h3>${n1(hidden, "logro oculto", "logros ocultos")}</h3><p>Se revelan al completarlos.</p></div></article>` : ""}`;
  $$("[data-k]").forEach((b) => (b.onclick = () => run(b, async () => {
    const r = await rpc("claim_achievements", { p_key: b.dataset.k || null }), y = scrollY; await refresh(); sound.reveal(r.n > 1 ? 4 : 3);
    await logros(app, me, { head, refresh, route, drawNav }); drawNav("logros"); scrollTo(0, y);
    toast(`+${[r.crowns && `${fmt(r.crowns)} coronas`, r.dust && `${fmt(r.dust)} de polvo`, r.bits && `${fmt(r.bits)} bits`].filter(Boolean).join(", ")}`);
  })));
}
