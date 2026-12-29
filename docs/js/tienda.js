// Tienda (accesorios con bits, cajas y pedidos) y vestuario.
import { rpc } from "./api.js";
import { $, $$, esc, fmt, icon, crown, ava, packArt, colNames, colHue, loadPhotos, toast, run, sheet, ask, sound, titleHTML, gift, giftIcon, calm, cardHTML, backHTML, matHTML, glowHTML } from "./ui.js";
import { buyRelic, relicStore } from "./reliquias.js";
import { boxArt } from "./cofre.js";
import { previewBtn, wireHear, hush } from "./pisa.js";
import { KIND, KINDS, sample, ready, dress } from "./looks.js";
import { pisaArt } from "./pisa.js";
import { pistaHTML } from "./pistas.js";
import { fondoHTML } from "./fondos.js";
import { tatamiArt } from "./iconos.js";
import { GOLD_IN, goldOdds, seeGold } from "./app.js";

export const eur = (c) => `${(c / 100).toLocaleString("es-ES", { minimumFractionDigits: c % 100 ? 2 : 0 })} €`;
const price = (n) => `${icon("bit", "bitc")}${fmt(n)}`;

// ── Monedas dibujadas: el montón crece con el pack ──
const COIN = `<g><ellipse cy="3" rx="13" ry="7" fill="#8a5a0c"/><ellipse rx="13" ry="7" fill="#ffd45c"/><ellipse rx="9" ry="4.600" fill="none" stroke="#c98a1a" stroke-width="1.400"/><path d="M-4 2l-1-4 2.500 1.500L0-3l2.500 2.500L5-2 4 2z" fill="#a96f10"/></g>`, GEM = `<g><path d="M0-15L9-4 0 13-9-4Z" fill="#5cc8ff"/><path d="M0-15L9-4H-9Z" fill="#c8f0ff"/><path d="M0-15L3-4 0 13-3-4Z" fill="#fff" opacity=".55"/></g>`;
const SPOT = { 1: [[-14, 14], [12, 16], [0, 8]], 2: [[-26, 18], [0, 20], [26, 18], [-14, 9], [13, 9], [0, 0]], 3: [[-36, 22], [-12, 24], [12, 24], [36, 22], [-24, 13], [0, 14], [24, 13], [-12, 4], [12, 4], [0, -6]], 4: [[-26, -8], [0, -12], [26, -8], [-14, -18], [13, -18], [0, -26]] };
export const pile = (kind, lv) => { if (kind === "gold") return `<div class="goldfan n1"><div>${packArt("oro")}</div></div>`; const one = kind === "crowns" ? COIN : GEM, box = lv === 4; return `<svg class="pile" viewBox="-60 -48 120 92" aria-hidden="true"><ellipse cy="33" rx="${22 + lv * 8}" ry="6" fill="#000" opacity=".4"/>${SPOT[lv].map(([x, y], k) => `<g transform="translate(${x} ${y})${kind === "crowns" ? "" : `rotate(${((k * 37) % 50) - 25})`}">${one}</g>`).join("")}${box ? `<path d="M-42-2H42V32H-42Z" fill="#7a3a14"/><path d="M-42-2H42V7H-42Z" fill="#ffd45c"/><path d="M-42 7V32M42 7V32M-26 7V32M26 7V32M-42 32H42" stroke="#ffd45c" stroke-width="3.500"/><rect x="-8" y="2" width="16" height="15" rx="2.500" fill="#ffe9a0" stroke="#8a5a0c"/><circle cy="9" r="2.600" fill="#4a2208"/>` : ""}<g class="twk" fill="#fff"><path d="M-34-22l2 5 5 2-5 2-2 5-2-5-5-2 5-2z"/><path d="M36-14l1.500 4 4 1.500-4 1.500-1.500 4-1.500-4-4-1.500 4-1.500z"/><path d="M8-38l1.500 4 4 1.500-4 1.500-1.500 4-1.500-4-4-1.500 4-1.500z"/></g></svg>`; };
const COINS = { crowns: ["Coronas", "coronas", "crown2", "coin"], dust: ["Polvo", "de polvo", "dust", "gem"] };
const kindOf = (p) => (p.crowns ? "crowns" : "dust"), amount = (p) => p.crowns || p.dust;
const packsFor = (me, p) => Math.floor(amount(p) / (p.crowns ? me.special_price : me.pack_price)), packName = (p, n) => (p.crowns ? (n === 1 ? "sobre de colección" : "sobres de colección") : n === 1 ? "sobre del Comando" : "sobres del Comando");
// Cuánto más da por euro que el pack más pequeño: cuentas de verdad, con los precios del panel
const extra = (list) => { const base = Math.min(...list.map((p) => amount(p) / p.cents)); return (p) => Math.round((100 * amount(p)) / p.cents / base - 100); };
export const gifts = (p) => (p.extra || []).map((g) => gift(g.k, g.n));
const join = (l) => new Intl.ListFormat("es").format(l);
export const rainCoins = (n, k) => `<div class="cfall" aria-hidden="true">${Array.from({ length: n }, (_, i) => `<i style="left:${(i * 37) % 100}%;--d:${(-(i * 0.7) % 5).toFixed(2)}s;--t:${(3.2 + ((i * 7) % 5) * 0.5).toFixed(2)}s"><svg viewBox="-16 -16 32 32">${k === "dust" || (k === "mix" && i % 2) ? GEM : COIN}</svg></i>`).join("")}</div>`;

