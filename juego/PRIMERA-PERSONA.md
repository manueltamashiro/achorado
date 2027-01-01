# ACHORADO — Vista en primera persona (contrato)

> **Desde AGRESTE.md:** con WebGL y GRÁFICOS distinto de CLÁSICO, esta vista se dibuja con `js/engine/agreste.js` (imagen realista, HUD mínimo, sigilo).
> Lo de aquí sigue mandando en el mouse, el giro y la puntería, y el raycaster queda como respaldo.

Pedido del usuario (2026-12-02): una vista nueva, **solo para el primer nivel** (la Av. Gambetta, Callao), en la que la cámara
pasa a los ojos de Alexander, **con la misma fidelidad** que la vista de arriba. Es una opción: la vista de arriba sigue siendo la
de siempre.

**Todos los niveles (pedido 2026-12-03: «implementa la vista isométrica en todos los otros niveles y también la primera persona»).**
Ahora funciona en todo nivel con mundo de calles: la Gambetta y el Cerro (`index.html`), Miraflores, la Costa Verde, Barranco, Jesús
María, San Felipe, Pueblo Libre, Loreto y San Isidro (todas esas páginas cargan `primera.js`). Lo que cambió está en «Todos los niveles», al final.

## Cómo se prende
- **J** en el juego cambia al instante entre primera y **tercera persona** (`MUNDO-ABIERTO.md`; también en la pausa y en el título). `KeyJ` quedó reservada en `input.js` (no se puede remapear encima).
- **Pausa ▸ Opciones ▸ VISTA: 2D → 3D (EXPERIMENTO) → PRIMERA PERSONA** (`pausa.js`, índice 9, después de IDIOMA): una sola fila para
  las dos vistas. **No van juntas**: prender una apaga la otra (`primera.set(true)` apaga `iso3d`, `iso3d.set(true)` apaga
  esta), y si las dos quedaron guardadas manda la 3D (`ACH.primera.active()` es falso mientras `ACH.iso3d.on()`); `?vista=1p` gana.
- **En el título**: fila **VISTA** del menú (`partida.js`): 2D → 3D → PRIMERA PERSONA, con ENTER, clic o ←/→ (J y F4 la ponen al día).
- **`?vista=1p`** en la URL la fuerza (`?vista=0` la apaga) sin tocar lo guardado.
- Se guarda en `localStorage['achorado.vista.v1']` = `'1p' | 'arriba'`.
- Dibuja en todo nivel cuyo `ACH.world` tenga `LOTS`, `grid`, `T` e `isSolidTile` (`levelOk()`). En la Vía Expresa y la cima no hay
  (otro motor y un cine): queda prendida pero no hace nada. En el título, la cinemática del prólogo, el cuarto y el mapa tampoco (son
  sus propias pantallas).

## Controles en primera persona
| | |
|---|---|
| W / ↑ · S / ↓ | adelante / atrás, hacia donde miras |
| A · D | de costado |
| ← · → o el mouse | girar (el mouse se captura con el primer clic; ESC lo suelta y abre la pausa) |
| mouse arriba / abajo | mirar arriba / abajo (también acerca o aleja el punto apuntado) |
| clic izquierdo · ESPACIO | guitarrazo, hacia la mira |
| clic derecho (mantener) · N | guardia: tapa lo que viene de frente; con clic, estocada que empuja (`ESGRIMA.md`) |
| R (mantener y soltar) | resortera / molotov, apuntando a la mira: mantener tensa (barrita bajo la mira; amarilla = alcance máximo), soltar tira. Mirar más abajo acerca el punto apuntado. Un toque de R cambia de arma |
| clic del medio · Y · doble toque de A, S o D | quite (en la vista de arriba el quite es el clic derecho; aquí el clic derecho es la guardia) |
| SHIFT, C, Q, E, F, R, U, O, I, 1-4, K, H, melodías | igual que siempre |
| celu / mando | el joystick avanza con el eje vertical y gira con el horizontal |

