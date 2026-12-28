// Panel → Avisos: escribir un aviso, probarlo y mandarlo.
import { rpc, sendPics, removeFiles } from "./api.js";
import { $, $$, esc, fmt, icon, toast, run, ask } from "./ui.js";
import { KINDS, alerta, left } from "./alerta.js";
import { giftName } from "./evento.js";

const COIN = { crowns: "Coronas", dust: "Polvo", pack: "Sobres generales", special: "Sobres de colección" }, MAX = { crowns: 200, dust: 1000, pack: 5, special: 5 };
const HOURS = [[1, "1 hora"], [3, "3 horas"], [12, "12 horas"], [24, "1 día"], [72, "3 días"], [168, "1 semana"]];
let kind = "mensaje", keep = {}, pics = [];   // lo escrito se conserva al cambiar de pestaña

// Selector de imágenes: list es el array que se va rellenando (se conserva fuera)
export function picPicker(host, list) {
  const paint = () => {
    host.innerHTML = `<span class="plab">Imágenes (opcional, hasta 4)</span><div class="upics">${list.map((p, i) => `<div><img alt="" src="${p.url}"><button type="button" data-x="${i}" aria-label="Quitar imagen ${i + 1}">${icon("close")}</button></div>`).join("")}${list.length < 4 ? `<label class="uadd">${icon("camera")}<span>Añadir</span><input class="vh" type="file" accept="image/*" multiple aria-label="Añadir imágenes"></label>` : ""}</div>`;
    $$("[data-x]", host).forEach((b) => (b.onclick = () => { URL.revokeObjectURL(list.splice(+b.dataset.x, 1)[0].url); paint(); }));
    const inp = $("input", host); if (inp) inp.onchange = async (e) => { e.stopPropagation(); let bad = 0; const fs = [...inp.files], room = 4 - list.length; for (const f of fs.slice(0, room)) { const ok = await createImageBitmap(f).catch(() => null); if (ok) { ok.close?.(); list.push({ file: f, url: URL.createObjectURL(f) }); } else bad++; } paint(); if (bad) toast("Alguna imagen no se ha podido leer", true); else if (fs.length > room) toast("Máximo 4 imágenes", true); };
  }; paint();
}

