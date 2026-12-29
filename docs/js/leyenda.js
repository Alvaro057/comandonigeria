// La leyenda de las cartas de la locura: Sensei Johoho la cuenta la primera vez que entras en El Tatami.
import { $, $$, esc, cardHTML, loadPhotos, setPhoto, sound, calm } from "./ui.js";
import { EL, elIcon } from "./efectos.js";
import { beltSVG } from "./cinturon.js";
const N = (n, f) => Array.from({ length: n }, (_, i) => f(i)).join("");
// Ciudad apagada: solo queda una ventana encendida
const city = () => `<svg viewBox="0 0 400 800" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><defs><linearGradient id="lyc" x2="0" y2="1"><stop stop-color="#3a3d46"/><stop offset="1" stop-color="#14151a"/></linearGradient></defs><rect width="400" height="800" fill="url(#lyc)"/><circle cx="312" cy="120" r="38" fill="#8a8d96" opacity=".5"/>${N(11, (i) => { const h = 200 + ((i * 97) % 230), x = i * 38 - 8; return `<rect x="${x}" y="${600 - h}" width="42" height="${h + 200}" fill="${i % 2 ? "#23252c" : "#1b1d23"}"/>${N(Math.floor(h / 34), (k) => `<rect x="${x + 8}" y="${614 - h + k * 34}" width="9" height="13" fill="${i === 4 && k === 2 ? "#ffd45c" : "#3b3e48"}"/><rect x="${x + 25}" y="${614 - h + k * 34}" width="9" height="13" fill="#30333c"/>`)}`; })}${N(46, (i) => `<path d="M${(i * 71) % 420} ${(i * 137) % 760}l-7 24" stroke="#aeb4c4" stroke-width="1.500" opacity=".28"/>`)}</svg>`;
// Los Apagados: sombras con capucha que van a por las cartas
const thief = (x, y, s) => `<g transform="translate(${x} ${y})scale(${s})"><path d="M0-120C46-120 62-70 66-20 82 50 92 150 96 260H-96C-92 150-82 50-66-20-62-70-46-120 0-120Z" fill="#08070d"/><path d="M0-98C28-98 40-68 38-34 34-8 18 4 0 4S-34-8-38-34C-40-68-28-98 0-98Z" fill="#000"/><ellipse cx="-14" cy="-44" rx="7" ry="4" fill="#d6dbe8"/><ellipse cx="14" cy="-44" rx="7" ry="4" fill="#d6dbe8"/><path d="M-13-16H13" stroke="#5a5f6e" stroke-width="3" stroke-linecap="round"/><path d="M60 0C96-20 116-60 118-104l14 2C132-40 112 10 74 40Z" fill="#08070d"/></g>`;
const thieves = () => `<svg viewBox="0 0 400 800" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><defs><radialGradient id="lyt" cy=".3"><stop stop-color="#5a3a8a"/><stop offset="1" stop-color="#0e0818"/></radialGradient></defs><rect width="400" height="800" fill="url(#lyt)"/>${thief(74, 420, 0.8)}${thief(330, 430, 0.86)}${thief(200, 470, 1.15)}</svg>`;

const SCENES = [
  { bg: city, cls: "gris", big: true, t: "Siéntate. Esto es importante.", x: "Hace tiempo, el mundo empezó a <b>quedarse sin diversión</b>. Planes cancelados. Audios sin contestar. Gente en la cama a las diez de la noche." },
  { cls: "oro", cards: true, t: "Había que hacer algo.", x: "Así que guardamos los mejores momentos dentro de unas cartas. Las <b>cartas mágicas de la locura</b>. Mientras existan, habrá risas en el mundo." },
  { bg: thieves, cls: "robo", cards: true, t: "Pero hay quien las quiere robar.", x: "Los llamamos <b>los Apagados</b>. No bailan. No salen. Se van «un momento» y no vuelven. Y quieren un mundo tan aburrido como ellos." },
  { cls: "rojo", big: true, els: true, t: "Para eso está el Comando.", x: "Nuestro deber es <b>proteger las cartas</b>. Se defienden con fuego, con planta y con agua. Y con un poco de mala leche, para qué engañarnos." },
  { cls: "blanco", big: true, belt: true, t: "Y ahora te toca a ti.", x: "Eres cinturón blanco. Hoy no asustas ni a una paloma. <b>Entrena</b>, sube, y algún día vendrás a por mí. Te estaré esperando." },
];

