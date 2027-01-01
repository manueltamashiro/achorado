# ACHORADO — Chorrillos: el galeón y la lancha (plan y contrato)

Estado: **HECHO, jugable** (2026-12-04): `galeon.html` y `lancha.html`, de principio a fin (ver §12). Mientras Lince no exista, la Vía Expresa
abre Chorrillos en el mapa; cuando Lince esté hecho, Chorrillos irá después de Lince (`LINCE.md`). Después viene **San Isidro**.
Investigación: `../diseno/investigacion-chorrillos-nivel.md` (cada dato con su fuente; amplía `investigacion-chorrillos.md`, la nota de la
cinemática C5). **Ningún dato presentado como real es inventado.** El galeón, los piratas zombies y los jefes son **ficción**: ninguna
fuente dice que hubo piratas en Chorrillos, y el juego **no lo dice**.

## 0. Lo que se pidió (2026-12-04, por voz; así se entendió — confirmar en §11)
- Un nivel **de agua**, con **barcos y piratas**.
- **Subnivel 1 — el barco pirata:** un barco **muy grande**; se **sube a bordo** y se pelea con los zombies que hay adentro; se recorren
  las **cubiertas**, se **sube hasta arriba** (la cofa), se **columpia de una cuerda del mástil** y se **salta a una lancha a motor** para escapar.
- **Subnivel 2 — la persecución en lancha:** **no de arriba**: **cámara detrás de la lancha, como Mario Kart**. Se **dispara** a ciertas
  cosas; la lancha va por un **camino marcado** (como un río, pero en el mar), con **letreros**: hay que seguir **una ruta**.
- **Los mismos jefes** al final de cada subnivel (el barco y la persecución).
- Al final, la historia **vuelve a la ciudad** y sigue en **San Isidro**.

## 1. La historia (ficción del juego)
- **Llegada** (de Lince, con la torre gamer): Don Lucho los deja en el **Malecón Grau**, frente a la **Plaza Matriz de San Pedro** y su
  pileta. La radio: la Dra. Quispe, desde el Morro, grita que **un galeón pirata lleno de zombies** fondeó en la bahía y que los piratas
  **asaltaron el laboratorio**: se llevaron **las neveras con las muestras**. Don Lucho sube al Morro con la torre gamer de Lince (la
  computadora ya no sirve sin las muestras) y Alexander baja a la bahía. El galeón está frente a la **Playa Pescadores**.
- **Subnivel 1 — «El galeón»:** se baja a la playa, se cruza el **muelle de pescadores**, un pescador lleva a Alexander en su bote hasta el
  galeón. A bordo: cubierta, bodega, batería de cañones, popa. Los jefes, **el Capitán Panzaeburro y la Contramaestre Garúa**, pelean en el
  alcázar (popa). Vencidos, **no mueren**: el Capitán corta el ancla, el galeón se incendia y se escapan en su **lancha pirata** con las neveras.
  Alexander **trepa a la cofa** mientras el barco se hunde, **se columpia de una cuerda** y cae en la **lancha a motor** del pescador. Pista
  `cura-18`.
- **Subnivel 2 — «La lancha»:** persecución hacia el **norte por la Costa Verde** (orden real: la bahía de Chorrillos, Agua Dulce, los
  acantilados de Barranco, Miraflores con Larcomar y los parapentes, hasta la **Playa San Isidro**). Al final, los **mismos dos jefes** en
  su lancha. Vencidos: Alexander recupera las neveras · pista `cura-19`.
- **De vuelta a la ciudad:** cinemática corta: desembarco en la Playa San Isidro, la Dra. Quispe llega en la combi de Don Lucho: «El
  laboratorio del Morro quedó destrozado. Necesitamos luz y frío de verdad: arriba, **en San Isidro**, los edificios tienen grupos
  electrógenos.» · pista `cura-20` · se abre **San Isidro** en el mapa.
- **Historia real como fondo** (se cuenta, nunca diciendo que pasó en Chorrillos): Drake en el Callao (1579), Spilbergen (1615), la Flota de
  Nassau y l'Hermite (1624), la muralla del Callao y el Real Felipe. Y **José Olaya**, el pescador chorrillano que llevaba mensajes a nado.
