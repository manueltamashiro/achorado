# LA TOCADA SIN FIN (`js/engine/tocada.js` → `ACH.tocada`)

Olas sin fin en la Gambetta, frente a la tarima. Se entra desde el título; guarda tu mejor ola y puntos en `achorado.tocada.v1`.

- **Entrar y salir recarga la página** con una marca en `sessionStorage`. Mientras está puesta, `localStorage` va a una copia en memoria (salvo opciones, logros y la marca del modo): **tu partida no se toca**.
- **Apagado en este modo**: historia de la Gambetta, conciertos, viajes, cuarto, guardado, salida del nivel, reaparición de zombies.
- **Olas** (`plan(n)`): más zombies y más tipos cada vez (escolares desde la 2, cobradores y macizos desde la 3, ciegos y rodados desde la 4, señoras desde la 5 y la 7). Cada 5 olas vienen los pesados. En la 5 anochece. Un zombie atascado lejos vuelve a entrar por otro lado.
- **Puntos**: 10 por fan (50 los pesados), +50 % por escalón de jarana, y 50 × número de ola al limpiarla.
- **Arreglos** (`PERKS`): entre ola y ola se escoge 1 de 3 (teclas 1–3, flechas + ENTER, clic o toque). Si estás herido, siempre sale el anticucho.

Prueba: `node tools/tocada-check.js [--src]` (compás, crítica, logros y seis olas).
