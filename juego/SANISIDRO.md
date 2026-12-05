# ACHORADO — San Isidro (plan y contrato)

Estado: **NIVEL COMPLETO** (2026-12-04): la página, el mapa, el arte (rascacielos, tiendas, El Olivar, la Huaca, el Golf, el lobby y el
helipuerto), los zombies, cuatro sobrevivientes con datos reales y tiendas, el jefe con su cinemática, el ascensor y las traducciones.
Investigación: `../diseno/investigacion-sanisidro.md` (cada dato con su fuente). **Ningún dato presentado como real es inventado**: todo lo
que cuentan los sobrevivientes sale de su §7. Grupo Lucro, la Torre Lucro, su helipuerto y Maximiliano Lucro son **ficción**.

## 0. Lo que se pidió (2026-12-04)
- **Un solo nivel**, «justo después de Chorrillos». Que sea **pituco**: edificios, tiendas y calles con **rascacielos**, torres altas,
  muy cosmopolita, porque es el **centro financiero**. Fiel a la realidad (investigación del distrito y su paisaje).
- **El jefe: el CEO de una empresa financiera.**
- Chorrillos ya es nivel (`CHORRILLOS.md`): San Isidro se abre al ganar **la lancha**, su último subnivel (`js/cine/cima.js`:
  `TRAS.lancha = ['san-isidro']`). La historia sigue donde la deja la lancha (pista `cura-20`, §1).

## 1. La historia (ficción del juego)
- **Viene de Chorrillos**: Alexander recuperó las neveras de los piratas; el laboratorio del Morro quedó destrozado y la Dra. Quispe
  necesita **luz y frío de verdad**, que solo hay arriba, en San Isidro (`cura-20`). Don Lucho los sube en su combi.
- Intro (`nivel.js`): Alexander y la **Dra. Quispe** (sin retrato, solo el nombre, como en Chorrillos) en la Javier Prado. Ni bien bajan de
  la combi, unas camionetas negras de **GRUPO LUCRO** se llevan las neveras «por su seguridad»; dicen que su torre es la única con luz y
  frío, y a la doctora no la dejaron entrar (diario `si-llegada`).
- **Valeria** (analista, Paseo Begonias): Grupo Lucro compró al contado todo el petróleo de los grifos; por eso su torre es la única con
  luz (`cura-21`).
- **Don Julián** (jardinero de El Olivar): las camionetas negras pasaron por Camino Real hacia el Golf (`si-neveras`).
- **Carmela** (caddie del Golf): don Maximiliano subió las neveras al **helipuerto** de la Torre Lucro: «la cura cotiza mejor en el
  extranjero» (`cura-22`).
- **Maximiliano Lucro**, al vencerlo (`cura-23`): las neveras están junto al helicóptero; el grupo electrógeno y la cámara de frío del
  sótano de la torre son de la doctora: «que termine la cura». Alexander baja con las neveras.
- Numeración: `cura-16`/`17` están reservadas para Lince (`LINCE.md`) y `cura-18`…`20` son de Chorrillos; San Isidro usa `cura-21`…`23`.

## 2. Arquitectura (la misma que Pueblo Libre)
- Página `sanisidro.html` → `sh build-sanisidro.sh` → `dist/sanisidro.html`. Id de nivel `sanisidro`; distrito `san-isidro`.
- `ACH.si` = `ACH.pl` = `ACH.jm` = `ACH.br` = `ACH.cv` = `ACH.mira` (el mismo objeto: así corren `objetos.js`, `juguetes.js`,
  `inflables.js`, `perros.js` y el arte de Jesús María y Pueblo Libre, que esta página reusa). Debug: `ACH.debug.si` (= `.pl` = `.jm`):
  `tp(lugar)`, `skip('jefe'|'final')`, `god()`, `routeCheck()`, `spawnCheck()`, `state()`, `jefe.{start,win,state,hp}`, `ascensor()`;
  `?si=jefe | final | <lugar>` en la URL.

| Archivo | Qué hace |
|---|---|
| `js/sanisidro/nivel.js` | `ACH.nivel`, título/intro, hora, objetivo por tramo, marcas (`M.brandName`, `M.brandColors`), viaje, debug |
| `js/sanisidro/mundo.js` | El mapa (200 × 76), lugares, puntos de control, la arena del helipuerto, el lobby (interior), props, `camUp` |
| `js/sanisidro/arte.js` | Losetas `si_*`, los lotes `si_torre` (muro cortina con reflejos), `si_edificio`, `si_comercial` (bancos, cafés, casa de cambio…), `si_huaca`; props; la vista aérea alrededor del helipuerto; los 4 sobrevivientes; el CEO (56×68) |
| `js/sanisidro/zombis.js` | Zombies nuevos (§4) |
| `js/sanisidro/vecinos.js` | Sobrevivientes, datos, tiendas y comidas nuevas (§5) |
| `js/sanisidro/jefe.js` | Maximiliano Lucro (§7), con su modelo 3D para la primera persona |
| `js/sanisidro/extras.js` | El ascensor del lobby al helipuerto (§6) y alias de sonidos |
| `js/sanisidro/despedida.js` | La ficha `'ceo'` de `ACH.despedida` y su retrato (§8) |
| `js/idiomas/sanisidro.js` | Inglés y japonés de todo lo nuevo (IDIOMAS.md) |

