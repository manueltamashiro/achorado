# ACHORADO v0.19 — Revisión del juego: interfaz, mecánicas, dificultad, crafteo y disfrute (2026-12-02)

Jugué en Chromium sin ventana (1280×720 y un iPhone 13 en horizontal): el título y sus pantallas (partida nueva, dificultad,
ARMA A TU ALEXANDER), el prólogo, la Gambetta con el HUD, la mochila, el recetario, la mesa de trabajo, el árbol de melodías, la
pausa (controles, opciones), la muerte y la victoria. El combate lo medí con `tools/combat-lab.js`, y el botín y las recetas los
revisé en el código (`inventario.js`, `catalogo.js`, `equipo.js`, `dificultad.js`).

## Criterios (0–10 cada uno)
1. **Interfaz y menús.** Que se lea, que se llegue rápido a jugar y que ninguna pantalla tape a otra.
2. **Mecánicas.** Que mover, pelear, esquivar, las armas, la armadura y las melodías respondan y se entiendan.
3. **Dificultad.** Que la curva sea pareja, que no sea ni trivial ni injusta, y que las 4 dificultades se noten.
4. **Crafteo.** Que se sepa qué armar, de dónde salen los materiales, que valga la pena armar y que se note lo armado.
5. **Disfrute en general.** Las ganas de seguir jugando: lo que te enseña, lo que te premia y lo que te frustra.

## Puntajes

| Criterio | Antes | It. 1 | It. 2 | It. 3 | It. 4 | It. 5 | It. 6 | It. 7 | It. 8 | It. 9 | It. 10 |
|---|---|---|---|---|---|---|---|---|---|---|---|
| 1. Interfaz y menús | 7,0 | 8,0 | 8,2 | 8,2 | 8,4 | 8,4 | 8,6 | 8,6 | 8,6 | 8,6 | **8,8** |
| 2. Mecánicas | 7,6 | 7,6 | 7,6 | 8,0 | 8,2 | 8,2 | 8,2 | 8,6 | 8,6 | 8,9 | **8,9** |
| 3. Dificultad | 6,3 | 6,3 | 6,3 | 7,6 | 7,6 | 8,2 | 8,2 | 8,2 | 8,5 | 8,5 | **8,5** |
| 4. Crafteo | 6,0 | 6,0 | 7,6 | 7,6 | 8,0 | 8,0 | 8,5 | 8,5 | 8,5 | 8,6 | **8,8** |
| 5. Disfrute en general | 7,2 | 7,5 | 7,7 | 7,9 | 8,3 | 8,4 | 8,5 | 8,6 | 8,7 | 8,8 | **8,8** |
| **Promedio** | **6,8** | **7,1** | **7,5** | **7,9** | **8,1** | **8,2** | **8,4** | **8,5** | **8,6** | **8,7** | **8,8** |

Iteraciones: 1 interfaz · 2 crafteo · 3 dificultad (el macizo) · 4 mecánicas y disfrute · 5 calor del nivel · 6 crafteo e
interfaz · 7 armas de la correa · 8 dificultad medible y a la vista · 9 el arma en la mano y la comba · 10 un panel por lugar.

Cada tanda (1–4, 5–7, 8–10) ataca la lista de pendientes que dejó la anterior.

## La revisión (antes)

**Lo que está muy bien.** El arte pixel y el estilo de afiche chicha son coherentes en todas las pantallas (título, pausa,
árbol, mochila). El prólogo en la combi es una gran primera escena. Hay muchísimo contenido: 11 niveles, jefes con
despedida, cuarto propio, tiendas, 3 idiomas y táctil. El combate ya tenía amagos visibles, turnos, ¡CONTRA! y quite (COMBATE.md).

**1. Interfaz y menús (7,0)**
- En ARMA A TU ALEXANDER, ENTER sobre una fila **cambiaba la opción** en vez de aceptar. Para llegar a «¡A LA CALLE!» había
  que apretar 9 teclas, y si caías en AL AZAR cada ENTER te volvía a sortear el personaje.
