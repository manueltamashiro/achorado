# AL COMPÁS — pelear con la música (`js/engine/compas.js` → `ACH.compas`)

Alexander es músico: la música que suena de verdad es la que manda en la pelea.

- **El pulso** sale del programador de notas de cada motor de música (`compas()` en `musica.js`, `rock.js`, `surf.js`, `criolla.js`), no de un reloj aparte: si la canción cambia de tempo, el marcador también. Sin audio hay un pulso de respaldo (`P.fallbackBpm`).
- **Golpe a compás**: pulsar cerca del pulso (`P.tol`, s a cada lado) devuelve aliento, sube la jarana y suena una nota de la guitarra en el tono de la canción. Desde el segundo seguido pega × `P.dmg` y más según la jarana: aporrear acierta de casualidad, pero no encadena. Fuera de pulso el golpe es el de siempre, solo enfría la jarana. Mantener la tecla apretada no cuenta como tino.
- **La jarana** (medidor, 0 a 4: ¡ESO!, ¡SABROSO!, ¡QUÉ JARANA!, ¡ACHORADO!): sube con golpes a compás, paradas, contras y quites; baja al recibir daño y con el tiempo. En ¡ACHORADO! cada golpe a compás lanza una onda.
- **Los zombies también bailan**: el amago de la mordida se estira hasta caer en el pulso (`snapTell`, entre `snapMin` y `snapMax`), así que se puede parar «de oído».
- **Fin de la tocada**: tumbar al último de una mancha frena el tiempo un instante.
- **Opciones** (Pausa ▸ OPCIONES ▸ COMPÁS): AYUDA DE RITMO NORMAL / FÁCIL / APAGADO y SINCRONÍA (ms) para audífonos Bluetooth. En APAGADO cualquier golpe que conecta sube la jarana.

`G.stats`: `golpes, compas, racha, jarana, dano, tocadas`. Prueba: `node tools/tocada-check.js`.
