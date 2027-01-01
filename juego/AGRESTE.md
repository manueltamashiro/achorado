# AGRESTE — el dibujo realista (primera persona y 3D)

La vista en primera persona (tecla J, `PRIMERA-PERSONA.md`) se dibuja con el motor WebGL de la vista 3D (`ISO3D.md`) y tiene la imagen, la
interfaz y el ritmo de un juego de supervivencia moderno. La referencia es *Sons of the Forest*: naturaleza que se come todo, luz baja, niebla,
casi nada en pantalla, sigilo. No usa nada de ese juego: las mallas, texturas, íconos y textos son propios y salen del código.

| Archivo | Qué hace |
|---|---|
| `js/engine/agreste.js` → `ACH.agreste` | el dibujo: cielo, sol y sombras, niebla, maleza, manos, posproceso, cámara |
| `js/engine/optica.js` → `ACH.optica` | la luz y la cámara: luz rebotada, aire con luz, reflejos, antialias temporal, exposición, película (sección «La óptica») |
| `js/engine/agreste-ui.js` → `ACH.agrUI` | tema, HUD, sigilo, teclas de esta vista, la calle en vivo detrás del título |
| `js/engine/gente3d.js` → `ACH.gente3d` | las personas esculpidas (sección «Las personas») |
| `css/agreste.css` | el tema (solo con `<html class="agr">`) |
| `js/idiomas/agreste.js` | textos en inglés y japonés |
| `js/engine/iso3d.js` | `fpFrame(G, cam)`: arma el cuadro (mundo, personajes, objetos) y le pasa la lista a `ACH.agreste.draw` |
| `js/engine/primera.js` | mouse, giro, puntería; si `agreste` no puede dibujar, su raycaster de siempre |

## Cuándo se ve

- Todos los niveles de calles, en las dos vistas: primera persona y 3D (sección «La vista 3D»).
  En celular la 3D sigue como siempre: ahí el dibujo realista es solo el de primera persona.
- **En la primera persona** (la vista de siempre) se usa solo si el equipo puede (`fit()` en `agreste.js`): hay tarjeta gráfica, en computadora
  y también en celular o tableta. Sin aceleración, o en un celular con menos de 3 GB, dibuja el raycaster. `?vista=1p` o `?realista=1` lo piden igual.
- Con GRÁFICOS: CLÁSICO **escogido por el jugador** (la bajada automática de `postfx.js` no cuenta, salvo en el celular), sin WebGL o sin `OES_standard_derivatives`, sigue el raycaster.

## Calidad

Vale para las dos vistas: la 3D usa los mismos escalones, el mismo dibujo «HD» y las mismas mallas (sin la capa de pasto fino, que de lejos no se ve).

**Dibujo «HD»** (`hdTex()`, en el sombreador). El arte del mundo es pixel art a 16 px por metro; de cerca eran cuadraditos. Se lee como un dibujo de
vectores, por píxel de pantalla y sin texturas más grandes: de cerca, xBR (bordes, letras y rayas con curvas nítidas a cualquier distancia; en el
celular, una versión de 9 muestras); de refilón, 8 muestras a lo largo del estirón del texel. Pide `CAM.hd`; `iso3d.js` pone el filtro lineal y el
tamaño de la textura (`texHD()`). Además: relieve sacado del dibujo (`P.relief`), ladrillos donde se cayó el revoque, reflejo del cielo en los vidrios.

**Mallas**: los objetos salen con piel lisa (`inflateSmooth()` de `modelos3d.js`; `P.smooth = 0` vuelve a los cubitos) y los árboles llevan hojas
sueltas (`LEAVES` en `paisaje3d.js`).

**Escalones** (`TIERS` en `agreste.js`; `pace()` mira el tiempo entre cuadros):

