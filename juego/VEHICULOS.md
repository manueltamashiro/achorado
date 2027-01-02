# Vehículos modelados (`js/engine/vehiculos3d.js` → `ACH.vehiculos3d`)

Los vehículos de las vistas 3D ya no salen de inflar el sprite 2D: son mallas hechas a mano (sedán, taxi, tico, combi, custer, mototaxi, tráiler, tracto y la combi volcada) con vidrios, ruedas, guardafangos, placas, carga en el techo y óxido.

- `model(pr, s)` devuelve la malla de un prop o `null` (entonces `iso3d.js` infla el sprite como antes). `is(k)` dice si hay modelo.
- Formato de `iso3d`: 13 números por vértice (posición, normal, uv, color, material, hueso). Material 10 = pintura, 12 = vidrio (`iso3d.js` y `agreste.js`).
- Un solo atlas pintado (1024 px, 512 en táctil) con mipmaps; el color y el rótulo de cada ruta salen del sprite 2D, así que el 2D y el 3D cuentan lo mismo. Todas las marcas y rutas son inventadas.
- Letreros delgados: `inflateSmooth` con `both` (`modelos3d.js`) refleja la cara de atrás para que se lean por los dos lados.

## San Isidro
`si_bus` (el corredor rojo de Javier Prado, sin equipaje en el techo) y `si_serenazgo` (patrullero blanco con franja, `liv`, y circulina).

## Chapa curva

- `fina()` pasa las estaciones de la carrocería por una curva que no se pasa de largo (Fritsch–Carlson); el parabrisas y la luna trasera siguen rectos porque encima van vidrios planos. `at()` y `yAt()` usan las mismas estaciones, así que vidrios, faros y ruedas caen sobre la chapa.
- La sección tiene 14 puntos: zócalo, panza, hombro, canto del techo y techo bombeado.
- Los pozos de las ruedas están abiertos de verdad: `hueco()` borra la chapa en la textura y el sombreador descarta lo transparente.
- `bumper()` curva el parachoques con la nariz; los faros llevan bisel, lente y foco. Hay menos óxido y menos polvo que antes.
