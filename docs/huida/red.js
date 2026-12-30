// Lo que se dicen los móviles en una partida juntos. Quien dirige la sala reparte los mensajes a los demás.
export const app = (() => { try { return window.parent !== window ? window.parent.__coches || null : null; } catch { return null; } })();
export const net = () => app?.net || null, manda = () => !net() || net().room.host, yoId = () => (net() ? net().room.me : "yo"), equipo = () => net()?.team || [];
export const vivo = (u) => u === yoId() || !!net()?.room.up(u) || (!net()?.room.host && u !== net()?.room.boss);
const oyen = new Map(); export const oye = (k, f) => oyen.set(k, f), calla = (k) => oyen.delete(k);
function toma(u, o) { if (!o) return; if (net().room.host && o.re) { const m = { ...o, de: o.de || u }; delete m.re; net().room.all(m); } if (o.de === yoId()) return; for (const k in o) oyen.get(k)?.(o[k], o.de || u, o); }
export function conecta() { net()?.room.hear(toma); }
export const desconecta = () => net()?.room.hear(null);
// a todos (re: que quien dirige lo reenvíe) o solo a quien dirige
export function manda1(o) { const n = net(); if (!n) return; if (n.room.host) n.room.all(o); else n.room.send(n.room.boss, { ...o, re: 1 }); }
export function alJefe(o) { const n = net(); if (n && !n.room.host) n.room.send(n.room.boss, o); }
export const r1 = (v) => Math.round(v * 10) / 10, r2 = (v) => Math.round(v * 100) / 100;
