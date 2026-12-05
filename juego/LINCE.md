# ACHORADO — Lince (plan y contrato)

Estado: **JUGABLE** (2026-12-05; ver §12 «Hecho»). La dueña contestó §10: historia de la computadora **sí**; **un solo subnivel** (`lince.html`, id `lince`;
no hay `arenales.html` ni `ACH_LN_SUB`); lugares **los de la lista** (con «CENTRO COMERCIAL ARENALES» en el letrero); sin fotos (lo de siempre).
Con un solo subnivel: la **Caserita Mayor** es la jefa de medio camino (plaza de la Municipalidad) y **El Invicto** el jefe final (local de torneos
del CC Arenales); después, la torre gamer a cuestas por el Parque Castilla hasta la combi. Las pistas son **`cura-15b`** y **`cura-15c`**
(San Isidro ya usa `cura-16` y `cura-17`). Al ganar, ENTER **sigue al galeón de Chorrillos** (`galeon.html`), no al mapa.
Investigación: `../diseno/investigacion-lince.md` (cada dato con su fuente; lo marcado ⚠ se confirma antes de entrar al juego).
**Ningún dato presentado como real es inventado.** Lo que va después: `CHORRILLOS.md`.

## 0. Lo que se pidió (2026-12-04)
- «Empieza el trabajo de los niveles de **Chorrillos** y **Lince**. **Lince va después de la persecución de la Vía Expresa** y
  **Chorrillos después**.»
- Orden nuevo: San Felipe → Pueblo Libre → Calle Loreto → **Vía Expresa → Lince → Chorrillos → San Isidro**.
- El pedido no dice qué hay en Lince: todo lo de §1–§8 es **propuesta** sacada de la investigación. Las preguntas están en §10.

## 1. La historia (ficción del juego)
Hoy la Vía Expresa termina en Barranco y abre Chorrillos en el mapa. Cambia así:

- **Final de la Vía Expresa** (`js/viaexpresa/textos.js`, `fin`): al salir del Zanjón, la **radio de la combi** se prende sola. Es la
  **Dra. Quispe** (ficción), desde el laboratorio del Morro Solar: «Llegaron las neveras, pero **la computadora que calcula la fórmula
  se quemó**. Necesitamos una máquina potente, de esas de los torneos de videojuegos.» Don Lucho: «¡Eso es en **Lince**, causa! El
  **Arenales**, donde los chibolos juegan campeonatos. Nos regresamos por Petit Thouars.» Al ganar, ENTER va a `lince.html` con la
  mochila (como San Felipe → Pueblo Libre), ya no al mapa.
- **Subnivel 1 — «Sabor de Lince»:** Don Lucho los deja junto a la **estación Canadá** del Metropolitano (la Vía Expresa es el borde
  este de Lince). Hacia el oeste: el mercado, los huariques del Jr. Risso, el CC Risso y la Municipalidad. Una vecina cuenta que los
  fans **saquearon las computadoras de las cabinas** y las llevaron «al Arenales, a su torneo». Pista `cura-16`.
- **Subnivel 2 — «Arenitas»:** el **CC Arenales** por dentro (galerías angostas de vitrinas, el local de torneos) y, al salir, el
  **Parque Castilla** con su laguna. El campeón del torneo (el jefe) se queda la máquina. Al vencerlo: la torre gamer y la pista
  `cura-17` («la máquina va al Morro: allá los de bata te esperan»). Se abre **Chorrillos**.
- Nada de marcas ni personajes de anime reales: figuras genéricas (robots, monstruitos, chicas de pelo de colores). Ningún local real
  se dibuja con su nombre: los nombres reales solo salen como **dato** de un sobreviviente.

## 2. Arquitectura (igual que Pueblo Libre)
- **Dos páginas:** `lince.html` (sub 1) y `arenales.html` (sub 2), con `window.ACH_LN_SUB = 1 | 2` antes de `js/lince/nivel.js`.
  `sh build-lince.sh` → `dist/lince.html`, `dist/arenales.html`.