- Los piratas son de cuento (parche, loro, garfio de cartón): **nada de violencia real**; los vencidos se van, se rinden o se caen al agua.

## 2. Arquitectura
Dos subniveles con **dos motores distintos**:

| Página | Id | Motor | Por qué |
|---|---|---|---|
| `galeon.html` | `galeon` | el de las calles (`game.js`, como Pueblo Libre) | se camina y se pelea: es un nivel de calle con interiores |
| `lancha.html` | `lancha` | **propio** (como `viaexpresa.html`), en `js/lancha/` | la cámara detrás de la lancha no es un mapa de tiles |

- `sh build-chorrillos.sh` → `dist/galeon.html`, `dist/lancha.html`.
- **`galeon.html`:** la lista de `pueblolibre.html` cambiando la carpeta por `js/galeon/*`; `ACH.gn` = `ACH.jm` / `ACH.pl`.
  `window.ACH_GN_SUB = 1`. Banderas `galeon.*`.
- **`lancha.html`:** como `viaexpresa.html`, no usa `game.js`; comparte `idioma.js` (+ en/ja), el audio (`sfx.js`, `musica.js`, `motor.js`),
  `viaje.js`, `partida.js`, `lienzo.js`, `game.css` y `ACH.dif`.
- Nombres: el id de distrito sigue siendo `chorrillos`; los niveles son `galeon` y `lancha` (así no se confunden con `ACH.cv.chorrillos`,
  la cinemática vieja del aterrizaje).

| Archivo nuevo | Qué hace |
|---|---|
| `js/galeon/nivel.js` | `ACH.nivel`, `ACH.gn`, título/intro, hora (tarde → atardecer), objetivo, viaje, debug |
| `js/galeon/mundo.js` | Malecón, playa, muelle y el galeón: **cubiertas como interiores** con `ACH.puertas` (escotillas y escaleras) |
| `js/galeon/arte.js` | Malecón Grau, plaza y pileta, la bajada, Playa Pescadores, muelle, botes, el Regatas, el Morro al fondo |
| `js/galeon/arte-barco.js` | El galeón por dentro y por fuera: cubierta, mástiles y jarcia, bodega, batería de cañones, popa, cofa |
| `js/galeon/barco.js` | **Lo nuevo del barco** (§6): balanceo, cañones, jarcia, cuerda, hundimiento |
| `js/galeon/zombis.js` · `vecinos.js` · `jefe.js` | Piratas zombies, sobrevivientes con datos, los dos jefes (una ficha para los dos subniveles) |
| `js/lancha/persecucion.js` | `ACH.lx`: el juego entero de la lancha (pista, física, cámara, IA, disparos, jefes, HUD, táctil, debug) |
| `js/lancha/modo7.js` | El **mar en perspectiva** (§3.2) y los sprites escalados |
| `js/lancha/arte.js` · `textos.js` · `idiomas.js` | Arte horneado (lanchas, boyas, letreros, costa por tramos), diálogos y datos, en/ja |
| `css/lancha.css` | HUD: casco, turbo, velocímetro, armas, mapa de la ruta, barra de los jefes, botones táctiles |

**Ediciones fuera de las carpetas:**
- `js/engine/viaje.js` (`PAGES`/`NAMES` `galeon`, `lancha`; respaldo: `arenales` abre `chorrillos`, `lancha` abre `san-isidro`).
- `js/cine/cima.js`: `NIVELES.chorrillos = ['galeon', 'lancha']`, `ULTIMO.chorrillos = 'lancha'`, `TRAS.lancha = ['san-isidro']`,
  `LVLABEL`, `DESC.chorrillos` (ya existe), `derive()`.
- `js/engine/partida.js`, `js/engine/saltos.js`, `js/engine/perfil.js` + `supabase/ranking.sql` (tope de niveles, ver `LINCE.md` §2).
- `js/lince/nivel.js` (al ganar Arenales: ENTER va a `galeon.html`).
- Vistas 3D y primera persona: `galeon` es nivel de calle → se registra (la cubierta en 1P es de las cosas más lindas que puede tener).
  `lancha` no (ya es 3D).
