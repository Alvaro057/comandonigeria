// Ofertas de la tienda: sale una cada cierto tiempo, solo en Inicio y nunca encima de otra cosa.
import { rpc } from "./api.js";
import { $, esc, icon, fmt, sheet, sound } from "./ui.js";
import { order, pile, eur, gifts, rainCoins } from "./tienda.js";

const KEY = "oferta", read = () => { try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch { return {}; } }, save = (o) => { try { localStorage.setItem(KEY, JSON.stringify(o)); return true; } catch { return false; } };
const list = (l) => new Intl.ListFormat("es").format(l);
const free = () => !$("#overlay").children.length && !$("body > [role=dialog], body > [role=alertdialog], #story, #welcome, #alerta") && /^#?\/?$/.test(location.hash) && !document.hidden;

export async function offer(me, again) {
  const was = read();
  if (!(+me.promo_hours > 0) || me.packs_opened < 5 || me.orders_new || me.bought || me.news_new || !free() || Date.now() - (was.at || 0) < me.promo_hours * 36e5) return;
  const s = await rpc("shop").catch(() => null); if (!s || s.orders.some((o) => o.status === "pending")) return;
  const coins = s.products.filter((p) => !p.pass), best = (k) => coins.filter((p) => p[k]).sort((a, b) => b[k] / b.cents - a[k] / a.cents)[0], pass = me.pass && !me.pass.paid && s.products.find((p) => p.pass);
  const pack = (k) => { const p = best(k); if (!p) return null; const plus = gifts(p); return { id: k, art: pile(k, 4), rain: k, title: `${fmt(p[k] * (s.first ? 2 : 1))} ${k === "crowns" ? "coronas" : "de polvo"}`, tag: s.first ? "Primera compra: el doble" : "El pack que más da por euro", text: plus.length ? `Y de regalo, ${list(plus)}.` : "", go: `Conseguir por ${eur(p.cents)}`, act: () => order(me, p, 4, again, s.first) }; };
  const all = [
    s.first && coins.length && { id: "first", art: pile("crowns", 4), rain: "mix", title: "Tu primera compra vale el doble", tag: "Solo una vez", text: `Elige cualquier pack de coronas o polvo, desde ${eur(Math.min(...coins.map((p) => p.cents)))}, y te llevas el doble de monedas.`, go: "Ver los packs", act: () => { location.hash = "#/tienda"; } },
    pass && { id: "pass", art: icon("ticket"), rain: "crowns", title: me.pass.name, tag: `Pase Premium, ${eur(pass.cents)}`, text: "Adornos exclusivos, sobres de colección, sobres gratis más a menudo y el doble de coronas diarias toda la temporada.", go: "Ver qué trae", act: () => { location.hash = "#/pase"; } },
    pack("crowns"), pack("dust")].filter(Boolean);
  if (!all.length || !free()) return;
  const o = all[(all.findIndex((x) => x.id === was.id) + 1) % all.length]; if (!save({ at: Date.now(), id: o.id })) return;   // si el móvil no lo recuerda, mejor no insistir
  let go = false; const w = sheet(`${rainCoins(10, o.rain)}<p class="oftag">${esc(o.tag)}</p><div class="bigpile">${o.art}</div><h2>${esc(o.title)}</h2>${o.text ? `<p>${esc(o.text)}</p>` : ""}<button class="btn big">${esc(o.go)}</button><button class="link" data-no>Ahora no</button>`, { cls: "buy coins shopad", onclose: () => go && setTimeout(o.act, 260) });
  sound.bell(1046, 0, 0.5, 0.08); $(".btn", w).onclick = () => { go = true; w.close(); }; $("[data-no]", w).onclick = () => w.close();
}