Sin captura de mouse (iframe sin permiso, navegador sin Pointer Lock) el clic golpea igual y se gira arrastrando o con ←/→.
Con el mouse capturado, el clic pasa las líneas del diálogo (como ENTER). Mochila, tienda, recetario, árbol de melodías y la mesa de
trabajo sueltan el mouse.

## Qué cambia en la simulación (nada de reglas, solo hacia dónde se mira)
- `G.player.fpYaw` (radianes, 0 = este, +π/2 = sur) existe solo mientras la vista está activa. Con él:
  - `entities.js`: `p.dir` sigue a la mirada; el arco del guitarrazo (`swingHit`) y el paso al frente apuntan a `fpYaw`
    (la puntería suave de ±65° sigue igual).
  - `equipo.js`: la linterna alumbra hacia `fpYaw`.
- `ACH.input.axis()` y `analog()` quedan envueltos: con la vista activa, el eje sale girado a la mirada. Apagada, el de siempre.
- `ACH.input.mouseTo()` pone el «mouse de mundo» delante de Alexander (a 24–200 px según cuánto mires hacia abajo): la resortera,
  los tiros cargados y todo lo que apunta al mouse apuntan a la mira.
- El oído (`ACH.audio.setListener`) va en Alexander, no en el centro de la cámara de arriba.
- `game.js` llama `ACH.primera.step(G, dt)` después de `setCam` en cada paso de juego; `render.js` delega su `render()` en
  `ACH.primera.render()` cuando la vista está activa (así la lente WebGL de `postfx.js` la presenta como siempre, con su bloom y su
  gradación; la inclinación, el tilt-shift, la bruma de arriba y la aberración se apagan mientras tanto).

## Cómo se dibuja (`js/engine/primera.js`)
Raycaster por software con **profundidad por píxel**. Todo con el arte que ya existe.

**Paredes que no son lotes (`ACH.world.fpWalls`, 2026-12-05).** Un tile sólido que no es lote sale como pared genérica de 48 px con la
fachada lateral del primer lote, o sea, **una casa**. Sirve en la ciudad, pero en el galeón el mar, la borda, la bocana y el vacío entre
cubiertas se veían como casas pegadas sin entrada. Un nivel puede decir qué es cada carácter sólido: `{ ch: 'piso' }` (se ve el suelo
horneado: mar, escotillas, acantilado visto desde arriba) o `{ ch: { h, w, paint(g, w, h), side, fog } }` (pared de `h` px pintada por el
nivel; las bajas, como la borda de 11 px, dejan ver por encima porque el rayo sigue). `fog: true` la pinta del color exacto de la niebla:
un banco de niebla que tapa lo que no se debe ver. Hoy solo lo usa `js/galeon/mundo.js` (`FP_WALLS`).

**Detalle (pedidos 2026-12-03: «50 % más detalle, menos pixelado» y después «50 % más resolución: no se leen los letreros ni el E/F»)**
- Resolución: **2,25×** la vista lógica (1080×608 en una vista de 480×270; antes 1,5×), `P.q`. Automática (`P.q = 0`, arranca en
  `P.qStart` = 2,25): pasos 1 · 1,25 · 1,5 · 1,75 · 2 · 2,25 · 2,5 · 3 según el costo del cuadro (baja si pasa de `P.costHi` = 13 ms, sube
  bajo `P.costLo` = 6 ms; los cuadros > 50 ms no cuentan), sin pasar de los píxeles reales de `#world` en pantalla. En táctil arranca en
  `P.qStartTouch` = 1,5 y no pasa de `P.qMaxTouch` = 2.
- `#world` mide **exactamente** lo que el raycaster (`putImageData` 1:1, sin estirarlo con filtro); la mano, la mira y los avisos se dibujan
  encima con la escala `RW / 480`. La lente de `postfx.js` lo trata como imagen fina (K = 1, sin la rejilla lógica del modo HD) mientras
  la vista está activa. render.js lo devuelve a VIEW×K al salir.
