// Pisa Alpargatas en directo: contar tu partida mientras juegas, ver la de otra persona y animarla
import { rpc } from "./api.js";
import { $, $$, esc, fmt, icon, ava, loadPhotos, toast, run, sound, music } from "./ui.js";

const wait = (ms) => new Promise((r) => setTimeout(r, ms)), DELAY = 6500, CHEERS = ["🔥", "👏", "😂", "😱", "💪", "💀"], DIFS = { e: "fácil", n: "normal", h: "difícil", x: "experto" };
// Una reacción que sube por la derecha, lejos de las notas
const float = (el, who, e, mine) => { let box = $(".cheers", el); if (!box) { el.insertAdjacentHTML("beforeend", `<div class="cheers" aria-hidden="true"></div>`); box = $(".cheers", el); } const d = document.createElement("div"); d.innerHTML = `${ava(who)}<b>${CHEERS[e] || CHEERS[0]}</b>`; if (mine) d.className = "mine"; box.append(d); loadPhotos(d); setTimeout(() => d.remove(), 2600); while (box.children.length > 5) box.firstElementChild.remove(); };
const eyes = (el, n) => { let d = $(".peyes", el); if (!d) { if (!n) return; el.insertAdjacentHTML("beforeend", `<div class="peyes" role="status"></div>`); d = $(".peyes", el); } d.hidden = !n; if (d.n !== n) { d.n = n; d.innerHTML = `${icon("eye")}${n}`; } };

// Quien juega: cada poco manda sus aciertos nuevos. Si nadie mira, menos a menudo. Devuelve la función para cerrar
export function onAir(el, runId, cast) {
  let on = true, sent = 0, since = 0, n = 0, last = null; const beat = async (done) => { const h = cast.hits, from = sent, sn = cast.snap || last; if (!sn) return; last = sn; const r = await rpc("live_beat", { p_run: runId, p_from: from, p_hits: h.slice(from, from + 1000), p_snap: sn, p_since: since, p_done: done }); sent = Math.min(h.length, from + 1000); if (!on) return; n = r.n; eyes(el, n); for (const c of r.cheers) { since = Math.max(since, c.id); float(el, c.who, c.e); } };
  (async () => { await wait(700); while (on && el.isConnected) { try { await beat(0); } catch (e) { if (e.code === "BAD_RUN") return; } await wait(n ? 1500 : 3000); } })();
  return (done) => { if (!on) return; on = false; beat(done).catch(() => {}); };
}

// Lista de partidas en marcha, con su botón de ver. Se refresca sola mientras se tiene delante
export async function liveRow(box, me, ctx) {
  let key = ""; while (box?.isConnected) {
    if (!document.hidden && !$("#overlay").children.length) { const l = await rpc("live_list").catch(() => null); if (l && box.isConnected) { const k = l.map((x) => x.run + x.n).join(); if (k !== key) { key = k; box.innerHTML = l.length ? `<section class="livebox"><h2><i></i>En directo</h2>${l.slice(0, 6).map((x) => `<button data-run="${x.run}">${ava(x.who)}<span><b>${esc(x.who)}</b><small>${x.vs ? "Versus: " : ""}${esc(x.song)}, ${DIFS[x.diff]}${x.n ? `. ${x.n} ${x.n === 1 ? "mirando" : "mirando"}` : ""}</small></span><em>${icon("eye")} Ver</em></button>`).join("")}</section>` : ""; loadPhotos(box); $$("[data-run]", box).forEach((b) => (b.onclick = () => { music.context(); watch(b.dataset.run, me, ctx); })); } } }
    await wait(7000);
  }
}

