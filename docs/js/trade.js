// Intercambios: proponer, aceptar y ver respuestas.
import { rpc } from "./api.js";
import { $, $$, esc, icon, crown, cardHTML, loadPhotos, toast, run, ask } from "./ui.js";
import { reveal } from "./pack.js";

const mini = (c) => `<figure>${cardHTML(c)}<figcaption>${esc(c.name)}</figcaption></figure>`;
const list = (a) => new Intl.ListFormat("es").format(a.map((c) => c.name));

export default async function trades(app, me, { refresh, route, head, arg, drawNav }) {
  if (arg === "nuevo") return compose(app, me, { head });
  app.innerHTML = `${head("Intercambiar")}<div class="load"></div>`;
  const all = await rpc("my_trades");
  if (me.trades_news) { await refresh(); drawNav(""); }
  const inn = all.filter((t) => t.pending && !t.mine), out = all.filter((t) => t.pending && t.mine), old = all.filter((t) => !t.pending).slice(0, 12);
  const deal = (t) => `<div class="deal"><div><h3>${t.pending ? "Recibes" : t.status === "accepted" ? "Recibiste" : "Recibías"}</h3><div class="minis">${t.you_get.map(mini).join("") || "<p>Ya no disponible</p>"}</div></div><div><h3>${t.pending ? "Das" : t.status === "accepted" ? "Diste" : "Dabas"}</h3><div class="minis">${t.you_give.map(mini).join("") || "<p>Ya no disponible</p>"}</div></div></div>`;
  const said = { accepted: ["Aceptado", "ok"], declined: ["Rechazado", ""], expired: ["Caducado: alguien ya no tenía una carta", ""] };
  app.innerHTML = `${head("Intercambiar")}
    <a class="btn big" href="#/intercambiar/nuevo">${icon("swap")} Proponer intercambio</a>
    ${inn.length ? `<h2>Te proponen</h2>${inn.map((t) => `<article class="trade" data-id="${t.id}"><b>${esc(t.who)}</b>${deal(t)}<div class="row"><button class="btn line" data-no>Rechazar</button><button class="btn" data-yes>Aceptar</button></div></article>`).join("")}` : ""}
    ${out.length ? `<h2>Esperando respuesta</h2>${out.map((t) => `<article class="trade" data-id="${t.id}"><b>${esc(t.who)}</b>${deal(t)}<button class="link" data-x>Cancelar propuesta</button></article>`).join("")}` : ""}
    ${old.length ? `<h2>Anteriores</h2>${old.map((t) => `<article class="trade ${t.fresh ? "fresh" : ""}"><b>${esc(t.who)}</b><p class="${said[t.status][1]}">${said[t.status][0]}</p>${deal(t)}</article>`).join("")}` : ""}
    ${all.length ? "" : `<div class="empty">${crown()}<h2>Todavía no hay intercambios</h2><p>Elige a alguien del grupo, mira qué tiene y ofrécele algo a cambio.</p></div>`}`;

  $$(".trade[data-id]").forEach((el) => {
    const t = all.find((x) => x.id === el.dataset.id);
    $("[data-x]", el)?.addEventListener("click", (e) => run(e.target, async () => { await rpc("cancel_trade", { p_trade: t.id }); toast("Propuesta cancelada"); route(); }));
    $("[data-no]", el)?.addEventListener("click", (e) => run(e.target, async () => { await rpc("answer_trade", { p_trade: t.id, p_accept: false }); await refresh(); route(); }));
    $("[data-yes]", el)?.addEventListener("click", async (e) => {
      const lose = t.you_give.filter((c) => c.copies === 1);
      if (lose.length && !(await ask("¿Aceptar el intercambio?", `Es tu única copia de ${list(lose)}. ${lose.length === 1 ? "Desaparecerá" : "Desaparecerán"} de tu álbum.`, "Aceptar"))) return;
      run(e.target, async () => {
        const r = await rpc("answer_trade", { p_trade: t.id, p_accept: true });
        await refresh();
        if (r.status === "expired") { toast("Alguno de los dos ya no tiene una de las cartas", true); return route(); }
        reveal({ cards: r.cards, mission: 0, completed: r.completed }, me.rarities, route, { title: `De ${t.who}`, single: r.cards.length === 1 });
      });
    });
  });
}

