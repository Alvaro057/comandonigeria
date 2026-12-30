// Cada arma de Ztarders, con su carácter: retroceso, fogonazo, casquillo, sacudida y sonido
import { sound } from "./ui.js";
import { suena } from "./zaudio.js";
const LATON = "#d8a83a", ROJO = "#b82a1a", R = Math.random;
// k retroceso, fl fogonazo, c casquillo (cr grosor, cl largo), hu humo, sh sacudida
export const ARMAS = {
  pistola: { k: 4, fl: 0.85, c: LATON }, recortada: { k: 10, fl: 1.7, c: ROJO, cr: 2.4, cl: 5.5, hu: "#9a9088", sh: 2.4 }, subfusil: { k: 2.4, fl: 0.7, c: LATON, cr: 1.3, cl: 2.6 }, fusil: { k: 3.6, fl: 1, c: LATON, cr: 1.6, cl: 4.6 },
  barredora: { k: 7, fl: 1.4, c: ROJO, cr: 2.2, cl: 5, sh: 1.6 }, as: { k: 13, fl: 1.8, c: LATON, cr: 2.2, cl: 7, hu: "#a8a49c", sh: 3 }, ases: { k: 3.4, fl: 0.85, c: LATON, cr: 1.4, cl: 2.8 }, casa: { k: 4.4, fl: 1.25, c: LATON, cr: 1.8, cl: 5, sh: 0.7 },
  baraja: { k: 3, fl: 0 }, fichas: { k: 9, fl: 1.1, hu: "#8a8680", sh: 1.8 }, rayo: { k: 6, fl: 0 }, carbon: { k: 10, fl: 1.9, c: "#2a2428", cr: 2.4, cl: 5, hu: "#5a5048", sh: 2.2 }, ballesta: { k: 5, fl: 0 }, arpon: { k: 8, fl: 0, sh: 1.2 }, candelabro: { k: 6, fl: 1.2, hu: "#e8b070", sh: 1 }, pincel: { k: 4, fl: 0, hu: "#a88ac8" }, bolas: { k: 6, fl: 0, hu: "#dcecf4" }, extintor: { k: 1.500, fl: 0, hu: "#eef6fa" }, remachadora: { k: 5, fl: 0.9, c: "#8a929e", cr: 2, cl: 3, sh: 0.5 }, bengalas: { k: 8, fl: 1.300, hu: "#e8a07a", sh: 1.500 },
};
const n = (d, f, v, o) => sound.noise(d, f * (0.94 + R() * 0.12), v, o), s = (a, b, d, v, t, at) => sound.sweep(a, b, d, v, t, at), low = { type: "lowpass" };
const S = {
  extintor() { n(0.15, 3600, 0.2, { to: 1900 }); }, remachadora() { n(0.05, 2200, 0.26, { to: 500, ...low }); s(620, 150, 0.05, 0.16, "square"); sound.bell(1700 + R() * 300, 0.02, 0.09, 0.03); }, bengalas() { s(300, 90, 0.16, 0.3); n(0.5, 1400, 0.2, { to: 4200 }); },
  pistola() { n(0.05, 1700, 0.24, { to: 400, ...low }); s(320, 90, 0.06, 0.16); }, subfusil() { n(0.035, 2600, 0.17, { to: 900 }); s(260, 120, 0.035, 0.1); }, fusil() { n(0.07, 1500, 0.27, { to: 300, ...low }); n(0.03, 3600, 0.08); s(190, 60, 0.07, 0.17); },
  ases() { n(0.045, 2200, 0.2, { to: 600, ...low }); s(420, 130, 0.05, 0.12); }, casa() { n(0.08, 1000, 0.32, { to: 190, ...low }); s(130, 44, 0.08, 0.24); n(0.02, 4600, 0.07); },
  recortada() { n(0.22, 1100, 0.5, { to: 150, ...low }); s(150, 38, 0.2, 0.36); n(0.03, 2400, 0.2, { at: 0.3 }); n(0.03, 1700, 0.2, { at: 0.42 }); }, barredora() { n(0.15, 950, 0.42, { to: 190, ...low }); s(170, 50, 0.13, 0.28); n(0.02, 3000, 0.12, { at: 0.12 }); },
  as() { n(0.34, 2200, 0.44, { to: 120, ...low }); s(210, 34, 0.26, 0.34); n(0.5, 500, 0.12, { to: 120, at: 0.08, ...low }); n(0.03, 2800, 0.16, { at: 0.45 }); }, baraja() { n(0.07, 3800, 0.2, { to: 7000 }); sound.bell(2400 + R() * 500, 0, 0.14, 0.03); }, fichas() { s(240, 66, 0.2, 0.34); n(0.1, 800, 0.24, { to: 200 }); n(0.03, 1500, 0.14, { at: 0.22 }); },
  rayo() { s(1800, 300, 0.22, 0.16, "sawtooth"); n(0.16, 4200, 0.16, { to: 900 }); }, carbon() { n(0.3, 800, 0.5, { to: 1900 }); s(130, 36, 0.24, 0.36); n(0.35, 2600, 0.1, { to: 600, at: 0.08 }); }, candelabro() { n(0.26, 1200, 0.32, { to: 3800 }); s(210, 90, 0.2, 0.22); sound.bell(1568, 0.02, 0.4, 0.03); }, pincel() { n(0.14, 700, 0.34, { to: 2400 }); s(520, 180, 0.12, 0.16, "sine"); n(0.2, 3200, 0.08, { to: 900, at: 0.05 }); }, arpon() { s(300, 90, 0.16, 0.3, "triangle"); n(0.07, 900, 0.34, { to: 4200 }); n(0.3, 5200, 0.07, { to: 1800, at: 0.06 }); }, ballesta() { s(520, 170, 0.08, 0.2, "triangle"); n(0.05, 2000, 0.16, { to: 5200 }); sound.bell(1244, 0.03, 0.3, 0.04); }, bolas() { s(420, 900, 0.08, 0.16, "sine"); n(0.12, 1400, 0.24, { to: 3600 }); sound.bell(2093, 0.02, 0.35, 0.03); },
};
// Volumen de cada una: las que disparan sin parar, más bajas
const VOL = { subfusil: 0.6, ases: 0.62, casa: 0.7, fusil: 0.75, pistola: 0.85, as: 1.1 };
export const disparo = (id, up, oye, x, y) => { if (!oye(id, x, y, { v: VOL[id] || 0.95, far: 700, vary: 0.05 })) S[id]?.(); if (up) sound.bell(1500 + R() * 500, 0, 0.12, 0.03); };
