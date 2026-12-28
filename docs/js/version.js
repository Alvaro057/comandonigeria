// Versión de la app y lo que ha traído cada una. La primera de la lista es la actual.
import { esc } from "./ui.js";
export const LOG = [
  ["1.1", "28 de diciembre de 2026", ["Combates de cartas en directo: retas a alguien, acepta y jugáis los dos a la vez, con tapetes, dorsos y ataques a lo grande", "Mazos de 5 cartas, tres palos que se ganan en círculo, tutorial, bots y ranking semanal", "Pisa Alpargatas: juego musical con canciones elegidas por el administrador y multiplicador por racha", "Bits: una moneda que ganas en cada partida. Con ellos compras marcos, dorsos ilustrados, tapetes, títulos y efectos", "Una tienda distinta para cada persona", "Reliquias de Nigeria: cartas Magistrales hechas pedazos que hay que reunir y forjar", "Pase de Nigeria: cada mes, premios con su propia temática", "Misiones de la semana en Inicio y objetivo del grupo", "Al tocar una carta brilla y suena según su rareza, puedes darle la vuelta, ver quién propuso la foto y descargarla", "«Nuevo» en amarillo en cada carta que aún no has abierto, y en rojo durante un día en las recién publicadas", "Cada colección tiene su propia numeración, y sus sobres llevan 5 cartas", "Intercambios más fáciles: ves qué le falta a cada uno y la app te sugiere cambios", "La app se viste sola según la época del año"]],
  ["1.0", "26 de diciembre de 2026", ["Sobres, álbum, taller, intercambios y muro", "Minijuegos con ranking diario y el Asedio al Comando", "Mercado Negro, logros, eventos con ruleta y avisos con premio", "Propuestas de fotos y colecciones, y buzón de sugerencias"]],
];
export const VERSION = LOG[0][0];
// Marca interna de cada tanda de cambios: el número de versión lo decide el administrador
export const EDITION = "1.1-f";
const LATEST = ["Fondos de vitrina repintados: 21 escenas nuevas", "Avisos y novedades con imágenes", "«Nuevo» marca solo las cartas tuyas sin abrir. «Estreno» marca las recién publicadas que te faltan", "Efectos de carta: llamas, rayos, ventisca y más alrededor de tus cartas, también en los combates", "12 marcos de cartas y 8 dorsos nuevos en la tienda", "El escaparate ya no enseña lo que tienes ni repite artículos hasta que los has visto todos", "Tienda nueva: escaparate, cofres de coronas y polvo, y una recompensa gratis cada día", "Pase Premium renovado: tapete de temporada, 9 sobres de colección y recompensas dobles en los niveles 1 y 30", "Al abrir la app, las fotos cargan mucho más rápido", "Duelos en tiempo real con tutorial, tapetes y dorsos ilustrados", "La etiqueta «Nuevo» se queda en cada carta hasta que la abres"];
export function versions(app, { head }) {
  app.innerHTML = `${head("Versiones", "#/perfil")}<p class="lead">Tienes la versión ${VERSION}.</p>${LOG.map(([v, d, l], i) => `<section class="vlog ${i ? "" : "now"}"><h2>V-${v}</h2><p>${esc(d)}</p><ul>${l.map((x) => `<li>${esc(x)}</li>`).join("")}</ul></section>`).join("")}`;
}
// Lo último, a quien ya usaba la app; lo de toda la versión, a quien viene de la anterior
export function whatsNew(sheet, done, from) {
  const list = !from || from === "1.0" ? LOG[0][2] : LATEST, s = sheet(`<h2>Novedades de la V-${VERSION}</h2><ul class="vnews">${list.map((x) => `<li>${esc(x)}</li>`).join("")}</ul><button class="btn big stick">Entendido</button>`, { onclose: done });
  s.querySelector(".btn").onclick = () => s.close();
}
