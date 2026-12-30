// Conexión entre los móviles de una partida en equipo. Directa si se puede; si la red no deja, por el servidor.
import { sb, rpc } from "./api.js";

const ICE = [{ urls: ["stun:stun.cloudflare.com:3478", "stun:stun.l.google.com:19302"] }], now = () => performance.now();
// Un hilo con otro jugador. first: quien llama (el que creó la sala)
function link(room, guest, first, mail, got, n = 0) {
  const cid = (Math.random() * 1e9) | 0; let pc = null, dc = null, ch = null, relay = false, hi = 0, off = false, direct = 0, seen = now(), busy = false; const born = now();
  const take = (o) => { seen = now(); if (!o.hi) got(o); };
  const wire = (d) => { dc = d; d.onopen = () => (direct = seen = now()); d.onmessage = (e) => { direct = now(); take(JSON.parse(e.data)); }; };
  const gathered = () => new Promise((r) => { if (pc.iceGatheringState === "complete") return r(); const t = setTimeout(r, 2500); pc.addEventListener("icegatheringstatechange", () => pc.iceGatheringState === "complete" && (clearTimeout(t), r())); });
  async function call() { try { pc = new RTCPeerConnection({ iceServers: ICE }); wire(pc.createDataChannel("z")); await pc.setLocalDescription(await pc.createOffer()); await gathered(); if (!off) mail({ k: "o", s: pc.localDescription.sdp, c: cid }); } catch (e) { console.warn("directo", e); } }
  async function hear(m) {
    try {
      if (m.k === "o") { pc?.close(); pc = new RTCPeerConnection({ iceServers: ICE }); pc.ondatachannel = (e) => wire(e.channel); await pc.setRemoteDescription({ type: "offer", sdp: m.s }); await pc.setLocalDescription(await pc.createAnswer()); await gathered(); if (!off) mail({ k: "a", s: pc.localDescription.sdp, c: m.c }); }
      if (m.k === "a" && (m.c == null || m.c === cid) && pc?.signalingState === "have-local-offer") await pc.setRemoteDescription({ type: "answer", sdp: m.s });
    } catch (e) { console.warn("directo", e); }
  }
  // Camino de reserva
  function backup() {
    if (ch || off) return; try { ch = sb.channel(`zt-${room}-${guest}-${n}`, { config: { broadcast: { self: false, ack: false } } }); } catch { return; }
    ch.on("broadcast", { event: "m" }, ({ payload: o }) => { if (o.by === first) return; if (!relay) { relay = true; put(ch, { hi: 1 }); } take(o); }).subscribe((s) => { busy = s === "SUBSCRIBED"; });
  }
  const put = (c, o) => c.send({ type: "broadcast", event: "m", payload: { ...o, by: first } })?.catch?.(() => {});
  const good = () => dc?.readyState === "open" && (now() - direct < 3500 || !relay);
  const beat = setInterval(() => { const d = dc?.readyState === "open"; if ((!d && now() - born > 7000) || (d && now() - direct > 3000)) backup(); if (d && dc.bufferedAmount < 1e5) dc.send('{"hi":1}'); if (ch && busy && !good() && now() - hi > 900) { hi = now(); put(ch, { hi: 1 }); } }, 1000);
  if (first) call();
  return { hear, born, get up() { return (dc?.readyState === "open" || relay) && now() - seen < 6000; }, get slow() { return !good(); }, get quiet() { return now() - seen; }, full: () => good() && dc.bufferedAmount > 90000,
    send(o) { if (good()) { try { dc.send(JSON.stringify(o)); return true; } catch { return false; } } if (relay) { put(ch, o); return true; } return false; },
    close() { off = true; clearInterval(beat); setTimeout(() => { dc?.close(); pc?.close(); ch && sb.removeChannel(ch); }, 400); } };
}

