# PIXEL-UI — la UI pixelada (madera y pergamino)

Capa visual sobre toda la UI HTML del juego, con fuerte influencia de **Stardew Valley** (marcos de madera,
pergamino, tablones, diálogo con retrato enmarcado a la derecha) y **Terraria** (fila de corazones para la vida,
casillas azules translúcidas en la barra rápida). Solo CSS: no cambia ids, estructura ni lógica.

## Archivos
- `css/pixel-ui.css` — la hoja del tema. Se carga **al final** (después de `pulido-v014.css` e `idioma.css`).
  Todas sus reglas cuelgan de `html.px`.
- `css/pixel-sprites.css` — **generado**: marcos, botones, casillas, corazones, flecha, nubes y horizonte
  como SVG en variables `--px-*`. No se edita a mano.
- `tools/pixel-sprites.js` — el generador. Cada sprite es una grilla ASCII + paleta (o un marco biselado
  generado por distancia al borde). Tras cambiarlo: `node juego/tools/pixel-sprites.js`.

## Encendido / apagado
- Cada página trae `<html class="px">`. `?px=0` quita la clase (en las páginas con `ui-v014.js`) y vuelve la UI v0.14.
- Con `.px`, `ui-v014.js` arranca con el escalador de íconos (Scale2x + suavizado) **apagado**: los íconos se ven
  con píxeles duros. `ACH.ui.smooth(true)` lo vuelve a prender.

## Reglas
- 1 píxel del sprite = 1 `--u` (un píxel lógico del lienzo 480×270). Los marcos usan
  `border-image: var(--px-…) <slice> fill / calc(var(--u) * <slice>)`.
  En la cima (`.cm-*`, px lógicos de 960×540) 1 píxel del sprite = 2 px.
- Sin esquinas redondas, inclinaciones 3D, desenfoques ni degradés suaves; animaciones con `steps()`.
- Fuentes: Jersey 10 (títulos), Pixelify Sans (texto), Silkscreen (etiquetas chicas); DotGothic16 detrás para japonés.
- Paleta: `--ink` café oscuro, `--pink` rojo tomate, `--yellow` oro, `--green` hoja (se redefinen bajo `html.px`).
- Paneles: `--px-frame-dark` (madera + nogal) para menús con texto claro; `--px-frame-wood` (madera + pergamino)
  para mochila, diálogo y tarjeta de distrito, con texto `--px-text`.
- Vida: `.bar.hp` = 10 corazones (cada uno 10 %); el ancho que pone `hud.js` recorta medio corazón cuando toca.
