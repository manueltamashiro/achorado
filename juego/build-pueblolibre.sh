#!/bin/sh
# Junta pueblolibre.html y loreto.html + css + js en dos archivos sueltos: dist/pueblolibre.html y dist/loreto.html (PUEBLOLIBRE.md).
# Sirve para jugarlo con doble clic, subirlo a itch.io o publicarlo como página.
# Uso: sh build-pueblolibre.sh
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
inline pueblolibre.html dist/pueblolibre.html
inline loreto.html dist/loreto.html
echo "OK: dist/pueblolibre.html ($(wc -c < dist/pueblolibre.html | tr -d " ") bytes), dist/loreto.html ($(wc -c < dist/loreto.html | tr -d " ") bytes)"