| | computadora (9) | celular (7) |
|---|---|---|
| más alto | resolución ×1,5 (supermuestreo), sombras 4096², pasto fino | ×1, sombras 2048², oclusión |
| de entrada (2) | ×1, sombras 2048², pasto fino | ×0,72, sombras 1024² |
| más bajo | ×0,42, sin sombras ni HD | ×0,36, sin sombras ni HD |
| antialias temporal (`taa`) | escalones 0 a 6 | 0 a 3 |
| aire con luz (`vol`) | 0 a 4 | 0 y 1 |
| reflejos en lo mojado (`ssr`) | 0 a 3 | no |

- La meta es 60 cuadros por segundo: **baja** con más de 18.4 ms de promedio (en ULTRA, 23) y **sube** tras 6 s sobrados (menos de 17.4 ms y, si la tarjeta deja medir, menos de 10 ms suyos). Si la subida no aguanta, vuelve y ese escalón queda vedado; máximo tres intentos.
- Si cuatro bajadas seguidas no mejoran el ritmo (pantalla a 30 Hz, ahorro de batería, procesador), devuelve la calidad y se acostumbra a ese ritmo.
- Lo que se ahorra siempre, sin que se note: no se dibuja lo que cae fuera del campo de la cámara (`costados`) ni de la caja del sol (`caja`); el mapa de sombras lejano se guarda y se rehace al moverse o cada 20 cuadros; el cielo va después de los edificios; las capas pegadas al suelo se repintan cuadro por medio y, vacías, no se suben (`testigo`, iso3d.js); del atlas solo suben las filas usadas; los sprites sueltos se vuelven a leer cada 5 cuadros (`dueno`, modelos3d.js); los choques miran solo los props de su casilla (`js/engine/cerca.js`).
- El escalón pasa al distrito siguiente (`sessionStorage['ach.agreste.q']`).
- **Según la tarjeta** (`gpuClass()`, del nombre que da `WEBGL_debug_renderer_info`; `?gpu=fuerte|media|base` lo fuerza): en una computadora sin escalón
  guardado, una tarjeta fuerte (Apple M2 en adelante y los M1 Pro/Max/Ultra, RTX, GTX 1060+, Radeon RX/Pro, Arc) empieza en el escalón 0 y una media
  (Apple M1, Iris, otras Radeon y GeForce) en el 1; lo demás en el 2. Después manda `pace()`, como siempre. `stats().gpuClass` dice qué clase vio (`stats().gpu` es el tiempo de la tarjeta, WebGL 2).
- Si en el último escalón siguen pasando de 62 ms (7 s; 25 s mientras se esculpe gente; nunca con `?realista=1`), se apaga y lo recuerda **una semana** (`achorado.agreste.lento` = fecha) o hasta que el jugador vuelva
  a escoger la primera persona: queda el raycaster.
- **GRÁFICOS**: AUTO (lo de arriba) → ULTRA (empieza en el más alto; solo baja si pasa de 40 ms) → ALTO (como AUTO) → MEDIO (no pasa del 3) → CLÁSICO.
- `ACH.agreste.P.auto = false` congela la calidad; `ACH.agreste.tier(n)` pone un escalón; `stats().log` cuenta los cambios y por qué.

## Celular

- **Mirar**: arrastrar por el lado derecho (también desde GUITARRAZO: pega y gira con el mismo dedo). `ACH.agrUI.P.touchX/touchY` = sensibilidad.
- **Joystick**: camina en todas las direcciones, también de costado (en el raycaster, como siempre).
- **AGACHAR** solo existe en esta vista. SALTAR lo pone de pie; correr también. Corriendo, el mismo botón es la barrida (`ESGRIMA.md`). GUARDIA se mantiene; con GUITARRAZO, estocada.
- **Resortera**: mantener el botón carga, arrastrar apunta con la mirada, soltar tira. Un toque corto cambia de arma.
- **Personas**: las de `gente3d.js` salen con celdas más grandes (una cuarta parte menos de vértices) y dos Workers.
- El tema `agr` tiene su sección «CELULAR» en `css/agreste.css`: botones en arco bajo el pulgar, signos vitales arriba a la izquierda, GPS chico a la derecha.

## El cuadro

