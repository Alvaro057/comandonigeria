// Pisa Alpargatas: el Reto del día y Sin fallos
import { rpc } from "./api.js";
import { $, $$, esc, fmt, icon, ava, loadPhotos, toast, sheet, sound, music } from "./ui.js";
import { paint as paintBack } from "./fondos.js";
import { TRUCOS, chip, dib } from "./trucos.js";
import { DIFF, VESTIDA, segs, covOf, stomp, tape, stage, drop, hush, tally, hitsHTML, previewBtn, wireHear, time } from "./pisa.js";

const espera = (ms) => new Promise((r) => setTimeout(r, ms)), queda = (f) => { const m = Math.max(0, Math.floor((new Date(f) - Date.now()) / 60000)); return m >= 60 ? `${Math.floor(m / 60)} h y ${m % 60} min` : `${m} min`; };
const ropa = (me, skin) => ({ skin: VESTIDA[skin]?.[0] || me.look?.pista?.s, back: VESTIDA[skin]?.[1] || me.look?.fondo?.s, wear: me.look, who: me.display_name });
const fila = (x, i, txt) => `<div class="nrow ${x.me ? "me" : ""}"><b>${i + 1}</b>${ava(x.who)}<span>${esc(x.me ? "Tú" : x.who)}</span>${txt(x)}</div>`;
const bitsHTML = (k) => (k ? `<div><span>Bits</span><b class="bitc">${k.bits ? `+${k.bits}` : "0"}</b><small>${k.bits ? "ganados" : "Muy pocos aciertos"}</small></div>` : "");

