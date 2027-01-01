/* ACHORADO — js/engine/encargos-datos.js: los encargos, uno por uno (motor: encargos.js; HISTORIA.md «Encargos»).
   Línea: ['cara', 'texto'] habla quien pide · ['A', cara, texto] Alexander · ['T', cara, texto] Titina · ['-', texto] sin nadie · [quién, cara, texto, NOMBRE] otra persona.
   Gente inventada. El vals es el de la partitura del juego, también inventado. */
(function () {
  'use strict';
  var ACH = window.ACH = window.ACH || {};
  var L = [
    /* ---- Miraflores: el hombre que hizo la guitarra ---- */
    { id: 'clavijas', nivel: 'miraflores', barrio: 'Miraflores', quien: 'oscar', nombre: 'DON ÓSCAR', titulo: 'Las tres clavijas', tipo: 'traer', n: 3, cosa: 'Clavijas', dib: 'clavija', cuidan: 2, rec: 'puaJulia', xp: 50,
      at: ['rotonda', -70, 26], puestos: [['juegosChicos', 40, 30], ['iglesia', -70, 40], ['catpark', 20, 60], ['mercado', 30, 20]],
      look: { H: 26, skin: '#b98a68', hair: { s: 'cana', c: '#d8d4cc' }, top: '#6a5a44', slv: 'long', deco: 'apron', apron: '#a8824e', bot: '#3a3a48', shoe: '#2a2228', mustache: true, hunch: 1 },
      llama: 'Oiga. Esa guitarra. ¿De dónde la sacó?', hacer: 'Busca las clavijas', vuelve: 'Llévaselas a Don Óscar', si: 'Yo se las busco, don', subSi: 'Tres clavijas, perdidas en el parque',
      apunte: 'Don Óscar hizo mi guitarra. Se le perdieron tres clavijas en el parque, y sin ellas no puede terminar la última que le falta.',
      oferta: [['sorpresa', 'Espere. Esa guitarra. Póngala a la luz.'], ['serio', 'Color miel, tapa de pino, el puente un poquito chueco. El puente lo pegué yo, resfriado. Esa la hice yo.'], ['A', 'sorpresa', '¿Usted? A mí me la compró mi mamá.'],
        ['habla', 'Óscar, para servirle. Me falta terminar una sola y cierro el taller. Pero se metieron, rompieron todo, y se llevaron las clavijas. Por brillosas, creo yo. Deben estar tiradas por el parque.'], ['A', 'serio', '(Le tiemblan las manos. No de viejo: de sueño.)']],
      va: [['feliz', 'Son tres. Chiquitas, doradas. Yo aquí lo espero, lijando.']], falta: [['habla', 'Tres, joven. Con dos no afina.']],
      alTraer: [null, [['A', 'habla', 'Dos. Con esto ya sería un ukelele triste.'], ['T', 'feliz', 'Grrú.']]],
      fin: [['feliz', 'Las tres. Mire usted. …Venga, le voy a enseñar una cosa.'], ['-', '(Un cuaderno de cuentas. En una página dice ZOILA, con letra de imprenta, y abajo una fila larga de rayitas.)'], ['A', 'triste', 'Esa es mi mamá.'],
        ['habla', 'Venía los viernes, con el uniforme. Cinco soles, ocho soles. Una vez trajo dos, en monedas, y me pidió disculpas.'], ['habla', 'Nunca me pidió rebaja. Siempre preguntaba lo mismo: «¿y ya suena?».'], ['A', 'triste', '¿Y usted qué le decía?'],
        ['serio', 'La verdad. Que una guitarra no suena cuando está terminada. Suena cuando alguien la toca de noche, y en el cuarto de al lado hay otra persona que no se queja.'], ['feliz', 'Tome. Es de hueso. Con esta probé la suya, el día que ella se la llevó.']],
      despues: [['habla', 'Vaya, joven. Y toque despacio, que el puente está chueco.']], cierre: 'Le llevé las tres clavijas. En su cuaderno estaba mi mamá: dos años de viernes, en monedas.',
      epi: ['Terminó la última guitarra. Está en la vitrina, sin precio.'] },

    /* ---- Jesús María: el que se hacía el muerto ---- */
    { id: 'nico', nivel: 'jesusmaria', barrio: 'Jesús María', quien: 'nico', nombre: 'NICO', titulo: 'El que se hacía el muerto', tipo: 'escolta', rec: 'lucecita', xp: 55, escondido: true, tipos: ['caminante', 'caminante'],
      at: ['comida', 40, 34], meta: ['fray', 26, 12],
      look: { H: 19, skin: '#a8724e', hair: { s: 'corto', c: '#1c1a22' }, top: '#3a7ac0', slv: 'short', bot: '#4a4a5a', shoe: '#f04a5a' },
      llama: 'Uuuh… uuuh… soy un muerto… sigue caminando…', hacer: 'Llévalo donde Fray Timoteo', vuelve: 'Llévalo donde Fray Timoteo', si: 'Te llevo. Camina donde yo camine', subSi: 'Hasta el colegio, con Fray Timoteo', no: 'Quédate ahí, ya vuelvo',
      apunte: 'Nico tiene ocho años y lleva dos días haciéndose el muerto. Hay que llevarlo al colegio, donde Fray Timoteo.',
      oferta: [['serio', 'Uuuh. Uuuh.'], ['A', 'picaro', 'Oye. Los muertos no usan zapatillas con luces.'], ['sorpresa', '¡Shhh! Así no me hacen nada. Arrastro un pie, pongo la boca chueca, y pasan de largo. Llevo dos días.'],
        ['A', 'serio', '¿Dos días? ¿Con quién estás?'], ['triste', 'Con nadie. Mi mamá me dijo «no te muevas de aquí». Y no me moví.'], ['habla', 'El padre del colegio la conoce. Solo no voy. Me da miedo. Acompañado también, pero menos.']],
      va: [['habla', 'Ya. Pero si viene uno, yo me agacho. Tú pega.']], falta: [['sorpresa', '¿Ya se fueron?']],
      fin: [['fray', 'sorpresa', '¡Nicolás! Dos días rezando por ti, muchacho. Tu mamá está adentro, con los heridos.', 'FRAY TIMOTEO'], ['feliz', 'Me hice el muerto, padre. Me salió bien.'], ['fray', 'feliz', 'Ya lo creo. Ya puedes dejar de hacerlo.', 'FRAY TIMOTEO'],
        ['serio', '¿Seguro?'], ['A', 'feliz', 'Seguro. Ya pasó.'], ['-', '(Nico se queda parado un rato. Después se le arruga la cara, y por fin llora como lo que es: un chico de ocho años.)'], ['triste', 'Toma. Es la lucecita de mi zapatilla. La otra me la quedo yo.']],
      despues: [['feliz', 'Mi mamá dice que ronco. ¡Mentira!']], cierre: 'Lo llevé donde su mamá. Me regaló la lucecita de una zapatilla.',
      epi: ['Volvió al colegio. En el recreo todos quieren que enseñe a hacerse el muerto.'] },

    /* ---- San Felipe: la hija de Doña Caserita ---- */
    { id: 'yesenia', nivel: 'sanfelipe', barrio: 'Residencial San Felipe', quien: 'yesenia', nombre: 'YESENIA', titulo: 'Una venta más', tipo: 'habla', rec: 'trenza', xp: 45,
      at: ['jardin', 0, 20], look: { H: 25, skin: '#a8724e', hair: { s: 'trenzas', c: '#1c1a22' }, top: '#e8e0d0', slv: 'long', bot: '#3a4a6a', shoe: '#2a2228' },
      llama: '¡Joven! ¿Usted viene de la feria?', hacer: 'Habla con Yesenia', vuelve: '', apunte: '',
      oferta: [['habla', 'Usted viene de la feria, ¿no? Se le nota. Huele a mandarina.'], ['triste', 'Mi mamá vende en el patio de carga. Doña Caserita, le dicen. Yo vine a la clínica a buscarle un doctor, y después cerraron las puertas.'], ['habla', '¿La vio? ¿Está bien?'], ['A', 'serio', '(Tiene las mismas manos. Está esperando que le diga que sí.)']],
      ops: function (h) {
        var si = h.perdon('caserita') !== -1;
        return [{ id: 'verdad', t: 'Decirle la verdad', sub: si ? 'Que se durmió, y cómo' : 'Que peleaste con ella, y cómo terminó', da: 'si',   // si la dejaste despierta, sigue despierta: la verdad no la duerme, pero cambia cómo queda al final (concierto/textos.js)
          lineas: si ? [['A', 'triste', 'La vi. Ya no era ella, Yesenia. Estaba despierta hace semanas.'], ['A', 'habla', 'Le compré la última fruta. Le canté, y se durmió en su puesto. Dijo: «el último y me voy».'], ['risa', '¿Eso dijo? …Toda mi vida dijo eso. «Una venta más y nos vamos».'], ['triste', 'Entonces sí se fue. Por fin cerró.'], ['habla', 'Tenga. Con esta cinta me hacía la trenza. Cuando usted termine, voy a ir a despertarla yo.']]
            : [['A', 'triste', 'La vi. Peleamos. Gané yo, y me llevé la plata del puesto.'], ['serio', '…'], ['A', 'triste', 'No le canté. Pude, y no le canté. Sigue ahí, despierta.'], ['triste', 'Gracias por no mentirme.'], ['A', 'serio', 'Cuando tenga la cura, la primera es ella. Antes que nadie. Te lo prometo.'], ['habla', 'Entonces llévese esto, para que no se le olvide. Con esta cinta me hacía la trenza.']] },
        { id: 'mentira', t: 'Decirle que está bien', sub: 'Que siga esperando tranquila', tono: 'no', da: 'no', lineas: [['A', 'feliz', 'Está bien. Vendiendo, como siempre.'], ['feliz', 'Ah. Qué bueno.'], ['-', '(Le mira las manos a Alexander. Las mangas. La guitarra rajada.)'], ['serio', 'Gracias, joven. De todas maneras.']] }]; },
      despues: [['habla', 'Una venta más, y nos vamos. Así decía.']], despuesNo: [['serio', 'Vaya nomás, joven. Yo aquí espero.']],
      cierre: 'Le dije la verdad sobre su mamá. Me dio la cinta con que le hacía la trenza.', cierreNo: 'Le dije que su mamá estaba bien. No me creyó.',
      epi: ['Fue a la feria y se sentó junto a su mamá hasta que despertó.', 'Encontró a su mamá sola. Nadie le había avisado.'] },

    /* ---- San Felipe: la puerta de la Torre 4 ---- */
    { id: 'wilfredo', nivel: 'sanfelipe', barrio: 'Residencial San Felipe', quien: 'wilfredo', nombre: 'DON WILFREDO', titulo: 'La puerta de la Torre 4', tipo: 'defiende', seg: 32, rec: 'silbato', xp: 55, plata: 6,
      at: ['torre4', 0, 24], look: { H: 26, skin: '#9a6a48', hair: { s: 'corto', c: '#8c8680' }, top: '#4a5a7a', slv: 'long', deco: 'tie', shirt: '#4a5a7a', trim: '#2a3a5a', bot: '#2a3a5a', shoe: '#1c1a22', hat: { k: 'gorra', c: '#2a3a5a' }, mustache: true },
      llama: '¡Joven! ¡La puerta no cierra!', hacer: 'Cuida a Don Wilfredo', vuelve: 'Habla con Don Wilfredo', si: 'Trabe la puerta. Yo los aguanto', subSi: 'Medio minuto, sin dejarlo solo',
      apunte: 'Don Wilfredo esconde a doce vecinos en el sótano de la Torre 4. Necesita medio minuto para trabar la puerta.',
      oferta: [['serio', 'Hable bajito. Tengo a doce en el sótano.'], ['A', 'sorpresa', '¿Doce zombies?'], ['molesta', 'Doce vecinos, joven. La señora del 802, los mellizos, el doctor que no saluda. Todos.'], ['triste', 'Y la puerta no cierra. La presidenta de la torre mandó pedir la chapa hace tres años. Está en trámite.'], ['habla', 'Con un fierro la trabo. Medio minuto. Pero va a sonar, y me van a oír.']],
      va: [['serio', 'Cuando empiece a golpear, no se me vaya lejos.']], falta: [['serio', '¡Siga, siga, que ya entra!']],
      fin: [['risa', '¡Ya está! Esa no la abre ni el serenazgo.'], ['-', '(Del otro lado alguien toca tres veces, despacito. Don Wilfredo contesta tres veces.)'], ['habla', 'Treinta años en esta puerta. Me sé el nombre de todos, y creo que dos se saben el mío.'], ['A', 'feliz', 'Alexander. Ya somos tres.'], ['feliz', 'Lleve mi silbato. Yo aquí ya no puedo hacer bulla.']],
      despues: [['habla', 'Los doce, completos. El doctor ya saluda.']], cierre: 'Aguanté la puerta mientras la trababa. Los doce del sótano están vivos.',
      epi: ['Los doce del sótano hicieron una colecta. Ahora la chapa es nueva, y todos saben cómo se llama.'] },

    /* ---- Pueblo Libre: el ronquido ---- */
    { id: 'irma', nivel: 'pueblolibre', barrio: 'Pueblo Libre', quien: 'irma', nombre: 'DOÑA IRMA', titulo: 'El ronquido de Anselmo', tipo: 'canta', rec: 'copita', xp: 65, tipos: ['caminante'],
      at: ['sanmartin', -20, -8], look: { H: 25, skin: '#c49270', hair: { s: 'moño', c: '#d8d4cc' }, top: '#4a3a5a', slv: 'long', bot: '#3a3a48', skirt: { c: '#3a3040', len: 1.6 }, shoe: '#2a2228', hunch: 1 },
      par: { id: 'anselmo', look: { H: 26, skin: '#8a9a7c', hair: { s: 'cana', c: '#c8c4bc' }, top: '#7a6a4a', slv: 'long', bot: '#3a3a48', shoe: '#2a2228', hunch: 1, z: true } },
      llama: '¡No le pegue! ¡A él no, por favor!', hacer: 'Cántale a Don Anselmo: frase', vuelve: 'Habla con Doña Irma', si: 'Cantarle', subSi: 'Tres frases, a compás. Los otros también van a oír', mal: 'Don Anselmo gruñe. Otra vez, desde el principio de la frase',
      apunte: 'Don Anselmo no muerde a Doña Irma: vuelve a la esquina donde siempre la esperaba. Ella quiere que lo duerma.',
      oferta: [['sorpresa', 'No le pegue. Por favor. A él no.'], ['A', 'serio', 'Señora, aléjese, que eso muerde.'], ['serio', '«Eso» es Anselmo. Cuarenta y un años de casados.'], ['triste', 'Desde que está así camina hasta esta esquina y se para. Aquí me esperaba, cuando éramos enamorados. Todas las noches viene, y se queda mirando quién baja del micro.'],
        ['A', 'sorpresa', '¿Y no le hace nada?'], ['triste', 'Me mira. Yo creo que quiere acostarse, y no sabe cómo.'], ['habla', 'Usted tiene guitarra, joven.']],
      va: [['habla', 'Despacito, que es mañoso para dormir.']], falta: [['habla', 'Acérquese a él. Así, despacito.']],
      entre: [[['-', '(Don Anselmo ladea la cabeza. Atrás, en la calle, otros también la ladean.)'], ['sorpresa', 'Lo oyeron, joven. Vienen.']], [['-', '(Se le caen los hombros. Por primera vez cierra un ojo.)'], ['triste', 'Una más. Por favor, una más.']]],
      fin: [['-', '(Don Anselmo se sienta en el suelo, apoya la cabeza en la pierna de Doña Irma, y cierra los ojos.)'], ['triste', '…'], ['risa', 'Está roncando. ¿Lo oye? Cuarenta y un años quejándome de ese ronquido.'], ['A', 'feliz', '¿Y ahora?'], ['feliz', 'Ahora me voy a quejar otro poquito.'], ['habla', 'Lleve esta copita. Con ella brindamos en la boda. Había dos; la otra la rompió él, bailando.']],
      despues: [['habla', 'Shhh. Bájele la voz, que está durmiendo.']], cierre: 'Le canté a Don Anselmo el vals de mi abuela. Se durmió, y ronca.',
      epi: ['Anselmo despertó pidiendo desayuno. Ella lo dejó dormir diez minutos más.'] },

    /* ---- Calle Loreto: la que prende la radio ---- */
    { id: 'tania', nivel: 'loreto', barrio: 'Calle Loreto', quien: 'tania', nombre: 'TANIA', titulo: 'Que se escuche', tipo: 'prender', n: 3, cosa: 'Tableros', dib: 'tablero', rec: 'fusible', xp: 60, tipos: ['caminante'],
      at: ['parque', 20, 20], puestos: [['losa', 60, 20], ['caballo', 40, -60], ['loreto', -40, 40], ['sacos', 20, 20]],
      look: { H: 26, skin: '#9a6448', hair: { s: 'largo', c: '#1c1a22' }, top: '#e07a2a', slv: 'long', bot: '#2a2a34', shoe: '#5a4430', acc: [{ k: 'caja', c: '#3a3a44', hand: 'L' }] },
      llama: 'Oye, flaco, ¿sabes de electricidad?', hacer: 'Prende los tableros', vuelve: 'Vuelve donde Tania', si: 'Yo prendo los tableros', subSi: 'Son tres. Cada uno hace ruido al arrancar',
      apunte: 'Tania mantiene viva la radio por donde habla Don Lucho. Sin los tres tableros de la calle, mañana se apaga.',
      oferta: [['habla', '¿Tú eres el de la guitarra? ¿El que Don Lucho no deja de mencionar?'], ['A', 'sorpresa', '¿Conoces a Don Lucho?'], ['risa', 'No le conozco la cara. Le conozco la voz. La antena es mía: si él habla y tú lo escuchas, es porque yo estoy pegada a este cable.'],
        ['serio', 'Me quedan dos horas de batería. Después, silencio. Hay tres tableros en la calle que se pueden levantar. Pero cuando arrancan hacen un ruido que se oye en Chosica.'], ['A', 'picaro', 'O sea: prendo, y salgo corriendo.'], ['picaro', 'O prendes, y no sales corriendo. Tú eres el achorado.']],
      va: [['habla', 'Palanca arriba. Si chispea, es normal. Si canta, suéltala.']], falta: [['habla', 'Tres, flaco. Con dos solo agarro radio evangélica.']],
      alTraer: [null, [['A', 'habla', 'Dos. Falta uno y Don Lucho sigue dando lata.']]],
      fin: [['feliz', '¡Mira esa aguja! Ahora llego hasta Ancón.'], ['habla', '¿Sabes por qué sigo aquí? Porque la primera noche llamó una señora, y dijo: «no corte, señorita, que me acompaña». Y no corté.'], ['A', 'triste', '¿Quién era?'], ['serio', 'No dijo el nombre. Dijo que le dolían los pies.'],
        ['-', '(Alexander mira el cable un rato, y no dice nada.)'], ['habla', 'El día que tengas algo que tocar, avísame. Yo abro el micro, y que lo escuche todo Lima.'], ['feliz', 'Toma este fusible. Está quemado, pero aguantó conmigo desde el primer día.']],
      despues: [['habla', 'Anda, que se te oye. Yo no corto.']], cierre: 'Prendí los tres tableros. La antena de Tania llega hasta Ancón, y dijo que va a pasar mi concierto.',
      epi: ['Pasó el concierto entero por la radio. Se escuchó hasta en Ancón, y nadie llamó: estaban dormidos.'] },

    /* ---- Lince: el inhalador ---- */
    { id: 'beto', nivel: 'lince', barrio: 'Lince', quien: 'beto', nombre: 'BETO', titulo: 'Treinta segundos de aire', tipo: 'carrera', seg: 30, rec: 'trompo', xp: 50, tipos: ['caminante'],
      at: ['ccrisso', 0, 34], meta: ['muni', 0, 34], metaNpc: { id: 'abuela', look: { H: 24, skin: '#a8704e', hair: { s: 'moño', c: '#8c8680' }, top: '#7a8a5a', slv: 'long', bot: '#4a4a3a', skirt: { c: '#4a4a3a', len: 1.6 }, shoe: '#2a2228', hunch: 1 } },
      look: { H: 21, skin: '#a06a48', hair: { s: 'corto', c: '#1c1a22' }, top: '#4aa07a', slv: 'short', bot: '#3a3a5a', shoe: '#e8e8f0', hat: { k: 'gorra', c: '#d86a9a' } },
      llama: '¡Causa! ¿Tú corres rápido?', hacer: 'Llévale el inhalador a su abuela:', vuelve: '', si: 'Dámelo. Salgo ya', subSi: '30 segundos, derechito hasta la municipalidad', pierde: 'Se acabó el tiempo. Beto tiene otro inhalador: inténtalo de nuevo',
      apunte: 'La abuela de Beto está junto a la municipalidad, sin su inhalador. Él tiene el tobillo torcido.',
      oferta: [['sorpresa', '¿Corres rápido? Dime que corres rápido.'], ['A', 'serio', 'Cuando me persiguen, sí.'], ['triste', 'Mi abuela está por la municipalidad. Se adelantó, porque yo me torcí el pie. Y el inhalador lo tengo yo.'], ['serio', 'La escucho toser desde acá. Tiene como medio minuto. Yo no llego. Tú sí.']],
      va: [['sorpresa', '¡Derecho! ¡Por la avenida! ¡Corre!']], falta: [['sorpresa', '¡Corre, pues!']],
      fin: [['-', '(La señora aspira dos veces. Después una tercera, larga, con los ojos cerrados.)'], ['abuela', 'habla', '…Ya. Ya pasó. ¿Y el chico?', 'LA ABUELA'], ['A', 'feliz', 'Cojeando, pero viene. Me gritó que corriera derecho.'], ['abuela', 'risa', 'Así es él. Manda a todo el mundo. Salió a mí.', 'LA ABUELA'],
        ['abuela', 'habla', 'Tenga su trompo. Me lo dio a guardar, para que volviera por él. Ahora guárdelo usted, y vuelva.', 'LA ABUELA']],
      despues: [['feliz', 'Dice mi abuela que corres feo, pero llegas.']], cierre: 'Llegué a tiempo. La abuela de Beto me dio a guardar su trompo, para que vuelva.',
      epi: ['Ya no cojea. Su abuela le enseñó a bailar el trompo en la uña.'] },

    /* ---- Chorrillos: un sitio en el bote ---- */
    { id: 'marcial', nivel: 'galeon', barrio: 'Chorrillos', quien: 'marcial', nombre: 'DON MARCIAL', titulo: 'Un sitio en el bote', tipo: 'traer', n: 3, cosa: 'Chalecos', dib: 'chaleco', cuidan: 2, rec: 'anzuelo', xp: 50,
      at: ['muelle', -60, 0], puestos: [['botes', 40, 20], ['puestos', 30, 20], ['malecon', -40, 20], ['punta', 20, 20]],
      look: { H: 26, skin: '#8f5e3e', hair: { s: 'cana', c: '#8c8680' }, top: '#3a5a6a', slv: 'long', bot: '#4a4a3a', shoe: '#3a3a30', hat: { k: 'gorro', c: '#8a2a2a' }, hunch: 1 },
      llama: 'Joven. Salgo con la marea. ¿Me da una mano?', hacer: 'Busca los chalecos', vuelve: 'Llévaselos a Don Marcial', si: 'Le traigo los chalecos', subSi: 'Tres, regados por la playa',
      apunte: 'Don Marcial saca gente en su bote. Le faltan tres chalecos, que quedaron tirados por la playa.',
      oferta: [['habla', 'En el mar no hay muertos, joven. No saben nadar. Ni vivos sabían.'], ['serio', 'Cada noche saco a los que quepan y los dejo en la isla. Vuelvo, y saco más. Pero sin chaleco no subo a nadie. Ya perdí a uno.'], ['A', 'triste', '¿A quién?'], ['serio', 'A mi compadre. Que sí sabía nadar.'], ['habla', 'Quedaron tres chalecos en la playa. Yo ya no corro.']],
      va: [['habla', 'La marea no espera, pero yo la conozco. Vaya.']], falta: [['habla', 'Tres, joven. Yo cuento sitios, no ganas.']],
      fin: [['feliz', 'Tres. Con el mío, cuatro. Somos tres para subir. Sobra un sitio.'], ['habla', 'Es suyo, si lo quiere. Una hora y está en la isla. Allá se duerme, joven. Se duerme de verdad.'], ['A', 'serio', '(Una hora. Dormir. Atrás, en el malecón, una señora abraza una bolsa y no se atreve a preguntar.)']],
      ops: [{ id: 'senora', t: 'Que suba la señora', sub: 'Tu mamá está de este lado', da: 'si', lineas: [['A', 'habla', 'Mi mamá está de este lado, don. Dele mi sitio a la señora.'], ['-', '(La señora no dice gracias. Le agarra la cara a Alexander con las dos manos, y se sube.)'], ['feliz', 'Entonces llévese esto. Ha sacado más de lo que usted cree.']] },
        { id: 'vender', t: 'Venderle el sitio', sub: '+20 sencillo', tono: 'no', da: 'no', plata: 20, lineas: [['A', 'serio', 'Señora. Veinte soles y es suyo.'], ['-', '(Ella cuenta monedas sobre la bolsa. Le alcanza justo.)'], ['serio', 'Yo no cobro, joven. Nunca he cobrado.'], ['A', 'serio', '…']] }],
      despues: [['habla', 'Ya hice dos viajes. Falta la noche entera.']], despuesNo: [['serio', 'Con permiso, joven. Tengo gente que llevar.']],
      cierre: 'Le traje los tres chalecos y le di mi sitio en el bote a una señora.', cierreNo: 'Le traje los chalecos. Mi sitio lo vendí.',
      epi: ['Hizo diecinueve viajes esa semana. No perdió a nadie.', 'Hizo diecinueve viajes esa semana. En ninguno volvió a cobrar nadie.'] },

    /* ---- San Isidro: las de limpieza ---- */
    { id: 'gloria', nivel: 'sanisidro', barrio: 'San Isidro', quien: 'gloria', nombre: 'GLORIA', titulo: 'Por su nombre', tipo: 'traer', n: 3, cosa: 'Fotochecks', dib: 'fotocheck', cuidan: 3, rec: 'hoja', xp: 60,
      at: ['olivar', 40, 40], puestos: [['laguna', 50, 40], ['olivarEste', 0, 50], ['olivarSur', 20, 0], ['olivarOeste', -30, 50]],
      look: { H: 25, skin: '#9a6448', hair: { s: 'moño', c: '#1c1a22' }, top: '#5a98b0', slv: 'short', deco: 'apron', apron: '#dce6ea', bot: '#3a6a80', shoe: '#e8ecef', hat: { k: 'panuelo', c: '#6aa8c0' } },
      llama: 'Tú… tú tienes la cara de Zoila.', hacer: 'Busca los fotochecks', vuelve: 'Llévaselos a Gloria', si: 'Yo los encuentro', subSi: 'Elsa, Victoria y Charito',
      apunte: 'Gloria limpiaba la torre con mi mamá. Faltan tres compañeras, y sus fotochecks quedaron botados por El Olivar.',
      oferta: [['sorpresa', 'No puede ser. Tú eres Alexander. Tienes la misma cara de sueño que ella.'], ['A', 'sorpresa', '¿Conoce a mi mamá?'], ['feliz', 'Gloria. Turno noche, del piso quince para arriba. Almorzábamos aquí, en este olivo. Hablaba de ti todo el santo día. Nos tenía hartas.'],
        ['T', 'feliz', 'Grrú.'], ['risa', '¡Y esa paloma! Zoila le guardaba la mitad del pan. Todos los días, la mitad. Un martes la paloma ya no vino. Dijo: «se fue a buscar a mi hijo».'], ['A', 'triste', '(Titina mira para otro lado.)'],
        ['triste', 'Éramos cinco. Cuando repartieron las latas corrimos cada una por su lado. Encontré el árbol, pero no a ellas. En la torre dicen «limpieza». Yo quiero buscarlas por su nombre.']],
      va: [['habla', 'Los fotochecks se nos cayeron corriendo. Elsa, Victoria y Charito.']], falta: [['habla', 'Son tres. Elsa, Victoria y Charito.']],
      alTraer: [[['A', 'habla', '«ELSA M. — LIMPIEZA». En la foto se está aguantando la risa.']], [['A', 'habla', '«VICTORIA R. — LIMPIEZA». Once años de servicio, dice.']], [['A', 'triste', '«ROSARIO T. — LIMPIEZA». Atrás, con lapicero: «Charito, para los amigos».']]],
      fin: [['triste', 'Elsa. Victoria. Charito.'], ['serio', 'Once años, y el gerente nunca supo cómo nos llamábamos. Tu mamá le puso un papelito en el escritorio, con los cinco nombres. Lo encontró ella misma, al día siguiente, en el tacho.'], ['A', 'molesta', '¿Y qué hizo?'], ['risa', 'Lo volvió a poner. Todos los días. Terca, tu mamá.'],
        ['habla', 'Toma una hoja de nuestro árbol. Tiene como cuatrocientos años, y sigue dando aceitunas. Dile que aquí la esperamos a almorzar.']],
      despues: [['habla', 'Con pan, dile. Y la mitad para la paloma.']], cierre: 'Encontré los fotochecks de Elsa, Victoria y Charito. Mi mamá almorzaba en ese olivo, y Titina con ella.',
      epi: ['Encontró a las tres. Almuerzan en el olivo, y traen pan de más.'] }
  ];
  ACH.encargosDatos = L;
  // los de siempre: [id del encargo, bandera de la partida]
  ACH.encargosViejos = [['gb-charo', 'gambetta.charo'], ['gb-eusebio', 'gambetta.eusebio'], ['gb-fosforito', 'gambetta.fosforito'], ['gb-vecina', 'gambetta.vecina'], ['br-cuaderno', 'barranco.lucia'], ['br-practica', 'barranco.practica']];
  // en el barrio de después, alguien cuenta por radio en qué quedó
  var C = function (id, v) { return function () { return !!(ACH.historia && ACH.historia.data().enc[id] === v); }; };
  var X = [
    ['costaverde', 130, 'DON ÓSCAR', ['Joven, le habla Óscar, el de las guitarras. Ya tiene cuerdas. Le falta quien la toque.'], C('clavijas', 'si')],
    ['sanfelipe', 110, 'NICO', ['¿Aló? ¿Se escucha? Dice el padre que apriete y hable. Mi mamá ronca más que yo. Cambio.'], C('nico', 'si')],
    ['loreto', 110, 'DON WILFREDO', ['Torre 4 reportando. Doce vecinos, doce desayunos. El doctor lavó los platos. Cambio y fuera.'], C('wilfredo', 'si')],
    ['lince', 120, 'DOÑA IRMA', ['Joven, sigue dormido. Ya le puse una almohada. Habla en sueños: pide una cerveza.'], C('irma', 'si')],
    ['galeon', 110, 'TANIA', ['Flaco, la antena aguanta. Anoche alguien pidió un vals. No tengo ningún vals. Apúrate.'], C('tania', 'si')],
    ['sanisidro', 100, 'DON MARCIAL', ['Joven, la señora llegó a la isla. Durmió catorce horas. Pregunta cómo se llama usted.'], C('marcial', 'si')]
  ];
  if (ACH.radio) X.forEach(function (x) { ACH.radio.extra(x[0], [x[1], 'vecino', x[3], x[4], x[2], 'radio']); });
})();
