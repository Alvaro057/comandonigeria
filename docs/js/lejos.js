// Lo que queda fuera de la pantalla deja de animarse: menos batería y más fluidez al bajar
const root = document.getElementById("app"), seen = new WeakSet(); let timer = 0;
const io = new IntersectionObserver((es) => es.forEach((e) => e.target.classList.toggle("lejos", !e.isIntersecting)), { rootMargin: "120px" });
const look = () => { timer = 0; for (const e of root.querySelectorAll("section, article, .garland, .ware, .ava, .line")) if (!seen.has(e)) { seen.add(e); io.observe(e); } };
export const lejos = () => new MutationObserver(() => { timer ||= setTimeout(look, 350); }).observe(root, { childList: true, subtree: true });
