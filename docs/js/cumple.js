// Cumpleaños: se pregunta una vez, y ese día hay regalo y fiesta.
import { rpc } from "./api.js";
import { $, sheet, giftIcon, run, toast, sound, fmt } from "./ui.js";
import { splash } from "./tienda.js";

const MES = ["enero", "febrero", "marzo", "abril", "mayo", "junio", "julio", "agosto", "septiembre", "octubre", "noviembre", "diciembre"], DAYS = [31, 29, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];
export const nice = (md) => `${md % 100} de ${MES[Math.floor(md / 100) - 1]}`;
const CAKE = `<svg class="art" viewBox="0 0 200 180" aria-hidden="true"><ellipse cx="100" cy="164" rx="86" ry="10" fill="#0006"/><path d="M28 104h144v44q0 14-14 14H42q-14 0-14-14z" fill="#f7d9e8"/><path d="M28 104h144v16q-9 14-18 0-9 16-18 0-9 14-18 0-9 16-18 0-9 14-18 0-9 16-18 0-9 14-18 0-9 16-18 0z" fill="#ff5fa8"/><path d="M50 66h100v38H50z" fill="#fff3f9"/><path d="M50 66h100v13q-8 12-17 0-8 14-17 0-8 12-16 0-8 14-17 0-8 12-16 0-8 14-17 0z" fill="#b45cff"/>${[[72, "#5cc8ff"], [100, "#ffd24a"], [128, "#7dffb0"]].map(([x, c]) => `<path d="M${x - 4} 38h8v28h-8z" fill="${c}"/><path d="M${x - 4} 46l8-5v6l-8 5zM${x - 4} 58l8-5v6l-8 5z" fill="#fff" opacity=".7"/><path class="cflame" d="M${x} 14c5 7 8 11 6 17-2 6-10 6-12 0-2-6 5-9 6-17z" fill="#ffb347"/><path d="M${x} 24c2 3 3 5 2 8-1 2-3 2-4 0-1-3 1-5 2-8z" fill="#fff6c8"/>`).join("")}${[46, 78, 110, 142, 160].map((x, i) => `<circle cx="${x}" cy="${140 + (i % 2) * 8}" r="4.500" fill="${["#ffd24a", "#5cc8ff", "#b45cff"][i % 3]}"/>`).join("")}</svg>`;

// Elegir día y mes. save recibe el número mes-día, por ejemplo 503
export function pick(title, text, save, { now, skip, note, onclose } = {}) {
  let done = false; const s = sheet(`<div class="cakeart">${CAKE}</div><h2 class="mid">${title}</h2><p class="mid">${text}</p><form><div class="row"><label>Día<select name="d" required></select></label><label>Mes<select name="m" required><option value="" ${now ? "" : "selected"} disabled>Elige</option>${MES.map((m, i) => `<option value="${i + 1}" ${now && Math.floor(now / 100) === i + 1 ? "selected" : ""}>${m}</option>`).join("")}</select></label></div>${note ? `<p class="hint mid">${note}</p>` : ""}<button class="btn big">Guardar</button></form>${skip ? `<button class="link" data-no>${skip}</button>` : ""}`, { onclose: () => onclose?.(done) }), f = $("form", s);
  const days = () => { const v = f.d.value || (now ? String(now % 100) : ""), n = DAYS[(+f.m.value || 1) - 1]; f.d.innerHTML = `<option value="" disabled ${v ? "" : "selected"}>Elige</option>${Array.from({ length: n }, (_, i) => `<option ${+v === i + 1 ? "selected" : ""}>${i + 1}</option>`).join("")}`; }; days(); f.m.onchange = days;
  f.onsubmit = (e) => { e.preventDefault(); if (!f.d.value || !f.m.value) return toast("Elige el día y el mes", true); run($("form .btn", s), async () => { await save(+f.m.value * 100 + +f.d.value); done = true; s.close(); }); };
  $("[data-no]", s)?.addEventListener("click", () => s.close());
}
// La pregunta para todos. «Ahora no» la deja tres días tranquila
const later = () => { try { return Date.now() < +localStorage.getItem("cumple-luego"); } catch { return false; } };
export const pending = (me) => me && !me.birthday && me.packs_opened > 0 && !later();
export const askDate = (me, after) => pick("¿Cuándo es tu cumple?", "Ese día recibirás un regalo y la app se pondrá de fiesta para todo el grupo.", async (md) => { await rpc("set_birthday", { p_md: md }); toast(`Apuntado: ${nice(md)}`); sound.reveal(3); }, { skip: "Ahora no", note: "Solo se guardan el día y el mes. Se pone una vez, así que revísalo bien.", onclose: (ok) => { if (!ok) try { localStorage.setItem("cumple-luego", Date.now() + 3 * 864e5); } catch {} after?.(ok); } });
// El día del cumple: el regalo ya está en la cuenta, esto lo celebra
export function party(me, after) {
  splash({ hue: "pass", title: "¡Feliz cumple!", art: CAKE, tiles: [["special", 3, "de colección"], ["relic", 1, "de reliquia"], ["crowns", 200, "coronas"]].map(([k, n, name]) => ({ art: giftIcon(k), n: fmt(n), name })), text: "Regalo del Comando. Ya lo tienes en tu cuenta.", go: "¡Gracias!", skip: "" }, (w) => w.close());
  rpc("bday_seen").catch(() => {}); me.bday_new = false; const s = document.querySelector("#overlay .sheet:last-child"); const t = setInterval(() => { if (!s?.isConnected) { clearInterval(t); after?.(); } }, 300);
}