export async function avisos(el) {
  el.innerHTML = `<div class="load"></div>`;
  const { people, list } = await rpc("admin_alerts"); if (!el.isConnected) return;
  const reach = people.filter((p) => p.push).length, v = (k, d = "") => esc(keep[k] ?? d);
  function paint() {
    const K = KINDS[kind], q = kind === "pregunta", opts = q || kind === "encuesta", gift = kind !== "mensaje", must = kind === "regalo" || kind === "rasca", coin = keep.coin ?? "crowns";
    el.innerHTML = `<form class="stack avform"><div class="wkinds" role="group" aria-label="Tipo de aviso">${Object.entries(KINDS).map(([k, x]) => `<button type="button" data-kind="${k}" style="--k:hsl(${x.hue} 80% 65%)" aria-pressed="${k === kind}">${icon(x.icon)}${x.name}</button>`).join("")}</div><p class="hint">${K.hint}</p>
      <label>${q || kind === "encuesta" ? "Pregunta" : "Título"}<input name="title" maxlength="60" autocomplete="off" value="${v("title")}" required></label>
      <label>Texto (opcional)<textarea name="body" maxlength="300" rows="3">${v("body")}</textarea></label><div class="picpick"></div>
      ${opts ? `<fieldset class="avopts"><legend>${q ? "Respuestas. Marca la buena" : "Opciones"}</legend>${[0, 1, 2, 3].map((i) => `<div>${q ? `<input type="radio" name="ok" value="${i}" ${+(keep.ok ?? 0) === i ? "checked" : ""} aria-label="La ${i + 1} es la buena">` : ""}<input name="o${i}" maxlength="60" autocomplete="off" value="${v(`o${i}`)}" ${i < 2 ? "required" : 'placeholder="Opcional"'} aria-label="Opción ${i + 1}"></div>`).join("")}</fieldset>` : ""}
      ${gift ? `<div class="row"><label>Premio<select name="coin">${must ? "" : `<option value="">Sin premio</option>`}${Object.entries(COIN).map(([k, n]) => `<option value="${k}" ${k === coin ? "selected" : ""}>${n}</option>`).join("")}</select></label><label>${kind === "rasca" ? "Como mucho" : "Cantidad"}<input name="amount" type="number" inputmode="numeric" min="1" max="${MAX[coin] || 200}" value="${v("amount", 5)}" required></label></div>
      <label>Solo para los primeros<input name="max" type="number" inputmode="numeric" min="1" max="500" placeholder="Todos" value="${v("max")}"></label>` : ""}
      <label>Dura<select name="hours">${HOURS.map(([h, n]) => `<option value="${h}" ${h === +(keep.hours ?? 24) ? "selected" : ""}>${n}</option>`).join("")}</select></label>
      <label>Para<select name="who"><option value="">Todo el grupo</option><option value="1" ${keep.who ? "selected" : ""}>Elegir personas</option></select></label>
      <div class="avwho" ${keep.who ? "" : "hidden"}>${people.map((p) => `<label class="tick"><input type="checkbox" name="u" value="${p.id}" ${keep.users?.includes(p.id) ? "checked" : ""}>${esc(p.name)}</label>`).join("")}</div>
      <label class="tick"><input name="push" type="checkbox" ${keep.push === false ? "" : "checked"}>Avisar también en el móvil</label><p class="hint">A todos les sale al abrir la app. La notificación del móvil solo llega a quien la tiene activada: ${reach} de ${people.length}.</p>
      <div class="row"><button type="button" class="btn line" data-try>Probar</button><button class="btn">Enviar</button></div></form>
      ${list.length ? `<h2>Enviados</h2>${list.map((a) => { const n = a.hits.length, w = a.hits.filter((h) => h.amount).length, on = new Date(a.ends_at) > Date.now(); return `<div class="avrow" data-a="${a.id}"><i style="--k:hsl(${KINDS[a.kind].hue} 80% 65%)">${icon(KINDS[a.kind].icon)}</i><div><b>${esc(a.title)}</b><p>${n} de ${a.aimed} ${a.kind === "mensaje" ? "lo han leído" : a.kind === "encuesta" ? "han votado" : a.kind === "pregunta" ? "han contestado" : "lo han abierto"}${a.coin ? `. ${w} ${w === 1 ? "premio" : "premios"} de ${a.kind === "rasca" ? "hasta " : ""}${giftName({ kind: a.coin, n: a.amount }).replace(/^U/, "u")}` : ""}</p><p>${on ? `Termina en ${left(a.ends_at)}` : "Terminado"}</p>${a.options.length ? `<ul>${a.options.map((o, i) => { const c = a.hits.filter((h) => h.choice === i); return `<li>${esc(o)}${i === a.answer ? " (buena)" : ""}: <b>${c.length}</b>${c.length ? ` <span>${c.map((h) => esc(h.who)).join(", ")}</span>` : ""}</li>`; }).join("")}</ul>` : ""}<button class="link" data-rm>Quitar</button></div></div>`; }).join("")}` : ""}`;
    const f = $("form", el); picPicker($(".picpick", el), pics);
    const read = () => { const d = new FormData(f); keep = { ...keep, ...Object.fromEntries(d), push: f.push.checked, users: d.getAll("u") }; return keep; };
    f.oninput = (e) => { read(); if (e.target.name === "coin") { const m = MAX[f.coin.value]; f.amount.disabled = !m; if (m) { f.amount.max = m; if (+f.amount.value > m) f.amount.value = m; } } if (e.target.name === "who") $(".avwho", el).hidden = !f.who.value; };
    if (f.coin && !f.coin.value) f.amount.disabled = true;
    $$("[data-kind]", el).forEach((b) => (b.onclick = () => { read(); kind = b.dataset.kind; paint(); $(`[data-kind="${kind}"]`, el).focus(); }));
    // Las opciones vacías se quitan y la buena se recoloca
    const data = () => {
      const k = read(), all = opts ? [0, 1, 2, 3].map((i) => [i, (k[`o${i}`] || "").trim()]).filter(([, t]) => t) : [], coin2 = gift && f.coin.value ? f.coin.value : null;
      if (q && !all.some(([i]) => i === +k.ok)) { toast("La respuesta marcada como buena está vacía", true); return null; }
      if (opts && all.length < 2) { toast("Pon al menos dos opciones", true); return null; }
      if (f.who.value && !k.users.length) { toast("Marca al menos a una persona", true); return null; }
      return { kind, title: k.title.trim(), body: k.body.trim(), options: all.map(([, t]) => t), answer: q ? all.findIndex(([i]) => i === +k.ok) : null, coin: coin2, amount: coin2 ? +f.amount.value : 0, max: gift && coin2 && f.max.value ? +f.max.value : null, hours: +f.hours.value, users: f.who.value ? k.users : null, push: f.push.checked };
    };
    $("[data-try]", el).onclick = () => { if (!f.reportValidity()) return; const d = data(); if (d) alerta([{ ...d, images: pics.map((p) => p.url), id: "prueba", left: d.max, ends_at: new Date(Date.now() + d.hours * 36e5) }], { test: true }); };
    f.onsubmit = async (e) => {
      e.preventDefault(); const d = data(); if (!d) return; const n = d.users ? d.users.length : people.length;
      if (!(await ask("¿Enviar este aviso?", `Le llegará a ${n === 1 ? "1 persona" : `${n} personas`}${d.coin ? ` y puedes repartir hasta ${giftName({ kind: d.coin, n: d.amount * Math.min(n, d.max || n) }).replace(/^U/, "u")}` : ""}.`, "Enviar"))) return;
      run($(".btn:not(.line)", f), async () => { const im = await sendPics(pics.map((p) => p.file)); try { await rpc("send_alert", { p_data: { ...d, images: im } }); } catch (er) { if (im.length) removeFiles(im).catch(() => {}); throw er; } keep = {}; pics = []; toast("Aviso enviado"); await avisos(el); });
    };
    $$("[data-a]", el).forEach((r) => ($("[data-rm]", r).onclick = async (e) => { const b = e.currentTarget; if (await ask("¿Quitar este aviso?", "Deja de salirle a quien aún no lo ha abierto. Los premios dados se quedan.", "Quitar", true)) run(b, async () => { await rpc("hide_alert", { p_id: r.dataset.a }); const old = list.find((a) => a.id === r.dataset.a)?.images; if (old?.length) removeFiles(old).catch(() => {}); await avisos(el); }); }));
  }
  paint();
}
