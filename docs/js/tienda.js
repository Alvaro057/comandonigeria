// Tienda (accesorios con bits, cajas y pedidos) y vestuario.
import { rpc } from "./api.js";
import { $, $$, esc, fmt, icon, crown, ava, packArt, colNames, colHue, loadPhotos, toast, run, sheet, ask, sound, titleHTML, gift, giftIcon, calm } from "./ui.js";
import { buyRelic, relicStore } from "./reliquias.js";
import { KIND, KINDS, sample, ready, dress } from "./looks.js";

const eur = (c) => `${(c / 100).toLocaleString("es-ES", { minimumFractionDigits: c % 100 ? 2 : 0 })} €`;
const price = (n) => `${icon("bit", "bitc")}${fmt(n)}`;

// ── Monedas dibujadas: el montón crece con el pack ──
const COIN = `<g><ellipse cy="3" rx="13" ry="7" fill="#8a5a0c"/><ellipse rx="13" ry="7" fill="#ffd45c"/><ellipse rx="9" ry="4.600" fill="none" stroke="#c98a1a" stroke-width="1.400"/><path d="M-4 2l-1-4 2.500 1.500L0-3l2.500 2.500L5-2 4 2z" fill="#a96f10"/></g>`, GEM = `<g><path d="M0-15L9-4 0 13-9-4Z" fill="#5cc8ff"/><path d="M0-15L9-4H-9Z" fill="#c8f0ff"/><path d="M0-15L3-4 0 13-3-4Z" fill="#fff" opacity=".55"/></g>`;
const SPOT = { 1: [[-14, 14], [12, 16], [0, 8]], 2: [[-26, 18], [0, 20], [26, 18], [-14, 9], [13, 9], [0, 0]], 3: [[-36, 22], [-12, 24], [12, 24], [36, 22], [-24, 13], [0, 14], [24, 13], [-12, 4], [12, 4], [0, -6]], 4: [[-26, -8], [0, -12], [26, -8], [-14, -18], [13, -18], [0, -26]] };
export const pile = (kind, lv) => { const one = kind === "crowns" ? COIN : GEM, box = lv === 4; return `<svg class="pile" viewBox="-60 -48 120 92" aria-hidden="true"><ellipse cy="33" rx="${22 + lv * 8}" ry="6" fill="#000" opacity=".4"/>${SPOT[lv].map(([x, y], k) => `<g transform="translate(${x} ${y})${kind === "crowns" ? "" : `rotate(${((k * 37) % 50) - 25})`}">${one}</g>`).join("")}${box ? `<path d="M-42-2H42V32H-42Z" fill="#7a3a14"/><path d="M-42-2H42V7H-42Z" fill="#ffd45c"/><path d="M-42 7V32M42 7V32M-26 7V32M26 7V32M-42 32H42" stroke="#ffd45c" stroke-width="3.500"/><rect x="-8" y="2" width="16" height="15" rx="2.500" fill="#ffe9a0" stroke="#8a5a0c"/><circle cy="9" r="2.600" fill="#4a2208"/>` : ""}<g class="twk" fill="#fff"><path d="M-34-22l2 5 5 2-5 2-2 5-2-5-5-2 5-2z"/><path d="M36-14l1.500 4 4 1.500-4 1.500-1.500 4-1.500-4-4-1.500 4-1.500z"/><path d="M8-38l1.500 4 4 1.500-4 1.500-1.500 4-1.500-4-4-1.500 4-1.500z"/></g></svg>`; };
const COINS = { crowns: ["Coronas", "coronas", "crown2", "coin"], dust: ["Polvo", "de polvo", "dust", "gem"] };
const kindOf = (p) => (p.crowns ? "crowns" : "dust"), amount = (p) => p.crowns || p.dust;
const packsFor = (me, p) => Math.floor(amount(p) / (p.crowns ? me.special_price : me.pack_price)), packName = (p, n) => (p.crowns ? (n === 1 ? "sobre de colección" : "sobres de colección") : n === 1 ? "sobre del Comando" : "sobres del Comando");
// Cuánto más da por euro que el pack más pequeño: cuentas de verdad, con los precios del panel
const extra = (list) => { const base = Math.min(...list.map((p) => amount(p) / p.cents)); return (p) => Math.round((100 * amount(p)) / p.cents / base - 100); };
const rainCoins = (n, k) => `<div class="cfall" aria-hidden="true">${Array.from({ length: n }, (_, i) => `<i style="left:${(i * 37) % 100}%;--d:${(-(i * 0.7) % 5).toFixed(2)}s;--t:${(3.2 + ((i * 7) % 5) * 0.5).toFixed(2)}s"><svg viewBox="-16 -16 32 32">${k === "dust" || (k === "mix" && i % 2) ? GEM : COIN}</svg></i>`).join("")}</div>`;

