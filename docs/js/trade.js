// Intercambios: proponer, aceptar y ver respuestas.
import { rpc } from "./api.js";
import { $, $$, esc, icon, crown, ava, colNames, cardHTML, loadPhotos, pour, toast, run, ask, seekers } from "./ui.js";
import { reveal } from "./pack.js";
import { fragHTML } from "./reliquias.js";
import { busco } from "./busco.js";

const mini = (c, only) => `<figure class="${only === true ? "only" : ""}">${cardHTML(c)}${only === true ? `<em>La única</em>` : ""}<figcaption>${esc(c.name)}<small>${esc(`${c.no || ""} ${colNames.get(c.collection_id) || ""}`.trim())}</small></figcaption></figure>`;
const fr = (f, only) => `<figure class="${only === true ? "only" : ""}">${fragHTML(f)}${only === true ? `<em>La única</em>` : ""}<figcaption>${esc(f.name)}<small>Pieza ${f.i + 1}${f.rare ? " rara" : ""}${f.mine ? "" : ", te falta"}</small></figcaption></figure>`;
const list = (a) => new Intl.ListFormat("es").format(a.map((c) => c.name));

export default async function trades(app, me, { refresh, route, head, arg, drawNav }) {
  if (arg === "nuevo") return compose(app, me, { head });
  app.innerHTML = `${head("Intercambiar")}<div class="load"></div>`;
  const all = await rpc("my_trades");
  if (me.trades_news) { await refresh(); drawNav(""); }
  const inn = all.filter((t) => t.pending && !t.mine), out = all.filter((t) => t.pending && t.mine), old = all.filter((t) => !t.pending).slice(0, 12);
  const deal = (t) => `<div class="deal"><div><h3>${t.pending ? "Recibes" : t.status === "accepted" ? "Recibiste" : "Recibías"}</h3><div class="minis">${t.you_get.map((c) => mini(c)).join("") + t.get_f.map((f) => fr(f)).join("") || "<p>Ya no disponible</p>"}</div></div><div><h3>${t.pending ? "Das" : t.status === "accepted" ? "Diste" : "Dabas"}</h3><div class="minis">${t.you_give.map((c) => mini(c, t.pending && c.copies === 1)).join("") + t.give_f.map((f) => fr(f, t.pending && f.mine === 1)).join("") || "<p>Ya no disponible</p>"}</div></div></div>`;
  // Lo que se perdería del todo: cartas o piezas de las que no hay otra
  const last1 = (t) => [...t.you_give.filter((c) => c.copies === 1), ...t.give_f.filter((f) => f.mine === 1).map((f) => ({ name: `la pieza ${f.i + 1} de ${f.name}` }))], warn = (t) => { const l = last1(t); return l.length ? `<p class="onlywarn">${icon("bell")}<span>Ojo: ${esc(list(l))} ${l.length === 1 ? "no la tienes repetida. Si aceptas, te quedas sin ella" : "no las tienes repetidas. Si aceptas, te quedas sin ellas"}.</span></p>` : ""; };
  const said = { accepted: ["Aceptado", "ok"], declined: ["Rechazado", ""], expired: ["Caducado: alguien ya no tenía una carta", ""] };
  app.innerHTML = `${head("Intercambiar")}
    <a class="btn big" href="#/intercambiar/nuevo">${icon("swap")} Proponer intercambio</a>
    <section class="busco"><div class="load"></div></section>
    ${inn.length ? `<h2>Te proponen</h2>${inn.map((t) => `<article class="trade" data-id="${t.id}"><b>${esc(t.who)}</b>${deal(t)}${warn(t)}<div class="row"><button class="btn line" data-no>Rechazar</button><button class="btn" data-yes>Aceptar</button></div></article>`).join("")}` : ""}
    ${out.length ? `<h2>Esperando respuesta</h2>${out.map((t) => `<article class="trade" data-id="${t.id}"><b>${esc(t.who)}</b>${deal(t)}<button class="link" data-x>Cancelar propuesta</button></article>`).join("")}` : ""}
    ${old.length ? `<h2>Anteriores</h2>${old.map((t) => `<article class="trade ${t.fresh ? "fresh" : ""}"><b>${esc(t.who)}</b><p class="${said[t.status][1]}">${said[t.status][0]}</p>${deal(t)}</article>`).join("")}` : ""}
    ${all.length ? "" : `<div class="empty">${crown()}<h2>Sin intercambios</h2><p>Elige un jugador, revisa su colección y envíale una oferta.</p></div>`}`;

  busco($(".busco"), me).catch(() => $(".busco")?.remove());
  $$(".trade[data-id]").forEach((el) => {
    const t = all.find((x) => x.id === el.dataset.id);
    $("[data-x]", el)?.addEventListener("click", (e) => run(e.target, async () => { await rpc("cancel_trade", { p_trade: t.id }); toast("Propuesta cancelada"); route(); }));
    $("[data-no]", el)?.addEventListener("click", (e) => run(e.target, async () => { await rpc("answer_trade", { p_trade: t.id, p_accept: false }); await refresh(); route(); }));
    $("[data-yes]", el)?.addEventListener("click", async (e) => {
const lose = last1(t);
      if (lose.length && !(await ask("¡Es la única que tienes!", `No tienes repetida ${list(lose)}. Si aceptas, ${lose.length === 1 ? "desaparecerá" : "desaparecerán"} de tu álbum.`, "Aceptar igualmente"))) return;
      run(e.target, async () => {
        const r = await rpc("answer_trade", { p_trade: t.id, p_accept: true });
        await refresh();
        if (r.status === "expired") { toast("Alguno de los dos ya no tiene una de las cartas", true); return route(); }
        if (!r.cards?.length) { toast(r.frags.length === 1 ? "Fragmento conseguido" : "Fragmentos conseguidos"); return route(); }
        reveal({ cards: r.cards, mission: 0, completed: r.completed }, me.rarities, route, { title: `De ${t.who}`, single: r.cards.length === 1 });
      });
    });
  });
}