- `js/audio/musica.js` (§9), `cine/despedida.js` (fichas `panzaeburro`, `sanisidro`), `js/idiomas/`, `tools/smoke-test.js`,
  `tools/i18n-check.js`, `.github/workflows/pages.yml`, `CLAUDE.md`.

## 3. Los mapas
### 3.1 Subnivel 1 — «El galeón» · tarde → atardecer
**Se empieza A BORDO** (2026-12-05): antes se empezaba en el Malecón Grau y el galeón quedaba a ~100 tiles, fuera de la vista; al jugar
parecía un nivel de casas pegadas sin entrada. Ahora la intro es en la escalerilla del galeón (Don Olaya acaba de traer a Alexander en su
bote) y el primer punto de control es `cubierta` (`CP_INICIO` en `mundo.js`; la bandera `abordo` ya está puesta). La tierra sigue entera y es
**opcional**: la escalerilla «VOLVER AL MUELLE» baja al muelle y Don Olaya («Llévame al galeón») vuelve a subir.

**En tierra (opcional, ~100 × 50 tiles):**
1. **Malecón Grau:** baranda y faroles sobre la bahía; la **Plaza Matriz de San Pedro** con su **pileta** (restaurada en 2026) frente a la
   **parroquia San Pedro** (⚠ pedir foto: la forma real no está descrita); casonas bajas genéricas. Al sur, el **Morro Solar** con la cruz y
   el Cristo blanco (fondo horneado). Desde la baranda se **ve el galeón** fondeado: el objetivo siempre a la vista.
2. **La bajada a la playa** y **Playa Pescadores:** botes de madera de colores varados, redes, cajas, puestos que cocinan la pesca del día,
   pelícanos y gaviotas. Pocos zombies (pescadores, bañistas).
3. **El muelle de pescadores:** concreto y pilotes; a un lado el muelle del **Club Regatas** (celeste, blanco y negro). Punto de control y el
   **pescador Don Olaya** (ficción; ver §5 — el nombre homenajea al héroe, ⚠ confirmar). Su bote lleva al galeón (transición de agua, 3 s).

**El galeón (~4 cubiertas; cada una es un interior con `ACH.puertas`):**
4. **Cubierta principal** (la más grande, ~90 × 30 tiles): tablones, **tres mástiles** con jarcia, cañones en las bordas, barriles, cajas,
   botes salvavidas colgando, el timón al fondo. **El barco se mece** (§6.1). Zombies piratas por todos lados.
5. **La bodega** (escotilla): oscura, con linterna; barriles, sacos, **jaulas** (sobrevivientes encerrados: se liberan), agua en el piso que sube.
6. **La batería de cañones** (entre puentes): hileras de cañones con sus troneras; se **disparan los cañones** contra las chalanas que
   abordan por los costados (§6.2).
7. **El alcázar (popa)**, sobre la cabina del capitán: la **arena de los jefes**. La cabina: mapa, cofre, el loro.
8. **La huida:** el galeón se incendia y se hunde por la proa → se **trepa la jarcia** hasta la **cofa** (§6.3) → desde la cofa se ve toda la
   bahía (Morro y La Herradura al sur, Barranco al norte, San Lorenzo y El Frontón al noroeste) → **la cuerda** (§6.4) → la lancha.
   Puntos de control: (malecón · muelle, solo si se baja a tierra) · **cubierta (inicio)** · bodega · jefes · jarcia.

### 3.2 Subnivel 2 — «La lancha» · cámara detrás de la lancha
**Cómo se ve:** **mar en perspectiva** («modo 7»: un plano con la textura del mar dibujado fila por fila desde la cámara), horizonte con la
**costa por tramos** (siluetas horneadas que cambian según el tramo), cielo de panza de burro y atardecer. Todo lo demás son **sprites que se
escalan con la distancia** (lanchas, boyas, letreros, rocas, lobos marinos, pelícanos). Lienzo 480 × 270 que sube ×2 sin suavizado: es
pixel art, igual que el resto. Sin WebGL: corre en cualquier navegador (en celulares viejos baja la resolución del mar).