**Ediciones fuera de la carpeta** (mínimas): `viaje.js` (PAGES, NAMES), `partida.js` (NAMES, PAGEOF, punto de control), `perfil.js`
(NIVELES), `saltos.js` (PROBAR NIVEL), `iso3d.js` (calles de la vista 3D), `cine/cima.js` (distrito `san-isidro` con un nivel, ORDEN,
descripción, TRAS), `tools/smoke-test.js`, `tools/i18n-check.js`, `.github/workflows/pages.yml`.

## 3. El mapa (orden real compactado; trazado del juego)
Un recorrido en «S» de oeste a este y de norte a sur (columnas × filas de 16 px):

| Zona | Dónde | Qué hay |
|---|---|---|
| **Av. Javier Prado** (inicio) | c0–111 · r54–65 | Puente sobre el Zanjón (la Vía Expresa, al oeste), carril SOLO BUS, berma con palmeras, torres de vidrio a los dos lados (Centro Empresarial, Torre Javier Prado, BBVA, Chocavento, Barlovento, Torre Wiese, coworking) y el Westin; casas al sur. La cámara sube (`camUp` 44) para ver más fachada. |
| **Plaza Arona** | c28–40 · r39–53 | Cajeros, ticker de la bolsa, bancas. |
| **Calle Las Begonias** | c104–111 · r3–53 | Entre el Westin y la Torre Begonias (las dos torres de ~120 m frente a frente). |
| **Paseo Begonias** | c88–103 · r3–20 | Terrazas de café con sombrillas, pizarras, cajeros. Valeria y su tienda. |
| **Parque Abtao** | c112–125 · r3–13 | La entrada oeste a El Olivar. |
| **Bosque El Olivar** | c126–168 · r3–44 | Filas de olivos (uno viejo junto a la Casa de la Cultura), la laguna con patos, la prensa de aceite; reja con 3 puertas. Don Julián. |
| **Huaca Huallamarca** | c169–199 · r3–27 | Pirámide escalonada de adobe con su rampa, el museo de sitio. Don Eusebio. |
| **Av. Camino Real** | c112–199 · r45–51 | Torre Real y Torre El Pilar; la ciclovía. **Obras** cierran la pista dos veces: el camino sigue por el Golf. |
| **El Golf** | c112–171 · r52–71 | Fairway, rough, búnkers, el green con su bandera, lagunas, carritos; el club. Carmela. |
| **Plaza y lobby de la Torre Lucro** | c172–199 · r52–74 | El lobby se entra (mármol, recepción, molinetes, sofás, el logo); al fondo, los **ascensores** (`'e'`). |
| **El helipuerto** (jefe) | c5–51 · r2–17 | Arriba a la izquierda, aislado: solo se llega en ascensor. El helicóptero de Lucro, máquinas de aire, tanques, antena; alrededor, la ciudad 30 pisos más abajo (`M.vistaAerea`). La cámara se centra en la azotea. |

Puntos de control: `inicio`, `begonias`, `olivar`, `golf` y `jefe` (en el lobby, frente al ascensor: si mueres arriba, vuelves aquí).

## 4. Zombies nuevos (`zombis.js`)
| Tipo | Qué hace |
|---|---|
| `si_ejecutivo` | Terno y maletín: aviso y **embestida** («¡Tengo una reunión!»); si choca, queda aturdido. Los de la junta del CEO embisten más seguido. |
| `si_corredor` | Corredor de bolsa: **grita** («¡VENDE! ¡VENDE!») y alerta a los de alrededor. |
| `si_wachiman` | Vigilante: tanque, casi no lo empujas («¡Su fotocheck, joven!»). |
| `si_barista` | Lanza **cafés**; el charco te frena (×0.7). |
| `si_runner` | Corredor de El Olivar: rápido. |
| `si_golfista` | Tira **pelotas de golf** («¡FORE!»). |

