// Combates de cartas: mazo de 5, duelo en directo contra otra persona (o un bot) y ranking de la semana. Las cuentas las hace el servidor.
import { rpc } from "./api.js";
import { $, $$, esc, fmt, icon, ava, cardHTML, backHTML, matHTML, glowHTML, my, loadPhotos, toast, run, sheet, ask, sound, calm, wait } from "./ui.js";
import { stage } from "./golpes.js";

// Tres palos en círculo: cada uno gana al siguiente
export const TYPE = [["Fiesta", "#ff5fa8", "M12 3l2.600 5.800 6.400.700-4.700 4.300 1.300 6.200L12 16.800 6.400 20l1.300-6.200L3 9.500l6.400-.7z"], ["Postureo", "#4dc3ff", "M4 9l4-5h8l4 5-8 11zM4 9h16M9 9l3 11 3-11"], ["Caos", "#ff9a3c", "M13 2L4 14h6l-1 8 9-12h-6z"]];
const mark = (t) => `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${TYPE[t][2]}"/></svg>`, tag = (t) => `<span class="palo" style="--p:${TYPE[t][1]}">${mark(t)}<b>${TYPE[t][0]}</b></span>`, seal = (t) => `<i class="seal" style="--p:${TYPE[t][1]}" role="img" aria-label="${TYPE[t][0]}">${mark(t)}</i>`;
const typeOf = (c) => ((c.number % 3) + 3) % 3, isHigh = (c) => c.market || [4, 5, 6, 7, 9].includes(c.tier), beats = (a, b) => (b - a + 3) % 3 === 1;
const art = (c, full) => (c.hidden ? "" : cardHTML({ ...c, owned: true, fresh: false }, { full }));
const left = (d) => { const h = Math.max(1, Math.round((new Date(d) - Date.now()) / 36e5)); return h > 48 ? `${Math.floor(h / 24)} días` : `${h} h`; };
const when = (d) => { const h = (Date.now() - new Date(d)) / 36e5; return h < 1 ? "Hace un momento" : h < 24 ? `Hace ${Math.floor(h)} h` : new Date(d).toLocaleDateString("es-ES", { day: "numeric", month: "long" }); };
const BOTS = [["Bot novato", "Fácil"], ["Bot veterano", "Normal"], ["Bot jefazo", "Difícil"]], SIZE = 5;