**La ruta (como una pista de carreras en el agua):**
- Un **carril marcado con boyas** (rojas a un lado, verdes al otro) y **letreros flotantes** con flechas en las curvas y bifurcaciones
  («→ BARRANCO», «← MAR ABIERTO», «¡ROCAS!»). Fuera del carril: **rocas y bajos** (frena y daña); muy afuera: «¡POR AHÍ NO, CAUSA!» y
  vuelve a la última boya.
- **Bifurcaciones:** atajo entre las rocas (estrecho, con premio) o mar abierto (ancho, más piratas).
- **Olas** que sirven de **rampa** (salto: se esquivan cosas por arriba) y **corrientes** que empujan de costado.

| Tramo (sur → norte, orden real; distancias del juego comprimidas) | Qué hay | Punto de control |
|---|---|---|
| Bahía de Chorrillos | el galeón hundiéndose detrás, el muelle, el Regatas, el Morro | `bahia` |
| Agua Dulce | sombrillas de colores en la orilla, bañistas zombies en la rompiente | `aguadulce` |
| Acantilados de Barranco | el acantilado alto, playas de piedra | `barranco` |
| Miraflores | playas de surf (Waikiki, Makaha…; ⚠ orden exacto), **Larcomar** en el acantilado, **parapentes** | `miraflores` |
| Hacia San Isidro | la costa baja, San Lorenzo cada vez más cerca | `jefes` |
| **Playa San Isidro** | desembarco | — |

## 4. Enemigos
### 4.1 A bordo (subnivel 1)
| Tipo | Dónde | Comportamiento |
|---|---|---|
| `gn_grumete` | cubierta, bodega | pirata zombie chico, rápido, en grupos de 3 |
| `gn_bucanero` | cubierta | sable de palo: golpe en arco con aviso; **se columpia** de cuerda a cuerda entre mástiles |
| `gn_artillero` | batería, cubierta | **dispara su cañoncito**: bala en línea recta con aviso de 0,6 s (franja en el piso) |
| `gn_vigia` | jarcia, cofa | tira **cocos y botellas** desde arriba (círculo de aviso) |
| `gn_abordaje` | bordas | llegan en **chalanas** y trepan por la borda (se los tumba antes de que suban) |
| `gn_loro` | todo el barco | loro zombie (ave, como los gallinazos del Cerro): baja en picada; Titina lo distrae |
| `pescador`, `banista` | playa, muelle | zombies de playa (reusa los de Costa Verde) |

### 4.2 En el mar (subnivel 2)
| Qué | Vida | Choque | Comportamiento |
|---|---|---|---|
| Chalana pirata (remos) | 3 | 6 | lenta, **tapa el carril**; los remeros tiran botellas |
| Lancha pirata | 6 | 10 | se pega al costado y **embiste** (aviso «!») |
| Moto acuática zombie | 2 | 5 | rápida, culebrea; viene por atrás |
| Balandra pirata | 14 | 16 | velero mediano; **andanada** de 3 balas (círculos rojos en el agua, 0,8 s) |
| Parapente zombie | 2 | — | sobre Miraflores: **suelta botellas** desde arriba (sombra que crece) |
| Barril explosivo | | 8 | flota en el carril; se revienta de lejos con un disparo |
| Red de pesca | | | frena 1 s; se corta con un disparo |
| Lobo marino en su boya | | 4 | **no se le dispara** (el disparo no le hace nada: ladra y se zambulle); hay que esquivarlo |
| Rocas, bajos | | 8 | fuera del carril y en los atajos |

Cajas flotantes: llave (+casco), balas de cañón, bidón (turbo), sencillo. Flechitas en los bordes avisan lo que viene.

