// Conexión con Supabase. La clave "publishable" es pública por diseño:
// los permisos los imponen las reglas de la base de datos.
const URL_ = "https://ipaoxyjwkdcayoiufeyz.supabase.co";
const KEY = "sb_publishable_xxOVm-GUMagtvrlkLC_Aug_aNXVOx_e";
export const sb = window.supabase.createClient(URL_, KEY, { auth: { detectSessionInUrl: false }, realtime: { params: { eventsPerSecond: 40 } } });

const MSG = {
  NO_MEMBER: "Tu cuenta ya no pertenece al grupo. Solicita otra invitación.",
  NO_PACKS: "Sin sobres del Comando disponibles.",
  CHANGE_DAY: "Ya has hecho los 5 cambios de hoy. Mañana tienes otros 5.",
  BUY_LIMIT: "Límite diario de compras alcanzado.",
  CLAIMED: "Recompensa ya reclamada hoy.",
  BAD_WISH: "Escribe entre 5 y 300 letras.",
  MANY_WISHES: "Límite diario de sugerencias alcanzado.",
  NO_WISH: "Esa sugerencia ya no admite cambios.",
  BAD_PRICE: "Algún precio no vale. Pon números enteros a partir de 1.",
  BAD_ODDS: "Esas probabilidades no valen. Entre todas no pueden pasar de 100.",
  RARE_FRAG: "Las piezas raras no se pueden canjear.",
  BAD_ALERT: "Revisa el aviso: falta algo o algún número se pasa del máximo.",
  ALERT_GONE: "Este aviso ha terminado.",
  ALERT_USED: "Recompensa ya reclamada.",
  BAD_EVENT: "Revisa el evento: necesita nombre, fechas en orden y premios con números válidos.",
  EVENT_EMPTY: "Antes de ponerla en marcha, publica al menos una carta con probabilidad.",
  EVENT_WAIT: "Tirada aún no disponible.",
  NO_EVENT: "Este evento ha terminado.",
  NO_PASS: "Ahora mismo no hay ningún pase en marcha, o ya lo tienes pedido.", PASS_OVERLAP: "Ya hay otro pase publicado en esas fechas.", BAD_DATES: "Tiene que terminar después de empezar.", BAD_REWARD: "Hay un premio sin elegir o con una cantidad rara.",
  NO_SONG: "Canción no disponible.", SONG_LOCKED: "Canción bloqueada.",
  LIVE_GONE: "Esa partida ya ha terminado.",
  ZT_GONE: "Esa partida ya no está disponible.", ZT_PASE: "Ese mapa es de quien tiene el Pase Premium.", ZT_DURO: "Llega antes a la ronda 15 de ese mapa.", ZT_FULL: "La sala está completa.",
  RD_HECHO: "Ya has gastado el intento de hoy.",
  VS_GONE: "Ese versus ya no está disponible.", VS_ALONE: "Hace falta al menos otro jugador listo.", VS_MANY: "Elige de 1 a 4 rivales.", VS_FAST: "Demasiados retos seguidos. Espera un minuto.",
  BAD_DECK: "Mazo no válido: 5 cartas distintas y máximo 2 altas.", FEW_CARDS: "Cartas insuficientes para formar un mazo.", FIGHT_LIMIT: "Límite diario de combates alcanzado.", FIGHT_SAME: "A esa persona ya la has retado dos veces hoy.", NO_DUEL: "El combate ha terminado.", DUEL_BUSY: "Ya tienes un combate en curso.", RIVAL_BUSY: "El jugador está en otro combate.", BAD_MOVE: "Acción no disponible.",
  NO_RELIC: "Reliquia no disponible.", HAVE_FRAG: "Fragmento ya obtenido.", FEW_FRAGS: "Fragmentos insuficientes.",
  NO_BITS: "Bits insuficientes.", NO_STARS: "Te faltan estrellas.", HAVE_IT: "Artículo ya obtenido.", BOX_LIMIT: "Caja agotada por hoy.", GOLD_LIMIT: "Máximo 3 sobres dorados por semana.", GOLD_PAID: "Los sobres dorados solo pueden ir en la parte de pago del pase.", NO_MIX: "Caja no disponible: solo hay una colección en rotación.",
  MANY_ORDERS: "Máximo de 3 pedidos en curso.", ORDER_DONE: "Ese pedido ya estaba resuelto.", NO_PRODUCT: "Artículo no disponible.", BAD_GOAL: "Revisa las metas: cada una tiene que ser mayor que la anterior.",
  NOT_DONE: "Objetivo sin completar.",
  NO_CROWNS: "Coronas insuficientes.",
  NO_DUST_PACK: "Polvo insuficiente.",
  BAD_SHOWCASE: "Solo puedes enseñar cartas que tengas.",
  BAD_PUSH: "Este navegador no permite los avisos.",
  TOO_MANY_PHOTOS: "Tienes demasiadas fotos pendientes. Espera a que las revisen.",
  TOO_MANY_IDEAS: "Ya tienes 3 colecciones pendientes de revisar.",
  BAD_PHOTO: "Esa foto no se ha podido guardar. Vuelve a probar.",
  BAD_SCORE: "Puntuación no válida.",
  BAD_SONG: "Esa canción no vale.", BAD_RUN: "Partida caducada: no se ha guardado.",
  NO_BONUS: "Sin sobres de colección disponibles.",
  NO_TRADE: "Intercambio no disponible.",
  TRADE_GONE: "Alguno de los dos ya no tiene una de esas cartas.",
  TOO_MANY: "Máximo de 10 ofertas pendientes.",
  BAD_TRADE: "Elige de 1 a 3 cartas distintas por cada lado.",
  NO_USER: "Esa persona ya no está en el grupo.",
  EMPTY_COLLECTION: "Este sobre no está disponible ahora mismo.",
  TATAMI_TEST: "Los premios se recogerán cuando se estrene.", EXAM_DAY: "Has gastado los 2 intentos de hoy. Vuelve mañana.", MASTER_DAY: "Sensei Johoho ya te ha ganado hoy. Vuelve mañana.", LOW_BELT: "Te falta cinturón para comprarlo.", NOT_YET: "El Tatami aún no está abierto.", BAD_TATAMI: "Mazo no válido: 12 cartas que sumen 60 como mucho.",
  WANT_LIMIT: "Máximo 5 cartas. Quita una primero.", HAVE_CARD: "Esa carta ya la tienes.",
  NO_CARD: "Esa carta ya no está disponible.",
  ALREADY_OWNED: "Ya tienes esa carta.",
  BOND_OWNED: "En Lazos de Sangre solo entran cartas nuevas: esa ya la tiene alguien o ya sale en los sobres.",
  BOND_ONLY: "La rareza Lealtad es solo para Lazos de Sangre.",
  BOND_EMPTY: "Marca al menos a una persona. Si quieres quitarla del todo, retírala.",
  NOT_CRAFTABLE: "Esa carta no se puede fabricar.",
  NO_DUST: "Polvo insuficiente.",
  BAD_CODE: "Ese código no existe o ha caducado.",
  CODE_USED: "Ya has canjeado ese código.",
  NO_ADMIN: "Solo el administrador puede hacer eso.",
  BDAY_SET: "Tu cumpleaños ya está puesto. Si está mal, pídele al administrador que lo cambie.",
  BAD_NAME: "Ese nombre no vale: usa entre 2 y 20 letras o números.",
  BAD_PASSWORD: "La contraseña debe tener al menos 8 caracteres. Prueba con una menos fácil.",
  BAD_INVITE: "La invitación ya se ha usado o ha caducado. Pide otra al administrador.",
  NAME_TAKEN: "Ese nombre ya está cogido. Prueba con otro.",
  SELF: "No puedes quitarte a ti mismo.",
  "Invalid login credentials": "El nombre o la contraseña no coinciden.",
};
export class AppError extends Error {
  constructor(code) {
    const offline = /fetch|network|load failed/i.test(code);
    super(MSG[code] || (offline ? "Sin conexión. Revisa tu red e inténtalo de nuevo." : "Error inesperado. Inténtalo de nuevo."));
    this.code = code;
    if (!MSG[code]) console.error(code);
  }
}
const ok = ({ data, error }) => { if (error) throw new AppError(error.message); return data; };

