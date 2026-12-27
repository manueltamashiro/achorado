# ACHORADO v0.18 — Vista 3D isométrica (EXPERIMENTO, todos los niveles de calles)

> `fpFrame(G, cam)` presta este mismo mundo (mallas, personajes, relieve) a la primera persona realista: ver `AGRESTE.md`.
> **Con tarjeta gráfica y GRÁFICOS distinto de CLÁSICO, esta vista y la 2D las pinta `agreste.js`** (`ACH.iso3d.real()`; `AGRESTE.md`, «Las otras vistas»). Lo que sigue
> describe el armado de la escena, que es el mismo, y el dibujo de respaldo.

> **Todos los niveles (pedido 2026-12-03: «implementa la vista isométrica en todos los otros niveles y también la primera persona»).**
> La 3D empezó solo en la Gambetta; ahora funciona en todo nivel con mundo de calles: la Gambetta y el Cerro (`index.html`), Miraflores,
> la Costa Verde, Barranco, Jesús María, San Felipe, Pueblo Libre, Loreto y San Isidro. Todos comparten la forma de `ACH.world` (`LOTS`, `grid`,
> `isSolidTile`), así que la escena se arma igual. No la tienen la Vía Expresa (otro motor: la persecución) ni la cima (cine).
> Lo que cambió para eso está en «Todos los niveles», al final.
>
> **Modelos 3D (v5, pedido 2026-12-04).** Los personajes, los animales, los props y los objetos sueltos dejaron de ser tarjetas planas:
> son mallas 3D armadas a partir de sus sprites 2D, Alexander y los zombies con esqueleto y animación. Ver «Modelos 3D (v5)», al final.
>
> **Realismo (v6, pedido 2026-12-12).** Fuera el aspecto de cubitos: personas de anatomía real (esqueleto con codos y rodillas), animales
> lisos, árboles y palmeras armados en código, vehículos de carrocería lisa, suelo liso con grano de material y posproceso (SSAO,
> resplandor, curva de cine, FXAA). Ver «Realismo (v6)», al final.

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
| Props | tarjetas con su sprite (`curSpr`), paradas a lo largo de la calle (`P.propAlign` = 0,35 entre la calle y la pantalla). Su «arriba» se inclina hacia el fondo **en el plano vertical de la cámara** (pedido 2026-12-04): postes, astas y letreros quedan verticales en pantalla con cualquier giro. Antes se inclinaba siempre al norte y, con la cámara girada 35°, salían ladeados ~30° (Barranco, Jesús María, todos) |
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

La ficha de cada prop está en `VEH` (`iso3d.js`); las claves `…W` usan la de `…E` o la base. `Tb` (en vez de `T`): las últimas `Tb` filas son el costado y todo lo de arriba es techo, para variantes de largo distinto (los autos de punta de la Bajada de Baños, `br_autoAbandonado`, que antes se paraban como un cartel). Sin ficha, un prop bajo y ancho se extruye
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

## Movimiento suave (pedido 2026-12-04)
Caminando, la escena avanzaba a tirones. El juego simula a pasos fijos de 1/60 s (`game.js`) y la pantalla refresca a su ritmo
(60 Hz con cuadros que llegan un poco antes o después, 120/144 Hz…): entre dos cuadros caben cero, uno o dos pasos. Antes la 3D
dibujaba la posición del último paso tal cual y además medía su `dt` con `G.clock` (que salta de a 1/60): un cuadro sin paso daba
`dt = 0`, y con `dt = 0` la cámara **se clavaba** en su objetivo (sin suavizado). Resultado: la cámara y Alexander se paraban y saltaban.
- `game.js`: antes de cada paso llama a los `ACH.game.onPreStep(fn)`, cuenta los pasos en `G.simN` y deja `G.alpha` = lo que ya pasó
  del siguiente paso (0..1). `ACH.game.step(n)` (QA) pone `G.alpha = 1`.
