# ACHORADO v0.16 — Idiomas (contrato)

Pedido del usuario (2026-11-28): selección de idioma en las opciones. **ESPAÑOL** (por defecto) · **ENGLISH** · **日本語**.
El español peruano/chalaco sigue siendo el idioma del juego: los otros dos son traducciones encima.

## Dónde se escoge
- **Título**: fila `IDIOMA: ESPAÑOL` debajo de PARTIDA NUEVA / MAPA (`partida.js`, `#ttlLang`). ENTER o ←/→ la cambian.
  El subtítulo dice «idioma» en los otros dos idiomas (`LANGUAGE · 言語`) para que se encuentre sin leer español.
- **Pausa ▸ OPCIONES ▸ IDIOMA** (`pausa.js`, índice 8, después de PERSONAJES). ENTER o ←/→.
- Se guarda en `localStorage['achorado.opciones.v1'].idioma` (`'es' | 'en' | 'ja'`), vía `ACH.opciones.set` si ya cargó.
- `?lang=en` / `?lang=ja` / `?lang=es` en la URL lo fuerza sin guardarlo (QA).

## Cómo funciona (`js/engine/idioma.js` → `ACH.i18n`)
- La **clave es el texto en español tal cual** sale en pantalla. `js/idiomas/en.js` y `js/idiomas/ja.js` son
  diccionarios `'texto en español': 'traducción'`, registrados con `ACH.i18n.add('en', {...})`.
- Lo que **no** está en el diccionario se queda en español: nunca se rompe nada, solo falta traducir.
- **Automático en el DOM**: un `MutationObserver` sobre `<body>` traduce cada nodo de texto (y `aria-label`, `title`,
  `placeholder`) cuyo texto entero esté en el diccionario. Si no está entero, prueba:
  1. por trozos separados con ` · ` (la franja de controles, `↑ ↓ escoger · ENTER aceptar · ESC volver`);
  2. `ETIQUETA: VALOR` si la etiqueta está (`PAUSA CON P: SÍ` → `PAUSE WITH P: YES`).
  Por eso el HTML estático de las 4 páginas, los menús que arman los `.js`, los toasts y los textos táctiles se traducen sin tocarlos.
- **Búsqueda tolerante** (revisión final, todo con caché por idioma), en este orden:
  1. exacta; 2. sin importar mayúsculas, copiando el estilo del original (`PIEDRAS` → `ROCKS`, `armar` → `craft`);
  3. **plantillas**: una clave con `{huecos}` calza con cualquier texto en el hueco y lo de adentro también se traduce
     (`'TE FALTA: {a}'` + `2 tablas, 1 jebe` → `MISSING: 2 planks, 1 rubber band`). Así se cubren las frases que el código pega;
  4. trozos: puntuación final (`cuerda.`), `2 tablas` (número + nombre), `TABLAS 0/1` / `Vida máxima +10` (etiqueta + número),
     `NOMBRE (Z)` (pista entre paréntesis), listas `a, b`, `A · B` y `ETIQUETA: VALOR`.
  Una plantilla necesita al menos 2 letras fijas (si no, calzaría con todo).
- **En código**, solo para textos armados con números: `ACH.t('hace {n} min', { n: 5 })` → `5 min ago`.
- No traducir algo: `translate="no"` (o `data-no-i18n`) en el elemento o un ancestro.
- Al cambiar de idioma se re-traduce todo el `<body>` desde los originales guardados en cada nodo y se avisa a `ACH.i18n.on(fn)`.
- `<html lang>` cambia con el idioma. `css/idioma.css`: para `ja` agrega fuentes japonesas **detrás** en `--display`, `--hand`
  y `--ui-sans` (Bungee/Patrick Hand/Rubik no tienen kana ni kanji); `Dela Gothic One` y `M PLUS Rounded 1c` se piden a
  Google Fonts solo al escoger 日本語. Sin red, la fuente japonesa del sistema.

API: `ACH.i18n = { LANGS, get(), set(id), cycle(d), nombre(id?), t(s, vars), tr(s), add(id, dict), on(fn), refresh(), has(s), dict(id?) }`, `ACH.t = ACH.i18n.t`.
Debug: `ACH.debug.idioma('ja')`.

## Qué está traducido
**Primera pasada (carcasa, `en.js` / `ja.js`)**: título y su menú, franja y fila de controles, HUD, mochila (rótulos fijos), pausa
(menú, volumen, diario, controles, opciones, teclas, salir), dificultad, muerte, victoria y los textos táctiles.

