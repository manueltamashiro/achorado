/* ACHORADO — js/jesusmaria/arte.js: el arte de Jesús María (JESUSMARIA.md §6). Todo horneado UNA vez, pixel art con contorno oscuro.
   ACH.jm.art = {
     ensure()               registra todo en ACH.sprites (idempotente; mundo.js lo llama en buildProps)
     tiles: 'jm_<k>' en ACH.sprites.tiles (4 variantes): vereda, pista, raya, patio, losa, explanada, pasto, sendero, tierra, estacion,
            pisoClinica, muro, reja, techo, jardinera
     props: 'jm_<k>' en ACH.sprites.props: puesto[6] (frutas, verduras, papas, cachina, ropa, juguería), jaba, carretilla, banca, ficus[2],
            poste, arco, pupitre, pizarra, tacho, concha, ambulancia, camilla, sillaRuedas, cono, banderola, letreroFeria, cruz, molle, portonCol
     lotes: ACH.sprites.lotArch.jm_casa · jm_colegio · jm_capilla · jm_torre · jm_bloque · jm_clinica · jm_tiendas
     npc(id, f)             sobreviviente 16×28 (fray, etelvina, pancho, aurelio, gladys, marisol)
     jefe(id)               { idle[2], wind, hurt } de la jefa/el jefe (caserita, guardia), ~2× una persona
     items                  íconos 12×12 (+ .big 24×24) en ACH.sprites.items: mandarina, jugoSurtido, papaRellena, suero
   } */
