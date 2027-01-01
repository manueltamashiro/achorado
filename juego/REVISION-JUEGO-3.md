# ACHORADO — Tercera revisión: contra los AAA de survival horror (2026-12-31)

La meta pedida era ~9,5 en juego, gráficos y miedo. **No se llegó**: abajo está hasta dónde y por qué.

## Cómo leer los puntajes
- 10 = lo que hacen hoy RE2/RE4, The Last of Us, Dead Space o Alien: Isolation. Es otra escala que la de `REVISION-JUEGO-2.md` (8,6), que medía el juego contra sí mismo.
- Los pone Claude, que también hizo los cambios. **Ninguna persona lo jugó** para esta revisión.
- La columna «al empezar» se puso **después** de hacer los cambios, mirando la versión anterior: no se anotó al empezar.
- Todo se vio sin tarjeta de video (SwiftShader, pocos cuadros por segundo): la imagen es fiel; la fluidez real en 3D no se midió.

## Puntajes

| Criterio | Al empezar | Vuelta 1 | Vuelta 2 | Vuelta 3 | Vuelta 4 | Vuelta 5 | Qué lo frena |
|---|---|---|---|---|---|---|---|
| Juego (control, pelea, reglas, errores) | 8,3 | 8,8 ⚠ | 8,9 | 9,0 ⚠ | 9,1 | **9,1** | falta que lo jueguen personas: dificultad y ritmo del miedo están puestos a ojo |
| Disfrute y experiencia | 8,3 | 8,8 | 8,8 | 9,0 | 9,1 | **9,2** | el humor y el miedo a veces se pisan; dos tipos de acertijo, el género suele traer más |
| Escenario y luz (3D realista) | 7,6 | 7,8 | 8,1 | 8,4 | 8,4 | **8,8** | las fachadas siguen siendo el dibujo llevado a la pared; texturas de fórmula, no fotografiadas |
| Personajes (3D realista) | 6,5 | 7,2 | 7,7 | 8,3 | 8,6 | **8,6** | la cara ya se mueve entera (boca, párpados, ojos, cejas), pero la piel y el pelo siguen siendo de fórmula; sin captura de movimiento |
| Miedo | 4,5 | 8,3 | 8,5 | 8,7 | 8,9 | **9,0** | sin voces actuadas; la partitura nueva se midió pero nadie la escuchó; los sustos se aprenden |

⚠ **El 8,8 de la vuelta 1 estaba inflado**: el galeón no se podía terminar y no me di cuenta, porque probé a sus jefes empezando la pelea directamente.

⚠ **El 9,0 de la vuelta 3 también**: en primera persona, escondido bajo un carro casi no se veía nada (la carrocería por dentro tapaba la pantalla) y las pruebas no lo notaban, porque miden reglas y no imágenes. Salió al fotografiar el escondite en la vuelta 4.

**Vuelta 5 (escenario):** los lugares cerrados tienen paredes altas, techo y focos que fallan (`INTERIORES.md`); cerros con quebradas, césped y
maleza rehechos; ~40 muebles que eran un dibujo inflado ahora están modelados (`MOBILIARIO.md`, «Los enseres»). El miedo sube poco a propósito:
la oscuridad de adentro se ve, pero nadie ha probado cuánto asusta.

## Qué tenían ellos y no este juego → qué se hizo
| Referencia | Función | Ahora |
|---|---|---|
| RE2/RE4 | te agarran y forcejeas | agarre con la cara encima |
| RE2 | los muertos vuelven; heridas y lisiados | tendidos, remate en el piso, los que se arrastran, heridas que se acumulan |
| RE2 (Mr. X), Alien: Isolation | alguien que te persigue | La Tapada: solo avanza si no la miras |
| Silent Hill | la sirena y la oscuridad | La Negrura, en los 8 distritos donde nunca anochecía |
| Alien, Outlast | esconderse | bajo los carros; a veces alguien pasa y se detiene |
| Alan Wake 2, Silent Hill 2 | arreglar la luz con el peligro encima | los tableros de la Negrura |
| TLOU, RE | notas que cuentan qué pasó | 24 papeles, 2 por distrito |
| Dead Space, Left 4 Dead | director de tensión, silencio antes del susto | director, corazón y respiración, la música que se aleja |
| Dead Space | muerte que se ve | en primera persona, 1,3 s viendo quién te come |

| RE (cuartos seguros) | un lugar y una melodía de calma | las animitas, con su vals |
| Dead Space | desmembramiento | golpes fuertes que arrancan brazos y cabezas |
| Silent Hill, Alien | música que dice cuánto peligro hay | la partitura del miedo |
| RE, Silent Hill | cerraduras con la clave escrita en los papeles | un baúl con candado por distrito (vuelta 3) |
| RE2, TLOU | caras que muerden, hablan y pestañean | quijada con hueso propio; párpados en los vivos (vuelta 3) |
| RE2 | un comienzo tranquilo para ubicarse | 9 s de respiro al empezar, 6 al revivir (vuelta 3) |

Todavía faltan: munición realmente escasa, más tipos de acertijo, voces actuadas.

