# ACHORADO v0.18 — Vista 3D isométrica (EXPERIMENTO, todos los niveles de calles)

> **Todos los niveles (pedido 2026-12-03: «implementa la vista isométrica en todos los otros niveles y también la primera persona»).**
> La 3D empezó solo en la Gambetta; ahora funciona en todo nivel con mundo de calles: la Gambetta y el Cerro (`index.html`), Miraflores,
> la Costa Verde, Barranco, Jesús María, San Felipe, Pueblo Libre y Loreto. Todos comparten la forma de `ACH.world` (`LOTS`, `grid`,
> `isSolidTile`), así que la escena se arma igual. No la tienen la Vía Expresa (otro motor: la persecución) ni la cima (cine).
> Lo que cambió para eso está en «Todos los niveles», al final.

Pedido del usuario (2026-12-02): probar, **solo en el primer nivel**, pasar de la vista 2D a una vista **3D isométrica**
«como Diablo / Diablo 3», donde se vea más del entorno en 3D. Es un experimento: la vista 2D sigue siendo la de siempre y
la 3D se prende a mano.

## Cómo se prende
- **Pausa ▸ OPCIONES ▸ VISTA: 2D → 3D (EXPERIMENTO) → PRIMERA PERSONA** (`pausa.js`, índice 9, después de IDIOMA; la primera persona es
  `primera.js`, PRIMERA-PERSONA.md, y no va junto con la 3D: prender una apaga la otra). Donde no hay mundo de calles dice
  `2D (NO DISPONIBLE AQUÍ)` y no cambia.
- **En el título** (`index.html`): fila **VISTA: 2D / 3D / PRIMERA PERSONA** del menú (`partida.js`, entre PERSONAJE e IDIOMA): ENTER, clic o
  ←/→ la cambian; J y F4 también, y la fila se pone al día. Es lo mismo que la fila de la pausa (lo guardado vale para todas las páginas).
- **F4** en cualquier momento (en la Gambetta) prende/apaga, con un aviso.
- `?iso=1` / `?iso=0` en la URL lo fuerza sin guardarlo (QA). Se guarda en `localStorage['ach.iso3d']` (`'1' | '0'`).
- Por defecto: **apagada**. Sin WebGL (o con el contexto perdido) queda siempre en 2D, sin romper nada.
- Sigue prendida al pasar al Cerro o a otra página (lo guardado es uno solo para todas); la escena se rearma con el mundo nuevo.

## Controles en 3D
- **WASD / flechas / joystick siguen a la pantalla** (W = hacia arriba de la pantalla), no al mapa: `ACH.input.axis()` se gira
  con la cámara. La lógica sigue recibiendo un vector de mundo.
- **8 direcciones (v2, pedido 2026-12-03): Alexander mira, golpea, embiste y lanza en diagonal.** `entities.js` guarda la mirada
  libre `p.faceAng` (ángulo de mundo del último movimiento, o del clic) y `ACH.ent.facingAng(p)` la usa **solo con la 3D prendida**
  para el arco del guitarrazo (y su puntería suave), el paso al frente, `armas.aimVec` y la cámara que se adelanta. En 2D todo
  sigue a los 4 lados de `p.dir`. La mirada se asienta (`FACE_SETTLE` = 0,07 s): al soltar W+D una tecla sube un cuadro antes
  que la otra y sin esto quedaría de lado. En 3D, `p.dir` sale de esa mirada.
- El sprite sigue siendo de 4 lados: se elige por la dirección **en pantalla** (las diagonales usan el de costado, con histéresis)
  y la tarjeta gira hacia la diagonal (`P.turnK`).
- **El guitarrazo deja una estela 3D según hacia dónde mira en pantalla**: de costado, tajo **horizontal** (barre por arriba de
  atrás hacia adelante); de frente o de espaldas, tajo **vertical** (de arriba abajo, por un lado); en diagonal, tajo diagonal.
  Golpes seguidos van y vuelven. Es una medialuna aditiva de frente a la cámara a la altura del pecho; reemplaza a la estela plana
  de `fx.js` solo en 3D (envuelve `ACH.fx.swing`; la escoba conserva su giro de polvo).
- **El clic apunta al suelo bajo el cursor** (rayo de la cámara contra z = 0): `mouse.wx/wy` son ese punto.
- **`,` y `.`** (mantener) giran la cámara (±60°). **`-` y `=`** alejan/acercan.

