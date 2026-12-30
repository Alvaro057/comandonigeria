// Fútbol Chapa: el juego vive en su propia página (chapas/) y aquí se le pasa lo de la app: tus cartas, bits, marcas y salas
import { rpc, photo } from "./api.js";
import { $, music, sound, toast } from "./ui.js";
const corta = (p) => (p || "").split("#")[0];
function abre({ refresh, net = null, map = "", alCerrar }) {
  const el = document.createElement("div"), f = document.createElement("iframe"); el.className = "play"; el.dataset.game = "chapas"; el.setAttribute("role", "dialog"); el.setAttribute("aria-modal", "true"); el.setAttribute("aria-label", "Fútbol Chapa");
  const p = document.createElement("i"); p.style.cssText = "position:absolute;visibility:hidden;padding:env(safe-area-inset-top) env(safe-area-inset-right) env(safe-area-inset-bottom) env(safe-area-inset-left)"; el.append(p); f.title = "Fútbol Chapa"; f.allow = "autoplay; fullscreen"; f.style.cssText = "position:absolute;inset:0;width:100%;height:100%;border:0;background:#22303c"; music.zone("juego"); let sucio = false, fuera = false;
  const cierra = async (como) => { if (fuera) return; fuera = true; removeEventListener("hashchange", marcha); net?.room.hear(null); el.remove(); if (window.__coches === api) delete window.__coches; music.zone("menu"); if (sucio) await refresh().catch(() => {}); alCerrar?.(como); }, marcha = () => { if (!location.hash.startsWith("#/chapas")) cierra("fuera"); };
  const api = (window.__coches = { net: net && { ...net, map }, margen: () => { const c = getComputedStyle(p); return { st: parseFloat(c.paddingTop) || 0, sr: parseFloat(c.paddingRight) || 0, sb: parseFloat(c.paddingBottom) || 0, sl: parseFloat(c.paddingLeft) || 0 }; }, inicio: () => rpc("ch_inicio"), foto: (x) => photo(x),
    // De mejor a peor, para que al empezar ya salgan puestas las buenas
    cartas: async () => (await rpc("album")).filter((c) => c.owned).sort((a, b) => b.tier - a.tier || a.number - b.number).map((c) => ({ id: c.id, n: c.name || "Sin nombre", t: c.tier, p: corta(c.thumb_path || c.photo_path) })),
    pon: (l) => rpc("ch_pon", { p_cartas: l }), juega: (t, n) => rpc("ch_juega", { p_tipo: t, p_n: n }), avanza: (run) => { sucio = true; return rpc("ch_avanza", { p_run: run }); }, reto: (n, e) => { sucio = true; return rpc("ch_reto", { p_n: n, p_est: e }); }, mejora: (i) => rpc("ch_mejora", { p_i: i }), compra: (id) => { sucio = true; return rpc("ch_compra", { p_id: id }); }, empieza: (n) => rpc("ch_empieza", { p_nivel: n }), empiezaEquipo: () => rpc("zt_partida", { p_room: net.room.id }), acaba: (run, o) => { sucio = true; return rpc("ch_acaba", { p_run: run, p_fav: o.fav, p_con: o.con, p_goles: o.goles, p_segs: o.segs }); }, viste: (k, id) => { sucio = true; return rpc("equip", { p_kind: k, p_id: id }); },
    salir: () => cierra("salir"), sala: (m) => cierra({ sala: m }), unirse: (id) => cierra({ id }), otra: () => { if (!net.room.host) return false; if (!net.team.some((q) => q.id !== net.room.me && net.room.up(q.id))) { toast("Ya no queda nadie en la sala", true); return true; } net.room.begin(); return true; } });
  f.src = "chapas/index.html"; $("#overlay").append(el); el.append(f); if (!net) addEventListener("hashchange", marcha); f.onload = () => f.contentWindow?.focus(); sound.slide?.();
  const c = () => cierra("fuera"); c.otra = (n) => { api.net = { ...n, map }; net = n; f.contentWindow?.__otra?.(); }; return c;
}
export async function chapas(app, me, ctx) {
  const { refresh, route, head } = ctx; app.innerHTML = `${head("Fútbol Chapa", "#/juegos")}<div class="load"></div>`; if ($("#overlay > .play")) return;
  abre({ refresh, alCerrar: async (c) => { if (c?.sala || c?.id) { try { const z = await import("./zsala.js"); await (c.sala ? z.crear(me, { refresh, route }, c.sala) : z.accept(c.id, me, { refresh, route })); } catch (e) { toast(e.message || "No se ha podido entrar", true); route(); } return; } if (c === "salir") location.hash = "#/juegos"; else route(); } });
}
// En equipo: lo llama la sala de espera
export const equipo = ({ refresh, route, net, map }) => abre({ refresh, net, map, alCerrar: (c) => c === "salir" && route() });
