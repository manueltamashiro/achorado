/* ACHORADO — js/jesusmaria/arte-ciudad.js: segunda pasada de arte de Jesús María (pedido de la dueña 2026-11-28: «muy plano»).
   Se carga DESPUÉS de arte.js y envuelve ACH.jm.art.ensure: agrega y reemplaza.
   - Residencial San Felipe según la investigación (ArchDaily «Architecture Classics», revista Limaq): 4 torres de ~14 pisos con
     estructura en H y «fachada libre» de ventanas corridas en todos los lados; bloques de 4 pisos con dúplex (corredores cada 2 pisos y
     escalera al costado); casas en fila de 2 pisos. Concreto, vidrio y acero.
       lotes  jm_torreH · jm_duplex · jm_casaFila · jm_casa (reemplazo, con balcones, rejas, toldos, tanques, antenas, macetas)
   - Parque y calle: props jm_farol (lamp) · jm_faroCalle (lamp) · jm_banca2[2] · jm_seto · jm_maceta[2] · jm_flores[3] · jm_palmera ·
     jm_columpio · jm_tobogan · jm_kiosko · jm_bandera · jm_arbolito[2]
   - Suelo: jm_pasto (más rico) · jm_pastoFlor · jm_plaza / jm_plazaBanda (losas del Ágora) · jm_veredaN/S/E/W (con sardinel)
   - jm_pasarela: horneado aparte para la pasarela elevada (lo dibuja mundo.js en la capa alta). */