## Errores encontrados y corregidos
- **Jesús María, Pueblo Libre, San Isidro:** el portón del jefe podía cerrarse encima de Alexander.
- **Gambetta:** el letrero del paradero se leía al revés por detrás.
- **Miraflores:** no tenía dónde poner los papeles nuevos.
- **Primera persona, todos:** el que mordía quedaba tan pegado que solo se veía su pecho; los que te comen daban la espalda.
- **Celular:** la barra de forcejeo quedaba bajo los botones y sobre el medidor del COMPÁS; el papel decía «E».
- **2D:** la Tapada no se distinguía en la oscuridad.
- **Galeón, no se podía terminar (vuelta 2):** había una segunda reja del alcázar, invisible y siempre cerrada: la llave abría una y la otra seguía ahí. Cada reinicio agregaba otra.
- **Galeón, la E no soltaba la cuerda ni disparaba los cañones (vuelta 2):** el código de los vendedores borraba una marca, el galeón se envolvía dos veces y la copia de adentro se comía la tecla. Solo servía ESPACIO.
- **Cinco distritos, el comienzo te mataba (vuelta 3):** quieto, te pegaban al segundo 1–2 y morías al 9–13 en Lince, Barranco, galeón, San Felipe y Costa Verde. Ahora hay un respiro.
- **Gambetta, Don Lucho «moría» solo (vuelta 3):** en más o menos 1 de cada 10 partidas nuevas el sistema de muertos tendidos lo elegía a él, y soltaba las llaves al empezar. Lo causé yo con ese sistema.
- **Pista de cómo moverse (vuelta 3):** se gastaba detrás del diálogo inicial. Ahora espera a que se cierre.
- **Papeles y velas que disparaban escenas (vuelta 3):** una animita de Miraflores despertaba a la jefa, un papel de la Costa Verde al chef, y uno de San Isidro estaba en la puerta del ascensor. Ya no se ponen ahí (`jefeCerca`), y `terror-check.js` lo vigila en los 12 distritos.
- **El de la carretilla, invencible si te tocaba (vuelta 3):** la carretilla tapa de frente, y pegado a ti no hay cómo rodearla. Ahora a menos de 9 px no tapa.
- **San Isidro, Jesús María y Pueblo Libre, error al ganar (vuelta 3):** si el golpe final era un tiro devuelto, el jefe vaciaba la lista de tiros mientras se recorría.
- **Resto (Cerro, Costa Verde, Barranco, San Felipe, Loreto, Lince, lancha, Vía Expresa, cima):** no apareció ningún error propio del nivel.

## Qué se jugó de verdad
Lo jugó un programa con las teclas del juego; las capturas se miraron una por una. **Todos los niveles se terminaron al menos una vez.** Sin saltos salvo donde se dice.
- **De corrido, del inicio al final:** Cerro, Miraflores, Barranco, San Felipe, Jesús María, Pueblo Libre, Loreto, Lince, galeón, Vía Expresa, lancha.
- **Por partes:** Gambetta (la mancha de Fosforito se quitó con un atajo de prueba; el resto, jugado), Costa Verde (malecón, chef y parapente en corridas distintas; el duelo en el aire lo jugó el bot propio del nivel),
  San Isidro (hasta el ascensor en una corrida, el jefe en otra).
- **Con vida normal:** Vía Expresa (1 muerte), lancha (3); de la vuelta 1, Gambetta (2 muertes en 240 s), Jesús María (4), San Isidro (1). El resto, con la vida rellenada: prueba que se puede terminar, no qué tan difícil es.
- **Cima (mapa y películas):** solo carga y corre sin errores.
- `tools/recorrido-check.js` repite todos estos recorridos, de corrido, en los 12 niveles de calle y las dos persecuciones (vuelta 3). El duelo en parapente lo vuela el bot del nivel.

## Pruebas (vuelta 2)
- Sobre las páginas construidas, sin fallas: `smoke-test` (8 partes), `i18n-check`, `terror-check` (3 partes, 307 revisiones), `historia-check`, `pelea-check`, `tocada-check`, `acustica-check`, `motion-lab`, `musica-render`, `combat-lab` y `recorrido-check` (6 niveles).
- `recorrido-check` falló una vez en la cuerda final del galeón: el programa se soltaba al azar y se le acabó el tiempo. Ahora se suelta con la marca verde, y pasó 3 de 3.
- `combat-lab --seeds=8`: a ciegas contra 4 macizos, 25 de daño (vuelta 1: 34); de noche contra 6 bravazos, 1 muerte de 8 a ciegas y 0 leyendo el «!».

## Lo que queda
1. Que 3 a 5 personas lo jueguen de noche y con audífonos, y ajustar `P` en `terror.js` con eso.
2. Medir los cuadros por segundo con tarjeta de video y en un celular (grano de heridas y ojos suman algo de costo por píxel).
3. Caras y movimientos hechos por un artista o capturados: es lo que separa a los personajes de un 9.
4. En 3D siguen planos los carteles, murales y banderas, y las fachadas. Se probó hundir los vidrios con paralaje y se quitó: no se notaba. Hacen falta toldos, letreros y cortinas metálicas modelados.
