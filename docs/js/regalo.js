// Regalo sorpresa de un día. Todo es dibujo: no pide nada al servidor ni toca cartas, sobres o monedas.
import { rpc, photo, sb, table, upload, removeFiles } from "./api.js";
import { $, $$, esc, icon, cardHTML, loadPhotos, sound, music, calm, wait, toast, run, ask } from "./ui.js";
import { sparks, reveal } from "./pack.js";
import { boxArt, unseal } from "./cofre.js";

let cover = null;   // el sobre general de siempre, teñido de dorado
export const setCover = (p) => (cover = p || null);
const KEY = "regalo28", PLAN = [[4, [3]], [2, [3, 3, 4]], [0, [3, 4, 5, 5, 6]]], RAR = { 1: "Común", 2: "Poco común", 3: "Rara", 4: "Épica", 5: "Legendaria", 6: "Mítica" }, HUE = { 1: "#dfe4ea", 2: "#3ddc7f", 3: "#4a9bff", 4: "#b56bff", 5: "#ffcf57", 6: "#ff3b3b" };
const get = () => { try { return JSON.parse(localStorage.getItem(KEY)) || { left: 10 }; } catch { return { left: 10 }; } }, put = (v) => { try { localStorage.setItem(KEY, JSON.stringify(v)); } catch {} };
export const pendingGift = () => get().left;
const frame = (cls) => { const el = document.createElement("div"); el.id = "gift28"; el.className = cls; el.tabIndex = -1; el.setAttribute("role", "dialog"); el.setAttribute("aria-modal", "true"); document.body.append(el); el.focus({ preventScroll: true }); return el; };

