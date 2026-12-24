# AGRESTE — la primera persona realista

La vista en primera persona (tecla J, `PRIMERA-PERSONA.md`) se dibuja con el motor WebGL de la vista 3D (`ISO3D.md`) y tiene la imagen, la
interfaz y el ritmo de un juego de supervivencia moderno. La referencia es *Sons of the Forest*: naturaleza que se come todo, luz baja, niebla,
casi nada en pantalla, sigilo. No usa nada de ese juego: las mallas, texturas, íconos y textos son propios y salen del código.

| Archivo | Qué hace |
|---|---|
| `js/engine/agreste.js` → `ACH.agreste` | el dibujo: cielo, sol y sombras, niebla, maleza, manos, posproceso, cámara |
| `js/engine/agreste-ui.js` → `ACH.agrUI` | tema, HUD, sigilo, teclas de esta vista, la calle en vivo detrás del título |
| `css/agreste.css` | el tema (solo con `<html class="agr">`) |
| `js/idiomas/agreste.js` | textos en inglés y japonés |
| `js/engine/iso3d.js` | `fpFrame(G, cam)`: arma el cuadro (mundo, personajes, objetos) y le pasa la lista a `ACH.agreste.draw` |
| `js/engine/primera.js` | mouse, giro, puntería; si `agreste` no puede dibujar, su raycaster de siempre |

## Cuándo se ve

- Todos los niveles de calles. El reemplazo es solo de la primera persona: la 2D y la 3D isométrica quedan igual.
- **Vista por defecto:** quien nunca escogió vista empieza aquí si tiene tarjeta gráfica (`byDefault()` en `primera.js`), en computadora con mouse
  y también en celular o tableta. Sin aceleración, en un celular con menos de 3 GB o con una vista ya guardada (`achorado.vista.v1`), no cambia nada.
  Se cambia con J o con VISTA (título y Pausa ▸ OPCIONES).
- Con GRÁFICOS: CLÁSICO **escogido por el jugador** (la bajada automática de `postfx.js` nunca cuenta), sin WebGL o sin `OES_standard_derivatives`, sigue el raycaster.

## Calidad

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

- **Baja** con más de 25 ms de promedio y **sube** tras 6 s sobrados. Si la subida no aguanta, vuelve y ese escalón queda vedado; máximo tres intentos.
- Si cuatro bajadas seguidas no mejoran el ritmo (pantalla a 30 Hz, ahorro de batería, procesador), devuelve la calidad y se acostumbra a ese ritmo.
- El escalón pasa al distrito siguiente (`sessionStorage['ach.agreste.q']`).
- Si en el último escalón siguen pasando de 62 ms, se apaga y lo recuerda **una semana** (`achorado.agreste.lento` = fecha) o hasta que el jugador vuelva
  a escoger la primera persona: queda el raycaster, o la vista de arriba si nadie la había pedido.
- **GRÁFICOS**: AUTO (lo de arriba) → ULTRA (empieza en el más alto; solo baja si pasa de 40 ms) → ALTO (como AUTO) → MEDIO (no pasa del 3) → CLÁSICO.
- `ACH.agreste.P.auto = false` congela la calidad; `ACH.agreste.tier(n)` pone un escalón; `stats().log` cuenta los cambios y por qué.

## Celular

- **Mirar**: arrastrar por el lado derecho (también desde GUITARRAZO: pega y gira con el mismo dedo). `ACH.agrUI.P.touchX/touchY` = sensibilidad.
- **Joystick**: camina en todas las direcciones, también de costado (en el raycaster y en la vista de arriba, como siempre).
- **AGACHAR** solo existe en esta vista. SALTAR lo pone de pie; correr también. Corriendo, el mismo botón es la barrida (`ESGRIMA.md`). GUARDIA se mantiene; con GUITARRAZO, estocada.
- **Resortera**: mantener el botón carga, arrastrar apunta con la mirada, soltar tira. Un toque corto cambia de arma.
- El tema `agr` tiene su sección «CELULAR» en `css/agreste.css`: botones en arco bajo el pulgar, signos vitales arriba a la izquierda, GPS chico a la derecha.

## El cuadro

1. **Sombras**: mapa de profundidad de 2048² (4096² en los escalones altos) desde el sol (o la luna), alrededor de Alexander y pegado a los texeles. Alexander también da sombra.
2. **Cielo**: sol, nubes, cerros en capas, luna, estrellas, casitas prendidas. `ACH.noche.t` lleva de la tarde al ocaso y a la noche (`KEYS`).
3. **Mundo**: las mallas y texturas de iso3d con otro sombreador: relieve de cerca, chorreras, revoque caído, musgo al pie, grietas, tierra, charcos.
4. **Personajes y objetos**: los modelos lisos, con pliegues y mugre pegados al cuerpo. `zom: true` en la lista = piel cadavérica, venas y sangre.
5. **Maleza**: sale del color del suelo horneado (`world(info)`: 0 asfalto, 1 vereda, 2 pasto, 3 tierra, 4 agua), en pedazos de 192 px que se arman al
   acercarse. Se mueve con el viento y se abre al pasar. Enredaderas en las fachadas.
6. **Manos**: la guitarra (con sus rajaduras según el estado), lo que lleve en la mano, la linterna o un encendedor al oscurecer, Titina en el hombro.
   Van en la franja de profundidad 0..0,06: nunca se meten en una pared.
7. **Posproceso**: oclusión, resplandor, rayos de sol, curva de cine, grano, viñeta. «Calma» quita el grano y suaviza los movimientos de cámara.

Los programas de GL son propios: `X.swap()` los pone durante el cuadro y devuelve los de iso3d al final.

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
- `?fx=ultra` fuerza el escalón más alto; `?touch=1` prende los controles táctiles en la computadora.
- `tools/smoke-test.js` prueba `?vista=1p` en todos los niveles y falla si la vista realista se apaga por un error.
