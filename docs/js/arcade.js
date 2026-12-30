// Sala de juegos: portada del día, ranking, récords y la pantalla de partida.
import { rpc } from "./api.js";
import { $, $$, esc, fmt, icon, ava, loadPhotos, toast, cardHTML, music } from "./ui.js";
import { pisaArt } from "./pisa.js";
import { tatamiArt } from "./iconos.js";
import { GAMES, play, cover, loadCards, setHero, setSeed } from "./games.js";
import { setOwn } from "./fusion.js";
import { pintaRatos } from "./ratos.js";

const left = (d) => { const s = Math.max(0, (new Date(d) - Date.now()) / 1000); if (s > 172800) return `${Math.floor(s / 86400)} días`; return `${Math.floor(s / 3600)} h ${String(Math.floor((s % 3600) / 60)).padStart(2, "0")} min`; };
const pts = (n) => `${fmt(n)} ${n === 1 ? "punto" : "puntos"}`;

// El último juego que ha salido va el primero unos días
const ESTRENO = "chapas", HASTA = Date.parse("2027-01-10T00:00:00+01:00");
// De más a menos jugado, contando el doble lo que juega cada uno. Se decide una vez al día para que no bailen de sitio
export function byLove(keys, pop, day) {
  let o = {}; try { o = JSON.parse(localStorage.getItem("orden")) || {}; } catch {} if (o.day !== day || keys.some((k) => !(k in o.w))) { const top = Math.max(1, ...keys.map((k) => pop[k]?.all || 0)), my = Math.max(1, ...keys.map((k) => pop[k]?.me || 0)); o = { day, w: Object.fromEntries(keys.map((k) => [k, Math.round(((pop[k]?.all || 0) / top + (2 * (pop[k]?.me || 0)) / my) * 1000)])) }; try { localStorage.setItem("orden", JSON.stringify(o)); } catch {} }
  const n = (k) => (k === ESTRENO && Date.now() < HASTA ? 1e6 : o.w[k]); return [...keys].sort((a, b) => n(b) - n(a));
}
// Los cinco grandes: van los primeros y en tarjeta ancha
const GRANDES = { ztarders: "Tres mapas de zombis, solo o en equipo", pisa: "Tus canciones, en solitario o en versus", tatami: "Combates con tus cartas", coches: "Huye por Madrid o corre en 7 circuitos", chapas: "Tus cartas juegan al fútbol" };
// Tarjeta de Inicio
export async function homeCard() {
  const put = (k, html) => document.querySelector(`[data-po="${k}"]`)?.insertAdjacentHTML("afterbegin", html); put("coches", cover("coches")); put("chapas", cover("chapas")); put("asedio", cover("asedio")); put("fusion", cover("fusion")); put("defensa", cover("torreverso")); put("ztarders", cover("ztarders")); put("pisa", pisaArt()); if (document.querySelector('[data-po="tatami"]')) put("tatami", tatamiArt());
  const s = await rpc("games_state"); put("dia", `<div class="po3">${s.games.map((k) => cover(k)).join("")}</div>`); const b = document.querySelector('[data-po="dia"] b'); byLove(allOf(s, true), s.popular || {}, s.seed).forEach((k, i) => { const x = document.querySelector(`[data-po="${k}"]`); if (x) { x.style.order = i + (k in GRANDES ? 0 : 60); x.classList.toggle("big", k in GRANDES); } }); const d0 = document.querySelector('[data-po="dia"]'); if (d0) d0.style.order = 50; { const f = document.querySelector(".play1 .posters"); if (f) f.scrollLeft = 0; }
  if (b) b.insertAdjacentHTML("beforeend", `<small>${s.earned >= s.cap ? "Polvo de hoy completo" : `${s.earned} de ${s.cap} de polvo`}</small>`);
}