1. **Sombras**: mapa de profundidad de 2048² (4096² en los escalones altos) desde el sol (o la luna), alrededor de Alexander y pegado a los texeles. Alexander también da sombra.
   **Sombras lejanas** (v0.21, en primera persona y escalones con sombras altas): un segundo mapa de 2048² que cubre `P.shadowFar` px (1900) hacia donde
   mira la cámara, con edificios, árboles y lo alto (unidad 9, `farPass()`; se apaga con 10 unidades de textura o menos); pasado el borde del mapa de cerca, `shadowAt` se funde con `farSh()`. `P.shadowFar = 0` lo apaga.
2. **Cielo**: sol, nubes, cerros en capas, luna, estrellas, casitas prendidas. `ACH.noche.t` lleva de la tarde al ocaso y a la noche (`KEYS`).
3. **Mundo**: las mallas y texturas de iso3d con otro sombreador: relieve de cerca, chorreras, revoque caído, musgo al pie, grietas, tierra, charcos.
4. **Personajes y objetos**: las personas de `gente3d.js` («Las personas»); animales, autos y objetos, los modelos lisos. `zom: true` en la lista = piel cadavérica, venas y mugre.
5. **Maleza**: sale del color del suelo horneado (`world(info)`: 0 asfalto, 1 vereda, 2 pasto, 3 tierra, 4 agua), en pedazos de 192 px que se arman al
   acercarse. Se mueve con el viento y se abre al pasar. Enredaderas en las fachadas.
6. **Manos** (esculpidas con `ACH.gente3d.sculpt`): la guitarra (con sus rajaduras según el estado), lo que lleve en la mano, la linterna o un encendedor al oscurecer, Titina en el hombro.
   Van en la franja de profundidad 0..0,06: nunca se meten en una pared.
7. **Óptica** (`optica.js`, sección «La óptica»): luz rebotada y oclusión, aire con luz, reflejos, antialias temporal, resplandor, exposición, curva de cine, grano, viñeta.
   «Calma» quita el grano y suaviza los movimientos de cámara.

Los programas de GL son propios: `X.swap()` los pone durante el cuadro y devuelve los de iso3d al final.

## La óptica

Todo el cuadro se calcula en **luz lineal** y con rango alto (`RGBA16F`; si la tarjeta no puede, 8 bits con raíz cuadrada: `OUT()`/`DEC()` y `#define HDR`).
Los colores de `KEYS` están en luz lineal. Lo que todos los sombreadores comparten está en `ACH.optica.LIB`: ruido, brillo GGX, cielo reflejado.

| Paso | Tamaño | Qué hace |
|---|---|---|
| materiales (`mats`) | una vez, al empezar | asfalto, concreto, tierra, ladrillo, tarrajeo y metal: tono, altura y aspereza (o máscara) hechos en la tarjeta y repetidos sin costura (sección «Superficies») |
| sombras (`shadowAt`) | en cada píxel | nítidas junto al objeto, borrosas lejos (`ACH.agreste.P.shadowSoft` = penumbra por px de distancia) |
| luz rebotada + oclusión | ½ | la pared rosada tiñe la vereda; rincones oscuros (`P.gi`, `P.giR`, `P.ao`) |
| aire con luz | ¼ | rayos de sol entre edificios, conos de los postes y de la linterna (`P.vol`, `P.lampAir`) |
| reflejos | completo | pista mojada, charcos y vidrios reflejan lo que está en pantalla (`P.ssr`); lo que falta lo pone el cielo |
| antialias temporal | completo | cada cuadro se corre medio píxel y se junta con los anteriores (`P.taa`); sin él, FXAA |
| resplandor | 5 niveles | `P.bloom` |
| ojo | 1×1 | se acostumbra a lo claro y a lo oscuro (`P.key`, `P.adapt`, `P.speed`) |
| película | completo | curva ACES, nitidez, grano, viñeta, borde de color (`P.expo`, `P.sharp`, `P.sat`, `P.grain`, `P.vign`, `P.ca`) |

