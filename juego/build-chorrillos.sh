#!/bin/sh
# Junta galeon.html y lancha.html + css + js en dos archivos sueltos: dist/galeon.html y dist/lancha.html (CHORRILLOS.md).
# Uso: sh build-chorrillos.sh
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
inline galeon.html dist/galeon.html
inline lancha.html dist/lancha.html
echo "OK: dist/galeon.html ($(wc -c < dist/galeon.html | tr -d " ") bytes), dist/lancha.html ($(wc -c < dist/lancha.html | tr -d " ") bytes)"
