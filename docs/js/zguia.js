// Guía de la primera partida: avisos cortos, de uno en uno y cuando vienen a cuento. Se puede saltar
const KEY = "zt-guia", hecha = () => { try { return localStorage.getItem(KEY) === "1"; } catch { return true; } };
export const repetir = () => { try { localStorage.setItem(KEY, "0"); } catch {} }, saltar = () => { try { localStorage.setItem(KEY, "1"); } catch {} };
export function guia(el, S, { touch, nueva, mano }) {
  if (hecha() || (!nueva && localStorage.getItem(KEY) !== "0")) return null;
  const me = S.me, x0 = me.x, y0 = me.y, M = S.M, d = document.createElement("div"); d.className = "zt-guia"; d.setAttribute("role", "status"); el.append(d); let at = 0, at0 = 0, t = 0, since = 0, held = 0;
  const P = [
    [() => true, touch ? "Mueve el pulgar izquierdo para andar" : "Muévete con WASD", () => Math.hypot(me.x - x0, me.y - y0) > 90],
    [() => S.foes.length, mano ? (touch ? "Apunta y dispara con el pulgar derecho" : "Apunta con el ratón y dispara con clic") : touch ? "Disparas solo al más cercano. Con el pulgar derecho apuntas tú" : "Disparas solo al más cercano. Con el ratón apuntas tú", () => S.kills > 1],
    [() => S.wins.some((w) => w.b < 5 && S.open.has(w.room)), "Ponte junto a una ventana rota para taparla. Te da puntos", () => me.fixed > 0 || t > 14],
    [() => S.money >= 750, "Acércate a una puerta y ábrela para llegar a más salas", () => S.open.size > 1],
    [() => S.money >= 950 && S.open.has(S.box.at.room), `${M.txt.box}: pagas y te toca un arma al azar`, () => S.box.uses > 0 || t > 16],
    [() => S.open.has(M.SPOTS.find((s) => s.k === "power").room) && !S.power, `${M.txt.power}: busca el interruptor. Hace falta para las ventajas`, () => S.power],
    [() => S.power && S.money >= 2000, "Las máquinas de colores dan ventajas. Puedes llevar 4", () => me.perks.size > 0 || t > 18],
    [() => S.open.has(M.SPOTS.find((s) => s.k === "up").room) && S.money >= 5000, "Aquí puedes mejorar el arma que llevas en la mano", () => me.guns.some((g) => g.up) || t > 16],
  ];
  const close = (soft) => { d.remove(); at = 99; if (!soft || at0 > 3) saltar(); };
  return { tick(dt) { if (at >= P.length) return; since += dt; const [when, txt, done] = P[at]; if (d.dataset.at !== String(at)) { if (at && done()) { at++; return; } if (since < 1.500 || !when()) { if (at > 4 && (held += dt) > 240) close(); return; } d.dataset.at = at; at0 = at; t = 0; held = 0; d.innerHTML = `<p>${txt}</p><button>Saltar la guía</button>`; d.querySelector("button").onpointerdown = (e) => { e.preventDefault(); e.stopPropagation(); close(); }; d.classList.add("on"); return; } t += dt; if (t > 2 && done()) { d.classList.remove("on"); at++; since = 0; if (at >= P.length) setTimeout(() => close(), 400); } }, close };
}
