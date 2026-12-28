// Buzón de sugerencias: ideas del grupo, votos y respuestas del admin.
import { rpc } from "./api.js";
import { $, $$, esc, icon, ava, loadPhotos, toast, run, sheet, ask, sound, calm, gift } from "./ui.js";

const KIND = { idea: ["Una idea", "#b267ff"], juego: ["Un juego", "#3ddc84"], cartas: ["Cartas", "#ffd467"], fallo: ["Algo falla", "#ff6b7e"] };
const STATE = { new: "", thinking: "Lo estamos pensando", doing: "En marcha", done: "Hecho", no: "Esta vez no" };
const glyph = { idea: '<path d="M9 18h6M10 21h4M12 3a6 6 0 00-3.500 10.900c.6.5 1 1.200 1 2.100h5c0-.9.4-1.600 1-2.100A6 6 0 0012 3z"/>', juego: '<path d="M7 8h10a5 5 0 014.700 6.600l-.6 1.700a2.200 2.200 0 01-3.800.6L16 15H8l-1.300 1.900a2.200 2.200 0 01-3.800-.6l-.6-1.700A5 5 0 017 8zM8 10.500v3M6.500 12h3M15.500 11.200v.1M17.500 12.800v.1"/>', cartas: '<rect x="8" y="4" width="11" height="15" rx="2"/><path d="M6 7l-1.500.4A2 2 0 003.100 9.900l2.700 9a2 2 0 002.400 1.300l2-.6"/>', fallo: '<path d="M12 4l9 16H3zM12 10v4.500M12 17.300v.1"/>' };
const g = (k) => `<svg viewBox="0 0 24 24" aria-hidden="true">${glyph[k]}</svg>`;
const ago = (d) => { const s = (Date.now() - new Date(d)) / 1000; return s < 90 ? "ahora" : s < 3600 ? `hace ${Math.round(s / 60)} min` : s < 86400 ? `hace ${Math.round(s / 3600)} h` : s < 172800 ? "ayer" : new Date(d).toLocaleDateString("es-ES", { day: "numeric", month: "short" }); };

// El buzón: un cofre de correo con la corona, y las notas que asoman y entran
const BOX = `<svg class="bz" viewBox="0 0 300 190" aria-hidden="true"><defs><linearGradient id="bza" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#9a4fe8"/><stop offset="1" stop-color="#4a1c86"/></linearGradient><linearGradient id="bzb" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#3a1668"/><stop offset="1" stop-color="#6a2bb0"/></linearGradient><radialGradient id="bzc"><stop offset="0" stop-color="#b267ff" stop-opacity=".5"/><stop offset="1" stop-color="#b267ff" stop-opacity="0"/></radialGradient></defs>
  <ellipse cx="150" cy="100" rx="150" ry="90" fill="url(#bzc)"/><ellipse cx="150" cy="180" rx="92" ry="8" fill="#000" opacity=".5"/>
  <g class="bzn n1"><rect x="-19" y="-25" width="38" height="50" rx="4" fill="#ffd467"/><path d="M-11 -13H11M-11 -5H11M-11 3H4" stroke="#7a5306" stroke-width="2.600" stroke-linecap="round"/></g><g class="bzn n2"><rect x="-19" y="-25" width="38" height="50" rx="4" fill="#7df0b0"/><path d="M-11 -13H11M-11 -5H6" stroke="#0d5a30" stroke-width="2.600" stroke-linecap="round"/></g><g class="bzn n3"><rect x="-19" y="-25" width="38" height="50" rx="4" fill="#ff9aa8"/><path d="M-11 -13H8M-11 -5H11M-11 3H-1" stroke="#7a1524" stroke-width="2.600" stroke-linecap="round"/></g>
  <path d="M138 128h24v52h-24z" fill="#2a1249"/><path d="M78 134V88a34 34 0 0134-34h76a34 34 0 0134 34v46z" fill="url(#bza)"/><path d="M78 134V88a34 34 0 0168 0v46z" fill="url(#bzb)" stroke="#d9a6ff" stroke-opacity=".6" stroke-width="2"/><path d="M92 82h40" stroke="#12061f" stroke-width="7" stroke-linecap="round"/><path d="M92 86.500h40" stroke="#d9a6ff" stroke-opacity=".5" stroke-width="1.500" stroke-linecap="round"/>
  <path d="M12 62L2 18l27 17L50 2l21 33 27-17-10 44c-25-7-51-7-76 0z" transform="translate(166 82)scale(.38)" fill="#f0c968"/><g class="bzf"><path d="M205 92V52" stroke="#f0c968" stroke-width="5" stroke-linecap="round"/><path d="M205 50h24l-6 8 6 8h-24z" fill="#ff5a70"/></g><path d="M112 54h76a34 34 0 0130 18" stroke="#fff" stroke-opacity=".35" stroke-width="2.500" fill="none" stroke-linecap="round"/></svg>`;

