/* ACHORADO — js/idiomas/despedidas.js: traducciones de las cinemáticas de despedida de js/cine/despedida-jefes.js (fichas 'chofer',
   'presidenta', 'chancaca', 'caserita') y de las líneas nuevas del Chofer (js/engine/gambetta.js).
   Mismo formato que en.js / ja.js (IDIOMAS.md): la clave es el texto en español tal cual sale en pantalla. */
(function () {
  'use strict';
  var ACH = window.ACH = window.ACH || {};
  if (!ACH.i18n || typeof ACH.i18n.add !== 'function') return;
  ACH.i18n.add('en', {
    /* ---- El Chofer · Av. Gambetta ---- */
    "AV. GAMBETTA, AL ATARDECER": "AV. GAMBETTA, AT SUNSET", "El paradero, al pie del cerro": "The bus stop, at the foot of the hill",
    "EL CERRO": "THE HILL", "La escalera ya está libre": "The stairs are clear now",
    "Ruta cincuenta y dos… treinta años sin faltar un solo día. Y hoy me quedé sin combi.": "Route fifty-two… thirty years without missing a single day. And today I'm left without my van.",
    "Sube nomás por la escalera, joven. Arriba manda la Presidenta del Comité… y esa no cobra pasaje: cobra cuota.": "Go on up the stairs, kid. Up there the Committee President is in charge… and she doesn't charge a fare: she charges dues.",
    "Última parada… Todos bajan.": "Last stop… Everybody off.",
    /* ---- La Presidenta · la cima del cerro ---- */
    "LA CIMA DEL CERRO, AL ANOCHECER": "THE HILLTOP, AT DUSK", "La explanada de la cruz": "The esplanade of the cross",
    "MIRAFLORES, A LO LEJOS": "MIRAFLORES, IN THE DISTANCE", "Dicen que ahí está la cura.": "They say the cure is there.",
    "LA PRESIDENTA": "THE PRESIDENT", "Se levanta la sesión.": "This meeting is adjourned.",
    /* ---- Doña Chancaca · Parque Kennedy ---- */
    "PARQUE KENNEDY, DE NOCHE": "KENNEDY PARK, AT NIGHT", "La boca de la Calle de las Pizzas": "The mouth of Pizza Street",
    "EL MALECÓN": "THE BOARDWALK", "Larcomar… o más abajo.": "Larcomar… or further down.",
    /* ---- Doña Caserita · la feria de Jesús María ---- */
    "LA FERIA, AL ATARDECER": "THE STREET MARKET, AT SUNSET", "Jesús María, junto al mercado": "Jesús María, next to the market",
    "SAN FELIPE": "SAN FELIPE", "Pasando la residencial, la clínica": "Past the housing estate, the clinic"
  });
  ACH.i18n.add('ja', {
    /* ---- El Chofer · Av. Gambetta ---- */
    "AV. GAMBETTA, AL ATARDECER": "夕暮れのガンベッタ通り", "El paradero, al pie del cerro": "丘のふもとのバス停",
    "EL CERRO": "丘", "La escalera ya está libre": "階段はもう通れる",
    "Ruta cincuenta y dos… treinta años sin faltar un solo día. Y hoy me quedé sin combi.": "52番線…三十年、一日も休まなかった。なのに今日、コンビを失っちまった。",
    "Sube nomás por la escalera, joven. Arriba manda la Presidenta del Comité… y esa no cobra pasaje: cobra cuota.": "階段を上がりな、兄ちゃん。上は自治会の会長が仕切ってる…あの人が取るのは運賃じゃねえ、会費だ。",
    "Última parada… Todos bajan.": "終点…みなさん降りてください。",
    /* ---- La Presidenta · la cima del cerro ---- */
    "LA CIMA DEL CERRO, AL ANOCHECER": "日暮れの丘の頂上", "La explanada de la cruz": "十字架の広場",
    "MIRAFLORES, A LO LEJOS": "遠くにミラフローレス", "Dicen que ahí está la cura.": "治療薬はあそこにあるらしい。",
    "LA PRESIDENTA": "会長", "Se levanta la sesión.": "これにて閉会。",
    /* ---- Doña Chancaca · Parque Kennedy ---- */
    "PARQUE KENNEDY, DE NOCHE": "夜のケネディ公園", "La boca de la Calle de las Pizzas": "ピザ通りの入り口",
    "EL MALECÓN": "マレコン（海岸遊歩道）", "Larcomar… o más abajo.": "ラルコマール…あるいはもっと下。",
    /* ---- Doña Caserita · la feria de Jesús María ---- */
    "LA FERIA, AL ATARDECER": "夕暮れの市場", "Jesús María, junto al mercado": "ヘスス・マリア、市場のそば",
    "SAN FELIPE": "サン・フェリペ", "Pasando la residencial, la clínica": "団地の先に、クリニック"
  });
})();
