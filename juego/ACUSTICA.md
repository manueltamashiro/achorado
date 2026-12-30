# ACÚSTICA — cada lugar suena a su lugar (`js/audio/motor.js`, sección «Espacios», v0.19)

Antes todo el juego compartía una sola reverb de calle húmeda (1,2 s) y los efectos solo se paneaban a izquierda y derecha de la pantalla.
Ahora:

- **Una reverb por clase de lugar.** 18 espacios (`ACH.audio.SPACES`): `calle` (la de siempre, idéntica muestra por muestra), `avenida`, `cerro`,
  `parque`, `playa`, `malecon`, `quebrada`, `patio`, `cubierta`, `bodega`, `mar`, `interior`, `nave`, `iglesia`, `vidrio`, `lobby`, `azotea`.
  Cada IR se genera por código como antes (ruido que decae y se oscurece, reflexiones tempranas, ecos sueltos); nada de archivos de audio.
  El convolver iguala la potencia de cada IR y luego cada espacio tiene su nivel (`lvl`), así cambiar de lugar no salta de volumen.
- **El lugar sale del nivel y del tramo.** `ACH.audio.setLevel(id)` pone el espacio del nivel; cada 0,25 s se mira `ACH.world.tramoAt()` bajo
  Alexander y, si el tramo tiene su propio espacio (`LEVEL_SPACE`), se cambia con un fundido cruzado de 0,6 s entre dos convolvers (un cambio
  tiene que durar 0,35 s, para que el borde de un tramo no haga parpadear la reverb). `ACH.audio.setSpace(nombre | null)` lo fija a mano
  (la Vía Expresa usa `avenida`).
- **La música no cambia.** Conserva su reverb fija de calle húmeda: se mezcló con ella (la reescritura de la música es otro trabajo).
- **Primera persona en 3D.** `setListener(x, y, {yaw, ex, ey})`: con `yaw` el paneo sale del ángulo respecto a la mira (adelante al centro,
  a los lados, atrás al centro), lo de atrás pierde agudos (16 kHz → 4,2 kHz) y baja hasta −1,7 dB, y de cerca se centra. Sin HRTF
  (`PannerNode`) a propósito: un `StereoPanner` y un `Biquad` por voz son baratos en celulares.
- **Muros que tapan.** `ex, ey` es la posición de Alexander. Entre él y cada sonido se camina el mapa de tiles en pasos de medio tile
  (`isSolidTile`, no los props: es barato). 1,5 tiles sólidos seguidos o más tapan: paso bajo a 650 Hz y −6 dB en primera persona,
  1,4 kHz y −3 dB desde arriba; algo más de reverb (el sonido rodea el muro). Un sólido más corto (baranda, poste) apenas oscurece.
  `ACH.audio.occlusion = false` lo apaga.
- **Celulares.** Con pantalla táctil o ≤ 4 núcleos las colas se cortan a 1,4 s (con un fundido) y se guardan 4 IR en memoria en vez de 12.
  `?audio=hq` / `?audio=lq` fuerzan una u otra. Siempre hay dos convolvers (música y lugar) y un tercero solo durante un fundido.
- **Sin cambios:** volúmenes y su guardado, límite de 24 voces y 8 loops, prioridades, limitador con techo en −1 dBFS.

## Qué lugar tiene cada nivel (`LEVEL_SPACE`)

| Nivel | Por defecto | Tramos con su propio espacio |
|---|---|---|
| Gambetta | calle | |
| Cerro | cerro | |
| Miraflores | parque | |
| Costa Verde | malecon | |
| Barranco | calle | playa → playa · bajada, puente → quebrada · ermita, mirador → malecon · parque, grau → parque · peña → interior |
| Galeón | cubierta | plaza, bajada → calle · malecón → malecon · playa, muelle → playa · bodega, batería → bodega · jarcia, cofa → azotea · mar → mar |
| Lancha | mar | |
| Jesús María | calle | colegio, patio → patio · mercado → nave |
| San Felipe | avenida | jardines → parque · clínica, emergencia → interior |
| Pueblo Libre | calle | plaza → parque · iglesia → iglesia · taberna, bodega → interior · patio → patio |
| Loreto | calle | avenida → avenida · colegio → patio · parque → parque · mercado, carga → nave |
| Lince | calle | Canadá, Arequipa, Arenales → avenida · mercado, CC → nave · plaza, parque → parque · torneo → interior |
| San Isidro | vidrio | Javier Prado → avenida · El Olivar, huaca, golf → parque · lobby → lobby · helipuerto → azotea |
| Vía Expresa | avenida (fijado) | |

Los números de cada espacio y estas elecciones son una primera estimación de oído, no medidas de los lugares reales.

## Pruebas

- `node tools/acustica-render.js [carpeta]`: escribe WAV para escuchar (`antes.wav`, `despues-<lugar>.wav`, `giro-*.wav`, `muro-*.wav`)
  con `ACH.audio._offlineRender` y el azar fijo, así el antes y el después solo difieren en la acústica. `despues-calle.wav` es idéntico a
  `antes.wav` (±1 bit).
- `node tools/acustica-check.js`: cada nivel arriba y en primera persona: el audio arranca, el nivel elige su lugar, la primera persona da
  `yaw`, una ráfaga de los golpes más fuertes no pasa de −1 dBFS ni deja NaN, y cada tramo con espacio propio lo cambia.
