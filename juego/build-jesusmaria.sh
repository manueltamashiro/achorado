#!/bin/sh
# Junta jesusmaria.html y sanfelipe.html + css + js en dos archivos sueltos: dist/jesusmaria.html y dist/sanfelipe.html (JESUSMARIA.md).
# Sirve para jugarlo con doble clic, subirlo a itch.io o publicarlo como página.
# Uso: sh build-jesusmaria.sh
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
inline jesusmaria.html dist/jesusmaria.html
inline sanfelipe.html dist/sanfelipe.html
echo "OK: dist/jesusmaria.html ($(wc -c < dist/jesusmaria.html | tr -d " ") bytes), dist/sanfelipe.html ($(wc -c < dist/sanfelipe.html | tr -d " ") bytes)"