// Ver la partida de otro: suena la canción y la pista repite, unos segundos después, lo que va haciendo
export async function watch(runId, me, ctx) {
  const { VESTIDA, stage, drop, stomp, tape, grade, gcls, hitsHTML } = await import("./pisa.js"), el = stage(); let on = true, buf = null; const close = () => { if (!on) return; on = false; drop(el); ctx.route(); };
  while (on && runId) {
    el.innerHTML = `<div class="gm"><h1>Conectando</h1><div class="load"></div><button class="link" data-out>Salir</button></div>`; $("[data-out]", el).onclick = close; const w = { hits: "", snap: null, over: null }; let since = 0, d, at, next = null, alive = true;
    const take = (r, first) => { w.hits = w.hits.slice(0, first ? 0 : w.hits.length) + r.hits; if (!w.snap || r.snap.ms !== w.snap.ms) w.snap = r.snap; at = performance.now() - r.age - r.snap.ms; for (const c of r.cheers) { since = Math.max(since, c.id); if (!first) float(el, c.who, c.e); } if (r.done === 2) w.over = r.snap.ms; eyes(el, r.n > 1 ? r.n : 0); };
    try { d = await rpc("live_watch", { p_run: runId, p_from: 0, p_since: 0, p_first: true }); take(d, true); buf = await tape(d.audio); } catch (e) { toast(e.message, true); return close(); }
    if (!on || !el.isConnected) return close(); if (d.done) { toast(`La partida de ${d.who} ya ha terminado`, true); return close(); }
    try { take(await rpc("live_watch", { p_run: runId, p_from: w.hits.length, p_since: since, p_first: false })); } catch {}
    // Dónde va ahora la canción, menos el margen para que siempre lleguen los aciertos a tiempo
    const pos = performance.now() - at - DELAY, live = {}; if (pos > d.secs * 1000 - 3000) { toast(`La partida de ${d.who} está terminando`, true); return close(); }
    const show = stomp(el, { watch: w, live, buf, secs: +d.secs, notes: d.notes, diff: d.diff, bpm: +d.bpm, who: d.who, skin: VESTIDA[d.skin]?.[0] || me.look?.pista?.s, back: VESTIDA[d.skin]?.[1] || me.look?.fondo?.s, wear: me.look, from: Math.max(0, pos) / 1000, lead: pos < 0 ? -pos / 1000 : 0.4 }); el.classList.add("watching");
    el.insertAdjacentHTML("beforeend", `<div class="onair"><i></i>En directo, ${esc(d.who)}</div><div class="cheerbar" role="group" aria-label="Mandar una reacción a ${esc(d.who)}">${CHEERS.map((e, i) => `<button data-e="${i}">${e}</button>`).join("")}</div>`); let quiet = 0; $$("[data-e]", el).forEach((b) => (b.onclick = () => { if (Date.now() - quiet < 450) return; quiet = Date.now(); float(el, me.display_name, +b.dataset.e, true); b.animate([{ transform: "scale(1.45)" }, { transform: "none" }], 220); rpc("live_cheer", { p_run: runId, p_e: +b.dataset.e }).catch(() => {}); }));
    const sides = (l) => { live.set?.(l); $$(".priv [data-u]", el).forEach((x) => (x.onclick = () => { const p = l.find((q) => q.id === x.dataset.u); if (p?.run && p.state !== "out") { next = p.run; $("[data-x]", el)?.click(); } })); }; sides(d.rivals);
    (async () => { while (alive && on) { await wait(1600); if (!alive || !on) return; try { const r = await rpc("live_watch", { p_run: runId, p_from: w.hits.length, p_since: since, p_first: false }); if (alive) { take(r); sides(r.rivals); } } catch (e) { if (e.code === "LIVE_GONE") w.over = 0; } } })();
    const res = await show; alive = false; el.classList.remove("watching"); if (!el.isConnected) return void (on = false); if (next) { runId = next; continue; } if (!res) return close();
    const h = w.hits, c = (k) => [...h].filter((x) => x === k).length, r = { p: c("1"), g: c("2"), o: c("3"), m: c("0"), a: 0, total: d.notes.length }, score = w.snap.score, gr = grade(score, r.total), box = document.createElement("div"); box.className = "end";
    box.innerHTML = `<div class="gm"><p class="gm-tag">${res.gone ? `${esc(d.who)} lo ha dejado a medias` : `Así ha acabado ${esc(d.who)}`}</p>${ava(d.who, "lg")}<b class="total">${fmt(score)}</b>${res.gone ? "" : `<p class="bigg ${gcls(gr)}">${gr}</p>${hitsHTML(r)}`}<button class="btn big" data-out>Volver</button></div>`; el.append(box); loadPhotos(box); sound.reveal(3); $("[data-out]", box).onclick = close; return;
  }
}
