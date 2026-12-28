// Versión de la app y lo que ha traído cada una. La primera de la lista es la actual.
import { esc } from "./ui.js";
export const LOG = [
  ["1.6", "28 de diciembre de 2026", ["Pase de Nigeria: subes de nivel jugando y te llevas premios cada mes", "Cada mes, un pase con su propia temática: portada, marcos, dorsos, fondos, efectos y títulos que solo salen ahí", "La app se viste sola según la época: Carnaval, Semana Santa, verano, Halloween y más"]],
  ["1.5", "28 de diciembre de 2026", ["Pisa Alpargatas: un juego musical en el que pisas racimos al ritmo de la canción", "Tres dificultades, récords por canción y ajuste para que el sonido vaya clavado", "Canciones nuevas en la tienda, con bits"]],
  ["1.4", "28 de diciembre de 2026", ["Combates de cartas: monta un mazo de 7 y reta al de cualquiera del grupo, aunque no esté conectado", "Tres palos que se ganan en círculo: Fiesta, Postureo y Caos", "Ranking semanal de combates con premio para los tres primeros", "Bots de tres niveles para entrenar"]],
  ["1.3", "28 de diciembre de 2026", ["Reliquias de Nigeria: cartas Magistrales hechas pedazos que hay que reunir y forjar", "Rareza nueva: Magistral, con marco de nácar", "Sobres de reliquia y cofres, en la tienda y en Álbum, Reliquias", "Cinco fragmentos repetidos se cambian por el que tú quieras", "Los fragmentos también se intercambian"]],
  ["1.2", "28 de diciembre de 2026", ["Bits: una moneda nueva que ganas en cada partida", "Tienda en el menú de abajo, con accesorios, cajas de sobres y pedidos de monedas. Tu perfil está tocando tu foto en Inicio", "Vestuario: marcos, títulos, efectos, fondos y dorsos para tu perfil y tus cartas", "Objetivo semanal del grupo, con premio según lo que aportes", "Misiones de la semana", "Intercambios más fáciles: ves qué le falta a cada uno y la app te sugiere cambios"]],
  ["1.1", "28 de diciembre de 2026", ["Los sobres de colección llevan 5 cartas", "Cada colección tiene su propia numeración, por ejemplo 007/020", "Nuevo apartado «Mis cartas» y selector de colecciones en el álbum", "Al tocar una carta puedes darle la vuelta, ver quién puso la foto y descargarla", "Etiqueta «Nuevo» en el álbum cuando salen cartas", "Celebración al completar una colección", "Te avisamos si aceptan o rechazan tus fotos, y por qué"]],
  ["1.0", "26 de diciembre de 2026", ["Sobres, álbum, taller, intercambios y muro", "Minijuegos con ranking diario y el Asedio al Comando", "Mercado Negro, logros, eventos con ruleta y avisos con premio", "Propuestas de fotos y colecciones, y buzón de sugerencias"]],
];
export const VERSION = LOG[0][0];
export function versions(app, { head }) {
  app.innerHTML = `${head("Versiones", "#/perfil")}<p class="lead">Tienes la versión ${VERSION}.</p>${LOG.map(([v, d, l], i) => `<section class="vlog ${i ? "" : "now"}"><h2>V-${v}</h2><p>${esc(d)}</p><ul>${l.map((x) => `<li>${esc(x)}</li>`).join("")}</ul></section>`).join("")}`;
}
// Todo lo que ha salido desde la última versión que vio
export function whatsNew(sheet, done, from) {
  const k = LOG.findIndex(([v]) => v === from), list = LOG.slice(0, k < 0 ? -1 : k), s = sheet(`<h2>Novedades de la V-${LOG[0][0]}</h2>${list.map(([v, , l]) => `${list.length > 1 ? `<h3>V-${v}</h3>` : ""}<ul class="vnews">${l.map((x) => `<li>${esc(x)}</li>`).join("")}</ul>`).join("")}<button class="btn big stick">Entendido</button>`, { onclose: done });
  s.querySelector(".btn").onclick = () => s.close();
}
