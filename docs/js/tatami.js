// El Tatami: duelo de elementos con cinturones. Las cuentas y las cartas las lleva el servidor.
import { rpc } from "./api.js";
import { $, $$, esc, fmt, icon, ava, cardHTML, backHTML, matHTML, my, gift, giftIcon, loadPhotos, pour, toast, run, sheet, ask, sound, calm, wait } from "./ui.js";
import { sparks } from "./pack.js";
import { BELT, beltSVG } from "./cinturon.js";
import { EL, elIcon, blast, finisher, demo } from "./efectos.js";
import { sample, ready as dressUp } from "./looks.js";

export { EL, elIcon };
const VERB = ["quema la planta", "absorbe el agua", "apaga el fuego"], beats = (a, b) => (b - a + 3) % 3 === 1;
const TIER = { 1: "#dfe4ea", 2: "#3ddc7f", 3: "#4a9bff", 4: "#b56bff", 5: "#ffcf57", 6: "#ff3b3b", 7: "#ff7ae0", 9: "#eef3ff" };
const mini = (c, full) => `${cardHTML(c, { full })}<i class="tel" style="--p:${EL[c.el][1]}">${elIcon(c.el)}</i><b class="tnum" style="--p:${EL[c.el][1]}">${c.n}</b>`;
// ¿Hay trío? Tres rarezas distintas, del mismo elemento o uno de cada
const trio = (w) => { for (let i = 0; i < w.length; i++) for (let j = i + 1; j < w.length; j++) for (let k = j + 1; k < w.length; k++) { const [a, b, c] = [w[i], w[j], w[k]]; if (a.t !== b.t && b.t !== c.t && a.t !== c.t && [1, 3].includes(new Set([a.el, b.el, c.el]).size)) return true; } return false; };
const danger = (w) => [0, 1, 2].filter((e) => [1, 2, 3, 4, 5, 6, 7].some((t) => trio([...w, { el: e, t }])));

const NEED = [0, 100, 300, 700, 1300, 2100, 3200, 4600], BOTS = ["Aprendiz", "Novato", "Espabilado", "Listillo", "Veterano", "Duro", "Temible", "Experto"], MASTER = 9;
const prize = (l) => new Intl.ListFormat("es").format(l.map((g) => (g.k === "acc" ? g.name : gift(g.k, g.n)))), big = (s) => s.replace(/^./, (x) => x.toUpperCase());