- El título mostraba **20 controles** en una franja. Nadie los lee, y las teclas ya se enseñan jugando (`tutorial.js`).
- La barra de la guitarra y la del aliento eran **del mismo verde**, una encima de la otra.
- Con un diálogo en pantalla se podía abrir la mochila o el árbol por debajo, y quedaban dos ventanas encimadas.
- En el celu, la pista del tutorial (p. ej. «¡Subiste de nivel!») salía **encima del botón QUITE**.
- La pantalla de muerte no decía qué se perdió ni enseñaba nada.
- La mesa de trabajo usaba letra Silkscreen de 4,5u: era la pantalla más difícil de leer del juego.

**2. Mecánicas (7,6).** Hay muchas herramientas y responden bien. Pero la armadura no se veía puesta (solo en el HUD), y los
golpes cuerpo a cuerpo de Costa Verde y del jaranero de Barranco tenían su propio aviso, sin el «!» ni el ¡CONTRA! del resto.

**3. Dificultad (6,3).** Era bimodal, como ya decía COMBATE.md. Si pegas primero, el empuje y el aturdimiento encadenan al
caminante hasta que muere: el bot simple limpiaba 8 caminantes con **13 de daño** y 5 con **0**. Pegar sin parar cortaba
cualquier amago, así que nada obligaba a leer el «!». Solo te mataban cuando te rodeaban.

**4. Crafteo (6,0)**
- Las recetas no dicen **de dónde sale** cada material: solo «TE FALTA: 1 jebe».
- Los zombis comunes, que es lo que más se pelea, **casi no sueltan materiales** (solo la carretilla y la bici). Los
  materiales salen de romper cosas, y el juego no lo cuenta.
- No hay forma de **fijarse una meta** («quiero el machete»): para ver cuánto te falta hay que abrir el recetario.
- Lo armado (cascos, chalecos) no se ve en el personaje.

**5. Disfrute (7,2).** El encanto, el humor y los lugares de Lima enganchan. Lo que bajaba la nota era la fricción: la
pantalla de personaje, la muralla de teclas, morir sin entender por qué y un crafteo que no se sabía cómo alimentar.

## Iteración 1: interfaz y menús
- **ARMA A TU ALEXANDER** (`partida.js`, `personaje.js`): ENTER sobre una fila de opción salta a «¡A LA CALLE!» (o LISTO), y
  otro ENTER empieza. ←/→ siguen cambiando la opción y el clic también. La pista dice «ENTER listo».
- **Título** (`index.html`): 7 controles esenciales y «ESC pausa · todos los controles». La lista completa sigue en PAUSA ▸ CONTROLES.
- **Pantalla de muerte** (`game.js`, `game.css`): debajo de «¡TE COMIERON, CAUSA!» dice **qué se te cayó** («SE TE CAYÓ: 4
  sencillos, 1 anticucho») y da un **CONSEJO** de pelea que va rotando: el «!», el quite, el remate, la bulla, los que rondan,
  El Último Rasgueo, la armadura, comer antes y el macizo (iteración 3). Dura 3 s en vez de 2,5 s.
- **HUD** (`hud.js`): la barra de la guitarra sana ahora es color madera, distinta del verde del aliento.
- **Diálogos** (`dialogo.js`): mientras hay un diálogo, I, L, K, H y P no abren nada por debajo.
- **Táctil** (`game.css`): la pista del tutorial va arriba, bajo la fila de botones, y ya no tapa QUITE ni SALTAR.

## Iteración 2: crafteo
- **DÓNDE** (`inventario.js` → `ACH.inv.matSource/whereText`): cada receta incompleta dice dónde se consigue lo que falta,
  en el recetario y en la mesa. Por ejemplo, «DÓNDE: CHATARRA: rompe carros, postes, refris y teles · JEBE: llantas, mototaxis
  y bicis».
- **SEGUIR una receta** (T o el botón SEGUIR, en el recetario y en la mesa): el HUD muestra la receta con lo que llevas de cada
  material. En las recetas de la mesa también cuentan los baúles. Cuando ya tienes todo, avisa una vez: «¡Ya tienes todo
  para PALO CON CLAVOS! Ármalo en la mesa de tu cuarto (H).» Al armarla, deja de seguirse.
  Se guarda en `localStorage['achorado.seguir.v1']`.
