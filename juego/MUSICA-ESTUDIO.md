# Música: el estudio (v1.0)

Toda la música del juego sigue hecha con código (Web Audio, sin archivos de audio). Esta versión no cambia las composiciones:
cambia **cómo suenan**. Un módulo compartido, `js/audio/estudio.js` (`ACH.audio.estudio`), le da a los cinco motores de música
lo que les faltaba para sonar a grabación y no a sintetizador:

| Motor | Niveles | Qué recibe |
| --- | --- | --- |
| `js/audio/musica.js` | Callao / Gambetta, Cerro, Pueblo Libre y Loreto, galeón, lancha, Lince, San Isidro, Vía Expresa | sala propia, parlante de amplificador en las guitarras eléctricas (después de la saturación) y en la rítmica, caja de bajo, campana en los metales, tabla armónica en el piano, cuerpo de nailon en el ukelele, caja del acordeón, mezcla final con tono por nivel |
| `js/miraflores/rock.js` | Miraflores, Jesús María, San Felipe | sala, parlante en todas las guitarras, caja de bajo, campana en el saxo, tabla en el piano, mezcla final (Jesús María / San Felipe con su propia ganancia) |
| `js/costaverde/surf.js` | Costa Verde | sala más brillante, parlante en guitarras, nailon en la bossa, mezcla final con menos subgrave |
| `js/barranco/criolla.js` | Barranco | sala de peña con más reflexiones tempranas, cuerpo de nailon en las cuatro guitarras, mezcla final |
| `js/audio/himno.js` | tema del título y del mapa | sala grande (2,4 s), nailon en guitarras y bordones, acero en el charango, campana en los metales, mezcla final |

## Las piezas del estudio

- **`room(ctx, o)`**: la respuesta de una sala real para el `ConvolverNode`. Antes cada motor usaba ruido que se apaga
  (una sola caída para todas las frecuencias, sin paredes). Ahora: pre-retardo, 16 reflexiones tempranas distintas a cada lado,
  cola que se densifica, caída distinta por banda (graves más largos, agudos más cortos), grave limpio bajo 110 Hz.
  `match` iguala la energía de la sala vieja, así que el balance seco/mojado de cada capa no cambia.
- **`body(ctx, kind)` / `insert(ctx, kind, wet)`**: el cuerpo de un instrumento como convolución corta. Las cuerdas Karplus-Strong
  y los osciladores no tienen caja que resuene; esto se la pone. Tipos: `nylon`, `acero`, `madera`, `tabla`, `acordeon` (modos
  resonantes) y `parlante`, `bajo`, `bronce` (respuestas de filtro horneadas). La ganancia se normaliza a 0 dB de media dentro del
  registro del instrumento: colorea, no sube ni baja el volumen. El cajón y las congas no lo usan (ya traen su madera modelada; con
  cuerpo encima el grave se hinchaba).
- **`master(ctx, o)`**: la mezcla final de cada motor, después de su compresor y su techo. Corte de subgraves de 4.º orden a 30 Hz,
  estante de graves, −1,5 dB de barro en 300 Hz, presencia en 3 kHz, aire en 10 kHz, un excitador suave (armónicos sobre 3,2 kHz:
  los sintes horneados con paso bajo no tenían brillo que realzar), ancho estéreo M/S con el grave en mono bajo 160 Hz,
  saturación de cinta muy suave y techo suave en −1 dBFS. `tone(o, secs)` cambia el tono con rampa (lo usa `musica.js` por nivel).
  **No añade latencia**: no tiene compresores con anticipación, así que el pulso de la pelea (`compas.js`) no se mueve.

Para comparar con la cadena vieja: `ACH.audio.musicEngine.estudio = false` (o `ACH.audio.himno.estudio = false`) antes de que arranque
la música, o `node juego/tools/musica-render.js <carpeta> --sin-estudio`.

## Instrumentos (v0.21, `musica.js`)

Las mismas notas, más sonido de instrumento antes de que entre el estudio: roce de la púa en las cuerdas Karplus-Strong, piano de hasta
13 parciales con tres cuerdas por nota desde el La3 (batido y caída doble), bajo con un seno en la fundamental (solo desde 62 Hz: más
abajo zumba) y el golpe del dedo o la púa, metales de tres «labios» con soplo al atacar, coro de cuatro voces por nota con onda glotal
(armónicos h^−1,35), entradas escalonadas, aire y formante del cantante (3,1 kHz), acordeón con una lengüeta una octava abajo, acero con
su armónico de octava y un coro estéreo (dos retardos modulados) en guitarras, acero y acordeón. Los cuerpos siguen siendo los de
`estudio.js`. `TRIM` baja de 0,62 a 0,57 (−0,7 dB) para que la sonoridad quede como en v1.0: medido con `musica-render.js`, 0,03 LU de
diferencia media en los niveles de `musica.js` (la noche del Callao queda 1 LU arriba).

## Medir

    node juego/tools/musica-render.js /tmp/musica [--dur 20] [--only gambetta,barranco] [--sin-estudio]

Renderiza 36 piezas (cada nivel × explorar / persecución / horda, más noche, victoria, jefes y el himno) con `OfflineAudioContext`
en Chromium sin ventana, escribe WAV de 44,1 kHz y mide pico, RMS, LUFS integrados (BS.1770 aproximado) y recortes.
Sale con 1 si una pieza lanza error, recorta (> −0,1 dBFS) o queda muda.

Resultado de v1.0 (20 s por pieza, intensidad 0,85), comparado con antes:

- 36 de 36 sin errores ni recortes; picos entre −9 y −2 dBFS.
- Persecuciones y hordas entre −16,8 y −14,6 LUFS (antes −17,4 a −13,8); explorar queda 1–3 LU más bajo a propósito.
  Lo más fuerte (horda de Miraflores) bajó 1,7 dB y lo más flojo (galeón, Lince, Callao) subió 1–2 dB.
- En promedio: agudos (4–10 kHz) +1,4 dB, aire (> 10 kHz) +2,5 dB, lados del estéreo +2,2 dB respecto del centro.
- El bordón nocturno del Callao tenía casi toda su energía bajo 60 Hz (se oía como zumbido): menos La1, un poco más de La2.

## Pendiente (no es parte de v1.0)

- Las músicas propias de las cinemáticas (`js/barranco/final.js`, `js/costaverde/chorrillos.js`, `js/cine/`) siguen con su cadena.
- Reverb por lugar y sonido 3D de los efectos son otro trabajo (`motor.js` sigue con su calle húmeda de 1,2 s).
- Rehacer las composiciones o pasar a muestras grabadas: decisión de Manuel (las muestras romperían la regla de «todo con código»).
