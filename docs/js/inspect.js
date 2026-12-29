// Vista de una carta: se gira con el dedo, brilla, suena y se puede descargar con su marco.
import { rpc, photo } from "./api.js";
import { $, esc, fmt, icon, crown, cardHTML, backHTML, glowHTML, colNames, ava, label, loadPhotos, toast, run, sheet, sound, calm, wait, seekers } from "./ui.js";
import { sparks } from "./pack.js";
import { FX_COLOR } from "./fx.js";

const day = (d) => new Date(d).toLocaleDateString("es-ES", { day: "numeric", month: "long", year: "numeric" });

// Giro libre: arrastrar de lado da la vuelta, soltar la deja en la cara más cercana y tocar la voltea
export function spin(host, { intro = 0, onFlip } = {}) {
  const box = $(".flip3", host), front = $(".card", box); let yaw = intro, goal = 0, pitch = 0, gp = 0, vel = 0, grab = null, face = 0, t0 = performance.now();
  const one = (v) => Math.max(-1, Math.min(1, v));
  const flip = () => { goal += 180; };
  host.addEventListener("pointerdown", (e) => { grab = { id: e.pointerId, x: e.clientX, y: e.clientY, yaw, pitch, at: e.timeStamp, far: 0, lx: e.clientX, lt: e.timeStamp }; vel = 0; try { host.setPointerCapture(e.pointerId); } catch {} });
  host.addEventListener("pointermove", (e) => {
    if (!grab || e.pointerId !== grab.id) return; const dx = e.clientX - grab.x, dy = e.clientY - grab.y; grab.far = Math.max(grab.far, Math.hypot(dx, dy));
    goal = grab.yaw + dx * 0.62; gp = Math.max(-24, Math.min(24, grab.pitch - dy * 0.22)); const dt = Math.max(1, e.timeStamp - grab.lt); vel = ((e.clientX - grab.lx) / dt) * 90; grab.lx = e.clientX; grab.lt = e.timeStamp;
  });
  const up = (e) => { if (!grab || e.pointerId !== grab.id) return; const tap = grab.far < 8 && e.timeStamp - grab.at < 400 && e.type === "pointerup"; const start = Math.round(grab.yaw / 180) * 180; grab = null; gp = 0; tap ? (goal = start, flip()) : (goal = Math.round((goal + Math.max(-150, Math.min(150, vel))) / 180) * 180); };
  host.addEventListener("pointerup", up); host.addEventListener("pointercancel", up);
  for (const n of ["touchstart", "touchmove"]) host.addEventListener(n, (e) => { e.stopPropagation(); if (e.cancelable) e.preventDefault(); }, { passive: false });
  host.addEventListener("keydown", (e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); flip(); } });
  (function loop(now) {
    if (!host.isConnected) return; requestAnimationFrame(loop);
    const s = (now - t0) / 1000, still = calm(), idle = grab || still ? 0 : 1, k = grab ? 0.35 : still ? 1 : 0.1;
    yaw += (goal - yaw) * k; pitch += (gp - pitch) * k;
    const a = yaw + idle * Math.sin(s * 0.9) * 7, b = pitch + idle * Math.cos(s * 0.65) * 4, near = Math.round(a / 180), off = a - near * 180;
    box.style.transform = `rotateX(${b.toFixed(2)}deg) rotateY(${a.toFixed(2)}deg)`;
    for (const c of box.children) { c.style.setProperty("--x", one(off / 22).toFixed(3)); c.style.setProperty("--y", one(-b / 18).toFixed(3)); c.style.setProperty("--m", Math.min(1, Math.hypot(off / 26, b / 22)).toFixed(3)); }
    const f = ((near % 2) + 2) % 2; if (f !== face) { face = f; onFlip?.(f); }
  })(t0);
  return { flip };
}