- **Bloques de 2×2 de cerca** (`P.halfAt` = 4): donde cada texel cubre ≥ 4 px del raycaster (piso, paredes y sprites muy cercanos, que ya
  no tienen más detalle que dar) se calcula un píxel de cada 2×2 y se copia (filas impares desde la de arriba, columnas impares desde la
  de al lado si las dos son lo mismo). Así la resolución alta va a lo de media y larga distancia (letreros, fachadas, gente) y cuesta
  poco más que 1,5×. `P.halfAt = 0` lo apaga.
- Los umbrales del filtro (`smoothAt`, `smoothSprAt`) son de pantalla: se escalan con `q / 1,5`, así subir la resolución no emborrona
  los letreros con el bilineal.
- **Avisos**: «E agarrar…» / «F lanzar…» bajo la mira con la letra del HUD (`P.uiFont`, Pixelify Sans, 12 px lógicos ≈ 27 px reales) y la
  tecla en su casilla amarilla, a la altura del 68 % de la pantalla (no tapa lo que apuntas); se traduce entero antes de partirlo. Los
  textos del golpe (¡PUM!) y la N del mapita también usan esa letra, más grande.
- La capa dinámica del piso (cadáveres, charcos, vidrio) se filtra de cerca como el piso: sin bloques gigantes a los pies.
- Texturas ×2 con **Scale2x / EPX** (`epx2`): el suelo, las fachadas, barricadas, calamina, el cerro, los costados de los vehículos
  y los sprites sin arte HD. Los personajes usan el **arte HD de `hd.js`** (con sus variantes) desde media distancia. Muy de cerca,
  otra pasada de Scale2x (×4) redondea las escaleras del pixel art.
- **Filtro de cerca**: cuando un texel cubre más de `P.smoothAt` = 3 px (piso y paredes, con `P.smooth` = 1,6: suave pero con
  borde) o `P.smoothSprAt` = 1,8 px (sprites y vehículos, `P.smoothSpr` = 1: bilineal, siluetas redondas con alfa ponderado),
  se mezclan los 4 texels vecinos. `P.smooth = 0` lo apaga.
- La mano, la guitarra y Titina se hornean ×2 (Scale2x) y se dibujan filtradas.
- El piso se pinta por filas (`floorRows`: distancia fija por fila, recorrido en línea recta) después de marcar por columnas lo que
  queda visible; el filtro de las paredes calcula su mitad horizontal una vez por columna.
- **Piso**: el suelo horneado de `render.js` (tiles, pintura vial, calcomanías, sombras horneadas), con mipmaps para que la pintura
  vial no titile de lejos. Encima, una **capa dinámica a ras de suelo** (cada 3 cuadros, 512×400 px alrededor de Alexander) con los
  ganchos de piso de siempre: cadáveres, charcos y piso chamuscado, vidrio, sombras de contacto.
- **Paredes**: la fachada de cada lote. Manzana norte: el recorte del suelo horneado (con el volumen de `volumen.js`) + su capa alta
  (toldos, banderas). Manzana sur: `ACH.sprites.buildLot` del mismo lote como si diera a la avenida. Alto de la pared = alto de la
  fachada en el arte (1 texel = 1 px de mundo). Los costados usan la misma fachada en sombra. De noche se prenden las ventanas que el
  lote declara (`res.lights`). Las barricadas de los jirones, la calamina de la escalera (mientras no caiga El Chofer) y el cerro al
  final de la avenida tienen su textura. Fuera del mapa la calle sigue (se repite el borde) hasta perderse en la niebla.
- **Vehículos** (combis, coásters, ticos, mototaxis, tráiler, contenedores, la tarima): cajas con la huella de colisión y el costado
  de su sprite; las puntas usan la franja del extremo. **Todo lo demás** (zombis, postes, árboles, señales, vendedores, perros, gatos,
  Titina volando, objetos sueltos, botín, los NPC de la historia) va de cara a la cámara. De cerca usa el arte HD (`hd.js`, con las
  variantes por zombi) o el escalado genérico de `hd.js`. Lo que se dibuja con su propia función (`draw(g, cx, cy)`) se pasa por un
  lienzo de prueba y se lee: los ganchos `drawHooks.ysort` / `extraDrawables` necesitan traer `x` para entrar (se agregó en `aves.js`,
  `senoras.js`, `fuego.js` y la escalerita de la azotea en `gambetta.js`).
