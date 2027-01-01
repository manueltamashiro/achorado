# Arsenal: cuchillos y armas de fuego (`js/engine/arsenal.js`, `ACH.arsenal`)

Son sueltos de `armas.js`: **E** agarra, **F** lanza, **O** (o la rueda) cambia con la correa. Con la mano ocupada, E guarda en la correa lo que se tenía y agarra lo nuevo.

| Arma | Munición | Cargador | Para qué |
|---|---|---|---|
| Navaja | — | — | rápida y callada; por la espalda ×3 |
| Cuchillo de cocina | — | — | pega más; por la espalda ×2,2; bueno para lanzar |
| Revólver | balas | 6 | pega fuerte, lento |
| Pistola | balas | 12 | rápida, pega menos |
| Escopeta | cartuchos | 5 | 8 perdigones; de cerca; se recarga de a uno |
| Rifle de caza | cartuchos | 5 | largo alcance, atraviesa a dos, con mira |
| Metralleta | balas | 24 | automática: mantener apretado |

## Cómo se usa
- **Disparar** es el mismo botón de golpear (ESPACIO, clic, RT, el botón rojo del celular).
- **N** o clic derecho **apunta**: menos dispersión, más zoom, más lento. Con el rifle en primera persona se ve por la mira.
- **R** recarga; al vaciarse recarga sola. Sin munición se pega con la culata.
- En primera y tercera persona la bala es un rayo con altura: a la cabeza pega ×2,2. En las vistas de arriba va a la altura del pecho, hacia el mouse o con ayuda de puntería.
- A los jefes les entra menos (×0,45), para que su pelea siga siendo la de siempre.
- Cada tiro hace bulla (230 a 310 px) y los llama a todos. Los cuchillos casi no suenan.
- Por la espalda solo cuenta con un zombie que no te ha visto.

## Dónde están
`SITE` en `arsenal.js`: tres o cuatro por distrito, marcadas en el mapita; no se borran al pasar el tiempo. La primera vez traen munición. Más munición: en los bultos de la calle y donde el cachinero.

## Por dentro
El cargador viaja en `held.dur` = balas puestas + 1 (un arma vacía no es «sin dato»). Modelos y poses propios, destello que alumbra, sonidos `arma.*` al final del archivo. Traducciones en `js/idiomas/mundo.js`.

Prueba: `mundo-check.js --only=armas` y `--only=armasCalle`.
