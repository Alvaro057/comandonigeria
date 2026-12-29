// Reliquias de Nigeria: cartas Magistrales partidas en fragmentos.
import { rpc, sb, table, upload, removeFiles, shrink } from "./api.js";
import { $, $$, esc, fmt, icon, crown, cardHTML, colNames, colHue, gift, giftIcon, loadPhotos, toast, run, sheet, ask, sound, calm, wait } from "./ui.js";
import { reveal, sparks } from "./pack.js";
import { boxArt, unseal, NAMES } from "./cofre.js";

// ── Corte: celdas irregulares a partir de una semilla. La misma semilla da siempre el mismo corte ──
export function shatter(seed, n) {
  let s = (seed >>> 0) || 1; const R = () => { s = (s + 0x6d2b79f5) >>> 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  const W = 3, H = 4, cols = Math.max(2, Math.round(Math.sqrt((n * W) / H))), rows = Math.ceil(n / cols), pts = [];
  for (let r = 0, left = n; r < rows; r++) { const c = Math.ceil(left / (rows - r)); for (let i = 0; i < c; i++) pts.push([((i + 0.5 + (R() - 0.5) * 0.8) * W) / c, ((r + 0.5 + (R() - 0.5) * 0.8) * H) / rows]); left -= c; }
  const cell = (k) => { let P = [[0, 0], [W, 0], [W, H], [0, H]]; const [ax, ay] = pts[k];
    pts.forEach(([bx, by], j) => { if (j === k) return; const mx = (ax + bx) / 2, my = (ay + by) / 2, side = ([x, y]) => (x - mx) * (bx - ax) + (y - my) * (by - ay), Q = [];
      P.forEach((p, i) => { const q = P[(i + 1) % P.length], a = side(p), b = side(q); if (a <= 0) Q.push(p); if (a * b < 0) { const t = a / (a - b); Q.push([p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t]); } }); P = Q; });
    return P; };
  for (let k = 0; k < 2; k++) pts.map((_, i) => cell(i)).forEach((P, i) => { const c = P.reduce((a, p) => [a[0] + p[0] / P.length, a[1] + p[1] / P.length], [0, 0]); pts[i] = [pts[i][0] * 0.45 + c[0] * 0.55, pts[i][1] * 0.45 + c[1] * 0.55]; });
  const r4 = (v) => Math.round(v * 1e4) / 1e4;
  return pts.map((_, i) => { const P = cell(i).map(([x, y]) => [r4(x / W), r4(y / H)]), xs = P.map((p) => p[0]), ys = P.map((p) => p[1]), x = Math.min(...xs), y = Math.min(...ys); return { x, y, w: r4(Math.max(...xs) - x), h: r4(Math.max(...ys) - y), p: P }; });
}
// Qué piezas son raras: dos hasta 13 fragmentos, tres a partir de ahí
export const rares = (seed, n) => { const s = Array.from({ length: n }, (_, i) => i); let k = (seed % 2147483646) + 1; for (let i = n - 1; i > 0; i--) { k = (k * 48271) % 2147483647; const j = k % (i + 1); [s[i], s[j]] = [s[j], s[i]]; } return s.slice(0, n >= 14 ? 3 : 2); };
const poly = (c) => c.p.map(([x, y]) => `${(x * 300).toFixed(1)},${(y * 400).toFixed(1)}`).join(" ");
const shard = (c, path, x = "") => `<img alt="" class="shard" data-photo="${esc(path)}" style="left:${c.x * 100}%;top:${c.y * 100}%;width:${c.w * 100}%;height:${c.h * 100}%;${x}">`;
export function board(r) {
  return `<div class="relic"><svg viewBox="0 0 300 400" aria-hidden="true">${r.cells.map((c, i) => (r.mine[i]?.n ? "" : `<polygon class="${r.rare?.includes(i) ? "rr" : ""}" points="${poly(c)}"/>`)).join("")}</svg>${r.mine.map((m, i) => (m.path ? shard(r.cells[i], m.path) : "")).join("")}<svg class="cracks" viewBox="0 0 300 400" aria-hidden="true">${r.cells.map((c, i) => (r.mine[i]?.n && !r.rare?.includes(i) ? `<polygon points="${poly(c)}"/>` : "")).join("")}${(r.rare || []).map((i) => `<polygon class="rr" points="${poly(r.cells[i])}"/>`).join("")}</svg><i class="fr"></i></div>`;
}
// Un solo fragmento, colocado en su hueco
export const fragHTML = (f) => `<div class="relic one ${f.rare ? "rare" : ""}"><svg viewBox="0 0 300 400" aria-hidden="true"><polygon class="${f.path ? "" : "lost"}" points="${poly(f.cell)}"/></svg>${f.path ? shard(f.cell, f.path) : ""}<i class="fr"></i></div>`;

// De qué carta es la edición especial
const ofLine = (r, big) => (r.of || r.edition ? (big ? `<div class="relof">${r.of ? (r.of.thumb ? `<img alt="" data-photo="${esc(r.of.thumb)}">` : `<i>${crown()}</i>`) : ""}<div><b>${esc(r.edition || "Edición especial")}</b>${r.of ? `<span>Versión de «${esc(r.of.name)}»${r.of.owned ? "" : ". Te falta la original"}</span>` : ""}</div></div>` : `<p class="relv">${esc(r.edition || "Edición especial")}</p>`) : "");
const left = (d) => { const h = Math.max(1, Math.round((new Date(d) - Date.now()) / 36e5)); return h > 48 ? `${Math.floor(h / 24)} días` : h === 1 ? "1 hora" : `${h} horas`; };
export const buyRelic = (me, kind, btn, again, nav) => {
  const c = kind === "chest", mix = kind === "mix", price = c ? me.relic.chest_price : mix || me.relic.open < 2 ? me.relic.price : me.relic.pick, have = c ? me.dust : me.crowns, n = c ? "de polvo" : "coronas", rest = c ? me.relic.chest_left : mix ? me.relic.mix_left : me.relic.left;
  if (rest < 1) return toast("Límite diario alcanzado", true); if (have < price) return import("./tienda.js").then((m) => m.short(me, c ? "dust" : "crowns", price - have));
  ask(c ? "¿Comprar un cofre?" : mix ? "¿Comprar un sobre de reliquia al azar?" : me.relic.open > 1 ? "¿Comprar un sobre de reliquia a elegir?" : "¿Comprar un sobre de reliquia?", `Cuesta ${fmt(price)} ${n} y tienes ${fmt(have)}. ${c ? `Contiene coronas y polvo, y un ${fmt(me.relic.chest_pct)} % de las veces también un fragmento. Se abre al instante.` : mix ? "Contiene 3 fragmentos al azar de cualquier reliquia activa." : "Contiene 2 fragmentos de la reliquia que elijas."}`, "Comprar").then((y) => y && run(btn, async () => { await rpc("buy_relic", { p_kind: kind }); if (c) return openPack("chest", me, nav, null, true); sound.reveal(3); toast("Sobre comprado"); await again(); }));
};
export const relicStore = (me, only) => `<div class="rstore">${[...(me.relic.open > 1 ? [["mix", "relic", "Reliquia al azar", "3 fragmentos al azar de cualquier reliquia", me.relic.price, "crown2", "coin", me.relic.mix_left]] : []), ["relic", "relic", me.relic.open > 1 ? "Reliquia a elegir" : "Sobre de reliquia", me.relic.open > 1 ? "2 fragmentos de la reliquia que elijas" : "2 fragmentos", me.relic.open > 1 ? me.relic.pick : me.relic.price, "crown2", "coin", me.relic.left], ["chest", "chest", "Cofre", `Coronas, polvo y un ${fmt(me.relic.chest_pct)} % de que traiga un fragmento`, me.relic.chest_price, "dust", "gem", me.relic.chest_left]].filter(([k]) => !only || only.includes(k)).map(([k, i, t, d, p, ic, cl, l]) => `<article><div class="rsart ${k}">${boxArt(k, me.relic.covers?.[k])}</div><h3>${t}</h3><p>${d}</p><button class="btn line" data-buyr="${k}" ${l < 1 ? "disabled" : ""}>${l < 1 ? "Agotado hoy" : `${icon(ic, cl)} ${fmt(p)}`}</button></article>`).join("")}</div>`;

// Fragmentos que salen en un sobre general, después de las cartas
export async function gotFrags(frags, done) { try { drop({ frags }, await rpc("relics"), done); } catch { done(); } }
// ── Lo que sale: los fragmentos caen uno a uno ──
async function drop(res, all, done) {
  const el = document.createElement("div"); el.id = "party"; el.className = "rdrop"; el.tabIndex = -1; el.setAttribute("role", "dialog"); el.setAttribute("aria-label", "Fragmentos");
  el.style.setProperty("--k", "#e8ecff");
  const got = res.frags.map((f) => ({ ...f, r: all.find((r) => r.id === f.relic) })).map((f) => ({ ...f, cell: f.r.cells[f.idx], rare: f.r.rare?.includes(f.idx) }));
  el.innerHTML = `<canvas></canvas><div class="sglow"></div><div class="pbody"><p>${!got.length ? "Esta vez, sin fragmento" : got.length === 1 ? "Un fragmento" : `${got.length} fragmentos`}</p><div class="frags n${got.length}">${got.map((f, i) => `<figure style="--d:${i * 380 + 150}ms">${fragHTML(f)}<figcaption><b>${esc(f.r.name)}</b><span class="${f.copies === 1 ? "new" : "dup"}">${f.copies === 1 ? "Nuevo" : `Tienes ${f.copies}`}</span>${f.rare ? `<span class="rrt">Pieza rara</span>` : ""}</figcaption></figure>`).join("")}</div>${got.length ? "" : `<div class="nofrag">${giftIcon("crowns")}${giftIcon("dust")}</div>`}${res.crowns ? `<p class="pwin">+${gift("crowns", res.crowns)} y +${gift("dust", res.dust)}</p>` : ""}</div><button class="btn big">Continuar</button>`;
  document.body.append(el); el.focus({ preventScroll: true }); loadPhotos(el); const fx = sparks($("canvas", el)); if (!got.length) sound.reveal(2);
  got.forEach((f, i) => setTimeout(() => { if (!el.isConnected) return; const b = $$("figure", el)[i].getBoundingClientRect(); sound.reveal(f.rare ? 5 : f.copies === 1 ? 4 : 1); if (!calm()) { fx.ring(b.left + b.width / 2, b.top + b.height / 2, "#ffffff", 5); fx.burst(b.left + b.width / 2, b.top + b.height / 2, ["#ffffff", "#dfe6ff", "#ffe9b0"], f.copies === 1 ? 46 : 18, 0.8); } }, i * 380 + 420));
  const end = () => { document.removeEventListener("keydown", key); el.remove(); done(); }, key = (e) => e.key === "Escape" && end(); document.addEventListener("keydown", key); $(".btn", el).onclick = end;
}
async function forgeShow(r, card, me, route) {
  const el = document.createElement("div"); el.id = "party"; el.className = "rdrop forge"; el.innerHTML = `<canvas></canvas><div class="sglow"></div><div class="pbody"><div class="fboard">${board(r)}</div></div>`; el.style.setProperty("--k", "#e8ecff"); document.body.append(el); loadPhotos(el);
  const fx = sparks($("canvas", el)); if (!calm()) { await wait(500); el.classList.add("hot"); sound.riser?.(1.6); for (let i = 0; i < 5; i++) { const b = $(".fboard", el).getBoundingClientRect(); fx.ring(b.left + b.width / 2, b.top + b.height / 2, "#fff", 4 + i); await wait(300); } }
  reveal({ cards: [card], mission: 0 }, me.rarities, route, { single: true, anthem: true, title: "Magistral forjada" }); setTimeout(() => el.remove(), 60);
}

// Abre un sobre desde cualquier pantalla. Si hay varias reliquias activas, el de una reliquia pregunta cuál
export const openPack = (kind, me, { refresh, route }, btn, now) => run(btn, async () => {
  const all = await rpc("relics"), live = all.filter((r) => r.open), go = (id) => unseal(kind, me.relic.covers?.[kind], () => rpc("open_relic", { p_kind: kind, p_relic: id || null }), (res) => { const fresh = refresh().catch(() => {}); drop(res, all, async () => { await fresh; route(); }); }, null, id, now);
  if (kind !== "relic") return go(null); if (live.length < 2) return go(live[0]?.id);
  const s = sheet(`<h2>¿De qué reliquia?</h2><div class="menu">${live.map((r) => `<button data-id="${r.id}">${esc(r.name)} <span class="hint">${r.mine.filter((m) => m.n > 0).length} de ${r.pieces}</span></button>`).join("")}</div>`); $$("[data-id]", s).forEach((b) => (b.onclick = () => { s.close(); go(b.dataset.id); }));
});

export async function relics(app, me, { refresh, route, head, arg }) {
  app.innerHTML = `${head("Reliquias")}<div class="load"></div>`;
  const all = await rpc("relics"), again = async () => { me = await refresh(); route(); }, R = me.relic;
  const spareOf = (r) => r.mine.reduce((n, m, i) => n + (r.rare?.includes(i) ? 0 : Math.max(0, m.n - 1)), 0), haveOf = (r) => r.mine.filter((m) => m.n > 0).length;
  const one = arg && all.find((r) => r.id === arg);
  const open = (kind, id) => unseal(kind, R.covers?.[kind], () => rpc("open_relic", { p_kind: kind, p_relic: id || null }), (res) => { const fresh = refresh().catch(() => {}); drop(res, all, async () => { await fresh; route(); }); }, null, id);
  if (one) {
    const r = one, have = haveOf(r), spare = spareOf(r), extra = r.mine.some((m) => m.n > 1), lack = r.mine.filter((m, i) => !m.n && r.rare?.includes(i)).length, full = have === r.pieces;
    app.innerHTML = `${head(r.name, "#/reliquias")}<div class="rbig ${full && !r.owned ? "full" : ""}">${r.owned && !have ? `<div class="relic"><svg viewBox="0 0 300 400">${r.cells.map((c) => `<polygon points="${poly(c)}"/>`).join("")}</svg><i class="fr"></i></div>` : board(r)}</div>
      <p class="rar t9 mid">Magistral</p>${ofLine(r, true)}${r.note ? `<p class="lead">${esc(r.note)}</p>` : ""}<div class="prog"><span><b>${have}</b> de ${r.pieces} fragmentos</span><div class="bar"><i style="width:${(100 * have) / r.pieces}%"></i></div></div>${r.rare?.length ? `<p class="hint mid"><i class="rrd"></i>${r.rare.length} piezas raras, con borde dorado. Aparecen ${me.relic.rx} veces menos.${!r.owned && lack ? ` Te ${lack === 1 ? "falta 1" : `faltan ${lack}`}.` : ""}</p>` : ""}
      ${r.owned ? `<p class="hint mid">Ya la has forjado. Está en Mis cartas. Los fragmentos que te sobren puedes cambiarlos.</p>` : `<button class="btn big" data-forge ${full ? "" : "disabled"}>${icon("forge")} ${full ? "Forjar la Magistral" : `Te ${r.pieces - have === 1 ? "falta 1 fragmento" : `faltan ${r.pieces - have} fragmentos`}`}</button>`}
      ${r.open ? (R.packs ? `<button class="btn line" data-openr>${icon("relic")} Abrir un sobre aquí (tienes ${R.packs})</button>` : "") : `<p class="hint mid">Reliquia fuera de rotación. Consigue los fragmentos restantes con intercambios.</p>`}
      ${!r.owned && !full ? `<div class="deal-auto"><h3>Cambiar repetidos</h3><p class="hint">Canjea 8 fragmentos repetidos por uno a tu elección. Las piezas raras no se pueden canjear. Repetidos: ${spare}.</p>${spare >= 8 ? `<div class="chips">${r.mine.map((m, i) => (m.n || r.rare?.includes(i) ? "" : `<button data-sw="${i}">Pieza ${i + 1}</button>`)).join("")}</div>` : ""}</div>` : ""}
      ${extra ? `<h2>Repetidos</h2><div class="fraglist">${r.mine.map((m, i) => (m.n > 1 ? `<figure>${fragHTML({ cell: r.cells[i], path: m.path, rare: r.rare?.includes(i) })}<figcaption>Sobran ${m.n - 1}</figcaption></figure>` : "")).join("")}</div>` : ""}<a class="btn line" href="#/intercambiar/nuevo">${icon("swap")} Cambiar con el grupo</a>`;
    loadPhotos(app);
    $("[data-forge]")?.addEventListener("click", (e) => run(e.currentTarget, async () => { const c = await rpc("forge_relic", { p_relic: r.id }); await refresh(); forgeShow(r, c, me, route); }));
    $("[data-openr]")?.addEventListener("click", (e) => open("relic", r.id, e.currentTarget));
    $$("[data-sw]").forEach((b) => (b.onclick = async () => { if (await ask(`¿Canjear 8 repetidos por la pieza ${+b.dataset.sw + 1}?`, "Se usan primero los que más veces tienes.", "Cambiar")) run(b, async () => { await rpc("swap_fragments", { p_relic: r.id, p_idx: +b.dataset.sw }); sound.reveal(4); toast("Fragmento conseguido"); await again(); }); }));
    return;
  }
  const live = all.filter((r) => r.open);
  app.innerHTML = `${head("Reliquias")}${all.length ? "" : `<div class="empty">${icon("relic", "huge")}<h2>Sin reliquias activas</h2><p>Reúne fragmentos para forjar cartas Magistrales. Próximamente.</p></div>`}
    ${live.length && (R.chests || R.packs || R.mix) ? `<div class="notes">${R.mix ? `<button data-o="mix">${icon("relic")}<span>Abrir reliquia al azar (${R.mix})</span>${icon("next")}</button>` : ""}${R.packs ? `<button data-o="relic">${icon("relic")}<span>Abrir sobre de reliquia (${R.packs})</span>${icon("next")}</button>` : ""}${R.chests ? `<button data-o="chest">${icon("chest")}<span>Abrir cofre (${R.chests})</span>${icon("next")}</button>` : ""}</div>` : ""}
    <div class="rlist">${all.map((r) => { const h = haveOf(r); return `<a class="rcard ${r.owned ? "got" : ""}" href="#/reliquias/${r.id}"><div class="rmini">${board(r)}</div><div><h2>${esc(r.name)}</h2>${ofLine(r)}<p>${esc(colNames.get(r.collection_id) || "")}</p><div class="bar"><i style="width:${r.owned ? 100 : (100 * h) / r.pieces}%"></i></div><p>${r.owned ? "Forjada" : `${h} de ${r.pieces} fragmentos`}</p>${r.ends_at ? `<em class="ends">${r.open ? `Termina en ${left(r.ends_at)}` : "Fuera de rotación"}</em>` : ""}</div>${icon("next")}</a>`; }).join("")}</div>
    ${live.length ? `<a class="btn line big" href="#/tienda/sobres">Conseguir sobres de reliquia</a>${R.pct > 0 ? `<p class="hint mid">Los sobres del Comando tienen un ${fmt(R.pct)} % de probabilidad de incluir un fragmento.</p>` : ""}` : ""}`;
  loadPhotos(app);
  ["chest", "mix"].forEach((k) => $(`[data-o="${k}"]`)?.addEventListener("click", (e) => open(k, null, e.currentTarget)));
  $('[data-o="relic"]')?.addEventListener("click", (e) => openPack("relic", me, { refresh, route }, e.currentTarget));
}

// ── Panel ──
export async function admin(el, me, { cols }) {
  const nameOf = (k) => (k === "relic" && me.relic.open > 1 ? "Reliquia a elegir" : NAMES[k]);
  el.innerHTML = `<div class="load"></div>`; const list = await rpc("admin_relics"), again = () => admin(el, me, { cols }), own = cols.filter((k) => !k.secret && !k.wheel);
  el.innerHTML = `<label class="btn big">${icon("plus")} Crear reliquia<input type="file" accept="image/*" data-new hidden></label><p class="hint">Eliges una foto, la app la parte sola en fragmentos y el grupo tiene que reunirlos. Al publicarla se avisa a todos y el corte ya no cambia.</p>
    ${list.map((r) => `<div class="line" data-r="${r.id}"><div class="rth"><img alt="" data-photo="${esc(r.thumb_path)}"></div><div><b>${esc(r.name)}${r.edition ? `, ${esc(r.edition)}` : ""}</b><span>${r.status === "published" ? (r.ends_at && new Date(r.ends_at) < new Date() ? "Terminada" : "Publicada") : r.status === "draft" ? "Borrador" : "Retirada"}. ${r.pieces} fragmentos${r.status === "draft" ? "" : `, ${r.people} ${r.people === 1 ? "persona tiene" : "personas tienen"} alguno y ${r.owners} la ${r.owners === 1 ? "ha" : "han"} forjado`}</span></div><button class="link" data-ed>Cambiar</button></div>`).join("") || `<div class="empty"><h2>Todavía no hay reliquias</h2></div>`}
    <h2>Diseños</h2><p class="hint">Sube tu imagen o deja la de serie. El nombre se queda pintado en la imagen: si cambia, vuelve a subirla. Si el fondo es liso, blanco o negro, se quita solo.</p>${["relic", "mix", "chest"].map((k) => { const p = me.relic.covers?.[k]; return `<div class="colrow" data-cov="${k}"><div class="pk rsart ${k}">${boxArt(k, p)}</div><div><h3>${nameOf(k)}</h3><p>${k === "mix" ? (me.relic.open > 1 ? "3 fragmentos al azar. A la venta ahora" : "3 fragmentos al azar. Ahora no se vende: hacen falta dos reliquias activas a la vez") : k === "chest" ? "Se abre por la tapa: mejor un cofre cerrado y de frente" : `2 fragmentos. ${p ? "Con tu diseño no se enseña la reliquia activa" : "La portada enseña la reliquia activa; con varias, van pasando"}`}</p><div class="acts"><label class="link">${p ? "Cambiar diseño" : "Subir diseño"}<input type="file" accept="image/*"></label>${p ? `<button class="link" data-nocov>Volver al de serie</button>` : ""}<button class="link" data-seecov>Ver cómo se abre</button></div></div></div>`; }).join("")}
    <form class="prices"><h2>Precios</h2><div class="row"><label>Sobre de reliquia o al azar, en coronas<input name="relic_price" type="number" min="1" max="100000" value="${me.relic.price}" required></label><label>Reliquia a elegir, en coronas<input name="pick_price" type="number" min="1" max="100000" value="${me.relic.pick}" required></label></div><div class="row"><label>Cofre, en polvo<input name="chest_price" type="number" min="1" max="100000" value="${me.relic.chest_price}" required></label><label>Fragmento en el sobre general, en %<input name="frag_pct" type="number" min="0" max="100" step="0.5" value="${me.relic.pct}" required></label></div><label>Fragmento en el cofre, en %<input name="chest_pct" type="number" min="0" max="100" value="${me.relic.chest_pct}" required></label><label>Las piezas raras salen… veces menos<input name="rare_x" type="number" min="1" max="20" value="${me.relic.rx}" required></label><p class="hint">Con una sola reliquia activa se vende el sobre normal. Con dos o más, el de al azar (3 fragmentos) y el de elegir (2 de la que quieras).</p><button class="btn line">Guardar precios</button></form>`;
  loadPhotos(el);
  $$("[data-cov]", el).forEach((d) => {
    const k = d.dataset.cov, old = me.relic.covers?.[k], set = async (p) => { await table(sb.from("settings").update({ [`${k}_cover`]: p }).eq("id", true)); me.relic.covers = { ...me.relic.covers, [k]: p }; if (old) removeFiles([old]).catch(() => {}); await again(); };
    $("input", d).onchange = (e) => { const file = e.target.files[0]; if (file) run(null, async () => { const c = await import("./cover.js"), b = k === "chest" ? await c.square(file) : await c.makeCover(file, nameOf(k)); if (!b) return; toast("Subiendo diseño"); const path = `sobres/${crypto.randomUUID()}`; await upload(path, b); await set(path); toast("Diseño guardado"); }); };
    $("[data-nocov]", d)?.addEventListener("click", (e) => run(e.target, async () => { await set(null); toast("Diseño de serie recuperado"); }));
    $("[data-seecov]", d).onclick = () => unseal(k, old, async () => null, () => toast("Así se abre"));
  });
  $("form.prices", el).onsubmit = (e) => { e.preventDefault(); const f = e.target; run($(".btn", f), async () => { await table(sb.from("settings").update({ relic_price: +f.relic_price.value, chest_price: +f.chest_price.value, pick_price: +f.pick_price.value, frag_pct: +f.frag_pct.value, chest_pct: +f.chest_pct.value, rare_x: +f.rare_x.value }).eq("id", true)); toast("Precios guardados"); }); };
  const local = (x) => { const t = new Date(x); return new Date(t - t.getTimezoneOffset() * 6e4).toISOString().slice(0, 16); };
  // Buscador de la carta original
  let cards = null; const findCards = async () => { if (cards) return cards; const all = []; for (;;) { const l = await table(sb.from("cards").select("id,name,collection_id,thumb_path,tier").is("market_of", null).eq("status", "published").lt("tier", 8).order("number", { ascending: false }).range(all.length, all.length + 999)); all.push(...l); if (l.length < 1000) break; } const ok = new Set(cols.filter((k) => !k.secret).map((k) => k.id)); return (cards = all.filter((c) => ok.has(c.collection_id))); };
  const plain = (x) => x.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
  function origin(f, now) {
    const h = $(".origin", f); let pick = now || null;
    const paint = () => { h.innerHTML = pick ? `<span class="plab">Carta original</span><div class="opick">${pick.thumb_path ? `<img alt="" data-photo="${esc(pick.thumb_path)}">` : ""}<b>${esc(pick.name)}</b><button type="button" class="link" data-un>Quitar</button></div>` : `<label>Carta original (opcional)<input type="search" data-q placeholder="Busca por nombre" autocomplete="off"></label><div class="ofind"></div>`; loadPhotos(h);
      $("[data-un]", h)?.addEventListener("click", () => { pick = null; paint(); });
      $("[data-q]", h)?.addEventListener("input", async (e) => { const q = plain(e.target.value.trim()), l = q.length < 2 ? [] : (await findCards()).filter((c) => plain(c.name).includes(q)).slice(0, 6), box = $(".ofind", h); if (!box || plain(e.target.value.trim()) !== q) return; box.innerHTML = l.map((c) => `<button type="button" data-c="${c.id}"><img alt="" data-photo="${esc(c.thumb_path)}"><span>${esc(c.name)}<small>${esc(colNames.get(c.collection_id) || "")}</small></span></button>`).join("") || (q.length > 1 ? `<p class="hint">Sin resultados.</p>` : ""); loadPhotos(box);
        $$("[data-c]", box).forEach((b) => (b.onclick = () => { pick = l.find((c) => c.id === b.dataset.c); if (!f.nm.value.trim()) f.nm.value = pick.name; if (f.col && own.some((k) => k.id === pick.collection_id)) f.col.value = pick.collection_id; paint(); })); }); };
    paint(); return () => pick?.id || null;
  }
  const fields = (r = {}) => `<div class="origin"></div><label>Nombre de la versión<input name="ed" maxlength="30" value="${esc(r.edition || "")}" placeholder="Edición cómic" autocomplete="off"></label><p class="hint">Sale en la placa de la carta, en lugar de la colección.</p><label>Nombre<input name="nm" maxlength="40" value="${esc(r.name || "")}" required autocomplete="off"></label>${r.id ? "" : `<label>Colección<select name="col">${own.map((k) => `<option value="${k.id}">${esc(k.name)}</option>`).join("")}</select></label>`}<label>Descripción (opcional)<input name="note" maxlength="300" value="${esc(r.note || "")}" autocomplete="off"></label><label class="tick"><input type="checkbox" name="tmp" ${r.ends_at ? "checked" : ""}>Solo durante un tiempo</label><label data-end ${r.ends_at ? "" : "hidden"}>Hasta<input name="end" type="datetime-local" value="${local(r.ends_at || Date.now() + 60 * 864e5)}"></label>`;
  const bind = (f, now) => { f.of = origin(f, now); f.tmp.onchange = () => ($("[data-end]", f).hidden = !f.tmp.checked); }, ends = (f) => (f.tmp.checked ? new Date(f.end.value).toISOString() : null);
  $$("[data-r]", el).forEach((d) => ($("[data-ed]", d).onclick = () => {
    const r = list.find((x) => x.id === d.dataset.r), s = sheet(`<h2>${esc(r.name)}</h2><form>${fields(r)}<button class="btn big">Guardar cambios</button></form><button class="btn line" data-st>${r.status === "published" ? "Retirar" : "Publicar y avisar a todos"}</button>${r.status === "published" ? `<p class="hint">Al retirarla deja de verse. Si solo quieres que deje de salir, ponle una fecha de fin.</p>` : ""}`), f = $("form", s); bind(f, r.of_card ? { id: r.of_card, name: r.of_name } : null);
    const send = async (status) => { await rpc("save_relic", { p_relic: { id: r.id, of: f.of(), edition: f.ed.value.trim(), name: f.nm.value.trim(), note: f.note.value.trim(), ends_at: ends(f), status: status || null } }); s.close(); await again(); };
    f.onsubmit = (e) => { e.preventDefault(); run($(".btn", f), async () => { await send(); toast("Guardado"); }); };
    $("[data-st]", s).onclick = (e) => run(e.target, async () => { await send(r.status === "published" ? "withdrawn" : "published"); toast(r.status === "published" ? "Retirada" : "Publicada"); });
  }));
  $("[data-new]", el).onchange = async (e) => {
    const file = e.target.files[0]; e.target.value = ""; if (!file) return; const bmp = await createImageBitmap(file).catch(() => null); if (!bmp) return toast("Esa foto no se ha podido leer. Prueba en JPG o PNG.", true);
    if (!own.length) return toast("Crea antes una colección", true);
    const m = await import("./crop.js"); m.editor(bmp, { name: "", tier: 9, say: "Seguir" }, async (q, s) => { const big = document.createElement("canvas"); big.width = 900; big.height = 1200; m.framed(bmp, m.frameOf(q), big); s.close(); setTimeout(() => cut(big, bmp), 320); });
  };
  function cut(big, bmp) {
    let seed = 1 + Math.floor(Math.random() * 1e9), n = 13, cells;
    const s = sheet(`<h2>Partir la reliquia</h2><div class="tilt meet"><div class="relic"><canvas width="450" height="600"></canvas><svg class="cracks" viewBox="0 0 300 400"></svg><i class="fr"></i></div></div><form><label>Fragmentos: <output data-n>13</output><input name="n" type="range" min="9" max="16" value="13"></label><p class="hint"><i class="rrd"></i>Las piezas con borde dorado son raras: salen ${me.relic.rx} veces menos.</p><button type="button" class="btn line" data-again>${icon("replay")} Otro corte</button>${fields()}<div class="row"><button class="btn line" value="draft">Guardar borrador</button><button class="btn" value="published">Publicar</button></div></form>`, { cls: "detail" }), f = $("form", s); bind(f);
    $("canvas", s).getContext("2d").drawImage(big, 0, 0, 450, 600);
    const paint = () => { cells = shatter(seed, n); $(".cracks", s).innerHTML = cells.map((c, i) => `<polygon class="${rares(seed, n).includes(i) ? "rr" : ""}" points="${poly(c)}"/>`).join(""); $("[data-n]", s).textContent = n; }; paint();
    f.n.oninput = () => { n = +f.n.value; paint(); }; $("[data-again]", s).onclick = () => { seed = 1 + Math.floor(Math.random() * 1e9); paint(); };
    f.onsubmit = (e) => { e.preventDefault(); const status = e.submitter?.value || "draft", b = e.submitter; run(b, async () => {
      const blob = (c, t, k) => new Promise((ok) => c.toBlob(ok, t, k)), id = crypto.randomUUID(), base = `cartas/${id}`, photo = `${base}.jpg`, thumb = `${base}_m.jpg`, source = `${base}_o.jpg`, small = document.createElement("canvas"), orig = document.createElement("canvas"), k = Math.min(1, 1800 / Math.max(bmp.width, bmp.height)), paths = [];
      small.width = 360; small.height = 480; small.getContext("2d").drawImage(big, 0, 0, 360, 480); orig.width = bmp.width * k; orig.height = bmp.height * k; orig.getContext("2d").drawImage(bmp, 0, 0, orig.width, orig.height);
      try {
        await Promise.all([upload(photo, await shrink(big, 0.82)), upload(thumb, await shrink(small, 0.78)), upload(source, await shrink(orig, 0.78))]);
        for (const c of cells) {
          b.textContent = `Subiendo ${paths.length + 1} de ${cells.length}`; const p = document.createElement("canvas"), g = p.getContext("2d"), x = c.x * 900, y = c.y * 1200; p.width = Math.ceil(c.w * 900); p.height = Math.ceil(c.h * 1200);
          g.beginPath(); c.p.forEach(([a, z], i) => g[i ? "lineTo" : "moveTo"](a * 900 - x, z * 1200 - y)); g.closePath(); g.clip(); g.drawImage(big, -x, -y); const path = `reliquias/${crypto.randomUUID()}`; await upload(path, await blob(p, "image/webp", 0.86)); paths.push(path);
        }
        await rpc("save_relic", { p_relic: { of: f.of(), edition: f.ed.value.trim(), name: f.nm.value.trim(), collection: f.col.value, note: f.note.value.trim(), ends_at: ends(f), photo, thumb, source, seed, cells, rare: rares(seed, n), paths, status } });
      } catch (err) { await removeFiles([photo, thumb, source, ...paths]).catch(() => {}); throw err; }
      s.close(); toast(status === "published" ? "Reliquia publicada" : "Guardada como borrador"); await again();
    }); };
  }
}