export function legend(face, deck = []) {
  return new Promise((done) => {
    const el = document.createElement("div"); el.className = "play ley"; el.tabIndex = -1; el.setAttribute("role", "dialog"); el.setAttribute("aria-modal", "true"); el.setAttribute("aria-label", "La leyenda de las cartas de la locura"); $("#overlay").append(el); el.focus({ preventScroll: true });
    const fan = [...deck].sort((a, b) => b.t - a.t).slice(0, 5); let i = 0, at = 0, over = false;
    const end = async () => { if (over) return; over = true; document.removeEventListener("keydown", key); if (!calm()) await el.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 260 }).finished; el.remove(); done(); };
    const next = () => { if (over || performance.now() - at < 350) return; if (i === SCENES.length - 1) return end(); i++; paint(); };
    const key = (e) => { if (e.key === "Escape") end(); };
    document.addEventListener("keydown", key);
    function paint() {
      const s = SCENES[i], last = i === SCENES.length - 1; at = performance.now(); el.className = `play ley ${s.cls}`;
      el.innerHTML = `<div class="lybg">${s.bg ? s.bg() : `<div class="brays"></div>`}</div>
        ${s.cards ? `<div class="lyfan" aria-hidden="true">${fan.map((c, k) => `<div style="--k:${k - (fan.length - 1) / 2};--d:${k * 90}ms">${cardHTML(c)}</div>`).join("")}</div>` : ""}
        ${s.els ? `<div class="lyels" aria-hidden="true">${[0, 1, 2].map((e) => `<i style="--p:${EL[e][1]};--d:${e * 160}ms">${elIcon(e)}</i>`).join("")}</div>` : ""}
        ${s.belt ? `<div class="lybelt">${beltSVG(0, "xl")}</div>` : ""}
        ${s.big && face ? `<img class="lysen" alt="" data-f>` : ""}
        <div class="lydots" aria-hidden="true">${SCENES.map((_, k) => `<i class="${k <= i ? "on" : ""}"></i>`).join("")}</div><button class="lyskip">Saltar</button>
        <div class="lytxt" aria-live="polite">${!s.big && face ? `<span class="senb"><img alt="" data-f></span>` : ""}<div><small>Sensei Johoho</small><h1>${s.t}</h1><p>${s.x}</p></div><button class="btn big">${last ? "Empezar a entrenar" : "Seguir"}</button></div>`;
      $$("[data-f]", el).forEach((im) => { im.dataset.photo = face; setPhoto(im).catch(() => {}); }); loadPhotos(el);
      $(".lyskip", el).onclick = (e) => { e.stopPropagation(); end(); }; $(".btn", el).onclick = (e) => { e.stopPropagation(); next(); }; el.onclick = next;
      if (i === 0) sound.sweep(220, 90, 1.1, 0.1); else if (i === 1) sound.reveal(5); else if (i === 2) { sound.sweep(160, 60, 0.9, 0.16, "sawtooth"); sound.boom(0.4); } else if (i === 3) sound.reveal(4); else sound.boom(0.6);
      if (!calm()) { $(".lytxt", el).animate([{ opacity: 0, translate: "0 26px" }, { opacity: 1, translate: "0 0" }], { duration: 420, easing: "cubic-bezier(.2,.8,.3,1)" }); $(".lysen", el)?.animate([{ opacity: 0, translate: "14% 0" }, { opacity: 1, translate: "0 0" }], { duration: 520, easing: "cubic-bezier(.2,.8,.3,1)" }); }
    }
    paint();
  });
}
