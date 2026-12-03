# ACHORADO v0.19 — Titina pelea: distrae, confunde y apoya en combate (contrato)

## Lo que pidió el dueño
- La **vista de paloma** (Q marcaba a todos los zombies cercanos con flechitas rosadas 4 s) **no servía**: se quita.
- En su lugar Titina **distrae** y **confunde** a los zombies.
- Se agregan al **árbol de habilidades** otras cosas que Titina hace para apoyar a Alexander, **combate incluido**. «Sé creativo y aprende de otros juegos.»

## Ideas tomadas de otros juegos (sin copiar nada)
| idea | de dónde viene el patrón | en ACHORADO |
|---|---|---|
| Distraer para pegar por la espalda | señuelos y ruido de los juegos de sigilo | ¡ALBOROTO! + ¡DESPREVENIDO! (daño ×2) |
| Confusión: el enemigo ataca a sus aliados | estado «confusión» clásico de los RPG | los mareados se pegan entre ellos |
| Cuervos que ciegan | invocaciones de druida en los ARPG | PICOTAZO AL OJO |
| Compañero que se suma a los combos | dúos héroe + pájaro de los plataformeros | ALA CON ALA |
| Compañero que te avisa y te cuida | mascotas de apoyo de los juegos de cacería | OJO EN LA NUCA, DESQUITE |
| Ataque aéreo en línea | «air strike» de los juegos de acción | BOMBARDEO CHALACO (con humor limeño: en Lima dicen que si te cae, **trae suerte**) |

## Controles (sin teclas nuevas: todo en Q, así funciona igual en teclado, mando —botón Y— y táctil —botón TITINA—)
- **Q** (Titina en el hombro): **¡ALBOROTO!**
- **Q otra vez** con Titina en pleno alboroto: **PICOTAZO AL OJO** (si está aprendido; si no, la llama de vuelta).
- **Mantener Q 0,4 s** (con el bombardeo aprendido y listo): **BOMBARDEO CHALACO**. Si se suelta antes, sale el alboroto.
- Con el árbol abierto, **Q** (o ← / →) cambia entre las pestañas **♪ MELODÍAS** y **TITINA**.

## ¡ALBOROTO! (la raíz de la rama, gratis desde el inicio)
- Titina vuela (170 px/s) al montón de zombies de adelante: el zombie con más vecinos en el radio a ≤ 150 px (preferencia por los que están delante);
  si no hay nadie, a 64 px delante de Alexander. Revolotea en círculos chiquitos encima y hace ruido (`emitNoise`, radio × 1,7 cada 1,2 s): jala a los de más allá.
- **Distraídos** (`z.titDistT`): los zombies en el radio dejan a Alexander, la persiguen por debajo mirando arriba y manotean al aire. No muerden.
  Sobre la cabeza: **«^»** rosado que salta (no «!»: ese es el amago de mordida).
- **¡DESPREVENIDO!**: el primer golpe a un distraído pega **el doble** y lo despierta (no se vuelve a distraer en ese alboroto).
- Cuando Titina se va (se acaba el tiempo, se la llama o pasa a la picada), los distraídos quedan **mareados** (`z.titConfT`).
- **Mareados**: no ven a Alexander, se tambalean al azar al 55 % y **le pegan al zombie que tengan al lado** (0,5 de daño, cada ~1 s; el que recibe queda viendo estrellas 1,2 s).
  Las muertes así cuentan como fans, XP y botín. Sobre la cabeza: **«?»** con estrellitas.
- Bosses (`boss`, `jefe`, `dronBoss`, `presi`) y los zombies sociales (músicos, bailarines) no se distraen ni se marean.
- `G.qT` = segundos de alboroto que quedan (Miraflores: las abejas siguen a Titina; el gato posa para el retrato). `G.qCD` = la espera.

| | base | rango 1 | rango 2 | rango 3 (ALBOROTO DE PLAZA) |
|---|---|---|---|---|
| radio | 56 | 68 | 80 | 92 px |
| dura | 4 | 5 | 6 | 7 s |
| mareo al irse | 1,5 | 2,5 | 3,5 | 4,5 s |
| espera | 15 | 14 | 12 | 10 s |

