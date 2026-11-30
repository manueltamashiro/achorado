/* ACHORADO — js/viaexpresa/arte.js → ACH.vx.arte (VIAEXPRESA.md §4).
   Todo el arte de la persecución, horneado una vez en lienzos chicos: vista de arriba, los carros miran a la DERECHA (+x, al sur de Lima).
   Cada sprite lleva w, h (huella de choque = el lienzo entero menos los bordes de las ruedas). Pixel art sucio, contorno oscuro de 1 px.
   Nada de marcas reales: la combi, la coaster, el micro y el articulado son genéricos de colores limeños. */
(function () {
  'use strict';
  var ACH = window.ACH = window.ACH || {};
  var VX = ACH.vx = ACH.vx || {};

  var INK = '#131015', TIRE = '#1b1a1f', GLASS = '#2c3c4a', GLASS_HI = '#5d7c90', SKIN = '#c58a5a', ZSKIN = '#7da35a', ZSKIN_D = '#567a3c';

  function mk(w, h, fn) {
    var c = document.createElement('canvas'); c.width = w; c.height = h;
    var x = c.getContext('2d'); x.imageSmoothingEnabled = false; fn(x, w, h); return c;
  }
  function R(x, c, a, b, w, h) { x.fillStyle = c; x.fillRect(a, b, w, h); }
  function seeded(s) { return function () { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; }; }

  // carrocería genérica de arriba: ruedas, contorno, techo, parabrisas adelante (derecha)
  function body(x, w, h, o) {
    var wy = 2;   // las ruedas asoman 2 px arriba y abajo
    [o.wheelA, o.wheelB, o.wheelC].forEach(function (wx) { if (wx == null) return; R(x, TIRE, wx, 0, 7, h); });
    R(x, INK, 0, wy, w, h - wy * 2);
    R(x, o.color, 1, wy + 1, w - 2, h - wy * 2 - 2);
    if (o.stripe) { R(x, o.stripe, 1, wy + 1, w - 2, 2); R(x, o.stripe, 1, h - wy - 3, w - 2, 2); }
    if (o.stripe2) { R(x, o.stripe2, 1, wy + 3, w - 2, 1); R(x, o.stripe2, 1, h - wy - 4, w - 2, 1); }
    // parabrisas
    R(x, GLASS, w - o.glass - 2, wy + 2, o.glass, h - wy * 2 - 4);
    R(x, GLASS_HI, w - o.glass - 1, wy + 3, 1, h - wy * 2 - 6);
    // luces
    R(x, '#fff3b0', w - 2, wy + 1, 1, 2); R(x, '#fff3b0', w - 2, h - wy - 3, 1, 2);
    R(x, '#b3122e', 1, wy + 1, 1, 2); R(x, '#b3122e', 1, h - wy - 3, 1, 2);
  }
  function grime(x, w, h, seed, n, col) { var r = seeded(seed); x.fillStyle = col || 'rgba(60,40,20,.35)'; for (var i = 0; i < n; i++) x.fillRect(2 + (r() * (w - 4)) | 0, 3 + (r() * (h - 6)) | 0, 1 + (r() * 3 | 0), 1); }
  function zhead(x, a, b) { R(x, INK, a - 1, b - 1, 6, 6); R(x, ZSKIN, a, b, 4, 4); R(x, ZSKIN_D, a, b + 3, 4, 1); R(x, '#d21f3c', a + 2, b + 1, 1, 1); }

  /* ---- la combi de Don Lucho (el jugador): crema con franjas chicha, parrilla con bultos, puerta corrediza abierta abajo ---- */
  function combiJugador(frame) {
    return mk(48, 24, function (x, w, h) {
      body(x, w, h, { color: '#e9e2cf', stripe: '#ff2e88', stripe2: '#ffe500', glass: 7, wheelA: 7, wheelB: 33 });
      // parrilla del techo con bultos
      R(x, '#6b6570', 6, 7, 26, 1); R(x, '#6b6570', 6, 16, 26, 1);
      R(x, '#8a5a32', 8, 8, 8, 8); R(x, '#5a7da6', 17, 9, 6, 6); R(x, '#b9475c', 24, 8, 6, 7);
      R(x, INK, 16, 8, 1, 8); R(x, INK, 23, 9, 1, 6);
      // letrero de ruta en el techo, adelante
      R(x, INK, 33, 8, 5, 8); R(x, '#ffe500', 34, 9, 3, 6);
      // Don Lucho al volante (arriba-adelante, por el parabrisas)
      R(x, '#2a1d16', 37, 5, 4, 4); R(x, SKIN, 38, 6, 2, 2);
      // puerta corrediza abierta (abajo) y Alexander colgado: pelo negro, polo, la guitarra a la espalda
      R(x, '#3a3540', 18, h - 4, 12, 2);
      R(x, '#5b3a22', 18 + (frame ? 1 : 0), h - 6, 9, 2); R(x, '#d7a35e', 25 + (frame ? 1 : 0), h - 6, 3, 2);   // guitarra
      R(x, INK, 21, h - 6, 6, 6); R(x, '#191216', 22, h - 5, 4, 4); R(x, SKIN, 23, h - 3, 2, 2);   // cabeza
      R(x, '#9a9aa6', 27, h - 7, 2, 2);   // Titina en el hombro
      // movimiento: rayitas en las ruedas
      x.fillStyle = 'rgba(255,255,255,.25)'; [7, 33].forEach(function (wx) { x.fillRect(wx + (frame ? 1 : 4), 0, 1, 2); x.fillRect(wx + (frame ? 4 : 1), h - 2, 1, 2); });
      grime(x, w, h, 11, 10);
    });
  }

  /* ---- combi zombie: colores lavados, parabrisas rajado, chofer y cobrador zombies ---- */
  function combiZ(v) {
    var pal = [['#3d6fb0', '#e9e2cf'], ['#d9c341', '#2f8f4e'], ['#c9c9c9', '#c0392b']][v % 3];
    return mk(48, 24, function (x, w, h) {
      body(x, w, h, { color: pal[0], stripe: pal[1], glass: 7, wheelA: 7, wheelB: 33 });
      R(x, '#6b6570', 6, 8, 26, 1); R(x, '#6b6570', 6, 15, 26, 1);
      R(x, 'rgba(0,0,0,.25)', 9, 9, 20, 6);
      R(x, '#c8d6e0', w - 7, 6, 1, 4); R(x, '#c8d6e0', w - 6, 9, 1, 3); R(x, '#c8d6e0', w - 5, 12, 1, 3);   // raja
      zhead(x, 37, 5);
      zhead(x, 22, h - 6);   // el cobrador, colgado de la puerta
      grime(x, w, h, 30 + v, 26, 'rgba(40,30,20,.45)');
      R(x, '#7a1d24', 12, 6, 3, 2); R(x, '#7a1d24', 28, 15, 2, 3);   // manchas
    });
  }

  /* ---- mototaxi: cabina con toldo y moto adelante ---- */
  function moto(v) {
    var toldo = ['#b3122e', '#1f5fa8', '#2f8f4e', '#d98a1c'][v % 4];
    return mk(32, 18, function (x, w, h) {
      R(x, TIRE, 3, 0, 6, 3); R(x, TIRE, 3, h - 3, 6, 3); R(x, TIRE, 25, 7, 6, 4);
      R(x, INK, 0, 2, 22, h - 4); R(x, toldo, 1, 3, 20, h - 6);
      R(x, 'rgba(255,255,255,.18)', 2, 4, 18, 2); R(x, 'rgba(0,0,0,.25)', 2, h - 6, 18, 2);
      R(x, INK, 20, 6, 10, 6); R(x, '#3a3540', 21, 7, 8, 4); R(x, '#9a9aa6', 28, 5, 1, 8);   // moto y timón
      zhead(x, 19, 7);
      R(x, '#fff3b0', 31, 8, 1, 2);
      grime(x, 22, h, 50 + v, 8, 'rgba(0,0,0,.3)');
    });
  }

  /* ---- micro grande (bus de ruta): amarillo con franja, ventanas a los costados ---- */
  function bus(v) {
    var pal = [['#e0b02a', '#7a3b1c'], ['#e9e2cf', '#2f8f4e'], ['#c45a2a', '#e9e2cf']][v % 3];
    return mk(80, 28, function (x, w, h) {
      body(x, w, h, { color: pal[0], stripe: pal[1], glass: 6, wheelA: 10, wheelB: 56, wheelC: 64 });
      for (var i = 6; i < 68; i += 7) { R(x, GLASS, i, 3, 5, 2); R(x, GLASS, i, h - 5, 5, 2); }
      R(x, 'rgba(0,0,0,.15)', 6, 8, 64, 12);
      R(x, '#8f8a80', 14, 10, 8, 8); R(x, '#8f8a80', 44, 10, 8, 8);   // escotillas
      zhead(x, 68, 5);
      grime(x, w, h, 70 + v, 40, 'rgba(40,30,20,.4)');
      R(x, '#7a1d24', 30, 9, 4, 3); R(x, '#7a1d24', 58, 16, 3, 3);
    });
  }

  /* ---- bus articulado del corredor (blanco con franja azul): dos cuerpos y fuelle. El jefe usa el mismo, más largo y abollado ---- */
  function articulado(jefe, frame) {
    var L = jefe ? 150 : 124;
    return mk(L, 30, function (x, w, h) {
      var a = Math.round(L * 0.52);
      function seg(x0, x1, front) {
        [x0 + 8, x1 - 18].forEach(function (wx) { R(x, TIRE, wx, 0, 8, h); });
        R(x, INK, x0, 2, x1 - x0, h - 4); R(x, '#ecebe6', x0 + 1, 3, x1 - x0 - 2, h - 6);
        R(x, '#2b5fa8', x0 + 1, 3, x1 - x0 - 2, 3); R(x, '#2b5fa8', x0 + 1, h - 6, x1 - x0 - 2, 3);
        for (var i = x0 + 4; i < x1 - 8; i += 8) { R(x, GLASS, i, 3, 6, 2); R(x, GLASS, i, h - 5, 6, 2); }
        R(x, '#c7c6c0', x0 + 6, 10, x1 - x0 - 14, 10);   // techo con el aire
        R(x, '#9e9d98', x0 + 10, 12, 10, 6);
        if (front) { R(x, GLASS, x1 - 8, 5, 6, h - 10); R(x, GLASS_HI, x1 - 7, 6, 1, h - 12); R(x, '#fff3b0', x1 - 2, 4, 1, 3); R(x, '#fff3b0', x1 - 2, h - 7, 1, 3); }
        else { R(x, '#b3122e', x0 + 1, 4, 1, 3); R(x, '#b3122e', x0 + 1, h - 7, 1, 3); }
      }
      seg(0, a - 3, false); seg(a + 3, w, true);
      for (var j = a - 3; j < a + 3; j++) R(x, (j % 2) ? '#2a2630' : '#45404c', j, 5, 1, h - 10);   // el fuelle
      zhead(x, w - 12, 6);
      if (jefe) {
        zhead(x, 30, h - 7); zhead(x, 60, 3); zhead(x, 98, h - 7); zhead(x, 120, 3);   // pasajeros asomados
        grime(x, w, h, 99, 70, 'rgba(40,30,20,.5)');
        R(x, '#7a1d24', 40, 12, 6, 4); R(x, '#7a1d24', 110, 9, 5, 5); R(x, '#5b5a55', 70, 4, 9, 2);
        if (frame) { R(x, '#ff2e88', w - 3, 4, 2, 3); R(x, '#ff2e88', w - 3, h - 7, 2, 3); }
      } else grime(x, w, h, 88, 30, 'rgba(40,30,20,.35)');
    });
  }

  /* ---- EL ARTICULADO (jefe): el mismo bus del corredor, 150×30, pero hecho chatarra de guerra: pintura pelada y oxidada, abolladuras,
     ventanas rotas con brazos zombies asomando, zombies montados en el techo, el aire acondicionado reventado, una defensa de fierros
     con púas soldada adelante y faros rojos. frame 1 = frenazo (luces de freno y faros encendidos) ---- */
  function articuladoJefe(frame) {
    var L = 150;
    return mk(L, 30, function (x, w, h) {
      var r = seeded(424242), a = 78, F = 142;                       // a = fuelle, F = donde empieza la defensa
      var WH = '#d9d6cc', WH_D = '#b4b0a4', WH_L = '#eeebe2', BLU = '#2b5fa8', BLU_D = '#1f467e', RUST = '#8a4a26', RUST_L = '#b8663a';
      function seg(x0, x1, front) {
        [x0 + 8, x1 - 20].forEach(function (wx) { R(x, TIRE, wx, 0, 9, h); R(x, '#3a3840', wx + 2, 0, 1, 2); R(x, '#3a3840', wx + 6, h - 2, 1, 2); });
        R(x, INK, x0, 2, x1 - x0, h - 4); R(x, WH, x0 + 1, 3, x1 - x0 - 2, h - 6);
        R(x, WH_L, x0 + 1, 3, x1 - x0 - 2, 1); R(x, WH_D, x0 + 1, h - 4, x1 - x0 - 2, 1);
        R(x, BLU, x0 + 1, 4, x1 - x0 - 2, 2); R(x, BLU, x0 + 1, h - 6, x1 - x0 - 2, 2); R(x, BLU_D, x0 + 1, 5, x1 - x0 - 2, 1); R(x, BLU_D, x0 + 1, h - 5, x1 - x0 - 2, 1);
        // ventanas laterales: rotas (oscuras con astillas) y alguna entera
        for (var i = x0 + 4; i < x1 - 8; i += 8) {
          var broken = r() < 0.6;
          R(x, broken ? '#14181e' : GLASS, i, 3, 6, 1); R(x, broken ? '#14181e' : GLASS, i, h - 4, 6, 1);
          if (broken) { R(x, '#8aa4b4', i + (r() * 5 | 0), 3, 1, 1); R(x, '#8aa4b4', i + (r() * 5 | 0), h - 4, 1, 1); }
        }
        // techo: placas con remaches, óxido y abolladuras
        R(x, '#c2beb2', x0 + 5, 8, x1 - x0 - 12, 14); R(x, '#a8a498', x0 + 5, 21, x1 - x0 - 12, 1);
        for (var k = x0 + 12; k < x1 - 8; k += 12) { R(x, '#a8a498', k, 8, 1, 14); R(x, '#d4d0c4', k + 1, 8, 1, 14); }
        for (var n = 0; n < 7; n++) { var rx = x0 + 6 + (r() * (x1 - x0 - 16) | 0), ry = 8 + (r() * 12 | 0), rw = 2 + (r() * 5 | 0); R(x, RUST, rx, ry, rw, 2); R(x, RUST_L, rx, ry, Math.max(1, rw - 2), 1); }
        for (n = 0; n < 4; n++) { var dx = x0 + 6 + (r() * (x1 - x0 - 16) | 0), dy = 9 + (r() * 10 | 0); R(x, '#8e8a80', dx, dy, 4, 3); R(x, '#d8d4c8', dx, dy, 4, 1); }
        // pintura azul pelada en el borde
        for (n = 0; n < 5; n++) { var px = x0 + 3 + (r() * (x1 - x0 - 8) | 0); R(x, RUST, px, 4 + (r() < 0.5 ? 0 : h - 10), 2 + (r() * 3 | 0), 1); }
        if (front) {
          R(x, '#1a2028', x1 - 9, 4, 7, h - 8); R(x, GLASS, x1 - 8, 5, 5, h - 10);   // parabrisas rajado
          x.fillStyle = '#c8d6e0'; [[0, 0], [1, 1], [2, 1], [1, 3], [3, 2], [2, 5], [3, 6], [1, 8], [4, 9], [2, 11], [3, 13], [1, 15]].forEach(function (q) { x.fillRect(x1 - 8 + q[0], 6 + q[1], 1, 1); });
        } else { R(x, '#e02040', x0 + 1, 4, 1, 3); R(x, '#e02040', x0 + 1, h - 7, 1, 3); }
      }
      seg(0, a - 3, false); seg(a + 3, F, true);
      for (var j = a - 3; j < a + 3; j++) R(x, (j % 2) ? '#2a2630' : '#45404c', j, 5, 1, h - 10);   // el fuelle
      R(x, '#8a2a2a', a - 2, 9, 4, 1); R(x, '#8a2a2a', a, 17, 3, 1);                                 // fuelle rajado
      // el aire acondicionado reventado: caja abierta con aspas y cables
      R(x, INK, 96, 10, 16, 10); R(x, '#7a7870', 97, 11, 14, 8); R(x, '#3a3840', 99, 12, 10, 6);
      R(x, '#9e9d98', 101, 13, 6, 1); R(x, '#9e9d98', 103, 12, 1, 6); R(x, '#e8c22a', 112, 12, 4, 1); R(x, '#c8402c', 112, 15, 5, 1);
      R(x, INK, 22, 10, 14, 10); R(x, '#8a8880', 23, 11, 12, 8); R(x, '#6a6860', 24, 12, 10, 6); for (var v = 25; v < 34; v += 2) R(x, '#4a4850', v, 12, 1, 6);
      // zombies montados en el techo (de arriba: cabeza, hombros y brazos estirados hacia adelante)
      function rider(cx, cy, reach, sh) {
        R(x, INK, cx - 4, cy - 3, 8, 7); R(x, sh, cx - 3, cy - 2, 6, 5); R(x, 'rgba(0,0,0,.25)', cx - 3, cy + 2, 6, 1);
        R(x, INK, cx + 1, cy - 4, reach + 2, 3); R(x, INK, cx + 1, cy + 2, reach + 2, 3);
        R(x, ZSKIN, cx + 2, cy - 3, reach, 1); R(x, ZSKIN, cx + 2, cy + 3, reach, 1); R(x, ZSKIN_D, cx + reach + 1, cy - 3, 1, 1); R(x, ZSKIN_D, cx + reach + 1, cy + 3, 1, 1);
        R(x, INK, cx - 1, cy - 2, 6, 5); R(x, ZSKIN, cx, cy - 1, 4, 3); R(x, '#4a3a2a', cx, cy - 1, 2, 3); R(x, '#d21f3c', cx + 3, cy, 1, 1);
      }
      rider(48, 14, 6, '#5a3a6a'); rider(66, 16, 5, '#2f6a4e'); rider(120, 14, 7, '#8a5a32');
      // brazos zombies saliendo por las ventanas rotas
      [[14, 0], [40, h - 2], [58, 0], [88, h - 2], [104, 0], [128, h - 2]].forEach(function (q, i) {
        var ax = q[0], top = q[1] === 0; R(x, INK, ax - 1, top ? 0 : h - 3, 4, 3); R(x, ZSKIN, ax, top ? 0 : h - 2, 2, 2); if (i % 2) R(x, ZSKIN_D, ax + 2, top ? 0 : h - 1, 1, 1);
      });
      zhead(x, F - 14, 7);                                           // el chofer
      // defensa de fierros con púas, soldada adelante
      R(x, INK, F - 1, 3, 3, h - 6); R(x, '#5a5a62', F, 4, 1, h - 8);
      for (var y = 4; y < h - 4; y += 4) { R(x, INK, F + 1, y - 1, 7, 3); R(x, '#7a7a84', F + 1, y, 5, 1); R(x, '#c8c8d0', F + 5, y, 2, 1); R(x, '#e8e8f0', F + 7, y, 1, 1); }
      R(x, RUST, F + 1, 8, 2, 1); R(x, RUST, F + 2, 20, 3, 1);
      // faros: rojos siempre, encendidos al frenar (aviso)
      R(x, INK, F - 3, 3, 3, 4); R(x, INK, F - 3, h - 7, 3, 4);
      R(x, frame ? '#ff5a7a' : '#b3122e', F - 2, 4, 1, 2); R(x, frame ? '#ff5a7a' : '#b3122e', F - 2, h - 6, 1, 2);
      if (frame) { R(x, '#ff2e88', 1, 4, 2, 3); R(x, '#ff2e88', 1, h - 7, 2, 3); R(x, '#ffd0e0', 1, 5, 1, 1); R(x, '#ffd0e0', 1, h - 6, 1, 1); }
      // manchas de sangre y mugre
      R(x, '#7a1d24', 40, 12, 6, 3); R(x, '#7a1d24', 41, 15, 2, 2); R(x, '#7a1d24', 132, 9, 4, 4); R(x, '#5a141a', 86, 18, 3, 2);
      grime(x, w, h, 99, 90, 'rgba(40,30,20,.45)');
    });
  }

  /* ---- auto abandonado (tico amarillo, sedán) y su chatarra ---- */
  function auto(v) {
    var c = ['#e8c31d', '#8a8f99', '#a33a2e', '#3c5a7a'][v % 4];
    return mk(36, 20, function (x, w, h) {
      body(x, w, h, { color: c, glass: 5, wheelA: 5, wheelB: 24 });
      R(x, 'rgba(0,0,0,.25)', 10, 6, 14, 8); R(x, GLASS, 7, 6, 3, 8);
      if (v % 4 === 0) { R(x, INK, 14, 8, 6, 4); R(x, '#f2f2f2', 15, 9, 4, 2); }   // el letrero de taxi
      grime(x, w, h, 120 + v, 12, 'rgba(0,0,0,.3)');
    });
  }
  function chatarra(w, h, seed) {
    return mk(w, h, function (x) {
      var r = seeded(seed);
      R(x, INK, 1, 2, w - 2, h - 4); R(x, '#3a3236', 2, 3, w - 4, h - 6);
      for (var i = 0; i < w * h / 10; i++) { x.fillStyle = r() < 0.5 ? '#5a4a40' : (r() < 0.5 ? '#2a2226' : '#7a3a22'); x.fillRect(2 + (r() * (w - 4)) | 0, 3 + (r() * (h - 6)) | 0, 2, 1); }
      R(x, '#e06a1c', (w / 2) | 0, (h / 2 - 1) | 0, 3, 2); R(x, '#ffe500', (w / 2 + 1) | 0, (h / 2 - 1) | 0, 1, 1);
    });
  }

  /* ---- zombie de a pie, de arriba (10×12): 2 pasos ---- */
  function zombi(v, f) {
    var ropa = ['#5d6b7a', '#7a5d4a', '#4a6b52', '#7a4a6b'][v % 4];
    return mk(10, 12, function (x) {
      R(x, INK, 2, 3, 6, 7); R(x, ropa, 3, 4, 4, 5);
      R(x, INK, f ? 0 : 1, 4, 2, 3); R(x, ZSKIN, f ? 0 : 1, 5, 1, 2); R(x, INK, f ? 8 : 7, 4, 2, 3); R(x, ZSKIN, f ? 9 : 8, 5, 1, 2);
      R(x, INK, 3, 0, 4, 4); R(x, ZSKIN, 4, 1, 2, 2);
      R(x, INK, 3, 10, 2, 2); R(x, INK, 5, f ? 9 : 10, 2, 2);
    });
  }

  /* ---- cosas de la pista ---- */
  var cono = mk(8, 8, function (x) { R(x, INK, 1, 1, 6, 6); R(x, '#ff6a1c', 2, 2, 4, 4); R(x, '#f2f2f2', 3, 3, 2, 2); });
  var hueco = mk(20, 12, function (x) { R(x, '#151317', 3, 1, 14, 10); R(x, '#151317', 1, 3, 18, 6); R(x, '#26232a', 4, 3, 12, 6); R(x, '#3e3a42', 2, 9, 5, 1); R(x, '#3e3a42', 13, 2, 5, 1); });
  var aceite = mk(28, 14, function (x) {
    R(x, 'rgba(10,8,14,.85)', 4, 2, 20, 10); R(x, 'rgba(10,8,14,.85)', 1, 4, 26, 6);
    R(x, 'rgba(120,80,200,.35)', 6, 4, 6, 2); R(x, 'rgba(60,200,180,.3)', 14, 7, 7, 2);
  });
  function caja(icon) {
    return mk(14, 14, function (x) {
      R(x, INK, 0, 0, 14, 14); R(x, '#a8743e', 1, 1, 12, 12); R(x, '#7a5028', 1, 6, 12, 2); R(x, '#7a5028', 6, 1, 2, 12);
      R(x, INK, 3, 3, 8, 8); icon(x);
    });
  }
  var pick = {
    llave: caja(function (x) { R(x, '#c9c9d2', 4, 6, 6, 2); R(x, '#c9c9d2', 4, 4, 2, 6); R(x, '#c9c9d2', 9, 5, 1, 4); }),
    botella: caja(function (x) { R(x, '#2f8f4e', 6, 4, 2, 2); R(x, '#3fc46a', 5, 6, 4, 4); }),
    llanta: caja(function (x) { R(x, '#3a3540', 4, 4, 6, 6); R(x, '#9a9aa6', 6, 6, 2, 2); }),
    sencillo: caja(function (x) { R(x, '#ffe500', 5, 5, 4, 4); R(x, '#d9a400', 6, 6, 2, 2); }),
    gasolina: caja(function (x) { R(x, '#d21f3c', 4, 4, 6, 6); R(x, '#ffe500', 6, 5, 2, 2); })
  };
  var piedra = mk(5, 5, function (x) { R(x, INK, 0, 1, 5, 3); R(x, INK, 1, 0, 3, 5); R(x, '#9a948a', 1, 1, 3, 3); R(x, '#c8c2b6', 1, 1, 1, 1); });
  var botella = mk(8, 5, function (x) { R(x, INK, 0, 0, 8, 5); R(x, '#2f8f4e', 1, 1, 5, 3); R(x, '#8ce0a8', 2, 1, 2, 1); R(x, '#1a4a2a', 6, 2, 1, 1); });
  var llanta = [0, 1].map(function (f) {
    return mk(12, 12, function (x) {
      R(x, INK, 2, 0, 8, 12); R(x, INK, 0, 2, 12, 8); R(x, '#2a2630', 3, 1, 6, 10); R(x, '#2a2630', 1, 3, 10, 6);
      R(x, '#9a9aa6', 4, 4, 4, 4); R(x, INK, 5, 5, 2, 2);
      R(x, '#45404c', f ? 3 : 8, f ? 2 : 8, 1, 1); R(x, '#45404c', f ? 8 : 3, f ? 8 : 2, 1, 1);
    });
  });
  var piedraZ = mk(6, 6, function (x) { R(x, INK, 0, 0, 6, 6); R(x, '#d21f3c', 1, 1, 4, 4); R(x, '#ff8a9a', 1, 1, 2, 1); });

  /* ---- la estación del corredor (isla con techo) ---- */
  function estacion(w) {
    return mk(w, 40, function (x) {
      R(x, INK, 0, 4, w, 32); R(x, '#a9a59b', 1, 5, w - 2, 30);
      R(x, '#ffe500', 1, 5, w - 2, 1); R(x, '#ffe500', 1, 34, w - 2, 1);   // borde amarillo del andén
      R(x, '#2b5fa8', 6, 8, w - 12, 24); R(x, '#3a72c0', 6, 8, w - 12, 3);   // techo
      for (var i = 10; i < w - 10; i += 14) R(x, '#1f467e', i, 11, 1, 21);
      R(x, '#5b5a55', 0, 0, 4, 40); R(x, '#5b5a55', w - 4, 0, 4, 40);   // rampas
    });
  }

  VX.arte = {
    combi: [combiJugador(0), combiJugador(1)],
    combiZ: [0, 1, 2].map(combiZ), moto: [0, 1, 2, 3].map(moto), bus: [0, 1, 2].map(bus),
    articulado: articulado(false, 0), jefe: [articuladoJefe(0), articuladoJefe(1)],
    auto: [0, 1, 2, 3].map(auto),
    chatarra: { s: chatarra(30, 16, 3), m: chatarra(44, 22, 7), l: chatarra(76, 26, 9) },
    zombi: [0, 1, 2, 3].map(function (v) { return [zombi(v, 0), zombi(v, 1)]; }),
    cono: cono, hueco: hueco, aceite: aceite, pick: pick,
    piedra: piedra, botella: botella, llanta: llanta, piedraZ: piedraZ,
    estacion: estacion
  };
})();
