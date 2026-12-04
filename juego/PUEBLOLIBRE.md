# ACHORADO — Pueblo Libre (plan y contrato)

Estado: **NIVEL COMPLETO** (2026-11-30): las dos páginas, mapas, arte, zombies, sobrevivientes con datos y tiendas, los dos jefes con su cinemática, perros compañeros, barricas, escondites, persecución, recetas y traducciones (§11, §12). Investigación: `../diseno/investigacion-pueblolibre.md`
(cada dato con su fuente; lo marcado ⚠ se confirma antes de entrar al juego). **Ningún dato presentado como real es inventado.**

## 0. Lo que se pidió (2026-11-29)
- **Cuándo:** el nivel que sigue a **Jesús María**: se abre al vencer al **Dr. Guardia** (San Felipe) y a su despedida.
- **Dos subniveles:**
  1. la **Iglesia Santa María Magdalena** → la **Antigua Taberna Queirolo** (se entra; tema de bodega, vino y **pisco**; platos peruanos:
     lomo saltado, ají de gallina, cau cau, chicha, tacu tacu, ceviche…). Jefe: **un borracho gigante**.
  2. el **colegio Hermann Buse de la Guerra** → el **Parque 3 de Octubre** (el «parque del Ejército», junto al Cuartel Bolívar) → el
     **Mercado de Pueblo Libre** (Calle Loreto), de **pasadizos angostos**, con juguerías, cachina y mucha gente.
     Jefe: **un general enorme con sus secuaces**.
- **Confirmado el 2026-11-29:** el colegio, el parque, el mercado y que **Chorrillos** sigue después. Llegaron 2 fotos de la taberna
  (fachada de noche y comedor): mandan sobre el arte (ver `investigacion-pueblolibre.md` §3).
- **Cinemática corta** después de cada jefe (como la del Dr. Guardia).
- **Cosas nuevas:** **perros compañeros** y un par de mecánicas más (§6).

## 1. La historia (ficción del juego)
Hoy el Dr. Guardia manda a Alexander directo al Morro Solar (Chorrillos). Cambia así:

- **Despedida del Dr. Guardia** (`js/cine/despedida.js`, ficha `guardia`, 2 líneas): «Los voluntarios se llevaron las muestras… pero
  primero pasaron por **Pueblo Libre**. Necesitaban **alcohol puro** para conservarlas, y en la vieja **bodega de los Queirolo**
  todavía destilaban.» Alexander: «Pueblo Libre, entonces. El Morro puede esperar un ratito.»
- **Subnivel 1:** el sacristán de la Magdalena vio pasar las neveras hacia la taberna. En la taberna, la moza cuenta que los de bata
  pidieron **pisco de 45 grados** «del más puro» y se fueron con soldados. Pista `cura-13` (al vencer al jefe): el Compadre Tinajón
  les vendió el último alambique de pisco «y unos soldados se llevaron las cajas al **cuartel**».
- **Subnivel 2:** el cuartel junto al parque. El General se quedó «custodiando» las neveras: las tiene en el mercado, porque
  «el enemigo nunca busca entre la cachina». Pista `cura-14` (portera del colegio) y `cura-15` (el General, al vencerlo): las neveras
  salieron en un camión del Ejército **al Morro Solar**. Ahí se abre **Chorrillos**.
- Ningún militar real, ninguna unidad real, ningún chiste sobre alcoholismo real: el Tinajón es una caricatura de **compadre de
  jarana** (como Don Jaranón), y al vencerlo queda **dormido** y se despide con cariño; no se muestra beber a Alexander.

## 2. Arquitectura (igual que Jesús María)
- **Dos páginas:** `pueblolibre.html` (subnivel 1) y `loreto.html` (subnivel 2). Cada una pone `window.ACH_PL_SUB = 1 | 2` antes de
  `js/pueblolibre/nivel.js`. `sh build-pueblolibre.sh` → `dist/pueblolibre.html`, `dist/loreto.html`.
