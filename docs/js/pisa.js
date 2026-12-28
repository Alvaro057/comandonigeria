// Pisa Alpargatas: caen notas al ritmo de la canción y hay que pisarlas a tiempo. Las canciones las pone solo el administrador.
import { rpc, sb, photo, pull, upload, removeFiles } from "./api.js";
import { $, $$, esc, fmt, icon, ava, filePick, loadPhotos, toast, run, sheet, sound, music, calm } from "./ui.js";

const W = 360, LANE = 90, LEAD = 2.2, DIFF = { e: ["Fácil", 1.75], n: ["Normal", 1.35], h: ["Difícil", 1.05] };   // segundos que tarda en caer
// Teclado: cuatro teclas a elegir (D F J K de serie); las flechas y del 1 al 4 valen siempre. Se enseñan si hay ratón o en cuanto se usa una tecla
const EXTRA = { ArrowLeft: 0, ArrowDown: 1, ArrowUp: 2, ArrowRight: 3, Digit1: 0, Digit2: 1, Digit3: 2, Digit4: 3 }, SERIE = [["KeyD", "D"], ["KeyF", "F"], ["KeyJ", "J"], ["KeyK", "K"]], CAPS = [null, ["←", "↓", "↑", "→"], ["1", "2", "3", "4"]], desk = () => matchMedia("(hover: hover) and (pointer: fine)").matches;
const NAMED = { Space: "Esp", ArrowLeft: "←", ArrowDown: "↓", ArrowUp: "↑", ArrowRight: "→", ShiftLeft: "⇧", ShiftRight: "⇧", Tab: "Tab", Backspace: "⌫", Enter: "↵", ControlLeft: "Ctrl", ControlRight: "Ctrl", AltLeft: "Alt", AltRight: "Alt" };
let mine4 = SERIE; try { const k = JSON.parse(localStorage.getItem("pisa-teclas")); if (Array.isArray(k) && k.length === 4 && k.every((x) => typeof x?.[0] === "string" && typeof x[1] === "string")) mine4 = k; } catch {}
let caps = 0; const laneOf = (c) => { const l = mine4.findIndex((k) => k[0] === c); return l >= 0 ? l : EXTRA[c]; }, capOf = (c) => (mine4.some((k) => k[0] === c) ? 0 : c.startsWith("Arrow") ? 1 : 2), capText = (l) => (CAPS[caps] || mine4.map((k) => k[1]))[l];
const keysHTML = () => mine4.map((k) => `<kbd>${esc(k[1])}</kbd>`).join(" ");
// Asignar: tocas un hueco y pulsas la tecla. Si ya estaba en otro carril, se cambian
function assign(after) {
  let at = -1, now = mine4.map((k) => [...k]); const s = sheet(`<h2>Asignar teclas</h2><p>Elige un carril y pulsa la tecla que quieras.</p><div class="keys4" role="group" aria-label="Carriles"></div><p class="hint" data-r aria-live="polite"></p><div class="row"><button class="btn line" data-z>Las de serie</button><button class="btn" data-ok>Guardar</button></div>`, { onclose: () => document.removeEventListener("keydown", key, true) });
  const box = $(".keys4", s), say = $("[data-r]", s), paint = () => { box.innerHTML = now.map((k, i) => `<button data-k="${i}" class="${i === at ? "on" : ""}" aria-label="Carril ${i + 1}: ${esc(k[1])}">${i === at ? "?" : esc(k[1])}</button>`).join(""); $$("button", box).forEach((b) => (b.onclick = () => { at = +b.dataset.k; paint(); say.textContent = `Pulsa la tecla para el carril ${at + 1}`; })); };
  const key = (e) => { if (at < 0) return; e.preventDefault(); e.stopPropagation(); if (e.key === "Escape") { at = -1; say.textContent = ""; return paint(); } if (e.repeat || !e.code || /^(Meta|F\d|CapsLock|ContextMenu|Tab|Enter|Control|Alt)/.test(e.code)) return void (say.textContent = "Esa tecla no se puede usar. Prueba con otra."); const old = now.findIndex((k) => k[0] === e.code), nk = [e.code, NAMED[e.code] || (e.key.length === 1 ? e.key.toUpperCase() : e.code.replace(/^Key|^Digit|^Numpad/, "").slice(0, 3))]; if (old >= 0) now[old] = now[at]; now[at] = nk; at = at < 3 && old < 0 ? at + 1 : -1; paint(); say.textContent = at < 0 ? "Listo. Guarda para usarlas." : `Ahora el carril ${at + 1}`; };
  document.addEventListener("keydown", key, true); paint(); $("[data-z]", s).onclick = () => { now = SERIE.map((k) => [...k]); at = -1; say.textContent = ""; paint(); };
  $("[data-ok]", s).onclick = () => { mine4 = now; caps = 0; try { localStorage.setItem("pisa-teclas", JSON.stringify(now)); } catch {} s.close(); toast("Teclas guardadas"); after?.(); };
}
const time = (s) => `${Math.floor(s / 60)}:${String(Math.round(s % 60)).padStart(2, "0")}`;
const offset = { get: () => { try { return parseInt(localStorage.getItem("pisa-ms")) || 0; } catch { return 0; } }, set: (v) => { try { localStorage.setItem("pisa-ms", v); } catch {} } };
const tapes = new Map();
async function tape(path) {   // audio ya listo para sonar
  if (tapes.has(path)) return tapes.get(path);
  const p = (async () => { let data; const b = await pull("canciones", path); if (!b) throw new Error("No se ha podido cargar la canción."); data = await b.arrayBuffer(); return music.context().decodeAudioData(data); })();
  tapes.set(path, p); p.catch(() => tapes.delete(path)); if (tapes.size > 3) tapes.delete(tapes.keys().next().value); return p;
}
// Nota por lo que se saca de cada pisada: 100 es clavarlas todas; el multiplicador ayuda a subir
const grade = (s, n) => { const k = s / Math.max(1, n); return k >= 115 ? "S" : k >= 90 ? "A" : k >= 70 ? "B" : k >= 45 ? "C" : "D"; };
const STREAK = 15, BOOST = 8, REST = 12;   // racha para el x2, segundos que dura y segundos hasta poder repetirlo

