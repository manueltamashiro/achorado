# ACHORADO v0.18 — Revisión de combate: personaje, pelea y enemigos

> Los golpes (batazo, katanazo, estocada), la guardia, la ¡PARADA! y la barrida que se agregaron después están en `ESGRIMA.md`.

Revisión completa de las mecánicas de Alexander, el combate cuerpo a cuerpo y los zombies (todo pasa por
`js/engine/entities.js`, `zombies.js`, `armas.js`, `equipo.js` y `habilidades.js`, que usan todos los niveles),
con nota sobre 10 en 5 criterios y 3 iteraciones de mejora medidas con `tools/combat-lab.js`.

## Cómo se mide
`node juego/tools/combat-lab.js` (después de construir `dist/`) abre la Gambetta en Chromium sin ventana y corre
peleas con guion: misma semilla, dificultad ACHORADO (la de fábrica, daño ×1,3), sin reapariciones ni noche.

| escenario | qué mide |
|---|---|
| `afk-surrounded-5` | 5 caminantes alrededor y Alexander quieto 4 s: cuánto daño entra de golpe (`burst03` = máximo en 0,3 s) |
| `fight-mob-5` | un jugador simple (camina hacia el más cercano y golpea) contra 5 caminantes |
| `fight-diagonals-4` | 4 caminantes que llegan en diagonal: cuántos guitarrazos fallan (`whiffPct`) |
| `fight-escolares-6` | 6 escolares (rápidos, 1 de vida, embestida) |
| `dodge-bot-mob-4` | un jugador que solo esquiva lo que el juego le muestra (`z.tell`) |

## La revisión (antes de v0.18)

**Lo bueno.** El sistema es enorme y coherente: 8 direcciones con diagonal normalizada, búfer de pulsación para el
golpe y la Q, hitstop, sacudida y partículas, guitarra que se gasta, puñetes, armas de la calle que se lanzan,
4 armas de mesa, armadura, quite con invulnerabilidad, guitarrazo volador, remate, planchazo, resortera, 5 melodías
con árbol, 4 dificultades. Los zombies tienen 3 sentidos (vista, ruido, contacto), estados claros
(deambular → perseguir → investigar → atacar → golpeado → muerto), 11 formas de moverse con reglas propias (escudo de
la carretilla, cojo vulnerable en la pausa, cantor que agrupa), señoras y jefes con amagos bien dibujados.

**Lo que falla (medido):**
1. **Mordida sin aviso.** El caminante, el escolar y el ciego muerden sin ningún gesto (el «amago» de 0,3 s no se
   ve ni se oye) y si Alexander se alejaba a 10–14 px el zombie seguía en `atacar` con el enfriamiento corriendo:
   al volver a entrar mordía **en el mismo cuadro**. La embestida tampoco avisa.
2. **Sin gracia tras un golpe.** Rodeado por 5 caminantes, quieto: **muerto en 1,6 s**, con **65 de daño en un solo
   cuadro** (las 5 mordidas sincronizadas). Saltar no esquivaba la mordida (salía sin `opts`).
3. **Todos van en fila india** hacia los pies de Alexander y muerden a la vez: no rodean ni se turnan.
4. **El golpe es de 4 direcciones** con arco de 90°: un zombie en diagonal queda justo en el borde. El jugador
   simple falla **~1 de cada 3** guitarrazos.
5. **Profundidad escondida.** El remate (3.er golpe seguido) no tiene contador visible; nada premia leer al
   enemigo (no hay contragolpe); el quite no tiene «quite perfecto».
6. **Balance de dos caras:** una vez que pegas primero, el empuje de 40 px + 0,25 s de aturdimiento encadena al
   caminante hasta que muere (fácil); si te rodean, mueres sin entender por qué (injusto).

### Nota inicial: **6,1 / 10**

| criterio | nota | por qué |
|---|---|---|
| 1. Control del personaje | 7,0 | Responde bien (búfer, quite, salto, 8 direcciones), pero el golpe solo apunta a 4 lados |
| 2. Profundidad del combate | 7,0 | Muchísimas herramientas; combos y técnicas escondidos, nada premia la lectura |
| 3. Enemigos e IA | 6,5 | Mucha variedad de forma de moverse; la pelea de mancha es «todos encima a la vez» |
| 4. Justicia y lectura | 4,5 | Mordidas sin aviso, daño apilado en un cuadro, re-mordida instantánea |
| 5. Balance y dificultad | 5,5 | Bimodal: trivial cuando pegas, muerte instantánea cuando te rodean |

## Iteración 1 — justicia y lectura (`entities.js`, `sfx.js`)
- **Amago de mordida visible:** 0,38 s ± 0,08 (de noche más corto). El zombie se planta, suena `zombie.windup` y
  sobre su cabeza aparece un «!» que se llena (amarillo → rojo parpadeante al final). Se dibuja en la capa de aire.
- **La mordida se esquiva:** al cerrar el amago muerde solo si Alexander sigue a ≤ 14 px. Si no, **muerde aire**
  (`zombie.whiff`) y queda 0,6 s abierto. Pegarle durante el amago se lo corta.
- **Gracia tras un golpe:** 0,6 s en que otra mordida o muletazo común no entra (Alexander parpadea). Los jefes,
  proyectiles y el fuego no cambian. El fuego (que pica de a poquito, < 4) no da gracia.
- **Saltar esquiva la mordida** (ahora pasa `{src:'bite', from}` y respeta el aire, como el resto de golpes).
- **La embestida avisa:** 0,16 s agachado con el «!» y rayitas antes de salir disparado.