- Scripts: la lista de `jesusmaria.html` cambiando `js/jesusmaria/*` por `js/pueblolibre/*`; se queda `js/jesusmaria/arte-ciudad.js`
  (casas limeñas, faroles, postes, bancas, setos: se reutiliza) y `js/engine/tirables.js`.
- `ACH.pl` = el mismo objeto que `ACH.jm` / `ACH.br` (así corren `objetos.js`, `juguetes.js`, `tirables.js`).
- Ids de nivel: `pueblolibre` y `loreto`. Banderas `pueblolibre.*`, `loreto.*`. Clave de cine `achorado.cine.<id>.v1`.

| Archivo nuevo | Qué hace |
|---|---|
| `js/pueblolibre/nivel.js` | `ACH.nivel`, `ACH.pl`, título/intro, hora (sub 1 tarde → anochecer en la taberna; sub 2 mañana), objetivo, viaje, debug |
| `js/pueblolibre/mundo.js` | Los dos mapas, lugares, puntos de control, arenas de los jefes, **interiores** (iglesia, taberna, bodega) con `ACH.puertas` |
| `js/pueblolibre/arte.js` | La iglesia, la Plaza Bolívar y el museo, la taberna por fuera y por dentro, la bodega, el colegio, el muro del cuartel |
| `js/pueblolibre/arte-mercado.js` | Puestos de la galería (artesanía, cachina, ropa, juguerías), toldos, mercadería colgada, gente |
| `js/pueblolibre/zombis.js` | Zombies nuevos (§4) |
| `js/pueblolibre/vecinos.js` | Sobrevivientes, datos, tiendas y **la carta de la taberna** (§5) |
| `js/pueblolibre/jefe.js` | Los dos jefes (un motor, dos fichas, como `jesusmaria/jefe.js`) |
| `js/engine/perros.js` | **Perros compañeros** (motor; todas las páginas) — §6.1 |
| `js/engine/rodables.js` | **Botijas y barricas que ruedan** (motor) — §6.2 |

**Ediciones fuera de la carpeta** (mínimas): `viaje.js` (PAGES), `partida.js` (PAGEOF, punto de control, `carry.perro`), `saltos.js`
(PROBAR NIVEL), `cine/cima.js` (distrito `pueblo-libre` con 2 niveles; `TRAS.sanfelipe = ['pueblo-libre']`, `TRAS.loreto = ['chorrillos']`,
`ULTIMO['pueblo-libre'] = 'loreto'`), `jesusmaria/nivel.js` (al ganar San Felipe: ENTER va a `pueblolibre.html`), `jesusmaria/jefe.js`
(texto de `cura-12`) y `cine/despedida.js` (líneas del Dr. Guardia + fichas `tinajon` y `general`), `tools/smoke-test.js`, `.github/workflows/pages.yml`,
`js/idiomas/` (en/ja de todo lo nuevo, IDIOMAS.md).

## 3. Los mapas (orden real compactado; trazado de calles del juego)
### Subnivel 1 — «La Magdalena Vieja» · ~150 × 70 tiles · tarde → anochecer
1. **Inicio:** llega por la Av. Sucre / calles de casas republicanas (balcones de madera, rejas, puertas de dos hojas).
2. **Plaza Bolívar:** la **pileta de bronce (1742)** al centro, el **busto de Bolívar**, bancas, faroles, la municipalidad y casonas;
   a un lado la portada del **Museo Nacional** (cerrado, con su rótulo).
3. **Iglesia Santa María Magdalena** (se entra): fachada neocolonial blanca, portada con arco y frontón, **dos torres bajas** sobre los muros
   laterales; nave única; **retablo mayor dorado con columnas salomónicas**, retablos laterales, bancas, confesionario. Punto de control y
   el sacristán. Se sale por la puerta lateral a un callejón.
4. **Jr. San Martín** (unas cuadras): casas en fila, bodeguitas, mototaxis, un carretillero de raspadilla, perros sueltos (el primer perro
   compañero, §6.1).
