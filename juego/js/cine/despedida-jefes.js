/* ACHORADO — js/cine/despedida-jefes.js → fichas nuevas de ACH.despedida (pedido del dueño, 2026-11-30: «un video corto después de
   vencer a cada jefe de cada nivel»). Antes solo lo tenían el Maestro Wantán, el Dr. Guardia, el Tinajón, el General (despedida.js)
   y el Jaranón (js/barranco/final.js). Aquí, los que faltaban:
     'chofer'     · Av. Gambetta, al atardecer: El Chofer se sienta en unas llantas junto a su combi chocada. Vista: el cerro y su escalera,
                    con la cruz arriba (todavía apagada).                         → js/engine/gambetta.js (choferDeath)
     'presidenta' · la cima del cerro, al anochecer: la Presidenta del Comité se sienta en un cilindro del comité. Vista: la ciudad de
                    noche y, al sur, las torres de Miraflores junto al mar. La cruz se prende al final.   → js/engine/presidenta.js
     'chancaca'   · Parque Kennedy, de noche: Doña Chancaca se sienta en un balde de masa, entre picarones regados. Vista: el malecón,
                    el faro y las luces de Larcomar en el acantilado.             → js/miraflores/jefa.js (afterDeath)
     'caserita'   · la feria de Jesús María, al atardecer: Doña Caserita se sienta en sus jabas de fruta. Vista: las torres de la
                    Residencial San Felipe y, al fondo, la cruz verde de la clínica.   → js/jesusmaria/jefe.js (subnivel 1)
   Mismo montaje que las demás (plano general → contraplano de retratos → la vista de lo que sigue → diálogo → salida); cada ficha trae
   su arte horneado (bakeAll), animaciones (live, vistaAnim, extra) y adónde se va Alexander (exitTo). Las líneas del diálogo las pasa
   el nivel (opts.lines); las de aquí son solo de respaldo. Traducciones: js/idiomas/despedidas.js.
   Se carga después de js/cine/despedida.js. */
