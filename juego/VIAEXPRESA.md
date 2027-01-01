# ACHORADO — La Vía Expresa (contrato y estado)

## 0. Lo que pidió la dueña (2026-11-29)
- **Un nivel nuevo después de Pueblo Libre** que sea **la Vía Expresa**: una **persecución en auto, a toda velocidad**.
- Alexander va **en una combi**, **tira cosas para atrás y para adelante**, y lo persiguen **zombies manejando mototaxis, otras combis y
  micros grandes**; se les puede disparar.
- Investigar la Vía Expresa: vía rápida con el **bus en el medio**.

**Sobre «después de Pueblo Libre»:** todavía no hay nivel de Pueblo Libre (solo es un distrito del mapa). El nivel quedó **después del
último nivel que existe, San Felipe** (Jesús María, vecino de Pueblo Libre), en el camino al Morro Solar. Para moverlo detrás de un futuro
nivel de Pueblo Libre: cambiar `WIN.next` de ese nivel a `'viaexpresa'` y devolver San Felipe a `'main'` (§2).

**Investigación:** `../diseno/investigacion-viaexpresa.md` (6 datos, cada uno con su fuente).

**Historia:** al vencer al Dr. Guardia, Don Lucho (chofer de combi, ficción) recoge a Alexander y Titina. El laboratorio está en el Morro
Solar: lo más rápido es bajar por el Zanjón hasta Barranco. Al final, el articulado del corredor se sale de su carril (el jefe). Al salir en
Barranco se vuelve al mapa con **Chorrillos** abierto.

## 1. Arquitectura
- **Página propia con motor propio**: `viaexpresa.html` no usa `game.js` (la persecución no es caminar por un mapa de tiles).
  Comparte: `idioma.js` (+ `en.js`, `ja.js`), el audio (`sfx.js`, `musica.js`, `motor.js`), `viaje.js`, `partida.js`, `lienzo.js` y `game.css`.
- `sh build-viaexpresa.sh` → `dist/viaexpresa.html` (mismo `awk` de los otros builds).

| Archivo | Qué hace |
|---|---|
| `js/viaexpresa/arte.js` | `ACH.vx.arte`: todo el pixel art horneado (combi de Don Lucho con Alexander en la puerta, combis/mototaxis/micros zombies, articulado y el jefe, autos, chatarra, zombies, conos, huecos, aceite, cajas, proyectiles, estación) |
| `js/viaexpresa/textos.js` | `ACH.vx.textos`: diálogos, datos (con `dato: n`), avisos |
| `js/viaexpresa/persecucion.js` | `ACH.vx`: el juego entero (pista, física, IA, choques, disparos, jefe, HUD, táctil, estados, viaje, debug) y 4 sonidos propios (`vx.bocina`, `vx.choque`, `vx.boom`, `vx.motor` en loop) |
| `js/viaexpresa/idiomas.js` | Traducciones en/ja (también lo carga `sanfelipe.html` por su botón «A LA VÍA EXPRESA») |
| `css/viaexpresa.css` | HUD: carrocería, turbo, fans, velocímetro, armas, barra de ruta, barra del jefe, globo de diálogo, botones táctiles |

**Ediciones fuera de la carpeta:** `viaje.js` (página y nombre), `partida.js` (NAMES y PAGEOF), `saltos.js` (PROBAR NIVEL),
`cima.js` (tercer nivel de Jesús María; `viaexpresa` también abre Chorrillos), `jesusmaria/nivel.js` (San Felipe → Vía Expresa),
`sanfelipe.html` (carga `idiomas.js`), `tools/smoke-test.js`, `.github/workflows/pages.yml`.

## 2. La pista
Vista de arriba, la pista corre de izquierda a derecha (al sur). 480 × 270: talud y muro arriba, **3 carriles**, sardinel amarillo y negro,
el **corredor de buses** (2 carriles, «SOLO BUS»), sardinel, **3 carriles**, muro y talud. Raspar el muro quita carrocería y saca chispas.
Puentes con letrero verde (orden real, distancias comprimidas; `PUENTES` en `persecucion.js`), cada uno con su **estación** en el centro del
corredor un poco después: una isla con techo que corta el medio del corredor (los buses pasan por los costados; chocarla duele).

| Distancia (px) | Puente | Punto de control |
|---|---|---|
| 0 | (San Felipe, inicio) | `inicio` |
| 2600 | Av. México | |
| 6200 | Av. Canadá | `canada` |
| 10000 | Av. Javier Prado | `javierprado` |
| 13800 | Av. Canaval y Moreyra | `canaval` |
| 17400 | Av. Aramburú | |
| 21400 | Av. Angamos | `angamos` |
| 25600 | Av. Ricardo Palma | `ricardopalma` |
| 30000 | Av. Benavides | `benavides` |
| 34600 | Av. 28 de Julio | |
| 37800 | — el jefe — | `jefe` |