export async function fights(app, me, ctx) {
  const { route, head, arg } = ctx; app.innerHTML = `${head("Combates", "#/juegos")}<div class="load"></div>`;
  const [h, album] = await Promise.all([rpc("duel_home"), rpc("album")]), own = album.filter((c) => c.owned && c.tier !== 8), by = new Map(own.map((c) => [c.id, c])), deck = h.deck.map((id) => by.get(id)).filter(Boolean);
  const stat = (c) => me.rarities.find((r) => r.tier === (c.market ? Math.max(4, c.tier) : c.tier));
  if (arg === "mazo") return deckScreen(app, { own, deck, head, stat });
  const bot = (n, b) => run(b, async () => arena(await rpc("duel_bot", { p_level: n }), me, ctx));
  app.innerHTML = `${head("Combates", "#/juegos")}
    <article class="fdeck">${matHTML(my.look.mat)}<div class="sec"><h2>Tu mazo</h2><a class="link" href="#/combates/mazo">Cambiar</a></div>${h.ready ? `<div class="fan5">${deck.map((c) => `<div>${cardHTML(c)}${seal(typeOf(c))}</div>`).join("")}</div><p>${h.own ? "" : "Mazo automático. "}<a class="link" href="#/vestuario">Personalizar</a></p>` : `<p>Cartas insuficientes. Necesitas 5 distintas, al menos 3 de rareza común, poco común o rara.</p><a class="btn" href="#/sobre">Abrir sobres</a>`}</article>
    <button class="btn line" data-how>${icon("book")} Tutorial</button>
    ${h.live ? `<button class="btn big" data-live>${icon("swords")} Reanudar combate</button>` : ""}
    ${h.ready ? `<section><h2>Duelo</h2><p class="hint">Desafía a otro jugador en tiempo real. Victoria: 3 puntos. Derrota: 1. Puntúan ${h.limit} combates al día.</p><div class="people rivals">${h.people.map((p) => `<button data-r="${p.id}" class="${p.on ? "on" : ""}" ${p.busy ? "disabled" : ""}>${ava(p.who)}<span>${esc(p.who)}<small>${p.busy ? "En combate" : p.on ? "En línea" : "Desconectado"}</small></span>${icon("swords")}</button>`).join("") || `<p class="hint">Sin rivales disponibles.</p>`}</div></section>
    <section><h2>Entrenamiento</h2><div class="bots">${BOTS.map(([n, t], i) => `<button data-b="${i + 1}"><b>${n}</b><span>${t}</span></button>`).join("")}</div><p class="hint">Otorga bits. No puntúa en la clasificación.</p></section>` : ""}
    <section class="rank"><div class="sec"><h2>Clasificación semanal</h2><span>Termina en ${left(h.end)}</span></div>${h.rank.length ? h.rank.slice(0, 12).map((r, i) => `<div class="line ${r.me ? "meline" : ""}"><b class="pos">${i + 1}</b>${ava(r.who)}<div><b>${esc(r.me ? "Tú" : r.who)}</b><span>${r.wins} ${r.wins === 1 ? "ganado" : "ganados"}, ${r.losses} ${r.losses === 1 ? "perdido" : "perdidos"}</span></div><b>${fmt(r.points)}</b></div>`).join("") : `<p class="hint">Sin puntuaciones esta semana.</p>`}<p class="hint prize">${icon("crown2")} Recompensas del lunes. 1.º: 2 sobres de colección. 2.º: 1. 3.º: 1 sobre del Comando.</p></section>
    ${h.last.length ? `<section><h2>Historial</h2><p class="hint">El marcador son las cartas derrotadas por cada uno.</p>${h.last.map((x) => `<div class="line"><div><b>${x.won === "x" ? `Empate contra ${esc(x.who)}` : x.won === "yes" ? `Victoria contra ${esc(x.who)}` : `Derrota contra ${esc(x.who)}`}</b>${x.at ? `<span>${when(x.at)}</span>` : ""}</div>${x.mine != null ? `<b class="dscore ${{ yes: "won", no: "lost" }[x.won] || ""}">${x.won !== "x" && (x.won === "yes" ? x.mine : x.theirs) < SIZE ? "Abandono" : `${x.mine} - ${x.theirs}`}</b>` : ""}</div>`).join("")}</section>` : ""}`;
  loadPhotos(app);
  $$("[data-r]").forEach((b) => (b.onclick = async () => { const p = h.people.find((x) => x.id === b.dataset.r); if (!p.on && !(await ask(`¿Desafiar a ${p.who}?`, "Jugador desconectado. Recibirá una notificación y tendrá 3 minutos para aceptar.", "Desafiar"))) return; run(b, async () => waiting(await rpc("duel_ask", { p_rival: p.id }), p, me, ctx)); }));
  $$("[data-b]").forEach((b) => (b.onclick = () => bot(+b.dataset.b, b)));
  $("[data-live]")?.addEventListener("click", (e) => run(e.currentTarget, () => join(h.live, me, ctx)));
  $("[data-how]").onclick = () => tutorial(h.ready && ((b) => bot(1, b)));
  let seen; try { seen = localStorage.getItem("combates5"); localStorage.setItem("combates5", "1"); } catch {} if (!seen && h.ready) tutorial((b) => bot(1, b));
}
export async function join(id, me, ctx) { const f = await rpc("duel_state", { p_id: id, p_ver: -1 }); if (f.status !== "live") { toast("El combate ha terminado", true); return ctx.route(); } arena(f, me, ctx); }
export const accept = async (id, me, ctx) => arena(await rpc("duel_answer", { p_id: id, p_ok: true }), me, ctx);

