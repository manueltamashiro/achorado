/* ACHORADO — js/lince/arte-arenales.js: el arte del CC Arenales por dentro y de los jefes de Lince (LINCE.md §3, §7).
   Se carga después de js/lince/arte.js (usa ACH.ln.lnArt) y del kit de jefes de js/jesusmaria/arte.js (ACH.jm.kit).
     props  ln_arcade[4] · ln_puestoAsia[2] (ramen, kimbap) · ln_mesaComida · ln_vitrina[4] (figuras GENÉRICAS: robots, monstruitos,
            chicas de pelo de colores, peluches) · ln_neon[3] · ln_pantalla[2] · ln_mesaTorneo[2] · ln_sillaGamer[2] · ln_cartelTorneo
     lotes  ln_ccarenales (bloque de concreto de los 70–80 con su letrero de neón) · ln_local (local chiquito de galería, kind 0–5, sin
            nombres: solo dibujos)
     sprites ACH.ln.lnSpr(k, f): 'torre' (la torre gamer, cargada) · 'choclo' · 'mando' · 'silla' · 'carrito' (rodando)
     jefes  ACH.ln.lnJefe('caseritamayor' | 'invicto') → {idle[4], wind, hurt, sentado[1], extra} con el kit de jefes (1× + HD)
   Nada de marcas ni personajes reales. */
