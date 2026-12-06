/* ACHORADO — js/lancha/idiomas.js: traducciones de la persecución en lancha (CHORRILLOS.md §2): lancha.html, js/lancha/textos.js y
   los avisos de js/lancha/persecucion.js. Mismo formato que js/idiomas/en.js / ja.js (IDIOMAS.md): la clave es el texto en español
   tal cual sale en pantalla. Los letreros flotantes (ART.LETREROS en arte.js) se quedan en español, como los letreros de la calle.
   «causa» → «pal» / 相棒; «chalaquito» → «little chalaco» / カヤオっ子 (como en el galeón). */
(function () {
  'use strict';
  var ACH = window.ACH = window.ACH || {};
  if (!ACH.i18n || typeof ACH.i18n.add !== 'function') return;

  ACH.i18n.add('en', {
    /* ---- lancha.html ---- */
    'LIMA · CHORRILLOS · «LA LANCHA»': 'LIMA · CHORRILLOS · «THE MOTORBOAT»',
    'CASCO': 'HULL', 'TURBO': 'TURBO', 'CAÑÓN': 'CANNON', 'BOTELLAS': 'BOTTLES', 'CHORRILLOS': 'CHORRILLOS', 'SAN ISIDRO': 'SAN ISIDRO',
    'EL CAPITÁN PANZAEBURRO': 'CAPTAIN PANZAEBURRO',
    'DISPARA': 'FIRE', 'ACELERA': 'GAS', '◀ TIRA': '◀ THROW', 'FRENO': 'BRAKE', 'SALTA': 'HOP',
    'W acelerar': 'W throttle', 'S frenar': 'S brake', 'A D timón': 'A D steer', 'SHIFT turbo': 'SHIFT turbo', 'J o clic disparar': 'J or click fire',
    'K botellas atrás': 'K bottles backwards', 'ESPACIO saltar': 'SPACE hop',
    'Nivel: en lancha, de la bahía de Chorrillos a San Isidro': 'Level: by motorboat, from Chorrillos Bay to San Isidro',
    'SEGUIR JUGANDO': 'RESUME', 'VOLVER AL MAPA': 'BACK TO MAP',
    '¡TE HUNDIERON, CAUSA!': 'THEY SANK YOU, PAL!',
    '¡LLEGASTE A SAN ISIDRO!': 'YOU MADE IT TO SAN ISIDRO!',
    'Fans tumbados': 'Fans knocked down',
    'Datos del mar escuchados': 'Sea facts heard',
    'ENTER — VOLVER AL MAPA': 'ENTER — BACK TO MAP',

    /* ---- js/engine/objetivo.js (cargado por los avisos del DIARIO) ---- */
    'Llega al cerro: al este por la Gambetta, hasta la escalera': 'Reach the Hill: head east along the Gambetta to the stairs',
    'Sube el cerro hasta la cruz de arriba': 'Climb the Hill up to the cross at the top',
    'Cruza el Parque Kennedy hasta la Calle de las Pizzas': 'Cross Kennedy Park to Pizza Street',
    'Baja por la Costa Verde: del faro a Larcomar': 'Go down the Costa Verde: from the lighthouse to Larcomar',
    'DIARIO · pista de la cura: ': 'JOURNAL · clue to the cure: ', 'DIARIO · pista de la cura:': 'JOURNAL · clue to the cure:',

    /* ---- personajes ---- */
    'Alexander': 'Alexander', 'Don Olaya': 'Don Olaya', 'Dra. Quispe': 'Dr. Quispe', 'Don Lucho': 'Don Lucho',
    'Capitán Panzaeburro': 'Captain Panzaeburro', 'Contramaestre Garúa': 'Bosun Garúa',

    /* ---- intro ---- */
    '¡Agárrate, Titina! ¡Suelto la cuerdaaa…!': 'Hold on, Titina! Letting go of the rooope…!',
    '¡Plaf! Muchacho, casi me hundes la lancha. ¿Estás entero?': 'Splash! Boy, you nearly sank my boat. Are you in one piece?',
    'Entero y mojado. ¿Vio para dónde se fueron el Capitán y la Contramaestre?': 'In one piece and soaked. Did you see where the Captain and the Bosun went?',
    'Al norte, pegaditos a la costa, con las neveras de la doctora. Llévate mi lancha: yo me quedo en el muelle con la radio.':
      'North, hugging the coast, with the doctor\'s coolers. Take my boat: I\'ll stay on the pier with the radio.',
    'Sigue el carril de boyas, rojas a un lado y verdes al otro, y los letreros con flechas. Fuera del carril hay bajos y rocas.':
      'Follow the buoy lane, red on one side and green on the other, and the arrow signs. Outside the lane there are shallows and rocks.',
    'W acelera, S frena, A y D mueven el timón. SHIFT es el turbo y ESPACIO salta. Si agarras una ola grande, ¡vuelas!':
      'W is throttle, S brakes, A and D steer. SHIFT is turbo and SPACE hops. Catch a big wave and you fly!',
    'En la proa hay un cañoncito: J o clic dispara, pero si no lo sueltas se calienta. K tira botellas pa\' atrás.':
      'There\'s a little cannon on the bow: J or click fires, but hold it too long and it overheats. K throws bottles backwards.',
    'Y a los lobos marinos ni los toques, ¿ah? Ellos no tienen la culpa de nada.': 'And don\'t you touch the sea lions, okay? None of this is their fault.',
    '¡Vamos, Titina! A recuperar esas neveras.': 'Let\'s go, Titina! We\'re getting those coolers back.',

    /* ---- radio durante la ruta (DATOS) ---- */
    '¿Alexander? Te habla la doctora Quispe. Esas neveras tienen las muestras: ¡sin ellas no hay cura!':
      'Alexander? This is Dr. Quispe. Those coolers hold the samples: without them there\'s no cure!',
    'Chorrillos empezó como pueblo de pescadores. Por eso su patrón es San Pedro, el de los pescadores.':
      'Chorrillos started out as a fishing village. That\'s why its patron is Saint Peter, the fishermen\'s saint.',
    'Allá en el Morro está el Salto del Fraile: un clavadista vestido de fraile se tira del acantilado al mar.':
      'Over there on the Morro is the Salto del Fraile: a diver dressed as a friar jumps off the cliff into the sea.',
    'Cada 29 de junio, Día del Pescador, sacamos a San Pedro en procesión por el mar, desde el muelle, con un desfile de botes.':
      'Every June 29, Fishermen\'s Day, we take Saint Peter out in a procession on the sea, from the pier, with a parade of boats.',
    'José Olaya era pescador de Chorrillos: llevaba a nado los mensajes de los patriotas hasta el Callao. Lo fusilaron el 29 de junio de 1823.':
      'José Olaya was a Chorrillos fisherman: he swam the patriots\' messages all the way to Callao. He was executed on June 29, 1823.',
    'Esa es Agua Dulce. El nombre de Chorrillos viene de los chorrillos de agua dulce que caían del acantilado, frente a esa playa.':
      'That\'s Agua Dulce. The name Chorrillos comes from the little trickles («chorrillos») of fresh water that ran down the cliff, by that beach.',
    'El agua está helada por la corriente de Humboldt: unos 14 grados, cuando en otras partes del Pacífico anda por los 24.':
      'The water is freezing because of the Humboldt Current: about 14 °C, when elsewhere in the Pacific it\'s around 24.',
    '¿Chalanas con remeros piratas? Un par de cañonazos y se tiran al agua.': 'Rowboats with pirate rowers? A couple of cannon shots and they jump overboard.',
    'Los pelícanos, los guanayes y los piqueros son aves de la corriente de Humboldt: comen anchoveta.':
      'Pelicans, guanay cormorants and boobies are Humboldt Current birds: they eat anchoveta.',
    '¡Ojo con las motos acuáticas! Vienen por atrás: K les tira botellas.': 'Watch out for the jet skis! They come from behind: K throws bottles at them.',
    'Ya estás frente a Barranco: abajo del acantilado hay playas como Los Yuyos, Barranquito y Las Sombrillas.':
      'You\'re off Barranco now: below the cliff there are beaches like Los Yuyos, Barranquito and Las Sombrillas.',
    'Ese acantilado es el de la Costa Verde: 22 kilómetros y medio, de Chorrillos a San Miguel. En Miraflores tiene unos 50 metros de alto.':
      'That cliff is the Costa Verde: 22 and a half kilometres, from Chorrillos to San Miguel. At Miraflores it\'s about 50 metres high.',
    'Dos caminos: el atajo entre las rocas, angostito, o el mar abierto, lleno de piratas…': 'Two ways: the narrow shortcut between the rocks, or the open sea, full of pirates…',
    'Piratas de verdad hubo frente al Callao: Francis Drake llegó en 1579 y encontró la costa casi sin defensas.':
      'There were real pirates off Callao: Francis Drake arrived in 1579 and found the coast almost undefended.',
    'En 1624 la Flota de Nassau bloqueó el Callao. Después de eso levantaron la muralla del Callao.':
      'In 1624 the Nassau Fleet blockaded Callao. After that, the Callao wall was built.',
    '¡Una corriente me empuja de costado! Hay que corregir con el timón.': 'A current is pushing me sideways! Gotta steer against it.',
    'Miraflores. ¿Ves los parapentes? Despegan del Parque Raimondi y vuelan sobre la Costa Verde.':
      'Miraflores. See the paragliders? They take off from Parque Raimondi and fly over the Costa Verde.',
    '¡Esos parapentistas son zombies y sueltan botellas! Hay que mirar la sombra en el agua.': 'Those paragliders are zombies and they\'re dropping bottles! Watch the shadow on the water.',
    'Ese es Larcomar: un centro comercial metido dentro del acantilado. Abrió el 27 de noviembre de 1998.':
      'That\'s Larcomar: a shopping centre built right into the cliff. It opened on November 27, 1998.',
    'Por aquí está el Club Waikiki, de 1942. Lo fundó Carlos Dogny, el padre del surf peruano.':
      'Around here is Club Waikiki, from 1942. It was founded by Carlos Dogny, the father of Peruvian surfing.',
    'Todo esto es la bahía de Miraflores: unos 27 kilómetros de costa, de Punta La Chira a La Punta. En lo más hondo tiene unos 20 metros.':
      'All of this is the Bay of Miraflores: about 27 kilometres of coast, from Punta La Chira to La Punta. At its deepest it\'s about 20 metres.',
    'Esa isla grande es San Lorenzo, la más grande del Perú. El islote de al lado es El Frontón, un ex penal en ruinas.':
      'That big island is San Lorenzo, the largest in Peru. The islet next to it is El Frontón, a ruined former prison.',
    'San Isidro también tiene mar: la Playa San Isidro, en la Costa Verde. ¡Ahí te espero con Don Lucho!':
      'San Isidro has a seafront too: Playa San Isidro, on the Costa Verde. I\'ll wait for you there with Don Lucho!',
    'Más allá, frente al Callao, están las islas Palomino, con miles de lobos marinos. ¡Saluda a los primos!':
      'Further on, off Callao, are the Palomino Islands, with thousands of sea lions. Say hi to the cousins!',
    '¡Ahí están! ¡La lancha del Capitán!': 'There they are! The Captain\'s launch!',

    /* ---- jefes ---- */
    '¡Jo, jo! ¿Hasta aquí me sigues, chalaquito? ¡Estas neveras ahora son del Capitán Panzaeburro!':
      'Ho, ho! You followed me all the way here, little chalaco? These coolers belong to Captain Panzaeburro now!',
    '¡Capitán, trae una paloma! ¡Y un cañoncito!': 'Captain, he brought a pigeon! And a little cannon!',
    '¡Devuelvan esas neveras! ¡Son la cura de todo Lima!': 'Give those coolers back! They\'re the cure for all of Lima!',
    '¡FUEGO A DISCRECIÓN!': 'FIRE AT WILL!',
    '¡A TODA MÁQUINA! ¡Te paso por encima!': 'FULL SPEED AHEAD! I\'ll run you over!',
    '¡Barriles al agua!': 'Barrels overboard!',
    '¡Ataca, Lorenzo! ¡Pícale la vista!': 'Get him, Lorenzo! Peck at his eyes!',
    '¡AL ABORDAJE!': 'BOARD THEM!',
    '¡Aaay! ¡Me mojé… más!': 'Aaah! I got wet… wetter!',
    '¡Garúa, no me dejes solo! ¡Grrr!': 'Garúa, don\'t leave me alone! Grrr!',
    '¡Mi lancha! ¡Mi cañón! ¡Mi sombrero!': 'My launch! My cannon! My hat!',
    '¡Volveré, chalaquito!': 'I\'ll be back, little chalaco!',
    'Me rindo, me rindo. Total, ya estaba mojada.': 'I give up, I give up. I was already wet anyway.',
    '¡Las neveras! Todavía están frías. Titina, ¡las recuperamos!': 'The coolers! They\'re still cold. Titina, we got them back!',
    '¡Bien, Alexander! Llévalas a la Playa San Isidro. Ya estamos llegando.': 'Well done, Alexander! Bring them to Playa San Isidro. We\'re almost there.',

    /* ---- escena final ---- */
    'Alexander, ¡las neveras! Las muestras siguen frías. ¡Eres un achorado!': 'Alexander, the coolers! The samples are still cold. You\'re a real achorado!',
    'Subimos con la torre al Morro, causa, pero los piratas dejaron el laboratorio patas arriba.': 'We drove the tower up the Morro, pal, but the pirates turned the lab upside down.',
    'El laboratorio del Morro quedó destrozado. Necesitamos luz y frío de verdad: arriba, en San Isidro, los edificios tienen grupos electrógenos.':
      'The lab on the Morro is wrecked. We need real power and real cold: up in San Isidro, the buildings have generators.',
    'Entonces, a San Isidro. Titina, ¡arriba!': 'Then San Isidro it is. Titina, up you go!',
    '¡Suban a la combi! ¡Al fondo hay sitio!': 'Get on the combi! There\'s room at the back!',
    'Las neveras, recuperadas': 'The coolers, recovered',
    'En la bahía de Miraflores, la Contramaestre Garúa se rindió y el Capitán Panzaeburro se tiró al agua: las neveras con las muestras siguen frías.':
      'In the Bay of Miraflores, Bosun Garúa surrendered and Captain Panzaeburro jumped into the sea: the coolers with the samples are still cold.',
    'Luz y frío en San Isidro': 'Power and cold in San Isidro',
    'La Dra. Quispe, en la Playa San Isidro: «El laboratorio del Morro quedó destrozado. Necesitamos luz y frío de verdad: arriba, en San Isidro, los edificios tienen grupos electrógenos.»':
      'Dr. Quispe, at Playa San Isidro: «The lab on the Morro is wrecked. We need real power and real cold: up in San Isidro, the buildings have generators.»',

    /* ---- avisos ---- */
    'PUNTO DE CONTROL': 'CHECKPOINT',
    '¡POR AHÍ NO, CAUSA!': 'NOT THAT WAY, PAL!',
    '¡BAJOS! LA LANCHA SE ARRASTRA': 'SHALLOWS! THE BOAT IS DRAGGING',
    '¡ROCA!': 'ROCK!',
    '¡OLA! ¡A VOLAR!': 'WAVE! TIME TO FLY!',
    '¡SE RECALENTÓ EL CAÑÓN!': 'THE CANNON OVERHEATED!',
    '¡ARF! A los lobos no se les dispara': 'ARF! You don\'t shoot sea lions',
    '¡ARF!': 'ARF!',
    '¡TE ENREDASTE!': 'YOU GOT TANGLED!',
    '+CASCO': '+HULL', '+BOTELLAS': '+BOTTLES', '+TURBO': '+TURBO', '+SENCILLO': '+COINS',
    '¡BALAS DE CAÑÓN! DISPARO DOBLE': 'CANNONBALLS! DOUBLE SHOT',
    'Sin botellas': 'No bottles',
    '¡SACÚDELA! A / D RÁPIDO': 'SHAKE HER OFF! A / D FAST',
    '¡FUERA DE MI LANCHA!': 'GET OFF MY BOAT!',
    '¡DISPARA Y SE VA EL LORO!': 'SHOOT AND THE PARROT FLIES OFF!',
    '¡LAS NEVERAS!': 'THE COOLERS!',
    '¡CORRIENTE!': 'CURRENT!',
    '¡DALE!': 'GO!',
    'DIARIO · pista de la cura': 'JOURNAL · clue to the cure',
    'BAHÍA DE CHORRILLOS': 'CHORRILLOS BAY',
    'AGUA DULCE': 'AGUA DULCE',
    'ACANTILADOS DE BARRANCO': 'BARRANCO CLIFFS',
    'BARRANCO': 'BARRANCO',
    'MIRAFLORES': 'MIRAFLORES',
    'HACIA SAN ISIDRO': 'TOWARDS SAN ISIDRO',
    'LOS JEFES': 'THE BOSSES'
  });

  ACH.i18n.add('ja', {
    /* ---- lancha.html ---- */
    'LIMA · CHORRILLOS · «LA LANCHA»': 'リマ · チョリージョス · «モーターボート»',
    'CASCO': '船体', 'TURBO': 'ターボ', 'CAÑÓN': '大砲', 'BOTELLAS': 'ビン', 'CHORRILLOS': 'チョリージョス', 'SAN ISIDRO': 'サン・イシドロ',
    'EL CAPITÁN PANZAEBURRO': 'パンサエブロ船長',
    'DISPARA': '撃つ', 'ACELERA': '加速', '◀ TIRA': '◀ 投げる', 'FRENO': 'ブレーキ', 'SALTA': 'ジャンプ',
    'W acelerar': 'W 加速', 'S frenar': 'S ブレーキ', 'A D timón': 'A D 舵', 'SHIFT turbo': 'SHIFT ターボ', 'J o clic disparar': 'J かクリックで撃つ',
    'K botellas atrás': 'K 後ろへビン', 'ESPACIO saltar': 'スペース ジャンプ',
    'Nivel: en lancha, de la bahía de Chorrillos a San Isidro': 'ステージ：ボートでチョリージョス湾からサン・イシドロへ',
    'SEGUIR JUGANDO': '続ける', 'VOLVER AL MAPA': 'マップに戻る',
    '¡TE HUNDIERON, CAUSA!': '沈められたぞ、相棒！',
    '¡LLEGASTE A SAN ISIDRO!': 'サン・イシドロに着いた！',
    'Fans tumbados': '倒したファン',
    'Datos del mar escuchados': '聞いた海の豆知識',
    'ENTER — VOLVER AL MAPA': 'ENTER — マップに戻る',

    /* ---- js/engine/objetivo.js ---- */
    'Llega al cerro: al este por la Gambetta, hasta la escalera': '丘へ向かえ：ガンベッタ通りを東へ、階段まで',
    'Sube el cerro hasta la cruz de arriba': '丘を登って頂上の十字架まで',
    'Cruza el Parque Kennedy hasta la Calle de las Pizzas': 'ケネディ公園を抜けてピザ通りへ',
    'Baja por la Costa Verde: del faro a Larcomar': 'コスタ・ベルデを下れ：灯台からラルコマールまで',
    'DIARIO · pista de la cura: ': '日記 · 治療薬の手がかり：', 'DIARIO · pista de la cura:': '日記 · 治療薬の手がかり：',

    /* ---- personajes ---- */
    'Alexander': 'アレクサンダー', 'Don Olaya': 'ドン・オラヤ', 'Dra. Quispe': 'キスペ博士', 'Don Lucho': 'ドン・ルチョ',
    'Capitán Panzaeburro': 'パンサエブロ船長', 'Contramaestre Garúa': 'ガルーア甲板長',

    /* ---- intro ---- */
    '¡Agárrate, Titina! ¡Suelto la cuerdaaa…!': 'つかまれ、ティティナ！ロープを離すぞぉぉ…！',
    '¡Plaf! Muchacho, casi me hundes la lancha. ¿Estás entero?': 'バシャン！坊主、ボートが沈むとこだったぞ。無事か？',
    'Entero y mojado. ¿Vio para dónde se fueron el Capitán y la Contramaestre?': '無事だけどびしょ濡れ。船長と甲板長がどっちへ行ったか見た？',
    'Al norte, pegaditos a la costa, con las neveras de la doctora. Llévate mi lancha: yo me quedo en el muelle con la radio.':
      '北だ、海岸沿いにな。博士のクーラーボックスを持ってな。わしのボートを使え。わしは無線を持って桟橋に残る。',
    'Sigue el carril de boyas, rojas a un lado y verdes al otro, y los letreros con flechas. Fuera del carril hay bajos y rocas.':
      'ブイの航路をたどれ。片側が赤、反対が緑だ。矢印の看板もな。航路の外は浅瀬と岩だらけだ。',
    'W acelera, S frena, A y D mueven el timón. SHIFT es el turbo y ESPACIO salta. Si agarras una ola grande, ¡vuelas!':
      'Wで加速、Sでブレーキ、AとDで舵。SHIFTはターボ、スペースでジャンプ。でかい波に乗れば飛べるぞ！',
    'En la proa hay un cañoncito: J o clic dispara, pero si no lo sueltas se calienta. K tira botellas pa\' atrás.':
      '船首に小さな大砲がある。Jかクリックで撃てるが、撃ちっぱなしだと熱くなる。Kで後ろにビンを投げる。',
    'Y a los lobos marinos ni los toques, ¿ah? Ellos no tienen la culpa de nada.': 'それとアシカには手を出すなよ？あいつらは何も悪くないんだ。',
    '¡Vamos, Titina! A recuperar esas neveras.': '行くぞ、ティティナ！クーラーボックスを取り返すんだ。',

    /* ---- radio durante la ruta ---- */
    '¿Alexander? Te habla la doctora Quispe. Esas neveras tienen las muestras: ¡sin ellas no hay cura!':
      'アレクサンダー？キスペ博士よ。あのクーラーボックスにはサンプルが入ってるの。あれがないと治療薬は作れない！',
    'Chorrillos empezó como pueblo de pescadores. Por eso su patrón es San Pedro, el de los pescadores.':
      'チョリージョスは漁村から始まった。だから守護聖人は漁師の聖人、聖ペテロなんだ。',
    'Allá en el Morro está el Salto del Fraile: un clavadista vestido de fraile se tira del acantilado al mar.':
      'あのモロにあるのが「修道士の飛び込み」だ。修道士の格好をしたダイバーが崖から海へ飛び込むんだ。',
    'Cada 29 de junio, Día del Pescador, sacamos a San Pedro en procesión por el mar, desde el muelle, con un desfile de botes.':
      '毎年6月29日の漁師の日には、桟橋から聖ペテロを海の行列に連れ出す。ボートのパレードつきでな。',
    'José Olaya era pescador de Chorrillos: llevaba a nado los mensajes de los patriotas hasta el Callao. Lo fusilaron el 29 de junio de 1823.':
      'ホセ・オラヤはチョリージョスの漁師だった。愛国者たちの手紙を泳いでカヤオまで運んだんだ。1823年6月29日に銃殺された。',
    'Esa es Agua Dulce. El nombre de Chorrillos viene de los chorrillos de agua dulce que caían del acantilado, frente a esa playa.':
      'あれがアグア・ドゥルセだ。チョリージョスという名前は、あの浜の前で崖から流れ落ちてた真水の小さな流れ（チョリージョ）から来てる。',
    'El agua está helada por la corriente de Humboldt: unos 14 grados, cuando en otras partes del Pacífico anda por los 24.':
      'フンボルト海流のせいで水は冷たいの。太平洋のほかの場所は24度くらいなのに、ここは14度くらい。',
    '¿Chalanas con remeros piratas? Un par de cañonazos y se tiran al agua.': '海賊がこぐ手こぎボート？二、三発撃てば海に飛び込むさ。',
    'Los pelícanos, los guanayes y los piqueros son aves de la corriente de Humboldt: comen anchoveta.':
      'ペリカン、グアナイウ、カツオドリはフンボルト海流の鳥よ。アンチョベータを食べるの。',
    '¡Ojo con las motos acuáticas! Vienen por atrás: K les tira botellas.': '水上バイクに気をつけろ！後ろから来るぞ。Kでビンを投げてやれ。',
    'Ya estás frente a Barranco: abajo del acantilado hay playas como Los Yuyos, Barranquito y Las Sombrillas.':
      'もうバランコの沖だ。崖の下にはロス・ユヨス、バランキート、ラス・ソンブリージャスみたいな浜がある。',
    'Ese acantilado es el de la Costa Verde: 22 kilómetros y medio, de Chorrillos a San Miguel. En Miraflores tiene unos 50 metros de alto.':
      'あの崖がコスタ・ベルデよ。チョリージョスからサン・ミゲルまで22.5キロ。ミラフローレスでは高さ50メートルくらい。',
    'Dos caminos: el atajo entre las rocas, angostito, o el mar abierto, lleno de piratas…': '道は二つ。岩の間の狭い近道か、海賊だらけの外海か…',
    'Piratas de verdad hubo frente al Callao: Francis Drake llegó en 1579 y encontró la costa casi sin defensas.':
      '本物の海賊はカヤオの沖にいた。フランシス・ドレークが1579年に来て、ほとんど守りのない海岸を見つけたんだ。',
    'En 1624 la Flota de Nassau bloqueó el Callao. Después de eso levantaron la muralla del Callao.':
      '1624年にはナッサウ艦隊がカヤオを封鎖した。そのあとでカヤオの城壁が築かれたんだ。',
    '¡Una corriente me empuja de costado! Hay que corregir con el timón.': '海流に横から押される！舵で立て直さないと。',
    'Miraflores. ¿Ves los parapentes? Despegan del Parque Raimondi y vuelan sobre la Costa Verde.':
      'ミラフローレスだ。パラグライダーが見えるか？ライモンディ公園から飛び立って、コスタ・ベルデの上を飛ぶんだ。',
    '¡Esos parapentistas son zombies y sueltan botellas! Hay que mirar la sombra en el agua.': 'あのパラグライダー乗り、ゾンビだ！ビンを落としてくる。水面の影を見なきゃ。',
    'Ese es Larcomar: un centro comercial metido dentro del acantilado. Abrió el 27 de noviembre de 1998.':
      'あれがラルコマールだ。崖の中に作られたショッピングセンターで、1998年11月27日に開業した。',
    'Por aquí está el Club Waikiki, de 1942. Lo fundó Carlos Dogny, el padre del surf peruano.':
      'このあたりに1942年のクラブ・ワイキキがある。ペルーのサーフィンの父、カルロス・ドグニーが作ったんだ。',
    'Todo esto es la bahía de Miraflores: unos 27 kilómetros de costa, de Punta La Chira a La Punta. En lo más hondo tiene unos 20 metros.':
      'ここ全部がミラフローレス湾よ。プンタ・ラ・チラからラ・プンタまで海岸は約27キロ。いちばん深いところで約20メートル。',
    'Esa isla grande es San Lorenzo, la más grande del Perú. El islote de al lado es El Frontón, un ex penal en ruinas.':
      'あの大きな島がサン・ロレンソ、ペルーでいちばん大きな島だ。隣の小島はエル・フロントン、廃墟になった元刑務所だ。',
    'San Isidro también tiene mar: la Playa San Isidro, en la Costa Verde. ¡Ahí te espero con Don Lucho!':
      'サン・イシドロにも海があるの。コスタ・ベルデのサン・イシドロ海岸よ。ドン・ルチョとそこで待ってる！',
    'Más allá, frente al Callao, están las islas Palomino, con miles de lobos marinos. ¡Saluda a los primos!':
      'その先、カヤオの沖にはパロミノ諸島があって、アシカが何千頭もいる。いとこたちによろしくな！',
    '¡Ahí están! ¡La lancha del Capitán!': 'いた！船長のボートだ！',

    /* ---- jefes ---- */
    '¡Jo, jo! ¿Hasta aquí me sigues, chalaquito? ¡Estas neveras ahora son del Capitán Panzaeburro!':
      'ホッホー！ここまで追ってきたのか、カヤオっ子？このクーラーボックスはもうパンサエブロ船長のものだ！',
    '¡Capitán, trae una paloma! ¡Y un cañoncito!': '船長、あいつハトを連れてます！それに小さい大砲も！',
    '¡Devuelvan esas neveras! ¡Son la cura de todo Lima!': 'クーラーボックスを返せ！リマ中の治療薬なんだぞ！',
    '¡FUEGO A DISCRECIÓN!': '撃ちまくれ！',
    '¡A TODA MÁQUINA! ¡Te paso por encima!': '全速前進！ひき潰してやる！',
    '¡Barriles al agua!': '樽を落とせ！',
    '¡Ataca, Lorenzo! ¡Pícale la vista!': '行け、ロレンソ！目をつついてやれ！',
    '¡AL ABORDAJE!': '乗り込めー！',
    '¡Aaay! ¡Me mojé… más!': 'うわぁ！もっと…濡れた！',
    '¡Garúa, no me dejes solo! ¡Grrr!': 'ガルーア、一人にするな！ぐぬぬ！',
    '¡Mi lancha! ¡Mi cañón! ¡Mi sombrero!': 'わしのボート！わしの大砲！わしの帽子！',
    '¡Volveré, chalaquito!': 'また来るぞ、カヤオっ子！',
    'Me rindo, me rindo. Total, ya estaba mojada.': '降参、降参。どうせもう濡れてたし。',
    '¡Las neveras! Todavía están frías. Titina, ¡las recuperamos!': 'クーラーボックスだ！まだ冷たい。ティティナ、取り返したぞ！',
    '¡Bien, Alexander! Llévalas a la Playa San Isidro. Ya estamos llegando.': 'よくやったわ、アレクサンダー！サン・イシドロ海岸まで運んで。私たちももうすぐ着く。',

    /* ---- escena final ---- */
    'Alexander, ¡las neveras! Las muestras siguen frías. ¡Eres un achorado!': 'アレクサンダー、クーラーボックス！サンプルはまだ冷たいわ。あなたは本物のアチョラードね！',
    'Subimos con la torre al Morro, causa, pero los piratas dejaron el laboratorio patas arriba.': 'タワーでモロまで登ったんだがな、相棒、海賊どもが研究所をめちゃくちゃにしていきやがった。',
    'El laboratorio del Morro quedó destrozado. Necesitamos luz y frío de verdad: arriba, en San Isidro, los edificios tienen grupos electrógenos.':
      'モロの研究所はめちゃくちゃ。ちゃんとした電気と冷却が必要なの。上のサン・イシドロなら、ビルに発電機があるわ。',
    'Entonces, a San Isidro. Titina, ¡arriba!': 'じゃあ、サン・イシドロへ。ティティナ、乗れ！',
    '¡Suban a la combi! ¡Al fondo hay sitio!': 'コンビに乗りな！奥は空いてるよ！',
    'Las neveras, recuperadas': '取り返したクーラーボックス',
    'En la bahía de Miraflores, la Contramaestre Garúa se rindió y el Capitán Panzaeburro se tiró al agua: las neveras con las muestras siguen frías.':
      'ミラフローレス湾で、ガルーア甲板長は降参し、パンサエブロ船長は海に飛び込んだ。サンプル入りのクーラーボックスはまだ冷たい。',
    'Luz y frío en San Isidro': 'サン・イシドロで電気と冷却を',
    'La Dra. Quispe, en la Playa San Isidro: «El laboratorio del Morro quedó destrozado. Necesitamos luz y frío de verdad: arriba, en San Isidro, los edificios tienen grupos electrógenos.»':
      'サン・イシドロ海岸のキスペ博士：«モロの研究所はめちゃくちゃ。ちゃんとした電気と冷却が必要なの。上のサン・イシドロなら、ビルに発電機があるわ。»',

    /* ---- avisos ---- */
    'PUNTO DE CONTROL': 'チェックポイント',
    '¡POR AHÍ NO, CAUSA!': 'そっちじゃないぞ、相棒！',
    '¡BAJOS! LA LANCHA SE ARRASTRA': '浅瀬だ！ボートが引きずられる',
    '¡ROCA!': '岩だ！',
    '¡OLA! ¡A VOLAR!': '波だ！飛べ！',
    '¡SE RECALENTÓ EL CAÑÓN!': '大砲がオーバーヒート！',
    '¡ARF! A los lobos no se les dispara': 'オウッ！アシカは撃っちゃダメ',
    '¡ARF!': 'オウッ！',
    '¡TE ENREDASTE!': '網に絡まった！',
    '+CASCO': '+船体', '+BOTELLAS': '+ビン', '+TURBO': '+ターボ', '+SENCILLO': '+小銭',
    '¡BALAS DE CAÑÓN! DISPARO DOBLE': '砲弾！ダブルショット',
    'Sin botellas': 'ビンがない',
    '¡SACÚDELA! A / D RÁPIDO': '振り落とせ！A / D連打',
    '¡FUERA DE MI LANCHA!': '俺のボートから降りろ！',
    '¡DISPARA Y SE VA EL LORO!': '撃てばオウムは逃げる！',
    '¡LAS NEVERAS!': 'クーラーボックス！',
    '¡CORRIENTE!': '海流だ！',
    '¡DALE!': '行け！',
    'DIARIO · pista de la cura': '日記 · 治療薬の手がかり',
    'BAHÍA DE CHORRILLOS': 'チョリージョス湾',
    'AGUA DULCE': 'アグア・ドゥルセ',
    'ACANTILADOS DE BARRANCO': 'バランコの崖',
    'BARRANCO': 'バランコ',
    'MIRAFLORES': 'ミラフローレス',
    'HACIA SAN ISIDRO': 'サン・イシドロへ',
    'LOS JEFES': 'ボス'
  });
})();
