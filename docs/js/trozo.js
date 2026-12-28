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
