// Combates de cartas: mazo de 7, duelo por turnos y ranking de la semana. Las cuentas las hace el servidor.
import { rpc } from "./api.js";
import { $, $$, esc, fmt, icon, ava, cardHTML, colNames, loadPhotos, toast, run, sheet, ask, sound, calm, wait } from "./ui.js";
import { sparks } from "./pack.js";

// Tres palos en círculo: cada uno gana al siguiente
export const TYPE = [["Fiesta", "#ff5fa8", "M12 3l2.600 5.800 6.400.700-4.700 4.300 1.300 6.200L12 16.800 6.400 20l1.300-6.200L3 9.500l6.400-.7z"], ["Postureo", "#4dc3ff", "M4 9l4-5h8l4 5-8 11zM4 9h16M9 9l3 11 3-11"], ["Caos", "#ff9a3c", "M13 2L4 14h6l-1 8 9-12h-6z"]];
const tag = (t, cls = "") => `<span class="palo ${cls}" style="--p:${TYPE[t][1]}"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="${TYPE[t][2]}"/></svg><b>${TYPE[t][0]}</b></span>`;
const typeOf = (c) => ((c.number % 3) + 3) % 3, isHigh = (c) => c.market || [4, 5, 6, 7, 9].includes(c.tier);
const art = (c, full) => cardHTML(c.show || c.owned ? { ...c, owned: true } : c, { full });
const left = (d) => { const h = Math.max(1, Math.round((new Date(d) - Date.now()) / 36e5)); return h > 48 ? `${Math.floor(h / 24)} días` : `${h} h`; };
const BOTS = [["Bot novato", "Para aprender"], ["Bot veterano", "Se defiende"], ["Bot jefazo", "Va a por ti"]];