- Scripts: la lista de `pueblolibre.html` cambiando `js/pueblolibre/*` por `js/lince/*`; se quedan `js/jesusmaria/arte-ciudad.js`
  (casas, postes, bancas), `js/engine/tirables.js`, `js/pueblolibre/perros.js` (los perros compañeros siguen viajando).
- `ACH.ln` = el mismo objeto que `ACH.jm` / `ACH.pl`. Ids de nivel `lince` y `arenales`; banderas `lince.*`, `arenales.*`;
  clave de cine `achorado.cine.<id>.v1`.

| Archivo nuevo | Qué hace |
|---|---|
| `js/lince/nivel.js` | `ACH.nivel`, `ACH.ln`, título/intro, hora (sub 1 mañana; sub 2 tarde → noche de neón), objetivo, viaje, debug |
| `js/lince/mundo.js` | Los dos mapas, lugares, puntos de control, arenas, **interiores** (mercado, CC Arenales por pisos) con `ACH.puertas` |
| `js/lince/arte.js` | Borde de la Vía Expresa y la estación, mercado, Jr. Risso, CC Risso, Municipalidad y plaza, edificios de la Av. Arequipa |
| `js/lince/arte-arenales.js` | Galerías del CC Arenales (vitrinas, pósters, neón, máquinas de arcade, sillas gamer, escenario de torneo), Parque Castilla |
| `js/lince/zombis.js` | Zombies nuevos (§4) |
| `js/lince/vecinos.js` | Sobrevivientes, datos, tiendas y comidas (§5) |
| `js/lince/jefe.js` | Los dos jefes (un motor, dos fichas, como `pueblolibre/jefe.js`) |
| `js/lince/arcade.js` | **Máquinas de arcade** y **la torre gamer que se carga** (§6) |

**Ediciones fuera de la carpeta:**
- `js/engine/viaje.js`: `PAGES`/`NAMES` (`lince`, `arenales`); respaldo de `visitDistrict`: `viaexpresa` abre `lince` (ya no `chorrillos`),
  `arenales` abre `chorrillos`.
- `js/cine/cima.js`: `NIVELES.lince = ['lince', 'arenales']`, `ULTIMO.lince = 'arenales'`, `TRAS.viaexpresa = ['lince']`,
  `TRAS.arenales = ['chorrillos']`, `LVLABEL`, `DESC.lince`, `derive()` (Lince visitado).
- `js/engine/partida.js` (`NAMES`, `PAGEOF`, punto de control), `js/engine/saltos.js` (PROBAR NIVEL).
- `js/viaexpresa/textos.js` (`fin` + la radio) y `persecucion.js` (`win`/`toMap`: «ENTER — A LINCE», viaja a `lince.html`).
- `js/engine/perfil.js` (`NIVELES` y `MAX.niveles`) y **`supabase/ranking.sql`** (tope de 10 niveles → 14, con los 4 de Lince y
  Chorrillos): **hay que correr la migración en Supabase** (lo hace la dueña; RANKING.md).
- Vistas: `iso3d.js` (calles de Lince), primera persona y cuerpos 3D cubren «todo nivel de calle» (CLAUDE.md): se registran.
- `js/audio/musica.js` (`setLevel('lince' | 'arenales')`, §9), `cine/despedida.js` (fichas `caserita`, `invicto`), `js/idiomas/` (en/ja),
  `tools/smoke-test.js`, `tools/i18n-check.js`, `.github/workflows/pages.yml`, `CLAUDE.md`.

## 3. Los mapas (orden real compactado, de este a oeste)
⚠ Las distancias no se midieron (no se pudo abrir un mapa); el orden de las avenidas sí: Paseo de la República → Petit Thouars →
Arequipa → Arenales. Confirmar en un mapa antes de P2.

### Subnivel 1 — «Sabor de Lince» · ~160 × 64 tiles · mañana
1. **Inicio: el borde de la Vía Expresa.** Baranda sobre el Zanjón (abajo pasan buses; la combi de Don Lucho se va), la **estación
   Canadá** del Metropolitano a un lado. Calles de casas de 2–3 pisos con rejas, edificios de departamentos.