// Luces ya pintadas una vez: difuminar en cada fotograma sería lento en el móvil
const NEON = ["#a94bff", "#ffc21f", "#ff2f7d", "#1fffa0"], UP = "#5cf2ff";
const sprite = (w, h, f) => { const c = document.createElement("canvas"); c.width = w * 2; c.height = h * 2; const g = c.getContext("2d"); g.scale(2, 2); g.translate(w / 2, h / 2); f(g); return c; };
const glow = (c) => sprite(128, 128, (g) => { const r = g.createRadialGradient(0, 0, 0, 0, 0, 64); r.addColorStop(0, "#fff"); r.addColorStop(0.16, `${c}ee`); r.addColorStop(0.45, `${c}55`); r.addColorStop(1, `${c}00`); g.fillStyle = r; g.fillRect(-64, -64, 128, 128); });
const gem = (c) => sprite(120, 84, (g) => { const e = (y, a, b) => { g.beginPath(); g.ellipse(0, y, a, b, 0, 0, 7); };
  g.shadowColor = c; g.shadowBlur = 34; g.fillStyle = c; e(3, 34, 16); g.fill(); g.fill(); g.shadowBlur = 0; g.fillStyle = "#050507"; e(7, 34, 16); g.fill(); g.fillStyle = c; e(2, 34, 16); g.fill();
  const t = g.createLinearGradient(0, -18, 0, 16); t.addColorStop(0, "#ffffff"); t.addColorStop(0.4, c); t.addColorStop(1, "#0a0a10"); g.fillStyle = t; e(-2, 31, 13.5); g.fill(); g.fillStyle = "#08080c"; e(-2, 20, 8.5); g.fill(); g.lineWidth = 2; g.strokeStyle = "#fff"; e(-2, 34, 15.5); g.stroke(); g.fillStyle = "#fff"; e(-2.5, 10, 4.2); g.fill(); });
// La alpargata: suela de esparto, tela negra y ribete de neón del color de su carril
const slipper = (c) => sprite(96, 128, (g) => { const sole = (k) => { g.beginPath(); g.ellipse(0, -18, 23 * k, 32 * k, 0, 0, 7); g.ellipse(2, 24, 18 * k, 25 * k, 0, 0, 7); };
  g.shadowColor = c; g.shadowBlur = 26; g.fillStyle = "#d9b573"; sole(1.1); g.fill(); g.shadowBlur = 0; g.fillStyle = "#d9b573"; sole(1.1); g.fill(); g.setLineDash([3.5, 3]); g.strokeStyle = "#8f6a2e"; g.lineWidth = 2.5; sole(1.05); g.stroke(); g.setLineDash([]);
  const t = g.createLinearGradient(-20, -50, 20, 40); t.addColorStop(0, "#3a3a48"); t.addColorStop(0.5, "#16161d"); t.addColorStop(1, "#08080b"); g.fillStyle = t; sole(0.9); g.fill(); g.fillStyle = "#000"; g.beginPath(); g.ellipse(2, 21, 12.5, 18, 0, 0, 7); g.fill(); g.shadowColor = c; g.shadowBlur = 12; g.strokeStyle = c; g.lineWidth = 2.6; g.beginPath(); g.ellipse(2, 21, 12.5, 18, 0, 0, 7); g.stroke(); g.beginPath(); g.moveTo(-15, -28); g.quadraticCurveTo(0, -42, 15, -28); g.stroke(); g.beginPath(); g.moveTo(-17, -16); g.quadraticCurveTo(0, -29, 17, -16); g.stroke();
  g.shadowBlur = 0; g.save(); g.translate(-9, -20); g.scale(0.18, 0.18); g.fillStyle = "#ffe08a"; g.fill(new Path2D("M12 62L2 18l27 17L50 2l21 33 27-17-10 44c-25-7-51-7-76 0z")); g.restore(); });
let kit = null; const art = () => (kit ||= { glow: [...NEON, UP, "#ffffff"].map(glow), gem: [...NEON, UP].map(gem), shoe: NEON.map(slipper) });

