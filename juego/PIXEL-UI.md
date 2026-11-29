# PIXEL-UI — la UI pixelada chicha

Capa visual sobre toda la UI HTML del juego. La **estructura** viene de los juegos de píxeles de granja y aventura
(corazones y casillas azules a lo Terraria, diálogo con retrato enmarcado a la derecha a lo Stardew Valley) y el
**color** viene de los afiches chicha peruanos: neón fosforescente sobre negro, letras en degradé por franjas,
filetes dobles y una franja de **tejido andino (aguayo)** arriba de cada panel. Solo CSS: no cambia ids, estructura ni lógica.

## Archivos
- `css/pixel-ui.css` — la hoja del tema. Se carga **al final** (después de `pulido-v014.css` e `idioma.css`).
  Todas sus reglas cuelgan de `html.px`.
- `css/pixel-sprites.css` — **generado**: marcos, botones, casillas, corazones, tejido, flecha, nubes y horizonte
  como SVG en variables `--px-*`. No se edita a mano.
- `tools/pixel-sprites.js` — el generador. Cada sprite es una grilla ASCII + paleta, o un marco biselado generado
  por distancia al borde. Tras cambiarlo: `node juego/tools/pixel-sprites.js`.

## Encendido / apagado
- Cada página trae `<html class="px">`. `?px=0` quita la clase (en las páginas con `ui-v014.js`) y vuelve la UI v0.14.
- Con `.px`, `ui-v014.js` arranca con el escalador de íconos **apagado**: los íconos se ven con píxeles duros.

## Colores por sección
Paleta chicha (`--c-<color>` y su luz `--ch-<color>`): pink, magenta, purple, blue, cyan, green, lime, yellow, orange, red
(+ off, gris, para lo apagado). Por cada color el generador saca cuatro sprites:
`frame-<c>` (panel), `btn-<c>` (botón lleno), `btnl-<c>` (botón de línea), `hud-<c>` (marquito de aviso).

Un **tema** es un juego de variables: `--k` (neón), `--kh` (luz), `--k2` (contraste), `--kf` (marco), `--kb` (botón lleno),
`--kl` (botón de línea). Los paneles lo heredan a sus botones. Cada sección tiene SU color, igual en el botón que lleva
a ella y en su pantalla:

| Sección | Color |
|---|---|
| Pausa (menú), SEGUIR, tarjeta del mapa | rosado |
| Mochila | verde |
| Recetario (pestaña `.rec`), tienda | naranja |
| Mi cuarto | celeste |
| Mapa, controles, teclas | azul |
| Diario | magenta |
| Árbol de melodías, victoria | amarillo |
| Probar nivel | lima |
| Opciones (cada opción con un color distinto) | morado |
| Salir, cerrar tienda | rojo |

## Reglas
- Botón sin foco = de línea (negro, filete y letra del color); con foco = lleno del color, letra negra y flechita.
- Títulos: degradé por franjas `--kh → --k → --k2` recortado a la letra (`background-clip: text`), contorno negro con
  `filter: drop-shadow` (las sombras de texto taparían la cara).
- 1 píxel del sprite = 1 `--u` (un píxel lógico del lienzo 480×270). En la cima (`.cm-*`, px lógicos de 960×540) = 2 px.
- Sin esquinas redondas, inclinaciones 3D, desenfoques ni degradés suaves; animaciones con `steps()`.
- Paneles con `overflow: auto` (pausa) llevan el tejido por dentro del borde, no encima.
- Fuentes: Jersey 10 (títulos), Pixelify Sans (texto), Silkscreen (etiquetas chicas); DotGothic16 detrás para japonés.
- Vida: `.bar.hp` = 10 corazones (cada uno 10 %); el ancho que pone `hud.js` recorta medio corazón cuando toca.