- **Pelear da materiales**: caminantes, escolares, ciegos y cobradores sueltan un material el **14 %** de las veces (chatarra
  35 %, trapo 30 %, tablas 20 %, jebe 15 %).
- **Mesa de trabajo más legible**: nombres a 7u, datos y materiales en la letra de mano a 6,5u, y las filas que no se pueden
  armar menos apagadas.

## Iteración 3: dificultad
- **El caminante MACIZO** (`entities.js`, `dificultad.js` → `macizoChance`), con **casco de obra amarillo**: 8 % en Tranqui,
  15 % en Achorado y 25 % en Bravazo (nunca en Papaya). Tiene +2 de vida, el empuje lo mueve al 30 % y el golpe común lo
  aturde al 40 %. Además, su **amago es blindado**: pegarle mientras amaga no se lo corta ni cuenta como contragolpe
  («¡AGUANTA!», con ruido de lata). Se le gana esquivando la mordida y pegándole cuando muerde aire: eso sí es ¡CONTRA!, con
  el aturdimiento completo. La primera vez que pasa, una pista lo explica. Da 15 XP y suelta 1–2 chatarras.
- **Amagos parejos en todos los niveles**: los golpes cuerpo a cuerpo de Costa Verde (surfista, seguridad) y el zapateo del
  jaranero de Barranco muestran el mismo «!» y aceptan el ¡CONTRA!. Pegarles durante el aviso les corta el golpe
  (`z.xTell` / `z.xTellCut`).
- **combat-lab**: tres escenarios nuevos (`mash-macizos-4`, `reader-macizos-4`, `fight-mob-8-mix`) y un bot «lector» que se
  aparta del amago, hace el quite al final y castiga cuando el zombi muerde aire.

| escenario | antes | iteración 3 |
|---|---|---|
| `mash-macizos-4` (pegar sin parar a 4 macizos) | — (sin macizos: 0 de daño) | **39 de daño**, 3 mordidas |
| `reader-macizos-4` (leer el «!» y castigar el aire) | — | **0 de daño**, 9 quites a tiempo, 7 contragolpes |
| `fight-mob-8-mix` (8 caminantes con el sorteo de Achorado) | 13 de daño (`fight-mob-8`) | **26 de daño** |
| escenarios de siempre (sin macizos) | iguales | iguales (`afk-surrounded-5` 65, `fight-mob-5` 0, `dodge-only-1` 2 quites) |

## Iteración 4: mecánicas y disfrute
- **La armadura se ve puesta** (`equipo.js`, gancho `ysort`): casco de obra o de moto (con visor) en la cabeza, chaleco de
  cartón, de llanta o peto de lata en el pecho, y rodilleras o canilleras. Se dibujan en las 4 direcciones y en el aire, y el
  color se apaga a medida que se gastan.
- **La victoria cuenta cómo peleaste** (`hud.js`): contragolpes, quites a tiempo y un **ESTILO** (NOVATO, CAUSA, BRAVO o
  ACHORADO) según tus contras, tus quites, los fans y las muertes.
- **HUD más liviano al empezar**: en la compu, la barra rápida vacía no ocupa lugar. Aparece con el primer objeto que se
  pone ahí solo.

## Iteración 5: dificultad dentro del nivel
- **El CALOR del nivel** (`dificultad.js` → `ACH.dif.calor/rampa`, `entities.js`): va de 0 a 1 con los zombis que tumbas en
  el nivel (36) o con el tiempo que llevas en él (10 min), lo que llegue antes. Con el nivel encendido, los zombis reaparecen
  hasta un 40 % más seguido, el tope de la población sube un 25 % y los macizos pasan de ×0,6 a ×1,4 (en Achorado, del 9 % al
  21 %). Pesa ×0,6 en Tranqui, ×1,2 en Bravazo y nada en Papaya.
