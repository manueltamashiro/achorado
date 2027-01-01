# TERROR.md — el miedo (`js/engine/terror.js` → `ACH.terror`)

Los sistemas de survival horror que faltaban al comparar con RE2/RE4, The Last of Us, Dead Space, Alien: Isolation, Silent Hill y Outlast.
Todo es sintetizado y dibujado aquí: sin archivos de audio ni de imagen. Funciona en primera persona y en la 3D isométrica, en celular y con control.

| Sistema | Qué pasa | Dónde se ajusta |
|---|---|---|
| **Agarre** | Algunas mordidas se vuelven forcejeo: el zombie te sujeta, su cara llena la vista. E (machacar, o mantener) para zafarte (las E que sobran se ignoran 0,7 s: antes, junto a una puerta, te metían a la tienda); si no, 3,4 s de mordidas | `P.grab` |
| **Los que vuelven** | Hay cuerpos tendidos que no están muertos, y muertos que crujen y se paran una vez. Un golpe en el piso los remata | `P.rise` |
| **Los que se arrastran** | 4 de cada 10 que vuelven ya no tienen piernas: bajan al suelo, con la misma ropa, y te buscan los tobillos. Lentos, bajos y fáciles de perder en la oscuridad | `P.rise.crawl`, `crawl()` |
| **La Tapada** | De noche (o en la Negrura) te sigue una limeña de saya y manto. Solo avanza cuando NO la miras. La linterna sostenida o un golpe la deshacen; si te alcanza, abre el manto | `P.tap` |
| **La Negrura** | En los distritos donde es de día: suena la sirena, el cielo se apaga 38 s, caen los postes, sale la Tapada. Aguantarla da 40 XP | `P.neg` |
| **Esconderse** | E junto a un carro: te metes debajo y ves pasar los pies. Si uno que te persigue te vio entrar, te saca | `P.hide` |
| **El director** | Mide la tensión (0–1): corazón, respiración, zumbido, viñeta, color. En la calma suelta un susto distinto cada vez: pasos, susurro, apagón, silueta, portazo, grito, aves, linterna que falla | `P.dir`, `SCARES` |
| **El silencio** | La música se aleja (hasta −20 dB) en la Negrura, con la Tapada cerca, en el agarre, escondido y justo antes de los sustos; de noche, sin nadie encima, baja un poco. Con jefe suena entera | `hush`, `ACH.audio.fearMusic(k)` en `motor.js` |
| **Los cuerpos quedan** | Los 6 muertos más cercanos ya no se esfuman a los 10 s: siguen en el piso hasta 75 s más | `P.cuerpos` |
| **La que pasa** | Escondido bajo un carro, a veces unos tacones cruzan despacio por delante, se detienen y siguen. Si sales antes de que se vaya, ya te vio | `P.pasa` |
| **Heridas** | Cada golpe abre carne en el infectado: a menos vida, más sangre y chorreo (`u_wnd` en `agreste.js`) | `wndOf` en `iso3d.js` |
| **Papeles** | 24 notas (2 por distrito, `terror-notas.js`) que van contando la misma historia; quedan en el diario | `NOTAS` |
| **Muerte** | En primera persona, 1,3 s en el piso viendo quién te come, a la luz del encendedor caído, antes del cartel | `game.js`, `terror.css` |

## Reglas
- **Justo:** solo agarran los que muerden normal (`walker`: los de cualquier distrito, no jefes, macizos ni vecinos). La guardia, el quite y el aire lo evitan. Mientras te sujeta uno, los demás esperan.
- **Nada de sustos encima de otra cosa:** no salen en diálogos, arenas de jefe ni en LA TOCADA. El reloj del director solo corre en la calma.
- **La Negrura no apura a los zombies:** `noche.js` pinta con el mayor entre su hora y `ACH.terror.negra()`; la velocidad sigue a la hora real. Se corta si llega la noche o empieza un jefe.
- **La vista mira la cara:** `modelos3d.js` publica la cabeza real (`z.cara`); `agreste.js` la encuadra (agarre, susto, muerte). En primera persona el que muerde se dibuja a un brazo: antes solo se veía su pecho.
- **Ojos que brillan:** el fondo del ojo de los infectados devuelve la luz de la mano (`eyeS` en el sombreador de `agreste.js`).