// Esperando a que el otro acepte
function waiting(id, p, me, ctx) {
  let on = true, t = 180; const s = sheet(`<div class="wait2">${ava(p.who, "lg")}<h2>Esperando a ${esc(p.who)}</h2><p><b data-t>3:00</b> para aceptar</p><div class="load"></div></div><button class="btn line big" data-c>Cancelar desafío</button>`, { onclose: () => { if (on) { on = false; rpc("duel_cancel", { p_id: id }).catch(() => {}); } } });
  $("[data-c]", s).onclick = () => s.close();
  const clock = setInterval(() => { if (!s.isConnected) return clearInterval(clock); t = Math.max(0, t - 1); $("[data-t]", s).textContent = `${Math.floor(t / 60)}:${String(t % 60).padStart(2, "0")}`; }, 1000);
  (async function look() {
    if (!on || !s.isConnected) return; let f; try { f = await rpc("duel_state", { p_id: id, p_ver: -1 }); } catch { await wait(2500); return look(); }
    if (!on) return; if (f.status === "asked") { await wait(1300); return look(); }
    on = false; s.close(); if (f.status === "live") return arena(f, me, ctx); sound.sweep(300, 120, 0.3, 0.2); toast(f.status === "declined" ? `${p.who} ha rechazado el duelo` : `${p.who} no ha respondido`, true);
  })();
}

// ── Tutorial paso a paso ──
function tutorial(play) {
  const mini = (t, x = "") => `<div class="tcard ${x}" style="--p:${TYPE[t][1]}">${mark(t)}<b>${TYPE[t][0]}</b></div>`;
  const P = [
    ["El objetivo", `<div class="tshow"><div class="thand">${"<i></i>".repeat(5)}</div>${icon("swords", "huge")}<div class="thand me">${"<i></i>".repeat(5)}</div></div>`, "Cada uno lleva 5 cartas y pone una en la mesa. Gana quien deja al otro sin cartas en pie."],
    ["Tu mazo", `<div class="tshow"><div class="tdeck"><i class="hi">Alta</i><i class="hi">Alta</i><i>Normal</i><i>Normal</i><i>Normal</i></div></div>`, "Son 5 cartas distintas. Como mucho 2 altas (épica, legendaria, mítica, secreta, Mercado Negro o una Magistral). Las otras, comunes, poco comunes o raras."],
    ["Ataque y vida", `<div class="tshow"><div class="tlife"><p>${icon("swords")} Ataque <b>24</b></p><p>♥ Vida <b>60</b></p><div class="bar hp"><i></i></div></div></div>`, "Cuanto más rara es la carta, más ataque y más vida tiene. La vida no se recupera: cuando llega a cero, la carta se rompe y sale otra."],
    ["Los tres palos", `<div class="tshow"><div class="tri">${[0, 1, 2].map((t) => `<button data-t="${t}" style="--p:${TYPE[t][1]}">${mark(t)}<b>${TYPE[t][0]}</b></button>`).join("")}</div><p data-x>Toca un palo para ver su ventaja</p></div>`, "Cada carta lleva su icono. Si tu palo gana al del rival, tu golpe hace la mitad más de daño. Es lo que más combates decide."],
    ["Qué puedes hacer", `<div class="tacts"><p><b>Atacar</b>Pegas con la carta que tienes en la mesa.</p><p><b>Cambiar</b>Toca otra de tus cartas. Entra ella, pero ese turno no pega y se lleva el golpe.</p><p><b>Gritar</b>Pega el doble. Solo una vez en todo el combate.</p></div>`, "En cada turno eliges una de las tres."],
    ["Los dos a la vez", `<div class="tshow"><div class="tduo">${mini(0)}<span>¡Ya!</span>${mini(2)}</div></div>`, "Tú y tu rival elegís en secreto y las dos jugadas pasan al mismo tiempo. Tienes 25 segundos: si no eliges, atacas sin más. A la tercera vez que se te pase, pierdes."],
    ["Contra otra persona", `<div class="tshow"><div class="tbacks">${[0, 1, 2, 3, 4].map(() => `<div>${backHTML()}</div>`).join("")}</div></div>`, "Le mandas una solicitud y, si acepta, jugáis en directo. No verás su baraja, solo el dorso de sus cartas hasta que las saque. Tu tapete y tu dorso se compran en la tienda."],
    ["Tres trucos", `<ul class="vnews"><li>Lleva cartas de los tres palos.</li><li>Si te toca el palo que pierde, cambia pronto.</li><li>Guarda el grito para rematar cuando tengas ventaja.</li></ul>`, "Lo mejor es probar una partida con el Bot novato: no se pierde nada."],
  ];
  let i = 0; const s = sheet(`<div class="tuto"></div>`, { cls: "tutos" }), box = $(".tuto", s);
  const paint = () => {
    const [t, g, x] = P[i], last = i === P.length - 1; box.innerHTML = `<h2>${t}</h2>${g}<p>${x}</p><div class="tdots" aria-label="Paso ${i + 1} de ${P.length}">${P.map((_, k) => `<i class="${k === i ? "on" : ""}"></i>`).join("")}</div><div class="row">${i ? `<button class="btn line" data-back>Atrás</button>` : ""}<button class="btn" data-next>${last ? (play ? "Jugar tutorial contra bot" : "Entendido") : "Siguiente"}</button></div>`; loadPhotos(box);
    if (!calm()) box.animate([{ opacity: 0, transform: "translateX(24px)" }, { opacity: 1, transform: "none" }], { duration: 200, easing: "ease-out" });
    $("[data-back]", box)?.addEventListener("click", () => { i--; paint(); }); $("[data-next]", box).onclick = (e) => { if (!last) { i++; sound.slide(0.2); return paint(); } const b = e.currentTarget; s.close(); play && play(b); };
    $$("[data-t]", box).forEach((b) => (b.onclick = () => { const k = +b.dataset.t; $$("[data-t]", box).forEach((y) => { const z = +y.dataset.t; y.className = z === k ? "me" : beats(k, z) ? "win" : "lose"; }); $("[data-x]", box).innerHTML = `<b>${TYPE[k][0]}</b> gana a ${TYPE[(k + 1) % 3][0]} y pierde con ${TYPE[(k + 2) % 3][0]}`; sound.bell(520 + k * 130, 0, 0.5, 0.12); }));
  }; paint();
}