const allOf = (s, tat) => [...(s.fixed || []), ...(s.fixed ? ["fusiondia"] : []), ...s.games, "pisa", "coches", "chapas", ...(tat ? ["tatami"] : [])];
let shown = null, deck = [], hero = null;   // deck = tus mejores cartas; hero = con la que juegas
try { hero = localStorage.getItem("micarta"); } catch {}
const ORDER = ["ztarders", "defensa", "fusion", "asedio"];
const STARS = new Set(["asedio", "carril", "salto", "trilero"]);
const rank = (c) => (c.market ? Math.max(5, c.tier) + 0.5 : c.tier);
async function myDeck() {
  const own = (await rpc("album")).filter((c) => c.owned).sort((a, b) => rank(b) - rank(a) || a.number - b.number), pick = own.find((c) => c.id === hero);
  setOwn(own); deck = own.slice(0, 14); if (pick && !deck.includes(pick)) deck.push(pick); if (!pick) hero = deck[0]?.id; setHero(hero); await loadCards(deck);
}
export async function arcade(app, me, { head, refresh, route }) {
  app.innerHTML = `${head("Juegos")}<div class="load"></div>`;
  const ready = myDeck().catch(console.error);
  const s = await rpc("games_state"), fixed = (s.fixed || s.always || []).filter((k) => GAMES[k]).sort((a, b) => ORDER.indexOf(a) - ORDER.indexOf(b)), wks = s.weeks || { asedio: s.week }, reto = s.fixed ? ["fusiondia"] : []; setSeed(s.seed); if (![...fixed, ...reto, ...s.games].includes(shown)) shown = fixed[0] || s.games[0];
  const recs = (k) => `${s.best[k] ? `Tu récord: <b>${fmt(s.best[k])}</b>` : "Aún no tienes puntuación"}${s.tops[k] ? `. Del grupo: <b>${fmt(s.tops[k].best)}</b>, de ${esc(s.tops[k].who)}` : ""}`, pop = s.popular || {}, junta = pop.torreverso && (pop.defensa = { me: (pop.defensa?.me || 0) + pop.torreverso.me, all: (pop.defensa?.all || 0) + pop.torreverso.all }), order = byLove(allOf(s, me.tatami?.on), pop, s.seed), most = (w, l) => l.reduce((a, k) => ((pop[k]?.[w] || 0) > (a ? pop[a][w] : 0) ? k : a), null), fav = most("me", order), hit = most("all", order.filter((k) => k !== fav));
  // Cada juego, una casilla: se toca y a jugar
  const tile = (k, i) => { const gran = k in GRANDES, day = s.games.includes(k) || k === "fusiondia", p = ["pisa", "tatami", "coches", "chapas"].includes(k) ? -1 : mine(k), tag = k === ESTRENO && Date.now() < HASTA ? "Nuevo" : k === fav ? "Tu favorito" : k === hit ? "El más jugado" : "", sub = gran ? `${GRANDES[k]}` : k === "defensa" ? "12 niveles, dos universos" : p >= 0 ? `Vas ${p + 1}.º ${fixed.includes(k) ? "esta semana" : "hoy"}` : s.best[k] ? `Tu récord: ${fmt(s.best[k])}` : "Sin puntuación", art = k === "pisa" ? pisaArt() : k === "tatami" ? tatamiArt() : cover(k === "fusiondia" ? "fusion" : k === "defensa" ? "torreverso" : k), name = k === "chapas" ? "Fútbol Chapa" : k === "coches" ? "Carreras de noche" : k === "defensa" ? "Torreverso" : k === "pisa" ? "Pisa Alpargatas" : k === "tatami" ? "El Tatami" : k === "fusiondia" ? "Reto de Fusión" : GAMES[k].name, inn = `<span class="gt-art">${art}</span>${tag ? `<em>${tag}</em>` : ""}<b>${name}</b><small>${sub}</small>`, cls = `gtile ${gran ? "gt-big" : ""} ${day ? "gt-day" : ""}`; return ["pisa", "tatami", "ztarders", "defensa", "coches", "chapas"].includes(k) ? `<a class="${cls}" href="#/${k === "defensa" ? "torreverso" : k}">${inn}</a>` : `<button class="${cls}" data-g="${k}">${inn}</button>`; };
  const mine = (k) => ((fixed.includes(k) ? wks[k] : s.rankings[k]) || []).findIndex((r) => r.me);
  app.innerHTML = `${head("Juegos")}
    <div class="earn"><div class="earn2">${[["dust", "gem", "Polvo de hoy", s.earned, s.cap], ["bit", "bitc", "Bits de hoy", s.bits_today, s.bits_day]].map(([i, c, l, a, b]) => !b ? `<div class="e-${i} sinl"><p><span>${icon(i, c)} ${l}</span><b>${fmt(a)}</b></p><small>Sin límite</small></div>` : `<div class="e-${i}"><p><span>${icon(i, c)} ${l}</span><b>${a >= b ? "Completo" : `${a} de ${b}`}</b></p><div class="bar" role="progressbar" aria-label="${l}" aria-valuemin="0" aria-valuemax="${b}" aria-valuenow="${Math.min(a, b)}"><i style="width:${Math.min(100, (100 * a) / b)}%"></i></div></div>`).join("")}</div><p class="hint">Cuanto mejor juegas, más bits ganas.${matchMedia("(hover: hover) and (pointer: fine)").matches ? " En el ordenador se juega con el ratón o con el espacio y las flechas." : ""}</p></div>
    <div data-live></div><section class="gall gstar"><header><h2>Los grandes</h2><p>Siempre abiertos, solo o con amigos.</p></header><div class="gtiles gbig">${order.filter((k) => k in GRANDES).map(tile).join("")}</div></section>
    <section class="gday" id="hoy"><header><h2>Solo hoy</h2><p>Mañana habrá otros. Cambian en <b data-left="${s.reset_at}">${left(s.reset_at)}</b></p></header><div class="gtiles">${order.filter((k) => s.games.includes(k) || k === "fusiondia").map(tile).join("")}</div></section>
    <section class="gall"><header><h2>Más juegos</h2><p>También disponibles todos los días.</p></header><div class="gtiles">${order.filter((k) => !(k in GRANDES || s.games.includes(k) || k === "fusiondia")).map(tile).join("")}</div></section>
    ${me.tatami?.on ? "" : `<a class="fightcard" href="#/combates"><div class="vs" aria-hidden="true">${[4, 5].map((t) => `<div class="card t${t}"><div class="ph">${icon("swords")}</div><i class="fr"></i></div>`).join("")}</div><div><p class="hero-t">Siempre disponible</p><h2>Combates de cartas</h2><p>Duelos en tiempo real con mazos de 5 cartas.</p></div>${icon("next")}</a>`}
    <section class="rank"></section><section class="gall misr" data-ratos></section>`;
  pintaRatos($("[data-ratos]", app), (k) => GAMES[k]?.name).catch(() => $("[data-ratos]", app)?.remove());
  if (location.hash === "#/juegos/hoy") { history.replaceState(null, "", "#/juegos"); setTimeout(() => $("#hoy")?.scrollIntoView({ block: "start" }), 60); }
  const straight = /^#\/juegos\/(\w+)$/.exec(location.hash)?.[1]; if (fixed.includes(straight) || s.games.includes(straight)) { history.replaceState(null, "", "#/juegos"); shown = straight; session(straight, { refresh, route, fixed: fixed.includes(straight), ready, recs: recs(straight), me }); }
  const paint = () => {
    const wk = fixed.includes(shown), all = (wk ? wks[shown] : s.rankings[shown]) || [], top = all.slice(0, 3), rest = all.slice(3, 12), won7 = (s.weeks_won || { asedio: s.week_won })[shown];
    const pod = [top[1], top[0], top[2]].map((r, i) => (r ? `<div class="pod p${[2, 1, 3][i]}">${ava(r.who)}<b>${esc(r.me ? "Tú" : r.who)}</b><span>${fmt(r.score)}</span><i>${[2, 1, 3][i]}</i></div>` : "<div></div>")).join("");
    $(".rank").innerHTML = `<div class="sec"><h2>${wk ? "Esta semana" : "Hoy"}</h2><span>Termina en <span data-left="${wk ? s.week_end : s.reset_at}">${left(wk ? s.week_end : s.reset_at)}</span></span></div><div class="seg rkseg" role="group" aria-label="Juego">${[...fixed, ...reto, ...s.games].map((k) => `<button data-k="${k}" ${k === shown ? 'aria-current="page"' : ""}>${GAMES[k].short}</button>`).join("")}</div>
      ${top.length ? `<div class="podium">${pod}</div>${rest.map((r, i) => `<div class="line ${r.me ? "meline" : ""}"><b class="pos">${i + 4}</b><div><b>${esc(r.me ? "Tú" : r.who)}</b></div><b>${fmt(r.score)}</b></div>`).join("")}` : `<p class="hint">Sin puntuaciones ${wk ? "esta semana" : "hoy"}.</p>`}
      <p class="hint prize">${icon("crown2")} ${wk ? `Recompensa del primer puesto: 1 sobre de colección (mínimo 2 jugadores).${won7 ? ` La pasada: ${esc(won7.who)}, con ${fmt(won7.score)}.` : ""}</p>` : `Recompensa del primer puesto en cada juego: 25 de polvo (mínimo 2 jugadores).${s.winners.length ? ` Ayer: ${s.winners.map((w) => `${esc(w.who)} en ${GAMES[w.game]?.short || "un juego"}`).join(", ")}.` : ""}</p>`}`;
    loadPhotos($(".rank")); $$("[data-k]").forEach((b) => (b.onclick = () => { shown = b.dataset.k; paint(); }));
  };
  paint(); import("./directo.js").then((m) => m.liveRow($("[data-live]", app), me, { refresh, route })).catch(() => {});
  $$("[data-g]").forEach((b) => (b.onclick = () => { shown = b.dataset.g; session(b.dataset.g, { refresh, route, fixed: fixed.includes(b.dataset.g), ready, recs: recs(b.dataset.g), me }); }));
}