## Opción SUSTOS (Pausa ▸ OPCIONES)
`NORMAL` · `CRUDO` (igual que NORMAL, más los cortes) · `SUAVE` (menos seguido, sin golpes de volumen, forcejeo más fácil) · `SIN SUSTOS` (sin apariciones, sobresaltos ni Negrura; el agarre queda). MOVIMIENTO CALMO también suaviza la cámara. `?terror=0` apaga todo.

## API
`pre`, `update`, `playerStep`, `tryGrab`, `startGrab`, `zUpdate`, `deadStep`, `onKill`, `onSwing`, `hidden()`, `lampMul(l)`, `flMul()`, `env()`, `cam(G, t)`, `negra()`, `negStart(G)`, `scare(G, id)`, `S`, `P`. Un nivel puede poner `ACH.nivel.sinNegrura = true`. Estado: `ACH.debug.terror()`.

## Prueba
    node juego/tools/terror-check.js [1/3] [--src] [--only=logic,lince]

Revisa las reglas de cada sistema y, en los 12 distritos, cada tipo de zombie (agarra, se zafa, muere, se para), las notas y la Negrura.

## Las animitas (`js/engine/animitas.js`, `ACH.animitas`)
El «cuarto seguro» del género, a la limeña: una casita con cruz, retrato, flores y velas al borde de la pista. Dos o tres por distrito, repartidas a lo
largo del camino, siempre en el mismo sitio, lejos de los papeles y del jefe.
- **E prende la vela** (45 s). Mientras arda, dentro de su luz (58 px): los muertos no cruzan —se quedan en el borde, meciéndose, mirándote—, la Tapada se
  deshace, el director no suelta sustos, el pulso baja, sanas 2,4/s hasta el 60 % y la partida queda guardada. Suena su **cajita de música** y la del barrio se aleja.
- **La regla**: si golpeas a alguien (o le tiras una piedra) desde adentro, la vela se apaga y tarda más en volver. No es una torre: es un respiro.
- Al consumirse descansa 110 s (154 s si se apagó por pelear). En los distritos sin puntos de descanso, si mueres despiertas junto a la última que prendiste.
- Alumbra de verdad en la vista realista (`lamps()` → `lampsIn` de agreste.js); en la 3D clásica es un círculo de luz cálida. Los jefes no la respetan.

## Los cortes (`onHit` en terror.js, `cut` en modelos3d.js)
**De fábrica nadie pierde un brazo**: la gente está despierta, no muerta (`HISTORIA.md`). El golpe pesado le **duerme** el brazo («¡BRAZO DORMIDO!»): cuelga, ya no
agarra y muerde 30 % menos. Lo que sigue es solo con SUSTOS en **CRUDO**.

Un golpe pesado (machete, comba, fierro, katana, golpes cargados) a veces **arranca un antebrazo**: el manco ya no agarra y muerde 30 % menos. Si el golpe lo
mata puede **volarle la cabeza**: ese no vuelve a pararse. La pieza suelta es la misma malla con los demás huesos encogidos en la articulación: vuela, rebota y
queda en el piso; en el cuerpo queda el muñón. Botella, piedra o puño no cortan. `P.cut` = multiplicador (0 lo apaga).

## Sustos nuevos del director
- **La quietud**: tres o más muertos a la vista se detienen a la vez y voltean a mirarte, sin música, 3–4 s. De noche, la mitad de las veces, después corren todos.
  Pegarle a uno la rompe.
- **El celular**: suena en el bolsillo de un muerto cercano. Deja de sonar cuando te acercas; un segundo después, alguien te habla al oído por el otro lado.
- **El que cruza**: una silueta corre delante de ti, de un lado al otro, con sus pasos, y ya no está.
- **El tarareo**: una canción de cuna detrás, cada vez más cerca. Se calla si volteas. La Tapada también tararea cuando no la miras: se la ubica de oído.

- **miran** (primera persona): los muertos que dejaste atrás giran la cara hacia ti mientras no los ves. Cuando volteas, un cuello que cruje (`z.gira`; la pose, en `modelos3d.js`).

