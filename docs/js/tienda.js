// Tienda (accesorios con bits, cajas y pedidos) y vestuario.
import { rpc } from "./api.js";
import { $, $$, esc, fmt, icon, crown, ava, packArt, colNames, colHue, loadPhotos, toast, run, sheet, ask, sound } from "./ui.js";
import { buyRelic, relicStore } from "./reliquias.js";
import { KIND, KINDS, sample, ready, dress } from "./looks.js";

const eur = (c) => `${(c / 100).toLocaleString("es-ES", { minimumFractionDigits: c % 100 ? 2 : 0 })} €`;
const left = (d) => { const h = Math.max(1, Math.round((new Date(d) - Date.now()) / 36e5)); return h > 24 ? `${Math.ceil(h / 24)} días` : h === 1 ? "1 hora" : `${h} horas`; };
const price = (n) => `${icon("bit", "bitc")}${fmt(n)}`;

export async function shop(app, me, { refresh, route, head, drawNav }) {
  app.innerHTML = `${head("Tienda")}<div class="load"></div>`;
  const s = await rpc("shop"), b = s.box, cols = b.cols.map((id) => me.collections.find((k) => k.id === id)).filter(Boolean), mix = cols.length > 1;
  if (me.orders_new) { me.orders_new = 0; drawNav("tienda"); }
  const again = async () => { await refresh(); route(); };
  const coin = (dust) => s.products.filter((p) => (dust ? p.dust : p.crowns)), pass = s.products.find((p) => p.pass);
  const goods = (t, i, c, list) => list.length ? `<h3>${t}</h3><div class="goods">${list.map((p) => `<button data-p="${p.key}">${icon(i, c)}<b>${fmt(p.dust || p.crowns)}</b><span>${eur(p.cents)}</span></button>`).join("")}</div>` : "";
  app.innerHTML = `${head("Tienda")}
    <section><div class="sec"><h2>Accesorios</h2><span>Cambian en ${left(s.until)}</span></div><p class="hint">Se compran con bits y son para siempre. Ganas bits jugando: hoy llevas ${me.bits_today} de ${me.bits_day}.</p>
      <div class="wares">${s.items.map((a) => `<button data-a="${a.id}" class="ware ${a.mine ? "mine" : ""}">${sample(a, me)}<b>${esc(a.name)}</b><span>${KIND[a.kind]}</span><em>${a.mine ? `${icon("check")}Es tuyo` : price(a.price)}</em></button>`).join("")}</div></section>
    <section><h2>Cajas</h2>
      <article class="crate"><div class="cart">${[0, 1, 2].map(() => `<div>${packArt(me.general_cover, "Sobre del Comando")}</div>`).join("")}</div><div><h3>Caja general</h3><p>5 sobres del Comando por el precio de 4 y medio.</p><button class="btn" data-box="general" ${b.general_left < 1 ? "disabled" : ""}>${b.general_left < 1 ? "Mañana habrá otra" : `${icon("dust", "gem")} ${fmt(b.general)}`}</button></div></article>
      <article class="crate"><div class="cart">${(mix ? [cols[0], cols[1], cols[0]] : [cols[0], cols[0], cols[0]]).map((k) => `<div>${packArt(k?.cover_path, k?.name || "Colección", k ? colHue.get(k.id) : null)}</div>`).join("")}</div><div><h3>Caja mixta</h3><p>${mix ? `5 sobres al azar, con al menos uno de cada: ${esc(new Intl.ListFormat("es").format(cols.slice(0, 2).map((k) => k.name)))}. No caducan.` : "Mezcla sobres de dos colecciones. Vuelve cuando haya dos disponibles a la vez."}</p>${mix ? `<button class="btn" data-box="mixed" ${b.mixed_left < 1 ? "disabled" : ""}>${b.mixed_left < 1 ? "Mañana habrá otra" : `${icon("crown2", "coin")} ${fmt(b.mixed)}`}</button>` : ""}</div></article></section>
    ${me.relic.open ? `<section><div class="sec"><h2>Reliquias</h2><a class="link" href="#/reliquias">Ver las mías</a></div>${relicStore(me)}</section>` : ""}
    ${s.products.length ? `<section><h2>${pass ? "Pase y monedas" : "Monedas"}</h2><p class="hint">Aquí solo se pide. El pago se hace fuera de la app, y el administrador te lo entrega cuando lo confirme.</p>${pass ? `<button class="passad" data-p="${pass.key}">${crown()}<b>${esc(pass.name)}</b><span>${eur(pass.cents)}</span></button>` : ""}${goods("Coronas", "crown2", "coin", coin(false))}${goods("Polvo", "dust", "gem", coin(true))}
      ${s.orders.length ? `<h3>Tus pedidos</h3>${s.orders.map((o) => `<div class="line"><div><b>${esc(o.name)}</b><span class="${o.status}">${eur(o.cents)}. ${{ pending: "Esperando al administrador", done: "Entregado", rejected: "Rechazado" }[o.status]}</span></div>${o.status === "pending" ? `<button class="link" data-c="${o.id}">Cancelar</button>` : ""}</div>`).join("")}` : ""}</section>` : ""}`;
  ready(app);
  $$("[data-a]").forEach((x) => (x.onclick = () => {
    const a = s.items.find((i) => i.id === x.dataset.a), miss = a.price - me.bits;
    const w = sheet(`<div class="bigsmp">${sample(a, me)}</div><h2>${esc(a.name)}</h2><p>${KIND[a.kind]}</p>${a.mine ? `<a class="btn big" href="#/vestuario">Ir al vestuario</a>` : `<button class="btn big" ${miss > 0 ? "disabled" : ""}>${miss > 0 ? `Te faltan ${fmt(miss)} bits` : `Comprar por ${fmt(a.price)} bits`}</button>`}`, { cls: "buy" });
    ready(w); $("button.btn", w)?.addEventListener("click", (e) => run(e.target, async () => { await rpc("buy_accessory", { p_id: a.id }); if (a.kind !== "song") await rpc("equip", { p_kind: a.kind, p_id: a.id }); w.close(); sound.reveal(4); toast(a.kind === "song" ? "Canción desbloqueada" : "Es tuyo, y ya lo llevas puesto"); await again(); }));
  }));
  $$("[data-buyr]").forEach((x) => (x.onclick = () => buyRelic(me, x.dataset.buyr, x, again)));
  $$("[data-box]").forEach((x) => (x.onclick = async () => {
    const g = x.dataset.box === "general", c = g ? b.general : b.mixed, have = g ? me.dust : me.crowns, n = g ? "de polvo" : "coronas";
    if (have < c) return toast(`Te faltan ${fmt(c - have)} ${n}`, true);
    if (!(await ask(g ? "¿Comprar la caja general?" : "¿Comprar la caja mixta?", `Cuesta ${fmt(c)} ${n} y tienes ${fmt(have)}. ${g ? "Trae 5 sobres del Comando." : "Trae 5 sobres de colección al azar."}`, "Comprar"))) return;
    run(x, async () => { const r = await rpc("buy_box", { p_kind: x.dataset.box }); await refresh(); sound.reveal(4); route(); sheet(`<h2>Caja abierta</h2><p>${g ? "5 sobres del Comando te esperan." : `Te han tocado ${esc(new Intl.ListFormat("es").format(r.map((i) => `${i.n} de ${colNames.get(i.id)}`)))}.`}</p><a class="btn big" href="#/sobre">Abrir sobres</a>`); });
  }));
  $$("[data-p]").forEach((x) => (x.onclick = async () => {
    const p = s.products.find((i) => i.key === x.dataset.p); if (p.pass) return (location.hash = "#/pase");
    if (!(await ask(`¿Pedir ${p.pass ? `el ${p.name}` : p.name}?`, `Son ${eur(p.cents)}. Se paga fuera de la app; el administrador recibirá tu pedido y te lo entregará cuando lo confirme.`, "Pedir"))) return;
    run(x, async () => { await rpc("request_product", { p_key: p.key }); toast("Pedido enviado al administrador"); await again(); });
  }));
  $$("[data-c]").forEach((x) => (x.onclick = () => run(x, async () => { await rpc("cancel_order", { p_id: x.dataset.c }); toast("Pedido cancelado"); await again(); })));
}

