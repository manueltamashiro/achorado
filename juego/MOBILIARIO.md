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

## Los puestos (`js/engine/puestos3d.js`, se suma a la tabla `F`)
Más de 30 familias: piletas, toritos de Pucará, el arco de la Calle de las Pizzas, puestos de comida y de mercado, carretillas (emoliente, anticuchos, choclo,
papa con huevo), alambique, fogón, bote de Olaya, red, jaula, cruz, juego y paradero de Lince, gimnasio, mesa de torneo; en el galeón, sus props propios.
- `ACH.mobiliario3d.rotulo(b, texto, ancho, alto, lugar(u, v), grosor, color)`: letras pintadas a brocha (A–Z, 5, /).
- **Puestos de los vendedores**: el caballete del pintor (tres cuadros: el dibujo se vuelve pinceladas), la manta de Don Pocho y la bodeguita de Meche, con ella
  detrás de la reja. En `vendedores.js` van con `spr3d: { k: familia, s: sprite }`; sirve para cualquier dibujable suelto.
- «¿Hay 3D ahora?» se pregunta con `ACH.iso3d.rich()`, no con `on()`: `on()` es falso en primera persona.

## Los jefes (`js/engine/jefes3d.js`, `ACH.jefes3d`)
Tabla `T` por clave de la marca `m3d`: piezas propias por hueso (`cadera`, `pecho`, `cabeza`, `manoR`, `manoL`, `veh`) en medidas del cuerpo. Todos los jefes, el Jaranón
con su micro, la orquesta zombie de la Gambetta sobre su tarima y la picaronera de Miraflores con su carretilla.

## Los lugares (`js/engine/lugares3d.js`, se suma a la tabla `F`)
Lo propio de cada barrio, que antes salía del dibujo inflado. Cada familia lee los colores de su sprite.
- **Costa Verde:** faro, monumento del beso (una pareja vestida que se abraza), cabeza de cóndor, intihuatana, cupido, chimenea de vidrio, tótem, pérgola, casetas de parapente, máquinas de gimnasio, bar, gradas, pecera, arco y reja de fulbito.
- **San Isidro:** carrito de golf, obras, valet, tee, helicóptero, caseta, pato, sofá, recepción, tanque, prensa de aceite.
- **Barranco:** la ermita, los restaurantes de la playa, la fuente, el carrito de anticuchos.
- **Parques y Pueblo Libre:** tobogán, sube y baja, altar, confesionario, paradero, barrera, coche de bebé, camilla.

`ACH.mobiliario3d.taller` presta sus herramientas (`paño`, `losa`, `sillares`, `letrero`). Siguen como láminas los carteles y murales, que de verdad son planos.
El baúl con candado (`baules.js`) es una malla propia en `mobiliario3d.js` (`propio('baul' | 'baul_abierto')`).

## Los enseres (`js/engine/enseres3d.js`, se suma a la tabla `F`)
Lo que quedaba inflado: bidones, llantas, refrigeradoras, televisores, colchones, sillas y mesas rotas, postes de eucalipto, el reservorio y la
torre de antenas del Cerro; las máquinas, vitrinas, pantallas, neones y el escenario de Lince; el equipaje de la Gambetta; el tobogán, el
parapente caído y la manga de viento. En `lugares3d.js`: las casitas de la Bajada de Barranco, con tejas una por una. La buganvilia se rehízo
(`buga` en `mobiliario3d.js`): hojas y flores puestas sobre la mata, en racimos. Los ficus, molles, olivos y jacarandás pasan por
`paisaje3d.js` como los demás árboles.
- `arte(...)` lleva un recorte del dibujo a una superficie con luz propia (pantallas, letreros). `mancha(...)` pega óxido de borde irregular.
- **Prueba:** `node juego/tools/modelos-check.js` (o `1/3` … `3/3`) arma todos los muebles de todos los distritos y los interiores; `--lista` dice
  cuáles siguen siendo un dibujo inflado. Hoy solo salen vehículos, que arma `vehiculos3d.js`, y dos piezas sueltas (`jm_banderola`, `pl_caballo`).