// La sala: quién está, y el hilo con cada uno. Si quien la lleva se cae, el servidor nombra a otro y los hilos se rehacen con él
export function sala(v, look, on) {
  const id = v.id, me = v.me, L = new Map(), looks = { [me]: look }, askedAt = new Map(); let host = v.host, boss = v.boss, out = [], last = 0, off = false, timer = 0, playing = false, fails = 0, take = null, turn = null, info = null, fast = 0;
  const heard = (u) => (o) => { if (o.hola) { looks[u] = o.hola; if (o.ropa && !host) for (const k in o.ropa) if (k !== me && k !== u) looks[k] = o.ropa[k]; if (host && playing && info?.team.some((p) => p.id === u)) S.send(u, { go: info }); on.change?.(); } if (o.go) { if (playing && o.go.k === info?.k) return; playing = true; info = o.go; on.go?.(o.go); return; } if (o.adios) { on.bye?.(u); if (!host && !playing) return on.gone?.(); if (playing) hurry(); } take?.(u, o); };
  const open = (u) => { L.get(u)?.close(); const l = link(id, host ? u : me, host, (data) => { out.push({ to: u, data: { ...data, b: boss } }); hurry(); }, heard(u), boss.slice(0, 8)); L.set(u, l); return l; };
  const hey = () => { const n = now(); if (host || n - (askedAt.get(boss) ?? -1e9) < 7000) return; askedAt.set(boss, n); out.push({ to: boss, data: { k: "hey", b: boss } }); hurry(); };   // «vuelve a llamarme»
  const hurry = () => { fast = now() + 20000; clearTimeout(timer); timer = setTimeout(poll, 150); };
  async function poll() {
    if (off || S.gone) return; clearTimeout(timer); const mine = out; out = [];
    try {
      const r = await rpc("zt_sala", { p_room: id, p_after: last, p_out: mine }); if (off) return; fails = 0; S.v = v = r;
      if (r.boss !== boss) { boss = r.boss; host = r.boss === me; for (const l of L.values()) l.close(); L.clear(); out = []; fast = now() + 20000; if (!host) open(boss); turn?.(); }
      if (host) for (const p of r.all) { if (p.id === me) continue; if (p.state === "in" && !L.has(p.id) && (!playing || info?.team.some((q) => q.id === p.id))) open(p.id); else if (p.state === "out" && L.has(p.id) && !L.get(p.id).up) { L.get(p.id).close(); L.delete(p.id); } }
      else if (!L.has(boss)) { open(boss); if (r.status === "live") hey(); }
      for (const m of r.mail) { last = Math.max(last, m.n); if (m.data.b && m.data.b !== boss) continue; if (m.data.k === "hey") { if (host && info?.team.some((q) => q.id === m.from)) { const l = L.get(m.from); if (!l || (!l.up && now() - l.born > 9000) || (l.up && l.quiet > 4000)) open(m.from); } continue; } L.get(m.from)?.hear(m.data); }
      if (!host && r.status === "done" && !playing) return on.gone?.(); on.change?.();
    } catch (e) { out = mine.concat(out); if (!off && (e.code === "ZT_GONE" || ++fails > 8) && !playing) return on.gone?.(); }
    if (!off && !S.gone) { clearTimeout(timer); timer = setTimeout(poll, out.length ? 200 : playing && now() > fast ? 4000 : 1300); }
  }
  const hello = setInterval(() => { if (playing) { const l = !host && L.get(boss); if (l && l.quiet > 4500) { fast = now() + 5000; if (l.quiet > 6000) hey(); } return; } for (const l of L.values()) if (l.up) l.send({ hola: look, ropa: host ? looks : undefined }); if (!host && v.status === "live" && !L.get(boss)?.up) hey(); on.change?.(); }, 500);
  const S = { v, id, me, looks, up: (u) => u === me || !!(L.get(u)?.up && (!host || looks[u])), link: (u) => L.get(u), poll, get host() { return host; }, get boss() { return boss; },
    get playing() { return playing; }, set playing(x) { playing = x; if (!x) poll(); }, set turn(fn) { turn = fn; },
    hear(fn) { take = fn; }, send(u, o) { return L.get(u)?.send(o); }, all(o) { for (const l of L.values()) l.send(o); },
    // Empezar: con los que estén conectados
    start() { const team = [me, ...v.all.filter((p) => p.id !== me && S.up(p.id)).map((p) => p.id)].slice(0, 4).map((u) => ({ id: u, name: v.all.find((p) => p.id === u).who, look: looks[u] || {} })); playing = true; info = { team, map: v.map, hard: v.hard, clas: v.clas, k: Date.now(), ...(S.extra?.(team) || {}) }; S.all({ go: info }); return info; },
    quit() { S.gone = true; rpc("zt_salir", { p_room: id }).catch(() => {}); },
    leave() { if (off) return; S.all({ adios: 1 }); off = true; clearTimeout(timer); clearInterval(hello); for (const l of L.values()) l.close(); S.quit(); } };
  poll(); return S;
}