5. **Antigua Taberna Queirolo** (se entra con `ACH.puertas`):
   - **Fachada (según la foto):** un piso, muro **ocre/terracota** con **zócalo marrón**, **cornisa blanca**, letrero crema «ANTIGUA TABERNA
     QUEIROLO» sobre el techo, puerta de madera de dos hojas y ventana enrejada con **toldos negros ondulados**, la vitrina de botellas
     iluminada, la **pizarra «DE SIEMPRE»** (papa rellena, cau cau, escabeche, lomo saltado), el número 1090, el **farol de tres globos**.
     Se llega **al anochecer**: la foto es de noche y así se ve en el juego (versión de noche del letrero y del farol).
   - **Comedor (según la foto):** salón largo, **techo de vigas oscuras con claraboya**, **faroles colgantes**, paredes crema con **zócalo de
     madera**, **fotos antiguas** (autos viejos), **mesas de mármol** y **sillas de Viena**, **piso de losetas rojizas**, **mamparas de madera
     con celosía**, **caja registradora antigua** sobre el mostrador, estantes de botellas, letrero «SALIDA». Aquí está la moza (§5.1).
     Las sillas de Viena y las mesas de mármol son **tirables** nuevos (silla: daño 1,5, 1 tiro; mesa: 3, pesada).
   - **El privado:** salón del buffet criollo (el afiche de la fachada): la mesa larga con fuentes = punto de control y comida.
   - **Cocina:** fogones, ollas de ají de gallina y cau cau, sartenes de lomo saltado (llamarada al pasar: daño leve), tabla de ceviche,
     jarras de chicha morada. Los zombies cocineros (§4).
   - **La bodega:** hileras de **barricas**, **botijas de barro**, un **alambique de cobre**, cajas de botellas, piso de tierra húmeda; luz baja.
     Barricas y botijas se patean y ruedan (§6.2).
   - **Patio con parra** (uvas quebranta colgando): la **arena del jefe**, cercada por barricas.
   Puntos de control: inicio · iglesia · San Martín · taberna (salón) · jefe.

### Subnivel 2 — «Colegio, cuartel y cachina» · ~170 × 72 tiles · mañana
1. **I.E. Hermann Buse de la Guerra** (Av. General Vivanco): portón con el nombre, patio con losa y asta, pabellones de 2 pisos, aulas con
   pupitres (tirables de siempre), periódico mural, quiosco escolar. Zombies escolares. Portera (§5).
2. **El parque del cuartel** (Parque 3 de Octubre): pasto, ficus, caminos, juegos, un monumento con un caballo (la Legión de
   Caballería tiene sede ahí), y a un lado el **muro largo del Cuartel Bolívar** con garita, portón verde, alambre y tanquetas/camiones
   abandonados. **Sacos de arena** en barricadas: se rompen. Reclutas zombies que marchan en fila (§4).
3. **El Mercado de Pueblo Libre** (Calle Loreto, al lado del parque y del cuartel): mercado limeño techado (calamina y tragaluces; el techo
   se aparta al entrar), **laberinto de pasadizos de 1–2 tiles**, puestos fijos numerados (abarrotes, carnes, pollos, verduras, frutas,
   papas, flores, plásticos), el **pasadizo de las juguerías** (licuadoras, frutas apiladas, sillitas altas, cartel de precios) y un **ala de
   cachina** (ropa, zapatillas, herramientas, discos, juguetes viejos, celulares, artesanía de La Marina). Mercadería colgada que tapa la
   vista; esquinas ciegas; **atajos** por debajo de los mostradores (§6.3). Mucha gente: sobrevivientes escondidos en los puestos que piden
   ayuda o venden. Al fondo, el **patio de carga** con las neveras: la **arena del General**. Para que no se parezca al Mercado San José de
   Jesús María: más angosto y más alto (puestos con altillo), más gente, y la cachina adentro.
   Puntos de control: inicio · patio · parque · mercado (entrada) · jefe.