export async function fights(app, me, { refresh, route, head, arg }) {
  app.innerHTML = `${head("Combates", "#/juegos")}<div class="load"></div>`;
  const [h, album] = await Promise.all([rpc("fight_home"), rpc("album")]), own = album.filter((c) => c.owned && c.tier !== 8), by = new Map(own.map((c) => [c.id, c])), deck = h.deck.map((id) => by.get(id)).filter(Boolean);
  const stat = (c) => me.rarities.find((r) => r.tier === (c.market ? Math.max(4, c.tier) : c.tier));
  if (arg === "mazo") return deckScreen(app, me, { own, deck, head, stat });
  const go = (rival, level, b) => run(b, async () => { const f = await rpc("start_fight", { p_rival: rival, p_level: level }); arena(f, me, { refresh, route }); });
  app.innerHTML = `${head("Combates", "#/juegos")}
    <article class="fdeck"><div class="sec"><h2>Tu mazo</h2><a class="link" href="#/combates/mazo">Cambiar</a></div>${h.ready ? `<div class="fan7">${deck.map((c) => `<div>${cardHTML(c)}</div>`).join("")}</div><p class="hint">También te defiende cuando te retan.${h.own ? "" : " Te lo hemos montado con tus mejores cartas."}</p>` : `<p>Necesitas al menos 5 cartas distintas comunes, poco comunes o raras, y 7 en total. Abre algún sobre y vuelve.</p><a class="btn" href="#/sobre">Abrir sobres</a>`}</article>
    ${h.live ? `<button class="btn big" data-live>${icon("swords")} Seguir el combate a medias</button>` : ""}
    ${h.ready ? `<section><div class="sec"><h2>Retar a alguien</h2><span>${h.left > 0 ? `Te ${h.left === 1 ? "queda 1" : `quedan ${h.left}`} hoy` : "Mañana más"}</span></div><p class="hint">Peleas contra su mazo, sin esperar a que se conecte. Ganar da 3 puntos y perder 1.</p><div class="people rivals">${h.people.map((p) => `<button data-r="${p.id}" ${h.left < 1 || p.left < 1 ? "disabled" : ""}>${ava(p.who)}<span>${esc(p.who)}</span>${p.left < 1 ? `<small>Mañana</small>` : icon("swords")}</button>`).join("") || `<p class="hint">Aún no hay nadie con mazo.</p>`}</div></section>
    <section><h2>Entrenar</h2><div class="bots">${BOTS.map(([n, t], i) => `<button data-b="${i + 1}"><b>${n}</b><span>${t}</span></button>`).join("")}</div><p class="hint">Dan bits, pero no puntos.</p></section>` : ""}
    <section class="rank"><div class="sec"><h2>Esta semana</h2><span>Acaba en ${left(h.end)}</span></div>${h.rank.length ? h.rank.slice(0, 12).map((r, i) => `<div class="line ${r.me ? "meline" : ""}"><b class="pos">${i + 1}</b>${ava(r.who)}<div><b>${esc(r.me ? "Tú" : r.who)}</b><span>${r.wins} ${r.wins === 1 ? "ganado" : "ganados"}, ${r.losses} ${r.losses === 1 ? "perdido" : "perdidos"}</span></div><b>${fmt(r.points)}</b></div>`).join("") : `<p class="hint">Nadie ha puntuado todavía. El primer puesto está libre.</p>`}<p class="hint prize">${icon("crown2")} El lunes: 2 sobres de colección para el primero, 1 para el segundo y uno del Comando para el tercero.</p></section>
    ${h.last.length ? `<section><h2>Últimos</h2>${h.last.map((x) => `<div class="line"><div><b>${x.mine ? (x.won ? `Ganaste a ${esc(x.who)}` : `Perdiste con ${esc(x.who)}`) : x.won ? `Tu mazo frenó a ${esc(x.who)}` : `${esc(x.who)} ganó a tu mazo`}</b></div></div>`).join("")}</section>` : ""}
    <button class="link center" data-how>Cómo se juega</button>`;
  loadPhotos(app);
  $$("[data-r]").forEach((b) => (b.onclick = async () => { const p = h.people.find((x) => x.id === b.dataset.r); if (await ask(`¿Retar a ${p.who}?`, `Gastas uno de los ${h.left} retos que te quedan hoy. Si lo dejas a medias, cuenta como usado.`, "¡A pelear!")) go(p.id, null, b); }));
  $$("[data-b]").forEach((b) => (b.onclick = () => go(null, +b.dataset.b, b)));
  $("[data-live]")?.addEventListener("click", (e) => run(e.currentTarget, async () => arena(await rpc("see_fight", { p_id: h.live }), me, { refresh, route })));
  $("[data-how]").onclick = how;
  let seen; try { seen = localStorage.getItem("combates"); localStorage.setItem("combates", "1"); } catch {} if (!seen && h.ready) how();
}
function how() {
  const s = sheet(`<h2>Cómo se pelea</h2><ol class="how"><li>Cada carta tiene un palo. Uno gana al siguiente y pega la mitad más fuerte:<div class="ring">${tag(0)}${icon("next")}${tag(1)}${icon("next")}${tag(2)}${icon("next")}${tag(0)}</div></li><li>En cada turno atacas o cambias de carta. Al cambiar, la que entra se lleva el golpe.</li><li>Una vez por combate puedes gritar: ese ataque pega el doble.</li><li>Gana quien tumba las 7 cartas del otro.</li></ol><button class="btn big">Entendido</button>`); $(".btn", s).onclick = () => s.close();
}

