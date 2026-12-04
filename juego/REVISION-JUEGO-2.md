# ACHORADO v0.19 — Segunda revisión: disfrute, mecánicas, movimiento, armas, personajes, interfaz y fluidez (2026-12-04)

Jugué en Chromium sin ventana a 1280×720: el título, ARMA A TU ALEXANDER, el prólogo en la combi, la Gambetta con el HUD,
peleas contra manchas de 6 zombis, las 4 armas de la mesa en las 4 direcciones, el salto, el quite, la mochila, el árbol, la
pausa y la muerte. Ahí el navegador dibuja sin tarjeta de video (unos 3 cuadros por segundo de verdad), así que para medir
detuve el bucle del juego y lo hice avanzar yo, cuadro por cuadro, con marcas de tiempo inventadas (60, 120 y 144 Hz). Así
salió `tools/motion-lab.js`, que mide la fluidez y los enganches en las esquinas.

La revisión anterior (`REVISION-JUEGO.md`) cubrió la interfaz, la dificultad y el crafteo. Esta mira otras cosas: cómo se
siente moverse, cómo se ve y se mueve todo en pantalla, las armas y lo que corta el ritmo.

## Criterios (1–10 cada uno)
1. **Disfrute.** Las ganas de seguir jugando: lo que premia, lo que sorprende y lo que corta el ritmo.
2. **Mecánicas.** Que las reglas se entiendan, que se puedan leer y que premien jugar bien.
3. **Movimiento del personaje.** Que Alexander responda, no se trabe y se sienta vivo, parado o corriendo.
4. **Armas.** Que cada arma se sienta distinta, se vea su estado y avise antes de romperse.
5. **Diseño de personajes.** Que Alexander, Titina y los zombis tengan carácter y que Alexander se distinga en la mancha.
6. **Interfaz.** Que se lea, que ninguna capa tape a otra y que cada pantalla quepa.
7. **Fluidez.** Que el movimiento en pantalla sea parejo en cualquier monitor y que nada corte la acción.

## Puntajes

| Criterio | Antes | It. 1 | It. 2 | It. 3 | It. 4 | It. 5 |
|---|---|---|---|---|---|---|
| 1. Disfrute | 7,6 | 7,8 | 8,1 | 8,2 | 8,3 | **8,6** |
| 2. Mecánicas | 7,9 | 8,0 | 8,2 | 8,2 | 8,4 | **8,6** |
| 3. Movimiento del personaje | 6,8 | 7,9 | 7,9 | 8,5 | 8,5 | **8,5** |
| 4. Armas | 7,4 | 7,4 | 7,4 | 7,4 | 8,3 | **8,6** |
| 5. Diseño de personajes | 7,6 | 7,6 | 7,6 | 8,3 | 8,3 | **8,4** |
| 6. Interfaz | 7,2 | 7,2 | 8,3 | 8,3 | 8,5 | **8,8** |
| 7. Fluidez | 6,3 | 8,3 | 8,5 | 8,5 | 8,5 | **8,6** |
| **Promedio** | **7,3** | **7,7** | **8,0** | **8,2** | **8,4** | **8,6** |

Iteraciones: 1 fluidez y movimiento · 2 interfaz y cortes de ritmo · 3 movimiento y personaje en pantalla · 4 armas ·
5 mecánicas y disfrute en la mancha.

## La revisión (antes)

**Lo que está muy bien.** El estilo chicha en píxeles es parejo en todo (título, HUD, mochila, árbol, pausa). Alexander tiene
cara, ropa a elección, la guitarra en la espalda y a Titina en el hombro; los zombis son de la calle (cobradores, escolares,
skaters, señoras), con amagos que se leen. El combate es hondo (amago «!», ¡CONTRA!, quite, remate, turnos de la mancha) y las
4 armas de la mesa tienen su propio arco y su peso. Hay muchísimo contenido y humor.

**1. Disfrute (7,6).** Engancha por el humor, Lima y el combate. Lo que baja: el juego se para en plena pelea para un diálogo
(«Aprieta K: creo que me salen canciones con poder.» saltó con 6 zombis encima) y, en la mancha, las frases de cada zombi
tumbado («¡Gracias por su atención!») tapan los avisos que sí importan. Tumbar a tres de un golpe no se celebra.

