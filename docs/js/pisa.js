// Pisa Alpargatas: caen notas al ritmo de la canción y hay que pisarlas a tiempo. Las canciones las pone solo el administrador.
import { rpc, sb, photo, upload, removeFiles } from "./api.js";
import { $, $$, esc, fmt, icon, ava, filePick, loadPhotos, toast, run, sheet, sound, music, calm } from "./ui.js";

const W = 360, H = 640, LINE = 520, LANE = 90, LEAD = 2.2, DIFF = { e: ["Fácil", 1.75], n: ["Normal", 1.35], h: ["Difícil", 1.05] };   // segundos que tarda en caer
const GRAPE = [["#b45cff", "#5b1fa0"], ["#ffd24a", "#9c6a0a"], ["#ff5f7a", "#8f1230"], ["#5fe08a", "#12713a"]], CLOTH = ["#8a3fd6", "#e0a020", "#d6304f", "#1f9d5c"];
const time = (s) => `${Math.floor(s / 60)}:${String(Math.round(s % 60)).padStart(2, "0")}`;
const offset = { get: () => { try { return parseInt(localStorage.getItem("pisa-ms")) || 0; } catch { return 0; } }, set: (v) => { try { localStorage.setItem("pisa-ms", v); } catch {} } };
const tapes = new Map();
async function tape(path) {   // audio ya listo para sonar
  if (tapes.has(path)) return tapes.get(path);
  const p = (async () => { let data; const r = await sb.storage.from("canciones").download(path); if (r.error) throw new Error("No se ha podido cargar la canción."); data = await r.data.arrayBuffer(); return music.context().decodeAudioData(data); })();
  tapes.set(path, p); p.catch(() => tapes.delete(path)); if (tapes.size > 3) tapes.delete(tapes.keys().next().value); return p;
}
// Nota por lo que se saca de cada pisada: 100 es clavarlas todas; el multiplicador ayuda a subir
const grade = (s, n) => { const k = s / Math.max(1, n); return k >= 115 ? "S" : k >= 90 ? "A" : k >= 70 ? "B" : k >= 45 ? "C" : "D"; };
const STREAK = 15, BOOST = 8, REST = 12;   // racha para el x2, segundos que dura y segundos hasta poder repetirlo