- **Se avisa**: a la mitad suena el golpe de la mancha y sale «¡La mancha se está calentando! Ahora reaparecen más seguido y
  salen más macizos.». Al llenarse sale «¡Se armó la mancha completa! Ya no se enfría: lee el «!» y contragolpea.».
- **BRAVAZO de noche, probado** (`combat-lab.js`, con `dif`, `night` y `calor` por escenario y `--only=`): pegar sin parar a 6
  zombis te mata o te deja al borde (96–100 de daño); el bot lector suele salir con 0–16 de daño. Es duro, pero se lee: no
  hay ráfagas injustas (el máximo es 16 en 0,3 s, una sola mordida). **Ojo:** de noche el nivel suelta zombis extra según el
  estado del mundo, así que estos escenarios varían mucho entre corridas (en una corrida completa el lector murió); hay que
  mirarlos varias veces, no una.

| escenario | resultado (4 corridas) |
|---|---|
| `bravazo-night-fight-6` (pegar a ciegas, noche, calor 1) | muere a los 8 s, o sobrevive con 96 de daño |
| `bravazo-night-reader-6` (leer el «!», noche, calor 1) | 0, 16 y 16 de daño (los tumba a todos en ~14 s); una vez murió |
| `bravazo-night-reader-3m` (3 macizos de noche) | **0 de daño** siempre (lento: el bot no remata) |
| `fight-mob-8-mix` con calor 0,5 | 39–52 de daño (antes, sin calor: 26) |

## Iteración 6: crafteo e interfaz
- **Una sola regla para contar** (`inventario.js`, `equipo.js`): siempre cuenta lo de la mochila; las recetas de la mesa y
  todo lo que armas dentro de tu cuarto suman además lo de tus baúles (y lo gastan después de la mochila). El recetario lo
  dice arriba de la lista. Antes el recetario decía «TE FALTA: 1 chatarra» aunque la tuvieras en el baúl.
- **Del recetario a la mesa**: una receta de la mesa con todo listo dice «TIENES TODO · ÁRMALO EN LA MESA DE TU CUARTO (H)».
  En tu cuarto, el botón dice **A LA MESA** y abre la mesa de trabajo con esa receta elegida (ENTER para armarla).
- **La mesa lista todas las recetas** (las suyas primero): en tu cuarto puedes armar vendas o molotovs con lo de los baúles.
- **Mismo estilo**: la mesa usa las fichas de material del recetario («TABLAS 2/2» en verde o rosado), el botón ARMAR
  naranja, la fila lista en verde y los muebles con su nombre («BAÚL DE LATA», no «BAULLATA»).
- **«PROBAR NIVEL · prueba» → «ELEGIR DISTRITO · salto rápido»** (`saltos.js`, `partida.js`): en el título solo sale si ya
  tienes una partida guardada (quien juega por primera vez ve PARTIDA NUEVA, PERSONAJE e IDIOMA). Sigue en la pausa, con un
  texto que explica lo que hace: «Vuelve al inicio de un distrito con tu mochila. No cuenta como nivel ganado ni abre el mapa.».

## Iteración 7: las armas de la correa
- **Golpe propio** (`armas.js` → `def.swingArt`, `drawSwingArt`): con el palo, el machete, el fierro o la comba en la mano,
  Alexander ya no hace el guitarrazo (con la guitarra) al lado de un arma quieta. Usa el brazo del puñete y el arma barre su
  propio arco desde la mano: se echa atrás, corta rápido y se queda en el remate. El mango sigue al puño cuadro a cuadro, el
  ancho del barrido es el `arc` del arma (el fierro casi pincha, la comba hace un arco grande por encima) y de espaldas el
  arma pasa por encima de la cabeza.
- **El peso se siente** (`equipo.js` → `WEAPONS[id].peso`): al conectar, la comba congela 0,13 s, sacude la cámara 5 px y
  levanta polvo; el fierro congela 0,09 s y sacude 3 px. El machete y el palo se quedan livianos (0,07 s, lo de siempre).