(function () {
  'use strict';
  var ACH = window.ACH = window.ACH || {};
  var M = ACH.jm = ACH.jm || {};
  var K = '#1c1a22';

  function mk(w, h) { var c = null; try { if (ACH.px && ACH.px.canvas) c = ACH.px.canvas(w, h); } catch (e) { c = null; } if (!c) { c = document.createElement('canvas'); c.width = w; c.height = h; } var g = c.getContext('2d'); g.imageSmoothingEnabled = false; return c; }
  function hs(a, b) { var h = (a * 374761393 + b * 668265263) | 0; h = (h ^ (h >>> 13)) * 1274126177 | 0; return (h ^ (h >>> 16)) >>> 0; }
  function R(g, x, y, w, h, c) { g.fillStyle = c; g.fillRect(x, y, w, h); }
  function O(g, x, y, w, h, c) { R(g, x - 1, y - 1, w + 2, h + 2, K); R(g, x, y, w, h, c); }   // rectángulo con contorno
  function dots(g, seed, col, n, sz) { g.fillStyle = col; for (var q = 0; q < n; q++) { var h = hs(seed, q * 7 + 1); g.fillRect(h % 16, (h >>> 8) % 16, sz || 1, sz || 1); } }
  function tile(draw) { var t = mk(16, 16), g = t.getContext('2d'); draw(g); return t; }
  function shade(hex, k) { var r = parseInt(hex.substr(1, 2), 16), gg = parseInt(hex.substr(3, 2), 16), b = parseInt(hex.substr(5, 2), 16); function f(v) { return Math.max(0, Math.min(255, Math.round(v * k))); } return 'rgb(' + f(r) + ',' + f(gg) + ',' + f(b) + ')'; }
  // contorno de 1 px alrededor de lo dibujado (sin getImageData): silueta oscura corrida en 4 direcciones, debajo
  function outlined(src) {
    var w = src.width + 2, h = src.height + 2, c = mk(w, h), g = c.getContext('2d'), s = mk(src.width, src.height), sg = s.getContext('2d');
    sg.drawImage(src, 0, 0); sg.globalCompositeOperation = 'source-in'; R(sg, 0, 0, s.width, s.height, K);
    [[0, 1], [2, 1], [1, 0], [1, 2]].forEach(function (o) { g.drawImage(s, o[0], o[1]); });
    g.drawImage(src, 1, 1);
    return c;
  }
  function anchor(c, ax, ay, fw, fh) { c.ax = ax !== undefined ? ax : Math.floor(c.width / 2); c.ay = ay !== undefined ? ay : c.height - 1; c.fw = fw || 0; c.fh = fh || 0; return c; }
  function whiteOf(src) { var c = mk(src.width, src.height), g = c.getContext('2d'); g.drawImage(src, 0, 0); g.globalCompositeOperation = 'source-in'; R(g, 0, 0, c.width, c.height, '#ffffff'); c.ax = src.ax; c.ay = src.ay; return c; }
  function sign(g, txt, cx, y, ink) { if (M.sign) return M.sign(g, txt, cx, y, ink); g.font = '6px monospace'; g.fillStyle = ink; g.textAlign = 'center'; g.fillText(txt, cx, y + 6); g.textAlign = 'start'; return txt.length * 5; }
  function brand(id) { return M.brandName ? M.brandName(id) : id; }

  /* =============================== TILES =============================== */
  var TILES = {
    vereda: function (v) { return tile(function (g) { R(g, 0, 0, 16, 16, ['#bdb6a6', '#c4bdad', '#b8b1a1', '#c0b9a9'][v]); R(g, 0, 15, 16, 1, '#9c9585'); R(g, 15, 0, 1, 16, '#9c9585'); R(g, 0, 7, 16, 1, 'rgba(0,0,0,.06)'); dots(g, 11 + v, '#a7a090', 6); }); },
    pista: function (v) { return tile(function (g) { R(g, 0, 0, 16, 16, ['#4a4a50', '#47474d', '#4d4d53', '#48484e'][v]); dots(g, 21 + v, '#5a5a60', 9); dots(g, 31 + v, '#3c3c42', 5); if (v === 3) { R(g, 3, 9, 5, 1, '#3a3a40'); R(g, 7, 10, 3, 1, '#3a3a40'); } }); },
    raya: function (v) { return tile(function (g) { R(g, 0, 0, 16, 16, '#4a4a50'); dots(g, 41 + v, '#5a5a60', 8); if (v % 2 === 0) R(g, 1, 7, 9, 2, '#d8d2b8'); }); },
    rayaV: function (v) { return tile(function (g) { R(g, 0, 0, 16, 16, '#4a4a50'); dots(g, 45 + v, '#5a5a60', 8); if (v % 2 === 0) R(g, 7, 1, 2, 9, '#d8d2b8'); }); },
    patio: function (v) { return tile(function (g) { R(g, 0, 0, 16, 16, ['#cfc8b6', '#d4cdbb', '#cac3b1', '#d1cab8'][v]); R(g, 0, 15, 16, 1, '#aea795'); R(g, 15, 0, 1, 16, '#aea795'); dots(g, 51 + v, '#bab3a1', 5); }); },
    losa: function (v) { return tile(function (g) { R(g, 0, 0, 16, 16, ['#2f7a6a', '#307c6c', '#2d7666', '#317e6e'][v]); dots(g, 61 + v, '#3a8a78', 6); dots(g, 65 + v, '#276a5c', 4); }); },
    explanada: function (v) { return tile(function (g) { R(g, 0, 0, 16, 16, ['#c9a58a', '#cdaa8e', '#c4a085', '#cba88c'][v]); R(g, 0, 15, 16, 1, '#a88670'); R(g, 15, 0, 1, 16, '#a88670'); R(g, 7, 0, 1, 15, 'rgba(0,0,0,.05)'); dots(g, 71 + v, '#b8947a', 5); }); },
    pasto: function (v) { return tile(function (g) { R(g, 0, 0, 16, 16, ['#5f9450', '#5a8e4c', '#639854', '#5c904e'][v]); dots(g, 81 + v, '#4c7c40', 12); dots(g, 85 + v, '#78aa62', 6); if (v === 2) dots(g, 89, '#e3b94f', 2); }); },
    sendero: function (v) { return tile(function (g) { R(g, 0, 0, 16, 16, ['#d6d0c2', '#dad4c6', '#d2ccbe', '#d8d2c4'][v]); R(g, 0, 15, 16, 1, '#b8b2a4'); dots(g, 91 + v, '#c2bcae', 5); }); },
    tierra: function (v) { return tile(function (g) { R(g, 0, 0, 16, 16, ['#a07a56', '#9c7652', '#a47e5a', '#9e7854'][v]); dots(g, 101 + v, '#8a6644', 10, 2); dots(g, 105 + v, '#b88e66', 6); }); },
    estacion: function (v) { return tile(function (g) { R(g, 0, 0, 16, 16, '#55555b'); dots(g, 111 + v, '#62626a', 9); if (v === 0) R(g, 0, 0, 1, 16, '#e3c44f'); if (v === 1) R(g, 0, 15, 16, 1, '#e3c44f'); }); },
    pisoClinica: function (v) { return tile(function (g) { R(g, 0, 0, 16, 16, v % 2 ? '#e6eaec' : '#dde2e5'); R(g, 0, 15, 16, 1, '#b9c1c6'); R(g, 15, 0, 1, 16, '#b9c1c6'); R(g, 7, 7, 2, 2, '#c8d0d4'); }); },
    muro: function (v) { return tile(function (g) { R(g, 0, 0, 16, 16, '#d9c9a8'); R(g, 0, 0, 16, 3, '#efe2c4'); R(g, 0, 12, 16, 4, '#b8a580'); R(g, 0, 15, 16, 1, K); if (v === 1) { R(g, 4, 6, 3, 2, '#c4b08a'); } }); },
    reja: function (v) { return tile(function (g) { R(g, 0, 0, 16, 16, '#5f9450'); dots(g, 121 + v, '#4c7c40', 8); R(g, 0, 4, 16, 2, '#2f5d3a'); R(g, 0, 12, 16, 2, '#2f5d3a'); for (var x = 1; x < 16; x += 3) R(g, x, 2, 1, 12, '#3e7448'); }); },
    techo: function (v) { return tile(function (g) { R(g, 0, 0, 16, 16, ['#8f8a80', '#948f85', '#8a857b', '#918c82'][v]); dots(g, 131 + v, '#7c776d', 8); R(g, 0, 15, 16, 1, '#76716a'); if (v === 2) { O(g, 4, 4, 6, 6, '#2a2a2e'); } }); },
    jardinera: function (v) { return tile(function (g) { R(g, 0, 0, 16, 16, '#7a6a52'); R(g, 1, 1, 14, 14, '#4f7a3f'); dots(g, 141 + v, '#6a9a52', 9, 2); dots(g, 145 + v, v % 2 ? '#e0457b' : '#f2d480', 3); }); }
  };

  /* =============================== PROPS =============================== */
  var FRUTAS = {
    frutas: ['#f08a1c', '#e8c22a', '#c8202c', '#7ab04a', '#f2d480'], verduras: ['#3e8a3a', '#c8402c', '#e88a2a', '#7ab04a', '#f3efe2'],
    papas: ['#b89060', '#7a4a8a', '#d8b878', '#a06a3a', '#e8d090'], cachina: ['#3a3a40', '#8a8a92', '#c8a040', '#5a3a6a', '#2a62d0'],
    ropa: ['#c4202c', '#2a62d0', '#e8c22a', '#1fe07a', '#ff2e88'], jugueria: ['#f08a1c', '#e8c22a', '#c8202c', '#7ab04a', '#ff8aa0']
  };
  var TOLDO = { frutas: ['#2f7a3f', '#f3efe2'], verduras: ['#2a62d0', '#f3efe2'], papas: ['#c8402c', '#f2d480'], cachina: ['#5a3a6a', '#e8c22a'], ropa: ['#ff2e88', '#f3efe2'], jugueria: ['#f08a1c', '#fff3c0'] };
  var PUESTO_TXT = { frutas: 'FRUTAS', verduras: 'VERDURAS', papas: 'PAPAS', cachina: 'CACHINA', ropa: 'ROPA', jugueria: 'JUGOS' };
  function puesto(kind) {
    var w = 56, h = 46, c = mk(w, h), g = c.getContext('2d'), F = FRUTAS[kind], T = TOLDO[kind];
    // patas y mesa
    R(g, 4, 18, 2, 26, K); R(g, w - 6, 18, 2, 26, K); R(g, 5, 18, 1, 25, '#8a6a4a'); R(g, w - 5, 18, 1, 25, '#8a6a4a');
    O(g, 3, 30, w - 6, 5, '#9a7450'); R(g, 3, 30, w - 6, 1, '#c09468');
    O(g, 3, 35, w - 6, 9, '#6e5236'); for (var x = 6; x < w - 6; x += 6) R(g, x, 36, 1, 8, '#5a422a');
    // mercadería: montoncitos o cosas de cachina
    for (var i = 0; i < 9; i++) {
      var bx = 6 + i * 5, col = F[i % F.length];
      if (kind === 'cachina') { O(g, bx, 25 + (i % 2), 4, 4 - (i % 2), col); if (i % 3 === 0) R(g, bx + 1, 26, 2, 1, '#e8e8f0'); }
      else if (kind === 'ropa') { O(g, bx, 22, 4, 8, col); R(g, bx, 22, 4, 1, 'rgba(255,255,255,.3)'); }
      else { R(g, bx - 1, 27, 6, 3, K); R(g, bx, 26, 4, 4, col); R(g, bx + 1, 25, 2, 1, col); R(g, bx + 1, 26, 1, 1, 'rgba(255,255,255,.45)'); }
    }
    if (kind === 'jugueria') { O(g, 10, 20, 6, 10, '#e8f0f2'); R(g, 11, 23, 4, 6, '#f08a1c'); O(g, 38, 20, 6, 10, '#e8f0f2'); R(g, 39, 23, 4, 6, '#c8202c'); }
    if (kind === 'papas') { O(g, 20, 27, 14, 3, '#d8c8a0'); }
    // toldo a rayas con faldón
    R(g, 0, 7, w, 9, K); for (x = 1; x < w - 1; x += 6) { R(g, x, 8, 3, 7, T[0]); R(g, x + 3, 8, 3, 7, T[1]); }
    for (x = 1; x < w - 1; x += 6) { R(g, x, 15, 3, 2, T[0]); R(g, x + 3, 15, 3, 1, T[1]); }
    R(g, 1, 8, w - 2, 1, 'rgba(255,255,255,.25)');
    // cartelito
    var tw = Math.min(w - 4, (M.measure ? M.measure(PUESTO_TXT[kind]) : 30) + 6);
    O(g, Math.round(w / 2 - tw / 2), 1, tw, 6, '#f3efe2'); sign(g, PUESTO_TXT[kind], w / 2, 2, '#1c1a22');
    return anchor(c, w >> 1, h - 1, 50, 10);
  }
  function jaba() { var c = mk(14, 12), g = c.getContext('2d'); O(g, 1, 2, 12, 9, '#c89a5a'); for (var x = 2; x < 13; x += 3) R(g, x, 3, 1, 7, '#8a6236'); R(g, 1, 5, 12, 1, '#8a6236'); R(g, 3, 1, 3, 2, '#f08a1c'); R(g, 7, 1, 3, 2, '#7ab04a'); return anchor(c, 7, 11, 10, 5); }
  function carretilla() {
    var c = mk(30, 22), g = c.getContext('2d');
    O(g, 3, 6, 20, 9, '#3a6ab8'); R(g, 4, 6, 18, 2, '#5a8ad0'); R(g, 5, 3, 3, 3, '#f08a1c'); R(g, 9, 3, 3, 3, '#e8c22a'); R(g, 13, 3, 3, 3, '#c8202c'); R(g, 17, 3, 3, 3, '#7ab04a');
    R(g, 22, 8, 7, 2, K); R(g, 23, 8, 5, 1, '#8a6a4a');
    O(g, 6, 16, 5, 5, '#2a2a2e'); R(g, 7, 17, 3, 3, '#6a6a72'); O(g, 16, 16, 5, 5, '#2a2a2e'); R(g, 17, 17, 3, 3, '#6a6a72');
    return anchor(c, 14, 21, 24, 8);
  }
  function banca() { var c = mk(28, 16), g = c.getContext('2d'); O(g, 2, 3, 24, 3, '#7a5a3d'); O(g, 2, 8, 24, 3, '#8a6a48'); R(g, 3, 8, 22, 1, '#a8885e'); R(g, 4, 11, 2, 4, K); R(g, 22, 11, 2, 4, K); R(g, 4, 6, 2, 2, K); R(g, 22, 6, 2, 2, K); return anchor(c, 14, 15, 24, 6); }
  function ficus(v) {
    var w = 50, h = 60, c = mk(w, h), g = c.getContext('2d');
    R(g, 21, 34, 8, 25, K); R(g, 22, 34, 6, 25, '#6a4e36'); R(g, 23, 34, 2, 25, '#8a6a4a');
    var cols = v ? ['#2f5d3a', '#3e7448', '#4f8a52'] : ['#35663e', '#46804c', '#5a9a58'];
    [[25, 22, 22], [13, 26, 13], [37, 26, 13], [25, 12, 14], [17, 16, 11], [33, 16, 11]].forEach(function (q, i) {
      g.fillStyle = K; g.beginPath(); g.arc(q[0], q[1], q[2] + 1, 0, 6.283); g.fill();
    });
    [[25, 22, 22], [13, 26, 13], [37, 26, 13], [25, 12, 14], [17, 16, 11], [33, 16, 11]].forEach(function (q, i) {
      g.fillStyle = cols[i % 2]; g.beginPath(); g.arc(q[0], q[1], q[2], 0, 6.283); g.fill();
    });
    for (var k = 0; k < 40; k++) { var hh = hs(v + 5, k); R(g, 6 + hh % 38, 3 + (hh >>> 8) % 36, 2, 2, (k % 3) ? cols[2] : cols[0]); }
    var o = anchor(c, 25, h - 1, 6, 4); o.tall = true; return o;
  }
  function molle() {
    var w = 40, h = 52, c = mk(w, h), g = c.getContext('2d');
    // el molle (pirul): copa ancha y ramitas que cuelgan, con sus granitos rojos
    R(g, 18, 26, 5, 25, K); R(g, 19, 26, 3, 25, '#7a5a40'); R(g, 14, 30, 5, 2, '#7a5a40'); R(g, 22, 28, 6, 2, '#7a5a40');
    var B = [[20, 16, 13], [10, 20, 9], [30, 20, 9], [20, 8, 9]], k;
    B.forEach(function (q) { g.fillStyle = K; g.beginPath(); g.arc(q[0], q[1], q[2] + 1, 0, 6.283); g.fill(); });
    B.forEach(function (q, i) { g.fillStyle = i % 2 ? '#5f8f48' : '#6e9e52'; g.beginPath(); g.arc(q[0], q[1], q[2], 0, 6.283); g.fill(); });
    for (k = 0; k < 26; k++) { var hh = hs(77, k), x = 3 + hh % 34, y = 18 + (hh >>> 8) % 10; R(g, x, y, 1, 4 + (hh >>> 16) % 5, k % 3 ? '#5a8a46' : '#86b462'); }   // ramitas colgantes
    for (k = 0; k < 30; k++) { var h3 = hs(79, k); R(g, 6 + h3 % 28, 3 + (h3 >>> 8) % 22, 2, 1, '#8cbc68'); }
    for (k = 0; k < 10; k++) { var h2 = hs(78, k); R(g, 6 + h2 % 28, 10 + (h2 >>> 8) % 18, 1, 1, '#c8402c'); }
    var o = anchor(c, 20, h - 1, 5, 4); o.tall = true; return o;
  }
  function poste() { var c = mk(10, 56), g = c.getContext('2d'); O(g, 4, 6, 2, 49, '#8a8a92'); O(g, 1, 4, 8, 2, '#6a6a72'); O(g, 6, 2, 3, 3, '#e8e2c0'); var o = anchor(c, 5, 55, 3, 3); o.tall = true; o.lamp = { x: 3, y: -52 }; return o; }
  function arco() { var c = mk(52, 30), g = c.getContext('2d'); R(g, 2, 2, 48, 3, K); R(g, 2, 2, 3, 27, K); R(g, 47, 2, 3, 27, K); R(g, 3, 3, 46, 1, '#f3efe2'); R(g, 3, 3, 1, 25, '#f3efe2'); R(g, 48, 3, 1, 25, '#f3efe2'); for (var x = 6; x < 46; x += 4) R(g, x, 5, 1, 22, 'rgba(240,240,240,.35)'); for (var y = 8; y < 28; y += 4) R(g, 5, y, 42, 1, 'rgba(240,240,240,.3)'); var o = anchor(c, 26, 29, 0, 0); return o; }
  function pupitre(v) { var c = mk(18, 18), g = c.getContext('2d'); O(g, 2, 5, 14, 5, '#b0875a'); R(g, 3, 5, 12, 1, '#d0a878'); R(g, 3, 10, 2, 7, K); R(g, 13, 10, 2, 7, K); if (v) { R(g, 6, 3, 6, 2, '#f3efe2'); R(g, 6, 3, 6, 1, '#2a62d0'); } return anchor(c, 9, 17, 12, 5); }
  function pizarra() { var c = mk(40, 30), g = c.getContext('2d'); O(g, 2, 2, 36, 20, '#2f5040'); R(g, 3, 3, 34, 1, '#4a6a58'); R(g, 6, 7, 12, 1, '#e8e8e0'); R(g, 6, 10, 20, 1, '#e8e8e0'); R(g, 6, 13, 8, 1, '#e8e8e0'); sign(g, '2+2=', 30, 12, '#e8e8e0'); R(g, 6, 22, 2, 7, K); R(g, 32, 22, 2, 7, K); return anchor(c, 20, 29, 30, 4); }
  function tacho() { var c = mk(12, 16), g = c.getContext('2d'); O(g, 2, 4, 8, 11, '#2f7a3f'); R(g, 1, 3, 10, 2, K); R(g, 2, 3, 8, 1, '#3e8a4e'); R(g, 4, 7, 4, 1, '#1f5a2f'); return anchor(c, 6, 15, 8, 4); }
  function concha() {
    var w = 120, h = 74, c = mk(w, h), g = c.getContext('2d');
    // la concha acústica: media cúpula blanca sobre un escenario
    O(g, 6, 56, w - 12, 16, '#bdb6a6'); R(g, 6, 56, w - 12, 2, '#d8d2c2');
    g.fillStyle = K; g.beginPath(); g.ellipse(w / 2, 58, 54, 52, 0, Math.PI, 0); g.fill();
    g.fillStyle = '#efeadc'; g.beginPath(); g.ellipse(w / 2, 58, 52, 50, 0, Math.PI, 0); g.fill();
    for (var k = 1; k < 6; k++) { g.strokeStyle = k % 2 ? '#d8d2c2' : '#c8c2b2'; g.lineWidth = 2; g.beginPath(); g.ellipse(w / 2, 58, 52 - k * 8, 50 - k * 8, 0, Math.PI, 0); g.stroke(); }
    g.fillStyle = 'rgba(60,50,70,.35)'; g.beginPath(); g.ellipse(w / 2, 58, 20, 18, 0, Math.PI, 0); g.fill();
    var o = anchor(c, w >> 1, h - 1, 100, 16); o.tall = true; return o;
  }
  function ambulancia() {
    var w = 70, h = 36, c = mk(w, h), g = c.getContext('2d');
    O(g, 3, 6, 64, 22, '#f3f3f0'); R(g, 3, 6, 64, 2, '#ffffff'); O(g, 48, 10, 15, 9, '#7ab8d8'); R(g, 3, 18, 64, 3, '#c8202c');
    R(g, 20, 9, 3, 9, '#c8202c'); R(g, 17, 12, 9, 3, '#c8202c'); O(g, 30, 3, 10, 3, '#2a62d0'); R(g, 31, 3, 4, 2, '#e8402c');
    O(g, 10, 27, 8, 8, '#2a2a2e'); R(g, 12, 29, 4, 4, '#8a8a92'); O(g, 50, 27, 8, 8, '#2a2a2e'); R(g, 52, 29, 4, 4, '#8a8a92');
    sign(g, 'EMERGENCIA', 30, 21, '#1c1a22');
    return anchor(c, w >> 1, h - 1, 62, 12);
  }
  function camilla() { var c = mk(30, 16), g = c.getContext('2d'); O(g, 2, 4, 26, 4, '#e8ecee'); R(g, 3, 4, 8, 3, '#8ac8e8'); R(g, 4, 8, 1, 6, K); R(g, 25, 8, 1, 6, K); R(g, 3, 9, 24, 1, '#8a8a92'); O(g, 3, 14, 2, 1, K); O(g, 25, 14, 2, 1, K); return anchor(c, 15, 15, 24, 6); }
  function silla() { var c = mk(16, 18), g = c.getContext('2d'); O(g, 4, 3, 2, 9, '#6a6a72'); O(g, 4, 9, 8, 2, '#2a62d0'); g.strokeStyle = K; g.lineWidth = 1; g.beginPath(); g.arc(8, 13, 4, 0, 6.283); g.stroke(); R(g, 12, 15, 2, 2, K); return anchor(c, 8, 17, 8, 4); }
  function cono() { var c = mk(10, 12), g = c.getContext('2d'); R(g, 1, 10, 8, 2, K); R(g, 2, 10, 6, 1, '#f08a1c'); g.fillStyle = K; g.beginPath(); g.moveTo(5, 0); g.lineTo(9, 10); g.lineTo(1, 10); g.fill(); g.fillStyle = '#f08a1c'; g.beginPath(); g.moveTo(5, 1); g.lineTo(8, 9.5); g.lineTo(2, 9.5); g.fill(); R(g, 3, 5, 4, 2, '#f3efe2'); return anchor(c, 5, 11, 6, 3); }
  function banderola(v) { var c = mk(40, 10), g = c.getContext('2d'); g.strokeStyle = '#3a3a40'; g.beginPath(); g.moveTo(0, 1); g.quadraticCurveTo(20, 5, 40, 1); g.stroke(); var C = ['#c8202c', '#f3efe2', '#e8c22a', '#2a62d0', '#1fe07a', '#ff2e88']; for (var i = 0; i < 6; i++) { var x = 3 + i * 6, y = 2 + Math.round(Math.sin(i / 5 * Math.PI) * 2); g.fillStyle = C[(i + v) % C.length]; g.beginPath(); g.moveTo(x, y); g.lineTo(x + 4, y); g.lineTo(x + 2, y + 5); g.fill(); } return anchor(c, 20, 9, 0, 0); }
  function letreroFeria(txt) {
    var w = Math.max(96, (M.measure ? M.measure(txt) : txt.length * 4) + 20), h = 44, c = mk(w, h), g = c.getContext('2d');
    R(g, 6, 12, 3, 31, K); R(g, w - 9, 12, 3, 31, K); R(g, 7, 12, 1, 30, '#8a6a4a'); R(g, w - 8, 12, 1, 30, '#8a6a4a');
    O(g, 2, 2, w - 4, 12, '#2f7a3f'); R(g, 3, 3, w - 6, 1, '#4f9a5f'); sign(g, txt, w / 2, 5, '#ffe9a0');
    return anchor(c, w >> 1, h - 1, 0, 0);
  }
  // bicicleta estacionada (de costado, con su pata) y carrito de compras: se agarran y se tiran (tirables.js)
  function bici(v) {
    var w = 30, h = 20, c = mk(w, h), g = c.getContext('2d'), col = ['#c4202c', '#2a62d0', '#1fa05a'][v % 3];
    [[7, 13], [23, 13]].forEach(function (q) { g.strokeStyle = K; g.lineWidth = 3; g.beginPath(); g.arc(q[0], q[1], 5.5, 0, 6.283); g.stroke(); g.strokeStyle = '#4a4a52'; g.lineWidth = 1; g.beginPath(); g.arc(q[0], q[1], 5.5, 0, 6.283); g.stroke(); R(g, q[0], q[1], 1, 1, '#8a8a92'); });
    g.strokeStyle = K; g.lineWidth = 3; g.beginPath(); g.moveTo(7, 13); g.lineTo(13, 7); g.lineTo(21, 7); g.lineTo(23, 13); g.moveTo(13, 7); g.lineTo(15, 13); g.lineTo(7, 13); g.moveTo(15, 13); g.lineTo(21, 7); g.stroke();
    g.strokeStyle = col; g.lineWidth = 1; g.beginPath(); g.moveTo(7, 13); g.lineTo(13, 7); g.lineTo(21, 7); g.lineTo(23, 13); g.moveTo(13, 7); g.lineTo(15, 13); g.lineTo(7, 13); g.moveTo(15, 13); g.lineTo(21, 7); g.stroke();
    O(g, 10, 4, 5, 2, '#2a2a2e'); R(g, 12, 6, 1, 2, '#8a8a92');                          // asiento
    R(g, 20, 3, 1, 5, K); O(g, 19, 2, 5, 1, '#8a8a92');                                   // timón
    R(g, 14, 14, 1, 5, '#6a6a72');                                                          // pata
    return anchor(c, 15, 19, 22, 5);
  }
  function carrito() {
    var w = 24, h = 22, c = mk(w, h), g = c.getContext('2d');
    R(g, 3, 3, 18, 11, K); R(g, 4, 4, 16, 9, '#c8ccd4');
    for (var x = 5; x < 20; x += 3) R(g, x, 4, 1, 9, '#8a8f98'); for (var y = 6; y < 13; y += 3) R(g, 4, y, 16, 1, '#8a8f98');
    R(g, 4, 4, 16, 1, '#e8ecf0'); R(g, 1, 2, 4, 2, K); R(g, 1, 2, 3, 1, '#c8202c');        // manija roja
    R(g, 5, 14, 15, 2, K); R(g, 6, 14, 13, 1, '#8a8f98');
    [[6, 18], [18, 18]].forEach(function (q) { O(g, q[0] - 1, q[1], 3, 3, '#2a2a2e'); });
    R(g, 7, 15, 1, 3, '#6a6a72'); R(g, 18, 15, 1, 3, '#6a6a72');
    return anchor(c, 12, 21, 16, 5);
  }
  function cruz() { var c = mk(12, 18), g = c.getContext('2d'); O(g, 5, 1, 2, 16, '#f3efe2'); O(g, 2, 5, 8, 2, '#f3efe2'); return anchor(c, 6, 17, 0, 0); }
  function portonCol() {
    var w = 84, h = 40, c = mk(w, h), g = c.getContext('2d');
    O(g, 1, 4, 10, 35, '#c8b48a'); O(g, w - 11, 4, 10, 35, '#c8b48a'); O(g, 1, 1, w - 2, 7, '#6b4a2f'); R(g, 2, 2, w - 4, 1, '#8a6a48');
    sign(g, 'SAN ANTONIO DE PADUA', w / 2, 2, '#f3e6c0');
    var o = anchor(c, w >> 1, h - 1, 0, 0); o.tall = true; return o;
  }

  /* =============================== LOTES =============================== */
  function roof(g, w, top, seed) {
    R(g, 0, 0, w, top, '#8f8a80');
    for (var k = 0; k < Math.floor(w * top / 220); k++) { var hh = hs(seed, k); R(g, hh % Math.max(1, w - 6), (hh >>> 8) % Math.max(1, top - 4), 4, 3, k % 3 ? '#7c776d' : '#a29d93'); }
    if (top > 20 && w > 40) { var tx = 8 + hs(seed, 99) % Math.max(1, w - 30); O(g, tx, 6, 12, 10, '#2a2a2e'); R(g, tx + 1, 6, 10, 2, '#4a4a50'); }   // tanque de agua
    R(g, 0, top - 2, w, 2, '#6a655d'); R(g, 0, top - 1, w, 1, K);
  }
  function windows(g, x0, y0, x1, y1, ww, wh, gx, gy, col, frame, lights, seed) {
    for (var y = y0; y + wh <= y1; y += gy) for (var x = x0; x + ww <= x1; x += gx) {
      R(g, x - 1, y - 1, ww + 2, wh + 2, frame); R(g, x, y, ww, wh, col);
      R(g, x, y, ww, 1, 'rgba(255,255,255,.22)');
      if (lights && hs(seed + x, y) % 3 === 0) lights.push({ x: x + ww / 2, y: y + wh / 2, w: ww, h: wh, kind: 'ventana' });
    }
  }
  var CASA_COL = ['#e8b7a0', '#a9d0c4', '#f0e4c8', '#9db7d6', '#d9a441', '#c9d6a0', '#e8c8d8'];
  function lotCasa(f) {
    var w = (f.c1 - f.c0 + 1) * 16, h = (f.r1 - f.r0 + 1) * 16, c = mk(w, h), g = c.getContext('2d'), face = Math.min(f.face || 5, f.r1 - f.r0 + 1), top = h - face * 16, lights = [];
    roof(g, w, top, f.seed || 1);
    var col = CASA_COL[(f.seed || 0) % CASA_COL.length];
    R(g, 0, top, w, h - top, K); R(g, 1, top + 1, w - 2, h - top - 1, col);
    R(g, 1, top + 1, w - 2, 3, shade(col, 0.8));
    var floors = Math.max(1, Math.floor((h - top) / 26));
    for (var fl = 0; fl < floors; fl++) {
      var y = top + 8 + fl * 26;
      if (y + 14 > h - 4) break;
      windows(g, 6, y, w - 6, y + 12, 10, 10, 18, 26, '#4a5a6a', '#f3efe2', lights, f.seed);
      R(g, 1, y + 15, w - 2, 1, shade(col, 0.75));
    }
    O(g, Math.floor(w / 2) - 6, h - 20, 12, 19, '#5b3a29'); R(g, Math.floor(w / 2), h - 20, 1, 19, '#3a2418');   // puerta
    for (var x = 2; x < w - 2; x += 3) R(g, x, h - 3, 1, 2, 'rgba(0,0,0,.18)');
    if (f.name) { O(g, 6, top + 2, w - 12, 8, '#1c1a22'); sign(g, f.name, w / 2, top + 3, '#f2d480'); }
    return { canvas: c, lights: lights, face: face };
  }
  function lotColegio(f) {
    var w = (f.c1 - f.c0 + 1) * 16, h = (f.r1 - f.r0 + 1) * 16, c = mk(w, h), g = c.getContext('2d'), face = Math.min(f.face || 7, f.r1 - f.r0 + 1), top = h - face * 16, lights = [];
    roof(g, w, top, f.seed || 3);
    R(g, 0, top, w, h - top, K); R(g, 1, top + 1, w - 2, h - top - 1, '#efe2c4');
    R(g, 1, top + 1, w - 2, 4, '#6b4a2f'); R(g, 1, top + 5, w - 2, 1, '#8a6a48');   // cornisa marrón franciscana
    var fl = Math.max(1, Math.floor((h - top - 12) / 30));
    for (var i = 0; i < fl; i++) {
      var y = top + 12 + i * 30;
      windows(g, 8, y, w - 8, y + 14, 14, 14, 22, 30, '#6a8aa0', '#6b4a2f', lights, f.seed);
      R(g, 1, y + 19, w - 2, 2, '#d8c8a2');   // pasillo / baranda
      for (var x = 4; x < w - 4; x += 5) R(g, x, y + 17, 1, 2, '#8a6a48');
    }
    // zócalo y puertas de aula
    R(g, 1, h - 10, w - 2, 9, '#b8a07a');
    for (x = 18; x < w - 20; x += 48) { O(g, x, h - 22, 12, 21, '#6b4a2f'); R(g, x + 2, h - 19, 8, 6, '#8aa8c0'); }
    if (f.name) { var sw = (M.measure ? M.measure(f.name) : 100) + 10; O(g, Math.round(w / 2 - sw / 2), top + 6, sw, 9, '#6b4a2f'); sign(g, f.name, w / 2, top + 8, '#f3e6c0'); }
    if (f.escudo) { O(g, 10, top + 7, 8, 9, '#6b4a2f'); R(g, 13, top + 8, 2, 7, '#f3e6c0'); R(g, 11, top + 10, 6, 2, '#f3e6c0'); }
    return { canvas: c, lights: lights, face: face };
  }
  function lotCapilla(f) {
    var w = (f.c1 - f.c0 + 1) * 16, h = (f.r1 - f.r0 + 1) * 16, c = mk(w, h), g = c.getContext('2d'), face = Math.min(f.face || 7, f.r1 - f.r0 + 1), top = h - face * 16, lights = [];
    roof(g, w, Math.max(4, top), f.seed || 5);
    var cx = w >> 1;
    // frontón triangular
    g.fillStyle = K; g.beginPath(); g.moveTo(cx, top - 6); g.lineTo(w - 1, top + 24); g.lineTo(1, top + 24); g.fill();
    g.fillStyle = '#efe2c4'; g.beginPath(); g.moveTo(cx, top - 4); g.lineTo(w - 3, top + 23); g.lineTo(3, top + 23); g.fill();
    O(g, cx - 1, top - 16, 2, 11, '#f3efe2'); O(g, cx - 4, top - 13, 8, 2, '#f3efe2');   // cruz
    R(g, 1, top + 23, w - 2, h - top - 23, K); R(g, 2, top + 24, w - 4, h - top - 25, '#e6d6b2');
    g.fillStyle = K; g.beginPath(); g.arc(cx, top + 14, 6, 0, 6.283); g.fill(); g.fillStyle = '#c8a040'; g.beginPath(); g.arc(cx, top + 14, 5, 0, 6.283); g.fill();   // rosetón
    R(g, cx - 1, top + 9, 2, 10, '#8a2a2a'); R(g, cx - 5, top + 13, 10, 2, '#8a2a2a');
    O(g, cx - 9, h - 34, 18, 33, '#5b3a29'); g.fillStyle = '#5b3a29'; g.beginPath(); g.arc(cx, h - 34, 9, Math.PI, 0); g.fill(); R(g, cx, h - 40, 1, 39, '#3a2418');
    windows(g, 6, top + 34, cx - 14, h - 20, 6, 14, 12, 40, '#c8a040', '#6b4a2f', lights, f.seed);
    windows(g, cx + 16, top + 34, w - 6, h - 20, 6, 14, 12, 40, '#c8a040', '#6b4a2f', lights, f.seed);
    if (f.name) { sign(g, f.name, cx, h - 46, '#6b4a2f'); }
    lights.push({ x: cx, y: top + 14, w: 8, h: 8, kind: 'ventana' });
    return { canvas: c, lights: lights, face: face };
  }
  // la torre de la Residencial San Felipe: concreto, franjas de ventanas corridas, balcones, núcleo de escaleras
  function lotTorre(f) {
    var w = (f.c1 - f.c0 + 1) * 16, h = (f.r1 - f.r0 + 1) * 16, c = mk(w, h), g = c.getContext('2d'), face = f.r1 - f.r0 + 1, lights = [];
    var top = 6;
    R(g, 0, 0, w, top, '#6a655d'); R(g, 4, 0, w - 8, top - 2, '#8f8a80');
    R(g, 0, top, w, h - top, K); R(g, 1, top + 1, w - 2, h - top - 1, '#d4d0c6');
    R(g, 1, top + 1, 6, h - top - 1, '#bcb8ae'); R(g, w - 7, top + 1, 6, h - top - 1, '#c4c0b6');
    var floors = f.floors || 15, fh = Math.floor((h - top - 22) / floors), core = Math.floor(w / 2) - 7;
    for (var i = 0; i < floors; i++) {
      var y = top + 4 + i * fh;
      R(g, 7, y + fh - 2, w - 14, 2, '#a8a49a');                       // losa de piso
      for (var x = 9; x < w - 12; x += 8) {
        if (x > core - 4 && x < core + 14) continue;
        var lit = hs(f.seed + i, x) % 4 === 0;
        R(g, x, y + 1, 6, fh - 4, lit ? '#6a7a8a' : '#4a5a6a'); R(g, x, y + 1, 6, 1, 'rgba(255,255,255,.2)');
        if (lit) lights.push({ x: x + 3, y: y + fh / 2, w: 6, h: fh - 4, kind: 'ventana' });
      }
      if (i % 3 === 1) { R(g, 8, y + fh - 4, w - 16, 2, '#e8e4da'); for (x = 9; x < w - 9; x += 3) R(g, x, y + fh - 6, 1, 2, '#8a867c'); }   // balcón corrido
    }
    R(g, core, top + 2, 14, h - top - 22, '#bab6ac'); for (var yy = top + 6; yy < h - 24; yy += 6) R(g, core + 3, yy, 8, 3, '#8a96a2');   // escalera vidriada
    R(g, 1, h - 20, w - 2, 19, '#8a867c'); for (x = 6; x < w - 6; x += 12) R(g, x, h - 20, 4, 19, '#6a665c');   // pilotes del primer piso
    O(g, core - 2, h - 18, 18, 17, '#3a3a40'); R(g, core, h - 16, 14, 2, '#8a96a2');
    if (f.name) { O(g, core - 18, h - 30, 50, 8, '#3e5a72'); sign(g, f.name, core + 7, h - 29, '#f3efe2'); }
    return { canvas: c, lights: lights, face: face };
  }
  function lotBloque(f) {
    var w = (f.c1 - f.c0 + 1) * 16, h = (f.r1 - f.r0 + 1) * 16, c = mk(w, h), g = c.getContext('2d'), face = Math.min(f.face || 6, f.r1 - f.r0 + 1), top = h - face * 16, lights = [];
    roof(g, w, top, f.seed || 9);
    var col = ['#c9b89a', '#b8a888', '#d0c0a0'][(f.seed || 0) % 3];
    R(g, 0, top, w, h - top, K); R(g, 1, top + 1, w - 2, h - top - 1, col);
    var floors = 4, fh = Math.floor((h - top - 6) / floors);
    for (var i = 0; i < floors; i++) {
      var y = top + 3 + i * fh;
      windows(g, 6, y + 2, w - 6, y + fh - 3, 12, fh - 7, 18, fh, '#4a5a6a', '#eae4d4', lights, f.seed + i);
      R(g, 1, y + fh - 1, w - 2, 1, shade(col, 0.8));
    }
    for (var x = 30; x < w - 16; x += 64) { O(g, x, h - 16, 10, 15, '#3a3a40'); }
    return { canvas: c, lights: lights, face: face };
  }
  function lotClinica(f) {
    var w = (f.c1 - f.c0 + 1) * 16, h = (f.r1 - f.r0 + 1) * 16, c = mk(w, h), g = c.getContext('2d'), face = Math.min(f.face || 12, f.r1 - f.r0 + 1), top = h - face * 16, lights = [];
    roof(g, w, Math.max(6, top), f.seed || 11);
    R(g, 0, top, w, h - top, K); R(g, 1, top + 1, w - 2, h - top - 1, '#eef1f2');
    // franjas de vidrio azul (muro cortina) y columnas blancas
    var floors = 7, fh = Math.floor((h - top - 40) / floors);
    for (var i = 0; i < floors; i++) {
      var y = top + 22 + i * fh;
      R(g, 4, y, w - 8, fh - 4, '#3f7fa8'); R(g, 4, y, w - 8, 1, '#8ac0e0');
      for (var x = 4; x < w - 4; x += 14) { R(g, x, y, 1, fh - 4, '#2a5a7a'); if (hs(f.seed + i, x) % 3 === 0) lights.push({ x: x + 7, y: y + fh / 2, w: 12, h: fh - 4, kind: 'ventana', col: '#cfefff' }); }
      R(g, 4, y + fh - 4, w - 8, 3, '#dfe4e6');
    }
    for (x = 40; x < w - 40; x += 80) R(g, x, top + 20, 6, h - top - 40, '#f6f8f8');
    // letrero
    var nm = f.name || brand('clinica'), sw = (M.measure ? M.measure(nm) : 90) + 14;
    O(g, Math.round(w / 2 - sw / 2), top + 6, sw, 11, '#1f5f8a'); sign(g, nm, w / 2, top + 9, '#ffffff');
    O(g, 14, top + 6, 11, 11, '#ffffff'); R(g, 18, top + 8, 3, 7, '#1f5f8a'); R(g, 16, top + 10, 7, 3, '#1f5f8a');
    // planta baja: hall vidriado y EMERGENCIA
    R(g, 1, h - 20, w - 2, 19, '#c8d0d4');
    O(g, 20, h - 18, 60, 17, '#5a9ac0'); for (x = 22; x < 80; x += 10) R(g, x, h - 18, 1, 17, '#2a5a7a');
    O(g, w - 96, h - 19, 76, 18, '#c8202c'); sign(g, 'EMERGENCIA', w - 58, h - 14, '#ffffff');
    // sin luces 'local' en la planta baja: de noche el motor llena ese rectángulo de brillo y borraba el letrero EMERGENCIA y el hall (se veían cajas blancas)
    return { canvas: c, lights: lights, face: face };
  }
  var TIENDA_TXT = ['BODEGA', 'POLLERÍA', 'LIBRERÍA', 'BAZAR', 'FARMACIA', 'CEVICHERÍA', 'PANADERÍA', 'FOTOCOPIAS'];
  var TIENDA_COL = ['#c8402c', '#e8c22a', '#2a62d0', '#2f7a3f', '#ff2e88', '#f08a1c', '#8a5a34', '#5a3a6a'];
  function lotTiendas(f) {
    var w = (f.c1 - f.c0 + 1) * 16, h = (f.r1 - f.r0 + 1) * 16, base = lotCasa(f), g = base.canvas.getContext('2d');
    var n = Math.max(1, Math.floor(w / 48)), sw = Math.floor(w / n);
    for (var i = 0; i < n; i++) {
      var k = (f.seed + i) % TIENDA_TXT.length, x = i * sw;
      O(g, x + 3, h - 28, sw - 6, 7, TIENDA_COL[k]); sign(g, TIENDA_TXT[k], x + sw / 2, h - 27, '#fff8e0');
      R(g, x + 6, h - 19, sw - 12, 18, '#3a3a40'); for (var y = h - 18; y < h - 1; y += 3) R(g, x + 6, y, sw - 12, 1, '#5a5a62');   // persiana
    }
    return base;
  }

  /* =============================== PERSONAS =============================== */
  // figura 16×28 (antes del contorno): {skin, hair, top, bottom, extra}
  var NPC = {
    fray: { skin: '#c89070', hair: '#8a8a8a', top: '#6b4a2f', bottom: '#6b4a2f', robe: true, cord: '#f3efe2' },
    etelvina: { skin: '#a8724e', hair: '#1c1a22', top: '#c4202c', bottom: '#2a2a40', apron: '#4fa0d8', trenzas: true },
    pancho: { skin: '#b07a52', hair: '#3a2a22', top: '#5a6a3a', bottom: '#3a3a48', cap: '#c8402c' },
    aurelio: { skin: '#c08a68', hair: '#d8d8d8', top: '#d8c8a0', bottom: '#5a4a3a', hat: '#6a5a4a', baston: true },
    gladys: { skin: '#b8805e', hair: '#5a3a2a', top: '#8a4a8a', bottom: '#3a3a48', apron: '#e8e0c8' },
    marisol: { skin: '#b8805e', hair: '#1c1a22', top: '#f3f6f8', bottom: '#f3f6f8', robe: true, cap: '#8ac8e8', nurse: true }
  };
  function figure(o, f, big) {
    var c = mk(16, 28), g = c.getContext('2d'), b = f % 2;
    // piernas
    if (!o.robe) { R(g, 5, 19, 2, 8, o.bottom); R(g, 9, 19, 2, 8, o.bottom); R(g, 5, 26, 2, 1, '#2a2228'); R(g, 9, 26, 2, 1, '#2a2228'); }
    // cuerpo
    if (o.robe) { R(g, 4, 11, 8, 16, o.top); R(g, 3, 22, 10, 5, o.top); R(g, 4, 11, 8, 1, shade(o.top.length === 7 ? o.top : '#6b4a2f', 1.2)); }
    else R(g, 4, 11, 8, 9, o.top);
    if (o.apron) R(g, 5, 14, 6, 7, o.apron);
    if (o.cord) { R(g, 4, 17, 8, 1, o.cord); R(g, 6, 18, 1, 5, o.cord); }
    if (o.nurse) { R(g, 7, 13, 2, 4, '#c8202c'); R(g, 6, 14, 4, 2, '#c8202c'); }
    // brazos (se mueven un poco al hablar)
    R(g, 2, 12, 2, 7 - b, o.top); R(g, 12, 12, 2, 7 - (1 - b), o.top); R(g, 2, 19 - b, 2, 1, o.skin); R(g, 12, 18 + b, 2, 1, o.skin);
    // cabeza
    R(g, 5, 3, 6, 7, o.skin); R(g, 5, 2, 6, 2, o.hair); R(g, 4, 3, 1, 4, o.hair); R(g, 11, 3, 1, 4, o.hair);
    if (o.robe && !o.nurse) { R(g, 3, 8, 10, 3, o.top); }   // capucha caída
    R(g, 6, 6, 1, 1, '#1c1a22'); R(g, 9, 6, 1, 1, '#1c1a22'); R(g, 7, 8, 2, 1, b ? '#7a3a3a' : '#9a5a4a');
    if (o.trenzas) { R(g, 4, 6, 1, 7, o.hair); R(g, 11, 6, 1, 7, o.hair); }
    if (o.cap) { R(g, 5, 1, 6, 2, o.cap); if (!o.nurse) R(g, 9, 2, 4, 1, o.cap); }
    if (o.hat) { R(g, 3, 2, 10, 1, o.hat); R(g, 5, 0, 6, 2, o.hat); }
    if (o.baston) R(g, 14, 14, 1, 13, '#6a4a2a');
    var out = outlined(c); out.ax = 9; out.ay = 28; return out;
  }
  var npcCache = {};
  function npc(id, f) { var k = id + '|' + (f | 0); if (npcCache[k]) return npcCache[k]; var o = NPC[id] || NPC.pancho; return (npcCache[k] = figure(o, f | 0)); }

  /* =============================== KIT DE JEFES =============================== */
  // Un solo pintor y dos resoluciones: el pintor dibuja en px lógicos y se corre con s = 1 (lienzo del juego) y con s = 2
  // (la versión HD de ACH.hd, V015-HD.md). Lo que va en medio píxel (p.d, o lo que se dibuja solo si p.hi) solo se ve en HD.
  function Pen(w, h, s) {
    var c = mk(w * s, h * s), g = c.getContext('2d'), p = { c: c, g: g, s: s, hi: s > 1, w: w, h: h };
    function X(v) { return Math.round(v * s); }
    p.r = function (x, y, ww, hh, col) { var x0 = X(x), y0 = X(y), x1 = X(x + ww), y1 = X(y + hh); if (x1 <= x0) x1 = x0 + 1; if (y1 <= y0) y1 = y0 + 1; g.fillStyle = col; g.fillRect(x0, y0, x1 - x0, y1 - y0); };
    p.d = function (x, y, col) { g.fillStyle = col; g.fillRect(Math.floor(x * s + 1e-6), Math.floor(y * s + 1e-6), 1, 1); };
    // filas de px de dispositivo entre y0 e y1; bordes izquierdo/derecho como función de t (0 arriba, 1 abajo)
    p.rows = function (y0, y1, fl, fr, col) { g.fillStyle = col; var a = X(y0), b = X(y1); for (var yy = a; yy < b; yy++) { var t = (yy + 0.5 - a) / Math.max(1, b - a), l = X(fl(t)), r = X(fr(t)); if (r > l) g.fillRect(l, yy, r - l, 1); } };
    p.trap = function (y0, y1, l0, r0, l1, r1, col) { p.rows(y0, y1, function (t) { return l0 + (l1 - l0) * t; }, function (t) { return r0 + (r1 - r0) * t; }, col); };
    p.e = function (cx, cy, rx, ry, col) { g.fillStyle = col; var a = Math.floor((cy - ry) * s), b = Math.ceil((cy + ry) * s); for (var yy = a; yy < b; yy++) { var dy = (yy + 0.5 - cy * s) / (ry * s); if (dy <= -1 || dy >= 1) continue; var hw = rx * s * Math.sqrt(1 - dy * dy), l = Math.round(cx * s - hw), r = Math.round(cx * s + hw); if (r > l) g.fillRect(l, yy, r - l, 1); } };
    p.ln = function (x0, y0, x1, y1, col, th) { var t2 = Math.max(1, Math.round((th || 1) * s)), n = Math.max(1, Math.ceil(Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0)) * s)); g.fillStyle = col; for (var i = 0; i <= n; i++) { var k = i / n; g.fillRect(Math.floor((x0 + (x1 - x0) * k) * s - (t2 - 1) / 2), Math.floor((y0 + (y1 - y0) * k) * s - (t2 - 1) / 2), t2, t2); } };
    // tramado de un color sobre la mitad de los px de dispositivo de un rectángulo (en 1× queda un damero de px lógicos)
    p.dith = function (x, y, ww, hh, col, ph) { g.fillStyle = col; for (var yy = X(y); yy < X(y + hh); yy++) for (var xx = X(x); xx < X(x + ww); xx++) if (((xx + yy + (ph | 0)) & 1) === 0) g.fillRect(xx, yy, 1, 1); };
    // ojo de zombie: cuenca, blanco lechoso, iris y (en HD) pupila, brillo y venitas
    p.eye = function (cx, cy, iris, o) {
      o = o || {}; var lk = o.look || 0;
      if (o.closed) { p.r(cx - 2, cy, 4, 1, o.lash || '#3a2a30'); if (p.hi) { p.d(cx - 2.5, cy - 0.5, o.lash || '#3a2a30'); p.d(cx + 2, cy - 0.5, o.lash || '#3a2a30'); } return; }
      if (o.socket) p.e(cx, cy + 0.2, 2.9, 2, o.socket);
      p.r(cx - 2, cy - 1, 4, 2, '#e6e2c6');
      p.r(cx - 1 + lk, cy - 1, 2, 2, iris);
      if (p.hi) {
        p.d(cx - 2, cy + 0.5, '#c4c0a0'); p.d(cx + 1.5, cy + 0.5, '#c4c0a0');
        p.d(cx - 0.5 + lk, cy - 0.5, '#3a1418'); p.d(cx + lk, cy - 0.5, '#3a1418'); p.d(cx - 0.5 + lk, cy, '#3a1418'); p.d(cx + lk, cy, '#5a1a1c');
        p.d(cx - 1 + lk, cy - 1, '#fff6e0');
        if (o.vein) { p.d(cx - 2, cy - 0.5, '#d07a70'); p.d(cx + 1.5, cy, '#d07a70'); }
      }
    };
    return p;
  }
  // contorno de 1 px lógico (s px de dispositivo) alrededor de lo dibujado; el lienzo crece 1 px lógico por lado
  function outlinedS(src, s) {
    var w = src.width + 2 * s, h = src.height + 2 * s, c = mk(w, h), g = c.getContext('2d'), sh = mk(src.width, src.height), sg = sh.getContext('2d');
    sg.drawImage(src, 0, 0); sg.globalCompositeOperation = 'source-in'; R(sg, 0, 0, sh.width, sh.height, K);
    for (var d = 1; d <= s; d++) [[s - d, s], [s + d, s], [s, s - d], [s, s + d]].forEach(function (o) { g.drawImage(sh, o[0], o[1]); });
    g.drawImage(src, s, s);
    return c;
  }
  // familia HD «jefe.kit.*»: la versión HD es la que el mismo pintor dibujó con s = 2 (lienzo.__hi)
  var kitFam = false;
  function kitFamily() {
    var HD = ACH.hd; if (kitFam || !HD || typeof HD.family !== 'function') return;
    kitFam = true;
    HD.family('jefe-kit', { match: function (k) { return /^jefe\.kit\./.test(k); }, paint: function (tk, c1) {
      var hi = c1 && c1.__hi; if (!hi || hi.width !== tk.W || hi.height !== tk.H) return;
      var id = hi.getContext('2d').getImageData(0, 0, tk.W, tk.H); tk.d.set(new Uint32Array(id.data.buffer));
    } });
  }
  // hornea una pose: lienzo 1× con contorno (ax, ay) + su HD en .__hi, marcado para ACH.hd
  function bakeKit(key, w, h, ax, ay, paint) {
    var p1 = Pen(w, h, 1), p2 = Pen(w, h, 2);
    paint(p1); paint(p2);
    var lo = outlinedS(p1.c, 1), hi = outlinedS(p2.c, 2);
    lo.ax = ax; lo.ay = ay; lo.__hi = hi;
    kitFamily();
    try { if (ACH.hd && ACH.hd.tag) ACH.hd.tag(lo, 'jefe.kit.' + key); } catch (e) { /* sin HD */ }
    return lo;
  }
  M.kit = { Pen: Pen, bake: bakeKit, outlinedS: outlinedS };

  /* =============================== JEFES =============================== */
  // paletas [luz, medio, sombra, hondo]
  var ZSK = ['#a9c294', '#86a67a', '#64825f', '#4a6250'];
  var HAIRK = ['#56526a', '#33303e'];
  // Doña Caserita, la Reina de la Feria (44×58): sombrero de paja, trenzas, chompa roja, mandil a cuadros con el sencillo,
  // pollera con basta bordada, la balanza en una mano y una mandarina gigante en la otra
  function caseritaP(p, pose, f) {
    var wind = pose === 'wind', b = (f === 1 || f === 2) ? 1 : 0, sw = f === 1 ? 0.5 : f === 3 ? -0.5 : 0;
    var RED = ['#e65a4e', '#c4202c', '#8e1622', '#64101c'], PK = ['#ee5a92', '#c8306a', '#8e1e4c'], ST = ['#f6e8b8', '#dcc68a', '#b49a5c'];
    var BL = ['#b0dcf6', '#7ab8e4', '#4a8ac4', '#2e64a0'], MET = ['#e4e8ee', '#a8aeb8', '#6a707c'], GOLD = ['#ffe08a', '#e8b83c', '#a87a1c'];
    var SKY = ZSK, i, x, y;
    // piernas y ojotas
    [14, 24].forEach(function (lx) { p.r(lx, 49, 6, 7, SKY[2]); p.r(lx, 49, 2, 7, SKY[1]); p.r(lx - 1, 55, 8, 2, '#5a4434'); if (p.hi) { p.r(lx + 1, 54.5, 4, 0.5, '#8a6a4a'); p.d(lx + 2.5, 55, '#8a6a4a'); } });
    // pollera (trapecio) con tablas
    p.trap(33 + b, 51, 9, 35, 4, 40, PK[1]);
    p.trap(33 + b, 51, 29, 35, 33, 40, PK[2]);
    p.trap(33 + b, 51, 9, 12, 4, 7.5, PK[0]);
    for (i = 0; i < 5; i++) { x = 13 + i * 4.5; p.ln(x, 35 + b, x - 2 + i, 48, PK[2], 1); if (p.hi) p.ln(x + 0.5, 35 + b, x - 1.5 + i, 48, PK[0], 0.5); }
    // basta bordada (zigzag de colores sobre franja oscura)
    p.trap(47, 51, 4.6, 39.4, 4, 40, '#3a1a40');
    var ZZ = ['#ffe500', '#1fe07a', '#3ad6ff', '#ff8a1c', '#ff2e88'];
    for (x = 5; x < 39; x += 2) { var zc = ZZ[((x - 5) / 2 | 0) % ZZ.length]; p.r(x, 48, 1, 1, zc); p.r(x + 1, 49, 1, 1, zc); if (p.hi) { p.d(x + 0.5, 48.5, zc); p.d(x + 1.5, 49.5, zc); } }
    p.r(4, 50.5, 36, 0.5, '#5a2a5a');
    // chompa (torso) con hombros redondos
    p.r(9, 23 + b, 26, 13, RED[1]); p.e(11, 26 + b, 3.5, 3.5, RED[1]); p.e(33, 26 + b, 3.5, 3.5, RED[1]);
    p.r(29, 25 + b, 6, 11, RED[2]); p.r(10, 23 + b, 10, 1, RED[0]); p.r(9, 25 + b, 1, 9, RED[0]);
    if (p.hi) p.dith(26, 25 + b, 3, 11, RED[2]);
    // cuello de encaje
    p.r(16, 22 + b, 12, 2, '#f3efe2'); if (p.hi) for (x = 16; x < 28; x += 1) p.d(x + 0.5, 24 + b, (x & 1) ? '#f3efe2' : '#c8c0b0');
    // mandil a cuadros (vichy)
    var ay0 = 26 + b, ay1 = 48;
    p.r(13, ay0, 18, ay1 - ay0, BL[1]);
    for (x = 14; x < 31; x += 3) p.r(x, ay0, 1, ay1 - ay0, BL[2]);
    for (y = ay0 + 1; y < ay1; y += 3) p.r(13, y, 18, 1, BL[2]);
    for (x = 14; x < 31; x += 3) for (y = ay0 + 1; y < ay1; y += 3) p.r(x, y, 1, 1, BL[3]);
    p.r(13, ay0, 18, 1, BL[0]); p.r(13, ay0, 1, ay1 - ay0, BL[0]);
    p.dith(27, ay0 + 1, 4, ay1 - ay0 - 1, BL[3], 1);
    p.r(13, ay1 - 1, 18, 1, BL[3]);
    if (p.hi) for (x = 13.5; x < 31; x += 1.5) p.d(x, ay1 - 0.5, '#f3efe2');   // ribete
    // tiras del mandil y el bolsillo con el sencillo
    p.r(9, 28 + b, 4, 1, '#f3efe2'); p.r(31, 28 + b, 4, 1, '#f3efe2');
    p.r(15, 37 + b, 8, 6, BL[2]); p.r(15, 37 + b, 8, 1, BL[3]);
    p.r(16, 36 + b, 2, 2, GOLD[1]); p.r(19, 35.5 + b, 2, 2, MET[1]); if (p.hi) { p.d(16, 36 + b, GOLD[0]); p.d(19, 35.5 + b, MET[0]); p.d(21, 36.5 + b, '#5ac85a'); p.d(21.5, 36 + b, '#5ac85a'); }
    // brazos
    var hl, hr;
    if (wind) {
      p.ln(9, 25 + b, 6, 12, RED[1], 5); p.ln(8, 25 + b, 5, 13, RED[0], 1);
      p.ln(35, 25 + b, 38, 12, RED[1], 5); p.ln(37, 25 + b, 40, 13, RED[2], 1.5);
      hl = [6, 11]; hr = [38, 11];
    } else {
      p.r(5, 25 + b, 6, 12, RED[1]); p.r(5, 25 + b, 2, 12, RED[0]); p.r(5, 34 + b, 6, 1, RED[2]);
      p.r(33, 25 + b, 6, 12, RED[1]); p.r(36, 25 + b, 3, 12, RED[2]); p.r(33, 34 + b, 6, 1, RED[3]);
      hl = [8, 38 + b]; hr = [36, 38 + b];
    }
    // cabeza
    p.e(22, 15.5, 8.6, 8, SKY[2]); p.e(21.5, 15, 8.2, 7.6, SKY[1]); p.e(19, 12.5, 4, 3, SKY[0]);
    if (p.hi) { p.dith(25, 9, 5, 12, SKY[2], 1); p.d(26.5, 16.5, '#4a5a3a'); p.d(27, 17, '#4a5a3a'); }
    p.r(15, 22, 14, 1, SKY[3]);
    // mejillas chaposas y verruga
    p.dith(14.5, 16.5, 3, 2, '#b08a8a'); p.dith(26.5, 16.5, 3, 2, '#b08a8a');
    // ojos (uno más rojo que otro), cejas
    p.eye(18, 13.5, '#c8202c', { socket: SKY[2], look: wind ? 0 : 0, vein: true }); p.eye(26, 13.5, '#a8202c', { socket: SKY[2], vein: true });
    p.ln(15.5, 11, 20, 11.5, HAIRK[1], 1); p.ln(24, 11.5, 28.5, 11, HAIRK[1], 1);
    if (wind) { p.ln(16, 10.5, 20, 12, HAIRK[1], 1); p.ln(24, 12, 28, 10.5, HAIRK[1], 1); }
    // nariz
    p.r(21, 14.5, 2, 3, SKY[2]); p.r(21, 14.5, 1, 2, SKY[0]); if (p.hi) { p.d(21, 17, SKY[3]); p.d(22.5, 17, SKY[3]); }
    // boca
    if (wind) { p.e(22, 19.5, 4, 2.5, '#3a1a1e'); p.r(19, 17.5, 6, 1, '#efe8cc'); p.r(23, 17.5, 1, 1, GOLD[1]); p.e(22, 21, 2.5, 0.8, '#a04050'); }
    else { p.r(18, 19, 8, 2, '#3a1a1e'); p.r(19, 19, 1, 1, '#efe8cc'); p.r(21, 19, 1, 1, '#efe8cc'); p.r(24, 19, 1, 1, GOLD[1]); if (p.hi) { p.d(18, 18.5, SKY[3]); p.d(25.5, 18.5, SKY[3]); p.r(19, 20.5, 6, 0.5, '#5a2a30'); } }
    // pelo y trenzas (con lazos fucsia)
    p.r(13, 8, 4, 9, HAIRK[1]); p.r(27, 8, 4, 9, HAIRK[1]); p.r(13.5, 8, 1, 6, HAIRK[0]);
    [[10.5, -1], [30.5, 1]].forEach(function (q) {
      var bx = q[0], dx = sw * q[1];
      p.r(bx, 14, 3, 10, HAIRK[1]); p.r(bx + dx * 0.5, 24, 3, 5 + b, HAIRK[1]);
      for (y = 15; y < 28 + b; y += 3) { var ox = y > 24 ? dx * 0.5 : 0; p.r(bx + ox, y, 2, 1, HAIRK[0]); if (p.hi) p.d(bx + ox + 2, y + 1, HAIRK[0]); }
      p.r(bx - 0.5 + dx * 0.5, 28 + b, 4, 2, '#ff2e88'); p.r(bx + dx * 0.5, 30 + b, 1, 2, '#ff2e88'); p.r(bx + 2 + dx * 0.5, 30 + b, 1, 2, '#d0206a'); if (p.hi) p.d(bx + dx * 0.5, 28 + b, '#ff9ac8');
    });
    // sombrero de paja con cinta y flor
    p.e(22, 7.3, 17, 3.2, ST[2]); p.e(22, 6.6, 16.6, 2.8, ST[1]); p.r(9, 5, 9, 1, ST[0]);
    p.r(14, 0, 16, 6, ST[1]); p.e(22, 1.2, 8, 1.6, ST[1]); p.r(26, 0.5, 4, 5.5, ST[2]); p.r(14, 0.5, 2, 5, ST[0]);
    if (p.hi) { for (y = 1; y < 4; y += 1) for (x = 15; x < 29; x += 2) p.d(x + (y & 1), y, ST[2]); for (x = 7; x < 37; x += 2) p.d(x, 7.5, ST[2]); }
    p.r(14, 3.5, 16, 2, '#2e2630');
    p.e(17.5, 4.5, 1.8, 1.8, '#ff2e88'); p.d(17.3, 4.3, '#ffe500'); if (p.hi) { p.d(16.2, 3.4, '#ff8ac0'); p.d(19, 3.8, '#3e8a3a'); p.d(19.5, 4.3, '#3e8a3a'); }
    // la balanza (en la mano izquierda) y la mandarina gigante (en la derecha)
    var bx0 = hl[0], by0 = hl[1];
    var bw = wind ? 7 : 6, bd = wind ? 4 : 2;
    p.r(bx0 - 0.5, by0 + 1, 1, bd, MET[2]);
    p.r(bx0 - bw, by0 + bd + 1, bw * 2, 1.5, MET[1]); p.r(bx0 - bw, by0 + bd + 1, bw * 2, 0.5, MET[0]); p.e(bx0, by0 + bd + 1.6, 1.3, 1.3, GOLD[1]);
    p.r(bx0 - 0.5, by0 + bd - 1, 1, 2, MET[2]); p.ln(bx0, by0 + bd - 1, bx0 + 1, by0 + bd + 1, '#2e2a36', 0.5);
    [-bw + 1, bw - 1].forEach(function (o) { var px = bx0 + o, py = by0 + bd + 6; p.ln(px - 2.5, py, px, py - 4, MET[2], 0.5); p.ln(px + 2.5, py, px, py - 4, MET[2], 0.5); p.e(px, py + 0.6, 3.4, 1.5, '#5a606c'); p.e(px, py + 0.2, 3.2, 1.1, MET[0]); if (p.hi) p.r(px - 2, py - 0.5, 2, 0.5, '#ffffff'); });
    p.e(hl[0], hl[1], 2.6, 2.4, SKY[1]); p.r(hl[0] - 2, hl[1] - 0.5, 2, 1, SKY[0]);
    var mx = hr[0] + (wind ? 0 : 1), my = hr[1] + (wind ? -4 : 1);
    p.e(mx, my, 5, 4.6, '#c05a10'); p.e(mx - 0.4, my - 0.4, 4.4, 4.1, '#f08a1c'); p.e(mx - 1.8, my - 1.8, 1.6, 1.1, '#ffc070');
    if (p.hi) { p.dith(mx - 3, my - 2, 6, 5, '#e07a14'); p.d(mx - 2.5, my - 2.5, '#fff0d0'); }
    p.r(mx - 0.5, my - 6, 1, 2, '#5a3a1a'); p.e(mx + 1.8, my - 5, 2, 1, '#3e8a3a'); if (p.hi) p.ln(mx + 0.5, my - 5, mx + 3, my - 5, '#2a6a2a', 0.5);
    p.e(hr[0] - (wind ? 0 : 2), hr[1] + (wind ? 2 : 0), 2.4, 2.2, SKY[1]); p.r(hr[0] - (wind ? 1 : 3), hr[1] + (wind ? 1.5 : -0.5), 2, 1, SKY[0]);
  }
  function caserita(pose, f) { return bakeKit('caserita.' + pose + '.' + (f | 0), 44, 58, 23, 58, function (p) { caseritaP(p, pose, f | 0); }); }
  // el Dr. Guardia, jefe de guardia (44×60): bata blanca abierta con manchas, ambo turquesa, mascarilla, lentes, estetoscopio,
  // fotocheck, guantes de nitrilo, el portapapeles en una mano y una jeringa enorme en la otra
  function guardiaP(p, pose, f) {
    var wind = pose === 'wind', b = (f === 1 || f === 2) ? 1 : 0, x, y;
    var CO = ['#ffffff', '#e6ecf0', '#b4c0ca', '#86929e'], SC = ['#7ad2e0', '#3a9aae', '#256c7c'], PA = ['#4a7a9a', '#2e5272', '#22405a'];
    var GL = ['#a8daf6', '#5aa2d8', '#3a76ae'], MET = ['#eef2f6', '#a8aeb8', '#6a707c'], BLOOD = ['#b02a30', '#7e1a22'], SKY = ZSK;
    // pantalón del ambo y zuecos
    p.r(14, 44, 6, 13, PA[1]); p.r(24, 44, 6, 13, PA[1]); p.r(14, 44, 2, 13, PA[0]); p.r(28, 44, 2, 13, PA[2]);
    p.r(13, 56, 8, 3, '#e8ecef'); p.r(23, 56, 8, 3, '#e8ecef'); p.r(13, 58, 8, 1, '#9aa4ac'); p.r(23, 58, 8, 1, '#9aa4ac');
    if (p.hi) { for (x = 14; x < 20; x += 2) p.d(x, 56.5, '#9aa4ac'); for (x = 24; x < 30; x += 2) p.d(x, 56.5, '#9aa4ac'); }
    // ambo (debajo de la bata)
    p.r(16, 20 + b, 12, 26 - b, SC[1]); p.r(16, 20 + b, 3, 26 - b, SC[0]); p.r(25, 20 + b, 3, 26 - b, SC[2]);
    p.trap(20 + b, 25 + b, 19, 25, 21.5, 22.5, '#b8d8b8'); p.trap(20 + b, 24.5 + b, 19.5, 24.5, 21.7, 22.3, SKY[2]);   // escote en V
    p.r(17, 30 + b, 5, 4, SC[2]); p.r(17, 30 + b, 5, 1, SC[0]);                                                         // bolsillo del ambo
    // bata: dos paneles, solapas, faldón
    p.trap(19 + b, 48, 8, 17, 7, 18, CO[1]); p.trap(19 + b, 48, 27, 36, 26, 37, CO[1]);
    p.trap(19 + b, 48, 8, 10, 7, 9, CO[0]); p.trap(19 + b, 48, 33, 36, 34, 37, CO[2]);
    p.trap(20 + b, 31 + b, 15, 18, 16, 18, CO[2]); p.trap(20 + b, 31 + b, 26, 29, 26, 28, CO[2]);                       // solapas
    p.ln(17.5, 31 + b, 17.5, 47, CO[3], 0.5); p.ln(26.5, 31 + b, 26.5, 47, CO[3], 0.5);
    p.r(7, 47, 11, 1, CO[3]); p.r(26, 47, 11, 1, CO[3]);
    if (p.hi) { p.dith(31, 22 + b, 3, 25, CO[2]); p.ln(12, 40, 12, 47, CO[2], 0.5); p.ln(31, 40, 31, 47, CO[3], 0.5); }
    // bolsillos de la bata: lapiceros y linterna
    p.r(10, 38, 6, 5, CO[2]); p.r(10, 38, 6, 1, CO[3]); p.r(28, 38, 6, 5, CO[2]); p.r(28, 38, 6, 1, CO[3]);
    p.r(11, 35.5, 1, 3, '#2a62d0'); p.r(13, 35, 1, 3.5, '#c8202c'); p.r(29, 36, 1.5, 2.5, '#3a3a44');
    if (p.hi) { p.d(11, 35, '#e8e8f0'); p.d(13, 34.5, '#e8e8f0'); p.d(29.5, 35.5, '#ffe080'); }
    // fotocheck colgando
    p.r(27, 25 + b, 5, 6, '#f6f6f2'); p.r(27, 25 + b, 5, 1.5, '#2a8a5a'); p.r(28, 27 + b, 2, 2, SKY[1]); if (p.hi) { p.r(30.5, 27.5 + b, 1, 0.5, '#8a8a92'); p.r(30.5, 28.5 + b, 1, 0.5, '#8a8a92'); p.r(28, 29.5 + b, 3, 0.5, '#8a8a92'); }
    // manchas (zombie): salpicones en la bata
    p.e(11, 29 + b, 1.6, 1.2, BLOOD[0]); p.r(10, 30 + b, 1, 2, BLOOD[0]); p.e(33, 44, 1.5, 1, BLOOD[1]); p.e(21, 40, 1.2, 0.9, BLOOD[1]);
    if (p.hi) { p.d(12.5, 27.5 + b, BLOOD[0]); p.d(9.5, 32 + b, BLOOD[1]); p.d(34.5, 42.5, BLOOD[0]); }
    // estetoscopio alrededor del cuello
    p.ln(15.5, 20 + b, 14.5, 30 + b, '#3a3a44', 1); p.ln(28.5, 20 + b, 29.5, 27 + b, '#3a3a44', 1);
    p.ln(14.5, 30 + b, 17, 33 + b, '#3a3a44', 1); p.e(18, 33.5 + b, 1.7, 1.7, MET[1]); p.e(17.7, 33.2 + b, 1, 1, MET[0]);
    // brazos (mangas) y manos con guantes
    var hl, hr;
    if (wind) {
      p.ln(9, 22 + b, 2, 25, CO[1], 5); p.ln(9, 21 + b, 2, 23, CO[0], 1.5); p.r(1, 24, 3, 3, CO[2]);
      p.ln(35, 22 + b, 38, 10, CO[1], 5); p.ln(37, 22 + b, 40, 11, CO[2], 1.5);
      hl = [1, 26]; hr = [38, 9];
    } else {
      p.r(4, 21 + b, 6, 17, CO[1]); p.r(4, 21 + b, 2, 17, CO[0]); p.r(4, 36 + b, 6, 1.5, CO[2]);
      p.r(34, 21 + b, 6, 17, CO[1]); p.r(37, 21 + b, 3, 17, CO[2]); p.r(34, 36 + b, 6, 1.5, CO[3]);
      hl = [7, 39 + b]; hr = [37, 37 + b];
    }
    // cabeza: cara verdosa, entradas canosas, orejas
    p.e(13.5, 11, 1.6, 2.4, SKY[2]); p.e(30.5, 11, 1.6, 2.4, SKY[2]);
    p.e(22, 11, 8.3, 8, SKY[2]); p.e(21.5, 10.6, 7.9, 7.6, SKY[1]); p.e(19, 7, 4, 2.6, SKY[0]);
    p.r(15, 18, 14, 1, SKY[3]);
    // pelo canoso peinado para atrás, con entradas
    p.e(22, 4.2, 8.6, 3.6, '#8a8e96'); p.r(13.5, 4, 3, 7, '#8a8e96'); p.r(27.5, 4, 3, 7, '#8a8e96');
    p.e(21.5, 3.6, 7.6, 2.8, '#b4b8c0'); p.e(22, 6.6, 3.5, 1.3, SKY[1]);
    if (p.hi) { for (x = 15; x < 29; x += 2) p.ln(x, 2.2, x + 1, 5, '#8a8e96', 0.5); p.d(19, 2, '#e4e6ea'); p.d(20, 2, '#e4e6ea'); }
    // lentes redondos con brillo; ojos detrás
    p.eye(18, 10, '#c8202c', { socket: SKY[2], vein: true }); p.eye(26, 10, '#c8202c', { socket: SKY[2], vein: true });
    p.ln(14.5, 7.5, 21, 8.5, '#2e2a36', 0.5); p.ln(23, 8.5, 29.5, 7.5, '#2e2a36', 0.5);   // cejas bravas
    if (wind) { p.ln(15, 7, 21, 9, '#2e2a36', 0.5); p.ln(23, 9, 29, 7, '#2e2a36', 0.5); }
    [18, 26].forEach(function (cx) {
      p.r(cx - 3, 8.5, 6, 0.5, '#3a3a44'); p.r(cx - 3, 11.5, 6, 0.5, '#3a3a44'); p.r(cx - 3, 8.5, 0.5, 3.5, '#3a3a44'); p.r(cx + 2.5, 8.5, 0.5, 3.5, '#3a3a44');
      if (!p.hi) { p.r(cx - 3, 9, 6, 1, '#3a3a44'); }
      else { p.d(cx + 1.5, 9, '#ffffff'); p.d(cx + 2, 9.5, '#d8f0ff'); }
    });
    p.r(21, 9, 2, 0.5, '#3a3a44');
    // mascarilla quirúrgica con pliegues y tiras a las orejas
    p.trap(12, 18.5, 14, 30, 15.5, 28.5, '#9ad2e4'); p.r(14, 12, 16, 1, '#c4e8f4');
    p.r(15, 14.5, 14, 0.5, '#76b4c8'); p.r(15, 16.5, 13.5, 0.5, '#76b4c8'); p.trap(12, 18.5, 26, 30, 25.5, 28.5, '#7ec0d4');
    p.ln(14, 12.5, 12.8, 10.5, '#e6f2f6', 0.5); p.ln(30, 12.5, 31.2, 10.5, '#e6f2f6', 0.5);
    if (wind) { p.e(22, 16, 3, 1.6, '#76b4c8'); }                      // la boca grita debajo
    p.e(24, 16.5, 1, 0.7, BLOOD[0]);
    // portapapeles (izquierda)
    var cx0 = hl[0] + (wind ? -1 : -3), cy0 = hl[1] + (wind ? -10 : -6);
    p.r(cx0, cy0, 8, 11, '#8a5a34'); p.r(cx0 + 1, cy0 + 1.5, 6, 8.5, '#f3efe2'); p.r(cx0 + 2.5, cy0 - 0.5, 3, 2, MET[1]);
    for (y = cy0 + 3; y < cy0 + 9; y += 1.5) p.r(cx0 + 1.5, y, 5, 0.5, '#8a8a92');
    if (p.hi) { p.r(cx0 + 1.5, cy0 + 8, 2.5, 0.5, '#c8202c'); p.d(cx0 + 5.5, cy0 + 3, '#c8202c'); }
    p.e(hl[0], hl[1], 2.5, 2.3, GL[1]); p.r(hl[0] - 2, hl[1] - 1, 2, 1, GL[0]); p.r(hl[0] - 2.5, hl[1] - 2.5, 5, 1, CO[2]);
    // jeringa gigante (derecha): émbolo, cilindro con líquido verde y graduación, aguja
    var sx = hr[0] + 1, sy = hr[1], up = wind;
    var top = up ? sy + 7 : sy - 15, dir = up ? -1 : 1;        // up: la aguja apunta arriba
    var barrel0 = up ? sy - 6 : sy - 10, barrelH = 13;
    p.r(sx - 2, barrel0, 5, barrelH, '#e8f2f6'); p.r(sx - 1, barrel0 + (up ? 0 : 3), 3, barrelH - 3, '#6ade6a'); p.r(sx - 1, barrel0 + (up ? 0 : 3), 1, barrelH - 3, '#aaf4a0');
    p.r(sx + 2, barrel0, 1, barrelH, '#a8b4bc');
    for (y = barrel0 + 2; y < barrel0 + barrelH - 1; y += 2) p.r(sx + 1.5, y, 1, 0.5, '#4a5a62');
    if (up) { p.r(sx - 3, barrel0 + barrelH, 7, 1, MET[1]); p.r(sx - 0.5, barrel0 + barrelH + 1, 1, 3, MET[2]); p.r(sx - 2, barrel0 + barrelH + 4, 4, 1, MET[1]);
      p.r(sx - 0.5, barrel0 - 2, 1, 2, MET[1]); p.ln(sx, barrel0 - 2, sx, barrel0 - 7, MET[0], 0.5); p.d(sx, barrel0 - 7.5, '#9affa0'); }
    else { p.r(sx - 3, barrel0 - 1, 7, 1, MET[1]); p.r(sx - 0.5, barrel0 - 4, 1, 3, MET[2]); p.r(sx - 2, barrel0 - 5, 4, 1, MET[1]);
      p.r(sx - 0.5, barrel0 + barrelH, 1, 2, MET[1]); p.ln(sx, barrel0 + barrelH + 2, sx, barrel0 + barrelH + 7, MET[0], 0.5); p.d(sx, barrel0 + barrelH + 7.5, '#9affa0'); }
    p.e(hr[0], hr[1], 2.6, 2.4, GL[1]); p.r(hr[0] - 2, hr[1] - 1, 2, 1, GL[0]); if (!wind) p.r(hr[0] - 2.5, hr[1] - 2.5, 5, 1, CO[3]);
  }
  function guardia(pose, f) { return bakeKit('guardia.' + pose + '.' + (f | 0), 44, 60, 23, 60, function (p) { guardiaP(p, pose, f | 0); }); }
  var jefeCache = {};
  function jefe(id) {
    if (jefeCache[id]) return jefeCache[id];
    var fn = id === 'guardia' ? guardia : caserita, idle = [0, 1, 2, 3].map(function (f) { return fn('idle', f); });
    return (jefeCache[id] = { idle: idle, wind: fn('wind', 0), hurt: whiteOf(idle[0]) });
  }

  /* =============================== ÍCONOS =============================== */
  function icon(draw) { var c = mk(12, 12), g = c.getContext('2d'); draw(g); var big = mk(24, 24), bg = big.getContext('2d'); bg.imageSmoothingEnabled = false; bg.drawImage(c, 0, 0, 24, 24); c.big = big; c._jm = true; return c; }
  var ICONS = {
    mandarina: function (g) { g.fillStyle = K; g.beginPath(); g.arc(6, 7, 5, 0, 6.283); g.fill(); g.fillStyle = '#f08a1c'; g.beginPath(); g.arc(6, 7, 4, 0, 6.283); g.fill(); R(g, 4, 5, 2, 1, '#ffc070'); R(g, 6, 1, 1, 2, '#3a2a1a'); R(g, 7, 1, 3, 2, '#3e8a3a'); },
    jugoSurtido: function (g) { O(g, 3, 2, 6, 9, '#e8f0f2'); R(g, 3, 4, 6, 7, '#f08a1c'); R(g, 3, 4, 6, 2, '#ffd070'); R(g, 7, 0, 1, 4, '#ff2e88'); },
    papaRellena: function (g) { g.fillStyle = K; g.beginPath(); g.ellipse(6, 7, 5.5, 4, 0, 0, 6.283); g.fill(); g.fillStyle = '#c88a3a'; g.beginPath(); g.ellipse(6, 7, 4.5, 3, 0, 0, 6.283); g.fill(); R(g, 3, 5, 3, 1, '#e8b060'); R(g, 7, 7, 2, 1, '#8a5a2a'); },
    suero: function (g) { O(g, 3, 1, 6, 8, '#e8f4f8'); R(g, 3, 3, 6, 6, '#a8e0f0'); R(g, 5, 9, 2, 2, '#8a8a92'); R(g, 4, 4, 1, 3, '#ffffff'); R(g, 5, 0, 2, 1, '#8a8a92'); }
  };

  /* =============================== REGISTRO =============================== */
  var done = false;
  function ensure() {
    var S = ACH.sprites = ACH.sprites || {}, TT = S.tiles = S.tiles || {}, P = S.props = S.props || {}, LA = S.lotArch = S.lotArch || {}, IT = S.items = S.items || {};
    if (done && TT.jm_vereda) return;
    Object.keys(TILES).forEach(function (k) { var a = []; for (var v = 0; v < 4; v++) a.push(TILES[k](v)); TT['jm_' + k] = a; });
    P.jm_puesto = ['frutas', 'verduras', 'papas', 'cachina', 'ropa', 'jugueria'].map(puesto);
    P.jm_jaba = [jaba()]; P.jm_carretilla = [carretilla()]; P.jm_banca = [banca()]; P.jm_ficus = [ficus(0), ficus(1)]; P.jm_molle = [molle()];
    P.jm_poste = [poste()]; P.jm_arco = [arco()]; P.jm_pupitre = [pupitre(0), pupitre(1)]; P.jm_pizarra = [pizarra()]; P.jm_tacho = [tacho()];
    P.jm_concha = [concha()]; P.jm_ambulancia = [ambulancia()]; P.jm_camilla = [camilla()]; P.jm_sillaRuedas = [silla()]; P.jm_cono = [cono()];
    P.jm_banderola = [banderola(0), banderola(2), banderola(4)]; P.jm_cruz = [cruz()]; P.jm_bici = [bici(0), bici(1), bici(2)]; P.jm_carrito = [carrito()]; P.jm_portonCol = [portonCol()];
    P.jm_letreroFeria = [letreroFeria(brand('feria')), letreroFeria('CACHINA · PULGAS'), letreroFeria(brand('mercado')), letreroFeria('AV. GREGORIO ESCOBEDO'), letreroFeria(brand('sanFelipe'))];
    LA.jm_casa = lotCasa; LA.jm_colegio = lotColegio; LA.jm_capilla = lotCapilla; LA.jm_torre = lotTorre; LA.jm_bloque = lotBloque; LA.jm_clinica = lotClinica; LA.jm_tiendas = lotTiendas;
    Object.keys(ICONS).forEach(function (id) { if (!IT[id] || IT[id]._jm) IT[id] = icon(ICONS[id]); });
    done = true;
  }
  M.art = { ensure: ensure, npc: npc, jefe: jefe, outlined: outlined, whiteOf: whiteOf, puesto: puesto };
  // al cambiar marcas reales ↔ parodia, se rehornean los letreros
  try { if (ACH.px && typeof ACH.px.onMarcas === 'function') ACH.px.onMarcas(function () { done = false; ensure(); }); } catch (e) { /* nada */ }
})();
