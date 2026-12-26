// Portada del Mercado Negro: un vendedor encapuchado abre el abrigo y enseña las cartas en negativo.
import { esc } from "./ui.js";
const CROWN = "M12 62L2 18l27 17L50 2l21 33 27-17-10 44c-25-7-51-7-76 0z";
let uid = 0;
export function marketCover(got, total, name) {
  const p = `mn${uid++}`, u = (i) => `url(#${p}${i})`;
  const card = (x, y, r, i) => `<g transform="translate(${x} ${y})rotate(${r})"><g class="mncard" style="--d:${i * -0.7}s"><rect x="-15" y="-20" width="30" height="40" rx="3.500" fill="#020605" stroke="${u("h")}" stroke-width="2.200"/><rect x="-11.500" y="-16.500" width="23" height="33" rx="1.500" fill="${u(i % 2 ? "c" : "d")}"/><path d="${CROWN}" transform="translate(-7.500 -5)scale(.15)" fill="#02100c"/></g></g>`;
  const half = (s) => `<g transform="translate(150 0)scale(${s} 1)"><path d="M16 190C40 182 74 188 104 204C116 246 120 300 126 352C92 366 44 368 12 360Z" fill="#050b09"/><path d="M20 200C44 193 72 198 96 211C106 250 110 300 115 344C86 355 46 357 18 350Z" fill="${u("l")}"/><path d="M20 200C44 193 72 198 96 211C106 250 110 300 115 344C86 355 46 357 18 350Z" fill="none" stroke="#7dffd8" stroke-opacity=".35" stroke-width="1"/><path d="M92 197C102 194 113 199 114 209C112 219 100 221 94 214C90 208 88 201 92 197Z" fill="#0d1a17" stroke="#7dffd8" stroke-opacity=".5"/><path d="M99 197V206M105 198V207" stroke="#7dffd8" stroke-opacity=".4"/></g>`;
  const bricks = Array.from({ length: 21 }, (_, r) => Array.from({ length: 8 }, (_, c) => `<rect x="${c * 44 - (r % 2) * 22}" y="${r * 20}" width="41" height="17" rx="1.500"/>`).join("")).join("");
  return `<svg class="mncover" viewBox="0 0 300 418" preserveAspectRatio="xMidYMid slice" role="img" aria-label="Portada del Mercado Negro. Tienes ${got} de ${total}">
  <defs><linearGradient id="${p}h" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#7dffd8"/><stop offset=".35" stop-color="#35c8ff"/><stop offset=".65" stop-color="#c04dff"/><stop offset="1" stop-color="#ff4fa3"/></linearGradient>
  <linearGradient id="${p}c" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#b9fff0"/><stop offset=".5" stop-color="#2bbf9d"/><stop offset="1" stop-color="#7a3cff"/></linearGradient><linearGradient id="${p}d" x1="1" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffd0ea"/><stop offset=".5" stop-color="#d13a8d"/><stop offset="1" stop-color="#1d8fd6"/></linearGradient>
  <linearGradient id="${p}l" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#0f4a3d"/><stop offset="1" stop-color="#062019"/></linearGradient>
  <linearGradient id="${p}k" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#d9fff4" stop-opacity=".62"/><stop offset=".55" stop-color="#5cf0c8" stop-opacity=".16"/><stop offset="1" stop-color="#5cf0c8" stop-opacity="0"/></linearGradient>
  <radialGradient id="${p}b" cx=".5" cy=".42" r=".7"><stop offset="0" stop-color="#15493d"/><stop offset=".6" stop-color="#071411"/><stop offset="1" stop-color="#020504"/></radialGradient>
  <linearGradient id="${p}f" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#020504" stop-opacity="0"/><stop offset=".5" stop-color="#020504" stop-opacity=".94"/><stop offset="1" stop-color="#020504"/></linearGradient></defs>
  <rect width="300" height="418" fill="${u("b")}"/><g fill="#7dffd8" opacity=".055">${bricks}</g>
  <path d="M150 0V34" stroke="#1c2f2a" stroke-width="3"/><g class="mnlamp"><path d="M138 52L20 400H280L162 52Z" fill="${u("k")}"/><path d="M124 54C126 38 138 32 150 32S174 38 176 54Z" fill="#0c1714" stroke="#7dffd8" stroke-opacity=".6"/><ellipse cx="150" cy="54" rx="21" ry="5" fill="#eafff9"/></g>
  <ellipse cx="150" cy="362" rx="130" ry="16" fill="#000" opacity=".6"/>
  ${half(1)}${half(-1)}
  ${[[95, 236, 9], [61, 229, 6], [98, 289, 6], [62, 284, 4]].map(([x, y, r], i) => card(150 + x - 14, y, r, i) + card(150 - x + 14, y, -r, i + 4)).join("")}
  <path d="M150 176C132 180 127 214 126 254L122 366H178L174 254C173 214 168 180 150 176Z" fill="#030706"/><path d="M150 206V360" stroke="#7dffd8" stroke-opacity=".14"/>
  <path d="M150 86C116 88 104 128 106 164C108 190 128 204 150 204S192 190 194 164C196 128 184 88 150 86Z" fill="#08110f" stroke="#7dffd8" stroke-opacity=".55" stroke-width="1.200"/><path d="M150 106C128 107 121 134 122 158C124 178 137 190 150 190S176 178 178 158C179 134 172 107 150 106Z" fill="#000"/>
  <g class="mneyes" fill="#b9fff0"><path d="M130 146L144 152Q138 158 130 146Z"/><path d="M170 146L156 152Q162 158 170 146Z"/></g><path d="M139 171Q150 179 163 168" stroke="#7dffd8" stroke-opacity=".7" stroke-width="1.600" fill="none" stroke-linecap="round"/>
  <path d="${CROWN}" transform="translate(131 66)scale(.38)" fill="#030706" stroke="${u("h")}" stroke-width="5" stroke-linejoin="round"/>
  <rect y="296" width="300" height="122" fill="${u("f")}"/>
  <g text-anchor="middle" font-family="Marcellus, serif"><g class="mntitle"><text x="150" y="359" font-size="31" letter-spacing="1" fill="#eafff9">Mercado Negro</text></g><text x="150" y="381" font-size="12.500" fill="#9fd9ca" font-family="Outfit, sans-serif">${esc(name)}</text><text x="150" y="402" font-size="14" fill="#7dffd8" font-family="Outfit, sans-serif">${got} de ${total}</text></g></svg>`;
}