**2. Mecánicas (7,9).** Muy completas y casi todas a la vista. Pero los diálogos de la guitarra congelan la pelea, los avisos
importantes se pierden (solo caben 3 y las frases de relleno los sacan) y abrir el arco contra la mancha no rinde más que
pegarle a uno.

**3. Movimiento del personaje (6,8).** Responde al toque (8 direcciones, búfer, salto, quite), pero:
- **Se engancha en las esquinas.** `moveCircle` mueve un eje entero o nada. Rozando la esquina de un auto o un poste por 1 px,
  Alexander se para en seco: en 294 roces medidos contra 40 props de la Gambetta, **0 pasaron**.
- Contra una pared se queda hasta 2 px antes (el último paso no entra entero).
- **Quieto es una foto**: el cuadro de parado no se mueve. Correr, frenar o dar media vuelta no levanta nada.

**4. Armas (7,4).** Cada arma tiene arco, alcance, peso (congelado y sacudida) y su golpe dibujado. Pero:
- El palo, el machete, el fierro y la comba **se rompen sin avisar** (solo la guitarra avisa con «¡La viola ya no aguanta!»).
- En el HUD su durabilidad es una raya de 1 px bajo el ícono.
- Tumbar con la comba o con la guitarra se ve igual: el cadáver se desliza 8 px con cualquier arma.

**5. Diseño de personajes (7,6).** Alexander y Titina tienen carácter y los retratos son lindos. Pero en la mancha Alexander
**se pierde**: mide lo mismo que un zombi, sus colores son apagados como la calle y con 4 encima no se sabe dónde está.
Parado no respira.

**6. Interfaz (7,2).**
- **Las barras del HUD se pintan encima de la pausa y de la pantalla de muerte.** `.bar i` tiene `z-index: 1`
  (`pulido-v014.css`) y `.bar` no arma su propio contexto, así que el relleno sale por encima de cualquier pantalla `.screen`.
- **El árbol de melodías no cabe a 1280×720**: se sale ~32 px lógicos por abajo; los botones DEVOLVER PUNTOS y VOLVER quedan
  fuera de la pantalla. A 1280×800 también se sale un poco.
- **La pantalla de muerte** tiene encima los avisos viejos («Que Dios lo bendiga», «¡Racha! ...»), tapando «¡TE COMIERON, CAUSA!».
- **Los globos de voz** (`voces.js`, `z-index: 40`) quedan encima de la pausa, la mochila, el árbol y la muerte.
- Los avisos largos («O o la rueda del mouse: cambias entre la guitarra y las armas de tu correa.») miden más que el hueco al lado
  del HUD y se montan sobre las barras.

**7. Fluidez (6,3).** La simulación va a 60 pasos fijos por segundo y se dibuja sin interpolar. A 60 Hz va bien. En un monitor de
120 o 144 Hz (hoy comunes) el mismo paso se dibuja 2 o 3 veces y luego salta: medido con `motion-lab`, caminando a 144 Hz el
fondo **no se mueve en el 58 % de los cuadros y da 30–89 saltos de 2–3 px** (error de hasta 2 px lógicos = 6 px de pantalla);
a 120 Hz se queda quieto **uno de cada dos cuadros**. Además, dibujar un cuadro cuesta ~30 ms sin tarjeta de video (con tarjeta
no se pudo medir aquí; el juego ya baja la calidad solo si va lento).

## Iteración 1: fluidez y movimiento
- **Interpolación de dibujo** (`game.js` → `eachMover`, `lerpApply`, `lerpRestore`): antes de cada paso se anota dónde estaba
  cada cosa que se mueve (Alexander, Titina, la cámara, zombis, perros y gatos, incluida la altura del salto); al dibujar se
  pone entre ese punto y el actual (alpha = lo que sobra del acumulador) y después se devuelve. La lógica nunca ve la posición
  interpolada. Los saltos de más de 24 px (teletransportes, reapariciones) no se interpolan. Vale para las 3 vistas: la 3D y la
  primera persona envuelven `ACH.render.render`. `?interp=0` lo apaga.
- **Paso de tiempo parejo** (`game.js` → `dtAvg`): si un cuadro dura casi lo mismo que el promedio (±20 %), se usa el promedio;
  así el temblor de ±1–2 ms de las marcas de tiempo del navegador no se ve. Un tirón de verdad pasa tal cual.
