/* ACHORADO — js/sanisidro/despedida.js → la ficha 'ceo' de ACH.despedida (SANISIDRO.md §8)
     'ceo' · San Isidro, al atardecer: el helipuerto de la Torre Lucro, piso 30. Maximiliano Lucro se sienta en la nevera grande de la
             cura, junto a su helicóptero; detrás, las torres de vidrio de la Javier Prado con el sol que se hunde en el mar.
             Vista: hacia el sur, el Golf, Miraflores y, al fondo, el Morro Solar con su cruz y la luz verde del laboratorio.
             → js/sanisidro/jefe.js al morir el CEO.
   Además: su retrato para los diálogos (ACH.retratos, el generador de retratos-v013.js) con terno, corbata roja y el pelo engominado
   con canas (el generador no trae terno ni ese peinado: se pintan encima, como el gorro del Maestro Wantán en despedida.js).
   Se carga después de js/cine/despedida.js. Traducciones: js/idiomas/sanisidro.js. */
(function () {
  'use strict';
  var ACH = window.ACH = window.ACH || {};
  var D = ACH.despedida;

  /* ---------------- el retrato (para la entrada, el final y el contraplano) ---------------- */
  var SPEC = { skin: '#86a07a', hair: '#1c1a22', hair2: '#8a8a92', shirt: '#1c2438', shirt2: '#f2f4f6', zombie: 1, name: 'MAXIMILIANO LUCRO' };
  function mk(w, h) { var c = document.createElement('canvas'); c.width = w; c.height = h; return c; }
  var OVER = null;
  function overlay() {   // 48×48 → 96×96: pelo engominado con canas, cuello blanco, corbata roja con prendedor, solapas y pañuelo
    if (OVER) return OVER;
    var c = mk(48, 48), g = c.getContext('2d');
    function r(col, x, y, w, h) { g.fillStyle = col; g.fillRect(x, y, w, h); }
    // pelo: una cúpula negra hacia atrás, con brillo de gomina, y las sienes canosas
    for (var y = 6; y <= 13; y++) { var hw = Math.round(Math.sqrt(Math.max(0, 1 - Math.pow((y - 13) / 7.5, 2))) * 11.6); r('#1c1a22', 24 - hw, y, hw * 2, 1); }
    r('#2e2a34', 16, 8, 14, 1); r('#4a4652', 18, 7, 8, 1); r('#4a4652', 28, 9, 4, 1);
    r('#1c1a22', 12, 12, 3, 6); r('#141218', 33, 12, 3, 6);
    r('#8a8a92', 12, 15, 2, 4); r('#6a6a72', 34, 15, 2, 4); r('#b4b4bc', 12, 16, 1, 2);
    // la camisa y la corbata
    for (var k = 0; k < 9; k++) { r('#f2f4f6', 20 + Math.floor(k / 2), 36 + k, 9 - Math.floor(k / 2) * 2, 1); }
    r('#c8202c', 23, 37, 3, 2); r('#a81a24', 23, 39, 3, 6); r('#c8202c', 22, 45, 5, 3); r('#e8c22a', 22, 42, 5, 1);
    // solapas
    g.fillStyle = '#2a3450'; for (k = 0; k < 8; k++) { g.fillRect(17 + Math.floor(k / 2), 37 + k, 2, 1); g.fillRect(30 - Math.floor(k / 2), 37 + k, 2, 1); }
    r('#f2f4f6', 32, 41, 3, 2); r('#d8dce2', 33, 42, 2, 1);   // pañuelo
    OVER = mk(96, 96); var G2 = OVER.getContext('2d'); G2.imageSmoothingEnabled = false; G2.drawImage(c, 0, 0, 96, 96);
    return OVER;
  }
  function installPortrait() {
    var R = ACH.retratos, V = R && R.V013;
    if (!V || !V.PJ) return false;
    if (!V.PJ.ceo) V.PJ.ceo = SPEC;
    R.NOMBRES = R.NOMBRES || {}; R.NOMBRES.ceo = SPEC.name;
    R.CON = R.CON || {}; R.CON.ceo = true;
    if (!R._siCeo && typeof R.draw === 'function') {
      var prev = R.draw;
      R.draw = function (ctx, quien, cara, boca, ojos, t) {
        var out = prev.apply(this, arguments);
        if (quien === 'ceo') {
          try {
            var dy = (cara === 'sorpresa' && t >= 0 && t < 0.3) ? -Math.round(Math.sin(t / 0.3 * Math.PI) * 2) : 0;
            dy += Math.round(Math.sin((t || 0) * 3) * 0.6);
            ctx.drawImage(overlay(), 0, dy);
          } catch (e) { /* nunca romper el diálogo */ }
        }
        return out;
      };
      R._siCeo = true;
    }
    return true;
  }
  installPortrait();
  if (D && D.portrait) D.portrait('ceo', SPEC);

  if (!D || !D.register || !D.kit) { try { console.warn('[ACHORADO si] falta ACH.despedida'); } catch (e) { /* nada */ } return; }
  var K = D.kit, Buf = K.Buf, RNG = K.RNG, bay = K.bay, rc = K.rc, anch = K.anch, pick = K.pick, shade = K.shade, GW = K.GW, GH = K.GH;

  /* ---------------- dibujo ---------------- */
  // una torre de vidrio a contraluz: cuerpo, bandas de piso, ventanas encendidas y el reflejo del atardecer en un costado
  function torre(B, r, x, y, w, base, col, glow, lit) {
    B.rect(x, y, w, base - y, col);
    B.rect(x + w - Math.max(2, Math.floor(w * 0.28)), y, Math.max(2, Math.floor(w * 0.28)), base - y, shade(col, 0.8));
    B.haze(x, y, Math.floor(w * 0.5), base - y, glow, function (xx, yy) { return 0.35 - (yy - y) / (base - y) * 0.3; });
    for (var yy = y + 3; yy < base - 2; yy += 3) {
      B.rect(x, yy, w, 1, shade(col, 0.88));
      for (var xx = x + 1; xx < x + w - 1; xx += 2) if (r() < lit) B.set(xx, yy + 1, r() < 0.7 ? '#f0d890' : '#d8e8f0');
    }
  }
  function bakeBg() {
    var r = RNG(331), B = new Buf(GW, GH), i, x, y;
    // el cielo: la panza de burro se rompe sobre el mar y el sol baja, naranja, entre las torres
    B.grad(0, 0, GW, 150, ['#3a3a58', '#5a4a66', '#8a5a64', '#c8705a', '#e89a5a', '#f4c07a']);
    B.haze(0, 0, GW, 70, '#4a4660', function (xx, yy) { return 0.5 - yy / 140 + 0.18 * Math.sin(xx * 0.02 + yy * 0.2); });
    B.ell(120, 128, 20, 20, '#ffd890'); B.ell(120, 128, 15, 15, '#fff0c0');
    B.haze(60, 96, 140, 60, '#ffc880', function (xx, yy) { var d = Math.hypot(xx - 120, yy - 128); return d < 60 ? 0.5 * (1 - d / 60) : 0; });
    // el mar al fondo a la izquierda, con el brillo del sol
    B.grad(0, 136, 190, 16, ['#8a6a6a', '#6a5a66', '#5a5060']);
    for (i = 0; i < 40; i++) B.rect(80 + Math.floor(r() * 80), 138 + Math.floor(r() * 12), 2 + Math.floor(r() * 4), 1, '#ffd890');
    // el skyline de San Isidro: torres de vidrio de distintas alturas (la Westin la más alta, la BBVA con su remate)
    var T = [[150, 62, 22, '#2a2e44'], [176, 40, 18, '#22263a'], [198, 76, 26, '#2e3248'], [228, 30, 16, '#1c2034'], [248, 58, 24, '#2a2e44'], [276, 84, 30, '#262a40'],
      [310, 48, 20, '#22263a'], [334, 70, 28, '#2e3248'], [366, 36, 18, '#1c2034'], [388, 64, 26, '#262a40'], [418, 52, 22, '#2a2e44'], [444, 78, 36, '#22263a'], [20, 96, 20, '#22263a'], [46, 104, 16, '#1c2034']];
    T.forEach(function (t) { torre(B, r, t[0], t[1], t[2], 152, t[3], '#e8906a', 0.18); });
    B.rect(232, 22, 2, 8, '#2a2e44'); B.rect(285, 76, 12, 8, '#2a2e44');
    // el horizonte de la ciudad baja
    for (x = 0; x < GW; x += 6) { var h = 4 + Math.floor(r() * 8); B.rect(x, 152 - h, 6, h, '#2a2a3c'); if (r() < 0.4) B.set(x + 2, 150 - Math.floor(h / 2), '#f0d890'); }
    // el parapeto del helipuerto (concreto, con la baranda de vidrio)
    B.rect(0, 150, GW, 14, '#6a6a72'); B.rect(0, 150, GW, 2, '#8a8a92'); B.rect(0, 162, GW, 2, '#4a4a52');
    for (x = 0; x < GW; x += 40) B.rect(x, 140, 2, 12, '#9aa2aa');
    B.rect(0, 140, GW, 1, '#b8c0c8');
    // el piso de la azotea en perspectiva y el círculo del helipuerto con su H
    B.grad(0, 164, GW, GH - 164, ['#5a5a62', '#646470', '#6e6e78', '#787884']);
    for (y = 168; y < GH; y += Math.round(4 + (y - 164) * 0.25)) B.rect(0, y, GW, 1, '#56565e');
    B.ell(250, 212, 150, 38, '#e8c22a'); B.ell(250, 212, 142, 34, '#646470');
    B.ell(250, 212, 120, 29, '#3e8a5a'); B.ell(250, 212, 116, 27, '#4a9a66');
    B.rect(214, 194, 12, 34, '#f2f2ea'); B.rect(274, 194, 12, 34, '#f2f2ea'); B.rect(214, 207, 72, 8, '#f2f2ea');
    // luces del borde
    for (i = 0; i < 14; i++) { var a = i / 14 * Math.PI * 2; B.rect(Math.round(250 + Math.cos(a) * 146) - 1, Math.round(212 + Math.sin(a) * 36) - 1, 3, 2, '#2a2a30'); }
    // máquinas de aire y la caseta del ascensor a la derecha
    function hvac(cx, cy) { B.rect(cx - 16, cy - 18, 32, 18, '#131015'); B.rect(cx - 15, cy - 17, 30, 16, '#a8acb4'); B.ell(cx - 6, cy - 9, 5, 5, '#5a5e66'); B.ell(cx + 7, cy - 9, 5, 5, '#5a5e66'); }
    hvac(430, 196); hvac(458, 214);
    B.rect(372, 150, 70, 34, '#131015'); B.rect(373, 151, 68, 32, '#8a8e96'); B.rect(396, 158, 24, 26, '#2a3450'); B.rect(397, 159, 11, 24, '#c8ccd2'); B.rect(409, 159, 10, 24, '#b4b8c0');
    B.rect(374, 146, 66, 5, '#3a3e48'); B.rect(380, 147, 54, 3, '#e8c22a');   // el letrero GRUPO LUCRO (sin letras)
    return B.done();
  }
  function bakeFront() {   // las neveras de la cura: una grande donde se sienta, dos chicas al lado, el helicóptero a la izquierda
    var B = new Buf(GW, GH);
    // el helicóptero de Lucro (azul noche con la franja dorada)
    B.ell(96, 196, 64, 28, '#131015'); B.ell(96, 196, 62, 26, '#1c2438');
    B.ell(118, 188, 30, 16, '#5a7aa8'); B.ell(120, 186, 24, 11, '#8ab0d8'); B.rect(104, 182, 10, 2, '#d8eaf8');
    B.rect(34, 196, 124, 4, '#e8c22a');
    B.rect(0, 186, 40, 8, '#1c2438'); B.rect(0, 182, 8, 14, '#1c2438'); B.rect(2, 178, 3, 8, '#e8c22a');
    B.rect(56, 226, 90, 3, '#2a2a30'); B.rect(70, 216, 3, 12, '#2a2a30'); B.rect(128, 216, 3, 12, '#2a2a30');
    B.rect(92, 168, 8, 6, '#2a2a30');
    // la nevera grande (blanca, tapa celeste, la cruz verde del laboratorio)
    function nevera(cx, by, w, h) {
      B.rect(cx - w / 2 - 1, by - h - 1, w + 2, h + 2, '#131015'); B.rect(cx - w / 2, by - h, w, h, '#eef0f2'); B.rect(cx + w / 2 - 6, by - h, 6, h, '#c8ccd2');
      B.rect(cx - w / 2, by - h, w, 5, '#4a9ad8'); B.rect(cx - w / 2, by - h + 5, w, 1, '#2a6ab0');
      B.rect(cx - 3, by - h + 11, 6, 14, '#1fa05a'); B.rect(cx - 9, by - h + 15, 18, 6, '#1fa05a');
      B.rect(cx - w / 2 + 3, by - 3, w - 6, 2, '#c8ccd2');
    }
    nevera(334, 252, 70, 40); nevera(392, 254, 34, 24); nevera(268, 256, 30, 20);
    B.ell(334, 256, 46, 4, '#3a3a44', function (x, y) { return bay(x, y) < 0.55; });
    return B.done();
  }
  function bakeVista() {   // 640×270: hacia el sur; el Golf, la Javier Prado, Miraflores junto al mar y el Morro Solar con su cruz
    var r = RNG(347), VW = 640, B = new Buf(VW, GH), i, x, y;
    B.grad(0, 0, VW, 150, ['#3a3a58', '#5e4a66', '#9a6064', '#d8805e', '#f0b070']);
    B.haze(0, 0, VW, 80, '#4a4660', function (xx, yy) { return 0.45 - yy / 160 + 0.18 * Math.sin(xx * 0.017 + yy * 0.2); });
    // el mar a la derecha, hasta el horizonte
    B.grad(330, 132, 310, 30, ['#c88a6a', '#8a6a70', '#5a5066']);
    for (i = 0; i < 60; i++) B.rect(360 + Math.floor(r() * 260), 134 + Math.floor(r() * 24), 2 + Math.floor(r() * 5), 1, '#ffd890');
    // el Morro Solar al fondo, con su cruz
    B.poly([[300, 140], [360, 118], [420, 104], [470, 100], [520, 108], [580, 122], [640, 132], [640, 142], [300, 142]], '#4a3a4a');
    B.haze(300, 96, 340, 46, '#6a5060', function (xx, yy) { return 0.3 + 0.15 * Math.sin(xx * 0.05); });
    B.rect(468, 82, 3, 20, '#e8e0d0'); B.rect(463, 88, 13, 3, '#e8e0d0');
    // la ciudad: Miraflores y la costa, con luces
    B.grad(0, 140, 400, 40, ['#3a3448', '#34303e', '#2e2a38']);
    // el resto de la ciudad hasta abajo: techos oscuros con luces (nada queda transparente)
    B.grad(0, 162, VW, GH - 162, ['#3e3850', '#383246', '#322c3e', '#2c2838']);
    B.grad(0, 140, 420, 26, ['#4a4258', '#463e54', '#3e3850']);
    for (i = 0; i < 520; i++) { x = Math.floor(r() * VW); y = 164 + Math.floor(Math.pow(r(), 0.7) * 106); B.set(x, y, r() < 0.75 ? '#f0d890' : '#d8e8f0'); }
    for (x = 0; x < 420; x += 5) { var h2 = 4 + Math.floor(r() * 10); B.rect(x, 150 - h2, 5, h2 + 2, x % 2 ? '#4a4258' : '#544a62'); if (r() < 0.6) B.set(x + 2, 152 - h2 + Math.floor(r() * h2), '#f0d890'); }
    B.haze(0, 136, 420, 46, '#8a6a74', function (xx, yy) { return 0.3 - (yy - 136) / 160; });
    // la Javier Prado de este a oeste, con su río de faros
    B.poly([[0, 200], [640, 176], [640, 184], [0, 210]], '#3a3a44');
    for (x = 0; x < 640; x += 6) { B.set(x, 203 - x * 0.039, '#ffe0a0'); B.set(x + 3, 206 - x * 0.039, '#ff5a4a'); }
    // el Golf de San Isidro: el verde que corta la ciudad, con sus árboles
    B.poly([[40, 230], [140, 214], [320, 212], [420, 222], [380, 270], [20, 270]], '#3e6a3a');
    B.poly([[100, 240], [200, 228], [300, 232], [280, 256], [120, 258]], '#4a7a42');
    for (i = 0; i < 60; i++) { x = 30 + Math.floor(r() * 380); y = 216 + Math.floor(r() * 50); B.ell(x, y, 3, 2, '#2a4a2a'); }
    B.ell(220, 244, 5, 2, '#d8c890'); B.rect(232, 236, 1, 8, '#e8e8e8'); B.rect(233, 236, 4, 2, '#d8202c');
    // torres de San Isidro en primer plano a los lados
    [[0, 70, 46, '#22263a'], [52, 110, 30, '#1c2034'], [560, 90, 44, '#22263a'], [606, 60, 34, '#262a40']].forEach(function (t) {
      B.rect(t[0], t[1], t[2], GH - t[1], t[3]);
      for (y = t[1] + 3; y < GH; y += 4) for (x = t[0] + 2; x < t[0] + t[2] - 1; x += 3) if (r() < 0.25) B.set(x, y, '#f0d890');
      B.haze(t[0], t[1], Math.floor(t[2] / 2), GH - t[1], '#d8806a', function (xx, yy) { return 0.25 - (yy - t[1]) / 400; });
    });
    return B.done();
  }
  function live(t, calm, g) {
    var i;
    // el rotor del helicóptero gira lento (se va apagando)
    var sp = calm ? 0.6 : 2.2, a = t * sp;
    g.globalAlpha = 0.55; g.fillStyle = '#131015';
    var L = 78; g.fillRect(Math.round(96 - Math.abs(Math.cos(a)) * L), 166, Math.round(Math.abs(Math.cos(a)) * L * 2), 2);
    g.globalAlpha = 1;
    // las luces rojas de las antenas de las torres parpadean
    var on = Math.sin(t * 3) > 0;
    [[233, 20], [289, 74], [455, 76], [207, 74]].forEach(function (q, k) { if (on !== (k % 2 === 1)) { rc(g, '#ff3a3a', q[0], q[1], 2, 2); g.globalAlpha = 0.3; rc(g, '#ff3a3a', q[0] - 2, q[1] - 2, 6, 6); g.globalAlpha = 1; } });
    // la luz verde de la cruz de las neveras, como un latido
    g.globalAlpha = 0.25 + 0.2 * Math.sin(t * 2.4); rc(g, '#8affb8', 325, 220, 18, 12); g.globalAlpha = 1;
    // hojas de papel que se lleva el viento (las cartas de despido)
    for (i = 0; i < 5; i++) { var px = (i * 113 + t * (40 + i * 6)) % (GW + 30) - 15, py = 60 + i * 22 + Math.sin(t * 2 + i) * 8, f = Math.floor(t * 6 + i) % 2; rc(g, '#131015', px - 2, py - 1, 6, f ? 4 : 2); rc(g, '#ffb6c8', px - 1, py, 4, f ? 2 : 1); }
  }
  function vistaAnim(camX, tAbs, g) {
    var lx = 486 - camX, on = (Math.sin(tAbs * 4) > 0) ? 1 : 0.35;   // la luz verde del laboratorio, en la ladera del Morro
    g.globalAlpha = 0.35 * on; rc(g, '#3adc80', lx - 4, 106, 9, 9); g.globalAlpha = on; rc(g, '#8affb8', lx - 1, 109, 3, 3); g.globalAlpha = 1;
    // un avión que cruza alto
    var ax = (tAbs * 18) % 760 - 60 - camX * 0.3; rc(g, '#e8e0d0', ax, 30, 6, 1); if (Math.floor(tAbs * 3) % 2) rc(g, '#ff3a3a', ax + 6, 30, 1, 1);
  }
  function bossSet(pose, t) {
    var A = ACH.si && ACH.si.art, S = null;
    try { S = A && A.jefe ? A.jefe('ceo') : null; } catch (e) { S = null; }
    if (!S) return null;
    if (pose === 'cae') return anch(S.hurt);
    if (pose === 'señala') return anch(S.wind || pick(S.idle, 0));
    return anch(pick(S.idle, Math.floor(t * 1.2) % 2));
  }

  D.register('ceo', {
    key: 'achorado.cine.ceo.v1', dlgId: 'sanisidro.despedida', quien: 'ceo', alias: ['ceo'], nombre: 'MAXIMILIANO LUCRO',
    label: ['SAN ISIDRO, AL ATARDECER', 'El helipuerto de la Torre Lucro, piso 30'],
    vistaLabel: ['AL SUR, EL MORRO SOLAR', 'Donde nació la cura'],
    caras: { boss: 'triste', alex: 'serio' },
    panel: ['#10141e', '#2a3450', '#e8c22a'],
    bossX: 334, bossY: 226, alexX: 214, alexY: 246, sitDrop: 16, frontOver: true, cropY: 214,
    bakeAll: function () { return { bg: bakeBg(), front: bakeFront(), vista: bakeVista() }; },
    live: live, vistaAnim: vistaAnim, exitTo: [404, 186],
    boss: bossSet,
    lines: [{ quien: 'ceo', cara: 'triste', texto: 'Treinta pisos, un helipuerto, tres directorios… y no pude comprar ni una mañana más.' }],
    music: { bpm: 80, root: 57, prog: [[0, 4, 11], [5, 9, 16], [2, 5, 12], [7, 11, 17]], mel: [11, 9, 7, 4, 5, 7, 4, 2], tone: 'piano', amb: 'none' },
    exitDir: 1
  });
})();