## Qué es y qué no es (solo presentación)
`js/engine/iso3d.js` hace lo mismo que `postfx.js`: **no toca lógica, colisiones ni la cámara 2D (`G.cam`)**. Con la 3D prendida,
`ACH.render.render` no pinta `#world`; en su lugar se dibuja el mismo mundo con WebGL 1 (sin librerías) en `<canvas id="world3d">`,
encima de `#world` (que se esconde con `visibility:hidden` y sigue midiendo el rectángulo para el mouse y el DOM).

| Capa | De dónde sale |
|---|---|
| Suelo | el suelo horneado de `render.js` (`layers().ground`) como textura de un plano, + la capa alta (toldos, letreros bandera) recortada a los lotes de la manzana norte |
| Edificios | una caja por lote de `ACH.world.LOTS`. **Norte**: alto = `faceEff` filas × 16 × `P.hs`; techo = la parte de arriba del lote horneado, fachada sur = sus últimas `faceEff` filas paradas como pared. **Sur**: alto según `floors` (1→3, 2→5, 3→7 filas), techo = el lote entero. El cerro (K1) es una caja baja; la escalera (ESC) queda plana y caminable. Costados y fondos: pared procedural del color de la fachada (ventanas por piso, parapeto, zócalo); el costado pegado a un vecino empieza a la altura del vecino |
| Relleno | edificios procedurales detrás del borde norte y a los costados (la ciudad sigue); debajo, un plano de asfalto oscuro que se pierde en la niebla |
| Props | tarjetas con su sprite (`curSpr`), paradas a lo largo de la calle (`P.propAlign` = 0,35 entre la calle y la pantalla) |
| Personajes y objetos sueltos | tarjetas de frente a la cámara. Cada cuadro se dibujan con el **mismo código de `render.js`** en un atlas de 1024² (ranuras de 128², pies en 64,104) que se sube como textura |
| Capa del suelo | cadáveres, botín, vidrios, fuego, charcos (`render.iso.ground`): un lienzo de mundo (768×704 alrededor de la cámara) pegado al suelo |
| Capa de efectos | golpes, chispas, puntería, humo, objetos en el aire (`render.iso.top`): igual, pero encima de todo |
| Pantalla | ganchos `drawHooks.screen` (barra del jefe, avisos) en `<canvas id="world3dui">` lógico, con la cámara 2D equivalente que pone a Alexander donde se ve |

Volumen (v2, pedido 2026-12-03: «más profundidad a los personajes, los edificios y los componentes»):

| Qué | Cómo |
|---|---|
| Personajes (y props en tarjeta) | **relieve**: el shader saca una normal del borde del sprite (gradiente de alfa) y la ilumina con el sol del 2D (noroeste) de día y con los postes cercanos de noche (`P.vol`); **grosor**: 2 capas oscuras detrás, corridas hacia el fondo (`P.thick`); **sombra de silueta** tendida al sureste (como las horneadas del 2D) y, de noche, lejos del poste que más alumbra; el stencil evita sombras dobles |
| Vehículos y puestos | **sólidos** (v3, abajo). Se desvanecen si tapan a Alexander |
| Edificios | **parapeto con cornisa** (sobresale 1,5 px y sube 4,5 px: la azotea queda hundida) y **azoteas limeñas**: tanque (negro, azul o crema) en su base, fierros de construcción en las esquinas, cuartito con puerta. También en el relleno |
| Paredes | **AO**: el pie de cada pared más oscuro (`P.wallAO`) |
| Props con ruedas | lo que el sprite tiene hasta 7 px bajo los pies ya no se entierra (las sombras horneadas largas, sí) |

Vehículos, carretillas y personajes (v3, pedido 2026-12-03: «los vehículos se ven hundidos en el piso; que se vean como vehículos,
igual las carretillas; los personajes, más 3D»). El v2 paraba el sprite entero como pared: como los sprites de la calle están
dibujados en 3/4, el techo pintado quedaba de costado, el bloque salía el doble de alto y las ruedas eran pintura plana al pie.