| escenario | antes | iteración 1 |
|---|---|---|
| `afk-surrounded-5` | **muerto en 1,6 s**, ráfaga 65 | vivo a los 4 s, 39 de daño, ráfaga 13 |
| `fight-mob-5` | 13 de daño, 31 % de fallos | 0 de daño, 17 % de fallos |
| `dodge-bot-mob-4` | 0 amagos visibles | 3 amagos vistos y esquivados |

**Nota tras la iteración 1: 6,8 / 10** (justicia 4,5 → 7,0; balance 5,5 → 6,0; enemigos 6,5 → 6,8).

## Iteración 2 — la mancha se turna y rodea (`entities.js`)
- **Turnos de mordida:** entre los zombies comunes que persiguen a ≤ 34 px, solo **2** pueden ir a morder (3 en
  BRAVAZO, +1 de noche). Prioridad: el que ya amaga, después el más cercano; el que acaba de morder (o morder aire)
  cede el turno 0,7 s. Jefes, señoras, vehículos, cuatro patas, gusano y carretilla no entran en el reparto.
- **Los que esperan rondan** a 17–24 px: se acomodan de lado, cambian de sentido al chocar o al azar, siempre
  mirando a Alexander. Se ven amenazantes y dejan hueco para pegar. Sin turno tampoco embisten.
- **Llegan en abanico:** entre 22 y 110 px cada uno tuerce hacia su lado (hasta 55 % lateral), así la mancha
  rodea en vez de llegar en fila india por el mismo lado.

| escenario | iteración 1 | iteración 2 |
|---|---|---|
| `afk-surrounded-5` amagos a la vez (`maxTells`) | 5 | **2** |
| `afk-surrounded-5` ráfaga máx. en 0,3 s | 13 | 13 (la presión sigue: quedarse quieto se paga, 65 en 4 s) |
| `fight-mob-5` cobertura del cerco (`surround`) | 0,31 | **0,46** |
| `fight-mob-8` cobertura / fallos del jugador | 0,46 / 24 % | **0,50 / 12 %** |
| `dodge-bot-mob-4` daño recibido | 13 | **0** |

**Nota tras la iteración 2: 7,4 / 10** (enemigos 6,8 → 7,8; justicia 7,0 → 7,6; balance 6,0 → 6,8).

## Iteración 3 — control y profundidad (`entities.js`, `equipo.js`, `fx.js`)
- **Bug arreglado: el quite no salía.** `equipo.js` pedía `p.dashCD <= 0`, pero un Alexander recién hecho
  (`makePlayer`) traía `dashCD` sin definir (`undefined <= 0` es falso): solo funcionaba si algo había llamado
  antes a `ACH.equipo.reset()`. Ahora `makePlayer` lo inicia y la condición es `!(dashCD > 0)`.
- **Puntería suave:** el dibujo sigue en 4 direcciones, pero el arco del golpe se tuerce hacia el zombie más
  cercano dentro de ±65° de la mirada (alcance + 8 px). La estela sigue al golpe. No toca la escoba de 360°.
- **¡CONTRA!:** pegarle a un zombie mientras amaga, se agacha para embestir o acaba de morder aire: daño ×1,5,
  aturdido 0,6 s (en vez de 0,25), hitstop extra, «¡CONTRA!» y `G.stats.contras`. Leer el «!» ahora paga.
- **¡QUITE A TIEMPO!:** si un zombie muerde aire con el quite en curso o recién terminado (0,35 s), devuelve
  10 de aliento para castigarlo (`G.stats.quitesATiempo`).
- **La racha del REMATE se ve:** puntitos bajo los pies (uno por guitarrazo seguido que conectó); con la racha
  lista, el tercero parpadea. La primera vez, una pista explica el remate.

| escenario | iteración 2 | iteración 3 |
|---|---|---|
| `fight-mob-5` guitarrazos para limpiar | 12 | **9** (7 contragolpes) |
| `fight-mob-8` tiempo / guitarrazos | 9,6 s / 16 | **7,3 s / 14** |
| `dodge-only-1` quites que salen / quites a tiempo | 0 / 0 (el bug) | **2 / 2**, 0 de daño |
| `dodge-bot-mob-4` quites a tiempo | 0 | 1 |

## Nota final: **7,9 / 10** (desde 6,1)

| criterio | inicio | it. 1 | it. 2 | it. 3 |
|---|---|---|---|---|
| 1. Control del personaje | 7,0 | 7,0 | 7,0 | **8,2** (quite que funciona, puntería suave) |
| 2. Profundidad del combate | 7,0 | 7,2 | 7,4 | **8,3** (contragolpe, quite a tiempo, racha visible) |
| 3. Enemigos e IA | 6,5 | 6,8 | 7,8 | **7,9** |
| 4. Justicia y lectura | 4,5 | 7,0 | 7,6 | **7,9** |
| 5. Balance y dificultad | 5,5 | 6,0 | 6,8 | **7,0** |
| **Total** | **6,1** | **6,8** | **7,4** | **7,9** |

## Pendiente (lo que falta para pasar de 8)
- **Balance contra jugador activo:** el caminante sigue muriendo en 2 guitarrazos y el empuje lo saca del alcance:
  el bot simple limpia 8 caminantes sin recibir daño. Falta un enemigo común que castigue el pegar a ciegas
  (p. ej. uno que aguante el empuje) y probar BRAVAZO de noche.
- Los zombies de los niveles nuevos (`costaverde/`, `barranco/`, `jesusmaria/`, `pueblolibre/zombis.js`) tienen
  golpes propios sin amago dibujado ni gracia: conviene pasarles `{src:'bite'}` y `z.tell`.
- Animación propia del amago en los sprites (hoy es el «!» y el zombie plantado).