## Iteración 8: dificultad medible y a la vista
- **El laboratorio ya no tira dados con el reloj** (`combat-lab.js`): para el bucle de cuadros y avanza la simulación a paso
  fijo (`ACH.game.step`, 1/60 s), sin el guion del nivel (la mancha nocturna de la Gambetta cada 45 s, los gallinazos y las
  carretillas). Con la misma semilla, la misma pelea. La variación de la iteración 5 venía de ahí: la mancha nocturna caía
  o no según cuánto tiempo llevaba corriendo el laboratorio.
- **`--seeds=N`**: cada escenario con N semillas, con promedio, mínimo, máximo, muertes y peleas sin daño. Una pelea es una
  muestra, no un veredicto. Con 8 semillas:

| escenario (8 semillas) | daño promedio | mín–máx | muertes | sin daño |
|---|---|---|---|---|
| `mash-macizos-4` (pegar a ciegas a 4 macizos) | 22,8 | 0–39 | 0 | 2 de 8 |
| `reader-macizos-4` (leer el «!») | **0** | 0–0 | 0 | 8 de 8 |
| `fight-mob-8` (8 caminantes, sin macizos) | 1,6 | 0–13 | 0 | 7 de 8 |
| `fight-mob-8-mix` (con macizos, calor 0,5) | 19,5 | 0–52 | 0 | 3 de 8 |
| `bravazo-night-fight-6` (pegar a ciegas) | 80,5 | 32–100 | 1 | 0 de 8 |
| `bravazo-night-reader-6` (leer el «!») | **6** | 0–32 | 0 | 6 de 8 |
| `bravazo-night-reader-3m` (3 macizos de noche) | 0 | 0–0 | 0 | 8 de 8 |

  Conclusión: leer el «!» casi siempre sale gratis; pegar a ciegas cuesta, y de noche en Bravazo cuesta mucho. La brecha es
  la que buscábamos. Pegar a ciegas a los macizos todavía sale gratis 1 de cada 4 veces.
- **El calor se ve** (`hud.js` → `syncCalor`, `game.css`): una barrita con llama debajo de los FANS. Se llena con el calor del
  nivel: amarilla, naranja desde la mitad y roja, latiendo, al llenarse. En Papaya no sale.

## Iteración 9: el arma en la mano y la comba con oficio
- **El arma se lleva en la mano** (`armas.js` → `drawHoldArt`): sin pegar, el palo, el machete, el fierro o la comba ya no
  flotan al lado de Alexander: van en su mano, apoyados al hombro, en las 4 direcciones (de espaldas, detrás de él), y suben y
  bajan con el paso.
- **La comba rompe la guardia** (`entities.js` → `opts.guard`, `equipo.js`): un comabazo que llega mientras el macizo amaga le
  corta la mordida y lo aturde del todo («¡GUARDIA ROTA!»). No cuenta como ¡CONTRA!: eso sigue siendo esquivar y castigar el
  aire. La mesa lo dice («rompe cascos») y la descripción también. Así cada arma tiene su lugar contra el macizo:

| escenario (8 semillas) | daño promedio | sin daño | tiempo |
|---|---|---|---|
| guitarra a ciegas (`mash-macizos-4`) | 21–28 | 1–3 de 8 | 5,3 s |
| comba a ciegas (`comba-macizos-4`) | 31 | 0 de 8 | 5,2 s |
| machete a ciegas (`machete-macizos-4`) | 6,5 | 4 de 8 | 3,0 s |
| comba a tiempo, sobre el «!» (`breaker-comba-macizos-4`, bot nuevo) | **0** | 8 de 8 | **8,1 s** |
| esquivar y castigar (`reader-macizos-4`) | **0** | 8 de 8 | 15,5 s |

  La comba a ciegas es lo peor (lenta: te muerden en la vuelta); soltada sobre el «!» limpia a los 4 sin daño y en la mitad
  de tiempo que esquivando. El machete los vuelve fáciles hasta pegando a ciegas: es el premio de armarlo (y se gasta).
- **combat-lab**: `weapon` por escenario (pelea con un arma de la correa) y el bot `breaker`. Ojo: aun a paso fijo, lo que
  dejó el escenario anterior mueve un poco los números (el macizo a ciegas dio 21, 23 y 28 de promedio en tres corridas).

