// El Tatami: duelo de elementos con cinturones. Las cuentas y las cartas las lleva el servidor.
import { rpc } from "./api.js";
import { $, $$, esc, fmt, icon, cardHTML, backHTML, matHTML, my, gift, giftIcon, loadPhotos, pour, toast, run, sheet, ask, sound, calm, wait } from "./ui.js";
import { sparks } from "./pack.js";

// Cada uno gana al siguiente: el fuego quema la planta, la planta absorbe el agua y el agua apaga el fuego
export const EL = [["Fuego", "#ff6a2b", "M12.500 2c.8 3.200-.9 4.700-2.500 6.500C8.300 10.400 6.500 12.300 6.500 15.300A5.700 5.700 0 0 0 12.200 21.500a5.600 5.600 0 0 0 5.600-5.800c0-2.600-1.300-4.400-2.300-5.900-.3 1.500-1 2.300-2 2.700.7-3.700.6-7.400-1-10.500z", ["#ffb02e", "#ff6a2b", "#ff3b1f", "#fff0b0"]],
  ["Planta", "#3fbf5a", "M20.500 3.500C11 3.500 4.500 7.500 4.500 14c0 1.500.4 2.800 1 3.800L3.500 20.500l1.500 1 2-2.600c1 .6 2.200.9 3.500.9 7 0 10-7.300 10-16.300zM8 16.800C10 13 13 10.300 16.500 8.500 13.500 11 11 14 9.200 17.500z", ["#8df06a", "#3fbf5a", "#1f8a3c", "#e2ffd0"]],
  ["Agua", "#2f9dff", "M12 2.500c3.500 4.500 6.300 8 6.300 11.700a6.300 6.300 0 0 1-12.600 0C5.700 10.500 8.500 7 12 2.500zM8.700 14.200c0 2 1.400 3.500 3.300 3.700-1.100-1-1.800-2.200-1.900-3.900z", ["#8fe0ff", "#2f9dff", "#1766d0", "#ffffff"]]];
const VERB = ["quema la planta", "absorbe el agua", "apaga el fuego"], beats = (a, b) => (b - a + 3) % 3 === 1;
const TIER = { 1: "#dfe4ea", 2: "#3ddc7f", 3: "#4a9bff", 4: "#b56bff", 5: "#ffcf57", 6: "#ff3b3b", 7: "#ff7ae0", 9: "#eef3ff" };
export const elIcon = (e, cls = "") => `<svg class="eli ${cls}" viewBox="0 0 24 24" aria-hidden="true"><path fill-rule="evenodd" d="${EL[e][2]}"/></svg>`;
const mini = (c, full) => `${cardHTML(c, { full })}<i class="tel" style="--p:${EL[c.el][1]}">${elIcon(c.el)}</i><b class="tnum" style="--p:${EL[c.el][1]}">${c.n}</b>`;
// ¿Hay trío? Tres rarezas distintas, del mismo elemento o uno de cada
const trio = (w) => { for (let i = 0; i < w.length; i++) for (let j = i + 1; j < w.length; j++) for (let k = j + 1; k < w.length; k++) { const [a, b, c] = [w[i], w[j], w[k]]; if (a.t !== b.t && b.t !== c.t && a.t !== c.t && [1, 3].includes(new Set([a.el, b.el, c.el]).size)) return true; } return false; };
const danger = (w) => [0, 1, 2].filter((e) => [1, 2, 3, 4, 5, 6, 7].some((t) => trio([...w, { el: e, t }])));