| Qué | Cómo |
|---|---|
| Techo acostado | Por columna: primer píxel opaco + `T` filas = el **techo** de esa columna, acostado del fondo al frente con su arte (equipaje de la combi, rejillas de la custer, tolva). Lo de abajo es el costado, parado (filas × `vk`, por defecto `P.solidK` = 1,2). Capó bajo, cabina alta y maletera salen solos |
| Rampas | Dos columnas vecinas que difieren poco (≤ 2,5 filas) se juntan en rampa: parabrisas inclinados, frente de la custer, sombrilla en cúpula. Los escalones grandes siguen siendo paredes |
| Ruedas | Cilindros de 10 lados donde el sprite tiene ruedas pintadas (corridas opacas en la fila de abajo, no más anchas que una rueda; o `wx`, columnas a mano, espejadas en los `…W`), de los dos lados, apoyados en el suelo; tapa = el arte de la rueda (llanta, aro), banda de caucho. La combi de punta (`combiN`) las lleva a los costados (`axles`); la volcada del inicio, al cielo (`up`) |
| Sombra horneada | Para la geometría solo cuenta lo opaco de verdad (alfa ≥ 250): el núcleo de la sombra horneada del sprite (alfa 128–249, en las últimas filas) se borra de su textura. Si no, el «suelo» quedaba 1–2 filas bajo las llantas y una franja oscura se paraba al pie del vehículo. `cutB` quita además una franja de suelo pintada opaca (el tico) |
| Huella | Un poco más honda que la de colisión (`pad` adelante/atrás, o `D` total; nunca más de ~5 px de más): un auto de 62 × 17 era una lámina |
| Franjas | Una carretilla se arma por franjas de filas, cada una con su fondo y su lugar (`bands: [fila0, fila1, fondo, T, 'c'/'b'/'f', col0, col1]`): emoliente = sombrilla / botellas / carro; tarima = postes con foquitos atrás + piso; paradero = techo + panel del fondo; tracto = cabina ancha + chasis angosto |
| Sombras | Sombra del sol de cada tramo (barrido hacia el sureste, stencil: sin dobles) + **sombra de contacto** bajo cada sólido (`P.solidAO`). El suelo de la 3D no lleva las sombras horneadas del 2D de los sólidos: el sprite 3/4 sube al norte y su sombra caía al lado del vehículo, como un hoyo. `render.js` arma ese suelo aparte (`layers().iso`) solo con la 3D pedida al hornear; si se prende después (F4), se rehornea una vez |
| Personajes | **Cuerpo**: la normal sale además de la distancia de cada texel a los bordes izquierdo/derecho (hasta 6) y de arriba (hasta 4) de la silueta: se sombrea como un cilindro (lado del sol claro, el otro oscuro, cabeza y hombros redondeados), con **oclusión en los pies** y un **filo de luz** del lado del sol (`P.body` = [cilindro, pies, filo]; `[0,0,0]` = como v2). Las tarjetas de personaje van con `a_lit = −2` |

La ficha de cada prop está en `VEH` (`iso3d.js`); las claves `…W` usan la de `…E` o la base. Sin ficha, un prop bajo y ancho se extruye
como en v2 (`T` = 0, techo del color de arriba).

Detalles que importan:
- **Profundidad de los pies.** Toda tarjeta usa la profundidad de su punto de apoyo (el vértice la reemplaza en el shader), así que
  ordena igual que el orden por y del 2D y nunca se mete en una pared que tiene detrás. Corte de alfa 0,5 (pixel art).
- **Lo que tapa a Alexander se desvanece** (a `P.fadeTo` = 0,32): cajas del lado de la cámara cuyo rectángulo en pantalla cubre a
  Alexander, y props altos (postes, árboles) delante de él. Bajo cada lote hay un piso oscuro: al desvanecer no se repite el arte.
- **Textos derechos.** Lo que cae en las capas planas corre en diagonal con la cámara girada. Ahí cada texto, rectángulo e imagen
  chica gira con la cámara y se estira lo que el suelo se acorta, **alrededor de su propio centro** (queda en su sitio, de frente):
  los avisos «E agarrar…», globos y números se leen derechos. Los trazos (puntería, arcos) no se tocan.
- **Sprites de 4 direcciones**: con giros de más de 45° la dirección del sprite se rota de a 90° para que siga a la pantalla.
- **Luz**: ambiente de día → noche (`ACH.noche.t`, el azul de `nightAmbient`), y hasta 12 luces de `render.js` (postes, locales,
  brasas) como pozos de luz cálida en el suelo, paredes y personajes (con su parpadeo). De noche los personajes se aclaran un poco
  (`P.entLift`, como `entityLift`). Niebla por distancia al centro de la cámara.
- **Textos flotantes del DOM** (`inventario.js`, «+1 piedra»): con la 3D prendida se ubican con `ACH.iso3d.toView`.
- La noche la sigue empujando el cuadro (`render.iso.tick` llama `ACH.noche.update`, como `render()`).

## Lo que en 3D no está (a propósito, por ser experimento)
Cables entre postes, niebla baja de callejón, garúa, mapa de luz por multiplicación y emisivos del 2D, la lente de `postfx.js`
(xBR, bloom, tilt‑shift), siluetas detrás de props, el modo F3, ganchos `ysort` sin `x` (van pegados al suelo), personajes HD
(el atlas va a K = 1). Los zombies que reaparecen «fuera de cámara» usan la cámara 2D, que ve otra zona: alguno puede aparecer a la vista.

