# ACHORADO — Tercera revisión: contra los AAA de survival horror (2026-12-31)

La meta pedida era ~9,5 en juego, gráficos y miedo. **No se llegó**: abajo está hasta dónde y por qué.

## Cómo leer los puntajes
- 10 = lo que hacen hoy RE2/RE4, The Last of Us, Dead Space o Alien: Isolation. Es otra escala que la de `REVISION-JUEGO-2.md` (8,6), que medía el juego contra sí mismo.
- Los pone Claude, que también hizo los cambios. **Ninguna persona lo jugó** para esta revisión.
- La columna «antes» se puso **después** de hacer los cambios, mirando la versión anterior: no se anotó al empezar.
- Todo se vio sin tarjeta de video (SwiftShader, pocos cuadros por segundo): la imagen es fiel; la fluidez real en 3D no se midió.

## Puntajes

| Criterio | Antes | Ahora | Qué lo frena |
|---|---|---|---|
| Juego (control, pelea, reglas, errores) | 8,3 | **8,8** | falta que lo jueguen personas: dificultad y ritmo del miedo están puestos a ojo |
| Disfrute y experiencia | 8,3 | **8,8** | los primeros segundos juntan muchos carteles; el humor y el miedo a veces se pisan |
| Escenario y luz (3D realista) | 7,6 | **7,8** | texturas procedurales, vegetación repetida |
| Personajes (3D realista) | 6,5 | **7,2** | caras y ropa procedurales, sin captura de movimiento; de cerca se nota |
| Miedo | 4,5 | **8,3** | sin voces ni música de terror compuesta; los sustos se aprenden tras varias horas |

## Qué tenían ellos y no este juego → qué se hizo
| Referencia | Función | Ahora |
|---|---|---|
| RE2/RE4 | te agarran y forcejeas | agarre con la cara encima |
| RE2 | los muertos vuelven; heridas y lisiados | tendidos, remate en el piso, los que se arrastran, heridas que se acumulan |
| RE2 (Mr. X), Alien: Isolation | alguien que te persigue | La Tapada: solo avanza si no la miras |
| Silent Hill | la sirena y la oscuridad | La Negrura, en los 8 distritos donde nunca anochecía |
| Alien, Outlast | esconderse | bajo los carros |
| TLOU, RE | notas que cuentan qué pasó | 24 papeles, 2 por distrito |
| Dead Space, Left 4 Dead | director de tensión, silencio antes del susto | director, corazón y respiración, la música que se aleja |
| Dead Space | muerte que se ve | en primera persona, 1,3 s viendo quién te come |

Todavía faltan: munición realmente escasa, cuartos seguros con su propia calma, desmembramiento, acertijos.

## Errores encontrados y corregidos
- **Jesús María, Pueblo Libre, San Isidro:** el portón del jefe podía cerrarse encima de Alexander.
- **Gambetta:** el letrero del paradero se leía al revés por detrás.
- **Miraflores:** no tenía dónde poner los papeles nuevos.
- **Primera persona, todos:** el que mordía quedaba tan pegado que solo se veía su pecho; los que te comen daban la espalda.
- **Celular:** la barra de forcejeo quedaba bajo los botones y sobre el medidor del COMPÁS; el papel decía «E».
- **2D:** la Tapada no se distinguía en la oscuridad.
- **Resto (Cerro, Costa Verde, Barranco, San Felipe, Loreto, Lince, galeón, lancha, Vía Expresa, cima):** no apareció ningún error propio del nivel.

## Qué se jugó de verdad
Lo jugó un programa que camina, pelea y sigue el objetivo; las capturas se miraron una por una.
- **Ganados de principio a fin** (sin morir, modo invencible): Cerro, San Felipe, Barranco, Jesús María, Pueblo Libre, San Isidro.
- **Gambetta:** llegó a la salida. **Loreto:** el jefe quedó casi vencido al acabarse el tiempo; el final no se vio.
- **Miraflores, Costa Verde, Lince, galeón:** solo sus jefes, empezando la pelea directamente; todos se pueden ganar (24 a 189 s).
- **Lancha, Vía Expresa, cima:** solo cargan y corren sin errores; no se terminaron.
- **Con vida normal:** Gambetta (2 muertes en 240 s), Jesús María (4), San Isidro (1). El programa pelea peor que una persona.

## Pruebas (versión final)
- `smoke-test` (8 partes, 62 cargas), `i18n-check`, `terror-check` (3 partes), `pelea-check`, `tocada-check`, `acustica-check`, `motion-lab`, `musica-render`: sin fallas.
- `pelea-check` y `tocada-check` fallaron una vez con la máquina sobrecargada; solos, pasan.
- `combat-lab --seeds=8`: pegar a ciegas contra 4 macizos cuesta más que en la revisión anterior (34 de daño contra 16); leer el «!» sigue saliendo gratis (0). De noche contra 6 bravazos, 2 muertes de 8 a ciegas (antes 3) y 1 de 8 leyendo (antes 0). Son 8 semillas: los números se mueven entre corridas.

## Lo que queda
1. Que 3 a 5 personas lo jueguen de noche y con audífonos, y ajustar `P` en `terror.js` con eso.
2. Medir los cuadros por segundo con tarjeta de video y en un celular (grano de heridas y ojos suman algo de costo por píxel).
3. Caras y movimientos hechos por un artista o capturados: es lo que separa a los personajes de un 9.
