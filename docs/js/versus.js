// Versus de Pisa Alpargatas: de 2 a 5 jugadores con la misma canción, a la vez y viendo los puntos de los demás
import { rpc } from "./api.js";
import { $, $$, esc, fmt, icon, ava, loadPhotos, toast, run, ask, sheet, sound, music } from "./ui.js";
import { onAir } from "./directo.js";
import { paint as paintBack } from "./fondos.js";
import { DIFF, VESTIDA, segs, covOf, stomp, tape, stage, drop, grade, gcls, gem2, tally, markOf, hitsHTML } from "./pisa.js";

const wait = (ms) => new Promise((r) => setTimeout(r, ms)), MAX = 4;
// Elegir canción, dificultad y rivales
export async function challenge({ songs, song, diff }, me, ctx) {
  let s = song || songs[0], d = diff, sel = new Set(), people = await rpc("vs_people").catch((e) => (toast(e.message, true), null)); if (!people || !s) return;
  const w = sheet(`<h2>Versus</h2><p>Todos jugáis la misma canción a la vez y veis los puntos de los demás.</p><div data-in></div>`, { cls: "vspick" });
  const fill = () => { const ok = s.notes[d]; $("[data-in]", w).innerHTML = `<label class="vsong"><div class="scov">${covOf(s)}</div><select data-song aria-label="Canción">${songs.map((x) => `<option value="${x.id}" ${x === s ? "selected" : ""}>${esc(x.name)}</option>`).join("")}</select></label>${segs(d)}${ok ? "" : `<p class="hint">Esta dificultad aún se está preparando.</p>`}<div class="sec"><h3>Rivales</h3><span>${sel.size} de ${MAX}</span></div><div class="people rivals">${people.map((p) => `<button data-u="${p.id}" class="${p.on ? "on" : ""} ${sel.has(p.id) ? "sel" : ""}" aria-pressed="${sel.has(p.id)}" ${p.busy ? "disabled" : ""}>${ava(p.who)}<span>${esc(p.who)}<small>${p.busy ? "Jugando un versus" : p.on ? "En línea" : "Desconectado, le llegará un aviso"}</small></span>${sel.has(p.id) ? icon("check") : ""}</button>`).join("")}</div><button class="btn big stick" data-go ${sel.size && ok ? "" : "disabled"}>${icon("swords")} ${sel.size ? `Retar a ${sel.size}` : "Elige rivales"}</button>`;
    loadPhotos(w); $("[data-song]", w).onchange = (e) => { s = songs.find((x) => x.id === e.target.value); fill(); }; $$("[data-d]", w).forEach((b) => (b.onclick = () => { d = b.dataset.d; fill(); }));
    $$("[data-u]", w).forEach((b) => (b.onclick = () => { const u = b.dataset.u; if (sel.has(u)) sel.delete(u); else if (sel.size >= MAX) return toast(`Como mucho ${MAX} rivales`, true); else sel.add(u); const y = w.scrollTop; fill(); w.scrollTop = y; }));
    $("[data-go]", w).onclick = (e) => { music.context(); run(e.currentTarget, async () => { const v = await rpc("vs_ask", { p_song: s.id, p_diff: d, p_ids: [...sel] }); w.close(); room(v, me, ctx); }); }; };
  fill();
}
export const accept = async (id, me, ctx) => { music.context(); const v = await rpc("vs_answer", { p_id: id, p_ok: true }); room(v, me, ctx); };

