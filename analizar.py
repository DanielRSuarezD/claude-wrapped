#!/usr/bin/env python3
"""Claude Wrapped — analiza la carpeta ~/.claude y escribe un resumen del año (datos.json).

Solo lee archivos locales y solo usa la biblioteca estándar de Python: no se conecta a nada.
La página (analisis.js) hace exactamente el mismo cálculo en el navegador; si cambias uno, cambia el otro.

Uso:
  python3 analizar.py                       # año actual, carpeta ~/.claude, escribe datos-local.js junto a la página
  python3 analizar.py --anio 2026 --json salida.json
  python3 analizar.py --resumen             # imprime los proyectos del top con muestras (para que Claude los describa)
"""
import argparse
import datetime as dt
import json
import os
import re
import subprocess
import sys
import unicodedata
from collections import Counter, defaultdict
from pathlib import Path

PAUSA = 30 * 60          # más de 30 min sin preguntar = pausa
COLA = 5 * 60            # lo que se suma al final de cada bloque

# ── Disfraces: mismo criterio que Barra Claude (Agentes.swift) + palabras en inglés y ruso ──
PISTAS = [
    ("finanzas", ["pago", "concilia", "factura", "financ", "profit", "rentabil", "costo", "cobro", "deposito",
                  "liquidac", "comprobante", "iva", "flete", "debito", "credito", "presupuesto", "dinero",
                  "precio", "ingreso", "gasto", "contab", "cod", "saldo", "income", "expense", "payment", "invoice",
                  "budget", "accounting", "money", "price", "finance", "tax", "платеж", "счет", "финанс",
                  "бюджет", "деньг", "налог", "бухгалт"]),
    ("operaciones", ["operacion", "inventario", "bodega", "stock", "mensajeria", "courier", "logistic", "pedido",
                     "entrega", "buyout", "cobertura", "devolucion", "guia", "almacen", "envio", "movimiento",
                     "gestor", "producto", "orden", "inventory", "warehouse", "shipping", "delivery", "order",
                     "operations", "склад", "заказ", "доставк", "логист", "товар"]),
    ("tecnico", ["pc", "gpu", "ollama", "tv", "adb", "impresora", "esp32", "router", "ipad", "touch", "hardware",
                 "windows", "ssh", "wifi", "firmware", "arduino", "raspberry", "server", "servidor", "docker",
                 "linux", "network", "red", "printer", "сервер", "компьютер", "роутер", "принтер", "железо"]),
    ("campo", ["godot", "juego", "granja", "cultivo", "campesino", "game", "unity", "farm", "игр", "ферм"]),
    ("disenador", ["diseno", "css", "interfaz", "mascota", "icono", "colores", "logo", "ui", "pantalla", "maqueta",
                   "design", "figma", "layout", "дизайн", "макет", "иконк"]),
    ("detective", ["internet", "web", "investiga", "research", "documentacion", "noticia", "url", "pagina",
                   "search", "исследов", "поиск", "новост"]),
    ("seguridad", ["seguridad", "vulnerab", "secreto", "malware", "contrasena", "credencial", "kaspersky", "virus",
                   "security", "password", "безопасн", "парол", "вирус"]),
    ("explorador", ["busca", "encuentra", "localiza", "explora", "donde", "find", "where", "найди", "где"]),
    ("planificador", ["plan", "planifica", "arquitectura", "estrategia", "propuesta", "architecture", "strategy",
                      "план", "стратег", "архитектур"]),
]


DISFRACES_VALIDOS = {"general", "explorador", "planificador", "finanzas", "operaciones", "tecnico", "campo",
                     "disenador", "detective", "seguridad", "negocios"}


def palabras(s):
    s = unicodedata.normalize("NFKD", s.lower())
    s = "".join(c for c in s if not unicodedata.combining(c))
    return [p for p in re.split(r"[^\w]+", s) if p]


def puntos(lista, ps):
    n = 0
    for p in ps:
        for k in lista:
            if (p == k) if len(k) <= 3 else p.startswith(k):
                n += 1
                break
    return n


def disfraz_de_textos(fuerte, debil=""):
    """`fuerte` pesa el triple (descripción, nombre de carpeta); `debil` es el resto del texto."""
    f, d = palabras(fuerte), palabras(debil)
    mejor, maxp = "general", 0
    for nombre, lista in PISTAS:
        n = 3 * puntos(lista, f) + puntos(lista, d)
        if n > maxp:
            mejor, maxp = nombre, n
    return mejor