// ── El juego. Devuelve {score, combo, hits, total} o null si se abandona ──
export function stomp(host, { buf, secs, notes, diff, bpm }) {
  return new Promise((done) => {
    const ac = music.context(), cv = document.createElement("canvas"); cv.setAttribute("aria-label", "Pisa Alpargatas"); host.innerHTML = `<div class="phud"><div><b data-s>0</b><span>puntos</span></div><i class="pline"><i></i></i><button class="x" data-x aria-label="Dejar la canción">${icon("close")}</button></div><div class="mult"><b></b><span><i></i></span></div>`; host.prepend(cv); const mult = $(".mult", host);
    const g = cv.getContext("2d", { alpha: false }), A = art(), still = calm(), fall = DIFF[diff][1] * 1.12, list = notes.map(([ms, l]) => ({ t: ms / 1000, l, s: 0 })), press = [0, 0, 0, 0], lit = [0, 0, 0, 0], bad = [0, 0, 0, 0], sparks = [], waves = [], total = list.length; let combo = 0, top = 0, run2 = 0, hot = -99, cold = -99, sum = 0, hits = 0, word = null, big = 0, alive = true, i0 = 0, pulse = 0, shake = 0, board = desk(), VH = 640, LINE = 500, HY = 110, sky = null;
    const fit = () => { const d = Math.min(2, devicePixelRatio); cv.width = cv.clientWidth * d; cv.height = cv.clientHeight * d; VH = (W * cv.height) / Math.max(1, cv.width); LINE = VH * (board ? 0.735 : 0.775); HY = VH * 0.1; sky = null; }; fit(); const ro = new ResizeObserver(fit); ro.observe(cv);
    const src = ac.createBufferSource(), vol = ac.createGain(), ear = ac.createAnalyser(); ear.fftSize = 128; ear.smoothingTimeConstant = 0.78; const bins = new Uint8Array(64); src.buffer = buf; vol.gain.value = Math.max(0.25, music.gain(0.8)); src.connect(vol).connect(ac.destination); src.connect(ear); const t0 = ac.currentTime + LEAD; src.start(t0, 0, secs + 0.4);
    const lag = ac.outputLatency || ac.baseLatency || 0, now = () => ac.currentTime - t0 - lag - offset.get() / 1000;
    // Pista en perspectiva: k = 0 en la alpargata, k = 1 al fondo
    const DEEP = 3.4, deep = (k) => 1 / Math.max(0.35, 1 + k * DEEP), PX = (x, s) => W / 2 + (x - W / 2) * s, PY = (s) => HY + (LINE - HY) * s, mid = (l) => 45 + l * LANE;
    const say = (w, c) => (word = { w, c, l: 1 }), nS = $("[data-s]", host), bar = $(".pline i", host), light = (im, x, y, r, a = 1) => { g.globalAlpha = a; g.drawImage(im, x - r, y - r, r * 2, r * 2); };
    const burst = (l, q, ci = l) => { lit[l] = q === 1 ? 1 : 0.7; const x = mid(l); waves.push({ x, l: 1, c: ci, k: q === 1 ? 1.25 : 0.9 }); if (q === 1) waves.push({ x, l: 1.25, c: 5, k: 0.8 }); if (still) return; const n = q === 1 ? 20 : 10; for (let i = 0; i < n; i++) { const a = -Math.PI / 2 + (Math.random() - 0.5) * 2.3, v = 3 + Math.random() * (q === 1 ? 10 : 6); sparks.push({ x, y: LINE, vx: Math.cos(a) * v, vy: Math.sin(a) * v, c: NEON[ci] || UP, l: 1, w: 1 + Math.random() * 2 }); } if (sparks.length > 220) sparks.splice(0, sparks.length - 220); };
    const miss = (l) => { if (combo >= 10) shake = still ? 0 : 1; combo = 0; run2 = 0; bad[l] = 1; say("Fallo", "#ff5a6a"); };
    function tap(l) {
      if (!alive) return; press[l] = 1; const t = now(); let hit = null; for (let i = i0; i < list.length && list[i].t < t + 0.16; i++) { const n = list[i]; if (!n.s && n.l === l && Math.abs(n.t - t) <= 0.145 && (!hit || Math.abs(n.t - t) < Math.abs(hit.t - t))) hit = n; }
      if (!hit) return; const d = Math.abs(hit.t - t), q = d <= 0.05 ? 1 : d <= 0.095 ? 0.65 : 0.35; hit.s = 1; hits++; combo++; top = Math.max(top, combo); pulse = 1; const x2 = t < hot; sum += Math.round(100 * q) * (x2 ? 2 : 1); nS.textContent = fmt(sum); if (combo % 50 === 0) big = 1; burst(l, q, x2 ? 4 : l);
      if (!x2 && t >= cold && ++run2 >= STREAK) { run2 = 0; hot = t + BOOST; cold = hot + REST; say("¡Puntos x2!", UP); sound.sweep(300, 1400, 0.3, 0.14, "triangle"); navigator.vibrate?.([30, 40, 30]); for (let k = 0; k < 4; k++) burst(k, 1, 4); return; }
      say(q === 1 ? "¡Perfecto!" : q > 0.5 ? "Bien" : "Regular", q < 0.5 ? "#9a9aa8" : x2 ? UP : NEON[l]); navigator.vibrate?.(q === 1 ? 12 : 6);
    }
    const lane = (e) => { const r = cv.getBoundingClientRect(); return Math.max(0, Math.min(3, Math.floor(((e.clientX - r.left) / r.width) * 4))); };
    const down = (e) => { e.preventDefault(); tap(lane(e)); }, key = (e) => { if (e.ctrlKey || e.metaKey || e.altKey) return; const l = laneOf(e.code); if (l !== undefined) { e.preventDefault(); if (!e.repeat) { board = true; caps = capOf(e.code); tap(l); } } else if (e.code === "Space" || e.key === "Enter") e.preventDefault(); if (e.key === "Escape") end(null); }, hide = () => document.hidden && end(null);
    cv.addEventListener("pointerdown", down); addEventListener("keydown", key); document.addEventListener("visibilitychange", hide); $("[data-x]", host).onclick = () => end(null);
    function end(r) { if (!alive) return; alive = false; try { src.stop(); } catch {} ro.disconnect(); removeEventListener("keydown", key); document.removeEventListener("visibilitychange", hide); done(r); }
    const FAR = deep(1.05), CLOSE = () => Math.min(1.45, (VH - HY) / (LINE - HY) + 0.05);
    const strip = (x0, x1, a, b) => { g.beginPath(); g.moveTo(PX(x0, a), PY(a)); g.lineTo(PX(x1, a), PY(a)); g.lineTo(PX(x1, b), PY(b)); g.lineTo(PX(x0, b), PY(b)); g.closePath(); };
    const rail = (x, c, w, a) => { const e = CLOSE(); g.globalAlpha = a; g.fillStyle = c; g.beginPath(); g.moveTo(PX(x - w, FAR), PY(FAR)); g.lineTo(PX(x + w, FAR), PY(FAR)); g.lineTo(PX(x + w, e), PY(e)); g.lineTo(PX(x - w, e), PY(e)); g.closePath(); g.fill(); };
    const fade = (c, a0, a1) => { const s = g.createLinearGradient(0, PY(FAR), 0, LINE); s.addColorStop(0, c + a0); s.addColorStop(1, c + a1); return s; };
    let last = performance.now();
    (function loop() {
      if (!alive) return; if (!cv.isConnected) return end(null); requestAnimationFrame(loop); const t = now(), n1 = performance.now(), dt = Math.min(3, (n1 - last) / 16.7); last = n1;
      while (i0 < list.length && (list[i0].s || list[i0].t < t - 0.15)) { if (!list[i0].s) { list[i0].s = 2; miss(list[i0].l); } i0++; }
      const x2 = t < hot, edge = x2 ? UP : "#a94bff", m = cv.width / W, e = CLOSE(), beat = 60 / bpm, bt = Math.max(0, 1 - ((((t / beat) % 1) + 1) % 1) * 1.7), jx = shake > 0.02 ? Math.sin(n1 / 18) * shake * 5 : 0; shake *= 0.86; g.setTransform(m, 0, 0, m, jx * m, 0);
      g.globalCompositeOperation = "source-over"; g.globalAlpha = 1; g.fillStyle = "#000"; g.fillRect(-9, 0, W + 18, VH);
      // Al fondo, las barras siguen la canción
      ear.getByteFrequencyData(bins); g.globalCompositeOperation = "lighter"; light(A.glow[x2 ? 4 : 0], W / 2, PY(FAR), 150 + bt * 22, 0.32 + bt * 0.14); const base = PY(FAR); for (let i = 0; i < 22; i++) { const v = bins[1 + i] / 255, h = 3 + v * v * (base - 62), c = x2 ? UP : NEON[i % 11 < 4 ? 0 : i % 11 < 8 ? 2 : 1]; for (const s of [-1, 1]) { const x = W / 2 + s * (4 + i * 8); g.globalAlpha = 0.26 + v * 0.5; g.fillStyle = c; g.fillRect(x - 2.4, base - h, 4.8, h); g.globalAlpha = 0.9; g.fillStyle = "#fff"; g.fillRect(x - 2.4, base - h - 1.5, 4.8, 1.5); } }
      g.globalCompositeOperation = "source-over"; g.globalAlpha = 1;
      // Pista
      if (!sky) { sky = g.createLinearGradient(0, base, 0, LINE); sky.addColorStop(0, "#000000"); sky.addColorStop(0.5, "#0a0a10"); sky.addColorStop(1, "#14141c"); } strip(0, W, FAR, e); g.fillStyle = sky; g.fill();
      for (let b = Math.ceil((t - 0.5) / beat); b * beat < t + fall; b++) { const s = deep((b * beat - t) / fall); if (s > e) continue; g.globalAlpha = Math.min(1, (s - FAR) * 4) * (b % 4 ? 0.16 : 0.5); g.fillStyle = b % 4 ? "#fff" : edge; g.fillRect(PX(0, s), PY(s), W * s, (b % 4 ? 1.2 : 2.4) * s); }
      g.globalCompositeOperation = "lighter";
      for (let l = 0; l < 4; l++) { const c = x2 ? UP : NEON[l], p = Math.max(press[l] * 0.45, lit[l]); if (p > 0.02) { g.globalAlpha = p; strip(l * LANE, (l + 1) * LANE, FAR, 1.02); g.fillStyle = fade(c, "00", "a0"); g.fill(); strip(l * LANE + 30, (l + 1) * LANE - 30, FAR, 1.02); g.fillStyle = fade("#ffffff", "00", lit[l] > 0.3 ? "70" : "18"); g.fill(); } }
      for (let l = 1; l < 4; l++) rail(l * LANE, "#ffffff", 0.8, 0.2); for (const x of [1, W - 1]) { rail(x, edge, 7 + bt * 5, 0.16); rail(x, edge, 3.2, 0.6); rail(x, "#fff", 1, 0.95); }
      // Dianas
      for (let l = 0; l < 4; l++) { const x = mid(l), c = bad[l] > 0.05 ? "#ff3040" : x2 ? UP : NEON[l], r = 35 + bt * 2 + lit[l] * 5; light(A.glow[x2 ? 4 : l], x, LINE, 42 + bt * 8 + lit[l] * 46, 0.24 + bt * 0.12 + lit[l] * 0.5); g.globalAlpha = 0.35; g.strokeStyle = c; g.lineWidth = 9; g.beginPath(); g.ellipse(x, LINE, r, r * 0.47, 0, 0, 7); g.stroke(); g.globalAlpha = 1; g.lineWidth = 3; g.beginPath(); g.ellipse(x, LINE, r, r * 0.47, 0, 0, 7); g.stroke(); g.strokeStyle = "#fff"; g.globalAlpha = 0.8; g.lineWidth = 1.1; g.beginPath(); g.ellipse(x, LINE, r, r * 0.47, 0, 0, 7); g.stroke(); }
      g.globalCompositeOperation = "source-over"; g.globalAlpha = 1;
      // Racha y aviso, como un rótulo de neón
      const sign = (txt, y, px, c, a) => { g.font = `600 ${px}px Outfit, sans-serif`; g.textAlign = "center"; g.lineJoin = "round"; g.globalAlpha = a * 0.22; g.strokeStyle = c; g.lineWidth = 12; g.strokeText(txt, W / 2, y); g.globalAlpha = a * 0.5; g.lineWidth = 5; g.strokeText(txt, W / 2, y); g.globalAlpha = a; g.fillStyle = "#fff"; g.fillText(txt, W / 2, y); };
      g.globalCompositeOperation = "source-over"; const wy = LINE - (LINE - HY) * 0.36; if (combo > 4) { sign(String(combo), wy - 34, 46 + pulse * 9 + big * 26, x2 ? UP : combo >= 50 ? "#ffc21f" : "#a94bff", 0.95); g.globalAlpha = 0.75; g.fillStyle = "#fff"; g.font = "500 13px Outfit, sans-serif"; g.fillText("seguidas", W / 2, wy - 16); } big *= 0.93;
      if (word && word.l > 0) { sign(word.w, wy + 18, 25 + pulse * 5, word.c, Math.min(1, word.l * 2)); word.l -= 0.024 * dt; } pulse *= 0.85;
      g.globalAlpha = 1;
      // Notas: de las lejanas a las cercanas, por delante del rótulo
      let far = i0; while (far < list.length && (list[far].t - t) / fall <= 1.04) far++;
      for (let i = far - 1; i >= i0; i--) { const n = list[i], k = (n.t - t) / fall; if (n.s === 1) continue; const s = deep(k), x = PX(mid(n.l), s), y = PY(s), w = 120 * s, h = 84 * s; g.globalAlpha = Math.min(1, (1.04 - k) * 7) * (n.s === 2 ? 0.3 : 1); if (!still && k > 0.02) { g.globalCompositeOperation = "lighter"; const s2 = deep(k + 0.12); const gr = g.createLinearGradient(0, PY(s2), 0, y); gr.addColorStop(0, `${x2 ? UP : NEON[n.l]}00`); gr.addColorStop(1, `${x2 ? UP : NEON[n.l]}88`); g.fillStyle = gr; g.beginPath(); g.moveTo(PX(mid(n.l), s2), PY(s2)); g.lineTo(x + 24 * s, y); g.lineTo(x - 24 * s, y); g.closePath(); g.fill(); g.globalCompositeOperation = "source-over"; } g.drawImage(A.gem[x2 ? 4 : n.l], x - w / 2, y - h / 2, w, h); }
      // Alpargatas: esperan debajo y saltan a la diana al pisar
      g.globalAlpha = 1; for (let l = 0; l < 4; l++) { const p = press[l], rest = Math.min(VH - (board ? 82 : 50), LINE + 74), y = rest - (rest - LINE - 12) * p, x = mid(l); g.globalCompositeOperation = "lighter"; light(A.glow[x2 ? 4 : l], x, y + 6, 56 + p * 20, 0.34 + p * 0.3 + bt * 0.08); g.globalCompositeOperation = "source-over"; g.globalAlpha = 1; g.save(); g.translate(x, y); g.rotate((l < 2 ? -1 : 1) * 0.08); g.scale((l % 2 ? -1 : 1) * (0.92 + p * 0.12), 0.82 - p * 0.1); g.drawImage(A.shoe[l], -48, -64, 96, 128); g.restore(); press[l] = Math.max(0, p - 0.085 * dt); lit[l] = Math.max(0, lit[l] - 0.055 * dt); bad[l] = Math.max(0, bad[l] - 0.05 * dt); }
      if (board) for (let l = 0; l < 4; l++) { const x = mid(l), y = Math.min(VH - 17, LINE + 74 + 62), c = x2 ? UP : NEON[l], d = press[l] > 0.4 ? 2 : 0; g.fillStyle = press[l] > 0.4 ? c : "#0b0b10"; g.strokeStyle = c; g.lineWidth = 1.6; g.beginPath(); g.roundRect(x - 14, y - 13 + d, 28, 26, 6); g.fill(); g.stroke(); g.fillStyle = press[l] > 0.4 ? "#000" : "#fff"; g.font = `600 ${capText(l).length > 1 ? 11 : 15}px Outfit, sans-serif`; g.textAlign = "center"; g.fillText(capText(l), x, y + 5.5 + d); }
      // Fogonazos, ondas y chispas
      g.globalCompositeOperation = "lighter";
      for (const w of waves) { const k = 1 - Math.min(1, w.l), r = (34 + k * 62) * w.k; g.globalAlpha = Math.max(0, Math.min(1, w.l)) * 0.95; g.strokeStyle = w.c === 5 ? "#fff" : w.c === 4 ? UP : NEON[w.c]; g.lineWidth = 7 * w.l; g.beginPath(); g.ellipse(w.x, LINE, r, r * 0.47, 0, 0, 7); g.stroke(); g.strokeStyle = "#fff"; g.lineWidth = 1.6 * w.l; g.stroke(); w.l -= 0.055 * dt; }
      for (let l = 0; l < 4; l++) if (lit[l] > 0.25) { const h = 150 * lit[l]; const f = g.createLinearGradient(0, LINE - h, 0, LINE), c = x2 ? UP : NEON[l]; f.addColorStop(0, `${c}00`); f.addColorStop(1, `${c}cc`); g.globalAlpha = lit[l]; g.fillStyle = f; g.beginPath(); g.moveTo(mid(l) - 30, LINE); g.quadraticCurveTo(mid(l) - 12, LINE - h * 0.5, mid(l), LINE - h); g.quadraticCurveTo(mid(l) + 12, LINE - h * 0.5, mid(l) + 30, LINE); g.closePath(); g.fill(); light(A.glow[5], mid(l), LINE, 34 * lit[l], lit[l] * 0.8); }
      g.lineCap = "round"; for (const d of sparks) { d.x += d.vx * dt; d.y += d.vy * dt; d.vy += 0.42 * dt; d.l -= 0.034 * dt; if (d.l <= 0) continue; g.globalAlpha = d.l; g.strokeStyle = d.c; g.lineWidth = d.w * 2.4; g.beginPath(); g.moveTo(d.x, d.y); g.lineTo(d.x - d.vx * 1.8, d.y - d.vy * 1.8); g.stroke(); g.strokeStyle = "#fff"; g.lineWidth = d.w * 0.8; g.stroke(); }
      for (let i = sparks.length - 1; i >= 0; i--) if (sparks[i].l <= 0) sparks.splice(i, 1); for (let i = waves.length - 1; i >= 0; i--) if (waves[i].l <= 0) waves.splice(i, 1);
      g.globalCompositeOperation = "source-over"; if (t < 0) { const c = t < -1.4 ? 0 : t < -0.7 ? 1 : 2; sign(["3", "2", "1"][c], (LINE + HY) / 2 - 10, 96, NEON[[2, 1, 3][c]], 1); }
      g.globalCompositeOperation = "source-over"; g.globalAlpha = 1; const mk = x2 ? `x2 ${Math.ceil(hot - t)} s` : t < cold ? `Cargando ${Math.ceil(cold - t)} s` : `${run2} de ${STREAK}`, mw = x2 ? (hot - t) / BOOST : t < cold ? 1 - (cold - t) / REST : run2 / STREAK; if (mk !== mult.t) { mult.t = mk; mult.className = `mult ${x2 ? "on" : t < cold ? "off" : ""}`; $("b", mult).textContent = mk; } $("i", mult).style.width = `${100 * mw}%`;
      bar.style.width = `${Math.max(0, Math.min(100, (100 * t) / secs))}%`; if (t > secs) end({ score: sum, combo: top, hits, total });
    })();
  });
}

