# LA CRÍTICA y LOS LOGROS

## La crítica (`js/engine/critica.js` → `ACH.critica`)
Al ganar un distrito la prensa comenta la tocada (la llama `hud.js`, `winSkill`). Puntaje de 0 a 100:

| parte | puntos | qué mide |
|---|---|---|
| Ritmo | 30 | golpes a compás / golpes; con 60 % ya es perfecto |
| Técnica | 30 | contras, quites, paradas, varios de un golpe, remates, jarana; se mide contra los fans que tumbaste |
| Aguante | 25 | daño recibido; cada muerte multiplica por 0,6 |
| Público | 15 | fans tumbados en el distrito |

Con la ayuda de ritmo apagada, los 30 del ritmo se reparten entre las otras tres. Notas: ≥88 ACHORADO, ≥72 BRAVO, ≥52 CAUSA, ≥32 TELONERO, menos NOVATO.
La mejor marca de cada distrito vive en `achorado.critica.v1` y sale en ELEGIR DISTRITO. Vía Expresa, la lancha y el mapa del cerro tienen motor propio y no llevan crítica.

## Los logros (`js/engine/logros.js` → `ACH.logros`)
24 fichas en `LIST`. Se comparan cada medio segundo con `G.stats`, los totales guardados y los distritos ganados (`ACH.viaje.progress()`): para agregar uno basta una línea en `L`. Guardado en `achorado.logros.v1`. Galería en el título y en la pausa.