export async function tatami(app, me, ctx) {
  const { head, arg } = ctx, top = head("El Tatami", arg ? "#/tatami" : "#/juegos"); app.innerHTML = `${top}<div class="load"></div>`;
  if (arg === "mazo") return deckScreen(app, me, top); if (arg === "tienda") return shopScreen(app, me, ctx, top);
  const h = await rpc("tat_home"), b = h.belt, next = NEED[b + 1], ready = b > h.got, sum = h.deck.reduce((n, c) => n + c.n, 0);
  app.innerHTML = `${top}<section class="belth" style="--bc:${BELT[b][1]}">${beltSVG(b, "xl")}<h2>Cinturón ${BELT[b][0]}</h2>${next ? `<div class="bar" role="progressbar" aria-label="Progreso al siguiente cinturón" aria-valuemin="${NEED[b]}" aria-valuemax="${next}" aria-valuenow="${h.pts}"><i style="width:${Math.max(3, (100 * (h.pts - NEED[b])) / (next - NEED[b]))}%"></i></div><p>Te faltan <b>${fmt(next - h.pts)}</b> puntos para el ${BELT[b + 1][0]}</p>` : b === 7 ? `<p>Solo te queda <b>el Maestro</b>. Gánale 2 combates y el cinturón negro es tuyo.</p>` : `<p>No hay nada por encima. Defiéndelo.</p>`}
      ${ready && h.test ? `<p class="hint">En pruebas: los premios de cinturón se recogen en el estreno.</p>` : ready ? `<button class="btn big" data-claim>${icon("gift")} Recoger: ${prize(h.rewards[h.got])}</button>` : ""}
      ${h.master && !h.live ? `<button class="btn big master" data-go="${MASTER}" ${h.master.l >= 2 ? "disabled" : ""}>${beltSVG(8)} Retar al Maestro</button><p class="hint">${h.master.l >= 2 ? "Te ha ganado dos veces. Vuelve mañana." : h.master.w || h.master.l ? `Vais ${h.master.w} a ${h.master.l}. Necesitas 2.` : "Un intento al día, al mejor de 3."}</p>` : ""}
      <button class="btn big fightb" data-go="${Math.min(8, b + 1)}">${icon("swords")} ${h.live ? "Seguir la partida" : "Combatir"}</button><p class="hint">${h.live ? "Tienes una a medias." : `Rival: bot ${BOTS[Math.min(7, b)]}. ${h.bot_left > 0 ? `Hoy los bots te dan ${h.bot_left} puntos más.` : "Hoy los bots ya no dan más puntos."}`}</p>${b > 0 && !h.live ? `<button class="link center" data-go="${b}">Quiero uno más fácil (5 puntos)</button>` : ""}</section>
    <div class="row"><button class="btn line" data-how>${icon("book")} Cómo se juega</button><a class="btn line" href="#/tatami/tienda">${icon("shop")} Tienda</a></div>
    <section><div class="sec"><h2>Retar a un amigo</h2><span>${h.fr_left > 0 ? `Hasta ${h.fr_left} puntos hoy` : "Sin más puntos hoy"}</span></div><p class="hint">Ganarle son 30 puntos. Puntúan 2 al día contra la misma persona.</p><div class="people rivals">${h.people.map((p) => `<button data-r="${p.id}" class="${p.on ? "on" : ""}" ${p.busy ? "disabled" : ""}>${ava(p.who)}<span>${esc(p.who)}<small>${p.busy ? "Combatiendo" : p.on ? "En línea" : "Desconectado"}${p.left ? "" : ", ya no puntúa"}</small></span>${beltSVG(p.belt)}</button>`).join("")}</div>${h.people.length ? "" : `<p class="hint">${h.test ? "Aún no hay nadie más probándolo." : "Sin rivales disponibles."}</p>`}</section>
    <section class="tdk"><div class="sec"><h2>Tu mazo</h2><a class="link" href="#/tatami/mazo">Cambiar</a></div><div class="tcols">${[0, 1, 2].map((e) => `<div style="--p:${EL[e][1]}"><h3>${elIcon(e)}${EL[e][0]}</h3><div>${h.deck.filter((c) => c.el === e).map((c) => `<div class="tcd ${c.loan ? "loan" : ""}">${mini(c)}</div>`).join("")}</div></div>`).join("")}</div><p class="hint">${h.own ? "" : "Mazo automático. "}Suma ${sum} de 60 puntos.${h.deck.some((c) => c.loan) ? " Las de borde discontinuo son prestadas." : ""}</p></section>
    <section><h2>El camino</h2><div class="broad">${BELT.slice(1).map(([n], i) => { const k = i + 1, on = b >= k; return `<div class="${on ? "on" : ""} ${b + 1 === k ? "nxt" : ""}">${beltSVG(k)}<div><b>${big(n)}</b><span>${k === 8 ? "Vence al Maestro" : `${fmt(NEED[k])} puntos`}</span></div><p>${h.got >= k ? `${icon("check")}Recogido` : k === 8 ? "Marco, título y 3 sobres de colección" : big(prize(h.rewards[i]))}</p></div>`; }).join("")}</div></section>
    ${h.test ? "" : `<section class="rank"><div class="sec"><h2>Clasificación semanal</h2><span>Termina en ${left(h.end)}</span></div>${h.rank.length ? h.rank.slice(0, 12).map((r, i) => `<div class="line ${r.me ? "meline" : ""}"><b class="pos">${i + 1}</b>${ava(r.who)}<div><b>${esc(r.me ? "Tú" : r.who)}</b><span>${r.wins} ${r.wins === 1 ? "ganado" : "ganados"}, ${r.losses} ${r.losses === 1 ? "perdido" : "perdidos"}</span></div><b>${fmt(r.points)}</b></div>`).join("") : `<p class="hint">Sin puntuaciones esta semana. Cuentan los combates contra amigos.</p>`}<p class="hint prize">${icon("crown2")} El lunes. 1.º: 2 sobres de colección. 2.º: 1. 3.º: 1 sobre del Comando.</p></section>`}
    ${h.testers ? `<section class="ttest"><h2>En pruebas</h2><p class="hint">Solo lo ves tú y quien marques aquí. Con alguien más puedes probar los duelos en directo.</p><div class="people">${h.testers.map((p) => `<button data-tester="${p.id}" aria-pressed="${p.on}">${ava(p.who)}<span>${esc(p.who)}</span>${p.on ? icon("check") : ""}</button>`).join("")}</div><button class="btn big" data-launch>Estrenar para todos</button></section>` : ""}
    <p class="hint mid">${h.wins} ${h.wins === 1 ? "victoria" : "victorias"} y ${h.losses} ${h.losses === 1 ? "derrota" : "derrotas"}${h.streak > 1 ? `. Racha de ${h.streak}` : ""}. ${h.test ? "En pruebas no se ganan coronas." : h.cr_left ? `Hoy ${h.cr_left === 1 ? "te queda 1 victoria" : `te quedan ${h.cr_left} victorias`} con 5 coronas.` : "Ya tienes las coronas de hoy."}</p>`;
  loadPhotos(app);
  $$("[data-r]").forEach((x) => (x.onclick = async () => { const p = h.people.find((q) => q.id === x.dataset.r); if (!p.on && !(await ask(`¿Retar a ${p.who}?`, "No está conectado. Le llegará un aviso y tendrá 3 minutos para aceptar.", "Retar"))) return; run(x, async () => waiting(await rpc("tat_ask", { p_rival: p.id }), p, me, ctx)); }));
  $$("[data-tester]").forEach((x) => (x.onclick = () => run(x, async () => { await rpc("tat_tester", { p_user: x.dataset.tester, p_on: x.getAttribute("aria-pressed") !== "true" }); ctx.route(true); })));
  $("[data-launch]")?.addEventListener("click", async (e) => { const x = e.currentTarget; if (await ask("¿Estrenar El Tatami para todos?", "Lo verá todo el grupo y sustituye a los combates de ahora. Los cinturones y puntos de las pruebas se borran: todos empezáis de blanco. También se publica la novedad «Llega El Tatami», sin notificación al móvil.", "Estrenar")) run(x, async () => { await rpc("tat_launch"); const said = await rpc("post_news", { p_title: "Llega El Tatami", p_body: "Fuego, planta y agua: elige bien tu carta y adivina la del otro. Todos empezamos con cinturón blanco. ¿Quién llega primero al negro?\n\nEntra en Inicio y dale a Combatir.", p_push: false }).then(() => true, () => false); await ctx.refresh(); sound.reveal(6); toast(said ? "El Tatami está abierto y la novedad, publicada" : "El Tatami está abierto, pero la novedad no ha salido. Publícala desde el panel", !said); ctx.route(); }); });
  const go = (btn, lv) => run(btn, async () => { const f = h.live ? await rpc("tat_state", { p_id: h.live, p_ver: -1 }) : await rpc("tat_bot", { p_level: lv }); arena(f, me, ctx); });
  $$("[data-go]").forEach((x) => (x.onclick = () => go(x, +x.dataset.go))); $("[data-how]").onclick = () => tutorial();
  $("[data-claim]")?.addEventListener("click", (e) => run(e.currentTarget, async () => { const r = await rpc("tat_claim"); await ctx.refresh(); sound.reveal(4); toast(`+${prize(r.got)}`); ctx.route(true); }));
  let seen; try { seen = localStorage.getItem("tatami"); localStorage.setItem("tatami", "1"); } catch {} if (!seen) tutorial((x) => go(x, 1));
}

