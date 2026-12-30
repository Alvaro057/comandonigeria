// Carreras de noche: el juego vive en su propia página (huida/) y aquí solo se le pasa lo de la app: bits, coches, marcas y salas
import { rpc } from "./api.js";
import { $, music, sound, toast } from "./ui.js";
// net: la sala, si se juega con amigos. acaba(vuelve): qué hacer al cerrar
function abre({ refresh, net = null, map = "", alCerrar }) {
  const el = document.createElement("div"), f = document.createElement("iframe"); el.className = "play"; el.dataset.game = "coches"; el.setAttribute("role", "dialog"); el.setAttribute("aria-modal", "true"); el.setAttribute("aria-label", "Carreras de noche");
  const p = document.createElement("i"); p.style.cssText = "position:absolute;visibility:hidden;padding:env(safe-area-inset-top) env(safe-area-inset-right) env(safe-area-inset-bottom) env(safe-area-inset-left)"; el.append(p); f.title = "Carreras de noche"; f.allow = "autoplay; fullscreen"; f.style.cssText = "position:absolute;inset:0;width:100%;height:100%;border:0;background:#070b10"; music.hold = true; music.stop(); let sucio = false, fuera = false;
  const cierra = async (como) => { if (fuera) return; fuera = true; removeEventListener("hashchange", marcha); net?.room.hear(null); el.remove(); if (window.__coches === api) delete window.__coches; music.hold = false; music.zone("menu"); music.play(); if (sucio) await refresh().catch(() => {}); alCerrar?.(como); }, marcha = () => { if (!location.hash.startsWith("#/coches")) cierra("fuera"); };
  const api = (window.__coches = { net: net && { ...net, map }, margen: () => { const c = getComputedStyle(p); return { st: parseFloat(c.paddingTop) || 0, sr: parseFloat(c.paddingRight) || 0, sb: parseFloat(c.paddingBottom) || 0, sl: parseFloat(c.paddingLeft) || 0 }; }, inicio: () => rpc("co_inicio"),
    empieza: (m, c, z) => rpc("co_empieza", { p_modo: m, p_coche: c, ...(z && z !== "ciudad" ? { p_circuito: z } : {}) }), empiezaEquipo: (c) => rpc("co_equipo", { p_room: net.room.id, p_coche: c }), acaba: (run, v, s, r) => { sucio = true; return rpc("co_acaba", { p_run: run, p_valor: v, p_segs: s, p_retos: r || [] }); }, balon: (run, o) => { sucio = true; return rpc("co_balon", { p_run: run, p_fav: o.fav, p_con: o.con, p_goles: o.goles, p_segs: o.segs }); }, viste: (k, id) => { sucio = true; return rpc("equip", { p_kind: k, p_id: id }); }, compra: (k) => { sucio = true; return rpc("co_compra", { p_k: k }); },
    salir: () => cierra("salir"), sala: (m) => cierra({ sala: m }), unirse: (id) => cierra({ id }), otra: () => { if (!net.room.host) return false; if (!net.team.some((q) => q.id !== net.room.me && net.room.up(q.id))) { toast("Ya no queda nadie en la sala", true); return true; } net.room.begin(); return true; } });
  f.src = "huida/index.html"; $("#overlay").append(el); el.append(f); if (!net) addEventListener("hashchange", marcha); f.onload = () => f.contentWindow?.focus(); sound.slide?.();
  const c = () => cierra("fuera"); c.otra = (n) => { api.net = { ...n, map }; net = n; f.contentWindow?.__otra?.(); }; return c;
}
export async function coches(app, me, ctx) {
  const { refresh, route, head } = ctx; app.innerHTML = `${head("Carreras de noche", "#/juegos")}<div class="load"></div>`; if ($("#overlay > .play")) return;
  abre({ refresh, alCerrar: async (c) => { if (c?.sala || c?.id) { try { const z = await import("./zsala.js"); await (c.sala ? z.crear(me, { refresh, route }, c.sala) : z.accept(c.id, me, { refresh, route })); } catch (e) { toast(e.message || "No se ha podido entrar", true); route(); } return; } if (c === "salir") location.hash = "#/juegos"; else route(); } });
}
// En equipo: lo llama la sala de espera. Devuelve cómo cerrarla, y .otra para repetir sin volver a cargar
export const equipo = ({ refresh, route, net, map }) => abre({ refresh, net, map, alCerrar: (c) => c === "salir" && route() });
