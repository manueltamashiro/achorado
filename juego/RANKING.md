# ACHORADO — Perfil y SALÓN DE LA FAMA (contrato)

Pedido del dueño (2026-12-04): que cada jugador tenga su perfil sin nada complicado (el equipo desde el que juega lo identifica),
un puntaje y un ranking con los mejores 50.

## Identidad: el equipo es la cuenta (`js/engine/perfil.js` → `ACH.perfil`)
- La primera vez que carga cualquier página del juego se inventa un **id** (uuid v4) y un **secreto** (48 hex) y se guardan en
  `localStorage['achorado.perfil.v1'] = {v:1, id, secreto, nombre, elegido, zombies, creado, enviado}`.
  No hay usuario ni contraseña: ese navegador **es** el jugador. Borrar los datos del sitio = jugador nuevo.
- **Nombre**: arranca con un apodo al azar (`CHALACO-123`, `CAUSA-608`…, `elegido: false`). La primera **PARTIDA NUEVA** pide
  «¿CÓMO TE DICEN EN EL BARRIO?» antes de la dificultad (ESC vuelve al título). Se cambia cuando sea desde el Salón de la Fama.
  2–16 caracteres, cualquier idioma; sin caracteres de control, espacios juntados (igual en el servidor).
- El secreto nunca sale del equipo salvo hacia el ranking, que guarda solo su sha256: sin el secreto nadie puede escribir tu fila.

## Puntaje
| Qué | Puntos | De dónde |
|---|---|---|
| Nivel ganado | 1000 c/u (máx. 13) | `ACH.viaje.progress()`: gambetta, cerro, miraflores, costaverde, barranco, jesusmaria, sanfelipe, pueblolibre, loreto, viaexpresa, galeon, lancha, sanisidro (el tope de 13 también está en `ranking_enviar`: volver a correr `supabase/ranking.sql`) |
| Distrito visitado | 250 c/u (máx. 14) | `ACH.cima.progress(true).visited` (o `achorado.distritos.v1`) |
| XP | 1 por XP (máx. 2380 = nivel 15 del árbol) | `ACH.hab.info().state` (o `achorado.habilidades.v1`): XP total de todos los niveles |
| Zombie tumbado | 2 c/u | `perfil.zombies`: lo que sube `G.fans` mientras `G.state === 'playing'` (cualquier forma de matarlos) |

Es de toda la vida del equipo: PARTIDA NUEVA no lo baja (el progreso de niveles, distritos y el árbol tampoco se borran).

## Ranking en línea (Supabase)
- `js/ranking-config.js`: `ACH.RANKING = { url, key }`. **Vacío = sin ranking en línea**: el perfil y el puntaje funcionan igual en el
  equipo y el Salón muestra «todavía no conectado».
- `supabase/ranking.sql` (correrlo una vez en el SQL Editor; se puede volver a correr): tabla `ranking_jugadores` con RLS y **sin
  políticas** (la llave pública no la puede leer ni escribir) + dos funciones `security definer`:
  - `ranking_enviar(p_id, p_secreto, p_nombre, p_niveles, p_distritos, p_xp, p_zombies, p_dificultad)` → `{ok, nombre, puntos, puesto, total}`
    o `{ok:false, error: 'datos'|'secreto'|'reintenta'}`. Calcula el puntaje **en el servidor**, topa cada número, solo deja subir
    (se queda el mayor) y los zombies no suben más de 5/s desde el último que entró (+300 si pasó medio minuto). La primera vez, máx. 5000.
  - `ranking_top(p_limite = 50, p_id)` → filas `{puesto, nombre, puntos, niveles, distritos, xp, zombies, dificultad, yo}` (máx. 100);
    el id de los demás no sale. Empate: gana el que llegó primero a ese puntaje (`logrado`).
- Cuándo se manda (`perfil.enviar`): a los 4 s de abrir la página, cada 60 s si cambió algo, al esconder/cerrar la página
  (`fetch` con `keepalive`) y al abrir el Salón. Sin red no pasa nada: se manda en la siguiente.
- Llamadas: `POST {url}/rest/v1/rpc/<función>` con `apikey: key` (y `Authorization: Bearer key` solo si la llave es un JWT `eyJ…`,
  la «anon» de siempre; las nuevas `sb_publishable_…` van solo en `apikey`).
- **No es a prueba de trampas**: el juego corre en el navegador y cualquiera puede mandar números inventados dentro de los topes.
  Para un ranking entre amigos alcanza; si algún día importa, hay que validar partidas en el servidor.

### Conectarlo (una vez)
1. Crear un proyecto gratis en supabase.com.
2. SQL Editor ▸ pegar `juego/supabase/ranking.sql` ▸ Run.
3. Project Settings ▸ API: copiar **Project URL** y la llave **anon / publishable** (nunca la `service_role` / secret) a `js/ranking-config.js`.
4. Commit + push a `main`: GitHub Pages publica y desde ahí todos los equipos mandan su puntaje.

## Pantallas (`js/engine/fama.js` → `ACH.fama`, `css/fama.css`)
- **Título**: fila `SALÓN DE LA FAMA` (subtítulo: tu nombre, `#ttlFama`, `partida.js`). **Pausa**: ítem `SALÓN DE LA FAMA` (orden 57).
- **SALÓN DE LA FAMA**: tu tarjeta (nombre, puntos, «Puesto #n de m», desglose niveles/distritos/XP/zombies) y los **50 mejores**
  (top 3 en dorado/plata/bronce, tu fila marcada `TÚ`; si estás fuera del top, sale abajo después de `⋯`). `CAMBIAR NOMBRE` · `◀ VOLVER`.
  ↑/↓ y RePág/AvPág mueven la lista, ←/→ los botones, ESC cierra.
- **¿CÓMO TE DICEN EN EL BARRIO?**: campo de texto + `LISTO` (`¡A LA CALLE!` la primera vez) · `AL AZAR` · `◀ VOLVER`. ENTER acepta.
- Teclado: `fama.js` carga **antes** que `partida.js`, `pausa.js` y el juego, así su escucha en captura va primero y, con el afiche
  abierto, se traga todas las teclas (las de escribir llegan al `<input>` sin mover a Alexander).
- Textos: `js/idiomas/fama.js` (en / ja). Nombres de jugadores con `translate="no"`.

Orden de carga en cada página (las 9 del juego), justo después de los diccionarios:
`js/ranking-config.js` · `js/idiomas/fama.js` · `js/engine/perfil.js` · `js/engine/fama.js` (+ `css/fama.css` al final de los estilos).

Debug: `ACH.debug.perfil.{raw, stats, puntos, zombies(n), reset}` · `ACH.debug.fama.{abrir, cerrar, view, rows}`.