// Cartel de oferta: rayos, cinta con el título, lo que trae en fichas y el precio en grande
const STAR = `<svg viewBox="-50 -50 100 100" aria-hidden="true"><path d="${Array.from({ length: 32 }, (_, i) => { const a = (i * Math.PI) / 16, r = i % 2 ? 39 : 49; return `${i ? "L" : "M"}${(Math.cos(a) * r).toFixed(1)} ${(Math.sin(a) * r).toFixed(1)}`; }).join("")}Z" fill="#ff2f4e" stroke="#fff" stroke-width="3" stroke-linejoin="round"/></svg>`;
export function splash({ hue, title, art, badge, tiles = [], text, price: cost, was, go, note, skip = "Ahora no" }, act) {
  const w = sheet(`<div class="sprays" aria-hidden="true"></div>${rainCoins(12, hue === "dust" ? "dust" : hue === "crowns" ? "crowns" : "mix")}<h2 class="spribbon"><span>${title}</span></h2>
    <div class="spart">${art}${badge ? `<div class="spstar">${STAR}<b>${badge}</b></div>` : ""}</div>
    ${tiles.length ? `<div class="sptiles n${tiles.length}">${tiles.map((t, i) => `<figure style="--i:${i}"><div>${t.art}</div><figcaption>${t.was ? `<s>${t.was}</s> ` : ""}<b>${t.n}</b><span>${t.name}</span></figcaption></figure>`).join("")}</div>` : ""}
    ${text ? `<p class="sptext">${text}</p>` : ""}<button class="spbuy"><span>${go}</span>${cost ? `<strong>${cost}</strong>` : ""}</button>${note ? `<p class="hint">${note}</p>` : ""}${skip ? `<button class="link" data-no>${skip}</button>` : ""}`, { cls: `splash sp-${hue}` });
  ready(w); loadPhotos(w); sound.bell(1046, 0, 0.7, 0.12); sound.bell(1568, 0.08, 0.9, 0.1); sound.bell(2093, 0.16, 1, 0.08); $("[data-no]", w)?.addEventListener("click", () => w.close()); $(".spbuy", w).onclick = (e) => act(w, e.currentTarget); return w;
}
// Las fichas de un pack: las monedas y, si trae, los sobres de regalo con su dibujo
export function packTiles(me, p, first) {
  const k = kindOf(p), col = me.collections.find((c) => c.open && !c.base && !c.wheel && c.cover_path) || me.collections.find((c) => !c.base && c.cover_path);
  return [{ art: pile(k, 2), n: fmt(amount(p) * (first ? 2 : 1)), was: first ? fmt(amount(p)) : "", name: k === "crowns" ? "Coronas" : "Polvo" }, ...(p.extra || []).map((g) => ({ art: `<div class="sppk">${g.k === "relic" ? boxArt("relic", me.relic.covers?.relic) : packArt(col?.cover_path, col?.name || "Colección", col ? colHue.get(col.id) : null)}</div>`, n: `x${g.n}`, name: g.k === "relic" ? (g.n === 1 ? "Sobre de reliquia" : "Sobres de reliquia") : g.n === 1 ? "Sobre de colección" : "Sobres de colección" }))];
}
// Pedir sobres dorados
export const orderGold = (g, done) => splash({ hue: "crowns", title: g.n > 1 ? `${g.n} sobres dorados` : "Sobre dorado", art: `<div class="goldfan n${g.n}">${Array.from({ length: g.n }, () => `<div>${packArt("oro")}</div>`).join("")}</div>`, text: `Cada sobre trae <b>3 cartas nuevas</b>, <b>1 épica o mejor</b> y 1 más al azar.`, go: "Conseguir", price: eur(g.cents), note: "El pago se hace fuera de la app. Lo recibes cuando el administrador lo confirme. Máximo 3 por semana." },
  (w, b) => run(b, async () => { await rpc("request_product", { p_key: g.key }); w.close(); sound.reveal(4); toast("Pedido enviado"); await done?.(); }));
