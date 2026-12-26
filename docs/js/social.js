// Muro, grupo con vitrinas y propuestas de fotos.
import { rpc, sb, table, upload } from "./api.js";
import { FX } from "./fx.js";
import { GAMES } from "./games.js";
import { $, $$, esc, fmt, icon, crown, cardHTML, colNames, label, loadPhotos, toast, run, sheet } from "./ui.js";
import { tilt } from "./tilt.js";

const EMOJI = ["🔥", "😂", "😮", "💀", "❤️"];
const ago = (d) => {
  const s = (Date.now() - new Date(d)) / 1000;
  if (s < 90) return "ahora"; if (s < 3600) return `hace ${Math.round(s / 60)} min`; if (s < 86400) return `hace ${Math.round(s / 3600)} h`;
  return s < 172800 ? "ayer" : new Date(d).toLocaleDateString("es-ES", { day: "numeric", month: "short" });
};
function story(f, rar) {
  const b = `<b>${f.mine ? "Tú" : esc(f.who)}</b>`, has = f.mine ? "has" : "ha", c = f.cards[0];
  const card = c && `${esc(c.name)} <span class="rar t${c.tier}">(${esc(rar(c.tier))}${c.effect ? `, ${FX[c.effect].toLowerCase()}` : ""})</span>${f.cards.length > 1 ? ` y ${f.cards.length - 1} más` : ""}`;
  return {
    open: `${b} ${has} sacado ${card || "una carta que ya no está"}`, craft: `${b} ${has} fabricado ${card || "una carta que ya no está"}`,
    trade: `${b} y <b>${esc(f.other)}</b> ${f.mine ? "habéis" : "han"} cambiado cartas`,
    complete: `${b} ${has} completado <b>${esc(f.detail)}</b>`, streak: `${b} ${f.mine ? "llevas" : "lleva"} ${esc(f.detail)} días seguidos abriendo sobres`,
    game: `${b} ${has} ganado <b>${esc(GAMES[(f.detail || "").split(":")[0]]?.name || "el juego del día")}</b> con ${esc((f.detail || "").split(":")[1])} puntos`,
    join: f.mine ? "Te has unido al Comando" : `${b} se ha unido al Comando`,
  }[f.kind];
}
const item = (f, rar) => `<article class="post" data-f="${f.id}"><div class="ava sm">${esc(f.who[0].toUpperCase())}</div><div><p>${story(f, rar)}</p><time>${ago(f.at)}</time>
  ${f.cards.length ? `<div class="minis">${f.cards.slice(0, 4).map((c) => `<figure>${cardHTML(c)}</figure>`).join("")}</div>` : ""}
  <div class="reacts">${EMOJI.map((e) => `<button data-e="${e}" aria-pressed="${f.mine_emoji === e}" aria-label="Reaccionar con ${e}">${e}${f.reactions?.[e] ? `<i>${f.reactions[e]}</i>` : ""}</button>`).join("")}</div></div></article>`;

// Lo último del grupo, para Inicio. Pide desde un número enorme para no marcarlo como visto.
export async function latest(el, me) {
  const all = (await rpc("get_feed", { p_before: 9e15 })).slice(0, 3);
  if (!all.length || !el.isConnected) return;
  const rar = (t) => me.rarities.find((r) => r.tier === t).name;
  $(".posts", el).innerHTML = all.map((f) => `<a href="#/muro"><div class="ava sm">${esc(f.who[0].toUpperCase())}</div><p>${story(f, rar)}<time>${ago(f.at)}</time></p></a>`).join("");
  el.hidden = false;
}

export async function wall(app, me, { head, refresh, drawNav }) {
  app.innerHTML = `${head("Muro")}<div class="load"></div>`;
  const rar = (t) => me.rarities.find((r) => r.tier === t).name;
  const all = await rpc("get_feed", { p_before: null });
  if (me.feed_new) refresh();
  app.innerHTML = `${head("Muro")}<a class="tipcard" href="#/proponer">${icon("camera")}<span>¿Tienes una foto buena? Proponla y gana un sobre</span>${icon("next")}</a><div class="posts"></div>`;
  const box = $(".posts");
  const add = (list) => {
    box.insertAdjacentHTML("beforeend", list.map((f) => item(f, rar)).join(""));
    list.forEach((f) => bind($(`[data-f="${f.id}"]`, box), f));
    loadPhotos(box); $(".more", app)?.remove();
    if (list.length === 30) { app.insertAdjacentHTML("beforeend", `<button class="btn line more">Ver más</button>`); $(".more", app).onclick = (e) => run(e.target, async () => add(await rpc("get_feed", { p_before: list[29].id }))); }
  };
  const bind = (el, f) => $$("[data-e]", el).forEach((b) => (b.onclick = () => run(null, async () => {
    const e = b.dataset.e, next = f.mine_emoji === e ? null : e; f.reactions ??= {};
    await rpc("react", { p_feed: f.id, p_emoji: next });
    if (f.mine_emoji) f.reactions[f.mine_emoji]--; if (next) f.reactions[next] = (f.reactions[next] || 0) + 1; f.mine_emoji = next;
    const n = document.createElement("div"); n.innerHTML = item(f, rar); $(".reacts", el).replaceWith($(".reacts", n)); bind(el, f);
  })));
  all.length ? add(all) : (box.outerHTML = `<div class="empty">${crown()}<h2>El muro está vacío</h2><p>Aquí saldrá lo mejor que saque cada uno, los cambios y las colecciones completadas.</p></div>`);
}