## 4. Zombies nuevos
| Tipo | Dónde | Comportamiento |
|---|---|---|
| `pl_beata` | plaza, iglesia | con rosario; lenta; al verte **llama** (grito que atrae a los de 90 px) |
| `pl_mozo` | taberna | tira **platos** a distancia (aviso 0,45 s), rápido entre mesas |
| `pl_cocinero` | cocina | **cucharón**: golpe en arco corto; deja aceite en el piso (resbala) |
| `pl_bodeguero` | bodega | empuja **barricas rodantes** hacia ti (aviso en el piso) |
| `escolar` (de siempre) | colegio | grupos de 3 |
| `pl_recluta` | parque, cuartel, mercado | marchan **en fila de 4** siguiendo al primero; si tumbas al primero se dispersan |
| `pl_cachinero` | mercado | se esconde detrás de la mercadería colgada y **sale de sorpresa** |
| `pl_juguero` | pasadizo de los jugos | tira **jugo**: charco pegajoso (×0,8 como el tomate) |

## 5. Sobrevivientes y datos (solo de la investigación)
| Subnivel | Quién (ficción) | Dónde | Datos (de `investigacion-pueblolibre.md`) | Tienda |
|---|---|---|---|---|
| 1 | **Don Celestino**, sacristán | iglesia | ~6: 1557, Taulichusco, 1587, retablos, la iglesia rural más antigua | velas (luz), agua |
| 1 | **Doña Rosa**, vecina de la plaza | Plaza Bolívar | ~6: Magdalena Vieja → Pueblo de los Libres, San Martín 1821, pileta 1742, busto 1985, el museo, el ombú | emoliente, picarones |
| 1 | **Mariela**, moza de la taberna | salón | ~6: 1880, pulpería, familia genovesa, el pisco y el vino, 3.ª generación, premios | **la carta** (§5.1) |
| 2 | **La auxiliar Norma**, portera | colegio | ~4: Hermann Buse de la Guerra (historiador, geógrafo, Leoncio Prado) | quiosco: galleta, gaseosa, chocotejas |
| 2 | **Don Teófilo**, cachinero | mercado | ~5: el Mercado de Pueblo Libre (Calle Loreto), el parque y el cuartel, los mercados artesanales de La Marina, cachina | cuerdas, chatarra, pilas, linterna |
| 2 | **Doña Charo**, juguera | pasadizo de los jugos | ~3: perro calato (patrimonio), frutas | jugos (§5.1) |

Menú **CUÉNTAME DE PUEBLO LIBRE / COMPRAR / CHAU**; +5 XP por dato; diario `pl-dato-<id>-<n>`; regalito al oír todos.

### 5.1 Comidas nuevas (la carta de la taberna y los jugos)
| Id | Plato | Efecto (propuesta; balancear) |
|---|---|---|
| `lomoSaltado` | Lomo saltado | +40 vida |
| `ajiGallina` | Ají de gallina | +35 vida, +aliento |
| `caucau` | Cau cau | +30 vida, resiste lentitud 20 s |
| `tacuTacu` | Tacu tacu | +45 vida (lento de comer: 1,2 s) |
| `ceviche` | Ceviche | +30 vida y **cura el aturdimiento** |
| `chichaMorada` | Chicha morada | +aliento lleno |
| `sangucheChicharron` | Sánguche de chicharrón | +35 vida |
| `jugoPapaya` / `jugoFresa` | Jugos de la juguería | +25 y aliento (como `jugoSurtido`) |
| `huesito` | Hueso / sobras | no es para Alexander: **para el perro** (§6.1) |

El **pisco no se come ni se bebe**: es material (`botellaPisco`) para la mesa de trabajo (§6.4).

## 6. Cosas nuevas
### 6.1 Perros compañeros (`js/engine/perros.js`) — la principal
- En cada subnivel hay **un perro perdido** (asustado, gime). Se gana su confianza **dándole de comer** (E con `huesito` o cualquier comida
  con carne) o **defendiéndolo** de los zombies que lo acorralan. Desde ahí **te sigue** entre páginas (`carryState().perro`).
- Perros: **Machu** (perro calato, Pueblo Libre sub 1) y **Chaski** (chusco marrón, sub 2). Solo **uno a la vez** te acompaña; el otro
  se queda en el **cuarto** (base) y ahí puedes cambiarlos.
