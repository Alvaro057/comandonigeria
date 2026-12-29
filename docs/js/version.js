// Versión de la app y lo que ha traído cada una. La primera de la lista es la actual.
import { esc } from "./ui.js";
export const LOG = [
  ["1.1", "28 de diciembre de 2026", ["Combates de cartas en directo: retas a alguien, acepta y jugáis los dos a la vez, con tapetes, dorsos, efectos de carta y ataques a lo grande", "Mazos de 5 cartas, tres palos que se ganan en círculo, tutorial, bots y ranking semanal", "Pisa Alpargatas: juego musical con canciones elegidas por el administrador y multiplicador por racha", "Bits: una moneda que ganas en cada partida. Con ellos compras marcos, dorsos ilustrados, tapetes, títulos y efectos", "Una tienda distinta para cada persona", "Reliquias de Nigeria: cartas Magistrales hechas pedazos que hay que reunir y forjar", "Pase de Nigeria: cada mes, premios con su propia temática", "Misiones de la semana en Inicio y objetivo del grupo", "Al tocar una carta brilla y suena según su rareza, puedes darle la vuelta, ver quién propuso la foto y descargarla", "«Nuevo» en cada carta tuya que aún no has abierto, y «Estreno» durante un día en las recién publicadas que te faltan", "Cada colección tiene su propia numeración, y sus sobres llevan 5 cartas", "Intercambios más fáciles: ves qué le falta a cada uno y la app te sugiere cambios", "La app se viste sola según la época del año"]],
  ["1.0", "26 de diciembre de 2026", ["Sobres, álbum, taller, intercambios y muro", "Minijuegos con ranking diario y el Asedio al Comando", "Mercado Negro, logros, eventos con ruleta y avisos con premio", "Propuestas de fotos y colecciones, y buzón de sugerencias"]],
];
export const VERSION = LOG[0][0];
// Marca interna de cada tanda de cambios: el número de versión lo decide el administrador
export const EDITION = "1.1-zzj";
// Cada cambio, con su tanda y a quién le importa: "todos" lo ve el grupo; "admin", solo quien administra
const CHANGES = [
  ["1.1-zzj", "todos", "Pisa Alpargatas: «Perfecto» y «Bien» ya no tapan las notas, ahora salen a la izquierda"],
  ["1.1-zzj", "todos", "Pisa Alpargatas siente la canción: la pista cambia en cada parte, se tensa antes del drop y estalla cuando cae"],
  ["1.1-zzi", "todos", "Juegos: todos a la vista en una cuadrícula y primero los que más jugáis"],
  ["1.1-zzh", "todos", "Pisa Alpargatas tiene su propia tienda: canciones y colores, que puedes ver en marcha antes de comprarlos"],
  ["1.1-zzg", "todos", "Pisa Alpargatas: modo versus. Reta de 1 a 4 amigos a la misma canción y a la vez, viendo sus puntos en directo"],
  ["1.1-zzg", "todos", "Pisa Alpargatas: el x2 abre un túnel de neón. Cuesta un poco más de encender y dura más"],
  ["1.1-zzg", "todos", "Pisa Alpargatas: nota S+ sin ningún fallo y SS con todo perfecto. Al acabar ves tus perfectos, bien, OK y fallos"],
  ["1.1-zzg", "todos", "Pisa Alpargatas: colores nuevos para las teclas y las líneas"],
  ["1.1-zzf", "todos", "Combates mucho más espectaculares: las cartas chocan, el fuego quema, el agua arrasa y la planta enreda. Toca la mesa para acelerar"],
  ["1.1-zze", "todos", "El Tatami: arreglado que en el iPhone la carta del rival saliera del revés, las cartas vacías al chocar y las prestadas sin foto"],
  ["1.1-zzc", "todos", "El Tatami: para subir de cinturón ahora hay que aprobar un examen contra un bot. Dos intentos al día"],
  ["1.1-zzc", "admin", "Sensei Johoho es el maestro del Tatami. Su foto se pone en El Tatami, en el cuadro En pruebas"],
  ["1.1-zzd", "todos", "La primera vez que entras en El Tatami, Sensei Johoho te cuenta la leyenda de las cartas de la locura"],
  ["1.1-zzb", "todos", "Cada juego con su tienda: las canciones se compran ahora dentro de Pisa Alpargatas. En la Tienda, Adornos tiene los accesos"],
  ["1.1-zza", "admin", "El Tatami al completo: duelos con amigos, el Maestro, tienda propia y el cinturón junto al nombre. Puedes elegir quién lo prueba y estrenarlo cuando quieras"],
  ["1.1-zz", "admin", "El Tatami, en pruebas y solo para ti: combates de fuego, planta y agua, con cinturones. Está en Inicio, en Jugar"],
  ["1.1-zy", "todos", "Juegos en el iPhone: la pantalla ya no se mueve al arrastrar el dedo"],
  ["1.1-zy", "todos", "Las que busco: marca hasta 5 cartas que te falten y te avisamos cuando un amigo tenga una repetida. Está en Grupo, Intercambio"],
  ["1.1-zy", "todos", "Inicio más simple: te enseña una sola cosa que hacer ahora. Las misiones y el objetivo del grupo tienen su propia pantalla"],
  ["1.1-zx", "todos", "El sobre dorado lleva la portada del Sobre del Comando, en oro"],
  ["1.1-zw", "todos", "Sobre dorado: 3 cartas nuevas y 1 épica o mejor, seguro. En la tienda y, con el Pase Premium, tres de regalo en los niveles 1, 15 y 30"],
  ["1.1-zv", "todos", "Pisa Alpargatas: ahora fallar resta puntos, 40 por nota perdida y 15 por pisar al aire"],
  ["1.1-zu", "todos", "Pisa Alpargatas: ritmos rehechos en todas las canciones. Las notas caen justo en el golpe, el fácil va a pulso y los récords se han ajustado"],
  ["1.1-zu", "todos", "Defensa del Garito: velocidad ×5"],
  ["1.1-zt", "todos", "Cumpleaños: pon el tuyo y ese día tendrás un regalo, con la app de fiesta para todo el grupo"],
  ["1.1-zt", "admin", "En Panel, Personas ves el cumpleaños de cada uno y puedes corregirlo"],
  ["1.1-zs", "todos", "El menú tiene música propia en cada fiesta: ahora mismo, la de Navidad"],
  ["1.1-zs", "admin", "En Panel, Temáticas puedes escuchar la música de cada fiesta. En Mi música salen solo las canciones del grupo"],
  ["1.1-zr", "todos", "Banda sonora nueva: cada zona tiene su tema, el menú, la tienda, las partidas y los combates"],
  ["1.1-zp", "todos", "Mi música: un reproductor para escuchar enteras las canciones que tengas, que sigue sonando mientras usas la app"],
  ["1.1-zo", "todos", "Juego nuevo: Defensa del Garito. Coloca tus cartas junto al camino, mejóralas y aguanta oleadas, con mapa nuevo y clasificación cada semana"],
  ["1.1-zn", "todos", "El cofre de la tienda se abre solo al comprarlo, y su mensaje de compra ya se lee bien"],
  ["1.1-zm", "todos", "Pisa Alpargatas: fuera las notas de mantener. Ahora todas se pisan una vez"],
  ["1.1-zl", "todos", "En el ordenador, el cofre de la tienda ya no se ve cortado"],
  ["1.1-zl", "admin", "Si añades fotos mientras se suben otras, ya no da error: se quedan esperando a que elijas su rareza"],
  ["1.1-zl", "todos", "Juego nuevo: Fusión. Suelta bolas con las fotos de tus cartas y junta dos iguales para sacar una más rara, con clasificación semanal y un reto diario igual para todos"],
  ["1.1-zl", "todos", "En Juegos ves cuántos bits llevas hoy y cuál es el límite, igual que con el polvo"],
  ["1.1-zk", "admin", "Buscar fotos repetidas ya no deja pillada la pantalla, va mucho más rápido y se puede cerrar a medias"],
  ["1.1-zk", "todos", "Perfil, Muro y Jugadores renovados: tu vitrina en el perfil, las cartas buenas a lo grande en el muro y podio de niveles"],
  ["1.1-zj", "admin", "Panel nuevo: lo que hay por hacer, cómo va el día, accesos rápidos y un buscador de ajustes"],
  ["1.1-zj", "admin", "Fotos repetidas: mira solo las nuevas o una colección, junta las que son la misma y quita las que sobran sin salir de ahí"],
  ["1.1-zi", "todos", "Las monedas que ganas vuelan a tu contador, subir de nivel se celebra a pantalla completa y puedes reducir los efectos en Perfil"],
  ["1.1-zh", "todos", "Lavado de cara: Inicio nuevo con tu carta en el centro, botones y paneles con volumen, y carteles para cada juego"],
  ["1.1-zg", "todos", "Los sobres de reliquia se compran en la tienda, en Sobres. En Reliquias quedan solo tus fragmentos"],
  ["1.1-zf", "todos", "Tienda ordenada en cuatro pestañas: Ofertas, Sobres, Adornos y Canciones"],
  ["1.1-ze", "todos", "La tienda empieza por el pase y las monedas, con carteles nuevos"],
  ["1.1-zd", "todos", "Los packs de coronas y polvo traen más por el mismo precio, y algunos incluyen sobres de regalo"],
  ["1.1-zd", "todos", "Tu primera compra de monedas trae el doble, y comprar algo da el título Mecenas del Comando"],
  ["1.1-zd", "todos", "El Pase Premium tiene ventajas toda la temporada: sobre gratis cada 4 horas, el doble de coronas diarias y distintivo en el grupo"],
  ["1.1-zd", "todos", "Todas las canciones están siempre a la venta en la tienda, en su propio apartado"],
  ["1.1-zd", "admin", "De vez en cuando sale una oferta de la tienda en Inicio. Cada cuánto, o quitarla, se elige en Panel, Configuración general"],
  ["1.1-zd", "admin", "En Panel, Tienda puedes poner sobres de regalo en cada pack"],
  ["1.1-zc", "todos", "Nivel de jugador nuevo: subes con sobres, cartas, partidas, misiones, cambios, logros y fotos. Cada nivel tiene premio, y hay títulos y marcos exclusivos"],
  ["1.1-zc", "todos", "16 logros nuevos, cuatro de ellos ocultos, y más escalones en los que ya había"],
  ["1.1-zc", "todos", "Premios al llegar al 25, 50 y 75 % de cada colección"],
  ["1.1-zc", "todos", "Las cartas sueltas, como la de la ruleta o la de inocentes, salen ahora en el álbum de El Comando"],
  ["1.1-zc", "admin", "Puedes elegir las rarezas de los borradores de todas las colecciones a la vez, y guardar solo las que tengas claras"],
  ["1.1-zb", "todos", "Aportar fotos y colecciones ahora da polvo: 30 por foto y 100 por colección aceptada"],
  ["1.1-za", "todos", "El cofre baja de precio y da más coronas y polvo, pero ya no trae siempre un fragmento de reliquia"],
  ["1.1-za", "admin", "En Panel, Reliquias puedes cambiar la probabilidad de fragmento del cofre"],
  ["1.1-z", "admin", "Al subir fotos o aceptar propuestas eliges las rarezas en una sola pantalla, con lo que te queda de cada una"],
  ["1.1-y", "todos", "Pisa Alpargatas: modo experto, podio de cada canción y estribillo para escuchar antes"],
  ["1.1-y", "admin", "Al subir fotos, las rarezas se reparten con menos épicas y legendarias. En Canciones puedes mover el estribillo que se escucha"],
  ["1.1-x", "todos", "El álbum y Mis cartas abren más rápido y gastan muchos menos datos"],
  ["1.1-x", "admin", "Preparado para 4.000 fotos: pesan menos de la mitad al subirlas. En Panel, Configuración general, Espacio ves cuánto queda y puedes aligerar las antiguas"],
  ["1.1-w", "todos", "Los sobres de reliquia tienen nombres más claros: al azar (3 fragmentos de cualquiera) y a elegir (2 de la que tú quieras)"],
  ["1.1-v", "todos", "El sobre de reliquia lleva en la portada la reliquia que está activa"],
  ["1.1-u", "admin", "Al aceptar un pedido, la persona recibe «¡Compra confirmada!» con las gracias, en el móvil y dentro de la app"],
  ["1.1-t", "todos", "La app se adapta al ordenador: menú a la izquierda, más contenido en pantalla, y teclado para abrir sobres, girar cartas, pasar el álbum y jugar"],
  ["1.1-s", "todos", "Pisa Alpargatas se juega también en el ordenador con el teclado: D, F, J y K, las flechas o del 1 al 4. Puedes asignar las teclas que quieras"],
  ["1.1-r", "todos", "Pisa Alpargatas renovado: pista en perspectiva sobre negro y efectos de neón en cada pisada"],
  ["1.1-r", "admin", "Ya puedes poner canciones gratis para todos en Panel, Canciones. Los sobres de reliquia están a la izquierda del general"],
  ["1.1-q", "admin", "Los sobres de reliquia se compran y se abren en Sobres, junto a los demás. Solo aparecen cuando hay una reliquia activa"],
  ["1.1-p", "todos", "Todos los dorsos tienen dibujo nuevo, con marco de metal, esquinas labradas y la corona en el centro. Los que ya tenías siguen siendo tuyos"],
  ["1.1-o", "todos", "Tienda reordenada: el cofre está ahora con las cajas, después las reliquias y los artículos, y al final las monedas"],
  ["1.1-n", "admin", "Broma mejorada: sobres generales en dorado, las cartas pasan de una en una, El admin sale cada vez más y al final cada uno se queda la carta de recuerdo"],
  ["1.1-m", "admin", "Broma de los Inocentes lista en Panel, Usuarios y solicitudes, Broma. Está apagada hasta que la actives"],
  ["1.1-l", "admin", "Sobre de reliquia, sobre mixto y cofre con dibujo y animación al abrirlos. Puedes subir tu propia imagen en Panel, Reliquias"],
  ["1.1-k", "admin", "Las reliquias pueden ser la edición especial de una carta: eliges la original y le pones nombre a la versión"],
  ["1.1-j", "todos", "Personalización con pestañas y vista previa de tus cartas, tu perfil y tu tapete"],
  ["1.1-j", "todos", "El historial de duelos enseña el marcador y cuándo fue"],
  ["1.1-i", "todos", "Muro más corto: los sobres que alguien abre seguidos van juntos, y reaccionas desde un solo botón"],
  ["1.1-h", "todos", "Inicio más corto, con Combates, Asedio y Pisa Alpargatas a un toque"],
  ["1.1-h", "admin", "Las piezas raras de las reliquias salen 5 veces menos. Se ajusta en Panel, Reliquias"],
  ["1.1-g", "admin", "Las novedades se reparten: el grupo solo ve lo que le afecta, y lo del panel te sale solo a ti"],
  ["1.1-f", "todos", "Fondos de vitrina repintados: 21 escenas nuevas, y algunas se mueven"],
  ["1.1-f", "admin", "Reliquias más difíciles: piezas raras, sobre mixto, canje de 8 repetidos y un 10 % de fragmento en el sobre general. Se ajusta en Panel, Reliquias"],
  ["1.1-e", "todos", "«Nuevo» marca solo las cartas tuyas sin abrir. «Estreno» marca las recién publicadas que te faltan"],
  ["1.1-e", "todos", "Botón para marcar todas las cartas como vistas, en Mis cartas"],
  ["1.1-e", "admin", "Hasta 4 imágenes en los avisos y en los anuncios de Novedades"],
  ["1.1-d", "todos", "Efectos de carta: llamas, rayos, ventisca y más alrededor de tus cartas, también en los combates"],
  ["1.1-d", "todos", "12 marcos de cartas y 8 dorsos nuevos en la tienda"],
  ["1.1-d", "todos", "El escaparate ya no enseña lo que tienes ni repite artículos hasta que los has visto todos"],
  ["1.1-c", "todos", "Tienda nueva: escaparate, cofres de coronas y polvo, y una recompensa gratis cada día"],
  ["1.1-c", "todos", "Pase Premium renovado: tapete de temporada, 9 sobres de colección y recompensas dobles en los niveles 1 y 30"],
  ["1.1-c", "todos", "Al abrir la app, las fotos cargan mucho más rápido"],
  ["1.1-c", "todos", "Duelos en tiempo real con tutorial, tapetes y dorsos ilustrados"],
  ["1.1-c", "admin", "Las recompensas por colaborar se eligen en el panel"],
];
// Lo que esta persona aún no ha visto. from = la última tanda que vio
export const pending = (from, admin) => CHANGES.filter(([e, who]) => e > (from || "") && (who === "todos" || admin));
const ul = (l) => (l.length ? `<ul class="vnews">${l.map((x) => `<li>${esc(x)}</li>`).join("")}</ul>` : "");
export function versions(app, { head, admin }) {
  const mine = CHANGES.filter(([, w]) => w === "admin").map(([, , t]) => t);
  app.innerHTML = `${head("Versiones", "#/perfil")}<p class="lead">Tienes la versión ${VERSION}.</p>${admin ? `<section class="vlog"><h2>Administración</h2><p>Solo lo ves tú</p><ul>${mine.map((x) => `<li>${esc(x)}</li>`).join("")}</ul></section>` : ""}${LOG.map(([v, d, l], i) => `<section class="vlog ${i ? "" : "now"}"><h2>V-${v}</h2><p>${esc(d)}</p><ul>${l.map((x) => `<li>${esc(x)}</li>`).join("")}</ul></section>`).join("")}`;
}
// Solo lo que no ha visto; a quien viene de la versión anterior, el resumen de toda la nueva. Devuelve false si no hay nada que contarle
export function whatsNew(sheet, done, from, admin) {
  const news = pending(from, admin), all = !from || from === "1.0" ? LOG[0][2] : news.filter(([, w]) => w === "todos").map(([, , t]) => t), adm = news.filter(([, w]) => w === "admin").map(([, , t]) => t);
  if (!all.length && !adm.length) return false;
  const s = sheet(`<h2>${all.length ? `Novedades de la V-${VERSION}` : "Novedades del panel"}</h2>${ul(all)}${adm.length ? `${all.length ? `<h3 class="vadm">Administración</h3>` : ""}<p class="hint">Solo lo ves tú.</p>${ul(adm)}` : ""}<button class="btn big stick">Entendido</button>`, { onclose: done });
  s.querySelector(".btn").onclick = () => s.close(); return true;
}
