// Ztarders: la música por capas, el ambiente y los sonidos grabados. Se compone todo en banda-sonora/ (zt.py y zfx.py)
import { sound, music } from "./ui.js";
import { level } from "./zsonido.js";
const IDX = {"pistola":[0.1,0.336],"recortada":[0.4961,0.731],"subfusil":[1.2871,0.191],"fusil":[1.5379,0.362],"barredora":[1.9598,0.428],"as":[2.4476,1.271],"ases":[3.7785,0.261],"casa":[4.0993,0.313],"baraja":[4.472,0.169],"fichas":[4.7005,0.418],"rayo":[5.1782,0.5],"carbon":[5.7382,0.644],"ballesta":[6.4422,0.348],"bolas":[6.85,0.423],"gemido0":[7.3329,1.3],"gemido1":[8.6929,1.7],"gemido2":[10.4529,1.1],"gemido3":[11.6129,1.9],"gemido4":[13.5729,1.5],"gemido5":[15.1329,0.9],"ataque0":[16.0929,0.6],"ataque1":[16.7529,0.5],"ataque2":[17.3129,0.7],"ataque3":[18.0729,0.55],"cae0":[18.6829,0.72],"cae1":[19.4624,0.916],"cae2":[20.4381,0.62],"cae3":[21.1181,0.82],"elfo0":[21.9981,1.0],"elfo1":[23.0581,0.8],"elfo2":[23.9181,1.2],"perro0":[25.1781,1.0],"perro1":[26.2381,0.64],"aullido":[26.9381,3.229],"reno":[30.2266,1.0],"jefe":[31.2866,3.321],"jefa":[34.6675,2.878],"muerejefe":[37.6055,3.311],"carne0":[40.9764,0.16],"carne1":[41.1964,0.19],"carne2":[41.4464,0.22],"cabeza":[41.7264,0.289],"madera0":[42.0754,0.2],"nieve0":[42.3354,0.158],"piedra0":[42.553,0.109],"madera1":[42.7221,0.2],"nieve1":[42.9821,0.165],"piedra1":[43.2069,0.172],"madera2":[43.4385,0.2],"nieve2":[43.6985,0.164],"piedra2":[43.9226,0.172],"rompe0":[44.1551,0.323],"rompe1":[44.538,0.462],"clava":[45.0602,0.25],"puerta":[45.3702,1.637],"bum0":[47.0676,1.667],"bum1":[48.7941,1.757],"sacar":[50.6115,0.14],"meter":[50.8115,0.249],"cartucho":[51.1203,0.1],"casq0":[51.2803,0.196],"casq1":[51.5359,0.195],"seco":[51.7906,0.084],"moneda":[51.9345,0.76],"trago":[52.7545,1.3],"mejora":[54.1145,3.815],"luz":[57.9894,2.497],"trueno":[60.5468,2.387],"chispa":[62.9937,0.4],"hielo":[63.4537,0.593],"migas":[64.1067,0.422],"cascabel":[64.589,0.68],"cadena":[65.3293,0.627],"corazon":[66.0164,0.47],"bruma":[66.5464,2.271],"suelta":[68.8778,0.18],"pasa":[69.1178,0.287],"ronda":[69.4648,4.406],"rondan":[73.9307,5.046],"libre":[79.0369,3.828],"libren":[82.9248,3.127],"fin":[86.112,4.716],"finn":[90.8877,5.338]};
const R = Math.random, clamp = (v, a, b) => Math.max(a, Math.min(b, v));
// Cada bucle trae medio segundo de más por cada lado, para que el relleno del mp3 no se oiga al repetir
const MAPA = { casino: { p: "cas", end: 30.5 }, navidad: { p: "nav", end: 31.804354 }, metro: { p: "met", end: 28.192313 }, penal: { p: "pen", end: 31.804354 }, pinaco: { p: "pin", end: 25.763152 }, hotel: { p: "hot", end: 21.369569 } };
const get = (n) => fetch(`audio/z/${n}.mp3?1`).then((r) => { if (!r.ok) throw new Error(r.status); return r.arrayBuffer(); }).then((b) => music.context().decodeAudioData(b));
let sprite = null, asked = null, shift = 0; const last = {};
export const preparar = () => (asked ||= get("fx").then((b) => { const d = b.getChannelData(0), sr = b.sampleRate; let i = 0; while (i < sr && Math.abs(d[i]) < 0.05) i++; shift = clamp(i / sr - 0.1, 0, 0.08); sprite = b; }).catch((e) => { asked = null; console.error(e); }));
// Un sonido por su nombre; con # elige uno al azar de los de su familia. false si aún no está cargado
export function suena(k, { v = 1, rate = 1, pan = 0, send = 0.08, cut = 0, at = 0, gap = 0, vary = 0.06 } = {}) {
  if (!sprite) return false; if (k.endsWith("#")) { const b = k.slice(0, -1); let n = 0; while (IDX[b + n]) n++; k = b + ((R() * n) | 0); } const q = IDX[k]; if (!q) return false;
  if (gap) { const n = performance.now(), g = k.replace(/\d+$/, ""); if (n - (last[g] || 0) < gap) return true; last[g] = n; }
  sound.play(sprite, q[0] + shift, q[1], { vol: v * 1.4, rate: rate * (1 + (R() - 0.5) * 2 * vary), pan, send, cut, at }); return true;
}
// Los sonidos del tren van en su propio archivo, que solo se baja al jugar en el Metro
const TREN = { pasa: [0, 5], bocina: [5.5, 1.9], aviso: [7.6, 2.2], frenos: [10, 2.5], puertas: [13, 1.4], silbato: [14.6, 1.4] }; let vias = null, pedido = null;
export const prepararTren = () => (pedido ||= get("tren").then((b) => (vias = b)).catch((e) => { pedido = null; console.error(e); }));
export const tren = (k, v = 1, o = {}) => { if (vias && v > 0.02) sound.play(vias, TREN[k][0] + 0.03, TREN[k][1], { vol: v * 1.4, rate: o.rate || 1, pan: o.pan || 0, send: 0.1, cut: o.cut || 0, at: o.at || 0 }); };
// El oído está en quien juega: lo de lejos suena más flojo, más apagado y hacia su lado
export const oido = (me) => (k, x, y, o = {}) => { const dx = x - me.x, d = Math.hypot(dx, y - me.y), far = o.far || 460; if (d > far * 1.5) return !!sprite; const g = 1 / (1 + (d / (far * 0.42)) ** 2); return suena(k, { ...o, v: (o.v ?? 1) * g, pan: clamp(dx / 260, -0.85, 0.85), cut: d > 170 ? Math.max(900, 9000 - d * 15) : o.cut || 0, send: (o.send ?? 0.08) + Math.min(0.25, d / 1600) }); };