## Iteración 10: un panel por lugar y ELEGIR DISTRITO terminado
- **En tu cuarto, L abre la MESA DE TRABAJO** (`base.js`, `equipo.js`): la mesa ya lista todas las recetas y cuenta los
  baúles, así que en el cuarto hay un solo lugar para armar. En la calle, L sigue abriendo el recetario. Dentro de la mesa,
  I pasa a la mochila y L (o ESC, o E) la cierra.
- **SEGUIR en la mesa**: cada receta tiene su botón SEGUIR / SIGUIENDO, igual que en el recetario (antes solo con la tecla T).
- **ELEGIR DISTRITO solo abre a donde ya llegaste** (`saltos.js`): el Callao siempre, los niveles que ganaste y el que sigue
  a uno ganado. Los demás salen apagados, con su nombre, y no hacen nada. El texto lo explica: «Los apagados se abren
  jugando.». Para probar todos (la dueña): `ACH.cfg.saltosTodo = true` o `?prueba` en la dirección.
- **Después: ELEGIR DISTRITO abre todos otra vez** (`saltos.js`, a pedido de la dueña): `ACH.cfg.saltosTodo` ahora es
  `true` por defecto, así que ningún distrito sale apagado y el texto dice «Vuelve al inicio de cualquier distrito, con tu
  mochila.». Para volver al candado de la it. 10: `ACH.cfg.saltosTodo = false`.

## Cómo se verificó
- `for s in build*.sh; do sh "$s"; done` → `node tools/smoke-test.js` (las 14 cargas sin errores de JS) →
  `node tools/i18n-check.js` (0 sin traducir: todos los textos nuevos están en `en.js` / `ja.js`).
- `node tools/combat-lab.js` antes y después de cada cambio de combate (las tablas de arriba). Con `--only=bravazo` corre
  solo los escenarios de Bravazo de noche.
- Capturas de cada pantalla tocada: título (con y sin partida guardada), personaje, muerte, HUD, recetario (en la calle y en
  el cuarto), mesa, pista táctil, armadura en las 4 direcciones, victoria y el golpe del machete y la comba (5 momentos × 4
  direcciones).
- Segunda tanda: `node tools/combat-lab.js --seeds=8` (las tablas de las iteraciones 8 y 9), la barrita del calor en sus
  tres colores y escondida en Papaya, el arma en la mano en las 4 direcciones, la comba que corta el amago sin contar como
  ¡CONTRA!, L en el cuarto → mesa → SEGUIR → I → mochila, y ELEGIR DISTRITO con una partida nueva (solo el Callao) y con
  `?prueba` (todos).
- Pruebas en la página: el calor sube los macizos de 8 % a 20 % en Achorado (41 % en Bravazo, 0 en Papaya) y los dos avisos
  salen una vez; A LA MESA abre la mesa con la receta y armarla gasta la chatarra del baúl; la comba conecta con 0,13 s de
  congelado y sacudida.

## Lo que queda (después de la iteración 10)
- **Mecánicas:** el golpe y el arma en la mano son el arte del ícono girado; un cuadro dibujado a mano por arma se vería
  mejor. El machete vuelve fáciles a los macizos aun pegando a ciegas (6,5 de daño promedio): si molesta, que el macizo le
  resista el filo, o que el machete se gaste más contra él.
- **Dificultad:** pegar a ciegas a los macizos todavía sale gratis 1 de cada 4 veces; los números del calor (36 zombis o
  10 min) siguen saliendo del laboratorio y falta jugarlos de verdad. El laboratorio quedó a paso fijo, pero lo que deja un
  escenario todavía mueve un poco al siguiente.
- **Interfaz:** ELEGIR DISTRITO decide «a dónde llegaste» con el progreso de niveles ganados (`achorado.progreso.v1`). Se
  probó con una partida nueva y con `?prueba`; falta probarlo con una partida avanzada de verdad.
- **Crafteo:** no se puede armar de a varios (5 vendas de una vez), y el recetario sigue en la mochila también dentro del
  cuarto (pestaña RECETARIO), aunque L ya lleva a la mesa.
