// Lazos de Sangre: repartir la carta de una quedada, subir su marco y destaparla.
import { sb, table, rpc, upload, removeFiles, photo } from "./api.js";
import { $, $$, esc, icon, ava, bondMark, loadPhotos, toast, run, sheet, ask, calm, wait, sound, useFrame } from "./ui.js";
import { reveal } from "./pack.js";

const W = 900, H = 1200;
const canvas = (w, h) => { const c = document.createElement("canvas"); c.width = w; c.height = h; return c; };
const toBlob = (c, type, q) => new Promise((ok, no) => c.toBlob((b) => (b ? ok(b) : no(new Error("blob"))), type, q));

// Encuadre. Con zoom por debajo de 1 cabe la foto entera (las de grupo suelen ser apaisadas) sobre su propio fondo desenfocado.
function draw(q, c) {
  const g = c.getContext("2d"), w = c.width, h = c.height, { width: sw, height: sh } = q.src, cover = Math.max(w / sw, h / sh), k = cover * q.zoom;
  g.imageSmoothingEnabled = true; g.imageSmoothingQuality = "high";
  if (sw * k < w - 1 || sh * k < h - 1) {
    const s = canvas(18, 24), t = s.getContext("2d"), z = Math.max(18 / sw, 24 / sh); t.drawImage(q.src, (18 - sw * z) / 2, (24 - sh * z) / 2, sw * z, sh * z);
    g.drawImage(s, 0, 0, w, h); g.fillStyle = "#0a0206a6"; g.fillRect(0, 0, w, h);
  }
  g.drawImage(q.src, (w - sw * k) * (sw * k > w ? q.x : 0.5), (h - sh * k) * (sh * k > h ? q.y : 0.5), sw * k, sh * k);
}