## La partitura (`js/audio/partitura.js`, `ACH.audio.partitura`)
Un vals criollo propio que entra solo cuando la música del barrio se retira (`hush` en terror.js); con jefe, o si todo está bien, no suena.

| Modo | Cuándo | Qué suena |
|---|---|---|
| `calma` | en la animita prendida | el vals entero en mayor, con bordón y chasquido: el tema del lugar seguro |
| `caja` | algo te ronda, la Negrura, escondido, noche tensa | el mismo vals en menor, en una caja de música gastada: con más miedo va más lenta, desafina y se come notas |
| `caza` | te agarran, la Tapada a menos de 95 px, persecución en la Negrura | contrabajos en 3+3+2 y cuerdas altas que se cierran |

En el susto «Quietos» no suena nada a propósito. SUAVE la baja a 60 %, SIN SUSTOS la quita, y sigue el volumen de música. Si nadie la refresca (pausa, película), se apaga sola en ~2 s.
Prueba: `terror-check.js` revisa el modo de cada situación, y que cada tema se oiga, no sature y termine.

## El respiro (`respiro`, `calma`, `calmaStep` en entities.js)
Al empezar un nivel, al continuar (9 s) y al revivir (6 s), los zombies deambulan sin notarte y los que están cerca se apartan: da tiempo a leer el objetivo.
- Se acaba antes si pegas, tiras algo o te alejas 130 px. Los jefes y la TOCADA no lo respetan. Tampoco pican los gallinazos ni los loros del galeón.
- Antes, quieto, te pegaban al segundo 1–2 y morías al 9–13 en cinco distritos.
- Los zombies de la historia (`z.lucho`, `z.gbMancha`) nunca se hacen los muertos ni se levantan (`walker`): Don Lucho «moría» solo al empezar y soltaba las llaves.

## Los tableros (`js/engine/tableros.js`, `ACH.tableros`)
El segundo acertijo, y este no espera. Cada distrito tiene de 5 a 14 cajas de luz pegadas a una pared, siempre en el mismo sitio (se riega el mapa caminable desde la partida; nunca junto a un jefe, un papel o un vecino).
- Solo sirven en la **Negrura**: la más cercana chisporrotea y se oye de lejos. Al llegar, E (en el celular, ARREGLAR LA LUZ).
- Cuatro cuchillas que deben quedar **arriba**; cada una mueve también a sus vecinas. Siempre tiene salida, en 2 o 3 jugadas. Teclas 1 a 4, flechas y E, el control o el dedo.
- El mundo **sigue**: un golpe o un agarre te saca del tablero. El panel va abajo y deja ver alrededor.
- Al resolverlo vuelve la luz al toque (+25 XP, además de los 40 de la Negrura).

## La vista desde el escondite
En primera persona, el carro que te tapa no se dibuja entero (su carrocería, vista por dentro, cubría casi toda la pantalla): se ven sus bajos, las cuatro llantas y la sombra (`bajos` en `mobiliario3d.js`, `bajo` en `iso3d.js`).

## Los baúles (`js/engine/baules.js`, `ACH.baules`)
Un baúl con candado de tres ruedas por distrito. La combinación está a lápiz **al dorso de los dos papeles** del distrito: uno dice los dos primeros números, el otro el último.
- Cambia en cada partida nueva y queda en el DIARIO; el candado recuerda lo que ya leíste (`3 · 5 · ?`).
- Mientras giras las ruedas el juego espera. Flechas o WASD, números, E para abrir, ESC para dejarlo; en el celular se toca.
- Adentro: 2 curitas, 2 pilas, 12 piedras, 15 sencillos, 1 uhu y algo del distrito (`EXTRA`). Lo que no entra en la mochila cae al piso. Se abre una vez por partida.
- El sitio lo busca solo (`place`): junto a una pared, se puede llegar, y la E no es de un carro ni de un vendedor.
- Guarda en `achorado.baules`: semilla, lo leído y lo abierto.

Ni papeles, ni velas, ni baúles van donde pararse dispara una escena (`ACH.terrorNotas.jefeCerca`: la puerta de la jefa, el chifa del chef, el ascensor de la Torre Lucro).
Pegado a un baúl, la E es del baúl, aunque haya al lado un gato o algo que se agarra.