// ── Mazo ──
function deckScreen(app, me, { own, deck, head, stat }) {
  const pick = new Set(deck.map((c) => c.id)), f = { type: "", kind: "" };
  const at = (id) => own.find((c) => c.id === id), highs = () => [...pick].filter((id) => isHigh(at(id))).length;
  app.innerHTML = `${head("Tu mazo", "#/combates")}<p class="lead">7 cartas distintas. Como mucho 2 altas (épica, legendaria, mítica, secreta, Mercado Negro o una Magistral); el resto, comunes, poco comunes o raras.</p><button class="btn line" data-auto>Elegir las mejores por mí</button><div class="filters"><label><span class="vh">Palo</span><select data-f="type"><option value="">Todos los palos</option>${TYPE.map((t, i) => `<option value="${i}">${t[0]}</option>`).join("")}</select></label><label><span class="vh">Tipo</span><select data-f="kind"><option value="">Todas</option><option value="hi">Altas</option><option value="lo">Normales</option></select></label></div><div class="grid dk"></div><div class="dealbar"><p></p><button class="btn big">Guardar mazo</button></div>`;
  const bar = () => { const n = pick.size; $(".dealbar p").textContent = n < 7 ? `${n} de 7. Faltan ${7 - n}` : `Mazo completo, con ${highs()} ${highs() === 1 ? "alta" : "altas"}`; $(".dealbar .btn").disabled = n !== 7; };
  const paint = () => {
    const list = own.filter((c) => (f.type === "" || typeOf(c) === +f.type) && (!f.kind || isHigh(c) === (f.kind === "hi"))).sort((a, b) => pick.has(b.id) - pick.has(a.id) || stat(b).atk - stat(a).atk || a.number - b.number).slice(0, 90);
    $(".dk").innerHTML = list.map((c) => `<button class="cell" data-id="${c.id}" aria-pressed="${pick.has(c.id)}">${cardHTML(c)}<span>${esc(c.name)}</span><small class="st">${tag(typeOf(c), "mini")}<i>${icon("swords")}${stat(c).atk}</i><i>♥ ${stat(c).hp}</i></small></button>`).join(""); loadPhotos($(".dk"));
    $$(".dk [data-id]").forEach((b) => (b.onclick = () => {
      const id = b.dataset.id, c = at(id);
      if (pick.has(id)) pick.delete(id); else if (pick.size >= 7) return toast("Ya tienes 7. Quita alguna antes.", true); else if (isHigh(c) && highs() >= 2) return toast("Máximo 2 cartas altas", true); else if (c.tier === 9 && [...pick].some((x) => at(x).tier === 9)) return toast("Solo puede haber una Magistral", true); else pick.add(id);
      b.setAttribute("aria-pressed", pick.has(id)); bar();
    }));
  };
  $$("[data-f]").forEach((x) => (x.onchange = () => { f[x.dataset.f] = x.value; paint(); }));
  // Las más fuertes, repartiendo los palos
  $("[data-auto]").onclick = () => { pick.clear(); const best = [...own].sort((a, b) => stat(b).atk - stat(a).atk), cnt = [0, 0, 0]; let m = false; for (const c of best) { if (highs() >= 2) break; if (!isHigh(c) || (c.tier === 9 && m)) continue; m ||= c.tier === 9; pick.add(c.id); cnt[typeOf(c)]++; }
    const low = best.filter((c) => !isHigh(c)); while (pick.size < 7 && low.length) { const top = Math.max(...low.map((c) => stat(c).atk)), i = low.map((c, k) => [k, (top - stat(c).atk) * 2 + cnt[typeOf(c)] * 3]).sort((a, b) => a[1] - b[1])[0][0], [c] = low.splice(i, 1); pick.add(c.id); cnt[typeOf(c)]++; } paint(); bar(); };
  $(".dealbar .btn").onclick = (e) => run(e.target, async () => { await rpc("save_deck", { p_cards: [...pick] }); toast("Mazo guardado"); location.hash = "#/combates"; });
  paint(); bar();
}