def disfraz_de_agente(tipo, descripcion, encargo):
    t = (tipo or "").lower()
    fijos = {"explore": "explorador", "plan": "planificador", "claude-code-guide": "planificador",
             "web-fetch": "detective", "frontend-design": "disenador"}
    if t in fijos:
        return fijos[t]
    if t.startswith("claude-security"):
        return "seguridad"
    if t.startswith("operations:"):
        return "operaciones"
    if t.startswith(("sales:", "marketing:", "law-student:", "ip-legal:", "product-management:")):
        return "negocios"
    return disfraz_de_textos(descripcion or "", (encargo or "")[:600])


# Skills con varios nombres se juntan en una
ALIAS_SKILL = {"claude-in-chrome": "chrome", "chrome-browser": "chrome", "built-in-browser": "navegador"}


def clave_skill(nombre):
    n = (nombre or "").split(":")[-1].strip().lower()
    return ALIAS_SKILL.get(n, n)


# ── utilidades de tiempo ──
def bloques(ts):
    """Lista de (inicio, fin) de bloques de trabajo a partir de marcas de tiempo (segundos)."""
    ts = sorted(ts)
    if not ts:
        return []
    out, ini, prev = [], ts[0], ts[0]
    for t in ts[1:]:
        if t - prev >= PAUSA:
            out.append((ini, prev))
            ini = t
        prev = t
    out.append((ini, prev))
    return out


def horas_de(ts):
    return sum(b - a + COLA for a, b in bloques(ts)) / 3600


# Mensajes que guarda Claude Code como si fueran del usuario pero no lo son
NO_PREGUNTA = ("<", "This session is being continued", "Caveat:", "[Request interrupted")


def es_pregunta(c):
    return isinstance(c, str) and c.strip() and not c.lstrip().startswith(NO_PREGUNTA)


def leer_jsonl(ruta):
    try:
        with open(ruta, encoding="utf-8", errors="ignore") as f:
            for linea in f:
                linea = linea.strip()
                if not linea:
                    continue
                try:
                    yield json.loads(linea)
                except ValueError:
                    continue
    except OSError:
        return


def iso_a_seg(s):
    try:
        return dt.datetime.fromisoformat(s.replace("Z", "+00:00")).timestamp()
    except (ValueError, AttributeError, TypeError):
        return None


def detectar_home(rutas):
    c = Counter()
    for r in rutas:
        m = re.match(r"^(/Users/[^/]+|/home/[^/]+|[A-Za-z]:[\\/]Users[\\/][^\\/]+)", r or "")
        if m:
            c[m.group(1)] += 1
    return c.most_common(1)[0][0] if c else os.path.expanduser("~")


def leer_preguntas(base, anio):
    """Preguntas del año en history.jsonl: [(segundos, carpeta, texto)], sin comandos /."""
    out = []
    for d in leer_jsonl(Path(base).expanduser() / "history.jsonl"):
        txt = (d.get("display") or "").strip()
        t = d.get("timestamp")
        if not txt or txt.startswith("/") or not isinstance(t, (int, float)):
            continue
        t = t / 1000
        if dt.datetime.fromtimestamp(t).year == anio:
            out.append((t, d.get("project") or "", txt))
    return out


