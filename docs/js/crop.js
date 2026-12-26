// Encuadrar una foto: arrastrar, pellizcar, girar o usar el control de tamaño.
// Lo usan el admin con las cartas y cualquiera con las fotos que propone.
import { sb, table, photo, upload, removeFiles } from "./api.js";
import { $, $$, esc, icon, sheet, toast, run } from "./ui.js";

const W = 900, H = 1200;
const cv = (w, h) => { const c = document.createElement("canvas"); c.width = w; c.height = h; return c; };
const jpg = (c, q) => new Promise((ok, no) => c.toBlob((b) => (b ? ok(b) : no(new Error("blob"))), "image/jpeg", q));
function draw(q, c) {   // x, y = punto de la foto (0-1) que queda en el centro
  const g = c.getContext("2d"), k = Math.max(c.width / q.w, c.height / q.h) * q.z, hw = c.width / 2 / k / q.w, hh = c.height / 2 / k / q.h;
  q.x = Math.max(hw, Math.min(1 - hw, q.x)); q.y = Math.max(hh, Math.min(1 - hh, q.y)); g.imageSmoothingQuality = "high";
  g.drawImage(q.src, (q.x - hw) * q.w, (q.y - hh) * q.h, hw * 2 * q.w, hh * 2 * q.h, 0, 0, c.width, c.height); return k;
}
export function turned(src, n = 0) {   // n cuartos de vuelta
  for (let i = 0; i < n; i++) { const t = cv(src.height, src.width), g = t.getContext("2d"); g.translate(t.width, 0); g.rotate(Math.PI / 2); g.drawImage(src, 0, 0); src = t; }
  return src;
}
const pose = (src, f) => { const s = turned(src, f?.r || 0); return { src: s, w: s.width, h: s.height, z: f?.z || 1, x: f?.x ?? 0.5, y: f?.y ?? 0.5, r: f?.r || 0 }; };
export const frameOf = (q) => ({ z: +q.z.toFixed(3), x: +q.x.toFixed(4), y: +q.y.toFixed(4), r: q.r });
// Pinta una foto ya encuadrada en un lienzo
export const framed = (src, f, c) => { draw(pose(src, f), c); return c; };
// Miniaturas de propuestas con su encuadre: <canvas data-fp="ruta" data-fr="{…}">
export const thumb = (g) => (g.frame ? `<canvas width="240" height="320" data-fp="${esc(g.photo_path)}" data-fr="${esc(JSON.stringify(g.frame))}"></canvas>` : `<img alt="" data-photo="${esc(g.photo_path)}">`);
export const thumbs = (el) => $$("canvas[data-fp]", el).forEach(async (c) => { const u = await photo(c.dataset.fp); if (!u) return; const i = new Image(); i.src = u; try { await i.decode(); framed(i, JSON.parse(c.dataset.fr), c); } catch {} });

