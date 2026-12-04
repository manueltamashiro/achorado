# ACHORADO — Jesús María (contrato y estado)

## 0. Lo que pidió la dueña (2026-11-28)
- **Cuándo:** un nivel nuevo **después de Barranco**.
- **Dos subniveles:**
  1. el **Colegio San Antonio de Padua** y la **feria / mercado de Jesús María** (productores y cachina);
  2. los **condominios de San Felipe** (las torres) y la **Clínica San Felipe**.

**Investigación:** `../diseno/investigacion-jesusmaria.md` (cada dato con su fuente). **Ningún dato presentado como real es inventado.**
Lo que no se encontró (fecha de fundación del colegio y de la clínica, un mercado de pulgas fijo en Jesús María) no se dice.

**Historia (ficción del juego):** en Barranco, Don Jaranón recuerda que las neveras de los de bata blanca decían «JESÚS MARÍA».
Alexander se desvía antes de ir al Morro Solar: la casera de la feria los vio salir de la Clínica San Felipe; en la clínica, la
enfermera cuenta que eran médicos voluntarios que se llevaron muestras; el jefe de guardia (ya zombie) dice que hay un laboratorio
en el Morro Solar. **Chorrillos** se abre al terminar Jesús María. Las pistas del diario son `cura-10`, `cura-11`, `cura-12`.
La clínica sale **bien parada** (sus médicos trabajaban contra la plaga); nada de chistes con temas sensibles reales.

## 1. Arquitectura
- **Dos páginas**, como Miraflores (Kennedy + Costa Verde): `jesusmaria.html` (subnivel 1) y `sanfelipe.html` (subnivel 2).
  Cada una pone `window.ACH_JM_SUB = 1 | 2` en un `<script>` en línea antes de `js/jesusmaria/nivel.js`.
- `sh build-jesusmaria.sh` → `dist/jesusmaria.html` y `dist/sanfelipe.html` (mismo `awk` de los otros builds).
- Scripts: la lista de `barranco.html` con estos cambios: `js/jesusmaria/nivel.js` primero; `js/jesusmaria/arte.js` después del arte;
  `js/miraflores/rock.js` en lugar de `criolla.js` (v0.18: con el nivel `jesusmaria` / `sanfelipe` toca su propio rock and roll lento, ver «Música»); `js/jesusmaria/mundo.js` en lugar del mundo de Barranco;
  al final `js/jesusmaria/zombis.js`, `vecinos.js`, `jefe.js`. Se quedan `js/barranco/objetos.js` (cajón y botellas que Alexander
  trae en la mochila), `arte-personajes.js`, `sfx-br.js`, `voces-br.js` y lo de Miraflores/Costa Verde, como en Barranco.
- `ACH.jm` es el mismo objeto que `ACH.br`, `ACH.cv` y `ACH.mira` (así corren `objetos.js`, `juguetes.js`, `inflables.js`).
  Da un reloj de compás interno (`beat`, `onTime`) para el cajón y la melodía 6.
- Ids de nivel: `jesusmaria` y `sanfelipe` (`ACH.nivel.id`, `ACH.viaje.PAGES`, `partida.js` PAGEOF). Banderas: `jesusmaria.*`, `sanfelipe.*`.

| Archivo | Qué hace |
|---|---|
| `js/jesusmaria/nivel.js` | `ACH.nivel`, `ACH.jm`, título/intro, hora (sub 1 mañana; sub 2 tarde → noche en la clínica), objetivo, cartel y viaje, debug |
| `js/jesusmaria/mundo.js` | Los dos mapas (`ACH.world`, misma forma que Barranco), lugares, puntos de control, arena del jefe, corral sellado |
| `js/jesusmaria/arte.js` | Tiles, props, lotes (colegio, capilla, torres, bloques, clínica, casas y tiendas), sobrevivientes, jefes, íconos |
| `js/jesusmaria/zombis.js` | Zombies nuevos y su aparición |
| `js/jesusmaria/vecinos.js` | Sobrevivientes con datos reales, menú, diario, tiendas y comidas nuevas |
| `js/jesusmaria/jefe.js` | Los dos jefes (un motor, dos fichas) |
| `js/engine/tirables.js` | (motor, todas las páginas) Bicis, carretillas, carritos, sillas de ruedas, camillas y pupitres que se agarran con E y se tiran con F |

**Ediciones fuera de la carpeta** (mínimas): `viaje.js` (páginas y nombres), `partida.js` (PAGEOF y punto de control), `saltos.js` (PROBAR NIVEL),
`cima.js` (distrito `jesus-maria` con 2 niveles; Barranco abre Jesús María; San Felipe abre Chorrillos), `barranco/nivel.js`
(al ganar: ENTER va directo a `jesusmaria.html`, como Costa Verde → Barranco), `barranco/final.js` (2 líneas: las neveras decían «Jesús María»),
`tools/smoke-test.js` y `.github/workflows/pages.yml`.

