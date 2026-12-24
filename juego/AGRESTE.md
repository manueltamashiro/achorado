# AGRESTE — el dibujo realista (primera persona, 3D y 2D)

La vista en primera persona (tecla J, `PRIMERA-PERSONA.md`) se dibuja con el motor WebGL de la vista 3D (`ISO3D.md`) y tiene la imagen, la
interfaz y el ritmo de un juego de supervivencia moderno. La referencia es *Sons of the Forest*: naturaleza que se come todo, luz baja, niebla,
casi nada en pantalla, sigilo. No usa nada de ese juego: las mallas, texturas, íconos y textos son propios y salen del código.

| Archivo | Qué hace |
|---|---|
| `js/engine/agreste.js` → `ACH.agreste` | el dibujo: cielo, sol y sombras, niebla, maleza, manos, posproceso, cámara |
| `js/engine/agreste-ui.js` → `ACH.agrUI` | tema, HUD, sigilo, teclas de esta vista, la calle en vivo detrás del título |
| `js/engine/gente3d.js` → `ACH.gente3d` | las personas esculpidas (sección «Las personas») |
| `css/agreste.css` | el tema (solo con `<html class="agr">`) |
| `js/idiomas/agreste.js` | textos en inglés y japonés |
| `js/engine/iso3d.js` | `fpFrame(G, cam)`: arma el cuadro (mundo, personajes, objetos) y le pasa la lista a `ACH.agreste.draw` |
| `js/engine/primera.js` | mouse, giro, puntería; si `agreste` no puede dibujar, su raycaster de siempre |

## Cuándo se ve

- Todos los niveles de calles, en las tres vistas: primera persona, 3D y 2D (sección «Las otras vistas»).
- **Vista por defecto:** quien nunca escogió vista empieza aquí si tiene mouse y tarjeta gráfica (`byDefault()` en `primera.js`). En el celular, sin
  aceleración o con una vista ya guardada (`achorado.vista.v1`), no cambia nada. Se cambia con J o con VISTA (título y Pausa ▸ OPCIONES).
- Con GRÁFICOS: CLÁSICO **escogido por el jugador** (la bajada automática de `postfx.js` no cuenta, salvo en el celular), sin WebGL o sin `OES_standard_derivatives`, sigue el raycaster.
- **Ritmo automático** (`pace()`): si los cuadros pasan de 25 ms en promedio, baja por escalones la resolución, la oclusión, la maleza y las sombras
  (`Q8`). Si en el último escalón siguen pasando de 62 ms, se apaga y lo recuerda (`achorado.agreste.lento`) hasta que el jugador vuelva a
  escoger la primera persona: queda el raycaster, o la vista de arriba si nadie la había pedido. `ACH.agreste.P.auto = false` lo desactiva.

## El cuadro

1. **Sombras**: mapa de profundidad de 2048² desde el sol (o la luna), alrededor de Alexander y pegado a los texeles. Alexander también da sombra.
2. **Cielo**: sol, nubes, cerros en capas, luna, estrellas, casitas prendidas. `ACH.noche.t` lleva de la tarde al ocaso y a la noche (`KEYS`).
3. **Mundo**: las mallas y texturas de iso3d con otro sombreador: relieve de cerca, chorreras, revoque caído, musgo al pie, grietas, tierra, charcos.
4. **Personajes y objetos**: las personas de `gente3d.js` («Las personas»); animales, autos y objetos, los modelos lisos. `zom: true` en la lista = piel cadavérica, venas y mugre.
5. **Maleza**: sale del color del suelo horneado (`world(info)`: 0 asfalto, 1 vereda, 2 pasto, 3 tierra, 4 agua), en pedazos de 192 px que se arman al
   acercarse. Se mueve con el viento y se abre al pasar. Enredaderas en las fachadas.
6. **Manos** (esculpidas con `ACH.gente3d.sculpt`): la guitarra (con sus rajaduras según el estado), lo que lleve en la mano, la linterna o un encendedor al oscurecer, Titina en el hombro.
   Van en la franja de profundidad 0..0,06: nunca se meten en una pared.
7. **Posproceso**: oclusión, resplandor, rayos de sol, curva de cine, grano, viñeta. «Calma» quita el grano y suaviza los movimientos de cámara.

Los programas de GL son propios: `X.swap()` los pone durante el cuadro y devuelve los de iso3d al final.

## Las otras vistas (2D y 3D)

`iso3d.js` arma la misma lista de siempre y, si `ACH.iso3d.real()`, se la pasa a `ACH.agreste.draw` con una cámara de afuera (`ACH.agreste.orbit`).

| | 3D | 2D |
|---|---|---|
| cámara (`ACH.iso3d.P`) | `real3`: 43°, gira con `,` `.` | `real2`: 61°, fija mirando al norte, no se sale del mapa por los lados |
| teclas, zoom, puntería | las de siempre | las de siempre |

- **Cuándo**: hay tarjeta gráfica de verdad (`ACH.agreste.gpu()`), no es celular y GRÁFICOS no está en CLÁSICO (`orbitOk()`). Si no, el píxel de siempre (2D) y el
  realismo v6 de `ISO3D.md` (3D). `?realista=1` lo fuerza y `?realista=0` lo apaga; `ACH.agreste.P.orbit = false` también.
- La vista «2D» usa WebGL sin que `iso3d.want()` sea verdad: para saber si el jugador **escogió** la 3D, `want()`; para saber si iso3d está dibujando, `on()`.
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

## Pruebas

- `?vista=1p` la enciende. `ACH.agreste.stats()`: cuadros, resolución, pedazos de maleza, motivo si se apagó (`failed`).
- `ACH.agreste.P` se cambia en vivo (niebla, sombras, maleza, exposición).
- `tools/smoke-test.js` prueba `?realista=1` (2D, 3D y las personas) y `?vista=1p` en todos los niveles y falla si la vista realista se apaga por un error.

## Películas

Las escenas cortas usan el mismo estilo con un motor propio: ver `PELICULAS.md`.