// Lo que ya se ha pedido se enseña al momento y se vuelve a pedir por detrás; si ha cambiado, la pantalla se repinta.
// Cualquier acción que cambie algo vacía la memoria, para no enseñar nunca datos viejos.
const READ = new Set(["shop", "wardrobe", "pass_view", "songs_home", "group_members", "get_feed", "achievements", "relics", "my_trades", "trade_people", "get_news", "wishes", "games_state"]), QUIET = /^(live_|vs_(beat|people|load|ataca)|rd_punto|sf_(sigue|estado)|my_state|avatars|looks|see_|zt_|duel_ping|duel_state|tat_state|tat_act|card_info|bond_people|admin_|game_|trade_view)/, kept = new Map();
export const fresh = { on: null };
export const forget = () => { kept.clear(); asked = null; };
async function ask(fn, args) { return ok(await sb.rpc(fn, args)); }
// El álbum se guarda en el dispositivo y solo se baja lo que ha cambiado: el catálogo (igual para todos) o lo tuyo
const SHELF = "./_guardado/album"; let shelf = null, asked = null;
const onShelf = async () => { if (shelf) return shelf; try { const r = await (await caches.open(BOX)).match(SHELF); shelf = r ? await r.json() : null; } catch {} return (shelf ||= { ct: null, mt: null }); };
const lay = (s) => {
  const now = Date.now() / 1000, fr = new Set(s.f), have = new Set(s.m.map((c) => c.id)), rec = (p) => !!p && now - p < 86400;
  const mine = s.m.map((c) => ({ id: c.id, number: c.n, no: c.no, at: c.at, fresh: fr.has(c.id), recent: rec(c.p), collection_id: c.k, tier: c.t, effect: c.m ? "negro" : c.e, market: !!c.m, name: c.name, edition: c.ed, owned: true, copies: c.q, times: c.x, photo_path: c.ph, thumb_path: c.th }));
  const rest = s.c.filter((c) => !have.has(c[0])).map(([id, k, tier, no, number, e, m, p]) => ({ id, number, no, at: null, fresh: false, recent: rec(p), collection_id: s.k[k], tier, effect: m ? "negro" : e, market: !!m, name: null, edition: null, owned: false, copies: 0, times: 0, photo_path: null, thumb_path: null }));
  return [...mine, ...rest].sort((a, b) => a.number - b.number || a.market - b.market);
};
async function album() {
  const mineEra = era, s = await onShelf(), d = ok(await sb.rpc("album_sync", { p_cat: s.ct, p_mine: s.mt })), n = { ct: d.ct, mt: d.mt, f: d.f, k: d.k || s.k, c: d.c || s.c, m: d.m || s.m };
  if (mineEra !== era) return lay(n);   // se ha cerrado la sesión mientras tanto: no se guarda
  shelf = n; if (d.c || d.m) try { await (await caches.open(BOX)).put(SHELF, new Response(JSON.stringify({ ...n, f: [] }), { headers: { "x-dia": String(Date.now()) } })); } catch {}
  return lay(n);
}
// Lo ya bajado se enseña al momento y se mira por detrás si hay algo nuevo
async function albumNow() {
  if (!asked) { const d = await album(); asked = shelf && shelf.mt + shelf.f.length; return d; }
  const was = asked, out = lay(shelf); album().then(() => { const is = shelf.mt + shelf.f.length; if (asked === was && is !== was) { asked = is; fresh.on?.("album"); } }).catch(() => {}); return out;
}
export async function rpc(fn, args) {
  if (fn === "album") return albumNow();
  if (!READ.has(fn)) { try { return await ask(fn, args); } finally { if (!QUIET.test(fn)) forget(); else if (/^see_(card|all_cards)$/.test(fn)) asked = null; } }
  const k = fn + JSON.stringify(args || 0), old = kept.get(k);
  if (!old) { const d = await ask(fn, args); kept.set(k, JSON.stringify(d)); return d; }
  ask(fn, args).then((d) => { const t = JSON.stringify(d); if (kept.get(k) === old && t !== old) { kept.set(k, t); fresh.on?.(fn); } }).catch(() => {});
  return JSON.parse(old);
}
// Hasta 4 imágenes por aviso, a un tamaño que llena la pantalla sin pesar
export async function sendPics(files) {
  const out = [];
  for (const f of files) { const bmp = await createImageBitmap(f), k = Math.min(1, 1280 / Math.max(bmp.width, bmp.height)), c = document.createElement("canvas"); c.width = Math.round(bmp.width * k); c.height = Math.round(bmp.height * k); c.getContext("2d").drawImage(bmp, 0, 0, c.width, c.height); bmp.close?.(); const path = `avisos/${crypto.randomUUID()}`; await upload(path, await shrink(c, 0.84)); out.push(path); }
  return out;
}
export const table = async (query) => { try { return ok(await query); } finally { forget(); } };

