#!/bin/sh
# Junta concierto.html + css + js en un solo archivo: dist/concierto.html (el Gran Concierto, HISTORIA.md).
# Uso: sh build-concierto.sh
set -e
cd "$(dirname "$0")"
mkdir -p dist
inline() {   # inline <entrada.html> <salida.html>
awk '
  /<link rel="stylesheet" href="css\/[^"]*">/ {
    match($0, /href="[^"]*"/); f = substr($0, RSTART + 6, RLENGTH - 7)
    print "<style>"; while ((getline line < f) > 0) print line; close(f); print "</style>"; next
  }
  /<script src="js\/[^"]*"><\/script>/ {
    match($0, /src="[^"]*"/); f = substr($0, RSTART + 5, RLENGTH - 6)
    print "<script>/* " f " */"; while ((getline line < f) > 0) print line; close(f); print "</script>"; next
  }
  { print }
' "$1" > "$2"
}
inline concierto.html dist/concierto.html
echo "OK: dist/concierto.html ($(wc -c < dist/concierto.html | tr -d " ") bytes)"
