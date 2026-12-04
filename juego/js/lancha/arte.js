/* ACHORADO — js/lancha/arte.js → ACH.lx.arte (CHORRILLOS.md §3.2, §4.2, §7).
   Todo el arte de la lancha, horneado UNA vez en lienzos chicos (pixel art, contorno oscuro de 1 px, sin suavizado):
   · texturas del mar por zona (carril, bajos, mar abierto, rompiente, arena, roca) con sus «mips» borrosos, para modo7.js;
   · el telón del horizonte por tramo (cielo de panza de burro al atardecer, Morro Solar con su cruz y el Cristo blanco, San Lorenzo y
     El Frontón, la costa lejana);
   · la costa de cada tramo en carteles (acantilado de Chorrillos con el malecón, Agua Dulce y sus sombrillas, los acantilados de Barranco,
     Miraflores con Larcomar, la costa hacia San Isidro con sus torres) — se pintan como sprites en la orilla y pasan al costado;
   · la lancha de Don Olaya con Alexander y Titina al timón (de espaldas), boyas rojas y verdes, letreros flotantes con flechas, rocas,
     lobos marinos en su boya, pelícanos y guanayes, barriles, redes, cajas, chalanas con remeros, lanchas piratas, motos acuáticas,
     la balandra, parapentes zombies, el galeón ardiendo, la lancha de los jefes (el Capitán Panzaeburro y la Contramaestre Garúa),
     el loro, y la escena de la Playa San Isidro.
   Arte original; nada de marcas reales. Los piratas son de cuento (parche, garfio de cartón, loro). Las letras de los letreros son una
   letra pixelada propia de 3 × 5 (los letreros se quedan en español, como los de la calle: IDIOMAS.md). */