## 3. Controles
| Teclado / mouse | Táctil | Qué hace |
|---|---|---|
| W S / ▲ ▼ | ▲ ▼ | cambiar de carril |
| D / → | ACELERA | más rápido (≈123 km/h); la combi se adelanta en la pantalla |
| A / ← | FRENO | más lento (≈57 km/h): los de atrás se pasan |
| SHIFT | TURBO | ≈160 km/h, gasta la barra de turbo (se recarga sola o con bidones) |
| J (o L) | TIRAR ▶ | dispara/tira el arma elegida para adelante (con ayudita de puntería) |
| K | ◀ TIRAR | tira para atrás |
| clic izquierdo (mantener) | — | tira hacia el mouse |
| 1 2 3 · Q · TAB · rueda | ARMA | **cañón** (∞, v0.20: reemplaza a las piedras) · botellas (explotan en área, 3 de daño) · llantas (ruedan: para atrás frenan a los que vienen pegados) |
| ESPACIO · clic derecho | BOCINA | aparta a **todos** los vehículos (y zombies) y los deja atrás; alcance y enfriamiento según la dificultad (v0.20) |
| ESC / P | II | pausa (SEGUIR · VOLVER AL MAPA) |

## 4. Enemigos y cosas de la pista
| Qué | Vida | Choque | Comportamiento |
|---|---|---|---|
| Mototaxi zombie | 3 | 7 | viene por atrás culebreando; aviso «!» y embestida de costado |
| Combi zombie | 8 | 12 | se pega al costado; el **cobrador** tira piedras (aviso amarillo 0,5 s) |
| Micro | 16 | 18 | por atrás empuja; adelante va lento y **frena de golpe** (luces rojas 0,7 s) |
| Articulado del corredor | 24 | 20 | solo en el corredor, rápido; pasa por los costados de las estaciones |
| Auto abandonado | 4 | 7 | quieto en la pista; se revienta |
| Zombie de a pie | 1 | 2 | cruzan la pista; **se tiran de los puentes** (sombra que crece) |
| Conos, huecos (5 y frena), aceite (patina 1 s) | | | |
| Chatarra | | 8 | queda en la pista al reventar un vehículo: los de atrás se la comen (choque en cadena) |

Cajas: llave (+25 carrocería), botellas (+3), llantas (+2), bidón (turbo lleno), sencillo. Flechitas en los bordes avisan lo que viene
adelante y lo que se acerca por detrás. La dificultad sube con la distancia.

## 5. El jefe: EL ARTICULADO (vida 80)
Un articulado lleno de pasajeros zombies que se sale del corredor. Ataques, todos avisados:
- **Embestida**: la franja rosada en la pista marca por dónde va a pasar (0,85 s) y se tira de costado.
- **Frenazo**: se adelanta, se mete en tu carril, prende las luces rojas y frena en seco.
- **Ventanas**: dos abanicos de 5 piedras (aviso amarillo sobre cada ventana).
- **Pasajeros** (al 66 % y al 33 %): suelta 3 mototaxis y una combi.
Daño: piedra 1, botella 3 (área), llanta 6, chatarra que aplasta 3. Al morir Alexander, se vuelve al punto `jefe` con el jefe completo.
Al vencerlo: explosiones, diálogo final, cartel «¡SALISTE DEL ZANJÓN!» (tiempo, fans, muertes, datos escuchados) → ENTER vuelve al mapa
(se marca `viaexpresa` hecho; Chorrillos abierto). La mochila que llegó de San Felipe vuelve igual, con los fans y muertes sumados.

## 6. Debug
`ACH.debug.vx.{tp(lugar | x), god(), win(), give('botella'|'llanta'|'vida', n), state()}`; `?vx=<punto de control>` en la URL arranca ahí.

## 7. Estado (2026-11-29) y lo que falta
**Hecho:** página, pista con 9 puentes y estaciones, 4 vehículos zombies + autos, zombies que caen de los puentes, 3 armas, bocina, turbo,
jefe con 4 ataques, 7 puntos de control, 6 datos reales, HUD, táctil, en/ja, viaje San Felipe → Vía Expresa → mapa, PROBAR NIVEL, prueba de humo.
**Pendiente:** música propia (hoy suena la persecución de `musica.js`); retrato de Don Lucho; soporte de mando (gamepad); balance fino en táctil.

