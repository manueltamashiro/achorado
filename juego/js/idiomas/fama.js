/* ACHORADO — js/idiomas/fama.js: traducciones del SALÓN DE LA FAMA y del nombre (js/engine/fama.js, RANKING.md).
   Mismo formato que en.js / ja.js (IDIOMAS.md): la clave es el texto en español tal cual sale en pantalla. */
(function () {
  'use strict';
  var ACH = window.ACH = window.ACH || {};
  if (!ACH.i18n || typeof ACH.i18n.add !== 'function') return;
  ACH.i18n.add('en', {
    'SALÓN DE LA FAMA': 'HALL OF FAME', 'PTS': 'PTS', 'TÚ': 'YOU',
    'NIVELES': 'LEVELS', 'DISTRITOS': 'DISTRICTS', 'ZOMBIES': 'ZOMBIES', 'CAMBIAR NOMBRE': 'CHANGE NAME',
    'Ranking en línea: todavía no conectado. Tu puntaje se guarda en este equipo.': 'Online ranking: not connected yet. Your score is kept on this device.',
    'Puesto #{n} de {m}': 'Rank #{n} of {m}',
    'Sin conexión con el ranking. Se manda solo cuando vuelva la red.': 'Can\'t reach the ranking. Your score is sent as soon as you\'re back online.',
    'Buscando tu puesto…': 'Looking up your rank…',
    'Cargando a los más achorados…': 'Loading the toughest of them all…',
    'Cuando se conecte el ranking en línea, aquí salen los {n} mejores de todo el Perú.': 'Once the online ranking is connected, the top {n} players in all of Peru show up here.',
    'No se pudo cargar el ranking. Revisa tu conexión, causa.': 'Couldn\'t load the ranking. Check your connection, pal.',
    'Nadie todavía. ¡Sé el primero!': 'Nobody yet. Be the first!',
    '{a} niveles · {b} distritos · {c} XP · {d} zombies': '{a} levels · {b} districts · {c} XP · {d} zombies',
    '¿CÓMO TE DICEN EN EL BARRIO?': 'WHAT DO THEY CALL YOU ON THE BLOCK?',
    'Con ese nombre sales en el Salón de la Fama. No hay contraseña: este equipo es tu cuenta.': 'That\'s the name you\'ll have in the Hall of Fame. No password: this device is your account.',
    'Tu nombre': 'Your name', 'Mínimo 2 letras, causa.': 'At least 2 letters, pal.',
    '¡A LA CALLE!': 'HIT THE STREET!', 'LISTO': 'DONE', 'AL AZAR': 'RANDOM'
  });
  ACH.i18n.add('ja', {
    'SALÓN DE LA FAMA': '殿堂入り', 'PTS': '点', 'TÚ': 'あなた',
    'NIVELES': 'ステージ', 'DISTRITOS': '地区', 'ZOMBIES': 'ゾンビ', 'CAMBIAR NOMBRE': '名前を変える',
    'Ranking en línea: todavía no conectado. Tu puntaje se guarda en este equipo.': 'オンラインランキングはまだつながっていません。スコアはこの端末に保存されます。',
    'Puesto #{n} de {m}': '{m}人中 {n}位',
    'Sin conexión con el ranking. Se manda solo cuando vuelva la red.': 'ランキングにつながりません。ネットが戻ったら自動で送ります。',
    'Buscando tu puesto…': '順位を調べています…',
    'Cargando a los más achorados…': '最強の連中を読み込み中…',
    'Cuando se conecte el ranking en línea, aquí salen los {n} mejores de todo el Perú.': 'オンラインランキングがつながると、ペルー全国の上位{n}人がここに出ます。',
    'No se pudo cargar el ranking. Revisa tu conexión, causa.': 'ランキングを読み込めませんでした。接続を確かめてくれ、相棒。',
    'Nadie todavía. ¡Sé el primero!': 'まだ誰もいない。一番乗りになれ！',
    '{a} niveles · {b} distritos · {c} XP · {d} zombies': 'ステージ{a} · 地区{b} · {c} XP · ゾンビ{d}',
    '¿CÓMO TE DICEN EN EL BARRIO?': '地元でなんて呼ばれてる？',
    'Con ese nombre sales en el Salón de la Fama. No hay contraseña: este equipo es tu cuenta.': 'この名前で殿堂入りに載ります。パスワードはなし：この端末があなたのアカウントです。',
    'Tu nombre': 'あなたの名前', 'Mínimo 2 letras, causa.': '2文字以上だぞ、相棒。',
    '¡A LA CALLE!': '街へ出るぜ！', 'LISTO': '決定', 'AL AZAR': 'ランダム'
  });
})();