## 5. Sobrevivientes y datos (solo de la investigación)
| Subnivel | Quién (ficción) | Dónde | Datos (de `investigacion-chorrillos-nivel.md`) | Tienda |
|---|---|---|---|---|
| 1 | **Doña Fortunata**, vecina del malecón | plaza | ~5: San Pedro de los Chorrillos y el agua dulce del acantilado, el pueblo de pescadores, distrito desde 1857 (Castilla), el balneario de moda del s. XIX, el primer alumbrado a gas | emoliente, picarones |
| 1 | **Don Olaya**, pescador (⚠ nombre) | muelle | ~5: **José Olaya** y sus mensajes a nado (1823), la procesión de San Pedro en el mar el 29 de junio, el sindicato de pescadores, las chalanas de madera, el Festival del Pejerrey | cebiche, carnada, cuerdas |
| 1 | **El cocinero del barco** (prisionero, en una jaula de la bodega) | bodega | ~5: Drake en el Callao (1579), Spilbergen (1615), la Flota de Nassau (1624), la muralla del Callao, el Real Felipe | galletas de barco, ron **no**: limonada |
| 2 | **La Dra. Quispe** (por radio, durante la persecución) | — | ~6: la bahía de Miraflores (27 km de costa), San Lorenzo (la isla más grande del Perú) y El Frontón, los lobos marinos de Palomino, la corriente de Humboldt (14 °C), los pelícanos y guanayes, el acantilado de la Costa Verde (22,5 km) | — |
| 2 | (los datos de la costa se dicen al pasar, como Don Lucho en la Vía Expresa) | — | Larcomar dentro del acantilado (1998), los parapentes del Parque Raimondi, el Club Waikiki (1942), La Herradura y su ola, el Salto del Fraile | — |

Subnivel 1: menú **CUÉNTAME DE CHORRILLOS / COMPRAR / CHAU** (+5 XP por dato, diario `gn-dato-<id>-<n>`). Subnivel 2: datos con `dato: n`
como en `viaexpresa/textos.js`; el cartel final cuenta «datos escuchados».

**Comidas nuevas:** `ceviche` (ya existe), `jaleaPescado` (jalea: +40), `pejerreyFrito` (+30 y aliento), `galletaBarco` (+15, no se malogra).

## 6. Cosas nuevas del barco (`js/galeon/barco.js`)
### 6.1 El barco se mece
Balanceo lento (periodo ~6 s): la cámara se inclina un poquito y **los barriles y cajas sueltos se deslizan** hacia el lado bajo
(tumban zombies, o a Alexander si no se aparta). En el hundimiento la inclinación crece y el agua sube por las cubiertas bajas.
Opciones ▸ «reducir movimiento» lo apaga (la cámara no se inclina; los barriles igual se deslizan).

### 6.2 Cañones del barco
E junto a un cañón: **apunta** (←/→, 1 s) y **dispara** (bala grande: tumba todo en línea y rompe chalanas). Recarga 4 s.
En la batería sirven contra los `gn_abordaje`; en el alcázar, contra los jefes (§7).

### 6.3 Trepar la jarcia
La jarcia (obenques) es una **escalera de red** vista de arriba: W/S suben y bajan, A/D se mueven de costado; no se pelea con la guitarra
(sí con la patada y la resortera). Los `gn_vigia` tiran cosas desde arriba y el loro molesta. Se sube por tramos (mástil de proa → mayor).

### 6.4 La cuerda del mástil
Desde la cofa, E agarra la cuerda: Alexander **se columpia** (arco de ida y vuelta, ~1,4 s) sobre el agua; **E otra vez lo suelta**. La
lancha se mueve abajo: soltar cuando la sombra de Alexander cae sobre ella (marca verde). Si cae al agua: nada hasta la escalerilla y prueba
otra vez (sin perder vida). Se usa también un par de veces **antes** (entre mástiles) para aprenderla sin peligro.

## 7. Los jefes (los mismos en los dos subniveles; `js/galeon/jefe.js` y `js/lancha/persecucion.js`)
**El Capitán Panzaeburro** (gigante, sombrero de tres puntas gris como el cielo de Lima, barba de neblina, garfio de cartón, loro) y
**la Contramaestre Garúa** (flaca y rapidísima, pañuelo, catalejo, siempre mojada). Pelean juntos; si cae uno, el otro se enoja (más rápido).
- **En el galeón** (alcázar; vida ~30 + ~22):
  - Capitán: **¡Andanada!** (llama a los artilleros: tres filas de balas con franjas de aviso) · **Garfiazo** (arco corto, aviso).
  - Contramaestre: **estocadas** en línea · **columpio** de cuerda cruzando la arena (sombra que avisa) · tira **redes** (frena).
  - El cañón del alcázar: con E se les dispara (los aturde 1,5 s).
  - Vencidos: «¡RETIRADA!»; cortan el ancla, prenden la pólvora y se van en su lancha con las neveras → la huida (§3.1.8) · `cura-18`.
