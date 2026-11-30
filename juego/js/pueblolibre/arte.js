/* ACHORADO — js/pueblolibre/arte.js: el arte propio de Pueblo Libre (PUEBLOLIBRE.md §3). Todo horneado UNA vez, pixel art con contorno.
   Se carga DESPUÉS de js/jesusmaria/arte.js y arte-ciudad.js (reusa sus veredas, pistas, pasto, faroles, bancas, puestos…) y envuelve
   ACH.jm.art.ensure para registrar lo suyo:
     tiles  pl_<k> (4 variantes): piedra (piso de la iglesia), loseta (comedor de la taberna: losetas rojizas brillantes), cocina,
            tierra (bodega), patio (ladrillo pastelero del patio de la parra), muro (muro interior visto desde arriba), adoquin
     props  pl_pileta (la pileta de bronce de 1742) · pl_busto (busto de Bolívar) · pl_farol3 (farol de fierro de tres globos, como el de la
            puerta de la Queirolo) · pl_pizarra («DE SIEMPRE»: papa rellena, cau cau, escabeche, lomo saltado) · pl_mesa[2] (mármol y sillas de
            Viena) · pl_banco (banca de iglesia) · pl_retablo (retablo mayor dorado, columnas salomónicas) · pl_altarLat · pl_confesionario ·
            pl_mostrador (con la caja registradora antigua) · pl_estante (botellas) · pl_mampara (madera con celosía) · pl_fogon (ollas) ·
            pl_barrica · pl_botija · pl_alambique · pl_parra (parral, capa alta) · pl_caballo (monumento ecuestre) · pl_sacos · pl_camion ·
            pl_letrero[n] (letreros de calle)
     lotes  pl_museo (la casona del Museo Nacional) · pl_casona (casa republicana con balcón de madera) · pl_cuartel (el muro del Cuartel
            Bolívar con portón y garita)
   ACH.pl.techoIglesia(w, h) · ACH.pl.techoTaberna(w, h): el techo y la FACHADA de los edificios que se entran (capa alta; mundo.js los
   aparta cuando Alexander está adentro). La Taberna según las fotos enviadas el 2026-11-29 (investigacion-pueblolibre.md §3); la iglesia
   según las fuentes (fachada neocolonial blanca, dos torres bajas sobre los muros laterales, portada con arco y frontón). */