// Pedir un pack de monedas: qué te llevas, para qué te da y cuánto tendrías
export function order(me, p, lv, done, first, badge) {
  const k = kindOf(p), n = Math.floor((amount(p) * (first ? 2 : 1)) / (p.crowns ? me.special_price : me.pack_price)), got = amount(p) * (first ? 2 : 1);
  splash({ hue: k, title: first ? "¡Primera compra!" : `Pack de ${COINS[k][0].toLowerCase()}`, art: pile(k, lv), badge: first ? "x2" : badge ? `+${badge} %` : "", tiles: packTiles(me, p, first), text: `${n ? `Las monedas dan para <b>${n} ${packName(p, n)}</b>. ` : ""}Tendrás <b>${fmt(me[k] + got)}</b>.`, go: "Conseguir", price: eur(p.cents), note: "El pago se hace fuera de la app. Lo recibes cuando el administrador lo confirme." },
    (w, b) => run(b, async () => { await rpc("request_product", { p_key: p.key }); w.close(); sound.reveal(3); toast("Pedido enviado"); await done?.(); }));
}
// No llega: dice cuánto falta, qué pack lo cubre y cómo ganarlo jugando
export async function short(me, k, miss, done) {
  const sh = await rpc("shop").catch(() => ({ products: [] })), list = sh.products.filter((p) => !p.pass && kindOf(p) === k).sort((a, b) => amount(a) - amount(b)), p = list.find((x) => amount(x) >= miss) || list.at(-1);
  const s = sheet(`<div class="bigpile">${pile(k, 2)}</div><h2>${k === "crowns" ? "Coronas insuficientes" : "Polvo insuficiente"}</h2><p>Necesitas <b>${fmt(miss)}</b> más</p><p class="hint">${k === "crowns" ? "Gana coronas con misiones, la recompensa diaria y el pase." : "Gana polvo jugando y convirtiendo cartas repetidas."}</p><a class="btn ${p ? "line" : "big"}" href="${k === "crowns" ? "#/" : "#/juegos"}" data-go>${k === "crowns" ? "Ir a misiones" : "Ir a jugar"}</a>${p ? `<button class="btn big" data-buy>Conseguir ${fmt(amount(p) * (sh.first ? 2 : 1))} por ${eur(p.cents)}</button>` : ""}`, { cls: "buy coins" });
  $("[data-go]", s).onclick = () => s.close(); $("[data-buy]", s)?.addEventListener("click", () => { s.close(); setTimeout(() => order(me, p, Math.min(4, list.indexOf(p) + 1), done, sh.first), 240); });
}
const GROUPS = [["Cartas y combate", ["glow", "cardframe", "back", "mat"]], ["Perfil", ["frame", "title", "fx", "banner"]]];
let ticker = 0;
// Compra aceptada por el administrador: se dice una sola vez, estés donde estés
export function thanks(list, me, done) {
  const pass = list.find((o) => o.pass), coins = list.some((o) => o.crowns) ? "crowns" : list.some((o) => o.dust) ? "dust" : "gold", names = join(list.map((o) => esc(o.name))), plus = list.flatMap(gifts), first = list.find((o) => o.first);
  const w = sheet(`${rainCoins(14, pass && list.length === 1 ? "crowns" : "mix")}<div class="bigpile">${pass && list.length === 1 ? icon("ticket") : pile(coins, 4)}</div><h2>¡Compra confirmada!</h2><p>Has comprado <b>${names}</b>. Ya lo tienes en tu cuenta.</p>${first ? `<p class="dbl">Primera compra: te llevas el doble, ${gift(first.crowns ? "crowns" : "dust", first.crowns || first.dust)}</p>` : ""}${plus.length && coins !== "gold" ? `<p>De regalo: <b>${join(plus)}</b></p>` : ""}<p class="thx">¡Muchas gracias, ${esc(me.display_name)}!</p>${pass ? `<a class="btn big" href="#/pase">Ver mi pase</a>` : coins === "gold" ? `<button class="btn big" data-gogold>Abrir ahora</button>` : ""}<button class="btn big ${pass || coins === "gold" ? "line" : ""}" data-ok>Continuar</button>`, { cls: "buy coins", onclose: done });
  sound.reveal(5); navigator.vibrate?.([30, 40, 60]); $("[data-ok]", w).onclick = () => w.close(); $("[data-gogold]", w)?.addEventListener("click", () => { w.close(); setTimeout(seeGold, 260); });
}
export async function shop(app, me, { refresh, route, head, drawNav, arg }) {
  app.innerHTML = `${head("Tienda")}<div class="load"></div>`;
  if (arg === "canciones") return void (location.hash = "#/pisa/tienda");
  const s = await rpc("shop"), b = s.box, cols = b.cols.map((id) => me.collections.find((k) => k.id === id)).filter(Boolean), mix = cols.length > 1;
  if (me.orders_new) { me.orders_new = 0; drawNav("tienda"); }
  const again = async () => { await refresh(); route(true); };
  const coin = (k) => s.products.filter((p) => !p.pass && kindOf(p) === k).sort((x, y) => amount(x) - amount(y)), pass = s.products.find((p) => p.pass), view = pass && me.pass ? await rpc("pass_view").catch(() => null) : null, inPass = view ? view.rewards.flatMap((r) => (r.p ? [r.p, ...(r.p.plus || [])] : [])) : [];
  const songs = s.items.filter((a) => a.kind === "song").sort((x, y) => x.mine - y.mine || x.price - y.price || x.name.localeCompare(y.name)), star = s.items.filter((a) => !a.mine && !["song", "pista", "fondo"].includes(a.kind)).sort((x, y) => y.price - x.price)[0], rest = s.items.filter((a) => a !== star && !["song", "pista", "fondo"].includes(a.kind)), aff = s.items.filter((a) => !a.mine && !["song", "pista", "fondo"].includes(a.kind) && a.price <= me.bits).length, wait = s.orders.filter((o) => o.status === "pending").length;
  const goods = (k) => { const list = coin(k); if (!list.length) return ""; const more = extra(list), top = Math.max(...list.map(more)); return `<section id="t-${k}" class="vault v-${k}">${rainCoins(7, k)}<div class="sec"><h2>${COINS[k][0]}</h2><span>Saldo: ${fmt(me[k])}</span></div><p>${k === "crowns" ? "Canjéalas por sobres de colección, cajas mixtas y reliquias." : "Canjéalo por sobres del Comando, cajas y cartas del taller."}</p><div class="packs2">${list.map((p, i) => { const n = packsFor(me, p), m = more(p); return `<button data-p="${p.key}" data-lv="${Math.min(4, i + 1)}" class="${m === top && m > 0 ? "best" : ""}">${m > 0 ? `<em>${m === top ? "Mejor precio, " : ""}+${m} %</em>` : ""}<div class="pkart">${pile(k, Math.min(4, i + 1))}${s.first ? `<i class="x2b">x2</i>` : ""}</div><b>${s.first ? `<s>${fmt(amount(p))}</s>${fmt(amount(p) * 2)}` : fmt(amount(p))}</b><span>${n ? `${n * (s.first ? 2 : 1)} ${n * (s.first ? 2 : 1) === 1 ? "sobre" : "sobres"}` : COINS[k][1]}</span>${gifts(p).map((g) => `<u>+ ${g}</u>`).join("")}<strong>${eur(p.cents)}</strong></button>`; }).join("")}</div></section>`; };
  const ware = (a) => { const miss = a.price - me.bits; return `<button data-a="${a.id}" class="ware ${a.mine ? "mine" : miss <= 0 ? "can" : ""}">${sample(a, me)}<b>${esc(a.name)}</b><span>${KIND[a.kind]}</span><em>${a.mine ? `${icon("check")}Obtenido` : price(a.price)}</em>${!a.mine && miss > 0 ? `<i class="far"><i style="width:${Math.max(3, (100 * me.bits) / a.price)}%"></i></i>` : ""}</button>`; };
  // Lo de cada juego se vende en el juego; aquí, solo la puerta
  const left = songs.filter((a) => !a.mine), cheap = Math.min(...left.map((a) => a.price)), doors = () => (songs.length || me.tatami ? `<section id="t-juegos"><h2>Tiendas de los juegos</h2><div class="gshops">${me.tatami ? `<a class="gshop" href="#/tatami/tienda">${tatamiArt()}<span><b>El Tatami</b><small>Golpes, remates y tapetes</small></span>${icon("next")}</a>` : ""}${songs.length ? `<a class="gshop" href="#/pisa/tienda">${pisaArt()}<span><b>Pisa Alpargatas</b><small>${left.length ? `Fondos, colores y ${left.length} ${left.length === 1 ? "canción" : "canciones"} desde ${fmt(cheap)} bits` : "Fondos y colores para la pista"}</small></span>${icon("next")}</a>` : ""}</div></section>` : "");
  const views = {
    ofertas: () => `${pass ? `<section id="t-pase"><a class="passbig ${me.pass?.theme ? `bn-${me.pass.theme}` : ""}" href="#/pase"><h2>${esc(me.pass?.name || pass.name)}</h2>${inPass.length ? `<div class="pshow">${["frame", "back", "mat"].map((k) => inPass.find((g) => g.kind === k)).filter(Boolean).map((g) => `<figure>${sample(g, me)}</figure>`).join("")}</div><p>${inPass.filter((g) => g.k === "acc").length} artículos exclusivos${inPass.some((g) => g.k === "gold") ? "," : " y"} ${inPass.reduce((n, g) => n + (g.k === "special" ? g.n : 0), 0)} sobres de colección${inPass.some((g) => g.k === "gold") ? ` y ${gift("gold", inPass.reduce((n, g) => n + (g.k === "gold" ? g.n : 0), 0))}` : ""}. Además, sobres gratis más a menudo y el doble de coronas diarias.</p>` : ""}<span class="btn">Ver Pase Premium</span></a></section>` : ""}
    ${s.golds?.length ? `<section id="t-dorado" class="goldb"><div class="goldfan n3">${[0, 1, 2].map(() => `<div>${packArt("oro")}</div>`).join("")}</div><div><h2>Sobre dorado</h2>${GOLD_IN}<div class="goldbtns">${s.golds.map((g) => `<button class="btn" data-gold="${g.key}" ${g.n > s.gold_left ? "disabled" : ""}><span>${g.n === 1 ? "1 sobre" : `${g.n} sobres`}</span><strong>${eur(g.cents)}</strong></button>`).join("")}</div><p class="hint">${s.gold_left ? `Puedes pedir ${s.gold_left} más esta semana.` : "Ya has pedido los 3 de esta semana."} <button class="link" data-godds>Ver probabilidades</button></p></div></section>` : ""}
    ${me.gift ? `<button class="giftb" data-gift><svg class="gbox" viewBox="0 0 48 48" aria-hidden="true"><path d="M6 20H42V44H6Z" fill="#8a2fd0"/><path d="M3 13H45V22H3Z" fill="#b45cff"/><path d="M20 13H28V44H20Z" fill="#ffd45c"/><path d="M24 13C16 2 6 6 11 12 14 15 20 14 24 13ZM24 13C32 2 42 6 37 12 34 15 28 14 24 13Z" fill="#ffd45c" stroke="#a96f10" stroke-width="1.500"/></svg><span><b>Recompensa gratis</b><small>Disponible una vez al día</small></span><i class="btn">Reclamar</i></button>` : ""}
    ${s.first && s.products.some((p) => !p.pass) ? `<div class="firstb"><div class="sprays" aria-hidden="true"></div>${pile("crowns", 4)}<div><h2>¡Primera compra x2!</h2><p>El primer pack que compres trae el doble de monedas.</p></div></div>` : ""}${goods("crowns")}${goods("dust")}
    ${s.products.length ? `<p class="hint mid">Las coronas y el polvo también se ganan jugando. Con cualquier compra te llevas el título «Mecenas del Comando». El pago se realiza fuera de la app.</p>` : ""}
    ${s.orders.length ? `<section><div class="sec"><h2>Tus pedidos</h2><span>${wait ? `${wait} en curso` : ""}</span></div>${s.orders.map((o) => `<div class="line"><div><b>${esc(o.name)}</b><span class="${o.status}">${eur(o.cents)}. ${{ pending: "Pendiente de confirmación", done: "Entregado", rejected: "Rechazado" }[o.status]}</span></div>${o.status === "pending" ? `<button class="link" data-c="${o.id}">Cancelar</button>` : ""}</div>`).join("")}</section>` : ""}`,
    sobres: () => `<section id="t-cajas"><h2>Cajas</h2>
      <article class="crate"><div class="crart">${[0, 1, 2].map(() => `<div>${packArt(me.general_cover, "Sobre del Comando")}</div>`).join("")}</div><div><h3>Caja general</h3><p>5 sobres del Comando. Ahorra un 10 %.</p><button class="btn" data-box="general" ${b.general_left < 1 ? "disabled" : ""}>${b.general_left < 1 ? "Agotada hoy" : `${icon("dust", "gem")} ${fmt(b.general)}`}</button></div></article>
      <article class="crate"><div class="crart">${(mix ? [cols[0], cols[1], cols[0]] : [cols[0], cols[0], cols[0]]).map((k) => `<div>${packArt(k?.cover_path, k?.name || "Colección", k ? colHue.get(k.id) : null)}</div>`).join("")}</div><div><h3>Caja mixta</h3><p>${mix ? `5 sobres de colección. Al menos uno de ${esc(new Intl.ListFormat("es").format(cols.slice(0, 2).map((k) => k.name)))}. Ahorra un 10 %.` : "Disponible cuando haya dos colecciones en rotación."}</p>${mix ? `<button class="btn" data-box="mixed" ${b.mixed_left < 1 ? "disabled" : ""}>${b.mixed_left < 1 ? "Agotada hoy" : `${icon("crown2", "coin")} ${fmt(b.mixed)}`}</button>` : ""}</div></article>
      <article class="crate"><div class="crart"><div class="rsart chest">${boxArt("chest", me.relic.covers?.chest)}</div></div><div><h3>Cofre</h3><p>${me.relic.open ? `Coronas, polvo y un ${fmt(me.relic.chest_pct)} % de que traiga un fragmento.` : "Disponible cuando haya una reliquia activa."}</p>${me.relic.open ? `<button class="btn" data-buyr="chest" ${me.relic.chest_left < 1 ? "disabled" : ""}>${me.relic.chest_left < 1 ? "Agotado hoy" : `${icon("dust", "gem")} ${fmt(me.relic.chest_price)}`}</button>` : ""}</div></article>
      <article class="crate"><div class="crart one"><div>${packArt(me.general_cover, "Sobre del Comando")}</div></div><div><h3>Sobres sueltos</h3><p>Del Comando, por ${fmt(me.pack_price)} de polvo, y de colección, por ${fmt(me.special_price)} coronas.</p><a class="btn" href="#/sobre">Ver los sobres</a></div></article></section>
      ${me.relic.open ? `<section><div class="sec"><h2>Sobres de reliquia</h2><a class="link" href="#/reliquias">Mis reliquias</a></div>${relicStore(me, ["mix", "relic"])}</section>` : ""}`,
    adornos: () => `<div class="stall"><svg viewBox="0 0 360 44" preserveAspectRatio="none" aria-hidden="true">${Array.from({ length: 9 }, (_, i) => `<path d="M${i * 40} 0h40v26a20 16 0 0 1-40 0z" fill="${i % 2 ? "#f3e2b8" : "#8a2fd0"}"/>`).join("")}<path d="M0 0H360V5H0Z" fill="#0006"/></svg><i class="lamps" aria-hidden="true">${"<b></b>".repeat(9)}</i>
      ${star ? `<button class="starw" data-a="${star.id}"><div class="spotl"></div>${sample(star, me)}<div><span>Destacado</span><h2>${esc(star.name)}</h2><p>${KIND[star.kind]}</p><em>${price(star.price)}</em></div></button>` : `<div class="starw done"><div><h2>Escaparate completado</h2><p>Nuevos artículos en la próxima rotación.</p></div></div>`}
      <p class="until">Nueva rotación en <b data-until></b></p></div>
    <section id="t-para-ti"><div class="sec"><h2>Para ti</h2><span>${aff ? `${aff} a tu alcance` : ""}</span></div><p class="hint">Selección exclusiva para ti. Bits ganados hoy: ${me.bits_today} de ${me.bits_day}.</p>
      ${GROUPS.map(([t, ks]) => { const l = rest.filter((a) => ks.includes(a.kind)).sort((x, y) => x.mine - y.mine || ks.indexOf(x.kind) - ks.indexOf(y.kind) || y.price - x.price); return l.length ? `<h3 class="wgroup">${t}</h3><div class="wares">${l.map(ware).join("")}</div>` : ""; }).join("")}</section>
    ${doors()}`,
  };
  const tabs = [["ofertas", "Ofertas"], ["sobres", "Sobres"], ["adornos", "Adornos"]]; let tab = tabs.some(([k]) => k === arg) ? arg : "ofertas";
  const paint = () => {
  app.innerHTML = `${head("Tienda")}
    <nav class="seg stabs" aria-label="Partes de la tienda">${tabs.map(([k, n]) => `<button data-tab="${k}" ${k === tab ? 'aria-current="page"' : ""}>${n}${k === "ofertas" && me.gift ? "<em>!</em>" : ""}</button>`).join("")}</nav><div class="sview" data-v="${tab}">${views[tab]()}</div>`;
  $$("[data-tab]", app).forEach((x) => (x.onclick = () => { if (x.dataset.tab === tab) return; tab = x.dataset.tab; hush(); sound.slide(0.1); history.replaceState(null, "", `#/tienda/${tab}`); paint(); loadPhotos(app); scrollTo(0, 0); $(`[data-tab="${tab}"]`, app).focus({ preventScroll: true }); }));
  ready(app);
  const until = () => { const t = $("[data-until]", app); if (!t) return clearInterval(ticker); const x = Math.max(0, (new Date(s.until) - Date.now()) / 1000), d = Math.floor(x / 86400), two = (n) => String(Math.floor(n)).padStart(2, "0"); t.textContent = `${d ? `${d} ${d === 1 ? "día" : "días"} y ` : ""}${two((x % 86400) / 3600)}:${two((x % 3600) / 60)}:${two(x % 60)}`; }; clearInterval(ticker); until(); ticker = setInterval(until, 1000);
  $("[data-gift]")?.addEventListener("click", (e) => run(e.currentTarget, async () => { const r = await rpc("claim_gift"); me.gift = false; await refresh(); const w = sheet(`${rainCoins(10, r.k === "crowns" ? "crowns" : "dust")}<div class="bigpile">${r.k === "bits" ? giftIcon("bits") : pile(r.k, 2)}</div><h2>+${gift(r.k, r.n)}</h2><p>Nueva recompensa disponible mañana.</p><button class="btn big">Continuar</button>`, { cls: "buy coins", onclose: () => route(true) }); sound.reveal(3); $(".btn", w).onclick = () => w.close(); }));
  $$("[data-a]").forEach((x) => (x.onclick = () => {
    const a = s.items.find((i) => i.id === x.dataset.a), miss = a.price - me.bits;
    const w = sheet(`<div class="bigsmp ${a.preview ? "hearable" : ""}">${sample(a, me)}${a.preview ? previewBtn(a.preview, a.name) : ""}</div>${a.preview ? `<p class="hint mid">Escucha el estribillo</p>` : ""}<h2>${esc(a.name)}</h2><p>${KIND[a.kind]}</p>${a.mine ? `<a class="btn big" href="#/vestuario">Personalizar</a>` : miss > 0 ? `<div class="bar"><i style="width:${(100 * me.bits) / a.price}%"></i></div><p class="hint">Bits insuficientes: necesitas ${fmt(miss)} más.</p><a class="btn big" href="#/juegos">Ganar bits jugando</a>` : `<button class="btn big">Comprar por ${fmt(a.price)} bits</button><p class="hint">Saldo tras la compra: ${fmt(-miss)}</p>`}`, { cls: "buy", onclose: hush });
    ready(w); wireHear(w); $("button.btn", w)?.addEventListener("click", (e) => run(e.target, async () => { await rpc("buy_accessory", { p_id: a.id }); if (a.kind !== "song") await rpc("equip", { p_kind: a.kind, p_id: a.id }); w.close(); sound.reveal(4); toast(a.kind === "song" ? "Canción desbloqueada" : "Artículo obtenido y equipado"); await again(); }));
  }));
  $$("[data-buyr]").forEach((x) => (x.onclick = () => buyRelic(me, x.dataset.buyr, x, again, { refresh, route })));
  $$("[data-box]").forEach((x) => (x.onclick = async () => {
    const g = x.dataset.box === "general", c = g ? b.general : b.mixed, have = g ? me.dust : me.crowns, n = g ? "de polvo" : "coronas";
    if (have < c) return short(me, g ? "dust" : "crowns", c - have, again);
    if (!(await ask(g ? "¿Comprar la caja general?" : "¿Comprar la caja mixta?", `Precio: ${fmt(c)} ${n}. Saldo: ${fmt(have)}. Los 5 sobres se abren al instante.`, "Comprar"))) return;
    run(x, async () => { const m = await import("./caja.js"); await m.openBox({ kind: x.dataset.box, covers: g ? [0, 1, 2, 3, 4].map(() => [me.general_cover, "Sobre del Comando", null]) : null, me, refresh, route }); });
  }));
  $$("[data-p]").forEach((x) => (x.onclick = () => { const p = s.products.find((i) => i.key === x.dataset.p); order(me, p, +x.dataset.lv, again, s.first, extra(coin(kindOf(p)))(p)); }));
  $$("[data-gold]").forEach((x) => (x.onclick = () => orderGold(s.golds.find((g) => g.key === x.dataset.gold), again))); $("[data-godds]")?.addEventListener("click", goldOdds);
  $$("[data-c]").forEach((x) => (x.onclick = () => run(x, async () => { await rpc("cancel_order", { p_id: x.dataset.c }); toast("Pedido cancelado"); await again(); })));
  };
  paint();
}