async function compose(app, me, { head }) {
  const top = head("Nuevo intercambio", "#/intercambiar");
  app.innerHTML = `${top}<div class="load"></div>`;
  const [people, album] = await Promise.all([rpc("trade_people"), rpc("album")]);
  const mine = album.filter((c) => c.owned);
  if (!people.length || !mine.length) {
    app.innerHTML = `${top}<div class="empty">${crown()}<h2>${people.length ? "Aún no tienes cartas" : "Aún no hay nadie más"}</h2><p>${people.length ? "Abre tu primer sobre para tener algo que ofrecer." : "Cuando entre más gente del grupo podréis cambiar cartas."}</p></div>`;
    return;
  }
  app.innerHTML = `${top}<p class="lead">¿Con quién?</p>${people.map((p) => `<button class="line person" data-p="${p.id}"><span class="ava sm">${esc(p.display_name[0].toUpperCase())}</span><div><b>${esc(p.display_name)}</b><span>${p.missing_me ? `Tiene ${p.missing_me} que te ${p.missing_me === 1 ? "falta" : "faltan"}` : p.cards ? "No tiene ninguna que te falte" : "Aún no tiene cartas"}</span></div>${icon("next")}</button>`).join("")}`;
  const pre = people.find((p) => p.id === location.hash.split("/")[3]);
  if (pre && pre.cards) return pick(pre, await rpc("trade_cards", { p_user: pre.id }));
  $$("[data-p]").forEach((b) => (b.onclick = () => run(b, async () => pick(people.find((p) => p.id === b.dataset.p), await rpc("trade_cards", { p_user: b.dataset.p })))));

  function pick(who, theirs) {
    const want = new Set(), give = new Set();
    let onlyMissing = theirs.some((c) => !c.owned), onlySpare = mine.some((c) => c.copies > 1);
    app.innerHTML = `${top}<section id="w"></section><section id="g"></section><div class="dealbar"><p></p><button class="btn big">Proponer a ${esc(who.display_name)}</button></div>`;
    const grid = (el, title, cards, set, other, on, label, flip) => {
      el.innerHTML = `<div class="sec"><h2>${title}</h2><label class="tick">${label}<input type="checkbox" role="switch" ${on ? "checked" : ""}></label></div>${cards.length ? `<div class="grid four">${cards.map((c) => `<button class="cell" data-id="${c.id}" aria-pressed="${set.has(c.id)}">${cardHTML(c)}${c.n > 1 ? `<em class="x2">×${c.n}</em>` : ""}<span>${esc(c.name)}</span></button>`).join("")}</div>` : `<p class="hint">No hay ninguna. Quita el filtro para verlas todas.</p>`}`;
      $("input", el).onchange = (e) => { flip(e.target.checked); draw(); };
      $$("[data-id]", el).forEach((b) => (b.onclick = () => {
        const id = b.dataset.id;
        if (set.has(id)) set.delete(id);
        else if (other.has(id)) return toast("Esa carta ya está en el otro lado del cambio", true);
        else if (set.size >= 3) return toast("Máximo 3 cartas por lado", true);
        else set.add(id);
        b.setAttribute("aria-pressed", set.has(id)); bar();
      }));
      loadPhotos(el);
    };
    const draw = () => {
      grid($("#w"), "Quieres", theirs.filter((c) => !onlyMissing || !c.owned || want.has(c.id)).map((c) => ({ ...c, n: c.theirs })), want, give, onlyMissing, "Solo las que me faltan", (v) => (onlyMissing = v));
      grid($("#g"), "Das", mine.filter((c) => !onlySpare || c.copies > 1 || give.has(c.id)).map((c) => ({ ...c, n: c.copies })), give, want, onlySpare, "Solo repetidas", (v) => (onlySpare = v));
      bar();
    };
    const bar = () => {
      const lose = mine.filter((c) => give.has(c.id) && c.copies === 1), btn = $(".dealbar .btn");
      btn.disabled = !want.size || !give.size;
      $(".dealbar p").textContent = !want.size ? "Elige de 1 a 3 cartas que quieras" : !give.size ? "Elige de 1 a 3 cartas para dar" : lose.length ? `Te quedarás sin ${list(lose)}` : `Das ${give.size} y recibes ${want.size}`;
    };
    $(".dealbar .btn").onclick = (e) => run(e.target, async () => {
      await rpc("propose_trade", { p_to: who.id, p_give: [...give], p_want: [...want] });
      toast(`Propuesta enviada a ${who.display_name}`); location.hash = "#/intercambiar";
    });
    draw(); scrollTo(0, 0);
  }
}