## La rama TITINA del árbol (K ▸ pestaña TITINA). Cuesta los mismos puntos que las melodías; no gasta SABOR.
```
 ALBOROTO DE PLAZA ── TITINA (raíz, Q) ── ALA CON ALA
        |                                     |
 PICOTAZO AL OJO                        OJO EN LA NUCA
          \                                   |
           BOMBARDEO CHALACO ────────── DESQUITE
```
| nodo | pide | rangos | efecto (rango 1 / 2 / 3) |
|---|---|---|---|
| **ALBOROTO DE PLAZA** | — | 3 | mejora la Q (tabla de arriba) |
| **PICOTAZO AL OJO** (Q otra vez) | Alboroto 1 | 3 | baja en picada (260 px/s) y pica el ojo a **1 / 2 / 3** zombies cerca de ella: 0,5 de daño y **mareados 4 / 5 / 6 s**. Luego vuelve. |
| **ALA CON ALA** (pasiva) | — | 3 | con Titina en el hombro, cada golpe que conecta tiene **20 / 30 / 40 %** de sumarle un picotazo de **×0,5 / ×0,75 / ×1** del guitarrazo (¡PIC!), máx. uno cada 1,2 s |
| **OJO EN LA NUCA** (pasiva) | Ala con ala 1 | 3 | con Titina en el hombro: si un zombie amaga una mordida o un salto **por la espalda** (≤ 34 px), Titina chilla (¡GRRÚ!) y le aletea en la cara: corta el amago y lo **aturde 0,6 / 0,9 / 1,2 s**. Una vez cada **12 / 9 / 6 s**. Complementa al Vals del Escudo (que cuida el frente). |
| **DESQUITE** (pasiva) | Ojo en la nuca 1 | 2 | cuando un golpe la saca del hombro, primero **pica al que pegó** (0,5 de daño; rango 2: además **mareado 3 s**) y vuelve en **4 / 2,5 s** (en vez de 6) |
| **BOMBARDEO CHALACO** (mantener Q) | Picotazo 1 **o** Desquite 1 | 3 | pasada en vuelo rasante de **90 / 120 / 150 px** hacia donde mira Alexander soltando un «regalito» cada 14 px: el zombie que recibe uno queda **ciego y mareado 2 / 3 / 4 s**; los charcos duran 6 s y **hacen resbalar** a los zombies que caminan encima (aturdidos 1 s). Espera **30 / 26 / 22 s**. Rango 3: si cae en 3 o más, **¡TRAE SUERTE!** (+20 sabor). |

- Las pasivas (Ala con ala, Ojo en la nuca) funcionan **solo con Titina en el hombro**: mandarla al alboroto es un intercambio.
- La pestaña TITINA tiene una tarjeta de ayuda a la derecha (cómo se usa la Q).
- Total de la rama: 17 rangos. El nivel máximo sigue en 15 (+ regalos): no alcanza para todo, hay que escoger. DEVOLVER PUNTOS sigue gratis.

## Archivos
| archivo | qué |
|---|---|
| `js/engine/titina.js` (NUEVO) → `ACH.titina` | Q, vuelo de alboroto/picada/bombardeo/desquite, zombies distraídos y mareados, pasivas, regalitos y charcos, dibujo (`drawHooks.ground` y `.screen`), debug |
| `js/engine/entities.js` | ganchos protegidos `titCall`: `updatePlayer` → `input` (reemplaza la vista de paloma) · `updateTitina` → `updateBird` · `launchTitina(G, info)` → `onLaunch` · `updateZombie` → `zUpdate` · `swingHit` → `onHit`. `CFG.qDur`/`qRange` fuera. |
| `js/engine/habilidades.js`, `css/habilidades.css` | nodos `TIDS`/`TDEF`, requisitos, textos, pestañas MELODÍAS / TITINA, rangos guardados con los demás (`S.rangos`) |
| `js/engine/render.js`, `primera.js`, `iso3d.js`, `aves.js` | fuera las flechas de la vista de paloma. En primera persona, «^» y «?» sobre los zombies (`drawTit`). `ACH.render.arrow` sigue exportada. |
| `js/audio/sfx.js` | `titina.peck`, `titina.squawk`, `titina.plop` |
| `js/idiomas/en.js`, `ja.js` | textos nuevos (y las plantillas `Próximo: {a}` / `AL MÁXIMO: {a}`, que también arreglan las líneas de las melodías) |
| las 8 páginas con `entities.js` | `<script src="js/engine/titina.js">` justo después de `habilidades.js` |

## Debug
- `ACH.debug.titina()` → estado, rangos, contadores (`alb, distracted, confused, infight, pecks, ala, nuca, desquite, bomb, bombHits, slips, desp`).
- `ACH.debug.titina.alboroto()`, `.picada()`, `.bomb()`, `.cd0()` (sin esperas).
- Rangos: `ACH.debug.hab({ rangos: { alboroto: 3, picotazo: 3, alacon: 3, nuca: 3, desquite: 2, bombardeo: 3 }, save: false })`.
- Todos los números están en `ACH.titina.K` (el árbol lee de ahí).
