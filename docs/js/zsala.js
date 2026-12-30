// Sala de espera de Ztarders en equipo: invitar, ver quién está listo y empezar
import { rpc } from "./api.js";
import { $, $$, esc, icon, ava, loadPhotos, toast, run, sound, music } from "./ui.js";
import { sala } from "./zred.js";
import { retos } from "./zretos.js";
import { launch } from "./arcade.js";
import { MAPAS } from "./zmapas.js";
import { NIVELES, INF } from "./tvmapas.js";
// Las salas de Torreverso llevan el mapa «tv:nivel:dificultad»
const chapa = (m) => /^co:chapa/.test(m || ""), pisa = (m) => /^co:pisa/.test(m || ""), modCo = (m) => (pisa(m) ? import("./micoop.js") : chapa(m) ? import("./chapas.js") : import("./coches.js")), CO = { ciudad: "Ciudad mojada", feria: "Parque de atracciones", polo: "Polo norte", arcoiris: "Arcoíris", puerto: "El puerto", costa: "La costa", desierto: "El desierto" }, co = (m) => /^co:/.test(m || ""), tv = (m) => /^tv:/.test(m || ""), titulo = (m) => { if (co(m)) { const [, k, z] = m.split(":"); return k === "pisa" ? `Pisa Alpargatas con canción propia, ${{ e: "fácil", n: "normal", h: "difícil", x: "experto" }[z]}` : k === "huida" ? "Huida juntos por Madrid" : k === "chapa" ? `Fútbol Chapa${{ 1: ", uno contra uno", 2: ", por parejas", 3: ", juntos contra el bot" }[z] || ""}` : `Carrera: ${CO[z] || z}`; } if (!tv(m)) return MAPAS[m]?.n || ""; const [, n, d] = m.split(":"); return +n === INF ? "Torreverso, modo infinito" : `Torreverso: ${NIVELES[+n]?.n || ""}, ${["normal", "difícil", "leyenda"][+d]}`; };

const lookOf = (me) => Object.fromEntries(["zpiel", "zarma", "zmuerte", "zluz", "zgorro", "zmoch", "zgesto", "zlapida"].filter((k) => me.look?.[k]?.s).map((k) => [k, { s: me.look[k].s }]));
const full = async (me) => { const r = await retos().catch(() => ({})); return { ...lookOf(me), maes: Object.keys(r).filter((k) => r[k].done && r[k].on) }; };
export const crear = async (me, ctx, map = "casino", hard = false) => { sound.ctx(); music.context(); const l = await full(me); room(await rpc("zt_crear", { p_map: map, p_hard: hard }), me, ctx, l); };
export const accept = async (id, me, ctx) => { sound.ctx(); music.context(); const l = await full(me); room(await rpc("zt_responder", { p_room: id, p_ok: true }), me, ctx, l); };