## Después de Pueblo Libre (2026-11-30)
Ya hay nivel de Pueblo Libre (`PUEBLOLIBRE.md`), así que la Vía Expresa quedó donde se pidió: **San Felipe → Pueblo Libre → Calle Loreto →
Vía Expresa → mapa (Chorrillos abierto)**. Se hizo lo de §0: San Felipe va a `pueblolibre`, la Calle Loreto (`js/pueblolibre/nivel.js`) va a
`viaexpresa`. En el mapa la Vía Expresa es el tercer nivel del distrito Pueblo Libre (`cima.js`: `NIVELES['pueblo-libre']`, `ULTIMO`,
`TRAS.viaexpresa = ['chorrillos']`). La primera línea de Alexander ahora habla del General («el último camión se fue al Morro Solar»).

## v0.20 — Más pasable (pedido de la dueña, 2026-12-04)
«Casi imposible de pasar»: los perseguidores te alcanzaban y te embestían sin parar, y no se entendía cómo sacárselos de encima.
Con un bot de prueba que solo dispara y esquiva, antes: 18 muertes; ahora en Achorado: 0 (Bravazo: 3).

- **El cañón de Don Lucho** (arma 1, reemplaza a las piedras): torreta en el techo que gira hacia donde disparas (J adelante, K atrás,
  mouse). Una combi cae en **2 cañonazos en Papaya y Tranqui, 3 en Achorado, 4 en Bravazo**; mototaxi y auto, uno menos; micro y
  articulado, uno más (salvo en Papaya). Cada impacto **frena** al vehículo (se queda atrás) y le corta la embestida que estaba avisando.
  Al jefe le quita 4 / 3,5 / 3 / 2,5. Sonido propio `vx.canon`.
- **Velocidad:** los perseguidores casi no van más rápido que tú (el exceso para alcanzarte se multiplica por 0,35 / 0,5 / 0,7 / 1) y
  tienen tope de 370 / 390 / 420 px/s (sin tope en Bravazo): **acelerando con D (410) o con turbo los dejas atrás**.
- **Bocina:** a todos los vehículos (mototaxi, combi, micro, articulado), se abren de costado, se frenan y tardan en volver a atacar.
  Enfriamiento 1,6 / 2,2 / 2,8 / 3,5 s, alcance 200 / 180 / 165 / 150 px.
- **Según la dificultad** (`DIFS` en `persecucion.js`, se lee de `ACH.dif` o de `localStorage['achorado.opciones.v1'].dif`):
  daño a la combi ×0,4 / 0,55 / 0,75 / 1; avisos de ataque más largos y ataques más espaciados; menos perseguidores a la vez y más
  espaciados; en Papaya y Tranqui Don Lucho **parcha la carrocería** sola (2,5 y 1,2 por segundo si nadie te toca en 3 s);
  vida del jefe 36 / 48 / 64 / 80 y aviso de su embestida más largo.
- Don Lucho explica el cañón, la bocina y el acelerón en el diálogo de entrada; un recordatorio de la bocina a los 3400 px.
- Debug: `ACH.debug.vx.dif('papaya' | 'tranqui' | 'achorado' | 'bravazo')` cambia la dificultad (se aplica al reaparecer o con `tp`).

## Después: Lince (plan del 2026-12-04)
Pedido: **Vía Expresa → Lince → Chorrillos → San Isidro**. Hoy el final abre Chorrillos en el mapa; con `LINCE.md` (§1–§2) cambia: la radio
de la combi pide una computadora potente para el laboratorio, Don Lucho los lleva a Lince y ENTER viaja a `lince.html` (ya no al mapa).
`TRAS.viaexpresa = ['lince']`. Se hace en la pasada P1 de Lince; mientras tanto, esto sigue como está.

## A pie y al volante (`js/viaexpresa/apie.js`, `ACH.vx.pie`)
- Se empieza a pie junto a la combi de Don Lucho: caminar y **E** para subir.
- **E** manejando frena y baja; a pie, E sube a la combi o a cualquier carro parado. Los malogrados piden una LLAVE (en los cajones de las estaciones).
- A pie, ESPACIO es guitarrazo: al chofer de una mototaxi lo tumba y queda libre. En otro carro no hay cañón (se tiran piedras) y Don Lucho sigue con la combi.
- Con el articulado encima no se baja. Al vencerlo queda un **destino**: cuadrarse en la salida a Barranco, bajar y salir por la escalera.
- Prueba: `mundo-check.js --only=persecucion`.