- `iso3d.js`: antes de cada paso guarda dónde estaba cada cosa que se mueve (Alexander, zombies, perros, gallinazos, gatos, Titina y
  los sueltos con `x`/`y` de la escena anterior: jefes, NPC, proyectiles). Al dibujar, **solo mientras dura el cuadro**, los pone entre
  ese punto y el actual según `G.alpha` y al terminar devuelve las posiciones de verdad (la lógica nunca ve las interpoladas).
  Más de `P.smoothMax` = 48 px en un paso es un teletransporte: no se interpola. `P.smooth = 0` lo apaga.
- La cámara, el giro, los fundidos y las poses usan el tiempo real entre cuadros (`performance.now()`), y la cámara ya no se
  clava con `dt = 0` (solo al prender la vista o en un salto de más de 360 px).
- Medido con un reloj simulado de 144 Hz (±1 ms): la velocidad de la cámara cuadro a cuadro variaba ±120 % (53 de 180 cuadros
  parada); ahora ±24 %, ninguno parado. Alexander dibujado: de ±140 % a pasos parejos.

## Lo que en 3D no está (a propósito, por ser experimento)
Cables entre postes, niebla baja de callejón, garúa, mapa de luz por multiplicación y emisivos del 2D, la lente de `postfx.js`
(xBR, bloom, tilt‑shift), siluetas detrás de props, el modo F3, ganchos `ysort` sin `x` (van pegados al suelo), personajes HD
(el atlas va a K = 1). Los zombies que reaparecen «fuera de cámara» usan la cámara 2D, que ve otra zona: alguno puede aparecer a la vista.

## API
`ACH.iso3d = { on(), want(), set(b), toggle(), available(), toView(x, y, z), pick(lx, ly), groundAt(x, y, ent), decksOn(), rebuild(), solidProp(pr, s), P, C, stats() }`
- `P`: parámetros en vivo (`elev` 50°, `yaw` 35°, `fov` 28°, `viewW` 470, `hs` 1,3, niebla, luces, desvanecido, `vol`, `thick`, `body`,
  `turnK`, `sunDir`, `shadowLen`, `solidK`, `solidAO`, `wallAO`, `rim`, `clutter`, `slashT`, `smooth`, `smoothMax`…). `C`: cámara. `rim`/`clutter` piden `rebuild()`.
- `solidProp(pr, s)`: ¿el prop es un sólido en 3D? (lo usa `render.js` al hornear `layers().iso`).
- `stats()` → `{on, want, failed, yaw, zoom, boxes, cards, solids, pdir, pturn, slashes, slots, faded, draws, frames, stripMiss, relief, pz, ms, canvas}`.
- `entities.js` expone `ACH.ent.facingAng(p)` (la mirada de 8 direcciones en 3D; en 2D, la de `p.dir`).
- `render.js` expone para esto `ACH.render.iso = { scene, draw, ground, top, fliers, screen, tick, curSpr, propSpr, arrow, nightT, invisible, flick, lights, emit }`
  (v5: cada entrada de `fliers` trae `bird` y `kind`; `m3frame` = el cuadro en que la 3D dibujó los cadáveres como modelos).
- `ACH.modelos3d` (v5): ver «Modelos 3D (v5)».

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

Límites: ver «Relieve (v4)» abajo (todos los niveles de calles tienen altura: el Cerro, la Bajada de Baños, la quebrada y las
terrazas de Larcomar, los puentes, la escalera y la azotea de la Gambetta, y los sardineles de todas las calles).

## Relieve (v4, pedido 2026-12-03)
Pedido: «la subida del cerro y Barranco se ven aplanadas, y los puentes también: que los objetos tengan su posición vertical de
verdad; investiga cómo lo hacen otros juegos (Diablo III, V Rising…)».

**Cómo lo hacen otros** (y qué tomamos):
- *Warcraft III / StarCraft*: el mapa es una grilla de esquinas con **niveles de acantilado** + rampas; la altura de cada esquina vive
  en el archivo del mapa (`war3map.w3e`) y el motor pone mallas de acantilado entre niveles. La lógica sigue siendo 2D y la altura de
  cualquier punto se interpola de las 4 esquinas → **lo mismo aquí**: 4 alturas por baldosa, «faldas» verticales donde dos baldosas
  difieren, la lógica intacta.