// ── Música ── tres capas a la vez: calma, combate y jefe. Solo cambia cuánto se oye cada una
export function banda(map) {
  const { p, end } = MAPA[map]; let off = false, G = null, amb = null, out = null, filt = null, S = [], now = [0, 0, 0], air = 0, cutNow = 0; const ac = music.context();
  const loop = (b, node, e) => { const s = ac.createBufferSource(), g = ac.createGain(); s.buffer = b; s.loop = true; s.loopStart = 0.5; s.loopEnd = e; g.gain.value = 0; s.connect(g).connect(node); S.push(s); return [s, g]; };
  (async () => {
    try {
      out = ac.createGain(); out.gain.value = 0; filt = ac.createBiquadFilter(); filt.type = "lowpass"; filt.frequency.value = 18000; filt.connect(out).connect(ac.destination);
      const a = await get(`${p}0`); if (off) return; const af = ac.createBiquadFilter(), ag = ac.createGain(); af.type = "lowpass"; af.frequency.value = 9000; af.connect(ag).connect(ac.destination); const [as, g] = loop(a, af, 24.5); as.start(0, 0.5); amb = { g, af };
      const L = await Promise.all([1, 2, 3].map((n) => get(p + n))); if (off) return; const t = ac.currentTime + 0.1; G = L.map((b) => { const [s, g] = loop(b, filt, end); s.start(t, 0.5); return g; });
    } catch (e) { console.error(e); }
  })();
  return {
    // hot de 0 a 1: cuánto aprietan; boss: hay jefe; dull: se oye como desde otra habitación; mute: suena otra cosa
    tick(dt, { hot, boss, dull, mute, open }) {
      const k = Math.min(1, dt * 1.6), on = sound.on && music.on, want = mute ? [0, 0, 0] : boss ? [0.25, 0.55, 1] : [1 - hot * 0.45, hot > 0 ? 0.3 + hot * 0.7 : 0, 0]; want.forEach((w, i) => (now[i] += (w - now[i]) * k * (w > now[i] ? 1 : 0.45)));
      const t = ac.currentTime; if (G) { G.forEach((g, i) => g.gain.setTargetAtTime(now[i], t, 0.08)); out.gain.setTargetAtTime(on ? level("mus") * 1.5 : 0, t, 0.15); const c = dull ? 650 : 18000; if (c !== cutNow) { cutNow = c; filt.frequency.setTargetAtTime(c, t, 0.25); } }
      if (amb) { air += ((open ? 1 : 0.42) - air) * k; amb.g.gain.setTargetAtTime(sound.on ? level("amb") * (p === "nav" ? 1.5 : 2.4) * air : 0, t, 0.1); amb.af.frequency.setTargetAtTime(open ? 9000 : 900, t, 0.3); }
    },
    stop(secs = 0.6) { off = true; const t = ac.currentTime; for (const g of [out, amb?.g]) g?.gain.setTargetAtTime(0, t, secs / 3); for (const s of S) try { s.stop(t + secs * 2); } catch {} G = amb = null; S = []; },
  };
}