const stage = () => { const el = document.createElement("div"); el.className = "play pisa"; el.setAttribute("role", "dialog"); el.setAttribute("aria-modal", "true"); el.setAttribute("aria-label", "Pisa Alpargatas"); $("#overlay").append(el); music.hold = true; music.stop(); return el; };
const drop = (el) => { el.remove(); music.hold = false; music.play(); };

// Ajuste: suenan golpes y se mide cuánto se adelanta o retrasa cada uno
export function tune() {
  const s = sheet(`<h2>Calibrar sonido</h2><p>Algunos móviles y sobre todo los cascos sin cable hacen que el sonido llegue tarde. Toca el botón a la vez que oyes cada golpe, 8 veces.</p><button class="tunebtn" data-t>Empezar</button><p class="hint" data-r aria-live="polite">Ajuste actual: ${offset.get()} ms</p><div class="row"><button class="btn line" data-z>Volver a 0</button><button class="btn" data-ok>Listo</button></div>`, { onclose: () => { on = false; music.hold = false; music.play(); } });
  let on = false, t0 = 0, got = []; const b = $("[data-t]", s), r = $("[data-r]", s), gap = 0.6; music.hold = true; music.stop();
  const beatTap = (e) => { e.preventDefault(); const ac = music.context();
    if (!on) { on = true; got = []; t0 = ac.currentTime + 0.9; for (let i = 0; i < 12; i++) sound.tone(i % 4 ? 660 : 990, t0 - ac.currentTime + i * gap, 0.08, 0.5, "square"); b.textContent = "Toca al ritmo"; r.textContent = "Escucha y toca"; return; }
    const lag = ac.outputLatency || ac.baseLatency || 0, x = ac.currentTime - t0 - lag, d = x - Math.round(x / gap) * gap; if (x < -0.3) return; got.push(d); b.textContent = `${got.length} de 8`; b.animate([{ transform: "scale(.93)" }, { transform: "none" }], 140);
    if (got.length >= 8) { on = false; const m = [...got].sort((a, c) => a - c).slice(2, 6).reduce((a, c) => a + c, 0) / 4, ms = Math.max(-250, Math.min(350, Math.round(m * 1000))); offset.set(ms); r.textContent = `Ajustado: ${ms} ms`; b.textContent = "Repetir"; } }; b.addEventListener("pointerdown", beatTap); b.addEventListener("keydown", (e) => { if ((e.code === "Space" || e.key === "Enter" || laneOf(e.code) !== undefined) && !e.repeat) beatTap(e); });
  $("[data-z]", s).onclick = () => { offset.set(0); r.textContent = "Ajuste actual: 0 ms"; }; $("[data-ok]", s).onclick = () => s.close();
}
function tutorial(go) {
  const s = sheet(`<h2>Tutorial</h2><ol class="how"><li>Las notas caen por cuatro carriles al ritmo de la canción.</li><li>Toca el carril justo cuando la nota llegue a la alpargata. Un acierto perfecto da 100 puntos.</li><li>15 aciertos seguidos activan el multiplicador x2 durante 8 segundos. Recarga: 12 segundos.</li></ol>${desk() ? `<div class="kbd4"><span>${keysHTML()}</span><p>Una tecla por carril. También valen las flechas o del 1 al 4. Esc para salir.</p></div>` : ""}<p class="hint">Juega con sonido. Si las notas van a destiempo, usa «Calibrar sonido».</p><button class="btn big">Jugar</button>`); $(".btn", s).onclick = () => { s.close(); setTimeout(go, 300); };
}