- Qué hace: **ladra** cuando hay un zombie a menos de 120 px fuera de cámara (marca como la vista de paloma, pero corta); **muerde** y
  agarra de la pierna al zombie más cercano que te ataca (lo frena 1,5 s; daño 0,5); **trae** monedas y objetos sueltos cercanos;
  **Z = orden** (quieto / sígueme / ataca a ese).
- Vida propia (40). Si se le acaba, **huye y se esconde** (no muere): vuelve en el siguiente punto de control. Se cura comiendo.
- Titina y el perro se llevan bien (Titina se le posa encima en el idle): un detalle de arte.
- Reusa la IA de los perros callejeros de `entities.js` (correr, huir, ladrar) más un estado `follow` con pathfinding simple por tiles.
- Sube con habilidades: 2–3 nodos nuevos en el árbol (HABILIDADES.md): «mordida firme», «buen olfato» (radio), «trae más».

### 6.2 Barricas y botijas que ruedan (`js/engine/rodables.js`)
- En la bodega y el patio: **patear** (guitarrazo) una barrica la hace **rodar en línea recta** hasta chocar; tumba zombies en el camino
  (daño 2, «¡CHUZA!» con 3). Las botijas de barro **se rompen** al chocar (salpican, resbala).
- Los usan **los dos lados**: el bodeguero y el jefe Tinajón las tiran hacia ti.

### 6.3 Pasadizos y escondites (mercado)
- **Agacharse** (mantener C en un mostrador): pasar por debajo de los puestos (atajo) y **esconderse** detrás de la mercadería colgada:
  los zombies que no te vieron entrar te pierden. Ojo: el `pl_cachinero` hace lo mismo.
- **Persecución** a la entrada del mercado: un camión de reclutas zombies entra y hay que correr por los pasadizos hasta el patio
  (los puestos se caen detrás de ti y cierran el camino).

### 6.4 Recetas nuevas (mesa de trabajo)
| Objeto | Receta | Qué hace |
|---|---|---|
| **Botella de humo** | 1 botella de pisco, 1 trapo | se tira: nube que **ciega** a los zombies 4 s (no prende fuego; nada de molotov) |
| **Alcohol para curar** | 1 botella de pisco, 1 curitas | botiquín: +25 vida y cura el sangrado/aturdimiento |
| **Collar con placa** | 1 chatarra, 1 jebe | al perro: −20 % de daño |

## 7. Jefes (`jefe.js`)
- **El Compadre Tinajón** (subnivel 1, patio de la parra; vida ~38): gigante de jarana, panza de barrica, sombrero de paja, poncho.
  - **Barricazo:** lanza 3 barricas rodantes en abanico (aviso en el piso).
  - **Panzazo:** embestida tambaleante en zigzag; si choca con una barrica de la cerca queda **mareado** (daño ×1,5).
  - **Salpicón:** rompe una botija contra el piso: charco resbaloso alrededor.
  - **¡Salud!:** al 66 % y 33 % llama mozos y cocineros zombies.
  - Al vencerlo: se sienta en una barrica y **se queda dormido** · pista `cura-13`.
- **El General Reducto** (subnivel 2, patio de carga del mercado; vida ~46): enorme, gorra de plato, charreteras, megáfono, bastón de mando.
  - **¡Firmes!:** llama una **fila de 4 reclutas** que marchan contigo en la mira (al 100, 66 y 33 %); mientras haya reclutas vivos
    recibe la mitad del daño (hay que romper la fila primero).
  - **Carga de caballería:** embiste en línea recta por el pasadizo central; si choca con un puesto, queda enterrado en cachina 2 s.
  - **Megáfono:** onda que empuja y aturde 0,5 s.
  - **Fuego de cobertura:** lluvia de «ollas y zapatos» que los reclutas tiran desde los techos (círculos de aviso).
  - Al vencerlo: pista `cura-15`; se abre **Chorrillos** en el mapa.
- Como siempre: todo ataque se avisa en el piso; la reja/arena se cierra al entrar y se abre si Alexander muere.

