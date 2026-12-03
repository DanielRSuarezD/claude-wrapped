---
name: claude-wrapped
description: Crea el «Claude Wrapped» del usuario, su resumen del año con Claude Code en 10 imágenes 1080×1920 para historias o reels de Instagram (tokens, horas, preguntas, meses, top 5 de proyectos, agente o skill favorita, «sueldo» en broma). Úsalo cuando pida su Wrapped, su recap, su resumen del año con Claude, o en inglés «my Claude Wrapped / year in review», o en ruso «мой Claude Wrapped / итоги года с Claude».
---

# Claude Wrapped

Todo es local: `analizar.py` solo lee `~/.claude` (y `git` en solo lectura) y la página dibuja las imágenes en el navegador. No se sube nada a ningún sitio.

## Pasos

1. **Analiza** (gasta muy pocos tokens: no leas tú los `.jsonl`, que pueden pesar cientos de MB). Usa la carpeta de este skill como `<dir>`:

   ```
   python3 "<dir>/analizar.py" --resumen
   ```

   En Windows puede ser `python` o `py` en lugar de `python3`. Si el usuario pide otro año, añade `--anio AAAA`.

   Si el resumen trae un **AVISO** (la mayoría de preguntas no dice en qué carpeta se hizo, porque Claude se abre siempre desde la carpeta de usuario), agrupa por **temas** antes de seguir; si no, salta al paso 2.

   **Agrupar por temas** (≈30–60 mil tokens más):
   - `python3 "<dir>/analizar.py" --bloques "<tmp>/bloques.txt"` escribe los bloques de trabajo del año (preguntas seguidas sin pausa de 30 min) con unas muestras de cada uno y las carpetas con git. Léelo por partes si es largo.
   - Decide los proyectos o momentos del año (8 a 14: lo grande y también lo pequeño que importó, como arreglar algo de casa o planear un viaje) y asigna cada bloque a uno; los bloques sueltos se pueden dejar sin asignar. Escribe `<tmp>/temas.json`:

     ```json
     {"proyectos": {"p1": {"nombre": "Nombre real", "que": {"es": "Descripción genérica", "en": "Generic description", "ru": "Общее описание"}, "disfraz": "operaciones", "carpeta": "/ruta/con/git (opcional)"}},
      "bloques": {"p1": "3-10,19-21,29"}}
     ```
   - `python3 "<dir>/analizar.py" --temas "<tmp>/temas.json" --resumen` y revisa el reparto; luego borra `bloques.txt`. En el paso 2 usa también `--temas` con el mismo archivo.

2. **Describe el top 5** con lo que imprimió `--resumen` (nombre de carpeta, cifras y algunas preguntas de muestra):
   - Una descripción corta por proyecto (máx. ~35 caracteres; los 5 primeros salen en el top y hasta 8 más en «Y también…»), **en los tres idiomas** (`es`, `en`, `ru`: la página cambia de idioma y cada lámina usa la suya), que diga **qué es** sin datos que identifiquen nada: **sin nombres propios** de proyectos, empresas, clientes, personas, marcas internas ni lugares concretos. Ejemplo: «IA 100 % local en el PC» o «Sistema de operaciones de una empresa», nunca el nombre de la carpeta ni del sistema.
   - Corrige el disfraz si el sugerido no encaja. Valores: `general, explorador, planificador, finanzas, operaciones, tecnico, campo, disenador, detective, seguridad, negocios` (`tecnico` = hardware/PC/servidores, `campo` = juegos o campo).
   - Escribe la versión final (las claves son los nombres de carpeta que salieron en el resumen) y el idioma del usuario (`es`, `en` o `ru`; la página se abre en ese):

   ```
   python3 "<dir>/analizar.py" --idioma es --describir '{"carpeta-1": {"que": {"es": "IA local en el PC", "en": "Local AI on the PC", "ru": "Локальный ИИ на ПК"}, "disfraz": "tecnico"}, "carpeta-2": {"que": {"es": "...", "en": "...", "ru": "..."}}}'
   ```

   (Si agrupaste por temas, las descripciones ya van en `temas.json`: basta con `python3 "<dir>/analizar.py" --idioma es --temas "<tmp>/temas.json"`.)

   Eso deja `datos-local.js` junto a la página.

3. **Abre la página** `"<dir>/index.html"` en el navegador (Mac: `open "<dir>/index.html"`; Windows: `start "" "<dir>\index.html"`; Linux: `xdg-open`). Se abre sola con los datos.

4. **Cuéntale al usuario**, en pocas líneas:
   - Las cifras principales: preguntas, horas, tokens (si son estimados, dilo y explica que Claude Code borra el detalle a los 30 días salvo que se suba `cleanupPeriodDays` en `~/.claude/settings.json`).
   - Que por seguridad **los nombres de los proyectos no salen** en las imágenes, solo las descripciones; hay una casilla para mostrarlos si quiere.
   - Que en la página puede poner su nombre, elegir su región para el «sueldo», cambiar descripciones y descargar las imágenes en ZIP, quitar o añadir proyectos a mano o compartirlas (en Mac, AirDrop al iPhone para subirlas a Instagram).

No muestres en el chat las preguntas de muestra ni rutas completas si no hace falta, y no cambies ningún archivo fuera de la carpeta del skill.
