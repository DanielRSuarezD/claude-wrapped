#!/usr/bin/env python3
"""Prueba: sirve la página y ~/.claude SOLO en 127.0.0.1, abre Chrome sin ventana con analisis.html,
recibe el resultado de analisis.js y lo compara con analizar.py. Nada sale del Mac."""
import datetime, http.server, json, os, pathlib, subprocess, sys, tempfile, threading, urllib.parse

REPO = pathlib.Path(__file__).resolve().parent.parent
CLAUDE = pathlib.Path.home() / ".claude"
ANIO = datetime.date.today().year
resultado = {}

class H(http.server.BaseHTTPRequestHandler):
    def log_message(self, *a): pass
    def _enviar(self, datos, tipo="application/octet-stream"):
        self.send_response(200); self.send_header("Content-Type", tipo); self.send_header("Content-Length", str(len(datos)))
        self.end_headers(); self.wfile.write(datos)
    def do_GET(self):
        ruta = urllib.parse.unquote(urllib.parse.urlparse(self.path).path)
        if ruta == "/manifiesto":
            rutas = ["history.jsonl"] + [str(p.relative_to(CLAUDE)) for p in (CLAUDE / "projects").rglob("*.jsonl")]
            return self._enviar(json.dumps({"anio": ANIO, "rutas": rutas}).encode(), "application/json")
        base, rel = (CLAUDE, ruta[len("/claude/"):]) if ruta.startswith("/claude/") else (REPO, ruta.lstrip("/"))
        f = (base / rel).resolve()
        if not str(f).startswith(str(base)) or not f.is_file():
            self.send_response(404); self.end_headers(); return
        tipo = "text/html; charset=utf-8" if f.suffix == ".html" else "text/javascript" if f.suffix == ".js" else "application/octet-stream"
        self._enviar(f.read_bytes(), tipo)
    def do_POST(self):
        resultado["js"] = json.loads(self.rfile.read(int(self.headers["Content-Length"])))
        self.send_response(200); self.end_headers()

srv = http.server.ThreadingHTTPServer(("127.0.0.1", 0), H)
threading.Thread(target=srv.serve_forever, daemon=True).start()
url = f"http://127.0.0.1:{srv.server_port}/pruebas/analisis.html"
with tempfile.TemporaryDirectory() as perfil:
    ch = subprocess.Popen(["/Applications/Google Chrome.app/Contents/MacOS/Google Chrome", "--headless=new", "--disable-gpu",
                           f"--user-data-dir={perfil}", url], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
    import time
    t0 = time.time()
    while "js" not in resultado and time.time() - t0 < 300: time.sleep(0.3)
    ch.terminate(); ch.wait()
srv.shutdown()
js = resultado.get("js")
if not js or "error" in js: sys.exit(f"Falló analisis.js: {js}")
print(f"analisis.js tardó {time.time() - t0:.1f} s")
sys.path.insert(0, str(REPO))
import analizar
py = analizar.analizar(CLAUDE, ANIO)
dif = 0
for k in py:
    if k == "fuente": continue
    a, b = js.get(k), py.get(k)
    if k == "proyectos":
        a = [(p["nombre"], p["preguntas"], p["horas"], p["disfraz"]) for p in a]
        b = [(p["nombre"], p["preguntas"], p["horas"], p["disfraz"]) for p in b]
    if a != b:
        dif += 1; print("DISTINTO", k, "\n  js:", a, "\n  py:", b)
print("analisis.js y analizar.py dan lo mismo" if not dif else f"{dif} diferencias")