2. **El mercado** (Av. Petit Thouars; ⚠ el Mercado Lobatón: una sola fuente para la dirección → en el juego «el mercado del barrio»,
   sin nombre en el letrero hasta confirmar): puestos de frutas, verduras, **choclo**, maracuyá; un puesto de comida al fondo. Interior
   con `ACH.puertas`. Más chico que el de la Calle Loreto: aquí lo nuevo son los **carritos de mercado** que se empujan (§6).
3. **El Jr. Risso, calle de huariques:** puestos sin letrero, **conchas negras**, cebiche, sanguchería; mesitas en la vereda.
   El mercadito (Jr. Julio C. Tello ⚠) con su juguería.
4. **Av. Arequipa:** avenida ancha con edificios altos, paraderos del Corredor Azul (buses genéricos azules abandonados), el **CC
   Risso** (fachada de centro comercial de 1968: «CENTRO COMERCIAL», sin marcas de las tiendas reales).
5. **Municipalidad de Lince** (Av. Juan Pardo de Zela: edificio de **cinco pisos**) y la **Plaza Pedro Ruiz Gallo** al lado:
   punto de control y la **arena del jefe** (la plaza con barricadas de puestos volcados).
   Puntos de control: inicio · mercado · Risso · Arequipa · jefe.

### Subnivel 2 — «Arenitas» · ~150 × 70 tiles · tarde → noche (neón)
1. **Av. Arenales:** llegada por la avenida; la fachada del **CC Arenales** (abierto en **1979**) con un letrero genérico
   «CENTRO COMERCIAL ARENALES» ⚠ confirmar si se puede usar el nombre en el letrero (es un dato real, no una marca de producto).
2. **Por dentro, por pisos** (`ACH.puertas` entre pisos por las escaleras): **pasillos angostos** de 1–2 tiles entre **vitrinas de
   vidrio** con figuras, peluches, pósters y mangas genéricos; neón, pantallas; un patio de comidas (ramen y kimbap **genéricos**,
   ⚠ no documentado qué hay de verdad); las **máquinas de arcade** (§6); el **local de torneos** con sillas gamer y pantallas grandes
   = **arena del jefe**.
3. **Salida al Parque Castilla** (Av. César Vallejo, la avenida lo cruza; ⚠ su posición exacta respecto de Arenales sin confirmar):
   la **laguna artificial**, el **vivero**, caminos, juegos y el **anfiteatro** nuevo. Persecución final con la torre gamer a cuestas
   hasta la combi de Don Lucho (§6.2). Cierra el nivel.
   Puntos de control: Arenales · galería (1.er piso) · torneo · parque · fin.

## 4. Zombies nuevos
| Tipo | Dónde | Comportamiento |
|---|---|---|
| `ln_casera` | mercado | **tira choclos** en abanico de 3 (aviso 0,45 s); se queda tras su puesto |
| `ln_carretillero` | mercado, Risso | empuja un **carrito de mercado** en línea recta (aviso en el piso), como el bodeguero con las barricas |
| `ln_comensal` | Jr. Risso | sentado en la mesita: se levanta **de golpe** cuando pasas al lado |
| `ln_oficinista` | Av. Arequipa, Municipalidad | con terno y maletín; **sello de goma** (golpe que aturde 0,4 s) |
| `ln_cosplayer` | CC Arenales | con espada de cartón: **embestida** en línea con estela de colores (aviso), poca vida |
| `ln_gamer` | CC Arenales, torneo | con audífonos: **no te oye** (ignora la guitarra-ruido) pero **te ve** con la luz de la pantalla; tira mandos |
| `ln_coleccionista` | galerías | se esconde tras las vitrinas y **sale de sorpresa** (como el cachinero) |
| `ln_corredor` | Parque Castilla | jogger zombie: rápido en los caminos, se cansa |

