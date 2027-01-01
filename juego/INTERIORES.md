# INTERIORES.md — paredes, techos y focos de verdad en los lugares cerrados

`js/engine/interiores3d.js` → `ACH.interiores3d`. Solo en la primera persona realista (en las vistas de arriba un techo taparía el juego).
`?interiores=0` lo apaga.

## Por qué
Los mercados, la taberna, la galería de Lince o la bodega del galeón eran pisos con muritos bajos y el cielo encima. En un juego de miedo el
lugar cerrado es donde más se siente el peligro: ahora tienen techo, rincones oscuros y focos que fallan.

## Cómo
Todo sale del plano del nivel, sin datos nuevos. La tabla `NIV` dice, por distrito: `w` los azulejos que son pared y `s` los azulejos de sala →
`[alto, estilo]`. `mesh(info)` arma paredes de alto completo, dinteles (`VANO` = 40), techo, vigas y focos.

| Estilo | Dónde | Qué se ve |
|---|---|---|
| 0 madera | taberna y bodega de Pueblo Libre, peña de Barranco | zócalo de madera, yeso manchado, techo de tablas |
| 1 calamina | mercados de Jesús María, Loreto y Lince | calamina, vigas de fierro, fluorescentes colgados |
| 2 cielo raso | galería de Lince, posta de San Felipe | placas caídas, paneles de luz |
| 3 mármol | vestíbulo de San Isidro | mármol con vetas, luces empotradas |
| 4 casco | cubiertas bajas del galeón | tablazón, baos bajos, faroles colgados |

- **Focos:** 46 % muertos, 22 % titilan, el resto firme (siempre los mismos, salen del número de azulejo). La Negrura y el acecho los bajan (`glow`).
- **Puertas:** cada vano que da afuera es una luz fría de día (`vanos`).
- **Luz:** `agreste.js` toma los 8 focos prendidos más cercanos y hasta 3 puertas; bajo techo el sol no llega y el ambiente baja según SUSTOS
  (`inMood`: normal 1, suave 0,82, apagado 0,55). El encendedor se prende solo también de día cuando estás adentro.
- **`llena`** (galeón): la escotilla parte la fila de azulejos; el techo sigue por encima para que la sala sea una sola.
- La altura de las paredes se mide desde el piso de cada azulejo (Barranco está en ladera).
- Adentro no crecen yuyos ni hiedra (`AGRESTE.md`, «La maleza»).

## Agregar uno
Una línea en `NIV` y revisar con `node juego/tools/modelos-check.js --src` (sumar el mínimo de azulejos techados en `LV`).