// ── Reto del día ──
export async function reto(box, me, ctx) {
  if (!box) return; const r = await rpc("rd_estado"); if (!r || !box.isConnected) return;
  const l = r.lista, p = l.findIndex((x) => x.me), y = r.ayer[0];
  box.innerHTML = `<button class="rdia ${r.mio ? "hecho" : ""}" data-rd><span class="rd-tapa" aria-hidden="true">${covOf(r)}</span><span class="rd-in"><span class="rd-t"><b>Reto del día</b></span><strong>${esc(r.name)}</strong><span class="rd-r">${r.reglas.map((k) => `<i>${dib(k)}${TRUCOS[k][0]}</i>`).join("")}<i>${DIFF[r.diff][0]}</i></span><span class="rd-p">${l.length ? `<span class="mtop">${l.slice(0, 3).map((x, i) => `<i class="m${i + 1}">${ava(x.who)}</i>`).join("")}</span>` : ""}<em>${r.mio ? (r.mio.score ? `Vas ${p + 1}.º con ${fmt(r.mio.score)}` : "Ya has gastado tu intento") : l.length ? `${l.length === 1 ? "Ya ha jugado 1" : `Ya han jugado ${l.length}`}. Te falta a ti` : "Nadie lo ha jugado aún"}</em></span><small class="rd-q">Acaba en ${queda(r.fin)}</small></span>${icon("next")}</button>${y ? `<p class="hint rd-ay">Ayer ganó ${y.me ? "<b>tú</b>" : `<b>${esc(y.who)}</b>`} con ${fmt(y.score)}</p>`.replace("Ayer ganó <b>tú</b>", "Ayer <b>ganaste tú</b>") : ""}`;
  loadPhotos(box); $("[data-rd]", box).onclick = () => ficha(r, me, ctx, () => reto(box, me, ctx));
}
function ficha(r, me, ctx) {
  hush(); const l = r.lista, w = sheet(`<div class="shero"><div class="sback">${covOf(r)}</div><div class="scov xl">${covOf(r)}${previewBtn(r.preview, r.name)}</div><h2>${esc(r.name)}</h2><p>${DIFF[r.diff][0]}, ${time(r.secs)} y ${fmt(r.n)} notas</p></div>
    <div class="reglas">${r.reglas.map(chip).join("")}</div>${r.mio ? "" : `<p class="mid">Un solo intento. Si sales a medias, cuenta lo que lleves.</p>`}
    <div class="sec"><h3>Hoy</h3><span>${r.mio ? `Acaba en ${queda(r.fin)}` : r.racha > 1 ? `Llevas ${r.racha} días seguidos` : ""}</span></div>${l.length ? l.map((x, i) => fila(x, i, (q) => `<strong>${q.ya ? fmt(q.score) : "Jugando"}</strong>`)).join("") : `<p class="hint">Nadie ha jugado todavía. Los tres primeros se llevan 100, 60 y 40 bits si juegan al menos dos.</p>`}
    ${l.length ? `<p class="hint">Al acabar el día, 100, 60 y 40 bits para los tres primeros.</p>` : ""}${r.ayer.length ? `<div class="sec"><h3>Ayer</h3></div>${r.ayer.slice(0, 3).map((x, i) => fila(x, i, (q) => `${q.premio ? `<em class="rd-pr">+${q.premio}</em>` : ""}<strong>${fmt(q.score)}</strong>`)).join("")}` : ""}
    ${r.ganados.length ? `<div class="sec"><h3>Días ganados</h3></div><div class="rd-gan">${r.ganados.slice(0, 6).map((x) => `<span>${ava(x.who)}${esc(x.who)}<b>${x.n}</b></span>`).join("")}</div>` : ""}
    ${r.mio ? "" : `<button class="btn big stick" data-ya>${icon("play")} Jugar mi intento</button>`}`, { cls: "songsheet", onclose: hush });
  loadPhotos(w); wireHear(w); $("[data-ya]", w)?.addEventListener("click", () => { music.context(); w.close(); setTimeout(() => juegaReto(r, me, ctx), 260); });
}
async function juegaReto(r, me, ctx) {
  const el = stage(); let fuera = false; const cierra = async () => { if (fuera) return; fuera = true; drop(el); await ctx.refresh().catch(() => {}); ctx.route(); };
  el.innerHTML = `<div class="gm"><h1>Reto del día</h1><p>${esc(r.name)}</p><div class="load"></div></div>`; let buf, d;
  // La canción se baja antes de gastar el intento
  try { const v = ropa(me, r.skin); [buf] = await Promise.all([tape(r.audio), Promise.race([paintBack(v.back || "fiesta"), espera(2500)]).catch(() => {})]); } catch (e) { toast(e.message, true); return cierra(); }
  if (!el.isConnected) return; el.innerHTML = `<div class="gm"><h1>${esc(r.name)}</h1><div class="reglas">${r.reglas.map(chip).join("")}</div><button class="btn big" data-ya>Empezar</button><p class="hint">Al empezar gastas tu intento de hoy.</p><button class="link" data-no>Ahora no</button></div>`;
  if (!(await new Promise((ok) => { $("[data-ya]", el).onclick = () => ok(1); $("[data-no]", el).onclick = () => ok(0); }))) return cierra();
  try { d = await rpc("rd_empieza"); } catch (e) { toast(e.message, true); return cierra(); }
  // Cada pocos segundos se guardan los puntos, por si se corta
  let ult = performance.now(), en = false; const guarda = (n, t) => { if (t < 3 || en || performance.now() - ult < 5000) return; ult = performance.now(); en = true; rpc("rd_punto", { p_dia: d.dia, p_score: n, p_stats: null, p_fin: false }).catch(() => {}).finally(() => (en = false)); };
  const res = await stomp(el, { buf, secs: +r.secs, notes: d.notes, diff: r.diff, bpm: +r.bpm, reglas: r.reglas, parcial: guarda, ...ropa(me, r.skin) }); let k = null, why = "";
  const fin = async () => rpc("rd_punto", { p_dia: d.dia, p_score: res?.score || 0, p_stats: res ? tally(res) : null, p_fin: true });
  while (en) await espera(100); try { k = await fin(); } catch { await espera(1200); try { k = await fin(); } catch (e) { why = e.message; } }
  if (!el.isConnected) return; if (!res) return cierra(); const l = k?.lista || [], p = l.findIndex((x) => x.me), box = document.createElement("div"); box.className = `end ${p === 0 ? "rec" : ""}`;
  box.innerHTML = `<div class="gm"><p class="gm-tag">${why ? esc(why) : res.parcial ? "Has salido a medias" : "Reto del día"}</p><b class="total">${fmt(res.score)}</b>${k ? `<p class="pplace">${p === 0 ? `${icon("crown2")} Vas primero${l.length > 1 ? "" : ", de momento"}` : `Vas ${p + 1}.º. A ${fmt(l[p - 1].score - res.score + 1)} de ${esc(l[p - 1].who)}`}</p>` : ""}${hitsHTML(res)}<div class="res"><div><span>Racha</span><b>${res.combo}</b><small>seguidas</small></div>${bitsHTML(k)}</div>${l.length > 1 ? `<div class="rd-fin">${l.slice(0, 5).map((x, i) => fila(x, i, (q) => `<strong>${fmt(q.score)}</strong>`)).join("")}</div>` : ""}<p class="hint">Mañana hay otra canción y otras reglas.</p><button class="btn big" data-out>Listo</button></div>`;
  el.append(box); loadPhotos(box); sound.reveal(p === 0 ? 5 : 3); $("[data-out]", box).onclick = cierra;
}