const left = (d) => { const n = Math.max(1, Math.round((new Date(d) - Date.now()) / 36e5)); return n > 48 ? `${Math.floor(n / 24)} días` : `${n} h`; };
export const accept = async (id, me, ctx) => arena(await rpc("tat_answer", { p_id: id, p_ok: true }), me, ctx);
// Esperando a que el otro acepte
function waiting(id, p, me, ctx) {
  let on = true, t = 180; const s = sheet(`<div class="wait2">${ava(p.who, "lg")}<h2>Esperando a ${esc(p.who)}</h2><p><b data-t>3:00</b> para aceptar</p><div class="load"></div></div><button class="btn line big" data-c>Cancelar reto</button>`, { onclose: () => { if (on) { on = false; rpc("tat_cancel", { p_id: id }).catch(() => {}); } } });
  $("[data-c]", s).onclick = () => s.close();
  const clock = setInterval(() => { if (!s.isConnected) return clearInterval(clock); t = Math.max(0, t - 1); $("[data-t]", s).textContent = `${Math.floor(t / 60)}:${String(t % 60).padStart(2, "0")}`; }, 1000);
  (async function look() {
    if (!on || !s.isConnected) return; let f; try { f = await rpc("tat_state", { p_id: id, p_ver: -1 }); } catch { await wait(2500); return look(); }
    if (!on) return; if (f.status === "asked") { await wait(1300); return look(); }
    on = false; s.close(); if (f.status === "live") return arena(f, me, ctx); sound.sweep(300, 120, 0.3, 0.2); toast(f.status === "declined" ? `${p.who} ha rechazado el reto` : `${p.who} no ha respondido`, true);
  })();
}

