// Ztarders: lo que hace larga una partida. Mejoras a elegir, actos que cambian el mapa, rondas con objetivo y la huida
// Mejoras: [nombre, qué hace según el nivel, color, dibujo]. Hasta tres niveles cada una
const pc = (a, t) => (n) => t.replace("#", a * n);
export const MEJORAS = {
  rebote: ["Rebote", (n) => `Tus balas rebotan ${n === 1 ? "una vez" : `${n} veces`} en las paredes`, "#ffb04a", "M3 19 9 7l5 8 7-12-2 0 0-1 4 0 0 5-1 0 0-2-8 13-5-8-5 10z"],
  punta: ["Punta de acero", (n) => `Tus balas atraviesan a ${n} más`, "#c8d0dc", "M2 10h12V6l8 6-8 6v-4H2z"],
  nervio: ["Sangre fría", pc(8, "# % más de disparos críticos"), "#ff5a5a", "M12 2v4a6 6 0 0 1 6 6h4v1h-4a6 6 0 0 1-6 6v4h-1v-4a6 6 0 0 1-6-6H1v-1h4a6 6 0 0 1 6-6V2zM12 10a2 2 0 1 0 0 4 2 2 0 0 0 0-4z"],
  sed: ["Sed", pc(3, "Cada baja te cura # de vida"), "#ff4a6a", "M12 2C8 8 6 11 6 15a6 6 0 0 0 12 0c0-4-2-7-6-13z"],
  reaccion: ["Reacción", pc(7, "# % de que un muerto estalle"), "#ff8a2a", "M12 1l2 6 6-3-3 6 6 2-6 2 3 6-6-3-2 6-2-6-6 3 3-6-6-2 6-2-3-6 6 3z"],
  manos: ["Dedos ligeros", pc(20, "Recargas un # % más rápido"), "#ffd24a", "M12 4a8 8 0 1 0 8 8h-3a5 5 0 1 1-5-5v3l6-5-6-5z"],
  bolsillos: ["Bolsillos hondos", pc(15, "# % de tiros sin gastar bala"), "#b8d84a", "M4 5h16v5a8 8 0 0 1-16 0zM7 8v2a5 5 0 0 0 10 0V8z"],
  piel: ["Piel dura", pc(10, "Recibes un # % menos de daño"), "#8ab8e8", "M12 2l8 3v6c0 5-3 9-8 11-5-2-8-6-8-11V5z"],
  pies: ["Pies ligeros", pc(6, "Te mueves un # % más rápido"), "#5cff8a", "M3 6h8l2 5 8 3v4H3zM2 20h20v2H2z"],
  caza: ["Cazajefes", pc(30, "# % más de daño a jefes y capitanes"), "#ff7a4a", "M4 3l4 5h8l4-5-1 9-3 3v5l-4 2-4-2v-5l-3-3z"],
  iman: ["Imán", (n) => `Los objetos vienen a ti desde ${["más", "mucho más", "muy"][n - 1]} lejos`, "#ff5a8a", "M4 3h5v9a3 3 0 0 0 6 0V3h5v9a8 8 0 0 1-16 0zM4 5h5v2H4zM15 5h5v2h-5z"],
  suerte: ["Buena estrella", pc(50, "Caen un # % más de objetos"), "#ffe08a", "M12 2l3 7 7 .6-5.400 4.800L18 22l-6-4-6 4 1.400-7.600L2 9.600 9 9z"],
  correa: ["Correa corta", pc(60, "Tu perro muerde un # % más fuerte"), "#d8a878", "M5 9a2 2 0 1 0 0-4 2 2 0 0 0 0 4zM10 6a2 2 0 1 0 0-4 2 2 0 0 0 0 4zM15 6a2 2 0 1 0 0-4 2 2 0 0 0 0 4zM20 9a2 2 0 1 0 0-4 2 2 0 0 0 0 4zM12 9c-4 0-7 5-7 8s3 4 7 3c4 1 7 0 7-3s-3-8-7-8z"],
  mecha: ["Mecha corta", pc(40, "Tus granadas hacen un # % más de daño y llegan más lejos"), "#a8c86a", "M9 6h5V3h3v2h-1v2a7 7 0 1 1-7 0z"],
  rabia: ["Rabia", pc(25, "Con poca vida, # % más de daño"), "#ff3a3a", "M12 2c1 5 6 6 6 12a6 6 0 0 1-12 0c0-2 1-4 2-5 0 2 1 3 2 3 0-4 0-7 2-10z"],
  remate: ["Última bala", pc(60, "Las últimas balas del cargador hacen un # % más"), "#e8c050", "M9 22V9l3-7 3 7v13zM9 17h6v2H9z"],
  escarcha: ["Aliento helado", (n) => `Quien te golpea se congela ${n + 1} segundos`, "#8ae0ff", "M11 1h2v7l5-4 1 2-5 4 7 2v2l-7-1 5 5-2 2-4-6v7h-2v-7l-4 6-2-2 5-5-7 1v-2l7-2-5-4 1-2 5 4z"],
  espinas: ["Espinas", pc(25, "Quien te golpea pierde un # % de su vida"), "#c86aff", "M12 1l3 8 8 3-8 3-3 8-3-8-8-3 8-3z"],
};
export const TOPE = 3;
// Puertas: las primeras igual, las del fondo bastante más
export const PUERTA = { 750: 750, 1000: 1250, 1250: 1750, 1500: 2500, 2000: 3000 };
export const acto = (r) => Math.max(0, Math.min(4, Math.floor((r - 1) / 10)));
// Lo que cambia en cada acto. agua: salas donde se anda despacio; oscuro: sin luz; fuego: salas con focos que queman. Los muros que caen van en las puertas del mapa
export const ACTOS = {
  casino: { huida: [24.5, 42.4, "la puerta principal"], a: [["Revienta una tubería", "El agua cubre varias salas", { agua: [1, 2] }], ["Saltan los plomos", "Varias salas, a oscuras", { oscuro: [3, 4, 5] }], ["Hay fuego", "No pises el fuego", { fuego: [0, 4, 5] }], ["El casino se hunde", "Agua, fuego y sin luz", { agua: [0, 1, 2, 3], fuego: [4, 5], oscuro: [3, 4, 5, 6] }]] },
  navidad: { huida: [35, 12, "el trineo"], a: [["Se desborda el deshielo", "El agua cubre varias salas", { agua: [0, 1, 2] }], ["Se apagan las guirnaldas", "Los edificios, a oscuras", { oscuro: [0, 1, 2, 4, 5, 6, 7] }], ["Hay fuego", "No pises el fuego", { fuego: [1, 6, 7] }], ["La última nevada", "Todo a la vez", { agua: [0, 1, 2, 4], fuego: [6, 7], oscuro: [4, 5, 6, 7, 9] }]] },
  metro: { huida: [48, 54, "la calle"], a: [["Se inundan los andenes", "El agua sube por las vías", { agua: [3, 9] }], ["Cae la luz de emergencia", "Varias salas, a oscuras", { oscuro: [4, 5, 6, 7, 10, 11] }], ["Hay fuego", "No pises el fuego", { fuego: [1, 2, 8] }], ["La línea se viene abajo", "Todo a la vez", { agua: [3, 4, 5, 9], fuego: [1, 8, 11], oscuro: [4, 5, 6, 7, 10, 11] }]] },
  penal: { huida: [41, 67.5, "la barca"], a: [["Sube la marea", "El agua entra en varias salas. Ha caído un muro", { agua: [0, 2, 9] }], ["El penal se queda sin luz", "Ha caído otro muro", { oscuro: [1, 4, 5, 6, 7, 8, 10] }], ["Hay fuego", "No pises el fuego", { fuego: [1, 4, 6], agua: [0, 9] }], ["La última marea", "Todo a la vez", { agua: [0, 1, 2, 3, 9], fuego: [4, 8, 10], oscuro: [5, 6, 7, 10] }]] },
  hotel: { huida: [73, 24.4, "la puerta de la calle"], a: [["Revienta una cañería", "El agua cubre varias salas", { agua: [0, 3, 5] }], ["Saltan los plomos", "Varias plantas, a oscuras", { oscuro: [7, 8, 9, 18, 19, 20, 24] }], ["Hay fuego", "No pises el fuego", { fuego: [5, 7, 24] }], ["El hotel se viene abajo", "Todo a la vez", { agua: [0, 3, 22], fuego: [5, 7, 24, 25], oscuro: [4, 8, 18, 19, 20, 24] }]] },
  pinaco: { huida: [43, 65.4, "la calle"], a: [["Saltan los aspersores", "El agua cubre varias salas. Ha caído una pared", { agua: [3, 7, 8] }], ["Se apagan las salas", "Se ha abierto un hueco", { oscuro: [1, 2, 4, 6, 7, 10, 12] }], ["Hay fuego", "Ha caído otra pared", { fuego: [8, 10, 12] }], ["El museo se derrite", "Todo a la vez", { agua: [0, 3, 5, 7], fuego: [2, 8, 10], oscuro: [4, 6, 10, 11, 12] }]] },
};
export const HUIDA = 90;