- **Cables**: los mismos hilos de `buildCables` (de poste a poste, cruces de jirón y acometidas a las fachadas), en 3D con comba.
- **Luz**: el mapa de luz de `render.js` (`fillLight`, el mismo relleno de siempre: ambiente de día y de noche, postes de sodio con su
  parpadeo, alarmas, luces temporales, la linterna) horneado en coordenadas de mundo a ¼ de resolución cada 2 cuadros. Niebla de
  distancia gris «panza de burro» de día, azul noche de noche; los faroles brillan de noche.
- **Cielo** (en la Gambetta; los otros niveles, al final): panorama propio (360°): nubes bajas, la ciudad baja, el cerro con casitas y su cruz al este (hacia donde se va), las grúas
  del puerto al oeste; de noche, ventanitas prendidas.
- **Encima** (2D; con los cuerpos 3D prendidos la mano, la guitarra y Titina van en 3D, ver «Cuerpos 3D»): la mano derecha con la guitarra como garrote (color de `aspecto.js`, rajaduras según el estado de la guitarra,
  barrido con estela al golpear), el puño sin guitarra, lo que va en la mano, Titina asomada en el hombro izquierdo, chispas y textos
  del golpe en 3D, la vista de paloma (flechas rosadas sobre los zombis y en los bordes), la mira (amarilla si hay zombi a tiro),
  el aviso «E agarrar…» bajo la mira, un mapita que gira con la mirada (zombis y la escalera) y la viñeta.

## API y QA
`ACH.primera = { on(), active(), set(b), toggle(), step(G, dt), render(ctx, G), look(yawGrados, pitch), P, S, stats() }`.
`ACH.debug.primera(on?)` → `stats()`: `{on, active, yaw, pitch, q, ms, msAvg, bills, scratch, locked, buildMs, walls, prof}`
(`P.prof = true` llena `prof` con el costo por etapa: luz, capa del piso, paredes, piso, sprites, cables, brillos, presentación). F3 agrega el costo del cuadro en pantalla.
`P` (en vivo): `vfov`, `eye`, `back`, `maxDist`, `fogNear/fogFar/fogMax`, `expo`, `sens`, `sensY`, `turn`, `q`, `qStart`, `qStartTouch`, `qMaxTouch`, `costHi/costLo`, `halfAt`, `smooth`, `smoothAt`, `smoothSpr`, `smoothSprAt`, `uiFont`, `minimap`, `crosshair`, `viewmodel`.
El smoke test (`tools/smoke-test.js`) abre `index.html?vista=1p`, juega un rato en primera persona y falla con cualquier error. Además
abre cada nivel en primera persona (`index.html?vista=1p&nivel=cerro`, `miraflores.html?vista=1p`, … `loreto.html?vista=1p`), camina a un
tercio y a dos tercios del mapa mirando a tres lados y falla si la vista no prende o no dibuja.

## Todos los niveles (pedido 2026-12-03)
| Qué | Ahora |
|---|---|
| Dónde prende | `levelOk()` ya no pide `world.id === 'gambetta'` ni la página principal: cualquier mundo de calles |
| Calamina de la escalera | solo se arma con `W.GB.escalera` (la Gambetta) |
| Suelo ×2 | Scale2x pesa 16 B por px de mundo: en los mapas grandes (> 4,2 M px: Costa Verde, Barranco) o en el celu (> 1,6 M px) va ×1 |
| Cielo | depende del nivel (`skyConfig`): las grúas del puerto solo en el Callao (Gambetta, Cerro); **el mar** (franja plana gris azulada con reflejos, sin ciudad delante) hacia el borde del mapa más mojado del suelo horneado si ≥ 30 % es agua, más los que son ≥ 75 % agua (Barranco: oeste; Costa Verde: sur); el cerro con su cruz al este si ahí no hay mar. `stats()` trae `sea` (grados) y `cranes` |
| Tableros caminables | los ganchos `ysort` con `flat3d: true` (el Puente de los Suspiros de Barranco) no se dibujan como tarjeta: parados tapaban toda la vista desde encima del puente |

