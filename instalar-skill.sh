#!/bin/sh
# Instala Claude Wrapped como skill de Claude Code (Mac / Linux). Solo copia archivos de esta carpeta.
# Después, en Claude Code: «hazme mi Claude Wrapped».
set -e
cd "$(dirname "$0")"
DEST="$HOME/.claude/skills/claude-wrapped"
mkdir -p "$DEST"
cp SKILL.md analizar.py index.html app.js analisis.js laminas.js mascota.js i18n.js zip.js "$DEST/"
echo "Instalado en $DEST"
echo "Abre Claude Code y escribe: hazme mi Claude Wrapped"