- *Diablo III* y en general los ARPG isométricos 3D: malla de terreno + **navmesh** que da la z de cada punto; los personajes se paran
  sobre la malla y el arte se diseña para que la cámara fija vea las pendientes. Los puentes con algo debajo se modelan como
  **varias capas** del navmesh unidas en sus bordes (navmesh multicapa) → aquí, **tableros** (abajo): una losa aparte con su
  propia altura, y cada entidad dice en qué capa está (`ent.brUp` de Barranco).
- *V Rising*: lógica 2D en la grilla del castillo, todo lo que tapa al jugador **se desvanece**; desde Gloomrot (2023) hay pisos y
  puentes, y el piso de arriba se esconde según dónde está el jugador → aquí, **el tablero se desvanece** cuando Alexander pasa por
  debajo (además del desvanecido de siempre).

**Qué hace** (`buildRelief` en `iso3d.js`; solo presentación, como todo lo demás: colisiones, cámara 2D y lógica no cambian):

| Pieza | Cómo |
|---|---|
| Malla del suelo (`meshT`) | Cada baldosa lleva 4 alturas de esquina (NO, NE, SE, SO), triangulada (no, ne, se) + (no, se, so); las baldosas planas vecinas se juntan en tiras. Textura: el mismo suelo horneado del 2D en (x, y) de mundo — nada se «desproyecta»: lo que está en la fila *r* sigue en la fila *r*, solo sube |
| Fijas y libres | Cada nivel dice qué baldosas tienen altura fija (terrazas, calles, escaleras, el fondo de la quebrada); las demás (la roca del cerro, los taludes de Barranco) se resuelven como una **membrana** tendida entre las fijas (BFS + SOR de Laplace, 260 vueltas) más una rugosidad: sale una ladera suave |
| Faldas | Donde dos baldosas vecinas difieren > 0,3 px se para una pared vertical, por bandas de ~16 px: el arte del suelo de la baldosa alta, o **roca** procedural (estratos) si el nivel la pide y pasa de 12 px |
| Borde | El suelo del borde sigue 720 px hacia afuera a su altura; el plano de afuera va debajo del punto más bajo del borde |
| Lotes, relleno, props, sólidos | Las cajas de los lotes se paran en lo más bajo del suelo bajo su huella (`zb`); el AO de las paredes se mide desde ese pie (`a_zb`). Props, vehículos, carretillas, personajes, voladores, sombras, estelas y luces van a `groundAt(x, y)` |
| Capas planas (manto) | La capa del suelo y la de efectos ya no son un rectángulo plano: se dibujan **otra vez sobre la malla del suelo y de los tableros** (`u_mode` 1/2), muestreando el lienzo en (x, y) de mundo: los cadáveres, el botín y los golpes siguen la pendiente y el tablero. Una máscara por tablero (`u_dk*`) evita que la capa salga a la vez arriba y abajo de un puente |
| Cámara | Mira a la altura de Alexander (`C.tz`, suavizada con `P.camZSmooth`); `pick` intersecta el rayo con la malla (punto fijo, 6 vueltas); `toView` suma la altura del suelo |
| Luces | Cada pozo de luz recuerda su altura (`u_LZ`): un poste de arriba no alumbra la quebrada de abajo |
| Tableros | Losas aparte con su perfil `zAt(x)`. Con `both: true` solo se para arriba quien tiene `ent.brUp`; los demás pasan por debajo. Si Alexander está debajo, el tablero se desvanece |

**Por nivel**:

| Nivel | Alturas |
|---|---|
| Cerro | 12 terrazas: cada muro sube 10 + 15 × (cara media del muro) px; abajo 0, la cima ~400. Las filas de cara del muro son un **talud** inclinado (el arte de la cara queda en la pendiente), la corona = la terraza de arriba; las escaleras y rampas (`E e T r`) suben de la terraza de abajo a la de arriba; la roca (`q`, y `R` junto a `q`) es libre; las peñas de la cima, +14 |
| Barranco | Arriba (plaza, malecón) 120; el mar y la playa 0 (el mar −10). La **Bajada de Baños** baja por su polilínea (`hB(s) = 120 × ((s − 0,06)/0,94)^1,35`), sus muros encalados +7, la escalera lateral sube de la Bajada al malecón; los taludes son libres (roca). **Puente de los Suspiros**: tablero a 120 (arte del 2D, fascia, punta oeste, dos estribos de piedra hasta la Bajada, barandas y faroles en recortes), `both`: Alexander puede pasar por debajo por la Bajada. **Puente peatonal**: rampa desde la vereda, tablero a 30 sobre la pista, baja hasta la Bajada; columnas |
| Costa Verde | La **quebrada** (`W.quebrada`) a −110 con paredes de roca; los dos puentes de la vía son losas a 0 con viga y dos pilares; debajo de un puente el fondo toma el arte de la fila de quebrada más cercana que no está tapada. **Larcomar** (`W.terr`, pedido 2026-12-03): las cuatro terrazas cuelgan del acantilado, cada una más abajo que la anterior lo que mide la pared de sus tiendas (filas de pared × 16 × `P.hs`: A −80, B −163, C −246, D (Arena, el chifa) −371); la pared de cada nivel (tiendas, roca y escaleras) es un talud del piso de arriba al de abajo, y cada tienda va del piso de su terraza justo hasta la baranda de la de arriba (`lotTop`: su techo es la terraza de arriba). Las barandas de vidrio (G) son un murito de 7 px, el parapeto del malecón (P) uno de 13. La vista al mar (V) y los locales de adentro tallados en ella (W, i) bajan al nivel del mar (−411, bajo la Arena): el malecón queda en lo alto de un acantilado de roca |
| Gambetta | La **escalera pintada** al cerro (S, cols 120–123) sube 44 px de la vereda a la fila 0; la **azotea de S2** (R, cols 19–26) está 1 px arriba del techo de S2: Alexander camina encima del edificio (antes quedaba adentro de la caja); su primera fila es la escalera improvisada, de la vereda al techo. Además los sardineles (abajo) y la berma central, 5 px |
| Calles (todos los demás) | `streets(W, tab, def)`: veredas, lotes, plazas, patios, losas e interiores a un **sardinel** (`CURB` = 3 px) sobre la pista; el pasto (parques) 5 px; en Jesús María, San Felipe, Pueblo Libre y Loreto los muros del colegio y del mercado y los muros de adentro (W, U, I: la iglesia, la taberna) son muritos de 10 px. Pista = `. - j` (Gambetta, Miraflores, Costa Verde), `g y Y e h` (Jesús María…: pista, rayas, estacionamiento, pista de tierra). Los lotes se paran en la vereda |

En Barranco, con la 3D prendida y relieve, los ganchos del puente (`deck3d: true` en `BR_BODY`, `BR_RAIL`, `FOOT_RAIL`) **no** se
dibujan como tarjetas: los arma `iso3d.js` con `ACH.world.bridges3d()` (arte horneado del puente, medidas y estribos). Sin relieve
(`P.relief = 0`) vuelven a ir pegados al suelo (`flat3d`) como en v0.18.

API nueva: `ACH.iso3d.groundAt(x, y, ent?)` (altura del suelo o del tablero; `ent.brUp` elige la capa en Barranco),
`decksOn()` (¿la 3D arma los puentes?), `stats().relief` = `[mín, máx, tableros]` y `stats().pz` (altura de Alexander).
Parámetros: `P.relief` (0 = plano como antes), `P.reliefK` (escala de alturas), `P.slopeK` (sombreado de pendientes), `P.camZSmooth`.
`world-cerro.js` expone `relief: { wrow, wface, wend, r1Of, tw }` (los muros del cerro). Cada receta de `RELIEF` puede traer además
`lotTop(f)` (el techo de un lote a una altura dada; lo usan las tiendas de Larcomar). Miraflores publica su id como `W.level`.

QA: el smoke test falla si un nivel en 3D no tiene su relieve (`stats().relief`): ≥ 50 px de desnivel en el Cerro, Barranco y la
Gambetta, ≥ 300 en la Costa Verde (Larcomar), ≥ 3 (los sardineles) en los demás; o si Barranco y la Costa Verde no arman sus 2 tableros.