// ── Mazo ──
function deckScreen(app, { own, deck, head, stat }) {
  const pick = new Set(deck.map((c) => c.id)), f = { type: "", kind: "" }, at = (id) => own.find((c) => c.id === id), highs = () => [...pick].filter((id) => isHigh(at(id))).length;
  app.innerHTML = `${head("Tu mazo", "#/combates")}<p class="lead">5 cartas distintas. Como mucho 2 altas (épica, legendaria, mítica, secreta, Mercado Negro o una Magistral); el resto, comunes, poco comunes o raras.</p><div class="slots"></div><button class="btn line" data-auto>Mazo automático</button><div class="filters"><label><span class="vh">Palo</span><select data-f="type"><option value="">Todos los palos</option>${TYPE.map((t, i) => `<option value="${i}">${t[0]}</option>`).join("")}</select></label><label><span class="vh">Tipo</span><select data-f="kind"><option value="">Todas</option><option value="hi">Altas</option><option value="lo">Normales</option></select></label></div><div class="grid dk"></div><div class="dealbar"><p></p><button class="btn big">Guardar mazo</button></div>`;
  const bar = () => { const n = pick.size, L = [...pick].map(at); $(".slots").innerHTML = Array.from({ length: SIZE }, (_, i) => (L[i] ? `<div>${cardHTML(L[i])}${seal(typeOf(L[i]))}</div>` : `<div class="hole"></div>`)).join(""); loadPhotos($(".slots")); $(".dealbar p").textContent = n < SIZE ? `${n} de ${SIZE}. ${SIZE - n === 1 ? "Falta 1" : `Faltan ${SIZE - n}`}` : `Mazo completo, con ${highs()} ${highs() === 1 ? "alta" : "altas"}`; $(".dealbar .btn").disabled = n !== SIZE; };
  const paint = () => {
    const list = own.filter((c) => (f.type === "" || typeOf(c) === +f.type) && (!f.kind || isHigh(c) === (f.kind === "hi"))).sort((a, b) => pick.has(b.id) - pick.has(a.id) || stat(b).atk - stat(a).atk || a.number - b.number).slice(0, 90);
    $(".dk").innerHTML = list.map((c) => `<button class="cell" data-id="${c.id}" aria-pressed="${pick.has(c.id)}">${cardHTML(c)}${seal(typeOf(c))}<span>${esc(c.name)}</span><small class="cst"><i>${icon("swords")}${stat(c).atk}</i><i>♥ ${stat(c).hp}</i></small></button>`).join(""); loadPhotos($(".dk"));
    $$(".dk [data-id]").forEach((b) => (b.onclick = () => {
      const id = b.dataset.id, c = at(id);
      if (pick.has(id)) pick.delete(id); else if (pick.size >= SIZE) return toast(`Ya tienes ${SIZE}. Quita alguna antes.`, true); else if (isHigh(c) && highs() >= 2) return toast("Máximo 2 cartas altas", true); else if (c.tier === 9 && [...pick].some((x) => at(x).tier === 9)) return toast("Solo puede haber una Magistral", true); else pick.add(id);
      b.setAttribute("aria-pressed", pick.has(id)); bar();
    }));
  };
  $$("[data-f]").forEach((x) => (x.onchange = () => { f[x.dataset.f] = x.value; paint(); }));
  // Las más fuertes, repartiendo los palos
  $("[data-auto]").onclick = () => { pick.clear(); const best = [...own].sort((a, b) => stat(b).atk - stat(a).atk), cnt = [0, 0, 0]; let m = false; for (const c of best) { if (highs() >= 2) break; if (!isHigh(c) || (c.tier === 9 && m)) continue; m ||= c.tier === 9; pick.add(c.id); cnt[typeOf(c)]++; }
    const low = best.filter((c) => !isHigh(c)); while (pick.size < SIZE && low.length) { const top = Math.max(...low.map((c) => stat(c).atk)), i = low.map((c, k) => [k, (top - stat(c).atk) * 2 + cnt[typeOf(c)] * 3]).sort((a, b) => a[1] - b[1])[0][0], [c] = low.splice(i, 1); pick.add(c.id); cnt[typeOf(c)]++; } paint(); bar(); };
  $(".dealbar .btn").onclick = (e) => run(e.target, async () => { await rpc("save_deck", { p_cards: [...pick] }); toast("Mazo guardado"); location.hash = "#/combates"; });
  paint(); bar();
}