// El anuncio: sale solo una vez al entrar
export function announce(path, done, test) {
  if ($("#gift28") || (!test && (get().told || get().left < 1))) return false; if (!test) put({ ...get(), told: true }); photo(path);
  const el = frame("g28a"); el.setAttribute("aria-label", "Regalo"); el.innerHTML = `<div class="g28rays"></div><canvas></canvas><div class="g28fan">${Array.from({ length: 10 }, (_, i) => `<div style="--i:${i}">${boxArt("sol", cover)}</div>`).join("")}</div><div class="g28txt"><p>Regalo para todos</p><h2>10 sobres</h2><p>Ya que hemos actualizado tarde, os regalamos estos 10 sobres.</p></div><button class="btn big">Abrir mis sobres</button><button class="link">Luego</button>`;
  loadPhotos(el); const fx = sparks($("canvas", el)); sound.reveal(5); setTimeout(() => el.isConnected && fx.burst(innerWidth / 2, innerHeight * 0.32, ["#ffd21f", "#fff", "#ff9a1f"], 120, 1.3), 500); navigator.vibrate?.([30, 40, 60]);
  $(".btn", el).onclick = () => { el.remove(); play(path, done, test ? { left: 10 } : null); }; $(".link", el).onclick = () => { el.remove(); done?.(); }; return true;
}
export function play(path, done, test) {
  const st = test || get(), save = () => test || put(st); photo(path);
  const next = () => unseal("sol", cover, async () => { await Promise.race([photo(path), wait(6000)]); }, () => (st.left > 7 ? table5(10 - st.left) : flood()), done);
  // Los tres primeros, como cualquier sobre: de una en una. Al principio salen comunes suyas; El admin va ganando sitio
  async function table5(n) {
    st.left--; save(); const names = Object.entries(RAR).map(([t, name]) => ({ tier: +t, name })), [k, T] = PLAN[n], before = [0, 1, 4][n];
    const own = k ? (await Promise.race([rpc("album"), wait(4000)]).catch(() => null) || []).filter((c) => c.owned && c.tier < 3 && !c.market && c.photo_path).sort(() => Math.random() - 0.5).slice(0, k).map((c) => ({ ...c, fresh: false, is_new: false, copies: c.copies + 1 })) : [];
    const cards = [...own, ...T.map((tier, q) => ({ id: `x${q}`, tier, name: "El admin", owned: true, photo_path: path, thumb_path: path, collection_id: null, is_new: !n && !q, copies: before + q + 1 }))];
    reveal({ cards }, names, () => { const el = frame("g28t"); el.setAttribute("aria-label", "Regalo"); el.innerHTML = `<div class="g28rays"></div><div class="g28stack">${Array.from({ length: Math.min(4, st.left) }, (_, i) => `<div style="--i:${i}">${boxArt("sol", cover)}</div>`).join("")}</div><button class="btn big">${n > 1 ? "Abrir los 7 que quedan" : `Abrir otro (quedan ${st.left})`}</button><button class="link">Luego</button>`; loadPhotos(el); $(".btn", el).focus({ preventScroll: true }); $(".btn", el).onclick = () => { el.remove(); next(); }; $(".link", el).onclick = () => { el.remove(); done?.(); }; }, { title: "Sobre de regalo" });
  }
  // Los demás, de golpe: cada vez más, hasta llenar la pantalla
  async function flood() {
    st.left = 0; save(); const el = frame("g28f"), url = await photo(path), still = calm(); el.setAttribute("aria-label", "Tus cartas"); el.innerHTML = `<div class="g28pile"></div><p class="g28num"><b>0</b> cartas de El admin</p><button class="link g28skip">Saltar</button>`;
    const pile = $(".g28pile", el), num = $(".g28num b", el), W = innerWidth, H = innerHeight; let n = 0, out = false; $(".g28skip", el).onclick = () => (out = true); music.fade(0.2, 0.3);
    const spots = Array.from({ length: 96 }, (_, i) => [((i % 8) + 0.5) / 8, (Math.floor(i / 8) + 0.5) / 12]).sort(() => Math.random() - 0.5), add = (big) => { const [x, y] = spots[n % 96], t = 1 + (n % 6), d = document.createElement("div"), w = Math.max(W / 3.6, 96) * (big ? 2.3 : 1); d.style.cssText = `--c:${HUE[t]};width:${w}px;left:${big ? W / 2 : x * W}px;top:${big ? H / 2 : y * H}px;--r:${((n * 47) % 50) - 25}deg`; d.innerHTML = `${url ? `<img alt="" src="${url}">` : ""}<span>El admin</span>`; pile.append(d); num.textContent = ++n * 5; };
    if (still) for (let i = 0; i < 96; i++) add(); else {
      // Primero pasan de una en una, cada vez más deprisa; luego llenan la pantalla
      for (let i = 0; i < 16 && !out; i++) { add(true); pile.lastElementChild.style.setProperty("--r", `${((i * 31) % 15) - 7}deg`); sound.snap(); sound.tone(262 * 2 ** (i / 12), 0, 0.22, 0.09); navigator.vibrate?.(14); await wait(Math.max(90, 820 * 0.84 ** i)); if (!el.isConnected) return; }
      for (let i = 0; i < 80 && !out; i++) { add(); if (i % 3 === 0) sound.tone(330 * 2 ** ((i % 24) / 12), 0, 0.1, 0.06); if (i % 6 === 0) navigator.vibrate?.(10); await wait(i < 20 ? 70 : 26); if (!el.isConnected) return; }
    }
    if (!out) { sound.boom(0.7); await wait(still ? 300 : 1100); }
    el.classList.add("end"); sound.reveal(5); navigator.vibrate?.([80, 40, 160]); $(".g28skip", el).remove(); $(".g28num", el).remove();
    el.insertAdjacentHTML("beforeend", `<canvas></canvas><div class="g28fin">${url ? `<div class="g28face"><img alt="" src="${url}"></div>` : ""}<h2>¡Inocente, inocente!</h2><p>Feliz 28 de diciembre. No había 10 sobres, pero no te vas de vacío.</p><button class="btn big">Vale, me habéis pillado</button></div>`); const fx = sparks($("canvas", el)); fx.burst(W / 2, H * 0.35, ["#ffd21f", "#fff", "#ff5fa8", "#35d6ff"], 160, 1.6); fx.foil(W / 2, H * 0.35, 60);
    const b = $(".g28fin .btn", el), bye = () => { music.fade(1); el.classList.add("bye"); setTimeout(() => el.remove(), 300); done?.(); }; b.focus({ preventScroll: true });
    b.onclick = async () => { b.disabled = true; let c = null; try { c = test ? { tier: 3, effect: "holo", name: "El admin", owned: true, photo_path: path, thumb_path: path, edition: "Inocentes 2026" } : await keep(); } catch (e) { toast(e.message, true); return bye(); } souvenir(el, c, bye); };
  }
  if (st.left > 0) next(); else if (!test && !st.got) keep().then((c) => souvenir(frame("g28f end"), c, () => { $("#gift28")?.remove(); done?.(); })).catch((e) => { toast(e.message, true); done?.(); }); else done?.();
}
// La carta de recuerdo, esta de verdad: va al álbum
const keep = async () => { const c = await rpc("claim_surprise"); put({ ...get(), left: 0, got: true }); return c; };
function souvenir(el, c, bye) {
  $(".g28fin", el)?.remove(); $("canvas", el)?.remove(); el.insertAdjacentHTML("beforeend", `<canvas></canvas><div class="g28fin keep"><p>Esta sí es de verdad</p><div class="g28card">${cardHTML({ ...c, edition: c.edition || "Inocentes 2026" }, { full: true })}</div><h2>El admin</h2><p>Carta de recuerdo. Ya está en tu álbum.</p><button class="btn big">Guardar mi carta</button></div>`);
  loadPhotos(el); const fx = sparks($("canvas", el)), x = innerWidth / 2, y = innerHeight * 0.4; sound.reveal(5); fx.ring(x, y, "#4a9bff", 10); fx.burst(x, y, ["#4a9bff", "#fff", "#ffd21f"], 110, 1.3); const b = $(".keep .btn", el); b.focus({ preventScroll: true }); b.onclick = bye;
}
export const owed = () => { const g = get(); return g.left < 1 && !g.got; };
export const giftBanner = () => { const n = get().left; return n > 0 || owed() ? `<button class="g28banner" data-gift28><div class="g28mini">${boxArt("sol", cover)}</div><div><span>Regalo para todos</span><h2>${n ? `${n} sobres sin abrir` : "Recoge tu recuerdo"}</h2></div>${icon("next")}</button>` : ""; };

