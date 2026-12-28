// Portada de una colección: vale un diseño de sobre hecho o cualquier foto, que toma forma de sobre.
import { $, esc, sheet, toast } from "./ui.js";

const W = 800, H = 1200, K = W / 1024;
const SHAPE = new Path2D("M90 28H934V122C905 190 908 300 908 460V1150C908 1290 912 1360 938 1420V1510H78V1420C112 1360 116 1290 116 1150V460C116 300 118 190 90 122Z");
const CROWN = new Path2D("M12 62L2 18l27 17L50 2l21 33 27-17-10 44c-25-7-51-7-76 0z");

function plain(c, src) { const g = c.getContext("2d"), r = Math.min(W / src.width, H / src.height); g.clearRect(0, 0, W, H); g.drawImage(src, (W - src.width * r) / 2, (H - src.height * r) / 2, src.width * r, src.height * r); }
function wrapped(c, q, name) {
  const g = c.getContext("2d"), src = q.src; g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, W, H); g.save(); g.scale(K, K);
  g.save(); g.clip(SHAPE);
  const r = Math.max(1024 / src.width, 1536 / src.height) * q.zoom, w = src.width * r, h = src.height * r; g.imageSmoothingQuality = "high"; g.drawImage(src, (1024 - w) * q.x, (1536 - h) * q.y, w, h);
  let m = g.createLinearGradient(0, 860, 0, 1420); m.addColorStop(0, "#0b061400"); m.addColorStop(0.55, "#0b0614c8"); m.addColorStop(1, "#0b0614f2"); g.fillStyle = m; g.fillRect(0, 0, 1024, 1536);
  m = g.createLinearGradient(0, 0, 0, 380); m.addColorStop(0, "#0b0614d8"); m.addColorStop(1, "#0b061400"); g.fillStyle = m; g.fillRect(0, 0, 1024, 380);
  // Volumen del plástico
  m = g.createLinearGradient(80, 0, 940, 0); m.addColorStop(0, "#0009"); m.addColorStop(0.1, "#fff3"); m.addColorStop(0.17, "#fff0"); m.addColorStop(0.62, "#fff0"); m.addColorStop(0.72, "#ffffff26"); m.addColorStop(0.8, "#fff0"); m.addColorStop(0.93, "#0003"); m.addColorStop(1, "#000a"); g.fillStyle = m; g.fillRect(0, 0, 1024, 1536);
  g.fillStyle = "#ffffff16"; g.beginPath(); g.moveTo(120, 760); g.lineTo(560, 124); g.lineTo(700, 124); g.lineTo(120, 960); g.fill();
  // Cierres dentados
  for (const y of [28, 1420]) { m = g.createLinearGradient(80, 0, 940, 0); m.addColorStop(0, "#2a0f49"); m.addColorStop(0.5, "#b678f5"); m.addColorStop(1, "#2a0f49"); g.fillStyle = m; g.fillRect(70, y, 880, 94); g.fillStyle = "#12071fb0"; for (let i = 0; i < 28; i++) g.fillRect(76 + i * 32.8, y, 14, 94); }
  g.restore();
  g.strokeStyle = "#b267ff"; g.lineWidth = 6; g.stroke(SHAPE); g.strokeStyle = "#d9a6ff"; g.lineWidth = 4; g.beginPath(); g.moveTo(92, 124); g.lineTo(932, 124); g.moveTo(80, 1418); g.lineTo(936, 1418); g.stroke();
  g.textAlign = "center"; g.shadowColor = "#000"; g.shadowBlur = 18;
  g.save(); g.translate(462, 158); g.fillStyle = "#e0b95c"; g.fill(CROWN); g.restore();
  g.fillStyle = "#fff"; g.font = "46px Marcellus, serif"; g.letterSpacing = "8px"; g.fillText("COMANDO NIGERIA", 516, 286); g.letterSpacing = "0px";
  // Nombre: hasta dos líneas y al tamaño que quepa
  const words = (name || "Tu colección").split(" "), max = 720; let size = 128, lines;
  for (; size > 40; size -= 4) { g.font = `${size}px Marcellus, serif`; lines = [""]; for (const w of words) { const t = lines.at(-1) ? `${lines.at(-1)} ${w}` : w; if (g.measureText(t).width <= max || !lines.at(-1)) lines[lines.length - 1] = t; else lines.push(w); } if (lines.length <= 2 && lines.every((l) => g.measureText(l).width <= max)) break; }
  const y0 = 1270 - (lines.length - 1) * size * 1.050; m = g.createLinearGradient(0, y0 - size, 0, 1290); m.addColorStop(0, "#fff"); m.addColorStop(1, "#dccbf5"); g.fillStyle = m; lines.forEach((l, i) => g.fillText(l, 512, y0 + i * size * 1.050));
  g.shadowBlur = 0; g.fillStyle = "#e0b95c"; g.fillRect(332, 1322, 360, 3); g.font = "40px Marcellus, serif"; g.fillText("TCG", 512, 1378); g.restore();
}
// Si el sobre viene sobre un fondo liso negro o blanco, se le quita. No toca nada si no lo ve claro
function cutout(c, most = 0.4) {
  const g = c.getContext("2d", { willReadFrequently: true }), { width: w, height: h } = c, im = g.getImageData(0, 0, w, h), d = im.data, at = (x, y) => (y * w + x) * 4;
  const cs = [at(2, 2), at(w - 3, 2), at(2, h - 3), at(w - 3, h - 3)]; if (cs.some((i) => d[i + 3] < 200)) return false;
  const lum = cs.map((i) => (d[i] + d[i + 1] + d[i + 2]) / 3), dark = lum.every((v) => v < 14), light = lum.every((v) => v > 244); if (!dark && !light) return false;
  const near = (i) => (dark ? Math.max(d[i], d[i + 1], d[i + 2]) < 20 : Math.min(d[i], d[i + 1], d[i + 2]) > 238), seen = new Uint8Array(w * h), st = []; let n = 0;
  const push = (p) => { if (!seen[p] && near(p * 4)) { seen[p] = 1; n++; st.push(p); } };
  for (let x = 0; x < w; x++) { push(x); push((h - 1) * w + x); } for (let y = 0; y < h; y++) { push(y * w); push(y * w + w - 1); }
  while (st.length) { const p = st.pop(), x = p % w; if (x) push(p - 1); if (x < w - 1) push(p + 1); if (p >= w) push(p - w); if (p < w * (h - 1)) push(p + w); }
  if (n < w * h * 0.02 || n > w * h * most || seen[(h >> 1) * w + (w >> 1)]) return false;
  for (let p = 0; p < seen.length; p++) if (seen[p]) d[p * 4 + 3] = 0; else if (p % w && p % w < w - 1 && p >= w && p < w * (h - 1) && seen[p - 1] + seen[p + 1] + seen[p - w] + seen[p + w] >= 1) d[p * 4 + 3] = 130;
  g.putImageData(im, 0, 0); return true;
}
// Portada ya enviada: la devuelve sin fondo si lo tenía, o tal cual
export async function clean(blob) {
  try { const b = await createImageBitmap(blob), c = document.createElement("canvas"); c.width = b.width; c.height = b.height; c.getContext("2d", { willReadFrequently: true }).drawImage(b, 0, 0); return cutout(c) ? await new Promise((r) => c.toBlob((x) => r(x || blob), "image/webp", 0.9)) : blob; } catch { return blob; }
}
// Cofre: la imagen entera, centrada en un cuadrado y sin fondo liso
export async function square(file) {
  let b; try { b = await createImageBitmap(file); } catch { toast("Esa imagen no se ha podido leer. Prueba en JPG o PNG.", true); return null; }
  const k = Math.min(1, 1200 / Math.max(b.width, b.height)), c = document.createElement("canvas"); c.width = Math.round(b.width * k); c.height = Math.round(b.height * k); c.getContext("2d", { willReadFrequently: true }).drawImage(b, 0, 0, c.width, c.height); b.close(); cutout(c, 0.85);
  const o = document.createElement("canvas"), r = 900 / Math.max(c.width, c.height); o.width = o.height = 900; o.getContext("2d").drawImage(c, (900 - c.width * r) / 2, (900 - c.height * r) / 2, c.width * r, c.height * r); return new Promise((ok) => o.toBlob(ok, "image/webp", 0.9));
}
// Devuelve la portada lista para subir, o null si se cierra sin elegir
export async function makeCover(file, name) {
  let bmp; try { bmp = await createImageBitmap(file); } catch { toast("Esa imagen no se ha podido leer. Prueba en JPG o PNG.", true); return null; }
  const k = Math.min(1, 1600 / Math.max(bmp.width, bmp.height)), src = document.createElement("canvas"); src.width = Math.round(bmp.width * k); src.height = Math.round(bmp.height * k);
  const g = src.getContext("2d", { willReadFrequently: true }); g.drawImage(bmp, 0, 0, src.width, src.height); bmp.close(); cutout(src);
  const px = g.getImageData(0, 0, src.width, src.height).data, clear = [0, src.width - 1, src.width * (src.height - 1), src.width * src.height - 1].filter((i) => px[i * 4 + 3] < 40).length >= 3;   // esquinas transparentes: ya es un sobre
  await Promise.all([document.fonts.load("60px Marcellus"), document.fonts.ready]).catch(() => {});
  const q = { src, zoom: 1, x: 0.5, y: 0.35 }; let wrap = !clear;
  return new Promise((done) => {
    let out = null;
    const s = sheet(`<h2>Portada de ${esc(name || "la colección")}</h2><canvas class="coverpv" width="${W}" height="${H}" aria-label="Vista previa de la portada"></canvas>
      <label class="tick"><input type="checkbox" data-w ${wrap ? "checked" : ""}> Darle forma de sobre</label><div data-f><label>Tamaño de la foto<input data-z type="range" min="1" max="3" step="any" value="1"></label><p class="hint">Arrastra la foto para moverla.</p></div><button class="btn big">Usar esta portada</button>`, { onclose: () => done(out) });
    const c = $("canvas", s), draw = () => { c.getContext("2d").setTransform(1, 0, 0, 1, 0, 0); wrap ? wrapped(c, q, name) : plain(c, src); $("[data-f]", s).hidden = !wrap; };
    draw();
    $("[data-w]", s).onchange = (e) => { wrap = e.target.checked; draw(); }; $("[data-z]", s).oninput = (e) => { q.zoom = +e.target.value; draw(); };
    let at = null, raf = 0; c.style.touchAction = "none"; c.addEventListener("touchstart", (e) => e.stopPropagation(), { passive: true });
    c.onpointerdown = (e) => { if (!wrap) return; at = [e.clientX, e.clientY]; c.setPointerCapture(e.pointerId); }; c.onpointerup = c.onpointercancel = () => (at = null);
    c.onpointermove = (e) => {
      if (!at) return; const r = Math.max(c.clientWidth / src.width, c.clientHeight / src.height) * q.zoom, rx = src.width * r - c.clientWidth, ry = src.height * r - c.clientHeight, cl = (v) => Math.max(0, Math.min(1, v));
      if (rx > 1) q.x = cl(q.x - (e.clientX - at[0]) / rx); if (ry > 1) q.y = cl(q.y - (e.clientY - at[1]) / ry); at = [e.clientX, e.clientY]; cancelAnimationFrame(raf); raf = requestAnimationFrame(draw);
    };
    $(".btn", s).onclick = () => { cancelAnimationFrame(raf); draw(); c.toBlob((b) => { out = b; s.close(); }, "image/webp", 0.88); };
  });
}
