// Los coches y lo que se gana en el Pase Premium. Solo cambian el aspecto: corren todos parecido
import { TEMAS } from "./temas.js";
const PASE = [
  {"k": "tizon", "t": "enero", "n": "Tizón", "v": 64, "g": 0.93, "tb": 1.08, "s": [84, 62, 78], "pase": 1},
  {"k": "dromedario", "t": "enero", "n": "Dromedario GT", "v": 60.5, "g": 1.1, "tb": 0.95, "s": [70, 90, 64], "pase": 1},
  {"k": "reyes", "t": "enero", "n": "Carroza de Reyes", "v": 62.5, "g": 1, "tb": 1.04, "s": [79, 73, 74], "pase": 1},
  {"k": "febrero", "n": "Comparsa", "v": 62.5, "g": 1, "tb": 1, "s": [78, 74, 70], "pase": 1, "t": "febrero"},
  {"k": "febrero2", "n": "Purpurino", "v": 60.5, "g": 1.1, "tb": 0.95, "s": [69, 90, 63], "pase": 1, "t": "febrero"},
  {"k": "marzo", "n": "La Traca", "v": 64, "g": 0.93, "tb": 1.07, "s": [84, 62, 77], "pase": 1, "t": "marzo"},
  {"k": "marzo2", "n": "Chispazo", "v": 61.5, "g": 1.05, "tb": 1.02, "s": [74, 82, 72], "pase": 1, "t": "marzo"},
  {"k": "abril", "n": "Caseta GT", "v": 60.5, "g": 1.1, "tb": 0.95, "s": [69, 90, 63], "pase": 1, "t": "abril"},
  {"k": "abril2", "n": "Rebujito", "v": 62.5, "g": 1, "tb": 1, "s": [78, 74, 70], "pase": 1, "t": "abril"},
  {"k": "mayo", "n": "Maceta", "v": 61.5, "g": 1.05, "tb": 1.02, "s": [74, 82, 72], "pase": 1, "t": "mayo"},
  {"k": "mayo2", "n": "Primavero", "v": 64, "g": 0.93, "tb": 1.07, "s": [84, 62, 77], "pase": 1, "t": "mayo"},
  {"k": "junio", "n": "Hoguera", "v": 62.5, "g": 1, "tb": 1, "s": [78, 74, 70], "pase": 1, "t": "junio"},
  {"k": "junio2", "n": "Verano azul", "v": 60.5, "g": 1.1, "tb": 0.95, "s": [69, 90, 63], "pase": 1, "t": "junio"},
  {"k": "julio", "n": "Flamenco hinchable", "v": 64, "g": 0.93, "tb": 1.07, "s": [84, 62, 77], "pase": 1, "t": "julio"},
  {"k": "julio2", "n": "Chanclas", "v": 61.5, "g": 1.05, "tb": 1.02, "s": [74, 82, 72], "pase": 1, "t": "julio"},
  {"k": "agosto", "n": "Discomóvil", "v": 60.5, "g": 1.1, "tb": 0.95, "s": [69, 90, 63], "pase": 1, "t": "agosto"},
  {"k": "agosto2", "n": "Pasodoble", "v": 62.5, "g": 1, "tb": 1, "s": [78, 74, 70], "pase": 1, "t": "agosto"},
  {"k": "septiembre", "n": "Barrica", "v": 61.5, "g": 1.05, "tb": 1.02, "s": [74, 82, 72], "pase": 1, "t": "septiembre"},
  {"k": "septiembre2", "n": "Tintorro", "v": 64, "g": 0.93, "tb": 1.07, "s": [84, 62, 77], "pase": 1, "t": "septiembre"},
  {"k": "octubre", "n": "Calabazón", "v": 62.5, "g": 1, "tb": 1, "s": [78, 74, 70], "pase": 1, "t": "octubre"},
  {"k": "octubre2", "n": "Espanto", "v": 60.5, "g": 1.1, "tb": 0.95, "s": [69, 90, 63], "pase": 1, "t": "octubre"},
  {"k": "noviembre", "n": "Castañera", "v": 64, "g": 0.93, "tb": 1.07, "s": [84, 62, 77], "pase": 1, "t": "noviembre"},
  {"k": "noviembre2", "n": "Hojarasca", "v": 61.5, "g": 1.05, "tb": 1.02, "s": [74, 82, 72], "pase": 1, "t": "noviembre"},
  {"k": "diciembre", "n": "Trineo turbo", "v": 60.5, "g": 1.1, "tb": 0.95, "s": [69, 90, 63], "pase": 1, "t": "diciembre"},
  {"k": "diciembre2", "n": "Polvorón", "v": 62.5, "g": 1, "tb": 1, "s": [78, 74, 70], "pase": 1, "t": "diciembre"},
];
export const COCHES = [
  {"k": "relente", "n": "Relente", "v": 62, "g": 1, "tb": 1, "s": [78, 72, 70]},
  {"k": "macarra", "n": "Macarra", "v": 66, "g": 0.86, "tb": 1.15, "s": [95, 48, 85]},
  {"k": "avispa", "n": "Avispa", "v": 59, "g": 1.14, "tb": 0.9, "s": [62, 96, 58]},
  {"k": "umbria", "n": "Umbría", "v": 61, "g": 1.06, "tb": 1.05, "s": [74, 84, 74]},
  {"k": "robado", "n": "Coche robado de Azo", "v": 67, "g": 0.8, "tb": 1.3, "s": [98, 34, 96]},
  ...PASE,
], COCHES_PASE = PASE;
export const ENERO = ["regalos", "corona", "roscon", "estrella", "caramelos"];
export const COSAS = { ctecho: { t: "En el techo", nada: "Nada", l: { regalos: "Regalos hasta arriba", corona: "Corona de Oriente" } }, cestela: { t: "Estela del turbo", nada: "La de siempre", l: { estrella: "Estela de Oriente" } } };
for (const k in TEMAS) for (const q of ["ctecho", "cestela"]) COSAS[q].l[k] = TEMAS[k].n[q];
export const estelaDe = (k) => (!k ? null : k === "estrella" ? ["#ffd34a", "#ffffff"] : TEMAS[k]?.pal || null);