(function () {
  'use strict';
  var ACH = window.ACH = window.ACH || {};
  var M = ACH.pl = ACH.jm = ACH.jm || {};
  var K = '#1c1a22';
  function mk(w, h) { var c = null; try { if (ACH.px && ACH.px.canvas) c = ACH.px.canvas(w, h); } catch (e) { c = null; } if (!c) { c = document.createElement('canvas'); c.width = w; c.height = h; } var g = c.getContext('2d'); g.imageSmoothingEnabled = false; return c; }
  function hs(a, b) { var h = (a * 374761393 + b * 668265263) | 0; h = (h ^ (h >>> 13)) * 1274126177 | 0; return (h ^ (h >>> 16)) >>> 0; }
  function R(g, x, y, w, h, c) { g.fillStyle = c; g.fillRect(x, y, w, h); }
  function O(g, x, y, w, h, c) { R(g, x - 1, y - 1, w + 2, h + 2, K); R(g, x, y, w, h, c); }
  function dots(g, seed, col, n, sz) { g.fillStyle = col; for (var q = 0; q < n; q++) { var h = hs(seed, q * 7 + 1); g.fillRect(h % 16, (h >>> 8) % 16, sz || 1, sz || 1); } }
  function tile(draw) { var t = mk(16, 16), g = t.getContext('2d'); draw(g); return t; }
  function anchor(c, ax, ay, fw, fh) { c.ax = ax; c.ay = ay; c.fw = fw || 0; c.fh = fh || 0; return c; }
  function sign(g, txt, cx, y, ink, font) { if (M.sign) return M.sign(g, txt, cx, y, ink, font); g.font = '6px monospace'; g.fillStyle = ink; g.textAlign = 'center'; g.fillText(txt, cx, y + 6); g.textAlign = 'start'; return txt.length * 5; }
  function circ(g, x, y, r, c) { g.fillStyle = c; g.beginPath(); g.arc(x, y, r, 0, 6.283); g.fill(); }
  function brand(id) { return M.brandName ? M.brandName(id) : id; }

  /* =============================== SUELO =============================== */
  var TILES = {
    piedra: function (v) { return tile(function (g) { R(g, 0, 0, 16, 16, ['#b8ae9c', '#bdb3a1', '#b3a997', '#bab09e'][v]); R(g, 0, 7, 16, 1, '#9a917f'); R(g, 0, 15, 16, 1, '#9a917f'); R(g, v % 2 ? 4 : 10, 0, 1, 7, '#9a917f'); R(g, v % 2 ? 11 : 5, 8, 1, 7, '#9a917f'); dots(g, 21 + v, '#a89f8d', 5); }); },
    loseta: function (v) { return tile(function (g) {
      R(g, 0, 0, 16, 16, ['#8a3a28', '#93402c', '#843626', '#8e3c2a'][v]); R(g, 0, 0, 16, 1, '#6a2a1c'); R(g, 0, 8, 16, 1, '#6a2a1c'); R(g, 0, 0, 1, 16, '#6a2a1c'); R(g, 8, 0, 1, 16, '#6a2a1c');
      R(g, 2 + v, 2, 3, 1, 'rgba(255,220,190,.28)'); R(g, 10, 10 + (v % 2), 3, 1, 'rgba(255,220,190,.22)');   // el brillo del piso encerado
    }); },
    cocina: function (v) { return tile(function (g) { for (var y = 0; y < 16; y += 4) for (var x = 0; x < 16; x += 4) R(g, x, y, 4, 4, ((x + y) / 4) % 2 ? '#d8d4c8' : '#3e4a52'); R(g, v * 3, 5, 2, 1, 'rgba(120,90,40,.4)'); }); },
    tierra: function (v) { return tile(function (g) { R(g, 0, 0, 16, 16, ['#6a5440', '#705a44', '#64503c', '#6c5642'][v]); dots(g, 41 + v, '#584634', 10); dots(g, 45 + v, '#7e6850', 6); }); },
    patio: function (v) { return tile(function (g) { R(g, 0, 0, 16, 16, '#7a4a32'); for (var y = 0; y < 16; y += 4) for (var x = (y / 4 % 2) * 4; x < 16; x += 8) R(g, x, y, 7, 3, v % 2 ? '#b0684a' : '#a45e42'); dots(g, 51 + v, '#8a5a3a', 3); }); },
    muro: function (v) { return tile(function (g) { R(g, 0, 0, 16, 16, '#e8dcc0'); R(g, 0, 0, 16, 2, '#f6eedc'); R(g, 0, 13, 16, 3, '#5a3a24'); dots(g, 61 + v, '#d8ccb0', 3); }); },
    adoquin: function (v) { return tile(function (g) { R(g, 0, 0, 16, 16, '#7a6a62'); for (var y = 0; y < 16; y += 4) for (var x = (y / 4 % 2) * 2; x < 16; x += 4) R(g, x, y, 3, 3, ['#8e7e74', '#94847a', '#887870', '#90807a'][(x + y + v) % 4]); }); }
  };

  /* =============================== PROPS =============================== */
  function pileta() {   // pileta de bronce (1742): taza baja de piedra, fuste con dos tazas de bronce y el agua
    var w = 56, h = 46, c = mk(w, h), g = c.getContext('2d');
    g.fillStyle = K; g.beginPath(); g.ellipse(28, 36, 27, 9, 0, 0, 6.283); g.fill();
    g.fillStyle = '#b8ae9c'; g.beginPath(); g.ellipse(28, 35, 26, 8, 0, 0, 6.283); g.fill();
    g.fillStyle = '#5a8ab0'; g.beginPath(); g.ellipse(28, 34, 22, 6, 0, 0, 6.283); g.fill();
    R(g, 14, 33, 8, 1, '#a8d0e8'); R(g, 34, 35, 6, 1, '#a8d0e8');
    O(g, 25, 14, 6, 20, '#6a5a2a'); R(g, 26, 14, 1, 20, '#9a8a4a');                      // fuste de bronce
    g.fillStyle = K; g.beginPath(); g.ellipse(28, 20, 11, 3.5, 0, 0, 6.283); g.fill(); g.fillStyle = '#7a6a32'; g.beginPath(); g.ellipse(28, 19.5, 10, 2.5, 0, 0, 6.283); g.fill();
    g.fillStyle = K; g.beginPath(); g.ellipse(28, 9, 6, 2.5, 0, 0, 6.283); g.fill(); g.fillStyle = '#8a7a3a'; g.beginPath(); g.ellipse(28, 8.5, 5, 1.8, 0, 0, 6.283); g.fill();
    O(g, 27, 2, 2, 6, '#8a7a3a');
    R(g, 19, 21, 1, 12, '#a8d0e8'); R(g, 37, 21, 1, 12, '#a8d0e8'); R(g, 23, 10, 1, 9, '#a8d0e8'); R(g, 33, 10, 1, 9, '#a8d0e8');   // chorritos
    return anchor(c, 28, 44, 48, 12);
  }
  function busto() {   // busto de Bolívar sobre su pedestal
    var c = mk(18, 40), g = c.getContext('2d');
    O(g, 3, 20, 12, 18, '#d8d0c0'); R(g, 3, 20, 12, 2, '#efe8da'); R(g, 1, 36, 16, 3, K); R(g, 2, 36, 14, 2, '#b8b0a0');
    O(g, 5, 12, 8, 8, '#4a4a3a'); R(g, 6, 13, 6, 2, '#6a6a52');                       // hombros y casaca de bronce
    O(g, 6, 4, 6, 7, '#5a5a44'); R(g, 7, 5, 2, 2, '#7a7a5e'); R(g, 6, 3, 6, 2, '#3a3a2e');
    R(g, 6, 26, 6, 1, '#8a8274'); R(g, 5, 28, 8, 1, '#8a8274');                       // la placa
    return anchor(c, 9, 38, 12, 5);
  }
  function farol3() {   // farol de fierro fundido con tres globos (el de la vereda de la Queirolo)
    var c = mk(30, 66), g = c.getContext('2d');
    R(g, 10, 60, 10, 5, K); R(g, 11, 60, 8, 4, '#2f4a52');
    R(g, 13, 14, 4, 47, K); R(g, 14, 14, 2, 46, '#4a6670'); for (var y = 22; y < 58; y += 8) R(g, 12, y, 6, 2, '#2f4a52');
    R(g, 6, 15, 18, 2, K); R(g, 7, 15, 16, 1, '#4a6670');
    [[6, 20], [24, 20], [15, 8]].forEach(function (q) { circ(g, q[0], q[1], 5.5, K); circ(g, q[0], q[1], 4.5, '#f8f4e0'); R(g, q[0] - 2, q[1] - 3, 2, 2, '#ffffff'); });
    var o = anchor(c, 15, 64, 4, 3); o.tall = true; o.lamps = [{ x: -9, y: -44 }, { x: 9, y: -44 }, { x: 0, y: -56 }]; o.lamp = { x: 0, y: -50 }; return o;
  }
  function pizarra() {   // la pizarra de la puerta: «DE SIEMPRE»
    var c = mk(22, 30), g = c.getContext('2d');
    O(g, 1, 1, 20, 26, '#6a4a2a'); R(g, 3, 3, 16, 22, '#26302a');
    R(g, 4, 4, 14, 2, '#f3efe2'); R(g, 5, 8, 12, 1, '#e8c22a'); R(g, 5, 11, 10, 1, '#f3efe2'); R(g, 5, 14, 11, 1, '#f3efe2'); R(g, 5, 17, 9, 1, '#e8a0a0'); R(g, 5, 20, 12, 1, '#f3efe2');
    R(g, 3, 27, 2, 3, '#6a4a2a'); R(g, 17, 27, 2, 3, '#6a4a2a');
    return anchor(c, 11, 29, 14, 3);
  }
  function silla(g, x, y, flip) {   // silla de Viena (madera curvada) vista de 3/4
    R(g, x, y, 1, 9, K); R(g, x + 5, y + 4, 1, 6, K); g.strokeStyle = '#5a3a24'; g.lineWidth = 1;
    g.beginPath(); g.arc(x + (flip ? 4 : 2), y + 3, 3, Math.PI, 0); g.stroke();
    R(g, x, y + 5, 6, 2, K); R(g, x + 1, y + 5, 4, 1, '#7a4a2a');
  }
  function mesa(v) {   // mesa con tablero de mármol blanco y sus sillas de Viena
    var c = mk(36, 26), g = c.getContext('2d');
    silla(g, 2, 8, false); silla(g, 28, 8, true);
    R(g, 7, 9, 22, 5, K); R(g, 8, 9, 20, 4, '#eceae4'); R(g, 9, 10, 6, 1, '#d4d2cc'); R(g, 18, 11, 7, 1, '#d8d6d0');   // mármol
    R(g, 8, 13, 20, 1, '#b8b6b0'); R(g, 17, 14, 2, 9, K); R(g, 17, 14, 1, 8, '#3a3a3e'); R(g, 13, 22, 10, 2, K);
    if (v === 1) { O(g, 11, 7, 3, 3, '#e8c22a'); O(g, 21, 7, 3, 3, '#f3efe2'); R(g, 22, 4, 1, 3, '#7a3a8a'); }       // un pisco sour y una chicha
    else { O(g, 13, 7, 8, 3, '#f3efe2'); R(g, 14, 7, 6, 1, '#c8402c'); }                                            // un plato
    return anchor(c, 18, 24, 26, 6);
  }
  function banco() {   // banca de iglesia
    var c = mk(48, 18), g = c.getContext('2d');
    O(g, 1, 3, 46, 5, '#6a4024'); R(g, 1, 3, 46, 1, '#8a5a34'); O(g, 1, 10, 46, 3, '#5a3620'); R(g, 2, 13, 2, 4, K); R(g, 44, 13, 2, 4, K);
    return anchor(c, 24, 16, 44, 6);
  }
  function retablo() {   // retablo mayor: cedro tallado y dorado, columnas salomónicas, tres calles y nichos
    var w = 96, h = 92, c = mk(w, h), g = c.getContext('2d');
    R(g, 0, 10, w, h - 10, K); R(g, 2, 12, w - 4, h - 14, '#8a6420');
    g.fillStyle = K; g.beginPath(); g.moveTo(8, 14); g.quadraticCurveTo(w / 2, -10, w - 8, 14); g.fill();
    g.fillStyle = '#c89a30'; g.beginPath(); g.moveTo(10, 14); g.quadraticCurveTo(w / 2, -6, w - 10, 14); g.fill();
    for (var x = 6; x < w - 6; x += 22) {   // columnas salomónicas (torcidas)
      for (var y = 18; y < h - 8; y += 4) { R(g, x + ((y / 4) % 2 ? 1 : 3), y, 4, 3, '#f2c84a'); R(g, x + ((y / 4) % 2 ? 4 : 1), y + 1, 2, 2, '#a07820'); }
    }
    [[14, 30], [36, 22], [58, 30]].forEach(function (q, i) {   // nichos con santos
      O(g, q[0] + 4, q[1], 16, 26, '#3a2a40'); g.fillStyle = '#3a2a40'; g.beginPath(); g.arc(q[0] + 12, q[1], 8, Math.PI, 0); g.fill();
      O(g, q[0] + 9, q[1] + 6, 6, 16, i === 1 ? '#e8e0d0' : '#5a3a6a'); circ(g, q[0] + 12, q[1] + 5, 3, '#e8c0a0'); if (i === 1) { R(g, q[0] + 8, q[1] + 2, 8, 1, '#f2d480'); }
    });
    for (var q = 0; q < 40; q++) { var hq = hs(77, q); R(g, 4 + hq % (w - 8), 14 + (hq >>> 8) % (h - 20), 2, 1, '#ffe080'); }   // brillos del pan de oro
    O(g, 12, h - 14, w - 24, 10, '#e8e0d0'); R(g, 12, h - 14, w - 24, 2, '#c8402c');                                     // el altar con su mantel
    O(g, 30, h - 22, 2, 8, '#f3efe2'); O(g, 64, h - 22, 2, 8, '#f3efe2'); R(g, 30, h - 25, 2, 2, '#ffd070'); R(g, 64, h - 25, 2, 2, '#ffd070');   // velas
    var o = anchor(c, w / 2, h - 1, w - 8, 14); o.tall = true; o.lamps = [{ x: -17, y: -24 }, { x: 17, y: -24 }]; return o;
  }
  function altarLat() { var c = mk(34, 54), g = c.getContext('2d'); O(g, 2, 6, 30, 46, '#8a6420'); for (var y = 8; y < 50; y += 4) { R(g, 4, y, 3, 3, '#f2c84a'); R(g, 27, y, 3, 3, '#f2c84a'); } O(g, 11, 14, 12, 22, '#3a2a40'); O(g, 14, 18, 6, 14, '#5a7ab0'); circ(g, 17, 17, 3, '#e8c0a0'); O(g, 6, 40, 22, 8, '#e8e0d0'); var o = anchor(c, 17, 53, 26, 8); o.tall = true; return o; }
  function confesionario() { var c = mk(28, 40), g = c.getContext('2d'); O(g, 2, 4, 24, 34, '#5a3620'); R(g, 3, 4, 22, 3, '#7a4a2a'); O(g, 10, 10, 8, 26, '#3a2414'); for (var y = 12; y < 34; y += 3) R(g, 11, y, 6, 1, '#6a4024'); var o = anchor(c, 14, 38, 24, 8); o.tall = true; return o; }
  function mostrador() {   // el mostrador de madera con la caja registradora antigua de bronce
    var w = 96, h = 34, c = mk(w, h), g = c.getContext('2d');
    O(g, 1, 12, w - 2, 20, '#4a2c18'); R(g, 1, 12, w - 2, 3, '#7a4a2a'); for (var x = 6; x < w - 6; x += 15) { R(g, x, 17, 11, 12, '#3a2212'); R(g, x + 1, 18, 9, 1, '#5a3620'); }
    O(g, 64, 1, 18, 12, '#b08a3a'); R(g, 65, 2, 16, 3, '#d8b860'); for (x = 66; x < 80; x += 3) R(g, x, 6, 2, 2, '#f3efe2'); R(g, 70, 9, 6, 2, '#8a6a2a');   // caja registradora
    O(g, 12, 6, 3, 6, '#3e7a3a'); O(g, 18, 5, 3, 7, '#8a2a2a'); O(g, 24, 7, 2, 5, '#e8c22a');                             // botellas encima
    return anchor(c, w / 2, h - 1, w - 4, 10);
  }
  function estante(v) {   // estantería de botellas hasta el techo
    var w = 64, h = 70, c = mk(w, h), g = c.getContext('2d');
    O(g, 1, 1, w - 2, h - 3, '#4a2c18');
    for (var y = 6; y < h - 6; y += 12) {
      R(g, 3, y + 9, w - 6, 2, '#7a4a2a');
      for (var x = 5; x < w - 6; x += 4) { var hq = hs(x + v * 13, y), col = ['#3e7a3a', '#8a2a2a', '#e8c22a', '#2a2a30', '#c8b070', '#5a2a4a'][hq % 6]; R(g, x, y + 2 + hq % 2, 3, 7 - hq % 2, col); R(g, x + 1, y + hq % 2, 1, 2, col); R(g, x, y + 4, 1, 2, 'rgba(255,255,255,.3)'); }
    }
    var o = anchor(c, w / 2, h - 1, w - 4, 8); o.tall = true; return o;
  }
  function mampara() {   // mampara de madera tallada con celosía
    var w = 40, h = 46, c = mk(w, h), g = c.getContext('2d');
    O(g, 1, 4, w - 2, h - 6, '#5a3620'); g.fillStyle = K; g.beginPath(); g.moveTo(1, 6); g.quadraticCurveTo(w / 2, -4, w - 1, 6); g.fill(); g.fillStyle = '#6a4024'; g.beginPath(); g.moveTo(3, 6); g.quadraticCurveTo(w / 2, -1, w - 3, 6); g.fill();
    for (var y = 9; y < h - 6; y += 3) for (var x = 4; x < w - 4; x += 3) R(g, x + ((y / 3) % 2), y, 1, 1, '#2a1a10');
    var o = anchor(c, w / 2, h - 1, w - 4, 6); o.tall = true; return o;
  }
  function fogon() {   // cocina de fierro con ollas (ají de gallina, cau cau) y la sartén del lomo saltado
    var w = 52, h = 34, c = mk(w, h), g = c.getContext('2d');
    O(g, 1, 12, w - 2, 20, '#3a3a40'); R(g, 1, 12, w - 2, 2, '#5a5a62'); for (var x = 6; x < w - 6; x += 12) { O(g, x, 22, 8, 7, '#2a2a30'); R(g, x + 2, 25, 4, 2, '#e8602a'); }
    O(g, 4, 2, 14, 10, '#8a8a92'); R(g, 5, 3, 12, 3, '#e8c22a');        // ají de gallina
    O(g, 21, 3, 12, 9, '#8a8a92'); R(g, 22, 4, 10, 3, '#c8a040');       // cau cau
    O(g, 36, 7, 14, 4, '#2a2a30'); R(g, 37, 6, 3, 2, '#8a3a22'); R(g, 41, 6, 3, 2, '#c8402c'); R(g, 45, 6, 2, 2, '#e8c22a'); R(g, 48, 8, 6, 1, K);   // la sartén
    return anchor(c, w / 2, h - 1, w - 4, 10);
  }
  function barrica() {   // barrica de roble con zunchos
    var c = mk(24, 26), g = c.getContext('2d');
    g.fillStyle = K; g.beginPath(); g.ellipse(12, 13, 11, 12, 0, 0, 6.283); g.fill(); g.fillStyle = '#8a5a34'; g.beginPath(); g.ellipse(12, 13, 10, 11, 0, 0, 6.283); g.fill();
    for (var x = 4; x < 21; x += 4) R(g, x, 3, 1, 20, '#6a4024'); R(g, 2, 7, 20, 2, '#3a3a40'); R(g, 2, 17, 20, 2, '#3a3a40'); R(g, 5, 4, 3, 1, '#a87a4a');
    return anchor(c, 12, 25, 18, 6);
  }
  function botija() {   // botija de barro (el «pisco» de barro)
    var c = mk(16, 22), g = c.getContext('2d');
    g.fillStyle = K; g.beginPath(); g.ellipse(8, 12, 7, 9, 0, 0, 6.283); g.fill(); g.fillStyle = '#b0623a'; g.beginPath(); g.ellipse(8, 12, 6, 8, 0, 0, 6.283); g.fill();
    O(g, 6, 1, 4, 4, '#9a5230'); R(g, 4, 9, 3, 4, '#c8805a'); R(g, 3, 15, 10, 1, '#8a4a2a');
    return anchor(c, 8, 21, 10, 5);
  }
  function alambique() {   // alambique de cobre de exhibición
    var w = 44, h = 50, c = mk(w, h), g = c.getContext('2d');
    O(g, 4, 34, 22, 12, '#3a3a40'); R(g, 8, 38, 14, 4, '#e8602a');
    g.fillStyle = K; g.beginPath(); g.ellipse(15, 26, 12, 11, 0, 0, 6.283); g.fill(); g.fillStyle = '#c87a3a'; g.beginPath(); g.ellipse(15, 26, 11, 10, 0, 0, 6.283); g.fill(); R(g, 8, 20, 4, 6, '#f0a868');
    O(g, 11, 8, 8, 10, '#b86a2e'); R(g, 12, 9, 2, 8, '#e8985a');
    g.strokeStyle = K; g.lineWidth = 3; g.beginPath(); g.moveTo(15, 8); g.quadraticCurveTo(30, 2, 36, 22); g.stroke(); g.strokeStyle = '#c87a3a'; g.lineWidth = 1; g.beginPath(); g.moveTo(15, 8); g.quadraticCurveTo(30, 2, 36, 22); g.stroke();
    O(g, 31, 22, 11, 22, '#8a5a34'); R(g, 31, 30, 11, 2, '#3a3a40'); R(g, 36, 44, 1, 4, '#c87a3a');
    var o = anchor(c, 20, h - 1, 36, 10); o.tall = true; return o;
  }
  function parra() {   // parral: vigas de madera y hojas de vid con racimos (capa alta; Alexander pasa por debajo)
    var w = 96, h = 64, c = mk(w, h), g = c.getContext('2d');
    for (var x = 0; x < w; x += 24) { R(g, x + 2, 0, 3, h, '#5a3a24'); }
    for (var y = 6; y < h; y += 18) R(g, 0, y, w, 2, '#6a4a2a');
    for (var q = 0; q < 120; q++) { var hq = hs(301, q); R(g, hq % (w - 6), (hq >>> 8) % (h - 6), 5 + hq % 3, 4, q % 4 ? 'rgba(74,122,58,.92)' : 'rgba(110,160,70,.92)'); }
    for (q = 0; q < 16; q++) { var hr = hs(311, q), rx = hr % (w - 6), ry = (hr >>> 8) % (h - 10); for (var k = 0; k < 4; k++) circ(g, rx + (k % 2) * 2, ry + k * 2, 1.4, '#d8d090'); }
    return c;
  }
  function caballo() {   // monumento ecuestre sobre pedestal (la Legión de Caballería tiene su sede en el Parque 3 de Octubre)
    var w = 46, h = 66, c = mk(w, h), g = c.getContext('2d');
    O(g, 8, 36, 30, 26, '#c8c0b0'); R(g, 8, 36, 30, 3, '#e0d8c8'); R(g, 4, 60, 38, 5, K); R(g, 5, 60, 36, 4, '#a8a090'); R(g, 14, 46, 18, 6, '#9a9282');
    O(g, 10, 18, 24, 10, '#3e4a3a'); O(g, 30, 8, 6, 12, '#3e4a3a'); O(g, 33, 6, 8, 5, '#3e4a3a');                     // caballo de bronce
    R(g, 11, 28, 3, 8, '#3e4a3a'); R(g, 16, 28, 3, 8, '#3e4a3a'); R(g, 26, 26, 3, 10, '#3e4a3a'); R(g, 31, 24, 3, 6, '#3e4a3a'); R(g, 6, 18, 5, 2, '#3e4a3a');
    O(g, 18, 6, 6, 12, '#4a5644'); circ(g, 21, 4, 3, '#4a5644'); R(g, 23, 8, 8, 2, '#4a5644'); R(g, 31, 4, 1, 6, '#4a5644');   // jinete con su sable
    var o = anchor(c, 23, 64, 32, 10); o.tall = true; return o;
  }
  function sacos() { var c = mk(40, 20), g = c.getContext('2d'); for (var i = 0; i < 5; i++) { var x = 2 + i * 7, y = 8; O(g, x, y, 8, 9, '#a89a6a'); R(g, x + 1, y + 1, 6, 1, '#c8ba8a'); } for (i = 0; i < 4; i++) { O(g, 5 + i * 8, 2, 8, 8, '#9a8c5e'); R(g, 6 + i * 8, 3, 6, 1, '#c8ba8a'); } return anchor(c, 20, 19, 36, 8); }
  function camion() {   // camión militar abandonado, toldo verde
    var w = 92, h = 48, c = mk(w, h), g = c.getContext('2d');
    O(g, 2, 6, 62, 30, '#4a5a3a'); for (var x = 6; x < 62; x += 8) R(g, x, 7, 1, 28, '#3a4a2e'); R(g, 2, 6, 62, 3, '#5a6a48');
    O(g, 64, 16, 24, 20, '#4e5e3c'); O(g, 70, 18, 14, 8, '#8aa0a8'); R(g, 86, 30, 4, 4, '#e8c22a');
    R(g, 2, 36, 88, 3, K); [[12, 40], [30, 40], [74, 40]].forEach(function (q) { circ(g, q[0], q[1], 6, K); circ(g, q[0], q[1], 4, '#2a2a30'); R(g, q[0] - 1, q[1] - 1, 2, 2, '#6a6a72'); });
    return anchor(c, w / 2, 46, w - 6, 14);
  }
  function letrero(txt, bg, fg) { var w = Math.max(40, (M.measure ? M.measure(txt) : txt.length * 4) + 12), c = mk(w, 34), g = c.getContext('2d'); R(g, w / 2 - 1, 12, 2, 21, K); O(g, 1, 1, w - 2, 11, bg); sign(g, txt, w / 2, 3, fg); var o = anchor(c, w / 2, 33, 0, 0); o.tall = true; return o; }

  /* =============================== LOTES =============================== */
  function roofTejas(g, w, top, seed) {   // techo de teja colonial
    R(g, 0, 0, w, top, '#a8583a'); for (var y = 0; y < top; y += 4) for (var x = (y / 4 % 2) * 3; x < w; x += 6) R(g, x, y, 5, 3, hs(seed + x, y) % 5 ? '#b8664a' : '#985032');
    R(g, 0, top - 2, w, 2, '#6a3020'); R(g, 0, top - 1, w, 1, K);
  }
  function balcon(g, x, y, ww) {   // balcón limeño de madera con celosía
    O(g, x, y, ww, 18, '#5a3620'); R(g, x, y, ww, 2, '#7a4a2a'); for (var bx = x + 2; bx < x + ww - 2; bx += 3) R(g, bx, y + 4, 2, 12, '#3a2414'); R(g, x - 1, y + 18, ww + 2, 2, K);
    for (var k = x + 3; k < x + ww - 3; k += 8) { R(g, k, y + 20, 1, 3, '#5a3620'); }
  }
  function lotCasona(f) {
    var w = (f.c1 - f.c0 + 1) * 16, h = (f.r1 - f.r0 + 1) * 16, c = mk(w, h), g = c.getContext('2d'), face = Math.min(f.face || 5, f.r1 - f.r0 + 1), top = h - face * 16, lights = [];
    roofTejas(g, w, top, f.seed || 3);
    var col = ['#e8d8b0', '#f0c8a8', '#c8d8d0', '#e0b890', '#d8c0d8'][(f.seed || 0) % 5];
    R(g, 0, top, w, h - top, K); R(g, 1, top + 1, w - 2, h - top - 1, col); R(g, 1, top + 1, w - 2, 4, '#f6eedc'); R(g, 1, h - 12, w - 2, 11, '#7a5a40');
    for (var x = 8; x + 20 < w; x += 34) { balcon(g, x, top + 10, 22); lights.push({ x: x + 11, y: top + 18, w: 18, h: 10, kind: 'ventana' }); }
    O(g, (w >> 1) - 8, h - 30, 16, 29, '#5a3620'); R(g, w >> 1, h - 30, 1, 29, '#3a2414');
    if (f.name) { O(g, 8, top + 2, w - 16, 7, '#2a2a30'); sign(g, f.name, w / 2, top + 2, '#f2d480'); }
    return { canvas: c, lights: lights, face: face };
  }
  function lotMuseo(f) {   // la casona del Museo Nacional en la Plaza Bolívar: un piso alto, portada de piedra, rejas, el rótulo
    var w = (f.c1 - f.c0 + 1) * 16, h = (f.r1 - f.r0 + 1) * 16, c = mk(w, h), g = c.getContext('2d'), face = Math.min(f.face || 6, f.r1 - f.r0 + 1), top = h - face * 16;
    roofTejas(g, w, top, f.seed || 7);
    R(g, 0, top, w, h - top, K); R(g, 1, top + 1, w - 2, h - top - 1, '#efe2c4'); R(g, 1, top + 1, w - 2, 5, '#ffffff'); R(g, 1, h - 10, w - 2, 9, '#8a7a62');
    for (var x = 10; x + 12 < w; x += 26) { if (Math.abs(x + 6 - w / 2) < 24) continue; O(g, x, top + 18, 12, 30, '#3a3a40'); for (var y = top + 20; y < top + 46; y += 4) R(g, x, y, 12, 1, '#1c1a22'); R(g, x + 5, top + 18, 1, 30, '#1c1a22'); }
    var cx = w >> 1; O(g, cx - 18, top + 10, 36, h - top - 12, '#c8b48a'); O(g, cx - 10, h - 40, 20, 38, '#5a3620'); g.fillStyle = '#5a3620'; g.beginPath(); g.arc(cx, h - 40, 10, Math.PI, 0); g.fill();
    O(g, 6, top + 2, w - 12, 8, '#2a2a30'); sign(g, f.name || 'MUSEO NACIONAL', w / 2, top + 3, '#f2d480');
    return { canvas: c, lights: [], face: face };
  }
  function lotCuartel(f) {   // el muro largo del Cuartel Bolívar: muro crema con franja, alambre, portón verde y garita
    var w = (f.c1 - f.c0 + 1) * 16, h = (f.r1 - f.r0 + 1) * 16, c = mk(w, h), g = c.getContext('2d'), face = Math.min(f.face || 3, f.r1 - f.r0 + 1), top = h - face * 16;
    R(g, 0, 0, w, top, '#6a7a5a'); for (var q = 0; q < w * top / 120; q++) { var hq = hs(901, q); R(g, hq % w, (hq >>> 8) % Math.max(1, top), 6, 4, q % 2 ? '#5a6a4a' : '#7a8a68'); }
    R(g, 0, top, w, h - top, K); R(g, 1, top + 1, w - 2, h - top - 1, '#e0d4a8'); R(g, 1, h - 12, w - 2, 11, '#8a6a3a'); R(g, 1, top + 8, w - 2, 3, '#c8402c');
    for (var x = 2; x < w; x += 6) { R(g, x, top - 6, 1, 7, '#5a5a62'); } R(g, 0, top - 5, w, 1, '#8a8a92'); R(g, 0, top - 2, w, 1, '#8a8a92');   // alambre
    var gx = (f.gate || 0.5) * w; O(g, gx - 30, top + 4, 60, h - top - 5, '#2f5a3a'); for (x = gx - 28; x < gx + 30; x += 5) R(g, x, top + 5, 1, h - top - 7, '#24482e'); R(g, gx, top + 4, 1, h - top - 5, K);
    O(g, gx + 40, top - 14, 22, h - top + 12, '#d8cca0'); R(g, gx + 40, top - 14, 22, 4, '#2f5a3a'); O(g, gx + 45, top - 4, 12, 8, '#3a4a52');     // garita
    var cn = f.name || 'CUARTEL BOLÍVAR', cw = (M.measure ? M.measure(cn) : cn.length * 5) + 10; O(g, gx - 36 - cw, top + 4, cw, 10, '#2a2a30'); sign(g, cn, gx - 36 - cw / 2, top + 6, '#f2d480');
    return { canvas: c, lights: [], face: face };
  }

  /* =============================== TECHOS CON FACHADA (capa alta) =============================== */
  // La iglesia: techo de dos aguas (cumbrera norte–sur) y, abajo, la fachada neocolonial blanca con su portada de arco y frontón y las
  // dos torres bajas sobre los muros laterales. Devuelve un lienzo de w × (h + 40): las torres suben 40 px por encima del techo.
  M.techoIglesia = function (w, h) {
    var X = 40, c = mk(w, h + X), g = c.getContext('2d'), F = 70, fy = h + X - F, cx = w >> 1;
    R(g, 6, X, w - 12, fy - X, K); R(g, 7, X + 1, cx - 7, fy - X - 1, '#a8583a'); R(g, cx, X + 1, w - cx - 7, fy - X - 1, '#8a4a30');
    for (var y = X + 2; y < fy; y += 4) for (var x = 8; x < w - 8; x += 6) R(g, x, y, 4, 2, x < cx ? '#b8664a' : '#984e32');
    R(g, cx - 1, X + 1, 2, fy - X, '#6a3020');
    // la fachada
    R(g, 0, fy, w, F, K); R(g, 1, fy + 1, w - 2, F - 1, '#f2ecde'); R(g, 1, fy + 1, w - 2, 3, '#ffffff'); R(g, 1, fy + F - 8, w - 2, 7, '#c8bfa8');
    // frontón de la portada
    g.fillStyle = K; g.beginPath(); g.moveTo(cx, fy - 16); g.lineTo(cx + 30, fy + 6); g.lineTo(cx - 30, fy + 6); g.fill();
    g.fillStyle = '#f2ecde'; g.beginPath(); g.moveTo(cx, fy - 13); g.lineTo(cx + 26, fy + 5); g.lineTo(cx - 26, fy + 5); g.fill();
    O(g, cx - 1, fy - 26, 2, 12, '#f3efe2'); O(g, cx - 4, fy - 22, 8, 2, '#f3efe2');                   // la cruz
    // pilastras y la portada de arco con puerta de madera (abierta: se entra)
    O(g, cx - 26, fy + 6, 4, F - 14, '#e2dac8'); O(g, cx + 22, fy + 6, 4, F - 14, '#e2dac8');
    R(g, cx - 13, fy + 24, 26, F - 25, K); g.fillStyle = K; g.beginPath(); g.arc(cx, fy + 24, 13, Math.PI, 0); g.fill();
    R(g, cx - 11, fy + 25, 22, F - 26, '#2a1e18'); g.fillStyle = '#2a1e18'; g.beginPath(); g.arc(cx, fy + 25, 11, Math.PI, 0); g.fill();
    R(g, cx - 15, fy + 22, 4, F - 23, '#6a4024'); R(g, cx + 11, fy + 22, 4, F - 23, '#6a4024');       // las hojas abiertas
    O(g, cx - 3, fy + 15, 6, 6, '#c8a040'); R(g, cx - 1, fy + 16, 2, 4, '#8a2a2a');                        // ventana del coro
    // las dos torres bajas, sobre los muros laterales
    [[18, 0], [w - 18 - 30, 1]].forEach(function (q) {
      var tx = q[0], tw = 30, tt = fy - 44;
      R(g, tx - 1, tt - 1, tw + 2, fy + F - tt, K); R(g, tx, tt, tw, fy + F - tt - 1, '#f2ecde'); R(g, tx, tt, tw, 2, '#ffffff');
      R(g, tx, tt + 26, tw, 2, '#c8bfa8');
      [[tx + 5, tt + 8], [tx + 17, tt + 8]].forEach(function (a) { R(g, a[0], a[1] + 3, 8, 13, K); g.fillStyle = K; g.beginPath(); g.arc(a[0] + 4, a[1] + 4, 4, Math.PI, 0); g.fill(); R(g, a[0] + 1, a[1] + 4, 6, 12, '#2a2a3a'); circ(g, a[0] + 4, a[1] + 12, 2.5, '#c8a040'); });   // las campanas
      g.fillStyle = K; g.beginPath(); g.ellipse(tx + tw / 2, tt, 12, 9, 0, Math.PI, 0); g.fill(); g.fillStyle = '#e8e0d0'; g.beginPath(); g.ellipse(tx + tw / 2, tt, 11, 8, 0, Math.PI, 0); g.fill();   // cupulín
      O(g, tx + tw / 2 - 1, tt - 16, 2, 8, '#f3efe2'); O(g, tx + tw / 2 - 3, tt - 13, 6, 2, '#f3efe2');
      O(g, tx + 9, tt + 38, 12, 16, '#5a7ab0'); R(g, tx + 14, tt + 38, 1, 16, K);
    });
    var name = brand('magdalena'), nw = Math.min(w - 8, (M.measure ? M.measure(name) : name.length * 5) + 10); O(g, cx - nw / 2, fy + 3, nw, 10, '#e8e0c8'); sign(g, name, cx, fy + 5, '#5a3620');
    c.facadeH = F; c.extra = X;
    return c;
  };
  // La Antigua Taberna Queirolo (según las fotos): techo de teja; la fachada de un piso, muro ocre con zócalo marrón y cornisa blanca,
  // el letrero crema por encima del techo, puerta de madera de dos hojas (abierta) y ventana enrejada con toldos negros ondulados,
  // la vitrina de botellas iluminada, la pizarra «DE SIEMPRE», el 1090, el afiche del buffet y la ventana de balaustres.
  M.techoTaberna = function (w, h, door) {
    var X = 30, c = mk(w, h + X), g = c.getContext('2d'), F = 64, fy = h + X - F;
    R(g, 0, X, w, fy - X, K); for (var y = X + 1; y < fy; y += 4) for (var x = (y % 8 ? 0 : 3); x < w; x += 6) R(g, x, y, 5, 3, hs(x, y) % 6 ? '#a8583a' : '#8a4630');
    R(g, 0, fy - 3, w, 3, '#6a3020');
    R(g, 0, fy, w, F, K); R(g, 1, fy + 1, w - 2, F - 1, '#c8844a');                 // muro ocre / terracota
    R(g, 1, fy + 1, w - 2, 5, '#f6f2ea'); R(g, 1, fy + 6, w - 2, 1, '#d8d2c4');      // cornisa blanca
    R(g, 1, fy + F - 22, w - 2, 21, '#4a2e1e'); for (var zx = 3; zx < w; zx += 9) R(g, zx, fy + F - 20, 4, 1, '#5a3a28');   // zócalo marrón
    // letrero crema sobre el techo
    var name = brand('queirolo'), tw = Math.min(w - 20, (M.measure ? M.measure(name, 'a5') : name.length * 5) + 26), sx = (w - tw) >> 1;
    O(g, sx, fy - 20, tw, 15, '#e8dcc0'); R(g, sx, fy - 20, tw, 2, '#f6eedc'); R(g, sx + 4, fy - 5, 2, 5, '#6a5a48'); R(g, sx + tw - 6, fy - 5, 2, 5, '#6a5a48');
    sign(g, name, w / 2, fy - 16, '#1c1a22');
    // la puerta (abierta, adentro la luz amarilla) con su toldo
    var dx = Math.round((door === undefined ? 0.28 : door) * w) - 16;
    R(g, dx - 1, fy + 16, 34, F - 16, K); R(g, dx, fy + 17, 32, F - 18, '#f0d890'); R(g, dx + 8, fy + 22, 16, F - 24, '#d8b870');
    R(g, dx - 8, fy + 17, 7, F - 18, '#5a3620'); R(g, dx + 33, fy + 17, 7, F - 18, '#5a3620'); for (var p = fy + 20; p < fy + F - 4; p += 9) { R(g, dx - 7, p, 5, 6, '#4a2c18'); R(g, dx + 34, p, 5, 6, '#4a2c18'); }
    function toldo(x0, ww) { R(g, x0, fy + 11, ww, 5, K); R(g, x0 + 1, fy + 11, ww - 2, 3, '#22222a'); for (var tx = x0; tx < x0 + ww; tx += 4) { R(g, tx + 1, fy + 15, 2, 2, K); R(g, tx + 1, fy + 15, 2, 1, '#d8d8d8'); } }
    toldo(dx - 10, 52);
    // la ventana enrejada con la vitrina de botellas
    var wx = dx + 64; R(g, wx - 1, fy + 20, 30, F - 42, K); R(g, wx, fy + 21, 28, F - 44, '#f0d8a0');
    for (var by = fy + 23; by < fy + F - 24; by += 6) for (var bx = wx + 2; bx < wx + 26; bx += 3) R(g, bx, by, 2, 4, ['#3e7a3a', '#8a2a2a', '#e8c22a', '#5a2a4a'][(bx + by) % 4]);
    for (var gx = wx + 2; gx < wx + 28; gx += 5) R(g, gx, fy + 21, 1, F - 44, '#1c1a22'); R(g, wx, fy + 30, 28, 1, '#1c1a22');
    toldo(wx - 4, 36);
    // la pizarra «DE SIEMPRE» y el número
    var px2 = dx + 42; O(g, px2, fy + 22, 16, 22, '#26302a'); R(g, px2 + 2, fy + 24, 12, 2, '#f3efe2'); R(g, px2 + 2, fy + 28, 10, 1, '#e8c22a'); R(g, px2 + 2, fy + 31, 9, 1, '#f3efe2'); R(g, px2 + 2, fy + 34, 11, 1, '#f3efe2'); R(g, px2 + 2, fy + 37, 8, 1, '#e8a0a0'); R(g, px2 + 2, fy + 40, 11, 1, '#f3efe2');
    O(g, px2 + 4, fy + 14, 8, 4, '#e8e0c8'); R(g, px2 + 5, fy + 15, 6, 2, '#5a5a62');
    // el afiche del buffet y la ventana de balaustres
    var ax = wx + 44; if (ax + 18 < w - 30) { O(g, ax, fy + 20, 18, 24, '#2a2a30'); R(g, ax + 2, fy + 22, 14, 3, '#f3efe2'); R(g, ax + 2, fy + 27, 14, 12, '#6a4a3a'); R(g, ax + 4, fy + 30, 4, 3, '#e8c22a'); R(g, ax + 9, fy + 31, 5, 4, '#c8402c'); }
    var vx = w - 34; if (vx > ax + 22) { O(g, vx, fy + 16, 28, F - 38, '#5a3620'); R(g, vx + 2, fy + 18, 24, F - 42, '#f0d890'); for (var b2 = vx + 3; b2 < vx + 26; b2 += 4) R(g, b2, fy + 30, 2, F - 54, '#4a2c18'); }
    c.facadeH = F; c.extra = X;
    return c;
  };
  M.parraCanvas = function () { return parra(); };

  /* =============================== REGISTRO =============================== */
  var done = false;
  function ensurePL() {
    var S = ACH.sprites = ACH.sprites || {}, TT = S.tiles = S.tiles || {}, P = S.props = S.props || {}, LA = S.lotArch = S.lotArch || {};
    if (done && TT.pl_piedra && P.pl_pileta) return;
    Object.keys(TILES).forEach(function (k) { var a = []; for (var v = 0; v < 4; v++) a.push(TILES[k](v)); TT['pl_' + k] = a; });
    P.pl_pileta = [pileta()]; P.pl_busto = [busto()]; P.pl_farol3 = [farol3()]; P.pl_pizarra = [pizarra()]; P.pl_mesa = [mesa(0), mesa(1)];
    P.pl_banco = [banco()]; P.pl_retablo = [retablo()]; P.pl_altarLat = [altarLat()]; P.pl_confesionario = [confesionario()];
    P.pl_mostrador = [mostrador()]; P.pl_estante = [estante(0), estante(1)]; P.pl_mampara = [mampara()]; P.pl_fogon = [fogon()];
    P.pl_barrica = [barrica()]; P.pl_botija = [botija()]; P.pl_alambique = [alambique()]; P.pl_caballo = [caballo()]; P.pl_sacos = [sacos()]; P.pl_camion = [camion()];
    P.pl_letrero = [letrero('JR. SAN MARTÍN', '#2a62d0', '#ffffff'), letrero('PLAZA BOLÍVAR', '#2a62d0', '#ffffff'), letrero('AV. GRAL. VIVANCO', '#2a62d0', '#ffffff'),
      letrero('CALLE LORETO', '#2a62d0', '#ffffff'), letrero('PARQUE 3 DE OCTUBRE', '#2f7a3f', '#ffe9a0'), letrero(brand('mercado'), '#3e7a5a', '#f4ecd4'), letrero('JUGOS · JUGOS · JUGOS', '#e8602a', '#ffffff')];
    LA.pl_casona = lotCasona; LA.pl_museo = lotMuseo; LA.pl_cuartel = lotCuartel;
    done = true;
  }
  function hook() {
    var A = M.art; if (!A || !A.ensure) return false;
    if (A.ensure._pl) return true;
    var orig = A.ensure;
    A.ensure = function () { var r = orig.apply(this, arguments); ensurePL(); return r; };
    A.ensure._pl = true; if (orig._ciudad) A.ensure._ciudad = true;
    return true;
  }
  if (!hook()) { var n = 0, iv = setInterval(function () { if (hook() || ++n > 50) clearInterval(iv); }, 50); }
  try { if (ACH.px && typeof ACH.px.onMarcas === 'function') ACH.px.onMarcas(function () { done = false; ensurePL(); }); } catch (e) { /* nada */ }
})();