- **El alfa del color no es transparencia**: guarda 1 − reflejo, para los reflejos. Todo lo que se dibuje con mezcla lleva `gl.colorMask(true, true, true, false)`.
- `draw()` corre `C.mvp` para el antialias y lo devuelve al final. Las manos (profundidad menor a 0,061) no se buscan en el cuadro anterior.
- Un salto de cámara (teletransporte, corte) se detecta solo y olvida los cuadros anteriores; `ACH.optica.reset()` lo hace a mano.
- `ACH.optica.P.dbg`: 1 oclusión, 2 luz rebotada, 3 aire, 4 sin antialias temporal. `ACH.optica.stats()`: qué está prendido y a qué resolución.
- **Fachadas**: ventanas, marcos, balcones, toldos y persianas son geometría (`ISO3D.md`, «Fachadas con volumen»).

## Superficies

De cerca, las paredes y la pista no se quedan en el pixel art de 16 px por metro: `ACH.optica.mats()` hornea una vez, en la tarjeta, seis
texturas de material que se repiten sin costura (1024², 512² en el celular; rg = relieve, b = tono, a = aspereza o máscara):

| | material | escala en el mundo | a |
|---|---|---|---|
| 0 | asfalto: piedritas, desgaste, grietas selladas con brea (negras, lisas, brillan con el sol) | 58 px | aspereza |
| 1 | concreto | 52–60 px | aspereza |
| 2 | tierra | 50 px | aspereza |
| 3 | ladrillo: 4 × 16 hiladas de 24 × 9 cm, juntas de 1 cm, cantos gastados, desportilladuras, poros, piezas más o menos cocidas | 15,6 × 24 px | mortero |
| 4 | tarrajeo pintado: grano, piel de naranja, marcas de llana, rajaduras finas | 48 px y 13 px girado | pintura pelada |
| 5 | metal pintado: cepillado, rayones que dejan ver el metal, abolladuras, picaduras | 32 px | óxido |

En la pared (`fsWorld` de `agreste.js`), a menos de unos 720 px (45 m) y con dibujo «HD», se decide **de qué está hecha** por el color del dibujo:

- **Ladrillo**: algún texel de alrededor es rojo anaranjado de saturación media (`brickW()`), el promedio de los vecinos es rojizo apagado
  (`brickL()`: un marco de ventana o un letrero no se vuelven ladrillo) y la saturación o la luz cambian hacia arriba y hacia abajo (o a los dos lados) a 1, 3 y 6 texeles
  (hilada y junta: una pared pintada de naranja, pareja, se queda de tarrajeo, también en su borde); si es pareja pero rojo oscuro, también
  es ladrillo: hay paredes cuyo dibujo llega a media resolución y las juntas se borran. Esa regla no vale en los ~35 px de abajo (el zócalo mide 20 texeles, y la textura de la pared se estira al alto real),
  donde `paintWall()` pinta el zócalo (rojo oscuro parejo, pero es pintura). **Suposición**: el naranja claro es pintura, el rojo oscuro, ladrillo. El color de fondo es el promedio del dibujo; el ladrillo pone las hiladas, el mortero gris, el tono de cada pieza y su relieve.
  No se le cae el revoque (ya está a la vista).
- **Metal**: la cortina metálica de `paintWall()` (listones de 3 texeles: claro, medio, oscuro). Brilla (aspereza ~0,36), los rayones son metal de
  verdad (F0 = su color) y el óxido sube desde abajo y sigue las chorreras. Solo en computadora con más de 8 unidades de textura (son 11 lecturas más; la textura va en la unidad 8).
- **Tarrajeo**: todo lo demás. Grano fino y pintura que se pela donde cae el agua y junto al suelo; debajo, cemento gris.

El relieve que salía del dibujo (lo claro sale, lo oscuro se hunde) baja en el ladrillo y el tarrajeo, para que no se vean los cuadraditos
como bultos. De lejos (más de ~720 px), sin «HD» o con gráficos CLÁSICO todo queda como antes. Unidades de textura: 1–3 asfalto, concreto, tierra; 4 ladrillo; 5 sombras; 6 el mapa de sombras de WebGL 2; 7 tarrajeo; 8 metal; 9 sombras lejanas; 10 máscara del agua.
**Suposición**: el color dice el material. Una pared pintada de naranja oscuro puede salir de ladrillo.

