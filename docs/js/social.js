// Muro, grupo con vitrinas y propuestas de fotos.
import { rpc, sb, table, upload, shrink, removeFiles, sendPics } from "./api.js";
import { FX } from "./fx.js";
import { GAMES } from "./games.js";
import { lvBadge, $, $$, esc, titleHTML, fmt, icon, crown, cardHTML, colNames, colHue, ava, looks, label, packArt, loadPhotos, pour, toast, run, sheet, ask, gift, picsHTML, wirePics } from "./ui.js";
import { tilt } from "./tilt.js";
import { beltTag } from "./cinturon.js";
import { lines } from "./story.js";
import { editor, frameOf, framed, thumb as mini, thumbs } from "./crop.js";

const EMOJI = ["🔥", "😂", "😮", "💀", "❤️"];
const ago = (d) => {
  const s = (Date.now() - new Date(d)) / 1000;
  if (s < 90) return "ahora"; if (s < 3600) return `hace ${Math.round(s / 60)} min`; if (s < 86400) return `hace ${Math.round(s / 3600)} h`;
  return s < 172800 ? "ayer" : new Date(d).toLocaleDateString("es-ES", { day: "numeric", month: "short" });
};
function story(f, rar) {
  const b = `<b>${f.mine ? "Tú" : esc(f.who)}</b>${beltTag(f.who)}`, has = f.mine ? "has" : "ha", c = f.cards[0];
  const card = c && `${esc(c.name)} <span class="rar t${c.tier}">(${esc(rar(c.tier))}${c.effect ? `, ${c.market ? "Mercado Negro" : FX[c.effect].toLowerCase()}` : ""})</span>${f.cards.length > 1 ? ` y ${f.cards.length - 1} más` : ""}`;
  return {
    open: `${b} ${has} sacado ${card || "una carta que ya no está"}${f.detail ? ` en <b>${esc(f.detail)}</b>` : ""}`, craft: `${b} ${has} fabricado ${card || "una carta que ya no está"}`,
    trade: `${b} y <b>${esc(f.other)}</b> ${f.mine ? "habéis" : "han"} cambiado cartas`,
    complete: `${b} ${has} completado <b>${esc(f.detail)}</b>`, streak: `${b} ${f.mine ? "llevas" : "lleva"} ${esc(f.detail)} días seguidos abriendo sobres`,
    game: `${b} ${has} ganado <b>${esc(GAMES[(f.detail || "").split(":")[0]]?.name || "el juego del día")}</b> con ${esc((f.detail || "").split(":")[1])} puntos`,
    level: `${b} ${f.mine ? "has llegado" : "ha llegado"} al <b>nivel ${esc(f.detail)}</b>`,
    bday: f.mine ? "Hoy es <b>tu cumpleaños</b>" : `Hoy es el cumple de ${b}. ¡Felicidades!`,
    join: f.mine ? "Te has unido al Comando" : `${b} se ha unido al Comando`,
  }[f.kind];
}
const big = (f) => f.cards.length === 1 && f.cards[0].photo_path && (f.cards[0].tier >= 5 || f.cards[0].market);
const item = (f, rar) => `<article class="post ${big(f) ? `pbig t${f.cards[0].tier}` : ""}" data-f="${f.id}">${ava(f.who)}<div><p>${story(f, rar)}</p><time>${ago(f.at)}</time>${f.kind === "level" ? `<div class="plvl">${lvBadge(+f.detail)}</div>` : ""}
  ${f.cards.length ? `<div class="minis">${f.cards.slice(0, 5).map((c, i) => `<button data-v="${i}" aria-label="Ver ${esc(c.name)}">${cardHTML(c.photo_path ? { ...c, owned: true } : c)}</button>`).join("")}</div>` : ""}
  ${reacts(f)}</div></article>`;