// Hoja para encuadrar. save(q) recibe la foto colocada; al volver se cierra
export function editor(src, { name = "", tier = 1, frame: f = null, hint = "", say = "Guardar encuadre" }, save) {
  const q = pose(src, f);
  const s = sheet(`<h2>Encuadrar</h2><div class="tilt meet"><div class="card t${tier}"><div class="ph"><canvas width="450" height="600" aria-label="Vista previa de ${esc(name || "la foto")}"></canvas></div><i class="fr"></i></div></div><label>Tamaño de la foto<input data-z type="range" min="1" max="3.5" step="0.05" value="${q.z}"></label><p class="hint">Arrastra la foto para moverla y pellizca para ampliarla.${hint}</p><button type="button" class="btn line" data-turn>${icon("replay")} Girar la foto</button><button class="btn big">${say}</button>`, { cls: "detail" });
  const c = $("canvas", s), z = $("[data-z]", s), paint = () => draw(q, c), pts = new Map(); let gap = 0; paint();
  z.oninput = () => { q.z = +z.value; paint(); };
  c.style.touchAction = "none"; c.addEventListener("touchstart", (e) => e.stopPropagation(), { passive: true });
  c.onpointerdown = (e) => { pts.set(e.pointerId, [e.clientX, e.clientY]); try { c.setPointerCapture(e.pointerId); } catch {} gap = 0; };
  c.onpointerup = c.onpointercancel = (e) => { pts.delete(e.pointerId); gap = 0; };
  c.onpointermove = (e) => {
    const p = pts.get(e.pointerId); if (!p) return; const k = Math.max(c.clientWidth / q.w, c.clientHeight / q.h) * q.z / pts.size;
    q.x -= (e.clientX - p[0]) / (k * pts.size * pts.size) / q.w; q.y -= (e.clientY - p[1]) / (k * pts.size * pts.size) / q.h; pts.set(e.pointerId, [e.clientX, e.clientY]);
    if (pts.size === 2) { const [a, b] = [...pts.values()], d = Math.hypot(a[0] - b[0], a[1] - b[1]); if (gap) { q.z = Math.max(1, Math.min(3.5, q.z * d / gap)); z.value = q.z; } gap = d; }
    paint();
  };
  c.addEventListener("wheel", (e) => { e.preventDefault(); q.z = Math.max(1, Math.min(3.5, q.z * (e.deltaY < 0 ? 1.080 : 0.926))); z.value = q.z; paint(); }, { passive: false });
  $("[data-turn]", s).onclick = () => { const t = turned(q.src, 1); Object.assign(q, { src: t, w: t.width, h: t.height, z: 1, x: 0.5, y: 0.5, r: (q.r + 1) % 4 }); z.value = 1; paint(); };
  const b = $(".btn.big", s); b.onclick = () => run(b, () => save(q, s));
  return s;
}

// Volver a encuadrar una carta ya guardada
export async function frame(card, done) {
  let bmp = null; const own = !!card.source_path;
  for (const p of [card.source_path, card.photo_path].filter(Boolean)) { const { data } = await sb.storage.from("fotos").download(p); if (data) { bmp = await createImageBitmap(data).catch(() => null); if (bmp) break; } }
  if (!bmp) return toast("Esa foto no se ha podido abrir. Prueba otra vez.", true);
  editor(bmp, { name: card.name, tier: card.tier, hint: own ? "" : " De esta no se guardó la original, así que solo se puede acercar." }, async (q, s) => {
    const id = crypto.randomUUID(), photo_path = `cartas/${id}.jpg`, thumb_path = `cartas/${id}_m.jpg`, big = cv(W, H), small = cv(360, 480); draw(q, big); small.getContext("2d").imageSmoothingQuality = "high"; small.getContext("2d").drawImage(big, 0, 0, 360, 480);
    await Promise.all([upload(photo_path, await jpg(big, 0.9)), upload(thumb_path, await jpg(small, 0.84))]);
    // La primera vez, la foto que había pasa a ser la original
    try { await table(sb.from("cards").update({ photo_path, thumb_path, source_path: card.source_path || card.photo_path }).eq("id", card.id)); } catch (e) { await removeFiles([photo_path, thumb_path]).catch(() => {}); throw e; }
    await removeFiles([own ? card.photo_path : null, card.thumb_path].filter(Boolean)).catch(() => {}); s.close(); await done(); toast("Encuadre guardado");
  });
}
// El encuadre de una propuesta, en el formato de la cola de publicar (x, y = parte del sobrante)
export function toQueue(src, f, ratio = W / H) {
  const s = turned(src, f.r || 0), k = Math.max(ratio / s.width, 1 / s.height) * f.z, hw = ratio / 2 / k / s.width, hh = 0.5 / k / s.height, at = (c, h) => (h >= 0.4999 ? 0.5 : Math.max(0, Math.min(1, (c - h) / (1 - 2 * h))));
  return { src: s, zoom: f.z, x: at(f.x, hw), y: at(f.y, hh) };
}
