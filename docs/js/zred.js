// Conexión entre los móviles de una partida en equipo. Directa si se puede; si la red no deja, por el servidor.
import { sb, rpc } from "./api.js";

const ICE = [{ urls: ["stun:stun.cloudflare.com:3478", "stun:stun.l.google.com:19302"] }], now = () => performance.now();
// Un hilo con otro jugador. first: quien llama (el que creó la sala)
function link(room, guest, first, mail, got) {
  let pc = null, dc = null, ch = null, relay = false, hi = 0, off = false, direct = 0, seen = now(), busy = false; const born = now();
  const take = (o) => { seen = now(); if (!o.hi) got(o); };
  const wire = (d) => { dc = d; d.onopen = () => (direct = seen = now()); d.onmessage = (e) => { direct = now(); take(JSON.parse(e.data)); }; };
  const gathered = () => new Promise((r) => { if (pc.iceGatheringState === "complete") return r(); const t = setTimeout(r, 2500); pc.addEventListener("icegatheringstatechange", () => pc.iceGatheringState === "complete" && (clearTimeout(t), r())); });
  async function call() { try { pc = new RTCPeerConnection({ iceServers: ICE }); wire(pc.createDataChannel("z")); await pc.setLocalDescription(await pc.createOffer()); await gathered(); if (!off) mail({ k: "o", s: pc.localDescription.sdp }); } catch (e) { console.warn("directo", e); } }
  async function hear(m) {
    try {
      if (m.k === "o") { pc?.close(); pc = new RTCPeerConnection({ iceServers: ICE }); pc.ondatachannel = (e) => wire(e.channel); await pc.setRemoteDescription({ type: "offer", sdp: m.s }); await pc.setLocalDescription(await pc.createAnswer()); await gathered(); if (!off) mail({ k: "a", s: pc.localDescription.sdp }); }
      if (m.k === "a" && pc?.signalingState === "have-local-offer") await pc.setRemoteDescription({ type: "answer", sdp: m.s });
    } catch (e) { console.warn("directo", e); }
  }
  // Camino de reserva
  function backup() {
    if (ch || off) return; try { ch = sb.channel(`zt-${room}-${guest}`, { config: { broadcast: { self: false, ack: false } } }); } catch { return; }
    ch.on("broadcast", { event: "m" }, ({ payload: o }) => { if (o.by === first) return; if (!relay) { relay = true; put(ch, { hi: 1 }); } take(o); }).subscribe((s) => { busy = s === "SUBSCRIBED"; });
  }
  const put = (c, o) => c.send({ type: "broadcast", event: "m", payload: { ...o, by: first } })?.catch?.(() => {});
  const good = () => dc?.readyState === "open" && (now() - direct < 3500 || !relay);
  const beat = setInterval(() => { const d = dc?.readyState === "open"; if ((!d && now() - born > 7000) || (d && now() - direct > 3000)) backup(); if (d && dc.bufferedAmount < 1e5) dc.send('{"hi":1}'); if (ch && busy && !good() && now() - hi > 900) { hi = now(); put(ch, { hi: 1 }); } }, 1000);
  if (first) call();
  return { hear, get up() { return (dc?.readyState === "open" || relay) && now() - seen < 6000; }, get slow() { return !good(); }, get quiet() { return now() - seen; }, full: () => good() && dc.bufferedAmount > 90000,
    send(o) { if (good()) { try { dc.send(JSON.stringify(o)); return true; } catch { return false; } } if (relay) { put(ch, o); return true; } return false; },
    close() { off = true; clearInterval(beat); setTimeout(() => { dc?.close(); pc?.close(); ch && sb.removeChannel(ch); }, 400); } };
}

// La sala: quién está, y el hilo con cada uno
export function sala(v, look, on) {
  const id = v.id, me = v.me, host = v.host, L = new Map(), looks = { [me]: look }; let out = [], last = 0, off = false, timer = 0, playing = false, fails = 0, take = null;
  const heard = (u) => (o) => { if (o.hola) { looks[u] = o.hola; on.change?.(); } if (o.go) { playing = true; on.go?.(o.go); return; } if (o.adios) { on.bye?.(u); if (!host && !playing) return on.gone?.(); } take?.(u, o); };
  const open = (u) => { const l = link(id, host ? u : me, host, (data) => out.push({ to: u, data }), heard(u)); L.set(u, l); return l; };
  async function poll() {
    if (off) return; clearTimeout(timer); const mine = out; out = [];
    try {
      const r = await rpc("zt_sala", { p_room: id, p_after: last, p_out: mine }); if (off) return; fails = 0; S.v = v = r;
      if (host) for (const p of r.all) { if (p.id === me) continue; if (p.state === "in" && !L.has(p.id) && !playing) open(p.id); else if (p.state === "out" && L.has(p.id) && !L.get(p.id).up) { L.get(p.id).close(); L.delete(p.id); } }
      else if (!L.has(r.boss)) open(r.boss);
      for (const m of r.mail) { last = Math.max(last, m.n); L.get(m.from)?.hear(m.data); }
      if (!host && r.status === "done" && !playing) return on.gone?.(); on.change?.();
    } catch (e) { out = mine.concat(out); if (!off && (e.code === "ZT_GONE" || ++fails > 8) && !playing) return on.gone?.(); }
    timer = setTimeout(poll, playing ? 10000 : out.length ? 200 : 1300);
  }
  const hello = setInterval(() => { if (playing) return; for (const l of L.values()) if (l.up) l.send({ hola: look }); on.change?.(); }, 1200);
  const S = { v, id, me, host, looks, up: (u) => u === me || !!L.get(u)?.up, link: (u) => L.get(u), poll,
    get playing() { return playing; }, set playing(x) { playing = x; if (!x) poll(); },
    hear(fn) { take = fn; }, send(u, o) { return L.get(u)?.send(o); }, all(o) { for (const l of L.values()) l.send(o); },
    // Empezar: con los que estén conectados
    start() { const team = [me, ...v.all.filter((p) => p.id !== me && L.get(p.id)?.up).map((p) => p.id)].slice(0, 4).map((u) => ({ id: u, name: v.all.find((p) => p.id === u).who, look: looks[u] || {} })); playing = true; S.all({ go: { team } }); return { team }; },
    leave() { if (off) return; S.all({ adios: 1 }); off = true; clearTimeout(timer); clearInterval(hello); for (const l of L.values()) l.close(); rpc("zt_salir", { p_room: id }).catch(() => {}); } };
  poll(); return S;
}
