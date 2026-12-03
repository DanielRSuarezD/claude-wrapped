# Claude Wrapped

Tu año con **Claude Code** en 10 imágenes de 1080×1920, listas para historias y reels de Instagram:
tokens, horas en pantalla, preguntas, mes más productivo, top 5 de proyectos, «Y también…», agente y skill favoritos
y lo que «deberías cobrar». Con el muñequito de Claude y sus agentes disfrazados.

🇬🇧 *Your year with Claude Code as 10 Instagram-ready stories.* · 🇷🇺 *Твой год с Claude Code в 10 сторис для Instagram.*

**Privado:** todo ocurre en tu computador. La página lee tu carpeta `.claude` dentro del navegador y no
envía nada a ningún sitio; los nombres de tus proyectos no salen en las imágenes salvo que tú lo marques.

## Opción 1: la página (sin instalar nada)

1. Abre **https://danielrsuarezd.github.io/claude-wrapped**
2. Pulsa «Elegir carpeta .claude».
   - Mac: en la ventana pulsa <kbd>⌘</kbd><kbd>⇧</kbd><kbd>.</kbd> para ver las carpetas ocultas; está en tu carpeta de usuario.
   - Windows: `C:\Users\TU_USUARIO\.claude`
3. Ajusta tu nombre, región y descripciones; quita o añade proyectos a mano, y descarga el ZIP (o «Compartir» → AirDrop al iPhone).

## Opción 2: que Claude te lo prepare (skill)

Claude describe tus proyectos con palabras genéricas y abre la página con todo listo (≈20–40 mil tokens). Si siempre abres Claude en la misma carpeta, agrupa tu año por temas leyendo tus bloques de trabajo (≈30–60 mil tokens más).

```sh
git clone https://github.com/danielrsuarezd/claude-wrapped
cd claude-wrapped && ./instalar-skill.sh
```

En Windows copia la carpeta a `%USERPROFILE%\.claude\skills\claude-wrapped`.
Luego en Claude Code: **«hazme mi Claude Wrapped»**.

## Cómo se calcula

| Dato | De dónde sale |
|---|---|
| Preguntas, días, meses, hora punta | `~/.claude/history.jsonl` (todo el año) |
| Horas en pantalla | tiempo entre preguntas; más de 30 min sin preguntar = pausa |
| Tokens | conversaciones guardadas, sin contar dos veces la misma respuesta. Claude Code borra el detalle a los 30 días: lo anterior se **estima** por número de preguntas (sale con «≈») |
| Top 5 y «Y también…» | carpetas donde más trabajaste (preguntas + horas), o temas que agrupa Claude con el skill; el skill añade los commits de git |
| Agente / skill favorita | herramientas `Agent` y `Skill` de las conversaciones guardadas |
| «Sueldo» | horas × tarifa freelance senior de referencia (EE. UU. $85/h, Europa $60, LATAM $35, Rusia/CEI $30). Es broma… o no |

**Consejo:** para que el Wrapped del año que viene tenga tokens reales de todo el año, añade
`"cleanupPeriodDays": 365` a `~/.claude/settings.json`.

## Archivos

`index.html` + `app.js` (página) · `analisis.js` (análisis en el navegador) · `analizar.py` (el mismo análisis en Python, para el skill)
· `laminas.js` (las 10 imágenes) · `mascota.js` (muñequito y disfraces) · `i18n.js` (ES/EN/RU) · `zip.js` · `SKILL.md`

Proyecto de fans, sin relación oficial con Anthropic. Licencia MIT.