// ── Panel ──
export async function admin(el) {
  const c = await table(sb.from("settings").select("surprise_photo,surprise_until,general_cover").single()), on = c.surprise_until && new Date(c.surprise_until) > Date.now(), p = c.surprise_photo, save = (v) => table(sb.from("settings").update(v).eq("id", true));
  setCover(c.general_cover); if (!el.isConnected) return; const night = () => { const d = new Date(); d.setHours(24, 0, 0, 0); return d; };
  el.innerHTML = `<h2>Broma de los Inocentes</h2><p class="hint">A cada persona le salen 10 sobres amarillos de regalo, y dentro sale esta foto como «El admin», cada vez más. No da sobres ni monedas ni quita nada. Quien llega al final se queda la carta de recuerdo, «El admin», que solo ven en el álbum quienes la tienen. Se apaga sola a medianoche.</p>
    <div class="colrow"><div class="g28prev">${p ? `<img alt="" data-photo="${esc(p)}">` : icon("camera", "huge")}</div><div><h3>Foto de «El admin»</h3><div class="acts"><label class="link">${p ? "Cambiar foto" : "Elegir foto"}<input type="file" accept="image/*"></label></div></div></div>
    <button class="btn line big" data-try ${p ? "" : "disabled"}>Ver la broma (solo tú)</button>
    ${on ? `<p class="g28on">Activa hasta medianoche</p><button class="btn big" data-off>Quitar la broma ahora</button>` : `<button class="btn big" data-on ${p ? "" : "disabled"}>Activar para todos</button><p class="hint">Les sale al entrar en la app. No se envía ninguna notificación.</p>`}`; loadPhotos(el);
  $("input", el).onchange = (e) => { const f = e.target.files[0]; if (f) run(null, async () => { const b = await createImageBitmap(f).catch(() => null); if (!b) return toast("Esa foto no se ha podido leer", true); const k = Math.max(600 / b.width, 800 / b.height), cv = document.createElement("canvas"); cv.width = 600; cv.height = 800; cv.getContext("2d").drawImage(b, (600 - b.width * k) / 2, (800 - b.height * k) / 2, b.width * k, b.height * k); const blob = await new Promise((r) => cv.toBlob(r, "image/jpeg", 0.86)), path = `avisos/${crypto.randomUUID()}`; await upload(path, blob); await save({ surprise_photo: path }); if (p) removeFiles([p]).catch(() => {}); toast("Foto guardada"); await admin(el); }); };
  $("[data-try]", el).onclick = () => announce(p, null, true);
  $("[data-on]", el)?.addEventListener("click", async (e) => { const b = e.currentTarget; if (await ask("¿Activar la broma?", "Le saldrá a todo el grupo al entrar en la app, hasta medianoche.", "Activar")) run(b, async () => { await save({ surprise_until: night().toISOString() }); toast("Broma activada"); await admin(el); }); });
  $("[data-off]", el)?.addEventListener("click", (e) => run(e.currentTarget, async () => { await save({ surprise_until: null }); toast("Broma quitada"); await admin(el); }));
}