function room(v, me, ctx, mylook) {
  const el = document.createElement("div"); el.className = "play zroom"; el.dataset.game = "ztarders"; el.setAttribute("role", "dialog"); el.setAttribute("aria-modal", "true"); el.setAttribute("aria-label", "Partida en equipo"); $("#overlay").append(el);
  let people = [], last = "", game = null, on = true; music.zone("juego"); (co(v.map) ? modCo(v.map) : import(tv(v.map) ? "./tvhub.js" : "./ztarders.js")).catch(() => {});
  const out = (say) => { if (!on) return; on = false; clearInterval(look); S.leave(); el.remove(); if (say) toast(say, true); if (!game) { music.zone("menu"); ctx.route(); } };
  const begin = ({ team, map, hard }) => { const mine = team.findIndex((p) => p.id === S.me); if (mine < 0) return out("La partida ha empezado sin ti"); if (co(map)) { el.hidden = true; if (game?.otra) return game.otra({ room: S, team, mine }); let c = null, ya = false; game = () => { ya = true; c?.(); }; game.otra = (n) => c?.otra(n); modCo(map).then((m) => { c = m.equipo({ me, refresh: ctx.refresh, route: () => { game = null; out(); music.zone("menu"); ctx.route(); }, net: { room: S, team, mine }, map }); if (ya) c(); }).catch(console.error); return; } game?.(); el.hidden = true; if (tv(map)) { let cierra = null, ya = false; game = () => { ya = true; cierra?.(); }; import("./tvhub.js").then((m) => m.equipo({ me, refresh: ctx.refresh, route: () => { game = null; out(); music.zone("menu"); ctx.route(); }, net: { room: S, team, mine }, map })).then((f) => { cierra = f; if (ya) f(); }).catch(console.error); return; } game = launch("ztarders", { me, refresh: ctx.refresh, route: () => { game = null; out(); music.zone("menu"); ctx.route(); }, net: { room: S, team, mine }, map: map || "casino", hard: !!hard }); };
  const back = v.status === "live"; const S = sala(v, mylook, { change: () => paint(), go: begin, gone: () => (game ? null : out("La sala se ha cerrado")) });
  S.begin = () => begin(S.start());
  el.innerHTML = `<div class="zr"><h1>${back ? "Volviendo a la partida" : "Partida en equipo"}</h1><p class="hint">${titulo(v.map)}${v.hard ? ", modo pesadilla" : ""}</p><p class="hint" data-say aria-live="polite"></p><div class="zr-seats" data-seats></div><div data-ask></div><div class="zr-foot"><button class="zh-play" data-go hidden>Empezar</button><button class="link" data-x>Salir de la sala</button></div></div>`;
  $("[data-x]", el).onclick = () => out(); $("[data-go]", el).onclick = () => S.begin(); el.addEventListener("keydown", (e) => e.key === "Escape" && out());
  const fetchPeople = async () => { if (!S.host || el.hidden || document.hidden) return; people = await rpc("vs_people").catch(() => people); paint(); }, look = setInterval(fetchPeople, 9000); if (v.host) fetchPeople();
  function paint() {
    if (!on || el.hidden) return; const all = S.v.all, here = all.filter((p) => p.state === "in"), ready = here.filter((p) => S.up(p.id)), key = JSON.stringify([all, ready.map((p) => p.id), people.map((p) => [p.id, p.on])]); if (key === last) return; last = key;
    $("[data-seats]", el).innerHTML = [0, 1, 2, 3].map((i) => { const p = here[i]; return p ? `<div class="on">${ava(p.who)}<b>${esc(p.id === S.me ? "Tú" : p.who)}</b><span>${p.id === S.me || S.up(p.id) || !S.host || back ? (p.id === S.v.boss ? "Dirige la partida" : "Listo") : "Conectando"}</span></div>` : `<div><i>${icon("plus")}</i><b>Libre</b><span></span></div>`; }).join("");
    $("[data-say]", el).textContent = back ? "Buscando a tu equipo. Entras en cuanto te encuentren." : S.host ? (ready.length > 1 ? "Podéis empezar cuando quieras." : here.length > 1 ? "Conectando con tu compañero." : pisa(v.map) ? "Invita a uno, dos o tres amigos. La canción se la pasa tu móvil al empezar." : `Invita a uno, dos o tres amigos. También pueden entrar desde ${chapa(v.map) ? "Fútbol Chapa" : co(v.map) ? "Carreras de noche" : tv(v.map) ? "Torreverso" : "Ztarders"}.`) : S.up(S.v.boss) ? `Empieza cuando ${S.v.who} quiera.` : `Conectando con ${S.v.who}.`;
    $("[data-go]", el).hidden = !S.host || back; $("[data-go]", el).disabled = ready.length < 2;
    $("[data-ask]", el).innerHTML = S.host && here.length < 4 ? `<h2>Invitar</h2><div class="zr-list">${people.filter((p) => !here.some((h) => h.id === p.id)).map((p) => { const a = all.find((x) => x.id === p.id), st = a?.state; return `<div class="${p.on ? "live" : ""}">${ava(p.who)}<span><b>${esc(p.who)}</b><small>${p.on ? "En línea" : "Le llegará un aviso"}</small></span><button class="btn line" data-u="${p.id}" ${st === "asked" ? "disabled" : ""}>${st === "asked" ? "Invitado" : st === "no" || st === "out" ? "Reintentar" : "Invitar"}</button></div>`; }).join("")}</div>` : "";
    loadPhotos(el); $$("[data-u]", el).forEach((b) => (b.onclick = () => run(b, async () => { S.v = { ...S.v, all: (await rpc("zt_invitar", { p_room: S.id, p_user: b.dataset.u })).all }; last = ""; paint(); })));
  }
  paint();
}