// ── El juego. Devuelve {score, combo, hits, total} o null si se abandona ──
export function stomp(host, { buf, secs, notes, diff, bpm }) {
  return new Promise((done) => {
    const ac = music.context(), cv = document.createElement("canvas"); cv.setAttribute("aria-label", "Pisa Alpargatas"); host.innerHTML = `<div class="phud"><div><b data-s>0</b><span data-a></span></div><i class="pline"><i></i></i><button class="x" data-x aria-label="Dejar la canción">${icon("close")}</button></div><div class="mult"><b></b><span><i></i></span></div>`; host.prepend(cv); const mult = $(".mult", host);
    const g = cv.getContext("2d"), fall = DIFF[diff][1], list = notes.map(([ms, l]) => ({ t: ms / 1000, l, s: 0 })), press = [0, 0, 0, 0], drops = [], total = list.length; let combo = 0, top = 0, pts = 0, run2 = 0, hot = -99, cold = -99, sum = 0, hits = 0, word = null, alive = true, i0 = 0, pulse = 0;
    const fit = () => { const d = Math.min(2, devicePixelRatio); cv.width = cv.clientWidth * d; cv.height = cv.clientHeight * d; }; fit(); const ro = new ResizeObserver(fit); ro.observe(cv);
    const src = ac.createBufferSource(), vol = ac.createGain(); src.buffer = buf; vol.gain.value = Math.max(0.25, music.gain(0.8)); src.connect(vol).connect(ac.destination); const t0 = ac.currentTime + LEAD; src.start(t0, 0, secs + 0.4);
    const lag = ac.outputLatency || ac.baseLatency || 0, now = () => ac.currentTime - t0 - lag - offset.get() / 1000;
    const say = (w, c) => (word = { w, c, l: 1 }), nS = $("[data-s]", host), nA = $("[data-a]", host), bar = $(".pline i", host);
    const splash = (l, c, n) => { if (calm()) return; for (let i = 0; i < n; i++) drops.push({ x: 45 + l * LANE, y: LINE, vx: (Math.random() - 0.5) * 9, vy: -3 - Math.random() * 7, r: 2 + Math.random() * 5, c, l: 1 }); };
    const miss = () => { combo = 0; run2 = 0; say("Se escapó", "#ff8a7a"); nA.textContent = ""; };
    function tap(l) {
      if (!alive) return; press[l] = 1; const t = now(); let hit = null; for (let i = i0; i < list.length && list[i].t < t + 0.16; i++) { const n = list[i]; if (!n.s && n.l === l && Math.abs(n.t - t) <= 0.145 && (!hit || Math.abs(n.t - t) < Math.abs(hit.t - t))) hit = n; }
      if (!hit) return; const d = Math.abs(hit.t - t), q = d <= 0.05 ? 1 : d <= 0.095 ? 0.65 : 0.35; hit.s = 1; hits++; combo++; top = Math.max(top, combo); pts += q; pulse = 1; const x2 = t < hot; sum += Math.round(100 * q) * (x2 ? 2 : 1);
      if (!x2 && t >= cold && ++run2 >= STREAK) { run2 = 0; hot = t + BOOST; cold = hot + REST; say("¡Puntos x2!", "#7dffb0"); sound.sweep(300, 1400, 0.3, 0.14, "triangle"); navigator.vibrate?.([30, 40, 30]); splash(l, "#7dffb0", 26); nS.textContent = fmt(sum); nA.textContent = `×${combo}`; return; }
      say(q === 1 ? "¡Perfecto!" : q > 0.5 ? "Bien" : "Por los pelos", q === 1 ? "#ffe08a" : q > 0.5 ? "#a8ffcb" : "#d5c8ea"); splash(l, GRAPE[l][0], q === 1 ? 16 : 8); navigator.vibrate?.(q === 1 ? 12 : 6); nS.textContent = fmt(score()); nA.textContent = combo > 4 ? `×${combo}` : "";
    }
    const score = () => sum;
    const lane = (e) => { const r = cv.getBoundingClientRect(); return Math.max(0, Math.min(3, Math.floor(((e.clientX - r.left) / r.width) * 4))); };
    const down = (e) => { e.preventDefault(); tap(lane(e)); }, key = (e) => { const l = ["KeyD", "KeyF", "KeyJ", "KeyK"].indexOf(e.code); if (l >= 0 && !e.repeat) tap(l); if (e.key === "Escape") end(null); }, hide = () => document.hidden && end(null);
    cv.addEventListener("pointerdown", down); addEventListener("keydown", key); document.addEventListener("visibilitychange", hide); $("[data-x]", host).onclick = () => end(null);
    function end(r) { if (!alive) return; alive = false; try { src.stop(); } catch {} ro.disconnect(); removeEventListener("keydown", key); document.removeEventListener("visibilitychange", hide); done(r); }
    // Notas, alpargatas y tablado
    const note = (x, y, l, z) => { const k = (cv.width / W) / (cv.height / H); const [a, b] = GRAPE[l]; g.beginPath(); g.ellipse(x, y, z, z * k, 0, 0, 7); g.fillStyle = b; g.fill(); g.beginPath(); g.ellipse(x, y, z - 4, (z - 4) * k, 0, 0, 7); g.fillStyle = a; g.fill(); g.lineWidth = 2.5; g.strokeStyle = "#fff"; g.beginPath(); g.ellipse(x, y, z, z * k, 0, 0, 7); g.stroke(); };
    const shoe = (l, p) => { const x = 45 + l * LANE, y = LINE + 16 + p * 9; g.save(); g.translate(x, y); g.scale(1 + p * 0.12, 1 - p * 0.14); g.rotate((l < 2 ? -1 : 1) * 0.07); if (l % 2) g.scale(-1, 1);
      const sole = (k) => { g.beginPath(); g.ellipse(0, -14, 23 * k, 32 * k, 0, 0, 7); g.ellipse(2, 26, 18 * k, 24 * k, 0, 0, 7); }; g.fillStyle = "#0006"; g.save(); g.translate(0, 7); sole(1.08); g.fill(); g.restore(); g.fillStyle = "#d9b573"; sole(1.1); g.fill(); g.setLineDash([4, 3]); g.strokeStyle = "#8f6a2e"; g.lineWidth = 2.5; sole(1.06); g.stroke(); g.setLineDash([]); g.fillStyle = CLOTH[l]; sole(0.88); g.fill(); g.fillStyle = "#1a1022"; g.beginPath(); g.ellipse(2, 23, 12, 17, 0, 0, 7); g.fill(); g.strokeStyle = "#ffffff66"; g.lineWidth = 1.6; g.beginPath(); g.moveTo(-13, -26); g.quadraticCurveTo(0, -36, 13, -26); g.stroke(); g.restore(); };
    let last = performance.now();
    (function loop() {
      if (!alive) return; if (!cv.isConnected) return end(null); requestAnimationFrame(loop); const t = now(), n1 = performance.now(), dt = Math.min(3, (n1 - last) / 16.7); last = n1;
      while (i0 < list.length && (list[i0].s || list[i0].t < t - 0.15)) { if (!list[i0].s) { list[i0].s = 2; miss(); } i0++; }
      const cw = cv.width, ch = cv.height; g.setTransform(cw / W, 0, 0, ch / H, 0, 0); const sky = g.createLinearGradient(0, 0, 0, H); sky.addColorStop(0, "#150a2a"); sky.addColorStop(0.75, "#3a1140"); sky.addColorStop(1, "#1a0713"); g.fillStyle = sky; g.fillRect(0, 0, W, H);
      const bt = Math.max(0, 1 - ((((t * bpm) / 60) % 1) + 1) % 1 * 1.6); for (let l = 0; l < 4; l++) { g.fillStyle = l % 2 ? "#ffffff0a" : "#ffffff05"; g.fillRect(l * LANE, 0, LANE, H); if (press[l] > 0.02) { const s = g.createLinearGradient(0, LINE, 0, 120); s.addColorStop(0, `${GRAPE[l][0]}${Math.round(press[l] * 110).toString(16).padStart(2, "0")}`); s.addColorStop(1, `${GRAPE[l][0]}00`); g.fillStyle = s; g.fillRect(l * LANE, 100, LANE, LINE - 100); } }
      g.strokeStyle = "#ffffff1f"; g.lineWidth = 1.5; for (let l = 1; l < 4; l++) { g.beginPath(); g.moveTo(l * LANE, 0); g.lineTo(l * LANE, H); g.stroke(); }
      g.fillStyle = "#6b3f1c"; g.fillRect(0, LINE + 58, W, H); g.fillStyle = "#8a5526"; for (let i = 0; i < 9; i++) g.fillRect(i * 41, LINE + 58, 38, H); g.fillStyle = "#c9973a"; g.fillRect(0, LINE + 70, W, 7);
      g.fillStyle = `rgba(255,224,138,${0.3 + bt * 0.5})`; g.fillRect(0, LINE - 2, W, 3); for (let l = 0; l < 4; l++) { g.strokeStyle = `${GRAPE[l][0]}aa`; g.lineWidth = 2; g.beginPath(); g.ellipse(45 + l * LANE, LINE, 31 + bt * 3, 15, 0, 0, 7); g.stroke(); shoe(l, press[l]); press[l] = Math.max(0, press[l] - 0.09 * dt); }
      for (let i = i0; i < list.length; i++) { const n = list[i], k = (n.t - t) / fall; if (k > 1.02) break; if (n.s === 1) continue; const y = LINE - k * (LINE + 30); note(45 + n.l * LANE, y, n.l, 25); }
      for (const d of drops) { d.x += d.vx * dt; d.y += d.vy * dt; d.vy += 0.5 * dt; d.l -= 0.03 * dt; g.globalAlpha = Math.max(0, d.l); g.fillStyle = d.c; g.beginPath(); g.arc(d.x, d.y, d.r, 0, 7); g.fill(); } g.globalAlpha = 1; for (let i = drops.length - 1; i >= 0; i--) if (drops[i].l <= 0) drops.splice(i, 1);
      if (word && word.l > 0) { g.globalAlpha = Math.min(1, word.l * 2); g.fillStyle = word.c; g.font = `${28 + pulse * 5}px Marcellus, serif`; g.textAlign = "center"; g.shadowColor = "#000"; g.shadowBlur = 8; g.fillText(word.w, W / 2, 400); g.shadowBlur = 0; g.globalAlpha = 1; word.l -= 0.022 * dt; } pulse *= 0.85;
      if (t < hot) { const k = (hot - t) / BOOST; g.strokeStyle = "#7dffb0"; g.lineWidth = 7; g.globalAlpha = 0.55 + Math.sin(t * 12) * 0.25; g.strokeRect(3.5, 3.5, W - 7, H - 7); g.globalAlpha = 1; }
      const mk = t < hot ? `x2 ${Math.ceil(hot - t)} s` : t < cold ? `Cargando ${Math.ceil(cold - t)} s` : `${run2} de ${STREAK}`, mw = t < hot ? (hot - t) / BOOST : t < cold ? 1 - (cold - t) / REST : run2 / STREAK; if (mk !== mult.t) { mult.t = mk; mult.className = `mult ${t < hot ? "on" : t < cold ? "off" : ""}`; $("b", mult).textContent = mk; } $("i", mult).style.width = `${100 * mw}%`;
      if (t < 0) { g.fillStyle = "#fff"; g.font = "64px Marcellus, serif"; g.textAlign = "center"; g.fillText(t < -1.4 ? "3" : t < -0.7 ? "2" : "1", W / 2, 260); }
      bar.style.width = `${Math.max(0, Math.min(100, (100 * t) / secs))}%`; if (t > secs) end({ score: score(), combo: top, hits, total });
    })();
  });
}