## 2. Los mapas (orden real compactado; trazado de calles del juego)
### Subnivel 1 — 150 × 64 tiles
Jr. Estados Unidos (inicio, oeste) → **portón del colegio** → patio con losa deportiva, pabellones y la **Parroquia San Antonio de Padua**
(concreto brutalista de Roberto Wakeham, 1967, vitrales de Winternitz, escultura en el atrio; Fray Timoteo) → puerta del fondo →
**Av. Horacio Urteaga** → el **Mercado San José** (real: entre Arnaldo Márquez, República Dominicana y Horacio Urteaga), dibujado como un
mercado limeño típico: edificio techado con calamina y tragaluces (el techo se aparta al entrar), **puestos fijos numerados en filas con
pasadizos angostos** (frutas, verduras, papas, carnes, pollos, pescado, abarrotes, flores, plásticos, cachina, ropa; algunos con la persiana
bajada), un pasadizo principal más ancho, la **galería de tienditas** al norte (cachina, ropa, celulares, zapatería, discos, relojería…), la
zona de jugos y menú, y puertas a Urteaga, al sur y al **patio de carga** del este → reja con una sola entrada → la **plaza de la Reina de la
Feria** (jefa). Al norte del mercado, el Jr. República Dominicana.
Puntos de control: inicio · patio · mercado · jefe.

### Subnivel 2 — 160 × 70 tiles
**Residencial San Felipe** (rehecha el 2026-11-28 según ArchDaily «Architecture Classics» y la revista Limaq): **4 torres de ~14 pisos en H**
(dos alas y un núcleo retirado con la escalera vidriada; «fachada libre» de ventanas corridas; planta libre sobre columnas), puestas
simétricamente alrededor de la plaza central **El Ágora** (losas con borde y cruz de ladrillo, palmeras, maceteros, bancas, faroles), con
**pasarelas elevadas** a lo largo del Ágora que unen las torres de cada lado (se pasa por debajo; capa alta). Al oeste y al este, **bloques de
4 pisos con dúplex** (corredor cada dos pisos y escalera al costado); al norte y al sur, **casas en fila de 2 pisos** con jardincito. Bulevar con
faroles, bancas y arbolitos; jardines con ficus, molles, flores y setos; **parque infantil** (columpios, tobogán); la **pista ovalada del viejo
hipódromo** al suroeste, con su rótulo. Luego la **Av. Gregorio Escobedo** (postes de alumbrado, cebras) → la **Clínica San Felipe** → el patio
de emergencia (jefe). Se hace de noche al llegar a la clínica.
Puntos de control: inicio · torres · avenida · jefe.

**Arte de la segunda pasada:** `js/jesusmaria/arte-ciudad.js` (torre en H, dúplex, casas en fila, casas limeñas con balcones/rejas/toldos/tanques,
faroles, postes, bancas, setos, maceteros, flores, palmeras, juegos, kiosko, asta con la bandera, pasto con flores, losas del Ágora, sardineles).
En el subnivel 1 se llenaron de edificios las manzanas al norte del colegio, al norte de la feria y al oeste del colegio; postes de alumbrado y
kioskos en el jirón; cebras; faroles, palmeras, flores y bancas alrededor de la feria; asta, maceteros y faroles en el patio del colegio.
**Tercera pasada (pedido 2026-12-04: «el colegio se ve vacío; la plaza de la jefa, oscura y sin nada»):** en el colegio, juegos de la
primaria (columpio, tobogán, sube y baja) junto al pabellón de primaria, un cafetín (kiosko de golosinas) con mesas, bancas junto a la
cancha, dos bustos, parterres de flores, más macetas, tachos y otra pizarra. La **plaza de la Reina de la Feria** tiene piso propio (losas
claras con borde, cruz y medallón de ladrillo, `a`/`b`) y feria en los bordes: toldos y puestos al norte y al sur, la **tarima** de la Reina
con dos mástiles al este, carretas de emoliente y anticuchos, jabas apiladas, neveras, letreros y faroles de globo (de noche alumbran).
El centro queda libre para la pelea. Los props de `mundo.js` aceptan además `lift` y `sortDy`.