- **En el mar** (al final de la ruta; su lancha pirata con cañón; vida del bote 60 + cada uno 20):
  - **Cañonazos**: círculos rojos en el agua (0,9 s) · **Embestida**: se cruza delante con aviso en el agua.
  - **Barriles**: la Contramaestre los tira por la popa en zigzag.
  - **El loro**: baja a picotear la cámara (tapa media pantalla 1 s; un disparo lo espanta).
  - **Abordaje** (al 50 %): la Contramaestre salta a tu lancha: hay que **sacudirla** (A/D rápido) o dispararle de cerca.
  - Vencidos: el Capitán se tira al agua con su loro («¡Volveré, chalaquito!»), la Contramaestre se rinde · `cura-19`.
- Dificultad como la Vía Expresa (`DIFS`: Papaya, Tranqui, Achorado, Bravazo): vidas, avisos más largos y menos piratas a la vez.

## 8. Controles de la lancha
| Teclado / mouse | Táctil | Qué hace |
|---|---|---|
| W / ↑ | ACELERA | más rápido |
| S / ↓ | FRENO | frena / marcha atrás corta |
| A D / ← → | volante (lado izquierdo) | girar |
| SHIFT | TURBO | más rápido, gasta la barra (bidones la llenan) |
| J · clic izquierdo | DISPARA | **cañón de proa** (∞, se calienta) hacia adelante; con el mouse, hacia donde apuntas |
| K | ◀ TIRA | **botellas** para atrás (a los que vienen pegados) |
| ESPACIO | SALTA | salto corto (sobre redes y barriles; en una ola, salto largo) |
| ESC / P | II | pausa |
Mando (gamepad): sí, desde el principio (es el nivel que más lo pide).

## 9. Cinemáticas y música
- **Llegada** (subnivel 1): la combi de Don Lucho baja al Malecón Grau; desde la baranda, el galeón en la bahía (plano general, como la C5).
- **El salto a la lancha** (fin del subnivel 1, ~6 s): el galeón ardiendo y hundiéndose, Alexander colgado de la cuerda, la lancha arranca.
- **`panzaeburro` · «BAHÍA DE MIRAFLORES, AL ATARDECER»** (fin del subnivel 2): el Capitán en el agua, la Contramaestre sentada en la popa.
- **`sanisidro` · «PLAYA SAN ISIDRO»** — la vuelta a la ciudad (§1): la Dra. Quispe y Don Lucho; vista hacia arriba del acantilado, las
  torres de San Isidro. Abre San Isidro en el mapa.
