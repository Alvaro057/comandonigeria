// Copia de seguridad: un ZIP con todas las fotos y los datos, hecho en el móvil.
import { rpc, sb } from "./api.js";

const CRC = Uint32Array.from({ length: 256 }, (_, n) => { for (let k = 0; k < 8; k++) n = n & 1 ? 0xedb88320 ^ (n >>> 1) : n >>> 1; return n >>> 0; });
const crc32 = (b) => { let c = -1; for (let i = 0; i < b.length; i++) c = CRC[(c ^ b[i]) & 255] ^ (c >>> 8); return (c ^ -1) >>> 0; };

export function zip(files) {                          // sin comprimir: los JPG ya lo están
  const parts = [], index = [], d = new Date(); let at = 0;
  const time = (d.getHours() << 11) | (d.getMinutes() << 5) | (d.getSeconds() >> 1), date = ((d.getFullYear() - 1980) << 9) | ((d.getMonth() + 1) << 5) | d.getDate();
  const head = (sig, name, size, crc, extra) => {
    const c = sig === 0x02014b50, v = new DataView(new ArrayBuffer(c ? 46 : 30)); let o = 0;
    const w = (n, x) => { n === 2 ? v.setUint16(o, x, true) : v.setUint32(o, x, true); o += n; };
    w(4, sig); if (c) w(2, 20); w(2, 20); w(2, 0x800); w(2, 0); w(2, time); w(2, date); w(4, crc); w(4, size); w(4, size); w(2, name.length); w(2, 0);
    if (c) { w(2, 0); w(2, 0); w(2, 0); w(4, 0); w(4, extra); }
    return new Uint8Array(v.buffer);
  };
  for (const f of files) {
    const name = new TextEncoder().encode(f.name), crc = crc32(f.data);
    index.push(head(0x02014b50, name, f.data.length, crc, at), name);
    parts.push(head(0x04034b50, name, f.data.length, crc), name, f.data);
    at += 30 + name.length + f.data.length;
  }
  const size = index.reduce((n, b) => n + b.length, 0), v = new DataView(new ArrayBuffer(22));
  v.setUint32(0, 0x06054b50, true); v.setUint16(8, files.length, true); v.setUint16(10, files.length, true); v.setUint32(12, size, true); v.setUint32(16, at, true);
  return new Blob([...parts, ...index, new Uint8Array(v.buffer)], { type: "application/zip" });
}

export async function backup(progress) {
  const data = await rpc("admin_export");
  const safe = (s) => String(s).replace(/[\\/:*?"<>|\u0000-\u001f]/g, " ").trim() || "sin nombre", tiers = Object.fromEntries((data.rarezas || []).map((r) => [r.tier, r.name]));
  const cols = data.colecciones || [], cards = data.cartas || [];
  const want = cards.map((c) => [`fotos/${safe(cols.find((k) => k.id === c.collection_id)?.name || "Otras")}/${String(c.number).padStart(4, "0")} ${safe(c.name)} (${tiers[c.tier]}).jpg`, c.photo_path]);
  for (const k of cols) if (k.cover_path) want.push([`sobres/${safe(k.name)}.webp`, k.cover_path]);
  const g = data.ajustes?.[0]?.general_cover; if (g) want.push(["sobres/General.webp", g]);
  const files = [{ name: "datos.json", data: new TextEncoder().encode(JSON.stringify(data, null, 1)) }];
  let done = 0, lost = 0;
  const work = async () => {
    for (let w; (w = want.shift()); ) {
      const { data: b } = await sb.storage.from("fotos").download(w[1]);
      if (b) files.push({ name: b.type === "image/webp" ? w[0].replace(/\.jpg$/, ".webp") : w[0], data: new Uint8Array(await b.arrayBuffer()) }); else lost++;
      progress(++done, done + want.length);
    }
  };
  await Promise.all([work(), work(), work(), work()]);
  const blob = zip(files), a = document.createElement("a");
  a.href = URL.createObjectURL(blob); a.download = `comando-nigeria-${new Date().toISOString().slice(0, 10)}.zip`;
  document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 60000);
  return { photos: files.length - 1, lost };
}