async function compose(app, me, { head }) {
  const top = head("Nuevo intercambio", "#/intercambiar");
  app.innerHTML = `${top}<div class="load"></div>`;
  const [people, album] = await Promise.all([rpc("trade_people"), rpc("album")]);
  const mine = album.filter((c) => c.owned), rel = await rpc("relics");
  if (!people.length || !mine.length) {
    app.innerHTML = `${top}<div class="empty">${crown()}<h2>${people.length ? "Sin cartas" : "Sin jugadores disponibles"}</h2><p>${people.length ? "Abre tu primer sobre para empezar a intercambiar." : "Los intercambios se activarán cuando se unan más jugadores."}</p></div>`;
    return;
  }
  const load = (id) => Promise.all([rpc("trade_cards", { p_user: id }), rel.length ? rpc("trade_frags", { p_user: id }) : []]);
  app.innerHTML = `${top}<p class="lead">¿Con quién?</p>${people.map((p) => `<button class="line person" data-p="${p.id}">${ava(p.display_name)}<div><b>${esc(p.display_name)}</b><span>${p.missing_me ? `Tiene ${p.missing_me} que te ${p.missing_me === 1 ? "falta" : "faltan"}` : p.cards ? "Sin cartas nuevas para ti" : "Sin cartas"}</span></div>${icon("next")}</button>`).join("")}`; loadPhotos(app);
  const pre = people.find((p) => p.id === location.hash.split("/")[3]);
  if (pre && pre.cards) return pick(pre, ...(await load(pre.id)));
  $$("[data-p]").forEach((b) => (b.onclick = () => run(b, async () => pick(people.find((p) => p.id === b.dataset.p), ...(await load(b.dataset.p))))));

  function pick(who, theirs, frags) {
    theirs = theirs.filter((c) => c.tier < 8);   // Lealtad y Magistrales no se cambian
    const seek = new Set(me.wants?.mine), sought = (id) => seekers(id).some((p) => p.id === who.id), [mode, fixed] = (location.hash.split("/")[4] || "").split(/-(.*)/), want = new Set(), give = new Set(), has = new Set(theirs.map((c) => c.id)), pos = (c) => `${c.no || ""} ${colNames.get(c.collection_id) || ""}`.trim();
    // Cada lado con su filtro: lo que le falta al otro, repetidas, colección y rareza
    const L = { list: theirs.map((c) => ({ ...c, n: c.theirs, lacks: !c.owned, hot: seek.has(c.id) })), set: want, other: give, title: "Quieres", lack: "Me faltan", tag: "Te falta", col: "", tier: "", need: theirs.some((c) => !c.owned), dup: false };
    const R = { list: mine.filter((c) => c.tier < 8).map((c) => ({ ...c, n: c.copies, lacks: !has.has(c.id), hot: sought(c.id) })), set: give, other: want, title: "Das", lack: `Le faltan`, tag: "Le falta", col: "", tier: "", need: false, dup: mine.some((c) => c.copies > 1) };
    // Los fragmentos de reliquias van como una carta más, con su propio identificador
    const shards = (rows) => rel.flatMap((r) => r.mine.map((m, i) => ({ id: `f:${r.id}:${i}`, frag: { cell: r.cells[i], path: m.path, rare: r.rare?.includes(i) }, name: r.name, collection_id: r.collection_id, tier: 9, no: `Pieza ${i + 1}${r.rare?.includes(i) ? ", rara" : ""}`, n: rows.get(`${r.id}:${i}`) || 0, m: m.n })).filter((x) => x.n)), tf = new Map(frags.map((f) => [`${f.r}:${f.i}`, f.n])), mf = new Map(rel.flatMap((r) => r.mine.map((m, i) => [`${r.id}:${i}`, m.n])));
    L.list.push(...shards(tf).map((x) => ({ ...x, lacks: !x.m }))); R.list.push(...shards(mf).map((x) => ({ ...x, copies: x.n, lacks: !tf.has(x.id.slice(2)) })));
    R.need = R.list.some((c) => c.lacks && c.n > 1); const a = L.list.filter((c) => c.lacks).length, b = R.list.filter((c) => c.lacks).length;
    app.innerHTML = `${top}<div class="match">${ava(who.display_name, "md")}<div><b>${esc(who.display_name)}</b><p>Tiene <b>${a}</b> que te ${a === 1 ? "falta" : "faltan"} y tú <b>${b}</b> que le ${b === 1 ? "falta" : "faltan"}.</p></div></div>${a && b ? `<button class="btn line" data-auto>${icon("swap")} Sugerir un cambio</button>` : ""}<section id="w"></section><section id="g"></section><div class="dealbar"><p></p><button class="btn big">Proponer a ${esc(who.display_name)}</button></div>`; loadPhotos($(".match"));
    const ok = (S, c) => S.set.has(c.id) || ((!S.need || c.lacks) && (!S.dup || c.n > 1) && (!S.col || c.collection_id === S.col) && (!S.tier || String(c.tier) === S.tier));
    const side = (el, S) => {
      const cards = S.list.filter((c) => ok(S, c)).sort((x, y) => S.set.has(y.id) - S.set.has(x.id) || !!y.hot - !!x.hot || y.tier - x.tier || (x.no || "").localeCompare(y.no || "")), cols = [...new Set(S.list.map((c) => c.collection_id))], tiers = [...new Set(S.list.map((c) => c.tier))].sort();
      el.innerHTML = `<h2>${S.title}</h2><div class="filters"><button data-t="need" aria-pressed="${S.need}">${S.lack}</button><button data-t="dup" aria-pressed="${S.dup}">Repetidas</button><label><span class="vh">Colección</span><select data-f="col"><option value="">Todas las colecciones</option>${cols.map((id) => `<option value="${id}" ${id === S.col ? "selected" : ""}>${esc(colNames.get(id) || "")}</option>`).join("")}</select></label><label><span class="vh">Rareza</span><select data-f="tier"><option value="">Todas las rarezas</option>${tiers.map((t) => `<option value="${t}" ${String(t) === S.tier ? "selected" : ""}>${esc(me.rarities.find((r) => r.tier === t)?.name || "")}</option>`).join("")}</select></label></div>
        ${cards.length ? `<div class="grid ${S.all || cards.length <= 24 ? "" : "cut"}"></div>${!S.all && cards.length > 24 ? `<button class="btn line" data-all>Ver las ${cards.length}</button>` : ""}` : `<p class="hint">Sin resultados.</p>`}`;
      const again = () => side(el, S);
      $$("[data-t]", el).forEach((x) => (x.onclick = () => { S[x.dataset.t] = !S[x.dataset.t]; S.all = false; again(); }));
      $$("[data-f]", el).forEach((x) => (x.onchange = () => { S[x.dataset.f] = x.value; S.all = false; again(); }));
      $("[data-all]", el)?.addEventListener("click", () => { S.all = true; again(); });
      if (cards.length) pour($(".grid", el), S.all ? cards : cards.slice(0, 24), (c) => `<button class="cell" data-id="${c.id}" aria-pressed="${S.set.has(c.id)}">${c.frag ? fragHTML(c.frag) : cardHTML(c)}${c.n > 1 ? `<em class="x2">×${c.n}</em>` : ""}${c.hot ? `<em class="need hot">${S === L ? "La buscas" : "La busca"}</em>` : c.lacks ? `<em class="need">${S.tag}</em>` : ""}<span>${esc(c.name)}</span><small>${esc(pos(c))}</small></button>`, (id, x) => {
        if (S.set.has(id)) S.set.delete(id);
        else if (S.other.has(id)) return toast("Esa carta ya está en el otro lado del cambio", true);
        else if (S.set.size >= 3) return toast("Máximo 3 cartas por lado", true);
        else S.set.add(id);
        x.setAttribute("aria-pressed", S.set.has(id)); bar();
      });
    };
    const draw = () => { side($("#w"), L); side($("#g"), R); bar(); };
    const bar = () => {
      const lose = R.list.filter((c) => give.has(c.id) && c.copies === 1), btn = $(".dealbar .btn");
      btn.disabled = !want.size || !give.size;
      $(".dealbar p").textContent = !want.size ? "Elige de 1 a 3 cartas que quieras" : !give.size ? "Elige de 1 a 3 cartas para dar" : lose.length ? `Perderás tu única copia de ${list(lose)}` : `Das ${give.size} y recibes ${want.size}`;
    };
    // Una que me falta por una repetida mía que le falta, de la misma rareza si se puede
    let tries = 0;
    $("[data-auto]")?.addEventListener("click", () => {
      const lock = (l, k) => { const c = mode === k && l.find((x) => x.id === fixed); return c ? [c] : null; }, some = (l) => (l.length > 150 ? [...l].sort(() => Math.random() - 0.5).sort((x, y) => !!y.hot - !!x.hot).slice(0, 150) : l), w = lock(L.list, "quiero") || some(L.list.filter((c) => c.lacks)), two = some(R.list.filter((c) => c.lacks && c.n > 1)), g = lock(R.list, "doy") || (two.length > 20 ? two : two.concat(some(R.list.filter((c) => c.lacks && c.n === 1)))), duo = [];
      for (const x of w) for (const y of g) duo.push([x, y, Math.abs(x.tier - y.tier) * 10 + (y.n === 1 ? 25 : 0) + (x.n === 1 ? 4 : 0) - x.tier - (x.hot ? 14 : 0) - (y.hot ? 14 : 0)]);
      if (!duo.length) return;
      duo.sort((p, q) => p[2] - q[2]); const best = duo.filter((d) => d[2] <= duo[0][2] + 12), [x, y] = best[tries++ % best.length];
      want.clear(); give.clear(); want.add(x.id); give.add(y.id); draw(); toast(`${x.name} por ${y.name}`);
    });
    $(".dealbar .btn").onclick = (e) => run(e.target, async () => {
      const cards = (s) => [...s].filter((x) => !x.startsWith("f:")), fs = (s) => [...s].filter((x) => x.startsWith("f:")).map((x) => ({ r: x.split(":")[1], i: +x.split(":")[2] }));
      await rpc("offer_trade", { p_to: who.id, p_give: cards(give), p_want: cards(want), p_give_f: fs(give), p_want_f: fs(want) });
      toast(`Propuesta enviada a ${who.display_name}`); location.hash = "#/intercambiar";
    });
    // Se llega desde «Las que busco»: la carta ya va puesta y se propone con qué pagarla
    if (fixed && (mode === "quiero" ? L : R).list.some((c) => c.id === fixed)) { (mode === "quiero" ? want : give).add(fixed); }
    draw(); if (fixed && a && b) $("[data-auto]")?.click(); scrollTo(0, 0);
  }
}