async function access(body) {
  const { data: { session } } = await sb.auth.getSession();
  let res;
  try {
    res = await fetch(`${URL_}/functions/v1/acceso`, {
      method: "POST",
      headers: { "Content-Type": "application/json", apikey: KEY, ...(session && { Authorization: `Bearer ${session.access_token}` }) },
      body: JSON.stringify(body),
    });
  } catch { throw new AppError("network"); }
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new AppError(data.error || "SERVER");
  return data;
}

// Debe coincidir con slug() en supabase/functions/acceso
const slug = (s) => s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9]/g, "");

export const login = async (name, password) => { const d = ok(await sb.auth.signInWithPassword({ email: `${slug(name) || "x"}@jugadores.comando-tcg.app`, password })); await wipe(); return d; };
export async function join(token, name, password) {
  await access({ action: "join", token, name, password });
  await login(name, password);
}
export const logout = async () => { forget(); photos.forEach((p) => p.then((u) => u && URL.revokeObjectURL(u))); photos.clear(); await wipe(); await sb.auth.signOut({ scope: "local" }); };
export const changePassword = async (password) => ok(await sb.auth.updateUser({ password }));
export const resetPassword = (user) => access({ action: "reset_password", user });
export const removeMember = (user) => access({ action: "remove_member", user });