// ── Tienda: golpes, remates y tapetes ──
const SHOP = { golpe: ["Golpes", "Cómo pegan tu fuego, tu planta y tu agua."], remate: ["Remates", "Lo que se ve cuando ganas el combate."], mat: ["Tapetes", "La mesa en la que juegas."] };
async function shopScreen(app, me, ctx, top) {
  const l = await rpc("tat_shop"), b = me.tatami?.belt || 0;
  app.innerHTML = `${top}<p class="lead">Se paga con bits y solo cambia el aspecto: nadie gana por comprar.</p><p class="tbits">${icon("bit", "bitc")} Tienes <b>${fmt(me.bits)}</b> bits</p>${Object.entries(SHOP).map(([k, [t, d]]) => `<section><h2>${t}</h2><p class="hint">${d}</p><div class="wares three">${l.filter((a) => a.kind === k).map((a) => `<button class="ware ${a.on ? "on" : a.mine ? "mine" : b >= a.need && a.price <= me.bits ? "can" : ""}" data-a="${a.id}">${sample(a, me)}<b>${esc(a.name)}</b><em>${a.on ? `${icon("check")}Puesto` : a.mine ? "Obtenido" : b < a.need ? `${beltSVG(a.need, "tag")}Cinturón ${BELT[a.need][0]}` : `${icon("bit", "bitc")}${fmt(a.price)}`}</em></button>`).join("")}</div></section>`).join("")}`;
  dressUp(app);
  $$("[data-a]").forEach((x) => (x.onclick = () => {
    const a = l.find((q) => q.id === x.dataset.a), low = b < a.need, short = a.price - me.bits, s = sheet(`<div class="bigsmp">${sample(a, me)}</div><h2>${esc(a.name)}</h2>${a.kind === "mat" ? "" : `<button class="btn line" data-see>${icon("play")} Ver cómo queda</button>`}${a.mine ? `<button class="btn big" data-put>${a.on ? "Quitar" : "Poner"}</button>` : low ? `<p class="meta">Se desbloquea con el cinturón ${BELT[a.need][0]}.</p>` : `${short > 0 ? `<p class="meta">Te faltan ${fmt(short)} bits. Se ganan jugando.</p>` : ""}<button class="btn big" data-buy ${short > 0 ? "disabled" : ""}>Comprar por ${fmt(a.price)} bits</button>`}`, { cls: "detail" });
    dressUp(s); $("[data-see]", s)?.addEventListener("click", () => demo(a.kind, a.style));
    const wear = (id) => rpc("equip", { p_kind: a.kind, p_id: id }), end = async (t) => { await ctx.refresh(); s.close(); toast(t); ctx.route(true); };
    $("[data-put]", s)?.addEventListener("click", (e) => run(e.currentTarget, async () => { await wear(a.on ? null : a.id); await end(a.on ? "Quitado" : "Puesto"); }));
    $("[data-buy]", s)?.addEventListener("click", (e) => run(e.currentTarget, async () => { await rpc("tat_buy", { p_id: a.id }); await wear(a.id); sound.reveal(4); await end("Comprado y puesto"); }));
  }));
}

// ── Cómo se juega, en cuatro pasos ──
function tutorial(play) {
  const chip = (e, t) => `<i class="tch" style="--p:${TIER[t]};--e:${EL[e][1]}">${elIcon(e)}</i>`;
  const P = [
    ["Tres elementos", `<div class="ttri">${[0, 1, 2].map((e) => `<div style="--p:${EL[e][1]}">${elIcon(e)}<b>${EL[e][0]}</b><span>${VERB[e]}</span></div>`).join("")}</div>`, "Los dos elegís carta a la vez, sin ver la del otro. Gana el elemento que puede con el otro."],
    ["El número desempata", `<div class="tvs"><div style="--p:${EL[2][1]}">${elIcon(2)}<b>7</b></div><span>gana a</span><div style="--p:${EL[2][1]}">${elIcon(2)}<b>4</b></div></div>`, "Solo cuenta si coincide el elemento. Un fuego de 3 quema una planta de 9."],
    ["Junta tres trofeos", `<div class="tsets"><p>${chip(0, 1)}${chip(0, 2)}${chip(0, 3)}<span>Tres iguales</span></p><p>${chip(0, 1)}${chip(1, 3)}${chip(2, 4)}<span>Uno de cada</span></p></div>`, "La carta con la que ganas una ronda se queda de trofeo. Ganas con tres del mismo elemento o uno de cada, siempre que sean de rarezas distintas: fíjate en el color."],
    ["Piensa en lo que le falta", `<div class="tsets"><p>${chip(2, 1)}${chip(1, 2)}<span>Le falta fuego</span></p><p>${elIcon(2, "gd")}<span>Prepara agua</span></p></div>`, "Los trofeos están a la vista. Si a tu rival le falta fuego, puede que lo saque: el agua lo apaga. Pero él también lo sabe."],
  ];
  let i = 0; const s = sheet(`<div class="tuto"></div>`, { cls: "tutos" }), box = $(".tuto", s);
  const paint = () => {
    const [t, g, x] = P[i], last = i === P.length - 1; box.innerHTML = `<h2>${t}</h2>${g}<p>${x}</p><div class="tdots" aria-label="Paso ${i + 1} de ${P.length}">${P.map((_, k) => `<i class="${k === i ? "on" : ""}"></i>`).join("")}</div><div class="row">${i ? `<button class="btn line" data-back>Atrás</button>` : ""}<button class="btn" data-next>${last ? (play ? "Probar una partida" : "Entendido") : "Siguiente"}</button></div>`;
    if (!calm()) box.animate([{ opacity: 0, transform: "translateX(24px)" }, { opacity: 1, transform: "none" }], { duration: 200, easing: "ease-out" });
    $("[data-back]", box)?.addEventListener("click", () => { i--; paint(); }); $("[data-next]", box).onclick = (e) => { if (!last) { i++; sound.slide(0.2); return paint(); } const b = e.currentTarget; s.close(); play?.(b); };
  }; paint();
}