export async function wardrobe(app, me, { refresh, head }) {
  app.innerHTML = `${head("Vestuario")}<div class="load"></div>`;
  const all = await rpc("wardrobe"), wear = all.filter((a) => a.kind !== "song");
  const paint = () => {
    const L = me.look;
    app.innerHTML = `${head("Vestuario")}<div class="pf" data-look>${ava(me.display_name, "lg", L.frame?.s)}<h2>${esc(me.display_name)}</h2>${L.title ? `<p class="ttl">${esc(L.title.s)}</p>` : `<p>Así te ve el grupo</p>`}</div>
      ${wear.length ? Object.keys(KINDS).filter((k) => wear.some((a) => a.kind === k)).map((k) => `<section><h2>${KINDS[k]}</h2><div class="wares three"><button class="ware ${L[k] ? "" : "on"}" data-k="${k}" aria-pressed="${!L[k]}"><div class="smp">${icon("close")}</div><b>Ninguno</b></button>${wear.filter((a) => a.kind === k).map((a) => `<button class="ware ${L[k]?.id === a.id ? "on" : ""}" data-k="${k}" data-id="${a.id}" aria-pressed="${L[k]?.id === a.id}">${sample(a, me)}<b>${esc(a.name)}</b></button>`).join("")}</div></section>`).join("") : `<div class="empty">${icon("hanger", "huge")}<h2>Tu vestuario está vacío</h2><p>Compra accesorios en la tienda con los bits que ganas jugando.</p><a class="btn" href="#/tienda">Ver la tienda</a></div>`}`;
    dress($("[data-look]"), L); ready(app);
    $$("[data-k]").forEach((b) => (b.onclick = () => run(b, async () => { const y = scrollY; await rpc("equip", { p_kind: b.dataset.k, p_id: b.dataset.id || null }); me = await refresh(); sound.slide(0); paint(); scrollTo(0, y); })));
  };
  paint();
}
