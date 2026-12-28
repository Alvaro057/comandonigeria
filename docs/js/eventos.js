// Panel → Eventos: crear ruletas, ponerles cartas y premios, y encenderlas.
import { sb, table, rpc } from "./api.js";
import { $, $$, esc, fmt, icon, cardHTML, loadPhotos, toast, run, ask } from "./ui.js";
import { THEMES, segments, wheel, rest, every, pct } from "./evento.js";
import { xmas as isXmas } from "./navidad.js";
const xmas = isXmas();

const KIND = { dust: "Polvo", crowns: "Coronas", pack: "Sobre general", special: "Sobre de colección" };
const START = [{ kind: "dust", n: 15, pct: 30 }, { kind: "dust", n: 50, pct: 8 }, { kind: "crowns", n: 5, pct: 18 }, { kind: "crowns", n: 20, pct: 3 }, { kind: "pack", n: 1, pct: 5 }, { kind: "special", n: 1, pct: 1 }];
const local = (x) => { const t = new Date(x); return new Date(t - t.getTimezoneOffset() * 6e4).toISOString().slice(0, 16); };
const when = (d) => new Date(d).toLocaleString("es-ES", { day: "numeric", month: "long", hour: "2-digit", minute: "2-digit" });
let open = null;   // evento que se está editando

export async function eventos(el, ctx) {
  el.innerHTML = `<div class="load"></div>`;
  const list = await rpc("admin_events"), e = list.find((x) => x.id === open);
  if (!el.isConnected) return;
  e ? form(el, e, ctx) : home(el, list, ctx);
}
const mine = (e, ctx) => ctx.cards.filter((c) => c.collection_id === e.collection_id && c.status !== "withdrawn" && c.tier < 8).sort((a, b) => b.tier - a.tier || a.number - b.number);
const state = (e) => { const n = Date.now(); return new Date(e.ends_at) <= n ? "Terminada" : !e.active ? "Apagada: solo la ves tú" : new Date(e.starts_at) > n ? `Empieza el ${when(e.starts_at)}` : `En marcha hasta el ${when(e.ends_at)}`; };
const data = (e, v = {}) => ({ name: e.name, theme: e.theme, starts_at: e.starts_at, ends_at: e.ends_at, every_hours: e.every_hours, prizes: e.prizes, active: e.active, ...v });

function home(el, list, ctx) {
  el.innerHTML = `<button class="btn big" data-new>${icon("plus")} Crear una ruleta</button><p class="hint">Cada uno tiene una tirada gratis cada cierto tiempo. Las cartas de una ruleta no salen en los sobres ni se pueden fabricar.</p>
    ${list.map((e) => `<div class="colrow evrow" data-e="${e.id}"><div class="evmini">${wheel(segments({ cards: mine(e, ctx).filter((c) => c.status === "published").map((c) => ({ tier: c.tier, pct: 1 })), prizes: e.prizes }), e.theme)}</div><div><h3>${esc(e.name)}</h3><p>${state(e)}</p><p class="ev">${e.spins ? `${fmt(e.spins)} ${+e.spins === 1 ? "tirada" : "tiradas"}, ${e.wins} ${+e.wins === 1 ? "carta ganada" : "cartas ganadas"}` : "Aún sin tiradas"}</p><div class="acts"><button class="link" data-ed>Editar</button>${new Date(e.ends_at) > Date.now() ? `<button class="link" data-on>${e.active ? "Apagar" : "Ponerla en marcha"}</button>` : ""}<button class="link" data-rm>Quitar</button></div></div></div>`).join("")}
    <p class="hint">Si lo que quieres es un sobre que solo exista unos días, está en Colecciones, en «Evento».</p>`;
  $("[data-new]", el).onclick = (x) => run(x.currentTarget, async () => {
    const a = new Date(), b = xmas ? new Date(new Date().getFullYear() + (new Date().getMonth() > 5 ? 1 : 0), 0, 6, 23, 59) : new Date(Date.now() + 14 * 864e5);
    open = await rpc("save_event", { p_id: null, p_data: { name: xmas ? "Ruleta de Navidad" : "Ruleta del Comando", theme: xmas ? "navidad" : "comando", starts_at: a.toISOString(), ends_at: (b > a ? b : new Date(+a + 14 * 864e5)).toISOString(), every_hours: 8, prizes: START, active: false } });
    await ctx.again(); scrollTo(0, 0);
  });
  $$("[data-e]", el).forEach((d) => {
    const e = list.find((x) => x.id === d.dataset.e);
    $("[data-ed]", d).onclick = () => { open = e.id; eventos(el, ctx); scrollTo(0, 0); };
    $("[data-on]", d)?.addEventListener("click", (x) => toggle(x.currentTarget, e, ctx, data(e)));
    $("[data-rm]", d).onclick = async (x) => { const b = x.currentTarget; if (await ask("¿Quitar esta ruleta?", "Deja de verse para todos. Las cartas ganadas se quedan en los álbumes.", "Quitar", true)) run(b, async () => { await rpc("hide_event", { p_id: e.id }); toast("Ruleta quitada"); await ctx.again(); }); };
  });
}
async function toggle(btn, e, ctx, v) {
  if (!e.active) {
    const soon = new Date(v.starts_at) > Date.now();
    if (!(await ask("¿Ponerla en marcha?", `${soon ? `Empezará el ${when(v.starts_at)}` : "Todos la verán ahora mismo"} y ${e.announced ? "ya estaba anunciada, así que no se avisa otra vez" : "les llegará un aviso al móvil"}.`, "Poner en marcha"))) return;
  }
  run(btn, async () => { await rpc("save_event", { p_id: e.id, p_data: { ...v, active: !e.active } }); toast(e.active ? "Ruleta apagada" : "Ruleta en marcha"); open = null; await ctx.again(); });
}

