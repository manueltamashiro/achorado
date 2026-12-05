#!/bin/sh
# Junta lince.html + css + js en un archivo suelto: dist/lince.html (LINCE.md).
# Uso: sh build-lince.sh
set -e
cd "$(dirname "$0")"
mkdir -p dist
if [ ! -f lince.html ]; then echo "SKIP: lince.html todavía no existe (LINCE.md, en obra)"; exit 0; fi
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
inline lince.html dist/lince.html
echo "OK: dist/lince.html ($(wc -c < dist/lince.html | tr -d " ") bytes)"
