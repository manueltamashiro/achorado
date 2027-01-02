# Movimiento, animales y vida de la calle

Cómo se mueven Alexander, los zombis, los vecinos y los animales, y qué pasa en la calle aunque el jugador no haga nada.

## La marcha (`js/engine/andar3d.js` → `ACH.andar`)

- **El paso sale de la distancia, no del reloj.** `stride(v)` da el largo de la zancada según la velocidad; `entities.js` avanza `animT` con esa medida, así el pie apoyado no patina.
- `gait()` arma el cuerpo entero: talón → planta → punta, cadera que sube y baja, hombros contra cadera, brazos, y pasa sola de caminar a correr.
- **Nadie camina igual.** `style(semilla)` reparte cadencia, largo de paso, balanceo y postura. Los zombis (`zombie()`) tienen además cojera, arrastre, brazo muerto, espasmos y cuatro formas de atacar (`ataque()` en `modelos3d.js`).
- **Quietos también viven:** gestos de espera, cambio de peso, respiración (`gesture()`), y pasos en el sitio al girar.
- `settle()` mezcla la pose vieja con la nueva: no hay saltos entre animaciones.
- `habla()` mueve las manos al conversar; `pasea()` hace que los vecinos sueltos den unos pasos alrededor de su sitio (solo el dibujo: su posición real no cambia, y vuelven cuando el jugador se acerca).

## Los animales (`js/engine/animales3d.js` → `ACH.animales3d`)

- Cuerpos esculpidos (los mismos campos de distancia que `gente3d.js`): perros de cinco tipos (incluido el perro sin pelo), gatos, paloma, Titina y gallinazo.
- Cuadrúpedos con 16 huesos: paso, trote y galope según la velocidad, patas que pisan el suelo, y poses de sentarse, jadear, olfatear, rascarse, echarse, dormir, lamerse y ladrar.
- `ave(kind, E, o)`: posada (picotea, camina, mira) o en vuelo (aleteo, planeo, inclinación).
- La malla media se hace al pedirla y la de cerca después, en ratos libres.

## La vida de la calle (`js/engine/calle.js` → `ACH.calle`)

| Qué | Cuántos (celular) | Qué hacen |
| --- | --- | --- |
| Gente que pasa | 5 (2) | Caminan, se paran, saludan, abren paso. Con un zombi cerca o mucha bulla, corren o se agachan |
| Escenas | 1 | Conversación, alguien que barre, o una **pichanga** |
| Palomas | 8 (4) | Picotean; si pasas corriendo levantan vuelo y bajan en otro lado. Agachado te acercas más |

- **Pichanga:** pisa la pelota para patearla. Cinco toques dan 12 XP, una vez por barrio.
- Es ambiente: no chocan, no se les pega, los zombis no los atacan y no se guardan. Con un jefe, en la Negrura o en la tocada no hay nadie.
- Solo en la vista realista. `?calle=0` lo apaga.
- Comparte elenco, cuenta de gente y la opción CALLES con `transito.js` (`TRANSITO.md`).
- Un elenco fijo de ocho cuerpos (`LOOK`): cada uno se esculpe una sola vez.

## Que se vean

- Menos neblina de día (`fogD` en `agreste.js`, `vol` en `optica.js`) y los personajes reciben luz de contorno y 35 % menos neblina que el fondo.

## Árboles, palmeras y carros

- Palmeras con folíolos uno por uno; copas con las hojas por fuera y la masa oscura adentro (`paisaje3d.js`).
- De lejos y en las sombras se dibuja una versión con un cuarto de las hojas (`malla.lods`).
- Carros: ver `VEHICULOS.md`, «Chapa curva».

## Pruebas

    node juego/tools/calle-check.js 1/2      # y 2/2; --src corre sin construir