// ── Combate ──
function arena(f, me, { refresh, route }) {
  const el = document.createElement("div"); el.className = "play arena"; el.setAttribute("role", "dialog"); el.setAttribute("aria-modal", "true"); el.setAttribute("aria-label", "Combate");
  el.innerHTML = `<canvas class="afx" aria-hidden="true"></canvas><header><div><b>${esc(f.rival)}</b><div class="pips" data-pr></div></div><button class="x" data-x aria-label="Salir del combate">${icon("close")}</button></header><div class="side foe"><div class="who" data-wr></div><div class="fcard" data-cr></div></div><p class="say" aria-live="polite"></p><div class="side mine"><div class="fcard" data-cm></div><div class="who" data-wm></div></div><div class="hand" role="group" aria-label="Tus cartas"></div><div class="row acts"><button class="btn line" data-shout>¡Gritar! x2</button><button class="btn" data-hit>${icon("swords")} Atacar</button></div>`;
  $("#overlay").append(el); const fx = sparks($(".afx", el)); let busy = true, over = false;
  const hp = (c) => `<b>${c.hp}</b><div class="bar hp ${c.hp < c.max * 0.35 ? "low" : ""}"><i style="width:${(100 * c.hp) / c.max}%"></i></div>`;
  const who = (c) => `<p>${esc(c.name || "Carta")}</p>${tag(c.type)}<div class="life">${hp(c)}</div>`;
  const put = (side, c, anim) => { const box = $(side === "m" ? "[data-cm]" : "[data-cr]", el); box.innerHTML = art(c, true); box.className = `fcard ${c.hp <= 0 ? "dead" : ""}`; $(side === "m" ? "[data-wm]" : "[data-wr]", el).innerHTML = who(c); loadPhotos(box); if (anim && !calm()) box.animate([{ transform: `translateX(${side === "m" ? -120 : 120}%) rotate(${side === "m" ? -14 : 14}deg)`, opacity: 0 }, { transform: "none", opacity: 1 }], { duration: 360, easing: "cubic-bezier(.2,1.2,.4,1)" }); };
  const edge = () => { const a = f.me[f.a], b = f.ri[f.b], k = (b.type - a.type + 3) % 3; return k === 1 ? ["Tienes ventaja", "good"] : k === 2 ? ["Está en ventaja", "bad"] : ["Mismo palo", ""]; };
  const paint = () => {
    const a = f.me[f.a], pick = a.hp <= 0;
    $("[data-pr]", el).innerHTML = f.ri.map((c, i) => `<i class="${i === f.b ? "on" : ""} ${!c.hidden && c.hp <= 0 ? "ko" : ""}"></i>`).join("");
    const b = f.ri[f.b];
    $(".hand", el).innerHTML = f.me.map((c, i) => `<button data-i="${i}" class="${i === f.a ? "on" : ""} ${c.hp <= 0 ? "ko" : ""} ${(b.type - c.type + 3) % 3 === 1 ? "adv" : ""}" ${c.hp <= 0 || i === f.a || over ? "disabled" : ""} aria-label="${esc(c.name)}, ${TYPE[c.type][0]}, ${c.hp} de vida">${art(c)}<span style="--p:${TYPE[c.type][1]}"><i style="width:${(100 * c.hp) / c.max}%"></i></span></button>`).join(""); loadPhotos(el);
    $$(".hand button", el).forEach((x) => (x.onclick = () => move(pick ? "pick" : "swap", +x.dataset.i)));
    $("[data-hit]", el).disabled = $("[data-shout]", el).disabled = busy || pick || over; if (!f.shout) $("[data-shout]", el).disabled = true;
    el.classList.toggle("pick", pick && !over); const [t, c] = pick ? ["Elige quién sale", "bad"] : edge(), s = $(".say", el); s.textContent = t; s.className = `say ${c}`;
  };
  const hit = async (from, to, n, strong, boost) => {
    const A = $(from, el), B = $(to, el), up = from === "[data-cm]" ? -1 : 1, b = B.getBoundingClientRect(), x = b.left + b.width / 2, y = b.top + b.height / 2;
    if (!calm()) A.animate([{ transform: "none" }, { transform: `translateY(${-up * 14}px) scale(1.04)`, offset: 0.35 }, { transform: `translateY(${up * 70}px) scale(1.12)`, offset: 0.6 }, { transform: "none" }], { duration: 380, easing: "ease-in-out" });
    await wait(calm() ? 0 : 210); if (!el.isConnected) return; sound.thud(); if (strong || boost) sound.boom(boost ? 0.6 : 0.2); navigator.vibrate?.(boost ? 45 : 15);
    fx.burst(x, y, strong ? ["#fff", "#ffe08a"] : ["#fff", "#c9b8ff"], boost ? 60 : strong ? 38 : 18, 0.8); if (boost) fx.ring(x, y, "#fff", 6);
    const d = document.createElement("b"); d.className = `dmg ${strong ? "big" : ""} ${boost ? "huge2" : ""}`; d.textContent = `-${n}`; d.style.left = `${x}px`; d.style.top = `${y}px`; el.append(d); setTimeout(() => d.remove(), 900);
    if (!calm()) B.animate([{ transform: "none", filter: "brightness(2.4)" }, { transform: "translateX(-9px)" }, { transform: "translateX(8px)" }, { transform: "none", filter: "none" }], { duration: 260 });
  };
  const life = (side, c) => { const w = $(side === "m" ? "[data-wm] .life" : "[data-wr] .life", el); if (w) w.innerHTML = hp(c); };
  async function move(action, card = null) {
    if (busy || over) return; busy = true; $$("button:not(.x)", el).forEach((b) => (b.disabled = true)); const old = f;
    try { f = await rpc("fight_move", { p_fight: old.id, p_action: action, p_card: card }); } catch (e) { toast(e.message, true); busy = false; if (/combate/i.test(e.message)) return close(); return paint(); }
    const ev = f.ev; if (action !== "hit" && action !== "shout") { put("m", { ...old.me[card] }, true); sound.slide(-0.3); await wait(300); }
    if (ev.kind !== "pick") {
      const s = $(".say", el); if (ev.boost) { s.textContent = "¡AAAAH!"; s.className = "say good yell"; sound.sweep(200, 900, 0.3, 0.2, "sawtooth"); await wait(280); }
      if (ev.dm) { await hit("[data-cm]", "[data-cr]", ev.dm, ev.good, ev.boost); life("r", f.ri[ev.from].hidden ? { ...old.ri[old.b], hp: Math.max(0, old.ri[old.b].hp - ev.dm) } : f.ri[ev.from]); await wait(260); }
      if (ev.rboost) { s.textContent = `¡${f.rival} grita!`; s.className = "say bad yell"; await wait(300); }
      await hit("[data-cr]", "[data-cm]", ev.dr, ev.bad, ev.rboost); life("m", f.me[f.a]); await wait(300);
      if (ev.ko) { $("[data-cm]", el)?.classList.add("dead"); sound.sweep(300, 60, 0.4, 0.2); } if (ev.rko) { $("[data-cr]", el)?.classList.add("dead"); sound.sweep(500, 80, 0.4, 0.2); } if (ev.ko || ev.rko) await wait(480);
      if (f.b !== ev.from) { put("r", f.ri[f.b], true); sound.slide(0.3); await wait(280); }
    }
    if (!el.isConnected) return; busy = false; if (f.status !== "live") { over = true; paint(); return end(); } paint();
  }
  function end() {
    const won = f.status === "won", box = document.createElement("div"); box.className = `end ${won ? "rec" : ""}`;
    box.innerHTML = `<div class="gm"><p class="gm-tag">${won ? "¡Victoria!" : "Derrota"}</p><h1>${won ? `Has tumbado a ${esc(f.rival)}` : `${esc(f.rival)} ha podido contigo`}</h1><div class="res"><div><span>Bits</span><b class="bitc">${f.bits ? `+${f.bits}` : "0"}</b><small>${f.bits ? "Por jugar" : "Tope de hoy alcanzado"}</small></div><div><span>Puntos</span><b>${f.points ? `+${f.points}` : "0"}</b><small>${f.level ? "Entrenamiento" : "Para la semana"}</small></div></div><button class="btn big" data-out>Continuar</button></div>`;
    el.append(box); if (won) { sound.reveal(5); const w = innerWidth / 2; if (!calm()) [0, 300, 650].forEach((t, i) => setTimeout(() => fx.burst(w + (i - 1) * 90, innerHeight * 0.3, ["#ffd467", "#fff", "#b45cff"], 60, 1), t)); } else sound.sweep(220, 60, 0.9, 0.25, "sawtooth");
    $("[data-out]", box).onclick = close; $("[data-out]", box).focus({ preventScroll: true });
  }
  const close = async () => { el.remove(); await refresh().catch(() => {}); route(); };
  $("[data-x]", el).onclick = async () => { if (over) return close(); if (await ask("¿Dejar el combate?", f.level ? "Pierdes lo jugado y no ganas bits." : "Cuenta como reto usado y no ganas puntos.", "Dejarlo", true)) { await rpc("leave_fight", { p_id: f.id }).catch(() => {}); close(); } };
  $("[data-hit]", el).onclick = () => move("hit"); $("[data-shout]", el).onclick = () => move("shout");
  put("r", f.ri[f.b], true); put("m", f.me[f.a], true); sound.boom?.(0.3); busy = false; paint();
}

