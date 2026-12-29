// Panel de administrador: fotos, colecciones, gente y códigos.
import { plan, merge, fillRest, pickTiers } from "./rarezas.js";
import { sb, table, rpc, upload, removeFiles, resetPassword, removeMember, shrink, Q, slim, byParts } from "./api.js";
import { FX, FOILS } from "./fx.js";
import { thumb, thumbs, toQueue } from "./crop.js";
import { $, $$, esc, fmt, icon, cardHTML, colNames, colHue, packArt, loadPhotos, pour, toast, run, sheet, ask, shareText, bondCover, useFrame, gift, GIFTS } from "./ui.js";

const W = 900, H = 1200;
let tab = null, state = "all", view = null, queue = [], sel = null;   // view = colección abierta (null = todas)
const last = { tier: 1, col: null };

export default async function panel(app, me, { refresh, route, head, arg }) {
  let cols, cards, sugg, conf, ideas, covers, me2 = me;
  const rar = (t) => me.rarities.find((r) => r.tier === t);
  // De mil en mil: es lo máximo que da la base de datos de una vez
  const everyCard = async () => { const all = []; for (;;) { const l = await table(sb.from("cards").select("*").is("market_of", null).order("number", { ascending: false }).range(all.length, all.length + 999)); all.push(...l); if (l.length < 1000) return all; } };
  const load = async () => {
    [cols, cards, sugg, conf, ideas] = await Promise.all([
      table(sb.from("collections").select("*").order("created_at", { ascending: false })),
      everyCard(),
      table(sb.from("suggestions").select("*, who:profiles!suggestions_user_id_fkey(display_name)").eq("status", "pending").order("created_at")),
      table(sb.from("settings").select("*").single()),
      table(sb.from("ideas").select("*, who:profiles!ideas_user_id_fkey(display_name)").or("status.eq.pending,cover_path.not.is.null").order("created_at"))]);
    covers = ideas.filter((k) => k.status === "accepted" && k.cover_path); ideas = ideas.filter((k) => k.status === "pending");
    cols.sort((a, b) => !!b.base - !!a.base || !!a.secret - !!b.secret); useFrame(cols.find((k) => k.secret)?.frame_path);
    cols.forEach((k) => colNames.set(k.id, k.name));
    if (!cols.some((c) => c.id === view)) view = null;
    if (!cols.some((c) => c.id === last.col && !c.secret)) last.col = cols[0]?.id;
  };
  let people = []; table(sb.from("profiles").select("id, display_name").order("display_name")).then((l) => (people = l || [])).catch(() => {});
  const again = async () => { [, me2] = await Promise.all([load(), refresh()]); paint(); };
  const rarOpts = (t) => me.rarities.filter((r) => r.tier < 8).map((r) => `<option value="${r.tier}" ${r.tier === t ? "selected" : ""}>${esc(r.name)}</option>`).join("");
  const colOpts = (id, all) => cols.filter((c) => all || !c.secret).map((c) => `<option value="${c.id}" ${c.id === id ? "selected" : ""}>${esc(c.name)}</option>`).join("");
  const fxOpts = (f) => `<option value="">Ninguno</option>` + Object.entries(FX).filter(([k]) => k !== "negro").map(([k, n]) => `<option value="${k}" ${k === f ? "selected" : ""}>${n}</option>`).join("");
  const eventos = async (el) => (await import("./eventos.js")).eventos(el, { cards, me2, again, photos: (id, files) => { view = id; state = "all"; tab = "fotos"; paint(); scrollTo(0, 0); if (files) addFiles(files); }, edit });
  const broma = async (el) => (await import("./regalo.js")).admin(el);
  const caras = async (el) => (await import("./caras.js")).caras(el);
  const voces = async (el) => (await import("./zvoces.js")).voces(el);
  const avisos = async (el) => (await import("./avisos.js")).avisos(el);
  const tabs = { fotos, colecciones, eventos, avisos, precios, gente, codigos, general, tienda, pedidos, misiones, reliquias, combates, canciones, pase, temas, colaborar, broma, espacio, caras, voces };
  const names = { caras: "Caras", voces: "Voces", broma: "Broma", espacio: "Espacio", fotos: "Fotos", colecciones: "Colecciones", eventos: "Eventos", avisos: "Avisos", precios: "Precios", gente: "Gente", codigos: "Códigos", general: "General", tienda: "Tienda", pedidos: "Pedidos", misiones: "Misiones", reliquias: "Reliquias", combates: "Combates", canciones: "Canciones", pase: "Pase", temas: "Temáticas", colaborar: "Colaborar" };
  // Cada cosa en su cajón. Un cajón con una sola sección se abre directamente
  const CATS = [["Cartas y colecciones", "cards", "Fotos, nombres, rarezas y portadas", ["fotos", "colecciones", "reliquias"]], ["Sobres y tienda", "pack", "Precios, probabilidades y accesorios", ["precios", "tienda"]], ["Misiones y recompensas", "target", "Misiones, objetivo del grupo y premios por colaborar", ["misiones", "colaborar"]], ["Pase de batalla", "ticket", "Crear pases y sus premios", ["pase"]], ["Minijuegos", "game", "Canciones, combates y Ztarders", ["canciones", "combates", "caras", "voces"]], ["Eventos", "target", "Ruletas y temáticas", ["eventos", "temas"]],
    ["Usuarios y solicitudes", "people", "Pedidos, gente, avisos y códigos", ["pedidos", "gente", "avisos", "codigos", "broma"]], ["Configuración general", "list", "Los números del juego y el espacio", ["general", "espacio"]]];
  tab = arg in tabs ? arg : null;

  function paint() {
    if (!/panel/.test(location.hash)) return;
    history.replaceState(null, "", `#/panel${tab ? `/${tab}` : ""}`);
    if (!tab) {
if (!$(".pfront")) app.innerHTML = `${head("Panel", "#/perfil")}<div class="load"></div>`; front(); return;
    }
    const cat = CATS.find((c) => c[3].includes(tab));
    app.innerHTML = `${head(cat[0], "#/panel")}${cat[3].length > 1 ? `<div class="tabs" role="group" aria-label="Secciones">${cat[3].map((t) => `<button data-t="${t}" aria-pressed="${t === tab}">${names[t]}</button>`).join("")}</div>` : ""}<div id="tab"></div>`;
    $(".top .ib").onclick = (e) => { e.preventDefault(); tab = null; paint(); scrollTo(0, 0); };
    $$("[data-t]").forEach((b) => (b.onclick = () => { tab = b.dataset.t; paint(); }));
    $(".tabs [aria-pressed=true]")?.scrollIntoView({ block: "nearest", inline: "center" });
    return tabs[tab]($("#tab"));
  }

  // ── Repetidas ── Todas las cartas y propuestas, sea cual sea la colección elegida
  const pics = () => { const st = { draft: "Borrador", published: "Publicada", withdrawn: "Retirada" }; return [...cards.filter((c) => c.tier !== 9).map((c) => ({ id: c.id, card: c, state: c.status, col: c.collection_id, path: c.thumb_path, name: c.name, where: `${st[c.status]}, ${colNames.get(c.collection_id) || ""}` })), ...sugg.map((g) => ({ id: g.id, g, state: "idea", col: g.collection_id, path: g.photo_path, name: g.name || `Propuesta de ${g.who.display_name}`, where: `Sin aceptar${g.collection_id || g.idea_id ? `, ${colNames.get(g.collection_id) || ideas.find((k) => k.id === g.idea_id)?.name || ""}` : ""}` }))]; };
  async function dups() {
    const bond = cols.find((c) => c.secret);
    (await import("./dup.js")).repeats(pics(), { cols, col: view, open: (o) => { if (o.card) return o.card.tier === 8 ? meet(bond, { card: o.card }) : edit(o.card); look({ name: o.where.replace("Sin aceptar, ", "") }, [o.g], 0); },
      drop: async (l) => {
        const of = (st) => l.filter((o) => o.state === st), ids = (a) => a.map((o) => o.id), idea = of("idea"), draft = of("draft"), pub = of("published");
        if (idea.length) await byParts(ids(idea), async (x) => { const p = await rpc("reject_photos", { p_ids: x, p_reason: "Ya la teníamos: estaba repetida" }); if (p.length) await removeFiles(p); });
        if (draft.length) { await byParts(ids(draft), (x) => table(sb.from("cards").delete().in("id", x))); await byParts(draft.flatMap((o) => [o.card.photo_path, o.card.thumb_path, o.card.source_path].filter(Boolean)), removeFiles).catch(() => {}); }
        if (pub.length) await byParts(ids(pub), (x) => table(sb.from("cards").update({ status: "withdrawn" }).in("id", x)));
        await again();
      } });
  }

  // ── Portada: qué hay por hacer, cómo va el día y un buscador ──
  const FIND = [["Un sobre gratis cada cuántas horas", "general"], ["Compras al día", "general"], ["Legendaria asegurada", "general"], ["Días que dura cada sobre", "general"], ["Bits por partida y al día", "general"], ["Cajas al día", "general"], ["Anuncios y ofertas de la tienda", "general"], ["Espacio y copias pesadas", "espacio"], ["Probabilidades de cada rareza", "precios"], ["Precio del sobre en polvo y coronas", "precios"], ["Precio de fabricar en el taller", "precios"], ["Polvo por repetida", "precios"], ["Mercado Negro", "precios"], ["Packs de dinero, coronas y polvo", "tienda"], ["Precio del Pase Premium", "tienda"], ["Accesorios, títulos y marcos", "tienda"], ["Sobres de regalo en los packs", "tienda"], ["Subir fotos", "fotos"], ["Fotos propuestas", "fotos"], ["Publicar borradores", "fotos"], ["Elegir rarezas", "fotos"], ["Fotos repetidas", "dup"], ["Crear colección", "colecciones"], ["Portada y diseño del sobre", "colecciones"], ["Rotación de colecciones", "colecciones"], ["Reliquias, cofre y fragmentos", "reliquias"], ["Precio de los sobres de reliquia", "reliquias"], ["Misiones diarias y semanales", "misiones"], ["Objetivo del grupo", "misiones"], ["Premios por mandar fotos", "colaborar"], ["Pase de batalla", "pase"], ["Canciones de Pisa Alpargatas", "canciones"], ["Combates", "combates"], ["Ruleta y eventos", "eventos"], ["Temáticas y decoración", "temas"], ["Pedidos y pagos", "pedidos"], ["Invitar a alguien", "gente"], ["Regalar monedas o sobres", "gente"], ["Contraseñas", "gente"], ["Enviar aviso al grupo", "avisos"], ["Encuestas y preguntas", "avisos"], ["Códigos de regalo", "codigos"], ["Broma de inocentes", "broma"]];
  const plain = (t) => t.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
  const goTo = (t) => { if (t === "dup") return dups(); tab = t; paint(); scrollTo(0, 0); };
  async function front() {
    const drafts = cards.filter((c) => c.status === "draft").length, { unseen } = await import("./dup.js"), fresh = unseen(pics().map((o) => o.id)).length; if (tab || !/panel/.test(location.hash)) return;
    const row = (n, i, one, more, t) => (n ? `<button data-go="${t}">${icon(i)}<span>${n === 1 ? one : more.replace("#", fmt(n))}</span>${icon("next")}</button>` : ""), loose = sugg.filter((g) => !g.idea_id).length;
    const todo = [row(me2.orders_in, "shop", "Un pedido por entregar", "# pedidos por entregar", "pedidos"), row(loose, "camera", "Una foto propuesta por revisar", "# fotos propuestas por revisar", "fotos"), row(ideas.length, "cards", "Una colección propuesta", "# colecciones propuestas", "fotos"), row(covers.length, "camera", "Una portada propuesta", "# portadas propuestas", "fotos"), row(drafts, "pack", "Un borrador sin publicar", "# borradores sin publicar", "fotos"), row(fresh > 1 ? fresh : 0, "replay", "", "# fotos sin buscar si están repetidas", "dup"), me2.wishes_in ? `<a href="#/sugerencias">${icon("bulb")}<span>${me2.wishes_in === 1 ? "Una sugerencia sin contestar" : `${me2.wishes_in} sugerencias sin contestar`}</span>${icon("next")}</a>` : ""].join("");
    app.innerHTML = `${head("Panel", "#/perfil")}<label class="pfind">${icon("target")}<span class="vh">Buscar un ajuste</span><input type="search" placeholder="Buscar un ajuste" autocomplete="off"></label><div class="pres" hidden></div>
      <div class="pfront"><div class="ptoday" aria-live="polite"></div>
      <nav class="pquick" aria-label="Accesos rápidos">${[["up", "plus", "Subir fotos"], ["avisos", "bell", "Enviar aviso"], ["gente", "people", "Gente"], ["pedidos", "shop", "Pedidos"]].map(([t, i, l]) => `<button class="sb" data-go="${t}"><i>${icon(i)}</i><span>${l}</span></button>`).join("")}</nav>
      <h2>Por hacer</h2>${todo ? `<div class="notes">${todo}</div>` : `<p class="hint">Todo al día.</p>`}
      <h2>Secciones</h2><div class="cats">${CATS.map(([name, i, txt], k) => `<button data-cat="${k}"><i>${icon(i)}</i><b>${name}</b><span>${txt}</span></button>`).join("")}</div></div>`;
    $$("[data-cat]").forEach((b) => (b.onclick = () => goTo(CATS[b.dataset.cat][3][0]))); const wire = (el) => $$("[data-go]", el).forEach((b) => (b.onclick = () => { if (b.dataset.go !== "up") return goTo(b.dataset.go); goTo("fotos"); $("#tab input[type=file]")?.click(); })); wire(app);
    const q = $(".pfind input"), res = $(".pres"); q.oninput = () => { const w = plain(q.value.trim()).split(/\s+/).filter(Boolean), hit = w.length ? FIND.filter(([t, k]) => w.every((x) => plain(`${t} ${names[k] || "fotos"}`).includes(x))).slice(0, 8) : []; res.hidden = !w.length; $(".pfront").hidden = !!w.length; res.innerHTML = hit.length ? `<div class="notes">${hit.map(([t, k]) => `<button data-go="${k}">${icon("next")}<span>${t}<small>${names[k] || "Fotos"}</small></span></button>`).join("")}</div>` : `<p class="hint">Nada con ese nombre. Prueba con otra palabra.</p>`; wire(res); };
    const d = await rpc("admin_today").catch(() => null), box = $(".ptoday"); if (!d || !box) return; const total = cards.filter((c) => c.status !== "withdrawn").length;
    box.innerHTML = [[`${d.seen}<small> de ${d.people}</small>`, "han entrado hoy", d.seen / Math.max(1, d.people)], [fmt(d.packs), "sobres abiertos hoy"], [`${fmt(total)}<small> de 4.000</small>`, "cartas", total / 4000], [`${(d.money / 100).toLocaleString("es-ES", { minimumFractionDigits: d.money % 100 ? 2 : 0 })} €`, "este mes"]].map(([a, b, k]) => `<div><b>${a}</b><span>${b}</span>${k === undefined ? "" : `<div class="bar"><i style="width:${Math.min(100, 100 * k)}%"></i></div>`}</div>`).join("");
  }

  // ── Fotos ──
  function fotos(el) {
    const bond = cols.find((c) => c.secret), secret = !!bond && view === bond.id; if (secret) sel = null;
    const here = cards.filter((c) => c.tier !== 9 && (view ? c.collection_id === view : c.tier < 8)), n = (s) => here.filter((c) => s === "all" || c.status === s).length;
    if (view && !secret) last.col = view;
    const drafts = here.filter((c) => c.status === "draft");
    const pub = here.filter((c) => c.status === "published"), none = me.rarities.filter((r) => !secret && r.tier < 8 && !pub.some((c) => c.tier === r.tier));
    const list = here.filter((c) => state === "all" || c.status === state), groups = grouped(), loose = sugg.filter((g) => !groups.some((k) => k.pics.includes(g)));
    el.innerHTML = `${cols.length > 1 || view ? `<label>Colección<select data-view><option value="">Todas las colecciones</option>${colOpts(view, true)}</select></label>` : ""}
      <label class="btn big up">${icon("plus")} <span>${secret ? "Nueva quedada" : view ? `Añadir fotos a ${esc(cols.find((c) => c.id === view).name)}` : "Subir fotos"}</span><input type="file" accept="image/*" ${secret ? "" : "multiple"}></label>${secret ? `<p class="hint">Sube la foto del día y marca quién estuvo. Solo ellos tendrán la carta. Toca una carta para cambiar el nombre o la gente.</p>` : ""}
      <div id="queue"></div>
      ${covers.map((k) => `<article class="idea" data-cover="${k.id}"><p class="ev">${esc(k.who.display_name)} propone una portada para</p><h2>${esc(k.name)}</h2><div class="covbig"><img alt="Portada propuesta" data-photo="${esc(k.cover_path)}"></div><div class="row"><button class="btn line" data-no>Descartar</button><button class="btn" data-yes>Usar esta portada</button></div></article>`).join("")}
      ${groups.map((k) => { const mine = k.pics, n = mine.length; return `<article class="idea" data-idea="${k.id}"><p class="ev">${esc(k.col ? `${k.by} propone ${n === 1 ? "una foto" : `${n} fotos`} para` : `${k.who.display_name} propone una colección`)}</p><h2>${esc(k.name)}</h2>${k.note ? `<p>${esc(k.note)}</p>` : ""}${k.cover_path ? `<div class="covrow"><img alt="Portada propuesta" data-photo="${esc(k.cover_path)}"><p>Trae portada. Se pondrá al crear la colección; luego puedes cambiarla.</p></div>` : ""}
        ${n ? `<div class="ipics">${mine.map((g, i) => `<button data-pic="${g.id}" aria-label="Ver foto ${i + 1} de ${n}">${thumb(g)}</button>`).join("")}</div>` : `<p class="hint">No trae fotos. Si te gusta la idea, créala y luego añades las tuyas.</p>`}
        <div class="row">${k.col ? "" : `<button class="btn line" data-ino>Descartar</button>`}<button class="btn" data-iyes>${k.col ? (n === 1 ? "Meterla en la colección" : `Meter las ${n} en la colección`) : "Crear colección"}</button></div><p class="hint">${n ? "Las fotos entran como borradores, con el encuadre de quien las propuso si lo ha hecho. " : ""}${k.col ? `${paid("photo") ? `Por cada una, quien la propuso gana ${paid("photo")}, hasta el tope del día. ` : ""}Tócalas para verlas o quitar alguna.` : [paid("idea") && `Quien la propuso gana ${paid("idea")}`, n && paid("photo") && `${paid("idea") ? "y" : "Quien la propuso gana"} ${paid("photo")} por cada foto`].filter(Boolean).join(", ").replace(/.$/, "$&, hasta el tope del día.")}</p></article>`; }).join("")}
      ${loose.length ? `<div class="deal-auto"><h3>${loose.length === 1 ? "Una foto propuesta" : `${loose.length} fotos propuestas`}</h3>${loose.map((g) => `<div class="sug" data-g="${g.id}">${thumb(g)}<div><b>${esc(g.name || "Sin nombre")}</b><span>${esc(g.who.display_name)}${g.note ? `: ${esc(g.note)}` : ""}</span>${g.collection_id ? `<span>Para ${esc(colNames.get(g.collection_id) || "una colección que ya no está")}</span>` : ""}<div class="row"><button class="btn line" data-no>Descartar</button><button class="btn" data-yes ${queue.some((q) => q.sug === g.id) ? "disabled" : ""}>Usar</button></div></div></div>`).join("")}${loose.length > 1 ? `<button class="btn line" data-useall>Usar todas</button>` : ""}<p class="hint">Al publicarla o guardarla, ${paid("photo") ? `quien la propuso gana ${paid("photo")}, hasta el tope del día` : "se le avisa a quien la propuso"}.</p></div>` : ""}
      ${pub.length && none.length ? `<p class="hint">Sin fotos publicadas: ${none.map((r) => esc(r.name.toLowerCase())).join(", ")}. Mientras tanto saldrá la rareza más cercana.</p>` : ""}
      ${here.length > 1 && !secret ? `<button class="btn line" data-pick aria-pressed="${!!sel}">${sel ? "Dejar de seleccionar" : "Seleccionar varias"}</button>` : ""}
      ${!secret && !sel && cards.length + sugg.length > 1 ? `<button class="btn line" data-dup>Fotos repetidas</button>` : ""}
      ${drafts.length && !sel ? `<button class="btn line" data-puball>${drafts.length === 1 ? "Publicar el borrador" : `Publicar los ${drafts.length} borradores`}</button>` : ""}
      ${!secret && !sel && drafts.length > 1 ? `<button class="btn line" data-tiers>Elegir rarezas de los ${drafts.length} borradores</button>` : ""}
      <div class="chips" role="group" aria-label="Estado">${[["all", "Todas"], ["published", "Publicadas"], ["draft", "Borradores"], ["withdrawn", "Retiradas"]].map(([k, l]) => `<button data-s="${k}" aria-pressed="${state === k}">${l} ${n(k)}</button>`).join("")}</div>
      <div class="grid allp"></div>
      ${here.length || secret ? "" : `<div class="empty"><h2>Sube la primera foto</h2><p>Elige una o varias. Luego les pones nombre, rareza y colección.</p></div>`}`;
    if (sel) el.insertAdjacentHTML("beforeend", `<div class="dealbar selbar"><div class="row"><p></p><button class="link" data-all></button></div><div class="row"><button class="btn" data-do="pub">Publicar</button><button class="btn line" data-do="edit">Cambiar</button><button class="btn danger" data-do="del">Eliminar</button></div></div>`);
    loadPhotos(el); thumbs(el);
    $("[data-tiers]", el)?.addEventListener("click", async () => { const rows = drafts.map((c) => ({ id: c.id, col: c.collection_id, art: c.thumb_path, tier: null })).sort((a, b) => (a.col > b.col) - (a.col < b.col)), [ok] = await choose(rows, true); if (!ok) return;
      run(null, async () => { for (const t of new Set(rows.map((q) => q.tier).filter(Boolean))) await byParts(rows.filter((q) => q.tier === t).map((q) => q.id), (ids) => table(sb.from("cards").update({ tier: t }).in("id", ids))); await again(); toast("Rarezas guardadas"); }); });
    $("[data-pick]", el)?.addEventListener("click", () => { sel = sel ? null : new Set(); fotos(el); });
    if (sel) selection(el, list);
    $("input[type=file]", el).onchange = (e) => { if (secret) { const f = e.target.files[0]; e.target.value = ""; return f && meet(bond, { file: f }); } addFiles([...e.target.files]); e.target.value = ""; };
    $("[data-view]", el)?.addEventListener("change", (e) => { view = e.target.value || null; fotos(el); });
    // Compara todas las cartas y las fotos propuestas, sea cual sea la colección elegida
    $("[data-dup]", el)?.addEventListener("click", async () => {
      dups();
    });
    $("[data-puball]", el)?.addEventListener("click", async (e) => {
      const b = e.currentTarget, blank = drafts.filter((c) => c.name === "Sin nombre").length, many = drafts.length > 1;
      if (!(await ask(many ? `¿Publicar ${drafts.length} cartas?` : "¿Publicar esta carta?", `${many ? "Podrán" : "Podrá"} salir en los sobres desde ya.${blank ? ` Ojo: ${blank === 1 ? "hay 1" : `hay ${blank}`} sin nombre.` : ""}`, "Publicar"))) return;
      run(b, async () => { await byParts(drafts.map((c) => c.id), (ids) => table(sb.from("cards").update({ status: "published" }).in("id", ids))); await again(); toast(many ? `${drafts.length} cartas publicadas` : "Carta publicada"); });
    });
    $$("[data-s]", el).forEach((b) => (b.onclick = () => { state = b.dataset.s; fotos(el); }));
    pour($(".allp", el), list, (c) => `<button class="cell ${c.status}" data-id="${c.id}" ${sel ? `aria-pressed="${sel.has(c.id)}"` : ""}>${cardHTML(c)}<span>${esc(c.name)}</span>${c.status === "published" ? "" : `<em>${c.status === "draft" ? "Borrador" : "Retirada"}</em>`}</button>`, (id, b) => {
      if (!sel) { const c = cards.find((x) => x.id === id); return c.tier === 8 ? meet(bond, { card: c }) : edit(c); }
      sel.has(id) ? sel.delete(id) : sel.add(id);
      b.setAttribute("aria-pressed", sel.has(id)); el.bar();
    });
    $$("[data-g]", el).forEach((d) => {
      const g = sugg.find((x) => x.id === d.dataset.g);
      d.use = () => use(g);
      $("[data-yes]", d).onclick = (e) => run(e.target, async () => { await d.use(); fotos(el); $("#queue").scrollIntoView({ behavior: "smooth" }); });
      $("[data-no]", d).onclick = async (e) => {
        const b = e.target, r = await why("¿Descartar esta foto?", `Se borrará, y ${g.who.display_name} recibirá un aviso.`); if (r === null) return;
        run(b, () => discard(g, r));
      };
    });
    $("[data-useall]", el)?.addEventListener("click", (e) => run(e.target, async () => {
      for (const d of $$("[data-g]", el)) if (!queue.some((q) => q.sug === d.dataset.g)) await d.use();
      fotos(el); if (queue.length > 1) { await choose(queue); paintQueue(); } $("#queue").scrollIntoView({ behavior: "smooth" });
    }));
    $$("[data-cover]", el).forEach((d) => {
      const k = covers.find((x) => x.id === d.dataset.cover);
      $("[data-yes]", d).onclick = (e) => run(e.target, async () => { await adopt(k, k.collection_id); await again(); toast("Portada puesta"); });
      $("[data-no]", d).onclick = async (e) => { const b = e.target; if (await ask("¿Descartar esta portada?", `La de ${k.who.display_name} se borrará.`, "Descartar", true)) run(b, async () => { const p = await rpc("resolve_cover", { p_idea: k.id, p_accept: false }); if (p) await removeFiles([p]); await again(); }); };
    });
    $$("[data-idea]", el).forEach((d) => {
      const k = groups.find((x) => x.id === d.dataset.idea), mine = k.pics;
      $$("[data-pic]", d).forEach((b, i) => (b.onclick = () => look(k, mine, i)));
      $("[data-iyes]", d).onclick = (e) => run(e.target, () => accept(k, mine, e.target));
      if (!k.col) $("[data-ino]", d).onclick = async (e) => {
        const b = e.target, r = await why(`¿Descartar «${k.name}»?`, `${mine.length ? "La colección no se crea. Sus fotos se quedan como propuestas sueltas, por si quieres usar alguna." : "La colección no se crea."} ${k.who.display_name} recibirá un aviso.`); if (r === null) return;
        run(b, async () => { await rpc("reject_idea", { p_id: k.id, p_reason: r }); if (k.cover_path) { const p = await rpc("resolve_cover", { p_idea: k.id, p_accept: false }); if (p) await removeFiles([p]).catch(() => {}); } await again(); toast("Colección descartada"); });
      };
    });
    paintQueue();
  }

  const meet = async (bond, o) => (await import("./bond.js")).meet({ bond, again, ...o });
  // Pasa la portada propuesta a la colección
  async function adopt(k, col) {
    const { data, error } = await sb.storage.from("fotos").download(k.cover_path); if (error) return toast("Esa portada ya no está disponible", true);
    const path = `sobres/${crypto.randomUUID()}`, old = cols.find((c) => c.id === col)?.cover_path; await upload(path, await (await import("./cover.js")).clean(data)); await table(sb.from("collections").update({ cover_path: path }).eq("id", col));
    const p = await rpc("resolve_cover", { p_idea: k.id, p_accept: true }); await removeFiles([p, old]).catch(() => {});
  }
  // Fotos propuestas agrupadas: las colecciones nuevas y las que van a una que ya existe
  const grouped = () => [...ideas.map((k) => ({ ...k, pics: sugg.filter((g) => g.idea_id === k.id) })), ...cols.map((c) => {
    const pics = sugg.filter((g) => g.collection_id === c.id && !queue.some((q) => q.sug === g.id));
    return { id: `c${c.id}`, col: c.id, name: c.name, by: [...new Set(pics.map((g) => g.who.display_name))].join(" y "), note: [...new Set(pics.map((g) => g.note).filter(Boolean))].join(". "), pics };
  }).filter((k) => k.pics.length)];
  // Pasa una foto propuesta a la cola de publicar
  async function use(g) {
    const { data, error } = await sb.storage.from("fotos").download(g.photo_path);
    if (error) return toast("Esa foto ya no está disponible", true);
    const bmp = await createImageBitmap(data), c = document.createElement("canvas"); c.width = bmp.width; c.height = bmp.height; c.getContext("2d").drawImage(bmp, 0, 0);
    queue.push({ ...(g.frame ? toQueue(c, g.frame) : { src: c, zoom: 1, x: 0.5, y: 0.4 }), name: g.name, tier: null, col: cols.some((k) => k.id === g.collection_id) ? g.collection_id : last.col, fx: "", sug: g.id, by: g.user_id });
    return true;
  }
  // Pide un motivo opcional. Devuelve null si se arrepiente
  const why = (title, text) => new Promise((ok) => {
    let r = null; const s = sheet(`<h2>${esc(title)}</h2><p>${esc(text)}</p><form class="stack"><label>Motivo (opcional)<input name="r" maxlength="200" autocomplete="off" placeholder="Por ejemplo: sale muy oscura"></label><div class="chips">${["Está repetida", "Sale muy oscura", "No pega con la colección"].map((t) => `<button type="button" data-w>${t}</button>`).join("")}</div><div class="row"><button type="button" class="btn ghost" data-n>Cancelar</button><button class="btn danger">Descartar</button></div></form>`, { onclose: () => ok(r) });
    const f = $("form", s); $$("[data-w]", s).forEach((b) => (b.onclick = () => (f.r.value = b.textContent))); $("[data-n]", s).onclick = () => s.close(); f.onsubmit = (e) => { e.preventDefault(); r = f.r.value.trim(); s.close(); };
  });
  const discard = async (g, reason = "") => { const p = await rpc("reject_photos", { p_ids: [g.id], p_reason: reason }); if (p.length) await removeFiles(p); queue = queue.filter((q) => q.sug !== g.id); await again(); };
  // Ver las fotos de una colección propuesta, una a una
  function look(k, mine, i) {
    const g = mine[i], s = sheet(`<h2>${esc(k.name)}</h2><img class="bigpic" alt="Foto ${i + 1}" data-photo="${esc(g.photo_path)}">${g.frame ? `<p class="hint mid">Ya viene encuadrada por ${esc(g.who?.display_name || "quien la propuso")}. Aquí la ves entera.</p>` : ""}<div class="bnav"><button data-d="-1" aria-label="Foto anterior" ${i ? "" : "disabled"}>${icon("back")}</button><span>${i + 1} de ${mine.length}</span><button data-d="1" aria-label="Foto siguiente" ${i < mine.length - 1 ? "" : "disabled"}>${icon("next")}</button></div><button class="link center" data-out>Quitar esta foto</button>`);
    $$("[data-d]", s).forEach((b) => (b.onclick = () => { s.remove(); s.close(); look(k, mine, i + +b.dataset.d); }));
    $("[data-out]", s).onclick = async (e) => { const b = e.target, r = await why("¿Quitar esta foto?", "Se borrará y no entrará en la colección. Quien la mandó recibirá un aviso."); if (r !== null) run(b, async () => { await discard(g, r); s.close(); toast("Foto quitada"); }); };
  }
  // Crea la colección y mete dentro todas sus fotos como borradores
  async function accept(k, mine, btn) {
    const id = k.col || (await rpc("resolve_idea", { p_id: k.id, p_accept: true })); if (!id) return again();
    if (!k.col && k.cover_path) { btn.textContent = "Poniendo portada"; await adopt(k, id).catch((e) => toast(e.message, true)); }
    const before = queue; queue = []; view = last.col = id; state = "all";
    try {
      if (!k.col) { cols.unshift({ id, name: k.name }); colNames.set(id, k.name); }
      for (const g of mine) { btn.textContent = `Foto ${queue.length + 1} de ${mine.length}`; await use({ ...g, collection_id: id }); }
      if (queue.length) { const [ok, want] = await choose(queue); if (!ok) fillRest(queue, want); await save(document.createElement("button"), "draft"); } else await again();
    } finally { queue = before.concat(queue); }
    paint(); toast(k.col ? `Fotos dentro de ${k.name}` : mine.length ? `${k.name} creada con sus fotos` : `${k.name} creada`);
  }

  // Selección múltiple: publicar, cambiar o eliminar varias de golpe
  function selection(el, list) {
    for (const id of sel) if (!list.some((c) => c.id === id)) sel.delete(id);   // solo cuenta lo que se ve
    const some = () => cards.filter((c) => sel.has(c.id)), count = (n) => (n === 1 ? "1 carta" : `${n} cartas`);
    const upd = (v) => byParts([...sel], (ids) => table(sb.from("cards").update(v).in("id", ids)));
    const all = $("[data-all]", el), done = async (msg) => { sel = null; await again(); toast(msg); };
    el.bar = () => {
      $(".selbar p", el).textContent = sel.size ? `${count(sel.size)} ${sel.size === 1 ? "seleccionada" : "seleccionadas"}` : "Toca las que quieras";
      all.textContent = sel.size === list.length ? "Ninguna" : "Todas";
      $$("[data-do]", el).forEach((b) => (b.disabled = !sel.size));
      if (sel.size) $('[data-do="pub"]', el).disabled = !some().some((c) => c.status !== "published");
    };
    all.onclick = () => { sel = new Set(sel.size === list.length ? [] : list.map((c) => c.id)); $$("[data-id]", el).forEach((b) => b.setAttribute("aria-pressed", sel.has(b.dataset.id))); el.bar(); };
    $('[data-do="pub"]', el).onclick = async (e) => {
      const go = some().filter((c) => c.status !== "published"), blank = go.filter((c) => c.name === "Sin nombre").length;
      if (blank && !(await ask(`¿Publicar ${count(go.length)}?`, `Ojo: ${blank === 1 ? "hay 1" : `hay ${blank}`} sin nombre.`, "Publicar"))) return;
      run(e.target, async () => { await byParts(go.map((c) => c.id), (ids) => table(sb.from("cards").update({ status: "published", withdrawn_by: null }).in("id", ids))); await done(`${count(go.length)} en los sobres`); });
    };
    $('[data-do="del"]', el).onclick = async (e) => {
      if (!(await ask(`¿Eliminar ${count(sel.size)}?`, "Se borran para siempre, también de los álbumes de quien las tenga.", "Eliminar", true))) return;
      run(e.target, async () => { const go = some(); await byParts(go.map((c) => c.id), (ids) => table(sb.from("cards").delete().in("id", ids))); await byParts(go.flatMap((c) => [c.photo_path, c.thumb_path, c.source_path].filter(Boolean)), removeFiles); await done(`${count(go.length)} menos`); });
    };
    $('[data-do="edit"]', el).onclick = () => {
      const keep = `<option value="-" selected>Sin cambios</option>`;
      const s = sheet(`<h2>Cambiar ${count(sel.size)}</h2><form><label>Rareza<select name="tier">${keep}${rarOpts()}</select></label><label>Efecto especial<select name="fx">${keep}${fxOpts()}</select></label><label>Colección<select name="col">${keep}${colOpts()}</select></label><label>Estado<select name="st">${keep}<option value="published">Publicada</option><option value="draft">Borrador</option><option value="withdrawn">Retirada</option></select></label><button class="btn big">Guardar cambios</button></form>`);
      $("form", s).onsubmit = (e) => {
        e.preventDefault(); const f = e.target, v = {};
        if (f.tier.value !== "-") v.tier = +f.tier.value;
        if (f.fx.value !== "-") v.effect = f.fx.value || null;
        if (f.col.value !== "-") v.collection_id = f.col.value;
        if (f.st.value !== "-") v.status = f.st.value;
        if (!Object.keys(v).length) return toast("Elige qué quieres cambiar", true);
        run($("form .btn", s), async () => { const n = sel.size; await upd(v); s.close(); await done(`${count(n)} ${n === 1 ? "cambiada" : "cambiadas"}`); });
      };
    };
    el.bar();
  }

  async function addFiles(files) {
    let bad = 0;
    $("#queue").innerHTML = `<div class="load"></div>`;
    for (const f of files.slice(0, 40)) {
      try {
        // Se redibuja en un lienzo: gira bien, pesa menos y se borra la ubicación GPS
        const bmp = await createImageBitmap(f), k = Math.min(1, 2200 / Math.max(bmp.width, bmp.height));
        const c = document.createElement("canvas"); c.width = Math.round(bmp.width * k); c.height = Math.round(bmp.height * k);
        c.getContext("2d").drawImage(bmp, 0, 0, c.width, c.height); bmp.close();
        queue.push({ src: c, zoom: 1, x: 0.5, y: 0.4, name: "", tier: null, col: last.col, fx: "" });
      } catch { bad++; }
    }
    if (bad) toast(`${bad === 1 ? "Una foto no se ha podido leer" : `${bad} fotos no se han podido leer`}. Prueba en JPG o PNG.`, true);
    if (queue.length === 1) queue[0].tier ??= last.tier;
    if (files.length > 40) toast("De 40 en 40, por favor. He cogido las primeras 40.");
    paintQueue(); if (queue.length > 1 && queue.some((q) => !q.tier)) { await choose(queue); paintQueue(); }
  }
  // Lo recomendado para lo que está en cola o en una lista, contando lo que cada colección ya tiene
  const wanted = (rows) => { const w = {}; for (const col of new Set(rows.map((q) => q.col))) { const have = {}, mine = rows.filter((q) => q.col === col), ids = new Set(mine.map((q) => q.id).filter(Boolean)); for (const c of cards) if (c.collection_id === col && c.status !== "withdrawn" && c.tier < 8 && !ids.has(c.id)) have[c.tier] = (have[c.tier] || 0) + 1; merge(w, plan(mine.length, have, !!cols.find((k) => k.id === col)?.wheel)); } return w; };
  const noted = (rows) => { const l = [...new Set(rows.map((q) => q.col))], n = l.length === 1 ? cards.filter((c) => c.collection_id === l[0] && c.status !== "withdrawn" && c.tier < 8 && !rows.some((q) => q.id === c.id)).length : 0; return n ? `Cuenta con las ${n} que ya tiene la colección.` : ""; };
  const choose = async (rows, part = false) => { const many = new Set(rows.map((q) => q.col)).size > 1, items = rows.map((q) => ({ art: q.src || q.art, tier: q.tier, col: part && many ? colNames.get(q.col) || "" : "" })), want = wanted(rows), ok = await pickTiers(items, want, me.rarities, part && many ? "Son los borradores de todas tus colecciones." : noted(rows), part); rows.forEach((q, k) => (q.tier = items[k].tier)); return [ok, want]; };
  const tally = () => { const no = queue.filter((q) => !q.tier).length; return (no ? `<span>Sin elegir: ${no}</span>` : "") + me.rarities.map((r) => [r, queue.filter((q) => q.tier === r.tier).length]).filter(([, n]) => n).map(([r, n]) => `<span class="rar t${r.tier}">${esc(r.name)}: ${n}</span>`).join(""); };
  function drawCrop(q, canvas, w, h) {
    canvas.width = w; canvas.height = h;
    const s = Math.max(w / q.src.width, h / q.src.height) * q.zoom, sw = w / s, sh = h / s;
    const g = canvas.getContext("2d"); g.imageSmoothingQuality = "high";
    g.drawImage(q.src, (q.src.width - sw) * q.x, (q.src.height - sh) * q.y, sw, sh, 0, 0, w, h);
  }
  function paintQueue() {
    const el = $("#queue"); if (!el) return;
    if (!queue.length) { el.innerHTML = ""; return; }
    el.innerHTML = `<h2>${queue.length === 1 ? "1 foto por publicar" : `${queue.length} fotos por publicar`}</h2>${queue.length > 1 ? `<div class="deal-auto"><h3>Rarezas</h3><p class="tally">${tally()}</p><button class="btn line" data-deal>${queue.some((q) => !q.tier) ? "Elegir rarezas" : "Cambiar rarezas"}</button></div>` : ""}<p class="hint">Arrastra la foto para encuadrarla.</p>
      ${queue.map((q, i) => `<div class="draft" data-i="${i}"><div class="card t${q.tier || 1}"><div class="ph"><canvas></canvas></div><i class="fr"></i></div><div class="f">
        <label>Nombre<input data-n maxlength="40" value="${esc(q.name)}" autocomplete="off"></label>
        <label>Rareza<select data-r>${q.tier ? "" : `<option value="" selected disabled>Elegir</option>`}${rarOpts(q.tier)}</select></label>
        <label>Efecto especial<select data-e>${fxOpts(q.fx)}</select></label>
        <label>Colección<select data-c>${colOpts(q.col)}</select></label>
        <label>Zoom<input data-z type="range" min="1" max="3" step="0.02" value="${q.zoom}"></label>
        <button class="link" data-x>Quitar</button></div></div>`).join("")}
      <div class="row"><button class="btn line" data-save="draft">Guardar borrador</button><button class="btn" data-save="published">Publicar</button></div>`;
    $("[data-deal]", el)?.addEventListener("click", async () => { await choose(queue); paintQueue(); });
    $$(".draft", el).forEach((d) => {
      const q = queue[+d.dataset.i], cv = $("canvas", d), draw = () => drawCrop(q, cv, 360, 480);
      const fx = () => {
        const card = $(".card", d); $(".fx, .foil", card)?.remove();
        card.className = `card live t${q.tier || 1} ${q.fx ? `fx-${q.fx}` : ""}`;
        if (FOILS.has(q.fx)) cv.insertAdjacentHTML("afterend", `<i class="foil f-${q.fx}"></i>`);
        else if (q.fx) { cv.insertAdjacentHTML("afterend", `<canvas class="fx" data-fx="${q.fx}"></canvas>`); loadPhotos(card); }
      };
      draw(); fx();
      $("[data-e]", d).onchange = (e) => { q.fx = e.target.value; fx(); };
      $("[data-n]", d).oninput = (e) => (q.name = e.target.value);
      $("[data-r]", d).onchange = (e) => { last.tier = q.tier = +e.target.value; fx(); if ($(".tally", el)) $(".tally", el).innerHTML = tally(); };
      $("[data-c]", d).onchange = (e) => (last.col = q.col = e.target.value);
      $("[data-z]", d).oninput = (e) => { q.zoom = +e.target.value; draw(); };
      $("[data-x]", d).onclick = () => { queue.splice(queue.indexOf(q), 1); paintQueue(); };
      let at = null;
      cv.onpointerdown = (e) => { at = [e.clientX, e.clientY]; cv.setPointerCapture(e.pointerId); };
      cv.onpointerup = cv.onpointercancel = () => (at = null);
      cv.onpointermove = (e) => {
        if (!at) return;
        const s = Math.max(cv.clientWidth / q.src.width, cv.clientHeight / q.src.height) * q.zoom;
        const rx = q.src.width * s - cv.clientWidth, ry = q.src.height * s - cv.clientHeight, cl = (v) => Math.max(0, Math.min(1, v));
        if (rx > 1) q.x = cl(q.x - (e.clientX - at[0]) / rx);
        if (ry > 1) q.y = cl(q.y - (e.clientY - at[1]) / ry);
        at = [e.clientX, e.clientY]; draw();
      };
    });
    $$("[data-save]", el).forEach((b) => (b.onclick = () => save(b, b.dataset.save)));
  }
  const blob = (q, w, h, k) => new Promise((ok, no) => { const c = document.createElement("canvas"); drawCrop(q, c, w, h); shrink(c, k).then(ok, no); });
  function save(btn, status) {
    // Los borradores pueden ir sin nombre; para publicar sí hace falta
    if (status === "draft") queue.forEach((q) => { if (!q.name.trim()) q.name = "Sin nombre"; });
    const empty = queue.findIndex((q) => !q.name.trim());
    if (queue.some((q) => !q.tier)) { toast("Falta elegir la rareza de alguna foto", true); return choose(queue).then(paintQueue); }
    if (empty >= 0) { $$("[data-n]")[empty].focus(); return toast("Ponle nombre a cada foto", true); }
    return run(btn, async () => {
      let done = 0; const now = new Set(queue);   // las que se añadan mientras sube se quedan en la cola
      try {
        while (now.has(queue[0])) {
          const q = queue[0], id = crypto.randomUUID(), photo_path = `cartas/${id}.jpg`, thumb_path = `cartas/${id}_m.jpg`, source_path = `cartas/${id}_o.jpg`;
          btn.textContent = `Subiendo ${done + 1} de ${now.size}`;
          await Promise.all([upload(photo_path, await blob(q, W, H, Q.big)), upload(thumb_path, await blob(q, 360, 480, Q.mini)), upload(source_path, await shrink(slim(q.src), Q.src))]);
          try { await table(sb.from("cards").insert({ collection_id: q.col, tier: q.tier || 1, effect: q.fx || null, name: q.name.trim(), photo_path, thumb_path, source_path, status, author: q.by || me.id })); }
          catch (e) { await removeFiles([photo_path, thumb_path, source_path]).catch(() => {}); throw e; }
          if (q.sug) { const p = await rpc("resolve_suggestion", { p_id: q.sug, p_accept: true }); if (p) await removeFiles([p]).catch(() => {}); }
          queue.shift(); done++;
        }
        toast(status === "published" ? `${done === 1 ? "Publicada" : `${done} publicadas`}. Ya pueden salir en los sobres` : "Guardado como borrador");
      } finally { await again(); }
    });
  }

  function edit(c) {
    const s = sheet(`<div class="tilt">${cardHTML(c, { full: true })}</div>
      <form><label>Nombre<input name="nm" maxlength="40" value="${esc(c.name)}" required></label><label>Rareza<select name="tier">${rarOpts(c.tier)}</select></label><label>Efecto especial<select name="fx">${fxOpts(c.effect)}</select></label><label>Colección<select name="col">${colOpts(c.collection_id)}</select></label><label>Foto de<select name="who">${people.map((p) => `<option value="${p.id}" ${p.id === c.author ? "selected" : ""}>${esc(p.display_name)}</option>`).join("")}${c.author && people.some((p) => p.id === c.author) ? "" : `<option value="" selected>Sin indicar</option>`}</select></label><button class="btn big">Guardar cambios</button></form><button class="btn line" data-frame>Encuadrar foto</button>
      <div class="row">${c.status === "published" ? `<button class="btn line" data-st="withdrawn">Retirar</button>` : `<button class="btn line" data-st="published">Publicar</button>`}<button class="btn danger" data-del>Eliminar</button></div>`, { cls: "detail" });
    const upd = (v) => table(sb.from("cards").update(v).eq("id", c.id));
    $("form", s).onsubmit = (e) => { e.preventDefault(); const f = e.target; run($("form .btn", s), async () => { await upd({ name: f.nm.value.trim(), tier: +f.tier.value, effect: f.fx.value || null, collection_id: f.col.value, author: f.who.value || null }); s.close(); toast("Cambios guardados"); await again(); }); };
    $("[data-frame]", s).onclick = async (e) => { const b = e.target; run(b, async () => { const m = await import("./crop.js"); s.close(); await m.frame(c, again); }); };
    $("[data-st]", s).onclick = (e) => run(e.target, async () => { const st = e.target.dataset.st; await upd({ status: st, withdrawn_by: null }); s.close(); toast(st === "published" ? "Publicada" : "Retirada de sobres y álbumes"); await again(); });
    $("[data-del]", s).onclick = async (e) => {
      if (!(await ask("¿Eliminar esta foto?", "Se borra para siempre, también de los álbumes de quien la tenga.", "Eliminar", true))) return;
      run(e.target, async () => { await removeFiles([c.photo_path, c.thumb_path, c.source_path].filter(Boolean)); await table(sb.from("cards").delete().eq("id", c.id)); s.close(); toast("Foto eliminada"); await again(); });
    };
  }

  // ── Colecciones ──
  async function changeCover(file, old, set, name) {
    if (name) {   // colección: vale cualquier foto, con forma de sobre
      const b = await (await import("./cover.js")).makeCover(file, name); if (!b) return;
      toast("Subiendo diseño"); const path = `sobres/${crypto.randomUUID()}`; await upload(path, b); await set(path); if (old) await removeFiles([old]); return toast("Diseño del sobre cambiado");
    }
    toast("Subiendo diseño");
    const bmp = await createImageBitmap(file), c = document.createElement("canvas"), w = 800, h = 1200, r = Math.min(w / bmp.width, h / bmp.height);
    c.width = w; c.height = h; c.getContext("2d").drawImage(bmp, (w - bmp.width * r) / 2, (h - bmp.height * r) / 2, bmp.width * r, bmp.height * r);
    const b = await new Promise((ok) => c.toBlob(ok, "image/webp", 0.88)), path = `sobres/${crypto.randomUUID()}`;
    await upload(path, b); await set(path);
    if (old) await removeFiles([old]);
    toast("Diseño del sobre cambiado");
  }
  const when = (d) => new Date(d).toLocaleString("es-ES", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" });
  function colecciones(el) {
    const MIN = 8, has = (k) => cards.filter((c) => c.collection_id === k.id && c.status === "published").length, live = (k) => k.active && !k.base && !k.wheel && !k.ends_at && has(k) >= MIN;   // igual que private.rotating()
    const turns = cols.filter(live).length, now = new Set(me2.collections.filter((k) => k.open && !k.event).map((k) => k.id));
    const setConf = async (v) => { await table(sb.from("settings").update(v).eq("id", true)); await again(); };
    el.innerHTML = `<div class="colrow" data-g><div class="pk">${packArt(me2.general_cover, "Sobre del Comando")}</div><div><h3>Sobre del Comando</h3><p>Gratis cada ${(+conf.free_hours).toLocaleString("es-ES")} h. Lleva cartas de todas las colecciones y las suyas propias.</p><div class="acts"><label class="link">Diseño del sobre<input type="file" accept="image/*"></label></div></div></div>
      <div class="deal-auto"><h3>Rotación</h3><p class="hint">Cada vez hay un sobre de colección y al acabar el plazo pasa al siguiente. Con 4 colecciones de 10 cartas o más, salen dos a la vez.</p><label>Cada sobre dura<select data-days>${[1, 2, 3, 5, 7, 14, 30].concat([1, 2, 3, 5, 7, 14, 30].includes(conf.rotation_days) ? [] : conf.rotation_days).map((d) => `<option value="${d}" ${d === conf.rotation_days ? "selected" : ""}>${d === 1 ? "1 día" : `${d} días`}</option>`).join("")}</select></label></div>
      <form class="inline"><label>Colección nueva<input name="nm" maxlength="40" required autocomplete="off"></label><button class="btn">Crear</button></form>
      ${cols.filter((k) => k.secret).map((k) => { const n = cards.filter((c) => c.collection_id === k.id && c.status === "published").length; return `<div class="colrow bondrow" data-secret><div class="pk">${k.cover_path ? packArt(k.cover_path, k.name) : bondCover(k.name)}</div><div><h3>${esc(k.name)}</h3><p>${n ? `${n} ${n === 1 ? "carta" : "cartas"} de Lealtad` : "Todavía sin cartas"}</p><p class="ev">Secreta: solo la ve quien tiene alguna de sus cartas.</p><div class="acts"><label class="link">Nueva quedada<input type="file" accept="image/*" data-meet></label><button class="link" data-see>Ver cartas</button><label class="link">Marco de las cartas<input type="file" accept="image/*" data-frame></label><label class="link">Tapa del álbum<input type="file" accept="image/*" data-tapa></label></div></div></div>`; }).join("")}
      ${cols.filter((k) => !k.secret).map((k) => `<div class="colrow" data-k="${k.id}"><div class="pk">${packArt(k.base ? me2.general_cover : k.cover_path, k.name, colHue.get(k.id) ?? null)}</div><div><h3>${esc(k.name)}</h3><p>${cards.filter((c) => c.collection_id === k.id && c.status === "published").length} publicadas${k.active ? "" : ", oculta"}</p>${k.base ? `<p class="ev">Solo salen en el sobre Comando. Para las fotos que no sepas dónde meter.</p>` : ""}${k.wheel ? `<p class="ev">Solo sale en su ruleta. Se maneja desde Eventos.</p>` : ""}${k.active && !k.base && !k.wheel && !k.ends_at && has(k) < MIN ? `<p class="ev">Sin sobre propio todavía: ${MIN - has(k) === 1 ? "le falta 1 carta" : `le faltan ${MIN - has(k)} cartas`}. Mientras, salen en el sobre Comando.</p>` : ""}${!k.ends_at && now.has(k.id) ? `<p class="ev">Disponible ahora${conf.rotates_at && now.has(k.id) && turns > 1 ? `, hasta el ${when(conf.rotates_at)}` : ""}</p>` : ""}${k.ends_at ? `<p class="ev">Evento: ${when(k.starts_at)} a ${when(k.ends_at)}</p>` : ""}
        <div class="acts"><label class="link">Añadir fotos<input type="file" accept="image/*" multiple data-add></label><button class="link" data-a="see">Ver fotos</button><button class="link" data-a="name">Cambiar nombre</button>${k.base ? "" : `<label class="link">Diseño del sobre<input type="file" accept="image/*"></label>${k.cover_path ? `<button class="link" data-a="clean">Quitar fondo</button>` : ""}`}${!k.ends_at && turns > 1 && !now.has(k.id) && live(k) ? `<button class="link" data-a="now">Poner ahora</button>` : ""}${k.base || k.wheel ? "" : `<button class="link" data-a="event">Evento</button><button class="link" data-a="hide">${k.active ? "Ocultar" : "Mostrar"}</button>`}${k.base || cards.some((c) => c.collection_id === k.id) ? "" : `<button class="link" data-a="del">Eliminar</button>`}</div></div></div>`).join("")}
      <p class="hint">El diseño del sobre queda mejor en vertical (2:3) y con fondo transparente. Una colección tiene su propio sobre cuando llega a 8 cartas publicadas. Al ocultar una colección, sus cartas dejan de verse en sobres y álbumes.</p>
      <button class="btn line" data-zip>Descargar copia de todo</button><p class="hint">Un ZIP con todas las fotos, los diseños de sobre y los datos. Guárdalo en un sitio privado.</p>`;
    $("[data-days]", el).onchange = (e) => run(null, async () => { const d = +e.target.value; await setConf({ rotation_days: d, rotates_at: new Date(Date.now() + d * 864e5).toISOString() }); toast("Rotación cambiada"); });
    $("[data-zip]", el).onclick = (e) => { const b = e.currentTarget; run(b, async () => { try { const { backup } = await import("./backup.js"); const r = await backup((n, t) => (b.textContent = `Descargando ${n} de ${t}`)); toast(r.lost ? `Copia lista, pero faltan ${r.lost} fotos` : `Copia lista: ${r.photos} imágenes`, !!r.lost); } finally { b.textContent = "Descargar copia de todo"; } }); };
    loadPhotos(el);
    const bond = cols.find((k) => k.secret), br = $("[data-secret]", el);
    if (br) {
      const one = (s, fn) => ($(s, br).onchange = (e) => { const f = e.target.files[0]; e.target.value = ""; if (f) fn(f); }), upd = async (v) => { await table(sb.from("collections").update(v).eq("id", bond.id)); await again(); };
      one("[data-meet]", (f) => meet(bond, { file: f }));
      one("[data-tapa]", (f) => run(null, () => changeCover(f, bond.cover_path, (p) => upd({ cover_path: p }))));
      one("[data-frame]", async (f) => (await import("./bond.js")).frameFile(f, bond, upd));
      $("[data-see]", br).onclick = () => { view = bond.id; state = "all"; tab = "fotos"; paint(); scrollTo(0, 0); };
    }
    $("[data-g] input", el).onchange = (e) => e.target.files[0] && run(null, () => changeCover(e.target.files[0], me2.general_cover, async (p) => { await table(sb.from("settings").update({ general_cover: p }).eq("id", true)); await again(); }));
    $("form", el).onsubmit = (e) => { e.preventDefault(); run($("form button", el), async () => { await table(sb.from("collections").insert({ name: e.target.nm.value.trim() })); await again(); toast("Colección creada"); }); };
    $$("[data-k]", el).forEach((d) => {
      const k = cols.find((x) => x.id === d.dataset.k), upd = async (v) => { await table(sb.from("collections").update(v).eq("id", k.id)); await again(); };
      $('[data-a="name"]', d).onclick = () => {
        const s = sheet(`<h2>Cambiar nombre</h2><form><label>Nombre<input name="nm" maxlength="40" value="${esc(k.name)}" required></label><button class="btn big">Guardar</button></form>`);
        $("form", s).onsubmit = (e) => { e.preventDefault(); run($("form button", s), async () => { await upd({ name: e.target.nm.value.trim() }); s.close(); }); };
      };
      $('[data-a="now"]', d)?.addEventListener("click", (e) => run(e.target, async () => { await setConf({ current_collection: k.id, rotates_at: new Date(Date.now() + conf.rotation_days * 864e5).toISOString() }); toast(`${k.name} ya está disponible`); }));
      if (!k.base && !k.wheel) $('[data-a="event"]', d).onclick = () => {
        const local = (x) => { const t = new Date(x); return new Date(t - t.getTimezoneOffset() * 6e4).toISOString().slice(0, 16); };
        const s = sheet(`<h2>Sobre por evento</h2><p class="hint">Su sobre solo existirá entre estas fechas y sus cartas no saldrán en el general. Lo que os toque se queda para siempre.</p><form><label>Empieza<input name="a" type="datetime-local" value="${local(k.starts_at || Date.now())}" required></label><label>Termina<input name="b" type="datetime-local" value="${local(k.ends_at || Date.now() + 864e5)}" required></label><button class="btn big">Guardar evento</button></form>${k.ends_at ? `<button class="btn line" data-off>Que deje de ser evento</button>` : ""}`);
        $("form", s).onsubmit = (e) => { e.preventDefault(); const a = new Date(e.target.a.value), b = new Date(e.target.b.value); if (!(a < b)) return toast("Tiene que terminar después de empezar", true); run($("form button", s), async () => { await upd({ starts_at: a.toISOString(), ends_at: b.toISOString(), announced: false }); s.close(); toast("Evento guardado"); }); };
        $("[data-off]", s)?.addEventListener("click", (e) => run(e.target, async () => { await upd({ starts_at: null, ends_at: null }); s.close(); }));
      };
      if (!k.base && !k.wheel) $('[data-a="hide"]', d).onclick = (e) => run(e.target, () => upd({ active: !k.active }));
      $('[data-a="del"]', d)?.addEventListener("click", (e) => run(e.target, async () => { await table(sb.from("collections").delete().eq("id", k.id)); if (k.cover_path) await removeFiles([k.cover_path]); await again(); }));
      const open = () => { view = k.id; state = "all"; tab = "fotos"; paint(); scrollTo(0, 0); };
      $('[data-a="clean"]', d)?.addEventListener("click", (e) => run(e.target, async () => {
        const { data, error } = await sb.storage.from("fotos").download(k.cover_path); if (error) throw new Error("No se ha podido abrir el diseño.");
        const b = await (await import("./cover.js")).clean(data); if (b === data) return toast("Este diseño no tiene un fondo liso que quitar");
        const path = `sobres/${crypto.randomUUID()}`; await upload(path, b); await upd({ cover_path: path }); await removeFiles([k.cover_path]).catch(() => {}); toast("Fondo quitado");
      }));
      $('[data-a="see"]', d).onclick = open;
      $("[data-add]", d).onchange = (e) => { const f = [...e.target.files]; if (f.length) { open(); addFiles(f); } };
      if (!k.base) $("input[type=file]:not([data-add])", d).onchange = (e) => e.target.files[0] && run(null, () => changeCover(e.target.files[0], k.cover_path, (p) => upd({ cover_path: p }), k.name));
    });
  }

  // ── Precios ──
  function precios(el) {
    const rs = me2.rarities.filter((r) => r.tier < 8), num = (n, v, x = "") => `<input name="${n}" type="number" inputmode="numeric" ${/min=/.test(x) ? "" : 'min="1"'} ${/max=/.test(x) ? "" : 'max="100000"'} value="${v ?? ""}" ${x}>`;
    const casa = cols.find((k) => k.base)?.name || "El Comando";
    el.innerHTML = `<form class="prices odd"><h2>Probabilidades</h2><p class="hint">Lo que puede salir en cada carta de un sobre. Común se lleva siempre lo que falte hasta 100.</p>
      <table><thead><tr><th>Rareza</th><th>En %</th><th>Sale</th></tr></thead><tbody>${rs.map((r) => `<tr><td class="rar t${r.tier}">${esc(r.name)}</td><td>${r.tier === 1 ? `<output data-com></output>` : `<input name="w${r.tier}" type="number" inputmode="decimal" min="0" max="100" step="any" value="${+r.weight}" required aria-label="Probabilidad de ${esc(r.name)}, en %">`}</td><td data-one="${r.tier}"></td></tr>`).join("")}</tbody></table>
      <p class="hint" data-sum aria-live="polite"></p>
      <label>Cartas de ${esc(casa)} en el sobre general, en %<input name="base" type="number" inputmode="decimal" min="0" max="100" step="0.1" value="${+conf.base_pct}" required></label><p class="hint" data-casa aria-live="polite"></p>
      <button class="btn big">Guardar probabilidades</button><button type="button" class="link center" data-base>Volver a las de siempre</button></form>
      <form class="prices"><h2>Sobres</h2><div class="row"><label>General, en polvo${num("pack", me2.pack_price, "required")}</label><label>De colección, en coronas${num("special", me2.special_price, "required")}</label></div>
      <label>Compras al día de cada tipo${num("limit", me2.buy_limit, 'min="0" max="50" required')}</label><p class="hint">Con 0 no se pueden comprar sobres.</p>
      <h2>Mercado Negro</h2><label>Probabilidad por carta, en %<input name="market" type="number" inputmode="decimal" min="0" max="50" step="0.1" value="${+conf.market_pct}" required></label><p class="hint" data-mk aria-live="polite"></p>
      <h2>Cartas</h2><table><thead><tr><th>Rareza</th><th>Fabricar cuesta</th><th>Repetida da</th></tr></thead><tbody>${rs.map((r) => `<tr><td class="rar t${r.tier}">${esc(r.name)}</td><td>${num(`c${r.tier}`, r.craft_cost, `max="1000000" placeholder="No se puede" aria-label="Fabricar ${esc(r.name)}"`)}</td><td>${num(`d${r.tier}`, r.dust_value, `min="0" required aria-label="Polvo por ${esc(r.name)} repetida"`)}</td></tr>`).join("")}</tbody></table>
      <p class="hint">Todo en polvo. Si dejas vacío lo que cuesta fabricar, esa rareza no se puede fabricar. Las repetidas del Mercado Negro dan 5 veces más.</p>
      <button class="btn big">Guardar precios</button><button type="button" class="link center" data-base>Volver a los precios de siempre</button></form>`;
    const o = $(".odd", el), dec = (n) => n.toLocaleString("es-ES", { maximumFractionDigits: 4 }), SIEMPRE = { w2: 20, w3: 6, w4: 1.6, w5: 0.33, w6: 0.06, w7: 0.01 };
    const suma = () => {
      const w = {}; let t = 0; for (const k in SIEMPRE) t += w[k[1]] = Math.max(0, +o[k].value || 0);
      w[1] = Math.round((100 - t) * 1e6) / 1e6; const ok = w[1] >= 0, top = (w[5] + w[6] + w[7]) / 100;
      $("[data-com]", o).textContent = ok ? dec(w[1]) : "0";
      for (const r of rs) { const v = w[r.tier]; $(`[data-one="${r.tier}"]`, o).textContent = v > 0 ? (v >= 50 ? (v >= 95 ? "casi siempre" : `${Math.round(v / 10)} de cada 10`) : `1 de cada ${fmt(Math.round(100 / v))}`) : "nunca"; }
      const uno = Math.round(1 / (1 - (1 - top) ** conf.pack_cards)), s = $("[data-sum]", o); s.classList.toggle("bad", !ok);
      s.textContent = !ok ? `Te pasas de 100 por ${dec(-w[1])}. Baja alguna para poder guardar.` : top > 0 ? `Legendaria o mejor: ${uno < 2 ? "en casi todos los sobres generales" : `en 1 de cada ${fmt(uno)} sobres generales`}. Además hay una asegurada si alguien abre ${conf.pity_max} seguidos sin ninguna.` : "Legendaria o mejor: solo la asegurada si alguien abre muchos sobres seguidos sin ninguna.";
      const cs = (+o.base.value * conf.pack_cards) / 100;
      $("[data-casa]", o).textContent = `${cs > 0 ? `De media, ${dec(Math.round(cs * 10) / 10)} de las ${conf.pack_cards} cartas de cada sobre.` : "Casi no saldrán."} No cambia la rareza: si no hay cartas suyas de la que toca, sale una de otra colección.`;
      $(".btn", o).disabled = !ok;
    };
    o.oninput = suma; suma();
    $("[data-base]", o).onclick = () => { for (const k in SIEMPRE) o[k].value = SIEMPRE[k]; o.base.value = 25; suma(); toast("Puestas las de siempre. Falta guardar"); };
    o.onsubmit = (e) => { e.preventDefault(); run($(".btn", o), async () => { await rpc("set_odds", { p_odds: Object.keys(SIEMPRE).map((k) => ({ tier: +k[1], pct: +o[k].value })) }); await table(sb.from("settings").update({ base_pct: +o.base.value }).eq("id", true)); await again(); toast("Probabilidades guardadas. Ya valen para todos"); }); };
    const f = $("form:not(.odd)", el), BASE = { pack: 100, special: 80, limit: 5, market: 2.5, c1: 60, c2: 150, c3: 500, c4: 2000, c5: 8000, c6: 20000, c7: "", d1: 2, d2: 5, d3: 12, d4: 50, d5: 200, d6: 400, d7: 800 };
    const mk = () => { const p = +f.market.value / 100, uno = (q) => { const n = Math.max(1, Math.round(1 / q)); return n === 1 ? "casi todos" : `1 de cada ${fmt(n)}`; }; $("[data-mk]", el).textContent = p > 0 ? `Sale en 1 de cada ${fmt(Math.max(1, Math.round(1 / p)))} cartas. Sobres con alguna: ${uno(1 - (1 - p) ** conf.pack_cards)} generales y ${uno(1 - (1 - p) ** conf.col_cards)} de colección.` : "No saldrá ninguna. Las que ya tenga la gente se quedan."; };
    f.market.oninput = mk; mk();
    $("[data-base]", f).onclick = () => { for (const k in BASE) f[k].value = BASE[k]; mk(); toast("Puestos los de siempre. Falta guardar"); };
    f.onsubmit = (e) => { e.preventDefault(); run($(".btn", f), async () => { await rpc("set_prices", { p_pack: +f.pack.value, p_special: +f.special.value, p_limit: +f.limit.value, p_cards: rs.map((r) => ({ tier: r.tier, craft: f[`c${r.tier}`].value ? +f[`c${r.tier}`].value : null, dust: +f[`d${r.tier}`].value })) }); await table(sb.from("settings").update({ market_pct: +f.market.value }).eq("id", true)); await again(); toast("Precios guardados. Ya valen para todos"); }); };
  }

  // ── Gente ──
  async function gente(el) {
    el.innerHTML = `<div class="load"></div>`;
    const [people, bd, invites, cum] = await Promise.all([rpc("admin_members"), rpc("admin_birthdays").catch(() => ({})), table(sb.from("invites").select("*").gt("expires_at", new Date().toISOString()).order("created_at", { ascending: false })), import("./cumple.js")]);
    const link = (t) => `${location.origin}${location.pathname}#/invitacion/${t}`, live = invites.filter((i) => i.uses < i.max_uses);
    el.innerHTML = `<form class="inline"><label>¿Para cuántas personas?<input name="n" type="number" inputmode="numeric" min="1" max="50" value="1" required></label><button class="btn">Crear invitación</button></form><p class="hint">El enlace caduca en 7 días. Quien lo tenga puede entrar hasta agotar los usos, así que mándalo solo al grupo.</p>
      ${live.map((i) => `<div class="line"><div><b>${i.max_uses - i.uses} ${i.max_uses - i.uses === 1 ? "uso libre" : "usos libres"}${i.role === "admin" ? ", para administrador" : ""}</b><span>Caduca el ${new Date(i.expires_at).toLocaleDateString("es-ES", { day: "numeric", month: "long" })}</span></div><button class="link" data-sh="${i.token}">Compartir</button><button class="link" data-rm="${i.token}">Anular</button></div>`).join("")}
      <h2>${people.length === 1 ? "1 persona" : `${people.length} personas`}</h2>
      ${people.map((p) => `<div class="line"><div class="ava sm">${esc(p.display_name[0].toUpperCase())}</div><div><b>${esc(p.display_name)}${p.role === "admin" ? " (admin)" : ""}</b><span>${fmt(p.cards)} cartas, ${fmt(p.packs_opened)} sobres abiertos</span><span>${bd[p.id] ? `Cumple el ${cum.nice(bd[p.id])}` : "Sin cumpleaños puesto"}</span></div><button class="link" data-u="${p.id}">Gestionar</button></div>`).join("")}`;
    $("form", el).onsubmit = (e) => { e.preventDefault(); run($("form button", el), async () => { const r = await table(sb.from("invites").insert({ max_uses: +e.target.n.value }).select().single()); await gente(el); await shareText("Entra en Comando Nigeria TCG", link(r.token)); }); };
    $$("[data-sh]", el).forEach((b) => (b.onclick = () => shareText("Entra en Comando Nigeria TCG", link(b.dataset.sh))));
    $$("[data-rm]", el).forEach((b) => (b.onclick = () => run(b, async () => { await table(sb.from("invites").delete().eq("token", b.dataset.rm)); await gente(el); toast("Invitación anulada"); })));
    $$("[data-u]", el).forEach((b) => (b.onclick = () => {
      const p = people.find((x) => x.id === b.dataset.u);
      const s = sheet(`<h2>${esc(p.display_name)}</h2><form class="stack"><label>Regalar<select name="t">${GIFTS.map((k) => `<option value="${k}">${gift(k, 2).replace(/^2 (de )?/, "").replace(/^./, (x) => x.toUpperCase())}</option>`).join("")}</select></label><div class="inline"><label>Cantidad<input name="n" type="number" inputmode="numeric" min="1" max="10000" value="1" required></label><button class="btn">Regalar</button></div></form><div class="menu"><button data-cu>${icon("cake")}${bd[p.id] ? "Cambiar su cumpleaños" : "Poner su cumpleaños"}</button><button data-nm>${icon("user")}Cambiar su nombre</button><button data-r>${icon("shield")}Darle una contraseña nueva</button>${p.id === me.id ? "" : `<button data-k>${icon("close")}Quitar del grupo</button>`}</div>`);
      $("form", s).onsubmit = (e) => { e.preventDefault(); run($("form button", s), async () => { const n = +e.target.n.value; await rpc("admin_give", { p_user: p.id, p_kind: e.target.t.value, p_n: n }); await refresh(); s.close(); toast(`${gift(e.target.t.value, n)} para ${p.display_name}`); }); };
      $("[data-cu]", s).onclick = () => { s.close(); cum.pick(`Cumpleaños de ${esc(p.display_name)}`, "Ese día recibirá su regalo y la app se pondrá de fiesta.", async (md) => { await rpc("admin_set_birthday", { p_user: p.id, p_md: md }); await gente(el); toast("Cumpleaños guardado"); }, { now: bd[p.id] }); };
      $("[data-nm]", s).onclick = () => {
        s.close(); const n = sheet(`<h2>Cambiar nombre</h2><form><label>Nombre<input name="nm" minlength="2" maxlength="24" value="${esc(p.display_name)}" autocomplete="off" required></label><p class="hint">Es el nombre que ve el grupo. Para entrar seguirá usando «${esc(p.username)}», y no pierde nada.</p><button class="btn big">Guardar nombre</button></form>`);
        $("form", n).onsubmit = (e) => { e.preventDefault(); run($("form button", n), async () => { await rpc("rename_member", { p_user: p.id, p_name: e.target.nm.value }); n.close(); await refresh(); await gente(el); toast("Nombre cambiado"); }); };
      };
      $("[data-r]", s).onclick = async (e) => {
        if (!(await ask("¿Cambiar su contraseña?", `La contraseña actual de ${p.display_name} dejará de valer.`, "Cambiar"))) return;
        run(e.target, async () => { const r = await resetPassword(p.id); s.close(); sheet(`<h2>Contraseña de ${esc(p.display_name)}</h2><p class="copy">${esc(r.password)}</p><p>Pásasela en privado. Podrá cambiarla desde su perfil. Al cerrar esto no se vuelve a mostrar.</p>`); });
      };
      $("[data-k]", s)?.addEventListener("click", async (e) => {
        if (!(await ask(`¿Quitar a ${p.display_name}?`, "Se borran su cuenta y su álbum. No se puede deshacer.", "Quitar", true))) return;
        run(e.target, async () => { await removeMember(p.id); s.close(); toast(`${p.display_name} ya no está en el grupo`); await gente(el); });
      });
    }));
  }

  // ── Tienda, pedidos y misiones ──
  async function tienda(el) { return (await import("./admin2.js")).tienda(el, me2); }
  async function reliquias(el) { return (await import("./reliquias.js")).admin(el, me2, { cols }); }
  async function pase(el) { return (await import("./pase.js")).admin(el, me2); }
  async function temas(el) { return (await import("./pase.js")).themes(el, conf, async () => { await again(); }); }
  async function espacio(el) { return (await import("./espacio.js")).admin(el); }
  async function canciones(el) { return (await import("./pisa.js")).admin(el); }
  async function combates(el) { return (await import("./combates.js")).admin(el, me2, async () => { me2 = await refresh(); }); }
  async function pedidos(el) { return (await import("./admin2.js")).pedidos(el, async () => { me2 = await refresh(); }); }
  async function misiones(el) { return (await import("./admin2.js")).misiones(el); }

  // ── Lo que se da por colaborar ──
  const paid = (k) => { const h = conf.help[k]; return h.n ? gift(h.k, h.n) : ""; };
  function colaborar(el) {
    const ROWS = { photo: ["Foto aceptada", "Por cada foto suya que se convierta en carta"], idea: ["Colección aceptada", "Cuando creas una colección que ha propuesto"], cover: ["Portada aceptada", "Cuando pones una portada que ha mandado"], wish: ["Sugerencia hecha", "Cuando marcas como hecha una sugerencia suya. Solo una vez por sugerencia"] }, name = (k) => gift(k, 2).replace(/^2 (de )?/, "").replace(/^./, (c) => c.toUpperCase());
    el.innerHTML = `<form class="prices"><h2>Premios por colaborar</h2><p class="hint">Elige qué se lleva cada uno y cuánto. Con 0 no se da nada.</p>${Object.entries(ROWS).map(([k, [t, h]]) => `<fieldset class="helpr" data-h="${k}"><legend>${t}</legend><p class="hint">${h}</p><div class="row"><label>Premio<select>${GIFTS.map((g) => `<option value="${g}" ${conf.help[k].k === g ? "selected" : ""}>${name(g)}</option>`).join("")}</select></label><label>Cantidad<input type="number" inputmode="numeric" min="0" max="1000" step="1" value="${conf.help[k].n}" required></label></div></fieldset>`).join("")}
      <label>Premios al día por persona, como mucho<input name="top" type="number" inputmode="numeric" min="0" max="50" value="${conf.help_limit}" required></label><p class="hint">Cada foto, colección, portada o sugerencia cuenta como un premio.</p><button class="btn big">Guardar</button></form>`;
    $("form", el).onsubmit = (e) => { e.preventDefault(); const f = e.target; run($(".btn", f), async () => { await table(sb.from("settings").update({ help: Object.fromEntries($$("[data-h]", f).map((x) => [x.dataset.h, { k: $("select", x).value, n: +$("input", x).value }])), help_limit: +f.top.value }).eq("id", true)); await again(); toast("Guardado. Vale para lo que aceptes desde ahora"); }); };
  }

  // ── General: los números del juego en un solo sitio ──
  function general(el) {
    const n = (k, l, min, max, h = "", step = 1) => `<label>${l}<input name="${k}" type="number" inputmode="decimal" min="${min}" max="${max}" step="${step}" value="${+conf[k]}" required></label>${h ? `<p class="hint">${h}</p>` : ""}`;
    el.innerHTML = `<form class="prices"><h2>Sobres</h2>${n("free_hours", "Un sobre general gratis cada cuántas horas", 0.5, 72, "Vale desde el próximo que abra cada uno.", 0.5)}<div class="row">${n("pack_cards", "Cartas en el general", 1, 10)}${n("col_cards", "Cartas en los de colección", 1, 10)}</div>
      ${n("pity_max", "Legendaria asegurada tras cuántos sobres sin ninguna", 10, 500)}<div class="row">${n("buy_limit", "Compras al día de cada tipo", 0, 50)}${n("rotation_days", "Días que dura cada sobre de colección", 1, 60)}</div>
      <h2>Bits</h2><div class="row">${n("bits_game", "Bits por partida", 0, 100)}${n("bits_day", "Máximo al día", 0, 1000)}</div>
      ${n("fight_limit", "Retos de combate al día", 0, 50)}
      <h2>Tienda</h2><div class="row">${n("acc_days", "Los accesorios cambian cada (días)", 1, 30)}${n("box_limit", "Cajas de cada tipo al día", 0, 20)}</div>${n("promo_hours", "Una oferta de la tienda cada cuántas horas", 0, 336, "Sale al entrar en Inicio, una como mucho en ese tiempo y se puede cerrar. Con 0 no sale ninguna.", 0.5)}<button class="btn big">Guardar</button></form><p class="hint">Los precios y las probabilidades están en «Sobres y tienda».</p>`;
    $("form", el).onsubmit = (e) => { e.preventDefault(); const f = e.target; run($(".btn", f), async () => { await table(sb.from("settings").update(Object.fromEntries([...new FormData(f)].map(([k, v]) => [k, +v]))).eq("id", true)); await again(); toast("Guardado. Ya vale para todos"); }); };
  }

  // ── Códigos ──
  async function codigos(el) {
    el.innerHTML = `<div class="load"></div>`;
    const codes = await table(sb.from("codes").select("*").order("created_at", { ascending: false }));
    el.innerHTML = `<form class="stack"><label>Código<input name="code" maxlength="20" minlength="4" pattern="[A-Za-z0-9]{4,20}" title="De 4 a 20 letras sin tilde o números" autocapitalize="characters" autocomplete="off" required></label><div class="row"><label>Sobres generales<input name="packs" type="number" inputmode="numeric" min="0" max="20" value="1" required></label><label>Sobres de colección<input name="special" type="number" inputmode="numeric" min="0" max="20" value="0" required></label></div><div class="row"><label>Polvo<input name="dust" type="number" inputmode="numeric" min="0" max="10000" value="0" required></label><label>Coronas<input name="crowns" type="number" inputmode="numeric" min="0" max="10000" value="0" required></label><label>Horas<input name="h" type="number" inputmode="numeric" min="1" max="720" value="24" required></label></div><label class="tick"><input name="lucky" type="checkbox"> Legendaria asegurada en su próximo sobre</label><button class="btn big">Crear código</button></form><p class="hint">Cada persona puede canjearlo una vez.</p>
      ${codes.map((c) => `<div class="line"><div><b>${esc(c.code)}</b><span>${[c.packs && `${c.packs} ${c.packs === 1 ? "general" : "generales"}`, c.special && `${c.special} de colección`, c.crowns && `${fmt(c.crowns)} coronas`, c.lucky && "legendaria asegurada", c.dust && `${fmt(c.dust)} de polvo`].filter(Boolean).join(", ")}. ${new Date(c.expires_at) < new Date() ? "Caducado" : `Hasta el ${new Date(c.expires_at).toLocaleString("es-ES", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" })}`}</span></div><button class="link" data-d="${esc(c.code)}">Borrar</button></div>`).join("")}`;
    $("form", el).onsubmit = (e) => {
      e.preventDefault(); const f = e.target;
      if (!f.lucky.checked && ![f.packs, f.special, f.dust, f.crowns].some((x) => +x.value)) return toast("Pon algún sobre, polvo o coronas", true);
      if (codes.some((c) => c.code === f.code.value.trim().toUpperCase())) return toast("Ese código ya existe", true);
      run($("form button", el), async () => { await table(sb.from("codes").insert({ code: f.code.value.trim().toUpperCase(), packs: +f.packs.value, special: +f.special.value, dust: +f.dust.value, crowns: +f.crowns.value, lucky: f.lucky.checked, expires_at: new Date(Date.now() + f.h.value * 36e5).toISOString() })); await codigos(el); toast("Código creado"); });
    };
    $$("[data-d]", el).forEach((b) => (b.onclick = () => run(b, async () => { await table(sb.from("codes").delete().eq("code", b.dataset.d)); await codigos(el); })));
  }

  app.innerHTML = `${head("Panel", "#/perfil")}<div class="load"></div>`;
  await load();
  await paint();
}
