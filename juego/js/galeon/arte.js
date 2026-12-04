/* ACHORADO — js/galeon/arte.js: el arte de tierra de «El galeón» (CHORRILLOS.md §3.1). Pixel art con contorno, horneado UNA vez.
   Se carga DESPUÉS de js/jesusmaria/arte*.js y js/pueblolibre/arte.js (reusa veredas, pistas, plaza, pasto, bancas, faroles, palmeras) y
   envuelve ACH.jm.art.ensure para registrar lo suyo:
     tiles  gn_<k>: malecon · baranda · acantiladoTop/acantilado/acantiladoPie · rampa · arena · orilla · mar · marOrilla · marEspuma · muelle ·
            regatas · morro · morroBorde · vacio
     props  gn_pileta (la pileta restaurada de la Plaza Matriz) · gn_farol · gn_banca[2] · gn_combi (la de Don Lucho) · gn_letrero[n] ·
            gn_mirador (catalejo de monedas) · gn_bote[5] (botes de madera de colores) · gn_red · gn_cajas[2] · gn_puesto[3] · gn_bolardo ·
            gn_boteOlaya · gn_cruz (la cruz de pilones del Morro) · gn_cristo (Cristo blanco en el cerro) · gn_antena
     lotes  gn_iglesia (iglesia blanca de torre, genérica: la forma real no está descrita) · gn_regatas (local celeste, blanco y negro)
     gente  fortunata · olaya · cocinerogn (16×28, ACH.jm.art.npc)
   Lo del barco (cubiertas, mástiles, cañones, jaulas) y los jefes están en js/galeon/arte-barco.js. */