**Segunda pasada (contenido, `en-contenido.js` / `ja-contenido.js`)**: ~2 300 frases sacadas del código con el parser de
TypeScript (todas las cadenas con prosa de `js/`, menos `sprites/` y `arte-*`): diálogos con retrato, globos de voz, avisos,
objetos y tienda, árbol de melodías, recetario, diario y objetivos, tutorial, jefes, cinemáticas, sobrevivientes y vecinos.
`en.js` / `ja.js` mandan si una clave se repite.

Por dónde pasa cada cosa:
- **Diálogos con retrato** (`dialogo.js`): `norm()` traduce `texto` y `nombre` con `ACH.t` antes de la máquina de escribir
  (la caja lleva `translate="no"` para que el observador no toque el texto a medio escribir). La boca y las pausas entienden kana,
  kanji y `。、！？`.
- **Globos de voz, toasts, HUD, menús**: DOM → el observador de `idioma.js`.
- **Texto en canvas** (`fillText` / `strokeText` / `measureText`): `idioma.js` los envuelve; si el texto entero está en el
  diccionario se dibuja traducido. Japonés con letra de menos de 8 px sube a 8 px solo en esa llamada.
- **Globos de jefes** (Don Jaranón, el chef): `bubbleSpr` traduce la frase entera y la parte con `ACH.i18n.lines` (por letras en
  japonés).

## Qué se queda en español (a propósito)
- **Letreros de la calle y nombres de locales** (horneados con la letra pixelada de `base.js` en `sprites/`, `arte-*` y
  `M.label` de cada nivel): son parte de Lima, como en una película subtitulada. La letra pixelada tampoco tiene kanji.
- **La voz** (`speechSynthesis` de `voces.js`) sigue diciendo el español; el globo de texto sale traducido.

## Comprobar la cobertura: `tools/i18n-check.js`
    node juego/tools/i18n-check.js            # en y ja, las 7 páginas del juego
    node juego/tools/i18n-check.js --lang ja --page viaexpresa.html -v
Por cada página toma el texto del HTML y las cadenas de **los scripts que esa página carga** (salta `sprites/`, `arte-*`, audio
y los diccionarios), junta las frases pegadas (`'¡' + x + ' a la mochila!'` → `¡{x} a la mochila!`) y las pasa por el
`idioma.js` de verdad con **los diccionarios que esa página carga**. Falla (código 1) si algo sale en español: sin traducción,
o traducido a medias (`+2 points · K para el árbol`: busca palabras como *de, la, para, causa, mochila* en el resultado).
Una clave que se traduce a sí misma (`'Miraflores': 'Miraflores'`) cuenta como traducida.
- Lo que se queda en español a propósito (letreros, nombres, mensajes de `ACH.debug`, selectores CSS) va en
  `tools/i18n-keep.txt`, una línea por cadena tal como la imprime el chequeo. Las líneas que empiezan con `# ` son comentarios.
- Las cadenas con `{x}` son trozos que el código pega: el chequeo no adivina los valores. Si una sale en la lista, probarla con
  valores reales y agregar la plantilla entera (`'Guardaste {a} cosas en tus baúles. (No entró todo: arma otro baúl.)'`).

Cierre (2026-11-30): el chequeo quedó en 0 para en y ja en las 7 páginas. Se completó el japonés de `v017.js` (faltaban ~70
claves: armaduras, linterna, baúles, onomatopeyas), las plantillas del árbol de melodías (`Bloquea el frente {a}° · {b} s`…),
del viaje (`Viajando a {a}…`), de la tienda, la mesa de trabajo y los baúles. `caseLike` ya no pasa a minúsculas un resultado en
japonés (`(H)` salía `(h)`). `equipo.js`: «¡Se rompió **el** machete!».

## Qué falta
- Revisión del japonés por alguien nativo.
- Los números con coma decimal (`0,5 s`) se quedan así en inglés y japonés.

Para traducir más: agregar las frases en español exactas a `en-contenido.js` / `ja-contenido.js` (o `en.js` / `ja.js` si son
de menú; `v017.js` para el equipo) y correr `tools/i18n-check.js`.

Notas de tono: «causa» → *pal* en inglés; en japonés, 相棒 o la terminación 〜ぜ. Nombres de lugares y personajes no se traducen
(en japonés van en katakana cuando se leen como texto corrido). `ACHORADO` (título y dificultad) no se traduce.
