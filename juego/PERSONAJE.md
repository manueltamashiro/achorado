# ACHORADO — Personaje: «ARMA A TU ALEXANDER» (contrato)

El jugador escoge cómo se ve Alexander (y Titina). Es solo aspecto: no cambia vida, aliento ni daño, y Alexander sigue siendo
Alexander (los diálogos lo nombran). El aspecto se guarda para todas las páginas y se ve en el juego, en el arte HD, en las
cinemáticas que usan sus sprites y en los retratos de diálogo.

## Dónde se escoge
- **Título ▸ PERSONAJE** (`#ttlLook`, subtítulo «cómo se ve Alexander»): vista `look`. LISTO / ESC vuelven al menú.
- **PARTIDA NUEVA ▸ dificultad ▸ ARMA A TU ALEXANDER**: vista `lookNew`. **¡A LA CALLE!** empieza la partida con la
  dificultad escogida; ESC / ◀ VOLVER regresan a las tarjetas de dificultad.
- Filas: **PIEL · PELO · POLO · SHORT · SANDALIAS · GUITARRA · TITINA**. ←/→ (o ◀ ▶ con el mouse/dedo) cambian; ENTER o clic
  en la fila pasan a la siguiente opción; ↑/↓ escogen fila. Abajo: **AL AZAR · DE SIEMPRE · LISTO / ¡A LA CALLE! · ◀ VOLVER**.
- A la izquierda, el retrato de diálogo y Alexander caminando y dando la vuelta (arte HD si está prendido). Cada cambio se ve al toque.

| Zona | Opciones (id) |
|---|---|
| Piel | canela (de siempre), miel, arena, cafe, cobre, chocolate |
| Pelo | negro (de siempre), castano, cobrizo, rubio («pintado de rubio»), canoso, azul |
| Polo (dos franjas) | rayas (de siempre), blanquirroja, rojinegra, celeste, verdeamarilla, morada, negro, blanco |
| Short | olivo (de siempre), jean, negro, caqui, buzo, rojo |
| Sandalias | cuero (de siempre), negra, azul, roja, verde |
| Guitarra | madera (de siempre), oscura («nogal»), roja, negra, celeste, amarilla |
| Titina | gris (de siempre), blanca, cafe, negra |

Solo colores: el corte de pelo y la ropa tienen la misma forma (un peinado distinto pide redibujar todas las poses y los retratos).

## Cómo funciona (`js/engine/aspecto.js` → `ACH.aspecto`)
- Los sprites se hornean como siempre, con la paleta `P` de `js/sprites.js`. Después se **recolorean por zonas**: cada zona tiene un
  color base y sus tonos (`ZON_SPR`, y `ZON_RET` para la paleta `C` de los retratos). El color nuevo reemplaza al base y cada tono se
  corre la misma diferencia de luz (escalada según lo claro u oscuro del color nuevo), así la rampa de sombras se mantiene.
- Cada lienzo guarda su copia original (`__aspecto0`): se puede cambiar de aspecto las veces que sea. Con el aspecto de siempre no se
  toca ningún píxel.
- **Qué lienzos**: los que `hd.js` marca `alex.*` / `titina.*` (llegan por `onTag`, también los perezosos: cajón, inflables, barra,
  helado…), los árboles `ACH.sprites.alex` / `ACH.sprites.titina` al cargar la página (páginas sin HD) y los retratos de Alexander y
  Titina (`retratos.js` llama `retrato()` al hornear cada cara). Un lienzo armado después a partir de uno ya recoloreado se
  normaliza primero (color nuevo → original).
- **Arte HD**: `hd.js` `read()` lee la copia original (los pintores de `hd-callao.js` encuentran cara, polo, short… por sus colores
  de siempre) y, antes del «retro», `hdPaint(tk)` corre los tonos HD: la zona de cada píxel HD es la del píxel 1× de abajo. Los
  píxeles HD muy distintos del color de su zona (blanco del ojo, boca, luz de borde fría) se dejan como están.
- Al cambiar: se recolorean todos (≈1 200 lienzos, ~50 ms en escritorio), se vacía el atlas HD (`ACH.hd.clear()`), se actualiza la
  copia de respaldo de `lienzo.js` y se avisa a `on(fn)` (el ícono de Titina del HUD, las filas de la pantalla).
- Guardado: `localStorage['achorado.personaje.v1'] = {v:1, piel, pelo, polo, short, sandalia, guitarra, titina}`. Sin
  almacenamiento vive en memoria. `?look=0` lo apaga (QA: todo como siempre).

API: `ACH.aspecto = { OPC, ORDEN, DEF, get(), set(look, {save}), random(), isDefault(), colors(), swatch(zona, id), on(fn),
track(c), trackTree(root), retrato(c, quien), pristine(c), hdPaint(tk), onTag(c, key), sweep(), stats() }`.
Pantalla: `ACH.personaje = { render(host, ctx), key(code, row), step(zona, d) }` (la llama `partida.js`).
Debug: `ACH.debug.aspecto.set({...})`, `.random()`, `.reset()`, `.stats()`.

## Archivos
| Archivo | Qué |
|---|---|
| `js/engine/aspecto.js` | opciones, guardado y recoloreo (todas las páginas del juego, justo después de `js/sprites.js`) |
| `js/engine/personaje.js`, `css/personaje.css` | la pantalla (solo `index.html`) |
| `js/engine/partida.js` | vistas `look` / `lookNew`, fila PERSONAJE del menú, teclado |
| `js/sprites/hd.js` | `read()` con la copia original, `hdPaint` antes del retro, `onTag` al marcar |
| `js/sprites/retratos.js` | `retrato()` al hornear cada cara |
| `js/engine/hud.js` | el ícono de Titina se redibuja al cambiar |
| `js/idiomas/personaje.js` (+ dos claves en `en.js` / `ja.js`) | inglés y japonés |

## Lo que no sigue el aspecto (todavía)
- Cinemáticas con arte propio de Alexander: la caída en ala delta y el aterrizaje en Chorrillos (`costaverde/arte-caida.js`,
  `chorrillos.js`), la despedida de Barranco dibujada a mano (`barranco/final.js`) y el muñequito del mapa de Lima (`sprites/cine.js`).
- Objetos de madera que Alexander carga en la mano junto a la guitarra (el cajón de Barranco) toman el color de la guitarra.
- Se escoge solo desde el título de `index.html` (no desde la pausa).
