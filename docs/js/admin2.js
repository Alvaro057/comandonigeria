// Panel: tienda, pedidos y misiones.
import { rpc, sb, table, upload, shrink } from "./api.js";
import { $, $$, esc, fmt, icon, gift, GIFTS, filePick, loadPhotos, toast, run, sheet, ask } from "./ui.js";
import { KIND, KINDS, sample, ready } from "./looks.js";

const eur = (c) => `${(c / 100).toLocaleString("es-ES", { minimumFractionDigits: 2 })} €`;
const when = (d) => new Date(d).toLocaleString("es-ES", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" });
const NAME = { dust: "Polvo", crowns: "Coronas", bits: "Bits", pack: "Sobres del Comando", special: "Sobres de colección", chest: "Cofres", relic: "Sobres de reliquia" };
export const giftPick = (name, v) => `<select name="${name}" aria-label="Premio">${GIFTS.map((k) => `<option value="${k}" ${k === v ? "selected" : ""}>${NAME[k]}</option>`).join("")}</select>`;

export async function pedidos(el, changed) {
  el.innerHTML = `<div class="load"></div>`;
  const { orders } = await rpc("admin_orders"), wait = orders.filter((o) => o.status === "pending"), old = orders.filter((o) => o.status !== "pending");
  el.innerHTML = `<p class="hint">Cobra tú fuera de la app y dale a Entregar: las monedas llegan al momento y no se pueden entregar dos veces.</p>${wait.length ? wait.map((o) => `<article class="order" data-o="${o.id}"><div><b>${esc(o.who)}</b><span>${when(o.created_at)}</span></div><p>${esc(o.name)} <b>${eur(o.cents)}</b></p><div class="row"><button class="btn line" data-no>Rechazar</button><button class="btn" data-ok>Entregar</button></div></article>`).join("") : `<div class="empty"><h2>No hay pedidos</h2><p>Cuando alguien pida monedas o el pase, te llegará un aviso y saldrá aquí.</p></div>`}
    ${old.length ? `<h2>Anteriores</h2>${old.map((o) => `<div class="line"><div><b>${esc(o.who)}: ${esc(o.name)}</b><span>${o.status === "done" ? "Entregado" : "Rechazado"} el ${when(o.resolved_at)}, ${eur(o.cents)}</span></div></div>`).join("")}` : ""}`;
  $$("[data-o]", el).forEach((a) => { const o = wait.find((x) => x.id === a.dataset.o), end = async (ok) => { await rpc("resolve_order", { p_id: o.id, p_ok: ok }); toast(ok ? `Entregado a ${o.who}` : "Pedido rechazado"); await changed(); await pedidos(el, changed); };
    $("[data-ok]", a).onclick = async (e) => { const b = e.target; if (await ask(`¿Entregar ${o.name} a ${o.who}?`, `Confirma que ya te ha pagado ${eur(o.cents)}. No se puede deshacer.`, "Entregar")) run(b, () => end(true)); };
    $("[data-no]", a).onclick = async (e) => { const b = e.target; if (await ask("¿Rechazar el pedido?", `${o.who} recibirá un aviso.`, "Rechazar", true)) run(b, () => end(false)); }; });
}

export async function tienda(el, me) {
  el.innerHTML = `<div class="load"></div>`;
  const [{ products }, acc] = await Promise.all([rpc("admin_orders"), table(sb.from("accessories").select("*").is("theme", null).order("kind").order("price"))]);
  el.innerHTML = `<form class="prices"><h2>Lo que se vende con dinero</h2><p class="hint">La app no cobra: solo te manda el pedido. Quita la marca para esconder algo. La primera compra de cada persona trae el doble de monedas.</p>${products.filter((p) => !p.pass && p.dust + p.crowns > 0).map((p) => `<fieldset class="prod" data-k="${p.key}"><legend>${p.dust ? "Polvo" : "Coronas"}</legend><input name="n" type="number" min="1" max="100000" value="${p.dust || p.crowns}" aria-label="Cantidad" required><input name="e" type="number" min="0" max="1000" step="0.01" value="${p.cents / 100}" aria-label="Precio en euros" required><i>€</i><input name="on" type="checkbox" role="switch" ${p.active ? "checked" : ""} aria-label="A la venta"><div class="pex"><label>Regalo: sobres de colección<input name="special" type="number" min="0" max="50" value="${(p.extra || []).find((g) => g.k === "special")?.n || 0}"></label><label>Sobres de reliquia<input name="relic" type="number" min="0" max="50" value="${(p.extra || []).find((g) => g.k === "relic")?.n || 0}"></label></div></fieldset>`).join("")}
      ${products.filter((p) => p.pass || p.dust + p.crowns === 0).map((p) => `<fieldset class="prod" data-k="${p.key}"><legend>${esc(p.name)}</legend><input type="hidden" name="n" value="1"><input name="e" type="number" min="0" max="1000" step="0.01" value="${p.cents / 100}" aria-label="Precio en euros" required><i>€</i><input name="on" type="checkbox" role="switch" ${p.active ? "checked" : ""} aria-label="A la venta"></fieldset>`).join("")}<button class="btn big">Guardar</button></form>
    <section><div class="sec"><h2>Accesorios</h2><button class="link" data-new>${icon("plus")} Añadir</button></div><p class="hint">Las canciones están siempre a la venta. El resto sale por turnos: dos marcos de cartas, dos dorsos, dos títulos y uno de los demás tipos. Nada se repite hasta que han salido todos los de su tipo, ni sale lo que ya se tiene. Cada cuántos días cambian se ajusta en Configuración general. Los de los pases de cada mes van aparte y solo salen en su pase. Toca uno para cambiarlo.</p>
      ${Object.keys(KINDS).filter((k) => acc.some((a) => a.kind === k)).map((k) => `<h3>${KINDS[k]}</h3><div class="wares three">${acc.filter((a) => a.kind === k).map((a) => `<button class="ware ${a.active ? "" : "off"}" data-a="${a.id}">${sample({ ...a, image: a.image_path }, me)}<b>${esc(a.name)}</b><em>${a.exclusive ? "Solo premio" : a.active ? `${icon("bit", "bitc")}${a.price}` : "Escondido"}</em></button>`).join("")}</div>`).join("")}</section>`;
  ready(el); const f = $("form", el);
  f.onsubmit = (e) => { e.preventDefault(); run($(".btn", f), async () => { await rpc("save_products", { p_list: $$("[data-k]", f).map((x) => ({ key: x.dataset.k, n: Math.round(+$("[name=n]", x).value), cents: Math.round(+$("[name=e]", x).value * 100), active: $("[name=on]", x).checked, ...($("[name=special]", x) ? { extra: ["special", "relic"].map((k) => ({ k, n: +$(`[name=${k}]`, x).value })).filter((g) => g.n > 0) } : {}) })) }); toast("Guardado"); }); };
  $$("[data-a]", el).forEach((b) => (b.onclick = () => {
    const a = acc.find((x) => x.id === b.dataset.a), s = sheet(`<div class="bigsmp">${sample({ ...a, image: a.image_path }, me)}</div><h2>${esc(a.name)}</h2><form><label>Nombre<input name="nm" maxlength="40" value="${esc(a.name)}" required></label><label>Precio en bits<input name="pr" type="number" min="60" max="9999" value="${a.price}" required></label><label class="tick"><input type="checkbox" name="ac" ${a.active ? "checked" : ""}>Puede salir en la tienda</label><label class="tick"><input type="checkbox" name="ex" ${a.exclusive ? "checked" : ""}>Solo como premio, nunca a la venta</label><button class="btn big">Guardar</button></form>`);
    ready(s); $("form", s).onsubmit = (e) => { e.preventDefault(); const g = e.target; run($(".btn", g), async () => { await table(sb.from("accessories").update({ name: g.nm.value.trim(), price: +g.pr.value, active: g.ac.checked, exclusive: g.ex.checked, ...(a.kind === "title" ? { style: g.nm.value.trim() } : {}) }).eq("id", a.id)); s.close(); toast("Guardado"); await tienda(el, me); }); };
  }));
  $("[data-new]", el).onclick = () => {
    const s = sheet(`<h2>Accesorio nuevo</h2><form><label>Tipo<select name="k"><option value="title">${KIND.title}</option><option value="back">${KIND.back}</option><option value="banner">${KIND.banner}</option></select></label><label><span data-l>Texto del título</span><input name="nm" maxlength="40" required autocomplete="off"></label><div data-img hidden>${filePick("im", "Elegir imagen")}</div><label>Precio en bits<input name="pr" type="number" min="60" max="9999" value="100" required></label><label class="tick"><input type="checkbox" name="ex">Solo como premio, nunca a la venta</label><p class="hint">Saldrá en la tienda a partir del próximo cambio de accesorios.</p><button class="btn big">Crear</button></form>`), g = $("form", s);
    g.k.onchange = () => { const t = g.k.value === "title"; $("[data-img]", g).hidden = t; $("[data-l]", g).textContent = t ? "Texto del título" : "Nombre"; };
    g.onsubmit = (e) => { e.preventDefault(); run($(".btn", g), async () => {
      let path = null; const kind = g.k.value, nm = g.nm.value.trim();
      if (kind !== "title") {
        if (!g.im.files[0]) return toast("Elige una imagen", true); const bmp = await createImageBitmap(g.im.files[0]).catch(() => null); if (!bmp) return toast("Esa imagen no se ha podido leer. Prueba en JPG o PNG.", true);
        const [w, h] = kind === "back" ? [600, 800] : [900, 450], c = document.createElement("canvas"), r = Math.max(w / bmp.width, h / bmp.height); c.width = w; c.height = h; c.getContext("2d").drawImage(bmp, (w - bmp.width * r) / 2, (h - bmp.height * r) / 2, bmp.width * r, bmp.height * r);
        path = `sobres/${crypto.randomUUID()}`; await upload(path, await shrink(c, 0.84));
      }
      await table(sb.from("accessories").insert({ kind, style: kind === "title" ? nm : "img", name: nm, price: +g.pr.value, image_path: path, exclusive: g.ex.checked })); s.close(); toast("Accesorio creado"); await tienda(el, me);
    }); };
  };
}

const TXT = { open: "Abrir sobres (día)", play: "Jugar partidas (día)", new: "Cartas nuevas (día)", earn: "Ganar polvo jugando (día)", open3: "Abrir más sobres (día)", "w:open": "Abrir sobres", "w:play": "Jugar partidas", "w:new": "Cartas nuevas", "w:trade": "Cambiar con personas distintas", "w:daily": "Completar misiones diarias", "w:group": "El grupo llega al objetivo", "w:fight": "Ganar combates" };
export async function misiones(el) {
  el.innerHTML = `<div class="load"></div>`; const d = await rpc("admin_missions"), g = d.group;
  const row = (m) => `<fieldset class="mis" data-k="${m.key}"><legend>${TXT[m.key] || m.key}</legend>${m.key === "w:group" ? "" : `<label>Meta<input name="goal" type="number" min="1" max="100000" value="${m.goal}" required></label>`}<label>Premio<input name="n" type="number" min="1" max="10000" value="${m.n}" required></label>${giftPick("kind", m.kind)}<input name="active" type="checkbox" role="switch" ${m.active ? "checked" : ""} aria-label="Activa"></fieldset>`;
  el.innerHTML = `<form class="prices"><h2>Objetivo del grupo</h2><p class="hint">Esta semana lleváis ${fmt(g.total)} partidas. Cada lunes se ajusta solo a lo que habéis jugado.</p><label>Partidas esta semana<input name="gg" type="number" min="10" max="100000" value="${g.goal}" required></label>
    <div class="row">${g.tiers.map((t, i) => `<label>Para ${gift("pack", i + 1).replace(" del Comando", "")}<input name="t${i}" type="number" min="1" max="1000" value="${t}" required></label>`).join("")}</div><p class="hint">Partidas que tiene que aportar cada uno para llevarse 1, 2 o 3 sobres.</p>
    <h2>Misiones de la semana</h2>${d.list.filter((m) => m.weekly).map(row).join("")}<h2>Misiones diarias</h2><p class="hint">Las tres últimas se turnan, una cada día.</p>${d.list.filter((m) => !m.weekly).map(row).join("")}<button class="btn big">Guardar</button></form>`;
  const f = $("form", el);
  f.onsubmit = (e) => { e.preventDefault(); run($(".btn", f), async () => { const v = (x, n) => $(`[name=${n}]`, x); await rpc("save_missions", { p_list: $$("[data-k]", f).map((x) => ({ key: x.dataset.k, goal: v(x, "goal") ? +v(x, "goal").value : null, n: +v(x, "n").value, kind: v(x, "kind").value, active: v(x, "active").checked })), p_goal: +f.gg.value, p_tiers: [0, 1, 2].map((i) => +f[`t${i}`].value) }); toast("Guardado. Ya vale para todos"); }); };
}
