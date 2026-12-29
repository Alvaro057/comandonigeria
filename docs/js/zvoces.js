// La voz del casino en Ztarders: el guion, la reproducción y el panel para doblarla.
import { rpc, sb } from "./api.js";
import { $, $$, esc, icon, toast, run, sound, music } from "./ui.js";
import { level } from "./zsonido.js";

// clave: [cuándo suena, frase]. Lo que no está doblado no suena
export const GUION = {
  inicio: ["Al empezar", "Bienvenido al casino. Esta noche no sale nadie."], especial: ["Ronda especial", "Corre."], jefe: ["Llega el jefe", "El Verdugo ha llegado."], jefefin: ["Cae el jefe", "El Verdugo ha caído."], viuda: ["Llega La Viuda", "La Viuda viene a por ti."], viudafin: ["Cae La Viuda", "La Viuda descansa."], gloton: ["Llega El Glotón", "El Glotón tiene hambre."], glotonfin: ["Cae El Glotón", "El Glotón ha reventado."], ruletero: ["Llega El Ruletero", "Hagan sus apuestas."], ruleterofin: ["Cae El Ruletero", "No va más."], electrico: ["Llega El Electrocutado", "Alto voltaje."], electricofin: ["Cae El Electrocutado", "Se fue la luz."],
  masacre: ["10 bajas seguidas", "Masacre."], poca: ["Con poca vida", "Te queda poco."], pobre: ["Sin puntos para comprar", "No tienes bastante."], muerte: ["Al morir", "La casa siempre gana."],
  barra: ["Recoges munición", "Munición máxima."], rojo: ["Recoges muerte instantánea", "Muerte instantánea."], doble: ["Recoges puntos dobles", "Puntos dobles."], jackpot: ["Recoges bomba nuclear", "Bomba nuclear."], rebaja: ["Recoges liquidación", "Liquidación."],
  luz: ["Das la corriente", "Corriente activada."], ventaja: ["Compras una ventaja", "Bebe. Lo vas a necesitar."], mejora: ["Mejoras un arma", "Disfruta de tu nueva arma."], suerte: ["La caja da el arma de rayos", "Hoy es tu día de suerte."], adios: ["La caja se va", "Adiós."], trampa: ["Activas una trampa", "Trampa activada."], torreta: ["Montas la torreta", "Torreta lista."], vuelves: ["Te levantas con Segunda Vida", "Todavía no."],
  radio: ["Entre canciones, en Mi música", "Estás escuchando Comando Nigeria FM."],
  simbolo: ["Secreto: símbolo equivocado", "No era ese."], hambre: ["Secreto: la ruleta despierta", "Tengo hambre."], numeros: ["Secreto: aparecen los números", "Recuerda estos números."], codigo: ["Secreto: combinación mala", "Código incorrecto."], ficha: ["Secreto: tienes la Ficha Maestra", "Entrégame la ficha."], banca: ["Secreto: pelea final", "Nadie le gana a la banca."], quiebra: ["Secreto: le ganas", "Imposible… has quebrado la banca."],
};
const bufs = new Map(); let asked = null, cur = null, fx = true;
const fetchBuf = async (path) => { const { data } = await sb.storage.from("canciones").download(path); return data ? music.context().decodeAudioData(await data.arrayBuffer()) : null; };
export const loadVoices = (again) => { if (again) asked = null; return (asked ||= rpc("ztarders_voces").then(async (r) => { fx = r.fx; for (const k of [...bufs.keys()]) if (!r.list[k]) bufs.delete(k); await Promise.all(Object.entries(r.list).map(async ([k, p]) => { if (bufs.get(k)?.path === p) return; try { const buf = await fetchBuf(p); if (buf) bufs.set(k, { buf, path: p }); } catch (e) { console.error(e); } })); return r; }).catch((e) => { asked = null; console.error(e); })); };
// Las que ya vienen tratadas (número pequeño en su ruta) suenan tal cual; las grabadas en el panel, con el efecto si está puesto: grave, doblada y en una sala grande
const ready = (p) => +p.split("-").pop() < 1e6; let hall = null;
const room = (ac) => { if (hall?.ac === ac) return hall.buf; const n = ac.sampleRate * 2, b = ac.createBuffer(2, n, ac.sampleRate); for (let c = 0; c < 2; c++) { const d = b.getChannelData(c); let y = 0; for (let i = 0; i < n; i++) { const t = i / n; y += (Math.random() * 2 - 1 - y) * (0.55 - t * 0.45); d[i] = y * Math.exp(-t * 6); } } hall = { ac, buf: b }; return b; };
export function playBuf(buf, deep = fx) {
  const ac = music.context(); hushVoice(); const out = ac.createGain(), list = (cur = []), add = (rate, vol, cut) => { const s = ac.createBufferSource(), g = ac.createGain(), f = ac.createBiquadFilter(); s.buffer = buf; s.playbackRate.value = rate; g.gain.value = vol; f.type = "lowpass"; f.frequency.value = cut; s.connect(f); f.connect(g); g.connect(out); list.push(s); s.start(); }; out.gain.value = level("voz"); out.connect(ac.destination);
  if (!deep) return add(1, 1, 20000); add(0.78, 0.8, 7000); add(0.54, 0.5, 1100); const w = ac.createConvolver(), q = ac.createGain(); w.buffer = room(ac); q.gain.value = 0.55; out.connect(w); w.connect(q); q.connect(ac.destination);
}
const last = {}; export function voice(k, gap = 0) {
  const n = performance.now(), v = GUION[k]; if (!sound.on || !v || n - (last[k] ?? -1e9) < gap) return; last[k] = n; const b = bufs.get(k); if (b && level("voz") > 0) { playBuf(b.buf, !ready(b.path) && fx); if (document.querySelector(".play .zt-low")) sound.dip(level("fx"), b.buf.duration); }
}
export const hushVoice = () => { cur?.forEach((s) => { try { s.stop(); } catch {} }); cur = null; };