Límites: el piso es uno solo (el raycaster no tiene alturas): las terrazas de Larcomar, la ladera del Cerro y la Bajada de Baños se ven
planas, y desde el Puente de los Suspiros se ven las paredes de la quebrada de abajo como si estuvieras en ella.

## Cuerpos 3D (pedido 2026-12-04: «que se vean en 3D, caminando, moviendo los brazos y la cabeza»)
`js/engine/cuerpos3d.js` (`ACH.cuerpos3d`, se carga antes de `primera.js`). De cerca (profundidad < `P.far` = 420) los personajes
dejan de ser tarjetas: son **muñecos de cajas con huesos** (estilo voxel, texturas de pixel art pintadas a mano a 2 texels por px de
mundo), rasterizados por software en el mismo búfer y con la misma profundidad por píxel que las paredes. Cada cara se ilumina con
el cielo + un sol del noroeste, el mapa de luz de `render.js` en su punto y la niebla de la distancia; contorno oscuro de 1 px.
Más lejos vuelve la tarjeta de siempre. `?cuerpos=0` (o `ACH.cuerpos3d.P.on = false`) lo apaga.

**Quiénes**: todos los zombis (por andar: camina, cojo, muletas, silla, gusano, cuatro, skate, bici, carretilla, cantor, moto; con
su ropa de `sprites/zombies.js` vía `ACH.sprites.zlook`, la señora con su olla o balde), su caída y su cadáver (hasta que el
cuerpo se va), perros, gatos, los gallinazos (posados con las alas plegadas o volando), Titina cuando vuela, los objetos sueltos
que se montan (bici, moto, skate, silla de ruedas, carretilla) y todo dibujable de los ganchos que traiga la etiqueta `m3d`.

**La mano de Alexander** (`cuerpos3d.viewmodel`, armada en `vm3d` de `primera.js`): el antebrazo con la manga a rayas del polo, el puño
con sus nudillos y la guitarra de garrote (clavijero, mástil con trastes y tres cuerdas, caja con la boca y el puente, rajaduras según
`guitarState`), en espacio de cámara con texturas de 8 texels por px y la luz del punto donde está. El barrido usa las mismas claves que
la versión plana y además gira en profundidad (se levanta atrás, barre hacia adelante y a la izquierda, vuelve). Sin guitarra, el puño
sale al centro. Titina asomada en el hombro izquierdo es el mismo modelo de paloma, mirando alrededor. El skate y la escoba en la mano
también son 3D (con el mismo barrido); lo que se empuja o se carga (bici, moto, carretilla, tele…) sigue plano. La mano no sube ni baja con la inclinación de la mirada.

**Animación** (procedural, por entidad, con su estado en un `WeakMap`): el rumbo sale del movimiento (o de una pista), el paso
avanza con la distancia recorrida (piernas, brazos que se balancean, cadera que sube y baja), la cabeza busca a Alexander cuando
está cerca y si no mira alrededor. Zombis: brazos al frente, el aviso del ataque (`tell`, `lungeTell`), el zarpazo, el golpe
(`stunT`: se echa atrás y destella), la caída hacia atrás y el cadáver. Ruedas que giran, pedaleo, el rengueo, las muletas.

**Etiqueta `m3d`** en un dibujable de `drawHooks.ysort` / `extraDrawables` / `ACH.nivel.drawables` (el dibujable sigue trayendo `draw`
para la vista de arriba y para lo lejano):