// Una quedada: foto, nombre y quién estuvo. Sirve para crearla y para cambiarla.
export async function meet({ bond, again, file, card }) {
  let q = null;
  if (file) {
    try { const bmp = await createImageBitmap(file), k = Math.min(1, 2200 / Math.max(bmp.width, bmp.height)), c = canvas(Math.round(bmp.width * k), Math.round(bmp.height * k)); c.getContext("2d").drawImage(bmp, 0, 0, c.width, c.height); q = { src: c, zoom: 1, x: 0.5, y: 0.5 }; }
    catch { return toast("Esa foto no se ha podido leer. Prueba en JPG o PNG.", true); }
  }
  const [people, had] = await Promise.all([rpc("admin_members"), card ? rpc("bond_people", { p_card: card.id }) : []]).catch((e) => { toast(e.message, true); return []; });
  if (!people) return;
  const on = new Set(had.map((p) => p.id)), fit = q ? Math.min(W / q.src.width, H / q.src.height) / Math.max(W / q.src.width, H / q.src.height) : 1;
  if (q && q.src.width > q.src.height) q.zoom = fit;   // apaisada: que se vea a todo el mundo
  const s = sheet(`<h2>${card ? "Cambiar carta" : "Nueva quedada"}</h2><div class="tilt meet"><div class="card t8"><div class="ph">${q ? "<canvas></canvas>" : `<img alt="${esc(card.name)}" data-photo="${esc(card.photo_path)}">`}</div><i class="fr"></i></div></div>
    <form>${q ? `<label>Tamaño de la foto<input data-z type="range" min="${fit.toFixed(3)}" max="3" step="any" value="${q.zoom}"></label><p class="hint">Arrastra la foto para encuadrarla.</p>` : ""}<label>Nombre<input name="nm" maxlength="40" required autocomplete="off" value="${esc(card?.name || "")}" placeholder="Cena de Navidad"></label>
    <div class="sec"><h3>¿Quién estuvo?</h3><button type="button" class="link" data-all></button></div><div class="people">${people.map((p) => `<button type="button" data-p="${p.id}" aria-pressed="${on.has(p.id)}">${ava(p.display_name)}<span>${esc(p.display_name)}</span>${icon("check")}</button>`).join("")}</div><button class="btn big"></button></form>
    ${card ? `<div class="row"><button class="btn line" data-st>${card.status === "published" ? "Retirar" : "Volver a mostrar"}</button><button class="btn danger" data-del>Eliminar</button></div>` : ""}`, { cls: "detail" });
  const go = $("form .btn", s), all = $("[data-all]", s);
  const count = () => { go.textContent = card ? "Guardar cambios" : on.size ? `Repartir a ${on.size} ${on.size === 1 ? "persona" : "personas"}` : "Marca quién estuvo"; all.textContent = on.size === people.length ? "Ninguno" : "Todos"; $$("[data-p]", s).forEach((b) => b.setAttribute("aria-pressed", on.has(b.dataset.p))); };
  count(); loadPhotos(s);
  $$("[data-p]", s).forEach((b) => (b.onclick = () => { on.has(b.dataset.p) ? on.delete(b.dataset.p) : on.add(b.dataset.p); count(); }));
  all.onclick = () => { const full = on.size === people.length; on.clear(); if (!full) people.forEach((p) => on.add(p.id)); count(); };
  if (q) {
    const cv = $("canvas", s); cv.width = 450; cv.height = 600; draw(q, cv);
    $("[data-z]", s).oninput = (e) => { q.zoom = +e.target.value; draw(q, cv); };
    let at = null; cv.style.touchAction = "none";
    cv.onpointerdown = (e) => { at = [e.clientX, e.clientY]; cv.setPointerCapture(e.pointerId); };
    cv.onpointerup = cv.onpointercancel = () => (at = null);
    cv.onpointermove = (e) => {
      if (!at) return;
      const k = Math.max(cv.clientWidth / q.src.width, cv.clientHeight / q.src.height) * q.zoom, rx = q.src.width * k - cv.clientWidth, ry = q.src.height * k - cv.clientHeight, cl = (v) => Math.max(0, Math.min(1, v));
      if (rx > 1) q.x = cl(q.x - (e.clientX - at[0]) / rx);
      if (ry > 1) q.y = cl(q.y - (e.clientY - at[1]) / ry);
      at = [e.clientX, e.clientY]; draw(q, cv);
    };
  }
  let id = card?.id;   // si algo falla a medias, reintentar no duplica la carta
  $("form", s).onsubmit = async (e) => {
    e.preventDefault(); const name = e.target.nm.value.trim();
    if (!on.size) return toast("Marca al menos a una persona", true);
    if (!name) return toast("Ponle nombre a la carta", true);
    const out = had.filter((p) => !on.has(p.id));
    if (out.length && !(await ask(out.length === 1 ? `¿Quitársela a ${out[0].name}?` : `¿Quitársela a ${out.length} personas?`, "Dejarán de tener esta carta. Si era su única de Lealtad, el álbum vuelve a ser secreto para ellos.".replace("Dejarán", out.length === 1 ? "Dejará" : "Dejarán").replace("ellos", out.length === 1 ? "esa persona" : "ellos"), "Quitar", true))) return;
    run(go, async () => {
      if (!id) {
        const u = crypto.randomUUID(), photo_path = `cartas/${u}.jpg`, thumb_path = `cartas/${u}_m.jpg`, big = canvas(W, H), small = canvas(360, 480);
        go.textContent = "Subiendo la foto"; draw(q, big); draw(q, small);
        await Promise.all([upload(photo_path, await toBlob(big, "image/jpeg", 0.88)), upload(thumb_path, await toBlob(small, "image/jpeg", 0.82))]);
        try { id = (await table(sb.from("cards").insert({ collection_id: bond.id, tier: 8, name, photo_path, thumb_path, status: "published" }).select("id").single())).id; }
        catch (err) { await removeFiles([photo_path, thumb_path]).catch(() => {}); throw err; }
      } else if (card && name !== card.name) await table(sb.from("cards").update({ name }).eq("id", id));
      const n = await rpc("give_bond", { p_card: id, p_users: [...on] });
      s.close(); await again(); toast(card ? "Cambios guardados" : `Carta repartida a ${n} ${n === 1 ? "persona" : "personas"}`);
    }).finally(count);
  };
  $("[data-st]", s)?.addEventListener("click", (e) => run(e.target, async () => { const st = card.status === "published" ? "withdrawn" : "published"; await table(sb.from("cards").update({ status: st }).eq("id", card.id)); s.close(); await again(); toast(st === "published" ? "Vuelve a estar en sus álbumes" : "Retirada de sus álbumes"); }));
  $("[data-del]", s)?.addEventListener("click", async (e) => {
    const b = e.target; if (!(await ask("¿Eliminar esta carta?", "Se borra para siempre, también de los álbumes de quienes la tienen.", "Eliminar", true))) return;
    run(b, async () => { await table(sb.from("cards").delete().eq("id", card.id)); await removeFiles([card.photo_path, card.thumb_path]); s.close(); await again(); toast("Carta eliminada"); });
  });
}