const SAY = { asked: "Esperando respuesta", in: "Cargando la canción", ready: "Listo", no: "No juega", out: "Se ha ido", play: "Listo" };
async function room(v, me, ctx) {
  const el = stage(), id = v.id; let buf = null, data = null, on = true, gone = false, dirty = false;
  const close = async (leave) => { if (!on) return; on = false; if (leave) rpc("vs_leave", { p_id: id }).catch(() => {}); drop(el); if (dirty) await ctx.refresh().catch(() => {}); ctx.route(); };
  el.innerHTML = `<div class="vsroom"><div class="vscov">${covOf(v)}</div><h1>${esc(v.name)}</h1><p>${DIFF[v.diff][0]}, ${fmt(v.n)} notas</p><div class="vslist"></div><p class="hint" data-say aria-live="polite"></p><div data-btn></div><button class="link" data-out>Salir</button></div>`; loadPhotos(el); $("[data-out]", el).onclick = () => close(true);
  const list = $(".vslist", el); let last = "";
  const paint = () => { const all = [...v.all].sort((a, b) => b.me - a.me || a.who.localeCompare(b.who)), key = JSON.stringify([all.map((x) => [x.id, x.state]), v.host]); if (key === last) return; last = key; list.innerHTML = all.map((x) => `<div class="s-${x.state}">${ava(x.who)}<b>${esc(x.me ? "Tú" : x.who)}</b><span>${SAY[x.state] || ""}</span></div>`).join(""); loadPhotos(list);
    const ready = all.filter((x) => x.state === "ready").length, slow = all.filter((x) => ["asked", "in"].includes(x.state)).length; $("[data-say]", el).textContent = slow ? (v.host ? "Empieza sola cuando estén todos. Si alguien no contesta, puedes empezar sin él." : `Empieza cuando estén todos o cuando ${v.boss} quiera.`) : "";
    const b = $("[data-btn]", el); b.innerHTML = v.host && slow ? `<button class="btn big" data-go ${ready < 2 ? "disabled" : ""}>Empezar ya</button>` : ""; $("[data-go]", b)?.addEventListener("click", (e) => run(e.currentTarget, async () => { v = await rpc("vs_go", { p_id: id }); })); };
  paint(); sound.reveal(2);
  (async () => { try { data = await rpc("vs_load", { p_id: id }); [buf] = await Promise.all([tape(data.audio), Promise.race([paintBack(me.look?.fondo?.s), wait(2500)]).catch(() => {})]); } catch (e) { if (on && el.isConnected) { toast(e.message, true); close(true); } } })();
  // Sala de espera. Se descuenta lo que tarda en llegar la respuesta para que todos empiecen a la vez
  let at = 0; while (on) {
    if (!el.isConnected) { rpc("vs_leave", { p_id: id }).catch(() => {}); return void (on = false); }
    if (v.status === "live" && v.in_ms != null) { at ||= performance.now() + v.in_ms; break; } if (v.status === "cancelled") { toast("El versus se ha cancelado: no queda nadie más", true); return close(false); }
    await wait(document.hidden ? 2500 : 900); if (!on) return; try { const t = performance.now(), r = await rpc("vs_beat", { p_id: id, p_ready: !!buf, p_score: 0, p_combo: 0 }); if (r.in_ms != null) at = (t + performance.now()) / 2 + r.in_ms; v = r; if (on && el.isConnected) paint(); } catch (e) { if (/VS_GONE/.test(e.code || "")) { toast(e.message, true); return close(false); } }
  }
  if (!on) return; if (!buf || v.all.find((x) => x.me)?.state !== "play") { toast("El versus ha empezado sin ti", true); return close(true); }
  // A jugar: cada segundo se mandan los puntos y vuelven los de los demás
  const others = () => v.all.filter((x) => !x.me && x.state !== "no" && !(x.state === "out" && !x.score)), live = { score: 0, combo: 0 }; let playing = true; const cast = { hits: "" }, off = onAir(el, data.run, cast);
  const game = stomp(el, { cast, buf, secs: +data.secs, notes: data.notes, diff: v.diff, bpm: +data.bpm, who: me.display_name, skin: VESTIDA[data.skin]?.[0] || me.look?.pista?.s, back: VESTIDA[data.skin]?.[1] || me.look?.fondo?.s, wear: me.look, lead: (at - performance.now()) / 1000, live }); live.set(others());
  (async () => { while (playing && on) { await wait(900); if (!playing) break; try { v = await rpc("vs_beat", { p_id: id, p_ready: true, p_score: live.score, p_combo: live.combo }); if (playing) live.set(others()); } catch {} } })();
  const res = await game; playing = false; off(res ? 1 : 2); if (!res) return close(true);
  let k = null, why = ""; try { k = await rpc("vs_done", { p_id: id, p_score: res.score, p_combo: res.combo, p_stats: tally(res) }); v = k.vs; dirty = true; } catch (e) { why = e.message; rpc("vs_leave", { p_id: id }).catch(() => {}); }
  if (!on || !el.isConnected) return; const gr = grade(res.score, res.total, markOf(res)), box = document.createElement("div"); box.className = "end";
  box.innerHTML = `<div class="gm"><p class="gm-tag" data-tag></p><div class="vsend"></div><p class="bigg ${gcls(gr)}">${gr}</p>${hitsHTML(res)}<div class="res"><div><span>Racha</span><b>${res.combo}</b><small>seguidas</small></div>${k ? `<div><span>Bits</span><b class="bitc">${k.bits ? `+${k.bits}` : "0"}</b><small>${k.valid === false ? "Puntuación insuficiente" : !k.bits_day ? `Hoy llevas ${k.bits_today}` : k.bits_today >= k.bits_day ? "Límite diario" : `${k.bits_today} de ${k.bits_day}`}</small></div>` : ""}</div>${k?.record ? `<p class="pbeat">Nuevo récord tuyo en esta canción</p>` : ""}<button class="btn big" data-again>${icon("replay")} Revancha</button><button class="link" data-out>Salir</button></div>`; el.append(box); $("[data-out]", box).onclick = () => close(false);
  let told = false, seen = ""; const again = $("[data-again]", box);
  const table = () => { const l = v.all.filter((x) => x.state !== "no" && !(x.state === "out" && !x.score)).sort((a, b) => (a.state === "out") - (b.state === "out") || b.score - a.score), pend = l.some((x) => x.state === "play"), my = l.findIndex((x) => x.me), key = JSON.stringify([l, v.next, v.status]); if (key === seen) return; seen = key;
    const place = l.filter((x) => x.state !== "out" && x.score > (l[my]?.score ?? 0)).length + 1, tie = l.filter((x) => x.state !== "out" && x.score === l[my]?.score).length > 1; $("[data-tag]", box).textContent = why || (pend ? "Esperando a que acaben los demás" : l.filter((x) => x.state !== "out").length < 2 ? "Has ganado: los demás se han ido" : place === 1 ? (tie ? "¡Empate en cabeza!" : "¡Has ganado!") : `Has quedado ${place}.º`);
    $(".vsend", box).innerHTML = l.map((x, i) => `<div class="${x.me ? "me" : ""} ${x.state === "out" ? "out" : ""} ${i ? "" : "first"}"><i>${x.state === "out" ? "" : i ? i + 1 : icon("crown2")}</i>${ava(x.who)}<b>${esc(x.me ? "Tú" : x.who)}</b>${x.state === "done" ? gem2(x.score, v.n, x.mark) : `<small>${x.state === "out" ? "Se ha ido" : "Jugando"}</small>`}<strong>${fmt(x.score)}</strong></div>`).join(""); loadPhotos(box);
    if (!pend && !told) { told = true; sound.reveal(place === 1 ? 5 : 3); if (place === 1) navigator.vibrate?.([40, 40, 80]); } again.disabled = pend; again.innerHTML = `${icon("replay")} ${v.next ? "Aceptar la revancha" : "Revancha"}`; };
  table(); again.onclick = () => run(again, async () => { music.context(); const ids = v.all.filter((x) => !x.me && x.state !== "no").map((x) => x.id), n = v.next ? await rpc("vs_answer", { p_id: v.next, p_ok: true }) : await rpc("vs_ask", { p_song: v.song, p_diff: v.diff, p_ids: ids }); on = false; el.remove(); if (dirty) ctx.refresh().then((m) => m && (me = m)).catch(() => {}); room(n, me, ctx); });
  while (on && el.isConnected) { await wait(document.hidden ? 5000 : v.status === "live" ? 1100 : 2500); if (!on || !el.isConnected) return; try { v = await rpc("vs_beat", { p_id: id, p_ready: true, p_score: res.score, p_combo: res.combo }); table(); } catch {} }
}