// ── Mazo: 12 cartas que sumen como mucho 60 ──
async function deckScreen(app, me, top) {
  const [own, h] = await Promise.all([rpc("tat_cards"), rpc("tat_home")]), by = new Map(own.map((c) => [c.id, c])), pick = new Set(h.deck.filter((c) => by.has(c.id)).map((c) => c.id)), f = { el: "", t: "" };
  app.innerHTML = `${top}<p class="lead">12 cartas que sumen 60 puntos como mucho. Lleva de los tres elementos y de varias rarezas: hacen falta tres distintas para ganar.</p><button class="btn line" data-auto>Usar el mazo automático</button><div class="filters"><label><span class="vh">Elemento</span><select data-f="el"><option value="">Todos los elementos</option>${EL.map((e, i) => `<option value="${i}">${e[0]}</option>`).join("")}</select></label><label><span class="vh">Rareza</span><select data-f="t"><option value="">Todas las rarezas</option>${me.rarities.filter((r) => own.some((c) => c.t === r.tier)).map((r) => `<option value="${r.tier}">${esc(r.name)}</option>`).join("")}</select></label></div><div class="grid four tdkg"></div><div class="dealbar"><p></p><button class="btn big">Guardar mazo</button></div>`;
  const sum = () => [...pick].reduce((n, id) => n + by.get(id).n, 0), bar = () => { const n = pick.size, t = sum(), cnt = [0, 1, 2].map((e) => [...pick].filter((id) => by.get(id).el === e).length); $(".dealbar p").innerHTML = `<b>${n}</b> de 12, suma <b class="${t > 60 ? "over" : ""}">${t}</b> de 60 <span class="tcnt">${cnt.map((x, e) => `<i style="--p:${EL[e][1]}">${elIcon(e)}${x}</i>`).join("")}</span>`; $(".dealbar .btn").disabled = n !== 12 || t > 60; };
  const paint = () => {
    const l = own.filter((c) => (f.el === "" || c.el === +f.el) && (!f.t || String(c.t) === f.t)).sort((a, b) => pick.has(b.id) - pick.has(a.id) || a.el - b.el || b.n - a.n);
    if (!l.length) return void ($(".tdkg").innerHTML = `<p class="hint wide">Sin resultados.</p>`);
    pour($(".tdkg"), l, (c) => `<button class="cell tcd" data-id="${c.id}" aria-pressed="${pick.has(c.id)}" aria-label="${esc(c.name)}, ${EL[c.el][0]} ${c.n}">${mini(c)}<span>${esc(c.name)}</span></button>`, (id, x) => { if (pick.has(id)) pick.delete(id); else if (pick.size >= 12) return toast("Ya tienes 12. Quita alguna antes.", true); else pick.add(id); x.setAttribute("aria-pressed", pick.has(id)); bar(); });
  };
  $$("[data-f]").forEach((x) => (x.onchange = () => { f[x.dataset.f] = x.value; paint(); }));
  $("[data-auto]").onclick = (e) => run(e.currentTarget, async () => { await rpc("tat_save_deck", { p_cards: null }); toast("Mazo automático"); location.hash = "#/tatami"; });
  $(".dealbar .btn").onclick = (e) => run(e.currentTarget, async () => { await rpc("tat_save_deck", { p_cards: [...pick] }); toast("Mazo guardado"); location.hash = "#/tatami"; });
  paint(); bar();
}