- **Moverse sin engancharse** (`entities.js` → `slideMove`, solo Alexander): si un eje choca, avanza la mitad, un cuarto y un
  octavo del paso (se pega al estorbo); si iba casi derecho contra él y corriéndose hasta 6 px de costado ya pasa, resbala hacia
  ese lado a su velocidad. Prueba con `moveCircle` sobre una copia, así respeta la capa del puente de Barranco.

| `motion-lab` (Gambetta, caminando y corriendo al este) | antes | iteración 1 |
|---|---|---|
| 144 Hz caminando: cuadros quietos / saltos / error máx. | 125 de 215 / 30 / 1,33 px | 96 de 215 / **0** / 0,77 px (0-1-0-1 parejo) |
| 144 Hz corriendo | 126 de 215 / 89 / 2,02 px | 13 de 215 / **0** / 0,85 px |
| 120 Hz caminando | 89 de 179 / 30 / 0,99 px | 60 de 179 / **0** / 0,66 px |
| 120 Hz corriendo | 90 de 179 / 22 / 1,82 px | 0 de 179 / **0** / 0,61 px |
| 60 Hz (±1,5 ms de temblor) | 0 saltos, 0,66 / 0,49 px | 0 saltos, 0,9 / 1,02 px (igual de parejo: 1-1-2) |
| Roces de esquina que pasan | **0 de 294** | **272 de 294** (los 22 que no, tienen otro estorbo al lado) |

## Iteración 2: interfaz y cortes de ritmo
- **Barras del HUD en su lugar** (`game.css`, `habilidades.css`): `.bar` y `.habxpbar` llevan `isolation: isolate`; el relleno
  ya no se pinta encima de la pausa, la muerte ni otras pantallas.
- **El árbol cabe** (`game.js` → `body.view-short`, `habilidades.css`): con la vista baja (menos de 268 px lógicos de alto:
  1280×720, 1366×768, 1280×800) el árbol se compacta (menos aire entre filas, discos y relleno más chicos). Si aun así no entra,
  se desplaza por dentro en vez de salirse. Medido: a 1280×720 el contenido pasaba 95 px de pantalla del afiche; ahora entra
  entero, con los botones de abajo, en las 5 resoluciones probadas.
- **Muerte limpia** (`game.css`): en la pantalla de muerte no se dibujan los avisos; quedan el título, lo que se cayó y el consejo.
- **Globos de voz** (`game.css`): no se ven en pausa, muerte, victoria, título, el cuarto, la mochila, el árbol ni la mesa.
- **Los diálogos de la guitarra esperan** (`habilidades.js` → `inFight`): «Aprieta K...» y el premio de la jefa ya no congelan
  una pelea. Esperan a que nadie te persiga ni te ataque a menos de 170 px y a que no te hayan pegado recién (y después, como
  antes, 2,5 s de calma).

## Iteración 3: movimiento y personaje en pantalla
- **Respira** (`volumen.js` → `PL.idleT`): tras 0,4 s parado (sin golpear, saltar ni hacer el quite), cada 0,7 s el cuadro de
  Alexander baja 1 px desde los pies: pecho y cabeza suben y bajan.
- **El paso se ve** (`entities.js`): polvito al arrancar a correr, en cada pisada corriendo, al dar media vuelta corriendo
  (derrape) y al frenar de golpe. En el aire no.
- **Alexander se distingue en la mancha** (`render.js` → `drawPlayerRing`): con 2 o más zombis vivos a menos de 40 px aparece
  bajo sus pies un anillo de píxeles amarillo con borde oscuro (entra y sale en 0,2 s). Sin nadie cerca no está, así la calle
  se ve limpia.

## Iteración 4: armas
- **Las armas avisan antes de romperse** (`armas.js` → `warnLow`): al bajar del 25 % suena el crujido de la guitarra y sale
  «¡El machete ya no aguanta!» (palo, fierro y comba igual).
- **Se ve en el HUD** (`equipo.js` → `syncHud`): la barrita de lo que llevas en la mano tiene 2 px (antes 1) y, por debajo del
  25 %, la casilla se pone rosada.
- **El peso se nota al tumbar** (`entities.js` → `hitZombie`): el cadáver sale volando según el empuje del arma (antes 8 px con
  todo): guitarra 8 px, palo 9, fierro 12, comba 24, y el remate más.