## API
`ACH.iso3d = { on(), want(), set(b), toggle(), available(), toView(x, y, z), pick(lx, ly), rebuild(), solidProp(pr, s), P, C, stats() }`
- `P`: parámetros en vivo (`elev` 50°, `yaw` 35°, `fov` 28°, `viewW` 470, `hs` 1,3, niebla, luces, desvanecido, `vol`, `thick`, `body`,
  `turnK`, `sunDir`, `shadowLen`, `solidK`, `solidAO`, `wallAO`, `rim`, `clutter`, `slashT`…). `C`: cámara. `rim`/`clutter` piden `rebuild()`.
- `solidProp(pr, s)`: ¿el prop es un sólido en 3D? (lo usa `render.js` al hornear `layers().iso`).
- `stats()` → `{on, want, failed, yaw, zoom, boxes, cards, solids, pdir, pturn, slashes, slots, faded, draws, frames, stripMiss, ms, canvas}`.
- `entities.js` expone `ACH.ent.facingAng(p)` (la mirada de 8 direcciones en 3D; en 2D, la de `p.dir`).
- `render.js` expone para esto `ACH.render.iso = { scene, draw, ground, top, fliers, screen, tick, curSpr, propSpr, arrow, nightT, invisible, flick, lights, emit }`.

## QA
`node juego/tools/smoke-test.js` carga `index.html?iso=1`, juega un momento en 3D por las dos veredas, la salida y el cerro, y vuelve a 2D.
Además abre cada nivel en 3D (`index.html?iso=1&nivel=cerro`, `miraflores.html?iso=1`, … `loreto.html?iso=1`), camina a un tercio y a dos
tercios del mapa y falla si la vista no prende, si se apaga sola o si quedó una pared fuera del atlas (`stats().stripMiss`).

## Todos los niveles (pedido 2026-12-03)
Lo que estaba atado a la Gambetta y cómo quedó:

| Qué | Antes | Ahora |
|---|---|---|
| Dónde prende | `levelId() === 'gambetta'`, sin `groundTile` | cualquier `ACH.world` con `LOTS`, `grid`, `T` e `isSolidTile` (todas las páginas cargan `iso3d.js` y `primera.js`) |
| Cajas que se desvanecen | `uniform float u_boxA[64]`: pasado el lote 63 **se cortaba el bucle** (Jesús María tiene 78 lotes, Loreto 86) | `MAXBOX` = 256, de a 4 por `vec4`; si un nivel tuviera más, los que sobran se dibujan igual, solo que no se desvanecen |
| Atlas de paredes | 2048², cada pared con su textura: en los niveles grandes se llenaba y las paredes que no entraban **no se pintaban** (quedaba solo el parapeto flotando) | 4096² donde el aparato aguanta texturas de 8192 (la Gambetta sigue en 2048²); paredes iguales (color, pisos, tamaño en escalones de 16×8 px, 3 variantes) **comparten** textura; pasada la mitad del atlas van a ½ y al final a ¼ (se pintan enteras y se achican: las ventanas guardan su tamaño). `stats().stripMiss` cuenta las que igual no entraran (hoy 0 en todos) |
| Suelo | una textura del tamaño del mapa | si el mapa pasa la textura máxima del aparato (la Costa Verde mide 4800 px; muchos celus llegan a 4096) se achica para que entre |
| Fuera del mapa | plano de asfalto oscuro + relleno en filas fijas de la Gambetta | la Gambetta igual. Los demás: el borde del suelo **estirado** (CLAMP_TO_EDGE) hasta la niebla —la calle, la arena o el mar siguen— y relleno de edificios **solo donde el borde es macizo** (`isSolidTile` y no agua), por tramos de 7 filas en los costados; nada al sur (taparía la cámara) |
| Agua | — | azul o verde azulado en el suelo horneado (`b > r + 22 y b ≥ g − 6`, o `b > r + 15, g > r + 20, b > g − 14`): el mar de Barranco y el de la Costa Verde no llevan relleno encima |
| Capa del suelo sin sombras de sólidos | `render.js` no la armaba en los mundos con `groundTile` | se arma en todos |
| Tableros caminables | — | un gancho `ysort` con `flat3d: true` va **pegado al suelo** en vez de tarjeta parada: el Puente de los Suspiros de Barranco (`BR_BODY`, `BR_RAIL`) |

Límites (como en la Gambetta, el suelo es un plano): las terrazas de Larcomar, la ladera del Cerro y el desnivel de la Bajada de Baños se
ven a una sola altura; lo de abajo del puente de Barranco queda tapado por el tablero pegado al suelo, no pasa por debajo.