// Pedir un pack de monedas: qué te llevas, para qué te da y cuánto tendrías
function order(me, p, lv, done) {
  const k = kindOf(p), n = packsFor(me, p), have = me[k];
  const s = sheet(`${rainCoins(9, k)}<div class="bigpile">${pile(k, lv)}</div><h2>${fmt(amount(p))} ${COINS[k][1]}</h2>${n ? `<p>Te da para <b>${n} ${packName(p, n)}</b></p>` : ""}<p class="hint">Tienes ${fmt(have)} y pasarías a tener <b>${fmt(have + amount(p))}</b>.</p><button class="btn big">Pedir por ${eur(p.cents)}</button><p class="hint">Se paga fuera de la app. Te lo entrega el administrador cuando lo confirme.</p>`, { cls: "buy coins" });
  sound.bell(1046, 0, 0.7, 0.12); sound.bell(1568, 0.08, 0.9, 0.1);
  $(".btn", s).onclick = (e) => run(e.target, async () => { await rpc("request_product", { p_key: p.key }); s.close(); sound.reveal(3); toast("Pedido enviado al administrador"); await done?.(); });
}
// No llega: dice cuánto falta, qué pack lo cubre y cómo ganarlo jugando
export async function short(me, k, miss, done) {
  const list = (await rpc("shop").catch(() => ({ products: [] }))).products.filter((p) => !p.pass && kindOf(p) === k).sort((a, b) => amount(a) - amount(b)), p = list.find((x) => amount(x) >= miss) || list.at(-1);
  const s = sheet(`<div class="bigpile">${pile(k, 2)}</div><h2>Te ${miss === 1 ? "falta" : "faltan"} ${fmt(miss)} ${k === "crowns" && miss === 1 ? "corona" : COINS[k][1]}</h2><p class="hint">${k === "crowns" ? "Se ganan con las misiones, la recompensa diaria y el pase." : "Se gana jugando y convirtiendo repetidas."}</p><a class="btn ${p ? "line" : "big"}" href="${k === "crowns" ? "#/" : "#/juegos"}" data-go>${k === "crowns" ? "Ver misiones" : "Ir a jugar"}</a>${p ? `<button class="btn big" data-buy>${amount(p) >= miss ? "Con" : "Conseguir"} ${fmt(amount(p))} ${amount(p) >= miss ? "te llega" : COINS[k][1]}: ${eur(p.cents)}</button>` : ""}`, { cls: "buy coins" });
  $("[data-go]", s).onclick = () => s.close(); $("[data-buy]", s)?.addEventListener("click", () => { s.close(); setTimeout(() => order(me, p, Math.min(4, list.indexOf(p) + 1), done), 240); });
}
let ticker = 0;
export async function shop(app, me, { refresh, route, head, drawNav }) {
  app.innerHTML = `${head("Tienda")}<div class="load"></div>`;
  const s = await rpc("shop"), b = s.box, cols = b.cols.map((id) => me.collections.find((k) => k.id === id)).filter(Boolean), mix = cols.length > 1;
  if (me.orders_new) { me.orders_new = 0; drawNav("tienda"); }
  const again = async () => { await refresh(); route(true); };
  const coin = (k) => s.products.filter((p) => !p.pass && kindOf(p) === k).sort((x, y) => amount(x) - amount(y)), pass = s.products.find((p) => p.pass), view = pass && me.pass ? await rpc("pass_view").catch(() => null) : null, inPass = view ? view.rewards.flatMap((r) => (r.p ? [r.p, ...(r.p.plus || [])] : [])) : [];
  const star = s.items.filter((a) => !a.mine).sort((x, y) => y.price - x.price)[0], rest = s.items.filter((a) => a !== star), aff = s.items.filter((a) => !a.mine && a.price <= me.bits).length, wait = s.orders.filter((o) => o.status === "pending").length;
  const goods = (k) => { const list = coin(k); if (!list.length) return ""; const more = extra(list), top = Math.max(...list.map(more)); return `<section id="t-${k}" class="vault v-${k}">${rainCoins(7, k)}<div class="sec"><h2>${COINS[k][0]}</h2><span>Tienes ${fmt(me[k])}</span></div><p>${k === "crowns" ? "Para los sobres de colección, la caja mixta y las reliquias." : "Para los sobres del Comando, la caja general y fabricar las cartas que te faltan."}</p><div class="packs2">${list.map((p, i) => { const n = packsFor(me, p), m = more(p); return `<button data-p="${p.key}" data-lv="${Math.min(4, i + 1)}" class="${m === top && m > 0 ? "best" : ""}">${m > 0 ? `<em>+${m} % por euro</em>` : ""}${pile(k, Math.min(4, i + 1))}<b>${fmt(amount(p))}</b><span>${n ? `${n} ${n === 1 ? "sobre" : "sobres"}` : COINS[k][1]}</span><strong>${eur(p.cents)}</strong></button>`; }).join("")}</div></section>`; };
  const chips = [["para-ti", "Para ti"], ["cajas", "Cajas"], pass && ["pase", "Pase"], coin("crowns").length && ["crowns", "Coronas"], coin("dust").length && ["dust", "Polvo"], me.relic.open && ["reliquias", "Reliquias"]].filter(Boolean);
  app.innerHTML = `${head("Tienda")}
    <div class="stall"><svg viewBox="0 0 360 44" preserveAspectRatio="none" aria-hidden="true">${Array.from({ length: 9 }, (_, i) => `<path d="M${i * 40} 0h40v26a20 16 0 0 1-40 0z" fill="${i % 2 ? "#f3e2b8" : "#8a2fd0"}"/>`).join("")}<path d="M0 0H360V5H0Z" fill="#0006"/></svg><i class="lamps" aria-hidden="true">${"<b></b>".repeat(9)}</i>
      ${star ? `<button class="starw" data-a="${star.id}"><div class="spotl"></div>${sample(star, me)}<div><span>Lo mejor de tu escaparate</span><h2>${esc(star.name)}</h2><p>${KIND[star.kind]}</p><em>${price(star.price)}</em></div></button>` : `<div class="starw done"><div><h2>Lo tienes todo</h2><p>Vuelve cuando cambie el escaparate.</p></div></div>`}
      <p class="until">Cambia en <b data-until></b></p></div>
    ${me.gift ? `<button class="giftb" data-gift><svg class="gbox" viewBox="0 0 48 48" aria-hidden="true"><path d="M6 20H42V44H6Z" fill="#8a2fd0"/><path d="M3 13H45V22H3Z" fill="#b45cff"/><path d="M20 13H28V44H20Z" fill="#ffd45c"/><path d="M24 13C16 2 6 6 11 12 14 15 20 14 24 13ZM24 13C32 2 42 6 37 12 34 15 28 14 24 13Z" fill="#ffd45c" stroke="#a96f10" stroke-width="1.500"/></svg><span><b>Tu regalo de hoy</b><small>Polvo, coronas o bits. Gratis, uno al día</small></span><i class="btn">Abrir</i></button>` : `<p class="hint mid">Regalo de hoy recogido. Mañana hay otro.</p>`}
    <nav class="schips" aria-label="Partes de la tienda">${chips.map(([k, n]) => `<button data-to="t-${k}">${n}</button>`).join("")}</nav>
    <section id="t-para-ti"><div class="sec"><h2>Para ti</h2><span>${aff ? `Te ${aff === 1 ? "llega para 1" : `llegan los bits para ${aff}`}` : ""}</span></div><p class="hint">Escaparate solo tuyo: cada persona ve otro. Hoy llevas ${me.bits_today} de ${me.bits_day} bits jugando.</p>
      <div class="wares">${rest.map((a) => { const miss = a.price - me.bits; return `<button data-a="${a.id}" class="ware ${a.mine ? "mine" : miss <= 0 ? "can" : ""}">${sample(a, me)}<b>${esc(a.name)}</b><span>${KIND[a.kind]}</span><em>${a.mine ? `${icon("check")}Es tuyo` : price(a.price)}</em>${!a.mine && miss > 0 ? `<i class="far"><i style="width:${Math.max(3, (100 * me.bits) / a.price)}%"></i></i>` : ""}</button>`; }).join("")}</div></section>
    <section id="t-cajas"><h2>Cajas</h2>
      <article class="crate"><div class="crart">${[0, 1, 2].map(() => `<div>${packArt(me.general_cover, "Sobre del Comando")}</div>`).join("")}</div><div><h3>Caja general</h3><p>5 sobres del Comando por el precio de 4 y medio. Se abren todos a la vez.</p><button class="btn" data-box="general" ${b.general_left < 1 ? "disabled" : ""}>${b.general_left < 1 ? "Mañana habrá otra" : `${icon("dust", "gem")} ${fmt(b.general)}`}</button></div></article>
      <article class="crate"><div class="crart">${(mix ? [cols[0], cols[1], cols[0]] : [cols[0], cols[0], cols[0]]).map((k) => `<div>${packArt(k?.cover_path, k?.name || "Colección", k ? colHue.get(k.id) : null)}</div>`).join("")}</div><div><h3>Caja mixta</h3><p>${mix ? `5 sobres al azar, con al menos uno de cada: ${esc(new Intl.ListFormat("es").format(cols.slice(0, 2).map((k) => k.name)))}. Se abren todos a la vez.` : "Mezcla sobres de dos colecciones. Vuelve cuando haya dos disponibles a la vez."}</p>${mix ? `<button class="btn" data-box="mixed" ${b.mixed_left < 1 ? "disabled" : ""}>${b.mixed_left < 1 ? "Mañana habrá otra" : `${icon("crown2", "coin")} ${fmt(b.mixed)}`}</button>` : ""}</div></article></section>
    ${pass ? `<section id="t-pase"><a class="passbig ${me.pass?.theme ? `bn-${me.pass.theme}` : ""}" href="#/pase"><h2>${esc(me.pass?.name || pass.name)}</h2>${inPass.length ? `<div class="pshow">${["frame", "back", "mat"].map((k) => inPass.find((g) => g.kind === k)).filter(Boolean).map((g) => `<figure>${sample(g, me)}</figure>`).join("")}</div><p>${inPass.filter((g) => g.k === "acc").length} adornos que solo salen aquí y ${inPass.reduce((n, g) => n + (g.k === "special" ? g.n : 0), 0)} sobres de colección</p>` : ""}<span class="btn">Ver el pase, ${eur(pass.cents)}</span></a></section>` : ""}
    ${goods("crowns")}${goods("dust")}
    ${s.products.length ? `<p class="hint mid">Las coronas y el polvo también se ganan jugando. Si pides un pack, se paga fuera de la app y te lo entrega el administrador.</p>` : ""}
    ${me.relic.open ? `<section id="t-reliquias"><div class="sec"><h2>Reliquias</h2><a class="link" href="#/reliquias">Ver las mías</a></div>${relicStore(me)}</section>` : ""}
    ${s.orders.length ? `<section><div class="sec"><h2>Tus pedidos</h2><span>${wait ? `${wait} por entregar` : ""}</span></div>${s.orders.map((o) => `<div class="line"><div><b>${esc(o.name)}</b><span class="${o.status}">${eur(o.cents)}. ${{ pending: "Esperando al administrador", done: "Entregado", rejected: "Rechazado" }[o.status]}</span></div>${o.status === "pending" ? `<button class="link" data-c="${o.id}">Cancelar</button>` : ""}</div>`).join("")}</section>` : ""}`;
  ready(app);
  const until = () => { const t = $("[data-until]", app); if (!t) return clearInterval(ticker); const x = Math.max(0, (new Date(s.until) - Date.now()) / 1000), d = Math.floor(x / 86400), two = (n) => String(Math.floor(n)).padStart(2, "0"); t.textContent = `${d ? `${d} ${d === 1 ? "día" : "días"} y ` : ""}${two((x % 86400) / 3600)}:${two((x % 3600) / 60)}:${two(x % 60)}`; }; clearInterval(ticker); until(); ticker = setInterval(until, 1000);
  $$("[data-to]").forEach((x) => (x.onclick = () => { sound.slide(0.1); document.getElementById(x.dataset.to)?.scrollIntoView({ behavior: calm() ? "auto" : "smooth", block: "start" }); }));
  // Lo entregado desde la última vez se celebra una sola vez
  let told = []; try { told = JSON.parse(localStorage.getItem("entregas") || "[]"); } catch {}
  const got = s.orders.filter((o) => o.fresh && o.status === "done" && !told.includes(o.id)); if (got.length && !$("#overlay").children.length) { try { localStorage.setItem("entregas", JSON.stringify([...told, ...got.map((o) => o.id)].slice(-30))); } catch {} sheet(`${rainCoins(14, "mix")}<div class="bigpile">${pile(/corona/i.test(got[0].name) ? "crowns" : "dust", 4)}</div><h2>¡Ya ha llegado!</h2><p>${got.map((o) => esc(o.name)).join(", ")}</p><button class="btn big">Genial</button>`, { cls: "buy coins" }); sound.reveal(5); $("#overlay .coins .btn").onclick = (e) => e.target.closest(".sheet").close(); }
  $("[data-gift]")?.addEventListener("click", (e) => run(e.currentTarget, async () => { const r = await rpc("claim_gift"); me.gift = false; await refresh(); const w = sheet(`${rainCoins(10, r.k === "crowns" ? "crowns" : "dust")}<div class="bigpile">${r.k === "bits" ? giftIcon("bits") : pile(r.k, 2)}</div><h2>+${gift(r.k, r.n)}</h2><p>Mañana tienes otro esperando.</p><button class="btn big">Gracias</button>`, { cls: "buy coins", onclose: () => route(true) }); sound.reveal(3); $(".btn", w).onclick = () => w.close(); }));
  $$("[data-a]").forEach((x) => (x.onclick = () => {
    const a = s.items.find((i) => i.id === x.dataset.a), miss = a.price - me.bits;
    const w = sheet(`<div class="bigsmp">${sample(a, me)}</div><h2>${esc(a.name)}</h2><p>${KIND[a.kind]}</p>${a.mine ? `<a class="btn big" href="#/vestuario">Ir al vestuario</a>` : miss > 0 ? `<div class="bar"><i style="width:${(100 * me.bits) / a.price}%"></i></div><p class="hint">Tienes ${fmt(me.bits)} de ${fmt(a.price)} bits. Te ${miss === 1 ? "falta 1" : `faltan ${fmt(miss)}`}.</p><a class="btn big" href="#/juegos">Ganar bits jugando</a>` : `<button class="btn big">Comprar por ${fmt(a.price)} bits</button><p class="hint">Te quedarían ${fmt(-miss)}.</p>`}`, { cls: "buy" });
    ready(w); $("button.btn", w)?.addEventListener("click", (e) => run(e.target, async () => { await rpc("buy_accessory", { p_id: a.id }); if (a.kind !== "song") await rpc("equip", { p_kind: a.kind, p_id: a.id }); w.close(); sound.reveal(4); toast(a.kind === "song" ? "Canción desbloqueada" : "Es tuyo, y ya lo llevas puesto"); await again(); }));
  }));
  $$("[data-buyr]").forEach((x) => (x.onclick = () => buyRelic(me, x.dataset.buyr, x, again)));
  $$("[data-box]").forEach((x) => (x.onclick = async () => {
    const g = x.dataset.box === "general", c = g ? b.general : b.mixed, have = g ? me.dust : me.crowns, n = g ? "de polvo" : "coronas";
    if (have < c) return short(me, g ? "dust" : "crowns", c - have, again);
    if (!(await ask(g ? "¿Comprar la caja general?" : "¿Comprar la caja mixta?", `Cuesta ${fmt(c)} ${n} y tienes ${fmt(have)}. ${g ? "Se abren los 5 sobres a la vez." : "Son 5 sobres de colección al azar y se abren todos a la vez."}`, "Comprar"))) return;
    run(x, async () => { const m = await import("./caja.js"); await m.openBox({ kind: x.dataset.box, covers: g ? [0, 1, 2, 3, 4].map(() => [me.general_cover, "Sobre del Comando", null]) : null, me, refresh, route }); });
  }));
  $$("[data-p]").forEach((x) => (x.onclick = () => order(me, s.products.find((i) => i.key === x.dataset.p), +x.dataset.lv, again)));
  $$("[data-c]").forEach((x) => (x.onclick = () => run(x, async () => { await rpc("cancel_order", { p_id: x.dataset.c }); toast("Pedido cancelado"); await again(); })));
}

export async function wardrobe(app, me, { refresh, head }) {
  app.innerHTML = `${head("Vestuario", "#/perfil")}<div class="load"></div>`;
  const all = await rpc("wardrobe"), wear = all.filter((a) => a.kind !== "song");
  const paint = () => {
    const L = me.look;
    app.innerHTML = `${head("Vestuario", "#/perfil")}<div class="pf" data-look>${ava(me.display_name, "lg", L.frame?.s)}<h2>${esc(me.display_name)}</h2>${titleHTML(L.title) || `<p>Así te ve el grupo</p>`}</div>
      ${wear.length ? Object.keys(KINDS).filter((k) => wear.some((a) => a.kind === k)).map((k) => `<section><h2>${KINDS[k]}</h2><div class="wares three"><button class="ware ${L[k] ? "" : "on"}" data-k="${k}" aria-pressed="${!L[k]}"><div class="smp">${icon("close")}</div><b>Ninguno</b></button>${wear.filter((a) => a.kind === k).map((a) => `<button class="ware ${L[k]?.id === a.id ? "on" : ""}" data-k="${k}" data-id="${a.id}" aria-pressed="${L[k]?.id === a.id}">${sample(a, me)}<b>${esc(a.name)}</b></button>`).join("")}</div></section>`).join("") : `<div class="empty">${icon("hanger", "huge")}<h2>Tu vestuario está vacío</h2><p>Compra accesorios en la tienda con los bits que ganas jugando.</p><a class="btn" href="#/tienda">Ver la tienda</a></div>`}`;
    dress($("[data-look]"), L); ready(app);
    $$("[data-k]").forEach((b) => (b.onclick = () => run(b, async () => { const y = scrollY; await rpc("equip", { p_kind: b.dataset.k, p_id: b.dataset.id || null }); me = await refresh(); sound.slide(0); paint(); scrollTo(0, y); })));
  };
  paint();
}
