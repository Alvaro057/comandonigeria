// Las que busco: cinco huecos para decir qué cartas quieres y quién las tiene.
import { rpc } from "./api.js";
import { $, $$, esc, icon, cardHTML, colNames, loadPhotos, pour, toast, run, sheet, setWanted } from "./ui.js";

const place = (c) => `${c.no || c.number || ""} ${colNames.get(c.collection_id) || ""}`.trim(), names = (l) => new Intl.ListFormat("es").format(l.map((x) => esc(x.name)));
export async function want(me, id, on) { me.wants = await rpc("want_card", { p_card: id, p_on: on }); setWanted(me.wants); }

export async function busco(el, me) {
  const paint = async () => {
    const d = await rpc("wants"), free = 5 - d.mine.length; if (!el.isConnected) return;
    const holder = (c) => {
      const spare = c.who.filter((w) => w.n > 1), l = (spare.length ? spare : c.who).slice(0, 3);
      if (!l.length) return `<p>Todavía no la tiene nadie.</p>`;
      return `<p>${spare.length ? `${names(l)} ${l.length === 1 ? "la tiene repetida" : "la tienen repetida"}` : `La ${l.length === 1 ? "tiene" : "tienen"} ${names(l)}, sin repetir`}</p><div class="whos">${l.map((w) => (w.asked ? `<span class="askd">${icon("check")} Propuesto a ${esc(w.name)}</span>` : `<a class="btn ${spare.length ? "" : "line"}" href="#/intercambiar/nuevo/${w.id}/quiero-${c.id}">Pedir a ${esc(w.name)}</a>`)).slice(0, spare.length ? 3 : 1).join("")}</div>`;
    };
    el.innerHTML = `${d.others.length ? `<div class="sec"><h2>Buscan cartas tuyas</h2></div>${d.others.map((c) => `<article class="wantc"><div class="wmini">${cardHTML({ ...c, fresh: false })}</div><div><b>${esc(c.name)}</b><p>${esc(c.who.name)} la busca. ${c.copies > 1 ? `Tienes ${c.copies}` : "Solo tienes una"}</p>${c.who.asked ? `<span class="askd">${icon("check")} Ya hay una propuesta</span>` : `<a class="btn ${c.copies > 1 ? "" : "line"}" href="#/intercambiar/nuevo/${c.who.id}/doy-${c.id}">Ofrecer un cambio</a>`}</div></article>`).join("")}` : ""}
      <div class="sec"><h2>Las que busco</h2><span>${d.mine.length} de 5</span></div>
      ${d.mine.length ? d.mine.map((c) => `<article class="wantc"><div class="wmini">${cardHTML(c)}</div><div><b>${esc(c.name || `Carta ${place(c)}`)}</b><p>${esc(me.rarities.find((r) => r.tier === c.tier)?.name || "")}${c.name ? `, ${esc(place(c))}` : ""}</p>${holder(c)}</div><button class="ib" data-un="${c.id}" aria-label="Dejar de buscarla">${icon("close")}</button></article>`).join("") : `<p class="hint">Marca hasta 5 cartas que te falten. Tus amigos lo verán y te avisaremos cuando alguien tenga una repetida.</p>`}
      ${free ? `<button class="btn ${d.mine.length ? "line" : ""}" data-add>${icon("plus")} ${d.mine.length ? "Añadir otra" : "Elegir cartas"}</button>` : ""}`;
    loadPhotos(el);
    $$("[data-un]", el).forEach((b) => (b.onclick = () => run(b, async () => { await want(me, b.dataset.un, false); await paint(); })));
    $("[data-add]", el)?.addEventListener("click", (e) => run(e.currentTarget, async () => picker(me, paint)));
  };
  await paint();
}

async function picker(me, done) {
  const all = await rpc("want_pick"), mine = new Set(me.wants.mine), s = sheet(`<h2>¿Cuáles buscas?</h2><p class="hint">Estas te faltan y algún amigo las tiene repetidas. Para buscar otra, tócala en tu álbum.</p>${all.length > 12 ? `<div class="filters"><label><span class="vh">Colección</span><select data-pc><option value="">Todas las colecciones</option>${[...new Set(all.map((c) => c.collection_id))].map((id) => `<option value="${id}">${esc(colNames.get(id) || "")}</option>`).join("")}</select></label><label><span class="vh">Rareza</span><select data-pt><option value="">Todas las rarezas</option>${me.rarities.filter((r) => all.some((c) => c.tier === r.tier)).map((r) => `<option value="${r.tier}">${esc(r.name)}</option>`).join("")}</select></label></div>` : ""}<div class="grid four"></div><div class="row stick"><a class="btn line" href="#/coleccion">Ver álbum</a><button class="btn" data-ok>Listo</button></div>`, { onclose: done });
  const paint = () => {
    const col = $("[data-pc]", s)?.value, t = $("[data-pt]", s)?.value, l = all.filter((c) => (!col || c.collection_id === col) && (!t || String(c.tier) === t));
    if (!l.length) return void ($(".grid", s).innerHTML = `<p class="hint wide">${all.length ? "Sin resultados." : "Ahora mismo nadie tiene repetida una que te falte."}</p>`);
    pour($(".grid", s), l, (c) => `<button class="cell" data-id="${c.id}" aria-pressed="${mine.has(c.id)}">${cardHTML(c)}<span>${esc(c.name)}</span><small>${esc(me.rarities.find((r) => r.tier === c.tier)?.name || "")}</small></button>`, (id, b) => {
      const on = !mine.has(id); if (on && mine.size >= 5) return toast("Máximo 5 cartas. Quita una primero.", true);
      on ? mine.add(id) : mine.delete(id); b.setAttribute("aria-pressed", on);
      want(me, id, on).catch((e) => { on ? mine.delete(id) : mine.add(id); b.setAttribute("aria-pressed", !on); toast(e.message, true); });
    });
  };
  $$("select", s).forEach((x) => (x.onchange = paint)); $("[data-ok]", s).onclick = () => s.close(); paint();
}