## Iteración 5: mecánicas y disfrute en la mancha
- **¡DOBLETE!, ¡TRIPLETE!, ¡QUÉ MANCHA!** (`entities.js` → `multiKill`): tumbar a 2, 3 o 4+ de un solo golpe pone el letrero
  sobre Alexander (encima de los ¡ZAS! de cada golpe), sacude la cámara y devuelve **8 de aliento por cada tumbado de más**.
  Pararse bien y abrir el arco (la comba, el machete) contra la mancha ahora rinde. Se cuenta en `G.stats.multi`.
  Medido: 3 escolares de un machetazo → ¡TRIPLETE! y el aliento pasa de 31 (después del golpe) a 47.
- **Los avisos importantes no se pierden** (`hud.js` → `toast(text, {low})`): las frases al tumbar un zombi son relleno. Sale
  como mucho una cada 2,5 s, nunca saca a un aviso de verdad (si no hay sitio, no sale) y es la primera en irse cuando llega uno
  importante. Medido: 3 avisos + 5 frases seguidas → quedan los 3 avisos.
- **Los avisos largos parten en dos líneas** (`game.css`): miden como mucho el hueco entre la caja del HUD y el borde.

## Cómo se verificó
- `for s in build*.sh; do sh "$s"; done` → `node tools/smoke-test.js` (todas las páginas y vistas sin errores de JS) →
  `node tools/i18n-check.js` (0 sin traducir: los 8 textos nuevos están en `en.js` y `ja.js`).
- `node tools/motion-lab.js` (nuevo; `--interp=0` para comparar sin interpolación, `--src` para probar sin construir): la tabla
  de la iteración 1.
- `node tools/combat-lab.js --seeds=8`: la pelea sigue en los mismos rangos que la revisión anterior (el resbalón en las
  esquinas y el aliento del ¡DOBLETE! no la rompen; esa revisión ya avisaba que estos números se mueven unos puntos entre corridas):

| escenario (8 semillas) | daño prom. (REVISION-JUEGO.md) | daño prom. ahora | muertes |
|---|---|---|---|
| `fight-mob-8` | 1,6 | 3,3 | 0 |
| `mash-macizos-4` (a ciegas) | 21–28 | 16,3 | 0 |
| `reader-macizos-4` (leer el «!») | 0 | 1,6 | 0 |
| `machete-macizos-4` | 6,5 | 6,5 | 0 |
| `breaker-comba-macizos-4` | 0 | 0 | 0 |
| `fight-mob-8-mix` | 19,5 | 14,6 | 0 |
| `bravazo-night-fight-6` (a ciegas) | 80,5 (1 muerte) | 69,5 | 3 |
| `bravazo-night-reader-6` | 6 | 8 | 0 |
- Capturas: pausa, muerte, mochila y árbol (antes y después, y el árbol a 1280×720, 1366×768, 1280×800, 1920×1080 y 1024×768),
  el anillo en la mancha, el polvo al correr y al derrapar, la respiración, la casilla rosada del machete gastado y el aviso
  largo partido en dos líneas.
- Pruebas en la página: el machete al 27 % da el aviso al siguiente golpe; un machetazo a 3 escolares da ¡TRIPLETE! y +16 de
  aliento; 3 avisos importantes + 5 frases → quedan los 3 avisos.

## Lo que queda
- **Fluidez:** no se pudo medir el costo de dibujo con tarjeta de video (aquí, sin ella, ~30 ms por cuadro). Si en algún equipo
  real va lento, mirar primero `render.js` (las capas de luz y de personajes) y la calidad automática.
- **Movimiento:** la cámara y Alexander se redondean por separado al píxel lógico, así que Alexander todavía tiembla ±1 px
  lógico contra el fondo mientras la cámara lo alcanza. Un redondeo atado a Alexander lo dejaría quieto.
- **Armas:** el golpe y el arma en la mano siguen siendo el ícono girado (lo decía la revisión anterior); un cuadro dibujado a
  mano por arma se vería mejor.
- **Interfaz:** al empezar un nivel se juntan el objetivo, la pista del tutorial, «¡Subiste de nivel!» y los avisos: son muchos
  carteles a la vez en los primeros segundos.
- **Personajes:** el polvo al correr es sutil sobre el asfalto mojado; los zombis quietos tampoco respiran.
