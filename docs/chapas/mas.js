// Más cosas para la tienda. Los campos nuevos llevan su dibujo, sus colores y lo que hacen; los caros están para ahorrar
const FL = "M12 1c1 5 7 7.500 7 13.500A7 7 0 0 1 5 14.500C5 11 7.500 9.500 8 6c2 1 2.600 2.600 2.800 4C12.500 7.500 12.500 4 12 1z", PEZ = "M1 12C5 5 13 4 17 10l6-5v14l-6-5C13 20 5 19 1 12zm5-2a1.400 1.400 0 1 0 .01 0z", PICA = "M12 1c4 6 9 8 9 13a4.500 4.500 0 0 1-8 2.500L14.500 22h-5l1.500-5.500A4.500 4.500 0 0 1 3 14C3 9 8 7 12 1z", PLA = "M12 6a6 6 0 1 1 0 12 6 6 0 0 1 0-12zM5.500 9.800C1.500 12.500-.4 15.500.7 17.200c1.600 2.400 8.600.6 13.900-2.600S24.300 7.700 23.300 5.900c-.9-1.600-3.800-1.300-6.500-.3 1.800 0 3 .3 3.300.9.5 1.200-3 4-7.300 6.400S4 17 3.200 15.900c-.6-.9.600-3.200 2.300-6.100z", COR = "M2 19L1 6l6 5 5-8 5 8 6-5-1 13z", TOR = "M5 22l1-4h2l1-7-3-2V3h3v2h2V3h2v2h2V3h3v6l-3 2 1 7h2l1 4z";
export const CAL = "M12 1.500C5.500 1.500 2 6 2 11c0 3 1.300 5 3.500 6.300V22h3v-2.500h2V22h3v-2.500h2V22h3v-4.700C20.700 16 22 14 22 11c0-5-3.500-9.500-10-9.500zM8 9.500a2.300 2.300 0 1 1 0 4.600 2.300 2.300 0 0 1 0-4.600zm8 0a2.300 2.300 0 1 1 0 4.600 2.300 2.300 0 0 1 0-4.600z", GEM = "M6 3h12l5 7-11 12L1 10z", POR = "M1 6Q12 0 23 6L13 22q-1 1-2 0zM8 8.500a2 2 0 1 0 .01 0zM15 9.500a2 2 0 1 0 .01 0zM12 15a1.700 1.700 0 1 0 .01 0z", COH = "M12 1c4 3 5 8 4 13l4 5-5-1-1 3h-4l-1-3-5 1 4-5C7 9 8 4 12 1zM12 7a2 2 0 1 0 .01 0z", MAR = "M12 5c3-5 11-4 10 2-.5 3-4 4-6 4 4 1 5 7 1 8-3 .7-4.500-3-5-6-.5 3-2 6.700-5 6-4-1-3-7 1-8-2 0-5.500-1-6-4C1 1 9 0 12 5z";
export const CORONA = COR;
export const MIOS = {
  casino: { n: "Mesa de cartas", pal: ["#ffffff", "#e0243f", "#1c1a22", "#ffd23f"], sky: ["#0c3a24", "#15693c"], p: PICA, b: "#7a3a1c" },
  acuario: { n: "El acuario", pal: ["#ff8a3a", "#ffd23f", "#ff5f9a", "#5affd0"], sky: ["#083a6a", "#1478b0"], p: PEZ, b: "#5ac8ee" },
  volcan: { n: "Boca del volcán", pal: ["#ff5a1f", "#ffc21f", "#ff2f3a", "#ffe9a0"], sky: ["#1c0a0c", "#4a1a18"], p: FL, b: "#6a2a1a" },
  ajedrez: { n: "El gran tablero", pal: ["#f4efe2", "#2a2430", "#c8a05a", "#f4efe2"], sky: ["#3a2a20", "#5a4632"], p: TOR, b: "#8a5a30" },
  espacio: { n: "Espacio profundo", pal: ["#ffb35c", "#8ae4ff", "#ff7ae0", "#ffe9a0"], sky: ["#0a0626", "#241a5a"], p: PLA, b: "#7a4af0" },
  palacio: { n: "Suelo de oro", pal: ["#ffe08a", "#fff6d0", "#e0a020", "#ffffff"], sky: ["#5a3608", "#c8902a"], p: COR, b: "#ffc93c" },
};