## 5. Sobrevivientes y datos (solo de la investigación)
| Subnivel | Quién (ficción) | Dónde | Datos (de `investigacion-lince.md`) | Tienda |
|---|---|---|---|---|
| 1 | **Don Fermín**, jubilado del barrio | inicio | ~4: el distrito más chico de Lima (3,03 km²), Resolución Legislativa 8281 de 1936 (⚠ 18 o 29 de mayo), salió de Miraflores y San Isidro, el Paseo de la República como borde | periódico, agua |
| 1 | **La casera Nelly** | mercado | ~3: el Fundo Lince y Fernando de Lince, los hermanos Risso, el mercado del barrio | frutas, choclo con queso |
| 1 | **Don Chalo**, huariquero | Jr. Risso | ~4: el Jr. Risso como zona huariquera, las conchas negras, **Teresa Izquierdo** nació en Lince y su restaurante (frejol con seco) | la carta (§5.1) |
| 1 | **La señorita Pamela**, de la municipalidad | plaza | ~3: la Municipalidad (5 pisos), la Plaza Pedro Ruiz Gallo, los 8 parques con nombres de personajes, el CC Risso (1968) | botiquín, pilas |
| 2 | **Kenji**, vendedor de figuras | galería | ~4: el CC Arenales (Av. Arenales, 1979), «Arenitas», punto de encuentro de anime, manga, K-pop y videojuegos, torneos | cartas raras (habilidad), pilas, linterna |
| 2 | **Doña Maruja**, del parque | Parque Castilla | ~3: la laguna, el vivero, la protección ambiental del parque (2016), la remodelación (biblioteca, anfiteatro) | emoliente, quinua |

Menú **CUÉNTAME DE LINCE / COMPRAR / CHAU**; +5 XP por dato; diario `ln-dato-<id>-<n>`; regalito al oír todos.

### 5.1 Comidas nuevas
| Id | Plato | Efecto (propuesta; balancear) |
|---|---|---|
| `conchasNegras` | Conchas negras | +30 vida y **aliento lleno** |
| `frejolSeco` | Frejol con seco | +45 vida (lento de comer: 1,2 s) |
| `choclo` | Choclo con queso | +25 vida |
| `jugoMaracuya` | Jugo de maracuyá | +20 y aliento |
| `ramen` / `kimbap` | Del patio de comidas (genéricos) | +30 vida / +25 y aliento |

## 6. Cosas nuevas
### 6.1 Carritos de mercado (`js/lince/arcade.js`, reusa `js/engine/rodables.js`)
Se patean como las barricas: ruedan en línea recta y tumban zombies («¡CHUZA!» con 3); no se rompen, rebotan una vez.
Los usa el `ln_carretillero` y la Caserita Mayor (§7).

### 6.2 La torre gamer (se carga)
Al vencer al Invicto, Alexander **carga la torre** (como la tele del Cerro): va más lento, no usa la guitarra, sí la patada y el quite.
**F la deja en el piso** para pelear y E la levanta otra vez. Si un zombie la golpea, «¡CUIDADO CON LA MÁQUINA!» (le baja una barra;
en 0 se rehace desde el último punto de control). Tramo final: del CC Arenales al Parque Castilla hasta la combi, con fans persiguiendo.

### 6.3 Máquinas de arcade (CC Arenales)
3–4 máquinas con monedas (`sencillo`): un **minijuego de 20 s** dibujado en la pantalla de la máquina (original: esquivar y
tumbar marcianitos con la guitarra). Premio según el puntaje: monedas, XP o una **ficha de poder** (un golpe cargado gratis).
Mientras juegas, los zombies te pueden agarrar: la máquina se juega «de espaldas al pasillo».

### 6.4 Receta nueva (mesa de trabajo)
| Objeto | Receta | Qué hace |
|---|---|---|
| **Granada de choclo** | 3 choclos, 1 jebe | se tira: revienta en granos que **hacen resbalar** a los zombies 3 s |