// Brillo, chispas y sonido al enseñar una carta: cuanto más rara, más espectáculo
const SHOW = { 1: [0, 10, 0.5], 2: [1, 22, 0.6], 3: [1, 38, 0.8], 4: [2, 60, 1], 5: [3, 90, 1.2], 6: [4, 130, 1.5], 7: [5, 150, 1.6], 8: [4, 110, 1.3], 9: [5, 150, 1.5] };
const AURA = { 1: ["#dfe4ea"], 2: ["#3ddc7f", "#c8ffe0"], 3: ["#4a9bff", "#cfe6ff"], 4: ["#b56bff", "#f0dcff", "#7a3cff"], 5: ["#ffcf57", "#fff3c0", "#ff9a3c"], 6: ["#ff3b3b", "#ffb0a0", "#ffcf57"], 7: ["#ff5fd0", "#35c8ff", "#4dffb0", "#ffe45c", "#8a5cff"], 8: ["#ff2f55", "#d9a441", "#fff3c0"], 9: ["#ffffff", "#cfdcff", "#ffe6f2", "#d6fff2"] };
export function shine(s, host, c) {
  const t = c.market ? Math.max(5, c.tier) : c.tier, [lv, n, force] = SHOW[t], cols = c.market ? ["#7dffd8", "#c04dff", "#35c8ff"] : AURA[t], still = calm();
  host.insertAdjacentHTML("afterbegin", `<div class="aura a${lv}" style="--a:${cols[0]};--b:${cols[1] || cols[0]};--d:${cols[2] || cols[0]}" aria-hidden="true"><i></i><i></i></div>`);
  sound.whoosh(); setTimeout(() => { if (!s.isConnected) return; sound.reveal(t === 8 ? 5 : t === 9 ? 7 : t); if (t >= 5) sound.boom(t >= 6 ? 0.7 : 0.3); if (c.market) sound.effect("negro"); else if (c.effect) sound.effect(c.effect); }, still ? 0 : 260);
  if (still) return; const cv = document.createElement("canvas"); cv.className = "ifx"; cv.setAttribute("aria-hidden", "true"); s.append(cv); const fx = sparks(cv), at = () => { const b = host.getBoundingClientRect(); return [b.left + b.width / 2, b.top + b.height / 2, b]; };
  setTimeout(() => { if (!s.isConnected) return; const [x, y] = at(); fx.burst(x, y, [...cols, "#fff"], n, force); if (lv > 0) fx.ring(x, y, cols[0], 4 + lv * 2); if (lv >= 3) { setTimeout(() => fx.ring(x, y, cols[1], 8), 140); fx.foil(x, y, lv * 8); navigator.vibrate?.(30 + lv * 12); } }, 380);
  // Las altas siguen soltando chispas mientras la miras
  if (lv >= 2) { const go = setInterval(() => { if (!s.isConnected || s.classList.contains("closing")) return clearInterval(go); if (document.hidden) return; const [, , b] = at(); fx.burst(b.left + Math.random() * b.width, b.top + Math.random() * b.height, cols, 2 + lv * 2, 0.35); }, 1500 - lv * 210); }
}