// Marco propio. Si el centro no viene transparente, se vacía solo a partir del color del medio.
export async function frameFile(file, bond, upd) {
  let bmp; try { bmp = await createImageBitmap(file); } catch { return toast("Esa imagen no se ha podido leer. Prueba en PNG.", true); }
  const c = canvas(W, H), g = c.getContext("2d", { willReadFrequently: true }); g.drawImage(bmp, 0, 0, W, H);
  const px = g.getImageData(0, 0, W, H), d = px.data, mid = (W * (H / 2) + W / 2) * 4;
  if (d[mid + 3] > 20) {
    const [R, G, B] = [d[mid], d[mid + 1], d[mid + 2]], near = (i) => d[i + 3] && Math.abs(d[i] - R) + Math.abs(d[i + 1] - G) + Math.abs(d[i + 2] - B) < 70, stack = [mid / 4];
    while (stack.length) { const p = stack.pop(), i = p * 4; if (!near(i)) continue; d[i + 3] = 0; const x = p % W; if (x) stack.push(p - 1); if (x < W - 1) stack.push(p + 1); if (p >= W) stack.push(p - W); if (p < W * (H - 1)) stack.push(p + W); }
    g.putImageData(px, 0, 0);
  }
  let hole = 0; for (let y = 200; y < 1000; y += 10) for (let x = 150; x < 750; x += 10) if (d[(y * W + x) * 4 + 3] < 20) hole++;
  if (hole / 4800 < 0.85) return toast("El centro del marco tiene que ser transparente o de un solo color, para que se vea la foto.", true);
  const url = c.toDataURL("image/webp", 0.8);
  const s = sheet(`<h2>¿Usar este marco?</h2><div class="tilt meet"><div class="card t8"><div class="ph demo">${bondMark()}</div><i class="fr"></i></div></div><p class="hint">Se verá así en todas las cartas de Lealtad.</p><button class="btn big">Usar este marco</button>`, { cls: "detail" });
  $(".fr", s).style.background = `url("${url}") center/100% 100%`;
  $(".btn", s).onclick = (e) => run(e.target, async () => {
    const path = `sobres/${crypto.randomUUID()}`, old = bond.frame_path; await upload(path, await toBlob(c, "image/webp", 0.92)); await upd({ frame_path: path });
    if (old) await removeFiles([old]).catch(() => {}); await useFrame(path); s.close(); toast("Marco cambiado");
  });
}

// Para quien estuvo: los hilos se juntan, se anudan y sale la carta
export async function unveil(me, done) {
  const name = me.collections.find((k) => k.secret)?.name || "Lazos de Sangre", el = document.createElement("div"), quick = calm();
  const cx = 0, cy = 0, thread = Array.from({ length: 16 }, (_, i) => { const a = (i / 16) * 6.283 + 0.2, r = 620, s = i % 2 ? 1 : -1, x = cx + Math.cos(a) * r, y = cy + Math.sin(a) * r; return `<path pathLength="1" stroke="${i % 2 ? "#d9a441" : "#c4163a"}" style="--d:${(i * 55) | 0}ms" d="M${x | 0} ${y | 0}C${(cx + Math.cos(a + s * 0.7) * 330) | 0} ${(cy + Math.sin(a + s * 0.7) * 330) | 0} ${(cx + Math.cos(a - s * 0.9) * 170) | 0} ${(cy + Math.sin(a - s * 0.9) * 170) | 0} ${cx} ${cy}"/>`; }).join("");
  el.id = "lazos"; el.tabIndex = -1; el.setAttribute("role", "dialog"); el.setAttribute("aria-modal", "true"); el.setAttribute("aria-label", name);
  el.innerHTML = `<div class="knot"><svg class="threads" viewBox="-620 -620 1240 1240" aria-hidden="true">${thread}</svg><div>${bondMark()}</div></div><div class="ltxt"><p>Solo para los que estuvisteis</p><h2>${esc(name)}</h2><p>Tienes una carta que no se compra, no se cambia y no sale en ningún sobre.</p></div><button class="btn big">Destapar</button>`;
  document.body.append(el); el.focus({ preventScroll: true });
  if (!quick) (async () => { await wait(500); for (const t of [700, 620, 540, 460]) { if (!el.isConnected || el.classList.contains("bye")) return; sound.beat(); try { navigator.vibrate?.(35); } catch {} await wait(t); } if (el.isConnected) sound.boom(0.3); })();
  else el.classList.add("still");
  const b = $(".btn", el);
  b.onclick = () => run(b, async () => {
    const r = await rpc("open_bond");
    if (!r.cards.length) { el.remove(); return done(); }
    await Promise.race([Promise.all(r.cards.map((c) => photo(c.photo_path))), wait(8000)]);
    el.classList.add("bye"); setTimeout(() => el.remove(), 450);
    if (r.first) toast(`Has desbloqueado ${name}`);
    reveal({ cards: r.cards }, me.rarities, done, { single: r.cards.length === 1, title: name, anthem: true });
  });
}