## 3. Zombies
| Tipo | Dónde | Comportamiento |
|---|---|---|
| `escolar` (de siempre) | patio del colegio | grupos de 3, rápidos |
| `jm_profesor` | colegio | tira **tizas** a distancia (aviso 0.45 s) |
| `jm_casera` | feria | tira **tomates**; el tomate deja una mancha que frena (×0.8) |
| `jm_cargador` | feria, Urteaga | con su saco: aviso y **embestida** en línea; si choca, queda aturdido |
| `jm_vecino` | residencial | bata y ruleros; rápido de cerca |
| `jm_jockey` | la pista del viejo hipódromo | muy rápido, poca vida |
| `jm_enfermero` | clínica | **cura** +0.5 de vida a los zombies cercanos cada 2 s (tumbarlo primero) |
| `jm_paciente` | clínica, avenida | lento, duro (vida 5), casi no lo empuja el golpe |

## 4. Sobrevivientes y datos (todos de la investigación)
| Subnivel | Quién | Dónde | Datos | Tienda |
|---|---|---|---|---|
| 1 | **Fray Timoteo** | frente a la parroquia | 7 (colegio, San Antonio, creación del distrito, la parroquia de Wakeham) | — |
| 1 | **Doña Etelvina**, casera | Mercado San José, pasadizo de las frutas | 6 (el Mercado San José, papa, frutas nativas) | mandarina 1, jugo surtido 3, papa rellena 3, choclo con queso 3 |
| 1 | **Don Pancho**, cachinero | galería del mercado | 6 (Campo de Marte, hipódromo de Santa Beatriz, límites, ley) | cuerdas 2, curitas 2, piedras 1, botella 1, gaseosa 2 |
| 2 | **Don Aurelio** | junto a la pista ovalada | 6 (Hipódromo de San Felipe) | — |
| 2 | **Doña Gladys**, portera | Torre 3 | 6 (Residencial San Felipe) | papa rellena 3, pan con chicharrón 3, gaseosa 2, mandarina 1 |
| 2 | **Enfermera Marisol** | hall de la clínica | 4 (la clínica) | suero 4, curitas 2, agua 1, emoliente 2 |

Menú **CUÉNTAME DE JESÚS MARÍA / COMPRAR / CHAU**; +5 XP por dato; diario `jm-dato-<id>-<n>`; regalito al oír todos los de un vecino.
Comidas nuevas: `mandarina` (+15), `jugoSurtido` (+25 y aliento), `papaRellena` (+30), `suero` (+40 y aliento). Las jabas rotas sueltan mandarinas.

### 4.1 Cosas que se agarran y se tiran (`js/engine/tirables.js`, en todos los niveles)
Mismo mecanismo que la tele y los cargables de Miraflores: **E** agarra el objeto del mapa (va sobre la cabeza, Alexander camina más lento
y no corre), **mantener F** carga el tiro (arco punteado, círculo de caída y barra de carga), **soltar F** lo tira hacia el mouse
(táctil: hacia donde mira). Al caer: daño en área a los zombies y al jefe; tres o más de un golpe = «¡CHUZA!».

| Objeto | Dónde | Daño zombie / jefe | Radio | Tiros | Extra |
|---|---|---|---|---|---|
| Bicicleta | portón y patio del colegio, Urteaga, plaza de la jefa; al pie de las torres, avenida | 2.5 / 4 | 22 | 2 | queda chatarra |
| Carretilla | feria (y 2 en la plaza de la jefa) | 3 / 5 | 24 | 2 | al 1.er golpe se le caen 2 mandarinas |
| Carrito de compras | feria, bloques de la residencial, patio de emergencia | 2 / 4 | 20 | 3 | rueda 60 px al caer |
| Silla de ruedas | clínica y patio de emergencia | 2 / 4 | 20 | 3 | rueda 50 px |
| Camilla | clínica y patio de emergencia | 3.5 / 6 | 30 | 1 | pesada (65 % de velocidad) |
| Pupitre | aulas del colegio | 2 / 3 | 18 | 1 | se parte en tablas |

Ids de arma propios (`tir_bici`, `tir_carretilla`, `tir_carrito`, `tir_sillaRuedas`, `tir_camilla`, `tir_pupitre`): **no** reemplazan los
`bici`, `carretilla` y `silla` que ya trae `armas.js` (los que se empujan y se patean).

**Los otros niveles** (Gambetta, Cerro, Miraflores, Costa Verde, Barranco) cargan el mismo archivo, que reparte 9–12 tirables por la ruta
(junto a donde arrancan los zombies, los lugares y los puntos de control), en sitios con aire alrededor, lejos del inicio, sin agua ni el
Puente de los Suspiros. Mezcla por nivel en `MEZCLA`: Gambetta bicis/carretillas/carritos · Cerro carretillas y bicis · Miraflores y Costa Verde
bicis y carritos · Barranco carritos y carretillas (sus bicis y motos sueltas las pone `js/barranco/refuerzos.js` con las armas de siempre). Sillas de ruedas, camillas y pupitres solo existen en Jesús María (su arte es de `arte.js`).
Contra el jefe pegan por `ACH.nivel.onProjectile` donde la página tiene nivel (no en la Gambetta ni en el Cerro).