(function () {
  'use strict';
  var ACH = window.ACH = window.ACH || {};
  var M = ACH.jm = ACH.jm || {};
  var K = '#1c1a22';
  function mk(w, h) { var c = null; try { if (ACH.px && ACH.px.canvas) c = ACH.px.canvas(w, h); } catch (e) { c = null; } if (!c) { c = document.createElement('canvas'); c.width = w; c.height = h; } var g = c.getContext('2d'); g.imageSmoothingEnabled = false; return c; }
  function hs(a, b) { var h = (a * 374761393 + b * 668265263) | 0; h = (h ^ (h >>> 13)) * 1274126177 | 0; return (h ^ (h >>> 16)) >>> 0; }
  function R(g, x, y, w, h, c) { g.fillStyle = c; g.fillRect(x, y, w, h); }
  function O(g, x, y, w, h, c) { R(g, x - 1, y - 1, w + 2, h + 2, K); R(g, x, y, w, h, c); }
  function dots(g, seed, col, n, sz, W, H) { g.fillStyle = col; for (var q = 0; q < n; q++) { var h = hs(seed, q * 7 + 1); g.fillRect(h % (W || 16), (h >>> 8) % (H || 16), sz || 1, sz || 1); } }
  function tile(draw) { var t = mk(16, 16), g = t.getContext('2d'); draw(g); return t; }
  function anchor(c, ax, ay, fw, fh) { c.ax = ax; c.ay = ay; c.fw = fw || 0; c.fh = fh || 0; return c; }
  function sign(g, txt, cx, y, ink) { if (M.sign) return M.sign(g, txt, cx, y, ink); return 0; }
  function shade(hex, k) { var r = parseInt(hex.substr(1, 2), 16), gg = parseInt(hex.substr(3, 2), 16), b = parseInt(hex.substr(5, 2), 16); function f(v) { return Math.max(0, Math.min(255, Math.round(v * k))); } return 'rgb(' + f(r) + ',' + f(gg) + ',' + f(b) + ')'; }

  /* =============================== SUELO =============================== */
  function veredaBase(g, v) { R(g, 0, 0, 16, 16, ['#c2bba9', '#c8c1af', '#bcb5a3', '#c5beac'][v]); R(g, 0, 7, 16, 1, '#ada694'); R(g, 7, 0, 1, 7, '#ada694'); R(g, 3, 8, 1, 8, '#ada694'); R(g, 11, 8, 1, 8, '#ada694'); dots(g, 11 + v, '#b2ab99', 5); }
  var TILES = {
    pasto: function (v) { return tile(function (g) {
      R(g, 0, 0, 16, 16, ['#5f9450', '#5a8e4c', '#639854', '#588a4a'][v]);
      for (var q = 0; q < 18; q++) { var h = hs(81 + v, q); R(g, h % 16, (h >>> 8) % 15, 1, 2, q % 3 ? '#4c7c40' : '#78aa62'); }
      if (v === 1) { R(g, 4, 5, 3, 2, '#6aa05a'); R(g, 5, 4, 1, 4, '#6aa05a'); }
      if (v === 3) dots(g, 87, '#4a7a3c', 6, 2);
    }); },
    pastoFlor: function (v) { return tile(function (g) {
      R(g, 0, 0, 16, 16, '#5c904e'); dots(g, 91 + v, '#4c7c40', 12); dots(g, 95 + v, '#78aa62', 5);
      var C = ['#f2d480', '#e0457b', '#f3efe2', '#c8a0e0']; for (var q = 0; q < 5; q++) { var h = hs(99 + v, q); R(g, h % 15, (h >>> 8) % 15, 2, 2, C[(q + v) % 4]); }
    }); },
    plaza: function (v) { return tile(function (g) { R(g, 0, 0, 16, 16, ['#d6d1c4', '#dad5c8', '#d2cdc0', '#d8d3c6'][v]); R(g, 0, 15, 16, 1, '#b8b3a6'); R(g, 15, 0, 1, 16, '#b8b3a6'); dots(g, 101 + v, '#c6c1b4', 4); if (v === 2) R(g, 4, 9, 3, 1, '#c0bbae'); }); },
    plazaBanda: function (v) { return tile(function (g) { R(g, 0, 0, 16, 16, '#a85a3c'); for (var y = 0; y < 16; y += 4) for (var x = (y / 4 % 2) * 4; x < 16; x += 8) R(g, x, y, 7, 3, v % 2 ? '#b4644a' : '#9c5236'); R(g, 0, 15, 16, 1, '#7a3e28'); }); },
    veredaS: function (v) { return tile(function (g) { veredaBase(g, v); R(g, 0, 12, 16, 3, '#dcd8cc'); R(g, 0, 12, 16, 1, '#f0ece0'); R(g, 0, 15, 16, 1, '#5a5850'); }); },   // sardinel abajo (la pista al sur)
    veredaN: function (v) { return tile(function (g) { veredaBase(g, v); R(g, 0, 1, 16, 3, '#dcd8cc'); R(g, 0, 1, 16, 1, '#f0ece0'); R(g, 0, 0, 16, 1, '#5a5850'); }); },
    veredaE: function (v) { return tile(function (g) { veredaBase(g, v); R(g, 12, 0, 3, 16, '#dcd8cc'); R(g, 12, 0, 1, 16, '#f0ece0'); R(g, 15, 0, 1, 16, '#5a5850'); }); },
    veredaW: function (v) { return tile(function (g) { veredaBase(g, v); R(g, 1, 0, 3, 16, '#dcd8cc'); R(g, 3, 0, 1, 16, '#f0ece0'); R(g, 0, 0, 1, 16, '#5a5850'); }); },
    // el Mercado San José: muro pintado (crema con zócalo verde) y piso de cemento gastado, húmedo, con canaletas y basurita
    muroMercado: function (v) { return tile(function (g) { R(g, 0, 0, 16, 16, '#e6dcc0'); R(g, 0, 0, 16, 3, '#f4ecd4'); R(g, 0, 9, 16, 7, '#3e7a5a'); R(g, 0, 9, 16, 1, '#2a5a40'); R(g, 0, 15, 16, 1, K); if (v === 1) { R(g, 3, 4, 4, 2, '#d2c8aa'); } if (v === 2) { R(g, 9, 11, 3, 3, '#e0457b'); R(g, 4, 12, 2, 2, '#f2d480'); } }); },
    pisoMercado: function (v) { return tile(function (g) {
      R(g, 0, 0, 16, 16, ['#8f8a80', '#948f85', '#8a857b', '#918c82'][v]); R(g, 0, 15, 16, 1, '#7a756b'); R(g, 15, 0, 1, 16, '#7a756b');
      dots(g, 301 + v, '#7f7a70', 7); dots(g, 305 + v, '#a39e94', 4);
      if (v === 1) { R(g, 2, 6, 7, 4, 'rgba(60,70,80,.35)'); R(g, 3, 7, 5, 2, 'rgba(120,140,160,.25)'); }   // charco
      if (v === 2) { R(g, 10, 3, 2, 1, '#e8c22a'); R(g, 4, 11, 3, 1, '#f3efe2'); R(g, 7, 12, 1, 1, '#3e8a3a'); }   // cáscara, papelito, hojita
      if (v === 3) { R(g, 7, 0, 2, 16, '#6a655d'); for (var y = 1; y < 16; y += 3) R(g, 7, y, 2, 1, '#4a4640'); }   // canaleta
    }); },
    sendero: function (v) { return tile(function (g) { R(g, 0, 0, 16, 16, ['#d6d0c2', '#dad4c6', '#d2ccbe', '#d8d2c4'][v]); R(g, 0, 0, 16, 1, '#e8e2d4'); R(g, 0, 15, 16, 1, '#b8b2a4'); R(g, 7, 1, 1, 14, 'rgba(0,0,0,.05)'); dots(g, 91 + v, '#c2bcae', 5); }); }
  };

  /* =============================== PROPS =============================== */
  function farol() {   // farol de parque: poste verde oscuro y globo
    var c = mk(12, 48), g = c.getContext('2d');
    R(g, 3, 44, 6, 3, K); R(g, 4, 44, 4, 2, '#2f4a3a');
    R(g, 5, 10, 2, 35, K); R(g, 5, 10, 1, 34, '#3e6a4e');
    R(g, 3, 8, 6, 2, K); g.fillStyle = K; g.beginPath(); g.arc(6, 5, 4.5, 0, 6.283); g.fill(); g.fillStyle = '#f6ecc0'; g.beginPath(); g.arc(6, 5, 3.5, 0, 6.283); g.fill(); R(g, 4, 3, 2, 2, '#ffffff');
    var o = anchor(c, 6, 47, 3, 3); o.tall = true; o.lamp = { x: 0, y: -42 }; return o;
  }
  function faroCalle() {   // poste de alumbrado con brazo (la luz cae sobre la pista)
    var c = mk(26, 64), g = c.getContext('2d');
    R(g, 4, 60, 6, 3, K); R(g, 6, 8, 3, 54, K); R(g, 6, 8, 1, 53, '#9a9aa2'); R(g, 7, 8, 1, 53, '#7a7a82');
    R(g, 7, 6, 15, 2, K); R(g, 8, 6, 13, 1, '#9a9aa2'); O(g, 17, 7, 7, 3, '#5a5a62'); R(g, 18, 9, 5, 1, '#fff2c0');
    var o = anchor(c, 7, 63, 3, 3); o.tall = true; o.lamp = { x: 13, y: -54 }; return o;
  }
  function banca2(v) {   // banca de parque de fierro y madera, con respaldar
    var c = mk(30, 20), g = c.getContext('2d'), wood = v ? '#9a6a3e' : '#b07a48', iron = '#2f3a36';
    R(g, 2, 2, 26, 7, K); for (var y = 3; y < 9; y += 2) R(g, 3, y, 24, 1, wood);           // respaldar
    R(g, 2, 10, 26, 5, K); for (y = 11; y < 15; y += 2) R(g, 3, y, 24, 1, shade(wood, 1.12));   // asiento
    R(g, 3, 2, 2, 16, iron); R(g, 25, 2, 2, 16, iron); R(g, 3, 17, 3, 2, K); R(g, 24, 17, 3, 2, K);
    return anchor(c, 15, 19, 24, 5);
  }
  function seto() { var c = mk(34, 18), g = c.getContext('2d'); R(g, 1, 3, 32, 14, K); R(g, 2, 4, 30, 12, '#3e7444'); R(g, 2, 4, 30, 4, '#4f8a52'); for (var q = 0; q < 34; q++) { var h = hs(201, q); R(g, 2 + h % 29, 4 + (h >>> 8) % 11, 2, 1, q % 2 ? '#5f9a5e' : '#2f5d3a'); } R(g, 2, 15, 30, 1, '#2a4a2e'); return anchor(c, 17, 17, 30, 7); }
  function maceta(v) {
    var c = mk(20, 22), g = c.getContext('2d');
    O(g, 3, 12, 14, 9, '#b8b0a0'); R(g, 3, 12, 14, 2, '#d0c8b8'); R(g, 3, 19, 14, 1, '#8a8478');
    g.fillStyle = K; g.beginPath(); g.arc(10, 9, 7, 0, 6.283); g.fill(); g.fillStyle = '#4f8a46'; g.beginPath(); g.arc(10, 9, 6, 0, 6.283); g.fill();
    var C = v ? ['#e0457b', '#f2d480'] : ['#f3efe2', '#c8a0e0']; for (var q = 0; q < 7; q++) { var h = hs(211 + v, q); R(g, 5 + h % 10, 4 + (h >>> 8) % 8, 2, 2, C[q % 2]); }
    return anchor(c, 10, 21, 14, 5);
  }
  function flores(v) { var c = mk(28, 12), g = c.getContext('2d'); R(g, 0, 3, 28, 9, '#6a5a3e'); R(g, 1, 4, 26, 7, '#4a7a3c'); var C = [['#e0457b', '#f2d480'], ['#f3efe2', '#e0457b'], ['#c8a0e0', '#f2d480']][v % 3]; for (var q = 0; q < 16; q++) { var h = hs(221 + v, q); R(g, 1 + h % 25, 3 + (h >>> 8) % 7, 2, 2, C[q % 2]); } return anchor(c, 14, 11, 0, 0); }
  function palmera() {
    var c = mk(36, 74), g = c.getContext('2d');
    for (var y = 20; y < 73; y += 3) { R(g, 16, y, 5, 3, K); R(g, 17, y, 3, 2, y % 6 ? '#8a6a48' : '#7a5a3a'); }
    [[0, -1], [1, -0.35], [1, 0.35], [-1, -0.35], [-1, 0.35], [0.5, 0.8], [-0.5, 0.8]].forEach(function (d, i) {
      for (var t = 0; t < 15; t++) { var x = 18 + d[0] * t, yy = 18 + d[1] * t * 0.8 + (t * t) * 0.05; R(g, Math.round(x) - 1, Math.round(yy) - 1, 3, 3, K); R(g, Math.round(x), Math.round(yy), 2, 2, i % 2 ? '#4f8a3e' : '#6aa04a'); }
    });
    R(g, 15, 16, 7, 5, '#5a4a2a');
    var o = anchor(c, 18, 73, 4, 4); o.tall = true; return o;
  }
  function arbolito(v) {
    var c = mk(26, 38), g = c.getContext('2d');
    R(g, 12, 18, 3, 19, K); R(g, 12, 18, 2, 19, '#7a5a40');
    var col = v ? ['#4f8a52', '#3e7448'] : ['#6aa04a', '#4f8a3e'];
    g.fillStyle = K; g.beginPath(); g.arc(13, 12, 10, 0, 6.283); g.fill(); g.fillStyle = col[0]; g.beginPath(); g.arc(13, 12, 9, 0, 6.283); g.fill();
    for (var q = 0; q < 16; q++) { var h = hs(231 + v, q); R(g, 6 + h % 14, 5 + (h >>> 8) % 13, 2, 2, q % 2 ? col[1] : '#8cbc68'); }
    R(g, 8, 34, 10, 3, '#6a5a3e'); var o = anchor(c, 13, 37, 4, 3); o.tall = true; return o;
  }
  function columpio() {
    var c = mk(46, 40), g = c.getContext('2d');
    R(g, 3, 4, 40, 3, K); R(g, 4, 4, 38, 1, '#c8402c');
    [[4, 1], [42, -1]].forEach(function (q) { for (var y = 6; y < 38; y++) { var x = q[0] + q[1] * Math.round((y - 6) * 0.12); R(g, x - 1, y, 3, 1, K); R(g, x, y, 1, 1, '#c8402c'); } });
    [[14, 0], [30, 1]].forEach(function (s) { R(g, s[0] - 4, 7, 1, 20 + s[1], '#5a5a62'); R(g, s[0] + 4, 7, 1, 20 + s[1], '#5a5a62'); O(g, s[0] - 5, 27 + s[1], 11, 2, s[1] ? '#2a62d0' : '#e8c22a'); });
    return anchor(c, 23, 39, 40, 5);
  }
  function tobogan() {
    var c = mk(40, 36), g = c.getContext('2d');
    O(g, 4, 6, 10, 28, '#8a8a92'); for (var y = 10; y < 34; y += 4) R(g, 5, y, 8, 1, '#5a5a62');   // escalera
    O(g, 3, 4, 12, 3, '#e8c22a');
    for (var t = 0; t < 24; t++) { var x = 15 + t, yy = 6 + t * 1.1; R(g, x, Math.round(yy) - 1, 2, 5, K); R(g, x, Math.round(yy), 2, 3, t % 4 ? '#e8402c' : '#ff6a4a'); }
    return anchor(c, 20, 35, 30, 6);
  }
  function kiosko() {
    var c = mk(32, 40), g = c.getContext('2d');
    O(g, 3, 6, 26, 4, '#2f7a3f'); R(g, 3, 6, 26, 1, '#4f9a5f');
    O(g, 5, 10, 22, 28, '#3e6a4e'); R(g, 7, 13, 18, 10, '#f3efe2');
    var C = ['#c8402c', '#2a62d0', '#e8c22a', '#1fa05a']; for (var i = 0; i < 4; i++) { R(g, 8 + i * 4, 14, 3, 8, C[i]); R(g, 8 + i * 4, 14, 3, 1, '#ffffff'); }
    R(g, 7, 26, 18, 10, '#2a3a32'); sign(g, 'DIARIOS', 16, 6, '#ffe9a0');
    return anchor(c, 16, 39, 24, 9);
  }
  function bandera() {
    var c = mk(26, 66), g = c.getContext('2d');
    R(g, 3, 60, 8, 5, K); R(g, 4, 61, 6, 3, '#bdb6a6'); R(g, 6, 2, 2, 59, K); R(g, 6, 2, 1, 58, '#d8d8e0');
    O(g, 8, 4, 16, 10, '#ffffff'); R(g, 8, 4, 5, 10, '#d8202c'); R(g, 19, 4, 5, 10, '#d8202c');   // la bandera del Perú (rojo, blanco, rojo)
    var o = anchor(c, 7, 64, 3, 3); o.tall = true; return o;
  }

  /* =============================== LOTES =============================== */
  function roofTop(g, w, top, seed) {   // azotea limeña: tanques, antenas, tendales, ladrillos
    R(g, 0, 0, w, top, '#9a958a');
    for (var k = 0; k < Math.floor(w * top / 160); k++) { var h = hs(seed, k); R(g, h % Math.max(1, w - 5), (h >>> 8) % Math.max(1, top - 3), 4, 2, k % 3 ? '#8a857b' : '#aaa59a'); }
    var n = Math.max(1, Math.floor(w / 70));
    for (var i = 0; i < n; i++) {
      var x = 6 + (hs(seed, 50 + i) % Math.max(1, w - 24)), y = 3 + hs(seed, 60 + i) % Math.max(1, top - 16);
      if (top < 18) break;
      O(g, x, y, 10, 9, '#2a2a30'); R(g, x + 1, y, 8, 2, '#4a4a52');                                      // tanque de agua
      if (i % 2 === 0) { R(g, x + 14, y - 1, 1, 9, '#6a6a72'); R(g, x + 11, y + 1, 7, 1, '#6a6a72'); }     // antena
      else { R(g, x + 14, y + 4, 18, 1, '#5a5a62'); [1, 6, 11].forEach(function (d, j) { R(g, x + 15 + d, y + 5, 3, 4, ['#c8402c', '#2a62d0', '#e8c22a'][j]); }); }   // tendal
    }
    R(g, 0, top - 3, w, 2, '#7a756b'); R(g, 0, top - 1, w, 1, K);   // pretil
  }
  var CASA = [['#e8b7a0', '#b5523b'], ['#a9d0c4', '#2f5d3a'], ['#f0e4c8', '#8a5a34'], ['#9db7d6', '#3e5a72'], ['#e6c070', '#8a5a34'], ['#c9d6a0', '#5a6a3a'], ['#e8c8d8', '#8a4a6a'], ['#d8d4cc', '#5a5a62']];
  // casa limeña de 2–3 pisos, con balcones, rejas, macetas, toldo y medidor; con tienda abajo si f.tienda
  function lotCasa(f) {
    var w = (f.c1 - f.c0 + 1) * 16, h = (f.r1 - f.r0 + 1) * 16, c = mk(w, h), g = c.getContext('2d'), face = Math.min(f.face || 5, f.r1 - f.r0 + 1), top = h - face * 16, lights = [];
    var seed = f.seed || 1, P = CASA[seed % CASA.length], wall = P[0], acc = P[1];
    roofTop(g, w, top, seed);
    R(g, 0, top, w, h - top, K); R(g, 1, top + 1, w - 2, h - top - 1, wall);
    for (var q = 0; q < Math.floor(w * (h - top) / 90); q++) { var hh = hs(seed + 3, q); R(g, 2 + hh % (w - 6), top + 3 + (hh >>> 8) % Math.max(1, h - top - 8), 3, 2, shade(wall, 0.93)); }   // tarrajeo gastado
    var floors = Math.max(1, Math.min(3, Math.floor((h - top - 6) / 24))), fh = Math.floor((h - top - 6) / floors);
    // la casa limeña que «sigue creciendo»: el último piso de ladrillo pandereta sin tarrajear y los fierros esperando el siguiente
    var obra = floors > 1 && hs(seed, 91) % 3 === 0;
    if (obra) {
      R(g, 1, top + 1, w - 2, fh + 4, '#a8583a');
      for (var by = top + 1; by < top + fh + 5; by += 3) { R(g, 1, by + 2, w - 2, 1, '#c8b8a0'); for (var bx = ((by / 3) % 2) * 4 + 1; bx < w - 1; bx += 8) R(g, bx, by, 1, 2, '#c8b8a0'); }
      for (var fx = 3; fx < w - 2; fx += Math.max(12, Math.floor(w / 6))) { R(g, fx, top - 7, 1, 8, '#5a3a2a'); R(g, fx + 1, top - 7, 1, 1, '#7a5040'); R(g, fx - 1, top, 4, 2, '#9a958a'); }   // fierros y columnitas
    } else { R(g, 1, top + 1, w - 2, 3, acc); R(g, 1, top + 4, w - 2, 1, shade(acc, 0.7)); }
    var flagDone = hs(seed, 93) % 2 === 1;
    for (var fl = 0; fl < floors; fl++) {
      var y = top + 6 + fl * fh, ground = fl === floors - 1;
      if (ground && f.tienda) continue;
      for (var x = 6; x + 12 <= w - 4; x += 20) {
        if (ground && Math.abs(x + 6 - w / 2) < 12) continue;
        O(g, x, y + 2, 12, 11, '#41505e'); R(g, x, y + 2, 12, 2, '#6a7e90'); R(g, x + 6, y + 2, 1, 11, '#2a3440');
        if (hs(seed + fl, x) % 3 === 0) lights.push({ x: x + 6, y: y + 7, w: 12, h: 11, kind: 'ventana' });
        if (ground || hs(seed, x + fl) % 2) { for (var rx = x; rx < x + 12; rx += 3) R(g, rx, y + 2, 1, 11, '#2a2a30'); }          // reja
        else { R(g, x - 2, y + 13, 16, 2, K); R(g, x - 2, y + 13, 16, 1, shade(acc, 1.2)); for (rx = x - 1; rx < x + 14; rx += 2) R(g, rx, y + 15, 1, 3, '#2a2a30'); if (hs(seed, x * 3 + fl) % 2) { R(g, x + 1, y + 11, 4, 3, '#4f8a46'); R(g, x + 2, y + 10, 2, 1, '#e0457b'); } }   // balcón con maceta
        if (!ground && !flagDone && x > 20) { flagDone = true; var fx2 = x + 13, fy2 = y + 4;   // la bandera del Perú asomada por la ventana
          for (var fi = 0; fi < 6; fi++) R(g, fx2 + fi, fy2 - (fi >> 1), 1, 1, '#3a3a40');
          R(g, fx2 + 4, fy2 - 11, 13, 9, K); R(g, fx2 + 5, fy2 - 10, 4, 7, '#d8202c'); R(g, fx2 + 9, fy2 - 10, 3, 7, '#f4efe6'); R(g, fx2 + 12, fy2 - 10, 4, 7, '#d8202c'); }
      }
      if (!ground) R(g, 1, y + fh - 2, w - 2, 1, shade(wall, 0.8));
    }
    if (f.tienda) {
      var TT = ['BODEGA', 'POLLERÍA', 'LIBRERÍA', 'BAZAR', 'FARMACIA', 'CEVICHERÍA', 'PANADERÍA', 'FOTOCOPIAS', 'CHIFA', 'JUGUERÍA'], CC = ['#c8402c', '#e8c22a', '#2a62d0', '#2f7a3f', '#ff2e88', '#f08a1c', '#8a5a34', '#5a3a6a', '#c8202c', '#f08a1c'];
      var n = Math.max(1, Math.floor(w / 56)), sw = Math.floor(w / n);
      for (var i = 0; i < n; i++) {
        var k = (seed + i * 3) % TT.length, sx = i * sw;
        O(g, sx + 3, h - 30, sw - 6, 8, CC[k]); sign(g, TT[k], sx + sw / 2, h - 29, '#fff8e0');
        for (var tx = sx + 4; tx < sx + sw - 4; tx += 6) { R(g, tx, h - 21, 3, 4, CC[k]); R(g, tx + 3, h - 21, 3, 4, '#f3efe2'); }   // toldo a rayas
        R(g, sx + 6, h - 17, sw - 12, 16, '#3a3a40'); for (var yy = h - 16; yy < h - 1; yy += 3) R(g, sx + 6, yy, sw - 12, 1, '#5a5a62');   // persiana
      }
    } else {
      O(g, Math.floor(w / 2) - 7, h - 22, 14, 21, shade(acc, 0.9)); R(g, Math.floor(w / 2), h - 22, 1, 21, K); R(g, Math.floor(w / 2) - 5, h - 13, 2, 2, '#e3b94f');   // puerta
      O(g, 4, h - 14, 5, 6, '#8a8a92'); R(g, 5, h - 12, 3, 1, '#2a2a30');   // medidor de luz
    }
    R(g, 1, h - 3, w - 2, 2, shade(wall, 0.75));
    return { canvas: c, lights: lights, face: face };
  }
  // casas en fila de 2 pisos (Residencial San Felipe, 1.a etapa): unidades de 48 px con jardincito
  function lotCasaFila(f) {
    var w = (f.c1 - f.c0 + 1) * 16, h = (f.r1 - f.r0 + 1) * 16, c = mk(w, h), g = c.getContext('2d'), face = Math.min(f.face || 4, f.r1 - f.r0 + 1), top = h - face * 16, lights = [];
    R(g, 0, 0, w, top, '#a8a296'); for (var x = 0; x < w; x += 48) { R(g, x, 0, 1, top, '#7a756b'); R(g, x + 6, 4, 14, 8, '#2a2a30'); }
    R(g, 0, top - 2, w, 2, K);
    var wallC = ['#e6dfcf', '#dcd3bf'];
    for (x = 0; x < w; x += 48) {
      var u = x / 48, wc = wallC[u % 2];
      R(g, x, top, 48, h - top, K); R(g, x + 1, top + 1, 46, h - top - 12, wc);
      O(g, x + 6, top + 6, 14, 10, '#41505e'); O(g, x + 26, top + 6, 14, 10, '#41505e'); R(g, x + 6, top + 6, 14, 2, '#6a7e90'); R(g, x + 26, top + 6, 14, 2, '#6a7e90');
      R(g, x + 1, top + 20, 46, 2, '#b8b0a0');
      O(g, x + 6, top + 26, 12, 12, '#41505e'); O(g, x + 28, top + 24, 10, h - top - 36, ['#8a4a2a', '#2a5a7a', '#5a6a2a'][u % 3]);
      R(g, x + 1, h - 11, 46, 10, '#5c904e'); R(g, x + 1, h - 11, 46, 1, '#4a7a3c'); for (var q = 0; q < 5; q++) R(g, x + 3 + q * 9, h - 8, 3, 3, ['#e0457b', '#f2d480', '#f3efe2'][(u + q) % 3]);   // jardincito
      R(g, x + 30, h - 11, 6, 10, '#c8c2b2');
      if (u % 2) lights.push({ x: x + 13, y: top + 11, w: 14, h: 10, kind: 'ventana' });
    }
    return { canvas: c, lights: lights, face: face };
  }
  // bloque de 4 pisos con dúplex: corredor abierto en el 2.º y 4.º piso (con baranda y puertas), ventanas en los otros, escalera al costado
  function lotDuplex(f) {
    var w = (f.c1 - f.c0 + 1) * 16, h = (f.r1 - f.r0 + 1) * 16, c = mk(w, h), g = c.getContext('2d'), face = Math.min(f.face || 6, f.r1 - f.r0 + 1), top = h - face * 16, lights = [];
    var seed = f.seed || 7, wall = '#e2ddd0', accent = ['#c8693c', '#3e7aa0', '#d8a040', '#6a8a4a'][seed % 4];
    R(g, 0, 0, w, top, '#a8a296'); for (var k = 0; k < w; k += 32) R(g, k + 4, 4, 10, 6, '#7a756b'); R(g, 0, top - 2, w, 2, K);
    var stairW = 22, bx = w - stairW;
    R(g, 0, top, w, h - top, K); R(g, 1, top + 1, bx - 2, h - top - 1, wall);
    var fh = Math.floor((h - top - 4) / 4);
    for (var i = 0; i < 4; i++) {
      var y = top + 2 + i * fh, corredor = i % 2 === 1;
      if (corredor) {   // corredor de acceso a los dúplex
        R(g, 1, y, bx - 2, fh, '#b8b2a4'); R(g, 1, y, bx - 2, 2, '#8a857b');
        for (var x = 8; x < bx - 12; x += 26) { O(g, x, y + 3, 9, fh - 6, (hs(seed, x) % 3) ? accent : shade(accent, 0.8)); R(g, x + 6, y + Math.floor(fh / 2), 1, 1, '#e3b94f'); O(g, x + 13, y + 4, 8, 6, '#41505e'); }
        R(g, 1, y + fh - 6, bx - 2, 1, '#2a2a30'); for (x = 2; x < bx - 2; x += 3) R(g, x, y + fh - 5, 1, 5, '#3a3a40'); R(g, 1, y + fh - 1, bx - 2, 1, '#2a2a30');   // baranda
      } else {
        for (x = 6; x + 18 <= bx - 4; x += 26) { O(g, x, y + 3, 18, fh - 7, '#41505e'); R(g, x, y + 3, 18, 2, '#6a7e90'); R(g, x + 9, y + 3, 1, fh - 7, '#2a3440'); if (hs(seed + i, x) % 3 === 0) lights.push({ x: x + 9, y: y + fh / 2, w: 18, h: fh - 7, kind: 'ventana' }); }
        R(g, 1, y + fh - 2, bx - 2, 2, accent);
      }
    }
    // escalera al costado: caja abierta con tramos en zigzag
    R(g, bx, top, stairW, h - top, K); R(g, bx + 1, top + 1, stairW - 2, h - top - 1, '#cfc9bb');
    for (var s = 0; s < 8; s++) { var sy = top + 4 + s * Math.floor((h - top - 8) / 8); R(g, bx + 3, sy, stairW - 6, 2, '#8a857b'); R(g, bx + (s % 2 ? 3 : stairW - 8), sy - 4, 5, 4, '#a8a296'); }
    return { canvas: c, lights: lights, face: face };
  }
  // torre de la Residencial San Felipe: planta en H (dos alas y un núcleo), ~14 pisos de ventanas corridas, planta libre sobre columnas
  function lotTorreH(f) {
    var w = (f.c1 - f.c0 + 1) * 16, h = (f.r1 - f.r0 + 1) * 16, c = mk(w, h), g = c.getContext('2d'), lights = [];
    var floors = f.floors || 14, wing = Math.round(w * 0.36), core0 = wing, core1 = w - wing;
    var roofD = 34, recess = 10, base = 18, fh = Math.floor((h - roofD - base) / floors);
    var CON = '#dcd8ce', CON2 = '#c8c4ba', SPAN = '#efede6', GL = '#3c5a70', GL2 = '#6a8ea8';
    // azotea en H: las dos alas llegan hasta arriba, el núcleo queda retirado (jardín entre las alas)
    R(g, 0, 0, w, h, 'rgba(0,0,0,0)');
    R(g, core0, 0, core1 - core0, roofD + recess, '#5f9450'); for (var q = 0; q < 30; q++) { var hh = hs(401, q); R(g, core0 + hh % (core1 - core0), (hh >>> 8) % (roofD + recess), 2, 1, '#4c7c40'); }
    [[0, wing], [core1, w]].forEach(function (a) {
      R(g, a[0], 0, a[1] - a[0], roofD, K); R(g, a[0] + 1, 1, a[1] - a[0] - 2, roofD - 2, '#a8a49a');
      R(g, a[0] + 1, roofD - 4, a[1] - a[0] - 2, 3, '#8a867c');
      O(g, a[0] + 6, 6, 14, 10, '#7a766c'); R(g, a[0] + 7, 6, 12, 2, '#9a968c');                                        // sala de máquinas
      O(g, a[0] + a[1] - a[0] - 18, 8, 10, 8, '#2a2a30');                                                                 // tanque
    });
    R(g, core0, recess, core1 - core0, roofD - 4, K); R(g, core0 + 1, recess + 1, core1 - core0 - 2, roofD - 6, '#9a968c');   // azotea del núcleo
    O(g, core0 + Math.floor((core1 - core0) / 2) - 6, recess + 6, 12, 10, '#7a766c');
    // fachadas: alas al frente, núcleo retirado y en sombra
    function face(x0, x1, y0, dark) {
      R(g, x0, y0, x1 - x0, h - y0 - base, K); R(g, x0 + 1, y0, x1 - x0 - 2, h - y0 - base, dark ? CON2 : CON);
      for (var i = 0; i < floors; i++) {
        var y = y0 + 2 + i * fh; if (y + fh > h - base) break;
        R(g, x0 + 2, y, x1 - x0 - 4, 2, SPAN);                                                       // losa / antepecho blanco
        R(g, x0 + 2, y + 2, x1 - x0 - 4, fh - 3, dark ? shade(GL, 0.8) : GL);                         // ventana corrida
        R(g, x0 + 2, y + 2, x1 - x0 - 4, 1, dark ? GL : GL2);
        for (var mx = x0 + 6; mx < x1 - 4; mx += 6) R(g, mx, y + 2, 1, fh - 3, '#2a3a48');              // parantes
        for (mx = x0 + 4; mx < x1 - 6; mx += 6) if (hs(f.seed + i, mx + x0) % 5 === 0) { R(g, mx + 1, y + 3, 4, fh - 5, '#f6e8b8'); lights.push({ x: mx + 3, y: y + 2 + fh / 2, w: 4, h: fh - 4, kind: 'ventana' }); }
        else if (hs(f.seed + i, mx * 3) % 7 === 0) R(g, mx + 1, y + 3, 4, fh - 5, '#c8b8a0');           // cortina
      }
      R(g, x0, y0, 1, h - y0 - base, 'rgba(255,255,255,.25)');
    }
    face(core0, core1, roofD + recess, true);
    face(0, wing, roofD, false); face(core1, w, roofD, false);
    // núcleo de escaleras vidriado (franja vertical clara en el centro)
    var cx = Math.floor(w / 2);
    R(g, cx - 5, roofD + recess, 10, h - roofD - recess - base, '#8aa8bc'); for (var yy = roofD + recess + 3; yy < h - base; yy += 5) R(g, cx - 4, yy, 8, 1, '#5a7a90');
    // planta libre: columnas (pilotis) y sombra, la entrada al centro
    R(g, 0, h - base, w, base, K); R(g, 1, h - base, w - 2, base - 1, '#4a4a50');
    for (var x = 4; x < w - 4; x += 14) { R(g, x, h - base, 4, base - 1, '#bab6ac'); R(g, x, h - base, 1, base - 1, '#dcd8ce'); }
    R(g, 1, h - base, w - 2, 2, '#2a2a30');
    O(g, cx - 10, h - base + 4, 20, base - 5, '#6a8aa0'); R(g, cx, h - base + 4, 1, base - 5, '#2a3a48');
    if (f.name) { O(g, cx - 22, roofD + recess + 4, 44, 9, '#3e5a72'); sign(g, f.name, cx, roofD + recess + 6, '#f3efe2'); }
    return { canvas: c, lights: lights, face: f.r1 - f.r0 + 1 };
  }

  // Parroquia San Antonio de Padua (Av. San Felipe 571): arq. Roberto Wakeham, inaugurada el 30/11/1967; vitrales de Adolfo Winternitz
  // (vidrio-cemento y vidrio emplomado; el vitral del Magnificat en ocho cuerpos); escultura de Anna Maccagno. Las fuentes la describen como
  // un volumen de concreto «de plasticidad lecorbusiana y brutalista, con un fuerte simbolismo expresivo»; NO describen su silueta exacta:
  // aquí, concreto expuesto con huella de encofrado, techo inclinado que sube hacia el altar, vidrios de colores incrustados en el muro,
  // el vitral alto de ocho cuerpos y un campanario esbelto de concreto. (diseno/investigacion-jesusmaria.md §1)
  function lotIglesia(f) {
    var w = (f.c1 - f.c0 + 1) * 16, h = (f.r1 - f.r0 + 1) * 16, c = mk(w, h), g = c.getContext('2d'), lights = [];
    var CON = '#a39e94', CON2 = '#8e897f', CON3 = '#b8b3a8', LINE = '#7f7a70';
    var VID = ['#d8302c', '#2a62d0', '#f2c81c', '#1fa05a', '#e0457b', '#7a3ac8', '#f08a1c'];
    var towerW = 22, tx = w - towerW - 4, bodyR = tx - 6;
    // fondo: jardín del atrio detrás (la silueta no llena todo el lote)
    R(g, 0, 0, w, h, '#5c904e'); for (var q = 0; q < 60; q++) { var hh = hs(501, q); R(g, hh % w, (hh >>> 8) % h, 2, 1, '#4c7c40'); }
    // cuerpo: el muro sube en diagonal de izquierda (bajo) a derecha (alto), como una proa hacia el altar
    var yL = 74, yR = 22, base = h - 2;
    function roofY(x) { return Math.round(yL + (yR - yL) * (x / bodyR)); }
    for (var x = 0; x < bodyR; x++) {
      var y0 = roofY(x);
      R(g, x, y0 - 1, 1, base - y0 + 1, K);
      R(g, x, y0, 1, base - y0, (x % 20 < 1) ? LINE : CON);
    }
    R(g, bodyR, yR - 1, 2, base - yR + 1, K);
    // techo: el canto inclinado (losa gruesa que vuela un poco) visto desde arriba
    for (x = 0; x < bodyR + 4; x++) { var yy = roofY(Math.min(x, bodyR)) - 10; R(g, x, yy - 1, 1, 11, K); R(g, x, yy, 1, 9, x % 6 ? '#bdb8ad' : '#aaa59a'); R(g, x, yy + 8, 1, 1, '#6e6a62'); }
    // huella del encofrado: tablas horizontales y agujeros de los separadores
    for (x = 1; x < bodyR; x++) for (var y = roofY(x) + 3; y < base; y += 5) { R(g, x, y, 1, 1, hs(x, y) % 4 ? CON2 : CON3); if (x % 12 === 6 && y % 15 === 3) R(g, x, y - 1, 1, 1, '#5a564e'); }
    // vidrio-cemento: piezas de colores incrustadas en el muro (bajo el techo, a la izquierda)
    for (var k = 0; k < 46; k++) {
      var hx = hs(511, k), vx = 6 + hx % Math.max(1, bodyR - 70), vy = roofY(vx) + 10 + (hx >>> 8) % 60;
      if (vy > base - 34) continue;
      var col = VID[k % VID.length]; R(g, vx - 1, vy - 1, 4, 5, K); R(g, vx, vy, 2, 3, col);
      if (k % 5 === 0) lights.push({ x: vx + 1, y: vy + 1, w: 2, h: 3, kind: 'ventana', col: col });
    }
    // el vitral alto del Magnificat: ocho cuerpos de vidrio emplomado en la parte alta del muro
    var mx = bodyR - 46, mw = 26, my0 = roofY(mx + mw) + 14;
    R(g, mx - 2, my0 - 2, mw + 4, 8 * 11 + 4, K);
    for (var b = 0; b < 8; b++) {
      var by = my0 + b * 11; R(g, mx, by, mw, 10, '#1c2a40');
      for (var cx = 0; cx < mw; cx += 4) for (var cy = 0; cy < 10; cy += 3) R(g, mx + cx, by + cy, 3, 2, VID[(hs(b * 31 + cx, cy) >>> 3) % VID.length]);
      R(g, mx, by + 10, mw, 1, '#2a2a30');
    }
    lights.push({ x: mx + mw / 2, y: my0 + 44, w: mw, h: 88, kind: 'ventana', col: '#f2c81c' });
    // la entrada: alero de concreto profundo y puertas oscuras
    var ex = 24, ew = 62;
    R(g, ex - 4, base - 40, ew + 8, 7, K); R(g, ex - 3, base - 39, ew + 6, 5, CON3); R(g, ex - 3, base - 35, ew + 6, 1, LINE);
    R(g, ex, base - 33, ew, 33, '#2a2620'); R(g, ex, base - 33, ew, 3, '#1a1814');
    for (var dx = ex + 6; dx < ex + ew - 6; dx += 14) { R(g, dx, base - 28, 10, 28, '#5a3a24'); R(g, dx + 5, base - 28, 1, 28, '#3a2418'); }
    // el campanario: hoja esbelta de concreto con la ranura de las campanas y la cruz
    R(g, tx - 1, 3, towerW + 2, base - 2, K); R(g, tx, 4, towerW, base - 4, CON);
    for (y = 8; y < base; y += 5) R(g, tx, y, towerW, 1, CON2);
    R(g, tx + 6, 18, towerW - 12, 26, '#1c1a22'); O(g, tx + 8, 26, 6, 7, '#b8862a'); R(g, tx + 9, 33, 4, 1, '#8a5a1a');   // la campana
    R(g, tx + towerW / 2 - 1, 0, 3, 10, '#e8e4da'); R(g, tx + towerW / 2 - 4, 3, 9, 2, '#e8e4da');                    // cruz
    // nombre en relieve
    if (f.name) { var nw = Math.min(bodyR - 10, (M.measure ? M.measure(f.name) : 100) + 10); O(g, 8, base - 56, nw, 9, '#5a564e'); sign(g, f.name, 8 + nw / 2, base - 54, '#ede8dc'); }
    return { canvas: c, lights: lights, face: f.r1 - f.r0 + 1 };
  }
  // la escultura (Anna Maccagno) en el atrio: figura de bronce sobre pedestal de concreto
  function estatua() {
    var c = mk(18, 40), g = c.getContext('2d');
    O(g, 3, 28, 12, 11, '#a39e94'); R(g, 3, 28, 12, 2, '#bdb8ad');
    R(g, 7, 6, 4, 22, K); R(g, 6, 10, 6, 14, K); R(g, 7, 7, 4, 20, '#6a4a2a'); R(g, 7, 11, 4, 12, '#7a5a34');
    R(g, 7, 3, 4, 5, K); R(g, 8, 4, 2, 3, '#7a5a34'); R(g, 5, 12, 2, 6, '#6a4a2a'); R(g, 11, 12, 2, 6, '#6a4a2a'); R(g, 8, 8, 1, 14, '#9a7a4a');
    var o = anchor(c, 9, 39, 10, 4); o.tall = true; return o;
  }

  /* =============================== EL MERCADO SAN JOSÉ =============================== */
  // fila de puestos fijos (cada uno de 32 px): arriba, los toldos y la mercadería apilada; abajo, el mostrador con su número,
  // lo que cuelga (plátanos, ajos, bolsas, ropa), el panel pintado o de mayólica, y algunos con la persiana bajada (abandonados).
  var MERC = {
    frutas: { goods: ['#f08a1c', '#e8c22a', '#c8202c', '#7ab04a', '#f2d480', '#8a3a8a'], hang: 'platano', panel: '#2f7a3f' },
    verduras: { goods: ['#3e8a3a', '#c8402c', '#e88a2a', '#7ab04a', '#f3efe2', '#5a2a6a'], hang: 'ajo', panel: '#2a62d0' },
    papas: { goods: ['#b89060', '#7a4a8a', '#d8b878', '#a06a3a', '#e8d090', '#5a3a2a'], hang: 'bolsa', panel: '#8a5a34' },
    carnes: { goods: ['#c8402c', '#e8a090', '#b8302c', '#f0c0b0'], hang: 'gancho', panel: 'azulejo' },
    pollos: { goods: ['#f0d0a0', '#e8c090', '#f8e0b8'], hang: 'gancho', panel: 'azulejo' },
    pescado: { goods: ['#9ab0c0', '#c8d4dc', '#7a90a0', '#e8eef2'], hang: 'nada', panel: 'azulejo' },
    abarrotes: { goods: ['#f3efe2', '#e8c22a', '#c8402c', '#2a62d0', '#1fa05a', '#f08a1c'], hang: 'bolsa', panel: '#c8402c' },
    flores: { goods: ['#e0457b', '#f2d480', '#f3efe2', '#c8a0e0', '#c8202c'], hang: 'nada', panel: '#3e7a5a' },
    plasticos: { goods: ['#2a62d0', '#e0457b', '#1fe07a', '#f2c81c', '#ff8a3a'], hang: 'balde', panel: '#5a3a6a' },
    cachina: { goods: ['#3a3a40', '#8a8a92', '#c8a040', '#5a3a6a', '#2a62d0'], hang: 'cable', panel: '#4a4a52' },
    ropa: { goods: ['#c4202c', '#2a62d0', '#e8c22a', '#1fe07a', '#ff2e88'], hang: 'ropa', panel: '#ff2e88' }
  };
  var DUENOS = ['DOÑA ROSA', 'EL CASERITO', 'DON LUCHO', 'LA FLACA', 'TÍA CHELA', 'DON PEPE', 'LA GORDITA', 'EL PROFE', 'DOÑA JUANA', 'MI PERÚ'];
  function lotPuestos(f) {
    var w = (f.c1 - f.c0 + 1) * 16, h = (f.r1 - f.r0 + 1) * 16, c = mk(w, h), g = c.getContext('2d'), face = Math.min(f.face || 2, f.r1 - f.r0 + 1), top = h - face * 16;
    var Kd = MERC[f.kind] || MERC.frutas, seed = f.seed || 3, n = Math.max(1, Math.floor(w / 32)), sw = w / n;
    R(g, 0, 0, w, h, K);
    for (var i = 0; i < n; i++) {
      var x0 = Math.round(i * sw), x1 = Math.round((i + 1) * sw), ww = x1 - x0, num = 10 + (seed % 70) + i, hh = hs(seed, i), cerrado = hh % 5 === 0;
      // arriba: toldo de plástico (o calamina) con la mercadería apilada encima
      var toldo = ['#3a6ab8', '#c8402c', '#2f7a3f', '#e8c22a', '#8a8a92', '#e0457b'][hh % 6];
      R(g, x0, 0, ww, top, toldo); R(g, x0, 0, ww, 2, shade(toldo.length === 7 ? toldo : '#888888', 1.15)); for (var tx = x0 + 3; tx < x1; tx += 6) R(g, tx, 0, 1, top, shade(toldo, 0.85));
      for (var q = 0; q < 6; q++) { var hq = hs(seed + i, q); O(g, x0 + 2 + hq % Math.max(1, ww - 9), 2 + (hq >>> 8) % Math.max(1, top - 7), 6, 4, q % 2 ? '#c8a060' : '#e8e0c8'); }   // cajas y sacos
      R(g, x0, top - 2, ww, 2, '#2a2a30');
      // abajo: el puesto
      var fy = top, fh2 = h - top;
      if (cerrado) {   // persiana metálica bajada, con candado y pinta
        R(g, x0 + 1, fy, ww - 2, fh2, '#8a8a92'); for (var y = fy + 1; y < h; y += 3) R(g, x0 + 1, y, ww - 2, 1, '#6a6a72');
        R(g, x0 + ww / 2 - 2, h - 8, 4, 4, '#3a3a40'); R(g, x0 + 4, fy + 6, 10, 2, '#e0457b'); R(g, x0 + 8, fy + 9, 8, 2, '#1fe07a');
      } else {
        R(g, x0 + 1, fy, ww - 2, fh2, '#2a2620');                                            // el fondo oscuro del puesto
        // lo que cuelga del techo del puesto
        for (var hx = x0 + 4; hx < x1 - 3; hx += 6) {
          if (Kd.hang === 'platano') { R(g, hx, fy + 2, 1, 3, '#5a4a2a'); R(g, hx - 1, fy + 5, 3, 5, '#e8c22a'); R(g, hx - 1, fy + 9, 3, 1, '#8a7a1a'); }
          else if (Kd.hang === 'ajo') { R(g, hx, fy + 1, 1, 9, '#8a7a5a'); for (var ay = fy + 3; ay < fy + 10; ay += 2) R(g, hx - 1, ay, 3, 2, '#efe6d0'); }
          else if (Kd.hang === 'bolsa') { R(g, hx - 1, fy + 2, 4, 6, ['#f3efe2', '#e8c22a', '#c8402c'][hx % 3]); }
          else if (Kd.hang === 'gancho') { R(g, hx, fy + 1, 1, 3, '#b8b8c0'); R(g, hx - 1, fy + 4, 3, 6, Kd.goods[hx % Kd.goods.length]); }
          else if (Kd.hang === 'ropa') { R(g, hx - 2, fy + 2, 5, 9, Kd.goods[hx % Kd.goods.length]); R(g, hx - 2, fy + 2, 5, 1, '#ffffff'); }
          else if (Kd.hang === 'balde') { O(g, hx - 2, fy + 3, 4, 5, Kd.goods[hx % Kd.goods.length]); }
          else if (Kd.hang === 'cable') { R(g, hx, fy + 1, 1, 8, '#1c1a22'); R(g, hx - 1, fy + 8, 3, 2, '#c8a040'); }
        }
        // el mostrador con la mercadería encima
        var my = fy + 12;
        for (var mx = x0 + 2; mx < x1 - 4; mx += 4) { var gc = Kd.goods[(hs(mx, seed) >>> 4) % Kd.goods.length]; R(g, mx, my - 2, 4, 3, K); R(g, mx + 1, my - 2, 2, 2, gc); }
        R(g, x0 + 1, my + 1, ww - 2, 2, '#d8d0bc');                                               // canto del mostrador
        var py = my + 3, ph = h - py;
        if (Kd.panel === 'azulejo') { for (var zy = py; zy < h; zy += 3) for (var zx = x0 + 1; zx < x1 - 1; zx += 3) R(g, zx, zy, 2, 2, (zx + zy) % 2 ? '#e8eef2' : '#8ab0d0'); }
        else { R(g, x0 + 1, py, ww - 2, ph, Kd.panel); R(g, x0 + 1, py, ww - 2, 1, 'rgba(255,255,255,.25)'); }
        O(g, x0 + 3, h - 8, 12, 5, '#f3efe2'); sign(g, String(num), x0 + 9, h - 8, '#1c1a22');   // número del puesto
        if (hh % 3 === 0 && ww >= 30) { O(g, x0 + 3, fy + 1, ww - 6, 5, '#f2e6c0'); sign(g, DUENOS[hh % DUENOS.length], x0 + ww / 2, fy + 1, '#8a2a2a'); }
      }
      R(g, x1 - 1, 0, 1, h, '#1c1a22'); R(g, x1 - 2, fy, 1, fh2, '#5a5a62');                   // separador (tubo de fierro)
    }
    return { canvas: c, lights: [], face: face };
  }
  // galería: tienditas en fila con su letrero, la mercadería a la vista o la persiana bajada
  var GALE = [['CACHINA', '#4a4a52'], ['ROPA', '#ff2e88'], ['CELULARES', '#2a62d0'], ['ZAPATERÍA', '#8a5a34'], ['DISCOS', '#5a3a6a'], ['RELOJERÍA', '#c8a040'], ['BAZAR', '#c8402c'], ['LIBROS', '#2f7a3f'], ['GASFITERÍA', '#3e6a8a'], ['COSTURA', '#e0457b']];
  function lotGaleria(f) {
    var w = (f.c1 - f.c0 + 1) * 16, h = (f.r1 - f.r0 + 1) * 16, c = mk(w, h), g = c.getContext('2d'), face = Math.min(f.face || 2, f.r1 - f.r0 + 1), top = h - face * 16;
    var seed = f.seed || 5, n = Math.max(1, Math.floor(w / 48)), sw = w / n;
    R(g, 0, 0, w, top, '#b8b0a0'); R(g, 0, top - 2, w, 2, K);
    for (var i = 0; i < n; i++) {
      var x0 = Math.round(i * sw), x1 = Math.round((i + 1) * sw), ww = x1 - x0, G2 = GALE[(seed + i * 3) % GALE.length], cerr = hs(seed, i) % 4 === 0;
      R(g, x0, top, ww, h - top, K); R(g, x0 + 1, top, ww - 2, h - top, '#e6dcc0');
      O(g, x0 + 3, top + 2, ww - 6, 7, G2[1]); sign(g, G2[0], x0 + ww / 2, top + 3, '#ffffff');
      if (cerr) { R(g, x0 + 3, top + 11, ww - 6, h - top - 12, '#8a8a92'); for (var y = top + 12; y < h - 1; y += 3) R(g, x0 + 3, y, ww - 6, 1, '#6a6a72'); }
      else {
        R(g, x0 + 3, top + 11, ww - 6, h - top - 12, '#2a2620');
        for (var q = 0; q < 8; q++) { var hq = hs(seed + i, q); R(g, x0 + 5 + hq % Math.max(1, ww - 12), top + 13 + (hq >>> 8) % Math.max(1, h - top - 18), 4, 3, ['#c8a040', '#8a8a92', '#2a62d0', '#c8402c', '#f3efe2', '#1fa05a'][q % 6]); }
      }
    }
    return { canvas: c, lights: [], face: face };
  }
  // el techo del mercado (calamina corrugada con óxido, tragaluces y el nombre pintado): lo pone mundo.js en la capa alta y se aparta adentro
  M.techoMercado = function (w, h, name) {
    var c = mk(w, h), g = c.getContext('2d');
    R(g, 0, 0, w, h, K); R(g, 2, 2, w - 4, h - 4, '#9aa0a6');
    for (var x = 2; x < w - 2; x += 4) { R(g, x, 2, 2, h - 4, '#b0b6bc'); R(g, x + 3, 2, 1, h - 4, '#7e848a'); }   // ondas
    for (var y = 2; y < h; y += 64) R(g, 2, y, w - 4, 2, '#6e747a');                                                // traslapes
    for (var q = 0; q < 70; q++) { var hq = hs(611, q); R(g, 4 + hq % (w - 20), 4 + (hq >>> 8) % (h - 20), 6 + (hq >>> 16) % 14, 3 + (hq >>> 20) % 6, q % 3 ? 'rgba(150,80,40,.45)' : 'rgba(110,60,30,.5)'); }   // óxido
    for (y = 56; y < h - 40; y += 96) { R(g, 24, y, w - 48, 14, K); R(g, 25, y + 1, w - 50, 12, '#c8dce6'); for (x = 25; x < w - 25; x += 8) R(g, x, y + 1, 1, 12, '#8aa0ac'); }   // tragaluces
    if (name && M.sign) { var tw = (M.measure ? M.measure(name) : 80) + 12, cx = Math.round(w / 2), cy = Math.round(h / 2) - 8; O(g, cx - tw / 2, cy, tw, 11, '#3e7a5a'); M.sign(g, name, cx, cy + 3, '#f4ecd4'); }
    return c;
  };

  /* =============================== PASARELA ELEVADA =============================== */
  // se dibuja en la capa alta (encima de quien camina debajo): tablero de concreto con baranda metálica; columnas cada 64 px
  M.pasarela = function (len, vertical) {
    var W = vertical ? 28 : len, H = vertical ? len : 28, c = mk(W + 2, H + 26), g = c.getContext('2d');
    if (!vertical) {
      for (var x = 20; x < len - 10; x += 64) { R(g, x, 20, 6, 32, '#1c1a22'); R(g, x + 1, 20, 4, 31, '#b8b4aa'); }   // columnas (por debajo del tablero)
      R(g, 0, 8, len, 16, K); R(g, 1, 9, len - 2, 14, '#c8c4ba'); R(g, 1, 9, len - 2, 2, '#e2ded4');
      for (x = 2; x < len - 2; x += 12) R(g, x, 10, 1, 12, '#b0aca2');
      R(g, 0, 22, len, 4, '#9a968c'); R(g, 0, 25, len, 1, K);                    // canto del tablero
      R(g, 0, 2, len, 2, '#5a6a7a'); for (x = 2; x < len; x += 5) R(g, x, 3, 1, 6, '#5a6a7a');   // baranda
      R(g, 0, 18, len, 1, '#5a6a7a');
    } else {
      R(g, 0, 0, 28, len, K); R(g, 1, 1, 26, len - 2, '#c8c4ba'); for (var y = 6; y < len; y += 12) R(g, 2, y, 24, 1, '#b0aca2');
      R(g, 1, 1, 2, len - 2, '#5a6a7a'); R(g, 25, 1, 2, len - 2, '#5a6a7a'); R(g, 0, len, 28, 6, '#9a968c');
    }
    return c;
  };

  /* =============================== REGISTRO =============================== */
  var done = false;
  function ensure2() {
    var S = ACH.sprites = ACH.sprites || {}, TT = S.tiles = S.tiles || {}, P = S.props = S.props || {}, LA = S.lotArch = S.lotArch || {};
    if (done && TT.jm_plaza && P.jm_farol) return;
    Object.keys(TILES).forEach(function (k) { var a = []; for (var v = 0; v < 4; v++) a.push(TILES[k](v)); TT['jm_' + k] = a; });
    P.jm_farol = [farol()]; P.jm_faroCalle = [faroCalle()]; P.jm_banca2 = [banca2(0), banca2(1)]; P.jm_seto = [seto()]; P.jm_maceta = [maceta(0), maceta(1)];
    P.jm_flores = [flores(0), flores(1), flores(2)]; P.jm_palmera = [palmera()]; P.jm_arbolito = [arbolito(0), arbolito(1)]; P.jm_columpio = [columpio()]; P.jm_tobogan = [tobogan()];
    P.jm_kiosko = [kiosko()]; P.jm_bandera = [bandera()];
    LA.jm_casa = lotCasa; LA.jm_tiendas = function (f) { var o = {}; for (var k in f) o[k] = f[k]; o.tienda = true; return lotCasa(o); };
    LA.jm_casaFila = lotCasaFila; LA.jm_duplex = lotDuplex; LA.jm_torreH = lotTorreH;
    LA.jm_iglesia = lotIglesia; LA.jm_puestos = lotPuestos; LA.jm_galeria = lotGaleria; P.jm_estatua = [estatua()];
    done = true;
  }
  function hook() {
    var A = M.art; if (!A || A.ensure._ciudad) return !!(A && A.ensure && A.ensure._ciudad);
    var orig = A.ensure;
    A.ensure = function () { var r = orig.apply(this, arguments); ensure2(); return r; };
    A.ensure._ciudad = true;
    return true;
  }
  if (!hook()) { var n = 0, iv = setInterval(function () { if (hook() || ++n > 50) clearInterval(iv); }, 50); }
  try { if (ACH.px && typeof ACH.px.onMarcas === 'function') ACH.px.onMarcas(function () { done = false; ensure2(); }); } catch (e) { /* nada */ }
})();