const stage = () => { const el = document.createElement("div"); el.className = "play pisa"; el.setAttribute("role", "dialog"); el.setAttribute("aria-modal", "true"); el.setAttribute("aria-label", "Pisa Alpargatas"); $("#overlay").append(el); music.hold = true; music.stop(); return el; };
const drop = (el) => { el.remove(); music.hold = false; music.play(); };

// Ajuste: suenan golpes y se mide cuánto se adelanta o retrasa cada uno
export function tune() {
  const s = sheet(`<h2>Ajustar el ritmo</h2><p>Algunos móviles y sobre todo los cascos sin cable hacen que el sonido llegue tarde. Toca el botón a la vez que oyes cada golpe, 8 veces.</p><button class="tunebtn" data-t>Empezar</button><p class="hint" data-r aria-live="polite">Ajuste actual: ${offset.get()} ms</p><div class="row"><button class="btn line" data-z>Volver a 0</button><button class="btn" data-ok>Listo</button></div>`, { onclose: () => { on = false; music.hold = false; music.play(); } });
  let on = false, t0 = 0, got = []; const b = $("[data-t]", s), r = $("[data-r]", s), gap = 0.6; music.hold = true; music.stop();
  b.addEventListener("pointerdown", (e) => { e.preventDefault(); const ac = music.context();
    if (!on) { on = true; got = []; t0 = ac.currentTime + 0.9; for (let i = 0; i < 12; i++) sound.tone(i % 4 ? 660 : 990, t0 - ac.currentTime + i * gap, 0.08, 0.5, "square"); b.textContent = "Toca al ritmo"; r.textContent = "Escucha y toca"; return; }
    const lag = ac.outputLatency || ac.baseLatency || 0, x = ac.currentTime - t0 - lag, d = x - Math.round(x / gap) * gap; if (x < -0.3) return; got.push(d); b.textContent = `${got.length} de 8`; b.animate([{ transform: "scale(.93)" }, { transform: "none" }], 140);
    if (got.length >= 8) { on = false; const m = [...got].sort((a, c) => a - c).slice(2, 6).reduce((a, c) => a + c, 0) / 4, ms = Math.max(-250, Math.min(350, Math.round(m * 1000))); offset.set(ms); r.textContent = `Ajustado: ${ms} ms`; b.textContent = "Repetir"; } });
  $("[data-z]", s).onclick = () => { offset.set(0); r.textContent = "Ajuste actual: 0 ms"; }; $("[data-ok]", s).onclick = () => s.close();
}
function tutorial(go) {
  const s = sheet(`<h2>Cómo se juega</h2><ol class="how"><li>Las notas caen por cuatro carriles al ritmo de la canción.</li><li>Toca el carril justo cuando la nota llegue a la alpargata. Clavarla da 100 puntos.</li><li>Con 15 aciertos seguidos, todo vale el doble durante 8 segundos. Luego hay que esperar 12 para volver a cargarlo.</li></ol><p class="hint">Mejor con el sonido puesto. Si notas que las notas van a destiempo, usa «Ajustar el ritmo».</p><button class="btn big">A pisar</button>`); $(".btn", s).onclick = () => { s.close(); setTimeout(go, 300); };
}