def analizar(base, anio):
    base = Path(base).expanduser()
    en_anio = lambda t: t is not None and dt.datetime.fromtimestamp(t).year == anio

    # 1) Preguntas de todo el año (history.jsonl)
    preguntas = leer_preguntas(base, anio)

    # 2) Conversaciones guardadas (projects/**/*.jsonl): tokens, agentes, skills, proyectos
    uso = {}                  # id de mensaje → uso (sin repetir: cada respuesta ocupa varias líneas)
    t_asist = []
    vistos = set()
    agentes, skills, herr = Counter(), Counter(), Counter()
    prompts_conv = []         # (ts, cwd, texto)
    for ruta in sorted((base / "projects").rglob("*.jsonl")):
        for d in leer_jsonl(ruta):
            t = iso_a_seg(d.get("timestamp"))
            if not en_anio(t):
                continue
            msg = d.get("message") or {}
            if d.get("type") == "assistant":
                u = msg.get("usage") or {}
                mid = msg.get("id") or d.get("uuid")
                if u and mid:
                    prev = uso.setdefault(mid, {})
                    for k in ("input_tokens", "cache_creation_input_tokens", "cache_read_input_tokens", "output_tokens"):
                        v = u.get(k)
                        if isinstance(v, int):
                            prev[k] = max(prev.get(k, 0), v)
                    t_asist.append(t)
                for c in msg.get("content") or []:
                    if not isinstance(c, dict) or c.get("type") != "tool_use" or c.get("id") in vistos:
                        continue
                    vistos.add(c.get("id"))
                    n, i = c.get("name"), c.get("input") or {}
                    if n in ("Agent", "Task"):
                        agentes[disfraz_de_agente(i.get("subagent_type"), i.get("description"), i.get("prompt"))] += 1
                    elif n == "Skill" and i.get("skill") and clave_skill(i["skill"]) != "claude-wrapped":
                        skills[clave_skill(i["skill"])] += 1
                    elif n == "Bash":
                        herr["terminal"] += 1
                    elif n == "Read":
                        herr["leer"] += 1
                    elif n in ("Edit", "Write", "MultiEdit", "NotebookEdit"):
                        herr["editar"] += 1
            elif d.get("type") == "user" and not d.get("isSidechain"):
                c = msg.get("content")
                if es_pregunta(c):
                    prompts_conv.append((t, d.get("cwd") or "", c[:600]))

    if not preguntas:                      # sin history.jsonl: usar lo de las conversaciones
        preguntas = list(prompts_conv)
    if not preguntas:
        return None

    ts = sorted(p[0] for p in preguntas)
    fechas = [dt.datetime.fromtimestamp(t) for t in ts]
    por_dia = Counter(f.date() for f in fechas)
    dias = sorted(por_dia)
    racha = cur = 1
    for a, b in zip(dias, dias[1:]):
        cur = cur + 1 if (b - a).days == 1 else 1
        racha = max(racha, cur)
    horas_dia = Counter(f.hour for f in fechas)
    record = por_dia.most_common(1)[0]
    blq = bloques(ts)

    # tokens
    medidos = sum(sum(u.values()) for u in uso.values())
    salida = sum(u.get("output_tokens", 0) for u in uso.values())
    tok = {"medidos": medidos, "salidaMedida": salida, "estimado": False,
           "estimadoAnio": medidos, "salidaAnio": salida, "desde": None, "hasta": None}
    if t_asist:
        a, b = min(t_asist), max(t_asist)
        tok["desde"] = dt.datetime.fromtimestamp(a).date().isoformat()
        tok["hasta"] = dt.datetime.fromtimestamp(b).date().isoformat()
        en_ventana = sum(1 for t in ts if a - 3600 <= t <= b + 3600)
        if en_ventana and len(ts) > en_ventana * 1.05:
            k = len(ts) / en_ventana
            tok.update(estimado=True, estimadoAnio=round(medidos * k), salidaAnio=round(salida * k))

    # proyectos: carpeta donde se trabajó (history.jsonl todo el año; conversaciones lo que quede)
    home = detectar_home([p[1] for p in preguntas] + [p[1] for p in prompts_conv])
    sep = "\\" if "\\" in home else "/"
    claude_dir = home + sep + ".claude"

    def valida(r):
        return r and r.rstrip("/\\") != home and not r.startswith(claude_dir)

    rutas = {r for _, r, _ in preguntas if valida(r)} | {r for _, r, _ in prompts_conv if valida(r)}
    raiz = {r: r for r in rutas}   # cada carpeta es su propio proyecto (no se juntan con la carpeta que las contiene)
    fuentes = {"hist": defaultdict(list), "conv": defaultdict(list)}
    textos = defaultdict(list)
    for t, r, txt in preguntas:
        if r in raiz:
            fuentes["hist"][raiz[r]].append(t)
            textos[raiz[r]].append(txt[:300])
    for t, r, txt in prompts_conv:
        if r in raiz:
            fuentes["conv"][raiz[r]].append(t)
            textos[raiz[r]].append(txt[:300])
    proyectos = []
    for r in set(raiz.values()):
        th, tc = fuentes["hist"].get(r, []), fuentes["conv"].get(r, [])
        n = max(len(th), len(tc))
        h = max(horas_de(th) if th else 0, horas_de(tc) if tc else 0)
        nombre = re.split(r"[\\/]", r.rstrip("/\\"))[-1]
        proyectos.append({
            "ruta": r, "nombre": nombre, "que": None, "preguntas": n, "horas": round(h, 1),
            "cambios": None,
            "disfraz": disfraz_de_textos(nombre.replace("-", " ").replace("_", " "), " ".join(textos[r])[:20000]),
            "_puntos": n + h * 10,
        })
    proyectos.sort(key=lambda p: -p["_puntos"])
    proyectos = proyectos[:13]   # 5 en el top y hasta 8 en «Y también…»
    for p in proyectos:
        p.pop("_puntos")
        p["cambios"] = commits(p["ruta"], anio)

    return {
        "formato": 1,
        "anio": anio,
        "fuente": "analizar.py",
        "preguntas": len(ts),
        "dias": len(dias),
        "horas": round(horas_de(ts)),
        "meses": [sum(1 for f in fechas if f.month == m) for m in range(1, 13)],
        "horaPunta": horas_dia.most_common(1)[0][0],
        "despuesMedianoche": sum(horas_dia[h] for h in range(0, 5)),
        "diaRecord": {"fecha": record[0].isoformat(), "preguntas": record[1]},
        "sesionMasLarga": round(max(b - a for a, b in blq) / 3600, 1),
        "racha": racha,
        "diaFavorito": Counter(f.weekday() for f in fechas).most_common(1)[0][0],   # 0 = lunes
        "tokens": tok,
        "proyectos": proyectos,
        "agentes": dict(agentes),
        "skills": dict(skills),
        "herramientas": dict(herr),
        "sinCarpeta": round(sum(1 for _, r, _ in preguntas if not valida(r)) / len(preguntas), 2),
    }