(function () {
  'use strict';
  var ACH = window.ACH = window.ACH || {};
  var M = ACH.gn = ACH.pl = ACH.jm = ACH.gn || ACH.jm || {};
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
  function ell(g, x, y, rx, ry, c) { g.fillStyle = c; g.beginPath(); g.ellipse(x, y, rx, ry, 0, 0, 6.283); g.fill(); }
  function brand(id) { return M.brandName ? M.brandName(id) : id; }
  M.gnArt = { mk: mk, R: R, O: O, hs: hs, dots: dots, tile: tile, anchor: anchor, sign: sign, circ: circ, ell: ell, K: K };

  /* =============================== SUELO =============================== */
  var SEA = ['#3f6e78', '#43737c', '#3b6973', '#416f79'];   // mar gris verdoso, frío (Humboldt)
  function seaBase(g, v) { R(g, 0, 0, 16, 16, SEA[v & 3]); R(g, (v * 5) % 12, 3 + (v & 1) * 6, 4, 1, '#5d8e94'); R(g, (v * 9 + 6) % 12, 11 - (v & 1) * 4, 3, 1, '#355f69'); if (v === 2) R(g, 9, 7, 2, 1, '#8ab4b4'); }
  var TILES = {
    malecon: function (v) { return tile(function (g) { R(g, 0, 0, 16, 16, ['#c9b49a', '#c4af95', '#cdb89e', '#c6b197'][v]); R(g, 0, 15, 16, 1, '#a8937c'); R(g, 15, 0, 1, 16, '#a8937c'); R(g, 7, 0, 1, 15, v % 2 ? '#b8a38a' : '#bfaa90'); dots(g, 11 + v, '#b39e86', 4); }); },
    baranda: function (v) { return tile(function (g) {   // baranda blanca de balaustres sobre el borde del acantilado (vista de 3/4)
      R(g, 0, 0, 16, 8, '#c6b197'); R(g, 0, 8, 16, 8, '#8a7a66'); R(g, 0, 12, 16, 4, '#6e6052');
      R(g, 0, 1, 16, 3, K); R(g, 0, 1, 16, 2, '#f4f0e6'); R(g, 0, 3, 16, 1, '#c8c2b4');
      for (var x = 1 + (v & 1) * 2; x < 16; x += 4) { R(g, x - 1, 4, 3, 7, K); R(g, x, 4, 1, 6, '#ece6d8'); }
      R(g, 0, 10, 16, 2, K); R(g, 0, 10, 16, 1, '#dcd6c6');
    }); },
    acantiladoTop: function (v) { return tile(function (g) { R(g, 0, 0, 16, 16, '#8a7a66'); R(g, 0, 0, 16, 3, '#6e6052'); for (var x = 0; x < 16; x += 3) R(g, x, 3 + hs(v, x) % 3, 2, 2, '#9a8a74'); dots(g, 31 + v, '#5a7a4a', 5, 2); dots(g, 35 + v, '#a89882', 6); }); },
    acantilado: function (v) { return tile(function (g) {   // conglomerado de canto rodado con matas verdes
      R(g, 0, 0, 16, 16, ['#8e7e6a', '#887862', '#93836e', '#8a7a64'][v]);
      for (var q = 0; q < 9; q++) { var h = hs(41 + v, q); ell(g, h % 16, (h >>> 8) % 16, 1.5 + (h % 3) * 0.5, 1.2, ['#a39380', '#7a6a58', '#b0a08c'][q % 3]); }
      if (v === 1 || v === 3) { R(g, 3 + v, 6, 4, 3, '#5e7e4a'); R(g, 4 + v, 5, 2, 1, '#7a9a5a'); }
      R(g, 0, (v * 4) % 16, 16, 1, 'rgba(60,50,40,.35)');
    }); },
    acantiladoPie: function (v) { return tile(function (g) { R(g, 0, 0, 16, 16, '#7a6a58'); for (var q = 0; q < 6; q++) { var h = hs(51 + v, q); ell(g, h % 16, 4 + (h >>> 8) % 10, 2.5, 1.8, q % 2 ? '#8e7e6a' : '#6a5c4c'); } R(g, 0, 14, 16, 2, '#c8b48c'); }); },
    rampa: function (v) { return tile(function (g) {   // la bajada: escalones de concreto con pasamanos a los lados
      R(g, 0, 0, 16, 16, '#b8ad9c'); for (var y = 1; y < 16; y += 4) { R(g, 0, y, 16, 1, '#8e8476'); R(g, 0, y + 1, 16, 1, '#d2c8b8'); }
      if (v === 0) { R(g, 0, 0, 3, 16, '#6e6052'); R(g, 1, 0, 1, 16, '#f4f0e6'); }
      if (v === 2) { R(g, 13, 0, 3, 16, '#6e6052'); R(g, 14, 0, 1, 16, '#f4f0e6'); }
    }); },
    arena: function (v) { return tile(function (g) { R(g, 0, 0, 16, 16, ['#d8c29a', '#d4be96', '#dcc69e', '#d6c098'][v]); dots(g, 61 + v, '#c4ae86', 7); dots(g, 65 + v, '#e8d6b0', 5); if (v === 3) { R(g, 4, 9, 2, 1, '#f3efe2'); R(g, 5, 8, 1, 1, '#e8a0a0'); } }); },   // con alguna conchita
    orilla: function (v) { return tile(function (g) { R(g, 0, 0, 16, 16, '#a8986e'); R(g, 0, 0, 16, 6, '#c4ae86'); R(g, 0, 6, 16, 1, '#8a7c58'); dots(g, 71 + v, '#968860', 6); R(g, (v * 4) % 12, 12, 5, 1, '#e8eee6'); R(g, (v * 4 + 7) % 12, 14, 4, 1, '#d4e0dc'); }); },
    mar: function (v) { return tile(function (g) { seaBase(g, v); }); },
    marOrilla: function (v) { return tile(function (g) { seaBase(g, v); R(g, 0, 0, 16, 3, '#e8eee6'); for (var x = 0; x < 16; x += 4) R(g, x + (v & 1) * 2, 3, 2, 1, '#c4d8d6'); R(g, 0, 4, 16, 1, '#5d8e94'); }); },
    marEspuma: function (v) { return tile(function (g) { seaBase(g, v); dots(g, 81 + v, '#c4d8d6', 8); dots(g, 85 + v, '#f3f6f2', 4); }); },
    muelle: function (v) { return tile(function (g) {   // tablones del muelle de pescadores (N–S) sobre pilotes
      R(g, 0, 0, 16, 16, '#7a6450'); for (var x = 0; x < 16; x += 4) { R(g, x, 0, 3, 16, ['#9a8064', '#8e765c', '#a48a6c', '#94795e'][(x / 4 + v) & 3]); R(g, x + 3, 0, 1, 16, '#5a4636'); }
      R(g, 1 + (v & 1) * 8, (v * 5) % 14, 1, 1, '#3a2e24'); R(g, 0, 15, 16, 1, 'rgba(40,30,24,.4)');
    }); },
    regatas: function (v) { return tile(function (g) {   // el muelle del Regatas: celeste con bordes blancos y franja negra
      R(g, 0, 0, 16, 16, '#7ac8e8'); for (var y = 0; y < 16; y += 4) R(g, 0, y + 3, 16, 1, '#5aa8c8');
      if (v === 0) { R(g, 0, 0, 3, 16, '#f4f6f6'); R(g, 0, 0, 1, 16, K); }
      if (v === 2) { R(g, 13, 0, 3, 16, '#f4f6f6'); R(g, 15, 0, 1, 16, K); }
      if (v === 1) { R(g, 7, 0, 2, 16, '#1c1a22'); }
    }); },
    morro: function (v) { return tile(function (g) {   // el Morro Solar: ladera parda-verdosa, seca, con piedras
      R(g, 0, 0, 16, 16, ['#8a7a5a', '#86765a', '#8e7e5e', '#847458'][v]); dots(g, 91 + v, '#9a8a68', 7); dots(g, 95 + v, '#6e6248', 5); if (v === 2) { R(g, 3, 5, 4, 2, '#7a8a5a'); }
      if (v === 0) { R(g, 0, 10, 16, 1, '#a89a78'); R(g, 0, 11, 16, 1, '#6e6248'); }   // el camino serpenteante
    }); },
    morroBorde: function (v) { return tile(function (g) { R(g, 0, 0, 16, 16, '#7a6a50'); R(g, 10, 0, 6, 16, '#5a4e3c'); R(g, 13, 0, 3, 16, SEA[v]); R(g, 12, (v * 4) % 14, 2, 2, '#e8eee6'); dots(g, 101 + v, '#8e7e60', 5); }); },
    vacio: function () { return tile(function (g) { R(g, 0, 0, 16, 16, '#0b0a0d'); }); }
  };

  /* =============================== PROPS DE TIERRA =============================== */
  function pileta() {   // la pileta original restaurada de la Plaza Matriz: taza octogonal de piedra, dos tazas y el surtidor
    var w = 60, h = 48, c = mk(w, h), g = c.getContext('2d');
    ell(g, 30, 38, 29, 9, K); ell(g, 30, 37, 28, 8, '#d8d0c0'); ell(g, 30, 36, 24, 6, '#4a8aa8'); R(g, 14, 35, 9, 1, '#a8d8ec'); R(g, 36, 37, 7, 1, '#a8d8ec');
    R(g, 3, 37, 54, 4, '#c8c0b0'); R(g, 3, 41, 54, 1, '#9a9282');
    O(g, 27, 16, 6, 19, '#e0d8c8'); R(g, 27, 16, 2, 19, '#f4efe4');
    ell(g, 30, 21, 12, 4, K); ell(g, 30, 20.5, 11, 3, '#e0d8c8'); ell(g, 30, 20, 9, 2, '#6aaac8');
    ell(g, 30, 10, 7, 3, K); ell(g, 30, 9.5, 6, 2.2, '#e8e0d0'); ell(g, 30, 9.2, 4.5, 1.4, '#6aaac8');
    O(g, 29, 2, 2, 6, '#e8e0d0');
    R(g, 19, 22, 1, 13, '#bce4f4'); R(g, 41, 22, 1, 13, '#bce4f4'); R(g, 24, 11, 1, 9, '#bce4f4'); R(g, 36, 11, 1, 9, '#bce4f4'); R(g, 30, 0, 1, 3, '#dff4fc');
    return anchor(c, 30, 46, 52, 12);
  }
  function farol() {   // farol de fierro del malecón: poste negro, brazo y linterna
    var c = mk(18, 56), g = c.getContext('2d');
    R(g, 5, 50, 8, 5, K); R(g, 6, 50, 6, 4, '#2a2a30');
    R(g, 7, 10, 4, 41, K); R(g, 8, 10, 2, 40, '#3a3a44'); R(g, 6, 30, 6, 2, '#2a2a30');
    O(g, 4, 4, 10, 8, '#2a2a30'); R(g, 5, 5, 8, 6, '#fff2c0'); R(g, 6, 6, 2, 3, '#ffffff'); R(g, 3, 2, 12, 2, K); R(g, 8, 0, 2, 2, K);
    var o = anchor(c, 9, 54, 4, 3); o.tall = true; o.lamp = { x: 0, y: -46 }; o.lamps = [{ x: 0, y: -46 }]; return o;
  }
  function banca(v) {   // banca del malecón (de espaldas o de frente al mar)
    var c = mk(34, 18), g = c.getContext('2d');
    if (v === 0) { O(g, 1, 2, 32, 4, '#5a7a8a'); R(g, 1, 2, 32, 1, '#7a9aaa'); }
    O(g, 1, 8, 32, 4, '#6a8a9a'); R(g, 1, 8, 32, 1, '#8aaab8'); R(g, 3, 12, 2, 5, K); R(g, 29, 12, 2, 5, K);
    if (v === 1) { O(g, 1, 13, 32, 2, '#5a7a8a'); }
    return anchor(c, 17, 17, 30, 5);
  }
  function combi() {   // la combi de Don Lucho (amarilla con franja, como en los niveles anteriores)
    var w = 70, h = 40, c = mk(w, h), g = c.getContext('2d');
    O(g, 2, 6, 66, 26, '#e8c22a'); R(g, 2, 6, 66, 3, '#f6dc5a'); R(g, 2, 18, 66, 4, '#2a62d0'); R(g, 2, 22, 66, 1, '#c8402c');
    for (var x = 8; x < 58; x += 12) O(g, x, 9, 9, 7, '#8ac8e0'); O(g, 58, 9, 8, 9, '#8ac8e0');
    R(g, 2, 32, 66, 2, K); [[14, 34], [54, 34]].forEach(function (q) { circ(g, q[0], q[1], 5, K); circ(g, q[0], q[1], 3, '#4a4a52'); });
    R(g, 64, 24, 4, 3, '#ffe9a0'); sign(g, 'CHORRILLOS', 30, 24, '#ffffff');
    return anchor(c, 35, 38, 62, 12);
  }
  function letrero(txt, bg, fg) { var w = Math.max(40, (M.measure ? M.measure(txt) : txt.length * 4) + 12), c = mk(w, 34), g = c.getContext('2d'); R(g, w / 2 - 1, 12, 2, 21, K); O(g, 1, 1, w - 2, 11, bg); sign(g, txt, w / 2, 3, fg); var o = anchor(c, w / 2, 33, 0, 0); o.tall = true; return o; }
  function mirador() {   // catalejo de monedas del malecón apuntando a la bahía
    var c = mk(20, 34), g = c.getContext('2d');
    R(g, 7, 28, 6, 5, K); R(g, 8, 28, 4, 4, '#4a6a7a'); R(g, 9, 14, 2, 15, K);
    O(g, 3, 8, 14, 7, '#4a6a7a'); R(g, 3, 8, 14, 2, '#6a8a9a'); O(g, 15, 9, 3, 5, '#2a3a44'); R(g, 1, 9, 2, 5, K); R(g, 8, 12, 4, 2, '#e8c22a');
    return anchor(c, 10, 33, 0, 0);
  }
  var BOTE = [['#2a62d0', '#f3efe2', '#c8402c'], ['#c8402c', '#f3efe2', '#2a62d0'], ['#1fa05a', '#e8c22a', '#f3efe2'], ['#e8c22a', '#2a62d0', '#c8402c'], ['#f3efe2', '#5aa8c8', '#c8402c']];
  function bote(v) {   // bote de madera varado de colores (las chalanas de los pescadores), con su nombre pintado
    var w = 52, h = 24, c = mk(w, h), g = c.getContext('2d'), P = BOTE[v % BOTE.length];
    g.fillStyle = K; g.beginPath(); g.moveTo(1, 8); g.lineTo(44, 6); g.lineTo(51, 12); g.lineTo(44, 20); g.lineTo(5, 20); g.closePath(); g.fill();
    g.fillStyle = P[0]; g.beginPath(); g.moveTo(3, 9); g.lineTo(43, 7); g.lineTo(49, 12); g.lineTo(43, 18); g.lineTo(6, 18); g.closePath(); g.fill();
    R(g, 3, 9, 41, 2, P[1]); R(g, 6, 16, 37, 2, P[2]);
    R(g, 8, 11, 32, 5, '#6a5040'); R(g, 14, 11, 2, 5, '#8a6a50'); R(g, 26, 11, 2, 5, '#8a6a50');   // el interior con sus bancadas
    R(g, 30, 12, 9, 2, '#c8b48a'); R(g, 31, 12, 1, 2, '#9a8462');   // un remo
    R(g, 4, 21, 42, 2, 'rgba(40,30,24,.3)');
    return anchor(c, 26, 21, 42, 8);
  }
  function red() {   // red de pesca tendida a secar con sus boyas
    var w = 44, h = 20, c = mk(w, h), g = c.getContext('2d');
    for (var y = 3; y < 18; y += 3) for (var x = 2; x < 42; x += 3) R(g, x + (y % 6 ? 1 : 0), y, 1, 1, '#2a4a5a');
    for (x = 2; x < 42; x += 3) R(g, x, 3, 1, 15, 'rgba(42,74,90,.55)');
    [[4, 3], [14, 2], [26, 3], [38, 2]].forEach(function (q) { O(g, q[0], q[1], 3, 2, '#e8602a'); });
    return anchor(c, 22, 18, 0, 0);
  }
  function cajas(v) {   // cajas de pescado apiladas (plástico azul o madera) con hielo
    var c = mk(28, 22), g = c.getContext('2d'), col = v ? '#2a62d0' : '#8a6a4a', hi = v ? '#4a82e8' : '#a8866a';
    O(g, 2, 10, 12, 10, col); O(g, 14, 10, 12, 10, col); O(g, 7, 2, 12, 8, col);
    R(g, 2, 10, 12, 2, hi); R(g, 14, 10, 12, 2, hi); R(g, 7, 2, 12, 2, hi);
    R(g, 9, 3, 8, 1, '#e8f4f8'); R(g, 10, 4, 2, 1, '#a8b8c0'); R(g, 13, 4, 3, 1, '#c0ccd2');   // pescaditos en hielo
    return anchor(c, 14, 21, 24, 7);
  }
  function puesto(v) {   // puesto de la pesca del día con toldo de lona a rayas y su pizarra
    var w = 52, h = 46, c = mk(w, h), g = c.getContext('2d'), col = ['#c8402c', '#2a62d0', '#1fa05a'][v % 3];
    R(g, 5, 12, 2, 32, K); R(g, 45, 12, 2, 32, K);
    O(g, 2, 6, 48, 8, '#f3efe2'); for (var x = 2; x < 50; x += 8) R(g, x, 6, 4, 8, col); for (x = 2; x < 50; x += 4) R(g, x, 14, 2, 2, x % 8 ? '#f3efe2' : col);
    O(g, 3, 26, 46, 14, '#8a6a4a'); R(g, 3, 26, 46, 2, '#a8866a');
    O(g, 8, 22, 10, 4, '#c8c8d0'); R(g, 9, 22, 8, 2, '#f3f3ea'); R(g, 10, 22, 2, 1, '#c84a8a');      // cebiche
    O(g, 22, 21, 12, 5, '#3a3a40'); R(g, 23, 21, 10, 2, '#e8b060');                                    // la jalea dorada
    O(g, 37, 22, 8, 4, '#e8e8e8'); R(g, 38, 22, 6, 1, '#c0c8d0');
    O(g, 18, 30, 16, 8, '#26302a'); R(g, 20, 32, 12, 1, '#f3efe2'); R(g, 20, 34, 9, 1, '#e8c22a'); R(g, 20, 36, 10, 1, '#f3efe2');
    return anchor(c, 26, 44, 48, 8);
  }
  function bolardo() { var c = mk(10, 12), g = c.getContext('2d'); O(g, 2, 4, 6, 7, '#3a3a44'); ell(g, 5, 4, 4, 2, K); ell(g, 5, 3.6, 3, 1.4, '#5a5a66'); R(g, 1, 7, 8, 1, '#c8b48a'); return anchor(c, 5, 11, 6, 3); }
  function boteOlaya() {   // el bote de Don Olaya amarrado a la punta del muelle (motor fuera de borda)
    var w = 60, h = 28, c = mk(w, h), g = c.getContext('2d');
    g.fillStyle = K; g.beginPath(); g.moveTo(2, 9); g.lineTo(48, 7); g.lineTo(58, 14); g.lineTo(48, 22); g.lineTo(6, 22); g.closePath(); g.fill();
    g.fillStyle = '#f3efe2'; g.beginPath(); g.moveTo(4, 10); g.lineTo(47, 8); g.lineTo(55, 14); g.lineTo(47, 20); g.lineTo(7, 20); g.closePath(); g.fill();
    R(g, 4, 17, 46, 3, '#2a62d0'); R(g, 4, 10, 43, 1, '#c8402c'); R(g, 9, 12, 34, 5, '#8a6a50'); R(g, 20, 12, 2, 5, '#a8866a');
    O(g, 0, 11, 4, 6, '#2a2a30'); R(g, 1, 12, 2, 2, '#e8602a');   // el motor
    R(g, 4, 24, 50, 2, 'rgba(232,238,230,.6)');
    return anchor(c, 30, 24, 0, 0);
  }
  function cruz() {   // la cruz de celosía metálica (pilones de alta tensión) en el mirador del Morro: fondo, sin colisión
    var w = 40, h = 72, c = mk(w, h), g = c.getContext('2d');
    function celosia(x, y, ww, hh) { R(g, x, y, ww, hh, K); R(g, x + 1, y + 1, ww - 2, hh - 2, '#9aa2a8'); for (var k = 0; k < hh + ww; k += 4) { g.strokeStyle = '#5a6268'; g.beginPath(); g.moveTo(x + 1, y + 1 + k); g.lineTo(x + 1 + k, y + 1); g.stroke(); } }
    celosia(16, 4, 8, 64); celosia(3, 18, 34, 7);
    R(g, 14, 66, 12, 4, '#6e6248');
    var o = anchor(c, 20, 70, 0, 0); o.tall = true; return o;
  }
  function cristo() {   // el Cristo blanco en el cerro vecino (silueta, fondo)
    var w = 40, h = 70, c = mk(w, h), g = c.getContext('2d');
    R(g, 12, 58, 16, 10, K); R(g, 13, 59, 14, 8, '#c8c0b0');
    g.fillStyle = K; g.beginPath(); g.moveTo(14, 58); g.lineTo(26, 58); g.lineTo(23, 24); g.lineTo(17, 24); g.closePath(); g.fill();
    g.fillStyle = '#f4f2ea'; g.beginPath(); g.moveTo(15, 57); g.lineTo(25, 57); g.lineTo(22, 25); g.lineTo(18, 25); g.closePath(); g.fill();
    R(g, 1, 21, 38, 6, K); R(g, 2, 22, 36, 4, '#f4f2ea'); R(g, 2, 25, 36, 1, '#d8d4c8');
    circ(g, 20, 17, 5, K); circ(g, 20, 17, 4, '#f4f2ea'); R(g, 21, 26, 1, 30, '#d8d4c8');
    var o = anchor(c, 20, 68, 0, 0); o.tall = true; return o;
  }
  function antena() { var c = mk(14, 48), g = c.getContext('2d'); for (var y = 2; y < 46; y += 6) { R(g, 4, y, 6, 1, '#c8402c'); } R(g, 6, 0, 2, 46, '#9aa2a8'); R(g, 3, 44, 8, 3, '#6e6248'); circ(g, 7, 1, 1.5, '#ff2e3a'); var o = anchor(c, 7, 46, 0, 0); o.tall = true; return o; }

  /* =============================== LOTES =============================== */
  function lotIglesia(f) {   // iglesia blanca con una torre y su cruz (genérica: la forma real no está descrita)
    var w = (f.c1 - f.c0 + 1) * 16, h = (f.r1 - f.r0 + 1) * 16, c = mk(w, h), g = c.getContext('2d'), face = Math.min(f.face || 7, f.r1 - f.r0 + 1), top = h - face * 16, cx = w >> 1;
    R(g, 0, 0, w, top, '#9a8a7a'); for (var y = 0; y < top; y += 4) for (var x = (y / 4 % 2) * 3; x < w; x += 6) R(g, x, y, 5, 3, hs(x, y) % 5 ? '#a89888' : '#8a7a6a');   // techo plano gris
    R(g, 0, top, w, h - top, K); R(g, 1, top + 1, w - 2, h - top - 1, '#f2ecde'); R(g, 1, top + 1, w - 2, 4, '#ffffff'); R(g, 1, h - 10, w - 2, 9, '#c8bfa8');
    // frontón triangular y la portada de arco
    g.fillStyle = K; g.beginPath(); g.moveTo(cx, top - 14); g.lineTo(cx + 44, top + 10); g.lineTo(cx - 44, top + 10); g.fill();
    g.fillStyle = '#f2ecde'; g.beginPath(); g.moveTo(cx, top - 11); g.lineTo(cx + 40, top + 9); g.lineTo(cx - 40, top + 9); g.fill();
    O(g, cx - 1, top - 24, 2, 12, '#f3efe2'); O(g, cx - 4, top - 20, 8, 2, '#f3efe2');
    O(g, cx - 30, top + 12, 4, h - top - 22, '#e2dac8'); O(g, cx + 26, top + 12, 4, h - top - 22, '#e2dac8');
    R(g, cx - 14, h - 44, 28, 43, K); circ(g, cx, h - 44, 14, K); R(g, cx - 12, h - 43, 24, 42, '#5a3620'); circ(g, cx, h - 43, 12, '#5a3620'); R(g, cx, h - 50, 1, 49, '#3a2414');
    circ(g, cx, top + 26, 7, K); circ(g, cx, top + 26, 6, '#5a7ab0'); R(g, cx - 6, top + 26, 12, 1, '#f2ecde'); R(g, cx, top + 20, 1, 12, '#f2ecde');   // el rosetón
    for (var wx = 18; wx < w - 18; wx += 28) { if (Math.abs(wx + 5 - cx) < 40) continue; O(g, wx, top + 30, 10, 22, '#5a7ab0'); circ(g, wx + 5, top + 30, 5, '#5a7ab0'); }
    // la torre (sobre el muro oeste) con su campana y cúpula
    var tx = 14, tw = 34, tt = Math.max(2, top - 40);
    R(g, tx - 1, tt - 1, tw + 2, h - tt, K); R(g, tx, tt, tw, h - tt - 1, '#f6f0e2'); R(g, tx, tt, tw, 2, '#ffffff'); R(g, tx, tt + 30, tw, 2, '#c8bfa8');
    R(g, tx + 9, tt + 8, 16, 18, K); circ(g, tx + 17, tt + 9, 8, K); R(g, tx + 10, tt + 9, 14, 17, '#2a2a3a'); circ(g, tx + 17, tt + 10, 7, '#2a2a3a'); circ(g, tx + 17, tt + 18, 4, '#c8a040'); R(g, tx + 16, tt + 22, 2, 2, '#8a6a2a');
    g.fillStyle = K; g.beginPath(); g.ellipse(tx + tw / 2, tt, 15, 11, 0, Math.PI, 0); g.fill(); g.fillStyle = '#e8e0d0'; g.beginPath(); g.ellipse(tx + tw / 2, tt, 14, 10, 0, Math.PI, 0); g.fill();
    O(g, tx + tw / 2 - 1, Math.max(0, tt - 18), 2, 8, '#f3efe2'); O(g, tx + tw / 2 - 3, Math.max(1, tt - 15), 6, 2, '#f3efe2');
    var name = f.name || brand('sanpedro'), nw = Math.min(w - 8, (M.measure ? M.measure(name) : name.length * 5) + 10);
    O(g, cx - nw / 2, top + 40, nw, 10, '#e8e0c8'); sign(g, name, cx, top + 42, '#5a3620');
    return { canvas: c, lights: [{ x: cx, y: top + 26, w: 12, h: 12, kind: 'ventana' }], face: face };
  }
  function lotRegatas(f) {   // el local del Club Regatas sobre la arena: celeste, blanco y negro, con su terraza
    var w = (f.c1 - f.c0 + 1) * 16, h = (f.r1 - f.r0 + 1) * 16, c = mk(w, h), g = c.getContext('2d'), face = Math.min(f.face || 4, f.r1 - f.r0 + 1), top = h - face * 16;
    R(g, 0, 0, w, top, '#e8ecee'); for (var x = 0; x < w; x += 8) R(g, x, 0, 4, top, '#d8dee2'); R(g, 0, top - 3, w, 3, '#1c1a22');
    R(g, 0, top, w, h - top, K); R(g, 1, top + 1, w - 2, h - top - 1, '#f4f6f6'); R(g, 1, top + 1, w - 2, 6, '#7ac8e8'); R(g, 1, top + 7, w - 2, 2, '#1c1a22');
    for (x = 10; x + 22 < w; x += 30) { O(g, x, top + 16, 22, 16, '#5aa8c8'); R(g, x + 10, top + 16, 2, 16, '#f4f6f6'); R(g, x, top + 23, 22, 1, '#f4f6f6'); }
    R(g, 1, h - 14, w - 2, 13, '#7ac8e8'); for (x = 4; x < w - 4; x += 6) R(g, x, h - 13, 2, 11, '#f4f6f6');   // baranda de la terraza
    var name = f.name || brand('regatas'), nw = Math.min(w - 8, (M.measure ? M.measure(name) : name.length * 5) + 10);
    O(g, (w - nw) / 2, top + 2, nw, 9, '#1c1a22'); sign(g, name, w / 2, top + 3, '#7ac8e8');
    return { canvas: c, lights: [], face: face };
  }

  /* =============================== PERSONAS (16×28) =============================== */
  var NPC = {
    fortunata: { skin: '#b8805e', hair: '#d8d8d8', top: '#2a8a8a', bottom: '#3a3a48', chal: '#e8c22a', moño: true, canasta: true },      // vecina del malecón: chompa turquesa, chalina amarilla
    olaya: { skin: '#9a6444', hair: '#2a2228', top: '#e8602a', bottom: '#2a4a7a', gorro: '#2a62d0', botas: true },                          // pescador: casaca naranja, botas de jebe
    cocinerogn: { skin: '#c08a68', hair: '#3a2a22', top: '#f3efe2', bottom: '#5a4a3a', apron: '#c8b48a', toque: true, bandana: '#c8402c' }  // el cocinero del barco
  };
  function figura(o, f) {
    var A = M.art, c = mk(16, 28), g = c.getContext('2d'), b = f % 2;
    R(g, 5, 19, 2, 8, o.bottom); R(g, 9, 19, 2, 8, o.bottom);
    if (o.botas) { R(g, 5, 23, 2, 4, '#e8c22a'); R(g, 9, 23, 2, 4, '#e8c22a'); } else { R(g, 5, 26, 2, 1, '#2a2228'); R(g, 9, 26, 2, 1, '#2a2228'); }
    R(g, 4, 11, 8, 9, o.top);
    if (o.apron) R(g, 5, 14, 6, 8, o.apron);
    if (o.chal) { R(g, 3, 11, 10, 3, o.chal); R(g, 9, 14, 2, 4, o.chal); }
    if (o.botas) { R(g, 7, 11, 2, 9, '#c8c8d0'); }   // el cierre de la casaca
    R(g, 2, 12, 2, 7 - b, o.top); R(g, 12, 12, 2, 7 - (1 - b), o.top); R(g, 2, 19 - b, 2, 1, o.skin); R(g, 12, 18 + b, 2, 1, o.skin);
    if (o.canasta) { R(g, 0, 16 - b, 4, 5, '#a8865a'); R(g, 0, 15 - b, 4, 1, '#c8a878'); R(g, 1, 14 - b, 1, 1, '#c87a3a'); }
    R(g, 5, 3, 6, 7, o.skin); R(g, 5, 2, 6, 2, o.hair); R(g, 4, 3, 1, 4, o.hair); R(g, 11, 3, 1, 4, o.hair);
    if (o.moño) { R(g, 6, 0, 4, 2, o.hair); }
    R(g, 6, 6, 1, 1, '#1c1a22'); R(g, 9, 6, 1, 1, '#1c1a22'); R(g, 7, 8, 2, 1, b ? '#7a3a3a' : '#9a5a4a');
    if (o.gorro) { R(g, 4, 1, 8, 2, o.gorro); R(g, 5, 0, 6, 1, o.gorro); }
    if (o.bandana) { R(g, 4, 2, 8, 2, o.bandana); R(g, 11, 3, 2, 2, o.bandana); }
    if (o.toque) { R(g, 5, 0, 6, 2, '#f3efe2'); }
    var out = A && A.outlined ? A.outlined(c) : c; out.ax = 9; out.ay = 28; return out;
  }
  var npcCache = {};
  M.gnNpc = function (id, f) { if (!NPC[id]) return null; var k = id + '|' + (f | 0); return npcCache[k] || (npcCache[k] = figura(NPC[id], f | 0)); };
  M.gnNpcLook = NPC;

  /* =============================== ÍCONOS (12×12, .big 24×24) =============================== */
  function icon(draw) { var c = mk(12, 12), g = c.getContext('2d'); draw(g); var big = mk(24, 24), bg = big.getContext('2d'); bg.imageSmoothingEnabled = false; bg.drawImage(c, 0, 0, 24, 24); c.big = big; c._jm = true; c._gn = true; return c; }
  function plato(g) { ell(g, 6, 8, 6, 3.5, K); ell(g, 6, 7.6, 5, 2.6, '#f3efe2'); }
  var ICONS = {
    jaleaPescado: function (g) { plato(g); R(g, 2, 5, 3, 2, '#e8b060'); R(g, 5, 4, 3, 3, '#d89a48'); R(g, 7, 6, 3, 2, '#e8b060'); R(g, 3, 7, 2, 1, '#f3e0a0'); R(g, 8, 4, 1, 2, '#c84a8a'); R(g, 4, 4, 1, 1, '#3e8a3a'); },
    pejerreyFrito: function (g) { plato(g); R(g, 2, 6, 7, 2, '#d8a050'); R(g, 9, 5, 2, 4, '#c8903a'); R(g, 3, 6, 1, 1, '#1c1a22'); R(g, 4, 7, 5, 1, '#f0c878'); R(g, 1, 5, 2, 1, '#e8e070'); },
    galletaBarco: function (g) { O(g, 2, 3, 8, 7, '#d8b878'); R(g, 2, 3, 8, 1, '#ecd098'); [[4, 5], [7, 5], [4, 8], [7, 8]].forEach(function (q) { R(g, q[0], q[1], 1, 1, '#a8864a'); }); },
    limonada: function (g) { O(g, 3, 2, 6, 9, '#e8f0f2'); R(g, 3, 4, 6, 7, '#e8f070'); R(g, 3, 4, 6, 1, '#f6fab0'); R(g, 7, 1, 3, 3, '#7ac83a'); R(g, 8, 2, 1, 1, '#4a9a2a'); }
  };
  M.gnIcons = ICONS;

  /* =============================== REGISTRO =============================== */
  var done = false;
  function ensureGN() {
    var S = ACH.sprites = ACH.sprites || {}, TT = S.tiles = S.tiles || {}, P = S.props = S.props || {}, LA = S.lotArch = S.lotArch || {};
    if (done && TT.gn_malecon && P.gn_pileta) return;
    Object.keys(TILES).forEach(function (k) { var a = []; for (var v = 0; v < 4; v++) a.push(TILES[k](v)); TT['gn_' + k] = a; });
    P.gn_pileta = [pileta()]; P.gn_farol = [farol()]; P.gn_banca = [banca(0), banca(1)]; P.gn_combi = [combi()]; P.gn_mirador = [mirador()];
    P.gn_letrero = [letrero('MALECÓN GRAU', '#2a62d0', '#ffffff'), letrero('BAJADA A LA PLAYA', '#2a62d0', '#ffffff'), letrero('MUELLE DE PESCADORES', '#2f7a3f', '#ffe9a0'), letrero(brand('regatas'), '#1c1a22', '#7ac8e8')];
    P.gn_bote = [0, 1, 2, 3, 4].map(bote); P.gn_red = [red()]; P.gn_cajas = [cajas(0), cajas(1)]; P.gn_puesto = [puesto(0), puesto(1), puesto(2)];
    P.gn_bolardo = [bolardo()]; P.gn_boteOlaya = [boteOlaya()]; P.gn_cruz = [cruz()]; P.gn_cristo = [cristo()]; P.gn_antena = [antena()];
    LA.gn_iglesia = lotIglesia; LA.gn_regatas = lotRegatas;
    var IT = S.items = S.items || {};
    Object.keys(ICONS).forEach(function (id) { if (!IT[id] || IT[id]._gn) IT[id] = icon(ICONS[id]); });
    done = true;
  }
  M.gnEnsure = ensureGN;
  function hook() {
    var A = M.art; if (!A || !A.ensure) return false;
    if (A.ensure._gn) return true;
    var orig = A.ensure;
    A.ensure = function () { var r = orig.apply(this, arguments); ensureGN(); if (M.gnEnsureBarco) M.gnEnsureBarco(); return r; };
    for (var k in orig) if (Object.prototype.hasOwnProperty.call(orig, k) && k.charAt(0) === '_') A.ensure[k] = orig[k];
    A.ensure._gn = true;
    var oNpc = A.npc, oJefe = A.jefe;
    A.npc = function (id, f) { var s = M.gnNpc(id, f); return s || (oNpc ? oNpc.apply(this, arguments) : null); };
    A.jefe = function (id) { if ((id === 'panzaeburro' || id === 'garua') && M.gnJefe) return M.gnJefe(id); return oJefe ? oJefe.apply(this, arguments) : null; };
    return true;
  }
  if (!hook()) { var n = 0, iv = setInterval(function () { if (hook() || ++n > 50) clearInterval(iv); }, 50); }
  try { if (ACH.px && typeof ACH.px.onMarcas === 'function') ACH.px.onMarcas(function () { done = false; ensureGN(); }); } catch (e) { /* nada */ }
})();
