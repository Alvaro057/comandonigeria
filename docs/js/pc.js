// En el ordenador: atajos de teclado y arrastrar con el ratón lo que se desliza de lado.
const $ = (s, el = document) => el.querySelector(s);
const typing = (e) => e.target.closest?.("input, select, textarea, [contenteditable]"), press = (el) => el && !el.disabled && (el.click(), true);
addEventListener("keydown", (e) => {
  if (e.defaultPrevented || e.ctrlKey || e.metaKey || e.altKey || typing(e)) return;
  const L = e.key === "ArrowLeft", R = e.key === "ArrowRight", go = e.key === " " || e.key === "Enter", onBtn = go && document.activeElement?.closest?.("button, a, summary, label"); if (!L && !R && !go && e.key !== "Escape") return;
  const shown = $(".reveal"); let did = false;
  if (shown) { if (e.repeat) return; if (e.key === "Escape") did = press($(".skip", shown) || (shown.matches(".sum") && $(".btn", shown))); else if (R || (go && !onBtn)) did = press(shown.matches(".sum") ? $(".btn", shown) : $(".stage", shown)); }
  else if ($("body > [role=dialog]")) { const all = document.querySelectorAll("body > [role=dialog]"), top = all[all.length - 1]; if (go && !onBtn && !e.repeat && top.matches("#party, #unseal, #gift28, #welcome")) did = press($(".btn", top)); }
  else if ($("#overlay")?.children.length) return;
  else if ($("#app .shelf")) { if (L || R) did = press($(`.peek.${L ? "l" : "r"}`)); else if (go && !onBtn && !e.repeat) did = press($("#app [data-open]")); }
  else if ($("#app .bnav")) { if (L || R) did = press($(`#app .bnav [data-b="${L ? -1 : 1}"]`)); }
  if (did) e.preventDefault();
});
// Arrastrar con el ratón las filas que no caben
let grab = null, dragged = false;
const row = (el) => { for (; el && el !== document.body; el = el.parentElement) if (el.scrollWidth > el.clientWidth + 6 && /auto|scroll/.test(getComputedStyle(el).overflowX)) return el; };
addEventListener("pointerdown", (e) => { dragged = false; if (e.pointerType !== "mouse" || e.button || typing(e)) return; const el = row(e.target); if (el) grab = { el, x: e.clientX, from: el.scrollLeft }; }, true);
addEventListener("pointermove", (e) => { if (!grab) return; if (!(e.buttons & 1)) return void (grab = null); const d = e.clientX - grab.x; if (!dragged && Math.abs(d) < 6) return; dragged = true; grab.el.scrollLeft = grab.from - d; }, true);
addEventListener("pointerup", () => (grab = null), true);
addEventListener("click", (e) => { if (dragged) { dragged = false; e.preventDefault(); e.stopPropagation(); } }, true);
addEventListener("dragstart", (e) => { if (e.target.closest?.("img, a")) e.preventDefault(); });