// Abrir un juego desde su propia pantalla, sin portada
export const launch = (key, x) => session(key, { fixed: true, ready: Promise.resolve(), recs: "", now: true, ...x });
function session(key, { refresh, route, fixed, ready, recs, me, now, net, map = "casino", hard = false, clas = false, saved = null, nueva = false, horda = -1, bots = false }) {
  const g = GAMES[key], el = document.createElement("div"), from = document.activeElement;
  el.className = "play"; el.dataset.game = key; el.setAttribute("role", "dialog"); el.setAttribute("aria-modal", "true"); el.setAttribute("aria-label", g.name);
  $("#overlay").append(el); let run, engine, dirty = false; music.zone(key.startsWith("fusion") ? "calma" : "juego");
  const close = async () => { engine?.stop(); el.remove(); music.zone("menu"); if (dirty) await refresh().catch(() => {}); from?.focus?.(); route(); };

  function intro() {
    el.innerHTML = `<div class="gm"><div class="gm-art">${cover(key)}</div><h1>${g.name}</h1><p>${g.how}</p><p class="gm-tag">${fixed ? "Otorga polvo y puntúa en la clasificación semanal" : "Otorga polvo y puntúa en la clasificación diaria"}</p>${recs ? `<p class="recs">${recs}</p>` : ""}${STARS.has(key) ? `<div class="heropick" hidden></div>` : ""}<button class="btn big" data-go>${icon("play")} Empezar</button><button class="link" data-x>Volver</button></div>`;
    $("[data-go]", el).onclick = start; $("[data-x]", el).onclick = close; $("[data-go]", el).focus({ preventScroll: true });
    ready.then(() => {
      const h = $(".heropick", el); if (!h || deck.length < 2) return;
      h.innerHTML = `<p>Juegas con</p><div role="group" aria-label="Elige tu carta">${deck.map((c) => `<button data-h="${c.id}" aria-label="${esc(c.name)}" aria-pressed="${c.id === hero}">${cardHTML(c)}</button>`).join("")}</div>`; h.hidden = false; loadPhotos(h);
      $$("[data-h]", h).forEach((b) => (b.onclick = () => { hero = b.dataset.h; setHero(hero); try { localStorage.setItem("micarta", hero); } catch {} $$("[data-h]", h).forEach((x) => x.setAttribute("aria-pressed", x === b)); }));
      $('[aria-pressed="true"]', h)?.scrollIntoView({ block: "nearest", inline: "center" });
    });
  }
  async function start() {
    engine?.stop(); await Promise.race([ready, new Promise((r) => setTimeout(r, 1500))]);
    // Sin conexión se puede jugar igual, pero no se guarda
    const mio = horda >= 0 && (net ? net.mine === horda : true); let rh = null; if (horda >= 0) rh = rpc("zt_horda_on", { p_map: map, p_rol: mio ? "horda" : "vivo", p_solo: !net }).catch(() => null); run = horda >= 0 ? Promise.resolve(null) : (net ? rpc("zt_partida", { p_room: net.room.id }) : saved ? rpc("zt_sigue", { p_run: saved.run }) : g.own ? rpc("zt_empieza", { p_map: map, p_hard: hard, p_clas: clas }) : rpc("start_game", { p_game: key })).catch(() => null);
    el.innerHTML = `<canvas tabindex="0" aria-label="${g.name}"></canvas><div class="hud"><b data-s>0</b></div><button class="x" data-x aria-label="Salir del juego">${icon("close")}</button>`;
    if (g.own) { el.innerHTML = `<div class="load"></div>`; const m = await import("./ztarders.js"); if (!el.isConnected) return; engine = m.ztarders(el, { who: me.display_name, pet: me.look?.mascota?.s, look: { ...me.look, candel: me.candel }, runId: Object.assign(() => run, { horda: rh }), onOver: over, horda, bots, onOut: close, net, map, hard, clas, saved, nueva }); saved = null; nueva = false; return; }
    const n = $("[data-s]", el), cv = $("canvas", el); cv.focus({ preventScroll: true });
    engine = play(cv, key, { onScore(v) { n.textContent = v; n.classList.remove("hit"); void n.offsetWidth; n.classList.add("hit"); }, onOver: over });
    $("[data-x]", el).onclick = close;
  }
  async function over(score, note, zf) {
    const box = document.createElement("div"); box.className = "end";
    const Z = zf && (await import("./zfin.js").catch(() => null)); if (Z) box.classList.add("zfin", zf.map); box.innerHTML = `<div class="gm">${Z ? Z.finHTML(zf) : ""}<p class="gm-tag" data-r aria-live="polite">Guardando partida</p>${Z ? "" : `<b class="total">0</b>`}${note || Z ? `<p class="znote">${esc(note || "")}</p>` : ""}<p data-b></p><div class="load"></div></div>`;
    if (!el.isConnected) return; $(".hud", el)?.remove(); $("[data-x]", el)?.remove(); el.append(box); if (Z) Z.finEscena(box, zf);
    const t = $(".total", box), t0 = performance.now(); (function up(now) { const q = Math.min(1, (now - t0) / 550); t.textContent = fmt(Math.round(score * (1 - (1 - q) ** 3))); if (q < 1 && t.isConnected) requestAnimationFrame(up); })(t0);
    let r = null, why = "";
    if (zf?.horda) { const h = await zf.horda.premio; if (h) { dirty = true; why = h.bits ? `+${h.bits} bits` : "Partida demasiado corta para dar bits"; } else why = "Sin conexión: no se ha guardado"; } else try { const id = await run; if (id) { r = await rpc("finish_game", { p_run: id, p_score: score }); dirty = true; } else why = "Sin conexión: esta partida no se ha guardado"; } catch (e) { why = e.message; }
    if (!box.isConnected) return;
    $(".load", box).remove(); $("[data-r]", box).textContent = r?.record ? "¡Nuevo récord!" : Z ? "" : "Fin de la partida"; if (r?.record) box.classList.add("rec");
    $("[data-b]", box).textContent = r ? (r.record ? Z ? "" : pts(score).replace(/^\S+ /, "") : r.team ? "" : `Tu récord: ${fmt(r.best)}`) : why;
    const bits = r ? `<div><span>Bits</span><b class="bitc">${r.bits ? `+${r.bits}` : "0"}</b><small>${!r.bits_day ? `Hoy llevas ${fmt(r.bits_today)}` : r.bits_today >= r.bits_day ? "Límite diario alcanzado" : `${r.bits_today} de ${r.bits_day} hoy`}</small></div>` : "";
    const rows = !r ? "" : !(r.daily || r.always) ? `<div class="res">${bits}</div>` : `<div class="res"><div><span>Polvo</span><b>${r.dust ? `+${r.dust}` : "0"}</b><small>${r.earned >= 120 ? "Límite diario alcanzado" : `${r.earned} de 120 hoy`}</small></div>${bits}${r.team ? "" : `<div><span>Puesto</span><b>${r.place}.º</b><small>${r.place === 1 ? "Líder actual" : fixed ? "Clasificación semanal" : "Clasificación diaria"}</small></div>`}</div>`;
    $(".gm", box).insertAdjacentHTML("beforeend", `${rows}${net?.room.gone ? "" : net && !net.room.host ? `<p class="hint">Si ${esc(net.team.find((p) => p.id === net.room.boss)?.name || "tu compañero")} empieza otra, entrarás sin hacer nada.</p>` : `<button class="btn big" data-again>${icon("replay")} ${net ? "Otra juntos" : "Repetir"}</button>`}<button class="link" data-x>Salir</button>`);
    if ($("[data-again]", box)) $("[data-again]", box).onclick = net ? () => { if (net.team.some((p) => p.id !== net.room.me && net.room.up(p.id))) net.room.begin(); else toast("Ya no queda nadie en la sala", true); } : start; $("[data-x]", box).onclick = close;
    setTimeout(() => $("[data-again]", box)?.focus({ preventScroll: true }), 250);   // para que un toque de más no reinicie
  }
  el.addEventListener("keydown", (e) => e.key === "Escape" && (!g.own || !$(".zt-top", el) || $(".end:not(.zt-menu)", el)) && close());
  now ? start() : intro();
  return () => { engine?.stop(); el.remove(); };   // para enlazar con otra partida
}