// ── La mesa ──
function arena(f, me, ctx) {
  $("#overlay > .tat")?.remove(); const el = document.createElement("div"), live = !f.level, boss = f.level === MASTER, rival = live ? f.rival : boss ? "El Maestro" : `Bot ${BOTS[f.level - 1]}`, T = 20; el.className = "play tat"; el.setAttribute("role", "dialog"); el.setAttribute("aria-modal", "true"); el.setAttribute("aria-label", `Combate contra ${rival}`);
  el.innerHTML = `<div class="tmat">${matHTML(my.look.mat?.s ? my.look.mat : { s: "estera" })}</div><canvas class="afx" aria-hidden="true"></canvas>
    <header>${live ? ava(rival) : ""}<b>${esc(rival)}</b>${beltSVG(live ? f.rbelt || 0 : boss ? 8 : Math.min(7, f.level - 1))}<em data-st></em><span class="clock" data-tm></span><button class="x" data-x aria-label="Salir del combate">${icon("close")}</button></header>
    <div class="trow foe" data-rw aria-label="Trofeos del rival"></div><div class="tbacks2" aria-hidden="true"></div>
    <div class="tcent"><div class="tslot" data-sm></div><p class="say" aria-live="polite"></p><div class="tslot" data-sr></div></div>
    <div class="trow" data-mw aria-label="Tus trofeos"></div><div class="thand2" role="group" aria-label="Tu mano"></div>`;
  $("#overlay").append(el); const fx = sparks($(".afx", el)), sm = $("[data-sm]", el), sr = $("[data-sr]", el), say = $(".say", el), hand = $(".thand2", el);
  let busy = false, sent = false, over = false, end = Date.now() + (live ? f.left ?? T : T) * 1000, quiet = calm();
  const mid = (x) => { const b = x.getBoundingClientRect(); return [b.left + b.width / 2, b.top + b.height / 2]; };
  const row = (box, won, set) => { box.innerHTML = [0, 1, 2].map((e) => `<div style="--e:${EL[e][1]}">${elIcon(e)}<span>${won.filter((c) => c.el === e).map((c) => `<i class="tch ${set?.includes(c.id) ? "win" : ""}" style="--p:${TIER[c.t]};--e:${EL[e][1]}" title="${esc(me.rarities.find((r) => r.tier === c.t)?.name || "")}">${elIcon(e)}</i>`).join("")}</span></div>`).join(""); };
  const tell = (t, c = "") => { say.innerHTML = t; say.className = `say ${c}`; };
  const paint = () => {
    hand.innerHTML = f.hand.map((c, i) => `<button class="tcd ${trio([...f.won, c]) ? "wins" : ""}" data-i="${i}" style="--p:${EL[c.el][1]}" aria-label="${EL[c.el][0]} ${c.n}, ${esc(c.name || "")}">${mini(c)}</button>`).join(""); $(".tbacks2", el).innerHTML = Array.from({ length: f.rhand }, () => `<div>${backHTML(live ? f.look?.back : { s: "carbono" })}</div>`).join("");
    row($("[data-mw]", el), f.won); row($("[data-rw]", el), f.rwon); sm.innerHTML = sr.innerHTML = ""; loadPhotos(el);
    $$("button", hand).forEach((b) => (b.onclick = () => act(+b.dataset.i)));
    const d = danger(f.rwon), w = f.hand.some((c) => trio([...f.won, c]));
    tell(!f.turn ? "Elige una carta" : d.length ? `Le falta ${new Intl.ListFormat("es", { type: "disjunction" }).format(d.map((e) => `<b style="color:${EL[e][3][0]}">${EL[e][0].toLowerCase()}</b>`))} para ganar` : w ? "Con las que brillan puedes ganar" : "Tu turno", d.length ? "bad" : w ? "gold" : "");
  };
  async function act(i) {
    if (busy || sent || over) return; busy = true; const btn = i === null ? null : hand.children[i], was = f; end = 0; sound.snap(); hand.classList.add("off"); btn?.classList.add("chosen"); tell(i === null ? "¡Tiempo!" : "…");
    let r; try { r = await rpc("tat_act", { p_id: f.id, p_ver: f.ver, p_slot: i }); } catch (e) { toast(e.message, true); busy = false; hand.classList.remove("off"); btn?.classList.remove("chosen"); end = Date.now() + T * 1000; if (e.code === "NO_DUEL") close(); return; }
    if (!el.isConnected) return; if (r.status === "live" && r.ver === was.ver) { sent = true; busy = false; mine = btn; tell(`Esperando a ${esc(rival)}`); end = r.left != null ? Date.now() + r.left * 1000 : 0; return; }
    await next(r, was, btn, i);
  }
  // Lo que ha pasado en la ronda, y a por la siguiente
  let mine = null;
  async function next(r, was, btn, i = null) {
    busy = true; sent = false; f = r; hand.classList.add("off"); await play(was, btn); if (!el.isConnected) return; if (f.status !== "live") return finish(); paint(); if (!quiet) [...hand.children].forEach((b, k) => (!btn || k === (i ?? [...was.hand].findIndex((c, q) => c.id !== f.hand[q]?.id))) && b.animate([{ transform: "translate(120%, 60px) rotate(18deg)", opacity: 0 }, { transform: "none", opacity: 1 }], { duration: 320, easing: "cubic-bezier(.2,.9,.3,1)" })); sound.slide(0.3); hand.classList.remove("off"); busy = false; mine = null; end = Date.now() + (live ? Math.min(26, (f.left ?? T)) : T) * 1000;
  }
  // Contra una persona, se mira cada poco si ya ha jugado
  async function poll() {
    while (el.isConnected && !over) {
      await wait(document.hidden ? 3000 : 850); if (busy || !el.isConnected || over) continue;
      try { const was = f, r = await rpc("tat_state", { p_id: f.id, p_ver: f.ver }); if (busy || over || f !== was) continue; if (r.status === "cancelled") { over = true; toast("Combate cerrado por inactividad", true); return close(); } if (r.same) { if (r.left != null) end = Date.now() + r.left * 1000; $("[data-st]", el).textContent = r.racted ? "Ya ha elegido" : sent ? "" : "Pensando"; continue; } $("[data-st]", el).textContent = ""; await next(r, was, mine); } catch (e) { if (e.code === "NO_DUEL") return close(); }
    }
  }
  async function play(was, btn) {
    const { me: a, ri: b, w, set } = f.last, from = btn?.getBoundingClientRect(); sm.innerHTML = `<div class="tcd big">${mini(a, true)}</div>`; sr.innerHTML = `<div class="tflip"><div class="face bk">${backHTML(live ? f.look?.back : { s: "carbono" })}</div><div class="face ft tcd big">${mini(b, true)}</div></div>`; loadPhotos(sm); loadPhotos(sr); btn && (btn.style.visibility = "hidden"); tell("");
    if (!quiet) { const t = sm.getBoundingClientRect(); if (from) sm.firstElementChild.animate([{ transform: `translate(${from.left + from.width / 2 - t.left - t.width / 2}px, ${from.top + from.height / 2 - t.top - t.height / 2}px) scale(${from.width / t.width})` }, { transform: "none" }], { duration: 330, easing: "cubic-bezier(.2,.9,.3,1)" }); sr.firstElementChild.animate([{ translate: "0 -170px", scale: 0.4, opacity: 0 }, { translate: "0 0", scale: 1, opacity: 1 }], { duration: 330, easing: "cubic-bezier(.2,.9,.3,1)" }); sound.slide(-0.2); await wait(520); }
    $(".tflip", sr).classList.add("up"); sound.snap(); await wait(quiet ? 150 : 430); if (!el.isConnected) return;
    if (w === "x") { tell("Empate: nadie se la lleva"); sound.thud(); await wait(quiet ? 700 : 1150); return; }
    const W = w === "me" ? a : b, L = w === "me" ? b : a, [wb, lb] = w === "me" ? [sm, sr] : [sr, sm], pal = EL[W.el][3], same = W.el === L.el, [x, y] = mid(lb), [wx, wy] = mid(wb);
    tell(same ? `${W.n} gana a ${L.n}` : `El ${EL[W.el][0].toLowerCase()} ${VERB[W.el]}`.replace("El planta", "La planta").replace("El agua", "El agua"), w === "me" ? "good" : "bad");
    if (!quiet) {
      wb.firstElementChild.animate([{ scale: 1 }, { scale: 1.16, offset: 0.4 }, { scale: 1.06 }], { duration: 420, fill: "forwards" }); fx.ring(wx, wy, pal[0], 9); sound.whoosh(); await wait(170); blast(el, fx, W.el, (w === "me" ? my.look : f.look || {}).golpe?.s, x, y, wx, wy);
      lb.firstElementChild.animate([{ transform: "none", filter: "none" }, { transform: "scale(.94) rotate(4deg)", filter: "brightness(2)", offset: 0.2 }, { transform: "scale(.82) rotate(9deg)", filter: "grayscale(1) brightness(.35)" }], { duration: 480, fill: "forwards" }); await wait(620);
    } else { lb.firstElementChild.style.filter = "grayscale(1) brightness(.4)"; sound.thud(); await wait(600); }
    // El trofeo vuela a su sitio
    const box = $(w === "me" ? "[data-mw]" : "[data-rw]", el), won = w === "me" ? f.won : f.rwon; row(box, won, set); const chip = [...$$(".tch", box.children[W.el])].at(-1);
    if (chip && !quiet) { const [cx, cy] = mid(chip); chip.animate([{ transform: `translate(${wx - cx}px, ${wy - cy}px) scale(3)`, opacity: 0.4 }, { transform: "none", opacity: 1 }], { duration: 380, easing: "cubic-bezier(.4,0,.3,1.2)" }); await wait(360); fx.burst(cx, cy, pal, 18, 0.5); sound.bell(w === "me" ? 988 : 440, 0, 0.6, 0.14); }
    if (f.status !== "live" && set) { $$(".tch.win", box).forEach((c, i) => !quiet && c.animate([{ scale: 1 }, { scale: 1.6 }, { scale: 1 }], { duration: 420, delay: i * 130, fill: "both" })); tell(w === "me" ? "¡Trío!" : `${esc(rival)} completa su trío`, w === "me" ? "gold" : "bad"); sound.boom(0.6); }
    await wait(quiet ? 300 : f.status !== "live" ? 900 : 520); if (f.status !== "live" && el.isConnected) { const r = (w === "me" ? my.look : f.look || {}).remate?.s; r ? await finisher(el, fx, r) : await wait(quiet ? 0 : 500); }
  }
  async function finish() {
    over = true; const e = f.end || {}, won = e.won === "yes", tie = e.won === "x", box = document.createElement("div"), up = e.belt > e.was, nx = NEED[e.was + 1], pc = (p) => (nx ? Math.min(100, (100 * (p - NEED[e.was])) / (nx - NEED[e.was])) : 100); box.className = `end ${won ? "rec" : ""}`;
    box.innerHTML = `<div class="gm"><h1>${e.quit ? "Has perdido por no jugar" : e.quit === false ? `${esc(rival)} ha abandonado` : won ? "¡Victoria!" : tie ? "Empate" : "Derrota"}</h1>${boss ? `<p class="mscore">Tú <b>${e.mw}</b> - <b>${e.ml}</b> Maestro</p>` : ""}${beltSVG(e.was ?? 0, "xl")}${boss ? "" : `<div class="bar tbar"><i style="width:${pc(e.from)}%"></i></div>`}<div class="res">${boss ? "" : `<div><span>Puntos</span><b>+${e.pts || 0}</b><small>${e.pts ? "Para tu cinturón" : f.turn < 3 ? "Partida muy corta" : !won && e.was >= 3 ? "Desde el verde, perder no suma" : !won ? "Sin puntos" : "Tope de hoy"}</small></div>`}${e.crowns ? `<div><span>Coronas</span><b>+${e.crowns}</b><small>Victoria del día</small></div>` : ""}<div><span>Bits</span><b class="bitc">+${e.bits || 0}</b><small>${e.bits ? "Partida jugada" : "Tope de hoy"}</small></div></div>${live || (boss && (e.mw >= 2 || e.ml >= 2)) ? "" : `<button class="btn big" data-again>${boss ? "Siguiente combate" : "Otra partida"}</button>`}<button class="btn ${live ? "" : "line"} big" data-out>Salir</button></div>`;
    el.append(box); setTimeout(() => $(".tbar i", box) && ($(".tbar i", box).style.width = `${pc(e.from + (e.pts || 0))}%`), 250); if (won) { sound.reveal(5); if (!quiet) [0, 260, 540].forEach((t, i) => setTimeout(() => el.isConnected && fx.burst(innerWidth / 2 + (i - 1) * 100, innerHeight * 0.25, ["#ffd467", "#fff", BELT[e.belt || 0][1]], 70, 1.2), t)); } else sound.sweep(220, 90, 0.7, 0.18);
    $("[data-out]", box).onclick = close; $("[data-again]", box)?.addEventListener("click", (x) => run(x.currentTarget, async () => { const n = await rpc("tat_bot", { p_level: boss ? MASTER : f.level > e.was ? Math.min(8, (e.belt || 0) + 1) : f.level }); ctx.refresh().catch(() => {}); arena(n, me, ctx); }));
    if (up) setTimeout(() => el.isConnected && beltUp(e.belt), 900);
  }
  // Cinturón nuevo: se enseña a lo grande
  function beltUp(b) {
    const d = document.createElement("div"); d.className = "beltup"; d.style.setProperty("--bc", BELT[b][1]); d.tabIndex = -1; d.innerHTML = `<div class="brays"></div><p>Nuevo cinturón</p>${beltSVG(b, "huge")}<h1>${big(BELT[b][0])}</h1><button class="btn big">¡Vamos!</button>`; el.append(d); sound.reveal(6); sound.boom(0.8); if (!quiet) { const [x, y] = [innerWidth / 2, innerHeight * 0.42]; [0, 200, 450].forEach((t) => setTimeout(() => fx.burst(x, y, [BELT[b][1], "#fff", "#ffd467"], 110, 1.5), t)); $(".belt", d).animate([{ transform: "scale(3) rotate(-14deg)", opacity: 0 }, { transform: "scale(.94)", opacity: 1, offset: 0.6 }, { transform: "none" }], { duration: 620, easing: "cubic-bezier(.2,.9,.3,1)" }); } $(".btn", d).onclick = () => d.remove();
  }
  async function close() { over = true; el.remove(); await ctx.refresh().catch(() => {}); ctx.route(); }
  $("[data-x]", el).onclick = async () => { if (over) return close(); if (await ask("¿Abandonar el combate?", boss ? "Contará como una derrota contra el Maestro." : "Contará como derrota y no te llevarás puntos.", "Abandonar", true)) { over = true; await rpc("tat_quit", { p_id: f.id }).catch(() => {}); close(); } };
  const clock = setInterval(() => { if (!el.isConnected) return clearInterval(clock); const n = over || !end || document.hidden ? null : Math.max(0, Math.ceil((end - Date.now()) / 1000)), t = $("[data-tm]", el); t.textContent = n ?? ""; t.classList.toggle("low", n !== null && n <= 5); if (n !== null && n <= 5 && n > 0 && !sent && !busy) sound.tone(880, 0, 0.06, 0.1, "square"); if (n === 0 && !live && !busy && !$("#overlay > .sheet")) act(null); }, 500);
  document.addEventListener("visibilitychange", function back() { if (!el.isConnected) return document.removeEventListener("visibilitychange", back); if (!live && !document.hidden && end) end = Date.now() + T * 1000; });
  paint(); if (f.acted) { sent = true; hand.classList.add("off"); tell(`Esperando a ${esc(rival)}`); } if (live) poll(); sound.boom(0.3); if (!quiet) [...hand.children].forEach((b, i) => b.animate([{ transform: "translateY(150px) rotate(10deg)", opacity: 0 }, { transform: "none", opacity: 1 }], { duration: 360, delay: 90 * i, easing: "cubic-bezier(.2,.9,.3,1.1)", fill: "backwards" }));
}
