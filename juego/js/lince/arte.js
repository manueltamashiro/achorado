/* ACHORADO — js/lince/arte.js: el arte de la calle y del parque de Lince (LINCE.md §3). Pixel art con contorno, horneado UNA vez.
   Se carga DESPUÉS de js/jesusmaria/arte*.js y js/pueblolibre/arte.js (reusa veredas, pistas, plaza, pasto, bancas, faroles, árboles,
   casas y los puestos del mercado) y envuelve ACH.jm.art.ensure para registrar lo suyo:
     tiles  ln_<k>: zanjon · zanjonBorde · barricada · muroCC · muroCCfrente · pisoCC · pisoComida · pisoNeon · escalera · puerta · laguna ·
            lagunaN/S/W/E · podotactil · cebra · cancha · graderia · vacio
     props  ln_letrero[6] · ln_valla · ln_carrito (se patea: arcade.js) · ln_puestoHuarique[4] · ln_mesita[2] · ln_paradero[2] · ln_bus[3] ·
            ln_toldoMuni · ln_volcado[2] · ln_puestoComida · ln_letreroParque · ln_combi · ln_juego[3] · ln_gimnasio[2] · ln_escenario · ln_arco[2]
     lotes  ln_estacion (estación del Metropolitano, genérica) · ln_mercado (dos puertas) · ln_ccrisso («CENTRO COMERCIAL», sin marcas) ·
            ln_muni (cinco pisos) · ln_vivero (malla y almácigos) · ln_biblioteca
     gente  fermin · nelly · donchalo · pamela · kenji · maruja · lucho (16×28, ACH.jm.art.npc)
     íconos conchasNegras · frejolSeco · choclo · jugoMaracuya · ramen · kimbap · torreGamer
   Lo del CC Arenales (locales, vitrinas, arcades, el local de torneos) y los jefes están en js/lince/arte-arenales.js.
   Nada de marcas, ni nombres de tiendas, ni personajes de anime: figuras genéricas. */