def commits(ruta, anio):
    """Cambios guardados con git ese año en la carpeta (si existe y es un repositorio). Solo lee."""
    if not ruta or not os.path.isdir(os.path.join(ruta, ".git")):
        return None
    try:
        r = subprocess.run(["git", "-C", ruta, "rev-list", "--count", "--all",
                            f"--since={anio}-01-01", f"--until={anio + 1}-01-01"],
                           capture_output=True, text=True, timeout=20)
        return int(r.stdout.strip()) if r.returncode == 0 else None
    except (OSError, ValueError, subprocess.SubprocessError):
        return None


# ── Proyectos por tema (para quien abre Claude siempre en la misma carpeta) ──
# Claude lee los bloques de trabajo (preguntas seguidas sin pausa de 30 min) con unas muestras,
# le pone a cada bloque la etiqueta de un proyecto y este script hace las cuentas.

def bloques_de_preguntas(base, anio):
    ps = sorted(leer_preguntas(base, anio))
    out, actual = [], []
    for p in ps:
        if actual and p[0] - actual[-1][0] >= PAUSA:
            out.append(actual)
            actual = []
        actual.append(p)
    if actual:
        out.append(actual)
    return out   # cada bloque: [(t, carpeta, texto), ...]


def repos_git(home, anio, profundidad=3):
    """Carpetas con git y commits ese año (solo lectura), para enlazar un tema con su carpeta."""
    out, saltar = [], {"Library", "node_modules", ".Trash", "Applications", "AppData", ".git"}
    base = Path(home)
    def recorrer(d, n):
        try:
            hijos = list(d.iterdir())
        except OSError:
            return
        if (d / ".git").is_dir():
            c = commits(str(d), anio)
            if c:
                out.append((str(d), c))
            return
        if n >= profundidad:
            return
        for h in hijos:
            if h.is_dir() and not h.is_symlink() and h.name not in saltar and not h.name.startswith("."):
                recorrer(h, n + 1)
    recorrer(base, 0)
    return sorted(out, key=lambda x: -x[1])


