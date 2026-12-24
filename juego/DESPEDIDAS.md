# ACHORADO — Despedidas: un video corto después de cada jefe

Pedido del dueño (2026-11-30): **al vencer a cualquier jefe de cualquier nivel sale una cinemática corta** antes de seguir.
Todas usan el mismo motor, `js/cine/despedida.js` (`ACH.despedida`), salvo la de Barranco, que es más larga y tiene su propio archivo.

| Nivel (página) | Jefe | Ficha | Dónde está el arte | Quién la dispara |
|---|---|---|---|---|
| Av. Gambetta (`index.html`) | El Chofer | `chofer` | `js/cine/despedida-jefes.js` | `js/engine/gambetta.js` · `choferDeath` |
| El Cerro (`index.html`) | La Presidenta del Comité | `presidenta` | `js/cine/despedida-jefes.js` | `js/engine/presidenta.js` · `farewell` |
| Parque Kennedy (`miraflores.html`) | Doña Chancaca | `chancaca` | `js/cine/despedida-jefes.js` | `js/miraflores/jefa.js` · `afterDeath` |
| Costa Verde (`costaverde.html`) | El Maestro Wantán | `wantan` | `js/cine/despedida.js` | `js/costaverde/chef.js` |
| Barranco (`barranco.html`) | El Jaranón | — | `js/barranco/final.js` («La última jarana») | `js/barranco/jaranon.js` |
| Jesús María (`jesusmaria.html`) | Doña Caserita | `caserita` | `js/cine/despedida-jefes.js` | `js/jesusmaria/jefe.js` (subnivel 1) |
| San Felipe (`sanfelipe.html`) | El Dr. Guardia | `guardia` | `js/cine/despedida.js` | `js/jesusmaria/jefe.js` (subnivel 2) |
| Pueblo Libre (`pueblolibre.html`) | El Compadre Tinajón | `tinajon` | `js/cine/despedida.js` | `js/pueblolibre/jefe.js` |
| Calle Loreto (`loreto.html`) | El General Reducto | `general` | `js/cine/despedida.js` | `js/pueblolibre/jefe.js` |

No cuentan como jefe de nivel: el turista del dron (mini-jefe de media ruta de la Costa Verde) y el Articulado de la Vía Expresa
(es un bus, no un personaje; su final ya es el diálogo con Don Lucho y el cartel «¡SALISTE DEL ZANJÓN!»).

## Montaje (igual en todas)

~13,6 s, con bandas de cine: (1) **plano general**: el jefe cae, se sienta y Alexander (con Titina) entra caminando · (2) **contraplano**
con los dos retratos · (3) **la vista** de lo que sigue, con Alexander de espaldas · luego el **diálogo** del nivel con retratos sobre el
plano general · (4) **salida**: Alexander se va hacia lo que sigue · fundido → `onEnd()` (premios, bandera, objetivo, guardado: lo mismo
que antes hacía el diálogo). La primera vez no se salta; ya vista, ENTER salta el montaje (el diálogo sigue). ESC / P: pausa.
Se guarda como vista en `achorado.cine.<id>.v1`.

## Fichas nuevas (`js/cine/despedida-jefes.js`)

- **`chofer`** · *AV. GAMBETTA, AL ATARDECER* — la combi chocada contra el cerro (el sprite del juego), humeando con las intermitentes;
  el Chofer sentado en unas llantas. Vista: *EL CERRO*, la escalera en zigzag hasta la cruz (todavía apagada) y una cometa.
  El diálogo ahora deja hablar al Chofer (2 líneas nuevas).
- **`presidenta`** · *LA CIMA DEL CERRO, AL ANOCHECER* — la explanada: la cruz grande, los cilindros azules del comité, la mesa con la
  banda, el megáfono en el piso. Ella se sienta en un cilindro tumbado. Al irse Alexander, la cruz se prende. Vista: *MIRAFLORES, A LO
  LEJOS*, la ciudad de noche y las torres junto al mar.
- **`chancaca`** · *PARQUE KENNEDY, DE NOCHE* — el parque con sus gatos (ojos que brillan), la Calle de las Pizzas con neones, la
  carretilla rota (sprite del juego), picarones y charcos de miel; ella sentada en un balde de masa y dos abejas cansadas. Vista:
  *EL MALECÓN*, el faro que gira, Larcomar en el acantilado y los autos de la Costa Verde.
- **`caserita`** · *LA FERIA, AL ATARDECER* — los puestos con toldos de colores y montañas de fruta, la reja de la arena abierta, la
  carretilla volteada, la balanza y palomas; ella sentada en sus jabas. Vista: *SAN FELIPE*, las torres de la residencial y la cruz
  verde de la clínica. Retrato nuevo `reinaferia` (Jesús María esconde el marco de `caserita` porque no tenía retrato).

Una ficha nueva se registra con `ACH.despedida.register(id, ficha)` y usa `ACH.despedida.kit` (búfer de píxeles con tramado, sprites,
easing). Campos de la ficha: `key, dlgId, quien, alias, nombre, label, vistaLabel, caras, panel, bossX/Y, alexX/Y, sitDrop, frontOver,
cropY, bakeAll(), live(t, calm, g), vistaAnim(camX, t, g), extra(...), exitTo, boss(pose, t), lines, music`.
Traducciones: `js/idiomas/despedidas.js`. El smoke test (`tools/smoke-test.js`) reproduce cada despedida en su página.

## En 3D

Las despedidas se ven ahora en 3D realista; el dibujo 2D de este documento queda como respaldo (sin GPU, gráficos CLÁSICO). Ver `PELICULAS.md`.