## 5. Sobrevivientes y datos (todos de la investigación, §7)
| Quién | Dónde | Datos | Tienda |
|---|---|---|---|
| **Valeria**, analista | Paseo Begonias | 60 mil vecinos / 800 mil al día; Westin 120.1 m y Torre Begonias 120.3 m; Fort-Brescia; Banco de la Nación (140 m, San Borja); el BBVA era naranja; estacionamiento bajo Rivera Navarrete; distrito desde el 24/4/1931 | Café americano, sánguche triple, alfajor, agua |
| **Don Julián**, jardinero | El Olivar | Olivos de 1560 (Antonio de Ribera, Sevilla); 1,670 olivos en ~10 ha; el olivo de San Martín de Porres (~380 años); Monumento Nacional 16/12/1959; 22+ especies de aves; prohibido trepar o sacar aceitunas | Aceitunas (de su casa), agua, curitas, emoliente |
| **Don Eusebio**, guardián | Huaca Huallamarca | «Pan de Azúcar» / Julio C. Tello; demolición parada en 1941; 48 fardos en 1958; pirámide de adobitos con rampa | — (regala monedas y agua) |
| **Carmela**, caddie | El Golf | Lima Golf Club 28/5/1924; Country Club 8/2/1927; Camino Real 1980 (era de los malls); Javier Prado y Ugarteche; «panza de burro» (Héctor Velarde); garúa < 50 mm al año | Gaseosa, agua, ceviche, piedras, curitas |

Comidas nuevas: **café americano**, **sánguche triple**, **alfajor**, **aceitunas**. Cada dato nuevo: +5 XP y diario `si-dato-<id>-<n>`.

## 6. El ascensor de la Torre Lucro (`extras.js`)
Pisar las puertas de los ascensores (fondo del lobby) → fundido, el tablero cuenta los pisos (L … 30, según el tiempo, no por ticks) y
apareces en el helipuerto, junto a la caseta. Con el jefe vencido ya no sube. Aviso flotante «▲ ASCENSOR · PISO 30» al acercarte.

## 7. El jefe: MAXIMILIANO LUCRO · CEO DE GRUPO LUCRO (`jefe.js`)
Vida 54. Empieza al salir del ascensor (0,7 s de respiro). Barra con los colores de Grupo Lucro (azul noche y dorado).
- **¡FORE!**: dos ráfagas de 3 pelotas de golf en abanico (rápidas, poco daño; el aviso es un cono).
- **¡RECORTE DE PERSONAL!**: embestida en línea recta; si choca con el parapeto o el helicóptero, queda **mareado** (daño ×1,5).
- **¡ESTÁS DESPEDIDO!**: puñetazo a la mesa que no hay: onda + lluvia de cartas de despido rosadas; si te alcanza, te frena 2 s.
- **¡JUNTA DE DIRECTORIO!**: al empezar, al 66 % y al 33 % llama 3 ejecutivos (`si_ejecutivo`, `siJunta`, `siDelCeo`); mientras quede uno
  de la junta en pie, Lucro recibe la **mitad del daño** («¡LA JUNTA LO RESPALDA!»; la barra se pone celeste).
- Al vencerlo: la junta cae, +160 XP, sencillo ×20, sánguche triple, 2 cafés; diario `cura-23`; despedida `'ceo'`; `ACH.si.finish()`.
- Primera persona: humanoide propio (terno, corbata roja con prendedor, pelo engominado con canas, reloj de oro, el driver) con poses de
  swing de golf, embestida, «¡despedido!», brazos abiertos ante la junta, mareo y caída (`m3d`, kind `'modelo'`).

## 8. La despedida `'ceo'` (`despedida.js`)
- **Plano general**: el helipuerto al atardecer, piso 30; el sol se hunde en el mar entre las torres de vidrio con sus luces de
  balizaje; Lucro se sienta en la nevera grande de la cura (la cruz verde late), junto a su helicóptero (el rotor se apaga). Hojas de
  despido que se lleva el viento.
- **Contraplano**: los retratos. El de Lucro lo hace el generador de `retratos-v013.js` + un calco encima (pelo engominado con canas,
  cuello, corbata roja, solapas, pañuelo), como el gorro del Maestro Wantán. El mismo retrato sale en los diálogos del nivel.
- **Vista**: hacia el sur: el Golf, la Javier Prado con su río de faros, Miraflores y la costa, y el **Morro Solar** con su cruz y la luz
  verde del laboratorio (de donde vienen la cura y la historia, `CHORRILLOS.md`). Rótulos «SAN ISIDRO, AL ATARDECER» / «AL SUR, EL MORRO
  SOLAR · Donde nació la cura».

## 9. Pruebas
- `node tools/smoke-test.js`: `sanisidro.html` (+ `?lang=en`, `?lang=ja`, `?iso=1`, `?vista=1p`): recorre la ruta, sube en ascensor,
  comprueba que empieza la pelea; la despedida `'ceo'` en sus tres planos; relieve 3D `sanisidro: [3, 0]`.
- `node tools/i18n-check.js`: 0 textos sin traducir en inglés y japonés.
- En el navegador: `ACH.debug.si.routeCheck()` (la ruta a pie hasta el ascensor, la azotea hasta el jefe y que el atajo por Camino Real
  esté cerrado) y `ACH.debug.si.spawnCheck()` (nada nace dentro de un sólido).