Debug: `ACH.debug.tirar(id)` pone uno a los pies de Alexander; `ACH.debug.tirables()` cuenta los del mapa (y cuántos repartió) y los sueltos.

## 5. Jefes (`jefe.js`)
- **Doña Caserita, la Reina de la Feria** (vida 34): abanico de 5 frutas, embestida con la carretilla (si choca con la reja queda
  **mareada**: daño ×1.5), golpe de balanza (onda), llama caseras y cargadores al 66 % y al 33 %. Al vencerla: pista `cura-10`.
- **El Dr. Guardia, jefe de guardia** (vida 40): 3 jeringas, embestida con camilla, **anestesia** (onda que ralentiza ×0.6),
  llama pacientes y un enfermero al 66 % y al 33 %. Al vencerlo: pista `cura-12`, se abre Chorrillos en el mapa.
- Todo ataque se avisa antes en el piso. La reja de la arena se cierra al entrar; si Alexander muere, el jefe vuelve a vida completa y la reja se abre.

## 6. Debug
`ACH.debug.jm.{tp(lugar), skip('jefe'|'final'), god(), give(id, n), hora(t), routeCheck(), spawnCheck(), state()}`,
`ACH.debug.jm.vecinos.{tp, talk, shop, state}`, `ACH.debug.jm.jefe.{start, win, hp(n), state}`, y `?jm=jefe` / `?jm=<lugar>` en la URL.

## 7. Estado (2026-11-28) y lo que falta
**Hecho:** las dos páginas, los dos mapas, arte provisorio-final propio (todo horneado), 7 zombies nuevos, 6 sobrevivientes con 34 datos
reales, 4 tiendas, 4 comidas, 2 jefes, cartel, viaje Barranco → Jesús María → San Felipe → mapa (Chorrillos abierto), PROBAR NIVEL,
`routeCheck` y `spawnCheck` limpios en los dos, prueba de humo sin errores.

**Música (v0.18):** rock and roll lento y suave, en `js/miraflores/rock.js` (piezas `jm.*`, se eligen cuando `ACH.audio.setLevel('jesusmaria' | 'sanfelipe')`,
que llama `nivel.js` en cada `reset`). `explore` «Slow del Campo de Marte» (66 bpm, 12/8, Do mayor: piano en tresillos, escobillas, guitarra limpia con trémolo,
saxo y coro «uuh» con la intensidad) · `chase` «Shuffle de la Salaverry» (124 bpm con swing, blues de 12 compases en Do) · `horde` «Medianoche en Jesús María»
(84 bpm, 12/8, La menor, palillos, órgano y saxo grave). Muerte y victoria: las de Miraflores.

**Pendiente (siguientes pasadas):**
- Sonidos propios (`jm.tiza`, `jm.tomate`, `jm.cura`, `boss.*` hoy son silencio o genéricos).
- **Cinemática** de llegada (hoy: diálogo con retrato); retratos de los sobrevivientes y de la jefa del subnivel 1.
  (La de final de San Felipe ya está: `js/cine/despedida.js`, ficha `guardia`; ver §8.)
- Pulido de arte: poses propias de los zombies (hoy son caminantes teñidos), animación de los jefes, versión de noche de los letreros.
- Balance de los jefes con un bot (como el de Jaranón) y prueba en táctil.
- Traducciones (en/ja) de los textos nuevos (IDIOMAS.md).

## 8. Despedida del Dr. Guardia (2026-11-29)
Al vencer al Dr. Guardia (subnivel 2), `jefe.js` llama a `ACH.despedida.play('guardia', { lines: FICHA.fin, onEnd })` en lugar de `JM.talk`
(sin `despedida.js`, el diálogo de siempre). Montaje de ~13,6 s: el patio de emergencia de noche, el doctor se sienta en una camilla y
Alexander entra · contraplano con los dos retratos · la vista al Morro Solar con su cruz y la luz verde de la cura · el diálogo `fin` sobre
el plano general · salida (el doctor descansa, Alexander se va). El doctor tiene retrato propio (`drguardia`). Clave `achorado.cine.sanfelipe.v1`.

## 9. Después de San Felipe viene Pueblo Libre (2026-11-30)
El Dr. Guardia ahora dice que los voluntarios pasaron por **Pueblo Libre** antes del Morro (alcohol puro de la bodega de los Queirolo):
líneas nuevas en `jefe.js` (`fin`, `cura-12`) y en `despedida.js` (ficha `guardia`). Al ganar San Felipe, ENTER va a `pueblolibre.html`;
en el mapa, San Felipe abre Pueblo Libre; Chorrillos se abre al salir de la Vía Expresa (que va después de la Calle Loreto). Ver `PUEBLOLIBRE.md`.
