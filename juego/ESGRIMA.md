# ESGRIMA — el estilo de pelea de Alexander

`js/engine/esgrima.js` (`ACH.esgrima`): golpes, defensa, esquive y las poses de la guitarra. Traducciones en `js/idiomas/esgrima.js`. Prueba: `node tools/pelea-check.js [--src]`.

## Golpes (el mismo botón; sale según lo que estás haciendo)

| Golpe | Cómo sale | Qué hace |
|---|---|---|
| **Batazo** | golpe normal | a dos manos, de derecha a izquierda; si sigues pegando (0,8 s), vuelve de izquierda a derecha. Arco ancho, empuja hacia donde va el barrido |
| **Katanazo** | corriendo + golpe, después de una ¡PARADA! y en el REMATE | de arriba abajo, recto. Daño ×1,5, arco angosto, un paso adelante |
| **Estocada** | en guardia + golpe | a fondo, como en la esgrima. Daño ×0,5, llega 11 px más lejos y manda al zombie unos 70 px atrás; el empujado se lleva a los de atrás (¡BOLOS!) |

Las armas de la mano (machete, comba, fierro, skate…) y los puños usan los mismos estilos con sus propios tiempos. La escoba gira como siempre.

## Defensa y esquive

- **Guardia** (mantener): tapa lo que viene de frente (±77°) y gasta aliento; camina más lento. Sin aliento se abre: entra el 60 % del daño y queda aturdido. No tapa fuego, gas, abejas ni lo que cae de arriba. A puño limpio pasa la mitad.
- **¡PARADA!**: levantar la guardia en los 0,2 s antes del golpe. No gasta nada, da aliento, el zombie queda abierto y el siguiente golpe es katanazo.
- **Quite**: con dirección, hacia ese lado; sin dirección, para atrás en primera persona o en guardia.
- **Barrida** (primera persona realista): corriendo + C. Baja la cámara y hace caer a los que toca.

## Controles

| | Vista de arriba / 3D | Primera persona | Mando | Táctil |
|---|---|---|---|---|
| Guardia | N | clic derecho o N | LB mantenido | GUARDIA |
| Estocada | N + ESPACIO | clic derecho + clic | LB + A | GUARDIA + golpe |
| Quite | Y / clic derecho | Y, clic del medio, o doble toque de A, S o D | LB + B | QUITE |
| Resortera | clic (como siempre) | **R mantenida** y soltar; un toque cambia de arma | RT | igual |

En primera persona el clic derecho antes tensaba la resortera: ahora es la guardia. Un toque corto de LB sigue tocando la melodía. La guardia se cambia de tecla en OPCIONES.

## Movimiento (solo primera persona)

Arranca y frena con un poco de peso (`P.move.tau`), de espaldas va 30 % más lento y de costado 10 %, solo se corre hacia adelante y la cámara se inclina con el paso, el golpe y el quite (respeta la opción de menos movimiento).

## Poses

Una pose es `{P, D, N, l}`: mano derecha, hacia dónde apunta la caja, hacia dónde mira la tapa y si la izquierda agarra. `TR` trae las claves de cada golpe: antes del contacto en fracción del cuadro del golpe, después en segundos. Se unen con una curva suave, y con el hitstop la guitarra se clava en el zombie.

- `agreste.js`: `hands()` + codo por dos huesos (`elbowOf`) + muñeca que sigue al antebrazo (`gripM`); las copias tenues son la estela.
- `modelos3d.js`: `body()` lleva la misma pose al muñeco (`armIK`), con piernas de guardia, a fondo, quite y barrida. `hitPose` dobla al zombie según `z.rk` (el golpe y su dirección), y al morir cae hacia donde lo mandó.
- `fx.js` e `iso3d.js`: estela por estilo (barrido de su lado, tajo recto, línea).
- Los sprites (gráficos CLÁSICO, lo lejano) conservan los tres cuadros de ataque; cambian la estela, el alcance y el empuje.

## Balance

Medido con `combat-lab.js` contra la versión anterior: turba de 5 sin daño en las dos; Bravazo de noche, 7 muertes en 12 peleas (antes 8); pegar sin parar a 4 macizos, 41 de daño promedio (antes 33): para ellos está la guardia.
