// Ofertas de la tienda: sale una cada cierto tiempo, solo en Inicio y nunca encima de otra cosa.
import { rpc } from "./api.js";
import { $, esc, ask, run, icon, sound, toast } from "./ui.js";
import { sample } from "./looks.js";
import { splash, packTiles, pile, eur, orderGold } from "./tienda.js";

const KEY = "oferta", read = () => { try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch { return {}; } }, save = (o) => { try { localStorage.setItem(KEY, JSON.stringify(o)); return true; } catch { return false; } };
const free = () => !$("#overlay").children.length && !$("body > [role=dialog], body > [role=alertdialog], #story, #welcome, #alerta") && /^#?\/?$/.test(location.hash) && !document.hidden;
const away = (h) => (w) => { w.close(); setTimeout(() => (location.hash = h), 220); };

export async function offer(me, again) {
  const was = read();
  if (!(+me.promo_hours > 0) || me.packs_opened < 5 || me.orders_new || me.bought || me.news_new || !free() || Date.now() - (was.at || 0) < me.promo_hours * 36e5) return;
  const s = await rpc("shop").catch(() => null); if (!s || s.orders.some((o) => o.status === "pending")) return;
  const coins = s.products.filter((p) => !p.pass), of = (k) => coins.filter((p) => p[k]).sort((a, b) => b[k] / b.cents - a[k] / a.cents), pass = me.pass && !me.pass.paid && s.products.find((p) => p.pass);
  const pack = (k) => { const l = of(k), p = l[0]; if (!p) return null; const more = Math.round(((p[k] / p.cents) * l.at(-1).cents * 100) / l.at(-1)[k] - 100), name = k === "crowns" ? "coronas" : "polvo";
    return { id: k, show: () => splash({ hue: k, title: s.first ? "¡Primera compra!" : k === "crowns" ? "Cofre de coronas" : "Cofre de polvo", art: pile(k, 4), badge: s.first ? "x2" : more > 0 ? `+${more} %` : "", tiles: packTiles(me, p, s.first), go: "Conseguir", price: eur(p.cents), note: s.first ? "El doble de monedas, solo en tu primera compra." : more > 0 ? `Un ${more} % más de ${name} por euro que en el pack pequeño.` : "" },
      async (w, b) => { if (await ask(`¿Pedir ${p.name}?`, `Son ${eur(p.cents)} y se pagan fuera de la app. Lo recibes cuando el administrador lo confirme.`, "Pedir")) run(b, async () => { await rpc("request_product", { p_key: p.key }); w.close(); sound.reveal(3); toast("Pedido enviado"); await again(); }); }) }; };
  const season = async () => { const v = await rpc("pass_view").catch(() => null), got = v ? v.rewards.flatMap((r) => (r.p ? [r.p, ...(r.p.plus || [])] : [])) : [], looks = ["frame", "back", "mat"].map((k) => got.find((g) => g.kind === k)).filter(Boolean), packs = got.reduce((n, g) => n + (g.k === "special" ? g.n : 0), 0); if (!free()) return;
    splash({ hue: "pass", title: esc(me.pass.name), art: `<div class="sptick">${icon("ticket")}</div>`, badge: packs ? `${packs}<small>sobres</small>` : "", tiles: looks.map((g) => ({ art: sample(g, me), n: "", name: esc(g.name) })), text: "Más sobres gratis y el doble de coronas diarias toda la temporada.", go: "Ver el pase", price: eur(pass.cents) }, away("#/pase")); };
  const all = [
    s.first && coins.length && { id: "first", show: () => splash({ hue: "crowns", title: "¡Oferta de bienvenida!", art: pile("crowns", 4), badge: "x2", tiles: [["crowns", "Coronas"], ["dust", "Polvo"]].filter(([k]) => of(k).length).map(([k, name]) => ({ art: pile(k, 3), n: "x2", name })), text: "Tu primer pack trae <b>el doble de monedas</b>. Solo una vez.", go: "Ver los packs", price: `desde ${eur(Math.min(...coins.map((p) => p.cents)))}` }, away("#/tienda")) },
    pass && { id: "pass", show: season }, s.golds?.length && s.gold_left > 0 && { id: "gold", show: () => orderGold(s.golds[0], again) }, pack("crowns"), pack("dust")].filter(Boolean);
  if (!all.length || !free()) return;
  const o = all[(all.findIndex((x) => x.id === was.id) + 1) % all.length]; if (save({ at: Date.now(), id: o.id })) o.show();   // si el móvil no lo recuerda, mejor no insistir
}