function form(el, e, ctx) {
  const cs = mine(e, ctx), pub = cs.filter((c) => c.status === "published"), drafts = cs.length - pub.length;
  const row = (p) => `<div class="prow"><select aria-label="Premio">${Object.entries(KIND).map(([k, n]) => `<option value="${k}" ${k === p.kind ? "selected" : ""}>${n}</option>`).join("")}</select><input type="number" inputmode="numeric" min="1" max="100000" value="${p.n}" required aria-label="Cantidad"><input type="number" inputmode="decimal" min="0" max="100" step="any" value="${+p.pct}" required aria-label="Probabilidad, en %"><button type="button" class="ib" aria-label="Quitar premio">${icon("close")}</button></div>`;
  el.innerHTML = `<button class="link" data-back>${icon("back")} Todas las ruletas</button>
    <form class="stack evform"><div class="evprev"></div>
      <label>Nombre<input name="nm" maxlength="40" value="${esc(e.name)}" required></label>
      <label>Estilo<select name="theme">${Object.entries(THEMES).map(([k, t]) => `<option value="${k}" ${k === e.theme ? "selected" : ""}>${t.name}</option>`).join("")}</select></label>
      <label>Empieza<input name="a" type="datetime-local" value="${local(e.starts_at)}" required></label><label>Termina<input name="b" type="datetime-local" value="${local(e.ends_at)}" required></label>
      <label>Una tirada cada cuántas horas<input name="h" type="number" inputmode="decimal" min="0.25" max="720" step="any" value="${+e.every_hours}" required></label><p class="hint" data-h></p>
      <h2>Cartas de la ruleta</h2>
      ${cs.length ? `<div class="pcards">${cs.map((c) => `<div class="pcard"><button type="button" data-c="${c.id}" aria-label="Editar ${esc(c.name)}">${cardHTML({ ...c, owned: true })}</button><div><b>${esc(c.name)}</b><span class="rar t${c.tier}">${esc(ctx.me2.rarities.find((r) => r.tier === c.tier)?.name)}</span>${c.status === "draft" ? "<span>Borrador</span>" : ""}</div><label>En %<input type="number" inputmode="decimal" min="0" max="100" step="any" value="${+(e.odds[c.id] ?? 0.2)}" data-pct="${c.id}" required></label></div>`).join("")}</div>` : `<p class="hint">Sube aquí las cartas nuevas. Solo saldrán en esta ruleta.</p>`}
      <label class="btn line up">${icon("camera")} Subir cartas nuevas<input type="file" accept="image/*" multiple data-add></label>
      ${drafts ? `<button type="button" class="btn line" data-pub>${drafts === 1 ? "Publicar el borrador" : `Publicar los ${drafts} borradores`}</button><p class="hint">Un borrador no entra en la ruleta hasta que lo publicas. Publicarlo aquí no avisa a nadie.</p>` : ""}
      <h2>Otros premios</h2><div class="prows"><div class="phead" aria-hidden="true"><span>Premio</span><span>Cantidad</span><span>En %</span><span></span></div>${e.prizes.map(row).join("")}</div><button type="button" class="btn line" data-more>${icon("plus")} Añadir premio</button>
      <div class="deal-auto" data-sum aria-live="polite"></div>
      <button class="btn big">Guardar</button>${new Date(e.ends_at) > Date.now() ? `<button type="button" class="btn line" data-on>${e.active ? "Apagar la ruleta" : "Guardar y ponerla en marcha"}</button>` : ""}</form>`;
  const f = $("form", el), box = $(".prows", el);
  const read = () => {
    const prizes = $$(".prow", box).map((r) => { const [k, n, p] = $$("select, input", r); return { kind: k.value, n: Math.round(+n.value) || 1, pct: +p.value || 0 }; }), odds = Object.fromEntries($$("[data-pct]", el).map((i) => [i.dataset.pct, +i.value || 0]));
    return { name: f.nm.value.trim(), theme: f.theme.value, starts_at: new Date(f.a.value || e.starts_at).toISOString(), ends_at: new Date(f.b.value || e.ends_at).toISOString(), every_hours: +f.h.value, prizes, cards: odds, active: e.active };
  };
  const look = () => {
    const v = read(), now = pub.map((c) => ({ tier: c.tier, pct: v.cards[c.id] })).filter((c) => c.pct > 0), all = now.reduce((n, c) => n + c.pct, 0), total = all + v.prizes.reduce((n, p) => n + p.pct, 0), T = THEMES[v.theme];
    $(".evprev", el).innerHTML = wheel(segments({ cards: now, prizes: v.prizes }), v.theme);
    $("[data-h]", el).textContent = v.every_hours > 0 ? `Cada persona tendrá unas ${fmt(Math.max(1, Math.round(24 / v.every_hours * 10) / 10))} al día como mucho. Las que no se usan no se acumulan.` : "";
    const turns = v.every_hours > 0 ? Math.max(1, Math.floor((new Date(v.ends_at) - Math.max(Date.now(), new Date(v.starts_at))) / 36e5 / v.every_hours) + 1) * e.people : 0, exp = (turns * all) / 100;
    const s = $("[data-sum]", el), bad = total > 100.0001; s.classList.toggle("over", bad);
    s.innerHTML = bad ? `<h3>Te pasas de 100</h3><p>Entre cartas y premios suman ${pct(Math.round(total * 100) / 100)}. Baja alguno para poder guardar.</p>`
      : `<h3>${all ? `Toca carta en 1 de cada ${fmt(Math.max(1, Math.round(100 / all)))} tiradas` : "Todavía no puede tocar ninguna carta"}</h3>${all && turns > 0 ? `<p>Si los ${e.people} tirasen siempre que pueden, saldrían ${exp < 0.95 ? "menos de 1 carta" : `unas ${fmt(Math.round(exp))} ${Math.round(exp) === 1 ? "carta" : "cartas"}`} en todo el evento.</p>` : ""}<p>${T.none}${T.none === "Nada" ? "" : " (no toca nada)"}: ${pct(rest({ cards: now, prizes: v.prizes }))}</p>`;
    $(".btn.big", f).disabled = bad; const on = $("[data-on]", f); if (on) on.disabled = bad;
  };
  const wire = () => $$(".prow .ib", box).forEach((b) => (b.onclick = () => { b.closest(".prow").remove(); look(); $("[data-more]", el).hidden = false; }));
  f.oninput = look; wire(); look(); loadPhotos(el);
  const save = async () => { const v = read(); await rpc("save_event", { p_id: e.id, p_data: v }); };
  // Antes de salir a otra pantalla se guarda lo escrito, para no perderlo
  const quiet = async () => { if (f.checkValidity()) await save().catch(() => {}); };
  $("[data-back]", el).onclick = () => { open = null; eventos(el, ctx); scrollTo(0, 0); };
  $("[data-more]", el).onclick = (x) => { box.insertAdjacentHTML("beforeend", row({ kind: "crowns", n: 5, pct: 1 })); wire(); look(); x.currentTarget.hidden = $$(".prow", box).length >= 10; };
  $("[data-add]", el).onchange = (x) => { const files = [...x.target.files]; if (files.length) run(null, async () => { await quiet(); ctx.photos(e.collection_id, files); }); };
  $$("[data-c]", el).forEach((b) => (b.onclick = () => run(null, async () => { await quiet(); ctx.edit(cs.find((c) => c.id === b.dataset.c)); })));
  $("[data-pub]", el)?.addEventListener("click", (x) => run(x.currentTarget, async () => { await quiet(); await table(sb.from("cards").update({ status: "published" }).eq("collection_id", e.collection_id).eq("status", "draft")); toast("Publicadas"); await ctx.again(); }));
  f.onsubmit = (x) => { x.preventDefault(); run($(".btn.big", f), async () => { await save(); toast("Ruleta guardada"); await ctx.again(); }); };
  $("[data-on]", f)?.addEventListener("click", (x) => { if (!f.reportValidity()) return; toggle(x.currentTarget, e, ctx, read()); });
}
