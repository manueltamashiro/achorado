# Mundo abierto

Lima se puede recorrer de corrido: cada distrito tiene calles que dan al vecino, y se cruzan caminando o manejando sin haber ganado nada antes.
Los vehículos están en `VEHICULOS-MANEJAR.md` y las armas en `ARSENAL.md`.

## Las calles que siguen (`js/engine/mundo-abierto.js`, `ACH.mundo`)
- `LINKS` tiene las 14 uniones (p. ej. Gambetta ↔ Pueblo Libre por la Av. La Marina). En el borde de la calle hay un letrero con el distrito vecino; al salir por ahí se aparece en la boca que corresponde del otro lado.
- Cada distrito **sigue siendo su propia página**: entre uno y otro hay un cartel de un par de segundos. No es un solo mapa cargado entero.
- Se lleva la mochila, la vida y el vehículo en el que se va.
- Lo hecho queda hecho: las banderas del distrito (jefe vencido, rescates) se guardan al salir y se reponen al volver por una calle o un portal (`localStorage` `achorado.mundo.v1`).
- El mapa de viaje de siempre sigue funcionando.

## Los portales
Con el jefe vencido se abre un portal morado en su plaza y otro en la entrada del distrito. E → a cualquier distrito, el siguiente de la historia primero.
En el cartel de victoria, **E — QUEDARME EN EL BARRIO** sigue jugando ahí.

## El rumbo (`js/engine/rumbo.js`, `ACH.rumbo`, `css/rumbo.css`)
1. **Puertas**: foco verde y «ENTRAR» = se abre; foco rojo con candado = todavía no, y dice qué falta; sin foco = es de adorno (empujarla dice «CERRADO»). Igual en todas las vistas.
2. **Mapita** abajo a la izquierda: la calle alrededor, la ruta, puertas, carros, botes, armas, salidas y quien te persigue.
3. **Destino**: del objetivo del HUD sale un punto; la ruta va por las calles y un rombo ámbar marca por dónde seguir, con los metros que faltan.

Opciones ▸ GUÍA: MAPA Y RUTA / SOLO MAPA / APAGADA. Otros módulos suman signos con `ACH.rumbo.add(fn)`.

## Primera ↔ tercera persona
J (o LB + ✚ ↑ en el mando, o el botón en el celular) cambia al instante. Las dos son el mismo dibujo realista: la tercera solo aleja la cámara detrás de Alexander (`ACH.agreste.TP`, `ACH.agreste.tp()` = 0 en sus ojos, 1 detrás).

La cámara va sobre el hombro derecho y lo sigue con un poco de retraso. Si detrás no hay sitio prueba el otro hombro y desde más arriba, y se queda donde mejor se vea (`prueba`, en `tercera()`); los letreros, postes y troncos que quedan entre ella y él no se dibujan.

## Aire de mundo abierto (`js/engine/estilo.js`, `ACH.estilo`)
- **Nombres** abajo a la derecha: el distrito al llegar, el vehículo al subirse.
- **Rueda de armas**: mantener **O**; el mundo va en cámara lenta, se escoge con el mouse o las flechas y al soltar queda en la mano. Un toque corto de O pasa a la siguiente. En el celular la abre ARMA y se toca el arma.
- De día, sol más alto y fuerte, cielo más azul y menos bruma (`KEYS[0]`, `P.fogD` en agreste.js; color y grano en `P` de optica.js).

## Traducciones
Todo lo de este documento, los vehículos y las armas está en `js/idiomas/mundo.js` (una fila por texto: español, inglés, japonés).

## Prueba
`node juego/tools/mundo-check.js [--src] [--only=calles|portal|rumbo|persecucion|carros|botes|lancha|armas|armasCalle]` (con teclas de verdad; se pueden correr dos o tres partes a la vez).