## Los cerros y la maleza
- **Cerros del fondo** (`fsSky`): quebradas con filo (`gul`) y la ladera del lado del sol encendida; antes parecían vetas de madera.
- **Césped** (`cesped` y `seco` en `COMMON`): el piso y las hojas usan la misma cuenta de color, así no se nota dónde termina el dibujo y
  empieza la hierba. Manchas secas, parches altos y bajos, florcitas sueltas.
- **Dónde crece:** según el nombre del azulejo de suelo (`W.sueloDe` o `W.groundTile`): `BAJO` = nada (interiores, agua, cancha), `DURO` = solo en
  los bordes (vereda, pista). Los lugares cerrados están en `INTERIORES.md`.

## El agua

v0.21. El mar, la playa y las lagunas son agua de verdad en las tres vistas (`P.water`, 0 la apaga):

- **Dónde**: `world(info)` marca las celdas de color agua antes de que `sinMaleza` las vuelva suelo pelado. Un tipo de tile con más de la mitad de sus
  celdas azules es mar (`stats().seaT`: `V` en Barranco, `wGA` en el galeón, `w` en San Isidro); fuera de esos tiles nada es agua (charcos pintados,
  cruces, la franja de vista de la Costa Verde). Los lotes de edificios nunca son agua. `waterMask()` tapa huecos, quita manchas de menos de ~150 celdas
  y suaviza; se sube como textura de luminancia (unidad 10, `u_wm`; sin agua si la tarjeta tiene 10 unidades o menos). `ACH.agreste.waterAt(x, y)` = cuánto es agua (0..1) en px de mundo.
- **Cómo**: cinco trenes de olas más ondas finas mueven la normal; color de fondo y de orilla (lo pintado se ve un 12 % debajo); la luz atraviesa las
  crestas; Fresnel con el cielo reflejado, brillo GGX del sol y de los postes; espuma en las crestas y en la orilla (la máscara mide la distancia a tierra).
- **Reflejos**: el agua escribe su reflectividad en el alfa (`wref`) y `optica.js` (paso de reflejos) ondula la normal con la misma máscara y el tiempo:
  el muelle, los barriles y la gente se reflejan temblando.

## La vista 3D

`iso3d.js` arma la misma lista de siempre y, si `ACH.iso3d.real()`, se la pasa a `ACH.agreste.draw` con una cámara de afuera (`ACH.agreste.orbit`).

La cámara es `ACH.iso3d.P.real3`: 43°, gira con `,` `.`. Teclas, zoom y puntería, los de siempre.

- **Cuándo**: hay tarjeta gráfica de verdad (`ACH.agreste.gpu()`), no es celular y GRÁFICOS no está en CLÁSICO (`orbitOk()`). Si no, el
  realismo v6 de `ISO3D.md`. `?realista=1` lo fuerza y `?realista=0` lo apaga; `ACH.agreste.P.orbit = false` también.
- `iso3d.want()` = el jugador **escogió** la 3D; `on()` = iso3d está dibujando.
- Lo que tapa a Alexander se desvanece: edificios (`v_a`, segunda pasada con su propia profundidad), objetos y enredaderas.
- Un nivel dice en qué tiles no nace maleza con `ACH.world.sinMaleza` (letras de su mapa: la cubierta del galeón, la playa de Barranco).
- Sombras, maleza, faroles y motas se centran en Alexander (`cam.at`, `cam.reach`), no en el ojo. La linterna o el encendedor alumbran desde su mano.
- Las palabras del mundo («E agarrar», golpes) las escribe la interfaz con su letra: `upright()` las junta en `ACH.iso3d.words()`.
- Mismo HUD, sin mira ni sigilo (eso es de la primera persona).

## Las personas