| Campo | Qué |
|---|---|
| `key` | nombre estable del modelo (el look se arma una vez por `key`) |
| `ent` | el objeto del personaje (estable entre cuadros: guarda su rumbo, paso y mirada) |
| `look` | objeto (o función que lo devuelve) con el look, ver abajo; se mezcla sobre lo que se mide de `sprite` |
| `sprite` | un lienzo del personaje de frente: se miden alto, piel, pelo, gorra/sombrero, polo, mangas, pantalón, zapatos |
| `kind` | `'humano'` (por omisión) · `'perro'` · `'gato'` · `'ave'` (con `bird`: `'gallinazo'`/`'paloma'`) · `'modelo'` |
| `anim` | `idle` · `walk` (sale solo si se mueve) · `wave` · `cheer` · `point` · `talk` · `play` · `dance` · `work`/`cook`/`sell` · `sweep` · `carry` · `drink`/`phone` · `fight` · `cower` · `lie` · `sit` (con `seatZ`) · `zombie` |
| `yaw` / `face` | rumbo fijo (radianes, 0 = este, π/2 = sur) / `face` < 0 mira al oeste; si no, mira a Alexander de cerca |
| `zombie`, `hurt`, `flash`, `dead` (0..1, cae de espaldas) | estado |
| `veh` | `'bici'` · `'moto'` (`vehCol`, `vehBox`) · `'silla'` · `'carretilla'` (`vehLoad`) |
| `scale`, `z` | tamaño (los jefes grandes) y altura sobre el piso |
| `alpha` | 0..1: se desvanece (tramado ordenado de 4×4, sin mezclar colores) |
| `hide` | `{tag: 1}` partes a esconder |
| `pose(p, HB, t, st, inst)` | retoque propio después de la animación (`ACH.cuerpos3d.setP(p, HB.uaR, yaw, pitch, roll)`, `setT` mueve, `addP` suma) |
| `build(C3)` / `animate(inst, pose, t, st, cam)` | con `kind: 'modelo'`: un modelo a medida (`new C3.Model()`, `bone`, `cbox`, `wheel`…) para drones, inflables y jefes raros |

**Look** (todas las medidas en px de mundo; colores `'#rrggbb'` o rampa de 4 `[hondo, sombra, base, luz]`): `H` alto, `head`, `hip`,
`torso`, `tw` ancho, `fat`, `thin`, `hunch`, `belly`, `skin`, `hair: {s: corto|largo|trenzas|grena|afro|cana|calvo|moño|rulos, c}`,
`top`, `slv: long|short|none`, `slvR` mangas, `bot`, `legs: long|short`, `shoe`, `sandal`, `hat: {k: gorra|casco|cofia|toque|sombrero|chupalla|paja|boina|gorro|chullo|vincha|copa|velo|tiara|capucha, c, band}`,
`deco` (chaleco, enfermera, cocinero, buzo, casaca, seleccion, floreada, overol, terno, short, polo, olla, stripes, vstripe, apron, jacket, tie, logo),
`trim`, `shirt`, `apron`, `skirt: {c, apron, hem, flowers, gingham, len}`, `bag`, `backpack`, `fanny`, `eyes: human|zombie|blind|shades|glasses`,
`mouth: closed|slack|wide|smile|beard`, `mustache`, `blood`, `faceBlood`, `rot`, `gloves`, `socks`, `zombieArms`, `seed` y
`acc: [{k, c}]` con k = olla, balde, baston, guitarra, libro, botella, vaso, celular, palo, escoba, bandeja, cucharon, sarten, cuchillo,
tabla, camara, selfie, pincel, paleta, cajon, zampona, ramo, caja, costal, mochilaCubo, capa, aureola, corona, banda_pres, megafono,
linterna, raqueta.

**Zombis por tipo**: `ACH.c3tipos[tipo] = look | function (z, L)` retoca el look de ese tipo (los de cada nivel lo llenan desde su
módulo, aunque carguen antes que `cuerpos3d.js`). `ACH.c3poses[tipo] = function (p, HB, t, st, inst, z)` agrega su acción propia (declamar, tocar,
lanzar, el ataque del tipo) encima de la animación de zombie, leyendo el estado de `z`.

`ACH.cuerpos3d.stats()` → `{on, models, tris, ms, looks, built}` (modelos dibujados en el último cuadro y su costo).
`P` (en vivo): `on`, `far` (hasta dónde), `td` (texels por px), `outline`, `maxModels` (los más cercanos), `corpses`.
