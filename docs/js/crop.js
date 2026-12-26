// Volver a encuadrar una carta ya guardada: arrastrar, pellizcar o usar el control de tamaño.
import { sb, table, upload, removeFiles } from "./api.js";
import { $, esc, icon, sheet, toast, run } from "./ui.js";

const W = 900, H = 1200;
const cv = (w, h) => { const c = document.createElement("canvas"); c.width = w; c.height = h; return c; };
const jpg = (c, q) => new Promise((ok, no) => c.toBlob((b) => (b ? ok(b) : no(new Error("blob"))), "image/jpeg", q));
function draw(q, c) {   // x, y = punto de la foto (0-1) que queda en el centro
  const g = c.getContext("2d"), k = Math.max(c.width / q.w, c.height / q.h) * q.z, hw = c.width / 2 / k / q.w, hh = c.height / 2 / k / q.h;
  q.x = Math.max(hw, Math.min(1 - hw, q.x)); q.y = Math.max(hh, Math.min(1 - hh, q.y)); g.imageSmoothingQuality = "high";
  g.drawImage(q.src, (q.x - hw) * q.w, (q.y - hh) * q.h, hw * 2 * q.w, hh * 2 * q.h, 0, 0, c.width, c.height); return k;
}
export async function frame(card, done) {
  let bmp = null; const own = !!card.source_path;
  for (const p of [card.source_path, card.photo_path].filter(Boolean)) { const { data } = await sb.storage.from("fotos").download(p); if (data) { bmp = await createImageBitmap(data).catch(() => null); if (bmp) break; } }
  if (!bmp) return toast("Esa foto no se ha podido abrir. Prueba otra vez.", true);
  const q = { src: bmp, w: bmp.width, h: bmp.height, z: 1, x: 0.5, y: 0.5 };
  const s = sheet(`<h2>Encuadrar</h2><div class="tilt meet"><div class="card t${card.tier}"><div class="ph"><canvas width="450" height="600" aria-label="Vista previa de ${esc(card.name)}"></canvas></div><i class="fr"></i></div></div><label>Tamaño de la foto<input data-z type="range" min="1" max="3.5" step="0.05" value="1"></label><p class="hint">Arrastra la foto para moverla y pellizca para ampliarla.${own ? "" : " De esta no se guardó la original, así que solo se puede acercar."}</p><button type="button" class="btn line" data-turn>${icon("replay")} Girar la foto</button><button class="btn big">Guardar encuadre</button>`, { cls: "detail" });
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
  $("[data-turn]", s).onclick = () => {   // un cuarto de vuelta cada vez
    const t = cv(q.h, q.w), g = t.getContext("2d"); g.translate(t.width, 0); g.rotate(Math.PI / 2); g.drawImage(q.src, 0, 0);
    Object.assign(q, { src: t, w: t.width, h: t.height, z: 1, x: 0.5, y: 0.5 }); z.value = 1; paint();
  };
  const b = $(".btn.big", s); b.onclick = () => run(b, async () => {
    const id = crypto.randomUUID(), photo_path = `cartas/${id}.jpg`, thumb_path = `cartas/${id}_m.jpg`, big = cv(W, H), small = cv(360, 480); draw(q, big); small.getContext("2d").imageSmoothingQuality = "high"; small.getContext("2d").drawImage(big, 0, 0, 360, 480);
    await Promise.all([upload(photo_path, await jpg(big, 0.9)), upload(thumb_path, await jpg(small, 0.84))]);
    // La primera vez, la foto que había pasa a ser la original
    try { await table(sb.from("cards").update({ photo_path, thumb_path, source_path: card.source_path || card.photo_path }).eq("id", card.id)); } catch (e) { await removeFiles([photo_path, thumb_path]).catch(() => {}); throw e; }
    await removeFiles([own ? card.photo_path : null, card.thumb_path].filter(Boolean)).catch(() => {}); s.close(); await done(); toast("Encuadre guardado");
  });
}