// ── La mesa ──
function arena(f, me, { refresh, route }) {
  $("#overlay > .arena")?.remove(); const el = document.createElement("div"); el.className = "play arena"; el.setAttribute("role", "dialog"); el.setAttribute("aria-modal", "true"); el.setAttribute("aria-label", `Combate contra ${f.rival}`); const live = !f.level;
  el.innerHTML = `<div class="mats"><div class="mrow foe">${matHTML(live ? f.look.mat : { s: ["casino", "neon", "lava"][f.level - 1] })}</div><div class="mrow">${matHTML(my.look.mat)}</div></div><canvas class="afx" aria-hidden="true"></canvas>
    <header>${live ? ava(f.rival) : `<div class="ava sm">${icon("game")}</div>`}<b>${esc(f.rival)}</b><em data-st></em>${live ? `<span class="clock" data-tm></span>` : ""}<button class="x" data-x aria-label="Salir del combate">${icon("close")}</button></header>
    <div class="rhand" aria-label="Cartas del rival"></div><div class="side foe"><div class="who" data-wr></div><div class="fcard" data-cr></div></div><p class="say" aria-live="polite"></p><div class="side mine"><div class="fcard" data-cm></div><div class="who" data-wm></div></div>
    <div class="hand" role="group" aria-label="Tus cartas"></div><div class="row acts"><button class="btn line" data-shout>¡Gritar! x2</button><button class="btn" data-hit>${icon("swords")} Atacar</button></div>`;
  $("#overlay").append(el); const S = stage(el), back = live ? f.look.back : { s: "carbono" }, mc = $("[data-cm]", el), rc = $("[data-cr]", el); const known = new Set(f.ri.flatMap((c, i) => (c.hidden ? [] : [i]))); let busy = true, sent = false, over = false, seen = f.logs.at(-1)?.n || 0, end = f.left ? Date.now() + f.left * 1000 : 0;
  // hp y carta en mesa que se están enseñando (van por detrás del servidor mientras dura la animación)
  const show = { me: { on: f.on, hp: f.me.map((c) => c.hp) }, ri: { on: f.ron, hp: f.ri.map((c) => (c.hidden ? 1 : c.hp)) } };
  const life = (side) => { const c = (side === "me" ? f.me : f.ri)[show[side].on], n = show[side].hp[show[side].on]; return `<b>${n}</b><div class="bar hp ${n < c.max * 0.35 ? "low" : ""}"><i style="width:${(100 * n) / c.max}%"></i></div>`; };
  const put = (side, anim) => {
    const box = side === "me" ? mc : rc, info = $(side === "me" ? "[data-wm]" : "[data-wr]", el), i = show[side].on, c = i >= 0 && (side === "me" ? f.me : f.ri)[i]; box.className = `fcard ${c ? "" : "none"}`; box.innerHTML = c ? art(c, true) + glowHTML(side === "me" ? my.look.glow : f.look.glow) + seal(c.type) : side === "ri" ? backHTML(back) : `<div class="hole"></div>`; info.innerHTML = c ? `<p>${esc(c.name || "Carta")}</p>${tag(c.type)}<div class="life">${life(side)}</div>` : ""; if (c && show[side].hp[i] <= 0) box.classList.add("dead", "gone"); loadPhotos(box);
    if (anim && !calm()) { sound.slide(side === "me" ? -0.3 : 0.3); box.animate([{ transform: `translateX(${side === "me" ? -130 : 130}%) rotateY(180deg) rotate(${side === "me" ? -20 : 20}deg) scale(1.3)`, opacity: 0 }, { transform: "rotateY(0) scale(1.14)", opacity: 1, offset: 0.7 }, { transform: "none", opacity: 1 }], { duration: 460, easing: "cubic-bezier(.2,.9,.3,1)" }); if (c.tier >= 5) { const b = box.getBoundingClientRect(); setTimeout(() => { S.fx.ring(b.left + b.width / 2, b.top + b.height / 2, "#ffe08a", 9); S.fx.burst(b.left + b.width / 2, b.top + b.height / 2, ["#ffe08a", "#fff"], 46, 1); }, 330); } }
  };
  const hands = () => {
    const dead = (s, i) => show[s].hp[i] <= 0, foe = show.ri.on >= 0 && !dead("ri", show.ri.on) ? f.ri[show.ri.on] : null, pick = f.need, can = !busy && !sent && !over && !(f.rneed && !f.need);
    // Se retoca lo que cambia, sin rehacer las fotos
    const rh = $(".rhand", el), mh = $(".hand", el); if (!rh.children.length) { rh.innerHTML = f.ri.map(() => "<div></div>").join(""); mh.innerHTML = f.me.map((c, i) => `<button data-i="${i}">${art(c)}${seal(c.type)}<span><i></i></span></button>`).join(""); $$("button", mh).forEach((x) => (x.onclick = () => move(f.need ? "pick" : "swap", +x.dataset.i))); }
    f.ri.forEach((c, i) => { const d = rh.children[i], up = !c.hidden && (known.has(i) || i === show.ri.on || !busy); if (up) known.add(i); if (d.dataset.up !== String(up)) { d.dataset.up = up; d.innerHTML = up ? art(c) + seal(c.type) : backHTML(back); } d.className = `${i === show.ri.on ? "on" : ""} ${dead("ri", i) ? "ko" : ""}`; });
    f.me.forEach((c, i) => { const b = mh.children[i]; b.className = `${i === show.me.on ? "on" : ""} ${dead("me", i) ? "ko" : ""} ${foe && beats(c.type, foe.type) ? "adv" : ""}`; b.disabled = dead("me", i) || (i === show.me.on && !pick) || !can; b.setAttribute("aria-label", `${c.name}, ${TYPE[c.type][0]}, ${show.me.hp[i]} de vida`); $("span i", b).style.width = `${(100 * show.me.hp[i]) / c.max}%`; }); loadPhotos(el);
    $("[data-hit]", el).disabled = !can || pick; $("[data-shout]", el).disabled = !can || pick || !f.shout; el.classList.toggle("pick", pick && can);
    const s = $(".say", el), [t, c] = over ? ["", ""] : busy ? ["", ""] : sent ? [live ? `Esperando a ${f.rival}` : "…", ""] : pick ? [f.turn || show.me.on >= 0 ? "Elige tu siguiente carta" : "Elige tu primera carta", "gold"] : f.rneed ? [`${f.rival} está eligiendo carta`, ""] : beats(f.me[f.on].type, foe.type) ? ["Ventaja de palo: +50 % de daño", "good"] : beats(foe.type, f.me[f.on].type) ? ["Desventaja de palo", "bad"] : ["Sin ventaja", ""]; s.textContent = t; s.className = `say ${c}`;
    status();
  };
  const status = () => { $("[data-st]", el).textContent = !live || over ? "" : f.racted && !busy ? "Listo" : sent || busy ? "" : "Pensando"; };
  async function play() {   // enseña lo que ha pasado desde lo último visto
    busy = true; hands(); const todo = f.logs.filter((l) => l.n > seen);
    for (const l of todo) {
      seen = l.n; if (!el.isConnected) return;
      for (const s of ["me", "ri"]) if (l[s].k === "pick" || l[s].k === "swap") { show[s].on = l[s].on; show[s].hp[l[s].on] = l[s].hp; put(s, true); }
      if (["me", "ri"].some((s) => l[s].k === "pick" || l[s].k === "swap")) { hands(); await wait(calm() ? 60 : 560); }
      if (l.kind !== "round") continue;
      const goes = [["me", "ri", mc, rc, true], ["ri", "me", rc, mc, false]].filter(([s]) => l[s].dmg > 0); for (const [s, o, A, B, up] of goes) { await S.hit(A, B, { type: (s === "me" ? f.me : f.ri)[l[s].on].type, dmg: l[s].dmg, good: l[s].good, shout: l[s].k === "shout", up }); if (!el.isConnected) return; show[o].hp[l[o].on] = l[o].hp; const w = $(o === "me" ? "[data-wm] .life" : "[data-wr] .life", el); if (w) w.innerHTML = life(o); await wait(140); }
      const ko = [["me", mc], ["ri", rc]].filter(([s]) => l[s].hp <= 0); ko.forEach(([, B]) => S.shatter(B)); if (ko.length) { S.word(ko.length > 1 ? "¡Doble KO!" : ko[0][0] === "ri" ? "¡KO!" : "¡Carta destruida!", ko[0][0] === "ri" ? "#7dffb0" : "#ff6a5a", 850); hands(); await wait(calm() ? 80 : 880); }
    }
    f.me.forEach((c, i) => (show.me.hp[i] = c.hp)); f.ri.forEach((c, i) => !c.hidden && (show.ri.hp[i] = c.hp)); for (const [s, on] of [["me", f.on], ["ri", f.ron]]) if (show[s].on !== on) { show[s].on = on; put(s, true); }
    busy = false; sent = f.acted; if (f.status !== "live") { over = true; hands(); return finish(); } hands();
  }
  const take = async (r) => { if (!el.isConnected || over) return; if (r.status === "cancelled") { over = true; toast("Combate cerrado por inactividad", true); return close(); } if (r.left != null) end = Date.now() + r.left * 1000; if (r.same) { f.racted = r.racted; return status(); } if (r.ver < f.ver) return; const news = r.ver !== f.ver; f = r; sent = f.acted; if (news && !busy) await play(); else if (!busy) hands(); };
  async function move(k, i = null) {
    if (busy || sent || over) return; sent = true; sound.snap(); hands(); if (k === "pick" || k === "swap") $(`.hand [data-i="${i}"]`, el)?.classList.add("chosen");
    try { await take(await rpc("duel_act", { p_id: f.id, p_ver: f.ver, p_kind: k, p_card: i })); } catch (e) { sent = false; if (e.code !== "BAD_MOVE") toast(e.message, true); if (el.isConnected) hands(); }
  }
  // Contra una persona, se mira cada poco si ha jugado
  async function poll() { while (el.isConnected && !over) { await wait(document.hidden ? 3000 : 850); if (busy || !el.isConnected || over) continue; try { const v = f.ver, r = await rpc("duel_state", { p_id: f.id, p_ver: v }); if (!busy && f.ver === v) await take(r); } catch (e) { if (e.code === "NO_DUEL") return close(); } } }
  const clock = setInterval(() => { if (!el.isConnected) return clearInterval(clock); const t = $("[data-tm]", el); if (!t) return; const n = over || !end ? null : Math.max(0, Math.ceil((end - Date.now()) / 1000)); t.textContent = n ?? ""; t.classList.toggle("low", n !== null && n <= 7); if (n !== null && n <= 5 && n > 0 && !sent && !busy) sound.tone(880, 0, 0.06, 0.12, "square"); }, 1000);
  function finish() {
    const won = f.won === "yes", tie = f.won === "x", box = document.createElement("div"); box.className = `end ${won ? "rec" : ""}`;
    box.innerHTML = `<div class="gm"><p class="gm-tag">Fin del combate</p><h1>${f.quit === true ? "Derrota por inactividad" : f.quit === false ? `${esc(f.rival)} ha abandonado` : won ? `Victoria contra ${esc(f.rival)}` : tie ? "Combate sin resolver" : `Derrota contra ${esc(f.rival)}`}</h1><div class="res"><div><span>Bits</span><b class="bitc">${f.bits ? `+${f.bits}` : "0"}</b><small>${f.bits ? "Partida completada" : f.turn < 3 ? "Partida demasiado corta" : "Límite diario alcanzado"}</small></div><div><span>Puntos</span><b>${f.points ? `+${f.points}` : "0"}</b><small>${f.level ? "Entrenamiento" : f.points ? "Clasificación semanal" : "Amistoso"}</small></div></div><button class="btn big" data-out>Continuar</button></div>`;
    el.append(box); if (won) { sound.reveal(5); const w = innerWidth / 2; if (!calm()) [0, 250, 520, 850].forEach((t, i) => setTimeout(() => { S.fx.burst(w + (i - 1.5) * 90, innerHeight * 0.3, ["#ffd467", "#fff", "#b45cff", "#ff5fa8"], 80, 1.3); S.fx.foil(w, innerHeight * 0.25, 24); }, t)); } else sound.sweep(220, 60, 0.9, 0.25, "sawtooth");
    $("[data-out]", box).onclick = close; $("[data-out]", box).focus({ preventScroll: true });
  }
  async function close() { over = true; el.remove(); await refresh().catch(() => {}); route(); }
  $("[data-x]", el).onclick = async () => { if (over) return close(); if (await ask("¿Abandonar el combate?", live ? `Contará como derrota contra ${f.rival}.` : "Perderás el progreso y no recibirás bits.", "Abandonar", true)) { await rpc("duel_quit", { p_id: f.id }).catch(() => {}); close(); } };
  $("[data-hit]", el).onclick = () => move("hit"); $("[data-shout]", el).onclick = () => move("shout");
  loadPhotos(el); put("me"); put("ri"); sound.boom(0.3); if (!calm()) S.word("¡Combate!", "#ffd24a", 900); busy = false; sent = f.acted; hands(); if (live) poll();
}