## 8. Cinemáticas (después de cada jefe) — `js/cine/despedida.js`, fichas nuevas
Mismo montaje que `guardia` / `wantan` (~12–14 s): plano general · contraplano con los dos retratos · vista que señala el siguiente lugar ·
diálogo · salida. Primera vez sin saltar; después ENTER salta. Retratos nuevos `tinajon` y `general` en `ACH.retratos.V013.PJ`.

- **`tinajon` · «TABERNA QUEIROLO, AL ANOCHECER — El patio de la parra».** El Tinajón, sentado en una barrica, se saca el sombrero.
  «Ay, compadrito… Cien años esta casa sirviendo a todo el barrio, y yo me olvidé de servir.» · «Los de bata se llevaron el último pisco
  puro. Pa' sus frasquitos. Unos soldados cargaron las cajas… al cuartel.» · Alexander le pone el poncho encima: «Duerma, compadre.»
  Vista: **la Plaza Bolívar de noche**, con la pileta y, al fondo, las luces del cuartel. Salida: el Tinajón ronca; Machu (el perro) le
  lame la mano y sigue a Alexander. Música: vals criollo lento (guitarra y cajón, 3/4).
- **`general` · «PUEBLO LIBRE, AL MEDIODÍA — El patio de carga».** El General, sentado entre la cachina, se quita la gorra.
  «Me dieron una orden: custodiar las neveras. Nadie vino a relevarme.» · «Se las llevaron en el camión. Al Morro Solar. Allá terminan
  la cura.» · «Soldado… quedas relevado. Yo también.» · Alexander le hace el saludo. Vista: **el Morro Solar** con su cruz y la luz verde
  (se reusa el fondo de `guardia`), el camión en la carretera. Salida: Alexander y el perro se van; el General mira la gorra. Música:
  marcha lenta en tono menor (redoble y trompeta).
- **Cinemática de llegada** (subnivel 1): Alexander baja de una combi en la Av. Sucre, la torre de la Magdalena al fondo, campanas.

## 9. Orden de trabajo (pasadas)
| Pasada | Qué | Listo cuando |
|---|---|---|
| **P0** | Confirmar las preguntas de §10; fotos de la iglesia y la taberna | respuestas |
| **P1** | Esqueleto: 2 páginas, build, viaje San Felipe → Pueblo Libre → Calle Loreto → mapa, PROBAR NIVEL, humo | se cruza todo con `skip` |
| **P2** | Mapa del subnivel 1 + interiores (iglesia, taberna, bodega) con `ACH.puertas` + arte de la iglesia y la taberna | `routeCheck` limpio |
| **P3** | Mapa del subnivel 2 + arte del colegio, parque, cuartel y el mercado de pasadizos | `routeCheck` y `spawnCheck` limpios |
| **P4** | Zombies, sobrevivientes con datos, tiendas y comidas | humo sin errores |
| **P5** | **Perros compañeros** (motor, todas las páginas) + nodos de habilidad + persistencia | perro viaja entre páginas |
| **P6** | Rodables, agacharse/esconderse, persecución, recetas nuevas | — |
| **P7** | Los dos jefes + bot de balance (como Jaranón) | bot gana en 2–4 min |
| **P8** | Cinemáticas `tinajon`, `general`, llegada; cambio de la despedida del Dr. Guardia | capturas `?t=&freeze=1` |
| **P9** | Música/sonidos propios, traducciones en/ja, prueba táctil, QA | `smoke-test` y QA |

## 10. Decisiones (2026-11-29)
1. **Colegio:** sí, la I.E. 1073 Hermann Buse de la Guerra. Se dibuja como «colegio», sin decir el nivel.
2. **Parque:** sí, el Parque 3 de Octubre, junto al Cuartel Bolívar.
3. **Mercado:** el **Mercado de Pueblo Libre** (Calle Loreto 450).
4. **Fotos:** llegaron 2 de la taberna (fachada y comedor) → §3. **Falta:** la fachada y el interior de la **Iglesia Santa María Magdalena**
   (y, si se puede, el interior del mercado). Sin ellas se dibuja con la descripción de las fuentes.
5. **Después:** Chorrillos (Morro Solar), como estaba.