Zombies, vecinos, jefes y Alexander se **esculpen**: un campo de distancias (cráneo, cejas, pómulos, nariz, labios, párpados, orejas, músculos, dedos con
falanges) del que se saca la malla. La ropa es otra capa, con holgura, pliegues, cuello, bastas y roturas; pelo, cejas y barba son mechones; hay dientes y uñas.
Cada look (el mismo de `cuerpos3d.js`) da una cara distinta según su semilla.

- Se arma en Workers (`ACH.gente3d.get`): primero quien está a la vista. Mientras tanto se ve la persona de `humanos3d.js`, que también queda si no hay Worker.
- Tres niveles (`mesh.lods`): cerca (menos de 7 m; se pide recién al acercarse), medio y lejos (también para las sombras).
- La malla tiene los brazos abiertos (`rig.abd`); `humanMats2` de `modelos3d.js` los cierra. `mesh.gen = 1`: `u v` = sangre y sombra de contacto; material 11 = ojo.
- Poros, venas, tejido, salpicaduras e iris salen en el sombreador (`fsModel`, rama `u_gen`).
- Cada zombie camina distinto: un brazo busca y el otro cuelga, cabeza ladeada, una pierna que arrastra (`zombiePose`).
- `humanos3d.js` y `gente3d.js` se copian enteros al Worker: no pueden usar nada de la página al armar una persona.

**La quijada.** Cada cara tiene una mandíbula que se mueve (hueso 11: `jawW` en `gente3d.js` dice cuánto la sigue cada punto, `jawMat` en `modelos3d.js` la gira en la bisagra). Los dientes de abajo y la barba van con ella.
Los zombies gruñen a su tiempo, abren la boca durante el amago y la cierran de golpe al morder; el que te agarra o te come, mastica. Los vecinos la mueven al hablar. Los vivos se esculpen con los labios apenas separados y en reposo la quijada los cierra (`rig.jaw[3]`): sin eso la malla sale con los labios pegados y la boca se estira en vez de abrirse.

**Los párpados.** Los vivos pestañean (hueso 12: una cáscara entre el globo y la carne, esculpida cerrada; `jawMat(…, lid)` la gira en el eje que comparten los dos ojos; `blink` en `modelos3d.js` da el ritmo). El golpe le cierra los ojos a Alexander, y el que se acurruca o se echa los tiene cerrados.
Los zombies no pestañean nunca: no tienen párpado que baje. `ACH.modelos3d.P.pest = 0|1` los deja fijos para las fotos.
**La mirada.** El vecino que tienes cerca te sigue con la cabeza aunque el cuerpo mire a otro lado (`s.mira` en `modelos3d.js`: hasta 110 px, 60° de giro, suavizado).
**Los ojos y las cejas.** Cada ojo gira en su propio centro (huesos 13 y 14) y las cejas suben y bajan con la piel de la frente (hueso 15): `ojosMat` y `vista` en `modelos3d.js`. El vecino te mira y de rato en rato aparta la vista,
de un salto, como en la vida; el zombie que te persigue no te la quita de encima, y el que se hace el muerto te sigue con los ojos. Con 16 huesos se llega al tope de `a_bone` (4 bits por hueso).
Los vivos también tienen cachete, la quijada en curva hasta la barbilla y el blanco del ojo más claro que los zombies.

## Interfaz

- **Anillos** abajo a la derecha: Titina, sabor, guitarra, aliento y vida. Se apagan solos cuando están llenos y quietos.
- **GPS** abajo a la izquierda: el suelo, los que te persiguen, la bolsa de la muerte y la escalera al cerro.
- **Mira**: un punto; se abre en anillo cuando hay alguien a la mano. Marca de acierto, arco rojo hacia quien te golpeó.
- **Objetivo** arriba a la izquierda; se atenúa a los pocos segundos.
- Al activarse, `<html>` cambia la clase `px` por `agr`; al salir, la devuelve.

## Sigilo y teclas

Solo en esta vista: **clic** guitarrazo, **ESPACIO** salta, **C** se agacha (otra vez C, ESPACIO o SHIFT: se para). **SHIFT + C** barrida, **clic derecho** guardia,
**clic derecho + clic** estocada, **R** mantenida resortera, doble toque de **A/S/D** quite. Las manos y la guitarra siguen las poses de `ESGRIMA.md`.