## 7. Jefes (`jefe.js`)
- **La Caserita Mayor** (subnivel 1, Plaza Pedro Ruiz Gallo; vida ~40): vendedora gigante con mandil, balanza de fierro y canasta.
  - **¡Casero, casero!:** lluvia de choclos en tres abanicos (aviso en el piso).
  - **Carretillazo:** lanza 3 carritos de mercado en paralelo; hay que meterse entre ellos.
  - **La yapa:** al 66 % y 33 % llama caseras y carretilleros.
  - **Balanzazo:** golpe en arco con la balanza; al fallar queda **atascada** 1,5 s (daño ×1,5).
  - Al vencerlo: se sienta en su banquito y te regala una bolsa de fruta · pista `cura-16`.
- **El Invicto** (subnivel 2, local de torneos; vida ~48): campeón de videojuegos zombie, audífonos gigantes, polera de equipo
  (genérica), mando en cada mano. Pelea con cartel de **«ROUND 1 / ROUND 2»** y barra de vida estilo juego de peleas (original).
  - **Combo:** 3 golpes seguidos con la cadena de aviso en el piso; si los esquivas todos, queda **«LAG»** 2 s (daño ×2).
  - **Especial:** onda horizontal de pantalla a pantalla (salta o agáchate).
  - **Hinchada:** al cambiar de round, llama gamers y cosplayers; mientras haya hinchada, se cura de a poquito.
  - **Rage quit:** al 15 %, voltea la mesa y tira sillas gamer rodando.
  - Al vencerlo: «GG», te da la torre gamer · pista `cura-17` · se abre **Chorrillos**.
- Como siempre: todo ataque se avisa en el piso; la arena se cierra al entrar y se abre si Alexander muere.

## 8. Cinemáticas — `js/cine/despedida.js`, fichas nuevas
- **`caserita` · «LINCE, AL MEDIODÍA — La plaza de la Municipalidad».** «Cuarenta años vendiendo en este barrio, hijito… y hoy le tiré
  choclos a un cliente.» · «Los muchachos se llevaron las computadoras de las cabinas. Al Arenales, a su campeonato.» · Vista: la Av.
  Arequipa con sus edificios. Música: vals lento.
- **`invicto` · «CC ARENALES, DE NOCHE — El local de torneos».** «Nunca nadie me había ganado… GG, causa.» · «Llévate la máquina. Tus
  doctores la necesitan más que yo.» · Vista: el Morro Solar desde lejos, la cruz prendida. Salida: Alexander carga la torre (§6.2).
- **Llegada** (subnivel 1): la combi de Don Lucho sube del Zanjón por la estación Canadá; Don Lucho se despide («Te espero en el parque»).

## 9. Música
`setLevel('lince' | 'arenales')`: **cumbia con sintetizador de 8 bits** (chiptune + güiro y bajo de cumbia, original), más brillante en
el CC Arenales; la persecución con la torre, salsa brava como siempre. Lo compone el compositor (`musica.js`).

## 10. Preguntas para la dueña (P0) — contestadas el 2026-12-05: 1 sí · 2 uno · 3 esos · 4 lo de siempre · 5 la migración la corre la dueña (tope 14)
1. **¿Te gusta la historia de la computadora quemada** para justificar Lince entre la Vía Expresa (que termina en Barranco) y Chorrillos?
   Otra opción: acortar la persecución para que salga por Javier Prado (más trabajo en la Vía Expresa).
2. **¿Dos subniveles o uno?** Lince es el distrito más chico de Lima: se puede hacer en uno solo (mercado → Arenales → parque).
3. **Lugares:** ¿el CC Arenales (con su nombre en el letrero), el mercado del barrio, el Jr. Risso, la Municipalidad y el Parque Castilla?
   ¿Falta alguno que quieras?
4. **Fotos:** del interior del CC Arenales y del Parque Castilla (la laguna), si tienes.
5. **Ranking:** subir el tope de niveles en Supabase (migración de `ranking.sql`). ¿La corres tú cuando esté listo?

