/* ACHORADO — js/idiomas/mundo.js: traducciones del mundo abierto (MUNDO-ABIERTO.md, VEHICULOS-MANEJAR.md, ARSENAL.md):
   puertas, guía, portales, vehículos, nado, armas y las persecuciones a pie. Cada fila: español, inglés, japonés. */
(function () {
  'use strict';
  var ACH = window.ACH = window.ACH || {};
  if (!ACH.i18n || typeof ACH.i18n.add !== 'function') return;
  var F = [
    // pausa, mando y vista
    ['LB + ✚ ↑', 'LB + ✚ ↑', 'LB + ✚ ↑'],
    ['primera / tercera persona', 'first / third person', '一人称 / 三人称'],
    ['TERCERA PERSONA', 'THIRD PERSON', '三人称'],
    ['GUÍA', 'GUIDE', 'ガイド'],
    ['MAPA Y RUTA', 'MAP AND ROUTE', '地図とルート'],
    ['SOLO MAPA', 'MAP ONLY', '地図のみ'],
    ['APAGADA', 'OFF', 'オフ'],
    ['La misma calle, con la cámara detrás de Alexander. Tecla J.', 'The same street, with the camera behind Alexander. J key.', '同じ通りを、アレクサンダーの後ろのカメラで。Jキー。'],
    ['El mapita del costado y por dónde seguir.', 'The little map on the side and where to go next.', '画面横の小さな地図と、次に行く方向。'],
    ['TERCERA PERSONA · J: volver a sus ojos', 'THIRD PERSON · J: back to his eyes', '三人称 · J：本人の視点に戻る'],
    ['VISTA EN PRIMERA PERSONA · clic: capturar el mouse · J: tercera persona', 'FIRST-PERSON VIEW · click: capture the mouse · J: third person', '一人称視点 · クリック：マウスを固定 · J：三人称'],
    // puertas y guía
    ['TABERNA', 'TAVERN', '居酒屋'], ['MERCADO', 'MARKET', '市場'], ['COLEGIO', 'SCHOOL', '学校'], ['TORRE LUCRO', 'LUCRO TOWER', 'ルクロ・タワー'],
    ['ASCENSOR', 'ELEVATOR', 'エレベーター'], ['El ascensor ya no sube', 'The elevator no longer goes up', 'エレベーターはもう上がらない'],
    ['ESCALERA', 'STAIRS', '階段'], ['RESTAURANTE', 'RESTAURANT', 'レストラン'], ['LA PEÑA', 'THE PEÑA', 'ラ・ペーニャ'],
    ['Busca a Don Celedonio: él tiene la llave', 'Find Don Celedonio: he has the key', 'ドン・セレドニオを探せ：鍵は彼が持っている'],
    ['Foco VERDE: esa puerta se abre. Foco ROJO: todavía no. Sin foco: es de adorno', 'GREEN light: that door opens. RED light: not yet. No light: just for show', '緑のランプ：開く扉。赤のランプ：まだ開かない。ランプなし：ただの飾り'],
    ['CERRADO', 'CLOSED', '閉鎖中'],
    // mundo abierto
    ['LA BAHÍA', 'THE BAY', '湾'], ['EL CONCIERTO', 'THE CONCERT', 'コンサート'],
    ['POR LA ESCALERA', 'BY THE STAIRS', '階段を通って'], ['POR LA COSTANERA', 'ALONG THE COSTANERA', 'コスタネラ通りで'],
    ['POR LA AV. LA MARINA', 'ALONG AV. LA MARINA', 'ラ・マリーナ通りで'], ['POR LA QUEBRADA', 'DOWN THE RAVINE', '谷の道で'],
    ['POR LA AV. AREQUIPA', 'ALONG AV. AREQUIPA', 'アレキパ通りで'], ['POR EL CIRCUITO DE PLAYAS', 'ALONG THE BEACH ROAD', '海岸道路で'],
    ['POR EL MALECÓN', 'ALONG THE SEAFRONT', '海沿いの遊歩道で'], ['POR EL ZANJÓN', 'THROUGH THE ZANJÓN', 'サンホン（掘割道路）で'],
    ['POR LA AV. GREGORIO ESCOBEDO', 'ALONG AV. GREGORIO ESCOBEDO', 'グレゴリオ・エスコベド通りで'], ['POR LA AV. SUCRE', 'ALONG AV. SUCRE', 'スクレ通りで'],
    ['POR LA AV. SALAVERRY', 'ALONG AV. SALAVERRY', 'サラベリー通りで'], ['POR EL JR. SAN MARTÍN', 'ALONG JR. SAN MARTÍN', 'サン・マルティン通りで'],
    ['POR LA AV. BRASIL', 'ALONG AV. BRASIL', 'ブラジル通りで'], ['POR LA AV. PETIT THOUARS', 'ALONG AV. PETIT THOUARS', 'プティ・トゥアール通りで'],
    ['Te quedas en el barrio. El PORTAL morado te lleva a cualquier distrito', 'You stay in the neighbourhood. The purple PORTAL takes you to any district', 'この地区に残る。紫のポータルでどの地区へも行ける'],
    ['E — QUEDARME EN EL BARRIO', 'E — STAY IN THE NEIGHBOURHOOD', 'E — この地区に残る'],
    ['PORTAL', 'PORTAL', 'ポータル'], ['E usar el portal', 'E use the portal', 'E ポータルを使う'], ['E salir del distrito', 'E leave the district', 'E 地区を出る'],
    // vehículos y nado
    ['REPARAR:', 'REPAIR:', '修理：'], ['BAJAR', 'GET OUT', '降りる'], ['SUBIR', 'GET IN', '乗る'], ['FRENANDO…', 'BRAKING…', '減速中…'], ['IGLESIA', 'CHURCH', '教会'],
    ['MOTOTAXI', 'MOTOTAXI', 'モトタクシー'], ['TICO', 'TICO', 'ティコ'], ['CARRO', 'CAR', '車'], ['COMBI', 'COMBI', 'コンビ'], ['BOTE', 'ROWBOAT', 'ボート'], ['LANCHA', 'MOTORBOAT', 'モーターボート'],
    ['Estás al timón: W y S empujan, A y D giran. E para tirarte al agua o bajar en la orilla', 'You are at the helm: W and S push, A and D turn. E to dive in or step off at the shore', '操縦中：W・Sで前後、A・Dで旋回。Eで水に飛び込む、岸なら降りる'],
    ['Estás al volante: W acelera, S frena, A y D giran, ESPACIO freno de mano, F claxon. E para bajar', 'You are driving: W accelerates, S brakes, A and D steer, SPACE handbrake, F horn. E to get out', '運転中：Wで加速、Sでブレーキ、A・Dでハンドル、スペースでサイドブレーキ、Fでクラクション。Eで降りる'],
    ['Aquí no hay sitio para bajar', 'No room to get out here', 'ここでは降りられない'],
    ['Está malogrado. Te falta:', 'It is broken down. You still need:', '故障している。足りないもの：'],
    ['Te interrumpieron la reparación', 'Your repair was interrupted', '修理を邪魔された'],
    ['¡arrancó! Sube con E', 'it started! Get in with E', 'エンジンがかかった！Eで乗れ'],
    ['Nadas: se gasta el aliento. Llega a un bote (signo azul) y súbete con E', 'You are swimming: it uses up your breath. Reach a boat (blue sign) and climb in with E', '泳ぐとスタミナが減る。ボート（青い印）まで行きEで乗れ'],
    ['Te estás cansando: ¡sal del agua!', 'You are getting tired: get out of the water!', '疲れてきた：水から上がれ！'],
    ['se malogró. Bájate con E y repáralo', 'broke down. Get out with E and repair it', 'が故障した。Eで降りて修理しろ'],
    ['REPARANDO', 'REPAIRING', '修理中'], ['E reparar', 'E repair', 'E 修理する'], ['E subir', 'E get in', 'E 乗る'], ['{x} km/h', '{x} km/h', '{x} km/h'],
    // armas
    ['revólver', 'revolver', 'リボルバー'], ['Seis tiros y mucha paciencia. Del cajón del vigilante.', 'Six shots and a lot of patience. From the watchman\'s drawer.', '六発と忍耐。警備員の引き出しから。'],
    ['pistola', 'pistol', 'ピストル'], ['Doce tiros, rápida de recargar.', 'Twelve shots, quick to reload.', '十二発、装填が速い。'],
    ['escopeta', 'shotgun', 'ショットガン'], ['De cerca no perdona. De lejos, puro ruido.', 'Merciless up close. From afar, just noise.', '近距離では容赦なし。遠くではただの騒音。'],
    ['rifle de caza', 'hunting rifle', '猟銃'], ['Llega hasta la otra cuadra y atraviesa a dos.', 'Reaches the next block and goes through two of them.', '次の区画まで届き、二体を貫く。'],
    ['metralleta', 'submachine gun', 'サブマシンガン'], ['Mantén apretado y reza que alcance.', 'Hold it down and pray it lasts.', '押しっぱなしで、弾が足りるよう祈れ。'],
    ['¡CHIC!', 'SNICK!', 'シャッ！'], ['navaja', 'switchblade', '折りたたみナイフ'], ['Chiquita y callada. Por la espalda, letal.', 'Small and quiet. Deadly from behind.', '小さく静か。背後からなら致命的。'],
    ['cuchillo de cocina', 'kitchen knife', '包丁'], ['De la cebichería. Se puede lanzar.', 'From the ceviche place. It can be thrown.', 'セビーチェ屋のもの。投げられる。'],
    ['¡CULATAZO!', 'GUN BUTT!', '銃床打ち！'], ['¡Se rompió la navaja!', 'The switchblade broke!', 'ナイフが折れた！'], ['¡Se rompió el cuchillo!', 'The knife broke!', '包丁が折れた！'],
    ['BALAS', 'BULLETS', '弾丸'], ['MUNICIÓN · REVÓLVER, PISTOLA, METRALLETA', 'AMMO · REVOLVER, PISTOL, SUBMACHINE GUN', '弾薬 · リボルバー、ピストル、サブマシンガン'],
    ['Para lo que tenga cañón corto. R recarga.', 'For anything with a short barrel. R reloads.', '銃身の短い銃用。Rで装填。'],
    ['Se usan con un arma en la mano (R recarga).', 'Used with a gun in your hand (R reloads).', '銃を手に持って使う（Rで装填）。'],
    ['CARTUCHOS', 'SHELLS', '散弾'], ['MUNICIÓN · ESCOPETA Y RIFLE', 'AMMO · SHOTGUN AND RIFLE', '弾薬 · ショットガンと猟銃'],
    ['Rojos y gordos. Para la escopeta y el rifle. R recarga.', 'Red and fat. For the shotgun and the rifle. R reloads.', '赤くて太い。ショットガンと猟銃用。Rで装填。'],
    ['¡POR LA ESPALDA!', 'FROM BEHIND!', '背後から一撃！'],
    ['Arma en la mano: dispara como golpeas, apunta con la guardia (N o clic derecho) y R recarga. La bulla los llama a todos', 'Gun in hand: shoot the way you attack, aim with guard (N or right click) and R reloads. The noise calls all of them', '銃を装備：攻撃と同じ操作で撃ち、ガード（Nか右クリック）で狙い、Rで装填。銃声は全員を呼び寄せる'],
    ['Cuchillo: rápido y callado. Por la espalda, al que no te ha visto, pega el triple. F lo lanza', 'Knife: fast and quiet. From behind, on one that has not seen you, it hits three times as hard. F throws it', 'ナイフ：速くて静か。気づいていない敵を背後から刺すと三倍。Fで投げる'],
    ['Sin munición: a culatazos. Busca más o cambia de arma (O)', 'Out of ammo: use the gun butt. Find more or switch weapon (O)', '弾切れ：銃床で殴れ。弾を探すか武器を替えろ（O）'],
    ['No te queda munición', 'You have no ammo left', '弾薬が残っていない'], ['¡EN LA CABEZA!', 'HEADSHOT!', 'ヘッドショット！'], ['DISPARAR', 'FIRE', '撃つ'], ['DISPA-', 'OPEN', '射'], ['RAR', 'FIRE', '撃'], ['FRENO', 'BRAKE', 'ブレーキ'],
    ['Estás al volante: el joystick maneja, FRENO es el freno de mano y BAJAR te saca', 'You are driving: the joystick steers, BRAKE is the handbrake and GET OUT lets you out', '運転中：スティックで運転、ブレーキはサイドブレーキ、「降りる」で降車'],
    ['Estás al timón: el joystick maneja y BAJAR te saca', 'You are at the helm: the joystick steers and GET OUT lets you out', '操縦中：スティックで操縦、「降りる」で下船'],
    // Vía Expresa: a pie y al volante
    ['A pie: WASD caminar, ESPACIO guitarrazo, E subir a un carro', 'On foot: WASD walk, SPACE guitar smash, E get into a car', '徒歩：WASDで移動、スペースでギター打ち、Eで車に乗る'],
    ['SIN CAÑÓN: TIRAS PIEDRAS', 'NO CANNON: YOU THROW STONES', '大砲なし：石を投げる'],
    ['Don Lucho te sigue con la combi: bájate y ahí la encuentras', 'Don Lucho follows you with the combi: get out and you will find it there', 'ドン・ルチョがコンビでついてくる：降りればそこにある'],
    ['D acelera, A frena, W y S cambian de carril. E: parar y bajar', 'D accelerates, A brakes, W and S change lanes. E: stop and get out', 'Dで加速、Aでブレーキ、W・Sで車線変更。E：止まって降りる'],
    ['E BAJAR: LLEGASTE', 'E GET OUT: YOU MADE IT', 'E 降りる：到着'], ['E BAJAR', 'E GET OUT', 'E 降りる'], ['E REPARAR', 'E REPAIR', 'E 修理'], ['E SUBIR', 'E GET IN', 'E 乗る'], ['E REPARAR Y SUBIR', 'E REPAIR AND GET IN', 'E 修理して乗る'],
    ['MALOGRADO: FALTA UNA LLAVE', 'BROKEN DOWN: YOU NEED A WRENCH', '故障中：レンチが必要'], ['BUSCA UNA LLAVE EN LAS ESTACIONES', 'LOOK FOR A WRENCH AT THE STATIONS', '駅でレンチを探せ'],
    ['¡AHORA NO: VIENE EL ARTICULADO!', 'NOT NOW: THE BENDY BUS IS COMING!', '今はだめだ：連節バスが来る！'], ['¡LA MOTOTAXI ES TUYA!', 'THE MOTOTAXI IS YOURS!', 'モトタクシーはお前のものだ！'],
    ['+LLAVE: E JUNTO A UN CARRO LO REPARA', '+WRENCH: E NEXT TO A CAR REPAIRS IT', '+レンチ：車のそばでEを押すと修理'],
    ['DESTINO: SALIDA A BARRANCO', 'DESTINATION: BARRANCO EXIT', '目的地：バランコ出口'], ['SUBE A LA COMBI', 'GET IN THE COMBI', 'コンビに乗れ'], ['SALE POR LA ESCALERA', 'LEAVE BY THE STAIRS', '階段から出ろ'],
    ['CUÁDRATE EN LA SALIDA', 'PARK AT THE EXIT', '出口に停めろ'], ['TUMBA AL ARTICULADO', 'TAKE DOWN THE BENDY BUS', '連節バスを倒せ'], ['SUBE A UN CARRO', 'GET IN A CAR', '車に乗れ'],
    ['DESTINO: BARRANCO', 'DESTINATION: BARRANCO', '目的地：バランコ'], ['SALIDA BARRANCO', 'BARRANCO EXIT', 'バランコ出口'], ['{x} km', '{x} km', '{x} km'], ['LLAVES', 'WRENCHES', 'レンチ'], ['ALEXANDER', 'ALEXANDER', 'アレクサンダー'],
    // rueda de armas
    ['PUÑOS', 'FISTS', '素手'], ['O o la rueda del mouse: cambias de arma. Mantén O: la rueda para escoger.', 'O or the mouse wheel: switch weapon. Hold O: the wheel to choose.', 'Oかマウスホイール：武器を切り替える。O長押し：ホイールで選ぶ。'],
    // galeón y lancha
    ['A LA BODEGA', 'TO THE HOLD', '船倉へ'], ['A CUBIERTA', 'TO THE DECK', '甲板へ'], ['Trabada: sal por la batería', 'Jammed: leave through the gun deck', '開かない：砲列甲板から出ろ'], ['A LA BATERÍA', 'TO THE GUN DECK', '砲列甲板へ'],
    ['Primero hunde las chalanas', 'Sink the barges first', 'まず小舟を沈めろ'], ['Primero, los jefes', 'The bosses first', 'まずボスを倒せ'], ['AL MUELLE', 'TO THE PIER', '桟橋へ'], ['El galeón se hunde', 'The galleon is sinking', 'ガレオン船が沈んでいく'],
    ['E subir · nadar', 'E get in · swim', 'E 乗る · 泳ぐ'],
    ['En el agua: W nada, A y D giran, SHIFT más rápido. E junto a la lancha: subir', 'In the water: W swims, A and D turn, SHIFT goes faster. E next to the boat: climb in', '水中：Wで泳ぐ、A・Dで向き、SHIFTで速く。ボートのそばでE：乗る'],
    ['DESTINO: PLAYA SAN ISIDRO', 'DESTINATION: SAN ISIDRO BEACH', '目的地：サン・イシドロの浜'], ['E SUBIR A LA LANCHA', 'E CLIMB INTO THE BOAT', 'E ボートに乗る'], ['E TIRARTE AL AGUA', 'E DIVE IN', 'E 水に飛び込む'],
    ['¡AHORA NO: TE DISPARAN!', 'NOT NOW: THEY ARE SHOOTING AT YOU!', '今はだめだ：撃たれている！'], ['LA CORRIENTE TE DEVUELVE A LA LANCHA', 'THE CURRENT CARRIES YOU BACK TO THE BOAT', '潮がボートまで押し戻す'],
    ['¡LAS DOS NEVERAS! VUELVE A LA LANCHA', 'BOTH COOLERS! BACK TO THE BOAT', 'クーラーボックス二つ！ボートに戻れ'], ['UNA NEVERA: FALTA OTRA', 'ONE COOLER: ONE TO GO', '一つ回収：あと一つ'],
    ['¡LAS NEVERAS FLOTAN! PÁRATE JUNTO A ELLAS', 'THE COOLERS ARE AFLOAT! STOP NEXT TO THEM', 'クーラーボックスが浮いている！そばで止まれ'],
    ['Frena junto a las neveras y E: tírate al agua y tócalas', 'Brake next to the coolers and press E: dive in and touch them', 'クーラーボックスのそばで止まりE：飛び込んで触れろ'],
    ['NADA HASTA LA LANCHA', 'SWIM TO THE BOAT', 'ボートまで泳げ'], ['VUELVE A LA LANCHA', 'BACK TO THE BOAT', 'ボートに戻れ'], ['RECOGE LAS NEVERAS {x}/2', 'COLLECT THE COOLERS {x}/2', 'クーラーボックスを集めろ {x}/2'], ['HUNDE A LOS PIRATAS', 'SINK THE PIRATES', '海賊を沈めろ']
  ];
  var en = {}, ja = {};
  F.forEach(function (f) { en[f[0]] = f[1]; ja[f[0]] = f[2]; });
  ACH.i18n.add('en', en); ACH.i18n.add('ja', ja);
})();