// A la vista, solo lo que ya tiene; el resto sale al tocar la cara
function reacts(f, open) { const has = EMOJI.filter((e) => f.reactions?.[e] > 0), l = open ? EMOJI : has; return `<div class="reacts ${open ? "open" : ""}">${l.map((e) => `<button data-e="${e}" aria-pressed="${f.mine_emoji === e}" aria-label="Reaccionar con ${e}">${e}${f.reactions?.[e] ? `<i>${f.reactions[e]}</i>` : ""}</button>`).join("")}${open ? "" : `<button class="radd" data-more aria-label="Reaccionar">${icon("smile")}</button>`}</div>`; }
// Lo que alguien saca seguido (en menos de 3 horas) va en una sola tarjeta
const pileUp = (list) => { const out = []; for (const f of list) { const p = out[out.length - 1], q = p?.[p.length - 1]; if (q && f.kind === "open" && q.kind === "open" && f.who === q.who && f.mine === q.mine && p.length < 6 && new Date(q.at) - new Date(f.at) < 108e5) p.push(f); else out.push([f]); } return out; };
const bundle = (l, rar) => { const cs = l.flatMap((f) => f.cards), best = [...cs].sort((a, b) => b.tier - a.tier)[0], f = l[0]; return `<article class="post fpile" data-g="${f.id}">${ava(f.who)}<div><p><b>${f.mine ? "Tú" : esc(f.who)}</b> ${f.mine ? "has" : "ha"} sacado ${cs.length} cartas buenas en ${l.length} sobres${best ? `. La mejor, ${esc(best.name)} <span class="rar t${best.tier}">(${esc(rar(best.tier))})</span>` : ""}</p><time>${ago(f.at)}</time><div class="minis">${[...cs].sort((a, b) => b.tier - a.tier).slice(0, 4).map((c) => `<span class="mv">${cardHTML(c.photo_path ? { ...c, owned: true } : c)}</span>`).join("")}</div><button class="link" data-openg aria-expanded="false">Ver los ${l.length}</button></div></article>`; };

// Lo último del grupo, para Inicio. Pide desde un número enorme para no marcarlo como visto.
export async function latest(el, me) {
  const all = (await rpc("get_feed", { p_before: 9e15 })).slice(0, 2);
  if (!all.length || !el.isConnected) return;
  const rar = (t) => me.rarities.find((r) => r.tier === t).name;
  $(".posts", el).innerHTML = all.map((f) => `<a href="#/muro">${ava(f.who)}<p>${story(f, rar)}<time>${ago(f.at)}</time></p></a>`).join("");
  el.hidden = false; loadPhotos(el);
}

export async function wall(app, me, { head, refresh, drawNav }) {
  app.innerHTML = `${head("Muro")}<div class="load"></div>`;
  const rar = (t) => me.rarities.find((r) => r.tier === t).name;
  const all = await rpc("get_feed", { p_before: null });
  if (me.feed_new) refresh();
  app.innerHTML = `${head("Muro")}<a class="tipcard" href="#/proponer">${icon("camera")}<span>Propón fotos y gana recompensas</span>${icon("next")}</a><div class="posts"></div>`;
  const box = $(".posts");
  const add = (list) => {
    pileUp(list).forEach((g) => {
      if (g.length < 2) { box.insertAdjacentHTML("beforeend", item(g[0], rar)); return bind(box.lastElementChild, g[0]); }
      box.insertAdjacentHTML("beforeend", bundle(g, rar)); const el = box.lastElementChild;
      $("[data-openg]", el).onclick = () => { const t = document.createElement("div"); t.innerHTML = g.map((f) => item(f, rar)).join(""); const news = [...t.children]; el.replaceWith(...news); news.forEach((n, i) => bind(n, g[i])); loadPhotos(box); news[0].querySelector("button")?.focus({ preventScroll: true }); };
    });
    loadPhotos(box); $(".more", app)?.remove();
    if (list.length === 30) { app.insertAdjacentHTML("beforeend", `<button class="btn line more">Ver más</button>`); $(".more", app).onclick = (e) => run(e.target, async () => add(await rpc("get_feed", { p_before: list[29].id }))); }
  };
  const bind = (el, f) => {
    $$("[data-v]", el).forEach((b) => (b.onclick = () => {
      const c = f.cards[+b.dataset.v]; if (!c.photo_path) return toast(c.tier === 9 ? "Carta Magistral. Reúne sus fragmentos para descubrirla." : "Carta secreta. Consíguela para descubrirla.");
      const s = sheet(`<div class="tilt">${cardHTML({ ...c, owned: true }, { full: true })}</div>${label(c, rar(c.tier))}<h2>${esc(c.name)}</h2><p class="meta">${f.mine ? "La sacaste tú" : `La sacó ${esc(f.who)}`}, ${ago(f.at)}. ${c.owned ? `Tienes ${c.copies}` : "Te falta"}</p>`, { cls: "detail" });
      tilt($(".tilt", s));
    }));
    const swap = (open) => { const n = document.createElement("div"); n.innerHTML = reacts(f, open); $(".reacts", el).replaceWith(n.firstElementChild); react(el, f); };
    const react = () => { $("[data-more]", el)?.addEventListener("click", () => { swap(true); $(".reacts button", el).focus({ preventScroll: true }); });
    $$("[data-e]", el).forEach((b) => (b.onclick = () => run(null, async () => {
    const e = b.dataset.e, next = f.mine_emoji === e ? null : e; f.reactions ??= {};
    await rpc("react", { p_feed: f.id, p_emoji: next });
    if (f.mine_emoji) f.reactions[f.mine_emoji]--; if (next) f.reactions[next] = (f.reactions[next] || 0) + 1; f.mine_emoji = next;
    swap(false);
  }))); }; react(); };
  all.length ? add(all) : (box.outerHTML = `<div class="empty">${crown()}<h2>Sin actividad</h2><p>Aquí aparecerán las mejores cartas, los intercambios y las colecciones completadas del grupo.</p></div>`);
}

