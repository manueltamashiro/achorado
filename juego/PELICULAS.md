# PELICULAS.md — las películas en 3D

Todas las escenas cortas del juego se ven en 3D realista, con el mismo clima de miedo que la primera persona (`AGRESTE.md`):
sombras, niebla, luz de volumen, piel mojada, sangre, profundidad de campo, grano. La historia, los diálogos, los tiempos,
el salto (ENTER), la pausa (ESC / P) y lo que pasa al terminar **no cambian**: solo cambia el dibujo.

| Película | Quién la toca | Nombre en `ACH.film.rueda` |
|---|---|---|
| Despedida de cada jefe (chofer, presidenta, chancaca, wantan, caserita, guardia, tinajon, general, caseritamayor, invicto, ceo) | `js/cine/despedida.js` | `'despedida'` |
| La última jarana (Barranco) | `js/barranco/final.js` | `'jarana'` |
| El aterrizaje en la playa | `js/costaverde/chorrillos.js` | `'aterrizaje'` |
| La cima del cerro (el mapa que sigue es 2D) | `js/cine/cima.js` | `'cima'` |
| El prólogo en la combi (se juega: pelea y huida) | `js/engine/prologo.js` | `'prologo'` |
| La llegada en lancha a San Isidro | `js/lancha/persecucion.js` | `'lancha'` |

## Archivos (en este orden, después de `js/engine/humanos3d.js`)

- `js/cine/pelicula.js` — el motor (`ACH.film`): WebGL propio, luces, sombras, niebla, efectos de lente y calidad automática.
- `js/cine/pelicula-cuerpos.js` — los actores: cabezas y manos esculpidas (`ACH.humanos3d.hd`), 14 huesos, poses (`LIB`) y ropa de cada quien (`LOOKS`).
- `js/cine/pelicula-decorados.js` — los sets (`SET`) y las piezas para armarlos (`Kit`).
- `js/cine/pelicula-guion.js` — los planos: cámara, luces y actuación en cada segundo (`PLANOS`), los datos de cada jefe (`DESPEDIDAS`) y el sonido de miedo (`terror`).

## Cómo se engancha una escena

El lienzo 3D (`.film-cv`) va **debajo** del lienzo 2D de siempre:

```js
if (ACH.film && ACH.film.ok() && ACH.film.open(root, cv)) ACH.film.prepara('jarana');   // al empezar: arma decorados y actores (~0,5–1 s)
// en cada cuadro:
if (ACH.film.isOpen() && ACH.film.rueda('jarana', { t: t, mode: modo }, t)) g.clearRect(0, 0, GW, GH);   // el 2D solo pone cortes, bandas y fundidos
else dibujo2D(t);
ACH.film.close();   // al terminar: libera todo
```

Si `rueda` devuelve `false`, la escena se dibuja en 2D sin que se note el cambio. El arte 2D se hornea recién si hace falta.
Mientras se ve en 3D, `<html>` lleva la clase `film3d`: los diálogos pasan a ser subtítulos (sin retrato) y los rótulos pierden el neón.

## Cuándo se queda en 2D

Gráficos en CLÁSICO, sin WebGL (o sin sus extensiones), sin GPU de verdad, si algo falla, o si va muy lento aun con la calidad al mínimo
(solo esa visita). `?film=1` obliga el 3D y `?film=0` lo apaga.

## Para probar

`ACH.despedida.play('chofer', { freeze: true, t: 7 })` y `ACH.despedida.debug.render(t)`; `ACH.br.final`, `ACH.cv.chorrillos` y `ACH.cima` tienen lo mismo.
`ACH.film.stats()` dice triángulos, tamaño y nivel de calidad. `tools/smoke-test.js` toca cada película en 3D (salvo la cima, que se mira a mano con `cima.html?film=1`).
Medidas en unidades del guion: metros; un actor mira hacia +X; `prologo` usa X = z e Y = −x del juego.