def escribir_bloques(base, anio, destino):
    bl = bloques_de_preguntas(base, anio)
    home = detectar_home([p[1] for b in bl for p in b])
    lineas = [f"# Claude Wrapped {anio}: {len(bl)} bloques de trabajo, {sum(len(b) for b in bl)} preguntas.",
              "# Formato: B<n> | fecha hora | preguntas | minutos | carpeta (si no es la de usuario) — y muestras.",
              "# Carpetas con git y commits este año (para \"carpeta\" en temas.json):"]
    for r, c in repos_git(home, anio):
        lineas.append(f"#   {r} ({c} commits)")
    for i, b in enumerate(bl, 1):
        ini = dt.datetime.fromtimestamp(b[0][0])
        minutos = round((b[-1][0] - b[0][0] + COLA) / 60)
        carpetas = {p[1] for p in b if p[1] and p[1].rstrip("/\\") != home}
        extra = f" | {', '.join(sorted(carpetas))}" if carpetas else ""
        lineas.append(f"B{i} | {ini:%Y-%m-%d %H:%M} | {len(b)} | {minutos}{extra}")
        # muestras: las 2 primeras y las 2 más largas, recortadas
        idx = sorted(set([0, 1][:len(b)] + sorted(range(len(b)), key=lambda k: -len(b[k][2]))[:2]))
        for k in idx:
            lineas.append("  - " + re.sub(r"\s+", " ", b[k][2])[:110])
    Path(destino).write_text("\n".join(lineas) + "\n", encoding="utf-8")
    return len(bl)


def rangos(txt):
    """'1-5, 9, B12-B14' → {1,2,3,4,5,9,12,13,14}"""
    out = set()
    for parte in re.split(r"[,\s]+", str(txt).replace("B", "").replace("b", "")):
        if not parte:
            continue
        a, _, b = parte.partition("-")
        try:
            out.update(range(int(a), int(b or a) + 1))
        except ValueError:
            continue
    return out


IDIOMAS = ("es", "en", "ru")


def poner_que(p, valor):
    """La descripción puede ser un texto o {"es": ..., "en": ..., "ru": ...}; la página elige según el idioma."""
    if isinstance(valor, dict):
        v = {k: str(valor[k]).strip()[:48] for k in IDIOMAS if valor.get(k)}
        if v:
            p["queIdiomas"] = v
            p["que"] = next(iter(v.values()))
    elif valor:
        p["que"] = str(valor).strip()[:48]


def aplicar_temas(datos, base, anio, temas):
    """temas: {"proyectos": {id: {nombre, que, disfraz, carpeta}}, "bloques": {id: "1-5,9"}} → top 5 por tema."""
    bl = bloques_de_preguntas(base, anio)
    usados, res = set(), []
    for pid, info in (temas.get("proyectos") or {}).items():
        nums = {n for n in rangos((temas.get("bloques") or {}).get(pid, "")) if 1 <= n <= len(bl)} - usados
        usados |= nums
        if not nums:
            continue
        n = sum(len(bl[k - 1]) for k in nums)
        h = sum(bl[k - 1][-1][0] - bl[k - 1][0][0] + COLA for k in nums) / 3600
        carpeta = info.get("carpeta") or None
        res.append({
            "ruta": carpeta or f"tema:{pid}", "nombre": str(info.get("nombre") or pid)[:40],
            "que": None, "preguntas": n, "horas": round(h, 1),
            "cambios": commits(carpeta, anio) if carpeta else None,
            "disfraz": info.get("disfraz") if info.get("disfraz") in DISFRACES_VALIDOS else "general",
            "_puntos": n + h * 10,
        })
        poner_que(res[-1], info.get("que"))
    res.sort(key=lambda p: -p["_puntos"])
    for p in res:
        p.pop("_puntos")
    total = sum(len(b) for b in bl)
    asignadas = sum(len(bl[k - 1]) for k in usados)
    datos["proyectos"] = res[:13]
    datos["proyectosPor"] = "temas"
    return asignadas, total


def muestras(base, ruta, n=6):
    """Primeras preguntas de un proyecto, recortadas, para que Claude escriba una descripción genérica."""
    out = []
    for f in sorted((Path(base).expanduser() / "projects").rglob("*.jsonl")):
        for d in leer_jsonl(f):
            c = (d.get("message") or {}).get("content")
            if d.get("type") == "user" and not d.get("isSidechain") and es_pregunta(c) \
                    and (d.get("cwd") or "") == ruta:
                out.append(c[:160].replace("\n", " "))
                if len(out) >= n:
                    return out
    return out