export async function group(app, me, { head, refresh, route }) {
  app.innerHTML = `${head("Grupo")}<div class="load"></div>`;
  const all = (await rpc("group_members")).sort((a, b) => b.me - a.me || b.lv - a.lv || b.cards - a.cards), rar = (t) => me.rarities.find((r) => r.tier === t).name;
  const rank = [...all].sort((a, b) => b.lv - a.lv || b.cards - a.cards), top = rank.slice(0, 3);
  app.innerHTML = `${head("Grupo")}${top.length > 2 ? `<div class="podium lpod">${[1, 0, 2].map((i) => { const p = top[i]; return `<div class="pod p${i + 1}">${ava(p.display_name)}<b>${esc(p.me ? "Tú" : p.display_name)}</b><span>Nivel ${p.lv}</span><i>${i + 1}</i></div>`; }).join("")}</div>` : ""}${all.map((p) => `<article class="member" data-who="${esc(p.display_name)}"><div class="who2">${ava(p.display_name)}<div><b>${esc(p.display_name)}${p.me ? " (tú)" : ""}${beltTag(p.display_name)}${p.premium ? ` <i class="prem" role="img" aria-label="Pase Premium">${icon("ticket")}</i>` : ""}</b>${titleHTML(looks[p.display_name]?.title, "span")}<span>Nivel ${p.lv}, ${fmt(p.cards)} ${p.cards === 1 ? "carta" : "cartas"}${p.streak > 1 ? `, racha de ${p.streak} días` : ""}${p.medals ? `, ${p.medals} ${p.medals === 1 ? "logro" : "logros"}` : ""}</span></div>${lvBadge(p.lv)}</div>
    ${p.showcase.length || p.me ? `<div class="show">${[0, 1, 2].map((i) => p.showcase[i] ? `<button data-c="${p.id}/${i}" aria-label="${esc(p.showcase[i].name)}">${cardHTML(p.showcase[i])}</button>` : `<div class="hole"></div>`).join("")}</div>` : `<p class="hint">Vitrina vacía.</p>`}
    ${p.me ? `<button class="btn line" data-pick>${p.showcase.length ? "Cambiar mi vitrina" : "Elegir mi vitrina"}</button>` : ""}</article>`).join("")}`;
  import("./looks.js").then((m) => $$("[data-who]").forEach((el) => m.dress(el, looks[el.dataset.who])));
  loadPhotos(app);
  $$("[data-c]").forEach((b) => (b.onclick = () => {
    const [id, i] = b.dataset.c.split("/"), p = all.find((x) => x.id === id), c = p.showcase[i];
    const s = sheet(`<div class="tilt">${cardHTML(c, { full: true })}</div>${label(c, rar(c.tier))}<h2>${esc(c.name)}</h2><p class="meta">En la vitrina de ${esc(p.display_name)}</p>`, { cls: "detail" });
    tilt($(".tilt", s)); import("./inspect.js").then((m) => m.shine(s, $(".tilt", s), c));
  }));
  $("[data-pick]")?.addEventListener("click", (e) => run(e.target, async () => {
    const mine = (await rpc("album")).filter((c) => c.owned && c.tier !== 8).sort((a, b) => b.tier - a.tier || a.number - b.number), pick = me.showcase.filter((id) => mine.some((c) => c.id === id));
    if (!mine.length) return toast("Abre tu primer sobre para usar la vitrina", true);
    const s = sheet(`<h2>Tu vitrina</h2><p class="hint">Elige hasta 3 cartas. Serán visibles para todo el grupo.</p><div class="grid four"></div><button class="btn big stick">Guardar vitrina</button>`);
    pour($(".grid", s), mine, (c) => `<button class="cell" data-id="${c.id}" aria-pressed="${pick.includes(c.id)}">${cardHTML(c)}<span>${esc(c.name)}</span></button>`, (id, b) => {
      const i = pick.indexOf(id);
      if (i >= 0) pick.splice(i, 1); else if (pick.length >= 3) return toast("Máximo 3 cartas", true); else pick.push(id);
      b.setAttribute("aria-pressed", pick.includes(id));
    });
    $(".stick", s).onclick = (ev) => run(ev.target, async () => { await rpc("set_showcase", { p_cards: pick }); await refresh(); s.close(); toast("Vitrina guardada"); route(); });
  }));
}