// Personalización por pestañas, cada una con su vista previa
const LOOKS = [["cartas", "Cartas", ["cardframe", "glow", "back"]], ["perfil", "Perfil", ["frame", "title", "fx", "banner"]], ["combate", "Combate", ["mat", "golpe", "remate"]], ["pista", "Pista", ["fondo", "pista"]]];
let lookTab = null;
export async function wardrobe(app, me, { refresh, head }) {
  app.innerHTML = `${head("Personalización", "#/perfil")}<div class="load"></div>`;
  const [all, album] = await Promise.all([rpc("wardrobe"), rpc("album").catch(() => [])]), wear = all.filter((a) => a.kind !== "song"), has = (ks) => wear.filter((a) => ks.includes(a.kind)).length;
  const hero = album.filter((c) => c.owned && c.tier !== 8).sort((a, b) => b.tier - a.tier)[0]; lookTab ??= (LOOKS.find((t) => has(t[2])) || LOOKS[0])[0];
  const paint = () => {
    const L = me.look, [key, , kk] = LOOKS.find((t) => t[0] === lookTab), ks = kk.filter((k) => me.tatami || !["golpe", "remate"].includes(k));
    const view = key === "perfil" ? `<div class="pf" data-look>${ava(me.display_name, "lg", L.frame?.s)}<h2>${esc(me.display_name)}</h2>${titleHTML(L.title) || `<p>Vista previa</p>`}</div>` : key === "cartas" ? `<div class="lkcards"><div class="gls">${hero ? cardHTML({ ...hero, fresh: false }, { full: true }) : `<div class="card t5"><div class="ph">${crown()}</div><i class="fr"></i></div>`}${glowHTML()}</div><div>${backHTML()}</div></div>` : key === "pista" ? `<div class="lkpista two">${fondoHTML(L.fondo?.s || "fiesta")}${pistaHTML(L.pista?.s)}</div>` : `<div class="lkmat">${matHTML(L.mat)}</div>`;
    app.innerHTML = `${head("Personalización", "#/perfil")}${wear.length ? `<div class="seg" role="tablist" aria-label="Personalización">${LOOKS.map(([k, n, q]) => `<button role="tab" data-tab="${k}" aria-selected="${k === key}" ${k === key ? 'aria-current="page"' : ""}>${n}${has(q) ? ` <small>${has(q)}</small>` : ""}</button>`).join("")}</div>${view}
      ${ks.map((k) => { const l = wear.filter((a) => a.kind === k); return `<section><h2>${KINDS[k]}</h2>${l.length ? `<div class="wares three"><button class="ware ${L[k] ? "" : "on"}" data-k="${k}" aria-pressed="${!L[k]}"><div class="smp">${icon("close")}</div><b>${k === "frame" || k === "title" || k === "fx" || k === "banner" || k === "glow" ? "Ninguno" : "Por defecto"}</b></button>${l.map((a) => `<button class="ware ${L[k]?.id === a.id ? "on" : ""}" data-k="${k}" data-id="${a.id}" aria-pressed="${L[k]?.id === a.id}">${sample(a, me)}<b>${esc(a.name)}</b></button>`).join("")}</div>` : `<p class="hint">Sin artículos de este tipo. <a class="link" href="${key === "pista" ? "#/pisa/tienda" : key === "combate" && me.tatami ? "#/tatami/tienda" : "#/tienda/adornos"}">Ver la tienda</a></p>`}</section>`; }).join("")}` : `<div class="empty">${icon("hanger", "huge")}<h2>Sin artículos</h2><p>Consigue artículos en la tienda y en el pase.</p><a class="btn" href="#/tienda/adornos">Ver la tienda</a></div>`}`;
    if (wear.length && key === "perfil") dress($("[data-look]"), L); ready(app);
    $$("[data-tab]").forEach((b) => (b.onclick = () => { lookTab = b.dataset.tab; sound.slide(0); paint(); $(`[data-tab="${lookTab}"]`).focus({ preventScroll: true }); }));
    $$("[data-k]").forEach((b) => (b.onclick = () => run(b, async () => { const y = scrollY; await rpc("equip", { p_kind: b.dataset.k, p_id: b.dataset.id || null }); me = await refresh(); sound.slide(0); paint(); scrollTo(0, y); })));
  };
  paint();
}