let diff = "e"; try { diff = localStorage.getItem("pisa-d") || "e"; } catch {}
export async function pisa(app, me, { refresh, route, head }) {
  app.innerHTML = `${head("Pisa Alpargatas", "#/juegos")}<div class="load"></div>`; const songs = await rpc("songs_home");
  const paint = () => {
    app.innerHTML = `${head("Pisa Alpargatas", "#/juegos")}<div class="seg" role="group" aria-label="Dificultad">${Object.entries(DIFF).map(([k, [n]]) => `<button data-d="${k}" ${k === diff ? 'aria-current="page"' : ""}>${n}</button>`).join("")}</div>
      <div class="songs">${songs.map((s) => { const b = s.best[diff], top = s.top[diff] || [], p = top.findIndex((x) => x.me); return `<article class="song ${s.mine ? "" : "locked"}"><div class="scov">${s.cover ? `<img alt="" data-photo="${esc(s.cover)}">` : disc(s.name)}</div><div><h2>${esc(s.name)}</h2><p>${time(s.secs)}, ${s.notes[diff]} notas</p><p class="recs">${b ? `Tu récord: <b>${fmt(b.score)}</b> <em class="gr g${grade(b.score, s.notes[diff])}">${grade(b.score, s.notes[diff])}</em>${p >= 0 ? `, ${p + 1}.º del grupo` : ""}` : s.mine ? "Aún no la has pisado" : s.unlock === "shop" ? "Sale en la tienda, con bits" : "Solo se consigue como premio"}</p>${top[0] && !top[0].me ? `<p class="recs">La mejor: ${esc(top[0].who)}, ${fmt(top[0].score)}</p>` : ""}</div>${s.mine ? `<button class="btn round" data-p="${s.id}" aria-label="Jugar ${esc(s.name)}">${icon("play")}</button>` : `<span class="lock">${icon("shield")}</span>`}</article>`; }).join("") || `<div class="empty">${icon("music", "huge")}<h2>Aún no hay canciones</h2><p>${me.role === "admin" ? "Añade la primera desde el panel. Será la que tengan todos de serie." : "El administrador las irá añadiendo. Te esperamos aquí."}</p>${me.role === "admin" ? `<a class="btn" href="#/panel/canciones">Añadir canción</a>` : ""}</div>`}</div>
      <button class="btn line" data-tune>${icon("sound")} Ajustar el ritmo</button><p class="hint mid">Da bits, como los demás juegos, y cuenta para el objetivo del grupo.</p>`;
    loadPhotos(app);
    $$("[data-d]").forEach((b) => (b.onclick = () => { diff = b.dataset.d; try { localStorage.setItem("pisa-d", diff); } catch {} paint(); }));
    $$("[data-p]").forEach((b) => (b.onclick = () => { let seen; try { seen = localStorage.getItem("pisa"); localStorage.setItem("pisa", "1"); } catch {} music.context(); const go = () => session(songs.find((s) => s.id === b.dataset.p)); seen ? go() : tutorial(go); }));
    $("[data-tune]").onclick = tune;
  };
  async function session(s) {
    const el = stage(); let dirty = false; const close = async () => { drop(el); if (dirty) await refresh().catch(() => {}); route(); };
    const round = async () => {
      el.innerHTML = `<div class="gm"><h1>${esc(s.name)}</h1><p>${DIFF[diff][0]}</p><div class="load"></div></div>`; let r, buf;
      try { r = await rpc("start_song", { p_song: s.id, p_diff: diff }); buf = await tape(r.audio); } catch (e) { toast(e.message, true); return close(); }
      if (!el.isConnected) return; const res = await stomp(el, { buf, secs: +r.secs, notes: r.notes, diff, bpm: +r.bpm }); if (!res) return close();
      let k = null, why = ""; try { k = await rpc("finish_song", { p_run: r.run, p_score: res.score, p_combo: res.combo }); dirty = true; } catch (e) { why = e.message; }
      const gr = grade(res.score, res.total), box = document.createElement("div"); box.className = `end ${k?.record ? "rec" : ""}`;
      box.innerHTML = `<div class="gm"><p class="gm-tag">${k?.record ? "¡Nuevo récord!" : why ? esc(why) : esc(s.name)}</p><b class="total">${fmt(res.score)}</b><p class="bigg g${gr}">${gr}</p><div class="res"><div><span>Pisadas</span><b>${res.hits}</b><small>de ${res.total}</small></div><div><span>Racha</span><b>${res.combo}</b><small>seguidas</small></div>${k ? `<div><span>Bits</span><b class="bitc">${k.bits ? `+${k.bits}` : "0"}</b><small>${k.bits_today >= k.bits_day ? "Tope de hoy" : k.valid === false ? "Acierta alguna más" : `${k.bits_today} de ${k.bits_day}`}</small></div>` : ""}</div><button class="btn big" data-again>${icon("replay")} Otra vez</button><button class="link" data-out>Salir</button></div>`;
      el.append(box); sound.reveal(k?.record ? 5 : res.score > res.total * 80 ? 4 : 2); $("[data-again]", box).onclick = round; $("[data-out]", box).onclick = close;
    };
    round();
  }
  paint();
}
export const disc = (name) => { let h = 0; for (const c of name) h = (h * 31 + c.charCodeAt(0)) % 360; return `<div class="disc" style="--h:${h}"><i></i>${icon("music")}</div>`; };
export const pisaArt = () => `<svg viewBox="0 0 92 84" aria-hidden="true"><g transform="translate(28 46)rotate(-14)"><ellipse cy="-9" rx="14" ry="20" fill="#d9b573"/><ellipse cx="1" cy="16" rx="11" ry="15" fill="#d9b573"/><ellipse cy="-9" rx="11" ry="17" fill="#d6304f"/><ellipse cx="1" cy="15" rx="8.500" ry="12" fill="#d6304f"/><ellipse cx="1" cy="14" rx="6" ry="9" fill="#1a1022"/></g><g transform="translate(66 40)">${[[-8, -6], [0, -8], [8, -6], [-4, 2], [4, 2], [0, 9]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="6.500" fill="#b45cff" stroke="#5b1fa0" stroke-width="1.500"/>`).join("")}<path d="M0 -13q2 -6 7 -7" stroke="#5fae4e" stroke-width="3" fill="none"/></g></svg>`;

// ── Panel ──
const HOW = { shop: "Se compra con bits en la tienda", prize: "Solo como premio" };
export async function admin(el) {
  el.innerHTML = `<div class="load"></div>`; const list = await rpc("admin_songs"), again = () => admin(el);
  el.innerHTML = `<label class="btn big">${icon("plus")} Añadir canción<input type="file" accept="audio/*" data-new></label><p class="hint">Eliges el audio y la app saca las notas sola. Se juega la canción entera. En el juego y en la tienda solo salen las que añadas aquí. Usa solo música que podáis usar.</p>${list.length ? `<label>Canción de serie, la que tienen todos<select data-base>${list.filter((s) => s.active).map((s) => `<option value="${s.id}" ${s.base ? "selected" : ""}>${esc(s.name)}</option>`).join("")}</select></label>` : ""}
    ${list.map((s) => `<div class="line" data-s="${s.id}"><div class="scov sm">${s.cover ? `<img alt="" data-photo="${esc(s.cover)}">` : disc(s.name)}</div><div><b>${esc(s.name)}</b><span>${s.base ? "De serie para todos" : s.active ? HOW[s.unlock] : "Escondida"}. ${time(s.secs)}, ${s.plays} ${s.plays === 1 ? "partida" : "partidas"}</span></div><button class="link">Cambiar</button></div>`).join("")}`;
  loadPhotos(el);
  const base = $("[data-base]", el); if (base) base.onchange = () => run(null, async () => { const s = list.find((x) => x.id === base.value); await rpc("save_song", { p_song: { id: s.id, name: s.name, unlock: s.unlock, price: s.price, active: s.active, base: true } }); toast(`${s.name} es ahora la canción de serie`); await again(); });
  const fields = (s = {}) => `<label>Nombre<input name="nm" maxlength="40" value="${esc(s.name || "")}" required autocomplete="off"></label>${filePick("im", "Elegir imagen (opcional)")}<label>Cómo se consigue<select name="un">${Object.entries(HOW).map(([k, v]) => `<option value="${k}" ${k === s.unlock ? "selected" : ""}>${v}</option>`).join("")}</select></label><label data-pr ${s.unlock === "prize" ? "hidden" : ""}>Precio en bits<input name="pr" type="number" min="60" max="200" value="${s.price || 100}"></label>`;
  const bind = (f) => (f.un.onchange = () => ($("[data-pr]", f).hidden = f.un.value !== "shop"));
  const cover = async (f) => { const file = f.im.files[0]; if (!file) return null; const bmp = await createImageBitmap(file).catch(() => null); if (!bmp) throw new Error("Esa imagen no se ha podido leer."); const c = document.createElement("canvas"), n = Math.min(bmp.width, bmp.height); c.width = c.height = 400; c.getContext("2d").drawImage(bmp, (bmp.width - n) / 2, (bmp.height - n) / 2, n, n, 0, 0, 400, 400); const path = `sobres/${crypto.randomUUID()}`; await upload(path, await new Promise((r) => c.toBlob(r, "image/jpeg", 0.86))); return path; };
  $$("[data-s]", el).forEach((d) => ($("button", d).onclick = () => {
    const s = list.find((x) => x.id === d.dataset.s), h = sheet(`<h2>${esc(s.name)}</h2><form>${fields(s)}<label class="tick"><input type="checkbox" name="on" ${s.active ? "checked" : ""}>Se puede jugar</label><button class="btn big">Guardar</button></form>`), f = $("form", h); bind(f);
    f.onsubmit = (e) => { e.preventDefault(); run($(".btn", f), async () => { await rpc("save_song", { p_song: { id: s.id, name: f.nm.value.trim(), unlock: f.un.value, price: +f.pr.value, active: f.on.checked, cover: await cover(f) } }); h.close(); toast("Guardado"); await again(); }); };
  }));
  $("[data-new]", el).onchange = (e) => { const file = e.target.files[0]; e.target.value = ""; if (file) run(null, () => prepare(file)); };
  async function prepare(file) {
    if (file.size > 15e6) return toast("Pesa demasiado. Máximo 15 MB: prueba en MP3.", true); toast("Escuchando la canción");
    let buf; try { buf = await music.context().decodeAudioData(await file.arrayBuffer()); } catch { return toast("Ese audio no se ha podido leer. Prueba en MP3.", true); }
    const { listen, chart } = await import("./chart.js"), max = Math.floor(buf.duration); if (max < 15 || max > 600) return toast(max < 15 ? "Es muy corta: hacen falta 15 segundos" : "Es muy larga: 10 minutos como mucho", true);
    const h = sheet(`<h2>Canción nueva</h2><form><button type="button" class="btn line" data-try>${icon("play")} Probarla</button><p class="hint" data-info>Dura ${time(buf.duration)}. Se juega entera.</p>${fields()}<button class="btn big">Publicar canción</button></form>`), f = $("form", h); f.nm.value = file.name.replace(/\.[^.]+$/, "").slice(0, 40); bind(f); let made = null;
    const make = async () => { if (!made) { const l = Math.floor(buf.duration * 10) / 10; made = { secs: l, ...chart(await listen(buf, 0, l)) }; const c = made.charts; $("[data-info]", h).textContent = `Dura ${time(l)}. ${c.e.length}, ${c.n.length} y ${c.h.length} notas en fácil, normal y difícil.`; } return made; };
    $("[data-try]", h).onclick = (e) => run(e.currentTarget, async () => { const m = await make(), el2 = stage(); await stomp(el2, { buf, secs: Math.min(25, m.secs), notes: m.charts.n.filter((x) => x[0] < 24000), diff: "n", bpm: m.bpm }); drop(el2); });
    f.onsubmit = (e) => { e.preventDefault(); run($(".btn.big", f), async () => {
      const m = await make(), path = crypto.randomUUID(), type = /wav/.test(file.type) ? "audio/wav" : /mp4|m4a|aac/.test(file.type) ? "audio/mp4" : /ogg/.test(file.type) ? "audio/ogg" : /webm/.test(file.type) ? "audio/webm" : "audio/mpeg"; const { error } = await sb.storage.from("canciones").upload(path, file, { contentType: type, cacheControl: "31536000" }); if (error) throw new Error("No se ha podido subir la canción.");
      const cov = await cover(f); try { await rpc("save_song", { p_song: { name: f.nm.value.trim(), audio: path, cover: cov, secs: m.secs, bpm: m.bpm, charts: m.charts, unlock: f.un.value, price: +f.pr.value } }); } catch (er) { await sb.storage.from("canciones").remove([path]); if (cov) await removeFiles([cov]).catch(() => {}); throw er; }
      h.close(); toast("Canción publicada"); await again();
    }); };
  }
}