(function () {
  'use strict';
  var ACH = window.ACH = window.ACH || {};
  var D = ACH.despedida;
  if (!D || !D.register || !D.kit) { try { console.warn('[despedida-jefes] falta ACH.despedida'); } catch (e) { /* nada */ } return; }
  var K = D.kit, Buf = K.Buf, RNG = K.RNG, bay = K.bay, rc = K.rc, anch = K.anch, pick = K.pick, okSpr = K.okSpr, shade = K.shade, ramp = K.ramp, GW = K.GW, GH = K.GH;

  // un sprite del juego pegado sobre un lienzo ya horneado (ancla en los pies, escala entera, sin suavizado)
  function paste(c, s, x, y, sc, flip) {
    if (!okSpr(s)) return;
    var g = c.getContext('2d'); g.imageSmoothingEnabled = false;
    var ax = s.ax == null ? s.width / 2 : s.ax, ay = s.ay == null ? s.height - 1 : s.ay;
    g.save(); g.translate(Math.round(x), Math.round(y)); if (flip) g.scale(-1, 1);
    g.drawImage(s, Math.round(-ax * sc), Math.round(-ay * sc), s.width * sc, s.height * sc); g.restore();
  }
  function blink(t, k) { return Math.sin(t * 7.3 + k * 2.9) + Math.sin(t * 3.1 + k) > -1.2; }
  function city(B, r, x0, x1, y0, y1, n, cols) {   // luces de ciudad regadas (más densas abajo)
    for (var i = 0; i < n; i++) { var x = x0 + Math.floor(r() * (x1 - x0)), y = y0 + Math.floor(Math.pow(r(), .8) * (y1 - y0)); B.set(x, y, cols[i % cols.length]); if (r() < .25) B.set(x + 1, y, cols[(i + 1) % cols.length]); }
  }
  function inPoly(pts, x, y) {
    var ins = false;
    for (var i = 0, j = pts.length - 1; i < pts.length; j = i++) { var a = pts[i], b = pts[j]; if ((a[1] > y) !== (b[1] > y) && x < (b[0] - a[0]) * (y - a[1]) / (b[1] - a[1]) + a[0]) ins = !ins; }
    return ins;
  }
  // una casa del cerro: ladrillo sin tarrajear o pintada, losa de cemento, fierros arriba, una ventana (a veces dos, desparejas) y puerta
  var LADRILLO = { '#9a5a3a': 1, '#a8684a': 1, '#8a4e34': 1 };
  function casa(B, r, x, y, w, h, col, dim) {
    var f = dim || 1, body = shade(col, .9 * f);
    B.rect(x, y, w, h, shade(col, .6 * f)); B.rect(x + 1, y + 1, w - 2, h - 1, body);
    if (LADRILLO[col]) for (var j = y + 3; j < y + h; j += 3) { B.rect(x + 1, j, w - 2, 1, shade(col, .78 * f)); for (var i = x + 2 + (j % 2) * 3; i < x + w - 1; i += 6) B.set(i, j - 1, shade(col, .78 * f)); }
    B.rect(x, y, w, 2, shade('#9a9488', f));
    if (r() < .45) for (i = x + 1; i < x + w - 1; i += 3 + Math.floor(r() * 3)) B.rect(i, y - 2 - Math.floor(r() * 2), 1, 3, '#5a5a62');
    var lit = r() < .35, wx = x + 2 + Math.floor(r() * Math.max(1, w - 8)), wy = y + 3 + Math.floor(r() * Math.max(1, h - 9));
    B.rect(wx - 1, wy - 1, 6, 6, shade('#2a2430', f)); B.rect(wx, wy, 4, 4, lit ? '#f0c878' : shade('#3a3440', f)); if (lit) B.rect(wx, wy, 4, 1, '#f8e0a0');
    if (w > 17 && r() < .5) { var w2 = wx < x + w / 2 ? x + w - 7 : x + 2; B.rect(w2, y + h - 8, 5, 7, shade('#3a2a24', f)); }   // puerta
  }
  function llanta(B, cx, cy) { B.ell(cx, cy, 22, 9, '#131015'); B.ell(cx, cy, 20, 7, '#26262c'); B.ell(cx, cy - 1, 12, 4, '#3a3a42'); B.ell(cx, cy - 1, 8, 2.5, '#16161a'); B.rect(cx - 18, cy - 4, 6, 1, '#4a4a52'); }

  /* ================================================================ EL CHOFER · Av. Gambetta ================================================================ */
  function bakeChofer() {
    var r = RNG(211), B = new Buf(GW, GH), i, j, x, y;
    // panza de burro que se tiñe de naranja al atardecer
    B.grad(0, 0, GW, 150, ['#4a4652', '#5e535e', '#7a6064', '#a07266', '#c88a6a', '#dca478']);
    B.haze(0, 0, GW, 90, '#56505c', function (xx, yy) { return .45 - yy / 160 + .2 * Math.sin(xx * .018 + yy * .15); });
    // el puerto al fondo a la izquierda: grúa y contenedores
    B.rect(40, 54, 6, 100, '#3a3844'); B.rect(96, 54, 6, 100, '#3a3844'); B.rect(20, 50, 130, 6, '#3a3844'); B.rect(120, 40, 4, 16, '#3a3844'); B.line(40, 56, 102, 150, '#3a3844'); B.line(102, 56, 40, 150, '#3a3844');
    var CT = ['#a83a2a', '#2a5a8a', '#c88a2a', '#3a7a4a', '#7a3a5a', '#4a6a7a'];
    for (j = 0; j < 3; j++) for (x = 0; x < 230 - j * 40; x += 34) {
      var cc = CT[(x / 34 + j * 2) % CT.length | 0]; y = 150 - j * 14;
      B.rect(x, y, 33, 14, shade(cc, .8)); B.rect(x + 1, y + 1, 31, 12, cc); for (i = x + 3; i < x + 31; i += 3) B.rect(i, y + 2, 1, 10, shade(cc, .85));
    }
    B.rect(0, 150, 330, 26, '#56504e'); B.rect(0, 164, 330, 12, '#4a4644'); for (x = 0; x < 330; x += 7) B.rect(x, 164, 3, 1, '#6a6460');   // el patio del puerto
    // el cerro a la derecha: casas de ladrillo apiladas, alguna pintada, y la escalera de cemento en zigzag
    B.poly([[250, 176], [300, 120], [360, 74], [420, 40], [480, 22], [480, 176]], '#5a4a40');
    var HC = ['#9a5a3a', '#a8684a', '#8a4e34', '#b8a890', '#5a8aa8', '#c8a84a', '#a85a6a', '#9a5a3a'], CERRO = [[250, 176], [300, 120], [360, 74], [420, 40], [480, 22], [480, 176]];
    for (y = 28; y < 168; y += 12 + Math.floor(r() * 3)) for (x = 246 + Math.floor(r() * 10); x < GW; x += 17 + Math.floor(r() * 9)) {
      var hw = 15 + Math.floor(r() * 7), hh = 11 + Math.floor(r() * 4);
      if (!inPoly(CERRO, x + hw / 2, y + 2) || r() < .08) continue;
      casa(B, r, x, y, hw, Math.min(hh, 176 - y), HC[Math.floor(r() * HC.length)]);
    }
    // la escalera: sube desde la vereda hacia arriba a la derecha
    var sx = 440, sy = 176;
    for (i = 0; i < 9; i++) { var nx = i % 2 ? sx + 22 : sx - 22, ny = sy - 16; B.line(sx, sy, nx, ny, '#c8c2b4'); B.line(sx + 1, sy, nx + 1, ny, '#c8c2b4'); B.line(sx, sy + 1, nx, ny + 1, '#8a867c'); sx = nx; sy = ny; if (sy < 40) break; }
    // poste con sus cables
    B.rect(196, 40, 4, 140, '#2e2c32'); B.rect(186, 46, 24, 3, '#2e2c32');
    for (i = 0; i < 3; i++) for (x = 0; x < GW; x++) { var cy = 48 + i * 4 + Math.round(Math.pow((x - 198) / 160, 2) * 14); B.set(x, cy, '#2a2830'); }
    // la vereda y la pista
    B.rect(0, 176, GW, 8, '#8a8a84'); B.rect(0, 176, GW, 1, '#a8a8a0'); B.rect(0, 183, GW, 2, '#5a5a56');
    B.grad(0, 185, GW, GH - 185, ['#48484e', '#525258', '#5c5c60', '#64646a']);
    for (x = -20; x < GW; x += 46) B.rect(x, 228, 24, 3, '#c8c4b0');
    for (i = 0; i < 260; i++) B.set(Math.floor(r() * GW), 186 + Math.floor(r() * 84), r() < .5 ? '#3e3e44' : '#6a6a70');
    // las calaminas que tapaban la escalera, tiradas
    function calamina(x0, y0, w, h, rust) { B.rect(x0, y0, w, h, '#4a4e52'); for (var k = x0 + 1; k < x0 + w - 1; k += 3) { B.rect(k, y0 + 1, 2, h - 2, '#8a8e92'); B.rect(k + 2, y0 + 1, 1, h - 2, '#6a6e72'); } if (rust) B.haze(x0, y0, w, h, '#9a5a3a', function (xx, yy) { return .4 + .3 * Math.sin(xx * .6 + yy * .9); }); }
    calamina(410, 168, 52, 14, true); calamina(448, 182, 32, 10, false);
    // basura y vidrios del choque
    [[120, 214], [160, 246], [250, 236], [290, 258], [420, 250]].forEach(function (p) { B.rect(p[0], p[1], 2, 1, '#c8dce4'); B.rect(p[0] + 3, p[1] + 1, 1, 1, '#a8c0c8'); });
    var c = B.done();
    // la combi chocada (el sprite del juego, a escala 2) contra el cerro
    var gb = ACH.sprites && ACH.sprites.gb, cs = null;
    try { cs = gb && gb.chofer ? gb.chofer('dead', 0) : null; } catch (e) { cs = null; }
    if (okSpr(cs)) {
      // el chofer ya no está al volante (está sentado afuera): se tapa su cabeza en el parabrisas con el color del vidrio de al lado
      var cp = K.mk(cs.width, cs.height), cg = K.ctx2(cp), wx = cs.width - 28, wy = 16;
      cg.drawImage(cs, 0, 0); cp.ax = cs.ax; cp.ay = cs.ay;
      try { var px = cg.getImageData(wx - 3, wy + 5, 1, 1).data; if (px[3] > 200) { cg.fillStyle = 'rgb(' + px[0] + ',' + px[1] + ',' + px[2] + ')'; cg.fillRect(wx - 1, wy - 2, 7, 8); } } catch (e) { /* nada */ }
      paste(c, cp, 376, 214, 2, false);
    }
    return c;
  }
  function bakeChoferFront() {   // las llantas donde se sienta
    var B = new Buf(GW, GH);
    llanta(B, 318, 240); llanta(B, 318, 226); llanta(B, 354, 246);
    B.ell(326, 250, 46, 4, '#26262c', function (x, y) { return bay(x, y) < .55; });
    return B.done();
  }
  function bakeChoferVista() {   // 640×270: el cerro y su escalera; arriba, la cruz todavía apagada
    var r = RNG(223), VW = 640, B = new Buf(VW, GH), x, y, i;
    B.grad(0, 0, VW, 200, ['#3e3a4c', '#544a5a', '#74586a', '#9a6a66', '#c48a6c', '#d8a07a']);
    B.haze(0, 0, VW, 110, '#4a4458', function (xx, yy) { return .35 + .25 * Math.sin(xx * .012 + yy * .13); });
    B.poly([[0, 270], [0, 200], [120, 170], [260, 120], [380, 80], [470, 56], [540, 50], [600, 62], [640, 76], [640, 270]], '#4e4038');
    var HC = ['#9a5a3a', '#a8684a', '#8a4e34', '#b8a890', '#5a8aa8', '#c8a84a', '#a85a6a'], CERRO = [[0, 270], [0, 200], [120, 170], [260, 120], [380, 80], [470, 56], [540, 50], [600, 62], [640, 76], [640, 270]];
    for (y = 62; y < 270; y += 11 + Math.floor(r() * 3)) for (x = Math.floor(r() * 8) - 8; x < VW; x += 15 + Math.floor(r() * 9)) {
      var hw = 14 + Math.floor(r() * 6);
      if (!inPoly(CERRO, x + hw / 2, y - 4) || (Math.abs(x - 530) < 30 && y < 84) || r() < .07) continue;
      casa(B, r, x, y, hw, 11 + Math.floor(r() * 3), HC[Math.floor(r() * HC.length)], .62 + .3 * (y / 270));
    }
    // la escalera en zigzag hasta la cima
    var sx = 150, sy = 270;
    while (sy > 70) { var nx = sx + 30 + Math.floor(r() * 14), ny = sy - 18; B.line(sx, sy, nx, ny, '#d8d2c4'); B.line(sx, sy + 1, nx, ny + 1, '#9a9488'); sx = nx; sy = ny; if (sx > 530) break; nx = sx - 18; ny = sy - 10; B.line(sx, sy, nx, ny, '#d8d2c4'); B.line(sx, sy + 1, nx, ny + 1, '#9a9488'); sx = nx; sy = ny; }
    // la cruz, a contraluz
    var kx = 530, ky = 18; B.rect(kx - 3, ky, 6, 40, '#2a2430'); B.rect(kx - 13, ky + 9, 26, 5, '#2a2430'); B.rect(kx - 8, ky + 40, 16, 4, '#2a2430');
    return B.done();
  }
  function liveChofer(t, calm, g) {
    // las intermitentes de la combi
    if (!calm && Math.floor(t * 2.2) % 2) { rc(g, '#ffb020', 466, 178, 4, 3); rc(g, '#ffb020', 282, 180, 3, 3); g.globalAlpha = .3; rc(g, '#ffb020', 460, 172, 16, 14); g.globalAlpha = 1; }
    // humo del motor
    for (var i = 0; i < 7; i++) { var k = (t * .35 + i / 7) % 1, x = 456 + Math.sin(t + i * 2) * 4 + k * 10, y = 166 - k * 70; g.globalAlpha = .45 * (1 - k); rc(g, '#8a8690', x - 3 - k * 6, y, 6 + k * 12, 5 + k * 6); }
    g.globalAlpha = 1;
    // gallinazos dando vueltas sobre el cerro
    for (i = 0; i < 3; i++) { var a = t * (.5 + i * .12) + i * 2.1, gx = 380 + Math.cos(a) * (40 + i * 14), gy = 26 + i * 8 + Math.sin(a) * 8, f = Math.floor(t * 3 + i) % 2; rc(g, '#1c1a20', gx - 1, gy, 3, 1); rc(g, '#1c1a20', gx - 4, gy - f, 3, 1); rc(g, '#1c1a20', gx + 2, gy - f, 3, 1); }
  }

  /* ================================================================ LA PRESIDENTA · la cima del cerro ================================================================ */
  function bakePresidenta() {
    var r = RNG(307), B = new Buf(GW, GH), i, x, y;
    B.grad(0, 0, GW, 148, ['#221e38', '#302848', '#4a3254', '#704058', '#9a5658', '#c2765e']);
    for (i = 0; i < 30; i++) B.set(Math.floor(r() * GW), Math.floor(r() * 50), r() < .5 ? '#c8c8e0' : '#8a8aa8');
    B.haze(0, 30, GW, 100, '#3a2e4c', function (xx, yy) { return .3 + .25 * Math.sin(xx * .02 + yy * .1); });
    // la ciudad allá abajo, ya prendiendo sus luces
    B.grad(0, 140, GW, 22, ['#3a2c3c', '#2e2632', '#262028']);
    city(B, r, 0, GW, 142, 162, 420, ['#e8c070', '#f0e6c0', '#e8c070', '#7aa0d0', '#e07a50']);
    // la pirca del borde de la explanada
    for (x = 0; x < GW; x += 9) { var h = 6 + (x * 7 % 5); B.rect(x, 160 - h, 9, h + 4, '#5a5048'); B.rect(x + 1, 161 - h, 7, 2, '#7a6e60'); }
    // la explanada: tierra apisonada y piedras
    B.grad(0, 164, GW, GH - 164, ['#6a5e52', '#74685a', '#7e7262', '#887a68']);
    for (i = 0; i < 300; i++) { x = Math.floor(r() * GW); y = 166 + Math.floor(r() * 104); B.rect(x, y, 1 + Math.floor(r() * 3), 1, r() < .5 ? '#5a5046' : '#9a8c78'); }
    for (i = -10; i <= 10; i++) B.line(240 + i * 26, 164, 240 + i * 66, GH, '#7a6e60');
    // la cruz grande a la derecha, sobre su base de cemento
    var kx = 420; B.rect(kx - 30, 150, 60, 14, '#8a8478'); B.rect(kx - 22, 140, 44, 10, '#9a9488'); B.rect(kx - 30, 150, 60, 1, '#b0aa9c');
    B.rect(kx - 5, 34, 10, 108, '#d8d4c8'); B.rect(kx + 2, 34, 3, 108, '#aaa498'); B.rect(kx - 26, 58, 52, 9, '#d8d4c8'); B.rect(kx - 26, 64, 52, 3, '#aaa498');
    for (y = 40; y < 140; y += 8) B.rect(kx - 1, y, 2, 2, '#6a6458'); for (x = kx - 22; x < kx + 24; x += 8) B.rect(x, 61, 2, 2, '#6a6458');   // los focos apagados
    // los cilindros azules del comité y la mesa con la banda
    function cil(cx, by) { B.rect(cx - 13, by - 34, 26, 34, '#1a3a7a'); B.rect(cx - 12, by - 33, 24, 32, '#2a5aa8'); B.rect(cx - 8, by - 33, 4, 32, '#4a7ac8'); for (var k = by - 28; k < by; k += 8) B.rect(cx - 12, k, 24, 1, '#1e4a90'); B.ell(cx, by - 34, 12, 4, '#3a6ab8'); B.ell(cx, by - 34, 5, 2, '#1a3a7a'); }
    cil(46, 196); cil(76, 190); cil(470, 204);
    B.rect(110, 176, 84, 4, '#c8c0a8'); B.rect(114, 180, 3, 22, '#6a6458'); B.rect(186, 180, 3, 22, '#6a6458');
    B.rect(112, 180, 80, 14, '#e8e4d8'); B.rect(112, 180, 26, 14, '#c8282c'); B.rect(166, 180, 26, 14, '#c8282c'); B.rect(149, 184, 6, 6, '#e8c22a');   // la banda del comité (sin letras)
    // sillas de plástico apiladas y una tirada
    function silla(x0, y0, col) { B.rect(x0, y0, 14, 3, col); B.rect(x0 + 1, y0 - 12, 12, 2, col); B.rect(x0 + 1, y0 - 12, 2, 12, col); B.rect(x0 + 11, y0 - 12, 2, 12, col); B.rect(x0 + 1, y0 + 3, 2, 10, shade(col, .7)); B.rect(x0 + 11, y0 + 3, 2, 10, shade(col, .7)); }
    silla(208, 186, '#c8402c'); silla(208, 182, '#c8402c'); silla(228, 196, '#2a8a5a');
    // el megáfono en el piso y las ollas regadas
    B.poly([[150, 252], [168, 246], [168, 260], [150, 256]], '#e8e4d8'); B.rect(144, 252, 7, 5, '#3a3a40'); B.ell(169, 253, 3, 7, '#b8b4a8');
    [[90, 236], [250, 250], [400, 240]].forEach(function (p) { B.ell(p[0], p[1], 9, 4, '#3a3a40'); B.ell(p[0], p[1] - 1, 7, 2.5, '#6a6a70'); });
    // charcos de agua del baldazo
    [[200, 226], [300, 256], [80, 254]].forEach(function (p) { B.ell(p[0], p[1], 22, 5, '#8a9aac', function (xx, yy) { return bay(xx, yy) < .55; }); });
    return B.done();
  }
  function bakePresidentaFront() {   // el cilindro tumbado donde se sienta
    var B = new Buf(GW, GH);
    B.rect(296, 212, 70, 30, '#1a3a7a'); B.rect(297, 213, 68, 28, '#2a5aa8'); B.rect(297, 216, 68, 4, '#4a7ac8');
    for (var x = 304; x < 364; x += 10) B.rect(x, 213, 1, 28, '#1e4a90');
    B.ell(366, 227, 7, 15, '#1a3a7a'); B.ell(366, 227, 6, 14, '#3a6ab8'); B.ell(366, 227, 3, 5, '#1a3a7a');
    B.ell(332, 246, 46, 4, '#3a3430', function (x, y) { return bay(x, y) < .55; });
    return B.done();
  }
  function bakePresidentaVista() {   // 640×270: la ciudad de noche; al fondo a la derecha, las torres de Miraflores junto al mar
    var r = RNG(331), VW = 640, B = new Buf(VW, GH), i, x;
    B.grad(0, 0, VW, 160, ['#141428', '#1c1a34', '#2a2440', '#3e2e4a', '#5a3a50', '#784a54']);
    for (i = 0; i < 60; i++) B.set(Math.floor(r() * VW), Math.floor(r() * 70), r() < .5 ? '#c8c8e0' : '#6a6a88');
    // el mar a la derecha y la costa que se curva
    B.poly([[430, 150], [640, 140], [640, 200], [520, 200]], '#1c2236');
    for (i = 0; i < 50; i++) B.rect(450 + Math.floor(r() * 190), 146 + Math.floor(r() * 50), 2 + Math.floor(r() * 4), 1, '#2e3c58');
    // las torres de Miraflores en el acantilado
    [[470, 40], [486, 56], [500, 30], [516, 48], [532, 36], [548, 60], [562, 44]].forEach(function (q) {
      var w = 12, top = 150 - q[1]; B.rect(q[0], top, w, q[1], '#1e1e2c'); for (var y = top + 3; y < 148; y += 4) for (var xx = q[0] + 2; xx < q[0] + w - 1; xx += 3) if (r() < .45) B.set(xx, y, r() < .7 ? '#f0d890' : '#a8c8f0');
    });
    B.haze(450, 80, 140, 70, '#4a3e58', function (xx, yy) { var d = Math.hypot(xx - 516, (yy - 140) * 1.4); return d < 60 ? .45 * (1 - d / 60) : 0; });
    // la ciudad: un mar de luces hasta el pie del cerro
    B.grad(0, 150, VW, GH - 150, ['#1a1822', '#1e1c26', '#24202a']);
    city(B, r, 0, VW, 152, 262, 1300, ['#e8c070', '#f0e6c0', '#e8c070', '#7aa0d0', '#e07a50', '#e8c070']);
    for (i = 0; i < 7; i++) { var y = 160 + i * 14; B.haze(0, y, VW, 1, '#6a5640', function () { return .4; }); }   // avenidas
    // primer plano: la pirca de la cima
    for (x = 0; x < VW; x += 10) { var h = 14 + (x * 7 % 9); B.rect(x, GH - h, 10, h, '#2a2428'); B.rect(x + 1, GH - h, 8, 2, '#3e363a'); }
    return B.done();
  }
  function livePresidenta(t, calm, g) {
    // los focos de la cruz se prenden cuando Alexander se va hacia ella (la cruz «se prendió»)
    var kx = 420, on = calm ? 1 : (Math.sin(t * 6) > .85 ? .5 : 0);
    if (on > 0) {
      g.globalAlpha = .22 * on; rc(g, '#fff2b0', kx - 34, 28, 68, 120); g.globalAlpha = on;
      for (var y = 40; y < 140; y += 8) rc(g, '#fff6c8', kx - 1, y, 2, 2);
      for (var x = kx - 22; x < kx + 24; x += 8) rc(g, '#fff6c8', x, 61, 2, 2);
      g.globalAlpha = 1;
    }
    // la banda del comité ondea un poco
    var w = Math.round(Math.sin(t * 2.4) * 1.2); rc(g, '#c8282c', 112, 193 + w, 26, 1); rc(g, '#e8e4d8', 138, 193, 28, 1); rc(g, '#c8282c', 166, 193 - w, 26, 1);
    // luciérnagas de la ciudad: un par de autos que suben por la avenida de abajo
    for (var i = 0; i < 4; i++) { var k = (t * .05 + i / 4) % 1; rc(g, i % 2 ? '#ff6a4a' : '#fff2c8', Math.round(k * GW), 156 + (i % 2) * 3, 2, 1); }
  }

  /* ================================================================ DOÑA CHANCACA · Parque Kennedy ================================================================ */
  var NEON = ['#ff3aa0', '#3adc50', '#f2e63c', '#38c8e8'];
  function bakeChancaca() {
    var r = RNG(401), B = new Buf(GW, GH), i, x, y;
    B.grad(0, 0, GW, 120, ['#0c0e1c', '#121630', '#1c1c38', '#2c2440', '#3e2c44']);
    B.haze(0, 40, GW, 80, '#3a2c48', function (xx, yy) { return (yy - 40) / 110 + .1 * Math.sin(xx * .03); });
    // la Calle de las Pizzas a la derecha: casas de dos pisos con balcones y letreros de neón (sin letras)
    var FC = ['#d8b890', '#c88a6a', '#e8d8a8', '#a8c8b8', '#d8a0a0'];
    for (x = 200; x < GW; x += 70) {
      var fc = FC[(x / 70 | 0) % FC.length], top = 40 + (x % 3) * 8;
      B.rect(x, top, 68, 150 - top, shade(fc, .55)); B.rect(x + 1, top + 1, 66, 148 - top, shade(fc, .72));
      B.rect(x - 2, top - 4, 72, 5, shade(fc, .4));
      for (i = 0; i < 3; i++) { B.rect(x + 6 + i * 21, top + 12, 14, 20, '#2a1e1a'); B.rect(x + 7 + i * 21, top + 13, 12, 18, r() < .55 ? '#e8b060' : '#3a2c30'); }
      B.rect(x + 2, top + 34, 64, 4, '#3a2a24'); for (i = x + 4; i < x + 66; i += 4) B.rect(i, top + 38, 1, 8, '#3a2a24');   // balcón
      B.rect(x + 8, top + 58, 52, 12, '#16121c'); B.rect(x + 10, top + 60, 48, 8, NEON[(x / 70 | 0) % NEON.length]);   // letrero de neón
      B.rect(x + 6, 120, 56, 30, '#2a1e1a'); B.rect(x + 8, 122, 52, 28, '#f0c070'); for (i = x + 12; i < x + 58; i += 12) B.rect(i, 134, 8, 16, '#c87a3a');   // puertas iluminadas
    }
    B.rect(0, 150, GW, 36, '#2e2a30'); B.rect(196, 150, GW - 196, 6, '#6a6266'); B.rect(196, 155, GW - 196, 1, '#3a3438');   // la vereda de la calle y la pista
    for (x = 200; x < GW; x += 30) B.rect(x, 170, 14, 2, '#a8a090');
    B.grad(0, 150, 196, 36, ['#16261a', '#1e2c20', '#28322a']);   // el pasto del parque
    // el parque a la izquierda: ficus, faroles y bancas
    B.ell(60, 60, 70, 48, '#0e1a14'); B.ell(140, 74, 60, 40, '#122016'); B.ell(20, 100, 50, 36, '#16261a');
    B.haze(0, 20, 210, 110, '#1e3424', function (xx, yy) { return .35 + .3 * Math.sin(xx * .4) * Math.sin(yy * .5); });
    B.rect(52, 100, 7, 60, '#1c1612'); B.rect(132, 104, 6, 56, '#1c1612');
    [[92, 172], [182, 168]].forEach(function (q) { B.rect(q[0], q[1] - 62, 3, 62, '#2a3a32'); B.ell(q[0] + 1, q[1] - 65, 5, 5, '#f8e8b0'); B.haze(q[0] - 40, q[1] - 70, 84, 80, '#5a4a32', function (xx, yy) { var d = Math.hypot(xx - q[0], yy - q[1] + 64); return d < 38 ? .45 * (1 - d / 38) : 0; }); });
    function banca(x0, y0) { B.rect(x0, y0, 40, 3, '#5a3a24'); B.rect(x0, y0 - 8, 40, 3, '#5a3a24'); B.rect(x0 + 3, y0 + 3, 2, 8, '#2a2a30'); B.rect(x0 + 35, y0 + 3, 2, 8, '#2a2a30'); }
    banca(20, 176); banca(120, 178);
    // los gatos del parque (siluetas; los ojos se prenden en vivo)
    function gato(cx, cy, col) { B.ell(cx, cy, 6, 4, col); B.ell(cx + 5, cy - 5, 3.5, 3.5, col); B.set(cx + 3, cy - 9, col); B.set(cx + 7, cy - 9, col); B.rect(cx - 8, cy - 4, 2, 5, col); }
    gato(36, 170, '#e8a050'); gato(142, 172, '#2a2428'); gato(70, 192, '#d8d4cc');
    // el piso: adoquines del parque y la vereda
    B.grad(0, 186, GW, GH - 186, ['#4a4448', '#544e50', '#5c5658', '#645e60']);
    for (y = 190; y < GH; y += Math.round(4 + (y - 186) * .2)) B.rect(0, y, GW, 1, '#3e383c');
    for (i = -14; i <= 14; i++) B.line(240 + i * 20, 186, 240 + i * 60, GH, '#423c40');
    // los charcos de miel y los picarones regados
    [[150, 236, 26], [280, 254, 20], [420, 230, 30], [60, 250, 18]].forEach(function (p) { B.ell(p[0], p[1], p[2], 6, '#c88a2a', function (xx, yy) { return bay(xx, yy) < .7; }); B.ell(p[0] - 4, p[1] - 1, p[2] * .4, 2, '#f0c060'); });
    [[132, 228], [174, 244], [300, 240], [404, 252], [440, 222], [246, 262]].forEach(function (p) { B.ell(p[0], p[1], 5, 3, '#8a4a1a'); B.ell(p[0], p[1], 4, 2, '#c8782a'); B.rect(p[0] - 1, p[1], 2, 1, '#5a2e12'); });
    var c = B.done();
    // la carretilla de picarones, rota (el sprite del juego)
    var m = ACH.sprites && ACH.sprites.mira, cs = null;
    try { cs = m && m.carretillaPicarones ? pick(m.carretillaPicarones.broken, 0) : null; } catch (e) { cs = null; }
    if (okSpr(cs)) paste(c, anch(cs), 430, 214, 2, false);
    return c;
  }
  function bakeChancacaFront() {   // el balde de masa volteado donde se sienta
    var B = new Buf(GW, GH);
    B.poly([[304, 248], [310, 220], [352, 220], [358, 248]], '#131015'); B.poly([[306, 246], [312, 222], [350, 222], [356, 246]], '#e8e4d8');
    B.rect(308, 228, 46, 4, '#2a62d0'); B.rect(311, 222, 6, 24, '#f8f6f0'); B.rect(346, 222, 4, 24, '#c8c4b8');
    B.ell(331, 248, 30, 3, '#c88a2a', function (x, y) { return bay(x, y) < .8; });
    B.ell(330, 252, 44, 4, '#2a2428', function (x, y) { return bay(x, y) < .5; });
    return B.done();
  }
  function bakeChancacaVista() {   // 640×270: el malecón de noche; el faro, Larcomar en el acantilado y la Costa Verde abajo
    var r = RNG(433), VW = 640, B = new Buf(VW, GH), i, x;
    B.grad(0, 0, VW, 150, ['#0a0c1c', '#10142c', '#181c38', '#242444', '#30284a']);
    for (i = 0; i < 70; i++) B.set(Math.floor(r() * VW), Math.floor(r() * 80), r() < .5 ? '#c8c8e0' : '#6a6a88');
    B.ell(140, 40, 10, 10, '#f2ecd0'); B.ell(144, 37, 9, 9, '#181c38', function (xx) { return xx > 141; });
    // el mar a la izquierda con el reflejo de la luna
    B.grad(0, 130, 400, 140, ['#141c34', '#18223c', '#1c2844', '#202c48']);
    for (i = 0; i < 90; i++) { x = Math.floor(r() * 400); var y = 132 + Math.floor(r() * 138); B.rect(x, y, 2 + Math.floor(r() * 6), 1, Math.abs(x - 140) < 14 + (y - 130) * .2 ? '#c8c8b0' : '#2e3c58'); }
    // el acantilado a la derecha, con Larcomar metido en la roca
    var ACANT = [[360, 270], [380, 160], [410, 120], [450, 104], [640, 100], [640, 270]];
    B.poly(ACANT, '#3a3028');
    B.haze(360, 100, 280, 170, '#4a3e32', function (xx, yy) { return inPoly(ACANT, xx + .5, yy + .5) ? .35 + .3 * Math.sin(xx * .09 + yy * .05) * Math.sin(yy * .3) : 0; });
    B.rect(440, 150, 150, 40, '#2a221c');
    for (var row = 0; row < 3; row++) for (x = 446 + row * 6; x < 584 - row * 6; x += 7) { B.rect(x, 154 + row * 12, 5, 7, r() < .8 ? '#f0c878' : '#a8d0f0'); }
    B.rect(440, 188, 150, 2, '#8a7a5a');
    // la Costa Verde abajo: la pista pegada al mar
    B.poly([[300, 262], [640, 238], [640, 246], [300, 270]], '#2a2a30'); for (x = 300; x < 640; x += 18) B.rect(x, 263 - (x - 300) * .07, 8, 1, '#c8c4a8');
    // arriba, el malecón: baranda, el faro de rayas y unas palmeras
    B.rect(380, 96, 260, 4, '#5a5a62');
    for (x = 384; x < 640; x += 10) B.rect(x, 88, 2, 8, '#6a6a72'); B.rect(380, 87, 260, 2, '#7a7a82');
    B.rect(596, 30, 12, 66, '#e8e4d8'); for (var yy = 34; yy < 96; yy += 12) B.rect(596, yy, 12, 6, '#c8282c'); B.rect(594, 24, 16, 6, '#2a2a30'); B.rect(598, 18, 8, 6, '#3a3a40');
    [[470, 96], [530, 96]].forEach(function (q) { B.rect(q[0], q[1] - 40, 3, 40, '#3a2e22'); for (var k = 0; k < 6; k++) B.line(q[0] + 1, q[1] - 40, q[0] + 1 + Math.cos(k) * 16, q[1] - 34 + Math.sin(k * 2) * 4, '#1e3a24'); });
    return B.done();
  }
  function liveChancaca(t, calm, g) {
    var i;
    // los letreros de neón titilan
    for (i = 0; i < 4; i++) { var x = 210 + i * 70, top = 40 + ((200 + i * 70) % 3) * 8; if (!blink(t, i)) { g.globalAlpha = .75; rc(g, '#16121c', x, top + 60, 48, 8); g.globalAlpha = 1; } }
    // la guirnalda de focos cruzando la calle
    for (i = 0; i < 12; i++) { var bx = 206 + i * 23, by = 30 + Math.round(Math.sin(i * .5) * 4 + 4); rc(g, '#2a2228', bx, by - 3, 1, 3); g.globalAlpha = calm ? 1 : (Math.sin(t * 5 + i * 1.7) > -.6 ? 1 : .35); rc(g, i % 3 ? '#ffe08a' : '#ff8ab8', bx - 1, by, 3, 3); g.globalAlpha = 1; }
    // los ojos de los gatos en los arbustos
    [[24, 140], [84, 150], [160, 136], [190, 152]].forEach(function (q, k) { if (Math.sin(t * 1.3 + k * 2.2) > -.3 && (t * 1.7 + k) % 4 > .15) { rc(g, '#c8f060', q[0], q[1], 2, 1); rc(g, '#c8f060', q[0] + 4, q[1], 2, 1); } });
    // un par de abejas que ya no pican: dan vueltas, cansadas
    for (i = 0; i < 3; i++) { var a = t * (1.1 + i * .3) + i * 2, ax = 330 + Math.cos(a) * (26 + i * 8), ay = 140 + Math.sin(a * 1.3) * 12 + i * 6, w = Math.floor(t * 18 + i) % 2; rc(g, '#131015', ax - 2, ay - 1, 5, 4); rc(g, '#f2c41a', ax - 1, ay, 3, 2); rc(g, '#131015', ax, ay, 1, 2); rc(g, '#e8f4ff', ax - 1, ay - 2 - w, 2, 1 + w); }
  }

  /* ================================================================ DOÑA CASERITA · la feria de Jesús María ================================================================ */
  var FRUTA = ['#f08a1a', '#d8282c', '#f2d21a', '#6ab83a', '#e85a2a', '#8a2a5a'];
  function bakeCaserita() {
    var r = RNG(503), B = new Buf(GW, GH), i, x, y;
    B.grad(0, 0, GW, 110, ['#6a6a7a', '#8a7a7c', '#b08a74', '#d4a070', '#e8bc80']);
    B.haze(0, 0, GW, 70, '#7a7484', function (xx, yy) { return .4 - yy / 140 + .2 * Math.sin(xx * .02 + yy * .2); });
    // edificios del barrio al fondo
    for (x = -10; x < GW; x += 38 + Math.floor(r() * 18)) { var bh = 30 + Math.floor(r() * 46), bw = 30 + Math.floor(r() * 16); B.rect(x, 110 - bh, bw, bh + 4, r() < .5 ? '#8a7e80' : '#9a8a84'); for (y = 116 - bh; y < 108; y += 8) for (i = x + 4; i < x + bw - 4; i += 7) B.rect(i, y, 4, 5, r() < .3 ? '#f0d090' : '#5a5260'); }
    // el mercado: muro, techo de calamina
    B.rect(0, 100, GW, 10, '#7a7e84'); for (x = 0; x < GW; x += 4) B.rect(x, 100, 2, 10, '#9aa0a6');
    B.grad(0, 110, GW, 70, ['#d8c8a0', '#cbb994', '#bcaa86']);
    // los puestos: toldos de colores, mesas con montañas de fruta
    var TL = [['#2a62d0', '#4a82f0'], ['#e86a2a', '#f8a050'], ['#e8c22a', '#f8e070'], ['#2f9a5a', '#4aba7a'], ['#c8282c', '#e85a5a']];
    for (i = 0; i < 5; i++) {
      x = 6 + i * 96; var tl = TL[i];
      B.poly([[x, 118], [x + 88, 118], [x + 92, 136], [x - 4, 136]], tl[0]);
      for (var k = 0; k < 6; k++) B.poly([[x + k * 15, 118], [x + k * 15 + 7, 118], [x + k * 15 + 7, 136], [x + k * 15 - 1, 136]], tl[1]);
      for (k = 0; k < 7; k++) B.ell(x + 2 + k * 14, 136, 7, 3, k % 2 ? tl[0] : tl[1], function (xx, yy) { return yy >= 136; });
      B.rect(x + 2, 136, 2, 40, '#5a4a3a'); B.rect(x + 82, 136, 2, 40, '#5a4a3a');
      B.rect(x + 2, 160, 84, 6, '#8a6a42'); B.rect(x + 2, 166, 84, 14, '#6a5032');
      for (k = 0; k < 26; k++) { var fx = x + 8 + Math.floor(r() * 72), fy = 160 - Math.floor(r() * (12 - Math.abs(fx - x - 44) / 7)); B.ell(fx, fy, 2.5, 2.5, FRUTA[(i + k) % FRUTA.length]); }
      if (i % 2 === 0) for (k = 0; k < 3; k++) { B.rect(x + 20 + k * 22, 138, 1, 6, '#5a4a3a'); B.ell(x + 20 + k * 22, 147, 4, 5, '#e8d22a'); }   // racimos de plátano colgados
    }
    // la reja de la arena (abierta)
    for (x = 0; x < GW; x += 6) B.rect(x, 176, 2, 14, '#2f5a3a'); B.rect(0, 176, GW, 2, '#3a7a4a'); B.rect(0, 188, GW, 2, '#2f5a3a');
    B.rect(196, 176, 70, 14, '#cbb994');   // la puerta de la reja, abierta
    // el piso: cemento con fruta aplastada
    B.grad(0, 190, GW, GH - 190, ['#8a8478', '#948e82', '#9e988c', '#a6a094']);
    for (y = 194; y < GH; y += Math.round(4 + (y - 190) * .22)) B.rect(0, y, GW, 1, '#807a6e');
    for (i = -12; i <= 12; i++) B.line(240 + i * 22, 190, 240 + i * 70, GH, '#868074');
    [[120, 230], [260, 250], [420, 238], [60, 258], [180, 262]].forEach(function (p, k) { B.ell(p[0], p[1], 9, 3, k % 2 ? '#c8282c' : '#f08a1a', function (xx, yy) { return bay(xx, yy) < .6; }); B.ell(p[0], p[1], 3, 2, k % 2 ? '#e84a3a' : '#f8b040'); });
    for (i = 0; i < 18; i++) B.ell(30 + Math.floor(r() * 420), 200 + Math.floor(r() * 66), 2.5, 2.5, FRUTA[i % FRUTA.length]);
    // la carretilla volteada a la izquierda y la balanza en el piso
    B.poly([[40, 236], [92, 220], [100, 238], [48, 252]], '#131015'); B.poly([[42, 236], [92, 222], [98, 237], [48, 250]], '#4a7a9a'); B.ell(104, 244, 8, 8, '#131015'); B.ell(104, 244, 5, 5, '#5a5a62'); B.rect(30, 230, 14, 2, '#5a4a3a');
    B.rect(380, 254, 34, 4, '#8a8a92'); B.ell(397, 250, 10, 5, '#b8b8c0'); B.ell(397, 249, 7, 3, '#d8d8e0'); B.rect(395, 232, 3, 18, '#5a5a62'); B.ell(396, 228, 7, 7, '#e8e4d8'); B.ell(396, 228, 5, 5, '#f8f6f0'); B.line(396, 228, 399, 225, '#c8282c');
    return B.done();
  }
  function bakeCaseritaFront() {   // las jabas de fruta donde se sienta
    var B = new Buf(GW, GH);
    function jaba(cx, cy, fr) {
      B.rect(cx - 22, cy - 16, 44, 18, '#131015'); B.rect(cx - 21, cy - 15, 42, 16, '#c8a060');
      for (var k = cx - 18; k < cx + 20; k += 6) B.rect(k, cy - 15, 2, 16, '#8a6a3a'); B.rect(cx - 21, cy - 9, 42, 2, '#8a6a3a');
      if (fr) for (k = 0; k < 9; k++) B.ell(cx - 16 + k * 4, cy - 16 - (k % 2), 2.5, 2.5, FRUTA[k % 3]);
    }
    jaba(312, 246, false); jaba(356, 246, true); jaba(334, 230, false);
    B.ell(334, 250, 52, 4, '#5a5448', function (x, y) { return bay(x, y) < .55; });
    return B.done();
  }
  function bakeCaseritaVista() {   // 640×270: las torres de la Residencial San Felipe al atardecer; a la derecha, la clínica
    var r = RNG(541), VW = 640, B = new Buf(VW, GH), i, x, y;
    B.grad(0, 0, VW, 200, ['#5a5a72', '#7a6a7c', '#a07a78', '#c89074', '#e0aa7a', '#ecc488']);
    B.haze(0, 0, VW, 100, '#6a6478', function (xx, yy) { return .35 + .2 * Math.sin(xx * .013 + yy * .11); });
    // las torres: bloques largos de muchos pisos, ventanas encendidas
    [[40, 60, 70], [130, 40, 64], [230, 70, 70], [330, 34, 60], [420, 56, 66]].forEach(function (q, k) {
      var x0 = q[0], top = q[1], w = q[2];
      B.rect(x0, top, w, 200 - top, '#8a8478'); B.rect(x0 + w - 10, top, 10, 200 - top, '#74706a'); B.rect(x0, top, w, 3, '#a8a294');
      for (y = top + 6; y < 196; y += 7) { B.rect(x0 + 2, y + 5, w - 4, 1, '#6a665e'); for (x = x0 + 4; x < x0 + w - 12; x += 6) B.rect(x, y, 4, 4, r() < .35 ? '#f8d890' : r() < .5 ? '#5a5a6a' : '#7a8496'); }
    });
    // la clínica a la derecha con su letrero de la cruz
    B.rect(510, 110, 120, 90, '#c8ccd0'); B.rect(510, 110, 120, 4, '#9aa0a6'); for (y = 120; y < 196; y += 12) for (x = 516; x < 626; x += 10) B.rect(x, y, 7, 7, r() < .5 ? '#b8dce6' : '#3a4656');
    B.rect(552, 86, 36, 22, '#13202a'); B.rect(554, 88, 32, 18, '#182a36');
    // los árboles y el parque de la residencial
    B.grad(0, 196, VW, GH - 196, ['#4a6a3a', '#3e5e32', '#36542c', '#2e4a26']);
    for (i = 0; i < 26; i++) { x = Math.floor(r() * VW); y = 196 + Math.floor(r() * 30); B.ell(x, y, 12 + Math.floor(r() * 10), 9 + Math.floor(r() * 6), r() < .5 ? '#2a4a24' : '#3a5e30'); }
    for (i = 0; i < 300; i++) B.set(Math.floor(r() * VW), 220 + Math.floor(r() * 50), r() < .5 ? '#4e7240' : '#2a4422');
    return B.done();
  }
  function liveCaserita(t, calm, g) {
    var i;
    // los toldos se mueven con el viento (la orilla de abajo)
    for (i = 0; i < 5; i++) { var x = 6 + i * 96, dy = Math.round(Math.sin(t * 2.2 + i) * 1.2); if (dy > 0) rc(g, ['#2a62d0', '#e86a2a', '#e8c22a', '#2f9a5a', '#c8282c'][i], x - 2, 138, 90, dy); }
    // palomas que picotean la fruta regada
    [[150, 248, 0], [190, 254, 1], [430, 252, 2]].forEach(function (q) { var k = q[2], px = q[0] + Math.round(Math.sin(t * .4 + k) * 10), peck = Math.floor(t * 3 + k) % 3 === 0 ? 1 : 0; rc(g, '#131015', px - 4, q[1] - 5, 8, 5); rc(g, '#8a8a96', px - 3, q[1] - 4, 6, 3); rc(g, '#6a6a76', px + 2, q[1] - 6 + peck, 3, 3); rc(g, '#d8a040', px + 5, q[1] - 5 + peck, 1, 1); });
    // la guirnalda de focos de la feria
    for (i = 0; i < 14; i++) { var bx = 10 + i * 34, by = 112 + Math.round(Math.sin(i * .9) * 2); g.globalAlpha = calm ? 1 : (Math.sin(t * 4 + i * 2.3) > -.7 ? 1 : .4); rc(g, '#fff2b0', bx, by, 2, 2); g.globalAlpha = 1; }
  }

  /* ================================================================ FICHAS ================================================================ */
  function bossSet(get) {   // poses del plano: 'sit' (respira), 'cae' (recién vencido) y 'señala' (a contraluz, en la vista)
    return function (pose, t) {
      var s = null;
      try { s = get(pose, t); } catch (e) { s = null; }
      return s ? anch(s) : null;
    };
  }

  D.register('chofer', {
    key: 'achorado.cine.chofer.v1', dlgId: 'gambetta.despedida', quien: 'chofer', nombre: 'EL CHOFER',
    label: ['AV. GAMBETTA, AL ATARDECER', 'El paradero, al pie del cerro'],
    vistaLabel: ['EL CERRO', 'La escalera ya está libre'],
    caras: { boss: 'triste', alex: 'serio' },
    panel: ['#2a2430', '#6a4a3a', '#ffb020'],
    bossX: 318, bossY: 222, alexX: 206, alexY: 240, sitDrop: 11, frontOver: true, cropY: 222,
    bakeAll: function () { return { bg: bakeChofer(), front: bakeChoferFront(), vista: bakeChoferVista() }; },
    live: liveChofer, exitTo: [492, 204],
    vistaAnim: function (camX, tAbs, g) {   // una cometa sobre el cerro y alguna ventana que se prende
      var kx = 360 - camX + Math.sin(tAbs * .7) * 14, ky = 40 + Math.sin(tAbs * 1.1) * 6;
      rc(g, '#e8402a', kx - 4, ky - 4, 8, 8); rc(g, '#f2d21a', kx - 1, ky - 4, 2, 8);
      for (var i = 0; i < 8; i++) rc(g, i % 2 ? '#e8402a' : '#f2e6c8', kx + Math.sin(tAbs * 3 + i * .7) * 2 - i * .5, ky + 5 + i * 3, 1, 2);
      if (Math.sin(tAbs * 2) > 0) rc(g, '#f0c878', 250 - camX, 182, 3, 4);
    },
    boss: bossSet(function (pose, t) {
      var gb = ACH.sprites && ACH.sprites.gb; if (!gb || !gb.npc) return null;
      return gb.npc('chofer', pose === 'cae' ? Math.floor(t * 8) % 2 : pose === 'señala' ? 0 : Math.floor(t * 1.2) % 2);
    }),
    lines: [{ quien: 'chofer', cara: 'triste', texto: 'Última parada… Todos bajan.' }],
    music: { bpm: 84, root: 57, prog: [[0, 3, 7], [-4, 0, 3], [3, 7, 10], [-2, 2, 5]], mel: [7, 5, 3, 5, 7, 10, 7, 3], tone: 'guitar', amb: 'none' },
    exitDir: 1
  });

  D.register('presidenta', {
    key: 'achorado.cine.presidenta.v1', dlgId: 'cerro.despedida', quien: 'presidenta', nombre: 'LA PRESIDENTA',
    label: ['LA CIMA DEL CERRO, AL ANOCHECER', 'La explanada de la cruz'],
    vistaLabel: ['MIRAFLORES, A LO LEJOS', 'Dicen que ahí está la cura.'],
    caras: { boss: 'triste', alex: 'sorpresa' },
    panel: ['#2a1e34', '#8a3a4a', '#e8c22a'],
    bossX: 330, bossY: 212, alexX: 210, alexY: 240, sitDrop: 8, frontOver: true, cropY: 218,
    bakeAll: function () { return { bg: bakePresidenta(), front: bakePresidentaFront(), vista: bakePresidentaVista() }; },
    live: livePresidenta, exitTo: [420, 178],
    vistaAnim: function (camX, tAbs, g) {   // las luces rojas de las torres y un avión que baja hacia el Callao
      [[476, 108], [506, 118], [538, 112]].forEach(function (q, k) { if (Math.sin(tAbs * 2.5 + k * 2) > .2) rc(g, '#ff3a3a', q[0] - camX, q[1], 2, 2); });
      var k = (tAbs * .045) % 1, px = 600 - k * 700 - camX, py = 30 + k * 40; rc(g, '#d8d8e8', px, py, 3, 1); if (Math.floor(tAbs * 3) % 2) rc(g, '#ff4a4a', px + 3, py, 1, 1);
    },
    boss: bossSet(function (pose, t) {
      var S = ACH.sprites && ACH.sprites.zvar && ACH.sprites.zvar.presidenta;
      if (!S && ACH.cerroArte && ACH.cerroArte.presidenta) S = ACH.cerroArte.presidenta();
      if (!S) return null;
      if (pose === 'cae') return pick(S.hurt, 0);
      if (pose === 'señala') return pick(S.windup, 0) || pick(S.move, 0);
      return pick(S.move, 0);
    }),
    lines: [{ quien: 'presidenta', cara: 'triste', texto: 'Se levanta la sesión.' }],
    music: { bpm: 70, root: 57, prog: [[0, 3, 7], [5, 8, 12], [-2, 2, 5], [3, 7, 10]], mel: [7, 10, 12, 10, 7, 5, 3, 0], tone: 'piano', amb: 'none' },
    exitDir: 1
  });

  D.register('chancaca', {
    key: 'achorado.cine.chancaca.v1', dlgId: 'miraflores.despedida', quien: 'chancaca', nombre: 'DOÑA CHANCACA',
    label: ['PARQUE KENNEDY, DE NOCHE', 'La boca de la Calle de las Pizzas'],
    vistaLabel: ['EL MALECÓN', 'Larcomar… o más abajo.'],
    caras: { boss: 'triste', alex: 'serio' },
    panel: ['#2a1420', '#b8832c', '#ff3aa0'],
    bossX: 330, bossY: 232, alexX: 208, alexY: 240, sitDrop: 12, frontOver: true, cropY: 222,
    bakeAll: function () { return { bg: bakeChancaca(), front: bakeChancacaFront(), vista: bakeChancacaVista() }; },
    live: liveChancaca, exitTo: [500, 226],
    vistaAnim: function (camX, tAbs, g) {   // el haz del faro que gira y los autos de la Costa Verde
      var d = Math.cos(tAbs * 1.4), fx = 602 - camX, fy = 27, len = 140 * d;
      g.globalAlpha = .1 + .2 * Math.abs(d); g.fillStyle = '#fff6c8';
      g.beginPath(); g.moveTo(fx, fy); g.lineTo(fx - len, fy - 9); g.lineTo(fx - len, fy + 9); g.closePath(); g.fill(); g.globalAlpha = 1;
      rc(g, '#fff6c8', fx - 2, 25, 4, 4);
      for (var i = 0; i < 5; i++) { var k = (tAbs * (.07 + i * .01) + i / 5) % 1, x = 300 + k * 340, y = 264 - (x - 300) * .07 - 1; rc(g, i % 2 ? '#ff5a3a' : '#fff2c8', x - camX, y, 2, 1); }
    },
    boss: bossSet(function (pose, t) {
      var m = ACH.sprites && ACH.sprites.mira, P = m && m.picaronera; if (!P) return null;
      if (pose === 'cae') return pick(P.hurt, 0);
      if (pose === 'señala') return pick(P.grita, 0);
      return pick(P.idle, Math.floor(t * 1.2));
    }),
    lines: [{ quien: 'chancaca', cara: 'triste', texto: 'Ay, mi masa… mi carretilla… me has dejado sin esquina, joven.' }],
    music: { bpm: 76, root: 55, prog: [[0, 4, 7], [-3, 0, 4], [5, 9, 12], [7, 11, 14]], mel: [4, 7, 9, 7, 12, 11, 9, 7], tone: 'guitar', amb: 'none' },
    exitDir: 1
  });

  D.portrait('reinaferia', { skin: '#86a07a', hair: '#1e1a1a', hair2: '#3a3030', style: 'sombrero', hat: '#e8d8a8', hatBand: '#3a3a44', shirt: '#c4202c', apron: '#4a9ad8', zombie: 1, blush: 1, earrings: '#e8c040', name: 'DOÑA CASERITA' });
  D.register('caserita', {
    key: 'achorado.cine.jesusmaria.v1', dlgId: 'jesusmaria.despedida', quien: 'reinaferia', alias: ['caserita'], nombre: 'DOÑA CASERITA',
    label: ['LA FERIA, AL ATARDECER', 'Jesús María, junto al mercado'],
    vistaLabel: ['SAN FELIPE', 'Pasando la residencial, la clínica'],
    caras: { boss: 'triste', alex: 'triste' },
    panel: ['#2a1c12', '#7a5a2a', '#f2d21a'],
    bossX: 334, bossY: 228, alexX: 208, alexY: 242, sitDrop: 18, frontOver: true, cropY: 216,
    bakeAll: function () { return { bg: bakeCaserita(), front: bakeCaseritaFront(), vista: bakeCaseritaVista() }; },
    live: liveCaserita, exitTo: [232, 182],
    vistaAnim: function (camX, tAbs, g) {   // la cruz verde de la clínica parpadea
      var on = (Math.sin(tAbs * 9) > -.5 || Math.sin(tAbs * 2.3) > .3) ? 1 : .35, cx = 570 - camX;
      g.globalAlpha = on; rc(g, '#3adc80', cx - 2, 90, 4, 14); rc(g, '#3adc80', cx - 7, 95, 14, 4); g.globalAlpha = .25 * on; rc(g, '#3adc80', cx - 14, 84, 28, 26); g.globalAlpha = 1;
    },
    boss: bossSet(function (pose, t) {
      var A = ACH.jm && ACH.jm.art, S = A && A.jefe ? A.jefe('caserita') : null; if (!S) return null;
      if (pose === 'cae') return S.hurt;
      if (pose === 'señala') return S.wind || pick(S.idle, 0);
      return pick(S.idle, Math.floor(t * 1.2) % 2);
    }),
    lines: [{ quien: 'caserita', cara: 'triste', texto: 'Ay, casero… Treinta años en esta feria. Nunca cerré temprano. Hasta hoy.' }],
    music: { bpm: 88, root: 60, prog: [[0, 4, 7], [-3, 0, 4], [-7, -3, 0], [-5, -1, 2]], mel: [7, 9, 7, 4, 2, 4, 7, 12], tone: 'guitar', amb: 'none' },
    exitDir: 1
  });
})();