## 11. Orden de trabajo (pasadas)
| Pasada | Qué | Listo cuando |
|---|---|---|
| **P0** | Este plan + investigación; respuestas de §10 | respuestas |
| **P1** | Esqueleto: 2 páginas, build, viaje Vía Expresa → Lince → Arenales → mapa (Chorrillos abierto), PROBAR NIVEL, humo, perfil | se cruza todo con `skip` |
| **P2** | Mapa del subnivel 1 + interior del mercado + arte (Vía Expresa, mercado, Risso, Arequipa, Municipalidad) | `routeCheck` limpio |
| **P3** | Mapa del subnivel 2 + pisos del CC Arenales + Parque Castilla | `routeCheck` y `spawnCheck` limpios |
| **P4** | Zombies, sobrevivientes con datos, tiendas y comidas | humo sin errores |
| **P5** | Carritos, la torre gamer, arcades, receta | — |
| **P6** | Los dos jefes + bot de balance | bot gana en 2–4 min |
| **P7** | Cinemáticas `caserita`, `invicto`, llegada; radio del final de la Vía Expresa | capturas `?t=&freeze=1` |
| **P8** | Música, vistas 3D/1P, traducciones en/ja, prueba táctil, QA | `smoke-test`, `i18n-check`, `motion-lab` |

## 12. Hecho (2026-12-05)
- **Una página:** `lince.html` (id `lince`), motor de calle (`ACH.ln = ACH.gn = ACH.pl = ACH.jm`), código en `js/lince/`
  (`nivel`, `mundo`, `arte`, `arte-arenales`, `zombis`, `vecinos`, `arcade`, `jefe`, `despedida`); traducciones en `js/idiomas/lince.js`.
  Build: `build-lince.sh` (también en `.github/workflows/pages.yml`).
- **Viaje:** ganar la Vía Expresa → radio de la Dra. Quispe → `lince.html` (con la vida y los fans de la Vía Expresa) → ENTER en la ficha
  final («¡AL MORRO, CAUSA!») → `galeon.html`. En el mapa, la Vía Expresa abre Lince y Lince abre Chorrillos (`TRAS` en `js/cine/cima.js`).
  El interruptor es la entrada `lince` de `PAGES` en `js/engine/viaje.js`: sin ella todo vuelve a «Vía Expresa → Chorrillos».
- **Jefes:** `caseritamayor` (plaza de la Municipalidad, pista `cura-15b`) y `invicto` (sala de torneos del CC Arenales, pista `cura-15c`).
  Fichas de despedida registradas en `js/lince/despedida.js` (no en `js/cine/despedida.js`). Sobreviviente nuevo: `donchalo`.
- **Balance (bot, personaje nivel 1 sin comida, los dos jefes juntos):** Papaya 56–91 s · Tranqui 131–143 s · Achorado ~3 min (máx. 1 muerte)
  · Bravazo 5–10 min. Refuerzos por invocación 2/2/3/4 según dificultad, con 0,7× de vida.
- **Cambios frente al plan:** un solo subnivel (no hay `arenales.html`); los carritos del mercado usan los objetos pateables de `armas.js`
  (no `rodables.js`); la torre gamer es su propio sistema de carga (`arcade.js`, F la suelta, E la recoge). La máquina de arcade se juega
  pero no da ficha de poder; la receta de la granada de choclo **queda pendiente**.
- **Música:** `setLevel('lince')` = «Cumbia de 8 bits» (`musica.js` v0.20, sección 12).
- **Pruebas:** recorrido completo con entrada real en es/en/ja, y con `?iso=1` y `?vista=1p`; `smoke-test` (lince normal, en, ja, iso, 1p)
  e `i18n-check` (0 sin traducir). Depuración: `?ln=<etapa|lugar>`, `ACH.debug.ln` (`tp`, `skip`, `god`, `finish`, `jefe.*`, `torre`, …).
- **Pendiente conocido:** en `?vista=1p`, dentro del mercado, la pared del fondo puede mostrar la fachada de la estación Canadá (cosmético;
  se arregla en `primera.js`). La dueña corre la migración de `supabase/ranking.sql` (tope 14 niveles).