export function inspect(c, me, { spare = 0, done }) {
  const r = me.rarities.find((x) => x.tier === c.tier), high = c.tier >= 4, col = colNames.get(c.collection_id) || "";
  const s = sheet(`<div class="tilt spin3" tabindex="0" role="button" aria-label="${esc(c.name)}. Toca para darle la vuelta"><div class="flip3">${cardHTML(c, { full: true })}${backHTML()}</div>${glowHTML()}</div><p class="hint spinhint">Arrastra para girar. Toca para voltear</p>
    ${label(c, r.name)}<h2>${esc(c.name)}</h2>
    <dl class="ficha">${c.no ? `<div><dt>Número</dt><dd>${c.no}</dd></div>` : ""}${c.edition ? `<div><dt>Versión</dt><dd>${esc(c.edition)}</dd></div>` : ""}<div><dt>Colección</dt><dd>${esc(col)}</dd></div><div><dt>Copias</dt><dd>${c.tier === 8 ? "Una, de por vida" : c.copies === 1 ? "Una" : fmt(c.copies)}</dd></div><div data-x="added"><dt>Añadida</dt><dd>…</dd></div><div data-x="author"><dt>Autor</dt><dd>…</dd></div></dl>
    ${c.tier === 8 ? `<p class="with"></p>` : ""}<div class="row"><button class="btn line" data-dl>${icon("share")} Descargar</button>${c.copies > 1 && c.tier < 8 ? `<a class="btn line" href="#/intercambiar/nuevo">${icon("swap")} Cambiar</a>` : ""}</div>
    ${c.copies > 1 ? seekers(c.id).map((p) => `<a class="btn" href="#/intercambiar/nuevo/${p.id}/doy-${c.id}">${icon("swap")} ${esc(p.name)} la busca: cambiar</a>`).join("") : ""}
    ${spare ? `<button class="btn line" data-r>${icon("dust")} Convertir ${c.copies === 2 ? "la repetida" : "las repetidas"} en ${fmt(spare)} de polvo</button>` : ""}`, { cls: `detail insp t${c.tier}` });
  const host = $(".spin3", s), still = calm();
  spin(host, { intro: still ? 0 : high ? -360 : -90, onFlip: () => sound.slide(0.2) });
  shine(s, host, c);
  rpc("card_info", { p_card: c.id }).then((i) => { if (!s.isConnected) return; $('[data-x="added"] dd', s).textContent = day(i.added); const a = $('[data-x="author"]', s); i.author ? ($("dd", a).innerHTML = `<span class="who1">${ava(i.author)}${esc(i.author)}</span>`) : ($("dd", a).textContent = "Administrador"); (i.specials || []).forEach((x) => $(".ficha", s).insertAdjacentHTML("afterend", `<a class="speclink" href="#/reliquias/${x.id}">${icon("relic")}<span><b>${esc(x.edition || "Edición especial")}</b><small>${x.owned ? "Forjada" : "Existe una versión Magistral de esta carta"}</small></span>${icon("next")}</a>`)); loadPhotos(s); }).catch(() => { $('[data-x="added"]', s)?.remove(); $('[data-x="author"]', s)?.remove(); });
  if (c.tier === 8) rpc("bond_people", { p_card: c.id }).then((l) => { const p = $(".with", s); if (p) p.innerHTML = `<span>Estuvisteis</span>${l.map((x) => `<span class="who1">${ava(x.name)}${esc(x.name)}</span>`).join("")}`; loadPhotos(s); }).catch(() => {});
  $("[data-dl]", s).onclick = (e) => run(e.currentTarget, () => save(c, r.name, s));
  $("[data-r]", s)?.addEventListener("click", (e) => run(e.currentTarget, async () => { const g = await rpc("recycle", { p_card: c.id }); s.close(); toast(`+${fmt(g)} de polvo`); await done(); }));
}

