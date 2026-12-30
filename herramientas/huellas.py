# Escribe en docs/sw.js la huella de cada archivo de la app. Se pasa siempre antes de publicar.
import hashlib, json, os, re
D = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "docs")
app, son = {}, {}
for raiz, _, fs in os.walk(D):
    for f in fs:
        p = os.path.relpath(os.path.join(raiz, f), D).replace(os.sep, "/")
        if p == "sw.js" or f.startswith("."): continue
        h = hashlib.sha256(open(os.path.join(D, p), "rb").read()).hexdigest()[:10]
        if p.startswith(("audio/", "huida/", "chapas/")): son[p] = h   # se bajan al usarlos por primera vez
        elif p.split("/")[0] in ("js", "css", "fonts", "vendor") or p in ("index.html", "manifest.webmanifest", "icons/corona.svg", "icons/192.png"): app[p] = h
s = open(os.path.join(D, "sw.js")).read(); j = lambda d: json.dumps(dict(sorted(d.items())), separators=(",", ":"))
s, a = re.subn(r"const CARCASA = \{.*\};", lambda m: f"const CARCASA = {j(app)};", s); s, b = re.subn(r"const AUDIO = \{.*\};", lambda m: f"const AUDIO = {j(son)};", s); assert a == b == 1
open(os.path.join(D, "sw.js"), "w").write(s); print(len(app), "archivos,", len(son), "sonidos")
