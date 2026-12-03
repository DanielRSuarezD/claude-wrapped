---
name: claude-wrapped
description: Crea el «Claude Wrapped» del usuario, su resumen del año con Claude Code en 9 imágenes 1080×1920 para historias o reels de Instagram (tokens, horas, preguntas, meses, top 5 de proyectos, agente o skill favorita, «sueldo» en broma). Úsalo cuando pida su Wrapped, su recap, su resumen del año con Claude, o en inglés «my Claude Wrapped / year in review», o en ruso «мой Claude Wrapped / итоги года с Claude».
---

# Claude Wrapped

Todo es local: `analizar.py` solo lee `~/.claude` (y `git` en solo lectura) y la página dibuja las imágenes en el navegador. No se sube nada a ningún sitio.

## Pasos

1. **Analiza** (gasta muy pocos tokens: no leas tú los `.jsonl`, que pueden pesar cientos de MB). Usa la carpeta de este skill como `<dir>`:

   ```
   python3 "<dir>/analizar.py" --resumen
   ```

   En Windows puede ser `python` o `py` en lugar de `python3`. Si el usuario pide otro año, añade `--anio AAAA`.

2. **Describe el top 5** con lo que imprimió `--resumen` (nombre de carpeta, cifras y algunas preguntas de muestra):
   - Una descripción corta por proyecto (máx. ~35 caracteres), en el idioma del usuario, que diga **qué es** sin datos que identifiquen nada: **sin nombres propios** de proyectos, empresas, clientes, personas, marcas internas ni lugares concretos. Ejemplo: «IA 100 % local en el PC» o «Sistema de operaciones de una empresa», nunca el nombre de la carpeta ni del sistema.
   - Corrige el disfraz si el sugerido no encaja. Valores: `general, explorador, planificador, finanzas, operaciones, tecnico, campo, disenador, detective, seguridad, negocios` (`tecnico` = hardware/PC/servidores, `campo` = juegos o campo).
   - Escribe la versión final (las claves son los nombres de carpeta que salieron en el resumen) y el idioma (`es`, `en` o `ru`):

   ```
   python3 "<dir>/analizar.py" --idioma es --describir '{"carpeta-1": {"que": "Descripción genérica", "disfraz": "tecnico"}, "carpeta-2": {"que": "..."}}'
   ```

   Eso deja `datos-local.js` junto a la página.

3. **Abre la página** `"<dir>/index.html"` en el navegador (Mac: `open "<dir>/index.html"`; Windows: `start "" "<dir>\index.html"`; Linux: `xdg-open`). Se abre sola con los datos.

4. **Cuéntale al usuario**, en pocas líneas:
   - Las cifras principales: preguntas, horas, tokens (si son estimados, dilo y explica que Claude Code borra el detalle a los 30 días salvo que se suba `cleanupPeriodDays` en `~/.claude/settings.json`).
   - Que por seguridad **los nombres de los proyectos no salen** en las imágenes, solo las descripciones; hay una casilla para mostrarlos si quiere.
   - Que en la página puede poner su nombre, elegir su región para el «sueldo», cambiar descripciones y descargar las 9 imágenes en ZIP o compartirlas (en Mac, AirDrop al iPhone para subirlas a Instagram).

No muestres en el chat las preguntas de muestra ni rutas completas si no hace falta, y no cambies ningún archivo fuera de la carpeta del skill.
