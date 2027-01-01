# ACHORADO — La historia: decisiones, recuerdos, encargos, mañas, jefes y el final

El hilo que cruza todos los barrios. Datos en `localStorage['achorado.historia.v1']`
(`{v, perdon, quispe, enc, rec, eq, callos, oidas, jf, firma, mana, fin}`), siempre a través de `ACH.historia.data()` y `save()`.
Todo texto que se ve en pantalla necesita su fila EN/JA (`ACH.i18nFilas`, archivos `js/idiomas/{historia,encargos,jefes,manas,concierto}.js`).

## Qué pasó (para no contradecirse)
Lucro repartió una bebida, **TRASNOCHE**, para que la gente trabajara sin dormir. Los zombies no están muertos: **no pueden dormirse**.
Por eso la música los calma y por eso despedir a un jefe es dejarlo dormir. Cada jefe tiene su lata y su razón para haberla tomado.
Mamá habla por notas de voz; el camino termina en **El Gran Concierto**, donde Alexander toca el vals de la abuela para toda la ciudad.

## Decisiones (`js/engine/historia.js`)
- **Cada jefe caído**: quedarte a tocarle una (`perdon[id] = 1` → recuerdo + maña + viene al concierto) o seguir de largo
  (`-1` → su plata + un CALLO, +4 % de fuerza para siempre). `despedir(id, lineas)` mete la decisión en el diálogo; `decidido(id, op)` guarda.
- **La doctora Quispe**: perdonarla o no. **El contrato del CEO**: romperlo o firmarlo a mitad de la pelea (`firma`).
- **Lo que dicen de ti** (`fama()`, `precio()`): los puestos comentan al último jefe que trataste. Con tres perdones más que abandonos rebajan
  15 %; al revés, cobran 20 % más.
- **La junta del CEO** (`js/sanisidro/jefe.js`, `summon`): por cada tres jefes que dejaste dormir, uno de los tres ejecutivos renuncia (con nueve,
  ninguno sale y el CEO queda abierto); si abandonaste a tres más de los que escuchaste, vienen cuatro.
- **Yesenia**: confesarle que dejaste despierta a su mamá no la duerme, pero cambia cómo queda en «Así quedaron».

## Recuerdos (`js/engine/recuerdos.js`) — pasivos
Tres puestos a la vez (cuatro al terminar la historia). Pausa ▸ RECUERDOS.

## Mañas (`js/engine/manas.js`) — activas
El jefe que escuchas te enseña su golpe. Se lleva **una**, se escoge en Pausa ▸ MAÑAS y se usa con **guardia + E**
(control: LB + X; celular: su botón). Descansa de 12 a 45 s y cada golpe que das le quita 0,7 s. El daño va por `ACH.ent.hitZombie`
con `src: 'mana'`, así que sirve en las tres vistas. Los jefes reciben el daño, pero no se aturden con ellas.

## Encargos (`js/engine/encargos.js`, `encargos-datos.js`)
Nueve historias de vecinos con nombre, con seis modos (traer, prender, escolta, defiende, canta, carrera). Solo `'si'` cuenta para el final.
Los cuatro de la Gambetta y los dos de Barranco se leen de `ACH.partida.flag` (`ACH.encargosViejos`). Lista en Pausa ▸ ENCARGOS.

## Jefes (`js/engine/jefes.js`)
Lo común: carta con nombre, líneas que recuerdan cuántas veces te mataron, pista desde la segunda muerte, vida según dificultad,
parada que los deja abiertos y objetos que se devuelven de un batazo. La regla propia de cada uno:

| Jefe | Regla |
|---|---|
| Chofer | al 50 % bajan los pasajeros; embiste dos veces («¡MARCHA ATRÁS!») |
| Doña Caserita | regateo: devuélvele tres frutas y se queda abierta |
| Dr. Guardia | llama a un paciente que lo cura si llega; dos jeringas devueltas lo duermen |
| Tinajón | sus barriles rotos dejan charcos y él mismo se resbala |
| General | carga a través de su propia fila; con una olla en la cabeza, a ciegas |
| CEO | te ofrece un contrato al 50 %; después, el viento del helicóptero (guardia o agacharse) |

## El final (`concierto.html`, `js/concierto/`)
Tres canciones a cuatro cuerdas (D F J K, flechas, 1–4, mando o dedos). No se pierde. Según `ACH.historia.final()`:
`completo`, `bueno` o `solo`; luego «Así quedaron» (una línea por cada uno que trataste) y créditos.
Pruebas: `?salta=1|2|3|fin`, `?auto=1`, `?rapido=1`, `?fin=…`.

## Prueba

    node juego/tools/historia-check.js [--src] [--only=jefes|finales|radio|encargos|peleas|manas]