export const BELT = [["blanco", "#f4f1ea", "#c9c3b6"], ["amarillo", "#ffd83d", "#c99a0c"], ["naranja", "#ff9330", "#c25a08"], ["verde", "#3cc865", "#1a7f38"], ["azul", "#3d8bff", "#1a4fae"], ["rojo", "#f0394a", "#9c1524"], ["morado", "#a24df0", "#5f1f9e"], ["marrón", "#9a6236", "#5a3414"], ["negro", "#2d2a33", "#08070b"]];
const NEED = [0, 50, 120, 220, 360, 550, 800, 1100], BOTS = ["Aprendiz", "Novato", "Espabilado", "Listillo", "Veterano", "Duro", "Temible", "Experto"];
export const beltSVG = (b, cls = "") => { const [, a, d] = BELT[b], g = b === 8 ? "#ffd45c" : "#ffffff"; return `<svg class="belt ${cls}" viewBox="0 0 120 70" role="img" aria-label="Cinturón ${BELT[b][0]}"><path d="M4 20C30 27 44 27 52 26l2 13C40 41 24 40 5 35zM116 20C90 27 76 27 68 26l-2 13c14 2 30 1 49-4z" fill="${a}" stroke="${d}" stroke-width="2" stroke-linejoin="round"/><path d="M8 27.500c18 5 30 5.500 44 4.500M112 27.500c-18 5-30 5.500-44 4.500" stroke="${d}" stroke-width="1.400" fill="none" opacity=".6"/><path d="M52 36L33 60l13 7 16-27zM68 36l19 24-13 7-16-27z" fill="${a}" stroke="${d}" stroke-width="2" stroke-linejoin="round"/><path d="M35.500 57l13 7M84.500 57l-13 7" stroke="${g}" stroke-width="3" opacity="${b ? 0.85 : 0}"/><rect x="48" y="20" width="24" height="23" rx="7" fill="${a}" stroke="${d}" stroke-width="2"/><path d="M52 26c5 3 11 3 16 0M52 36c5-3 11-3 16 0" stroke="${d}" stroke-width="1.600" fill="none" opacity=".7"/></svg>`; };
const prize = (l) => new Intl.ListFormat("es").format(l.map((g) => (g.k === "acc" ? "Tapete Tatami" : gift(g.k, g.n)))), big = (s) => s.replace(/^./, (x) => x.toUpperCase());