| Agachado | Valor (`ACH.agrUI.P`) |
|---|---|
| velocidad | ×0,56, no corre |
| distancia a la que te ven | ×0,62; entre pasto o tierra, ×0,40 |
| primer golpe a uno que no te ha visto | ×2,5 («¡CALLADITO!»); no vale contra jefes |

El ojo sobre la barra rápida: cerrado = nadie te ve, tachado = tapado por la maleza, ámbar = alguien busca, rojo = te vieron.

## WebGL 2

Todo el dibujo en 3D (`iso3d.js`, y con él `agreste.js` y `optica.js`; las películas de `pelicula.js`) pide su contexto a `ACH.gl2.context()`
(`js/engine/gl2.js`): **WebGL 2** si el aparato lo tiene, **WebGL 1** si no. La lente de `postfx.js` sigue en WebGL 1.

- **Mismo código para los dos**: los sombreadores siguen en GLSL ES 1.00 y con WebGL 2 se traducen solos a GLSL ES 3.00 al compilar
  (`attribute`/`varying` → `in`/`out`, `texture2D` → `texture`, `gl_FragColor` → una salida) y llevan `#define GLSL3`. Si uno no compila
  traducido, se compila el original (y el smoke test falla con `[ACHORADO] gl2`). Las extensiones de WebGL 1 que WebGL 2 trae de fábrica
  (profundidad en textura, índices de 32 bits, medio flotante, derivadas…) se devuelven igual, y `texImage2D` recibe el formato con tamaño.
- **Respaldo**: `?webgl=1` fuerza WebGL 1 (`?webgl=2` lo contrario). Si iso3d no puede armar sus programas con WebGL 2, se anota en
  `localStorage['achorado.webgl1']` y las páginas siguientes van con WebGL 1 una semana. `ACH.gl2.info()` = versión, motivo, sombreadores traducidos.
- **Sombras más suaves** (solo WebGL 2): el mapa de sombras también se lee con un muestreador que compara en la tarjeta (`u_smC`,
  `sampler2DShadow`, unidad 6, PCF bilineal). Computadora: la misma búsqueda del que tapa (6 muestras) y luego 12 muestras filtradas en vez
  de 10 sueltas: el borde se abre igual pero sin grano. Celular: 6 muestras filtradas en vez de 6 sueltas.
- **Reloj de la tarjeta** (WebGL 2 + `EXT_disjoint_timer_query_webgl2`; Chrome de computadora sí, Safari y muchos celulares no): `ACH.gl2.timer()`
  mide cuánto tarda la tarjeta en cada cuadro de `agreste.draw()`. `pace()` **no baja** la calidad si la tarjeta usa menos de la mitad del cuadro
  (lo lento es el procesador, la pantalla o el ahorro de batería: bajar la resolución no lo arregla); `stats().gpuKeep` cuenta esas veces.
  Con ese reloj, si a la tarjeta le sobra (menos de 7 ms), la **maleza** llega hasta un 35 % más lejos, y la capa fina también
  (`P.vegGL2`); sobre 11 ms vuelve sola. `stats().gpu` = ms de la tarjeta (`null` sin reloj), `stats().gl` = 1 o 2.
- La cantidad de zombis no cambia: la deciden los niveles, no el dibujo.

## Pruebas

- `?vista=1p` la enciende. `ACH.agreste.stats()`: cuadros, resolución, pedazos de maleza, motivo si se apagó (`failed`).
- `ACH.agreste.P` se cambia en vivo (niebla, sombras, maleza); luz, reflejos y exposición, en `ACH.optica.P`.
- `?fx=ultra` fuerza el escalón más alto; `?touch=1` prende los controles táctiles en la computadora.
- `tools/smoke-test.js` prueba `?realista=1&iso=1` (la 3D y las personas) y `?vista=1p` en todos los niveles y falla si la vista realista se apaga por un error.

## Películas

Las escenas cortas usan el mismo estilo con un motor propio: ver `PELICULAS.md`.
