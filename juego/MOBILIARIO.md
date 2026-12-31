# MOBILIARIO.md — faroles, postes, bustos y bancas modelados

`js/engine/mobiliario3d.js` → `ACH.mobiliario3d`. Vale para todas las vistas 3D (primera persona, 3D y 2D realista).

## Por qué
Las vistas 3D «inflaban» el sprite de cada prop: de cerca, un farol era un globo derretido, la pérgola de Miraflores una almohada y la pelota
de fútbol una esfera de 75 cm con la cara manchada. Eran unos 2 000 faroles, 300 arbolitos y 600 señales en el juego. Con el dibujo clásico
(`ACH.iso3d.P.real` = 0) se sigue inflando el sprite: el píxel es parte de ese estilo.

## Cómo
- **Familias** (tabla `F`): expresión del nombre del prop → función que arma las piezas: torno (`lathe`), cajas con los cantos matados (`box`),
  tubos (`tube`), elipsoides, hojas (`blade`). Las medidas y los colores se leen del sprite (`read`), así que cada distrito conserva los suyos.
- Faroles (globo, doble, de calle, de Barranco, de la Costa Verde, chino), postes de concreto con crucetas, aisladores y transformador,
  semáforo, pérgola curva (`colAt`), bustos y estatuas (esculpidos con `ACH.gente3d.sculpt`), bancas, tachos, bolsas, macetas, setos,
  buganvilias, jardineras con flores, vasijas, barricas, jabas, mesas, sillas, sombrillas, pupitres, columpios, antenas.
- **Letreros, señales, rejas, banderas** (`plate` en `modelos3d.js`): plancha recortada por el sombreador y poste redondo, no una almohada.
- **Pelotas**: `ball3d: { leather, z, roll, dir }` en el dibujable → esfera con pentágonos.
- `jm_arbolito` y las palmeras sin marca `tree` pasan por `paisaje3d.js` (árboles de verdad).

## Materiales nuevos (`agreste.js`, `fsModel`; alfa del color = −material/10)
13 metal pintado con óxido y chorreo · 14 concreto y piedra (poros, grietas, musgo) · 15 madera · 16 corteza · 17 tronco de palmera.

## Las personas (mismo cambio, `gente3d.js` + `agreste.js`)
- **Telas** por píxel: jersey, mezclilla, floreada, camisa con botones, buzo con cierre, a cuadros, tejido, paño. El número viaja en la sangre
  (`u = sangre + 2 × tela`), arrugas finas incluidas.
- **Pelo**: cada cinta se parte en hebras (`u` 8…10 = de un borde al otro); el brillo ya no enciende la cinta entera.
- **Sangre**: primero la mancha aguada en la tela, luego el coágulo. Las heridas acumuladas (`u_wnd`) también salen en la gente esculpida.
- **Error corregido**: al prestar datos a un vértice tapado, `net()` lo daba por visible y la piel se derramaba bajo la ropa con el hueso de
  otro: láminas de piel colgando del cuello al encorvarse, en cualquier zombie con la ropa rota. Lo visible ahora se decide antes (`VIS`).

## Agregar uno
Una línea en `F`: `[/^miProp$/, function (S, b, r, k, s) { … }]`. `S.H`, `S.W`, `S.x0`, `S.x1` = medidas; `S.col(x0, x1, y0, y1, defecto)` = color
más común de ese recorte (fracciones del dibujo). +y mira a la cámara 2D. Debe salir en pocos ms y menos de ~7 000 triángulos.

## Cuerpos rectos (`extrude` en `modelos3d.js`)
Cajeros, quioscos, vitrinas, refrigeradoras, estantes, máquinas de juego (tabla `BOXY`): el contorno del sprite, fila por fila, es el perfil de un cuerpo
recto; el dibujo va en la cara, los costados llevan el color del borde de su fila y los techos cierran cada escalón.
