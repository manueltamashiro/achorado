# ACHORADO — Revisión visual: ¿se reconoce el Perú y Lima? (2026-11-30)

Revisé el juego jugando las 11 páginas en Chromium sin ventana (título, Gambetta, Cerro, Miraflores, Costa Verde, Barranco,
Jesús María, San Felipe, Pueblo Libre, Calle Loreto, Vía Expresa y La Cima), saltando entre los lugares de cada nivel, más la
fila de personajes de `preview-hd.html` y `preview-br-personajes.html`.

## Criterios (0–10 cada uno)
1. **Paisaje y arquitectura limeña.** Lugares que se reconocen y tipos de edificio de Lima: balcón de cajón, casona, la casa
   que sigue creciendo con fierros arriba, tanques de agua, cerros con casitas.
2. **Vida de calle y letreros.** Combis, mototaxis, carretillas, avisos, pintas, nombres de calles, soles (S/).
3. **Personajes.** Que la gente parezca de Lima: oficios, ropa e íconos (cobrador, escolar de uniforme plomo, serenazgo,
   camiseta de la selección).
4. **Clima, luz y color.** Cielo panza de burro, garúa, el mar y los acantilados, los colores de la ciudad.
5. **Primera impresión.** ¿Alguien que nunca vino a Lima dice «esto es el Perú» en los primeros 10 segundos? Cuentan el
   título y los niveles que no se juegan caminando.

## Puntajes

| Criterio | Antes | Iteración 1 | Iteración 2 | Iteración 3 |
|---|---|---|---|---|
| 1. Paisaje y arquitectura | 7,0 | 7,5 | 8,5 | 8,5 |
| 2. Vida de calle y letreros | 7,0 | 8,0 | 8,5 | 8,5 |
| 3. Personajes | 6,0 | 6,0 | 6,0 | 7,5 |
| 4. Clima, luz y color | 7,5 | 7,5 | 7,5 | 7,5 |
| 5. Primera impresión | 5,0 | 8,0 | 8,0 | 8,5 |
| **Promedio** | **6,5** | **7,4** | **7,7** | **8,1** |

## Lo que ya estaba bien (antes)
- **Miraflores, Costa Verde y Barranco** se reconocen: Parque Kennedy con gatos, Wong, la Virgen Milagrosa, el faro de la
  Marina, Larcomar, el malecón con ciclovía, la Bajada de Baños, el Puente de los Suspiros, la carretilla de anticuchos con S/
  y la peña criolla.
- **Callao:** combis con su ruta, paraderos, afiches chicha («HOY BAILE»), mototaxis, el cerro con escaleras y el letrero
  «GAMBETTA».
- La garúa y el cielo gris están en todos los niveles. Los textos están en castellano peruano y la interfaz tiene el estilo
  de los afiches chicha.

## Lo que bajaba el puntaje (antes)
- **El título** (la primera pantalla) era un atardecer morado sobre una ciudad cualquiera: nada decía «Lima».
- **La Vía Expresa** era una autopista gris con bordes de pasto y árboles. Fuera de los nombres de los puentes, podía ser
  cualquier ciudad del mundo.
- **Pueblo Libre, Calle Loreto y Jesús María:** las fachadas eran bloques pastel con ventanas iguales. El balcón limeño era
  una caja marrón con rayas que no se reconocía.
- **Personajes:** los zombies llevaban ropa de cualquier ciudad (chaleco reflectivo, enfermera, terno). Ningún ícono los
  hacía peruanos de una mirada.

## Iteración 1: primera impresión
- **Título** (`tools/pixel-sprites.js` → `--px-lima-hitos`, `css/pixel-ui.css`): detrás del horizonte ahora están el
  **cerro San Cristóbal con su cruz encendida**, sus antenas y las casitas prendidas en las laderas, la **Catedral de Lima**
  (dos torres con cúpula) y la **bandera del Perú**. El cerro va a la izquierda y la Catedral a la derecha, para que el menú
  no los tape.
- **Vía Expresa** (`js/viaexpresa/persecucion.js`):
  - fuera del Zanjón se ven azoteas de ladrillo y cemento, **tanques de agua negros**, fierros, bolsas de cemento, tendales y
    alguna bandera;
  - **paneles amarillos** con avisos limeños («POLLO A LA BRASA», «CEVICHE · LECHE DE TIGRE», «MENÚ S/ 12»…);
  - **pintas** a brocha en el muro («VOTA», «¡NO AL ALZA!», «ALIANZA», «LA U», «CHALACO»);
  - **puentes peatonales** con su banderola.

## Iteración 2: arquitectura
- **Balcón limeño de cajón** (`js/pueblolibre/arte.js`): tejadillo, celosía en rombos, parantes, tableros tallados y ménsulas.
- **La casa que sigue creciendo** (`js/jesusmaria/arte-ciudad.js`): en 1 de cada 3 casas, el último piso es de ladrillo
  pandereta sin tarrajear y tiene **fierros** esperando el piso siguiente.
- **Banderas del Perú** asomadas por las ventanas y colgadas de las casonas. Se ven en Jesús María, San Felipe, Pueblo Libre
  y la Calle Loreto.

## Iteración 3: personajes
- Hay un atuendo nuevo de zombie, **`seleccion`** (`js/sprites/zombies.js`): la **camiseta blanca de la selección peruana
  con la franja roja en diagonal**, short negro y cuello rojo, sin marcas. Se nota en 1× y en HD.
- Lo usan 5 combinaciones (camina normal y alto, cojo, en cuatro patas y cantor). El motor (`js/engine/zombies.js`, `OUTFITS`)
  puede elegirlo, así que aparece en todos los niveles que usan zombies variados.

## Lo que queda para subir de 8
- **Clima (7,5):** el cielo del título sigue siendo un atardecer de colores. Lima casi nunca tiene ese cielo: un cielo panza
  de burro gris rosado, con la misma paleta chicha, sería más fiel.
- **Personajes:** faltan figuras de la calle que caminen por los niveles (emolientero, señora con su bolsa del mercado,
  serenazgo fuera de Miraflores, cobrador gritando la ruta) y la camiseta de Alianza o la U en la gente que no es zombie.
- **Vía Expresa:** los buses del corredor podrían tener los colores del Metropolitano y las estaciones su rótulo.
