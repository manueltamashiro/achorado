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
  function balcon(g, x, y, ww) {   // balcón limeño de cajón: tejadillo, celosía de madera arriba, tableros tallados abajo, ménsulas
    R(g, x - 3, y - 4, ww + 6, 3, K); R(g, x - 2, y - 4, ww + 4, 1, '#8a5a34'); R(g, x - 2, y - 3, ww + 4, 1, '#6a4024');   // tejadillo
    O(g, x, y, ww, 18, '#5a3620'); R(g, x, y, ww, 1, '#8a5a34');
    for (var cy = y + 1; cy < y + 10; cy++) for (var cx = x + 1; cx < x + ww - 1; cx++) {                                 // celosía en rombos
      var d1 = (cx - x + cy - y) % 4, d2 = (cx - x - (cy - y) + 40) % 4;
      R(g, cx, cy, 1, 1, d1 === 0 || d2 === 0 ? '#3a2414' : '#7a4a2a');
    }
    for (var px = x + 4; px < x + ww - 2; px += 6) R(g, px, y + 1, 1, 16, '#2a1a10');                                    // parantes
    R(g, x, y + 10, ww, 1, '#8a5a34');
    for (var tx = x + 1; tx + 4 <= x + ww - 1; tx += 6) { R(g, tx, y + 12, 4, 5, '#6e4428'); R(g, tx + 1, y + 13, 2, 3, '#4a2c18'); }   // tableros
    R(g, x - 1, y + 18, ww + 2, 2, K);
    for (var k = x + 2; k < x + ww - 2; k += 7) { R(g, k, y + 20, 3, 1, '#5a3620'); R(g, k + 1, y + 21, 1, 2, '#5a3620'); }  // ménsulas
  }
  function banderaPeru(g, x, y, flip) {   // la bandera del Perú colgada de la fachada (asta inclinada, rojo · blanco · rojo)
    var d = flip ? -1 : 1;
    for (var i = 0; i < 8; i++) R(g, x + d * i, y - (i >> 1), 1, 1, '#3a3a40');
    var fx = flip ? x - 17 : x + 6, fy = y - 9;
    R(g, fx - 1, fy - 1, 13, 9, K); R(g, fx, fy, 4, 7, '#d8202c'); R(g, fx + 4, fy, 3, 7, '#f4efe6'); R(g, fx + 7, fy, 4, 7, '#d8202c');
  }
  function lotCasona(f) {
    var w = (f.c1 - f.c0 + 1) * 16, h = (f.r1 - f.r0 + 1) * 16, c = mk(w, h), g = c.getContext('2d'), face = Math.min(f.face || 5, f.r1 - f.r0 + 1), top = h - face * 16, lights = [];
    roofTejas(g, w, top, f.seed || 3);
    var col = ['#e8d8b0', '#f0c8a8', '#c8d8d0', '#e0b890', '#d8c0d8'][(f.seed || 0) % 5];
    R(g, 0, top, w, h - top, K); R(g, 1, top + 1, w - 2, h - top - 1, col); R(g, 1, top + 1, w - 2, 4, '#f6eedc'); R(g, 1, h - 12, w - 2, 11, '#7a5a40');
    for (var x = 8; x + 20 < w; x += 34) { balcon(g, x, top + 12, 22); lights.push({ x: x + 11, y: top + 20, w: 18, h: 10, kind: 'ventana' }); }
    if (hs(f.seed || 3, 77) % 2 === 0 && w > 60) banderaPeru(g, w - 14, top + 14, true);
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

  /* =============================== PERSONAS (sobrevivientes 16×28) =============================== */
  var NPC = {
    celestino: { skin: '#c08a68', hair: '#8a8a8a', top: '#2a2a30', bottom: '#2a2a30', robe: true, alba: true },          // sacristán: sotana negra y roquete blanco
    rosapl: { skin: '#b8805e', hair: '#d8d8d8', top: '#3e6a8a', bottom: '#3a3a48', chal: '#c8402c', bolsa: '#8a5a34' },   // vecina con chal y su bolsa de pan
    mariela: { skin: '#b07a52', hair: '#1c1a22', top: '#f3efe2', bottom: '#2a2a30', apron: '#1c1a22', bandeja: true },   // moza: blusa blanca, mandil negro
    norma: { skin: '#b8805e', hair: '#3a2a22', top: '#2a4a7a', bottom: '#2a2a40', silbato: true },                        // auxiliar del colegio
    teofilo: { skin: '#a8724e', hair: '#3a2a22', top: '#8a6a4a', bottom: '#3a3a48', cap: '#2f7a3f' },                     // cachinero
    charo: { skin: '#b07a52', hair: '#1c1a22', top: '#e0457b', bottom: '#2a2a40', apron: '#f08a1c', gorro: true }          // juguera
  };
  function figura(o, f) {
    var A = M.art, c = mk(16, 28), g = c.getContext('2d'), b = f % 2;
    if (!o.robe) { R(g, 5, 19, 2, 8, o.bottom); R(g, 9, 19, 2, 8, o.bottom); R(g, 5, 26, 2, 1, '#2a2228'); R(g, 9, 26, 2, 1, '#2a2228'); }
    if (o.robe) { R(g, 4, 11, 8, 16, o.top); R(g, 3, 22, 10, 5, o.top); } else R(g, 4, 11, 8, 9, o.top);
    if (o.alba) { R(g, 3, 11, 10, 8, '#f3efe2'); R(g, 3, 18, 10, 1, '#d8d4c8'); }
    if (o.apron) R(g, 5, 14, 6, 7, o.apron);
    if (o.chal) { R(g, 3, 11, 10, 4, o.chal); R(g, 6, 15, 4, 2, o.chal); }
    if (o.silbato) { R(g, 7, 12, 1, 4, '#e8c22a'); R(g, 7, 16, 2, 1, '#c8c8d0'); }
    R(g, 2, 12, 2, 7 - b, o.alba ? '#f3efe2' : o.top); R(g, 12, 12, 2, 7 - (1 - b), o.alba ? '#f3efe2' : o.top); R(g, 2, 19 - b, 2, 1, o.skin); R(g, 12, 18 + b, 2, 1, o.skin);
    if (o.bolsa) { R(g, 0, 17 - b, 4, 5, o.bolsa); R(g, 0, 16 - b, 4, 1, '#f3e6c0'); }
    if (o.bandeja) { R(g, 11, 15 + b, 5, 1, '#c8c8d0'); R(g, 12, 13 + b, 2, 2, '#e8c22a'); }
    R(g, 5, 3, 6, 7, o.skin); R(g, 5, 2, 6, 2, o.hair); R(g, 4, 3, 1, 4, o.hair); R(g, 11, 3, 1, 4, o.hair);
    R(g, 6, 6, 1, 1, '#1c1a22'); R(g, 9, 6, 1, 1, '#1c1a22'); R(g, 7, 8, 2, 1, b ? '#7a3a3a' : '#9a5a4a');
    if (o.cap) { R(g, 5, 1, 6, 2, o.cap); R(g, 9, 2, 4, 1, o.cap); }
    if (o.gorro) { R(g, 4, 0, 8, 3, '#f3efe2'); }
    var out = A && A.outlined ? A.outlined(c) : c; out.ax = 9; out.ay = 28; return out;
  }
  var npcCache = {};

  /* =============================== JEFES (~2× una persona) =============================== */
  // Se pintan con el kit de jefes de Jesús María (ACH.jm.kit): un pintor, 1× + HD. Poses: idle (4 cuadros), wind, sit.
  var ZSK = ['#a9c294', '#86a67a', '#64825f', '#4a6250'];
  // EL COMPADRE TINAJÓN (56×66): gigante de jarana, panza de barrica que revienta la camisa, poncho a rayas, sombrero de paja,
  // nariz colorada y bigotazo; en una mano el pañuelo de la marinera, en la otra un jarro de barro
  function tinajonP(p, pose, f) {
    var wind = pose === 'wind', sit = pose === 'sit', b = (f === 1 || f === 2) ? 1 : 0, x, y, i;
    var SKY = ZSK, PO = ['#e86450', '#c8402c', '#8e2a1e', '#5e1a14'], YE = ['#ffe070', '#e8c22a', '#a8841a'];
    var SH = ['#ffffff', '#ece6d6', '#c4bca8', '#968e7a'], ST = ['#f6e8b8', '#dcc68a', '#b49a5c'], CL = ['#d88a5a', '#b0623a', '#7a3e22'];
    if (sit) { p.g.translate(0, 9 * p.s); }
    // piernas y zapatos (sentado: estiradas hacia adelante, cortas)
    if (sit) { [[14, 1], [33, 1]].forEach(function (q) { p.r(q[0], 52, 9, 4, '#3a3a48'); p.r(q[0] - 1, 53, 4, 4, '#2e2630'); p.r(q[0], 52, 9, 1, '#5a5a6a'); }); }
    else [17, 31].forEach(function (lx) { p.r(lx, 52, 8, 11, '#3a3a48'); p.r(lx, 52, 2, 11, '#4e4e60'); p.r(lx + 6, 52, 2, 11, '#2c2c38'); p.r(lx - 1, 62, 10, 3, '#3a2a22'); p.r(lx, 62, 3, 1, '#6a4a3a'); });
    // panza: camisa blanca tirante con botones a punto de saltar
    p.e(28, 41 + b, 19.5, 13.5, SH[3]); p.e(27.2, 40.2 + b, 18.6, 12.8, SH[1]); p.e(22, 35 + b, 9, 6, SH[0]);
    if (p.hi) { p.dith(36, 32 + b, 9, 18, SH[2]); p.ln(14, 44 + b, 20, 49 + b, SH[2], 0.5); p.ln(42, 36 + b, 38, 46 + b, SH[3], 0.5); }
    p.ln(28, 29 + b, 28.5, 52 + b, SH[2], 0.5);
    for (i = 0; i < 4; i++) { y = 33 + i * 5 + b; p.e(28.3, y, 1, 1, '#c8c0a8'); if (p.hi) { p.d(28, y - 0.5, '#ffffff'); p.ln(27, y + 1.5, 26, y + 2.5, SH[3], 0.5); p.ln(29.5, y + 1.5, 30.5, y + 2.5, SH[3], 0.5); } }
    p.e(28.5, 46.5 + b, 2.2, 1.3, SKY[2]); p.e(28.5, 46.2 + b, 1, 0.6, SKY[3]);              // el ombligo asoma entre dos botones
    // correa bajo la panza
    p.trap(51 + b, 53 + b, 15, 41, 16, 40, '#5a3a22'); p.r(26, 50.5 + b, 5, 3, YE[1]); p.r(27, 51.3 + b, 3, 1.4, '#5a3a22');
    // poncho a rayas sobre los hombros (con flecos)
    p.trap(20 + b, 33 + b, 12, 44, 7, 49, PO[1]);
    for (x = 0; x < 6; x++) { var sx = 14 + x * 5.2; p.trap(20 + b, 33 + b, sx, sx + 1.6, sx + (sx - 28) * 0.28, sx + (sx - 28) * 0.28 + 2, YE[1]); }
    p.trap(20 + b, 33 + b, 38, 44, 42, 49, PO[2]); p.trap(20 + b, 33 + b, 12, 15, 7, 10, PO[0]);
    p.r(7, 32 + b, 42, 1, PO[3]);
    for (x = 7.5; x < 49; x += 2) { p.r(x, 33 + b, 1, 2 + ((x | 0) % 3 === 0 ? 1 : 0), x < 15 || x > 41 ? PO[1] : YE[2]); }
    if (p.hi) { for (x = 13; x < 44; x += 3) p.d(x + 0.5, 22 + b + (x % 2), PO[0]); p.dith(40, 22 + b, 6, 10, PO[3]); }
    // pañuelo blanco al cuello, anudado
    p.trap(19.5 + b, 23 + b, 20, 36, 23, 33, SH[1]); p.e(28, 23.5 + b, 2, 1.6, SH[0]); p.trap(24 + b, 28 + b, 27, 29.5, 26, 30.5, SH[2]);
    // brazos
    var hl, hr;
    if (wind) {
      p.ln(11, 24 + b, 5, 9, PO[1], 6); p.ln(9, 24 + b, 3, 10, PO[0], 1.5); p.r(3, 13, 6, 2, YE[1]);
      p.ln(45, 24 + b, 50, 10, PO[1], 6); p.ln(47, 24 + b, 52, 11, PO[2], 1.5); p.r(47, 14, 6, 2, YE[1]);
      hl = [5, 8]; hr = [50, 8];
    } else {
      p.r(3, 24 + b, 8, 17, PO[1]); p.r(3, 24 + b, 2, 17, PO[0]); for (y = 27 + b; y < 40 + b; y += 4) p.r(3, y, 8, 1.5, YE[1]);
      p.r(45, 24 + b, 8, 17, PO[1]); p.r(50, 24 + b, 3, 17, PO[2]); for (y = 27 + b; y < 40 + b; y += 4) p.r(45, y, 8, 1.5, YE[2]);
      hl = [7, 43 + b]; hr = [49, 42 + b];
    }
    // cabeza: grande, mofletes, nariz de borracho, bigotazo y barba de tres días
    p.e(28, 13.5, 10.2, 8.8, SKY[2]); p.e(27.4, 13, 9.8, 8.4, SKY[1]); p.e(24, 9.5, 4.5, 3, SKY[0]);
    p.e(19.5, 15.5, 1.6, 2.5, SKY[2]); p.e(36.5, 15.5, 1.6, 2.5, SKY[2]);
    p.dith(20, 15, 4, 3, '#c8807a'); p.dith(32, 15, 4, 3, '#c8807a');                       // chapas de tanto brindis
    if (sit) { p.eye(23.5, 12.5, '#c8202c', { closed: true }); p.eye(32.5, 12.5, '#c8202c', { closed: true }); }
    else { p.eye(23.5, 12.5, '#c8202c', { socket: SKY[2], look: wind ? 0 : 1, vein: true }); p.eye(32.5, 12.5, '#c8202c', { socket: SKY[2], look: wind ? 0 : 1, vein: true }); }
    p.ln(20.5, 10, 25.5, 9.5 + (wind ? 0 : 0.5), '#3a3036', 1); p.ln(30.5, 9.5 + (wind ? 0 : 0.5), 35.5, 10, '#3a3036', 1);
    p.e(28, 15.5, 2.8, 2.5, '#c86a5a'); p.e(27.4, 14.8, 1.2, 1, '#f0a090'); if (p.hi) { p.d(26.5, 16.5, '#8a3a32'); p.d(29, 16.5, '#8a3a32'); }   // nariz colorada
    p.dith(20, 18, 16, 3.5, SKY[3]);                                                         // barba de tres días
    if (wind) { p.e(28, 20.3, 4, 2.4, '#3a1a1e'); p.r(25, 18.6, 6, 1, '#efe8cc'); p.e(28, 21.5, 2.5, 0.8, '#a04050'); }
    else { p.r(24, 19.5, 8, 1.6, '#3a1a1e'); p.r(25, 19.5, 1, 1, '#efe8cc'); p.r(29, 19.5, 1, 1, YE[1]); }
    p.trap(17.2, 19, 22, 34, 20.5, 35.5, '#2e2a30'); p.r(23, 17.2, 10, 0.6, '#4a4450');   // bigotazo
    if (p.hi) for (x = 21; x < 35; x += 1.5) p.d(x, 18.5, '#4a4450');
    // sombrero de paja de ala ancha con cinta negra (ladeado si duerme)
    var ht = sit ? 1 : 0;
    p.e(28 + ht, 7 + ht, 21, 3.6, ST[2]); p.e(28 + ht, 6.2 + ht, 20.6, 3.2, ST[1]); p.r(10 + ht, 4.6 + ht, 10, 1, ST[0]);
    p.r(19 + ht, 0 + ht, 18, 6, ST[1]); p.e(28 + ht, 1 + ht, 9, 1.4, ST[1]); p.r(32 + ht, 0.5 + ht, 5, 5.5, ST[2]); p.r(19 + ht, 0.5 + ht, 2, 5, ST[0]);
    p.e(28 + ht, 1.2 + ht, 4, 0.7, ST[2]);
    p.r(19 + ht, 3.5 + ht, 18, 2, '#2e2630');
    if (p.hi) { for (y = 1; y < 4; y += 1) for (x = 20; x < 35; x += 2) p.d(x + (y & 1) + ht, y + ht, ST[2]); for (x = 9; x < 48; x += 2) p.d(x + ht, 7.8 + ht, ST[2]); }
    // manos: pañuelo (izquierda) y jarro de barro con espuma (derecha)
    var px0 = hl[0], py0 = hl[1];
    if (wind) { p.trap(py0 - 7, py0 - 1, px0 - 3, px0 + 4, px0 - 2, px0 + 2, SH[0]); p.ln(px0 - 3, py0 - 7, px0 - 6, py0 - 4, SH[1], 2); p.ln(px0 + 4, py0 - 7, px0 + 6, py0 - 3, SH[2], 1.5); }
    else { p.trap(py0, py0 + 8, px0 - 1, px0 + 2, px0 - 4, px0 + 3, SH[0]); p.r(px0 - 4, py0 + 7, 7, 1, SH[2]); if (p.hi) p.ln(px0 - 1, py0 + 2, px0 - 3, py0 + 7, SH[2], 0.5); }
    p.e(px0, py0, 3, 2.7, SKY[1]); p.r(px0 - 2, py0 - 1, 2, 1, SKY[0]);
    var jx = hr[0] + (wind ? -1 : 0), jy = hr[1] + (wind ? -8 : -5);
    p.r(jx - 3, jy, 7, 9, CL[1]); p.r(jx - 3, jy, 2, 9, CL[0]); p.r(jx + 2, jy, 2, 9, CL[2]); p.e(jx + 0.5, jy, 3.6, 1.2, CL[2]);
    p.e(jx + 0.5, jy - 0.6, 3.4, 1.4, '#f6f0dc'); p.e(jx - 0.6, jy - 1.4, 1.4, 1, '#ffffff');   // espuma
    p.r(jx - 3, jy + 6, 7, 1, '#e8c22a');
    p.r(jx + 4, jy + 2, 2, 1, CL[2]); p.r(jx + 5, jy + 2, 1, 4, CL[2]); p.r(jx + 4, jy + 5, 2, 1, CL[2]);
    p.e(hr[0], hr[1] + (wind ? 2 : 0), 3, 2.7, SKY[1]); p.r(hr[0] - 2, hr[1] - 1 + (wind ? 2 : 0), 2, 1, SKY[0]);
    if (sit) { p.r(41, 1, 3, 1, '#f3efe2'); p.r(43, 0, 1, 1, '#f3efe2'); p.r(41, 2, 3, 1, '#f3efe2'); }   // zzz
  }
  // EL GENERAL REDUCTO (54×66): enorme, gorra de plato con escudo, parche en un ojo, bigote canoso, guerrera verde olivo con dos filas
  // de botones, charreteras con flecos, medallas, cinturón de hebilla, pantalón con franja y botas lustradas; megáfono y bastón de mando
  function generalP(p, pose, f) {
    var wind = pose === 'wind', sit = pose === 'sit', b = (f === 1 || f === 2) ? 1 : 0, x, y, i;
    var SKY = ZSK, OL = ['#7a8c5c', '#566842', '#3e4c30', '#2e3824'], GD = ['#fff0a0', '#e8c22a', '#a8841a'], BOOT = ['#5a5a66', '#2e2c36'];
    if (sit) { p.g.translate(0, 9 * p.s); }
    // pantalón con franja roja y botas
    if (sit) { [12, 30].forEach(function (lx) { p.r(lx, 50, 12, 5, OL[2]); p.r(lx, 52, 12, 1, '#c8402c'); p.r(lx - 1, 50, 4, 7, BOOT[1]); p.d(lx, 51, BOOT[0]); }); }
    else [16, 29].forEach(function (lx) {
      p.r(lx, 46, 9, 12, OL[2]); p.r(lx, 46, 2, 12, OL[1]); p.r(lx + 1.5, 46, 1.5, 12, '#c8402c');
      p.r(lx - 1, 56, 11, 8, BOOT[1]); p.r(lx - 1, 56, 11, 1, BOOT[0]); p.r(lx, 57, 2, 5, BOOT[0]); p.r(lx - 2, 63, 13, 2, '#1e1c26');
      if (p.hi) { p.d(lx + 0.5, 57.5, '#c8c8d8'); p.d(lx + 1, 58, '#9a9aaa'); }
    });
    // guerrera: torso ancho
    p.r(10, 20 + b, 34, 28 - b, OL[1]); p.e(12, 23 + b, 3.5, 3.5, OL[1]); p.e(42, 23 + b, 3.5, 3.5, OL[1]);
    p.r(10, 20 + b, 3, 27, OL[0]); p.r(38, 21 + b, 6, 27, OL[2]); p.r(10, 46, 34, 2, OL[2]);
    if (p.hi) p.dith(34, 22 + b, 4, 24, OL[2]);
    p.ln(27, 22 + b, 27, 47, OL[3], 0.5);
    // cuello alto con galón
    p.r(20, 19 + b, 14, 3, OL[2]); p.r(20, 21 + b, 14, 0.6, GD[1]);
    // dos filas de botones dorados
    for (y = 24; y < 45; y += 4.5) [23.5, 30.5].forEach(function (bx) { p.r(bx - 0.5, y + b, 2, 2, GD[1]); if (p.hi) { p.d(bx - 0.5, y + b, GD[0]); p.d(bx + 1, y + 1.5 + b, GD[2]); } });
    // medallas con cintas
    var MC = ['#c8402c', '#2a62d0', '#f3efe2', '#1fa05a', '#e8c22a'];
    for (i = 0; i < 4; i++) { x = 12.5 + i * 2.5; p.r(x, 25 + b, 2, 3, MC[i]); p.r(x + 0.5, 28 + b, 1, 0.6, MC[(i + 2) % 5]); p.e(x + 1, 30 + b, 1, 1, i % 2 ? '#c8c8d0' : GD[1]); if (p.hi) p.d(x + 0.5, 29.5 + b, '#ffffff'); }
    p.r(12, 31.5 + b, 10, 2, '#c8402c'); for (x = 12; x < 22; x += 2) p.r(x, 31.5 + b, 1, 2, '#f3efe2');
    // banda cruzada y cinturón con hebilla
    p.ln(12, 21 + b, 41, 44, '#a8302a', 2); if (p.hi) p.ln(12.5, 20.5 + b, 41.5, 43.5, '#d0503a', 0.5);
    p.r(10, 42, 34, 3, '#2e2a22'); p.r(24, 41.5, 6, 4, GD[1]); p.r(25.5, 42.5, 3, 2, '#2e2a22'); if (p.hi) p.d(24.5, 42, GD[0]);
    // charreteras con flecos
    [[6, 0], [38, 1]].forEach(function (q) { var ex = q[0]; p.e(ex + 5, 20 + b, 6, 2.5, GD[1]); p.e(ex + 4.5, 19.5 + b, 4.5, 1.4, GD[0]); for (x = ex; x < ex + 11; x += 1.5) p.r(x, 21 + b, 1, 4 + ((x | 0) % 2), q[1] ? GD[2] : GD[1]); });
    // brazos
    var hl, hr;
    if (wind) {
      p.ln(9, 24 + b, 4, 8, OL[1], 6); p.ln(7, 24 + b, 2, 9, OL[0], 1.5); p.r(2, 12, 6, 1.5, GD[1]);
      p.ln(45, 25 + b, 44, 16, OL[1], 6); p.ln(47, 25 + b, 46.5, 17, OL[2], 1.5); p.r(41, 17, 6, 1.5, GD[1]);
      hl = [4, 8]; hr = [42, 14];
    } else {
      p.r(3, 24 + b, 8, 19, OL[1]); p.r(3, 24 + b, 2, 19, OL[0]); p.r(3, 40 + b, 8, 1.5, GD[1]);
      p.r(43, 24 + b, 8, 19, OL[1]); p.r(48, 24 + b, 3, 19, OL[2]); p.r(43, 40 + b, 8, 1.5, GD[2]);
      hl = [6, 44 + b]; hr = [47, 44 + b];
    }
    // cabeza: mandíbula cuadrada, parche en el ojo izquierdo, bigote canoso de manubrio
    p.e(27, 13.5, 9.4, 8.4, SKY[2]); p.r(18.5, 13, 17, 8, SKY[2]); p.e(26.4, 13, 9, 8, SKY[1]); p.r(19, 12.5, 15.8, 8, SKY[1]); p.e(23, 9.5, 4, 2.5, SKY[0]);
    p.r(19, 20.5, 16, 1, SKY[3]);
    p.e(17.8, 13.5, 1.5, 2.4, SKY[2]); p.e(36.2, 13.5, 1.5, 2.4, SKY[2]);
    p.e(22.5, 12.5, 3, 2.3, '#2e2a30'); p.ln(18, 10.5, 36, 8.5, '#2e2a30', 0.5);            // parche
    if (p.hi) p.d(21.5, 11.5, '#5a5660');
    if (sit) p.eye(31.5, 12.5, '#c8202c', { closed: true }); else p.eye(31.5, 12.5, '#c8202c', { socket: SKY[2], vein: true });
    p.ln(28.5, 10 - (wind ? 0.5 : 0), 34.5, 9, '#d8d8de', 1);                              // ceja canosa
    p.r(26, 14, 2, 3.5, SKY[2]); p.r(26, 14, 1, 2.5, SKY[0]);
    if (wind) { p.e(27, 19.5, 3.6, 2.2, '#3a1a1e'); p.r(24.5, 18, 5, 1, '#efe8cc'); }
    else { p.r(24, 19, 6, 1, '#3a1a1e'); }
    p.trap(16.8, 18.5, 21, 33, 20, 34, '#d8d8de'); p.r(19, 17.5, 3, 1.5, '#d8d8de'); p.r(32, 17.5, 3, 1.5, '#d8d8de'); p.r(18.5, 16.5, 1.5, 1.5, '#b8b8c0'); p.r(34, 16.5, 1.5, 1.5, '#b8b8c0');
    if (p.hi) for (x = 21.5; x < 33; x += 1.5) p.d(x, 18, '#a8a8b4');
    p.e(31, 22, 1.2, 0.8, SKY[3]);                                                          // cicatriz en el mentón
    // gorra de plato: copa, cinta con galón, visera brillante y escudo dorado
    p.e(27, 4.2, 12.5, 4, OL[1]); p.e(26.4, 3.6, 11.5, 3.2, OL[0]); p.r(16, 4, 22, 3, OL[1]);
    p.r(16, 5.5, 22, 2.5, OL[3]); p.r(16, 6, 22, 0.6, GD[1]);
    p.trap(8, 10, 16, 38, 17.5, 36.5, '#1e1c26'); p.r(18, 8.2, 8, 0.6, '#5a5a6a');
    p.e(27, 3.6, 2.4, 2.2, GD[1]); p.e(26.6, 3.2, 1.2, 1.1, GD[0]); if (p.hi) { p.d(27, 3.5, '#c8402c'); p.ln(23, 4, 25, 4.5, GD[2], 0.5); p.ln(29, 4.5, 31, 4, GD[2], 0.5); }
    // bastón de mando (izquierda) y megáfono (derecha)
    var bx0 = hl[0], by0 = hl[1];
    if (wind) { p.ln(bx0, by0 + 3, bx0 + 3, by0 - 8, '#5a3620', 1.5); p.e(bx0 + 3, by0 - 8, 1.6, 1.6, GD[1]); p.e(bx0 + 2.6, by0 - 8.4, 0.7, 0.7, GD[0]); }
    else { p.r(bx0 - 4.5, by0 - 3, 1.5, 17, '#5a3620'); p.r(bx0 - 5, by0 - 4, 2.5, 2, GD[1]); p.r(bx0 - 5, by0 + 13, 2.5, 1.5, GD[1]); }
    p.e(bx0, by0, 3, 2.7, SKY[1]); p.r(bx0 - 2, by0 - 1, 2, 1, SKY[0]);
    var mx = hr[0], my = hr[1];
    if (wind) { p.trap(my - 6, my + 5, mx - 2, mx + 1, mx - 6, mx + 1, '#e8e0c8'); p.trap(my - 6, my + 5, mx - 0, mx + 1, mx - 1, mx + 1, '#c8c0a8'); p.r(mx - 7, my - 7, 2, 13, '#c8c8d0'); p.r(mx, my - 2, 4, 3, '#2e2a30'); }
    else { p.trap(my - 3, my + 10, mx - 1, mx + 2, mx - 3, mx + 5, '#e8e0c8'); p.trap(my - 3, my + 10, mx + 1, mx + 2, mx + 2, mx + 5, '#c8c0a8'); p.r(mx - 3.5, my + 9.5, 9, 2, '#c8c8d0'); p.r(mx - 3, my + 9, 8, 0.6, '#ffffff'); p.r(mx - 1, my - 4, 3, 2, '#2e2a30'); }
    if (p.hi) p.d(mx - 1, my, '#c8402c');
    p.e(hr[0], hr[1], 3, 2.7, SKY[1]); p.r(hr[0] - 2, hr[1] - 1, 2, 1, SKY[0]);
  }
  function kitPL() { return M.kit; }
  function tinajon(pose, f) { var Kt = kitPL(); return Kt.bake('tinajon.' + pose + '.' + (f | 0), 56, 66, 29, 66, function (p) { tinajonP(p, pose, f | 0); }); }
  function general(pose, f) { var Kt = kitPL(); return Kt.bake('general.' + pose + '.' + (f | 0), 54, 66, 27, 66, function (p) { generalP(p, pose, f | 0); }); }
  var jefeCache = {};
  function jefePL(id) {
    if (jefeCache[id]) return jefeCache[id];
    var fn = id === 'general' ? general : tinajon, A = M.art, idle = [0, 1, 2, 3].map(function (f) { return fn('idle', f); });
    // sentado: el Tinajón se queda dormido al final; el General, sentado
    return (jefeCache[id] = { idle: idle, wind: fn('wind', 0), hurt: A && A.whiteOf ? A.whiteOf(idle[0]) : idle[0], sentado: [fn('sit', 0)] });
  }

  /* =============================== ÍCONOS (12×12, .big 24×24) =============================== */
  function icon(draw) { var c = mk(12, 12), g = c.getContext('2d'); draw(g); var big = mk(24, 24), bg = big.getContext('2d'); bg.imageSmoothingEnabled = false; bg.drawImage(c, 0, 0, 24, 24); c.big = big; c._jm = true; c._pl = true; return c; }
  function plato(g, col) { g.fillStyle = K; g.beginPath(); g.ellipse(6, 8, 6, 3.5, 0, 0, 6.283); g.fill(); g.fillStyle = '#f3efe2'; g.beginPath(); g.ellipse(6, 7.6, 5, 2.6, 0, 0, 6.283); g.fill(); }
  var ICONS = {
    lomoSaltado: function (g) { plato(g); R(g, 3, 6, 2, 2, '#8a3a22'); R(g, 6, 5, 2, 2, '#6a2a1a'); R(g, 5, 7, 2, 1, '#c8402c'); R(g, 8, 7, 2, 1, '#e8c22a'); R(g, 4, 8, 1, 1, '#e8c22a'); R(g, 7, 4, 1, 3, '#3e8a3a'); },
    ajiGallina: function (g) { plato(g); R(g, 3, 6, 6, 3, '#e8b81c'); R(g, 8, 5, 2, 2, '#f3efe2'); R(g, 5, 5, 2, 1, '#3a2a40'); R(g, 4, 7, 1, 1, '#f8e8a0'); },
    caucau: function (g) { plato(g); R(g, 3, 6, 5, 3, '#d8b040'); R(g, 4, 7, 1, 1, '#f3e0a0'); R(g, 8, 5, 2, 3, '#f3efe2'); R(g, 3, 5, 1, 1, '#3e8a3a'); },
    tacuTacu: function (g) { plato(g); R(g, 2, 6, 7, 3, '#8a5a34'); R(g, 2, 6, 7, 1, '#a87a4a'); R(g, 8, 4, 3, 3, '#f3efe2'); R(g, 9, 5, 1, 1, '#e8c22a'); },
    ceviche: function (g) { plato(g); R(g, 3, 6, 5, 2, '#f3f3ea'); R(g, 4, 5, 2, 1, '#c84a8a'); R(g, 8, 6, 2, 2, '#e8b060'); R(g, 3, 8, 2, 1, '#3e8a3a'); R(g, 6, 8, 2, 1, '#f2d480'); },
    chichaMorada: function (g) { O(g, 3, 2, 6, 9, '#e8f0f2'); R(g, 3, 4, 6, 7, '#5a1a4a'); R(g, 3, 4, 6, 1, '#8a3a6a'); R(g, 4, 5, 1, 3, '#a85a8a'); },
    sangucheChicharron: function (g) { O(g, 1, 4, 10, 6, '#d8a050'); R(g, 1, 6, 10, 2, '#8a3a22'); R(g, 2, 6, 3, 1, '#c8402c'); R(g, 7, 7, 3, 1, '#f3efe2'); R(g, 2, 4, 8, 1, '#e8c070'); },
    jugoPapaya: function (g) { O(g, 3, 2, 6, 9, '#e8f0f2'); R(g, 3, 4, 6, 7, '#f0882a'); R(g, 3, 4, 6, 2, '#f8b060'); R(g, 7, 0, 1, 4, '#3ad6ff'); },
    picaronesPL: function (g) { plato(g); for (var i = 0; i < 3; i++) { g.fillStyle = K; g.beginPath(); g.arc(3 + i * 3, 6.5, 2.2, 0, 6.283); g.fill(); g.fillStyle = '#c87a3a'; g.beginPath(); g.arc(3 + i * 3, 6.5, 1.5, 0, 6.283); g.fill(); } R(g, 2, 8, 8, 1, '#5a2a1a'); },
    chocoteja: function (g) { O(g, 3, 3, 6, 6, '#5a3020'); R(g, 4, 4, 4, 1, '#8a5030'); R(g, 3, 9, 6, 1, '#e8c22a'); },
    huesito: function (g) { R(g, 2, 5, 8, 2, K); R(g, 3, 5, 6, 1, '#f3efe2'); [[1, 3], [1, 7], [9, 3], [9, 7]].forEach(function (q) { O(g, q[0], q[1], 2, 2, '#f3efe2'); }); },
    botellaPisco: function (g) { O(g, 4, 4, 4, 7, '#c8e0d0'); R(g, 4, 6, 4, 3, '#f2d480'); O(g, 5, 1, 2, 3, '#c8e0d0'); R(g, 5, 0, 2, 1, '#8a5a34'); },
    botellaHumo: function (g) { O(g, 4, 5, 4, 6, '#8a8a92'); O(g, 5, 2, 2, 3, '#8a8a92'); R(g, 4, 0, 4, 3, '#e8e0c8'); R(g, 8, 1, 3, 2, '#c8c8d0'); },
    alcoholCurar: function (g) { O(g, 3, 3, 6, 8, '#f3efe2'); R(g, 5, 5, 2, 4, '#c8202c'); R(g, 4, 6, 4, 2, '#c8202c'); O(g, 5, 1, 2, 2, '#8a8a92'); },
    collarPerro: function (g) { g.strokeStyle = K; g.lineWidth = 3; g.beginPath(); g.arc(6, 5, 4, 0.2, 2.9); g.stroke(); g.strokeStyle = '#c8402c'; g.lineWidth = 1; g.beginPath(); g.arc(6, 5, 4, 0.2, 2.9); g.stroke(); O(g, 5, 8, 3, 3, '#e8c22a'); },
    vela: function (g) { O(g, 5, 4, 2, 7, '#f3efe2'); R(g, 5, 2, 2, 2, '#ffd070'); R(g, 6, 1, 1, 1, '#ff8a3a'); }
  };
  M.plIcons = ICONS;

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
    var IT = S.items = S.items || {};
    Object.keys(ICONS).forEach(function (id) { if (!IT[id] || IT[id]._pl) IT[id] = icon(ICONS[id]); });
    if (!IT.picarones) IT.picarones = IT.picaronesPL;
    done = true;
  }
  function hook() {
    var A = M.art; if (!A || !A.ensure) return false;
    if (A.ensure._pl) return true;
    var orig = A.ensure;
    A.ensure = function () { var r = orig.apply(this, arguments); ensurePL(); return r; };
    A.ensure._pl = true; if (orig._ciudad) A.ensure._ciudad = true;
    // los sobrevivientes y los jefes de Pueblo Libre (despedida.js y vecinos/jefe leen ACH.jm.art.npc / .jefe)
    var oNpc = A.npc, oJefe = A.jefe;
    A.npc = function (id, f) { if (NPC[id]) { var k = id + '|' + (f | 0); return npcCache[k] || (npcCache[k] = figura(NPC[id], f | 0)); } return oNpc ? oNpc.apply(this, arguments) : null; };
    A.jefe = function (id) { if (id === 'tinajon' || id === 'general') return jefePL(id); return oJefe ? oJefe.apply(this, arguments) : null; };
    return true;
  }
  if (!hook()) { var n = 0, iv = setInterval(function () { if (hook() || ++n > 50) clearInterval(iv); }, 50); }
  try { if (ACH.px && typeof ACH.px.onMarcas === 'function') ACH.px.onMarcas(function () { done = false; ensurePL(); }); } catch (e) { /* nada */ }
})();
