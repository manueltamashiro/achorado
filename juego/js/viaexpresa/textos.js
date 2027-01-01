/* ACHORADO — js/viaexpresa/textos.js → ACH.vx.textos (VIAEXPRESA.md §5).
   Lo que se dice en la Vía Expresa. Los DATOS (marcados con dato: n) salen de ../diseno/investigacion-viaexpresa.md, cada uno con su fuente.
   Don Lucho es ficción del juego (un chofer de combi que los recoge en Pueblo Libre, después del General; PUEBLOLIBRE.md). Los nombres de las avenidas de los puentes son reales. */
(function () {
  'use strict';
  var ACH = window.ACH = window.ACH || {};
  var VX = ACH.vx = ACH.vx || {};

  VX.textos = {
    // al empezar (caja de diálogo, ENTER para pasar)
    intro: [
      ['Alexander', 'El General dijo que el último camión se fue al Morro Solar. A pie no llegamos nunca.'],
      ['Don Lucho', '¡Sube, causa! Combi de la ruta, chofer de treinta años. Por el Zanjón te dejo en Barranco en un toque.'],
      ['Alexander', '¿…Don Lucho? Pero si en la Gambetta… yo a usted lo dejé tirado en la pista.'],
      ['Don Lucho', 'Me dejaste DORMIDO, causa. Doce horas de corrido, con la boca abierta. Me desperté con hambre, con tu cancioncita pegada… y sin ganas de morder a nadie.'],
      ['Alexander', 'Titina… se curó. Don Lucho se curó durmiendo.'],
      ['Alexander', '¿Y esos de atrás? ¿Vienen en mototaxi?'],
      ['Don Lucho', 'Mototaxis, combis, micros… hasta el articulado. Todos manejados por los fans. Tú tira cosas, yo manejo. ¡Pie al fondo!'],
      ['Don Lucho', 'Y en el techo te soldé un cañón de chatarra. J dispara pa\' adelante, K pa\' atrás: unos cuantos cañonazos y se plantan.'],
      ['Don Lucho', 'Si se te pegan, ESPACIO: toco la bocina y se abren del susto. Y si aceleras con la D, los dejamos atrás.']
    ],
    // pistas que se dicen mientras se maneja (no paran el juego). at = distancia en px del mundo
    ruta: [
      { at: 600, who: 'Don Lucho', dato: 1, t: 'Esta es la Vía Expresa. Le dicen «el Zanjón» porque va por debajo de las calles, a desnivel.' },
      { at: 2200, who: 'Alexander', t: 'J cañonazo pa\' adelante, K pa\' atrás. Con el mouse apunto donde quiera.' },
      { at: 3400, who: 'Don Lucho', t: '¿Se te pegan? ¡Bocinazo con ESPACIO y se abren!' },
      { at: 4800, who: 'Don Lucho', dato: 2, t: 'La abrieron en 1967, en el primer gobierno de Belaunde, cuando Luis Bedoya Reyes era alcalde de Lima.' },
      { at: 8400, who: 'Don Lucho', dato: 3, t: 'Por el medio va el corredor del Metropolitano. Ese tramo lo inauguraron el 28 de julio de 2010.' },
      { at: 12600, who: 'Don Lucho', dato: 4, t: 'La primera etapa era como tres kilómetros y medio de pista, con cinco puentes.' },
      { at: 16400, who: 'Alexander', t: '¡Ese micro frena de golpe! Si se le prenden las luces rojas, ¡cámbiate de carril, Don Lucho!' },
      { at: 19600, who: 'Don Lucho', dato: 5, t: 'Desde el 2021 se llama Vía Expresa Luis Fernán Bedoya Reyes, por una ordenanza de la Municipalidad de Lima.' },
      { at: 23800, who: 'Don Lucho', t: 'Pero pa\' todo el mundo sigue siendo el Zanjón, pues.' },
      { at: 27600, who: 'Don Lucho', dato: 6, t: 'Arranca en el Centro de Lima, por el edificio Rímac, y llega hasta Barranco.' },
      { at: 32000, who: 'Alexander', t: 'Una llanta tirada pa\' atrás les revienta la trompa a los que vienen pegados.' },
      { at: 35400, who: 'Don Lucho', t: '¡Ya casi es Barranco! Ahí salimos del Zanjón…' }
    ],
    // el jefe
    jefe: [
      ['Don Lucho', '¡Ay, mamita! ¡El articulado se salió del corredor!'],
      ['Alexander', 'Lleno de fans hasta el techo. ¡Dale, que yo lo bajo a cañonazos!']
    ],
    jefeMitad: ['Don Lucho', '¡Está soltando a los pasajeros! ¡Cuidado con los que se bajan!'],
    fin: [
      ['Don Lucho', '¡Salimos, causa! Barranco. De aquí al Morro Solar es una subidita nomás.'],
      ['Alexander', 'Gracias, Don Lucho. Nunca me había gustado tanto ir colgado de la puerta.'],
      ['Don Lucho', 'La combi es así, pues: siempre hay sitio. ¡Al fondo hay sitio!'],
      ['Dra. Quispe (radio)', '¡Kshhh!… ¿Me escuchan? Habla la Dra. Quispe, desde el laboratorio del Morro Solar.'],
      ['Dra. Quispe (radio)', 'Llegaron las neveras, pero la computadora que calcula la fórmula se quemó. Necesito una máquina potente, de esas de los torneos de videojuegos.'],
      ['Don Lucho', '¡Eso es en Lince, causa! El Arenales, donde los chibolos juegan sus campeonatos. Nos regresamos por Petit Thouars.'],
      ['Alexander', 'Vamos a Lince. Total, el Morro no se va a mover.']
    ],   // LINCE.md §1: la radio del final lleva a Lince
    // avisos cortos (toasts)
    aviso: {
      cp: 'PUNTO DE CONTROL',
      estacion: '¡ESTACIÓN ADELANTE! SAL DEL CORREDOR',
      frenazo: '¡FRENAZO!',
      choque: '¡CHUZA!',
      sinBotellas: 'Sin botellas',
      sinLlantas: 'Sin llantas',
      reparar: '+CARROCERÍA',
      botellas: '+BOTELLAS',
      llantas: '+LLANTAS',
      gasolina: '+TURBO',
      sencillo: '+SENCILLO'
    },
    totalDatos: 6
  };
})();
