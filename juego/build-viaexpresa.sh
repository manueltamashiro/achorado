#!/bin/sh
# Junta viaexpresa.html + css + js en un solo archivo: dist/viaexpresa.html (VIAEXPRESA.md).
# Uso: sh build-viaexpresa.sh
set -e
cd "$(dirname "$0")"
mkdir -p dist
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
' viaexpresa.html > dist/viaexpresa.html
echo "OK: dist/viaexpresa.html ($(wc -c < dist/viaexpresa.html | tr -d " ") bytes)"
