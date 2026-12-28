// Panel → Espacio: cuánto queda, aligerar las fotos antiguas y, si se quiere, quitar las copias pesadas que ya no se usan.
import { rpc, sb, upload, removeFiles, shrink, slim } from "./api.js";
import { $, esc, fmt, icon, toast, run, ask } from "./ui.js";
const FREE = 1024 ** 3, mb = (b) => `${(b / 1048576).toLocaleString("es-ES", { maximumFractionDigits: b < 1e7 ? 1 : 0 })} MB`;
const canWebp = async () => { const c = document.createElement("canvas"); c.width = c.height = 2; return (await new Promise((r) => c.toBlob(r, "image/webp")))?.type === "image/webp"; };
export async function admin(el) {
  el.innerHTML = `<div class="load"></div>`; const s = await rpc("admin_space"), again = () => admin(el), each = Math.max(150e3, Math.min(320e3, +s.recent || 200e3)), left = Math.max(0, FREE - s.used), heavy = s.heavy.reduce((n, x) => n + x.b, 0), old = s.left.reduce((n, x) => n + x.b, 0), k = s.kinds || {}, pct = Math.min(100, (100 * s.used) / FREE);
  el.innerHTML = `<div class="earn"><div><span>Espacio usado</span><b>${mb(s.used)} de 1 GB</b></div><div class="bar"><i style="width:${pct}%"></i></div><p class="hint">Tienes ${fmt(s.photos)} ${s.photos === 1 ? "foto" : "fotos"} y caben unas ${fmt(Math.floor(left / each / 50) * 50)} más.</p></div>
    <dl class="facts">${[["Cartas", k.cards], ["Fotos originales", k.sources], ["Canciones", k.songs], ["Portadas, propuestas y otras", k.other]].map(([n, b]) => `<div><dt>${n}</dt><dd>${mb(b || 0)}</dd></div>`).join("")}<div><dt>Datos del juego</dt><dd>${mb(s.db)} de 500 MB</dd></div></dl>
    ${s.heavy.length ? `<h2>Fotos antiguas</h2><p class="hint">${fmt(s.heavy.length)} ${s.heavy.length === 1 ? "foto pesa" : "fotos pesan"} de más (${mb(heavy)}). Se hace una copia ligera de cada una y se usa esa. Las de ahora no se borran. Deja esta pantalla abierta mientras tanto.</p><button class="btn big" data-go>${icon("bulb")} Aligerar fotos</button>` : `<p class="hint">Todas las fotos están ya aligeradas.</p>`}
    ${s.left.length ? `<h2>Copias que ya no se usan</h2><p class="hint">${fmt(s.left.length)} ${s.left.length === 1 ? "copia pesada" : "copias pesadas"} de fotos ya aligeradas ocupan ${mb(old)}. Compruébalas en el álbum antes de quitarlas: no se pueden recuperar.</p><button class="btn line danger" data-clean>Quitar las copias pesadas</button>` : ""}`;
  $("[data-go]", el)?.addEventListener("click", (e) => run(e.currentTarget, async () => {
    if (!(await canWebp())) return toast("Este navegador no puede hacerlo. Ábrelo en Chrome o en el ordenador.", true);
    const b = $("[data-go]", el); let done = 0, bad = 0, won = 0;
    for (const x of s.heavy) {
      if (!el.isConnected || !b.isConnected) break; b.textContent = `${done + 1} de ${s.heavy.length}`;
      try {
        const { data } = await sb.storage.from("fotos").download(x.p); if (!data) throw new Error("foto");
        const bmp = await createImageBitmap(data), c = document.createElement("canvas"); c.width = bmp.width; c.height = bmp.height; c.getContext("2d").drawImage(bmp, 0, 0); bmp.close();
        const out = await shrink(slim(c, 1200), x.k === "carta" ? 0.78 : 0.84);
        if (out.size < x.b * 0.8) { const id = crypto.randomUUID(), path = x.k === "carta" ? `cartas/${id}.jpg` : `sobres/${id}`; await upload(path, out); try { await rpc("lighter_photo", { p_old: x.p, p_new: path }); won += x.b - out.size; } catch (er) { await removeFiles([path]).catch(() => {}); throw er; } } else await rpc("lighter_photo", { p_old: x.p, p_new: x.p });   // ya no se puede bajar más: no se vuelve a mirar
      } catch (er) { console.warn(er); bad++; } done++;
    }
    toast(bad ? `Hecho, menos ${bad} que no se ${bad === 1 ? "ha" : "han"} podido` : `Hecho: ${mb(won)} menos en descargas`, !!bad); if (el.isConnected) await again();
  }));
  $("[data-clean]", el)?.addEventListener("click", async (e) => { const b = e.currentTarget; if (await ask(`¿Quitar ${fmt(s.left.length)} ${s.left.length === 1 ? "copia" : "copias"}?`, `Se liberan ${mb(old)}. Las fotos siguen en el juego en su versión ligera. No se puede deshacer.`, "Quitar", true)) run(b, async () => { for (let i = 0; i < s.left.length; i += 200) await removeFiles(s.left.slice(i, i + 200).map((x) => x.p)); toast("Espacio liberado"); await again(); }); });
}