(function () {
  'use strict';
  var ACH = window.ACH = window.ACH || {};
  var LX = ACH.lx = ACH.lx || {};

  var INK = '#131015', PINK = '#ff2e88', YEL = '#ffe500', GRN = '#1fe07a', WHITE = '#f2f2f2';
  var ZSK = '#7da35a', ZSK_D = '#567a3c', ZSK_L = '#9cc070', ZEYE = '#e9ecd5';

  function mk(w, h, fn) {
    var c = document.createElement('canvas'); c.width = w; c.height = h;
    var x = c.getContext('2d'); x.imageSmoothingEnabled = false; if (fn) fn(x, w, h); return c;
  }
  function R(x, c, a, b, w, h) { x.fillStyle = c; x.fillRect(a, b, w, h); }
  function P(x, c, a, b) { x.fillStyle = c; x.fillRect(a, b, 1, 1); }
  function seeded(s) { s = s >>> 0 || 1; return function () { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; }; }
  // trapecio pixelado: filas y0..y1, bordes que van de [l0, r0] a [l1, r1]
  function trap(x, c, y0, y1, l0, r0, l1, r1) {
    x.fillStyle = c;
    for (var y = y0; y <= y1; y++) { var t = y1 === y0 ? 0 : (y - y0) / (y1 - y0), l = Math.round(l0 + (l1 - l0) * t), r = Math.round(r0 + (r1 - r0) * t); if (r >= l) x.fillRect(l, y, r - l + 1, 1); }
  }
  function ellipse(x, c, cx, cy, rx, ry) {
    x.fillStyle = c;
    for (var y = -ry; y <= ry; y++) { var w = Math.round(rx * Math.sqrt(Math.max(0, 1 - (y * y) / (ry * ry + 0.0001)))); x.fillRect(Math.round(cx - w), Math.round(cy + y), w * 2 + 1, 1); }
  }
  // contorno de 1 px alrededor de lo pintado (lo hace legible a cualquier escala)
  function outline(c, col) {
    var x = c.getContext('2d'), w = c.width, h = c.height, d = x.getImageData(0, 0, w, h), a = d.data, add = [];
    for (var y = 0; y < h; y++) for (var i = 0; i < w; i++) {
      if (a[(y * w + i) * 4 + 3] > 40) continue;
      var n = (i > 0 && a[(y * w + i - 1) * 4 + 3] > 40) || (i < w - 1 && a[(y * w + i + 1) * 4 + 3] > 40) || (y > 0 && a[((y - 1) * w + i) * 4 + 3] > 40) || (y < h - 1 && a[((y + 1) * w + i) * 4 + 3] > 40);
      if (n) add.push(i, y);
    }
    x.fillStyle = col || INK; for (var k = 0; k < add.length; k += 2) x.fillRect(add[k], add[k + 1], 1, 1);
    return c;
  }
  function flipH(c) { return mk(c.width, c.height, function (x, w) { x.translate(w, 0); x.scale(-1, 1); x.drawImage(c, 0, 0); }); }
  function hex(c) { return [parseInt(c.substr(1, 2), 16), parseInt(c.substr(3, 2), 16), parseInt(c.substr(5, 2), 16)]; }
  function mixc(a, b, t) { var A = hex(a), B = hex(b); return '#' + [0, 1, 2].map(function (i) { var v = Math.round(A[i] + (B[i] - A[i]) * t); return ('0' + v.toString(16)).slice(-2); }).join(''); }

  /* ================= Letra pixelada 3 × 5 (letreros, nombre de la lancha) ================= */
  var GL = {
    A: '010101111101101', B: '110101110101110', C: '011100100100011', D: '110101101101110', E: '111100110100111', F: '111100110100100',
    G: '011100101101011', H: '101101111101101', I: '111010010010111', J: '001001001101010', K: '101101110101101', L: '100100100100111',
    M: '101111111101101', N: '110101101101101', O: '010101101101010', P: '110101110100100', Q: '010101101110011', R: '110101110101101',
    S: '011100010001110', T: '111010010010010', U: '101101101101111', V: '101101101101010', W: '101101111111101', X: '101101010101101',
    Y: '101101010010010', Z: '111001010100111', 'Ñ': '111000110101101',
    0: '111101101101111', 1: '010110010010111', 2: '110001010100111', 3: '110001010001110', 4: '101101111001001', 5: '111100110001110',
    6: '011100111101111', 7: '111001010010010', 8: '111101111101111', 9: '111101111001110',
    '!': '010010010000010', '¡': '010000010010010', '.': '000000000000010', '-': '000000111000000', "'": '010010000000000', '·': '000000010000000'
  };
  var GL5 = { '→': '0010000010111110001000100', '←': '0010001000111110100000100', '↑': '0010001110101010010000100' };
  var ACC = { 'Á': 'A', 'É': 'E', 'Í': 'I', 'Ó': 'O', 'Ú': 'U', 'Ü': 'U' };
  function textW(s) { var w = 0; for (var i = 0; i < s.length; i++) w += GL5[s[i]] ? 6 : 4; return Math.max(0, w - 1); }
  function text(x, s, a, b, col, sc) {
    sc = sc || 1; x.fillStyle = col;
    for (var i = 0; i < s.length; i++) {
      var ch = s[i].toUpperCase(); ch = ACC[ch] || ch;
      var g5 = GL5[ch], g = g5 || GL[ch], gw = g5 ? 5 : 3;
      if (g) for (var k = 0; k < g.length; k++) if (g[k] === '1') x.fillRect(a + (k % gw) * sc, b + ((k / gw) | 0) * sc, sc, sc);
      a += (gw + 1) * sc;
    }
  }

  /* ================= Alexander y Titina: colores del aspecto escogido (PERSONAJE.md) ================= */
  var LOOK = { piel: '#a8714c', pelo: '#34261f', poloA: '#1f2f66', poloB: '#e6e6e0', short: '#5d6150', titina: '#8e939b' };
  (function aspecto() {
    var O = {
      piel: { canela: '#a8714c', miel: '#bf8a5e', arena: '#cda07a', cafe: '#8a5a3c', cobre: '#74482e', chocolate: '#5a3826' },
      pelo: { negro: '#34261f', castano: '#5a3a24', cobrizo: '#7c3c20', rubio: '#c29a4a', canoso: '#9a968e', azul: '#2a3c7c' },
      polo: { rayas: ['#1f2f66', '#e6e6e0'], blanquirroja: ['#b3222c', '#e6e6e0'], rojinegra: ['#a21e26', '#24222a'], celeste: ['#3a7eb4', '#e6e6e0'],
        verdeamarilla: ['#2a6a3e', '#d6c85a'], morada: ['#5c2a70', '#e2d6e8'], negro: ['#26242c', '#3a3842'], blanco: ['#cfcfc8', '#e6e6e0'] },
      short: { olivo: '#5d6150', jean: '#3a4a6c', negro: '#2e2c32', caqui: '#9a8a62', buzo: '#24346a', rojo: '#7a2a28' },
      titina: { gris: '#8e939b', blanca: '#d6d4ce', cafe: '#8c6c52', negra: '#4e4c54' }
    };
    try {
      var s = JSON.parse(window.localStorage.getItem('achorado.personaje.v1') || 'null'); if (!s) return;
      if (O.piel[s.piel]) LOOK.piel = O.piel[s.piel];
      if (O.pelo[s.pelo]) LOOK.pelo = O.pelo[s.pelo];
      if (O.polo[s.polo]) { LOOK.poloA = O.polo[s.polo][0]; LOOK.poloB = O.polo[s.polo][1]; }
      if (O.short[s.short]) LOOK.short = O.short[s.short];
      if (O.titina[s.titina]) LOOK.titina = O.titina[s.titina];
    } catch (e) { /* de siempre */ }
  })();

  /* ================= Texturas del mar (256 × 256, se repiten) ================= */
  // zonas: 0 mar abierto (picado) · 1 carril · 2 bajos · 3 rompiente · 4 arena y canto rodado · 5 roca y tierra
  var ZONAS = [
    { base: '#466866', dark: '#395857', crest: '#6a8a84', foam: '#a5b8b0', foamN: 0.010, crestT: 0.80 },
    { base: '#335365', dark: '#2a4658', crest: '#4b6f83', foam: '#8ca7b2', foamN: 0.003, crestT: 0.86 },
    { base: '#4e8175', dark: '#3f6c60', crest: '#6b9d8c', foam: '#c3d3c6', foamN: 0.018, crestT: 0.74, sand: '#86906c', kelp: '#3a5a44' },
    { base: '#9dbbb3', dark: '#7fa59c', crest: '#d6e0da', foam: '#eef2ee', foamN: 0.20, crestT: 0.45 },
    { base: '#8a7e6c', dark: '#6e6457', crest: '#a1977f', foam: '#5e5549', foamN: 0.06, crestT: 0.9, ground: true },
    { base: '#4d433b', dark: '#3b332d', crest: '#62574b', foam: '#2f2924', foamN: 0.05, crestT: 0.9, ground: true }
  ];
  function abgr(c, a) { var h = hex(c); return ((a == null ? 255 : a) << 24 | h[2] << 16 | h[1] << 8 | h[0]) >>> 0; }
  // ruido de valores periódico (se repite cada 256)
  function vnoise(seed, cell) {
    var n = 256 / cell, r = seeded(seed), g = new Float32Array(n * n);
    for (var i = 0; i < g.length; i++) g[i] = r();
    return function (u, v) {
      var x = u / cell, y = v / cell, x0 = Math.floor(x), y0 = Math.floor(y), fx = x - x0, fy = y - y0;
      var a = g[((y0 % n + n) % n) * n + (x0 % n + n) % n], b = g[((y0 % n + n) % n) * n + ((x0 + 1) % n + n) % n];
      var c = g[(((y0 + 1) % n + n) % n) * n + (x0 % n + n) % n], d = g[(((y0 + 1) % n + n) % n) * n + ((x0 + 1) % n + n) % n];
      fx = fx * fx * (3 - 2 * fx); fy = fy * fy * (3 - 2 * fy);
      return a + (b - a) * fx + (c - a) * fy + (a - b - c + d) * fx * fy;
    };
  }
  function seaTex(z, i) {
    var t = new Uint32Array(65536), r = seeded(77 + i * 131), n1 = vnoise(11 + i, 32), n2 = vnoise(29 + i, 8), n3 = vnoise(5 + i, 64);
    var cB = abgr(z.base), cD = abgr(z.dark), cC = abgr(z.crest), cF = abgr(z.foam), cS = z.sand ? abgr(z.sand) : 0, cK = z.kelp ? abgr(z.kelp) : 0;
    var TAU = Math.PI * 2;
    for (var v = 0; v < 256; v++) for (var u = 0; u < 256; u++) {
      var c = cB, k = v * 256 + u;
      if (z.ground) {
        var g = n2(u, v) * 0.6 + n1(u, v) * 0.4;
        c = g < 0.38 ? cD : g > 0.66 ? cC : cB;
        if (r() < z.foamN) c = cF;
      } else {
        // olas largas (de suroeste a noreste) torcidas por ruido: crestas claras y senos oscuros
        var w = Math.sin(TAU * (3 * u + 5 * v) / 256 + n1(u, v) * 5.5) * 0.6 + Math.sin(TAU * (7 * u - 2 * v) / 256 + n3(u, v) * 4) * 0.4;
        var d = n2(u, v);
        if (w > z.crestT - d * 0.25) c = cC; else if (w < -0.35 - d * 0.2) c = cD;
        if (w > z.crestT + 0.12 && d > 0.55) c = cF;
        if (r() < z.foamN * (w > 0 ? 1.4 : 0.3)) c = cF;
        if (cS && n3(u, v) > 0.62) c = n2(u, v) > 0.5 ? cS : mixABGR(cS, cB);
        if (cK && n1(u * 2 % 256, v * 2 % 256) < 0.16) c = cK;
      }
      t[k] = c;
    }
    return t;
  }
  function mixABGR(a, b) { return (0xff000000 | (((a >> 16 & 255) + (b >> 16 & 255)) >> 1) << 16 | (((a >> 8 & 255) + (b >> 8 & 255)) >> 1) << 8 | (((a & 255) + (b & 255)) >> 1)) >>> 0; }
  function blur(t, rad) {
    var o = new Uint32Array(65536), n = (2 * rad + 1) * (2 * rad + 1);
    for (var v = 0; v < 256; v++) for (var u = 0; u < 256; u++) {
      var R0 = 0, G0 = 0, B0 = 0;
      for (var dv = -rad; dv <= rad; dv++) for (var du = -rad; du <= rad; du++) { var p = t[((v + dv) & 255) * 256 + ((u + du) & 255)]; R0 += p & 255; G0 += p >> 8 & 255; B0 += p >> 16 & 255; }
      o[v * 256 + u] = (0xff000000 | Math.round(B0 / n) << 16 | Math.round(G0 / n) << 8 | Math.round(R0 / n)) >>> 0;
    }
    return o;
  }
  function seaMips() {
    var m0 = ZONAS.map(seaTex);
    return [m0, m0.map(function (t) { return blur(t, 1); }), m0.map(function (t) { return blur(t, 3); })];
  }

  /* ================= El telón del horizonte (1920 × 112 = 360°) ================= */
  var PW = 1920, PH = 112;
  function col(brg) { return Math.round(((brg % 360) + 360) % 360 / 360 * PW); }
  // perfil de cerro: h(x) en [0..1] a partir de un ruido periódico
  function ridge(x, c, b0, b1, hmax, seed, colr, lit) {
    var r = seeded(seed), n = vnoise(seed, 16), a = col(b0), b = col(b1); if (b < a) b += PW;
    for (var i = a; i <= b; i++) {
      var t = (i - a) / Math.max(1, b - a), env = Math.sin(Math.PI * t), hh = Math.round(hmax * env * (0.6 + 0.4 * n(i & 255, (seed * 7) & 255)));
      if (hh <= 0) continue;
      var px = i % PW; R(x, colr, px, PH - hh, 1, hh);
      if (lit && t < 0.5 && r() < 0.6) R(x, lit, px, PH - hh, 1, 1);
    }
  }
  function sky(x) {
    var g = x.createLinearGradient(0, 0, 0, PH);
    g.addColorStop(0, '#7f7a86'); g.addColorStop(0.45, '#9d969b'); g.addColorStop(0.8, '#c3ae9e'); g.addColorStop(1, '#d9bfa4');
    x.fillStyle = g; x.fillRect(0, 0, PW, PH);
    // el sol detrás de la panza de burro, al oeste, bajito: anillos escalonados
    var sx = col(258), sy = 74;
    [[70, 22, 'rgba(240,206,160,0.18)'], [46, 15, 'rgba(244,214,170,0.22)'], [28, 9, 'rgba(250,226,186,0.3)'], [14, 5, 'rgba(255,238,206,0.45)']].forEach(function (q) { ellipse(x, q[2], sx, sy, q[0], q[1]); });
    // bancos de nubes: franjas horizontales claras y oscuras (periódicas)
    var n = vnoise(91, 32), n2 = vnoise(17, 8);
    for (var y = 0; y < PH - 14; y += 2) for (var i = 0; i < PW; i += 4) {
      var v = n((i * 0.5) & 255, (y * 3) & 255) * 0.7 + n2((i * 0.25) & 255, (y * 5) & 255) * 0.3;
      if (v > 0.66) R(x, 'rgba(214,206,206,' + (0.10 + (v - 0.66) * 0.5).toFixed(2) + ')', i, y, 4, 2);
      else if (v < 0.3) R(x, 'rgba(90,84,98,' + (0.08 + (0.3 - v) * 0.3).toFixed(2) + ')', i, y, 4, 2);
    }
  }
  function morro(x, scale) {   // el Morro Solar al sur, con la cruz de torres y el Cristo blanco en el cerro vecino
    var c = col(192), w = Math.round(150 * scale), hmax = Math.round(52 * scale);
    for (var i = -w; i <= w; i++) {
      var t = i / w, hh = Math.round(hmax * (1 - t * t) * (0.86 + 0.14 * Math.sin(i * 0.21)) - (t > 0.55 ? (t - 0.55) * hmax * 0.7 : 0));
      if (hh <= 0) continue;
      var px = (c + i + PW) % PW; R(x, '#6b6254', px, PH - hh, 1, hh); R(x, '#7d735f', px, PH - hh, 1, Math.min(hh, 2));
      if (i < 0 && (i & 3) === 0) R(x, '#8a7f68', px, PH - hh + 2, 1, Math.max(0, hh - 2));
    }
    // camino serpenteante
    for (var k = 0; k < 6; k++) R(x, '#958a72', (c - w / 2 + k * 9 * scale + PW) % PW | 0, PH - Math.round(hmax * (0.25 + k * 0.1)), Math.max(1, 6 * scale | 0), 1);
    // la cruz de celosía (torres) arriba
    var cx = (c - Math.round(8 * scale) + PW) % PW, top = PH - hmax - Math.round(14 * scale), ch = Math.round(14 * scale);
    if (scale > 0.35) {
      R(x, '#3d3a3e', cx, top, Math.max(1, scale * 2 | 0), ch); R(x, '#3d3a3e', cx - Math.round(5 * scale), top + Math.round(4 * scale), Math.round(11 * scale) + 1, Math.max(1, scale * 2 | 0));
      R(x, '#e6dcc0', cx, top, 1, 1);
      // antenas
      R(x, '#4a464c', (c + Math.round(20 * scale)) % PW, PH - hmax - Math.round(8 * scale), 1, Math.round(9 * scale));
    }
    // el Cristo blanco en el cerro vecino (más bajo, al este)
    var c2 = (c - Math.round(105 * scale) + PW) % PW, h2 = Math.round(30 * scale);
    for (var j = -Math.round(44 * scale); j <= Math.round(44 * scale); j++) { var tt = j / (44 * scale), hh2 = Math.round(h2 * (1 - tt * tt)); if (hh2 > 0) R(x, '#706756', (c2 + j + PW) % PW, PH - hh2, 1, hh2); }
    if (scale > 0.35) { var sh = Math.round(10 * scale); R(x, '#f4f0e6', c2, PH - h2 - sh, Math.max(1, scale * 2 | 0), sh); R(x, '#f4f0e6', c2 - Math.round(3 * scale), PH - h2 - sh + Math.round(2 * scale), Math.round(7 * scale) + 1, 1); }
  }
  function sanLorenzo(x, scale) {
    // la isla más grande del Perú, larga y parda al noroeste; El Frontón pegado a ella
    ridge(x, 0, 286, 334, Math.round(22 * scale), 5, '#7c716e', '#968a82');
    ridge(x, 0, 280, 285, Math.round(6 * scale), 9, '#776c69');
    R(x, 'rgba(201,193,182,0.5)', col(279), PH - 1, col(336) - col(279), 1);
  }
  function costaLejana(x, hN, hE, seed) {
    // al norte, la costa que sigue (baja y brumosa) y La Punta finita; al este, el acantilado de la Costa Verde
    ridge(x, 0, 330, 40, hN, seed, '#8e8b90');
    ridge(x, 0, 25, 175, hE, seed + 3, '#8a7f74', '#a09282');
    var r = seeded(seed + 9);
    for (var i = col(30); i < col(160); i += 3) if (r() < 0.35) { var hh = 2 + (r() * 5 | 0), base = PH - Math.round(hE * Math.sin(Math.PI * (i - col(25)) / (col(175) - col(25)))); R(x, r() < 0.5 ? '#a39a94' : '#8d8790', i, base - hh, 2, hh); }
    R(x, '#8a878e', col(342), PH - 3, col(352) - col(342), 2);
  }
  function horizonLine(x) { R(x, 'rgba(214,204,190,0.8)', 0, PH - 1, PW, 1); }
  var PANO_DEF = {
    bahia:      { morro: 1.0, sl: 0.55, hN: 5, hE: 16 },
    aguadulce:  { morro: 0.8, sl: 0.65, hN: 6, hE: 17 },
    barranco:   { morro: 0.6, sl: 0.8, hN: 7, hE: 20 },
    miraflores: { morro: 0.45, sl: 0.95, hN: 8, hE: 21 },
    sanisidro:  { morro: 0.34, sl: 1.15, hN: 9, hE: 18 }
  };
  function pano(id) {
    var d = PANO_DEF[id] || PANO_DEF.bahia;
    var c = mk(PW, PH, function (x) { sky(x); costaLejana(x, d.hN, d.hE, id.length * 13); sanLorenzo(x, d.sl); morro(x, d.morro); horizonLine(x); });
    c.top = '#7f7a86';
    return c;
  }

  /* ================= La costa por tramos (carteles de 128 × 80 = 320 × 200 unidades) ================= */
  var CW = 128, CH = 80;
  // acantilado: cara de tierra desde la fila top (ruidosa) hasta la base, con vetas y estratos; luz de la tarde por el oeste (izquierda)
  function cliff(x, top, colr, dark, lit, seed, rough) {
    var n = vnoise(seed, 16), r = seeded(seed);
    var prof = [];
    for (var i = 0; i < CW; i++) prof[i] = Math.round(top + (n((i * 2) & 255, seed & 255) - 0.5) * (rough || 8));
    for (var i2 = 0; i2 < CW; i2++) {
      R(x, colr, i2, prof[i2], 1, CH - prof[i2]);
      for (var y = prof[i2] + 2; y < CH; y += 5 + ((i2 * 7 + y) % 3)) if (r() < 0.5) R(x, dark, i2, y, 1, 1 + (r() * 2 | 0));
      if (r() < 0.12) R(x, dark, i2, prof[i2] + 3 + (r() * 10 | 0), 1, 8 + (r() * 18 | 0));   // cárcavas
      if (i2 > 0 && prof[i2] < prof[i2 - 1]) R(x, lit, i2, prof[i2], 1, prof[i2 - 1] - prof[i2] + 1);
      R(x, lit, i2, prof[i2], 1, 1);
    }
    return prof;
  }
  function beach(x, y0, colr, stones, seed) {
    var r = seeded(seed); R(x, colr, 0, y0, CW, CH - y0);
    for (var i = 0; i < CW * (CH - y0) / 6; i++) P(x, r() < 0.5 ? stones : mixc(colr, '#ffffff', 0.15), (r() * CW) | 0, y0 + ((r() * (CH - y0)) | 0));
  }
  function road(x, y, h) { R(x, '#5a5660', 0, y, CW, h); R(x, '#7a7680', 0, y, CW, 1); for (var i = 2; i < CW; i += 10) R(x, '#d8d4c8', i, y + (h >> 1), 5, 1); }
  function house(x, a, base, w, h, colr, r) {
    R(x, colr, a, base - h, w, h); R(x, mixc(colr, '#000000', 0.25), a + w - 1, base - h, 1, h);
    R(x, mixc(colr, '#ffffff', 0.3), a, base - h, w, 1);
    for (var wy = base - h + 2; wy < base - 2; wy += 4) for (var wx = a + 1; wx < a + w - 2; wx += 3) R(x, r() < 0.3 ? '#f0d890' : '#3a3540', wx, wy, 2, 2);
    if (r() < 0.5) { R(x, '#6b4a30', a - 1, base - h + 4, w + 2, 1); }   // balcón
  }
  function tower(x, a, base, w, h, colr, r) {
    R(x, colr, a, base - h, w, h); R(x, mixc(colr, '#000000', 0.3), a + w - 2, base - h, 2, h); R(x, mixc(colr, '#ffffff', 0.25), a, base - h, 1, h);
    for (var wy = base - h + 2; wy < base - 1; wy += 3) for (var wx = a + 1; wx < a + w - 2; wx += 2) if (r() < 0.55) P(x, r() < 0.25 ? '#ffe6a8' : mixc(colr, '#000000', 0.4), wx, wy);
  }
  var HOUSE_COLS = ['#d9c7a0', '#c98a6a', '#9fb7c0', '#e3dccb', '#c7a8c8', '#b7c79a', '#e0b070'];
  function costaBahia(v) {
    return mk(CW, CH, function (x) {
      var r = seeded(300 + v);
      var prof = cliff(x, 44, '#8f7a5c', '#6f5e48', '#b29a72', 300 + v, 6);
      // casas del malecón con baranda y faroles
      var a = 2;
      while (a < CW - 10) {
        var w = 10 + (r() * 10 | 0), h = 8 + (r() * 10 | 0), base = Math.min(prof[a], prof[Math.min(CW - 1, a + w)]) + 1;
        if (v === 1 && a > 40 && a < 60) {   // iglesia blanca de torre (genérica)
          R(x, '#ece6d6', a, base - 16, 18, 16); R(x, '#d6ceb8', a + 17, base - 16, 1, 16); trap(x, '#ece6d6', base - 30, base - 16, a + 6, a + 11, a + 4, a + 13);
          R(x, '#3a3540', a + 7, base - 26, 3, 4); R(x, '#c0a050', a + 8, base - 34, 1, 4); R(x, '#c0a050', a + 7, base - 33, 3, 1); R(x, '#5a4030', a + 7, base - 7, 4, 7); a += 22; continue;
        }
        house(x, a, base, w, h, HOUSE_COLS[(r() * HOUSE_COLS.length) | 0], r); a += w + 1 + (r() * 3 | 0);
      }
      for (var i = 0; i < CW; i += 3) R(x, '#e8e4d8', i, prof[i] - 2, 1, 2);
      R(x, '#e8e4d8', 0, Math.min.apply(null, prof) - 2, 0, 0);
      for (var l = 8; l < CW; l += 30) { R(x, '#3a3540', l, prof[l] - 9, 1, 8); R(x, '#fff0b0', l - 1, prof[l] - 10, 3, 2); }
      // playa de canto rodado con botes varados
      beach(x, 70, '#8a7e6c', '#6e6457', 310 + v);
      for (var b = 0; b < 3; b++) { var bx = 10 + b * 40 + (r() * 12 | 0), bc = ['#2a6ec8', '#d8202c', '#1fa05a', '#ffe500'][(r() * 4) | 0]; trap(x, bc, 72, 76, bx, bx + 14, bx + 2, bx + 12); R(x, '#f2efe6', bx + 1, 72, 13, 1); }
    });
  }
  function costaAguaDulce(v) {
    return mk(CW, CH, function (x) {
      var r = seeded(400 + v);
      var prof = cliff(x, 30, '#8b7d5e', '#6c5f47', '#a89670', 400 + v, 7);
      // la vegetación del acantilado
      for (var i = 0; i < CW; i++) if (r() < 0.5) R(x, r() < 0.5 ? '#5f7a44' : '#4c6638', i, prof[i] + 4 + (r() * 14 | 0), 1, 2 + (r() * 4 | 0));
      if (v === 2) for (var k = 0; k < 4; k++) { var wx2 = 14 + k * 30; for (var yy = prof[wx2] + 2; yy < 58; yy++) if ((yy + k) % 3) P(x, '#d8e8ee', wx2 + ((yy >> 3) & 1), yy); }   // los «chorrillos» de agua dulce
      road(x, 56, 5);
      // arena con sombrillas de colores y bañistas
      beach(x, 61, '#a08f72', '#857760', 410 + v);
      var cols = [PINK, YEL, '#2a6ec8', GRN, '#d8202c', '#ff8a1c'];
      for (var s = 0; s < 7; s++) {
        var sx = 4 + s * 18 + (r() * 8 | 0), sy = 66 + (r() * 6 | 0), c = cols[(r() * cols.length) | 0];
        R(x, '#e8e4d8', sx + 4, sy - 5, 1, 7); trap(x, c, sy - 9, sy - 6, sx + 3, sx + 6, sx, sx + 9); P(x, '#ffffff', sx + 4, sy - 9);
        if (r() < 0.7) { R(x, r() < 0.5 ? ZSK : '#c58a5a', sx + 9, sy - 2, 2, 4); R(x, c, sx + 9, sy + 1, 2, 2); }
      }
    });
  }
  function costaBarranco(v) {
    return mk(CW, CH, function (x) {
      var r = seeded(500 + v);
      var prof = cliff(x, 14, '#7c6a52', '#5e503e', '#9c8566', 500 + v, 10);
      for (var i = 0; i < CW; i++) if (r() < 0.25) R(x, '#5c7040', i, prof[i] + 10 + (r() * 30 | 0), 1, 2);
      var a = 1;
      while (a < CW - 8) { var w = 8 + (r() * 9 | 0), h = 6 + (r() * 9 | 0); house(x, a, prof[a] + 1, w, h, HOUSE_COLS[(r() * HOUSE_COLS.length) | 0], r); a += w + 2 + (r() * 6 | 0); }
      if (v === 1) for (var z = 0; z < 7; z++) { var zx = 50 + (z % 2 ? 10 : 0); R(x, '#b8ab90', zx, 24 + z * 6, 11, 1); R(x, '#b8ab90', zx + (z % 2 ? 0 : 10), 24 + z * 6, 1, 6); }   // bajada en zigzag
      road(x, 66, 4);
      beach(x, 70, '#7a7266', '#5e574e', 510 + v);
    });
  }
  function costaMiraflores(v) {
    return mk(CW, CH, function (x) {
      var r = seeded(600 + v);
      var prof = cliff(x, 16, '#7f6f58', '#5f5242', '#a08a6a', 600 + v, 6);
      // la «costa verde»: mantos de vegetación en la ladera
      for (var g = 0; g < 9; g++) { var gx = (r() * CW) | 0, gy = 24 + (r() * 30 | 0); ellipse(x, r() < 0.5 ? '#557a3e' : '#486b34', gx, gy, 6 + (r() * 8 | 0), 2 + (r() * 3 | 0)); }
      // edificios arriba
      var a = 0;
      while (a < CW - 6) { var w = 7 + (r() * 7 | 0), h = 10 + (r() * 18 | 0); tower(x, a, prof[a] + 1, w, h, ['#b8b4ae', '#9aa6b0', '#d4ccbe', '#a8a090'][(r() * 4) | 0], r); a += w + 1 + (r() * 4 | 0); }
      if (v === 1) {   // Larcomar: terrazas metidas dentro del acantilado, con vidrios y luces cálidas
        for (var t = 0; t < 4; t++) { var ty = 20 + t * 10, tx = 24 - t * 4, tw = 78 + t * 8; R(x, INK, tx - 1, ty - 1, tw + 2, 10); R(x, '#f2ede2', tx, ty, tw, 2); R(x, '#34485a', tx + 1, ty + 2, tw - 2, 6); for (var lx = tx + 3; lx < tx + tw - 3; lx += 4) R(x, (lx >> 2) % 3 ? '#ffd890' : '#fff2c8', lx, ty + 3, 2, 3); R(x, '#f2ede2', tx, ty + 8, tw, 1); }
        R(x, '#f2ede2', 52, 13, 26, 6); R(x, INK, 52, 19, 26, 1); R(x, PINK, 54, 15, 22, 2);   // el puente de entrada
      }
      if (v === 2) { R(x, '#ece8dc', 40, 60, 30, 6); R(x, '#d0c8b4', 40, 59, 30, 1); for (var wx = 42; wx < 68; wx += 4) R(x, '#3c4c5c', wx, 62, 2, 2); }   // un club de playa (genérico)
      road(x, 66, 4);
      beach(x, 70, '#7a7266', '#5e574e', 610 + v);
    });
  }
  function costaSanIsidro(v) {
    return mk(CW, CH, function (x) {
      var r = seeded(700 + v);
      // torres de San Isidro detrás del borde del acantilado
      for (var a = 2; a < CW - 6;) { var w = 8 + (r() * 8 | 0), h = 22 + (r() * 30 | 0); tower(x, a, 36, w, h, ['#8ea2b4', '#a8b4c0', '#7c8c9c', '#c0c4c6'][(r() * 4) | 0], r); a += w + 2 + (r() * 6 | 0); }
      var prof = cliff(x, 32, '#7a6c58', '#5c5040', '#9a8668', 700 + v, 5);
      for (var g = 0; g < 6; g++) ellipse(x, '#4e723a', (r() * CW) | 0, 42 + (r() * 16 | 0), 7, 2);
      road(x, 64, 4);
      beach(x, 68, '#7e7668', '#5e574e', 710 + v);
      if (v === 1) { R(x, '#e8e4d8', 60, 58, 1, 10); R(x, '#d8202c', 61, 58, 6, 3); }   // una banderita en la Playa San Isidro
      void prof;
    });
  }
  function costas() {
    var o = {};
    o.bahia = [0, 1, 2].map(costaBahia); o.aguadulce = [0, 1, 2].map(costaAguaDulce); o.barranco = [0, 1, 2].map(costaBarranco);
    o.miraflores = [0, 2, 0].map(costaMiraflores); o.larcomar = costaMiraflores(1); o.sanisidro = [0, 1, 0].map(costaSanIsidro);
    return o;
  }

  /* ================= La lancha de Don Olaya, con Alexander y Titina al timón (de espaldas) ================= */
  function lancha(frame) {
    return outline(mk(64, 48, function (x) {
      // interior de la lancha (cubierta de madera) y la proa con el cañoncito
      trap(x, '#7a5232', 14, 27, 24, 39, 8, 55); trap(x, '#8d6240', 15, 26, 25, 38, 10, 53);
      for (var y = 17; y < 27; y += 3) R(x, '#6d4829', 10, y, 44, 1);
      trap(x, '#e9e2cf', 8, 14, 30, 33, 24, 39);                                       // la proa
      R(x, '#2a2630', 30, 4, 4, 8); R(x, '#4a4650', 31, 4, 2, 7); R(x, '#111', 31, 3, 2, 1);     // el cañón de proa
      // Alexander de espaldas: pelo, cuello, polo a rayas, brazos al timón, short
      var px0 = 26;
      R(x, LOOK.short, px0, 22, 12, 5);
      R(x, LOOK.piel, px0 + 2, 26, 3, 2); R(x, LOOK.piel, px0 + 7, 26, 3, 2);
      for (var s = 0; s < 9; s++) R(x, s % 3 === 2 ? LOOK.poloB : LOOK.poloA, px0, 12 + s, 12, 1);
      R(x, LOOK.piel, px0 - 3, 14, 3, 3); R(x, LOOK.piel, px0 + 12, 14, 3, 3);       // brazos
      R(x, LOOK.piel, px0 + 4, 10, 4, 2);
      R(x, LOOK.pelo, px0 + 2, 3, 8, 8); R(x, LOOK.pelo, px0 + 3, 2, 6, 1); R(x, LOOK.piel, px0 + 1, 7, 1, 2); R(x, LOOK.piel, px0 + 10, 7, 1, 2);
      R(x, mixc(LOOK.pelo, '#ffffff', 0.25), px0 + 4, 3, 3, 1);
      // Titina en el hombro derecho
      var tc = LOOK.titina, tx = px0 + 11, ty = 7;
      R(x, tc, tx, ty, 5, 4); R(x, mixc(tc, '#000000', 0.3), tx, ty + 3, 5, 1); R(x, '#3f9a7c', tx + 1, ty + 1, 2, 1); R(x, '#8a5aa6', tx + 3, ty + 1, 1, 1);
      R(x, tc, tx + 1, ty - 2, 3, 2); P(x, '#e07a2a', tx + 3, ty - 2); R(x, mixc(tc, '#000000', 0.35), tx - 1, ty + 1, 1, 3);
      // la borda y el espejo de popa: blanco, franja azul con el nombre, fondo rojo
      R(x, '#5a3a20', 4, 27, 56, 2); R(x, '#8a6040', 4, 27, 56, 1);
      trap(x, '#e9e2cf', 29, 33, 4, 59, 6, 57);
      trap(x, '#2a6ec8', 34, 37, 6, 57, 8, 55);
      trap(x, '#b3222c', 38, 41, 8, 55, 11, 52);
      text(x, 'DON', 13, 30, '#2a2630'); text(x, 'OLAYA', 38, 30, '#2a2630');   // el nombre, a los dos lados del motor
      // el motor fuera de borda
      R(x, '#1c1a20', 28, 23, 9, 9); R(x, PINK, 28, 26, 9, 1); R(x, '#3a3640', 29, 23, 7, 1);
      R(x, '#55505a', 31, 32, 3, 10); R(x, '#2a2630', 30, 41, 5, 2);
      // espuma de la hélice
      var f = frame ? 1 : 0;
      R(x, '#e8f0ec', 26 - f, 43, 13 + f * 2, 2); R(x, '#ffffff', 28 + f, 45, 9 - f * 2, 2); P(x, '#ffffff', 24 + f * 3, 42); P(x, '#ffffff', 39 - f * 3, 42);
    }));
  }
  // la Contramaestre Garúa trepada en la popa (abordaje): se dibuja encima de la lancha
  function garuaAbordo(frame) {
    return outline(mk(18, 26, function (x) {
      var o = frame ? 1 : 0;
      R(x, '#d8202c', 5, 1 + o, 8, 3); R(x, '#a01020', 12, 2 + o, 3, 2);         // pañuelo
      R(x, ZSK, 5, 4 + o, 8, 6); P(x, ZEYE, 7, 6 + o); P(x, ZEYE, 10, 6 + o); R(x, '#2a2630', 7, 8 + o, 4, 1);
      R(x, '#3a4a6c', 4, 10 + o, 10, 8); R(x, '#e6e6e0', 4, 12 + o, 10, 1); R(x, '#e6e6e0', 4, 15 + o, 10, 1);
      R(x, ZSK, 1, 11 - o, 3, 3); R(x, ZSK, 14, 11 + o, 3, 3);
      R(x, '#2a2630', 5, 18, 3, 7); R(x, '#2a2630', 10, 18, 3, 7);
      R(x, '#b8c8d8', 2, 20 + o, 1, 2); R(x, '#b8c8d8', 15, 17 - o, 1, 2);           // gotitas: siempre mojada
    }));
  }

  /* ================= Boyas, letreros, rocas, lobos marinos ================= */
  function boya(c, cd) {
    return outline(mk(10, 18, function (x) {
      R(x, '#3a3540', 4, 0, 2, 3); R(x, YEL, 4, 0, 2, 1);                       // luz
      trap(x, c, 3, 11, 3, 6, 1, 8); R(x, cd, 7, 4, 1, 8); R(x, mixc(c, '#ffffff', 0.35), 3, 4, 1, 6);
      R(x, '#f2efe6', 1, 8, 8, 1);
      R(x, '#2a2630', 0, 12, 10, 3); R(x, '#46404e', 1, 12, 8, 1);
      R(x, 'rgba(230,240,236,0.9)', 0, 15, 10, 2); P(x, '#ffffff', 2, 16); P(x, '#ffffff', 7, 15);
    }));
  }
  function lobo(frame) {   // lobo marino echado en una boya: frame 0 echado, 1 ladrando
    return outline(mk(26, 22, function (x) {
      R(x, '#2a2630', 4, 15, 18, 4); R(x, '#46404e', 5, 15, 16, 1); trap(x, '#d8202c', 10, 14, 9, 16, 7, 18);
      R(x, 'rgba(230,240,236,0.9)', 3, 19, 20, 2);
      var b = '#5e4a3a', bl = '#7a6450';
      trap(x, b, 8, 13, 4, 18, 2, 22); R(x, bl, 5, 8, 10, 1);
      if (frame) { R(x, b, 16, 1, 5, 8); R(x, bl, 16, 1, 1, 6); R(x, '#2a1515', 19, 4, 3, 2); P(x, INK, 18, 2); R(x, b, 20, 0, 2, 2); }
      else { R(x, b, 17, 4, 6, 5); R(x, bl, 17, 4, 2, 1); P(x, INK, 20, 5); R(x, '#3a2a20', 22, 6, 2, 2); }
      R(x, b, 1, 10, 3, 2); R(x, b, 22, 11, 3, 2);
      P(x, '#d8c8b0', 21, 7); P(x, '#d8c8b0', 23, 7);   // bigotes
    }));
  }
  function letrero(txt, mode) {
    var tw = textW(txt), w = tw + 8, h = 18;
    var c = mk(w, h, function (x) {
      var bg = mode === 'peligro' ? '#d8202c' : YEL, fg = mode === 'peligro' ? WHITE : INK, br = mode === 'peligro' ? YEL : PINK;
      R(x, br, 0, 0, w, 11); R(x, bg, 1, 1, w - 2, 9); text(x, txt, 4, 3, fg);
      R(x, '#3a3540', (w >> 1) - 1, 11, 2, 3); R(x, '#3a3540', 3, 11, 2, 3); R(x, '#3a3540', w - 5, 11, 2, 3);
      R(x, '#ff8a1c', 1, 13, w - 2, 3); R(x, '#c8641a', 1, 15, w - 2, 1);              // flotador
      R(x, 'rgba(230,240,236,0.9)', 0, 16, w, 2);
    });
    return outline(c);
  }
  function roca(v) {
    var S = [[30, 18], [22, 14], [38, 24]][v];
    return outline(mk(S[0], S[1], function (x, w, h) {
      var r = seeded(800 + v);
      for (var i = 0; i < w; i++) { var t = (i - w / 2) / (w / 2), hh = Math.round((h - 3) * Math.sqrt(Math.max(0, 1 - t * t)) * (0.75 + r() * 0.25)); R(x, '#5a524a', i, h - 3 - hh, 1, hh); if (i < w / 2) R(x, '#7a7066', i, h - 3 - hh, 1, Math.max(1, hh >> 2)); }
      for (var k = 0; k < w / 3; k++) P(x, '#ece8de', (w * 0.2 + r() * w * 0.6) | 0, (h * 0.15 + r() * h * 0.25) | 0);   // guano
      R(x, 'rgba(236,242,238,0.95)', 0, h - 3, w, 3); for (var j = 0; j < w; j += 3) P(x, '#ffffff', j, h - 4);
    }));
  }
  function ola() {   // ola rampa: cresta blanca enroscada sobre agua verde
    return mk(96, 16, function (x, w) {
      for (var i = 0; i < w; i++) {
        var t = i / w, hh = Math.round(9 + Math.sin(t * Math.PI) * 3 + Math.sin(i * 0.7) * 1);
        R(x, '#4f8a84', i, 16 - hh, 1, hh); R(x, '#6faaa0', i, 16 - hh + 2, 1, 2);
        R(x, '#e8f2ee', i, 16 - hh, 1, 2); if (i % 4 === 0) P(x, '#ffffff', i, 15 - hh);
      }
      R(x, 'rgba(255,255,255,0.7)', 0, 14, w, 2);
    });
  }

  /* ================= Fauna ================= */
  function pelicano(frame) {
    return outline(mk(20, 12, function (x) {
      R(x, '#8a8478', 5, 5, 9, 3); R(x, '#6e685e', 5, 7, 9, 1);
      R(x, '#e6e0d0', 13, 3, 3, 3); P(x, INK, 14, 4); R(x, '#d8a848', 16, 4, 4, 1); R(x, '#c08a3a', 16, 5, 3, 1);
      R(x, '#6e685e', 2, 6, 3, 1);
      if (frame) { R(x, '#7a746a', 6, 1, 7, 4); R(x, '#5e584e', 6, 1, 7, 1); } else { R(x, '#7a746a', 6, 8, 7, 3); R(x, '#5e584e', 6, 10, 7, 1); }
    }));
  }
  function guanay(frame) { return mk(7, 4, function (x) { R(x, '#1a1820', 2, 1, 3, 2); if (frame) { R(x, '#1a1820', 0, 0, 2, 1); R(x, '#1a1820', 5, 0, 2, 1); } else { R(x, '#1a1820', 0, 2, 2, 1); R(x, '#1a1820', 5, 2, 2, 1); } P(x, '#f2efe6', 3, 1); }); }

  /* ================= Cosas que flotan ================= */
  function barril() {
    return outline(mk(14, 16, function (x) {
      R(x, '#8a5a30', 2, 1, 10, 12); R(x, '#a8743e', 3, 1, 3, 12); R(x, '#5a3a1e', 2, 3, 10, 1); R(x, '#5a3a1e', 2, 10, 10, 1);
      R(x, '#d8202c', 4, 5, 6, 4); text(x, '!', 6, 4, YEL);
      R(x, 'rgba(236,242,238,0.95)', 0, 13, 14, 3);
    }));
  }
  function redPesca() {
    return mk(44, 10, function (x) {
      for (var i = 0; i < 44; i += 3) { R(x, '#2a2630', i, 4 + ((i >> 1) & 1), 1, 4); }
      R(x, '#2a2630', 0, 4, 44, 1); R(x, '#2a2630', 0, 7, 44, 1);
      for (var k = 1; k < 44; k += 7) { R(x, '#e8c070', k, 2, 4, 3); R(x, '#a8803a', k, 4, 4, 1); }
      R(x, 'rgba(236,242,238,0.8)', 0, 8, 44, 2);
    });
  }
  var ICON = {
    casco: function (x) { R(x, '#c9c9be', 4, 4, 6, 2); R(x, '#c9c9be', 3, 3, 2, 4); R(x, '#c9c9be', 9, 3, 2, 4); R(x, '#8f8f86', 4, 5, 6, 1); },
    botellas: function (x) { R(x, '#2f8a4a', 3, 3, 3, 6); R(x, '#2f8a4a', 4, 1, 1, 2); R(x, '#2f8a4a', 8, 3, 3, 6); R(x, '#2f8a4a', 9, 1, 1, 2); R(x, '#8ad0a0', 3, 4, 1, 2); },
    turbo: function (x) { R(x, '#d8202c', 3, 2, 8, 8); R(x, '#a01020', 9, 1, 2, 2); R(x, YEL, 5, 4, 4, 1); },
    balas: function (x) { R(x, '#2a2630', 2, 5, 4, 4); R(x, '#2a2630', 7, 5, 4, 4); R(x, '#2a2630', 5, 2, 4, 4); P(x, '#8a8690', 3, 6); P(x, '#8a8690', 8, 6); P(x, '#8a8690', 6, 3); },
    sencillo: function (x) { ellipse(x, '#e8c040', 7, 6, 4, 4); R(x, '#b08a20', 6, 4, 1, 5); P(x, '#fff0a0', 5, 3); }
  };
  function caja(k) {
    return outline(mk(16, 16, function (x) {
      R(x, '#a8743e', 0, 0, 16, 13); R(x, '#8a5a30', 0, 0, 16, 1); R(x, '#8a5a30', 0, 12, 16, 1); R(x, '#c48a50', 1, 1, 1, 11);
      R(x, '#f2efe6', 1, 1, 14, 11); R(x, '#a8743e', 1, 1, 14, 1);
      x.save(); x.translate(1, 0); ICON[k](x); x.restore();
      R(x, 'rgba(236,242,238,0.95)', 0, 13, 16, 3);
    }));
  }

  /* ================= Piratas en el mar (zombies de cuento) ================= */
  function pirata(x, a, b, o) {   // un zombie pirata chiquito (cabeza + pañuelo + polo a rayas), de espaldas o de costado
    o = o || {};
    R(x, o.polo || '#e6e6e0', a, b + 5, 6, 5); R(x, o.raya || '#2a2630', a, b + 6, 6, 1); R(x, o.raya || '#2a2630', a, b + 8, 6, 1);
    R(x, ZSK, a + 1, b + 1, 4, 4); R(x, ZSK_D, a + 1, b + 4, 4, 1);
    R(x, o.panuelo || '#d8202c', a, b, 6, 2); P(x, o.panuelo || '#d8202c', a + 6, b + 1);
    if (o.cara) { P(x, ZEYE, a + 2, b + 2); P(x, INK, a + 4, b + 2); }
  }
  function chalana(frame) {
    return outline(mk(46, 26, function (x) {
      // casco de madera de colores, de popa
      trap(x, '#2a6ec8', 14, 19, 2, 43, 6, 39); R(x, '#f2efe6', 3, 14, 40, 1); R(x, '#d8202c', 6, 18, 33, 1);
      R(x, '#6d4829', 5, 12, 36, 2);
      pirata(x, 10, 2 + frame, { cara: false }); pirata(x, 28, 3 - frame, { panuelo: '#2a2630', polo: '#d8202c', raya: '#2a2630' });
      // remos
      var o = frame ? 3 : -2;
      R(x, '#a8743e', 1, 10 + o, 9, 1); R(x, '#a8743e', 36, 10 - o, 9, 1); R(x, '#a8743e', 0, 11 + o, 2, 3); R(x, '#a8743e', 44, 11 - o, 2, 3);
      R(x, 'rgba(236,242,238,0.95)', 2, 20, 42, 3); P(x, '#ffffff', 0, 13 + o); P(x, '#ffffff', 45, 13 - o);
      // la bandera pirata de cuento (calavera de trapo)
      R(x, '#3a3540', 40, 0, 1, 12); R(x, '#2a2630', 41, 0, 5, 4); P(x, '#f2efe6', 43, 1);
    }));
  }
  function lanchaPirata(frame) {
    return outline(mk(50, 32, function (x) {
      trap(x, '#2a2630', 14, 24, 2, 47, 7, 42); R(x, '#d8202c', 4, 16, 42, 2); R(x, '#46404e', 3, 14, 44, 1);
      trap(x, '#4a3a30', 8, 13, 14, 35, 8, 41);
      pirata(x, 21, 2 + frame, { panuelo: '#2a2630', polo: '#d8202c', raya: '#f2efe6' });
      R(x, '#3a3540', 8, 0, 1, 13); R(x, '#2a2630', 9, 0, 7, 5); P(x, '#f2efe6', 11, 1); P(x, '#f2efe6', 13, 1); R(x, '#f2efe6', 11, 3, 3, 1);   // bandera
      R(x, '#1c1a20', 22, 18, 7, 6); R(x, '#55505a', 24, 24, 3, 3);                                       // motor
      R(x, 'rgba(236,242,238,0.95)', 4, 25, 42, 3); R(x, '#ffffff', 20 - frame, 28, 11 + frame * 2, 3);
    }));
  }
  function motoAcuatica(frame) {
    return outline(mk(26, 22, function (x) {
      trap(x, '#ffe500', 11, 16, 4, 21, 7, 18); R(x, '#2a2630', 5, 13, 16, 1); R(x, PINK, 7, 15, 12, 1);
      pirata(x, 10, 1 + frame, { panuelo: '#1fa05a', polo: '#2a2630', raya: '#ffe500' });
      R(x, ZSK, 6, 8, 3, 2); R(x, ZSK, 17, 8, 3, 2);
      R(x, 'rgba(236,242,238,0.95)', 3, 17, 20, 2); R(x, '#ffffff', 8 + frame, 19, 10 - frame * 2, 3);
    }));
  }
  function balandra() {
    return outline(mk(62, 76, function (x) {
      // mástil y velas negras remendadas
      R(x, '#5a3a20', 30, 2, 2, 58);
      trap(x, '#2a2630', 4, 54, 31, 31, 6, 30); trap(x, '#3a3540', 10, 50, 32, 33, 32, 56);
      R(x, '#5a5560', 14, 30, 8, 6); R(x, '#5a5560', 40, 22, 6, 7); P(x, '#f2efe6', 17, 32); P(x, '#f2efe6', 19, 32); R(x, '#f2efe6', 17, 34, 3, 1);   // remiendos y calavera
      R(x, '#d8202c', 32, 2, 8, 4);
      // casco
      trap(x, '#4a3a30', 56, 66, 2, 59, 8, 53); R(x, '#d8b060', 3, 58, 56, 1); for (var p = 8; p < 54; p += 8) R(x, '#2a2630', p, 60, 3, 3);
      pirata(x, 14, 48, { panuelo: '#2a2630' }); pirata(x, 40, 47, { polo: '#d8202c' });
      R(x, 'rgba(236,242,238,0.95)', 3, 67, 56, 4); for (var i = 4; i < 58; i += 4) P(x, '#ffffff', i, 71);
    }));
  }
  function parapente(frame) {
    return outline(mk(44, 40, function (x) {
      // la vela del parapente (de colores chillones), las líneas y el zombie colgado
      var cols = [PINK, YEL, PINK, YEL, PINK, YEL, PINK];
      for (var i = 0; i < 7; i++) { var a = 2 + i * 6, hh = 6 - Math.abs(i - 3); R(x, cols[i], a, 4 - hh / 2 + 3, 6, 4 + (3 - Math.abs(i - 3))); }
      R(x, '#c01870', 2, 10, 42, 1);
      x.fillStyle = '#d8d4c8'; for (var k = 0; k < 4; k++) { var x0 = 4 + k * 12; for (var y = 11; y < 26; y++) { var lx = Math.round(x0 + (22 - x0) * (y - 11) / 15); x.fillRect(lx, y, 1, 1); } }
      var o = frame ? 1 : 0;
      pirata(x, 19, 25, { cara: true, panuelo: '#d8202c' });
      R(x, '#2a2630', 19, 35, 2, 4 + o); R(x, '#2a2630', 23, 35, 2, 4 - o);
      R(x, '#2f8a4a', 26, 30 + o, 2, 5);   // la botella que va a soltar
    }));
  }
  function botella(c) { return outline(mk(5, 9, function (x) { R(x, c, 1, 3, 3, 6); R(x, c, 2, 0, 1, 3); P(x, mixc(c, '#ffffff', 0.5), 1, 4); R(x, '#f2efe6', 1, 0, 3, 1); })); }
  function bala() { return mk(6, 6, function (x) { R(x, INK, 1, 0, 4, 6); R(x, INK, 0, 1, 6, 4); R(x, '#3e3a42', 1, 1, 4, 4); P(x, '#c9c5cf', 2, 2); }); }

  /* ================= El galeón ardiendo y hundiéndose (subnivel 1 → aquí, detrás) ================= */
  function galeon() {
    var up = mk(170, 150, function (x) {
      // casco grande de madera oscura, con troneras
      trap(x, '#4a3424', 96, 132, 6, 164, 24, 146); R(x, '#6a4a30', 8, 97, 155, 2); R(x, '#c8a050', 10, 104, 150, 1);
      for (var p = 20; p < 150; p += 14) { R(x, INK, p, 110, 6, 5); R(x, '#ff8a1c', p + 1, 111, 2, 2); }
      trap(x, '#3a281c', 70, 98, 126, 164, 128, 164); R(x, '#c8a050', 128, 76, 34, 1);    // el castillo de popa
      for (var w = 132; w < 160; w += 7) R(x, '#ffb040', w, 82, 4, 5);
      // tres mástiles (uno roto) y velas en jirones
      [[40, 8], [86, 0], [130, 30]].forEach(function (m, i) {
        R(x, '#3a281c', m[0], m[1], 3, 98 - m[1]);
        if (i !== 2) { trap(x, '#b8b0a0', m[1] + 10, m[1] + 34, m[0] - 18, m[0] + 20, m[0] - 22, m[0] + 24); trap(x, '#a8a090', m[1] + 40, m[1] + 64, m[0] - 22, m[0] + 24, m[0] - 26, m[0] + 28);
          for (var h = 0; h < 6; h++) if (h % 2) R(x, '#6a5e52', m[0] - 20 + h * 7, m[1] + 30, 2, 4); }
        R(x, '#3a281c', m[0] - 22, m[1] + 10, 46, 2);
      });
      x.clearRect(60, 40, 14, 10); x.clearRect(100, 60, 10, 14); x.clearRect(34, 70, 12, 8);   // jirones
      R(x, '#2a2630', 86, 0, 12, 7); P(x, '#f2efe6', 90, 2); P(x, '#f2efe6', 93, 2);           // la bandera
      // jarcia
      x.fillStyle = '#2a2018'; for (var k = 0; k < 40; k++) { x.fillRect(42 + k, 10 + k * 2, 1, 1); x.fillRect(88 - k, 2 + k * 2, 1, 1); x.fillRect(88 + k, 2 + k * 2, 1, 1); }
      // fuego
      var r = seeded(55);
      for (var f = 0; f < 140; f++) { var fx = 20 + r() * 140, fy = 80 + r() * 26, s = 2 + (r() * 5 | 0); R(x, r() < 0.4 ? '#ffe500' : r() < 0.7 ? '#ff8a1c' : '#d8202c', fx | 0, (fy - s * 1.5) | 0, s, s * 2); }
    });
    var out = mk(170, 150, function (x) { x.translate(85, 75); x.rotate(-0.12); x.drawImage(up, -85, -75); });
    // el agua que se lo traga (la proa ya está abajo)
    var c = mk(170, 150, function (x) { x.drawImage(out, 0, 0); R(x, 'rgba(236,242,238,0.95)', 0, 126, 170, 4); x.clearRect(0, 130, 170, 20); for (var i = 0; i < 170; i += 5) P(x, '#ffffff', i, 125); });
    return outline(c);
  }
  function muelle(regatas) {   // muelle de pescadores (concreto y pilotes) o el del club (celeste, blanco y negro)
    return outline(mk(120, 34, function (x) {
      R(x, regatas ? '#e8e4d8' : '#9a958a', 0, 10, 120, 6); R(x, regatas ? '#5ab0d8' : '#7a766c', 0, 15, 120, 2);
      for (var p = 2; p < 120; p += 9) R(x, regatas ? '#2a2630' : '#5a564e', p, 17, 3, 13);
      for (var b = 0; b < 120; b += 4) R(x, regatas ? (b % 8 ? '#2a2630' : '#5ab0d8') : '#c9c5bc', b, 6, 1, 4);
      R(x, regatas ? '#2a2630' : '#c9c5bc', 0, 6, 120, 1);
      if (!regatas) { R(x, '#3a3540', 100, 0, 1, 10); R(x, '#fff0b0', 99, 0, 3, 2); R(x, '#d8202c', 20, 2, 14, 8); R(x, '#f2efe6', 22, 4, 10, 1); }
      R(x, 'rgba(236,242,238,0.9)', 0, 29, 120, 3);
    }));
  }
  function bote(c) {
    return outline(mk(26, 14, function (x) {
      trap(x, c, 4, 9, 0, 25, 3, 22); R(x, '#f2efe6', 1, 4, 24, 1); R(x, '#6d4829', 4, 3, 18, 1);
      R(x, '#3a3540', 12, 0, 1, 4); R(x, 'rgba(236,242,238,0.9)', 1, 10, 24, 3);
    }));
  }
  function surfista(frame) {
    return outline(mk(14, 14, function (x) {
      R(x, frame ? YEL : PINK, 1, 9, 12, 2); R(x, '#2a2630', 5, 5, 4, 4); R(x, '#c58a5a', 5, 2, 4, 3); R(x, '#2a2630', 5, 1, 4, 1);
      R(x, '#c58a5a', 2, 5, 3, 1); R(x, '#c58a5a', 9, 5, 3, 1); R(x, 'rgba(236,242,238,0.9)', 0, 11, 14, 3);
    }));
  }

  /* ================= Los jefes: el Capitán Panzaeburro y la Contramaestre Garúa en su lancha con cañón ================= */
  function capitan(x, a, b, o) {
    o = o || {};
    // gigante: panzón, sombrero de tres puntas gris (como el cielo de Lima), barba de neblina, garfio de cartón y el loro
    R(x, '#2a2630', a + 2, b + 26, 5, 8); R(x, '#2a2630', a + 11, b + 26, 5, 8);
    ellipse(x, '#3a4a6c', a + 9, b + 18, 10, 9); R(x, '#c8a050', a + 1, b + 18, 17, 2); R(x, '#e6e6e0', a + 7, b + 10, 4, 14);
    R(x, ZSK, a + 4, b + 3, 10, 8); R(x, ZSK_D, a + 4, b + 9, 10, 1);
    R(x, INK, a + 5, b + 5, 3, 2); P(x, ZEYE, a + 11, b + 5);                                  // parche
    R(x, '#d8d4d0', a + 3, b + 9, 12, 5); R(x, '#eceae6', a + 5, b + 12, 8, 3); P(x, '#b8b4b0', a + 7, b + 14);   // barba de neblina
    trap(x, '#8f8b93', b - 4, b + 2, a + 4, a + 14, a - 2, a + 20); R(x, '#6f6b73', a - 2, b + 2, 23, 1); P(x, '#f2efe6', a + 8, b - 1);
    R(x, ZSK, a - 3, b + 14, 4, 4); R(x, '#c9c5bc', a + 19, b + 13, 2, 5); R(x, '#c9c5bc', a + 20, b + 12, 3, 1);  // mano y garfio de cartón
    if (!o.sinLoro) { R(x, '#1fa05a', a + 15, b - 1, 5, 5); R(x, '#d8202c', a + 15, b + 3, 5, 2); R(x, YEL, a + 19, b, 2, 2); P(x, INK, a + 17, b); }
    if (o.boca) R(x, '#2a1515', a + 7, b + 10, 4, 2);
  }
  function garua(x, a, b, o) {
    o = o || {};
    // flaca y rapidísima: pañuelo, catalejo, siempre mojada
    R(x, '#2a2630', a + 2, b + 18, 2, 8); R(x, '#2a2630', a + 6, b + 18, 2, 8);
    R(x, '#3a4a6c', a + 1, b + 8, 8, 10); R(x, '#e6e6e0', a + 1, b + 10, 8, 1); R(x, '#e6e6e0', a + 1, b + 13, 8, 1);
    R(x, ZSK, a + 2, b + 2, 6, 6); P(x, ZEYE, a + 3, b + 4); P(x, ZEYE, a + 6, b + 4);
    R(x, '#d8202c', a + 1, b, 8, 3); R(x, '#a01020', a + 8, b + 1, 3, 2);
    if (o.rinde) { R(x, '#e8e4d8', a + 10, b - 8, 1, 18); R(x, WHITE, a + 11, b - 8, 8, 6); R(x, ZSK, a + 9, b + 6, 2, 2); }
    else { R(x, '#c8a050', a + 9, b + 7, 6, 2); R(x, '#8a6a30', a + 14, b + 7, 1, 2); R(x, ZSK, a + 8, b + 8, 2, 2); }
    R(x, '#b8c8d8', a, b + 16, 1, 2); R(x, '#b8c8d8', a + 9, b + 20, 1, 2);
  }
  function jefe(st) {   // st: 0 normal, 1 disparando, 2 vencidos (Garúa se rinde, el Capitán ya no está)
    return outline(mk(108, 68, function (x) {
      // casco negro con franja roja y calaveras de cuento; de popa (huyen adelante)
      trap(x, '#2a2630', 44, 60, 2, 105, 10, 97); R(x, '#d8202c', 4, 46, 100, 3); R(x, '#46404e', 3, 43, 102, 2);
      for (var p = 14; p < 98; p += 20) { R(x, '#f2efe6', p, 51, 5, 4); P(x, INK, p + 1, 52); P(x, INK, p + 3, 52); }
      trap(x, '#4a3a30', 32, 42, 18, 90, 6, 102);
      // las neveras de los médicos, amarradas en cubierta
      [[24, 30], [36, 31], [72, 31]].forEach(function (n) { R(x, '#e8eef2', n[0], n[1], 10, 8); R(x, '#2a6ec8', n[0], n[1], 10, 2); R(x, '#9aa8b0', n[0] + 9, n[1] + 2, 1, 6); P(x, '#d8202c', n[0] + 4, n[1] + 4); });
      // el cañón de popa (apunta para atrás, a ti)
      R(x, '#1c1a20', 46, 30, 16, 10); R(x, '#3a3640', 48, 30, 12, 2); ellipse(x, INK, 54, 37, 4, 3); ellipse(x, '#000000', 54, 37, 2, 2);
      R(x, '#6d4829', 44, 38, 20, 3);
      if (st === 1) { ellipse(x, '#fff3b0', 54, 36, 7, 5); ellipse(x, '#ff8a1c', 54, 36, 4, 3); }
      if (st !== 2) capitan(x, 76, 2, { boca: st === 1 });
      garua(x, 14, st === 2 ? 10 : 8, { rinde: st === 2 });
      // la bandera grande
      R(x, '#3a3540', 98, 0, 1, 32); R(x, '#2a2630', 99, 0, 9, 7); P(x, '#f2efe6', 101, 2); P(x, '#f2efe6', 104, 2); R(x, '#f2efe6', 101, 4, 4, 1);
      R(x, 'rgba(236,242,238,0.95)', 4, 61, 100, 4); for (var i = 6; i < 100; i += 5) P(x, '#ffffff', i, 65);
    }));
  }
  function capitanAgua(frame) {   // el Capitán nadando con su loro: «¡Volveré, chalaquito!»
    return outline(mk(34, 26, function (x) {
      var o = frame ? 1 : 0;
      trap(x, '#8f8b93', 2 + o, 7 + o, 10, 22, 4, 28); R(x, ZSK, 11, 8 + o, 12, 8); R(x, INK, 13, 10 + o, 3, 2); P(x, ZEYE, 19, 10 + o);
      R(x, '#d8d4d0', 11, 14 + o, 12, 4); R(x, '#c9c5bc', 26, 12 - o, 2, 6); R(x, '#c9c5bc', 27, 11 - o, 3, 1);
      R(x, '#1fa05a', 2, 9 - o, 5, 5); R(x, '#d8202c', 2, 13 - o, 5, 2); R(x, YEL, 0, 10 - o, 2, 2);
      R(x, 'rgba(236,242,238,0.95)', 0, 18, 34, 4); for (var i = 1; i < 34; i += 3) P(x, '#ffffff', i, 17 + (i & 1));
    }));
  }
  // el loro, de cerca, tapando la cámara (media pantalla)
  function loroGrande(frame) {
    return mk(220, 160, function (x) {
      var o = frame ? 6 : 0;
      // alas abiertas
      trap(x, '#1fa05a', 40 - o, 110, 0, 30, 80, 110); trap(x, '#1fa05a', 40 - o, 110, 190, 220, 110, 140);
      for (var f = 0; f < 6; f++) { R(x, f % 2 ? '#2a6ec8' : '#d8202c', 4 + f * 12, 44 - o + f * 8, 10, 4); R(x, f % 2 ? '#2a6ec8' : '#d8202c', 206 - f * 12, 44 - o + f * 8, 10, 4); }
      ellipse(x, '#1fa05a', 110, 100, 46, 52); ellipse(x, '#38c070', 104, 92, 30, 36);
      ellipse(x, '#d8202c', 110, 140, 30, 18);
      // cabeza zombie de loro
      ellipse(x, '#58b060', 110, 62, 30, 26); ellipse(x, ZEYE, 96, 56, 7, 7); ellipse(x, INK, 97, 57, 3, 3); ellipse(x, ZEYE, 124, 56, 7, 7); ellipse(x, INK, 123, 57, 3, 3);
      trap(x, YEL, 66, 92, 102, 118, 108, 112); trap(x, '#b89a20', 84, 92, 104, 116, 108, 112); R(x, INK, 106, 80, 8, 2);
      R(x, '#2a2630', 92, 36, 36, 6); R(x, '#2a2630', 104, 26, 12, 12); P(x, '#f2efe6', 108, 30); P(x, '#f2efe6', 112, 30);   // gorrito pirata
    });
  }

  /* ================= La Playa San Isidro (escena del final) ================= */
  function persona(x, a, b, o) {   // de frente, 12 × 26
    R(x, o.pierna || '#2a2630', a + 3, b + 17, 2, 7); R(x, o.pierna || '#2a2630', a + 7, b + 17, 2, 7);
    R(x, '#3a2a20', a + 2, b + 24, 3, 2); R(x, '#3a2a20', a + 7, b + 24, 3, 2);
    R(x, o.ropa, a + 1, b + 8, 10, 10); if (o.raya) for (var s = 0; s < 3; s++) R(x, o.raya, a + 1, b + 9 + s * 3, 10, 1);
    R(x, o.piel, a, b + 9, 1, 6); R(x, o.piel, a + 11, b + 9, 1, 6);
    R(x, o.piel, a + 2, b + 1, 8, 7); R(x, o.pelo, a + 2, b, 8, 3); if (o.moño) R(x, o.pelo, a + 4, b - 2, 4, 2);
    P(x, INK, a + 4, b + 4); P(x, INK, a + 7, b + 4);
    if (o.lentes) { R(x, '#2a2630', a + 3, b + 4, 6, 1); }
    if (o.gorra) { R(x, o.gorra, a + 2, b - 1, 8, 3); R(x, o.gorra, a + 8, b + 1, 4, 1); }
    if (o.bigote) R(x, '#2a1a14', a + 4, b + 6, 4, 1);
    if (o.bata) { R(x, '#f2f2f0', a + 1, b + 8, 10, 12); R(x, '#d0d0cc', a + 5, b + 9, 1, 10); R(x, '#2a6ec8', a + 2, b + 10, 2, 2); }
  }
  function escena() {   // 480 × 270, compuesta para que el diálogo (abajo, desde y ≈ 189) no tape a nadie
    return mk(480, 270, function (x) {
      var g = x.createLinearGradient(0, 0, 0, 60); g.addColorStop(0, '#7f7a86'); g.addColorStop(0.7, '#b6a4a0'); g.addColorStop(1, '#d6bca2');
      x.fillStyle = g; x.fillRect(0, 0, 480, 60);
      ellipse(x, 'rgba(250,226,186,0.35)', 70, 46, 46, 12);
      // el mar a la izquierda y San Lorenzo al fondo
      R(x, '#4a6a6c', 0, 58, 480, 70);
      for (var w = 0; w < 30; w++) R(x, '#6a8a84', (w * 53) % 480, 62 + (w * 7) % 60, 18, 1);
      ridge2(x, 10, 160, 58, 12, '#7c716e');
      // el acantilado de la Costa Verde y las torres de San Isidro arriba
      var r = seeded(909);
      for (var a = 262; a < 480;) { var tw = 12 + (r() * 14 | 0), th = 30 + (r() * 34 | 0); towerS(x, a, 76, tw, th, ['#8ea2b4', '#a8b4c0', '#7c8c9c', '#c0c4c6'][(r() * 4) | 0], r); a += tw + 4 + (r() * 8 | 0); }
      trap(x, '#7a6c58', 74, 128, 290, 480, 236, 480);
      for (var v = 0; v < 120; v++) { var vy = 78 + (r() * 44 | 0), vx = 292 - Math.round((vy - 74) * 54 / 54) + (r() * 190 | 0); if (vx < 480) R(x, '#5c5040', vx, vy, 1, 2 + (r() * 3 | 0)); }
      for (var gg = 0; gg < 10; gg++) ellipse(x, '#4e723a', 300 + (r() * 170 | 0), 84 + (r() * 26 | 0), 9, 2);
      // la pista al pie (Circuito de Playas) con la combi de Don Lucho
      R(x, '#5a5660', 230, 116, 250, 11); R(x, '#7a7680', 230, 116, 250, 1); for (var d = 236; d < 480; d += 18) R(x, '#d8d4c8', d, 121, 8, 1);
      combiLado(x, 360, 88);
      // la playa de canto rodado
      R(x, '#7e7668', 0, 127, 480, 143); for (var s = 0; s < 1200; s++) P(x, r() < 0.5 ? '#5e574e' : '#9a9282', (r() * 480) | 0, 127 + ((r() * 143) | 0));
      R(x, '#e8f0ec', 0, 125, 236, 3); for (var f = 0; f < 236; f += 6) P(x, '#ffffff', f, 124);
      // la lancha varada y las neveras recuperadas
      trap(x, '#e9e2cf', 136, 150, 40, 128, 50, 118); R(x, '#2a6ec8', 46, 142, 76, 3); R(x, '#b3222c', 50, 147, 66, 3); text(x, 'DON OLAYA', 66, 137, '#2a2630');
      [[148, 160], [166, 162], [184, 159]].forEach(function (n) { R(x, '#e8eef2', n[0], n[1], 14, 11); R(x, '#2a6ec8', n[0], n[1], 14, 3); R(x, '#9aa8b0', n[0] + 13, n[1] + 3, 1, 8); P(x, '#d8202c', n[0] + 6, n[1] + 6); });
      // los personajes
      persona(x, 230, 142, { ropa: LOOK.poloA, raya: LOOK.poloB, piel: LOOK.piel, pelo: LOOK.pelo, pierna: LOOK.short });
      R(x, LOOK.titina, 240, 138, 5, 4); R(x, LOOK.titina, 241, 136, 3, 2); P(x, '#e07a2a', 243, 136); R(x, '#3f9a7c', 241, 139, 2, 1);
      persona(x, 268, 140, { ropa: '#2a2630', piel: '#b07a52', pelo: '#1c1416', moño: true, lentes: true, bata: true });
      persona(x, 300, 141, { ropa: '#d8a848', raya: '#a8743e', piel: '#9a6a48', pelo: '#2a1a14', gorra: '#2a6ec8', bigote: true, pierna: '#3a4a6c' });
    });
  }
  function ridge2(x, a, b, base, hmax, colr) { for (var i = a; i < b; i++) { var t = (i - a) / (b - a), hh = Math.round(hmax * Math.sin(Math.PI * t) * (0.8 + 0.2 * Math.sin(i * 0.3))); R(x, colr, i, base - hh, 1, hh); } }
  function towerS(x, a, base, w, h, colr, r) {
    R(x, colr, a, base - h, w, h + 10); R(x, mixc(colr, '#000000', 0.3), a + w - 2, base - h, 2, h + 10);
    for (var wy = base - h + 3; wy < base + 8; wy += 4) for (var wx = a + 2; wx < a + w - 3; wx += 3) if (r() < 0.6) R(x, r() < 0.3 ? '#ffe6a8' : mixc(colr, '#000000', 0.4), wx, wy, 2, 2);
  }
  function combiLado(x, a, b) {   // la combi de Don Lucho de costado: crema con franjas chicha
    R(x, INK, a - 1, b - 1, 92, 30); R(x, '#e9e2cf', a, b, 90, 26); R(x, PINK, a, b + 14, 90, 3); R(x, YEL, a, b + 17, 90, 2);
    for (var w = 0; w < 5; w++) R(x, '#2c3c4a', a + 6 + w * 15, b + 3, 12, 8); R(x, '#5d7c90', a + 6, b + 3, 1, 8);
    R(x, '#2c3c4a', a + 80, b + 3, 9, 10);
    text(x, 'AL FONDO HAY SITIO', a + 10, b + 20, INK);
    [a + 14, a + 70].forEach(function (c) { ellipse(x, INK, c, b + 30, 5, 5); ellipse(x, '#8a8690', c, b + 30, 2, 2); });
  }

  /* ================= Horneado ================= */
  var A = LX.arte = { INK: INK, PINK: PINK, YEL: YEL, GRN: GRN, text: text, textW: textW, LOOK: LOOK, CW: CW, CH: CH };
  A.LETREROS = { aguadulce: 'AGUA DULCE', barranco: 'BARRANCO', miraflores: 'MIRAFLORES', sanisidro: 'SAN ISIDRO', mar: '← MAR ABIERTO', atajo: 'ATAJO →',
    rocas: '¡ROCAS!', piratas: '¡PIRATAS!', norte: '↑ NORTE' };
  var signCache = {};
  A.letrero = function (txt, mode) { var k = (mode || '') + '|' + txt; return signCache[k] || (signCache[k] = letrero(txt, mode)); };
  A.bake = function () {
    var t0 = performance.now();
    A.mips = seaMips();
    A.pano = {}; Object.keys(PANO_DEF).forEach(function (k) { A.pano[k] = pano(k); });
    A.costa = costas();
    A.lancha = [lancha(0), lancha(1)];
    A.garuaAbordo = [garuaAbordo(0), garuaAbordo(1)];
    A.boyaR = boya('#d8202c', '#8a1020'); A.boyaV = boya('#1fa05a', '#106a38');
    A.lobo = [lobo(0), lobo(1)];
    A.roca = [roca(0), roca(1), roca(2)];
    A.ola = ola();
    A.pelicano = [pelicano(0), pelicano(1)]; A.guanay = [guanay(0), guanay(1)];
    A.barril = barril(); A.red = redPesca();
    A.caja = {}; Object.keys(ICON).forEach(function (k) { A.caja[k] = caja(k); });
    A.chalana = [chalana(0), chalana(1)]; A.lanchaP = [lanchaPirata(0), lanchaPirata(1)]; A.moto = [motoAcuatica(0), motoAcuatica(1)];
    A.balandra = balandra(); A.parapente = [parapente(0), parapente(1)];
    A.botella = botella('#2f8a4a'); A.botellaZ = botella('#8a5a30'); A.bala = bala();
    A.galeon = galeon(); A.muelle = muelle(false); A.muelleRegatas = muelle(true);
    A.bote = ['#2a6ec8', '#d8202c', '#1fa05a', '#ffe500'].map(bote);
    A.surfista = [surfista(0), surfista(1)];
    A.jefe = [jefe(0), jefe(1), jefe(2)]; A.capitanAgua = [capitanAgua(0), capitanAgua(1)];
    A.loro = [loroGrande(0), loroGrande(1)];
    A.escena = escena();
    A.flipH = flipH;
    A.bakeMs = Math.round(performance.now() - t0);
    return A;
  };
})();