const load = async (u) => { const i = new Image(); i.src = u; await i.decode(); return i; };
// La carta en una imagen: foto, brillo quieto de su efecto, marco y placa
export async function render(c, live) {
  const W = 900, H = 1200, cv = document.createElement("canvas"), g = cv.getContext("2d"); cv.width = W; cv.height = H;
  const u = await photo(c.photo_path); if (!u) throw new Error("foto"); const img = await load(u), x = W * 0.06, y = H * 0.045, w = W - 2 * x, h = H - 2 * y;
  const round = (a, b, m, n, r) => { g.beginPath(); g.roundRect ? g.roundRect(a, b, m, n, r) : g.rect(a, b, m, n); };
  round(0, 0, W, H, 72); g.save(); g.clip(); g.fillStyle = "#0b0b0d"; g.fillRect(0, 0, W, H);
  g.save(); round(x, y, w, h, 34); g.clip(); const k = Math.max(w / img.naturalWidth, h / img.naturalHeight); g.drawImage(img, x + (w - img.naturalWidth * k) / 2, y + (h - img.naturalHeight * k) / 2, img.naturalWidth * k, img.naturalHeight * k);
  if (c.market) { g.globalCompositeOperation = "difference"; g.fillStyle = "#fff"; g.fillRect(x, y, w, h); }
  const drawn = live && $("canvas.fx", live); if (drawn?.width) { g.globalCompositeOperation = "screen"; g.drawImage(drawn, x, y, w, h); }
  if (!drawn && (c.effect || c.market || c.tier >= 5)) {   // irisado suave en diagonal
    const tint = FX_COLOR[c.effect] || (c.market ? "#7dffd8" : c.tier === 6 ? "#ff8a7a" : "#ffe08a"), a = g.createLinearGradient(x, y, x + w, y + h);
    (["holo", "prisma", "arcoiris", "inversa", "cosmos"].includes(c.effect) || c.tier === 7 ? ["#ff4fc3", "#ffe45c", "#58ffa8", "#35d6ff", "#8a5cff", "#ff4fc3"] : ["#0000", tint, "#0000", "#ffffff", "#0000", tint]).forEach((q, i, l) => a.addColorStop(i / (l.length - 1), q));
    g.globalCompositeOperation = "overlay"; g.globalAlpha = 0.42; g.fillStyle = a; g.fillRect(x, y, w, h); g.globalAlpha = 1;
  }
  g.restore();
  const css = getComputedStyle(document.documentElement).getPropertyValue(`--frame-${c.tier}`).trim(), src = css.replace(/^url\((['"]?)([\s\S]*)\1\)$/, "$2").replace(/\\"/g, '"'), fr = document.createElement("canvas"), q = fr.getContext("2d"); fr.width = W; fr.height = H;
  if (src) { q.drawImage(await load(src), 0, 0, W, H); if (c.market) { q.globalCompositeOperation = "source-atop"; q.fillStyle = "#101815b0"; q.fillRect(0, 0, W, H); } g.drawImage(fr, 0, 0); }
  const n = c.edition || colNames.get(c.collection_id); if (n) { await document.fonts?.load("40px Marcellus").catch(() => {}); g.font = "40px Marcellus, serif"; const t = Math.min(560, g.measureText(n).width) + 90, py = H - 128, px = (W - t) / 2, hex = (d) => { g.beginPath(); [[30 - d, 0 + d], [t - 30 + d, 0 + d], [t - d * 1.6, 38], [t - 30 + d, 76 - d], [30 - d, 76 - d], [d * 1.6, 38]].forEach(([a, b], i) => g[i ? "lineTo" : "moveTo"](px + a, py + b)); g.closePath(); }; const gold = g.createLinearGradient(px, 0, px + t, 0); ["#8a6420", "#ffe9a8", "#c9973a", "#ffe9a8", "#8a6420"].forEach((v, i) => gold.addColorStop(i / 4, v)); hex(0); g.fillStyle = gold; g.fill(); hex(5); g.fillStyle = "#130b21"; g.fill(); g.fillStyle = "#fff6dd"; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText(n, W / 2, py + 40, 560); }
  g.restore(); return cv;
}
async function save(c, rarity, s) {
  let cv; try { cv = await render(c, $(".flip3 .card", s)); } catch { return toast("No se ha podido preparar la carta. Prueba otra vez.", true); }
  const b = await new Promise((r) => cv.toBlob(r, "image/png")), name = `${c.name.normalize("NFD").replace(/[^\w ]+/g, "").trim() || "carta"}.png`, file = new File([b], name, { type: "image/png" });
  if (/iPhone|iPad|Android/i.test(navigator.userAgent) && navigator.canShare?.({ files: [file] })) { try { return void (await navigator.share({ files: [file] })); } catch (e) { if (e.name === "AbortError") return; } }
  const a = document.createElement("a"); a.href = URL.createObjectURL(b); a.download = name; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 5000); toast("Carta descargada");
}