let diff = "e"; try { diff = localStorage.getItem("pisa-d") || "e"; } catch {}
export async function pisa(app, me, { refresh, route, head }) {
  app.innerHTML = `${head("Pisa Alpargatas", "#/juegos")}<div class="load"></div>`; const songs = await rpc("songs_home");
  const paint = () => {
    app.innerHTML = `${head("Pisa Alpargatas", "#/juegos")}<div class="seg" role="group" aria-label="Dificultad">${Object.entries(DIFF).map(([k, [n]]) => `<button data-d="${k}" ${k === diff ? 'aria-current="page"' : ""}>${n}</button>`).join("")}</div>
      <div class="songs">${songs.map((s) => { const b = s.best[diff], top = s.top[diff] || [], p = top.findIndex((x) => x.me); return `<article class="song ${s.mine ? "" : "locked"}"><div class="scov">${s.cover ? `<img alt="" data-photo="${esc(s.cover)}">` : disc(s.name)}</div><div><h2>${esc(s.name)}</h2><p>${time(s.secs)}, ${s.notes[diff]} notas${s.unlock === "free" ? `<em class="free">Gratis</em>` : ""}</p><p class="recs">${b ? `Tu récord: <b>${fmt(b.score)}</b> <em class="gr g${grade(b.score, s.notes[diff])}">${grade(b.score, s.notes[diff])}</em>${p >= 0 ? `, ${p + 1}.º del grupo` : ""}` : s.mine ? "Sin puntuación" : s.unlock === "shop" ? "Disponible en la tienda" : "Exclusiva de recompensas"}</p>${top[0] && !top[0].me ? `<p class="recs">Líder: ${esc(top[0].who)}, ${fmt(top[0].score)}</p>` : ""}</div>${s.mine ? `<button class="btn round" data-p="${s.id}" aria-label="Jugar ${esc(s.name)}">${icon("play")}</button>` : `<span class="lock">${icon("shield")}</span>`}</article>`; }).join("") || `<div class="empty">${icon("music", "huge")}<h2>Sin canciones</h2><p>${me.role === "admin" ? "Añade la primera desde el panel. Puedes ponerlas gratis para todos." : "Próximamente."}</p>${me.role === "admin" ? `<a class="btn" href="#/panel/canciones">Añadir canción</a>` : ""}</div>`}</div>
      <div class="ptools"><button class="btn line" data-tune>${icon("sound")} Calibrar sonido</button>${desk() ? `<button class="btn line" data-keys>${icon("game")} Asignar teclas</button>` : ""}</div>${desk() ? `<p class="hint mid">En el ordenador: ${keysHTML()}, las flechas o del 1 al 4.</p>` : ""}<p class="hint mid">Otorga bits y suma para el objetivo del grupo.</p>`;
    loadPhotos(app);
    $$("[data-d]").forEach((b) => (b.onclick = () => { diff = b.dataset.d; try { localStorage.setItem("pisa-d", diff); } catch {} paint(); }));
    $$("[data-p]").forEach((b) => (b.onclick = () => { let seen; try { seen = localStorage.getItem("pisa"); localStorage.setItem("pisa", "1"); } catch {} music.context(); const go = () => session(songs.find((s) => s.id === b.dataset.p)); seen ? go() : tutorial(go); }));
    $("[data-tune]").onclick = tune; if ($("[data-keys]")) $("[data-keys]").onclick = () => assign(paint);
  };
  async function session(s) {
    const el = stage(); let dirty = false; const close = async () => { drop(el); if (dirty) await refresh().catch(() => {}); route(); };
    const round = async () => {
      el.innerHTML = `<div class="gm"><h1>${esc(s.name)}</h1><p>${DIFF[diff][0]}</p><div class="load"></div></div>`; let r, buf;
      try { r = await rpc("start_song", { p_song: s.id, p_diff: diff }); buf = await tape(r.audio); } catch (e) { toast(e.message, true); return close(); }
      if (!el.isConnected) return; const res = await stomp(el, { buf, secs: +r.secs, notes: r.notes, diff, bpm: +r.bpm }); if (!res) return close();
      let k = null, why = ""; try { k = await rpc("finish_song", { p_run: r.run, p_score: res.score, p_combo: res.combo }); dirty = true; } catch (e) { why = e.message; }
      const gr = grade(res.score, res.total), box = document.createElement("div"); box.className = `end ${k?.record ? "rec" : ""}`;
      box.innerHTML = `<div class="gm"><p class="gm-tag">${k?.record ? "¡Nuevo récord!" : why ? esc(why) : esc(s.name)}</p><b class="total">${fmt(res.score)}</b><p class="bigg g${gr}">${gr}</p><div class="res"><div><span>Pisadas</span><b>${res.hits}</b><small>de ${res.total}</small></div><div><span>Racha</span><b>${res.combo}</b><small>seguidas</small></div>${k ? `<div><span>Bits</span><b class="bitc">${k.bits ? `+${k.bits}` : "0"}</b><small>${k.bits_today >= k.bits_day ? "Límite diario" : k.valid === false ? "Puntuación insuficiente" : `${k.bits_today} de ${k.bits_day}`}</small></div>` : ""}</div><button class="btn big" data-again>${icon("replay")} Repetir</button><button class="link" data-out>Salir</button></div>`;
      el.append(box); sound.reveal(k?.record ? 5 : res.score > res.total * 80 ? 4 : 2); $("[data-again]", box).onclick = round; if (desk()) $("[data-again]", box).focus({ preventScroll: true }); $("[data-out]", box).onclick = close;
    };
    round();
  }
  paint();
}
export const disc = (name) => { let h = 0; for (const c of name) h = (h * 31 + c.charCodeAt(0)) % 360; return `<div class="disc" style="--h:${h}"><i></i>${icon("music")}</div>`; };
export const pisaArt = () => `<svg viewBox="0 0 92 84" aria-hidden="true"><g transform="translate(28 46)rotate(-14)"><ellipse cy="-9" rx="14" ry="20" fill="#d9b573"/><ellipse cx="1" cy="16" rx="11" ry="15" fill="#d9b573"/><ellipse cy="-9" rx="11" ry="17" fill="#d6304f"/><ellipse cx="1" cy="15" rx="8.500" ry="12" fill="#d6304f"/><ellipse cx="1" cy="14" rx="6" ry="9" fill="#1a1022"/></g><g transform="translate(66 40)">${[[-8, -6], [0, -8], [8, -6], [-4, 2], [4, 2], [0, 9]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="6.500" fill="#b45cff" stroke="#5b1fa0" stroke-width="1.500"/>`).join("")}<path d="M0 -13q2 -6 7 -7" stroke="#5fae4e" stroke-width="3" fill="none"/></g></svg>`;

// ── Panel ──
const HOW = { free: "Gratis para todos", shop: "Se compra con bits en la tienda", prize: "Solo como premio" };
export async function admin(el) {
  el.innerHTML = `<div class="load"></div>`; const list = await rpc("admin_songs"), again = () => admin(el);
  el.innerHTML = `<label class="btn big">${icon("plus")} Añadir canción<input type="file" accept="audio/*" data-new></label><p class="hint">Eliges el audio y la app saca las notas sola. Puedes ponerlas gratis, a la venta por bits o solo como premio. Se juega la canción entera. En el juego y en la tienda solo salen las que añadas aquí. Usa solo música que podáis usar.</p>${list.length ? `<label>Canción de serie, la que tienen todos<select data-base>${list.filter((s) => s.active).map((s) => `<option value="${s.id}" ${s.base ? "selected" : ""}>${esc(s.name)}</option>`).join("")}</select></label>` : ""}
    ${list.map((s) => `<div class="line" data-s="${s.id}"><div class="scov sm">${s.cover ? `<img alt="" data-photo="${esc(s.cover)}">` : disc(s.name)}</div><div><b>${esc(s.name)}</b><span>${s.base ? "De serie para todos" : s.active ? HOW[s.unlock] : "Escondida"}. ${time(s.secs)}, ${s.plays} ${s.plays === 1 ? "partida" : "partidas"}</span></div><button class="link">Cambiar</button></div>`).join("")}`;
  loadPhotos(el);
  const base = $("[data-base]", el); if (base) base.onchange = () => run(null, async () => { const s = list.find((x) => x.id === base.value); await rpc("save_song", { p_song: { id: s.id, name: s.name, unlock: s.unlock, price: s.price, active: s.active, base: true } }); toast(`${s.name} es ahora la canción de serie`); await again(); });
  const fields = (s = {}) => `<label>Nombre<input name="nm" maxlength="40" value="${esc(s.name || "")}" required autocomplete="off"></label>${filePick("im", "Elegir imagen (opcional)")}<label>Cómo se consigue<select name="un">${Object.entries(HOW).map(([k, v]) => `<option value="${k}" ${k === s.unlock ? "selected" : ""}>${v}</option>`).join("")}</select></label><label data-pr ${s.unlock === "shop" ? "" : "hidden"}>Precio en bits<input name="pr" type="number" min="60" max="200" value="${s.price || 100}"></label>`;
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