export async function buzon(app, me, { head, refresh, drawNav }) {
  app.innerHTML = `${head("Sugerencias", "#/perfil")}<div class="load"></div>`;
  let all = await rpc("wishes"), view = "top", kind = "idea", text = ""; const admin = me.role === "admin", live = (w) => ["new", "thinking", "doing"].includes(w.status);
  try { text = sessionStorage.getItem("sugerencia") || ""; } catch {}
  const load = async () => { all = await rpc("wishes"); paint(); };
  const card = (w) => `<article class="wish is-${w.status}" data-w="${w.id}" style="--k:${KIND[w.kind][1]}"><button class="vote" aria-pressed="${w.voted}" aria-label="${w.voted ? "Quitar tu voto" : "Votar"}. ${w.votes} ${w.votes === 1 ? "voto" : "votos"}" ${live(w) ? "" : "disabled"}><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 5l8 11H4z"/></svg><b>${w.votes}</b></button>
    <div class="wb"><p class="wk">${g(w.kind)}${KIND[w.kind][0]}${STATE[w.status] ? `<em class="st is-${w.status}">${w.status === "done" ? icon("check") : ""}${STATE[w.status]}</em>` : ""}</p><p class="wtext">${esc(w.body)}</p><div class="wmeta">${ava(w.who)}<span>${w.mine ? "Tú" : esc(w.who)}, ${ago(w.at)}</span></div>
    ${w.reply ? `<div class="wr"><b>Respuesta del Comando</b><p>${esc(w.reply)}</p></div>` : ""}${admin ? `<button class="link" data-ans>${w.reply || w.status !== "new" ? "Cambiar respuesta" : "Responder"}</button>` : w.mine && w.status === "new" && !w.reply ? `<button class="link" data-del>Quitar</button>` : ""}</div></article>`;
  function paint() {
    const tabs = { top: ["Más votadas", all.filter(live).sort((a, b) => b.votes - a.votes || new Date(b.at) - new Date(a.at))], new: ["Recientes", all.filter(live)], done: ["Resueltas", all.filter((w) => !live(w)).sort((a, b) => (a.status === "no") - (b.status === "no") || new Date(b.moved) - new Date(a.moved))] }, list = tabs[view][1];
    app.innerHTML = `${head("Sugerencias", "#/perfil")}<section class="bzhero">${BOX}<h2>¿Qué le falta al Comando?</h2><p>Deja tu idea en el buzón. Las más votadas, primero.${me.help.wish.n && me.help_limit ? ` Si se hace la tuya, ganas ${gift(me.help.wish.k, me.help.wish.n)}.` : ""}</p></section>
      <form class="bzform"><div class="wkinds" role="group" aria-label="Tipo de sugerencia">${Object.entries(KIND).map(([k, [n, c]]) => `<button type="button" data-kind="${k}" style="--k:${c}" aria-pressed="${k === kind}">${g(k)}${n}</button>`).join("")}</div>
        <label class="wbox"><span class="sr">Tu sugerencia</span><textarea name="t" rows="3" maxlength="300" placeholder="${{ idea: "Estaría guapo que…", juego: "Un juego en el que…", cartas: "Una colección de…", fallo: "Cuando pulso… pasa que…" }[kind]}">${esc(text)}</textarea><i class="cn">${text.length}/300</i></label><button class="btn big">Echar al buzón</button></form>
      <div class="seg">${Object.entries(tabs).map(([k, [n, l]]) => `<button data-v="${k}" aria-pressed="${k === view}">${n}${l.length ? ` ${l.length}` : ""}</button>`).join("")}</div>
      <div class="wishes">${list.length ? list.map(card).join("") : `<div class="empty"><h2>${view === "done" ? "Nada resuelto todavía" : "El buzón está vacío"}</h2><p>${view === "done" ? "Aquí saldrán las ideas que se vayan haciendo." : "Estrénalo tú: la primera idea siempre se recuerda."}</p></div>`}</div>`;
    loadPhotos(app);
    const f = $(".bzform"), t = f.t;
    t.oninput = () => { text = t.value; $(".cn", f).textContent = `${text.length}/300`; try { sessionStorage.setItem("sugerencia", text); } catch {} };
    $$("[data-kind]", f).forEach((b) => (b.onclick = () => { kind = b.dataset.kind; const y = scrollY; paint(); scrollTo(0, y); $(".bzform textarea").focus({ preventScroll: true }); }));
    f.onsubmit = (e) => { e.preventDefault(); if (text.trim().length < 5) { t.focus(); return toast("Cuéntalo con un poco más de detalle", true); } run($(".btn", f), async () => {
      await rpc("send_wish", { p_kind: kind, p_body: text }); text = ""; try { sessionStorage.removeItem("sugerencia"); } catch {}
      if (!calm()) { scrollTo({ top: 0, behavior: "smooth" }); $(".bz")?.classList.add("in"); sound.tone(520, 0, 0.12, 0.1); setTimeout(() => sound.tone(780, 0, 0.25, 0.12), 420); await new Promise((r) => setTimeout(r, 950)); }
      view = "new"; await load(); toast("Tu idea ya está en el buzón");
    }); };
    $$("[data-v]").forEach((b) => (b.onclick = () => { view = b.dataset.v; const y = scrollY; paint(); scrollTo(0, y); }));
    $$("[data-w]").forEach((el) => {
      const w = all.find((x) => x.id === el.dataset.w);
      $(".vote", el).onclick = () => run(null, async () => { const on = await rpc("vote_wish", { p_wish: w.id }); w.votes += on === w.voted ? 0 : on ? 1 : -1; w.voted = on; const b = $(".vote", el); b.setAttribute("aria-pressed", on); $("b", b).textContent = w.votes; b.setAttribute("aria-label", `${on ? "Quitar tu voto" : "Votar"}. ${w.votes} ${w.votes === 1 ? "voto" : "votos"}`); if (on) { sound.tone(660, 0, 0.12, 0.08); b.classList.remove("pop"); void b.offsetWidth; b.classList.add("pop"); } });
      $("[data-del]", el)?.addEventListener("click", async (e) => { const b = e.target; if (await ask("¿Quitar tu sugerencia?", "Desaparecerá del buzón, con sus votos.", "Quitar", true)) run(b, async () => { await rpc("answer_wish", { p_wish: w.id, p_status: "gone", p_reply: null }); await load(); }); });
      $("[data-ans]", el)?.addEventListener("click", () => answer(w));
    });
  }
  function answer(w) {
    let st = w.status; const s = sheet(`<h2>Responder a ${esc(w.mine ? "tu idea" : w.who)}</h2><p class="wquote">${esc(w.body)}</p><form><div class="wkinds st5" role="group" aria-label="Estado">${Object.entries({ ...STATE, new: "Sin decidir" }).map(([k, n]) => `<button type="button" data-s="${k}" aria-pressed="${k === st}">${n}</button>`).join("")}</div><label>Respuesta<textarea name="r" rows="3" maxlength="300" placeholder="Opcional">${esc(w.reply || "")}</textarea></label><p class="hint">Le llega un aviso. Si la marcas como hecha, también a todos los que la votaron.</p><button class="btn big">Guardar</button></form><button class="link center danger-t" data-out>Quitar del buzón</button>`);
    $$("[data-s]", s).forEach((b) => (b.onclick = () => { st = b.dataset.s; $$("[data-s]", s).forEach((x) => x.setAttribute("aria-pressed", x === b)); }));
    const send = (status, btn, msg) => run(btn, async () => { await rpc("answer_wish", { p_wish: w.id, p_status: status, p_reply: $("form", s).r.value }); s.close(); await Promise.all([load(), refresh()]); drawNav("sugerencias"); toast(msg); });
    $("form", s).onsubmit = (e) => { e.preventDefault(); send(st, $(".btn", s), "Respuesta guardada"); };
    $("[data-out]", s).onclick = async (e) => { const b = e.target; if (await ask("¿Quitarla del buzón?", "Dejará de verse para todos.", "Quitar", true)) send("gone", b, "Quitada del buzón"); };
  }
  paint();
}