(function () {
  'use strict';
  var ACH = window.ACH = window.ACH || {};
  var M = ACH.ln = ACH.gn = ACH.pl = ACH.jm = ACH.ln || ACH.gn || ACH.jm || {};
  var A0 = M.lnArt; if (!A0) { console.warn('[ACHORADO ln] arte-arenales: falta js/lince/arte.js'); return; }
  var mk = A0.mk, R = A0.R, O = A0.O, hs = A0.hs, anchor = A0.anchor, sign = A0.sign, measure = A0.measure, circ = A0.circ, ell = A0.ell, K = A0.K;
  function brand(id) { return M.brandName ? M.brandName(id) : id; }
  var NEON = ['#ff2e88', '#3ad6ff', '#ffe500', '#7a5aff', '#1fe07a'];

  /* =============================== FIGURAS GENÉRICAS (para vitrinas y locales) =============================== */
  function figurita(g, x, y, k) {   // 6×10 aprox.: 0 robot · 1 monstruito · 2 chica de pelo de color · 3 peluche · 4 gatito de la suerte (genérico)
    k = k % 5;
    if (k === 0) { R(g, x + 1, y, 4, 3, '#c8c8d0'); R(g, x + 2, y + 1, 2, 1, '#3ad6ff'); R(g, x, y + 3, 6, 4, '#2a62d0'); R(g, x + 1, y + 7, 1, 3, '#8a8a92'); R(g, x + 4, y + 7, 1, 3, '#8a8a92'); R(g, x + 2, y + 4, 2, 1, '#ffe500'); }
    else if (k === 1) { ell(g, x + 3, y + 6, 3, 4, '#5aaa4a'); R(g, x + 1, y + 4, 1, 1, '#ffffff'); R(g, x + 4, y + 4, 1, 1, '#ffffff'); R(g, x + 2, y + 7, 2, 1, '#2a2a30'); R(g, x, y + 1, 1, 2, '#5aaa4a'); R(g, x + 5, y + 1, 1, 2, '#5aaa4a'); }
    else if (k === 2) { R(g, x + 1, y + 2, 4, 3, '#f0c8a8'); R(g, x, y, 6, 3, ['#ff5ad0', '#3ad6ff', '#ffe500'][(x + y) % 3]); R(g, x, y + 2, 1, 5, ['#ff5ad0', '#3ad6ff', '#ffe500'][(x + y) % 3]); R(g, x + 5, y + 2, 1, 5, ['#ff5ad0', '#3ad6ff', '#ffe500'][(x + y) % 3]); R(g, x + 1, y + 5, 4, 4, '#2a2a4a'); R(g, x + 2, y + 3, 1, 1, '#2a2a30'); R(g, x + 4, y + 3, 1, 1, '#2a2a30'); }
    else if (k === 3) { circ(g, x + 3, y + 3, 2.5, '#e8a8c8'); ell(g, x + 3, y + 7, 3, 3, '#e8a8c8'); R(g, x + 1, y, 1, 2, '#e8a8c8'); R(g, x + 4, y, 1, 2, '#e8a8c8'); R(g, x + 2, y + 3, 1, 1, K); R(g, x + 4, y + 3, 1, 1, K); }
    else { R(g, x + 1, y + 2, 4, 7, '#f3efe2'); R(g, x + 1, y + 1, 1, 1, '#f3efe2'); R(g, x + 4, y + 1, 1, 1, '#f3efe2'); R(g, x + 4, y + 3, 2, 3, '#f3efe2'); R(g, x + 2, y + 4, 2, 1, '#c8202c'); R(g, x + 2, y + 6, 2, 1, '#e8c22a'); }
  }
  function poster(g, x, y, w, h, seed) { O(g, x, y, w, h, ['#f3efe2', '#2a2a4a', '#ffe8f0'][seed % 3]); figurita(g, x + Math.floor(w / 2) - 3, y + 1, seed); R(g, x + 1, y + h - 2, w - 2, 1, NEON[seed % 5]); }

  /* =============================== PROPS DEL CC =============================== */
  function arcade(v) {   // máquina de arcade (gabinete genérico; la pantalla muestra marcianitos)
    var c = mk(22, 40), g = c.getContext('2d'), col = ['#7a3aff', '#c8202c', '#2a62d0', '#1fa05a'][v & 3];
    O(g, 2, 2, 18, 36, col); R(g, 2, 2, 18, 5, '#2a2630'); R(g, 4, 3, 14, 3, NEON[v % 5]);
    O(g, 4, 9, 14, 11, '#0b0a14'); for (var i = 0; i < 4; i++) R(g, 6 + i * 3, 11 + (i % 2), 2, 1, '#1fe07a'); R(g, 10, 17, 2, 1, '#ffe500'); R(g, 5, 18, 12, 1, '#3ad6ff');
    O(g, 2, 21, 18, 5, '#2a2630'); circ(g, 7, 23, 1.5, '#c8202c'); R(g, 6, 21, 2, 2, K); circ(g, 13, 23, 1.2, '#ffe500'); circ(g, 16, 23, 1.2, '#3ad6ff');
    R(g, 8, 29, 6, 4, '#2a2630'); R(g, 10, 30, 2, 2, '#ffe500');   // la ranura de monedas
    var o = anchor(c, 11, 38, 16, 8); o.tall = true; o.lamp = { x: 0, y: -26 }; return o;
  }
  function puestoAsia(v) {   // puesto del patio de comidas: mostrador con su cartel de dibujo (ramen o kimbap, genéricos)
    var w = 70, h = 52, c = mk(w, h), g = c.getContext('2d'), col = v ? '#1fa05a' : '#c8202c';
    O(g, 2, 2, 66, 14, col); R(g, 2, 2, 66, 2, 'rgba(255,255,255,.3)');
    if (v) { [[22, 9], [34, 9], [46, 9]].forEach(function (q) { circ(g, q[0], q[1], 4.5, K); circ(g, q[0], q[1], 4, '#1c2a1c'); circ(g, q[0], q[1], 3, '#f3f3ea'); R(g, q[0] - 1, q[1] - 1, 2, 1, '#e8602a'); R(g, q[0], q[1] + 1, 1, 1, '#5aaa4a'); }); }
    else { ell(g, 35, 10, 11, 5, K); R(g, 24, 8, 22, 5, '#f3efe2'); ell(g, 35, 8, 10, 3, '#e8c070'); R(g, 29, 7, 8, 1, '#f3e0a0'); circ(g, 39, 7, 2, '#f3efe2'); R(g, 38, 6, 2, 1, '#e8c22a'); R(g, 43, 1, 1, 8, '#8a6a4a'); R(g, 45, 1, 1, 8, '#8a6a4a'); }
    for (var x = 8; x < 64; x += 14) { R(g, x, 18, 8, 6, 'rgba(240,240,240,.5)'); }   // vapor
    O(g, 2, 26, 66, 18, '#e8e0d0'); R(g, 2, 26, 66, 3, '#2a2630'); for (x = 6; x < 64; x += 12) { O(g, x, 30, 8, 4, '#f3efe2'); R(g, x + 1, 30, 6, 2, v ? '#1c2a1c' : '#e8c070'); }
    R(g, 2, 44, 66, 2, '#8a8478');
    var o = anchor(c, 35, 50, 62, 10); o.lamp = { x: 0, y: -40 }; return o;
  }
  function mesaComida() {   // mesa del patio de comidas con sus cuatro bancos
    var c = mk(30, 22), g = c.getContext('2d');
    O(g, 5, 6, 20, 6, '#c8c2b6'); R(g, 5, 6, 20, 1, '#e8e4d8'); R(g, 14, 12, 2, 6, K);
    [[3, 4], [23, 4], [3, 16], [23, 16]].forEach(function (q) { O(g, q[0], q[1], 4, 3, '#c8402c'); });
    R(g, 9, 7, 4, 2, '#f3efe2'); R(g, 17, 7, 4, 2, '#e8c070');
    return anchor(c, 15, 20, 22, 8);
  }
  function vitrina(v) {   // vitrina de vidrio (alta, tres repisas) llena de figuras genéricas: se rompe
    var w = 30, h = 40, c = mk(w, h), g = c.getContext('2d'), i;
    O(g, 2, 2, 26, 36, '#5a6068'); R(g, 3, 3, 24, 34, 'rgba(170,215,230,.55)');
    for (i = 0; i < 3; i++) { R(g, 3, 13 + i * 11, 24, 1, '#c8c8d0'); for (var k = 0; k < 3; k++) figurita(g, 4 + k * 8, 3 + i * 11, (v * 3 + i * 2 + k) % 5); }
    R(g, 4, 4, 1, 30, 'rgba(255,255,255,.7)'); R(g, 6, 4, 1, 8, 'rgba(255,255,255,.5)');
    R(g, 2, 37, 26, 2, '#3a3a44');
    var o = anchor(c, 15, 39, 24, 7); o.tall = true; return o;
  }
  function neon(v) {   // letrero de neón en la pared (dibujos: una estrella, un mando, un corazón; sin letras)
    var w = 36, h = 24, c = mk(w, h), g = c.getContext('2d'), col = NEON[v % 5];
    O(g, 2, 2, 32, 16, '#131015');
    g.fillStyle = col;
    if (v === 0) { var cx = 18, cy = 10; for (var a = 0; a < 5; a++) { var an = a * 1.2566 - 1.57; R(g, Math.round(cx + Math.cos(an) * 6), Math.round(cy + Math.sin(an) * 6), 2, 2, col); } R(g, 17, 9, 2, 2, col); }
    else if (v === 1) { R(g, 8, 7, 20, 7, col); R(g, 10, 8, 16, 5, '#131015'); R(g, 12, 9, 1, 3, col); R(g, 11, 10, 3, 1, col); R(g, 22, 9, 1, 1, col); R(g, 24, 11, 1, 1, col); }
    else { circ(g, 14, 8, 3, col); circ(g, 22, 8, 3, col); g.beginPath(); g.moveTo(11, 9); g.lineTo(18, 16); g.lineTo(25, 9); g.closePath(); g.fill(); }
    R(g, 8, 18, 1, 6, '#5a5a62'); R(g, 27, 18, 1, 6, '#5a5a62');
    var o = anchor(c, 18, 23, 0, 0); o.lamp = { x: 0, y: -12 }; return o;
  }
  function pantalla(v) {   // pantalla gigante del local de torneos (el marcador del torneo, en dibujitos)
    var w = 70, h = 46, c = mk(w, h), g = c.getContext('2d');
    O(g, 2, 2, 66, 38, '#2a2630'); R(g, 4, 4, 62, 34, v ? '#1a2a5a' : '#3a1a4a');
    R(g, 8, 8, 22, 3, '#ff2e88'); R(g, 40, 8, 22, 3, '#3ad6ff'); R(g, 32, 7, 6, 5, '#ffe500');
    if (v) { for (var i = 0; i < 6; i++) R(g, 10 + i * 9, 22 + (i % 2) * 4, 5, 5, ['#1fe07a', '#ff2e88', '#3ad6ff'][i % 3]); }
    else { O(g, 16, 18, 12, 14, '#f0c8a8'); R(g, 16, 18, 12, 4, '#3ad6ff'); O(g, 42, 18, 12, 14, '#5aaa4a'); R(g, 45, 22, 2, 2, '#ffffff'); R(g, 50, 22, 2, 2, '#ffffff'); R(g, 30, 24, 10, 2, '#ffe500'); }
    R(g, 33, 40, 4, 5, K);
    var o = anchor(c, 35, 45, 0, 0); o.lamp = { x: 0, y: -24 }; return o;
  }
  function mesaTorneo(v) {   // mesa larga con tres máquinas, monitores y teclados con luces
    var w = 76, h = 34, c = mk(w, h), g = c.getContext('2d');
    O(g, 2, 16, 72, 6, '#2a2630'); R(g, 2, 16, 72, 1, '#4a4656'); R(g, 6, 22, 3, 10, K); R(g, 67, 22, 3, 10, K);
    for (var i = 0; i < 3; i++) {
      var x = 6 + i * 24;
      O(g, x, 2, 18, 11, '#131015'); R(g, x + 1, 3, 16, 9, ['#3a1a4a', '#1a2a5a', '#1a3a2a'][(i + v) % 3]); R(g, x + 3, 5, 6, 1, NEON[(i + v) % 5]); R(g, x + 8, 13, 2, 3, K);
      R(g, x + 1, 17, 14, 2, '#1c1a22'); for (var k = 0; k < 7; k++) R(g, x + 2 + k * 2, 17, 1, 1, NEON[(k + i) % 5]);
      if (i !== 1 || v) { O(g, x + 15, 8, 4, 8, '#1c1a22'); R(g, x + 16, 9, 2, 1, NEON[(i + 2) % 5]); }   // la torre
    }
    return anchor(c, 38, 32, 70, 8);
  }
  function sillaGamer(v) {   // silla gamer de respaldo alto (colores genéricos)
    var c = mk(20, 32), g = c.getContext('2d'), col = v ? '#3ad6ff' : '#ff2e88';
    O(g, 4, 2, 12, 16, '#1c1a22'); R(g, 6, 3, 8, 3, col); R(g, 6, 8, 2, 9, col); R(g, 12, 8, 2, 9, col);
    O(g, 3, 18, 14, 4, '#1c1a22'); R(g, 9, 22, 2, 5, '#5a5a62'); R(g, 4, 27, 12, 1, '#5a5a62'); circ(g, 4, 29, 1.5, K); circ(g, 16, 29, 1.5, K); circ(g, 10, 30, 1.5, K);
    return anchor(c, 10, 30, 12, 6);
  }
  function cartelTorneo() {   // banderola del torneo (dibujos: una copa y un mando cruzados; sin letras ni marcas)
    var w = 90, h = 30, c = mk(w, h), g = c.getContext('2d');
    O(g, 2, 2, 86, 20, '#2a1a3a'); R(g, 2, 2, 86, 2, '#ff2e88'); R(g, 2, 20, 86, 2, '#3ad6ff');
    O(g, 40, 6, 10, 8, '#ffe500'); R(g, 43, 14, 4, 3, '#ffe500'); R(g, 41, 17, 8, 2, '#c8a01a'); R(g, 37, 7, 3, 4, '#ffe500'); R(g, 50, 7, 3, 4, '#ffe500');
    [[14, 9], [64, 9]].forEach(function (q) { R(g, q[0], q[1], 12, 6, '#f3efe2'); R(g, q[0] + 2, q[1] + 2, 1, 3, K); R(g, q[0] + 1, q[1] + 3, 3, 1, K); R(g, q[0] + 9, q[1] + 2, 1, 1, '#c8202c'); R(g, q[0] + 8, q[1] + 3, 1, 1, '#2a62d0'); });
    R(g, 10, 22, 2, 8, '#5a5a62'); R(g, 78, 22, 2, 8, '#5a5a62');
    var o = anchor(c, 45, 29, 0, 0); o.lamp = { x: 0, y: -16 }; return o;
  }

  /* =============================== LOTES =============================== */
  function lotArenales(f) {   // el CC Arenales: bloque de concreto de cuatro niveles (años 70–80), franjas de ventanas y su letrero de neón
    var w = (f.c1 - f.c0 + 1) * 16, h = (f.r1 - f.r0 + 1) * 16, c = mk(w, h), g = c.getContext('2d'), face = Math.min(f.face || 7, f.r1 - f.r0 + 1), top = h - face * 16, x, y;
    R(g, 0, 0, w, top, '#8a8478'); for (y = 4; y < top - 6; y += 10) R(g, 0, y, w, 1, '#7a7468'); O(g, 30, 8, 60, Math.max(6, top - 20), '#a8a294'); O(g, w - 90, 8, 40, Math.max(6, top - 20), '#a8a294');
    R(g, 0, top - 3, w, 3, K);
    R(g, 0, top, w, h - top, K); R(g, 1, top + 1, w - 2, h - top - 1, '#b8b0a0');
    for (y = top + 1; y < h - 30; y += 22) { R(g, 1, y + 14, w - 2, 8, '#a8a090'); for (x = 4; x < w - 8; x += 12) { R(g, x, y + 2, 9, 11, '#3a4a5a'); R(g, x + 1, y + 3, 3, 4, hs(x, y) % 3 ? '#6a8aa0' : '#ffe8a0'); } }
    for (x = 0; x < w; x += 68) R(g, x, top + 1, 4, h - top - 1, '#9a9282');   // pilares
    // la entrada, con su marquesina y la puerta de vidrio
    var ex = Math.round((31.5 - f.c0) * 16);
    R(g, ex - 30, h - 40, 60, 39, K); R(g, ex - 28, h - 38, 56, 37, '#3a5a6a'); R(g, ex - 1, h - 38, 2, 37, '#8a9aa8'); R(g, ex - 24, h - 36, 6, 22, '#9ac8d8'); R(g, ex + 4, h - 36, 6, 22, '#9ac8d8');
    R(g, ex - 40, h - 48, 80, 8, K); R(g, ex - 39, h - 47, 78, 6, '#d8d0c0');
    // el letrero grande de neón (aprobado)
    var name = f.name || brand('arenales'), nw = Math.min(w - 16, measure(name) + 24), sy = top + 6;
    R(g, Math.round(w / 2 - nw / 2) - 2, sy - 2, nw + 4, 16, '#ff2e88'); R(g, Math.round(w / 2 - nw / 2), sy, nw, 12, '#1c1a2a');
    sign(g, name, w / 2, sy + 3, '#ff9ae0');
    // pósters en las ventanas de la planta baja
    for (x = 12; x < ex - 50; x += 30) poster(g, x, h - 34, 14, 18, x);
    for (x = ex + 44; x < w - 20; x += 30) poster(g, x, h - 34, 14, 18, x + 1);
    return { canvas: c, lights: [{ x: w / 2, y: sy + 6, w: nw, h: 14, kind: 'neon', col: '#ff2e88' }, { x: ex, y: h - 20, w: 50, h: 30, kind: 'vitrina' }], face: face };
  }
  function lotLocal(f) {   // local chiquito de galería: cortina metálica arriba, vitrina llena, una franja de color. kind: 0 figuras · 1 cómics · 2 videojuegos · 3 cartas · 4 peluches · 5 pósters
    var w = (f.c1 - f.c0 + 1) * 16, h = (f.r1 - f.r0 + 1) * 16, c = mk(w, h), g = c.getContext('2d'), face = Math.min(f.face || 2, f.r1 - f.r0 + 1), top = h - face * 16, k = (f.kind | 0) % 6, x, i;
    R(g, 0, 0, w, top, '#2a2632'); for (x = 0; x < w; x += 8) R(g, x, 0, 1, top, '#3a3644');
    R(g, 0, top - 2, w, 2, K);
    R(g, 0, top, w, h - top, K); R(g, 1, top + 1, w - 2, h - top - 1, '#e8e0d0');
    R(g, 1, top + 1, w - 2, 5, NEON[(k + f.c0) % 5]); R(g, 1, top + 6, w - 2, 1, '#2a2632');
    R(g, 3, top + 8, w - 6, h - top - 11, 'rgba(150,200,215,.6)'); R(g, 3, top + 8, w - 6, 1, '#5a6068');
    for (x = 4, i = 0; x + 6 < w - 4; x += 8, i++) {
      var y0 = top + 9;
      if (k === 0) { figurita(g, x, y0, i + f.c0); figurita(g, x, y0 + 11, i + 2 + f.r0); }
      else if (k === 1) { O(g, x, y0 + 1, 6, 8, NEON[(i + 1) % 5]); R(g, x + 1, y0 + 3, 4, 2, '#f3efe2'); O(g, x, y0 + 12, 6, 8, NEON[(i + 3) % 5]); }
      else if (k === 2) { O(g, x, y0 + 2, 6, 7, '#2a2a34'); R(g, x + 1, y0 + 3, 4, 3, NEON[i % 5]); O(g, x, y0 + 12, 7, 4, '#3a3a44'); R(g, x + 1, y0 + 13, 1, 2, '#f3efe2'); R(g, x + 5, y0 + 13, 1, 1, '#c8202c'); }
      else if (k === 3) { for (var q = 0; q < 2; q++) { O(g, x + q * 3, y0 + 1 + q * 2, 4, 6, '#f3efe2'); R(g, x + q * 3 + 1, y0 + 2 + q * 2, 2, 3, NEON[(i + q) % 5]); } O(g, x, y0 + 12, 6, 6, '#2a62d0'); }
      else if (k === 4) { figurita(g, x, y0, 3); circ(g, x + 3, y0 + 16, 3, NEON[(i + 2) % 5]); R(g, x + 2, y0 + 15, 1, 1, K); R(g, x + 4, y0 + 15, 1, 1, K); }
      else { poster(g, x - 1, y0, 8, 10, i + f.c0); poster(g, x - 1, y0 + 11, 8, 9, i + 3); }
    }
    R(g, 4, top + 9, 1, h - top - 14, 'rgba(255,255,255,.7)');
    return { canvas: c, lights: [{ x: w / 2, y: top + 18, w: w - 8, h: 16, kind: 'vitrina' }], face: face };
  }

  /* =============================== SPRITES SUELTOS =============================== */
  function torre() {   // la torre gamer en brazos (vista de 3/4, con sus luces)
    var c = mk(20, 26), g = c.getContext('2d');
    O(g, 3, 2, 14, 22, '#1c1a22'); R(g, 4, 3, 12, 20, '#2a2a34'); R(g, 13, 3, 3, 20, '#22222c');
    R(g, 5, 5, 7, 12, 'rgba(120,160,200,.35)'); R(g, 6, 7, 5, 1, '#ff2e88'); R(g, 6, 10, 5, 1, '#3ad6ff'); R(g, 6, 13, 5, 1, '#7a3aff'); circ(g, 8, 20, 1.5, '#1fe07a');
    R(g, 5, 4, 2, 1, '#8a8a92');
    return anchor(c, 10, 25, 0, 0);
  }
  function chocloSpr() { var c = mk(8, 10), g = c.getContext('2d'); O(g, 2, 1, 4, 8, '#e8c22a'); for (var y = 2; y < 9; y += 2) R(g, 2, y, 4, 1, '#c8a01a'); R(g, 1, 6, 1, 3, '#5aaa4a'); R(g, 6, 5, 1, 4, '#3e8a3a'); return anchor(c, 4, 9, 0, 0); }
  function mandoSpr() { var c = mk(12, 8), g = c.getContext('2d'); O(g, 1, 1, 10, 5, '#2a2a34'); R(g, 2, 2, 1, 3, '#f3efe2'); R(g, 1, 3, 3, 1, '#f3efe2'); R(g, 8, 2, 1, 1, '#c8202c'); R(g, 9, 3, 1, 1, '#2a62d0'); R(g, 1, 6, 3, 1, '#2a2a34'); R(g, 8, 6, 3, 1, '#2a2a34'); return anchor(c, 6, 7, 0, 0); }
  function sillaSpr(f) {   // silla gamer rodando, de costado (dos cuadros)
    var c = mk(20, 22), g = c.getContext('2d');
    O(g, 4, 1, 8, 12, '#1c1a22'); R(g, 5, 2, 6, 3, '#ff2e88'); O(g, 3, 12, 13, 3, '#1c1a22'); R(g, 9, 15, 2, 3, '#5a5a62');
    circ(g, 5, 19, 2, K); circ(g, 15, 19, 2, K); R(g, f ? 4 : 5, 18, 1, 1, '#8a8a92'); R(g, f ? 14 : 15, 18, 1, 1, '#8a8a92');
    return anchor(c, 10, 21, 0, 0);
  }
  var SPR = {};
  M.lnSpr = function (k, f) {
    var key = k + '|' + (f | 0); if (SPR[key]) return SPR[key];
    var s = k === 'torre' ? torre() : k === 'choclo' ? chocloSpr() : k === 'mando' ? mandoSpr() : k === 'silla' ? sillaSpr(f | 0) : null;
    if (k === 'carrito') { var P = ACH.sprites && ACH.sprites.props; s = P && P.ln_carrito ? P.ln_carrito[0] : null; }
    return (SPR[key] = s);
  };

  /* =============================== JEFES (kit de Jesús María: un pintor, 1× y HD) =============================== */
  var ZSK = ['#a9c294', '#86a67a', '#64825f', '#4a6250'];
  // LA CASERITA MAYOR (54×68): vendedora gigante; moño con malla, mandil celeste a cuadros, chompa fucsia, la balanza de fierro en una mano
  // y la canasta con choclos en el brazo. Poses: idle (4), wind (balanza en alto), stuck (balanza clavada en el piso), sit.
  function caseritaP(p, pose, f) {
    var wind = pose === 'wind', stuck = pose === 'stuck', sit = pose === 'sit', b = (f === 1 || f === 2) ? 1 : 0, SKY = ZSK, x, y;
    var PK = ['#f06ab0', '#c83a8a', '#8e1e5c'], BL = ['#b0dcf6', '#7ab8e4', '#4a8ac4', '#2e64a0'], MET = ['#c8ccd2', '#8a9098', '#4a5058', '#2a2e34'], HAIR = ['#4a4a52', '#2a2630'];
    var dy = sit ? 8 : 0;
    // piernas y ojotas (sentada: las rodillas al frente)
    if (sit) { p.r(14, 56, 10, 6, SKY[2]); p.r(30, 56, 10, 6, SKY[2]); p.r(12, 62, 12, 3, '#5a4434'); p.r(30, 62, 12, 3, '#5a4434'); p.r(10, 54, 34, 4, '#6a4a32'); }
    else [16, 30].forEach(function (lx) { p.r(lx, 54, 8, 10, SKY[2]); p.r(lx, 54, 3, 10, SKY[1]); p.r(lx - 1, 63, 10, 3, '#5a4434'); });
    // falda ancha
    p.trap(36 + b + dy, 56 + dy * 0.2, 9, 45, 5, 49, '#3a3a58'); p.trap(36 + b + dy, 56 + dy * 0.2, 38, 45, 42, 49, '#2a2a40');
    // chompa (torso ancho)
    p.r(9, 22 + b + dy, 36, 16, PK[1]); p.e(11, 26 + b + dy, 5, 5, PK[1]); p.e(43, 26 + b + dy, 5, 5, PK[1]); p.r(37, 24 + b + dy, 8, 14, PK[2]); p.r(10, 22 + b + dy, 14, 1, PK[0]);
    // mandil a cuadros
    var ay0 = 27 + b + dy, ay1 = 54 + dy * 0.2;
    p.r(14, ay0, 26, ay1 - ay0, BL[1]); for (x = 15; x < 40; x += 4) p.r(x, ay0, 2, ay1 - ay0, BL[2]); for (y = ay0 + 1; y < ay1; y += 4) p.r(14, y, 26, 2, BL[2]);
    for (x = 15; x < 40; x += 4) for (y = ay0 + 1; y < ay1; y += 4) p.r(x, y, 2, 2, BL[3]);
    p.r(14, ay0, 26, 1, BL[0]); p.r(18, 40 + b + dy, 10, 7, BL[3]); p.r(19, 39 + b + dy, 3, 2, '#e8c22a'); p.r(23, 38.5 + b + dy, 3, 2, MET[0]);   // el bolsillo del sencillo
    // brazos
    var hl, hr;
    if (wind) { p.ln(10, 24 + b, 6, 6, PK[1], 6); p.ln(44, 24 + b, 46, 10, PK[1], 6); hl = [6, 4]; hr = [46, 10]; }
    else if (stuck) { p.ln(10, 26, 6, 46, PK[1], 6); p.ln(44, 26, 48, 40, PK[1], 6); hl = [6, 50]; hr = [48, 42]; }
    else { p.r(4, 24 + b + dy, 7, 15, PK[1]); p.r(4, 24 + b + dy, 2, 15, PK[0]); p.r(43, 24 + b + dy, 7, 15, PK[1]); p.r(47, 24 + b + dy, 3, 15, PK[2]); hl = [7, 41 + b + dy]; hr = [46, 41 + b + dy]; }
    // la cabeza (cachetona) y el moño con su malla
    var hy = dy;
    p.e(27, 15 + hy, 10, 9, SKY[2]); p.e(26.5, 14.5 + hy, 9.6, 8.6, SKY[1]); p.e(23, 11.5 + hy, 4, 3, SKY[0]);
    p.dith(17, 16 + hy, 4, 3, '#b08a8a'); p.dith(33, 16 + hy, 4, 3, '#b08a8a');
    p.eye(22, 13 + hy, '#c8202c', { socket: SKY[2], vein: true }); p.eye(31, 13 + hy, '#a8202c', { socket: SKY[2] });
    p.ln(19, 10 + hy, 24, 10.5 + hy, HAIR[1], 1); p.ln(29, 10.5 + hy, 34, 10 + hy, HAIR[1], 1);
    if (wind || stuck) { p.ln(19, 9 + hy, 24, 11.5 + hy, HAIR[1], 1); p.ln(29, 11.5 + hy, 34, 9 + hy, HAIR[1], 1); }
    p.r(25.5, 14 + hy, 2, 3, SKY[2]);
    if (wind) { p.e(27, 20 + hy, 4.5, 2.6, '#3a1a1e'); p.r(24, 18 + hy, 6, 1, '#efe8cc'); } else if (sit) { p.r(23, 19.5 + hy, 8, 1, '#3a1a1e'); } else { p.r(22, 19 + hy, 10, 2, '#3a1a1e'); p.r(23, 19 + hy, 1, 1, '#efe8cc'); p.r(26, 19 + hy, 1, 1, '#e8c22a'); p.r(29, 19 + hy, 1, 1, '#efe8cc'); }
    p.e(27, 6.5 + hy, 10.5, 5, HAIR[1]); p.r(17, 6 + hy, 3, 8, HAIR[1]); p.r(34, 6 + hy, 3, 8, HAIR[1]); p.e(27, 1.8 + hy, 5.5, 3.2, HAIR[0]);
    if (p.hi) for (x = 22; x < 33; x += 1) p.d(x, 1 + (x % 2) + hy, '#8a8a92');   // la malla del moño
    p.e(33.5, 3.5 + hy, 1.6, 1.6, '#ff2e88');   // el ganchito
    // la canasta en el brazo derecho (choclos asomando), y la balanza de fierro en la mano izquierda
    var cx = hr[0] + (wind ? 2 : 0), cy = hr[1] + (wind ? 2 : 0);
    p.trap(cy - 2, cy + 7, cx - 7, cx + 7, cx - 6, cx + 6, '#a8865a'); for (x = cx - 6; x < cx + 6; x += 2) p.r(x, cy - 1, 1, 7, '#8a6a42'); p.r(cx - 7, cy - 3, 14, 1.5, '#c8a878');
    p.r(cx - 4, cy - 7, 2.5, 5, '#e8c22a'); p.r(cx, cy - 8, 2.5, 6, '#e8c22a'); p.r(cx + 3, cy - 6, 2, 4, '#5aaa4a');
    p.ln(cx - 6, cy - 3, cx - 1, cy - 12, '#8a6a42', 1); p.ln(cx + 6, cy - 3, cx + 1, cy - 12, '#8a6a42', 1);
    var bx = hl[0], by = hl[1];
    if (stuck) { p.r(bx - 9, 62, 18, 3, MET[2]); p.r(bx - 9, 61, 18, 1, MET[1]); p.r(bx - 1, by, 2, 62 - by, MET[2]); p.e(bx, 63.5, 11, 1.5, '#5a5048'); }
    else {
      p.r(bx - 1, by, 2, 6, MET[2]); p.r(bx - 9, by + 6, 18, 2, MET[1]); p.r(bx - 9, by + 6, 18, 0.6, MET[0]); p.e(bx, by + 7, 1.6, 1.6, '#e8c22a');
      [-7, 7].forEach(function (o) { var px = bx + o, py = by + 13; p.ln(px - 3, py, px, py - 5, MET[2], 0.6); p.ln(px + 3, py, px, py - 5, MET[2], 0.6); p.e(px, py + 0.8, 4, 1.8, MET[2]); p.e(px, py + 0.3, 3.6, 1.2, MET[0]); });
    }
    p.e(hl[0], hl[1], 2.8, 2.6, SKY[1]); p.e(hr[0], hr[1], 2.8, 2.6, SKY[1]);
  }
  // EL INVICTO (46×66): campeón zombie de videojuegos; audífonos gigantes con luces, polera de equipo (genérica: morada con franjas cian y un
  // número 1), buzo negro, zapatillas blancas y un mando en cada mano. Poses: idle (4), wind (los mandos en alto), lag (congelado, en
  // glitch), sit (sentado en el piso, GG).
  function invictoP(p, pose, f) {
    var wind = pose === 'wind', lag = pose === 'lag', sit = pose === 'sit', b = (f === 1 || f === 2) ? 1 : 0, SKY = ZSK, x;
    var PU = ['#9a6aff', '#7a3aff', '#4e1ec8', '#2e0e7a'], CY = ['#a8f0ff', '#3ad6ff', '#1a8ab8'], PA = ['#3a3a48', '#2a2a36', '#1a1a24'];
    var dy = sit ? 10 : 0;
    if (sit) { p.r(10, 56, 26, 5, PA[1]); p.r(8, 58, 6, 6, '#f3f3f6'); p.r(32, 58, 6, 6, '#f3f3f6'); }
    else [15, 25].forEach(function (lx, i) { var st = (f % 2 && !wind && !lag) ? (i ? -1 : 1) : 0; p.r(lx, 44 + st, 7, 16, PA[1]); p.r(lx, 44 + st, 2, 16, PA[0]); p.r(lx - 1, 59, 9, 4, '#f3f3f6'); p.r(lx - 1, 62, 9, 1, '#a8a8b0'); });
    // la polera de equipo (sin logos ni marcas): morada con franjas cian en los hombros y un «1» en el pecho
    p.r(11, 22 + b + dy, 24, 24, PU[1]); p.e(13, 25 + b + dy, 4, 4, PU[1]); p.e(33, 25 + b + dy, 4, 4, PU[1]); p.r(29, 23 + b + dy, 6, 23, PU[2]); p.r(12, 22 + b + dy, 9, 1, PU[0]);
    p.r(11, 25 + b + dy, 24, 2, CY[1]); p.r(11, 27 + b + dy, 24, 0.6, CY[2]);
    p.r(21, 30 + b + dy, 4, 1.5, '#f3efe2'); p.r(22.5, 30 + b + dy, 1.6, 9, '#f3efe2'); p.r(20.5, 38.5 + b + dy, 5, 1.5, '#f3efe2');
    p.r(11, 44 + dy, 24, 2, PA[2]);
    // brazos y mandos
    var hl, hr;
    if (wind) { p.ln(12, 24 + b, 7, 8, PU[1], 5); p.ln(34, 24 + b, 39, 8, PU[1], 5); hl = [7, 7]; hr = [39, 7]; }
    else if (lag) { p.r(6, 26, 6, 12, PU[1]); p.r(34, 26, 6, 12, PU[1]); hl = [9, 40]; hr = [37, 40]; }
    else { p.r(6, 24 + b + dy, 6, 14, PU[1]); p.r(6, 24 + b + dy, 2, 14, PU[0]); p.r(34, 24 + b + dy, 6, 14, PU[1]); p.r(37, 24 + b + dy, 3, 14, PU[2]); hl = [10, 39 + b + dy]; hr = [36, 39 + b + dy]; }
    [hl, hr].forEach(function (h, i) { p.e(h[0], h[1], 2.6, 2.4, SKY[1]); p.r(h[0] - 5, h[1] - 3 + (i ? 1 : 0), 10, 5, '#2a2a34'); p.r(h[0] - 4, h[1] - 2 + (i ? 1 : 0), 1, 3, '#f3efe2'); p.r(h[0] - 5, h[1] - 1 + (i ? 1 : 0), 3, 1, '#f3efe2'); p.r(h[0] + 2, h[1] - 2 + (i ? 1 : 0), 1, 1, '#c8202c'); p.r(h[0] + 3, h[1] - 1 + (i ? 1 : 0), 1, 1, '#2a62d0'); p.r(h[0] - 1, h[1] - 3 + (i ? 1 : 0), 2, 0.6, CY[1]); });
    // la cabeza, flaca y ojerosa, con el pelo parado
    var hy = dy;
    p.e(23, 14 + hy, 8, 8.4, SKY[2]); p.e(22.6, 13.6 + hy, 7.6, 8, SKY[1]); p.e(20, 11 + hy, 3, 2.4, SKY[0]);
    if (lag) { p.r(17, 12 + hy, 4, 2, '#3ad6ff'); p.r(26, 12 + hy, 4, 2, '#3ad6ff'); }
    else { p.eye(19.5, 13 + hy, '#c8202c', { socket: '#3a4a3a', vein: true }); p.eye(26.5, 13 + hy, '#c8202c', { socket: '#3a4a3a', vein: true }); }
    p.r(17, 15 + hy, 5, 1, '#4a5a4a'); p.r(25, 15 + hy, 5, 1, '#4a5a4a');   // ojeras de mil horas de juego
    if (wind) { p.e(23, 19 + hy, 3.5, 2.2, '#3a1a1e'); p.r(21, 17.6 + hy, 5, 1, '#efe8cc'); } else if (sit) { p.r(20, 19 + hy, 6, 1, '#3a1a1e'); p.r(20, 18 + hy, 1, 1, '#3a1a1e'); p.r(25, 18 + hy, 1, 1, '#3a1a1e'); } else { p.r(20, 18.5 + hy, 7, 1.5, '#3a1a1e'); p.r(25, 18 + hy, 1, 1, '#efe8cc'); }
    for (x = 15; x < 31; x += 3) p.trap(1 + hy, 8 + hy, x, x + 3, x - 1, x + 4, x % 2 ? '#1c1a22' : '#2a2630');   // pelo en púas
    p.r(15, 6 + hy, 16, 3, '#1c1a22');
    // los audífonos gigantes con luces
    p.ln(13, 12 + hy, 23, 0 + hy, '#2a2a34', 2); p.ln(33, 12 + hy, 23, 0 + hy, '#2a2a34', 2);
    p.e(13, 14 + hy, 4, 5.5, '#2a2a34'); p.e(33, 14 + hy, 4, 5.5, '#2a2a34'); p.e(12.5, 14 + hy, 2.4, 3.6, wind ? '#ff2e88' : CY[1]); p.e(33.5, 14 + hy, 2.4, 3.6, wind ? '#ff2e88' : CY[1]);
    if (p.hi) { p.d(12, 12 + hy, '#ffffff'); p.d(33, 12 + hy, '#ffffff'); }
    p.r(31, 18 + hy, 1, 4, '#2a2a34'); p.e(30, 22 + hy, 1.4, 1, '#2a2a34');   // el micrófono
    if (lag) for (x = 0; x < 6; x++) { var gy = 6 + x * 9; p.r(4 + (x * 7) % 20, gy, 14 + (x % 3) * 6, 1, x % 2 ? '#ff2e88' : '#3ad6ff'); }   // el glitch del LAG
  }
  var jefeCache = {};
  M.lnJefe = function (id) {
    if (jefeCache[id]) return jefeCache[id];
    var Kt = M.kit; if (!Kt || !Kt.bake) return null;
    var cas = id === 'caseritamayor', W = cas ? 54 : 46, H = cas ? 68 : 66, AX = cas ? 27 : 23;
    var fn = function (pose, f) { return Kt.bake('ln.' + id + '.' + pose + '.' + (f | 0), W, H, AX, H, function (p) { (cas ? caseritaP : invictoP)(p, pose, f | 0); }); };
    var A = M.art, idle = [0, 1, 2, 3].map(function (f) { return fn('idle', f); });
    return (jefeCache[id] = { idle: idle, wind: fn('wind', 0), hurt: A && A.whiteOf ? A.whiteOf(idle[0]) : idle[0], sentado: [fn('sit', 0)], extra: cas ? fn('stuck', 0) : fn('lag', 0) });
  };

  /* =============================== REGISTRO =============================== */
  var done = false;
  function ensureCC() {
    var S = ACH.sprites = ACH.sprites || {}, P = S.props = S.props || {}, LA = S.lotArch = S.lotArch || {};
    if (done && P.ln_arcade) return;
    P.ln_arcade = [0, 1, 2, 3].map(arcade); P.ln_puestoAsia = [puestoAsia(0), puestoAsia(1)]; P.ln_mesaComida = [mesaComida()];
    P.ln_vitrina = [0, 1, 2, 3].map(vitrina); P.ln_neon = [neon(0), neon(1), neon(2)]; P.ln_pantalla = [pantalla(0), pantalla(1)];
    P.ln_mesaTorneo = [mesaTorneo(0), mesaTorneo(1)]; P.ln_sillaGamer = [sillaGamer(0), sillaGamer(1)]; P.ln_cartelTorneo = [cartelTorneo()];
    LA.ln_ccarenales = lotArenales; LA.ln_local = lotLocal;
    done = true;
  }
  M.lnEnsureCC = ensureCC;
  try { if (ACH.px && typeof ACH.px.onMarcas === 'function') ACH.px.onMarcas(function () { done = false; ensureCC(); }); } catch (e) { /* nada */ }
})();