def main():
    ap = argparse.ArgumentParser(description="Claude Wrapped: resumen del año a partir de ~/.claude")
    ap.add_argument("--claude", default="~/.claude", help="carpeta de Claude Code (por defecto ~/.claude)")
    ap.add_argument("--anio", type=int, default=dt.date.today().year)
    ap.add_argument("--json", help="escribir el resultado en este archivo .json")
    ap.add_argument("--js", help="escribir datos-local.js (para abrir la página con tus datos); por defecto junto a este script")
    ap.add_argument("--resumen", action="store_true", help="mostrar el top 5 con muestras de preguntas")
    ap.add_argument("--describir", help='JSON {"carpeta": {"que": {"es": "...", "en": "...", "ru": "..."}, "disfraz": "tecnico"}} (que también puede ser un solo texto)')
    ap.add_argument("--idioma", choices=["es", "en", "ru"], help="idioma con el que se abre la página")
    ap.add_argument("--bloques", help="escribir en este archivo los bloques de trabajo del año, para agrupar por tema")
    ap.add_argument("--temas", help="archivo .json con los proyectos por tema (ver SKILL.md); sustituye al top 5 por carpetas")
    a = ap.parse_args()

    datos = analizar(a.claude, a.anio)
    if not datos:
        sys.exit(f"No encontré preguntas de {a.anio} en {a.claude}.")
    if a.bloques:
        n = escribir_bloques(a.claude, a.anio, a.bloques)
        print(f"{n} bloques de trabajo escritos en {a.bloques}")
        return
    if a.temas:
        asignadas, total = aplicar_temas(datos, a.claude, a.anio, json.loads(Path(a.temas).read_text(encoding="utf-8")))
        print(f"Temas: {asignadas} de {total} preguntas asignadas a un proyecto ({round(asignadas / total * 100)} %)")
    if a.describir:
        cambios = json.loads(a.describir)
        for p in datos["proyectos"]:
            c = cambios.get(p["nombre"]) or cambios.get(p["ruta"]) or {}
            poner_que(p, c.get("que"))
            if c.get("disfraz") in DISFRACES_VALIDOS:
                p["disfraz"] = c["disfraz"]
    if a.idioma:
        datos["idioma"] = a.idioma
        for p in datos["proyectos"]:
            if p.get("queIdiomas", {}).get(a.idioma):
                p["que"] = p["queIdiomas"][a.idioma]
    if a.json:
        Path(a.json).write_text(json.dumps(datos, ensure_ascii=False, indent=2), encoding="utf-8")
    destino = Path(a.js) if a.js else Path(__file__).resolve().parent / "datos-local.js"
    destino.write_text("window.DATOS_WRAPPED = " + json.dumps(datos, ensure_ascii=False) + ";\n", encoding="utf-8")

    t = datos["tokens"]
    print(f"Año {datos['anio']}: {datos['preguntas']} preguntas, {datos['horas']} h, {datos['dias']} días, "
          f"tokens {'≈' if t['estimado'] else ''}{t['estimadoAnio']:,} (medidos {t['medidos']:,})")
    print(f"Datos guardados en {destino}")
    if a.resumen and datos.get("sinCarpeta", 0) > 0.5 and not a.temas:
        print(f"\nAVISO: el {round(datos['sinCarpeta'] * 100)} % de las preguntas no dice en qué carpeta se hizo "
              "(Claude se abre siempre desde la carpeta de usuario). El top 5 por carpetas solo ve lo que no se ha borrado: "
              "agrupa por tema con --bloques (ver SKILL.md).")
    if a.resumen:
        print("\nProyectos (5 en el top y hasta 8 en «Y también…»; descríbelos SIN nombres propios):")
        for i, p in enumerate(datos["proyectos"], 1):
            print(f"{i}. {'tema' if p['ruta'].startswith('tema:') or a.temas else 'carpeta'} «{p['nombre']}» · {p['preguntas']} preguntas · {p['horas']} h"
                  f" · cambios git: {p['cambios']} · disfraz sugerido: {p['disfraz']}")
            for m in ([] if p["ruta"].startswith("tema:") else muestras(a.claude, p["ruta"])):
                print(f"     - {m}")


if __name__ == "__main__":
    main()
