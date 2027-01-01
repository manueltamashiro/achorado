/* ACHORADO — js/engine/vidas.js → ACH.vidas: los vecinos como personas (HISTORIA.md «Las vidas»).
   En el menú de cada vecino hay una pregunta más: «¿Y USTED, CÓMO ESTÁ?». Lo que cuenta no es un dato del distrito: es lo suyo.
   En el barrio siguiente te llama por radio y te dice en qué quedó; cambia según lo que hiciste con el jefe de su barrio (cantarle o quitarle).
   Si vuelves a verlo, también te lo dice de frente. Los de San Isidro (no hay barrio después) lo cuentan en el epílogo del concierto.
     n barrio · j jefe del que depende ('' = depende de cómo te portaste en general) · a lo suyo · s cómo saluda por radio · c si cantaste · r si te llevaste lo suyo · e epílogo [cantaste, no]
   historia.data().vidas[id]: 1 = te contó · 2 = supiste en qué quedó.
   API: ACH.vidas = { V, opt(v, lista), cuenta(v, talk, luego), epilogo(d), estado(id) } */
(function () {
  'use strict';
  var ACH = window.ACH = window.ACH || {};
  var V = {
    tomas: { n: 'barranco', j: 'jaranon', q: 'DON TOMÁS',
      a: [['triste', '¿Yo? Mi hijo salió a pescar el martes, con mi bote. Yo le dije que el mar estaba bueno.'], ['serio', '¿Y estaba bueno?', 1], ['triste', 'Estaba precioso. Eso es lo peor. Remiendo la red para no mirar el horizonte, joven: así se me cansan los dedos y no los ojos.']],
      s: 'Joven, soy Tomás. El de las redes.',
      c: ['Anoche se acabó la jarana, despacito, y por fin se oyó el mar. Y atrás del mar, un motor. El mío.', 'Se había quedado afuera: con la bulla no sabía si en tierra había gente o lo otro. Come, y no me cuenta nada. Yo tampoco le pregunto.'],
      r: ['En la peña sigue cantando uno solo, ronco. Mi hijo lo oye desde afuera, y no entra.', 'De noche le hago señas con la linterna. A veces me contesta.'] },
    rosa: { n: 'barranco', j: 'jaranon', q: 'DOÑA ROSA',
      a: [['serio', '¿Cómo voy a estar, caserito? Parada. Si me siento, pienso.'], ['triste', 'Mi hermana Delia y yo teníamos esta carretilla a medias. Nos peleamos por una receta. Ocho años sin hablarnos, y vive a dos cuadras.'], ['habla', '¿Y ya fue a tocarle la puerta?', 1], ['triste', 'Eso mismo me pregunta el carbón, todas las noches.']],
      s: 'Caserito, soy Rosa. La de los anticuchos.',
      c: ['Me contaron que a Don Jaranón le cantaste en vez de rematarlo. Y yo, que ni un buenas tardes… Fui. Le toqué a la Delia.', 'Me abrió con la espumadera en la mano. Que mi ají estaba mal, me dijo. Y tenía razón. Ocho años, caserito, y la condenada tenía razón.'],
      r: ['Don Jaranón sigue cantando solo, de madrugada. Da una pena, caserito. Esa noche no me animé a salir. Fui donde la Delia al día siguiente.', 'La puerta estaba abierta y la olla, prendida. Apagué la olla. Voy a probar su receta, a ver.'] },
    lucia: { n: 'barranco', j: 'jaranon', q: 'LUCÍA',
      a: [['habla', 'Soy profesora, ¿sabías? Los poemas son de noche. Tengo cuarenta exámenes sin corregir. El último día les dejé escribir sobre lo que quisieran.'], ['triste', 'Los llevo en la mochila. Corrijo uno por noche. No quiero llegar al último.']],
      s: '¿Se oye? Soy Lucía.',
      c: ['Llegué al último. Era de un chico que nunca hablaba en clase. Escribió tres páginas sobre la siesta de su abuelo.', 'Le puse veinte. Y me quedé dormida encima, con el lapicero en la mano. Se corrió toda la tinta.'],
      r: ['Jaranón canta toda la noche y nadie pega el ojo. Yo tampoco. Anoche corregí los que faltaban, de un tirón.', 'Les puse a todos la misma nota. No leí ni uno.'] },
    lucho: { n: 'barranco', j: 'jaranon', q: 'LUCHO, EL DE LA BARRA',
      a: [['habla', 'Sigo abriendo, compadre. Mi mujer dice que estoy loco. Bueno, decía. Se fue a ver a su mamá un día antes de que cerraran las pistas.'], ['triste', 'Todas las noches limpio dos vasos. Uno es el de ella.']],
      s: '¡Compadre! Lucho, el de la barra.',
      c: ['¿Te acuerdas del vaso? Lo usó. Llegó caminando por la playa, con los zapatos en la mano.', 'Dice que de lejos ya no se oía la jarana, y pensó: ahora sí, voy.'],
      r: ['Ya nadie viene a la barra. Jaranón canta solo toda la noche, y la gente cruza a la otra vereda.', 'Sigo con los dos vasos. El de ella lo lavo igual.'] },
    celedonio: { n: 'barranco', j: 'jaranon', q: 'DON CELEDONIO',
      a: [['triste', 'Me tiemblan las manos, compadre. No de miedo: de viejo. Hay días en que la guitarra no me reconoce.'], ['habla', 'Por eso te enseñé el landó. No era para pelear. Era para que alguien lo tuviera cuando yo ya no pueda.']],
      s: 'Te habla Celedonio, compadre.',
      c: ['Te conté que fui su guitarra treinta años. No te conté que nos peleamos. Por plata, compadre. Por un contrato en Lince.', 'Fui a verlo. Ronca en la mayor. Me senté a su lado y toqué despacito, con la mano que me queda.'],
      r: ['Voy todas las noches a la puerta de la peña. No entro. Él canta solo, sin su anillo, y siempre se pierde en la misma parte.', 'Era mi parte. Se la hago desde la vereda, bajito. Él cree que es el eco.'] },
    fray: { n: 'jesusmaria', j: 'caserita', q: 'FRAY TIMOTEO',
      a: [['triste', 'Rezo, hijo. Y me distraigo. En el tercer salón están mis chicos, del otro lado de la puerta. Golpean.'], ['triste', 'Les paso lista todas las mañanas. Treinta y dos. Ayer golpearon treinta y uno.']],
      s: 'Hijo, soy Timoteo. Del colegio.',
      c: ['En la feria la gente empezó a dormirse, y pensé: ¿y si abro? Les canté desde afuera. Golpearon hasta la mitad.', 'Abrí. Estaban en sus carpetas, con la cabeza en los brazos, como después del almuerzo. Treinta y dos. El que faltaba se había dormido primero.'],
      r: ['Me dijeron que lo de la feria ya había terminado, y pensé abrir la puerta del tercer salón. Primero fui a ver.', 'Doña Caserita sigue despierta, buscando su monedero entre los puestos. No abrí, hijo. Paso lista desde afuera.'] },
    etelvina: { n: 'jesusmaria', j: 'caserita', q: 'DOÑA ETELVINA',
      a: [['habla', '¿Yo? Bien, casero, bien. … No. Debo cuatro meses del puesto. La que me prestaba era Doña Caserita, la misma que está ahí atrás.'], ['triste', 'Nunca me cobró. Me decía: «mañana, Etelvina». Y ahora mañana no viene.']],
      s: '¡Casero! Etelvina, la de la fruta.',
      c: ['Fui a ver a Doña Caserita. Duerme con el mandil puesto. Le dejé en la mano lo del primer mes.', 'Ni abrió los ojos, casero. «Mañana, Etelvina», me dijo, dormida.'],
      r: ['Fui a pagarle a Doña Caserita. No me reconoció: anda buscando su monedero, puesto por puesto, toda la noche.', 'Le metí la plata en el bolsillo del mandil y se lo cosí. Que no se lo lleve nadie otra vez.'] },
    pancho: { n: 'jesusmaria', j: 'caserita', q: 'DON PANCHO',
      a: [['habla', 'Yo vendo cosas de gente que ya no está, joven. Siempre fue así. Pero antes no los conocía.'], ['triste', 'Mira este reloj. Es de mi vecino del 302. Todavía anda. No le puedo poner precio.']],
      s: 'Psst, joven. Pancho.',
      c: ['El del 302 se durmió en mi puesto. Sentado, contra las radios, como media feria.', 'Le puse su reloj en la muñeca, a la hora. Ronca con el segundero. No lo vendo, no insistas.'],
      r: ['Vendí el reloj. Tres soles. Pensé: si todo el mundo agarra lo ajeno, ¿por qué yo no?', 'A la media hora salí a buscar al que se lo vendí. Todavía lo ando buscando.'] },
    aurelio: { n: 'sanfelipe', j: 'guardia', q: 'DON AURELIO',
      a: [['triste', 'Ya casi no veo, muchacho. Te lo digo a ti, que no me conoces. A mi hija le digo que es el polvo.'], ['triste', 'Vive en la torre de enfrente. A las ocho prende y apaga la luz, para que yo sepa que está bien. Hace tres noches que no sé si no la prende… o si soy yo.']],
      s: 'Muchacho, soy Aurelio.',
      c: ['Subió gente de la clínica, de los que trabajaban con el doctor. Dicen que por fin durmió, y ahora atienden a los demás.', 'Catarata, me dijeron. Se opera. Y después: «señor, ahí enfrente están prendiendo y apagando una luz como locos».'],
      r: ['Le pedí a la portera que mire por mí a las ocho. Doña Gladys miró.', 'Me dijo: «sí, don Aurelio, la prendió». Pero se demoró mucho en contestarme.'] },
    gladys: { n: 'sanfelipe', j: 'guardia', q: 'DOÑA GLADYS',
      a: [['serio', 'Treinta años en esta puerta, joven. Sé a qué hora llega cada uno. La del 904 llega a las once y cuarto, de limpiar oficinas.'], ['triste', 'La sigo esperando. A las once y cuarto abro la puerta. Por si acaso.']],
      s: 'Portería, Torre 3.',
      c: ['Llegó la del 904, joven. Varios días tarde, pero a las once y cuarto. Cruzó por la clínica: dice que ahí ya se puede pasar.', 'Dice que una compañera le prestó para el pasaje. Una que habla todo el día de su hijo, el de la guitarra.'],
      r: ['Anoche a las once y cuarto abrí, como siempre. Entró alguien. No era la del 904.', 'Ahora pongo el seguro, joven. Es la primera vez en treinta años.'] },
    marisol: { n: 'sanfelipe', j: 'guardia', q: 'ENFERMERA MARISOL',
      a: [['serio', 'No duermo, joven. No por lo otro: porque no hay relevo. Usted sabe cómo empezó él, ¿no? Así.'], ['triste', 'Ayer me quedé mirando la caja de TRASNOCHE de la estación. Dos minutos. Los conté.']],
      s: 'Joven, le habla la enfermera Marisol.',
      c: ['Le tomé el pulso al doctor: cincuenta y dos, dormido. Veintidós días, y por fin un número bonito.', 'Después me eché en la camilla de al lado. Nueve horas. La caja la boté.'],
      r: ['El doctor sigue en el patio, llamando a «siguiente». Le vaciaron el maletín. Ya no tiene ni con qué tomar el pulso.', 'Me quedé yo sola de turno. No se preocupe. Tengo con qué aguantar.'] },
    celestino: { n: 'pueblolibre', j: 'tinajon', q: 'DON CELESTINO',
      a: [['habla', 'Yo toco la campana a las seis, muchacho. Nadie viene. La toco igual, porque si no, ¿quién sabe que son las seis?'], ['triste', 'Te digo algo feo: a veces la toco para que me griten. Lo que sea.']],
      s: 'Celestino, de la iglesia.',
      c: ['Hoy toqué a las seis y alguien me contestó, desde la taberna. Con una copa y una cucharita: tin, tin, tin.', 'Era uno que se quedó cuidando a tu compadre dormido. Mañana toco a las siete también, a ver.'],
      r: ['Toqué a las seis. Vinieron. Muchos.', 'Ya no toco. Ahora nadie sabe qué hora es, muchacho.'] },
    rosapl: { n: 'pueblolibre', j: 'tinajon', q: 'DOÑA ROSA',
      a: [['feliz', 'Yo vivo sola, hijito, pero pongo dos platos. No es por mi viejito, que se fue hace años. Es por si toca alguien.'], ['feliz', 'Tú eres el primero que tocó. ¿Ya comiste?']],
      s: 'Hijito, soy Rosa. La de la plaza.',
      c: ['Desde que se durmió el de la taberna la gente sale. Tuve que sacar la mesa a la calle: dos platos no alcanzaban.', 'El del segundo sitio dice que era mozo. No me deja levantar ni un plato, el sinvergüenza.'],
      r: ['Tocaron. Abrí con los dos platos servidos, qué contenta. Se llevaron los platos.', 'Está bien, hijito. Tendrían hambre. Pero ya no abro.'] },
    mariela: { n: 'pueblolibre', j: 'tinajon', q: 'MARIELA',
      a: [['habla', '¿Sabes qué extraño? Que alguien me pida algo fácil. Una cerveza. La cuenta. El señor del patio me pedía «la última» todas las noches.'], ['triste', 'Y yo se la servía, porque dejaba propina. ¿Eso me hace mala? No me contestes rápido.']],
      s: 'Mariela, de la Queirolo.',
      c: ['Le puse agua al compadre, al lado. Para cuando despierte. Un vaso grande.', 'Y un papelito: «la casa cierra a las once». Se lo debí escribir hace años.'],
      r: ['El compadre sigue sirviendo, con la caja abierta y vacía al lado. Anoche me sirvió a mí. Me senté.', 'Me dijo «la última», y me la tomé. No sé si te estoy reclamando a ti, joven, o a mí.'] },
    norma: { n: 'loreto', j: 'general', q: 'LA AUXILIAR NORMA',
      a: [['serio', '¡Qué pregunta es esa! … Nadie me la hace, jovencito. Estoy mal. El último día le grité a un niño. Por correr.'], ['triste', 'Tenía que correr. Y yo lo formé.']],
      s: 'Jovencito. Norma, del colegio.',
      c: ['Cuando el General se durmió, la fila se deshizo sola. Y del depósito de pelotas salió el que corría. Con otros cuatro.', 'Les dije que salgan sin formarse. Como sea. Corriendo.'],
      r: ['El General sigue en la puerta, sin medallas, gritando «¡alto!». Y los soldados, dando vueltas al colegio. Es peor que antes.', 'Oigo botar una pelota en el depósito. No sé quién la bota. Todavía no abro.'] },
    teofilo: { n: 'loreto', j: 'general', q: 'DON TEÓFILO',
      a: [['habla', 'La bota izquierda que vendo, joven… La derecha la tiene mi hijo. Es cabo del cuartel.'], ['triste', 'Me la trajo un soldado para vender. No le pregunté de quién era. Le pregunté cuánto.']],
      s: 'Psst, joven. Teófilo.',
      c: ['El General se durmió y los del cuartel se fueron a sus casas. Llegó uno cojeando, con una sola bota.', 'Le dije: «tengo la otra, cabo, se la dejo a buen precio». Se rió. Hace un año que no lo oía reírse.'],
      r: ['Ya tengo las dos botas.', 'No las vendo.'] },
    charo: { n: 'loreto', j: 'general', q: 'DOÑA CHARO',
      a: [['habla', 'Yo fuerte, casero, fuerte. … Es que prendo la licuadora para no oír. Mi mamá está arriba, en su cama. No la mordieron: se fue solita, la primera noche.'], ['triste', 'No tuve a quién llamar. ¿A quién se llama ahora?']],
      s: 'Casero, soy Charo. La de los jugos.',
      c: ['Cuando el General se durmió, bajaron dos soldaditos que se le habían escondido. Les conté de mi mamá.', 'Se sacaron la gorra. La cargamos entre todos. Uno sabía una oración. La calle estaba tan calladita que se oyó entera.'],
      r: ['La enterré yo, en el jardín de la avenida. De noche, con la luz del celular en la boca.', 'No había nadie más. Pero la licuadora ya la apagué.'] },
    fermin: { n: 'lince', j: 'caseritamayor', q: 'DON FERMÍN',
      a: [['habla', 'Mal, joven, para qué le miento. Los jueves jugábamos casino cuatro viejos. Sigo barajando para cuatro.'], ['triste', 'A Rubén lo vi pasar ayer. No me reconoció. Siempre hacía trampa, el desgraciado. Le guardé su mano.']],
      s: 'Joven, soy Fermín.',
      c: ['Se durmió la madrina del mercado, y atrás de ella se fueron durmiendo todos, como fichas. Rubén, en mi vereda.', 'Le puse sus cartas en la mano. Ganaba él, joven. Por una vez, sin trampa.'],
      r: ['Guardé la baraja. La madrina del mercado nos fiaba el café a los cuatro, y me contaron cómo la dejaron.', 'Hay cosas que entre vecinos no se hacen. Buen viaje.'] },
    nelly: { n: 'lince', j: 'caseritamayor', q: 'LA CASERA NELLY',
      a: [['habla', 'Ay, casero. Mi hija se fue a Italia hace tres años. Me llama los domingos. Ya no sé cuándo es domingo.'], ['triste', 'Por eso no me muevo de aquí: en mi puesto agarra señal. No quiero que suene y no haya nadie.']],
      s: 'Casero, soy Nelly. Del mercado.',
      c: ['El mercado está calladito desde que se durmió la madrina, así que lo oí clarito. ¡Sonó! Se cortó a los diez segundos, pero sonó.', 'Ella gritaba «¡mamá!» y yo gritaba «¡ya almorcé!». Me salió eso, casero. Ya almorcé. Tú crees.'],
      r: ['Sonó el teléfono. Había gente rebuscando en los puestos, y si contestaba me oían.', 'Lo dejé sonar. Once veces. Las conté.'] },
    donchalo: { n: 'lince', j: 'caseritamayor', q: 'DON CHALO',
      a: [['habla', '¿La verdad, causa? Cocino para diez y boto para nueve. No sé cocinar para uno. Nunca aprendí.'], ['triste', 'Mi señora ponía la mesa. Yo ni sabía cuántos éramos. Ella contaba.']],
      s: '¡Causa! Te habla Chalo.',
      c: ['Fui a dejarle su seco a La Caserita Mayor, por si despierta con hambre. Y ahí estaban sus ahijadas. Las vivas.', 'Conté, causa. Yo conté. Éramos catorce. Faltó olla.'],
      r: ['Aprendí a cocinar para uno. Media taza de arroz.', 'Queda feo. La olla suena a hueco.'] },
    pamela: { n: 'lince', j: 'caseritamayor', q: 'LA SEÑORITA PAMELA',
      a: [['sorpresa', '¿Ese trámite es para mí? … Ay. Es que yo firmé el permiso, señor. El de la feria nocturna. «Hasta que el público lo requiera».'], ['triste', 'Ella vino a pedir que cerráramos a las diez. Le dije que le faltaba un sello.']],
      s: 'Municipalidad, le habla Pamela.',
      c: ['Salió la ordenanza. La escribí yo, la firmé yo y la sellé yo, porque no hay nadie más.', 'Artículo único: todos los puestos cierran a las diez. Le dejé una copia a la señora, debajo de la mano.'],
      r: ['Vino una ahijada a poner una denuncia. Robo a una señora enferma.', 'Me preguntó si yo tenía la descripción del sospechoso. Le dije que no. No me haga mentir otra vez, joven.'] },
    kenji: { n: 'lince', j: 'invicto', q: 'KENJI',
      a: [['habla', 'Yo le gané una vez al Invicto, ¿sabías? En primaria. Y se quedó practicando en el recreo. Todos los recreos.'], ['triste', 'Yo pensé que era por el juego. Era para que yo le volviera a hablar.']],
      s: 'Causa, soy Kenji.',
      c: ['Subí. Está dormido en la silla, con el mando en la barriga. Le puse pausa.', 'Agarré el otro mando y me senté. Cuando despierte quiero estar ahí. Jugador dos.'],
      r: ['Subí. Sigue jugando contra nadie. Se le acabaron las vidas: «¿CONTINUAR? 9, 8, 7…»', 'Se buscó una moneda en el bolsillo. Él siempre tenía monedas. ¿Tú sabes algo de eso?'] },
    maruja: { n: 'lince', j: 'invicto', q: 'DOÑA MARUJA',
      a: [['habla', 'Yo riego, hijito. Mi esposo corría aquí todas las mañanas. Ocho vueltas. Ahora da más.'], ['triste', 'Cuando pasa le mojo los pies. Antes se molestaba. Ahora le digo la hora, y sigue de largo.']],
      s: 'Hijito, soy Maruja. La que riega.',
      c: ['Ayer pasó más lento. Y más lento. Y se sentó en la banca, como cuando le ganaba el sol.', 'Le saqué las zapatillas. Me quedé con sus pies en la falda hasta que oscureció.'],
      r: ['Sigue corriendo. Ya no tiene suelas.', 'Le dejo agua en la banca. Hoy el vaso estaba vacío. Pudo ser un pájaro.'] },
    fortunata: { n: 'galeon', j: '', q: 'DOÑA FORTUNATA',
      a: [['feliz', 'Bien, hijito. Bueno. Hoy cumplo setenta. No se lo he dicho a nadie, porque ¿a quién?'], ['feliz', 'Feliz día, doña Fortunata.', 1], ['triste', 'Ay. … Ya. Ya está. Ya tuve cumpleaños.']],
      s: 'Hijito, soy Fortunata.',
      c: ['Subió Olaya del muelle con un pejerrey y una vela. Era vela de apagón, así de gorda.', 'La soplamos igual. Pedí por ti. Dicen que no se cuenta, pero ya te lo conté.'],
      r: ['En el malecón hablan de uno con guitarra que va de barrio en barrio y le quita sus cosas a los que no se pueden defender.', 'Yo les dije que no eras tú. Que el que yo conocí me deseó feliz día. ¿No eras tú, no?'] },
    olaya: { n: 'galeon', j: '', q: 'DON OLAYA',
      a: [['habla', 'El mar está raro, hermano, y yo también. Mi papá me enseñó a no salir con miedo. No me enseñó a quedarme con miedo.'], ['triste', 'Veo botes amanecer vacíos. Los remolco y los amarro en su sitio. Por si vuelven los dueños.']],
      s: 'Hermano, soy Olaya.',
      c: ['Ya volvieron dos dueños. Uno me abrazó. El otro me reclamó, que le amarré mal el nudo.', 'Nos quedamos discutiendo del nudo hasta la noche. Qué lindo, hermano. Discutir de un nudo.'],
      r: ['Vino el dueño de uno de los botes. No me dio las gracias. Me preguntó cuánto me debía.', 'Le dije que nada, y no me creyó. Se pasó la noche revisando qué le faltaba.'] },
    cocinerogn: { n: 'galeon', j: '', q: 'EL COCINERO',
      a: [['triste', '¿Yo? Culpable, grumete. La última noche me pidieron café y les di de esas latas, porque era más rápido.'], ['triste', 'Me encerraron, sí. Pero yo también sostuve la puerta, desde adentro.']],
      s: '¡Grumete! El cocinero.',
      c: ['Me quedé en el barco. Se van durmiendo en las hamacas, uno por uno, con el oleaje.', 'Les hice su sopa. Espesa. Se enfría, la caliento, se enfría, la caliento. Tengo tiempo.'],
      r: ['Boté las latas al mar. Cuarenta cajas. Amanecieron los peces dando vueltas, sin parar.', 'Hasta a los peces, grumete.'] },
    valeria: { n: 'sanisidro', j: 'ceo', q: 'VALERIA',
      a: [['habla', 'Mal, gracias. Yo hice el Excel, ¿sabes? «Horas productivas ganadas por lata». Me dieron un bono.'], ['triste', 'Con el bono me compré una cama. No la he usado.']],
      e: ['Publicó el Excel completo. En la última celda puso: «horas de sueño que debemos». No le alcanzaron los dígitos.', 'Mandó el Excel a todos los correos que tenía. Rebotaron casi todos. Lo sigue actualizando.'] },
    julian: { n: 'sanisidro', j: 'ceo', q: 'DON JULIÁN',
      a: [['habla', 'Tengo un olivo enfermo, hijo. Ese, el torcido. Siglos parado, y le tocó enfermarse conmigo.'], ['triste', 'Mi hija Rocío me guardó sitio en la camioneta. Le dije «los alcanzo». Uno dice cosas.']],
      e: ['El olivo torcido no se salvó. Plantó una rama al lado y se fue con Rocío. Vuelve los domingos, a regarla.', 'Sigue regando el olivo torcido. Rocío lo llama todos los días. Él le dice que los alcanza.'] },
    eusebio: { n: 'sanisidro', j: 'ceo', q: 'DON EUSEBIO',
      a: [['habla', '¿Yo? Como la huaca: con cosas enterradas. Tengo un hermano al que no le hablo. Vendió la casa de mamá para que hicieran un edificio.'], ['triste', 'Trabaja en esa torre. Piso veinte. De noche cuento las ventanas.']],
      e: ['Su hermano bajó del piso veinte. Se sentaron al pie de la huaca, sin hablar. Fue la conversación más larga que han tenido.', 'No reconoció a su hermano entre los que bajaron de la torre. Su hermano sí lo reconoció, y siguió de largo.'] },
    carmela: { n: 'sanisidro', j: 'ceo', q: 'CARMELA',
      a: [['habla', 'Doce años cargándole los palos. Nunca me preguntó cómo me llamo. Me dice «hierro siete».'], ['picaro', '¿Sabes qué es lo peor? Que juego mejor que él. Y nunca se lo dije.']],
      e: ['Juega en el Golf los sábados. Carga sus propios palos. En la tarjeta escribe su nombre completo.', 'Vendió los palos de don Maximiliano. Se quedó con uno: el hierro siete.'] }
  };
  var SIG = { barranco: 'jesusmaria', jesusmaria: 'sanfelipe', sanfelipe: 'pueblolibre', pueblolibre: 'loreto', loreto: 'lince', lince: 'galeon', galeon: 'sanisidro' };
  function H() { return ACH.historia ? ACH.historia.data() : null; }
  function estado(id) { var d = H(); return (d && d.vidas && d.vidas[id]) || 0; }
  function pon(id, n) { var d = H(); if (!d || (d.vidas[id] || 0) >= n) return false; d.vidas[id] = n; ACH.historia.save(); return true; }
  // 1 cantaste · -1 te llevaste lo suyo (pagar la deuda no lo borra) · 0 todavía no se sabe
  function signo(v) { var d = H(); if (!d) return 0; if (v.j) return d.perdon[v.j] || 0; return ACH.historia.perdonados() >= ACH.historia.duros() ? 1 : -1; }
  function xp(n) { try { ACH.hab.addXP(n, true); } catch (e) { /* nada */ } }
  // la opción del menú: va después de «cuéntame»
  function opt(v, o) { if (!V[v.id] || !ACH.historia) return o; o.splice(Math.min(o.length, 1 + o.map(function (x) { return x.k; }).indexOf('cuenta')), 0, { k: 'vida', t: '¿Y USTED, CÓMO ESTÁ?', s: estado(v.id) ? 'TE LO CONTÓ' : '' }); return o; }
  function cuenta(v, talk, luego) {
    var W = V[v.id], s = W.c && W.j && estado(v.id) ? signo(W) : 0,   // primero lo suyo; en qué quedó, a la siguiente
       L = s ? (s > 0 ? W.c : W.r).map(function (t) { return { quien: v.id, nombre: v.name, cara: s > 0 ? 'feliz' : 'triste', texto: t }; })
      : W.a.map(function (x) { return x[2] ? { quien: 'alexander', cara: x[0], texto: x[1] } : { quien: v.id, nombre: v.name, cara: x[0], texto: x[1] }; });
    talk(L, function () { if (pon(v.id, s ? 2 : 1)) { xp(s ? 10 : 5); if (!s && ACH.objetivo && ACH.objetivo.diario) { try { ACH.objetivo.diario('vida-' + v.id, W.q, W.a[W.a.length - 1][2] ? W.a[0][1] : W.a[W.a.length - 1][1], { quiet: true }); } catch (e) { /* nada */ } } } if (luego) luego(); });
  }
  // por radio, en el barrio siguiente
  var N = {};
  if (ACH.radio) Object.keys(V).forEach(function (id) {
    var v = V[id], sig = SIG[v.n]; if (!v.c || !sig) return; var t = 110 + 35 * (N[sig] = (N[sig] || 0) + 1);
    [1, -1].forEach(function (s) { ACH.radio.extra(sig, [t, 'vecino', [v.s].concat(s > 0 ? v.c : v.r), function () { return estado(id) === 1 && signo(v) === s; }, v.q, 'radio', function () { if (pon(id, 2)) xp(10); }]); });
  });
  function epilogo(d) { var o = [], si = d.perdon.ceo === 1; Object.keys(V).forEach(function (id) { if (V[id].e && d.vidas && d.vidas[id]) o.push([V[id].q, V[id].e[si ? 0 : 1], si, 'vecinos']); }); return o; }
  ACH.vidas = { V: V, opt: opt, cuenta: cuenta, epilogo: epilogo, estado: estado, SIG: SIG };
})();