// ── Panel ──
export async function admin(el, me, again) {
  const rs = me.rarities.filter((r) => r.tier !== 8);
  el.innerHTML = `<form class="prices"><h2>Fuerza de las cartas</h2><p class="hint">Vale para todas las cartas de cada rareza. Las del Mercado Negro cuentan como Épica, o como la suya si es mejor. Con diferencias pequeñas, los combates siguen siendo justos.</p><table><thead><tr><th>Rareza</th><th>Ataque</th><th>Vida</th></tr></thead><tbody>${rs.map((r) => `<tr data-t="${r.tier}"><td class="rar t${r.tier}">${esc(r.name)}</td><td><input name="atk" type="number" min="1" max="999" value="${r.atk}" required aria-label="Ataque de ${esc(r.name)}"></td><td><input name="hp" type="number" min="1" max="9999" value="${r.hp}" required aria-label="Vida de ${esc(r.name)}"></td></tr>`).join("")}</tbody></table><button class="btn big">Guardar</button></form>`;
  const f = $("form", el); f.onsubmit = (e) => { e.preventDefault(); run($(".btn", f), async () => { await rpc("save_stats", { p_list: $$("[data-t]", f).map((x) => ({ tier: +x.dataset.t, atk: +$("[name=atk]", x).value, hp: +$("[name=hp]", x).value })) }); await again(); toast("Guardado. Vale para los próximos combates"); }); };
}