// Las fotos se bajan con tu sesión: no hay enlaces que se puedan copiar y mandar fuera del grupo.
// Se guardan en este dispositivo para no bajarlas cada vez, y se borran al cerrar sesión o a los seis meses.
const BOX = "comando-fotos", MONTH = 180 * 864e5, MOST = 6000;
let puts = 0, era = 0;
export async function pull(bucket, path) {
  const key = `./_guardado/${bucket}/${encodeURIComponent(path.split("#")[0])}`, mine = era; let box = null;
  try { box = await caches.open(BOX); const r = await box.match(key); if (r && Date.now() - r.headers.get("x-dia") < MONTH) return await r.blob(); } catch {}
  const { data, error } = await sb.storage.from(bucket).download(path); if (error || !data) return null;
  if (box && mine === era) box.put(key, new Response(data, { headers: { "content-type": data.type || "application/octet-stream", "x-dia": String(Date.now()) } })).then(async () => { if (++puts % 60 === 1) { const k = await box.keys(); await Promise.all(k.slice(0, Math.max(0, k.length - MOST)).map((q) => box.delete(q))); } }).catch(() => {});
  return data;
}
// Imágenes ya preparadas (los sobres teñidos), para no repetir el trabajo cada vez que se abre
const made = (k) => `./_guardado/hecho/${encodeURIComponent(k)}`;
export const hecho = async (k) => { try { const r = await (await caches.open(BOX)).match(made(k)); return r ? await r.blob() : null; } catch { return null; } };
export const guarda = async (k, b) => { const mine = era; try { const c = await caches.open(BOX); if (mine === era) await c.put(made(k), new Response(b, { headers: { "content-type": b.type, "x-dia": String(Date.now()) } })); } catch {} };
const wipe = async () => { era++; shelf = asked = null; try { await caches.delete(BOX); } catch {} };
const photos = new Map();
export function photo(path) {
  if (!path) return Promise.resolve(null);
  if (!photos.has(path)) photos.set(path, pull("fotos", path).catch(() => null).then((b) => { if (!b) { photos.delete(path); return null; } return URL.createObjectURL(b); }));
  return photos.get(path);
}
// Foto lista para subir: WebP, que pesa menos de la mitad; donde no se puede crear (iPhone), JPG
export async function shrink(canvas, q = 0.8) {
  const to = (t, k) => new Promise((ok) => canvas.toBlob(ok, t, k)); let b = await to("image/webp", q);
  if (b?.type !== "image/webp") b = await to("image/jpeg", Math.min(0.9, q + 0.06)); if (!b) throw new Error("blob"); return b;
}
// Para que quepan miles de fotos: carta grande, miniatura y original, cada una con lo justo
export const Q = { big: 0.74, mini: 0.7, src: 0.72, most: 1600 };
export function slim(c, most = Q.most) { const k = most / Math.max(c.width, c.height); if (k >= 1) return c; const o = document.createElement("canvas"); o.width = Math.round(c.width * k); o.height = Math.round(c.height * k); const g = o.getContext("2d"); g.imageSmoothingQuality = "high"; g.drawImage(c, 0, 0, o.width, o.height); return o; }
// Las listas largas de cartas van por partes: en una sola petición no caben
export async function byParts(ids, fn, n = 150) { for (let i = 0; i < ids.length; i += n) await fn(ids.slice(i, i + n)); }
export const upload = async (path, blob) =>
  ok(await sb.storage.from("fotos").upload(path, blob, { contentType: blob.type, cacheControl: "300" }));
export const removeFiles = async (paths) => ok(await sb.storage.from("fotos").remove(paths.filter(Boolean)));