// ── Sin fallos ──
export async function sinFallos(me, ctx) {
  hush(); let e = await rpc("sf_estado").catch((x) => (toast(x.message, true), null)); if (!e) return; const w = sheet(`<h2>Sin fallos</h2><p>Canciones tuyas al azar, una detrás de otra y cada vez más rápidas. Al primer fallo o pisotón al aire, se acaba. Cuenta cuántas notas aguantas.</p><div data-in></div>`, { cls: "songsheet" });
  const pinta = () => { const d = ctx.dif(), l = e.semana[d] || [], hay = ctx.songs().some((s) => s.mine && s.notes[d]); $("[data-in]", w).innerHTML = `${segs(d)}<p class="mid sline">${e.mejor[d] ? `Tu récord: <b>${fmt(e.mejor[d])}</b> notas` : "Aún no lo has probado"}</p><div class="sec"><h3>Esta semana</h3></div>${l.length ? l.map((x, i) => fila(x, i, (q) => `<strong>${fmt(q.n)}</strong>`)).join("") : `<p class="hint">Nadie ha jugado esta semana en ${DIFF[d][0].toLowerCase()}.</p>`}<button class="btn big stick" data-ya ${hay ? "" : "disabled"}>${icon("play")} Jugar en ${DIFF[d][0].toLowerCase()}</button>`; loadPhotos(w); $$("[data-d]", w).forEach((b) => (b.onclick = () => { ctx.pon(b.dataset.d); pinta(); })); $("[data-ya]", w).onclick = () => { music.context(); w.close(); setTimeout(() => partida(ctx.dif(), me, ctx), 260); }; };
  pinta();
}
async function partida(d, me, ctx) {
  const el = stage(); let sucio = false, fuera = false; const cierra = async () => { if (fuera) return; fuera = true; drop(el); if (sucio) await ctx.refresh().catch(() => {}); ctx.route(); };
  const ronda = async () => {
    el.innerHTML = `<div class="gm"><h1>Sin fallos</h1><p>${DIFF[d][0]}</p><div class="load"></div></div>`; let q, buf, run2, hechas = 0, n = 0, res;
    try { q = await rpc("sf_empieza", { p_diff: d }); run2 = q.run; [buf] = await Promise.all([tape(q.audio), Promise.race([paintBack(ropa(me, q.skin).back || "fiesta"), espera(2500)]).catch(() => {})]); } catch (e) { toast(e.message, true); return cierra(); }
    while (el.isConnected) {
      // La siguiente se va bajando mientras suena esta
      let sig = null; const total = q.notes.length, primera = q.notes[0][0] / 1000, ultima = q.notes.at(-1)[0] / 1000, t = setTimeout(() => { sig = trae(); }, Math.max(1500, (ultima - primera - 30) * 1000)), trae = async () => { const s = await rpc("sf_sigue", { p_run: run2 }); return { s, b: await tape(s.audio) }; };
      if (hechas) toast(`Canción ${hechas + 1}: ${q.name}. Más rápida`);
      res = await stomp(el, { buf, secs: Math.min(+q.secs, ultima + 1.2), notes: q.notes, diff: d, bpm: +q.bpm, from: Math.max(0, primera - 2.6), lead: 2.4, limpio: { base: n, prisa: Math.max(0.62, 1 - hechas * 0.07) }, parcial: () => {}, ...ropa(me, q.skin) }); clearTimeout(t); if (!res) { n += 0; break; } n += res.hits; if (res.fallo || res.parcial || res.hits < total) break; hechas++;
      el.innerHTML = `<div class="gm"><h1>¡Limpia!</h1><p>Llevas ${fmt(n)} notas</p><div class="load"></div></div>`; sound.reveal(4); try { const [x] = await Promise.all([(sig || trae()).catch(() => trae()), espera(1000)]); q = x.s; buf = x.b; } catch { break; }
    }
    if (!el.isConnected && !n) return; let k = null, why = ""; try { k = await rpc("sf_acaba", { p_run: run2, p_n: n }); sucio = true; } catch (e) { why = e.message; } if (!el.isConnected) return; if (!res || (res.parcial && n < 5)) return cierra();
    const l = k?.semana[d] || [], p = l.findIndex((x) => x.me), sup = p > 0 ? l[p - 1] : null, box = document.createElement("div"); box.className = `end ${k?.record ? "rec" : ""}`;
    box.innerHTML = `<div class="gm"><p class="gm-tag">${why ? esc(why) : k.record ? "¡Nuevo récord!" : "Se acabó"}</p><b class="total">${fmt(n)}</b><p class="sf-n">${n === 1 ? "nota" : "notas"} sin fallar${hechas ? `, ${hechas} ${hechas === 1 ? "canción entera" : "canciones enteras"}` : ""}</p>${k ? `<p class="pplace">${p === 0 ? `${icon("crown2")} Primer puesto de la semana` : sup ? `${p + 1}.º esta semana. A ${fmt(sup.n - l[p].n + 1)} de ${esc(sup.who)}` : ""}</p>` : ""}<div class="res"><div><span>Tu récord</span><b>${fmt(k?.mejor[d] || n)}</b><small>notas</small></div>${bitsHTML(k)}</div><p class="hint">Caíste en «${esc(q.name)}».</p><button class="btn big" data-otra>${icon("replay")} Otra vez</button><button class="link" data-out>Salir</button></div>`;
    if (!el.querySelector("canvas")) el.innerHTML = ""; el.append(box); sound.reveal(k?.record ? 5 : 2); $("[data-otra]", box).onclick = ronda; $("[data-otra]", box).focus({ preventScroll: true }); $("[data-out]", box).onclick = cierra;
  };
  ronda();
}
