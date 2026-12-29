// Corta unos segundos de una canción para escucharla antes: si es MP3, sin volver a comprimirla; si no, en WAV pequeño.
const RATE = { 3: [44100, 48000, 32000], 2: [22050, 24000, 16000], 0: [11025, 12000, 8000] }, B1 = [0, 32, 40, 48, 56, 64, 80, 96, 112, 128, 160, 192, 224, 256, 320], B2 = [0, 8, 16, 24, 32, 40, 48, 56, 64, 80, 96, 112, 128, 144, 160];
export function cutMp3(data, from, secs) {
  const b = new Uint8Array(data); let i = 0, t = 0, a = -1, z = -1, frames = 0, lost = 0;
  if (b[0] === 0x49 && b[1] === 0x44 && b[2] === 0x33) i = 10 + ((b[6] & 127) << 21) + ((b[7] & 127) << 14) + ((b[8] & 127) << 7) + (b[9] & 127);
  while (i + 4 < b.length) {
    const v = (b[i + 1] >> 3) & 3, l = (b[i + 1] >> 1) & 3, q = b[i + 2] >> 4, r = (b[i + 2] >> 2) & 3;
    if (b[i] !== 255 || (b[i + 1] & 224) !== 224 || v === 1 || l !== 1 || !q || q === 15 || r === 3) { i++; if (++lost > 65536) break; continue; }
    const hz = RATE[v][r], n = v === 3 ? 1152 : 576, size = Math.floor(((n / 8) * (v === 3 ? B1 : B2)[q] * 1000) / hz) + ((b[i + 2] >> 1) & 1); lost = 0;
    if (a < 0 && t >= from) a = i; if (a >= 0 && t >= from + secs) { z = i; break; } t += n / hz; i += size; frames++;
  }
  if (a < 0 || frames < 40) return null; return new Blob([b.subarray(a, z < 0 ? Math.min(i, b.length) : z)], { type: "audio/mpeg" });
}
export async function cutWav(buf, from, secs) {
  const SR = 16000, n = Math.floor(Math.min(secs, buf.duration - from) * SR), o = new OfflineAudioContext(1, n, SR), s = o.createBufferSource(); s.buffer = buf; s.connect(o.destination); s.start(0, from, secs);
  const x = (await o.startRendering()).getChannelData(0), v = new DataView(new ArrayBuffer(44 + n * 2)), w = (p, t) => [...t].forEach((c, k) => v.setUint8(p + k, c.charCodeAt(0)));
  w(0, "RIFF"); v.setUint32(4, 36 + n * 2, true); w(8, "WAVEfmt "); v.setUint32(16, 16, true); v.setUint16(20, 1, true); v.setUint16(22, 1, true); v.setUint32(24, SR, true); v.setUint32(28, SR * 2, true); v.setUint16(32, 2, true); v.setUint16(34, 16, true); w(36, "data"); v.setUint32(40, n * 2, true);
  for (let i = 0; i < n; i++) v.setInt16(44 + i * 2, Math.max(-1, Math.min(1, x[i])) * 32767, true); return new Blob([v.buffer], { type: "audio/wav" });
}
// Baja el volumen de un MP3 sin descomprimirlo: cada trozo lleva su ganancia y se le resta, en pasos de 1,5 dB. Devuelve null si no es un MP3
export function quieter(data, amp) {
  const b = new Uint8Array(data.slice(0)), down = Math.round(-20 * Math.log10(Math.max(0.0003, amp)) / 1.505); let i = 0, frames = 0, lost = 0; if (down <= 0) return b;
  const bits = (p, n) => { let v = 0; for (let k = 0; k < n; k++) v = (v << 1) | ((b[(p + k) >> 3] >> (7 - ((p + k) & 7))) & 1); return v; }, put = (p, v) => { for (let k = 0; k < 8; k++) { const q = p + k, m = 128 >> (q & 7); b[q >> 3] = (v >> (7 - k)) & 1 ? b[q >> 3] | m : b[q >> 3] & ~m; } };
  if (b[0] === 0x49 && b[1] === 0x44 && b[2] === 0x33) i = 10 + ((b[6] & 127) << 21) + ((b[7] & 127) << 14) + ((b[8] & 127) << 7) + (b[9] & 127);
  while (i + 40 < b.length) {
    const v = (b[i + 1] >> 3) & 3, l = (b[i + 1] >> 1) & 3, q = b[i + 2] >> 4, r = (b[i + 2] >> 2) & 3; if (b[i] !== 255 || (b[i + 1] & 224) !== 224 || v === 1 || l !== 1 || !q || q === 15 || r === 3) { i++; if (++lost > 65536) break; continue; }
    const hz = RATE[v][r], n = v === 3 ? 1152 : 576, size = Math.floor(((n / 8) * (v === 3 ? B1 : B2)[q] * 1000) / hz) + ((b[i + 2] >> 1) & 1), mono = b[i + 3] >> 6 === 3, ch = mono ? 1 : 2, crc = !(b[i + 1] & 1), at = (i + 4 + (crc ? 2 : 0)) * 8; lost = 0;
    let p = at + (v === 3 ? 9 + (mono ? 5 : 3) + 4 * ch : 8 + (mono ? 1 : 2)); for (let g = 0; g < (v === 3 ? 2 : 1) * ch; g++) { put(p + 21, Math.max(0, bits(p + 21, 8) - down)); p += v === 3 ? 59 : 63; }
    if (crc) { b[i + 1] |= 1; b.copyWithin(i + 4, i + 6, i + size); b[i + size - 2] = b[i + size - 1] = 0; }   // sin código de control, que ya no cuadraría
    i += size; frames++;
  }
  return frames > 40 ? b : null;
}