// ── Panel ──
export async function admin(el, me, again) {
  const rs = me.rarities.filter((r) => r.tier !== 8);
  el.innerHTML = `<form class="prices"><h2>Fuerza de las cartas</h2><p class="hint">Vale para todas las cartas de cada rareza. Las del Mercado Negro cuentan como Épica, o como la suya si es mejor. Con diferencias pequeñas, los combates siguen siendo justos.</p><table><thead><tr><th>Rareza</th><th>Ataque</th><th>Vida</th></tr></thead><tbody>${rs.map((r) => `<tr data-t="${r.tier}"><td class="rar t${r.tier}">${esc(r.name)}</td><td><input name="atk" type="number" min="1" max="999" value="${r.atk}" required aria-label="Ataque de ${esc(r.name)}"></td><td><input name="hp" type="number" min="1" max="9999" value="${r.hp}" required aria-label="Vida de ${esc(r.name)}"></td></tr>`).join("")}</tbody></table><button class="btn big">Guardar</button></form>`;
  const f = $("form", el); f.onsubmit = (e) => { e.preventDefault(); run($(".btn", f), async () => { await rpc("save_stats", { p_list: $$("[data-t]", f).map((x) => ({ tier: +x.dataset.t, atk: +$("[name=atk]", x).value, hp: +$("[name=hp]", x).value })) }); await again(); toast("Guardado. Vale para los próximos combates"); }); };
}