// ── Panel: grabar cada frase o subirla ──
export async function voces(el) {
  el.innerHTML = `<div class="load"></div>`; const r = await loadVoices(true); if (!r) return (el.innerHTML = `<p class="hint">No se han podido cargar las voces.</p>`); const keys = Object.keys(GUION), done = keys.filter((k) => r.list[k]).length;
  el.innerHTML = `<section><div class="sec"><h2>Voces</h2><span>${done} de ${keys.length}</span></div><p class="hint">Graba cada frase o sube un audio. Las que no estén dobladas no suenan. Suenan para todo el grupo.</p><label class="tick"><input type="checkbox" data-fx ${r.fx ? "checked" : ""}>Poner el efecto a las frases que grabe aquí</label></section><div class="zvoz">${keys.map((k) => `<div data-v="${k}" class="${r.list[k] ? "ok" : ""}"><small>${GUION[k][0]}</small><b>${esc(GUION[k][1])}</b><div class="row"><button class="btn line" data-rec>Grabar</button>${r.list[k] ? `<button class="btn line" data-play>${icon("play")} Oír</button>` : ""}<label class="btn line">Subir<input type="file" accept="audio/*" data-up></label>${r.list[k] ? `<button class="link" data-del>Quitar</button>` : ""}</div></div>`).join("")}</div>`;
  $("[data-fx]", el).onchange = (e) => run(null, async () => { await rpc("admin_voz", { p_key: "fx", p_path: e.target.checked ? "1" : "0" }); fx = e.target.checked; });
  const save = async (k, blob) => {   // se recorta el silencio, se iguala el volumen y se guarda en WAV, que se oye en cualquier móvil
    const ac = music.context(), raw = await ac.decodeAudioData(await blob.arrayBuffer()), x = raw.getChannelData(0), sr = raw.sampleRate; let top = 0; for (let i = 0; i < x.length; i++) top = Math.max(top, Math.abs(x[i])); if (top < 0.01) throw new Error("No se ha oído nada. Acércate al micro y repite.");
    let a = 0, b = x.length - 1; while (a < b && Math.abs(x[a]) < top * 0.06) a++; while (b > a && Math.abs(x[b]) < top * 0.05) b--; a = Math.max(0, a - sr * 0.06); b = Math.min(x.length, b + sr * 0.18); const n = Math.min(Math.floor(b - a), sr * 12), out = ac.createBuffer(1, n, sr), y = out.getChannelData(0); for (let i = 0; i < n; i++) y[i] = (x[Math.floor(a) + i] / top) * 0.92;
    const { cutWav } = await import("./trozo.js"), wav = await cutWav(out, 0, n / sr), path = `voces/${k}-${Date.now()}`, { error } = await sb.storage.from("canciones").upload(path, wav, { contentType: "audio/wav", cacheControl: "31536000" }); if (error) throw new Error("No se ha podido guardar el audio.");
    const old = await rpc("admin_voz", { p_key: k, p_path: path }); if (old) await sb.storage.from("canciones").remove([old]).catch(() => {}); toast("Frase guardada"); const y0 = scrollY; await voces(el); scrollTo(0, y0); playBuf(bufs.get(k).buf);
  };
  $$("[data-v]", el).forEach((d) => { const k = d.dataset.v; let rec = null;
    $("[data-rec]", d).onclick = async (e) => { const b = e.currentTarget; if (rec) return rec.stop(); if (!navigator.mediaDevices?.getUserMedia || !window.MediaRecorder) return toast("Este navegador no deja grabar. Sube el audio.", true);
      let st; try { st = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: false, noiseSuppression: true } }); } catch { return toast("Hay que dar permiso para usar el micrófono.", true); } hushVoice(); music.hold = true; music.stop(); const bits = []; rec = new MediaRecorder(st); rec.ondataavailable = (x) => bits.push(x.data); const cut = setTimeout(() => rec?.state === "recording" && rec.stop(), 12000);
      rec.onstop = () => { clearTimeout(cut); st.getTracks().forEach((t) => t.stop()); const type = rec.mimeType; rec = null; music.hold = false; music.play(); b.classList.remove("on"); run(b, () => save(k, new Blob(bits, { type }))); }; rec.start(); b.classList.add("on"); b.textContent = "Parar"; };
    $("[data-play]", d)?.addEventListener("click", () => bufs.get(k) && playBuf(bufs.get(k).buf, !ready(bufs.get(k).path) && fx)); $("[data-up]", d).onchange = (e) => { const f = e.target.files[0]; e.target.value = ""; if (f) run(null, () => save(k, f)); };
    $("[data-del]", d)?.addEventListener("click", (e) => run(e.currentTarget, async () => { const old = await rpc("admin_voz", { p_key: k, p_path: null }); if (old) await sb.storage.from("canciones").remove([old]).catch(() => {}); const y0 = scrollY; await voces(el); scrollTo(0, y0); })); });
}