(function () {
  'use strict';
  var ACH = window.ACH = window.ACH || {};
  var M = ACH.ln = ACH.gn = ACH.pl = ACH.jm = ACH.ln || ACH.gn || ACH.jm || {};
  var K = '#1c1a22';
  function mk(w, h) { var c = null; try { if (ACH.px && ACH.px.canvas) c = ACH.px.canvas(w, h); } catch (e) { c = null; } if (!c) { c = document.createElement('canvas'); c.width = w; c.height = h; } var g = c.getContext('2d'); g.imageSmoothingEnabled = false; return c; }
  function hs(a, b) { var h = (a * 374761393 + b * 668265263) | 0; h = (h ^ (h >>> 13)) * 1274126177 | 0; return (h ^ (h >>> 16)) >>> 0; }
  function R(g, x, y, w, h, c) { g.fillStyle = c; g.fillRect(x, y, w, h); }
  function O(g, x, y, w, h, c) { R(g, x - 1, y - 1, w + 2, h + 2, K); R(g, x, y, w, h, c); }
  function dots(g, seed, col, n, sz) { g.fillStyle = col; for (var q = 0; q < n; q++) { var h = hs(seed, q * 7 + 1); g.fillRect(h % 16, (h >>> 8) % 16, sz || 1, sz || 1); } }
  function tile(draw) { var t = mk(16, 16), g = t.getContext('2d'); draw(g); return t; }
  function anchor(c, ax, ay, fw, fh) { c.ax = ax; c.ay = ay; c.fw = fw || 0; c.fh = fh || 0; return c; }
  function sign(g, txt, cx, y, ink, font) { if (M.sign) return M.sign(g, txt, cx, y, ink, font); g.font = '6px monospace'; g.fillStyle = ink; g.textAlign = 'center'; g.fillText(txt, cx, y + 6); g.textAlign = 'start'; return txt.length * 5; }
  function measure(txt) { return M.measure ? M.measure(txt) : String(txt).length * 5; }
  function circ(g, x, y, r, c) { g.fillStyle = c; g.beginPath(); g.arc(x, y, r, 0, 6.283); g.fill(); }
  function ell(g, x, y, rx, ry, c) { g.fillStyle = c; g.beginPath(); g.ellipse(x, y, rx, ry, 0, 0, 6.283); g.fill(); }
  function brand(id) { return M.brandName ? M.brandName(id) : id; }
  function outl(c) { var A = M.art; return A && A.outlined ? A.outlined(c) : c; }
  M.lnArt = { mk: mk, R: R, O: O, hs: hs, dots: dots, tile: tile, anchor: anchor, sign: sign, measure: measure, circ: circ, ell: ell, K: K, outl: outl };

  /* =============================== SUELO =============================== */
  function asfalto(g, v) { R(g, 0, 0, 16, 16, ['#4a4a52', '#47474f', '#4d4d55', '#45454d'][v & 3]); dots(g, 11 + v, '#5a5a62', 5); dots(g, 15 + v, '#3e3e46', 4); }
  function pisoCC(g, v) {   // losetas de terrazo crema, gastadas (años 70–80)
    R(g, 0, 0, 16, 16, ['#d8d0c0', '#d4ccbc', '#dcd4c4', '#d6cebe'][v & 3]); R(g, 0, 0, 16, 1, '#bcb4a4'); R(g, 0, 0, 1, 16, '#bcb4a4');
    for (var q = 0; q < 6; q++) { var h = hs(31 + v, q); R(g, 1 + h % 14, 1 + (h >>> 8) % 14, 1, 1, ['#a89a8a', '#8a9a9a', '#c8a890'][q % 3]); }
  }
  var TILES = {
    // la Vía Expresa en el Zanjón: carriles de asfalto; v0/v1 la línea discontinua, v2 el carril exclusivo de los buses, v3 liso
    zanjon: function (v) { return tile(function (g) {
      asfalto(g, v); if (v === 0) R(g, 7, 2, 2, 8, '#e8e4d8'); if (v === 2) { R(g, 0, 0, 16, 16, '#5a4a4e'); dots(g, 41, '#6a5a5e', 6); R(g, 0, 0, 1, 16, '#e8c22a'); R(g, 15, 0, 1, 16, '#e8c22a'); }
    }); },
    zanjonBorde: function (v) { return tile(function (g) {   // el talud de concreto del Zanjón, con su sombra
      R(g, 0, 0, 16, 16, '#8a8478'); for (var y = 0; y < 16; y += 4) R(g, 0, y, 16, 1, '#7a7468'); R(g, 0, 0, 5, 16, '#a8a294'); R(g, 5, 0, 1, 16, '#6a6458'); R(g, 11, 0, 5, 16, 'rgba(20,16,24,.25)');
      if (v === 1) R(g, 2, 6, 2, 3, '#5a7a4a'); if (v === 3) R(g, 8, 10, 3, 1, '#c8402c');
    }); },
    barricada: function (v) { return tile(function (g) {   // barricada de cajas, llantas y tablones (las cuadras cerradas)
      R(g, 0, 0, 16, 16, '#4a4a52');
      if (v & 1) { O(g, 1, 3, 14, 10, '#8a6a4a'); R(g, 1, 3, 14, 2, '#a8866a'); R(g, 1, 8, 14, 1, '#6a4a32'); R(g, 7, 3, 1, 10, '#6a4a32'); }
      else { ell(g, 8, 9, 7, 5, K); ell(g, 8, 9, 6, 4, '#2a2a30'); ell(g, 8, 9, 3, 2, '#4a4a52'); R(g, 0, 2, 16, 3, K); R(g, 0, 2, 16, 2, v & 2 ? '#e8c22a' : '#c8402c'); for (var x = 0; x < 16; x += 6) R(g, x, 2, 3, 2, '#1c1a22'); }
    }); },
    muroCC: function (v) { return tile(function (g) { R(g, 0, 0, 16, 16, '#3a3644'); R(g, 0, 0, 16, 1, '#4a4656'); dots(g, 51 + v, '#44404e', 4); }); },
    muroCCfrente: function (v) { return tile(function (g) {   // la pared de la galería vista de frente: zócalo, panel y una franja de color
      R(g, 0, 0, 16, 16, '#e8e0d0'); R(g, 0, 0, 16, 3, '#3a3644'); R(g, 0, 3, 16, 1, '#2a2632'); R(g, 0, 9, 16, 2, ['#ff2e88', '#3ad6ff', '#ffe500', '#7a5aff'][v & 3]); R(g, 0, 13, 16, 3, '#8a8478'); R(g, 0, 13, 16, 1, '#6a6458');
      if (v === 1) { O(g, 4, 4, 8, 4, '#f3efe2'); R(g, 5, 5, 6, 2, '#c8402c'); }
    }); },
    pisoCC: function (v) { return tile(function (g) { pisoCC(g, v); }); },
    pisoComida: function (v) { return tile(function (g) { R(g, 0, 0, 16, 16, v ? '#e8e4dc' : '#2a2a34'); R(g, 0, 0, 8, 8, v ? '#2a2a34' : '#e8e4dc'); R(g, 8, 8, 8, 8, v ? '#2a2a34' : '#e8e4dc'); }); },   // damero blanco y negro
    pisoNeon: function (v) { return tile(function (g) {   // alfombra oscura del local de torneos con líneas de neón
      R(g, 0, 0, 16, 16, ['#1c1a2a', '#1a1828', '#1e1c2c', '#1c1a2a'][v]); dots(g, 61 + v, '#26243a', 6);
      if (v === 1) R(g, 0, 7, 16, 1, '#7a3aff'); if (v === 2) R(g, 7, 0, 1, 16, '#ff2e88'); if (v === 3) { R(g, 0, 15, 16, 1, '#2a8ad8'); }
    }); },
    escalera: function (v) { return tile(function (g) { R(g, 0, 0, 16, 16, '#b8b0a0'); for (var y = 0; y < 16; y += 4) { R(g, 0, y, 16, 1, '#8a8274'); R(g, 0, y + 1, 16, 1, '#d8d0c0'); } R(g, v ? 15 : 0, 0, 1, 16, '#5a5650'); R(g, 0, 0, 16, 1, '#e8c22a'); }); },
    puerta: function (v) { return tile(function (g) {   // la puerta de vidrio (al fondo, la calle iluminada)
      R(g, 0, 0, 16, 16, '#9ac8d8'); R(g, 0, 10, 16, 6, '#c4beb2'); R(g, 0, 0, 16, 2, K);
      if (v === 0) R(g, 0, 0, 2, 16, K); if (v === 2) R(g, 14, 0, 2, 16, K); if (v === 1) R(g, 7, 2, 2, 14, '#5a6a72');
      R(g, 2, 3, 3, 5, '#d8eef4'); R(g, 0, 15, 16, 1, '#e8c22a');
    }); },
    laguna: function (v) { return tile(function (g) { R(g, 0, 0, 16, 16, ['#3a7a8a', '#38788a', '#3c7c8c', '#367688'][v]); R(g, (v * 5) % 12, 4 + (v & 1) * 6, 4, 1, '#5a9aaa'); R(g, (v * 9 + 6) % 12, 12 - (v & 1) * 5, 3, 1, '#2e6a7a'); if (v === 3) { ell(g, 10, 6, 2.5, 1.5, '#3e8a3a'); R(g, 9, 5, 1, 1, '#ff8ac0'); } }); },
    lagunaN: function (v) { return tile(function (g) { R(g, 0, 0, 16, 16, '#3a7a8a'); R(g, 0, 0, 16, 4, '#c8c2b6'); R(g, 0, 4, 16, 2, '#8a8478'); R(g, 0, 6, 16, 2, '#2e6474'); R(g, (v * 5) % 12, 11, 4, 1, '#5a9aaa'); }); },
    lagunaS: function (v) { return tile(function (g) { R(g, 0, 0, 16, 16, '#3a7a8a'); R(g, 0, 13, 16, 3, '#c8c2b6'); R(g, 0, 12, 16, 1, '#e8e4d8'); R(g, (v * 5) % 12, 5, 4, 1, '#5a9aaa'); }); },
    lagunaW: function (v) { return tile(function (g) { R(g, 0, 0, 16, 16, '#3a7a8a'); R(g, 0, 0, 3, 16, '#c8c2b6'); R(g, 3, 0, 2, 16, '#2e6474'); R(g, 8, (v * 5) % 12, 1, 3, '#5a9aaa'); }); },
    lagunaE: function (v) { return tile(function (g) { R(g, 0, 0, 16, 16, '#3a7a8a'); R(g, 13, 0, 3, 16, '#c8c2b6'); R(g, 11, 0, 2, 16, '#2e6474'); R(g, 6, (v * 5) % 12, 1, 3, '#5a9aaa'); }); },
    // sendero de concreto claro; v1 con la franja amarilla podotáctil a lo largo, v2 la franja de los ramales (vertical), v3 rampa
    podotactil: function (v) { return tile(function (g) {
      R(g, 0, 0, 16, 16, ['#d4d0c6', '#d0ccc2', '#d6d2c8', '#d2cec4'][v]); R(g, 0, 15, 16, 1, '#b8b4aa'); R(g, 15, 0, 1, 16, '#b8b4aa');
      var y, x;
      if (v === 1) { R(g, 0, 5, 16, 6, '#e8c22a'); for (x = 1; x < 16; x += 3) { R(g, x, 6, 1, 4, '#c8a01a'); } }
      if (v === 2) { R(g, 5, 0, 6, 16, '#e8c22a'); for (y = 1; y < 16; y += 3) { R(g, 6, y, 4, 1, '#c8a01a'); } }
      if (v === 3) { for (y = 2; y < 16; y += 3) R(g, 0, y, 16, 1, '#bcb8ae'); }
    }); },
    cebra: function (v) { return tile(function (g) { asfalto(g, v); R(g, 1, 3, 14, 10, '#e8e4d8'); }); },
    cancha: function (v) { return tile(function (g) {   // losa deportiva verde con sus líneas
      R(g, 0, 0, 16, 16, '#3a8a5a'); dots(g, 71, '#348050', 4);
      if (v === 1) { R(g, 0, 0, 16, 2, '#f3efe2'); R(g, 0, 0, 2, 16, '#f3efe2'); }
      if (v === 2) R(g, 7, 0, 2, 16, '#f3efe2');
      if (v === 3) { R(g, 0, 0, 16, 16, '#c86a3a'); }
    }); },
    graderia: function (v) { return tile(function (g) { R(g, 0, 0, 16, 16, '#b8b0a0'); R(g, 0, 0, 16, 3, '#d8d0c0'); R(g, 0, 8, 16, 3, '#d8d0c0'); R(g, 0, 3, 16, 1, '#8a8274'); R(g, 0, 11, 16, 1, '#8a8274'); if (v === 2) R(g, 4, 1, 3, 2, '#c8402c'); }); },
    vacio: function () { return tile(function (g) { R(g, 0, 0, 16, 16, '#0b0a0d'); }); }
  };

  /* =============================== PROPS DE LA CALLE =============================== */
  function letrero(txt, bg, fg) { var w = Math.max(40, measure(txt) + 12), c = mk(w, 34), g = c.getContext('2d'); R(g, w / 2 - 1, 12, 2, 21, K); R(g, w / 2, 12, 1, 21, '#8a8a92'); O(g, 1, 1, w - 2, 10, bg); R(g, 2, 2, w - 4, 1, 'rgba(255,255,255,.25)'); sign(g, txt, w / 2, 3, fg); var o = anchor(c, w / 2, 33, 0, 0); o.tall = true; return o; }
  function valla() {   // valla municipal de fierro, con la cinta de peligro
    var c = mk(40, 22), g = c.getContext('2d');
    O(g, 2, 4, 36, 3, '#e8c22a'); for (var x = 2; x < 38; x += 6) R(g, x, 4, 3, 3, K);
    O(g, 4, 10, 32, 2, '#c8c8d0'); R(g, 4, 7, 2, 14, K); R(g, 34, 7, 2, 14, K); R(g, 2, 20, 6, 1, K); R(g, 32, 20, 6, 1, K);
    return anchor(c, 20, 21, 0, 0);
  }
  function carrito() {   // carrito de mercado (de fierro, dos ruedas, con su canasta de verduras): se patea y rueda
    var c = mk(26, 22), g = c.getContext('2d');
    O(g, 3, 4, 18, 10, '#9aa2a8'); for (var x = 5; x < 21; x += 3) R(g, x, 4, 1, 10, '#6a7278'); R(g, 3, 9, 18, 1, '#6a7278');
    R(g, 4, 2, 4, 3, '#3e8a3a'); R(g, 9, 1, 4, 4, '#e8602a'); R(g, 14, 2, 4, 3, '#e8c22a'); R(g, 10, 1, 1, 1, '#3e8a3a');   // lechuga, zanahorias, choclo
    R(g, 21, 2, 2, 10, K); R(g, 22, 1, 3, 2, K);   // el asa
    circ(g, 7, 17, 4, K); circ(g, 7, 17, 2.5, '#3a3a44'); circ(g, 17, 17, 4, K); circ(g, 17, 17, 2.5, '#3a3a44'); R(g, 6, 16, 2, 2, '#9aa2a8'); R(g, 16, 16, 2, 2, '#9aa2a8');
    return anchor(c, 12, 21, 16, 6);
  }
  var HUAR = [['#c8402c', '#f3efe2', 'concha'], ['#2a62d0', '#f3efe2', 'cebiche'], ['#e8c22a', '#c8402c', 'sanguche'], ['#3e8a3a', '#e8c22a', 'jugo']];
  function puestoHuarique(v) {   // carretilla-puesto de huarique: toldo de lona y su pizarra con dibujitos (sin letreros)
    var w = 40, h = 44, c = mk(w, h), g = c.getContext('2d'), P = HUAR[v % 4];
    R(g, 4, 10, 2, 32, K); R(g, 34, 10, 2, 32, K);
    O(g, 1, 4, 38, 7, P[1]); for (var x = 1; x < 39; x += 8) R(g, x, 4, 4, 7, P[0]); for (x = 1; x < 39; x += 4) R(g, x, 11, 2, 2, (x % 8) < 4 ? P[0] : P[1]);
    O(g, 3, 26, 34, 13, '#8a6a4a'); R(g, 3, 26, 34, 2, '#a8866a'); circ(g, 9, 41, 2.5, K); circ(g, 31, 41, 2.5, K);
    O(g, 13, 15, 14, 9, '#26302a');
    if (P[2] === 'concha') { ell(g, 20, 20, 4, 2.5, '#2a2230'); ell(g, 20, 19.5, 2.6, 1.4, '#c84a8a'); R(g, 17, 19, 1, 1, '#e8f070'); O(g, 5, 23, 8, 3, '#e8e8e8'); R(g, 6, 23, 6, 1, '#2a2230'); O(g, 28, 23, 6, 3, '#e8e8e8'); R(g, 29, 23, 4, 1, '#e8f070'); }
    else if (P[2] === 'cebiche') { ell(g, 20, 20, 4.5, 2.5, '#f3f3ea'); R(g, 17, 19, 2, 1, '#c84a8a'); R(g, 21, 19, 2, 1, '#e8a040'); O(g, 6, 23, 8, 3, '#c8c8d0'); R(g, 7, 23, 6, 1, '#f3f3ea'); }
    else if (P[2] === 'sanguche') { R(g, 15, 17, 10, 2, '#e8b060'); R(g, 15, 19, 10, 2, '#c84a2a'); R(g, 15, 21, 10, 1, '#e8b060'); O(g, 6, 22, 10, 4, '#e8b060'); R(g, 7, 23, 8, 1, '#3e8a3a'); }
    else { O(g, 17, 16, 6, 7, '#f3efe2'); R(g, 17, 18, 6, 5, '#e8c22a'); O(g, 6, 20, 5, 6, '#f3efe2'); R(g, 6, 22, 5, 4, '#8a3ac8'); O(g, 28, 20, 5, 6, '#f3efe2'); R(g, 28, 22, 5, 4, '#e8602a'); }
    return anchor(c, 20, 42, 34, 8);
  }
  function mesita(v) {   // mesita de plástico en la vereda con dos banquitos (se rompe)
    var c = mk(30, 20), g = c.getContext('2d'), col = v ? '#c8402c' : '#2a62d0';
    O(g, 6, 5, 18, 4, '#f3efe2'); R(g, 6, 5, 18, 1, '#ffffff'); R(g, 8, 9, 2, 8, K); R(g, 20, 9, 2, 8, K);
    O(g, 1, 11, 5, 3, col); R(g, 2, 14, 1, 4, K); R(g, 4, 14, 1, 4, K);
    O(g, 24, 11, 5, 3, col); R(g, 25, 14, 1, 4, K); R(g, 27, 14, 1, 4, K);
    R(g, 10, 3, 4, 2, '#e8e8e8'); R(g, 11, 3, 2, 1, v ? '#c84a8a' : '#e8b060'); R(g, 17, 2, 2, 3, '#e8f070');
    return anchor(c, 15, 19, 22, 6);
  }
  function paradero(v) {   // paradero del corredor: techito y banca, sin marcas
    var w = 36, h = 46, c = mk(w, h), g = c.getContext('2d');
    O(g, 1, 2, 34, 4, '#2a62d0'); R(g, 1, 2, 34, 1, '#4a82e8'); R(g, 3, 6, 2, 38, K); R(g, 31, 6, 2, 38, K);
    O(g, 5, 8, 26, 22, 'rgba(160,200,220,.45)'); R(g, 7, 10, 6, 1, 'rgba(255,255,255,.6)');
    O(g, 6, 34, 24, 3, '#9aa2a8'); R(g, 8, 37, 2, 6, K); R(g, 26, 37, 2, 6, K);
    if (v) { O(g, 13, 14, 10, 8, '#f3efe2'); R(g, 14, 15, 8, 1, '#2a62d0'); R(g, 14, 17, 6, 1, '#8a8a92'); R(g, 14, 19, 7, 1, '#8a8a92'); }
    var o = anchor(c, 18, 44, 0, 0); o.tall = true; return o;
  }
  function bus(v) {   // bus del corredor, abandonado (azul, genérico, sin marcas): visto de costado
    var w = 92, h = 42, c = mk(w, h), g = c.getContext('2d'), col = v === 2 ? '#c8402c' : '#2a5ab8', hi = v === 2 ? '#e86a4a' : '#4a7ad8';
    O(g, 2, 4, 88, 28, col); R(g, 2, 4, 88, 3, hi); R(g, 2, 24, 88, 2, '#f3efe2');
    for (var x = 8; x < 80; x += 13) { O(g, x, 9, 10, 9, '#2a3a4a'); R(g, x + 1, 10, 4, 2, '#5a7a8a'); }
    O(g, 81, 9, 7, 13, '#8ac8e0'); if (v !== 2) { R(g, 30, 9, 1, 9, 'rgba(255,255,255,.7)'); R(g, 31, 10, 2, 3, 'rgba(255,255,255,.7)'); }   // una ventana rota
    R(g, 2, 32, 88, 2, K); [[18, 34], [72, 34]].forEach(function (q) { circ(g, q[0], q[1], 6, K); circ(g, q[0], q[1], 3.5, '#4a4a52'); });
    R(g, 86, 26, 4, 3, '#ffe9a0'); R(g, 2, 26, 3, 3, '#c8202c');
    return anchor(c, 46, 40, 84, 14);
  }
  function toldoMuni() {   // el toldo blanco de la Municipalidad (mesa de atención volcada a medias)
    var w = 50, h = 44, c = mk(w, h), g = c.getContext('2d');
    R(g, 4, 10, 2, 32, K); R(g, 44, 10, 2, 32, K);
    g.fillStyle = K; g.beginPath(); g.moveTo(0, 12); g.lineTo(25, 1); g.lineTo(50, 12); g.closePath(); g.fill();
    g.fillStyle = '#f3efe2'; g.beginPath(); g.moveTo(2, 11); g.lineTo(25, 2); g.lineTo(48, 11); g.closePath(); g.fill();
    R(g, 2, 11, 46, 3, '#2a62d0');
    O(g, 8, 28, 34, 10, '#c8c0b0'); R(g, 8, 28, 34, 2, '#e8e0d0'); R(g, 12, 25, 8, 3, '#f3f3ea'); R(g, 24, 26, 6, 2, '#e8c22a');
    return anchor(c, 25, 42, 40, 8);
  }
  function volcado(v) {   // puesto volcado (cajas y fruta regada): los bordes de la plaza tomada
    var c = mk(36, 20), g = c.getContext('2d');
    O(g, 2, 8, 22, 9, '#8a6a4a'); R(g, 2, 8, 22, 2, '#a8866a'); R(g, 12, 8, 1, 9, '#6a4a32');
    O(g, 20, 3, 12, 9, v ? '#2a62d0' : '#c8402c'); R(g, 20, 3, 12, 2, v ? '#4a82e8' : '#e86a4a');
    [[26, 15, '#f08a1c'], [30, 16, '#3e8a3a'], [6, 18, '#e8c22a'], [33, 13, '#c83a8a']].forEach(function (q) { circ(g, q[0], q[1], 2, K); circ(g, q[0], q[1], 1.4, q[2]); });
    return anchor(c, 18, 18, 0, 0);
  }
  function puestoComida() {   // el puesto de comida del fondo del mercado: mostrador de mayólica, ollas y bancas
    var w = 64, h = 46, c = mk(w, h), g = c.getContext('2d');
    O(g, 2, 4, 60, 8, '#e8c22a'); R(g, 2, 4, 60, 2, '#fff07a');
    for (var x = 8; x < 58; x += 12) { O(g, x, 14, 9, 8, '#8a8a92'); R(g, x, 14, 9, 2, '#c8c8d0'); R(g, x + 3, 12, 3, 2, 'rgba(240,240,240,.6)'); }
    O(g, 2, 24, 60, 14, '#f3f3ea'); for (x = 2; x < 62; x += 4) R(g, x, 26, 2, 2, '#3a8ac8'); for (x = 4; x < 62; x += 4) R(g, x, 30, 2, 2, '#3a8ac8');
    R(g, 2, 36, 60, 2, '#c8c0b0'); O(g, 4, 40, 56, 3, '#8a6a4a');
    return anchor(c, 32, 44, 58, 10);
  }
  function letreroParque() {   // el letrero de la entrada del parque (verde, letras crema)
    var txt = brand('parque'), w = Math.max(80, measure(txt) + 14), c = mk(w, 40), g = c.getContext('2d');
    R(g, 6, 14, 3, 25, K); R(g, w - 9, 14, 3, 25, K);
    O(g, 1, 2, w - 2, 13, '#2a6a3a'); R(g, 2, 3, w - 4, 1, '#4a8a5a'); sign(g, txt, w / 2, 5, '#f2ecde');
    R(g, 2, 35, w - 4, 4, '#3e8a3a'); for (var x = 4; x < w - 4; x += 5) circ(g, x, 35, 2, ['#ff8ac0', '#ffe500', '#f3efe2'][x % 3]);
    return anchor(c, w / 2, 38, w - 10, 4);
  }
  function combi() {   // la combi de Don Lucho (amarilla con franja, como en los niveles anteriores), con Don Lucho al volante
    var w = 70, h = 40, c = mk(w, h), g = c.getContext('2d');
    O(g, 2, 6, 66, 26, '#e8c22a'); R(g, 2, 6, 66, 3, '#f6dc5a'); R(g, 2, 18, 66, 4, '#2a62d0'); R(g, 2, 22, 66, 1, '#c8402c');
    for (var x = 8; x < 58; x += 12) O(g, x, 9, 9, 7, '#8ac8e0'); O(g, 58, 9, 8, 9, '#8ac8e0');
    R(g, 61, 11, 4, 4, '#8a5a3a'); R(g, 61, 10, 4, 1, '#3a2a22');   // Don Lucho
    R(g, 2, 32, 66, 2, K); [[14, 34], [54, 34]].forEach(function (q) { circ(g, q[0], q[1], 5, K); circ(g, q[0], q[1], 3, '#4a4a52'); });
    R(g, 64, 24, 4, 3, '#ffe9a0'); sign(g, 'LINCE', 30, 24, '#ffffff');
    return anchor(c, 35, 38, 62, 12);
  }
  function juego(v) {   // juegos inclusivos de colores: columpio con asiento de canasta, resbaladera con rampa, carrusel a ras del piso
    var w = 46, h = 40, c = mk(w, h), g = c.getContext('2d');
    if (v === 0) {
      R(g, 4, 4, 3, 34, K); R(g, 39, 4, 3, 34, K); R(g, 5, 4, 1, 34, '#e8602a'); R(g, 40, 4, 1, 34, '#e8602a'); O(g, 4, 3, 38, 3, '#e8602a');
      R(g, 15, 6, 1, 20, '#5a5a62'); R(g, 30, 6, 1, 20, '#5a5a62'); O(g, 13, 26, 20, 6, '#2a8ad8'); R(g, 15, 27, 16, 3, '#1a5aa8');
      return anchor(c, 23, 38, 40, 4);
    }
    if (v === 1) {
      O(g, 4, 10, 10, 26, '#3e8a3a'); R(g, 6, 12, 6, 2, '#5aaa5a'); O(g, 4, 6, 10, 4, '#e8c22a');
      g.fillStyle = K; g.beginPath(); g.moveTo(14, 10); g.lineTo(44, 34); g.lineTo(44, 38); g.lineTo(14, 16); g.closePath(); g.fill();
      g.fillStyle = '#ffe500'; g.beginPath(); g.moveTo(14, 11); g.lineTo(43, 34); g.lineTo(43, 36); g.lineTo(14, 14); g.closePath(); g.fill();
      return anchor(c, 23, 38, 40, 6);
    }
    ell(g, 23, 30, 21, 8, K); ell(g, 23, 29, 20, 7, '#c83a8a'); ell(g, 23, 28, 16, 5, '#e85aa8'); R(g, 22, 12, 3, 17, K); ell(g, 23, 12, 10, 3, '#2a8ad8');
    for (var i = 0; i < 4; i++) { var a = i * 1.57; R(g, Math.round(23 + Math.cos(a) * 13), Math.round(28 + Math.sin(a) * 4) - 4, 2, 4, '#f3efe2'); }
    return anchor(c, 23, 38, 40, 10);
  }
  function gimnasio(v) {   // máquinas de gimnasio al aire libre (tubos verdes y amarillos)
    var c = mk(36, 34), g = c.getContext('2d');
    R(g, 4, 28, 28, 4, '#8a8478');
    if (v) { R(g, 16, 4, 4, 26, K); R(g, 17, 4, 2, 26, '#3e8a3a'); O(g, 6, 10, 24, 3, '#e8c22a'); O(g, 8, 18, 6, 8, '#3e8a3a'); O(g, 22, 18, 6, 8, '#3e8a3a'); }
    else { R(g, 6, 8, 3, 22, K); R(g, 27, 8, 3, 22, K); O(g, 6, 7, 24, 3, '#3e8a3a'); O(g, 12, 16, 12, 3, '#e8c22a'); R(g, 17, 19, 2, 10, '#5a5a62'); O(g, 12, 26, 12, 2, '#e8c22a'); }
    return anchor(c, 18, 32, 28, 6);
  }
  function escenario() {   // el escenario del anfiteatro (techo curvo de concreto)
    var w = 140, h = 64, c = mk(w, h), g = c.getContext('2d');
    g.fillStyle = K; g.beginPath(); g.ellipse(70, 14, 68, 13, 0, Math.PI, 0); g.fill(); g.fillStyle = '#e8e4d8'; g.beginPath(); g.ellipse(70, 14, 66, 11, 0, Math.PI, 0); g.fill();
    R(g, 4, 13, 132, 3, K); R(g, 8, 16, 4, 44, K); R(g, 128, 16, 4, 44, K); R(g, 9, 16, 2, 44, '#c8c2b6'); R(g, 129, 16, 2, 44, '#c8c2b6');
    R(g, 12, 16, 116, 30, 'rgba(40,36,48,.35)');
    return anchor(c, 70, 62, 0, 0);
  }
  function arco(v) {   // arco de fulbito
    var c = mk(18, 40), g = c.getContext('2d'), x0 = v ? 2 : 10;
    R(g, x0, 2, 3, 36, K); R(g, x0 + 1, 2, 1, 36, '#f3efe2'); R(g, v ? 2 : 4, 2, 12, 2, '#f3efe2');
    for (var y = 6; y < 36; y += 4) R(g, v ? 5 : 3, y, 9, 1, 'rgba(240,240,240,.45)');
    return anchor(c, 9, 38, 4, 30);
  }

  /* =============================== LOTES =============================== */
  function lotBase(f, roofCol) {
    var w = (f.c1 - f.c0 + 1) * 16, h = (f.r1 - f.r0 + 1) * 16, c = mk(w, h), g = c.getContext('2d'), face = Math.min(f.face || 5, f.r1 - f.r0 + 1), top = h - face * 16;
    R(g, 0, 0, w, top, roofCol || '#8a8478'); for (var y = 2; y < top; y += 6) for (var x = (y / 6 % 2) * 4; x < w; x += 9) R(g, x, y, 6, 3, hs(x, y) % 4 ? 'rgba(255,255,255,.06)' : 'rgba(0,0,0,.08)');
    R(g, 0, top - 3, w, 3, K);
    return { c: c, g: g, w: w, h: h, face: face, top: top };
  }
  function signBox(g, txt, cx, y, bg, fg, maxW) { var nw = Math.min(maxW, measure(txt) + 12); O(g, Math.round(cx - nw / 2), y, Math.round(nw), 10, bg); sign(g, txt, cx, y + 2, fg); }
  function lotEstacion(f) {   // estación de buses genérica: pabellón de vidrio y fierro azul, junto al Zanjón
    var L = lotBase(f, '#9aa2a8'), g = L.g, w = L.w, h = L.h, top = L.top, x;
    for (x = 8; x < w; x += 24) R(g, x, 6, 14, top - 14, '#b8d8e4');   // claraboyas
    R(g, 0, top, w, h - top, K); R(g, 1, top + 1, w - 2, h - top - 1, '#c8d8e0');
    R(g, 1, top + 1, w - 2, 12, '#2a62d0'); R(g, 1, top + 13, w - 2, 2, '#1c3a8a');
    for (x = 6; x < w - 6; x += 22) { R(g, x, top + 16, 2, h - top - 18, '#2a62d0'); }
    for (x = 10; x < w - 10; x += 22) { R(g, x, top + 20, 16, 40, '#8ab8d0'); R(g, x + 2, top + 22, 3, 18, '#d8eef4'); }
    R(g, w / 2 - 22, h - 34, 44, 33, '#2a3a4a'); R(g, w / 2 - 1, h - 34, 2, 33, '#8a8a92');   // los torniquetes
    for (x = w / 2 - 18; x < w / 2 + 18; x += 9) O(g, x, h - 14, 5, 8, '#8a8a92');
    R(g, 1, h - 3, w - 2, 2, '#e8c22a');
    sign(g, f.name || brand('canada'), w / 2, top + 3, '#ffffff');
    return { canvas: L.c, lights: [{ x: w / 2, y: top + 30, w: w - 20, h: 30, kind: 'vitrina' }], face: L.face };
  }
  function lotMercado(f) {   // el mercado del barrio: muro crema, franja roja con «MERCADO», dos portones con rejas a medio subir y toldos
    var L = lotBase(f, '#a89c8a'), g = L.g, w = L.w, h = L.h, top = L.top, x, i;
    for (x = 0; x < w; x += 32) { R(g, x + 4, 10, 24, top - 18, '#9a8e7c'); R(g, x + 4, 10, 24, 2, '#c8bca8'); }   // calaminas
    R(g, 0, top, w, h - top, K); R(g, 1, top + 1, w - 2, h - top - 1, '#e8dcc0'); R(g, 1, h - 12, w - 2, 11, '#c8b898');
    R(g, 1, top + 4, w - 2, 14, '#c83a2a'); R(g, 1, top + 4, w - 2, 2, '#e86a4a'); R(g, 1, top + 18, w - 2, 2, '#8a2418');
    for (x = 12; x < w - 12; x += 26) { O(g, x, top + 26, 16, 12, '#5a6a72'); for (i = 0; i < 16; i += 3) R(g, x + i, top + 26, 1, 12, '#3a4a52'); }
    var doors = f.doors || [0.15, 0.85];
    doors.forEach(function (fr) {
      var cx = Math.round(fr * w), dw = 40;
      R(g, cx - dw / 2 - 2, top + 22, dw + 4, h - top - 22, K); R(g, cx - dw / 2, top + 24, dw, h - top - 24, '#2a2228');
      for (i = 0; i < 9; i++) R(g, cx - dw / 2, top + 24 + i * 2, dw, 1, i % 2 ? '#8a9298' : '#aab2b8');   // la reja enrollable, a medio subir
      R(g, cx - dw / 2 + 4, top + 44, 8, 12, '#3e8a3a'); R(g, cx + 6, top + 46, 10, 10, '#e8602a'); R(g, cx - 4, top + 50, 8, 8, '#e8c22a');   // al fondo, puestos
      O(g, cx - dw / 2 - 6, top + 20, dw + 12, 4, '#e8602a'); for (i = 0; i < dw + 12; i += 6) R(g, cx - dw / 2 - 6 + i, top + 20, 3, 4, '#f3efe2');
    });
    var mx = Math.round(w / 2); O(g, mx - 46, top + 6, 92, 11, '#fff4d8'); sign(g, f.name || brand('mercado'), mx, top + 8, '#c83a2a');
    return { canvas: L.c, lights: [], face: L.face };
  }
  function lotCCRisso(f) {   // centro comercial moderno, genérico: paneles claros, vidrio y una entrada amplia
    var L = lotBase(f, '#b8b4ac'), g = L.g, w = L.w, h = L.h, top = L.top, x;
    O(g, 12, 8, 40, Math.max(4, top - 18), '#c8c4bc');   // casetas de aire
    R(g, 0, top, w, h - top, K); R(g, 1, top + 1, w - 2, h - top - 1, '#e8e2d2');
    for (x = 1; x < w - 1; x += 24) R(g, x, top + 1, 1, h - top - 1, '#c8c2b2');
    R(g, 8, top + 20, w - 16, 36, '#5a7a8a'); for (x = 8; x < w - 8; x += 18) { R(g, x, top + 20, 1, 36, '#3a5a6a'); R(g, x + 3, top + 22, 4, 14, '#9ac0d0'); }
    R(g, w / 2 - 30, h - 40, 60, 39, '#3a4a5a'); R(g, w / 2, h - 40, 1, 39, '#8a9aa8'); R(g, w / 2 - 28, h - 38, 8, 20, '#8ab8d0');
    R(g, 1, top + 1, w - 2, 16, '#f3efe2'); signBox(g, f.name || brand('ccrisso'), w / 2, top + 4, '#2a2a30', '#f3efe2', w - 12);
    return { canvas: L.c, lights: [{ x: w / 2, y: top + 38, w: w - 30, h: 30, kind: 'vitrina' }], face: L.face };
  }
  function lotMuni(f) {   // la Municipalidad: cinco pisos, crema con ventanas azules, la puerta al centro y astas con banderas
    var L = lotBase(f, '#a8a090'), g = L.g, w = L.w, h = L.h, top = L.top, x, y, fl = Math.max(3, f.floors || 5);
    O(g, w - 50, 8, 30, Math.max(6, top - 18), '#b8b0a0'); R(g, w - 44, 12, 6, 6, '#8ac8e0');   // caseta de la azotea
    R(g, 0, top, w, h - top, K); R(g, 1, top + 1, w - 2, h - top - 1, '#f2ecde');
    var fh = Math.floor((h - top - 26) / fl);
    for (y = 0; y < fl; y++) {
      var yy = top + 4 + y * fh;
      R(g, 1, yy + fh - 2, w - 2, 2, '#d8d0be');
      for (x = 10; x < w - 14; x += 20) { O(g, x, yy + 3, 12, fh - 8, '#4a7ab0'); R(g, x + 1, yy + 4, 3, fh - 10, '#8ab8e0'); }
    }
    var dy = h - 24; R(g, w / 2 - 24, dy - 2, 48, 25, K); R(g, w / 2 - 22, dy, 44, 23, '#5a4a3a'); R(g, w / 2 - 1, dy, 2, 23, '#3a2a1a');
    O(g, w / 2 - 34, dy - 8, 68, 5, '#c8c0ae');
    signBox(g, f.name || brand('muni'), w / 2, dy - 20, '#1c3a6a', '#f2ecde', w - 20);
    [[8, '#c8202c'], [w - 12, '#c8202c']].forEach(function (q) { R(g, q[0], top - 30, 2, 40, '#8a8a92'); R(g, q[0] + 2, top - 30, 12, 8, q[1]); R(g, q[0] + 6, top - 30, 4, 8, '#f3efe2'); });   // la bandera (roja-blanca-roja)
    return { canvas: L.c, lights: [], face: L.face };
  }
  function lotVivero(f) {   // vivero municipal: estructura de malla verde con almácigos en mesas
    var w = (f.c1 - f.c0 + 1) * 16, h = (f.r1 - f.r0 + 1) * 16, c = mk(w, h), g = c.getContext('2d'), face = Math.min(f.face || 4, f.r1 - f.r0 + 1), top = h - face * 16, x, y;
    R(g, 0, 0, w, top, '#2a5a3a'); for (y = 0; y < top; y += 3) for (x = (y % 6) ? 1 : 0; x < w; x += 3) R(g, x, y, 1, 1, '#3a7a4a');   // la malla vista desde arriba
    R(g, 0, top - 2, w, 2, K);
    R(g, 0, top, w, h - top, K); R(g, 1, top + 1, w - 2, h - top - 1, '#3a6a4a');
    for (y = top + 2; y < h; y += 3) for (x = 2 + ((y / 3) % 2); x < w - 2; x += 3) R(g, x, y, 1, 1, '#4a8a5a');
    for (x = 8; x < w - 30; x += 34) { O(g, x, h - 22, 28, 6, '#8a6a4a'); for (var i = 0; i < 6; i++) { R(g, x + 2 + i * 4, h - 26, 2, 4, '#5a3a2a'); R(g, x + 2 + i * 4, h - 30, 2, 4, i % 2 ? '#5aaa4a' : '#7ac85a'); } }
    R(g, w - 30, h - 34, 22, 33, K); R(g, w - 29, h - 33, 20, 32, '#2a3a2a');   // la puerta
    for (x = 0; x < w; x += 24) R(g, x, top, 2, h - top, '#e8e4d8');
    return { canvas: c, lights: [], face: face };
  }
  function lotBiblio(f) {   // la biblioteca municipal: edificio bajo, moderno, con ventanales y su nombre
    var L = lotBase(f, '#c8c2b6'), g = L.g, w = L.w, h = L.h, top = L.top, x;
    for (x = 10; x < w - 20; x += 40) O(g, x, 10, 26, 10, '#3a7a8a');   // paneles solares
    R(g, 0, top, w, h - top, K); R(g, 1, top + 1, w - 2, h - top - 1, '#f2ecde'); R(g, 1, top + 1, w - 2, 6, '#c86a3a');
    for (x = 8; x < w - 8; x += 30) { O(g, x, top + 22, 24, 30, '#5a8aa8'); R(g, x + 2, top + 24, 6, 26, '#9ac8e0'); }
    R(g, w / 2 - 14, h - 30, 28, 29, '#3a4a5a'); R(g, w / 2, h - 30, 1, 29, '#8a9aa8');
    signBox(g, f.name || 'BIBLIOTECA', w / 2, top + 9, '#f2ecde', '#c86a3a', w - 10);
    return { canvas: L.c, lights: [{ x: w / 2, y: top + 36, w: w - 20, h: 24, kind: 'ventana' }], face: L.face };
  }

  /* =============================== PERSONAS (16×28) =============================== */
  var NPC = {
    fermin: { skin: '#b8805e', hair: '#d8d8d8', top: '#8a7a5a', bottom: '#3a3a48', gorra: '#5a4a3a', baston: true, lentes: true },          // jubilado: chompa marrón, boina
    nelly: { skin: '#a8704e', hair: '#2a2228', top: '#c83a8a', bottom: '#3a3a48', apron: '#4a8ad8', moño: true },                            // casera: mandil celeste
    donchalo: { skin: '#9a6444', hair: '#2a2228', top: '#f3efe2', bottom: '#2a2a3a', apron: '#f3efe2', gorra: '#c8402c', bigote: true },       // huariquero: polo blanco, gorra roja
    pamela: { skin: '#c08a68', hair: '#3a2a22', top: '#2a62d0', bottom: '#2a2a3a', chaleco: '#e8602a', fotocheck: true, cola: true },        // de la muni: chaleco naranja
    kenji: { skin: '#d0a07a', hair: '#1c1a22', top: '#7a3aff', bottom: '#2a2a3a', audif: '#ff2e88', lentes: true },                         // vendedor de figuras
    maruja: { skin: '#a8704e', hair: '#8a8a8a', top: '#3e8a3a', bottom: '#5a4a3a', sombrero: '#e8d8a8', regadera: true, moño: true },          // del parque
    lucho: { skin: '#8a5a3a', hair: '#3a2a22', top: '#e8c22a', bottom: '#2a3a5a', gorra: '#2a62d0', bigote: true }
  };
  function figura(o, f) {
    var c = mk(16, 28), g = c.getContext('2d'), b = f % 2;
    R(g, 5, 19, 2, 8, o.bottom); R(g, 9, 19, 2, 8, o.bottom); R(g, 5, 26, 2, 1, '#2a2228'); R(g, 9, 26, 2, 1, '#2a2228');
    R(g, 4, 11, 8, 9, o.top);
    if (o.apron) R(g, 5, 14, 6, 8, o.apron);
    if (o.chaleco) { R(g, 4, 11, 2, 9, o.chaleco); R(g, 10, 11, 2, 9, o.chaleco); R(g, 4, 16, 8, 1, '#f3efe2'); }
    if (o.fotocheck) R(g, 7, 13, 2, 3, '#f3efe2');
    R(g, 2, 12, 2, 7 - b, o.top); R(g, 12, 12, 2, 7 - (1 - b), o.top); R(g, 2, 19 - b, 2, 1, o.skin); R(g, 12, 18 + b, 2, 1, o.skin);
    if (o.baston) R(g, 14, 14, 1, 13, '#6a4a2a');
    if (o.regadera) { R(g, 13, 17 - b, 3, 4, '#3a8ac8'); R(g, 15, 15 - b, 1, 2, '#3a8ac8'); }
    R(g, 5, 3, 6, 7, o.skin); R(g, 5, 2, 6, 2, o.hair); R(g, 4, 3, 1, 4, o.hair); R(g, 11, 3, 1, 4, o.hair);
    if (o.moño) R(g, 6, 0, 4, 2, o.hair);
    if (o.cola) { R(g, 11, 5, 2, 5, o.hair); }
    R(g, 6, 6, 1, 1, '#1c1a22'); R(g, 9, 6, 1, 1, '#1c1a22'); R(g, 7, 8, 2, 1, b ? '#7a3a3a' : '#9a5a4a');
    if (o.lentes) { R(g, 5, 6, 3, 1, '#2a2a30'); R(g, 8, 6, 3, 1, '#2a2a30'); }
    if (o.bigote) R(g, 6, 8, 4, 1, o.hair === '#d8d8d8' ? '#c8c8c8' : '#2a2228');
    if (o.gorra) { R(g, 4, 1, 8, 2, o.gorra); R(g, 9, 2, 4, 1, o.gorra); }
    if (o.sombrero) { R(g, 3, 2, 10, 1, o.sombrero); R(g, 5, 0, 6, 2, o.sombrero); }
    if (o.audif) { R(g, 4, 4, 1, 3, o.audif); R(g, 11, 4, 1, 3, o.audif); R(g, 5, 1, 6, 1, o.audif); }
    var out = outl(c); out.ax = 9; out.ay = 28; return out;
  }
  var npcCache = {};
  M.lnNpc = function (id, f) { if (!NPC[id]) return null; var k = id + '|' + (f | 0); return npcCache[k] || (npcCache[k] = figura(NPC[id], f | 0)); };
  M.lnNpcLook = NPC;

  /* =============================== ÍCONOS (12×12, .big 24×24) =============================== */
  function icon(draw) { var c = mk(12, 12), g = c.getContext('2d'); draw(g); var big = mk(24, 24), bg = big.getContext('2d'); bg.imageSmoothingEnabled = false; bg.drawImage(c, 0, 0, 24, 24); c.big = big; c._jm = true; c._ln = true; return c; }
  function plato(g) { ell(g, 6, 8, 6, 3.5, K); ell(g, 6, 7.6, 5, 2.6, '#f3efe2'); }
  var ICONS = {
    conchasNegras: function (g) { plato(g); ell(g, 4, 7, 2.6, 1.8, '#2a2230'); ell(g, 8, 7, 2.6, 1.8, '#2a2230'); ell(g, 4, 6.8, 1.6, 1, '#8a3a6a'); ell(g, 8, 6.8, 1.6, 1, '#8a3a6a'); R(g, 6, 5, 1, 1, '#c84a8a'); R(g, 9, 5, 2, 1, '#e8f070'); },
    frejolSeco: function (g) { plato(g); R(g, 2, 6, 3, 2, '#f3f3ea'); R(g, 5, 5, 3, 3, '#6a3a2a'); R(g, 5, 5, 3, 1, '#8a4a30'); R(g, 8, 6, 3, 2, '#9a5a3a'); R(g, 9, 6, 1, 1, '#c88a5a'); R(g, 3, 5, 1, 1, '#c84a8a'); },
    choclo: function (g) { O(g, 4, 1, 4, 10, '#e8c22a'); for (var y = 2; y < 11; y += 2) R(g, 4, y, 4, 1, '#c8a01a'); R(g, 2, 6, 2, 5, '#5aaa4a'); R(g, 8, 5, 2, 6, '#3e8a3a'); R(g, 5, 9, 3, 2, '#f3efe2'); },
    jugoMaracuya: function (g) { O(g, 3, 2, 6, 9, '#e8f0f2'); R(g, 3, 4, 6, 7, '#f0c020'); R(g, 3, 4, 6, 1, '#f8e070'); R(g, 4, 6, 1, 1, '#3a2a1a'); R(g, 6, 8, 1, 1, '#3a2a1a'); R(g, 7, 0, 1, 4, '#3ad6ff'); },
    ramen: function (g) { ell(g, 6, 7, 5.5, 3.5, K); R(g, 1, 6, 10, 4, '#c83a2a'); ell(g, 6, 6, 5, 2, '#e8c070'); R(g, 3, 5, 5, 1, '#f3e0a0'); ell(g, 8, 5.6, 1.5, 1, '#f3efe2'); R(g, 8, 5, 1, 1, '#e8c22a'); R(g, 4, 5, 1, 1, '#3e8a3a'); R(g, 9, 0, 1, 6, '#8a6a4a'); R(g, 10, 0, 1, 6, '#8a6a4a'); },
    kimbap: function (g) { [[3, 6], [8, 6], [5.5, 3]].forEach(function (q) { circ(g, q[0], q[1], 2.6, K); circ(g, q[0], q[1], 2.2, '#1c2a1c'); circ(g, q[0], q[1], 1.6, '#f3f3ea'); R(g, q[0] - 1, q[1] - 1, 1, 1, '#e8602a'); R(g, q[0], q[1], 1, 1, '#5aaa4a'); }); R(g, 1, 10, 10, 1, '#8a6a4a'); },
    torreGamer: function (g) { O(g, 3, 1, 6, 10, '#2a2a34'); R(g, 4, 2, 4, 1, '#ff2e88'); R(g, 4, 4, 4, 1, '#3ad6ff'); R(g, 4, 6, 4, 3, '#4a4a5a'); R(g, 5, 7, 2, 1, '#7a3aff'); R(g, 4, 10, 4, 1, '#1c1a22'); }
  };
  M.lnIcons = ICONS;

  /* =============================== REGISTRO =============================== */
  var done = false;
  function ensureLN() {
    var S = ACH.sprites = ACH.sprites || {}, TT = S.tiles = S.tiles || {}, P = S.props = S.props || {}, LA = S.lotArch = S.lotArch || {};
    if (done && TT.ln_zanjon && P.ln_carrito) return;
    Object.keys(TILES).forEach(function (k) { var a = []; for (var v = 0; v < 4; v++) a.push(TILES[k](v)); TT['ln_' + k] = a; });
    P.ln_letrero = [letrero('VÍA EXPRESA', '#2a62d0', '#ffffff'), letrero('AV. PETIT THOUARS', '#2a62d0', '#ffffff'), letrero('AV. AREQUIPA', '#2a62d0', '#ffffff'),
      letrero('AV. ARENALES', '#2a62d0', '#ffffff'), letrero('JR. RISSO', '#2a62d0', '#ffffff'), letrero('AV. JUAN PARDO DE ZELA', '#2a62d0', '#ffffff')];
    P.ln_valla = [valla()]; P.ln_carrito = [carrito()]; P.ln_puestoHuarique = [0, 1, 2, 3].map(puestoHuarique); P.ln_mesita = [mesita(0), mesita(1)];
    P.ln_paradero = [paradero(0), paradero(1)]; P.ln_bus = [bus(0), bus(1), bus(2)]; P.ln_toldoMuni = [toldoMuni()]; P.ln_volcado = [volcado(0), volcado(1)];
    P.ln_puestoComida = [puestoComida()]; P.ln_letreroParque = [letreroParque()]; P.ln_combi = [combi()]; P.ln_juego = [juego(0), juego(1), juego(2)];
    P.ln_gimnasio = [gimnasio(0), gimnasio(1)]; P.ln_escenario = [escenario()]; P.ln_arco = [arco(0), arco(1)];
    LA.ln_estacion = lotEstacion; LA.ln_mercado = lotMercado; LA.ln_ccrisso = lotCCRisso; LA.ln_muni = lotMuni; LA.ln_vivero = lotVivero; LA.ln_biblioteca = lotBiblio;
    var IT = S.items = S.items || {};
    Object.keys(ICONS).forEach(function (id) { if (!IT[id] || IT[id]._ln) IT[id] = icon(ICONS[id]); });
    done = true;
  }
  M.lnEnsure = ensureLN;
  function hook() {
    var A = M.art; if (!A || !A.ensure) return false;
    if (A.ensure._ln) return true;
    var orig = A.ensure;
    A.ensure = function () { var r = orig.apply(this, arguments); ensureLN(); if (M.lnEnsureCC) M.lnEnsureCC(); return r; };
    for (var k in orig) if (Object.prototype.hasOwnProperty.call(orig, k) && k.charAt(0) === '_') A.ensure[k] = orig[k];
    A.ensure._ln = true;
    var oNpc = A.npc, oJefe = A.jefe;
    A.npc = function (id, f) { var s = M.lnNpc(id, f); return s || (oNpc ? oNpc.apply(this, arguments) : null); };
    A.jefe = function (id) { if ((id === 'caseritamayor' || id === 'invicto') && M.lnJefe) return M.lnJefe(id); return oJefe ? oJefe.apply(this, arguments) : null; };
    return true;
  }
  if (!hook()) { var n = 0, iv = setInterval(function () { if (hook() || ++n > 50) clearInterval(iv); }, 50); }
  try { if (ACH.px && typeof ACH.px.onMarcas === 'function') ACH.px.onMarcas(function () { done = false; ensureLN(); }); } catch (e) { /* nada */ }
})();