export async function tatami(app, me, ctx) {
  const { head, arg } = ctx, top = head("El Tatami", arg ? "#/tatami" : "#/juegos"); app.innerHTML = `${top}<div class="load"></div>`;
  if (arg === "mazo") return deckScreen(app, me, top);
  const h = await rpc("tat_home"), b = h.belt, next = NEED[b + 1], ready = b > h.got, sum = h.deck.reduce((n, c) => n + c.n, 0);
  app.innerHTML = `${top}<section class="belth" style="--bc:${BELT[b][1]}">${beltSVG(b, "xl")}<h2>Cinturón ${BELT[b][0]}</h2>${next ? `<div class="bar" role="progressbar" aria-label="Progreso al siguiente cinturón" aria-valuemin="${NEED[b]}" aria-valuemax="${next}" aria-valuenow="${h.pts}"><i style="width:${Math.max(3, (100 * (h.pts - NEED[b])) / (next - NEED[b]))}%"></i></div><p>Te faltan <b>${fmt(next - h.pts)}</b> puntos para el ${BELT[b + 1][0]}</p>` : b === 7 ? `<p>Solo te queda el Maestro. Llegará muy pronto.</p>` : ""}
      ${ready && h.test ? `<p class="hint">En pruebas: los premios de cinturón se recogen en el estreno.</p>` : ready ? `<button class="btn big" data-claim>${icon("gift")} Recoger: ${prize(h.rewards[h.got])}</button>` : ""}
      <button class="btn big fightb" data-go="${Math.min(8, b + 1)}">${icon("swords")} ${h.live ? "Seguir la partida" : "Combatir"}</button><p class="hint">${h.live ? "Tienes una a medias." : `Rival: bot ${BOTS[Math.min(7, b)]}. ${h.bot_left > 0 ? `Hoy los bots te dan ${h.bot_left} puntos más.` : "Hoy los bots ya no dan más puntos."}`}</p>${b > 0 && !h.live ? `<button class="link center" data-go="${b}">Quiero uno más fácil</button>` : ""}</section>
    <button class="btn line" data-how>${icon("book")} Cómo se juega</button>
    <section class="tdk"><div class="sec"><h2>Tu mazo</h2><a class="link" href="#/tatami/mazo">Cambiar</a></div><div class="tcols">${[0, 1, 2].map((e) => `<div style="--p:${EL[e][1]}"><h3>${elIcon(e)}${EL[e][0]}</h3><div>${h.deck.filter((c) => c.el === e).map((c) => `<div class="tcd ${c.loan ? "loan" : ""}">${mini(c)}</div>`).join("")}</div></div>`).join("")}</div><p class="hint">${h.own ? "" : "Mazo automático. "}Suma ${sum} de 60 puntos.${h.deck.some((c) => c.loan) ? " Las de borde discontinuo son prestadas." : ""}</p></section>
    <section><h2>El camino</h2><div class="broad">${BELT.slice(1).map(([n], i) => { const k = i + 1, on = b >= k; return `<div class="${on ? "on" : ""} ${b + 1 === k ? "nxt" : ""}">${beltSVG(k)}<div><b>${big(n)}</b><span>${k === 8 ? "Vence al Maestro" : `${fmt(NEED[k])} puntos`}</span></div><p>${h.got >= k ? `${icon("check")}Recogido` : k === 8 ? "Marco, título y 3 sobres de colección" : big(prize(h.rewards[i]))}</p></div>`; }).join("")}</div></section>
    <p class="hint mid">${h.wins} ${h.wins === 1 ? "victoria" : "victorias"} y ${h.losses} ${h.losses === 1 ? "derrota" : "derrotas"}${h.streak > 1 ? `. Racha de ${h.streak}` : ""}. ${h.test ? "En pruebas no se ganan coronas." : h.cr_left ? `Hoy ${h.cr_left === 1 ? "te queda 1 victoria" : `te quedan ${h.cr_left} victorias`} con 5 coronas.` : "Ya tienes las coronas de hoy."}</p>`;
  loadPhotos(app);
  const go = (btn, lv) => run(btn, async () => { const f = h.live ? await rpc("tat_state", { p_id: h.live, p_ver: -1 }) : await rpc("tat_bot", { p_level: lv }); arena(f, me, ctx); });
  $$("[data-go]").forEach((x) => (x.onclick = () => go(x, +x.dataset.go))); $("[data-how]").onclick = () => tutorial();
  $("[data-claim]")?.addEventListener("click", (e) => run(e.currentTarget, async () => { const r = await rpc("tat_claim"); await ctx.refresh(); sound.reveal(4); toast(`+${prize(r.got)}`); ctx.route(true); }));
  let seen; try { seen = localStorage.getItem("tatami"); localStorage.setItem("tatami", "1"); } catch {} if (!seen) tutorial((x) => go(x, 1));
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
  $("#overlay > .tat")?.remove(); const el = document.createElement("div"), live = !f.level, rival = live ? f.rival : `Bot ${BOTS[f.level - 1]}`, T = 20; el.className = "play tat"; el.setAttribute("role", "dialog"); el.setAttribute("aria-modal", "true"); el.setAttribute("aria-label", `Combate contra ${rival}`);
  el.innerHTML = `<div class="tmat">${matHTML(my.look.mat?.s ? my.look.mat : { s: "estera" })}</div><canvas class="afx" aria-hidden="true"></canvas>
    <header><b>${esc(rival)}</b>${live ? "" : beltSVG(Math.min(7, f.level - 1))}<em></em><span class="clock" data-tm></span><button class="x" data-x aria-label="Salir del combate">${icon("close")}</button></header>
    <div class="trow foe" data-rw aria-label="Trofeos del rival"></div><div class="tbacks2" aria-hidden="true"></div>
    <div class="tcent"><div class="tslot" data-sm></div><p class="say" aria-live="polite"></p><div class="tslot" data-sr></div></div>
    <div class="trow" data-mw aria-label="Tus trofeos"></div><div class="thand2" role="group" aria-label="Tu mano"></div>`;
  $("#overlay").append(el); const fx = sparks($(".afx", el)), sm = $("[data-sm]", el), sr = $("[data-sr]", el), say = $(".say", el), hand = $(".thand2", el);
  let busy = false, over = false, end = Date.now() + T * 1000, quiet = calm();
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
    if (busy || over) return; busy = true; const btn = i === null ? null : hand.children[i], was = f; end = 0; sound.snap(); hand.classList.add("off"); btn?.classList.add("chosen"); tell(i === null ? "¡Tiempo!" : "…");
    let r; try { r = await rpc("tat_act", { p_id: f.id, p_ver: f.ver, p_slot: i }); } catch (e) { toast(e.message, true); busy = false; hand.classList.remove("off"); btn?.classList.remove("chosen"); end = Date.now() + T * 1000; if (e.code === "NO_DUEL") close(); return; }
    if (!el.isConnected) return; f = r; await play(was, btn); if (!el.isConnected) return; if (f.status !== "live") return finish(); paint(); if (!quiet) [...hand.children].forEach((b, k) => (!btn || k === i) && b.animate([{ transform: "translate(120%, 60px) rotate(18deg)", opacity: 0 }, { transform: "none", opacity: 1 }], { duration: 320, easing: "cubic-bezier(.2,.9,.3,1)" })); sound.slide(0.3); hand.classList.remove("off"); busy = false; end = Date.now() + T * 1000;
  }
  async function play(was, btn) {
    const { me: a, ri: b, w, set } = f.last, from = btn?.getBoundingClientRect(); sm.innerHTML = `<div class="tcd big">${mini(a, true)}</div>`; sr.innerHTML = `<div class="tflip"><div class="face bk">${backHTML(live ? f.look?.back : { s: "carbono" })}</div><div class="face ft tcd big">${mini(b, true)}</div></div>`; loadPhotos(sm); loadPhotos(sr); btn && (btn.style.visibility = "hidden"); tell("");
    if (!quiet) { const t = sm.getBoundingClientRect(); if (from) sm.firstElementChild.animate([{ transform: `translate(${from.left + from.width / 2 - t.left - t.width / 2}px, ${from.top + from.height / 2 - t.top - t.height / 2}px) scale(${from.width / t.width})` }, { transform: "none" }], { duration: 330, easing: "cubic-bezier(.2,.9,.3,1)" }); sr.firstElementChild.animate([{ translate: "0 -170px", scale: 0.4, opacity: 0 }, { translate: "0 0", scale: 1, opacity: 1 }], { duration: 330, easing: "cubic-bezier(.2,.9,.3,1)" }); sound.slide(-0.2); await wait(520); }
    $(".tflip", sr).classList.add("up"); sound.snap(); await wait(quiet ? 150 : 430); if (!el.isConnected) return;
    if (w === "x") { tell("Empate: nadie se la lleva"); sound.thud(); await wait(quiet ? 700 : 1150); return; }
    const W = w === "me" ? a : b, L = w === "me" ? b : a, [wb, lb] = w === "me" ? [sm, sr] : [sr, sm], pal = EL[W.el][3], same = W.el === L.el, [x, y] = mid(lb), [wx, wy] = mid(wb);
    tell(same ? `${W.n} gana a ${L.n}` : `El ${EL[W.el][0].toLowerCase()} ${VERB[W.el]}`.replace("El planta", "La planta").replace("El agua", "El agua"), w === "me" ? "good" : "bad");
    if (!quiet) {
      wb.firstElementChild.animate([{ scale: 1 }, { scale: 1.16, offset: 0.4 }, { scale: 1.06 }], { duration: 420, fill: "forwards" }); fx.ring(wx, wy, pal[0], 9); sound.whoosh(); await wait(170); blast(W.el, x, y, wx, wy);
      lb.firstElementChild.animate([{ transform: "none", filter: "none" }, { transform: "scale(.94) rotate(4deg)", filter: "brightness(2)", offset: 0.2 }, { transform: "scale(.82) rotate(9deg)", filter: "grayscale(1) brightness(.35)" }], { duration: 480, fill: "forwards" }); await wait(620);
    } else { lb.firstElementChild.style.filter = "grayscale(1) brightness(.4)"; sound.thud(); await wait(600); }
    // El trofeo vuela a su sitio
    const box = $(w === "me" ? "[data-mw]" : "[data-rw]", el), won = w === "me" ? f.won : f.rwon; row(box, won, set); const chip = [...$$(".tch", box.children[W.el])].at(-1);
    if (chip && !quiet) { const [cx, cy] = mid(chip); chip.animate([{ transform: `translate(${wx - cx}px, ${wy - cy}px) scale(3)`, opacity: 0.4 }, { transform: "none", opacity: 1 }], { duration: 380, easing: "cubic-bezier(.4,0,.3,1.2)" }); await wait(360); fx.burst(cx, cy, pal, 18, 0.5); sound.bell(w === "me" ? 988 : 440, 0, 0.6, 0.14); }
    if (f.status !== "live" && set) { $$(".tch.win", box).forEach((c, i) => !quiet && c.animate([{ scale: 1 }, { scale: 1.7 }, { scale: 1.25 }], { duration: 420, delay: i * 130, fill: "both" })); tell(w === "me" ? "¡Trío!" : `${esc(rival)} completa su trío`, w === "me" ? "gold" : "bad"); sound.boom(0.6); }
    await wait(quiet ? 300 : f.status !== "live" ? 1500 : 520);
  }
  function blast(e, x, y, wx, wy) {
    const pal = EL[e][3], put = (n, css, fr, o) => { const d = document.createElement("i"); d.className = "tbl"; d.innerHTML = elIcon(e); d.style.cssText = css; el.append(d); d.animate(fr, { fill: "both", ...o }).onfinish = () => d.remove(); };
    for (let i = 0; i < (e === 1 ? 7 : 5); i++) put(i, `left:${wx - 22}px;top:${wy - 22}px;color:${pal[i % 3]}`, [{ transform: "scale(.4)", opacity: 0 }, { opacity: 1, offset: 0.2 }, { transform: `translate(${x - wx + (Math.random() - 0.5) * 90}px, ${y - wy + (Math.random() - 0.5) * 110}px) scale(${1.4 + Math.random()}) rotate(${e === 1 ? 200 + i * 60 : (Math.random() - 0.5) * 30}deg)`, opacity: 0 }], { duration: 420, delay: i * 45, easing: "cubic-bezier(.3,0,.6,1)" });
    setTimeout(() => { if (!el.isConnected) return; navigator.vibrate?.(35); fx.burst(x, y, pal, 70, 1.05); fx.ring(x, y, pal[1], 10); if (e === 2) [90, 180].forEach((t) => setTimeout(() => fx.ring(x, y, pal[0], 6), t)); if (e === 0) { fx.burst(x, y - 24, ["#ffe45c", "#ff6a2b"], 45, 1.4); sound.boom(0.4); } else if (e === 1) { fx.burst(x, y, ["#8df06a", "#1f8a3c"], 40, 0.7); sound.thud(); } else sound.sweep(900, 180, 0.35, 0.16); sound.thud(); }, 240);
  }
  async function finish() {
    over = true; const e = f.end || {}, won = e.won === "yes", tie = e.won === "x", box = document.createElement("div"), up = e.belt > e.was, nx = NEED[e.was + 1], pc = (p) => (nx ? Math.min(100, (100 * (p - NEED[e.was])) / (nx - NEED[e.was])) : 100); box.className = `end ${won ? "rec" : ""}`;
    box.innerHTML = `<div class="gm"><h1>${e.quit ? "Has perdido por no jugar" : won ? "¡Victoria!" : tie ? "Empate" : "Derrota"}</h1>${beltSVG(e.was ?? 0, "xl")}<div class="bar tbar"><i style="width:${pc(e.from)}%"></i></div><div class="res"><div><span>Puntos</span><b>+${e.pts || 0}</b><small>${e.pts ? "Para tu cinturón" : f.turn < 3 ? "Partida muy corta" : "Tope de hoy con bots"}</small></div>${e.crowns ? `<div><span>Coronas</span><b>+${e.crowns}</b><small>Victoria del día</small></div>` : ""}<div><span>Bits</span><b class="bitc">+${e.bits || 0}</b><small>${e.bits ? "Partida jugada" : "Tope de hoy"}</small></div></div><button class="btn big" data-again>Otra partida</button><button class="btn line big" data-out>Salir</button></div>`;
    el.append(box); setTimeout(() => ($(".tbar i", box).style.width = `${pc(e.from + (e.pts || 0))}%`), 250); if (won) { sound.reveal(5); if (!quiet) [0, 260, 540].forEach((t, i) => setTimeout(() => el.isConnected && fx.burst(innerWidth / 2 + (i - 1) * 100, innerHeight * 0.25, ["#ffd467", "#fff", BELT[e.belt || 0][1]], 70, 1.2), t)); } else sound.sweep(220, 90, 0.7, 0.18);
    $("[data-out]", box).onclick = close; $("[data-again]", box).onclick = (x) => run(x.currentTarget, async () => { const n = await rpc("tat_bot", { p_level: f.level > e.was ? Math.min(8, (e.belt || 0) + 1) : f.level }); ctx.refresh().catch(() => {}); arena(n, me, ctx); });
    if (up) setTimeout(() => el.isConnected && beltUp(e.belt), 900);
  }
  // Cinturón nuevo: se enseña a lo grande
  function beltUp(b) {
    const d = document.createElement("div"); d.className = "beltup"; d.style.setProperty("--bc", BELT[b][1]); d.tabIndex = -1; d.innerHTML = `<div class="brays"></div><p>Nuevo cinturón</p>${beltSVG(b, "huge")}<h1>${big(BELT[b][0])}</h1><button class="btn big">¡Vamos!</button>`; el.append(d); sound.reveal(6); sound.boom(0.8); if (!quiet) { const [x, y] = [innerWidth / 2, innerHeight * 0.42]; [0, 200, 450].forEach((t) => setTimeout(() => fx.burst(x, y, [BELT[b][1], "#fff", "#ffd467"], 110, 1.5), t)); $(".belt", d).animate([{ transform: "scale(3) rotate(-14deg)", opacity: 0 }, { transform: "scale(.94)", opacity: 1, offset: 0.6 }, { transform: "none" }], { duration: 620, easing: "cubic-bezier(.2,.9,.3,1)" }); } $(".btn", d).onclick = () => d.remove();
  }
  async function close() { over = true; el.remove(); await ctx.refresh().catch(() => {}); ctx.route(); }
  $("[data-x]", el).onclick = async () => { if (over) return close(); if (await ask("¿Abandonar el combate?", "Contará como derrota y no te llevarás puntos.", "Abandonar", true)) { over = true; await rpc("tat_quit", { p_id: f.id }).catch(() => {}); close(); } };
  const clock = setInterval(() => { if (!el.isConnected) return clearInterval(clock); const n = over || !end || document.hidden ? null : Math.max(0, Math.ceil((end - Date.now()) / 1000)), t = $("[data-tm]", el); t.textContent = n ?? ""; t.classList.toggle("low", n !== null && n <= 5); if (n !== null && n <= 5 && n > 0) sound.tone(880, 0, 0.06, 0.1, "square"); if (n === 0 && !busy && !$("#overlay > .sheet")) act(null); }, 500);
  document.addEventListener("visibilitychange", function back() { if (!el.isConnected) return document.removeEventListener("visibilitychange", back); if (!document.hidden && end) end = Date.now() + T * 1000; });
  paint(); sound.boom(0.3); if (!quiet) [...hand.children].forEach((b, i) => b.animate([{ transform: "translateY(150px) rotate(10deg)", opacity: 0 }, { transform: "none", opacity: 1 }], { duration: 360, delay: 90 * i, easing: "cubic-bezier(.2,.9,.3,1.1)", fill: "backwards" }));
}