- **Música** (cambió el 2026-12-05, pedido de la dueña: «marina» para el galeón, «hawaiana tropical» para la lancha; `js/audio/musica.js` §10 y §11,
  todo original y sintetizado):
  - **El galeón — marinera de altamar** (`setLevel('galeon')`): acordeón de lengüetas, silbato (la quena una octava arriba), coro de marineros,
    pisotones y palmas en la cubierta, campana de a bordo, contrabajo; La menor con sexta dórica. Explorar «Saloma del Galeón» (88 bpm, 16 barras:
    el silbato cuenta, el coro responde); persecución «Hornpipe de la Batería» (128 bpm); horda y jefes «¡Al abordaje!» (112 bpm, riff de acordeón,
    coro grave en quintas).
  - **La lancha — hawaiana tropical** (`setLevel('lancha')`): guitarra hawaiana de acero (la barra entra deslizando, vibrato ancho), ukelele en
    rasgueo isleño, shaker, tambor de tronco y congas, contrabajo; La mayor. Explorar «Brisa de Agua Dulce» (84 bpm, 16 barras); persecución
    «Ola Brava» (132 bpm, entra con un glissando de una octava); jefes «Tormenta en la Bahía» (118 bpm, Fa# menor).

## 10. Orden de trabajo (pasadas)
| Pasada | Qué | Listo cuando |
|---|---|---|
| **P0** | Este plan + investigación; respuestas de §11 | respuestas |
| **P1** | Esqueleto: 2 páginas, build, viaje Arenales → Galeón → Lancha → mapa (San Isidro abierto), PROBAR NIVEL, humo | se cruza todo con `skip` |
| **P2** | **Prototipo de la lancha**: modo 7, física, cámara, carril de boyas y letreros, un tramo jugable | se siente bien a 60 Hz, `motion-lab` |
| **P3** | Tierra y galeón: mapas, cubiertas con `ACH.puertas`, arte del malecón, la playa, el muelle y el barco | `routeCheck` limpio |
| **P4** | El barco: balanceo, cañones, jarcia, cuerda, hundimiento | la huida se pasa con un bot |
| **P5** | Piratas, sobrevivientes con datos, comidas | humo sin errores |
| **P6** | La ruta completa de la lancha (5 tramos, costa horneada, enemigos, cajas, bifurcaciones) | bot llega al final |
| **P7** | Los jefes en los dos subniveles + bot de balance | bot gana en 2–4 min |
| **P8** | Cinemáticas (llegada, salto, `panzaeburro`, `sanisidro`) | capturas `?t=&freeze=1` |
| **P9** | Música, sonidos, en/ja, táctil, mando, QA | `smoke-test`, `i18n-check` |

## 11. Preguntas para la dueña (P0)
1. **¿Lo entendí bien?** Barco pirata (a bordo, cubiertas, la cofa, columpiarse de la cuerda, saltar a la lancha) → persecución en lancha
   con cámara detrás → San Isidro. «Los mismos jefes» = **el Capitán y la Contramaestre** al final de los dos subniveles. ¿O querías
   **varios minijefes** (por ejemplo, uno por cubierta) que se repiten en la persecución?
2. **¿Cómo se llega al barco?** Propuesta: en el bote de un pescador desde el muelle. ¿O preferías algo más espectacular (en parapente
   desde el Morro, nadando, en la combi por el muelle…)?
3. **¿Y el Morro Solar?** Antes era el final del viaje (el laboratorio). Con este plan queda como **fondo** y el laboratorio se muda a San
   Isidro. ¿Te parece, o quieres pisar el Morro (por ejemplo, la llegada arriba, junto a la cruz, y bajar a la bahía)?
4. **Nombres:** el Capitán Panzaeburro, la Contramaestre Garúa, el pescador «Don Olaya» (homenaje a José Olaya: ¿o mejor otro nombre?).
5. **Fotos:** la Plaza Matriz y la parroquia San Pedro de Chorrillos, y el muelle de pescadores.

## 12. Hecho (2026-12-04)
**El galeón** (`galeon.html`, `js/galeon/`, `js/idiomas/galeon.js`; motor de calle, `ACH.gn` = `ACH.pl` = `ACH.jm`):
- Se empieza en la cubierta (desde el 2026-12-05, §3.1). Opcional: la escalerilla baja al malecón y al muelle (Doña Fortunata, Don Olaya:
  7 datos cada uno; «Llévame al galeón» vuelve a bordo) → bocana con columpio de práctica
  (`bocana`) → bodega: jaula del cocinero, que da la llave (`llave`; 7 datos del Callao, tienda) → batería: cañones contra las chalanas
  zombies (`bateria`) → popa: la arena se cierra, Capitán Panzaeburro (30 pv) y Contramaestre Garúa (22 pv), escalados por dificultad.
- Todo ataque se avisa en el piso (andanada, garfio, estocada, columpio, red); el cañón del alcázar (E) aturde 1,5 s; si cae uno, el otro
  se enfurece. Vencidos: «¡RETIRADA!», huyen en su lancha con las neveras, +150 XP, pista `cura-18`, el galeón se hunde (`jefe`).
- Jarcia → cofa → columpio con suelta a tiempo (se dibuja dónde vas a caer) → «¡A LA LANCHA, CAUSA!» → `ACH.viaje.go('lancha')`.
- 21 datos, solo de la investigación (ninguno ⚠); los piratas solo aparecen como historia del Callao.
- Depuración: `?gn=jefe|jarcia|cofa|final|bodega|bateria|<lugar>`; `ACH.debug.gn` (tp, skip, god, give, flags, state, `.barco`,
  `.jefe`, `.vecinos`). Balance (bot que solo lee los avisos, 6 semillas): Papaya, Tranqui y Achorado 6/6; Bravazo 1/6 (sin cañón ni comida).
- **Primera persona arreglada (2026-12-05):** el mar, la borda y el vacío salían como fachadas de casas (casas pegadas sin entrada en vez
  de un barco). Ahora `mundo.js` define `FP_WALLS` (PRIMERA-PERSONA.md): el mar y la bocana son piso, la borda es una baranda baja de
  madera, mamparos y troneras de madera, la baranda del malecón de fierro y baja, el Morro de roca, y el vacío un banco de niebla. El mar
  se ensanchó al sur del casco (filas 64–68).
- Música propia desde el 2026-12-05 (§9: marinera de altamar). Pendiente: la jarcia es sencilla; las cubiertas de adentro no tienen techo en 1P; en la vista
  isométrica el barco es plano (sin relieve propio) y los jefes son humanoides genéricos; tarjetas de despedida (`despedida.js`).

**La lancha** (`lancha.html`, `js/lancha/`, `css/lancha.css`; motor propio `ACH.lx`, Mode 7 en canvas 2D, sin WebGL):
- Ruta: bahía de Chorrillos → Agua Dulce → bifurcación con letreros → Barranco → Miraflores (Larcomar) → San Isidro → los dos jefes.
  Puntos de control `bahia`, `aguadulce`, `barranco`, `miraflores`, `sanisidro` (sexto, agregado por balance: cada uno parcha +30 al casco),
  `jefes`. Para volver a cinco, quitar `sanisidro` de `CPS` en `persecucion.js`.
- Al ganar: `lancha` hecho, pistas `cura-19` y `cura-20`; ENTER vuelve al mapa, con **San Isidro** desbloqueado.
- Los letreros flotantes quedan en castellano (la fuente pixel no tiene japonés), como los carteles de las calles.
- Depuración: `?lx=bahia|aguadulce|barranco|miraflores|sanisidro|jefes`, `?lxq=2` (mar a media resolución), `ACH.debug.lx` (tp, god,
  boss, win, skip, rapido, dif, give, state, perf). Mar Mode 7 ≈ 1 ms por cuadro.
- Balance (bot que no esquiva): Papaya entera en 162 s sin morir; Tranqui ≈ 4,8 min con 2 muertes. Música propia desde el 2026-12-05 (§9: hawaiana tropical).

**Cableado:** `viaje.js`, `cima.js` (mapa: CHORRILLOS → EL GALEÓN / LA LANCHA, la lancha abre San Isidro), `partida.js`, `saltos.js`
(PROBAR NIVEL), `perfil.js` (12 niveles), `supabase/ranking.sql` (tope de 12 niveles: **la dueña tiene que correr la migración en
Supabase**), `build-chorrillos.sh`, CI, `smoke-test.js` (recorre los dos niveles y pelea los jefes), `i18n-check.js`, en/ja.


## Nadar y subirse (`js/lancha/nado.js`, `ACH.lx.nado`)
- Se empieza en el agua: W nada, A/D giran, SHIFT más rápido. Hay que llegar a la lancha de Don Olaya y subirse con **E**.
- Manejando, E frena y Alexander se tira al agua; nadando, el casco se rodea (no lo traba) y la corriente devuelve al que se aleja demasiado.
- Al hundir a los jefes quedan flotando dos neveras: parar al lado, tirarse, tocarlas y volver. Después hay un **destino**: la playa San Isidro.
- Mientras los jefes disparan no se baja.
- Prueba: `mundo-check.js --only=lancha`.