Límites que quedan: la vista en **primera persona** sigue con el suelo plano; el relieve es solo de la vista (un zombie que cruza
un sardinel sube 3 px de golpe; nadie se cae por el acantilado: la lógica sigue siendo 2D); las piletas de Miraflores y Pueblo Libre
son props (el agua no está hundida); la Vía Expresa y la Cima no tienen 3D.

Fuentes: [war3map.w3e (Hive Workshop)](https://wiki.hiveworkshop.com/index.php/War3map.w3e_-_Terrain) ·
[openwarcraft3, render del mapa](https://corepunch.github.io/openwarcraft3/architecture/map-renderer/) ·
[mapa de alturas sincronizado (Hive)](https://www.hiveworkshop.com/threads/precomputed-synchronized-height-map.353477/) ·
[navmesh multicapa (Universidad de Utrecht)](https://research-portal.uu.nl/en/publications/navigation-meshes-for-realistic-multi-layered-environments/) ·
[navmesh por vóxeles, Recast (arXiv)](https://arxiv.org/abs/1701.05141v2) ·
[V Rising, notas de Gloomrot](https://primagames.com/tips/v-rising-secrets-of-gloomrot-update-full-patch-notes-listed) ·
[Stunlock, dev update](https://blog.stunlock.com/?p=5375) ·
[V Rising, la cámara y los pisos](https://feedback.playvrising.com/suggestions/638460/comment/709270)

## Modelos 3D (v5, pedido 2026-12-04)
Pedido: «algunos objetos, como las bicis, se ven hundidos en el piso, y otros objetos y personajes también. Rehaz cada personaje y cada
componente para que se vean como objetos 3D en la vista isométrica; usa como plantilla la versión 2D. Lo mismo con el personaje
principal: un personaje 3D que de verdad mueva los brazos, corra, camine, en todos los niveles».

**Por qué se hundían.** Las bicis y carretillas (`tir_bici`, `jm_bici`, `tir_carretilla`, `jm_carretilla`) son anchas y bajas: la
3D las tomaba por «sólidos» y las extruía como bloques (sin ficha en `VEH`, T = 0), una caja oscura con el dibujo pegado. Y las
tarjetas se paran en el ancla del sprite: lo que el dibujo tiene debajo del ancla (ruedas, patas) quedaba bajo el suelo. Ahora
esas cosas son modelos con su forma, apoyados en el suelo (z = 0 en su fila más baja de verdad, no en el ancla).

**Archivo:** `js/engine/modelos3d.js` (cargado antes de `iso3d.js` en las 8 páginas). Solo arma mallas; `iso3d.js` las dibuja con un
programa propio (`progM`: posición, normal, uv, color + emisivo, hueso; hasta 12 huesos por malla). No toca lógica ni colisiones.
- **Personajes (Alexander, zombies, jefes, señoras, músicos):** un muñeco de vóxeles con 7 huesos (cadera, torso, cabeza, brazo
  derecho e izquierdo, pierna derecha e izquierda). Sale de los píxeles:
  - la familia «de frente» (20 px de ancho, ancla en los pies: Alexander, los zombies base) busca el cuello y de ahí corta la cabeza,
    el polo (6 filas), el short y las piernas. Con perfil y espalda (Alexander), la cabeza es la intersección de las dos siluetas y
    cada costado lleva su arte;
  - la familia «de perfil» (los zombies variados de `zombies.js`, las señoras, los `gb_*`/`br_*`) toma los colores de cada franja
    (pelo, piel, polo, pantalón, zapatos) y pega el perfil en los costados de la cabeza.
  El aspecto de Alexander (`aspecto.js`) recolorea los sprites: `aspecto.on` sube la versión y los muñecos se rearman.
- **Animación (procedural):** caminar y correr (piernas y brazos opuestos, balanceo, inclinación al correr; la fase sale de
  `p.animT`), respiración en reposo, guitarrazo en tres tiempos (atrás, barrido cruzado, vuelta) con la guitarra en la mano (si no,
  colgada en la espalda, con sus cintas según `guitarState()`), puñete, patada, cargar (la tele sobre la cabeza), lanzar (molotov,
  honda), el giro de la escoba, mareo, salto, caída al morir, parpadeo del golpe e invisibilidad. Titina va en el hombro con las alas
  plegadas. Los zombies: brazos al frente, ataque, golpeado (destello) y la forma de moverse de cada loco: cojo, muletas (con sus
  muletas), silla de ruedas, gusano, en cuatro patas, skate, bici, moto, carretilla, cantor, señoras con olla o balde. Al morir se
  tumban (cadáver 3D con un charco; `render.js` ya no los pinta en el suelo) y se desvanecen a los 9 s.
- **Animales:** perros y gatos de cuatro patas (cuerpo, cabeza, cola, patas que trotan; sentados, ladrando), gallinazos y Titina con
  alas que aletean.
- **Props:** hechos a mano para lo que se veía mal: bicis (cuadro del color del sprite), carretilla de fruta, carrito de
  supermercado de alambre, conos, silla de ruedas. Los árboles y palmeras: el sprite «inflado» con grosor redondo (copa gorda,
  tronco cilíndrico). Letreros, rejas, toldos: láminas delgadas. Piletas y flores: acostadas en el suelo. Lo demás: el sprite inflado
  (cada celda con el grosor de un cilindro a lo ancho y a lo alto, la cara de adelante y la de atrás con el arte). Los vehículos y
  puestos siguen con su ficha sólida de v2 (`VEH`). Los cartelitos colgados (`pr.lift`) siguen como tarjeta.
- **Objetos sueltos (`armas.js`):** bici y moto tiradas de costado (de pie mientras ruedan o se empujan), carretilla, skate, silla.
  Lo demás que llega con solo una función `draw` (botín, vendedores, NPC de cada nivel) se dibuja en un lienzo, se recorta y se
  infla; la malla se guarda por el contenido del cuadro (`P.looseMax` en caché). `draw(g, cx, cy)` pinta en (x − cx, y − cy) como
  en `render.js`: se le pasa la esquina (x − 64, y − 104) para que los pies caigan en (64, 104). *Arreglo 2026-12-04:* se le pasaba
  (64, 104) tal cual, todo salía fuera del lienzo y se descartaba: en la vista 3D no se veían la pelota ni los perros de
  `juguetes.js` (Barranco, Costa Verde, Jesús María, San Felipe, Pueblo Libre, Loreto), ni los vendedores y NPC de los niveles
  (en la Gambetta: el cachinero, Eusebio, Fosforito, la vecina, el perro herido), aunque su aviso «E …/F patear» sí salía.
- **Luz y sombras:** cada modelo toma el sol por su normal (la cara que mira al noroeste, clara), el cielo desde arriba, los postes y
  la niebla como el resto; de noche, el mismo «lift» que tenían los personajes. Su sombra es su propia malla aplastada en el suelo a lo
  largo del sol (de noche, lejos del poste que más alumbra), con el stencil para no oscurecer dos veces. Los árboles y postes que tapan
  a Alexander se desvanecen (primero su profundidad, después el color).
- **Si algo falla** (un sprite raro, sin WebGL suficiente), esa cosa vuelve a la tarjeta de v4; `stats().fails` lo cuenta.

**Parámetros:** `ACH.iso3d.P.models` (0 = todo como en v4). `ACH.modelos3d.P = { on, props, loose, walkLeg, walkArm, runLeg, runArm,
runLean, bob, zReach, inflMax, looseMax }`.
**API:** `ACH.modelos3d = { P, FL, STATS, alexPose, zombiePose, dogPose, catPose, birdPose, prop(pr, s, solid), loose(e, G, dt, draw, frame),
corpses(), inflate(canvas, opt), refresh(), stats() }`. Las poses devuelven `{ mesh, mats (huesos, de mundo), atts [{ mesh, m | mats }],
alpha, flash, tint, shadow, h }`. `ACH.iso3d.stats().models` = modelos en el cuadro.
**QA:** el smoke test falla si en algún nivel en 3D no hay modelos, si no se armó ningún personaje o prop, o si alguno falló; donde hay `juguetes.js`, también si la pelota y el perro puestos junto a Alexander no salen como malla.

## Realismo (v6, pedido 2026-12-12)
Pedido: «salir del diseño cuadrado tipo Minecraft: personas de alta resolución, más realistas (Alexander, los enemigos, los NPC, los
perros…), redondo lo que es redondo y filudo lo que es filudo, que se vea como un juego AAA. Y el paisaje: mucho más realista». Se hizo
primero en la vista 3D isométrica, sin archivos ni librerías nuevas (todo en código, sigue abriendo desde `file://`). `P.real = 0` lo
apaga entero (vuelve v5).

**Personas (`js/engine/humanos3d.js`).** Ya no son muñecos de vóxeles: superficies lisas con normales suaves, armadas en metros para
una persona de 1,75 m y escaladas a su alto. Torso con hombros, cintura y cuello; piernas con rodilla, pantorrilla y tobillo; brazos con
codo; manos con dedos y pulgar; cabeza con ojos (brillo, iris, párpados), cejas, nariz, orejas, labios y boca (cerrada, floja, abierta,
sonrisa), barba o bigote; pelo con volumen (corto, largo, greña, afro, canas, moño, rulos, trenzas y el de Alexander) y sombreros
(gorra, sombrero/chupalla, casco, toque, boina, vincha, capucha, corona…). Ropa con costuras y estampados (las franjas del polo de
Alexander, terno y corbata, mandil, overol, buzo, la camiseta de la selección, floreado), zapatos o sandalias, mochila, cartera,
canguro; sangre, mugre y pudrición en los zombies. **Esqueleto de 11 huesos** (cadera, torso, cabeza, brazos, antebrazos, muslos,
canillas) con la piel repartida entre dos huesos cerca de cada articulación: codo y rodilla se doblan sin quebrarse. De dónde sale cada
uno: el «look» de `cuerpos3d.js` (`zombieLook`, `tagLook` de las etiquetas `m3d` de los NPC) y, para Alexander, los colores de
`ACH.aspecto`. Los NPC con etiqueta `m3d` (de todos los niveles) son ahora personas lisas con su animación: hablar, saludar, alentar,
señalar, tocar, bailar, trabajar/cocinar/vender, barrer, cargar, tomar o hablar por celular, pelear, encogerse de miedo, sentarse,
echarse, zombie. La guitarra (en la mano o colgada) también es lisa: caja con aro y boca, mástil con trastes, clavijas de metal.
Perros, gatos, gallinazos, palomas y Titina: cuerpos lisos con pelaje (ruido), hocico, orejas, cola curva, patas con pata; aves con
alas que aletean y plumas iridiscentes (Titina).

**Material en el vértice.** `emisivo < 0` = material, y el sombreador de modelos (`FS_M`) lo ilumina distinto: 1 piel (luz que envuelve
y rojo bajo la piel en el borde de la sombra), 2 tela (mate, polvo en el borde), 3 pelo (brillo largo), 4 cuero/goma, 5 metal,
6 ojo/brillante, 7 sangre/mojado, 8 copa de árbol (dos caras, el sol que pasa por las hojas, dibujo de hojas por píxel), 9 penca de
palmera, 10 pintura de carro (brillo del sol y el cielo reflejado, más en el borde). Hueso = `b1 + 16·b2 + 256·round(255·w)`.

**Árboles y palmeras (`js/engine/paisaje3d.js`).** Reemplazan al sprite inflado. Del sprite salen el alto, el ancho de la copa, dónde
empieza la copa, el grosor del tronco, tres verdes (sombra, base, luz), las flores (jacarandá) y el color del tronco fila por fila (los
troncos pintados de blanco salen solos). Hoja ancha (ficus, molle, jacarandá): tronco con raíces que se ensanchan, ramas, copa de
masas de follaje con bultos y matas chicas en el borde que rompen la silueta. Palmeras (`k` con «palm»): tronco curvo con anillos,
capitel, pencas en arco con folíolos en V y dientes, pencas secas colgando, dátiles; `palmeraSeca` con pencas pajizas. Cada árbol va
girado distinto (por su posición).

**Vehículos lisos (`vehModel` en `iso3d.js`).** Carros, ticos, combis, cústers, mototaxis, tráileres y la combi volcada del inicio:
carrocería lisa (una sección redondeada por columna del sprite, perfil suavizado, cabina más angosta, nariz y cola cerradas en curva)
con el sprite como pintura (costados con las filas del costado, techo con las de arriba, filtro lineal), ruedas de verdad (caucho
con canto redondo, aro de metal, tapas). Lo raro (de punta, carretillas, puestos, quioscos) sigue como sólido de v2.

**Suelo.** El suelo horneado (pixel art) se reconstruye liso en el sombreador: 8 muestras con filtro lineal dan el color más oscuro, el
más claro y el promedio de la zona; en un borde de verdad (pintura sobre asfalto, vereda y pista) el promedio se corta otra vez entre
los dos colores (los escalones salen curvas: «BUS», las rayas, los sardineles); si no, queda el promedio (el tramado se funde). Encima,
**grano de material** según el color (a la escala del mundo, 1 px = 6 cm): árido y parches del asfalto, grano y manchas del concreto,
hojas y matas del pasto, granos y piedritas de la tierra, desgaste grande; su relieve se ilumina con el sol. Las paredes: mugre que
baja del techo, salpicado del pie, grano del tarrajeo; las fachadas horneadas se muestrean nítidas pero sin escalón duro.

**Posproceso.** La escena va a un lienzo aparte (color + profundidad con stencil, `WEBGL_depth_texture` si está) y de ahí a la
pantalla: oclusión ambiental SSAO a media resolución (normal sacada de la profundidad, 12 muestras en la media esfera, giro en patrón de
4×4 desenfocado), resplandor a ¼ (lo más claro, dos pasadas de gaussiana; más fuerte de noche), curva de cine ACES con exposición,
saturación, sombras frías y luces cálidas, FXAA y viñeta.

**Calidad.** Sigue al nivel de gráficos ELEGIDO en OPCIONES (`ACH.postfx.stats().chosen`; con la vista 3D la lente 2D no corre):
«alto» = todo; «medio» = detalle del suelo, curva de cine y FXAA (sin SSAO ni resplandor); «clásico» = nada de esto (personas, árboles
y vehículos lisos sí, pero sin posproceso ni detalle de suelo).

**Parámetros:** `ACH.iso3d.P.real` (0 = v5), `P.detail` (suelo y paredes), `P.post`, `P.aoK`, `P.aoR`, `P.bloomK`, `P.bloomTh`,
`P.expo`, `P.satK`, `P.vign`, `P.ppDebug` (1 = ver la oclusión). `ACH.humanos3d.P = { on, headK, seg, eyeK }`.
**API:** `ACH.humanos3d = { P, M, build(look, key) → { mesh, rig }, guitar, quad, bird, alexLook, fromC3, dims, lib, clear(), stats() }`;
`ACH.paisaje3d = { tree(píxeles, k), analyze, clear(), stats() }`.
**Lo que falta:** la primera persona (`cuerpos3d.js`) sigue con sus cuerpos de v5; los edificios siguen siendo cajas con la fachada
horneada; letreros, faroles, rejas y lo demás «inflado» siguen con su grosor de v5.

## Fachadas con volumen
Las paredes sin arte propio ya no son un dibujo plano. `bays(w, h, seed, floors, calle)` reparte los pisos y los vanos (ventana, puerta,
cortina metálica, balcón); con ese mismo reparto `paintWall()` pinta la textura y `dress()` pone las piezas encima, así siempre calzan:
marcos, alféizares, contraventanas, toldos, balcones con baranda, aire acondicionado, bajantes y cantos de losa. En los techos,
tanques redondos (`cyl()`) y antenas (`antena()`). En San Isidro (`TORRES`) los edificios de cuatro pisos o más llevan muro cortina de vidrio.
`ACH.iso3d.P.arq` = cuánto detalle (2 computadora, 1 celular, 0 nada); `P.arqMax` = máximo de piezas por mundo.

Los letreros de dos caras (`both` en `modelos3d.js`) se leen bien también por atrás: cada fila se voltea alrededor de su propio centro.