export async function group(app, me, { head, refresh, route }) {
  app.innerHTML = `${head("Grupo")}<div class="load"></div>`;
  const all = (await rpc("group_members")).sort((a, b) => b.me - a.me), rar = (t) => me.rarities.find((r) => r.tier === t).name;
  app.innerHTML = `${head("Grupo")}${all.map((p) => `<article class="member"><div class="who2"><div class="ava sm">${esc(p.display_name[0].toUpperCase())}</div><div><b>${esc(p.display_name)}${p.me ? " (tú)" : ""}</b><span>${fmt(p.cards)} ${p.cards === 1 ? "carta" : "cartas"}${p.streak > 1 ? `, racha de ${p.streak} días` : ""}</span></div></div>
    ${p.showcase.length || p.me ? `<div class="show">${[0, 1, 2].map((i) => p.showcase[i] ? `<button data-c="${p.id}/${i}" aria-label="${esc(p.showcase[i].name)}">${cardHTML(p.showcase[i])}</button>` : `<div class="hole"></div>`).join("")}</div>` : `<p class="hint">Aún no ha elegido su vitrina.</p>`}
    ${p.me ? `<button class="btn line" data-pick>${p.showcase.length ? "Cambiar mi vitrina" : "Elegir mi vitrina"}</button>` : p.cards ? `<a class="btn line" href="#/intercambiar/nuevo/${p.id}">${icon("swap")} Proponer cambio</a>` : ""}</article>`).join("")}`;
  loadPhotos(app);
  $$("[data-c]").forEach((b) => (b.onclick = () => {
    const [id, i] = b.dataset.c.split("/"), p = all.find((x) => x.id === id), c = p.showcase[i];
    const s = sheet(`<div class="tilt">${cardHTML(c, { full: true })}</div>${label(c, rar(c.tier))}<h2>${esc(c.name)}</h2><p class="meta">En la vitrina de ${esc(p.display_name)}</p>`, { cls: "detail" });
    tilt($(".tilt", s));
  }));
  $("[data-pick]")?.addEventListener("click", (e) => run(e.target, async () => {
    const mine = (await rpc("album")).filter((c) => c.owned).sort((a, b) => b.tier - a.tier || a.number - b.number), pick = me.showcase.filter((id) => mine.some((c) => c.id === id));
    if (!mine.length) return toast("Abre tu primer sobre para tener algo que enseñar", true);
    const s = sheet(`<h2>Tu vitrina</h2><p class="hint">Elige hasta 3. Todo el grupo podrá ver sus fotos, aunque no tenga esas cartas.</p><div class="grid four">${mine.map((c) => `<button class="cell" data-id="${c.id}" aria-pressed="${pick.includes(c.id)}">${cardHTML(c)}<span>${esc(c.name)}</span></button>`).join("")}</div><button class="btn big stick">Guardar vitrina</button>`);
    $$("[data-id]", s).forEach((b) => (b.onclick = () => {
      const i = pick.indexOf(b.dataset.id);
      if (i >= 0) pick.splice(i, 1); else if (pick.length >= 3) return toast("Máximo 3 cartas", true); else pick.push(b.dataset.id);
      b.setAttribute("aria-pressed", pick.includes(b.dataset.id));
    }));
    $(".stick", s).onclick = (ev) => run(ev.target, async () => { await rpc("set_showcase", { p_cards: pick }); await refresh(); s.close(); toast("Vitrina guardada"); route(); });
  }));
}

export async function suggest(app, me, { head, route }) {
  app.innerHTML = `${head("Proponer foto", "#/muro")}<div class="load"></div>`;
  const mine = await table(sb.from("suggestions").select("*").eq("user_id", me.id).order("created_at", { ascending: false }).limit(30));
  const st = { pending: "Pendiente", accepted: "Aceptada, ganaste un sobre", rejected: "Descartada" };
  app.innerHTML = `${head("Proponer foto", "#/muro")}<p class="lead">Manda una foto del grupo. Si el administrador la aprueba, será una carta y tú ganas un sobre de colección.</p>
    <form class="stack"><label class="drop"><canvas hidden></canvas><span>${icon("plus")} Elegir foto</span><input type="file" accept="image/*" required></label>
    <label>Nombre para la carta<input name="nm" maxlength="40" autocomplete="off" placeholder="Opcional"></label><label>¿Qué está pasando?<input name="note" maxlength="300" autocomplete="off" placeholder="Opcional"></label><button class="btn big">Enviar propuesta</button></form>
    ${mine.length ? `<h2>Tus propuestas</h2>${mine.map((s) => `<div class="line"><div><b>${esc(s.name || "Sin nombre")}</b><span>${st[s.status]}</span></div></div>`).join("")}` : ""}`;
  const f = $("form"), cv = $("canvas", f); let ready = false;
  f.querySelector("input[type=file]").onchange = async (e) => {
    try {
      const bmp = await createImageBitmap(e.target.files[0]), k = Math.min(1, 1600 / Math.max(bmp.width, bmp.height));
      cv.width = Math.round(bmp.width * k); cv.height = Math.round(bmp.height * k); cv.getContext("2d").drawImage(bmp, 0, 0, cv.width, cv.height); bmp.close();
      cv.hidden = false; ready = true; $(".drop span").innerHTML = "Cambiar foto";
    } catch { toast("Esa foto no se ha podido leer. Prueba en JPG o PNG.", true); }
  };
  f.onsubmit = (e) => {
    e.preventDefault(); if (!ready) return toast("Elige una foto", true);
    run($(".btn", f), async () => {
      const blob = await new Promise((r) => cv.toBlob(r, "image/jpeg", 0.88)), path = `propuestas/${me.id}/${crypto.randomUUID()}.jpg`;
      await upload(path, blob); await rpc("suggest_photo", { p_path: path, p_name: f.nm.value, p_note: f.note.value });
      toast("Propuesta enviada"); route();
    });
  };
}