## 11. Hecho en P1 (2026-11-30)
- **Páginas:** `pueblolibre.html` (sub 1) y `loreto.html` (sub 2; se llamaba «lamarina» en el plan, pero el mercado confirmado está en la Calle
  Loreto). `sh build-pueblolibre.sh`. Ids `pueblolibre` y `loreto`.
- **Archivos:** `js/pueblolibre/nivel.js` (copia adaptada de Jesús María; `ACH.pl` = `ACH.jm`), `mundo.js` (los dos mapas, 170 × 62),
  `arte.js` (arte propio, envuelve `ACH.jm.art.ensure`), `zombis.js` (7 tipos nuevos). Reusa el arte de `js/jesusmaria/arte*.js`.
- **Interiores** sin cambio de página: la iglesia, la taberna y el mercado tienen muros (`I`, `U`) y su **techo con fachada** entra al orden
  por y en el borde de abajo del edificio (`ACH.drawHooks.ysort`): desde la vereda se ve la fachada (Alexander y los faroles delante) y al entrar
  el techo se aparta. La fachada de la Queirolo sigue las fotos (muro ocre, zócalo marrón, cornisa blanca, letrero crema, puerta de dos hojas,
  ventana enrejada con botellas, toldos negros, pizarra «DE SIEMPRE», farol de tres globos). La iglesia según las fuentes (§2 de la investigación).
- **Sub 1:** Jr. San Martín → Plaza Bolívar (pileta de 1742, busto de Bolívar, jardines) → la Magdalena (nave, retablo mayor dorado, retablos
  laterales, bancas, confesionario, puerta lateral al callejón) → el museo → la Queirolo: comedor (mesas de mármol, sillas de Viena, mostrador
  con caja registradora, estanterías, mampara), el privado, la cocina (fogones), la bodega (barricas, botijas, alambique) y el patio de la parra
  (arena). Tarde → anochece al llegar a la taberna.
- **Sub 2:** Av. General Vivanco → I.E. 1073 Hermann Buse de la Guerra → Parque 3 de Octubre (monumento ecuestre, muro del Cuartel Bolívar con
  portón y garita, sacos de arena, camiones) → Calle Loreto → Mercado de Pueblo Libre (54 puestos, pasadizos de 1 tile, pasadizo de juguerías,
  ala de cachina) → patio de carga (arena). De mañana.
- **Zombies:** `pl_beata` (llama a los de alrededor), `pl_mozo` (platos), `pl_cocinero` (aceite), `pl_bodeguero` (embiste con la barrica),
  `pl_recluta` (filas de 4 detrás de un cabo; si cae el cabo se dispersan), `pl_cachinero` (escondido, sale de sorpresa), `pl_juguero` (jugo pegajoso).
- **Historia y viaje:** el Dr. Guardia ahora dice que antes del Morro los voluntarios pasaron por Pueblo Libre (jefe.js + despedida.js;
  `cura-12` cambió de texto). San Felipe → `pueblolibre.html` → `loreto.html` → mapa. En el mapa: San Felipe abre Pueblo Libre; la Calle Loreto
  abre Chorrillos (y Breña por orden). PROBAR NIVEL tiene los dos. `routeCheck` y `spawnCheck` limpios en los dos; prueba de humo sin errores.
- **Debug:** `ACH.debug.pl.{tp, skip, god, give, hora, routeCheck, spawnCheck, state}` (también `ACH.debug.jm`) y `?pl=<lugar>|jefe|final`.

## 12. Hecho en P4–P9 (2026-11-30)
- **Sobrevivientes** (`js/pueblolibre/vecinos.js`, copia adaptada de Jesús María): Don Celestino (sacristán, 6 datos), Doña Rosa (`rosapl`, para
  no chocar con el retrato de la Doña Rosa de Barranco; 6), Mariela (moza, 7) · la auxiliar Norma (4), Don Teófilo (6), Doña Charo (3).
  32 datos, todos de la investigación (lo de una sola fuente va como «dicen que…»). Menú CUÉNTAME DE PUEBLO LIBRE / COMPRAR / CHAU, diario
  `pl-dato-*`, pistas `pl-neveras`, `cura-13`, `cura-14`. **La carta de la Queirolo** (Mariela): lomo saltado, ají de gallina, cau cau,
  tacu tacu, ceviche, sánguche de chicharrón, chicha morada, huesito. Otras: picarones, chocoteja, jugo de papaya, botella de pisco (material).
