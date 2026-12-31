// Modo carrera: las divisiones con sus equipos, las copas y lo que se entrena
const e = (n, c, campo) => ({ n, c, campo });
export const DIVS = [
  { n: "Liga del Recreo", l: 0, eq: [e("Los Mancos", "verde", "patio"), e("La Chancla", "azul", "cesped"), e("El Bordillo", "morado", "patio"), e("Los de Infantil", "rosa", "salon"), e("Recreo FC", "amarillo", "cesped")] },
  { n: "Liga del Parque", l: 0.3, eq: [e("Los Columpios", "naranja", "cesped"), e("Tobogán CF", "azul", "playa"), e("Las Palomas", "negro", "patio"), e("Peña el Palillo", "verde", "mayo"), e("Banco Roto", "morado", "cesped")] },
  { n: "Liga del Barrio", l: 0.6, eq: [e("Talleres Tuerca", "negro", "futbolin"), e("Vecinos del Quinto", "azul", "azotea"), e("Los Repetidores", "rojo", "patio"), e("La Fregona", "rosa", "salon"), e("Portal Seis", "naranja", "azotea")] },
  { n: "Liga de los Bares", l: 0.9, eq: [e("Unión Croqueta", "amarillo", "salon"), e("Deportivo Resaca", "verde", "septiembre"), e("Bravas United", "rojo", "futbolin"), e("Atlético Siesta", "azul", "playa"), e("La Última Ronda", "morado", "agosto")] },
  { n: "Regional", l: 1.2, eq: [e("Racing Gazpacho", "rojo", "playa"), e("Real Mudanza", "naranja", "salon"), e("Sporting Persiana", "negro", "azotea"), e("Castaña Mecánica", "amarillo", "noviembre"), e("Los Polos Fríos", "azul", "nieve")] },
  { n: "Tercera", l: 1.5, eq: [e("Feria de Abajo", "rosa", "abril"), e("CD Sombrilla", "azul", "julio"), e("Olympique Churro", "amarillo", "azotea"), e("Mecha Corta", "rojo", "marzo"), e("Muñecos de Barra", "verde", "futbolin")] },
  { n: "Segunda", l: 1.8, eq: [e("Los Hogueros", "naranja", "junio"), e("Dinamo Tortilla", "amarillo", "nieve"), e("Comparsa City", "rosa", "febrero"), e("Inter de la Esquina", "azul", "futbolin"), e("Cráter FC", "negro", "luna")] },
  { n: "Primera", l: 2.1, eq: [e("Peña Fantasma", "morado", "octubre"), e("Verbena Club", "rosa", "agosto"), e("Glaciar Unido", "azul", "diciembre"), e("Vendaval FC", "verde", "azotea"), e("Oriente Real", "amarillo", "enero")] },
  { n: "Liga de Maestros", l: 2.5, eq: [e("La Traca", "rojo", "marzo"), e("Los Espectros", "negro", "octubre"), e("Órbita Baja", "morado", "luna"), e("El Muro", "naranja", "futbolin"), e("Hielo Negro", "azul", "nieve")] },
  { n: "Superliga de la Chapa", l: 2.85, eq: [e("Galácticos del Bordillo", "amarillo", "luna"), e("Tormenta Total", "azul", "azotea"), e("Cementerio Central", "morado", "octubre"), e("Cero Absoluto", "verde", "diciembre"), e("La Última Chapa", "negro", "marzo")] },
];
// Cada copa, cuatro rondas y una regla distinta. d: la división a la que hay que haber llegado
export const RONDAS = ["Octavos", "Cuartos", "Semifinal", "Final"], MES = ["enero", "febrero", "marzo", "abril", "mayo", "junio", "julio", "agosto", "septiembre", "octubre", "noviembre", "diciembre"];
export const COPAS = [
  { n: "Copa del Recreo", t: "Gana quien meta 2 goles", d: 2, l: 0.3, r: { meta: 2 }, c: "#ff9a3a" },
  { n: "Copa Relámpago", t: "8 segundos para cada tiro", d: 4, l: 0.9, r: { reloj: 8 }, c: "#ffe14a" },
  { n: "Copa de los Valientes", t: "Se juega sin porteros", d: 6, l: 1.4, r: { sinP: 1 }, c: "#ff5a4a" },
  { n: "Copa Gigante", t: "El balón es enorme", d: 8, l: 1.9, r: { bola: 2.9 }, c: "#5ad87a" },
  { n: "Copa Loca", t: "Cada ronda en un campo del Pase", d: 10, l: 2.4, r: {}, c: "#c07aff" },
];
export const rivalCopa = (k, r, t) => { const d = DIVS[Math.min(9, 2 * k + 1 - (r < 2 ? 1 : 0))], q = d.eq[(r * 2 + t * 3 + k) % 5]; return { ...q, campo: k === 4 ? MES[(t * 5 + r * 3) % 12] : q.campo, l: COPAS[k].l + r * 0.16 }; };
// Lo que sube cada nivel de entrenamiento: fuerza y peso en tanto por uno, portero en radio y vista en largo de la línea
export const MEJ = { fuerza: 0.07, peso: 0.14, portero: 0.2, vista: 6 };
export const PRECIOS = [3, 6, 10, 15, 22], ENTRENA = [{ n: "Fuerza", t: "Tiras más fuerte", v: (k) => `+${Math.round(k * MEJ.fuerza * 100)} % de fuerza` }, { n: "Peso", t: "Tus chapas empujan más y las mueven menos", v: (k) => `+${Math.round(k * MEJ.peso * 100)} % de peso` }, { n: "Portero", t: "Tu portero es más grande", v: (k) => `+${Math.round(((k * MEJ.portero) / 3.8) * 100)} % de tamaño` }, { n: "Puntería", t: "La línea de apuntar es más larga. Desde el nivel 3 enseña también los rebotes", v: (k) => `Línea ${Math.round(((6 + k * MEJ.vista) / 6) * 10) / 10}`.replace(".", ",") + " veces más larga" }];
// La clasificación, igual que la hace el servidor: puntos, diferencia, goles. El 0 eres tú
export function tabla(res) { const t = [0, 1, 2, 3, 4, 5].map((e) => ({ e, j: 0, g: 0, pt: 0, f: 0, c: 0 })); for (const d of res) for (const [a, b, x, y] of d) { for (const [i, f, c] of [[a, x, y], [b, y, x]]) { const q = t[i]; q.j++; q.f += f; q.c += c; q.pt += f > c ? 3 : f === c ? 1 : 0; if (f > c) q.g++; } } return t.sort((a, b) => b.pt - a.pt || b.f - b.c - (a.f - a.c) || b.f - a.f || a.e - b.e); }