export async function suggest(app, me, { head, route }) {
  const top = head("Proponer", "#/muro");
  app.innerHTML = `${top}<div class="load"></div>`;
  const [mine, ideas] = await Promise.all(["suggestions", "ideas"].map((t) => table(sb.from(t).select("*").eq("user_id", me.id).order("created_at", { ascending: false }).limit(40))));
  if (me.photos_new) rpc("see_photos").then(() => (me.photos_new = 0)).catch(() => {});
  const st = { pending: "Pendiente", accepted: "Aceptada", rejected: "Descartada" };
  const own = (s) => ideas.some((k) => k.id === s.idea_id), thumb = (s) => (s.status === "pending" ? `<button data-fix="${s.id}" aria-label="Encuadrar esta foto">${mini(s)}</button>` : `<div class="${s.status}">${icon(s.status === "accepted" ? "check" : "close")}</div>`);
  let mode = "fotos", pics = [], col = "", cover = null;   // cover = portada elegida para la colección nueva
  const sendCover = async (idea, blob) => { const path = `propuestas/${me.id}/${crypto.randomUUID()}.webp`; await upload(path, blob); const old = await rpc("propose_cover", { p_idea: idea, p_path: path }); if (old) await removeFiles([old]).catch(() => {}); };
  const win = (k) => { const h = me.help[k]; return h.n && me.help_limit ? gift(h.k, h.n) : ""; }, cap = `Hasta ${me.help_limit} ${me.help_limit === 1 ? "recompensa" : "recompensas"} al día.`;
  const covered = (k) => me.collections.find((c) => c.id === k.collection_id)?.cover_path;
  const paint = () => {
    app.innerHTML = `${top}<div class="seg two" role="group">${[["fotos", "Fotos"], ["col", "Colección nueva"]].map(([k, l]) => `<button data-m="${k}" ${k === mode ? 'aria-current="page"' : ""}>${l}</button>`).join("")}</div>
      <p class="lead">${mode === "fotos" ? `Las fotos aprobadas se convierten en cartas.${win("photo") ? ` Recompensa: ${win("photo")} por foto. ${cap}` : ""}` : `Propón una colección completa.${win("idea") ? ` Recompensa: ${win("idea")}.` : ""}${win("photo") ? ` Por foto aprobada: ${win("photo")}.` : ""}${win("cover") ? ` Por portada aprobada: ${win("cover")}.` : ""}${win("photo") || win("idea") || win("cover") ? ` ${cap}` : ""}`}</p>
      <form class="stack">${mode === "col" ? `<label>Nombre de la colección<input name="idea" minlength="2" maxlength="40" autocomplete="off" required placeholder="Por ejemplo: Viaje a Lisboa"></label>` : ""}
        <div class="picks">${pics.map((p, i) => `<div><button type="button" class="pf1" data-crop="${i}" aria-label="Encuadrar foto ${i + 1}"><img alt="Foto ${i + 1}" src="${p.shown || p.url}"></button><button type="button" data-x="${i}" aria-label="Quitar foto ${i + 1}">${icon("close")}</button></div>`).join("")}<label class="drop mini"><span>${icon("plus")}${pics.length ? "Más" : mode === "col" ? "Añadir fotos" : "Elegir fotos"}</span><input type="file" accept="image/*" multiple></label></div>${pics.length ? `<button type="button" class="btn line" data-crop="0">${icon("camera")} Encuadrar ${pics.length === 1 ? "la foto" : "las fotos"}</button><p class="hint">Así saldrá en la carta. Toca una foto para colocarla; si no, la coloca el administrador.</p>` : ""}
        ${mode === "col" ? `<div class="covpick">${cover ? `<img alt="Portada elegida" src="${cover.url}">` : ""}<label class="btn line">${icon("camera")} ${cover ? "Cambiar portada" : "Añadir portada"}<input type="file" accept="image/*" data-cov></label><p class="hint">Opcional. Vale cualquier foto: le damos forma de sobre. También puedes ponerla más tarde.</p></div>` : ""}
        ${mode === "fotos" ? `<label>¿Para qué colección?<select name="col"><option value="">La que tú veas</option>${me.collections.filter((c) => !c.secret && !c.wheel).map((c) => `<option value="${c.id}" ${c.id === col ? "selected" : ""}>${esc(c.name)}</option>`).join("")}</select></label>${pics.length === 1 ? `<label>Nombre para la carta<input name="nm" maxlength="40" autocomplete="off" placeholder="Opcional"></label>` : ""}` : ""}
        <label>${mode === "col" ? "¿De qué va?" : "¿Qué está pasando?"}<input name="note" maxlength="300" autocomplete="off" placeholder="Opcional"></label>
        <button class="btn big">${mode === "col" ? "Proponer colección" : pics.length > 1 ? `Enviar ${pics.length} fotos` : "Enviar propuesta"}</button></form>
      ${ideas.length ? `<h2>Tus colecciones</h2>${ideas.map((k) => { const pics = mine.filter((s) => s.idea_id === k.id); return `<article class="idea"><h3>${esc(k.name)}</h3><p>${st[k.status]}${k.reason ? `: ${esc(k.reason)}` : ""}${k.note ? `. ${esc(k.note)}` : ""}</p>${k.cover_path || covered(k) ? `<div class="covrow"><img alt="Portada" data-photo="${esc(k.cover_path || covered(k))}"><p>${k.cover_path ? "Portada enviada, pendiente de aprobar" : "Portada puesta"}</p></div>` : ""}${pics.length ? `<div class="ipics">${pics.map(thumb).join("")}</div>` : ""}${k.status === "rejected" || (k.status === "accepted" && !k.collection_id) ? "" : `<label class="link">${k.cover_path || covered(k) ? "Proponer otra portada" : "Añadir portada"}<input type="file" accept="image/*" data-later="${k.id}"></label>`}</article>`; }).join("")}` : ""}
      ${mine.some((s) => !own(s)) ? `<h2>Tus fotos</h2><div class="sent">${mine.filter((s) => !own(s)).map((s) => `<figure>${s.status === "pending" ? `<button data-fix="${s.id}" aria-label="Encuadrar esta foto">${mini(s)}</button>` : `<i class="${s.status}">${icon(s.status === "accepted" ? "check" : "close")}</i>`}<figcaption>${st[s.status]}${s.status === "accepted" && s.reward ? `<b>+${gift(s.reward_kind, s.reward)}</b>` : ""}${s.reason ? `<em>${esc(s.reason)}</em>` : ""}</figcaption></figure>`).join("")}</div>${mine.some((s) => !own(s) && s.status === "pending") ? `<p class="hint">Toca una pendiente para cambiar su encuadre.</p>` : ""}` : ""}`;
    const f = $("form"); loadPhotos(app); thumbs(app);
    const crop = (i) => {   // una detrás de otra; con la X se deja
      const p = pics[i]; if (!p) return; const more = i < pics.length - 1;
      createImageBitmap(p.blob).then((bmp) => editor(bmp, { frame: p.frame, say: more ? "Guardar y seguir" : "Guardar encuadre" }, async (q, s) => {
        p.frame = frameOf(q); if (p.shown) URL.revokeObjectURL(p.shown); const c = document.createElement("canvas"); c.width = 300; c.height = 400; framed(bmp, p.frame, c); p.shown = URL.createObjectURL(await new Promise((r) => c.toBlob(r, "image/jpeg", 0.85)));
        s.close(); paint(); if (more) crop(i + 1);
      })).catch(() => toast("Esa foto no se ha podido abrir.", true));
    };
    $$("[data-crop]").forEach((b) => (b.onclick = () => crop(+b.dataset.crop)));
    $$("[data-fix]").forEach((b) => (b.onclick = () => run(null, async () => {
      const g = mine.find((s) => s.id === b.dataset.fix), { data } = await sb.storage.from("fotos").download(g.photo_path); if (!data) return toast("Esa foto ya no está disponible", true);
      editor(await createImageBitmap(data), { name: g.name, frame: g.frame }, async (q, s) => { const fr = frameOf(q); if (!(await rpc("frame_photos", { p_frames: { [g.photo_path]: fr } }))) { s.close(); toast("Esa ya la han revisado", true); return route(); } g.frame = fr; s.close(); paint(); toast("Encuadre guardado"); });
    })));
    if (keep.note) f.note.value = keep.note; if (keep.idea && f.idea) f.idea.value = keep.idea;
    f.oninput = () => { keep.note = f.note.value; if (f.idea) keep.idea = f.idea.value; if (f.col) col = f.col.value; };
    $$("[data-m]").forEach((b) => (b.onclick = () => { mode = b.dataset.m; paint(); }));
    $$("[data-x]").forEach((b) => (b.onclick = () => { URL.revokeObjectURL(pics[+b.dataset.x].url); pics.splice(+b.dataset.x, 1); paint(); }));
    const makeIt = async (e, name) => { const file = e.target.files[0]; e.target.value = ""; return file ? (await import("./cover.js")).makeCover(file, name) : null; };
    $("[data-cov]")?.addEventListener("change", async (e) => { const b = await makeIt(e, f.idea.value.trim()); if (!b) return; if (cover) URL.revokeObjectURL(cover.url); cover = { blob: b, url: URL.createObjectURL(b), name: f.idea.value.trim() }; if (f.isConnected) paint(); });
    $$("[data-later]").forEach((x) => (x.onchange = async (e) => { const k = ideas.find((i) => i.id === x.dataset.later), b = await makeIt(e, k.name); if (b) run(null, async () => { toast("Enviando portada"); await sendCover(k.id, b); toast("Portada enviada. Se pondrá cuando la aprueben"); route(); }); }));
    f.querySelector(".picks input[type=file]").onchange = async (e) => {
      const files = [...e.target.files]; let bad = 0; $(".drop span").textContent = "Leyendo";
      for (const file of files.slice(0, 40 - pics.length)) {
        try {
          const bmp = await createImageBitmap(file), k = Math.min(1, 1600 / Math.max(bmp.width, bmp.height)), cv = document.createElement("canvas");
          cv.width = Math.round(bmp.width * k); cv.height = Math.round(bmp.height * k); cv.getContext("2d").drawImage(bmp, 0, 0, cv.width, cv.height); bmp.close();
          const blob = await shrink(cv, 0.74); pics.push({ blob, url: URL.createObjectURL(blob) });
        } catch { bad++; }
      }
      if (bad) toast(`${bad === 1 ? "Una foto no se ha podido leer" : `${bad} fotos no se han podido leer`}. Prueba en JPG o PNG.`, true); else if (files.length > 40) toast("Máximo 40 fotos por propuesta");
      if (f.isConnected) paint();
    };
    f.onsubmit = (e) => {
      e.preventDefault(); if (!pics.length && mode === "fotos") return toast("Elige al menos una foto", true);
      const b = $(".btn.big", f), say = b.textContent;
      run(b, async () => {
        const paths = [];
        try {
          for (const p of pics) { b.textContent = `Subiendo ${paths.length + 1} de ${pics.length}`; const path = `propuestas/${me.id}/${crypto.randomUUID()}.jpg`; await upload(path, p.blob); paths.push(path); }
          await rpc("suggest_photos", { p_paths: paths, p_name: f.nm?.value || "", p_note: f.note.value, p_collection: f.col?.value || null, p_idea: f.idea?.value || null });
          const fr = Object.fromEntries(pics.map((p, i) => [paths[i], p.frame]).filter(([, x]) => x)); if (Object.keys(fr).length) await rpc("frame_photos", { p_frames: fr });
          if (mode === "col" && cover) { b.textContent = "Subiendo portada"; const mineNow = await table(sb.from("ideas").select("id").eq("user_id", me.id).eq("status", "pending").order("created_at", { ascending: false }).limit(1)); if (mineNow[0]) await sendCover(mineNow[0].id, cover.blob); }
        } finally { b.textContent = say; }
        toast(mode === "col" ? "Colección propuesta" : paths.length === 1 ? "Propuesta enviada" : `${paths.length} fotos enviadas`); route();
      });
    };
  };
  const keep = {};
  paint();
}

