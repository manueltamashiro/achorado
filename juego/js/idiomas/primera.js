/* ACHORADO — js/idiomas/primera.js: traducciones de la vista en primera persona (js/engine/primera.js, PRIMERA-PERSONA.md).
   La fila de Pausa ▸ Opciones ▸ VISTA está en en.js / ja.js (pausa.js la cargan todas las páginas). Mismo formato que en.js / ja.js (IDIOMAS.md): la clave es el texto en español tal cual sale en pantalla. */
(function () {
  'use strict';
  var ACH = window.ACH = window.ACH || {};
  if (!ACH.i18n || typeof ACH.i18n.add !== 'function') return;
  ACH.i18n.add('en', {
    'J primera persona': 'J first person',
    'VISTA EN PRIMERA PERSONA · clic: capturar el mouse · J: vista 3D': 'FIRST-PERSON VIEW · click: capture the mouse · J: 3D view',
    'VISTA EN PRIMERA PERSONA · joystick: avanzar y girar': 'FIRST-PERSON VIEW · joystick: walk and turn',
    'Aquí no hay vista 3D, causa.': 'No 3D view here, bro.',
    'WASD moverse · MOUSE / ← → girar · CLIC guitarrazo · CLIC DER. guardia (con CLIC: estocada) · Y / CLIC MEDIO quite · R resortera (mantén y suelta) · SHIFT correr · C saltar · Q Titina · E agarrar · J vista 3D':
      'WASD move · MOUSE / ← → turn · CLICK guitar smash · RIGHT CLICK guard (with CLICK: thrust) · Y / MIDDLE CLICK dodge · R slingshot (hold and release) · SHIFT run · C jump · Q Titina · E grab · J 3D view',
    'MOUSE / ← → girar': 'MOUSE / ← → turn', 'CLIC guitarrazo': 'CLICK guitar smash', 'CLIC DER. guardia (con CLIC: estocada)': 'RIGHT CLICK guard (with CLICK: thrust)', 'R resortera (mantén y suelta)': 'R slingshot (hold and release)',
    'Y / CLIC MEDIO quite': 'Y / MIDDLE CLICK dodge', 'J vista 3D': 'J 3D view'
  });
  ACH.i18n.add('ja', {
    'J primera persona': 'J 一人称視点',
    'VISTA EN PRIMERA PERSONA · clic: capturar el mouse · J: vista 3D': '一人称視点 · クリック:マウスを固定 · J:3Dビュー',
    'VISTA EN PRIMERA PERSONA · joystick: avanzar y girar': '一人称視点 · スティック:前進と旋回',
    'Aquí no hay vista 3D, causa.': 'ここじゃ3Dビューは無理だぜ、相棒。',
    'WASD moverse · MOUSE / ← → girar · CLIC guitarrazo · CLIC DER. guardia (con CLIC: estocada) · Y / CLIC MEDIO quite · R resortera (mantén y suelta) · SHIFT correr · C saltar · Q Titina · E agarrar · J vista 3D':
      'WASD 移動 · マウス / ← → 旋回 · クリック ギター攻撃 · 右クリック ガード(クリックで突き) · Y / 中クリック 回避 · R パチンコ(押して引き、離して発射) · SHIFT ダッシュ · C ジャンプ · Q ティティナ · E つかむ · J 3Dビュー',
    'MOUSE / ← → girar': 'マウス / ← → 旋回', 'CLIC guitarrazo': 'クリック ギター攻撃', 'CLIC DER. guardia (con CLIC: estocada)': '右クリック ガード(クリックで突き)', 'R resortera (mantén y suelta)': 'R パチンコ(押して引き、離して発射)',
    'Y / CLIC MEDIO quite': 'Y / 中クリック 回避', 'J vista 3D': 'J 3Dビュー'
  });
})();
