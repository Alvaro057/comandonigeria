// El análisis de ritmos, fuera de la pantalla para que no se quede pillada
import { chart } from "./chart.js";
onmessage = (e) => { const { bpm, charts } = chart(e.data); postMessage({ bpm, charts }); };
