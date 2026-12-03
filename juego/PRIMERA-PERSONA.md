# ACHORADO — Vista en primera persona (contrato)

Pedido del usuario (2026-12-02): una vista nueva, **solo para el primer nivel** (la Av. Gambetta, Callao), en la que la cámara
pasa a los ojos de Alexander, **con la misma fidelidad** que la vista de arriba. Es una opción: la vista de arriba sigue siendo la
de siempre.

**Todos los niveles (pedido 2026-12-03: «implementa la vista isométrica en todos los otros niveles y también la primera persona»).**
Ahora funciona en todo nivel con mundo de calles: la Gambetta y el Cerro (`index.html`), Miraflores, la Costa Verde, Barranco, Jesús
María, San Felipe, Pueblo Libre y Loreto (todas esas páginas cargan `primera.js`). Lo que cambió está en «Todos los niveles», al final.

## Cómo se prende
- **J** en el juego (también en la pausa y en el título). `KeyJ` quedó reservada en `input.js` (no se puede remapear encima).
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
| clic derecho (mantener y soltar) | resortera / molotov, apuntando a la mira: mantener tensa (barrita bajo la mira; amarilla = alcance máximo), soltar tira. Mirar más abajo acerca el punto apuntado |
| clic del medio · Y | quite (en la vista de arriba el quite es el clic derecho; aquí el clic derecho es la resortera) |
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
- **Encima** (2D): la mano derecha con la guitarra como garrote (color de `aspecto.js`, rajaduras según el estado de la guitarra,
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