// ── Novedades ──
export async function news(app, me, { head, refresh, drawNav }) {
  const top = head("Novedades");
  app.innerHTML = `${top}<div class="load"></div>`;
  const list = await rpc("get_news"); if (me.news_new) refresh().then(() => drawNav("novedades"));
  const admin = me.role === "admin";
  app.innerHTML = `${top}${admin ? `<button class="btn line" data-new>${icon("plus")} Publicar un anuncio</button>` : ""}
    ${list.map((n) => `<article class="news ${n.fresh ? "fresh" : ""}">${n.kind === "cards" ? `<div class="pk">${packArt(n.cover, n.collection, colHue.get(n.collection_id) ?? null)}</div>` : ""}<div><time>${ago(n.at)}</time><h2>${n.kind === "cards" ? (n.first ? `Colección nueva: ${esc(n.collection)}` : `${n.n === 1 ? "Una carta nueva" : `${n.n} cartas nuevas`} en ${esc(n.collection)}`) : esc(n.title)}</h2>
      ${n.kind === "cards" ? `<p>${n.first ? `Con ${n.n} ${n.n === 1 ? "carta" : "cartas"}. ` : ""}Ya ${n.n === 1 ? "puede" : "pueden"} salir en los sobres.</p>` : lines(n).map((l) => (l.title ? `<h3>${esc(l.title)}</h3>` : "") + `<p>${esc(l.text)}</p>`).join("")}${picsHTML(n.images)}${admin ? `<button class="link" data-h="${n.id}">Quitar</button>` : ""}</div></article>`).join("") || `<div class="empty">${crown()}<h2>Sin novedades</h2><p>Aquí saldrán las cartas nuevas y los cambios de la app.</p></div>`}`;
  loadPhotos(app); wirePics(app);
  $$("[data-h]").forEach((b) => (b.onclick = async () => { if (await ask("¿Quitar este anuncio?", "Dejará de verlo todo el grupo.", "Quitar", true)) run(b, async () => { await rpc("hide_news", { p_id: +b.dataset.h }); const old = list.find((n) => n.id === +b.dataset.h)?.images; if (old?.length) removeFiles(old).catch(() => {}); news(app, me, { head, refresh, drawNav }); }); }));
  $("[data-new]")?.addEventListener("click", async () => {
    const s = sheet(`<h2>Publicar un anuncio</h2><form><label>Título<input name="t" maxlength="80" autocomplete="off" required></label><label>Texto<textarea name="b" maxlength="1500" rows="5"></textarea></label><div class="picpick"></div><label class="tick"><input name="p" type="checkbox" checked> Avisar en el móvil</label><button class="btn big">Publicar</button></form>`), pics = []; (await import("./avisos.js")).picPicker($(".picpick", s), pics);
    $("form", s).onsubmit = (e) => { e.preventDefault(); const f = e.target; run($(".btn", f), async () => { const im = await sendPics(pics.map((p) => p.file)); try { await rpc("post_news", { p_title: f.t.value, p_body: f.b.value, p_push: f.p.checked, p_images: im }); } catch (er) { if (im.length) removeFiles(im).catch(() => {}); throw er; } s.close(); toast("Anuncio publicado"); news(app, me, { head, refresh, drawNav }); }); };
  });
}
