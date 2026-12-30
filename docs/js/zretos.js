// Retos de Ztarders: domina un arma con 100 bajas y gana su acabado propio
import { rpc } from "./api.js";
export const META = 100, NOMBRE = { pistola: "Plata grabada", recortada: "Brasas", subfusil: "Panal", fusil: "Escamas de dragón", barredora: "Circuito", as: "Constelación", ases: "Baraja marcada", casa: "Oro viejo", baraja: "Filo de sangre", fichas: "Peligro", rayo: "Plasma", carbon: "Carbón encendido", ballesta: "Menta y fresa", arpon: "Escama de atún", pincel: "Óleo fresco", candelabro: "Cera derretida", bolas: "Hielo antiguo", extintor: "Escarcha", remachadora: "Remaches", bengalas: "Señal de peligro" };
let asked = null, now = {};
const read = (r) => (now = Object.fromEntries(Object.keys(NOMBRE).map((k) => { const x = r?.[k] || { n: 0, on: true }; return [k, { n: x.n, on: x.on, done: x.n >= META }]; })));
export const retos = (fresh) => { if (fresh) asked = null; return (asked ||= rpc("zt_retos").then(read).catch((e) => { asked = null; throw e; })); };
// Al acabar la partida: suma las bajas y dice qué armas se acaban de dominar
export async function submit(run, tally) { if (!Object.keys(tally || {}).length) return []; const old = Object.keys(now).filter((k) => now[k].done), r = read(await rpc("zt_bajas", { p_run: run, p_list: tally })); asked = Promise.resolve(r); return Object.keys(r).filter((k) => r[k].done && !old.includes(k)); }
export const wear = async (k, on) => { await rpc("zt_reto_on", { p_gun: k, p_on: on }); now[k].on = on; };
