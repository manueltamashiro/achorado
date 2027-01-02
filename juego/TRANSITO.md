# Calles con vida: carros que circulan y gente (`js/engine/transito.js`, `ACH.transito`)

Carros que pasan y gente en las veredas, en los 11 distritos de calle (el Cerro no tiene pistas). Pausa ▸ OPCIONES ▸ CALLES: CON VIDA / POCA GENTE / VACÍAS. `?calles=0` lo apaga.

## Lo que se ve al jugar

- **Carros** (los mismos modelos de `coche.js`): van por la derecha, esquivan lo que hay tirado, doblan en los cruces y dan la vuelta al final. Frenan por Alexander, por la gente, por su carro y entre ellos; tocan claxon y, si uno no se mueve, retroceden y lo rodean.
- **E** junto a uno parado o despacio: el que maneja se baja corriendo y el carro queda como cualquiera de los de `VEHICULOS-MANEJAR.md`.
- Chocarlos los corre de sitio; si el golpe es fuerte, el que maneja huye y lo deja.
- Si uno viene rápido y Alexander se le cruza, quita 8 de vida. No más de una vez seguida.
- **Gente**: camina, se para a conversar o a mirar el celular. Corre de los zombies, de los balazos y de los golpes; salta si le echan el carro. Nadie muere: se caen, se paran y se van.
- De noche hay menos (y los carros prenden faros y luces de atrás). En un apagón, con un jefe o en La Tocada no sale nadie nuevo.
- **No cambia la dificultad**: los zombies no persiguen a la gente ni oyen a estos carros, y no dan puntos.

## Cómo está hecho

- `VIAS`: las pistas de cada distrito a mano, en baldosas: `[x0, y0, x1, y1, ancho, vereda izquierda, vereda derecha]`; ancho 0 = camino de peatones. **Una calle nueva solo necesita su línea aquí.**
- Al entrar al distrito, `trazo()` busca para cada carril el camino que menos se desvía sin tocar nada (en pedazos de 1,6 ms por paso). Donde no se pasa, la vía se parte en dos.
- `lazo()` une ida y vuelta. Donde los dos carriles se juntan queda un **paso angosto**: entra un solo sentido a la vez, por turnos. Las medias vueltas van lejos de esos pasos (si no, se trancan).
- `cruces()` une pistas que se cruzan. Solo se dobla si hay sitio al otro lado.
- Lo que aparece y desaparece lo hace lejos o fuera de la vista. Cerca de Alexander hay hasta 7 carros y 12 personas de vereda; menos en celular y en los niveles de calidad bajos.
- Los de la calle no están en `ACH.coche.list()` hasta que Alexander se los lleva (`adopta`).
- **Una sola multitud con `calle.js`** (`MOVIMIENTO.md`): las dos usan el mismo elenco (`ACH.calle.LOOK`, claves `calle:N`) y una sola cuenta. Aquí, la gente de las veredas; allá, conversaciones, pichangas, palomas y los que cruzan plazas y parques. Cerca de Alexander, `calle.js` solo completa lo que falta; juntos no pasan de 15.
- CALLES (y `?calles=0`) vale para la gente de las dos. Las palomas se quedan. `?calle=0` apaga solo lo de `calle.js`.
- Las escenas no se arman sobre una pista (`enPista`). Los carros frenan también por esa gente y le tocan claxon; si Alexander les echa el carro, corren.

Cuesta entre 0,05 y 0,2 ms por paso del juego (sin contar el dibujo). Con todo, entre 1 y 1,5 ms más por cuadro en promedio y cerca de un 30 % más de triángulos (Gambetta 11,9 → 12,8 ms; Miraflores 5,6 → 6,9), medido sin tarjeta gráfica.

Prueba: `node juego/tools/mundo-check.js --only=transito` (40 s de calle en cada distrito: que avancen, que no atraviesen nada ni se tranquen) y `--only=reglas` (frenar, rodear, huir, tomar un carro, chocarlo).
