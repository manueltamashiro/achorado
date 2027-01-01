/* ACHORADO — js/lancha/textos.js → ACH.lx.textos (CHORRILLOS.md §1, §5, §7, §9).
   Lo que se dice en la persecución en lancha. Los DATOS (marcados con dato: n) salen SOLO de ../diseno/investigacion-chorrillos-nivel.md
   (nada marcado ⚠; nunca se dice que hubo piratas en Chorrillos: los de verdad se cuentan frente al Callao).
   Ficción del juego: el galeón, los piratas zombies, el Capitán Panzaeburro, la Contramaestre Garúa, la lancha de Don Olaya (el
   nombre homenajea a José Olaya), la Dra. Quispe y Don Lucho. */
(function () {
  'use strict';
  var ACH = window.ACH = window.ACH || {};
  var LX = ACH.lx = ACH.lx || {};

  LX.textos = {
    // al empezar: Alexander se suelta de la cuerda del galeón y cae en la lancha de Don Olaya (caja de diálogo, ENTER para pasar)
    intro: [
      ['Alexander', '¡Agárrate, Titina! ¡Suelto la cuerdaaa…!'],
      ['Don Olaya', '¡Plaf! Muchacho, casi me hundes la lancha. ¿Estás entero?'],
      ['Alexander', 'Entero y mojado. ¿Vio para dónde se fueron el Capitán y la Contramaestre?'],
      ['Don Olaya', 'Al norte, pegaditos a la costa, con las neveras de la doctora. Llévate mi lancha: yo me quedo en el muelle con la radio.'],
      ['Don Olaya', 'Sigue el carril de boyas, rojas a un lado y verdes al otro, y los letreros con flechas. Fuera del carril hay bajos y rocas.'],
      ['Don Olaya', 'W acelera, S frena, A y D mueven el timón. SHIFT es el turbo y ESPACIO salta. Si agarras una ola grande, ¡vuelas!'],
      ['Don Olaya', 'En la proa hay un cañoncito: J o clic dispara, pero si no lo sueltas se calienta. K tira botellas pa\' atrás.'],
      ['Don Olaya', 'Y a los lobos marinos ni los toques, ¿ah? Ellos no tienen la culpa de nada.'],
      ['Alexander', '¡Vamos, Titina! A recuperar esas neveras.']
    ],
    // lo que se dice mientras se maneja (por la radio; no para el juego). at = distancia recorrida por el carril
    ruta: [
      { at: 250, who: 'Dra. Quispe', t: '¿Alexander? Te habla la doctora Quispe. Esas neveras tienen las muestras: ¡sin ellas no hay cura!' },
      { at: 1100, who: 'Don Olaya', dato: 1, t: 'Chorrillos empezó como pueblo de pescadores. Por eso su patrón es San Pedro, el de los pescadores.' },
      { at: 2300, who: 'Don Olaya', dato: 2, t: 'Allá en el Morro está el Salto del Fraile: un clavadista vestido de fraile se tira del acantilado al mar.' },
      { at: 3500, who: 'Don Olaya', dato: 3, t: 'Cada 29 de junio, Día del Pescador, sacamos a San Pedro en procesión por el mar, desde el muelle, con un desfile de botes.' },
      { at: 4700, who: 'Don Olaya', dato: 4, t: 'José Olaya era pescador de Chorrillos: llevaba a nado los mensajes de los patriotas hasta el Callao. Lo fusilaron el 29 de junio de 1823.' },
      { at: 6500, who: 'Don Olaya', dato: 5, t: 'Esa es Agua Dulce. El nombre de Chorrillos viene de los chorrillos de agua dulce que caían del acantilado, frente a esa playa.' },
      { at: 7900, who: 'Dra. Quispe', dato: 6, t: 'El agua está helada por la corriente de Humboldt: unos 14 grados, cuando en otras partes del Pacífico anda por los 24.' },
      { at: 9200, who: 'Alexander', t: '¿Chalanas con remeros piratas? Un par de cañonazos y se tiran al agua.' },
      { at: 10400, who: 'Dra. Quispe', dato: 7, t: 'Los pelícanos, los guanayes y los piqueros son aves de la corriente de Humboldt: comen anchoveta.' },
      { at: 11900, who: 'Don Olaya', t: '¡Ojo con las motos acuáticas! Vienen por atrás: K les tira botellas.' },
      { at: 13700, who: 'Don Olaya', dato: 8, t: 'Ya estás frente a Barranco: abajo del acantilado hay playas como Los Yuyos, Barranquito y Las Sombrillas.' },
      { at: 14900, who: 'Dra. Quispe', dato: 9, t: 'Ese acantilado es el de la Costa Verde: 22 kilómetros y medio, de Chorrillos a San Miguel. En Miraflores tiene unos 50 metros de alto.' },
      { at: 16300, who: 'Alexander', t: 'Dos caminos: el atajo entre las rocas, angostito, o el mar abierto, lleno de piratas…' },
      { at: 18200, who: 'Don Olaya', dato: 10, t: 'Piratas de verdad hubo frente al Callao: Francis Drake llegó en 1579 y encontró la costa casi sin defensas.' },
      { at: 19500, who: 'Don Olaya', dato: 11, t: 'En 1624 la Flota de Nassau bloqueó el Callao. Después de eso levantaron la muralla del Callao.' },
      { at: 20500, who: 'Alexander', t: '¡Una corriente me empuja de costado! Hay que corregir con el timón.' },
      { at: 21800, who: 'Don Olaya', dato: 12, t: 'Miraflores. ¿Ves los parapentes? Despegan del Parque Raimondi y vuelan sobre la Costa Verde.' },
      { at: 22400, who: 'Alexander', t: '¡Esos parapentistas son zombies y sueltan botellas! Hay que mirar la sombra en el agua.' },
      { at: 23200, who: 'Don Olaya', dato: 13, t: 'Ese es Larcomar: un centro comercial metido dentro del acantilado. Abrió el 27 de noviembre de 1998.' },
      { at: 27800, who: 'Don Olaya', dato: 14, t: 'Por aquí está el Club Waikiki, de 1942. Lo fundó Carlos Dogny, el padre del surf peruano.' },
      { at: 29200, who: 'Dra. Quispe', dato: 15, t: 'Todo esto es la bahía de Miraflores: unos 27 kilómetros de costa, de Punta La Chira a La Punta. En lo más hondo tiene unos 20 metros.' },
      { at: 30600, who: 'Dra. Quispe', dato: 16, t: 'Esa isla grande es San Lorenzo, la más grande del Perú. El islote de al lado es El Frontón, un ex penal en ruinas.' },
      { at: 32000, who: 'Dra. Quispe', dato: 17, t: 'San Isidro también tiene mar: la Playa San Isidro, en la Costa Verde. ¡Ahí te espero con Don Lucho!' },
      { at: 33400, who: 'Don Olaya', dato: 18, t: 'Más allá, frente al Callao, están las islas Palomino, con miles de lobos marinos. ¡Saluda a los primos!' },
      { at: 34900, who: 'Alexander', t: '¡Ahí están! ¡La lancha del Capitán!' }
    ],
    // los jefes (globo de radio, no para el juego)
    jefe: [
      ['Capitán Panzaeburro', '¡Jo, jo! ¿Hasta aquí me sigues, chalaquito? ¡Estas neveras ahora son del Capitán Panzaeburro!'],
      ['Contramaestre Garúa', '¡Capitán, trae una paloma! ¡Y un cañoncito!'],
      ['Alexander', '¡Devuelvan esas neveras! ¡Son la cura de todo Lima!']
    ],
    grito: {
      canon: ['Capitán Panzaeburro', '¡FUEGO A DISCRECIÓN!'],
      embiste: ['Capitán Panzaeburro', '¡A TODA MÁQUINA! ¡Te paso por encima!'],
      barriles: ['Contramaestre Garúa', '¡Barriles al agua!'],
      loro: ['Capitán Panzaeburro', '¡Ataca, Lorenzo! ¡Pícale la vista!'],
      abordaje: ['Contramaestre Garúa', '¡AL ABORDAJE!'],
      fuera: ['Contramaestre Garúa', '¡Aaay! ¡Me mojé… más!'],
      enojo: ['Capitán Panzaeburro', '¡Garúa, no me dejes solo! ¡Grrr!']
    },
    // vencidos (caja de diálogo)
    fin: [
      ['Capitán Panzaeburro', '¡Mi lancha! ¡Mi cañón! ¡Mi sombrero!'],
      ['Capitán Panzaeburro', '¡Volveré, chalaquito!'],
      ['Contramaestre Garúa', 'Me rindo, me rindo. Total, ya estaba mojada.'],
      ['Alexander', '¡Las neveras! Todavía están frías. Titina, ¡las recuperamos!'],
      ['Dra. Quispe', '¡Bien, Alexander! Llévalas a la Playa San Isidro. Ya estamos llegando.']
    ],
    // la vuelta a la ciudad: Playa San Isidro (caja de diálogo sobre la escena)
    cine: [
      ['Dra. Quispe', 'Alexander, ¡las neveras! Las muestras siguen frías. ¡Eres un achorado!'],
      ['Don Lucho', 'Subimos con la torre al Morro, causa, pero los piratas dejaron el laboratorio patas arriba.'],
      ['Dra. Quispe', 'El laboratorio del Morro quedó destrozado. Necesitamos luz y frío de verdad: arriba, en San Isidro, los edificios tienen grupos electrógenos.'],
      ['Dra. Quispe', 'Y otra cosa. Ya probé el primer frasco en seis pacientes. Les devuelve el sueño… pero no cierran los ojos. Tienen miedo. El único que durmió fue Don Lucho.'],
      ['Don Lucho', 'Porque a mí me tocaron una canción, doctora. No es ciencia: es sueño, pues.'],
      ['Dra. Quispe', 'Entonces a toda la ciudad hay que tocarle una. Eso no lo hace un laboratorio.'],
      ['Alexander', 'No. Eso lo hace un concierto.'],
      ['Alexander', 'Primero la luz. A San Isidro. Titina, ¡arriba!'],
      ['Don Lucho', '¡Suban a la combi! ¡Al fondo hay sitio!']
    ],
    // pistas de la cura (DIARIO): id, título, texto
    cura19: ['cura-19', 'Las neveras, recuperadas', 'En la bahía de Miraflores, la Contramaestre Garúa se rindió y el Capitán Panzaeburro se tiró al agua: las neveras con las muestras siguen frías.'],
    cura20: ['cura-20', 'Luz y frío en San Isidro', 'La Dra. Quispe, en la Playa San Isidro: «El laboratorio del Morro quedó destrozado. Necesitamos luz y frío de verdad: arriba, en San Isidro, los edificios tienen grupos electrógenos.»'],
    // avisos cortos
    aviso: {
      cp: 'PUNTO DE CONTROL',
      porAhiNo: '¡POR AHÍ NO, CAUSA!',
      bajos: '¡BAJOS! LA LANCHA SE ARRASTRA',
      roca: '¡ROCA!',
      ola: '¡OLA! ¡A VOLAR!',
      recalento: '¡SE RECALENTÓ EL CAÑÓN!',
      lobo: '¡ARF! A los lobos no se les dispara',
      red: '¡TE ENREDASTE!',
      casco: '+CASCO',
      botellas: '+BOTELLAS',
      turbo: '+TURBO',
      balas: '¡BALAS DE CAÑÓN! DISPARO DOBLE',
      sencillo: '+SENCILLO',
      sinBotellas: 'Sin botellas',
      abordaje: '¡SACÚDELA! A / D RÁPIDO',
      sacudida: '¡FUERA DE MI LANCHA!',
      loro: '¡DISPARA Y SE VA EL LORO!',
      neveras: '¡LAS NEVERAS!',
      corriente: '¡CORRIENTE!',
      dale: '¡DALE!',
      cura: 'DIARIO · pista de la cura'
    },
    // carteles de los tramos (toast al entrar)
    tramo: { bahia: 'BAHÍA DE CHORRILLOS', aguadulce: 'AGUA DULCE', barranco: 'ACANTILADOS DE BARRANCO', miraflores: 'MIRAFLORES', sanisidro: 'HACIA SAN ISIDRO', jefes: 'EL CAPITÁN PANZAEBURRO' },
    totalDatos: 18
  };
})();