- **Jefes** (`jefe.js`, el motor de Jesús María con dos fichas): el **Compadre Tinajón** (38; barricas que ruedan en abanico, panzazo,
  salpicón que deja un charco que frena, llama mozos y cocineros) y el **General Reducto** (46; llama una **fila de 4 reclutas** al empezar,
  al 66 % y al 33 %; mientras quede uno, recibe la mitad del daño — «¡LA FILA LO CUBRE!»; carga, megáfono que frena, lluvia de ollas y
  zapatos). Pistas `cura-13b` y `cura-15`. Al vencer al Tinajón, si no tenías perro, Machu se va contigo.
- **Cinemáticas** (`js/cine/despedida.js`, fichas `tinajon` y `general` con su propio arte, animaciones y salida; el motor ahora acepta
  `bakeAll`, `live`, `vistaAnim`, `exitTo`, `dog`, `sleeps`): el patio de la parra de noche (el Tinajón se duerme en su barrica, «zzz»;
  vista: la Plaza Bolívar con la pileta, la Magdalena y las luces del cuartel) y el patio de carga al mediodía (el General entre la cachina;
  vista: el Morro Solar de día, la luz verde y el último camión). El perro compañero sale con Alexander. Retratos nuevos `tinajon` y `general`.
- **Perros compañeros** (`perros.js`): Machu (calato) en el Jr. San Martín y Chaski en el pasadizo de las juguerías. Se adoptan con E y un
  huesito (o carne), o defendiéndolos (3 zombies tumbados cerca). Siguen, ladran y marcan al zombie que viene, muerden al que te ataca
  (aturde 1,5 s), escarban y traen cosas, vida 40 (se esconden y vuelven), viajan en `carryState().perro`. Collar con placa: −20 % de daño.
- **Extras** (`extras.js`): barricas que ruedan con un guitarrazo (chuza, le pegan al jefe, se parten en tablas); **esconderse** quieto junto
  a un puesto del mercado («ESCONDIDO», usa `p.invisT`); la **persecución** en la Calle Loreto (dos filas de reclutas); recetas en el
  recetario (sin mesa): botella de humo, alcohol para curar, collar con placa. Sonidos `pl.*` → sonidos que ya existían.
- **Traducciones**: `js/idiomas/pueblolibre.js` (en / ja).

**Música (v0.18):** chicha en todos los ánimos de juego, en `js/audio/musica.js` (piezas `PL_P`, se eligen cuando `ACH.audio.setLevel('pueblolibre' | 'loreto')`,
que llama `nivel.js` en cada `reset`): `explore` «Chicha de la Plaza Bolívar» (100 bpm, La menor, dos guitarras punteadas en terceras con wah y eco, güiro,
bajo de cumbia, conga y timbal con la intensidad) · `chase` «Chicha a la carrera» (124 bpm, cadencia andaluza Am-G-F-E7, punteo corrido) · `horde`
«Chicha de los muertos» (112 bpm, riff grave en los bordones con el bajo, guitarra a la octava, timbal pesado). Título, muerte y victoria: los del Callao.

**No se hizo (decisión):** sin órdenes al perro con una tecla (Z ya es una melodía) ni nodos de habilidad para el perro; sin agacharse por debajo de los mostradores; `ACH.puertas` no se usa (se entra caminando y
el techo se aparta). Fotos de la iglesia: siguen pendientes; el arte de la Magdalena sale de las fuentes.

## 13. Y después, la Vía Expresa (2026-11-30)
Al ganar la Calle Loreto, ENTER va a `viaexpresa.html` (la persecución en combi con Don Lucho, `VIAEXPRESA.md`), y al salir de la Vía Expresa
se vuelve al mapa con Chorrillos abierto. En el mapa, el distrito Pueblo Libre tiene tres niveles: `pueblolibre`, `loreto`, `viaexpresa`.
