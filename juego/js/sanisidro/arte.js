/* ACHORADO — js/sanisidro/arte.js: el arte propio de San Isidro (SANISIDRO.md §4). Todo horneado UNA vez, pixel art con contorno.
   Se carga DESPUÉS de js/jesusmaria/arte.js, arte-ciudad.js y js/pueblolibre/arte.js (reusa sus palmeras, ficus, faroles, bancas, macetas,
   la casona) y envuelve ACH.jm.art.ensure para registrar lo suyo:
     tiles  si_<k> (4 variantes): vereda (+N/S/E/W con sardinel), pista, ciclovia, berma, plaza, sendero, olivar, agua, reja, obras, tierra,
            fairway, rough, bunker, green, muro, marmol, ascensor, azotea, parapeto, vacio, zanjon
     lotes  si_torre (las torres de vidrio: f.glass azul | verde | negro | plata | hormigon | westin | begonias; f.estilo grid | bandas |
            vertical | westin | begonias; f.corona banda | westin | begonias) · si_edificio (oficinas medianas; f.adobe: el museo de sitio)
            · si_comercial (agencias de banco, cafés, restaurantes, casa de cambio) · si_huaca (la Huaca Huallamarca: pirámide de adobe
            escalonada con su rampa)
     props  si_farol · si_tipa[2] · si_bus[2] (Corredor Rojo) · si_serenazgo · si_cartelVerde · si_ticker (la pizarra de la bolsa) · si_cajero
            · si_valet · si_letrero[8] · si_mesaCafe[3] · si_pizarraCafe · si_olivo[3] · si_olivoViejo · si_prensa · si_pato[2] · si_cono
            · si_obras · si_banderaGolf · si_carritoGolf[2] · si_tee · si_recepcion · si_molinete · si_planta · si_sofa[2] · si_helicoptero
            · si_caseta · si_hvac · si_tanque · si_antena · si_letreroLucro
   ACH.si.vistaAerea(g, …) la ciudad 30 pisos más abajo (alrededor del helipuerto) · ACH.si.logoLucro(g, cx, cy, s) · ACH.si.techoLucro(w, h,
   door): la Torre Lucro (techo y FACHADA, capa alta; mundo.js la aparta cuando Alexander está en el lobby).
   Sobrevivientes: valeria, julian, eusebio, carmela (16×28). Jefe: 'ceo' (Maximiliano Lucro, 56×68, con el kit de jefes de Jesús María).
   Íconos: cafeAmericano, sangucheTriple, alfajor, aceitunas.
   Aspecto (diseno/investigacion-sanisidro.md §0, §2, §5, §6): cielo «panza de burro», vidrio azul-gris o verdoso que refleja ese cielo,
   concreto claro, veredas anchas, el rojo del Corredor Rojo, el verde oscuro y plateado de los olivos. */
(function () {
  'use strict';
  var ACH = window.ACH = window.ACH || {};
  var M = ACH.si = ACH.pl = ACH.jm = ACH.br = ACH.cv = ACH.mira = (ACH.si || ACH.pl || ACH.jm || ACH.br || ACH.cv || ACH.mira || {});
  var K = '#1c1a22';
  function mk(w, h) { var c = null; try { if (ACH.px && ACH.px.canvas) c = ACH.px.canvas(w, h); } catch (e) { c = null; } if (!c) { c = document.createElement('canvas'); c.width = w; c.height = h; } var g = c.getContext('2d'); g.imageSmoothingEnabled = false; return c; }
  function hs(a, b) { var h = (a * 374761393 + b * 668265263) | 0; h = (h ^ (h >>> 13)) * 1274126177 | 0; return (h ^ (h >>> 16)) >>> 0; }
  function R(g, x, y, w, h, c) { g.fillStyle = c; g.fillRect(x, y, w, h); }
  function O(g, x, y, w, h, c) { R(g, x - 1, y - 1, w + 2, h + 2, K); R(g, x, y, w, h, c); }
  function dots(g, seed, col, n, sz, W, H, ox, oy) { g.fillStyle = col; W = Math.max(1, Math.round(W || 16)); H = Math.max(1, Math.round(H || 16)); for (var q = 0; q < n; q++) { var h = hs(seed, q * 7 + 1); g.fillRect((ox || 0) + h % W, (oy || 0) + (h >>> 8) % H, sz || 1, sz || 1); } }
  function tile(draw) { var t = mk(16, 16), g = t.getContext('2d'); draw(g); return t; }
  function anchor(c, ax, ay, fw, fh) { c.ax = ax; c.ay = ay; c.fw = fw || 0; c.fh = fh || 0; return c; }
  function sign(g, txt, cx, y, ink, font) { if (M.sign) return M.sign(g, txt, cx, y, ink, font); g.font = '6px monospace'; g.fillStyle = ink; g.textAlign = 'center'; g.fillText(txt, cx, y + 6); g.textAlign = 'start'; return txt.length * 5; }
  function measure(txt, f) { return M.measure ? M.measure(txt, f) : String(txt).length * 4; }
  function circ(g, x, y, r, c) { g.fillStyle = c; g.beginPath(); g.arc(x, y, r, 0, 6.283); g.fill(); }
  function brand(id) { return M.brandName ? M.brandName(id) : id; }
  function bcol(id) { return M.brandColors ? M.brandColors(id) : { bg: '#555', fg: '#fff' }; }
  function shade(hex, k) { var r = parseInt(hex.substr(1, 2), 16), gg = parseInt(hex.substr(3, 2), 16), b = parseInt(hex.substr(5, 2), 16); function f(v) { return Math.max(0, Math.min(255, Math.round(v * k))); } return 'rgb(' + f(r) + ',' + f(gg) + ',' + f(b) + ')'; }
  function outl(c) { var A = M.art; return A && A.outlined ? A.outlined(c) : c; }
  function flipped(src) { var c = mk(src.width, src.height), g = c.getContext('2d'); g.translate(src.width, 0); g.scale(-1, 1); g.drawImage(src, 0, 0); return c; }

  /* =============================== SUELO =============================== */
  function curb(g, side) {   // el sardinel: borde claro de concreto y su sombra
    if (side === 'S') { R(g, 0, 13, 16, 2, '#e6e4de'); R(g, 0, 15, 16, 1, '#6e6c66'); }
    if (side === 'N') { R(g, 0, 0, 16, 1, '#6e6c66'); R(g, 0, 1, 16, 2, '#e6e4de'); }
    if (side === 'E') { R(g, 13, 0, 2, 16, '#e6e4de'); R(g, 15, 0, 1, 16, '#6e6c66'); }
    if (side === 'W') { R(g, 0, 0, 1, 16, '#6e6c66'); R(g, 1, 0, 2, 16, '#e6e4de'); }
  }
  function veredaBase(g, v) {   // vereda nueva del centro financiero: concreto gris claro en paños grandes, con una franja de adoquín
    R(g, 0, 0, 16, 16, ['#cbc9c3', '#c7c5bf', '#cfcdc7', '#c9c7c1'][v]);
    R(g, 0, 7, 16, 1, '#b4b2ac'); R(g, 7, 0, 1, 7, '#b4b2ac'); R(g, 11, 8, 1, 8, '#b4b2ac');
    dots(g, 11 + v, '#bab8b2', 5);
    if (v === 3) { for (var x = 0; x < 16; x += 4) { R(g, x, 9, 3, 2, '#a88e78'); R(g, x + 2, 12, 3, 2, '#9e8672'); } }
    if (v === 1) R(g, 3, 3, 2, 1, 'rgba(255,255,255,.35)');
  }
  var TILES = {
    vereda: function (v) { return tile(function (g) { veredaBase(g, v); }); },
    veredaS: function (v) { return tile(function (g) { veredaBase(g, v); curb(g, 'S'); }); },
    veredaN: function (v) { return tile(function (g) { veredaBase(g, v); curb(g, 'N'); }); },
    veredaE: function (v) { return tile(function (g) { veredaBase(g, v); curb(g, 'E'); }); },
    veredaW: function (v) { return tile(function (g) { veredaBase(g, v); curb(g, 'W'); }); },
    pista: function (v) { return tile(function (g) { R(g, 0, 0, 16, 16, ['#3f4046', '#3d3e44', '#414248', '#3e3f45'][v]); dots(g, 21 + v, '#4a4b52', 7); dots(g, 31 + v, '#36373d', 4); if (v === 2) R(g, 4, 10, 6, 1, '#37383e'); }); },
    ciclovia: function (v) { return tile(function (g) { R(g, 0, 0, 16, 16, '#a43a30'); dots(g, 41 + v, '#b44a3e', 8); dots(g, 45 + v, '#8e3028', 5); R(g, 0, 14, 16, 2, '#e8e4d8'); if (v % 2 === 0) R(g, 0, 0, 10, 1, '#e8e4d8'); }); },
    berma: function (v) { return tile(function (g) { R(g, 0, 0, 16, 16, ['#5e9a4c', '#5a964a', '#62a050', '#5c984c'][v]); dots(g, 51 + v, '#4e8640', 10); dots(g, 55 + v, '#76b260', 6); }); },
    plaza: function (v) { return tile(function (g) {
      R(g, 0, 0, 16, 16, ['#d6d0c4', '#cfc8ba', '#dad4c8', '#cbc4b6'][v]);
      R(g, 0, 15, 16, 1, '#aea898'); R(g, 15, 0, 1, 16, '#aea898'); R(g, 0, 7, 15, 1, 'rgba(0,0,0,.05)'); R(g, 7, 0, 1, 15, 'rgba(0,0,0,.05)');
      dots(g, 61 + v, '#c2bcae', 4); if (v === 2) R(g, 2, 2, 2, 1, 'rgba(255,255,255,.4)');
    }); },
    sendero: function (v) { return tile(function (g) { R(g, 0, 0, 16, 16, ['#c8b48a', '#ccb88e', '#c4b086', '#cab68c'][v]); dots(g, 71 + v, '#b49e74', 8); dots(g, 75 + v, '#dccaa2', 5); dots(g, 79 + v, '#8a8a92', 2); }); },
    olivar: function (v) { return tile(function (g) {
      R(g, 0, 0, 16, 16, ['#7e8c56', '#84905a', '#7a8852', '#808e58'][v]);
      dots(g, 81 + v, '#9a8a62', 9, 2); dots(g, 85 + v, '#6a7a48', 8); dots(g, 89 + v, '#b8c0a0', 4);   // tierra, pasto, hojas plateadas caídas
      if (v === 1) { R(g, 5, 9, 1, 1, '#3a2a40'); R(g, 11, 4, 1, 1, '#3a2a40'); }   // aceitunas caídas
    }); },
    agua: function (v) { return tile(function (g) {
      R(g, 0, 0, 16, 16, ['#3e6a66', '#3a6662', '#426e6a', '#3c6864'][v]);
      R(g, (v * 4) % 12, 4, 4, 1, '#5e8a84'); R(g, (v * 5 + 6) % 12, 11, 5, 1, '#5e8a84'); R(g, (v * 3 + 2) % 12, 8, 2, 1, '#86aaa2'); dots(g, 91 + v, '#335a56', 4);
    }); },
    reja: function (v) { return tile(function (g) {
      R(g, 0, 0, 16, 16, '#6a8a4a'); dots(g, 101 + v, '#5a7a40', 8);
      R(g, 0, 6, 16, 4, '#3a4a30'); R(g, 0, 7, 16, 1, '#1c1a22'); R(g, 0, 9, 16, 1, '#1c1a22');
      for (var x = 1; x < 16; x += 4) { R(g, x, 3, 2, 8, '#1c1a22'); R(g, x, 3, 1, 1, '#8a8a92'); }
    }); },
    obras: function (v) { return tile(function (g) {
      R(g, 0, 0, 16, 16, '#3f4046'); R(g, 2, 0, 12, 16, K);
      for (var y = -16; y < 16; y += 6) { g.fillStyle = (y / 6) % 2 ? '#f08a1c' : '#f3efe2'; g.beginPath(); g.moveTo(3, y + v * 3); g.lineTo(13, y + 6 + v * 3); g.lineTo(13, y + 9 + v * 3); g.lineTo(3, y + 3 + v * 3); g.fill(); }
      R(g, 3, 0, 1, 16, '#c86a10'); R(g, 12, 0, 1, 16, '#c86a10');
    }); },
    tierra: function (v) { return tile(function (g) { R(g, 0, 0, 16, 16, ['#c4a476', '#c8a87a', '#c0a072', '#c6a678'][v]); dots(g, 111 + v, '#b08e62', 9); dots(g, 115 + v, '#d8bc8e', 5); dots(g, 119 + v, '#9a7a52', 3, 2); }); },
    fairway: function (v) { return tile(function (g) { R(g, 0, 0, 16, 16, v < 2 ? '#6cb24c' : '#60a444'); dots(g, 121 + v, v < 2 ? '#78bc58' : '#58983e', 6); }); },
    rough: function (v) { return tile(function (g) { R(g, 0, 0, 16, 16, ['#4e8a3a', '#4a8638', '#528e3e', '#4c883a'][v]); dots(g, 131 + v, '#3e7430', 12); dots(g, 135 + v, '#62a04c', 7); for (var q = 0; q < 3; q++) { var h = hs(139 + v, q); R(g, h % 14, (h >>> 8) % 13, 1, 3, '#3a6a2c'); } }); },
    bunker: function (v) { return tile(function (g) { R(g, 0, 0, 16, 16, ['#e2d0a0', '#e6d4a4', '#ddcb9b', '#e4d2a2'][v]); for (var y = 2 + v; y < 16; y += 4) R(g, 0, y, 16, 1, '#d2bf8c'); dots(g, 141 + v, '#f0e2b8', 4); }); },
    green: function (v) { return tile(function (g) { R(g, 0, 0, 16, 16, ['#7cc45c', '#78c058', '#80c860', '#7ac25a'][v]); dots(g, 151 + v, '#8ad06a', 4); }); },
    muro: function (v) { return tile(function (g) { R(g, 0, 0, 16, 16, '#26262c'); R(g, 0, 0, 16, 2, '#3a3a44'); R(g, 0, 12, 16, 1, '#c8a040'); R(g, 0, 13, 16, 3, '#18181e'); dots(g, 161 + v, '#30303a', 4); }); },
    marmol: function (v) { return tile(function (g) {
      var dark = v >= 2;
      R(g, 0, 0, 16, 16, dark ? '#bcb6ac' : '#ece8e0'); R(g, 0, 15, 16, 1, dark ? '#a8a298' : '#d4d0c8'); R(g, 15, 0, 1, 16, dark ? '#a8a298' : '#d4d0c8');
      g.strokeStyle = dark ? '#9a948a' : '#cdc8bc'; g.lineWidth = 1; g.beginPath(); g.moveTo(0, 4 + v * 3); g.lineTo(6, 7 + v); g.lineTo(10, 5 + v * 2); g.lineTo(16, 11 - v); g.stroke();
      if (!dark) R(g, 3 + v * 4, 2, 2, 1, '#ffffff');
    }); },
    ascensor: function (v) { return tile(function (g) { R(g, 0, 0, 16, 16, '#9aa0a8'); for (var y = 1; y < 16; y += 2) R(g, 0, y, 16, 1, '#8a9098'); R(g, v ? 0 : 15, 0, 1, 16, '#5a6068'); R(g, 0, 14, 16, 2, '#c8a040'); }); },
    azotea: function (v) { return tile(function (g) { R(g, 0, 0, 16, 16, ['#a6a8ac', '#a2a4a8', '#aaacb0', '#a4a6aa'][v]); dots(g, 171 + v, '#8e9094', 10); dots(g, 175 + v, '#bcbec2', 6); if (v === 0) R(g, 0, 15, 16, 1, '#8a8c90'); if (v === 2) R(g, 15, 0, 1, 16, '#8a8c90'); }); },
    parapeto: function (v) { return tile(function (g) { R(g, 0, 0, 16, 16, '#e6e6e2'); R(g, 0, 0, 16, 1, '#ffffff'); R(g, 0, 14, 16, 2, '#9a9a96'); R(g, 15, 0, 1, 16, '#c4c4c0'); dots(g, 181 + v, '#d0d0cc', 3); }); },
    vacio: function (v) { return tile(function (g) { R(g, 0, 0, 16, 16, '#6c7078'); dots(g, 191 + v, '#7a7e86', 6, 2); }); },
    zanjon: function (v) { return tile(function (g) {
      R(g, 0, 0, 16, 16, '#2c2e34'); dots(g, 201 + v, '#34363c', 6);
      if (v === 1) { R(g, 6, 0, 4, 16, '#8a8a86'); R(g, 7, 0, 2, 16, '#a8a8a2'); }                 // el separador central
      else if (v === 2) { R(g, 0, 0, 16, 16, '#7a7670'); for (var y = 0; y < 16; y += 4) R(g, 0, y, 16, 1, '#6a665e'); }   // el talud
      else { R(g, 7, 2, 2, 6, '#d8d2b8'); }
      R(g, 0, 0, 16, 16, 'rgba(10,12,20,.18)');
    }); }
  };

  /* =============================== LAS TORRES =============================== */
  // vidrio que refleja el cielo gris de Lima (claro arriba, más oscuro abajo), con reflejos de las torres vecinas y brillos en diagonal
  var GLASS = {
    azul: { a: '#8ea6be', b: '#4a6684', m: '#2c3e52', sp: '#b8c4d0' },
    verde: { a: '#96b4ac', b: '#4a7a72', m: '#2a4a46', sp: '#c4d4cc' },
    negro: { a: '#5a6470', b: '#262c34', m: '#14181e', sp: '#8a929c' },
    plata: { a: '#b8c2cc', b: '#7a8794', m: '#4a5560', sp: '#dfe4ea' },
    hormigon: { a: '#9aa8b4', b: '#4a5a6a', m: '#3a4450', sp: '#d8d4ca' },
    westin: { a: '#a2b4c4', b: '#56708a', m: '#2e3e50', sp: '#c8d2dc' },
    begonias: { a: '#a6c2c2', b: '#4e7c82', m: '#2a4a50', sp: '#e8eeee' },
    lucro: { a: '#4a4e5a', b: '#16181e', m: '#0c0d12', sp: '#c8a040' }
  };
  function lerpCol(a, b, t) {
    var A = [1, 3, 5].map(function (i) { return parseInt(a.substr(i, 2), 16); }), B = [1, 3, 5].map(function (i) { return parseInt(b.substr(i, 2), 16); });
    return 'rgb(' + A.map(function (v, i) { return Math.round(v + (B[i] - v) * t); }).join(',') + ')';
  }
  // pinta un paño de vidrio de (x0, y0) a (x1, y1): gradiente del cielo, reflejos de vecinas, brillos
  function vidrio(g, x0, y0, x1, y1, Gl, seed) {
    var h = y1 - y0, w = x1 - x0;
    for (var y = 0; y < h; y += 2) { R(g, x0, y0 + y, w, 2, lerpCol(Gl.a, Gl.b, Math.pow(y / Math.max(1, h), 0.8))); }
    // reflejos de las torres de enfrente: siluetas verticales un poco más oscuras
    for (var q = 0; q < 3; q++) {
      var hq = hs(seed, q * 11 + 3), rw = 8 + hq % Math.max(8, w / 3), rx = x0 + (hq >>> 6) % Math.max(1, w - rw), ry = y0 + h * (0.25 + ((hq >>> 12) % 40) / 100);
      g.fillStyle = 'rgba(20,28,40,.14)'; g.fillRect(rx, ry, rw, y1 - ry);
    }
    // brillos en diagonal (el sol detrás de la panza de burro)
    g.save(); g.beginPath(); g.rect(x0, y0, w, h); g.clip();
    for (q = 0; q < 2; q++) {
      var bx = x0 + (hs(seed, 91 + q) % Math.max(1, w)), bw = 6 + q * 8;
      g.fillStyle = q ? 'rgba(255,255,255,.07)' : 'rgba(255,255,255,.12)';
      g.beginPath(); g.moveTo(bx, y0); g.lineTo(bx + bw, y0); g.lineTo(bx + bw - h * 0.5, y1); g.lineTo(bx - h * 0.5, y1); g.fill();
    }
    g.restore();
  }
  function lotTorre(f) {
    var w = (f.c1 - f.c0 + 1) * 16, h = (f.r1 - f.r0 + 1) * 16, c = mk(w, h), g = c.getContext('2d'), lights = [];
    var face = Math.min(f.face || 20, f.r1 - f.r0 + 1), top = h - face * 16, Gl = GLASS[f.glass] || GLASS.azul, est = f.estilo || 'grid', seed = f.seed || 1;
    var base = 26, crown = f.corona === 'westin' ? 22 : f.corona === 'begonias' ? 16 : f.corona === 'banda' ? 18 : 10;
    // azotea (lo poco que se ve desde la calle): losa, máquinas, la grúa de limpieza de fachadas
    if (top > 0) {
      R(g, 0, 0, w, top, K); R(g, 1, 1, w - 2, top - 1, '#8e9096'); R(g, 3, 3, w - 6, Math.max(1, top - 5), '#a2a4a8');
      for (var q = 0; q < Math.max(1, w / 40); q++) { var hx = 6 + (hs(seed, q) % Math.max(1, w - 24)); if (top > 12) O(g, hx, 4, 12, Math.min(8, top - 7), '#7a7e86'); }
      if (top > 14) { R(g, w - 18, 4, 2, top - 6, '#c8a040'); R(g, w - 30, 5, 14, 2, '#c8a040'); }
    }
    // cuerpo: contorno, vidrio, costado en sombra (volumen)
    var fy0 = top, fy1 = h - base;
    R(g, 0, fy0, w, h - fy0, K);
    vidrio(g, 1, fy0 + crown, w - 1, fy1, Gl, seed);
    var side = Math.max(4, Math.round(w * 0.14));
    if (est === 'westin') {   // esquinas vidriadas redondeadas: el costado se curva con un degradé
      for (var sx = 0; sx < side + 4; sx++) { g.fillStyle = 'rgba(10,16,26,' + (0.05 + 0.3 * sx / (side + 4)) + ')'; g.fillRect(w - side - 5 + sx, fy0 + crown, 1, fy1 - fy0 - crown); }
      for (sx = 0; sx < 5; sx++) { g.fillStyle = 'rgba(255,255,255,' + (0.18 - sx * 0.03) + ')'; g.fillRect(1 + sx, fy0 + crown, 1, fy1 - fy0 - crown); }
    } else { g.fillStyle = 'rgba(10,14,22,.28)'; g.fillRect(w - side - 1, fy0 + crown, side, fy1 - fy0 - crown); R(g, w - side - 1, fy0 + crown, 1, fy1 - fy0 - crown, Gl.m); }
    R(g, 1, fy0 + crown, 1, fy1 - fy0 - crown, 'rgba(255,255,255,.3)');
    // pisos, parantes, luces
    var nF = Math.max(4, Math.min(f.floors || 20, Math.floor((fy1 - fy0 - crown) / 6))), fh = (fy1 - fy0 - crown) / nF;
    for (var i = 0; i < nF; i++) {
      var y = Math.round(fy0 + crown + i * fh), yh = Math.round(fh);
      if (est === 'bandas') {   // franjas: antepecho opaco + cinta de vidrio
        R(g, 1, y + yh - 3, w - 2, 3, f.glass === 'hormigon' ? '#d8d4ca' : shade(Gl.m, 1.4)); R(g, 1, y + yh - 3, w - 2, 1, 'rgba(255,255,255,.18)');
      } else if (est === 'begonias') {
        R(g, 1, y + yh - 1, w - 2, 1, 'rgba(232,238,238,.55)');
      } else R(g, 1, y + yh - 1, w - 2, 1, Gl.m);
      for (var x = 6; x < w - 4; x += 8) {
        var hh = hs(seed + i * 7, x);
        if (hh % 23 === 0) { R(g, x - 3, y + 1, 6, yh - 3, '#f6e8b8'); lights.push({ x: x, y: y + yh / 2, w: 6, h: yh - 3, kind: 'ventana' }); }
        else if (hh % 31 === 0) R(g, x - 3, y + 1, 6, yh - 3, 'rgba(255,255,255,.18)');   // persiana clara
      }
    }
    var step = est === 'vertical' ? 6 : est === 'begonias' ? 12 : 8;
    for (x = 4; x < w - 2; x += step) {
      if (est === 'vertical') { R(g, x, fy0 + crown, 2, fy1 - fy0 - crown, Gl.sp); R(g, x + 2, fy0 + crown, 1, fy1 - fy0 - crown, 'rgba(0,0,0,.25)'); }
      else if (est === 'begonias') { R(g, x, fy0 + crown, 2, fy1 - fy0 - crown, '#eef2f2'); R(g, x + 2, fy0 + crown, 1, fy1 - fy0 - crown, 'rgba(0,0,0,.2)'); }
      else R(g, x, fy0 + crown, 1, fy1 - fy0 - crown, shade(Gl.m, 1.1));
    }
    if (f.glass === 'hormigon') { for (x = 0; x < w; x += 24) { R(g, x, fy0 + crown, 4, fy1 - fy0 - crown, '#d8d4ca'); R(g, x + 3, fy0 + crown, 1, fy1 - fy0 - crown, '#a8a49a'); } }
    // corona
    var cy0 = fy0;
    if (f.corona === 'westin') {   // remate escalonado con vidrio inclinado y una antena
      R(g, 1, cy0, w - 2, crown, Gl.m); vidrio(g, 6, cy0 + 2, w - 6, cy0 + crown - 2, GLASS.westin, seed + 5); R(g, 1, cy0 + crown - 2, w - 2, 2, '#e8ecf0');
      R(g, (w >> 1) - 1, Math.max(0, cy0 - 14), 2, 14, '#8a8e96'); R(g, (w >> 1) - 1, Math.max(0, cy0 - 15), 2, 1, '#ff4040');
    } else if (f.corona === 'begonias') {   // pérgola de lamas blancas arriba
      R(g, 1, cy0, w - 2, crown, '#e8eeee'); for (x = 3; x < w - 3; x += 4) R(g, x, cy0 + 2, 2, crown - 4, '#9ab4b8'); R(g, 1, cy0 + crown - 2, w - 2, 2, '#c8d4d4');
    } else if (f.corona === 'banda') {
      R(g, 1, cy0, w - 2, crown, Gl.m); R(g, 1, cy0 + crown - 3, w - 2, 3, Gl.sp);
    } else { R(g, 1, cy0, w - 2, crown, shade(Gl.m, 1.3)); R(g, 1, cy0 + crown - 2, w - 2, 1, Gl.sp); }
    // el nombre, arriba (en la corona) y su marca
    if (f.name) {
      var bc = f.marca ? bcol(f.marca) : null, fnt = measure(f.name, 'a7') + 10 < w ? 'a7' : 'a5';
      if (bc && f.marca === 'bbva') { O(g, 6, cy0 + 4, w - 12, 10, bc.bg); sign(g, f.name, w / 2, cy0 + 6, bc.fg, fnt); }
      else sign(g, f.name, w / 2, cy0 + (crown > 14 ? 6 : 2), f.corona === 'begonias' ? '#2a4a50' : '#f3efe2', fnt);
    }
    // el lobby: doble altura de vidrio, columnas, marquesina, puerta giratoria, el wachimán de la puerta (la caseta)
    R(g, 1, fy1, w - 2, base - 1, '#1e2228'); vidrio(g, 3, fy1 + 4, w - 3, h - 2, { a: '#6a7e92', b: '#2e3a48', m: '#1c2430', sp: '#a8b8c8' }, seed + 9);
    for (x = 3; x < w - 3; x += 14) R(g, x, fy1 + 4, 2, base - 6, '#d8dce2');
    R(g, 0, fy1, w, 4, '#e2e4e8'); R(g, 0, fy1 + 3, w, 1, '#8a8e96');
    var dx = Math.round(w * (f.puerta || 0.5)), mw = Math.min(46, w - 10);
    O(g, dx - mw / 2, fy1 - 3, mw, 4, '#e8eaee'); R(g, dx - mw / 2, fy1, mw, 1, '#8a8e96');
    O(g, dx - 9, h - 18, 18, 16, '#3a4a5a'); R(g, dx - 1, h - 18, 2, 16, '#c8ccd2'); R(g, dx - 8, h - 10, 16, 1, '#c8ccd2');
    lights.push({ x: dx, y: h - 10, w: 16, h: 14, kind: 'ventana' });
    if (f.marca === 'westin') { R(g, dx - mw / 2 + 2, fy1 - 2, mw - 4, 2, '#2a3a4a'); }
    return { canvas: c, lights: lights, face: face };
  }
  // oficinas medianas (5–9 pisos): concreto claro, cintas de ventanas, primer piso con local; f.adobe: el museo de sitio de la huaca
  function lotEdificio(f) {
    var w = (f.c1 - f.c0 + 1) * 16, h = (f.r1 - f.r0 + 1) * 16, c = mk(w, h), g = c.getContext('2d'), face = Math.min(f.face || 8, f.r1 - f.r0 + 1), top = h - face * 16, lights = [], seed = f.seed || 3;
    if (top > 0) { R(g, 0, 0, w, top, K); R(g, 1, 1, w - 2, top - 1, '#9a9a9e'); dots(g, seed, '#86868a', Math.min(60, w * top / 30), 2, w, top); if (top > 14) O(g, 6, 4, 14, 8, '#7a7e86'); }
    if (f.adobe) {
      R(g, 0, top, w, h - top, K); R(g, 1, top + 1, w - 2, h - top - 1, '#c8a070'); for (var yy = top + 4; yy < h - 2; yy += 4) for (var xx = (yy / 4 % 2) * 3; xx < w; xx += 6) R(g, xx, yy, 5, 1, '#b08858');
      O(g, (w >> 1) - 7, h - 20, 14, 19, '#5a3a24'); O(g, 4, top + 4, w - 8, 9, '#5a3a24'); sign(g, f.name || 'MUSEO', w / 2, top + 6, '#f2d480');
      return { canvas: c, lights: [], face: face };
    }
    var col = ['#dcd8ce', '#d0ccc2', '#e4e0d6'][seed % 3], floors = Math.max(2, Math.min(f.floors || 5, Math.floor((h - top - 24) / 12)));
    R(g, 0, top, w, h - top, K); R(g, 1, top + 1, w - 2, h - top - 1, col);
    var fh = Math.floor((h - top - 26) / floors);
    for (var i = 0; i < floors; i++) {
      var y = top + 4 + i * fh;
      vidrio(g, 3, y + 2, w - 3, y + fh - 2, GLASS.azul, seed + i);
      for (var x = 10; x < w - 4; x += 10) R(g, x, y + 2, 1, fh - 4, '#2c3e52');
      R(g, 1, y + fh - 2, w - 2, 2, shade(col.substr(0, 7), 0.86));
    }
    localPB(g, f, w, h, 24, lights);
    if (f.name) { O(g, 6, top + 1, Math.min(w - 12, measure(f.name) + 8), 7, '#2a2e36'); sign(g, f.name, 6 + Math.min(w - 12, measure(f.name) + 8) / 2, top + 1, '#f3efe2'); }
    return { canvas: c, lights: lights, face: face };
  }
  // el local del primer piso: agencia de banco, café, restaurante, casa de cambio, farmacia (vitrina, toldo, letrero)
  var LOCALES = [
    { id: 'bcp', txt: function () { return brand('bcp'); } }, { id: 'interbank', txt: function () { return brand('interbank'); } },
    { id: 'scotia', txt: function () { return brand('scotia'); } }, { id: 'bbva', txt: function () { return brand('bbva'); } },
    { txt: function () { return 'CAFÉ'; }, bg: '#2a4a3a', fg: '#f3efe2', toldo: '#2f6a4a' }, { txt: function () { return 'CEVICHERÍA'; }, bg: '#f3efe2', fg: '#2a62d0', toldo: '#2a62d0' },
    { txt: function () { return 'CASA DE CAMBIO'; }, bg: '#e8c22a', fg: '#1c1a22' }, { txt: function () { return 'SUSHI'; }, bg: '#1c1a22', fg: '#e8402a', toldo: '#1c1a22' },
    { txt: function () { return 'BOTICA'; }, bg: '#2a8a4a', fg: '#ffffff' }, { txt: function () { return 'PANADERÍA'; }, bg: '#7a4a2a', fg: '#f2d480', toldo: '#c8402c' }
  ];
  function localPB(g, f, w, h, ph, lights) {
    var L = LOCALES[(f.seed || 0) % LOCALES.length], bc = L.id ? bcol(L.id) : { bg: L.bg, fg: L.fg }, y0 = h - ph;
    R(g, 1, y0, w - 2, ph - 1, '#2a2e36');
    vidrio(g, 3, y0 + 9, w - 3, h - 2, { a: '#8aa0b4', b: '#3a4a5c', m: '#1c2430', sp: '#c8d4e0' }, f.seed + 77);
    for (var x = 3; x < w - 3; x += 12) R(g, x, y0 + 9, 1, ph - 11, '#c8ccd2');
    O(g, 3, y0 + 1, w - 6, 8, bc.bg); sign(g, L.txt(), w / 2, y0 + 2, bc.fg);
    if (L.toldo) { for (x = 4; x < w - 4; x += 6) { R(g, x, y0 + 9, 6, 3, (x / 6) % 2 ? L.toldo : '#f3efe2'); } R(g, 4, y0 + 12, w - 8, 1, 'rgba(0,0,0,.3)'); }
    O(g, (w >> 1) - 6, h - 13, 12, 12, '#3a4a5a');
    lights.push({ x: w / 2, y: h - 8, w: w - 8, h: 8, kind: 'ventana' });
  }
  function lotComercial(f) {
    var w = (f.c1 - f.c0 + 1) * 16, h = (f.r1 - f.r0 + 1) * 16, c = mk(w, h), g = c.getContext('2d'), face = Math.min(f.face || 6, f.r1 - f.r0 + 1), top = h - face * 16, lights = [], seed = f.seed || 5;
    if (top > 0) { R(g, 0, 0, w, top, K); R(g, 1, 1, w - 2, top - 1, '#a4a4a8'); dots(g, seed, '#8e8e92', Math.min(80, w * top / 24), 2, w, top); for (var q = 0; q < w / 48; q++) O(g, 6 + q * 44, 4, 16, 10, '#7a7e86'); }
    var col = ['#f0ece2', '#e2ddd0', '#c8ccd0', '#2e3036'][seed % 4], dark = seed % 4 === 3;
    R(g, 0, top, w, h - top, K); R(g, 1, top + 1, w - 2, h - top - 1, col);
    var ph = 26, upH = h - top - ph - 2;
    if (upH > 10) {
      vidrio(g, 4, top + 4, w - 4, top + upH, dark ? GLASS.plata : GLASS.verde, seed);
      for (var x = 4; x < w - 4; x += 16) R(g, x, top + 4, 2, upH - 4, dark ? '#5a5e66' : col);
      for (var y = top + 4 + 14; y < top + upH; y += 14) R(g, 4, y, w - 8, 2, dark ? '#5a5e66' : col);
    }
    localPB(g, f, w, h, ph, lights);
    return { canvas: c, lights: lights, face: face };
  }
  // la Huaca Huallamarca: pirámide trunca y escalonada de adobitos, plataformas superpuestas y la rampa al frente (§3)
  function lotHuaca(f) {
    var w = (f.c1 - f.c0 + 1) * 16, h = (f.r1 - f.r0 + 1) * 16, c = mk(w, h), g = c.getContext('2d');
    var AD = ['#d2ae7e', '#c49c6a', '#a88050', '#8a6640'], n = 6, cx = w / 2;
    var i;
    for (i = 0; i < n; i++) {
      var tt = i / (n - 1), ww2 = Math.round(w * (1 - tt * 0.6)), xa = Math.round(cx - ww2 / 2), ya = Math.round(h - 18 - tt * (h - 40)), hh2 = 22;
      R(g, xa, ya - 6, ww2, hh2 + 6, K);
      R(g, xa + 1, ya - 5, ww2 - 2, 7, AD[0]);                         // el piso de la plataforma (visto desde arriba)
      dots(g, 900 + i, '#e0c090', ww2 / 3, 1, ww2 - 2, 6, xa + 1, ya - 5);
      R(g, xa + 1, ya + 2, ww2 - 2, hh2 - 3, AD[1]);                   // la pared
      for (var y2 = ya + 3; y2 < ya + hh2 - 1; y2 += 3) for (var x2 = xa + 1 + ((y2 / 3) % 2) * 2; x2 < xa + ww2 - 3; x2 += 4) R(g, x2, y2, 3, 1, AD[2]);
      R(g, xa + ww2 - 6, ya + 2, 5, hh2 - 3, 'rgba(60,30,10,.22)');
    }
    // la rampa al frente, al centro, hasta la cima
    var rw = 26, rTop = Math.round(h - 18 - (h - 40)) - 2;
    R(g, cx - rw / 2 - 1, rTop, rw + 2, h - rTop, K);
    for (var y3 = rTop; y3 < h - 1; y3++) { var k = (y3 - rTop) / (h - rTop); R(g, cx - rw / 2, y3, rw, 1, lerpCol('#e0c090', '#b89062', k)); }
    for (y3 = rTop + 3; y3 < h - 1; y3 += 5) R(g, cx - rw / 2, y3, rw, 1, 'rgba(90,60,30,.25)');
    R(g, cx - rw / 2 - 3, rTop, 2, h - rTop, AD[3]); R(g, cx + rw / 2 + 1, rTop, 2, h - rTop, AD[3]);
    // la cima: hoyos de la excavación de 1958 y un techito de esteras sobre el área excavada
    var ty = rTop - 4;
    for (var q = 0; q < 6; q++) { var hx = cx - 30 + (q % 3) * 26 + (q > 2 ? 8 : 0), hy = ty - 6 - (q > 2 ? 8 : 0); if (hy > 2) { O(g, hx, hy, 8, 4, '#6a4a2a'); } }
    O(g, cx + 26, Math.max(2, ty - 22), 30, 4, '#c8b080'); R(g, cx + 27, Math.max(2, ty - 18), 1, 12, '#5a3a24'); R(g, cx + 54, Math.max(2, ty - 18), 1, 12, '#5a3a24');
    return { canvas: c, lights: [], face: f.r1 - f.r0 + 1 };
  }

  /* =============================== PROPS =============================== */
  function farol() { var c = mk(16, 62), g = c.getContext('2d'); O(g, 7, 6, 2, 54, '#4a4e56'); R(g, 7, 6, 1, 54, '#7a7e86'); O(g, 7, 4, 8, 2, '#4a4e56'); O(g, 10, 6, 5, 2, '#e8eef6'); O(g, 5, 58, 6, 3, '#3a3e46'); var o = anchor(outl(c), 8, 62, 4, 3); o.tall = true; o.top = { x: 4, y: -54 }; return o; }
  function tipa(v) {
    var c = mk(52, 60), g = c.getContext('2d'); R(g, 24, 32, 4, 27, '#6a5040'); R(g, 24, 32, 1, 27, '#8a6a52'); R(g, 20, 44, 4, 2, '#6a5040'); R(g, 28, 40, 5, 2, '#6a5040');
    var A = v ? ['#3e6a3a', '#4e7e44', '#2e5a2e'] : ['#5a8a40', '#6a9a48', '#4a7a36'];
    [[26, 20, 22], [14, 26, 13], [38, 26, 13], [26, 10, 14], [18, 14, 10], [36, 14, 10]].forEach(function (q, i) { circ(g, q[0], q[1], q[2] + 1, K); });
    [[26, 20, 22], [14, 26, 13], [38, 26, 13], [26, 10, 14], [18, 14, 10], [36, 14, 10]].forEach(function (q, i) { circ(g, q[0], q[1], q[2], A[i % 2]); });
    for (var q = 0; q < 70; q++) { var h = hs(500 + v, q); R(g, 6 + h % 40, 2 + (h >>> 8) % 38, 2, 2, q % 3 ? A[2] : A[1]); }
    if (!v) for (q = 0; q < 34; q++) { var h2 = hs(700, q); R(g, 8 + h2 % 36, 4 + (h2 >>> 8) % 32, 1, 1, '#f2d03a'); }   // la tipa florece amarilla
    else for (q = 0; q < 22; q++) { var h3 = hs(800, q); R(g, 8 + h3 % 36, 4 + (h3 >>> 8) % 32, 1, 1, '#c8402c'); }      // el molle, con sus granitos rojos
    var o = anchor(c, 26, 59, 4, 3); o.tall = true; return o;
  }
  function bus(v) {   // bus del Corredor Rojo: rojo, ventanas corridas, letrero de ruta
    var c = mk(84, 34), g = c.getContext('2d');
    O(g, 2, 4, 80, 24, '#c8202a'); R(g, 2, 4, 80, 2, '#e8484a'); R(g, 2, 24, 80, 4, '#8e1a20');
    for (var x = 6; x < 74; x += 10) { O(g, x, 8, 8, 9, '#2a3440'); R(g, x, 8, 8, 2, '#5a6a7a'); }
    O(g, 74, 8, 7, 12, '#2a3440'); R(g, 74, 8, 7, 3, '#6a7a8a'); O(g, 70, 18, 5, 9, '#2a3440');
    R(g, 6, 19, 60, 3, '#f3efe2'); sign(g, 'CORREDOR ROJO', 34, 18, '#c8202a');
    O(g, 74, 4, 8, 3, '#1c1a22'); sign(g, '201', 78, 2, '#ffb020');
    [[16, 28], [64, 28]].forEach(function (q) { circ(g, q[0], q[1], 6, K); circ(g, q[0], q[1], 4, '#2a2a30'); R(g, q[0] - 1, q[1] - 1, 2, 2, '#8a8a92'); });
    var s = v ? flipped(c) : c; return anchor(s, 42, 33, 76, 10);
  }
  function serenazgo() {   // camioneta 4x4 del serenazgo: blanca, franja, circulina
    var c = mk(50, 28), g = c.getContext('2d');
    O(g, 2, 10, 46, 12, '#eef0f2'); O(g, 14, 3, 20, 8, '#eef0f2'); O(g, 16, 4, 7, 6, '#2a3440'); O(g, 25, 4, 7, 6, '#2a3440');
    R(g, 2, 15, 46, 3, '#2a62d0'); sign(g, 'SERENAZGO', 25, 14, '#ffffff');
    O(g, 20, 0, 8, 2, '#c8202a'); R(g, 24, 0, 4, 2, '#2a62d0');
    [[11, 22], [39, 22]].forEach(function (q) { circ(g, q[0], q[1], 5, K); circ(g, q[0], q[1], 3, '#2a2a30'); });
    return anchor(c, 25, 27, 44, 8);
  }
  function cartelVerde() { var w = 74, c = mk(w, 44), g = c.getContext('2d'); R(g, 6, 18, 3, 25, '#5a5e66'); R(g, w - 9, 18, 3, 25, '#5a5e66'); O(g, 1, 1, w - 2, 20, '#1e7a4a'); R(g, 3, 3, w - 6, 16, '#1e7a4a'); R(g, 2, 2, w - 4, 1, '#f3efe2'); sign(g, 'AV. JAVIER PRADO', w / 2, 3, '#ffffff'); sign(g, 'VÍA EXPRESA ↓', w / 2, 11, '#ffffff'); var o = anchor(c, 8, 43, 0, 0); o.tall = true; return o; }
  function ticker() {   // la pizarra de la bolsa: pantalla LED con flechas verdes y rojas
    var c = mk(44, 46), g = c.getContext('2d'); O(g, 20, 22, 4, 22, '#4a4e56'); O(g, 2, 2, 40, 22, '#14161c'); R(g, 4, 4, 36, 18, '#0a0c10');
    var L = [['BVL', '▲2.3', '#4ae07a'], ['USD', '3.71', '#f3efe2'], ['CU', '▼0.8', '#e8402a'], ['AU', '▲1.1', '#4ae07a']];
    L.forEach(function (q, i) { var y = 5 + (i % 2) * 8, x = i < 2 ? 4 : 23; sign(g, q[0], x + 4, y, '#e8c22a'); sign(g, q[1], x + 13, y, q[2]); });
    O(g, 14, 42, 16, 3, '#3a3e46'); var o = anchor(c, 22, 45, 16, 5); o.tall = true; return o;
  }
  function cajero() { var c = mk(18, 28), g = c.getContext('2d'), bc = bcol('bcp'); O(g, 2, 2, 14, 24, '#c8ccd2'); R(g, 2, 2, 14, 4, bc.bg); R(g, 3, 3, 12, 1, bc.fg); O(g, 4, 8, 10, 7, '#1e2a3a'); R(g, 5, 9, 8, 3, '#3a8ae0'); R(g, 5, 17, 8, 4, '#8a8e96'); for (var x = 5; x < 13; x += 2) R(g, x, 18, 1, 2, '#2a2a30'); R(g, 6, 22, 6, 1, K); return anchor(c, 9, 27, 14, 6); }
  function valet() { var c = mk(22, 40), g = c.getContext('2d'); R(g, 10, 6, 2, 22, '#5a5e66'); g.fillStyle = K; g.beginPath(); g.moveTo(1, 9); g.lineTo(11, 1); g.lineTo(21, 9); g.fill(); g.fillStyle = '#2a3a4a'; g.beginPath(); g.moveTo(3, 8); g.lineTo(11, 2); g.lineTo(19, 8); g.fill(); O(g, 5, 26, 12, 12, '#2a3a4a'); sign(g, 'VALET', 11, 28, '#f2d480'); var o = anchor(c, 11, 39, 10, 5); o.tall = true; return o; }
  function letrero(txt, bg, fg) { var w = Math.max(40, measure(txt) + 12), c = mk(w, 34), g = c.getContext('2d'); R(g, w / 2 - 1, 12, 2, 21, K); O(g, 1, 1, w - 2, 11, bg); sign(g, txt, w / 2, 3, fg); var o = anchor(c, w / 2, 33, 0, 0); o.tall = true; return o; }
  function mesaCafe(v) {   // mesa redonda con dos sillas y la sombrilla
    var c = mk(32, 42), g = c.getContext('2d'), S = [['#f3efe2', '#d8d0c0'], ['#2f6a4a', '#24503a'], ['#2a2a30', '#1c1c22']][v];
    [[4, 30], [24, 30]].forEach(function (q) { O(g, q[0], q[1], 5, 4, '#6a5a4a'); R(g, q[0], q[1] + 4, 1, 6, K); R(g, q[0] + 4, q[1] + 4, 1, 6, K); O(g, q[0], q[1] - 6, 5, 6, '#7a6a5a'); });
    O(g, 10, 30, 12, 3, '#e8e4dc'); R(g, 15, 33, 2, 8, K); R(g, 12, 40, 8, 1, K);
    R(g, 15, 6, 2, 25, '#d8d4cc');
    g.fillStyle = K; g.beginPath(); g.moveTo(1, 12); g.lineTo(16, 2); g.lineTo(31, 12); g.fill();
    g.fillStyle = S[0]; g.beginPath(); g.moveTo(3, 11); g.lineTo(16, 3); g.lineTo(29, 11); g.fill(); R(g, 3, 11, 26, 2, S[1]);
    R(g, 13, 27, 3, 3, '#f3efe2'); R(g, 14, 26, 1, 1, '#8a5a34');
    var o = anchor(c, 16, 41, 14, 6); o.tall = true; return o;
  }
  function pizarraCafe() { var c = mk(22, 26), g = c.getContext('2d'); g.fillStyle = K; g.beginPath(); g.moveTo(3, 25); g.lineTo(7, 2); g.lineTo(15, 2); g.lineTo(19, 25); g.fill(); O(g, 6, 4, 10, 16, '#2a2e2a'); sign(g, 'CAFÉ', 11, 5, '#f3efe2'); R(g, 7, 13, 8, 1, '#c8c0a8'); R(g, 7, 16, 6, 1, '#c8c0a8'); return anchor(c, 11, 25, 0, 0); }
  // el olivo: tronco retorcido gris-pardo, copa plateada y verde oscuro, aceitunas
  function olivo(v, big) {
    var W2 = big ? 50 : 38, H2 = big ? 52 : 42, c = mk(W2, H2), g = c.getContext('2d'), cx = W2 / 2, tb = H2 - 2;
    var TR = ['#7a6a5a', '#5e5044', '#9a8a78'];
    // tronco: dos o tres troncos que se tuercen
    var tw = big ? 7 : 4;
    g.fillStyle = K; g.beginPath(); g.moveTo(cx - tw - 1, tb); g.lineTo(cx - tw + 2 + (v - 1) * 2, tb - 16); g.lineTo(cx - 2, tb - (big ? 26 : 20)); g.lineTo(cx + 3, tb - (big ? 26 : 20)); g.lineTo(cx + tw - (v - 1) * 2, tb - 12); g.lineTo(cx + tw + 1, tb); g.fill();
    g.fillStyle = TR[1]; g.beginPath(); g.moveTo(cx - tw, tb - 1); g.lineTo(cx - tw + 3 + (v - 1) * 2, tb - 16); g.lineTo(cx - 1, tb - (big ? 25 : 19)); g.lineTo(cx + 2, tb - (big ? 25 : 19)); g.lineTo(cx + tw - 1 - (v - 1) * 2, tb - 12); g.lineTo(cx + tw, tb - 1); g.fill();
    R(g, cx - tw + 2, tb - 12, 1, 10, TR[2]); R(g, cx + 1, tb - 16, 1, 8, TR[0]); if (big) { O(g, cx - 2, tb - 12, 4, 6, '#2a2018'); }
    var S = ['#5e6e48', '#8a9a6a', '#aab896', '#46563a'], cy = big ? 18 : 14, rr = big ? 17 : 13;
    var blobs = [[0, 0, 1], [-0.55, 0.25, 0.7], [0.55, 0.2, 0.72], [-0.2, -0.45, 0.62], [0.3, -0.4, 0.6]];
    blobs.forEach(function (b) { circ(g, cx + b[0] * rr, cy + b[1] * rr, rr * b[2] * 0.75 + 1, K); });
    blobs.forEach(function (b, i) { circ(g, cx + b[0] * rr, cy + b[1] * rr, rr * b[2] * 0.75, i % 2 ? S[0] : S[1]); });
    for (var q = 0; q < (big ? 140 : 90); q++) { var h = hs(1200 + v * 17 + (big ? 5 : 0), q), x = cx - rr + h % (rr * 2), y = cy - rr + ((h >>> 8) % (rr * 2)); var dx = (x - cx) / rr, dy = (y - cy) / rr; if (dx * dx + dy * dy > 0.85) continue; R(g, x, y, 2, 1, q % 3 === 0 ? S[2] : q % 3 === 1 ? S[3] : S[1]); }
    for (q = 0; q < 6; q++) { var h2 = hs(1300 + v, q); R(g, cx - rr / 2 + h2 % rr, cy - rr / 3 + (h2 >>> 8) % rr, 1, 1, '#3a2a40'); }
    var o = anchor(c, cx, H2 - 1, big ? 10 : 6, big ? 5 : 4); o.tall = true; return o;
  }
  function prensa() {   // la antigua prensa de aceite: la piedra de moler, la viga de madera y la batea
    var c = mk(46, 34), g = c.getContext('2d');
    O(g, 4, 20, 38, 12, '#9a9690'); R(g, 4, 20, 38, 2, '#b8b4ae'); circ(g, 23, 20, 12, K); circ(g, 23, 20, 11, '#a8a49c'); circ(g, 23, 20, 7, '#8a867e'); circ(g, 23, 20, 2, '#5a564e');
    O(g, 2, 4, 42, 4, '#6a4a2a'); R(g, 2, 4, 42, 1, '#8a6a42'); O(g, 6, 6, 3, 18, '#6a4a2a'); O(g, 37, 6, 3, 18, '#6a4a2a');
    return anchor(c, 23, 33, 34, 8);
  }
  function pato(v) { var c = mk(12, 10), g = c.getContext('2d'); O(g, 2, 4, 7, 4, v ? '#8a6a4a' : '#f3efe2'); O(g, 7, 1, 3, 3, v ? '#2a6a3a' : '#f3efe2'); R(g, 10, 2, 2, 1, '#f08a1c'); R(g, 2, 8, 8, 1, 'rgba(255,255,255,.4)'); return anchor(c, 6, 9, 0, 0); }
  function cono() { var c = mk(10, 14), g = c.getContext('2d'); g.fillStyle = K; g.beginPath(); g.moveTo(5, 0); g.lineTo(9, 12); g.lineTo(1, 12); g.fill(); g.fillStyle = '#f08a1c'; g.beginPath(); g.moveTo(5, 1); g.lineTo(8, 11); g.lineTo(2, 11); g.fill(); R(g, 3, 6, 4, 2, '#f3efe2'); R(g, 0, 12, 10, 2, K); return anchor(c, 5, 13, 0, 0); }
  function obras() { var w = 62, c = mk(w, 34), g = c.getContext('2d'); R(g, 8, 12, 2, 21, K); R(g, w - 10, 12, 2, 21, K); O(g, 1, 1, w - 2, 12, '#f08a1c'); sign(g, 'OBRAS · VÍA CERRADA', w / 2, 3, '#1c1a22'); var o = anchor(c, w / 2, 33, 0, 0); o.tall = true; return o; }
  function banderaGolf() { var c = mk(18, 38), g = c.getContext('2d'); R(g, 3, 2, 2, 34, '#f3efe2'); R(g, 3, 2, 1, 34, '#c8c8d0'); O(g, 5, 2, 11, 7, '#e8402a'); sign(g, '18', 10, 2, '#f3efe2'); circ(g, 4, 36, 2.5, K); var o = anchor(c, 4, 37, 2, 2); o.tall = true; return o; }
  function carritoGolf(v) {
    var c = mk(38, 30), g = c.getContext('2d');
    O(g, 4, 2, 28, 3, '#f3efe2'); R(g, 6, 4, 2, 12, '#8a8e96'); R(g, 28, 4, 2, 12, '#8a8e96');
    O(g, 2, 15, 34, 9, '#f3efe2'); R(g, 2, 15, 34, 2, '#ffffff'); O(g, 10, 11, 12, 4, '#2a3a2a'); O(g, 26, 8, 6, 10, '#5a3a24'); R(g, 27, 6, 1, 3, '#c8c8d0'); R(g, 29, 5, 1, 4, '#c8c8d0');
    [[9, 25], [30, 25]].forEach(function (q) { circ(g, q[0], q[1], 4, K); circ(g, q[0], q[1], 2.5, '#3a3a40'); });
    var s = v ? flipped(c) : c; return anchor(s, 19, 29, 32, 8);
  }
  function tee() { var c = mk(30, 8), g = c.getContext('2d'); [[2, 3], [24, 3]].forEach(function (q) { O(g, q[0], q[1], 4, 3, '#2a62d0'); }); circ(g, 15, 4, 1.5, '#ffffff'); return anchor(c, 15, 7, 0, 0); }
  function recepcion() {   // el mostrador de la recepción: mármol negro curvo y el nombre en dorado
    var c = mk(70, 28), g = c.getContext('2d');
    O(g, 2, 8, 66, 18, '#1e1e24'); R(g, 2, 8, 66, 3, '#4a4a54'); R(g, 2, 11, 66, 1, '#c8a040');
    for (var q = 0; q < 6; q++) R(g, 6 + q * 11, 14 + q % 2 * 4, 6, 1, '#3a3a44');
    sign(g, brand('lucro'), 35, 15, '#e8c22a');
    O(g, 12, 3, 8, 5, '#2a2a30'); R(g, 13, 4, 6, 3, '#6a9ac8'); O(g, 48, 3, 8, 5, '#2a2a30'); R(g, 49, 4, 6, 3, '#6a9ac8');
    O(g, 32, 4, 4, 4, '#3e8a3a');
    return anchor(c, 35, 27, 62, 10);
  }
  function molinete() { var c = mk(16, 22), g = c.getContext('2d'); O(g, 2, 4, 4, 16, '#c8ccd2'); O(g, 10, 4, 4, 16, '#c8ccd2'); R(g, 3, 6, 2, 1, '#4ae07a'); R(g, 11, 6, 2, 1, '#e8402a'); R(g, 6, 8, 4, 6, 'rgba(180,210,230,.55)'); R(g, 6, 8, 4, 1, '#ffffff'); return anchor(c, 8, 21, 14, 5); }
  function planta() { var c = mk(18, 34), g = c.getContext('2d'); O(g, 4, 22, 10, 11, '#2a2a30'); R(g, 4, 22, 10, 2, '#c8a040'); for (var q = 0; q < 9; q++) { var a = -1.3 + q * 0.33, len = 12 + (q % 3) * 3; g.strokeStyle = K; g.lineWidth = 3; g.beginPath(); g.moveTo(9, 22); g.lineTo(9 + Math.sin(a) * len, 22 - Math.cos(a) * len); g.stroke(); g.strokeStyle = q % 2 ? '#3e8a3a' : '#5aa84a'; g.lineWidth = 1.6; g.beginPath(); g.moveTo(9, 22); g.lineTo(9 + Math.sin(a) * len, 22 - Math.cos(a) * len); g.stroke(); } var o = anchor(c, 9, 33, 10, 5); o.tall = true; return o; }
  function sofa(v) { var c = mk(38, 18), g = c.getContext('2d'); O(g, 2, 2, 34, 8, '#2a2a30'); O(g, 2, 9, 34, 6, '#3a3a44'); O(g, 1, 4, 4, 11, '#2a2a30'); O(g, 33, 4, 4, 11, '#2a2a30'); R(g, 4, 3, 30, 1, '#5a5a66'); R(g, 18, 9, 1, 6, '#2a2a30'); var s = v ? flipped(c) : c; return anchor(s, 19, 17, 34, 7); }
  // el helicóptero de Grupo Lucro: negro con franja dorada
  function helicoptero() {
    var c = mk(110, 46), g = c.getContext('2d');
    R(g, 4, 3, 102, 2, K); R(g, 5, 3, 100, 1, '#5a5a66'); R(g, 53, 4, 4, 8, K);
    O(g, 70, 18, 34, 3, '#1c1c22'); O(g, 98, 12, 4, 10, '#1c1c22'); R(g, 95, 10, 10, 1, '#5a5a66');
    g.fillStyle = K; g.beginPath(); g.ellipse(52, 24, 30, 13, 0, 0, 6.283); g.fill(); g.fillStyle = '#22222a'; g.beginPath(); g.ellipse(52, 24, 29, 12, 0, 0, 6.283); g.fill();
    g.fillStyle = '#5a7a9a'; g.beginPath(); g.ellipse(32, 21, 11, 7, 0, 0, 6.283); g.fill(); R(g, 28, 17, 6, 2, '#a8c8e0');
    R(g, 30, 27, 50, 2, '#c8a040'); sign(g, 'LUCRO', 62, 16, '#e8c22a');
    O(g, 50, 20, 10, 8, '#3a3a44');
    R(g, 30, 39, 50, 2, K); R(g, 30, 39, 50, 1, '#8a8e96'); R(g, 38, 34, 2, 6, K); R(g, 70, 34, 2, 6, K);
    var o = anchor(c, 55, 44, 70, 14); o.tall = true; return o;
  }
  function caseta() {   // la caseta del ascensor en la azotea: concreto, puerta de acero, el letrero
    var c = mk(64, 46), g = c.getContext('2d');
    O(g, 2, 2, 60, 8, '#8e9096'); O(g, 2, 10, 60, 34, '#d8d8d4'); R(g, 2, 10, 60, 2, '#f0f0ec');
    O(g, 24, 20, 16, 24, '#9aa0a8'); R(g, 31, 20, 2, 24, '#5a6068'); R(g, 24, 20, 16, 1, '#c8a040');
    O(g, 22, 13, 20, 5, '#2a2a30'); sign(g, 'ASCENSOR', 32, 13, '#4ae07a');
    O(g, 8, 18, 10, 8, '#5a5e66'); for (var y = 19; y < 26; y += 2) R(g, 8, y, 10, 1, '#3a3e46');
    var o = anchor(c, 32, 45, 58, 12); o.tall = true; return o;
  }
  function hvac() { var c = mk(30, 22), g = c.getContext('2d'); O(g, 2, 4, 26, 16, '#b8bcc2'); R(g, 2, 4, 26, 2, '#d8dce2'); circ(g, 10, 12, 5, K); circ(g, 10, 12, 4, '#5a5e66'); circ(g, 21, 12, 5, K); circ(g, 21, 12, 4, '#5a5e66'); R(g, 9, 11, 3, 2, '#8a8e96'); R(g, 20, 11, 3, 2, '#8a8e96'); return anchor(c, 15, 21, 26, 8); }
  function tanque() { var c = mk(22, 30), g = c.getContext('2d'); O(g, 3, 4, 16, 20, '#4a4e56'); R(g, 3, 4, 16, 3, '#6a6e76'); for (var y = 9; y < 24; y += 5) R(g, 3, y, 16, 1, '#3a3e46'); R(g, 4, 24, 2, 5, K); R(g, 16, 24, 2, 5, K); return anchor(c, 11, 29, 18, 8); }
  function antena() { var c = mk(14, 64), g = c.getContext('2d'); R(g, 6, 4, 2, 58, '#8a8e96'); for (var y = 10; y < 60; y += 8) { R(g, 3, y, 8, 1, '#8a8e96'); } O(g, 5, 1, 4, 3, '#ff4040'); O(g, 3, 60, 8, 3, '#4a4e56'); var o = anchor(c, 7, 63, 0, 0); o.tall = true; return o; }
  function letreroLucro() {   // las letras de GRUPO LUCRO sobre la azotea, en su estructura de acero
    var txt = brand('lucro'), tw = measure(txt, 'a12') + 30, c = mk(Math.max(160, tw), 34), g = c.getContext('2d'), w = c.width;
    for (var x = 6; x < w - 4; x += 14) { R(g, x, 18, 2, 15, '#5a5e66'); }
    R(g, 2, 26, w - 4, 2, '#5a5e66'); R(g, 2, 18, w - 4, 1, '#5a5e66');
    if (M.logoLucro) M.logoLucro(g, 12, 10, 0.6);
    sign(g, txt, w / 2 + 8, 4, '#e8c22a', 'a12');
    var o = anchor(c, Math.round(w / 2), 33, 0, 0); o.tall = true; return o;
  }

  /* =============================== GRUPO LUCRO: el logo, la torre, la vista desde arriba =============================== */
  // el logo: un rombo dorado con una L y una flecha que sube (la bolsa siempre sube… hasta que no)
  M.logoLucro = function (g, cx, cy, s) {
    s = s || 1; var r = Math.round(14 * s);
    g.fillStyle = K; g.beginPath(); g.moveTo(cx, cy - r - 1); g.lineTo(cx + r + 1, cy); g.lineTo(cx, cy + r + 1); g.lineTo(cx - r - 1, cy); g.fill();
    g.fillStyle = '#c8a040'; g.beginPath(); g.moveTo(cx, cy - r); g.lineTo(cx + r, cy); g.lineTo(cx, cy + r); g.lineTo(cx - r, cy); g.fill();
    g.fillStyle = '#14121a'; g.beginPath(); g.moveTo(cx, cy - r + 3); g.lineTo(cx + r - 3, cy); g.lineTo(cx, cy + r - 3); g.lineTo(cx - r + 3, cy); g.fill();
    var u = Math.max(1, Math.round(2 * s));
    R(g, cx - 4 * s, cy - 6 * s, u, 10 * s, '#e8c22a'); R(g, cx - 4 * s, cy + 3 * s, 7 * s, u, '#e8c22a');
    g.strokeStyle = '#e8c22a'; g.lineWidth = Math.max(1, s); g.beginPath(); g.moveTo(cx - 2 * s, cy + 1 * s); g.lineTo(cx + 1 * s, cy - 2 * s); g.lineTo(cx + 3 * s, cy); g.lineTo(cx + 7 * s, cy - 5 * s); g.stroke();
  };
  // la Torre Lucro sobre el lobby (capa alta): techo arriba, fachada de vidrio negro con aletas doradas, corona con el nombre, lobby de doble
  // altura con la puerta giratoria. Lienzo de w × (h + extra): la torre sube por encima de su planta.
  M.techoLucro = function (w, h, door) {
    var extra = 190, H = h + extra, c = mk(w, H), g = c.getContext('2d'), roofD = 54, base = 34, fy0 = roofD, fy1 = H - base, seed = 4242;
    // azotea (el helipuerto se ve desde abajo como un borde amarillo)
    R(g, 0, 0, w, roofD, K); R(g, 1, 1, w - 2, roofD - 2, '#7a7c82'); R(g, 6, 6, w - 12, roofD - 12, '#a6a8ac');
    circ(g, w / 2, roofD / 2, 20, '#3a3c44'); g.strokeStyle = '#e8c22a'; g.lineWidth = 2; g.beginPath(); g.arc(w / 2, roofD / 2, 17, 0, 6.283); g.stroke();
    R(g, w / 2 - 6, roofD / 2 - 8, 3, 16, '#f3efe2'); R(g, w / 2 + 3, roofD / 2 - 8, 3, 16, '#f3efe2'); R(g, w / 2 - 3, roofD / 2 - 1, 6, 2, '#f3efe2');
    O(g, 14, 12, 24, 14, '#d8d8d4'); O(g, w - 44, 14, 22, 12, '#b8bcc2');
    // fachada
    R(g, 0, fy0, w, H - fy0, K);
    vidrio(g, 1, fy0, w - 1, fy1, GLASS.lucro, seed);
    var nF = 34, fh = (fy1 - fy0 - 24) / nF;
    for (var i = 0; i < nF; i++) {
      var y = Math.round(fy0 + 24 + i * fh); R(g, 1, y, w - 2, 1, '#0a0b10');
      for (var x = 8; x < w - 6; x += 10) { var hh = hs(seed + i, x); if (hh % 17 === 0) R(g, x - 3, y + 1, 6, Math.max(1, Math.round(fh) - 2), '#f6e0a0'); }
    }
    for (x = 6; x < w - 4; x += 16) { R(g, x, fy0 + 24, 2, fy1 - fy0 - 24, '#c8a040'); R(g, x + 2, fy0 + 24, 1, fy1 - fy0 - 24, '#5a4818'); }   // aletas doradas
    g.fillStyle = 'rgba(0,0,0,.35)'; g.fillRect(w - 46, fy0, 45, fy1 - fy0);   // el costado
    R(g, 1, fy0, 2, fy1 - fy0, 'rgba(255,255,255,.18)');
    // corona: banda negra con el logo y el nombre
    R(g, 1, fy0, w - 2, 24, '#0c0d12'); R(g, 1, fy0 + 22, w - 2, 2, '#c8a040');
    M.logoLucro(g, 26, fy0 + 12, 0.7); sign(g, brand('lucro'), w / 2 + 10, fy0 + 6, '#e8c22a', 'a12');
    // el lobby: doble altura, columnas doradas, la marquesina y la puerta giratoria
    R(g, 1, fy1, w - 2, base - 1, '#14161c'); vidrio(g, 3, fy1 + 6, w - 3, H - 2, { a: '#8a7a50', b: '#2a2418', m: '#14100a', sp: '#e8c890' }, seed + 3);
    for (x = 3; x < w - 3; x += 24) { R(g, x, fy1 + 6, 3, base - 8, '#c8a040'); R(g, x, fy1 + 6, 1, base - 8, '#f2d480'); }
    R(g, 0, fy1, w, 6, '#1c1c22'); R(g, 0, fy1 + 5, w, 1, '#c8a040');
    var dx = Math.round(w * (door || 0.5));
    O(g, dx - 40, fy1 - 4, 80, 5, '#1c1c22'); R(g, dx - 40, fy1 - 4, 80, 1, '#c8a040');
    O(g, dx - 14, H - 26, 28, 24, '#3a3220'); circ(g, dx, H - 14, 10, '#6a5a38'); R(g, dx - 1, H - 25, 2, 22, '#c8a040'); R(g, dx - 12, H - 14, 24, 2, '#c8a040');
    // el letrero de la entrada (piso) y dos macetas
    c.extra = extra; return c;
  };
  // la ciudad 30 pisos más abajo, alrededor del helipuerto: manzanas con techos y azoteas, calles con autos, la Javier Prado, el Golf,
  // otras torres (vistas desde arriba: sus azoteas), la garúa encima
  M.vistaAerea = function (g, x0, y0, w, h, ex, T) {
    var exR = { x0: ex.c0 * T, y0: ex.r0 * T, x1: (ex.c1 + 1) * T, y1: (ex.r1 + 1) * T };
    g.save(); g.beginPath(); g.rect(x0, y0, w, h); g.rect(exR.x0, exR.y0, exR.x1 - exR.x0, exR.y1 - exR.y0); g.clip('evenodd');
    R(g, x0, y0, w, h, '#585a60');
    var BS = 44, ST = 10;   // manzana + calle, a escala de 30 pisos
    for (var by = y0 - 20; by < y0 + h; by += BS + ST) for (var bx = x0 - 10; bx < x0 + w; bx += BS + ST) {
      var hb = hs(Math.round(bx), Math.round(by));
      if (hb % 11 === 0) { R(g, bx, by, BS, BS, '#4e7a40'); dots(g, hb, '#3e6a32', 30, 3, BS, BS, bx, by); for (var q = 0; q < 6; q++) { var hq = hs(hb, q); circ(g, bx + 4 + hq % (BS - 8), by + 4 + (hq >>> 8) % (BS - 8), 3, '#3a6a2e'); } continue; }   // un parque
      R(g, bx, by, BS, BS, '#8a8a8c');
      var n = 2 + hb % 3, cw = BS / n;
      for (var k = 0; k < n * n; k++) {
        var hk = hs(hb, k), cx = bx + (k % n) * cw, cy = by + Math.floor(k / n) * cw, tall = hk % 7 === 0;
        var col = ['#b8b6b0', '#a8a49c', '#c8c4bc', '#9a9890', '#d0ccc2', '#7a8a9a'][hk % 6];
        R(g, cx + 1, cy + 1, cw - 2, cw - 2, col); R(g, cx + cw - 3, cy + 1, 2, cw - 2, 'rgba(0,0,0,.18)'); R(g, cx + 1, cy + cw - 3, cw - 2, 2, 'rgba(0,0,0,.22)');
        if (tall) { R(g, cx + 2, cy + 2, cw - 6, cw - 6, '#5a6a7a'); R(g, cx + 3, cy + 3, cw - 8, 2, '#8a9aaa'); R(g, cx + cw - 4, cy + 4, 3, cw - 4, 'rgba(0,0,0,.35)'); }
        if (hk % 13 === 0) R(g, cx + 3, cy + 3, 5, 3, '#4ab0d8');                       // una piscina
        if (hk % 5 === 0) R(g, cx + 2, cy + cw - 5, 3, 2, '#5a5e66');                    // tanques
      }
      // autos en la calle de abajo
      for (q = 0; q < 2; q++) { var hc = hs(hb, 50 + q); R(g, bx + hc % BS, by + BS + 3 + (q * 4), 3, 2, ['#e8e4dc', '#c8202a', '#2a62d0', '#e8c22a', '#2a2a30'][hc % 5]); }
    }
    // la gran avenida (Javier Prado) en diagonal, con su berma, y el verde del Golf
    g.fillStyle = '#4a4c52'; g.beginPath(); g.moveTo(x0, y0 + h * 0.75); g.lineTo(x0 + w, y0 + h * 0.35); g.lineTo(x0 + w, y0 + h * 0.35 + 22); g.lineTo(x0, y0 + h * 0.75 + 22); g.fill();
    g.fillStyle = '#5e9a4c'; g.beginPath(); g.moveTo(x0, y0 + h * 0.75 + 10); g.lineTo(x0 + w, y0 + h * 0.35 + 10); g.lineTo(x0 + w, y0 + h * 0.35 + 12); g.lineTo(x0, y0 + h * 0.75 + 12); g.fill();
    for (q = 0; q < 40; q++) { var t = q / 40, ax = x0 + w * t, ay = y0 + h * 0.75 + (h * 0.35 - h * 0.75) * t; R(g, ax, ay + 3 + (q % 2) * 12, 3, 2, q % 4 ? '#e8e4dc' : '#c8202a'); }
    g.fillStyle = '#6cae4c'; g.beginPath(); g.ellipse(x0 + w * 0.12, y0 + h * 0.2, 60, 34, 0.3, 0, 6.283); g.fill(); dots(g, 77, '#5e9e42', 60, 2, 100, 50, x0 + w * 0.12 - 50, y0 + h * 0.2 - 25);
    // la sombra de la torre propia y su fachada que baja hacia la neblina, debajo del parapeto
    var fx0 = exR.x0, fx1 = exR.x1, fy = exR.y1;
    for (var yy = 0; yy < h - (fy - y0); yy++) { var kk = yy / Math.max(1, h - (fy - y0)); R(g, fx0, fy + yy, fx1 - fx0, 1, lerpCol('#2a2e38', '#6a6e76', kk)); }
    for (var fx = fx0 + 8; fx < fx1 - 4; fx += 16) R(g, fx, fy, 2, h - (fy - y0), 'rgba(200,160,64,.45)');
    for (yy = fy + 6; yy < y0 + h; yy += 8) R(g, fx0, yy, fx1 - fx0, 1, 'rgba(0,0,0,.35)');
    // la garúa: un velo gris claro, más denso lejos del borde
    g.fillStyle = 'rgba(206,210,216,.38)'; g.fillRect(x0, y0, w, h);
    g.restore();
    // la sombra del parapeto sobre el vacío
    g.fillStyle = 'rgba(0,0,0,.25)'; g.fillRect(exR.x1, exR.y0 + 4, 4, exR.y1 - exR.y0); g.fillRect(exR.x0 + 4, exR.y1, exR.x1 - exR.x0, 3);
  };

  /* =============================== SOBREVIVIENTES (16×28) =============================== */
  var NPC = {
    valeria: { skin: '#c89270', hair: '#2a1a14', top: '#2a3a5a', blusa: '#f3efe2', bottom: '#4a4e58', long: true, lanyard: true, cup: true },        // analista: blazer azul, fotocheck, café
    julian: { skin: '#a8724e', hair: '#9a9a9a', top: '#3e7a3a', bottom: '#3a3a48', cap: '#2e5a2a', tijera: true },                                  // jardinero del Olivar
    eusebio: { skin: '#9a6a48', hair: '#e8e8e8', top: '#d8c8a0', vest: '#7a5a3a', bottom: '#5a4a3a', hat: '#6a4a2a', baston: true },                 // guardián de la huaca
    carmela: { skin: '#b07a52', hair: '#1c1a22', top: '#f3efe2', bottom: '#c8b48a', visor: '#2f7a3f', cola: true, bolsaGolf: true }                  // caddie
  };
  function figura(o, f) {
    var c = mk(18, 30), g = c.getContext('2d'), b = f % 2;
    if (o.bolsaGolf) { O(g, 13, 8, 4, 16, '#2f5a3a'); R(g, 13, 8, 4, 2, '#c8a040'); R(g, 14, 4, 1, 4, '#c8c8d0'); R(g, 16, 5, 1, 3, '#c8c8d0'); }
    R(g, 5, 19, 2, 8, o.bottom); R(g, 9, 19, 2, 8, o.bottom); R(g, 5, 26, 2, 1, '#2a2228'); R(g, 9, 26, 2, 1, '#2a2228');
    R(g, 4, 11, 8, 9, o.top);
    if (o.blusa) { R(g, 7, 11, 2, 5, o.blusa); }
    if (o.vest) { R(g, 4, 11, 2, 8, o.vest); R(g, 10, 11, 2, 8, o.vest); }
    if (o.lanyard) { R(g, 6, 11, 1, 4, '#c8202a'); R(g, 9, 11, 1, 4, '#c8202a'); O(g, 7, 15, 2, 3, '#f3efe2'); }
    R(g, 2, 12, 2, 7 - b, o.top); R(g, 12, 12, 2, 7 - (1 - b), o.top); R(g, 2, 19 - b, 2, 1, o.skin); R(g, 12, 18 + b, 2, 1, o.skin);
    if (o.cup) { O(g, 12, 15 + b, 3, 4, '#f3efe2'); R(g, 12, 16 + b, 3, 1, '#2f6a4a'); }
    if (o.tijera) { R(g, 0, 17 - b, 3, 1, '#c8c8d0'); R(g, 0, 19 - b, 3, 1, '#c8c8d0'); R(g, 2, 17 - b, 1, 3, '#c8402c'); }
    if (o.baston) { R(g, 14, 12 + b, 1, 15, '#6a4a2a'); }
    R(g, 5, 3, 6, 7, o.skin); R(g, 5, 2, 6, 2, o.hair); R(g, 4, 3, 1, 4, o.hair); R(g, 11, 3, 1, 4, o.hair);
    if (o.long) { R(g, 4, 3, 1, 9, o.hair); R(g, 11, 3, 1, 9, o.hair); }
    if (o.cola) { R(g, 11, 4, 2, 5, o.hair); }
    R(g, 6, 6, 1, 1, '#1c1a22'); R(g, 9, 6, 1, 1, '#1c1a22'); R(g, 7, 8, 2, 1, b ? '#7a3a3a' : '#9a5a4a');
    if (o.cap) { R(g, 5, 1, 6, 2, o.cap); R(g, 9, 2, 4, 1, o.cap); }
    if (o.visor) { R(g, 4, 2, 8, 1, o.visor); R(g, 8, 3, 5, 1, o.visor); }
    if (o.hat) { R(g, 3, 2, 10, 1, o.hat); R(g, 5, 0, 6, 2, o.hat); }
    var out = outl(c); out.ax = 9; out.ay = 30; return out;
  }
  var npcCache = {};

  /* =============================== EL JEFE: MAXIMILIANO LUCRO, CEO DE GRUPO LUCRO (56×68) =============================== */
  // Zombi alto y engominado: canas en las sienes, terno azul marino a rayas, corbata roja de poder, gemelos y reloj de oro, manos
  // de golfista: en una el palo de golf (driver), en la otra el celular con el manos libres. Poses: idle (4), wind (palo arriba), sit.
  var ZSK = ['#a9c294', '#86a67a', '#64825f', '#4a6250'];
  function ceoP(p, pose, f) {
    var wind = pose === 'wind', sit = pose === 'sit', b = (f === 1 || f === 2) ? 1 : 0, x, y;
    var SKY = ZSK, SU = ['#3a4a6a', '#2a3654', '#1e2840', '#141c2e'], GD = ['#fff0a0', '#e8c22a', '#a8841a'], SH = ['#ffffff', '#e6e6ee', '#c8c8d4'];
    if (sit) p.g.translate(0, 9 * p.s);
    // pantalón a rayas y zapatos lustrados
    if (sit) { [13, 31].forEach(function (lx) { p.r(lx, 50, 12, 5, SU[2]); p.r(lx - 1, 50, 4, 8, '#1a1418'); }); }
    else [17, 30].forEach(function (lx) {
      p.r(lx, 46, 9, 14, SU[2]); p.r(lx, 46, 2, 14, SU[1]); if (p.hi) for (y = 47; y < 59; y += 2) p.d(lx + 4, y, SU[0]);
      p.r(lx - 1, 59, 11, 5, '#1a1418'); p.r(lx - 1, 59, 11, 1, '#4a3a3a'); p.r(lx - 2, 63, 13, 2, '#0e0a0e'); if (p.hi) p.d(lx + 6, 60, '#8a7a7a');
    });
    // saco: torso en V con solapas, camisa blanca, corbata roja
    p.r(11, 21 + b, 33, 27 - b, SU[1]); p.e(13, 24 + b, 3.5, 3.5, SU[1]); p.e(42, 24 + b, 3.5, 3.5, SU[1]);
    p.r(11, 21 + b, 3, 26, SU[0]); p.r(38, 22 + b, 6, 26, SU[2]); if (p.hi) { for (x = 15; x < 38; x += 3) p.ln(x, 22 + b, x, 47, 'rgba(150,170,210,.18)', 0.5); p.dith(34, 23 + b, 4, 23, SU[2]); }
    p.trap(21 + b, 36, 21, 34, 26.5, 28.5, SH[1]); p.trap(21 + b, 36, 22, 33, 27, 28, SH[0]);
    p.trap(22 + b, 25 + b, 26, 29, 26.3, 28.7, '#a8182a'); p.trap(25 + b, 38, 26.3, 28.7, 25.5, 29.5, '#c8202a'); p.trap(38, 40, 25.5, 29.5, 27.5, 27.5, '#a8182a');
    if (p.hi) { p.ln(26.5, 27 + b, 28.5, 31 + b, '#e84858', 0.5); p.d(27.5, 23 + b, '#ff6a7a'); }
    p.trap(21 + b, 37, 19, 22, 25, 26, SU[0]); p.trap(21 + b, 37, 33, 36, 29, 30, SU[2]);   // solapas
    p.r(21, 41, 2, 2, GD[1]); p.r(21, 44, 2, 2, GD[1]);   // botones
    p.r(36, 26 + b, 4, 3, SH[0]); p.r(36.5, 26.5 + b, 3, 1, '#c8202a');   // el pañuelo del bolsillo
    // brazos: palo de golf (derecha) y celular (izquierda)
    var hl, hr;
    if (wind) {
      p.ln(10, 25 + b, 6, 10, SU[1], 6); p.ln(8, 25 + b, 4, 11, SU[0], 1.5); p.r(3, 12, 6, 2, SH[0]);
      p.ln(45, 25 + b, 47, 10, SU[1], 6); p.ln(47, 25 + b, 49, 11, SU[2], 1.5); p.r(44, 12, 6, 2, SH[0]);
      hl = [6, 9]; hr = [47, 8];
    } else {
      p.r(4, 25 + b, 8, 18, SU[1]); p.r(4, 25 + b, 2, 18, SU[0]); p.r(4, 41 + b, 8, 2, SH[0]); p.r(5, 41 + b, 2, 1, GD[1]);
      p.r(43, 25 + b, 8, 18, SU[1]); p.r(48, 25 + b, 3, 18, SU[2]); p.r(43, 41 + b, 8, 2, SH[0]); p.r(44, 43 + b, 5, 2, GD[1]);   // el reloj de oro
      hl = [7, 45 + b]; hr = [47, 45 + b];
    }
    // cabeza: mandíbula cuadrada, sonrisa con un diente de oro, un ojo podrido, pelo engominado con canas
    p.e(27.5, 13.5, 9.6, 8.6, SKY[2]); p.r(18.5, 13, 18, 8, SKY[2]); p.e(27, 13, 9.2, 8.2, SKY[1]); p.r(19, 12.5, 16.5, 8, SKY[1]); p.e(24, 9.5, 4, 2.5, SKY[0]);
    p.r(19.5, 20.5, 16, 1, SKY[3]);
    p.e(18, 14, 1.5, 2.4, SKY[2]); p.e(37, 14, 1.5, 2.4, SKY[2]); p.r(36.5, 14, 2, 3, '#2a2a30'); if (p.hi) p.d(37.5, 15, '#4ae07a');   // el manos libres
    if (sit) { p.eye(23, 13, '#3a6a9a', { closed: true }); p.eye(32, 13, '#3a6a9a', { closed: true }); }
    else { p.eye(23, 13, '#3a6a9a', { socket: SKY[2] }); p.e(32, 13, 2.6, 2.1, '#3a2a30'); p.r(31, 12.5, 2, 1, '#c8c0a0'); if (p.hi) p.d(32.5, 12.5, '#e84040'); }
    p.ln(20, 10 - (wind ? 1 : 0), 26, 10.5, '#2a2428', 1); p.ln(29, 10.5, 35, 10 - (wind ? 1 : 0), '#2a2428', 1);
    p.r(27, 14, 2, 3.5, SKY[2]); p.r(27, 14, 1, 2.5, SKY[0]);
    if (wind) { p.e(27.5, 19, 4.5, 2.4, '#3a1a1e'); p.r(24, 17.5, 8, 1.2, '#efe8cc'); p.r(29, 17.5, 1.5, 1.2, GD[1]); }
    else { p.r(23.5, 18.5, 9, 1.4, '#3a1a1e'); p.r(24.5, 18, 7, 1, '#efe8cc'); p.r(29, 18, 1.4, 1, GD[1]); }
    // pelo: peinado hacia atrás, brillante, canas a los lados
    p.e(27.5, 5.5, 11, 4.6, '#1e1a1e'); p.r(17, 5, 21, 4, '#1e1a1e'); p.r(17, 7, 2.5, 6, '#c8c8d0'); p.r(36, 7, 2.5, 6, '#c8c8d0');
    if (p.hi) { p.ln(21, 3.5, 33, 2.5, '#5a5260', 0.5); p.ln(20, 5, 34, 4, '#3a343e', 0.5); p.d(26, 2.5, '#8a8296'); }
    // el palo de golf (driver) en la mano derecha
    var mx = hr[0], my = hr[1];
    if (wind) { p.ln(mx, my, mx - 18, my - 8, '#c8c8d0', 1); p.e(mx - 19, my - 8.5, 3, 2, '#2a2a30'); p.e(mx - 19.5, my - 9, 1.5, 1, '#8a8a92'); }
    else { p.ln(mx + 1, my - 3, mx + 3, my + 17, '#c8c8d0', 1); p.e(mx + 4, my + 18, 3.2, 1.8, '#2a2a30'); p.r(mx + 2, my + 17, 3, 0.8, '#8a8a92'); }
    p.e(mx, my, 3, 2.7, SKY[1]); p.r(mx - 2, my - 1, 2, 1, SKY[0]);
    // el celular en la izquierda
    var cx = hl[0], cy = hl[1];
    p.r(cx - 2, cy - 5, 4, 7, '#1c1a22'); p.r(cx - 1.5, cy - 4.5, 3, 5, '#3a8ae0'); if (p.hi) p.d(cx - 1, cy - 4, '#a8d8ff');
    p.e(cx, cy, 3, 2.7, SKY[1]); p.r(cx - 2, cy - 1, 2, 1, SKY[0]);
    if (sit) { p.r(41, 1, 3, 1, '#f3efe2'); p.r(43, 0, 1, 1, '#f3efe2'); }
  }
  function kitSI() { return M.kit; }
  function ceo(pose, f) { var Kt = kitSI(); return Kt.bake('ceo.' + pose + '.' + (f | 0), 56, 68, 28, 68, function (p) { ceoP(p, pose, f | 0); }); }
  var jefeCache = {};
  function jefeSI(id) {
    if (jefeCache[id]) return jefeCache[id];
    var A = M.art, idle = [0, 1, 2, 3].map(function (f) { return ceo('idle', f); });
    return (jefeCache[id] = { idle: idle, wind: ceo('wind', 0), hurt: A && A.whiteOf ? A.whiteOf(idle[0]) : idle[0], sentado: [ceo('sit', 0)] });
  }
  M.ceoPinta = ceoP;

  /* =============================== ÍCONOS (12×12, .big 24×24) =============================== */
  function icon(draw) { var c = mk(12, 12), g = c.getContext('2d'); draw(g); var big = mk(24, 24), bg = big.getContext('2d'); bg.imageSmoothingEnabled = false; bg.drawImage(c, 0, 0, 24, 24); c.big = big; c._jm = true; c._si = true; return c; }
  var ICONS = {
    cafeAmericano: function (g) { O(g, 3, 3, 6, 8, '#f3efe2'); R(g, 3, 5, 6, 3, '#2f6a4a'); R(g, 2, 2, 8, 1, '#3a2a20'); R(g, 4, 0, 1, 2, '#e8e8f0'); R(g, 6, 0, 1, 1, '#e8e8f0'); },
    sangucheTriple: function (g) { g.fillStyle = K; g.beginPath(); g.moveTo(1, 10); g.lineTo(11, 10); g.lineTo(6, 2); g.fill(); g.fillStyle = '#f3e6c0'; g.beginPath(); g.moveTo(2, 9); g.lineTo(10, 9); g.lineTo(6, 3); g.fill(); R(g, 3, 7, 6, 1, '#7ab04a'); R(g, 4, 5, 4, 1, '#e8c22a'); R(g, 3, 8, 6, 1, '#c8402c'); },
    alfajor: function (g) { O(g, 2, 3, 8, 2, '#e8d0a0'); R(g, 2, 5, 8, 2, '#a86a30'); O(g, 2, 7, 8, 2, '#e8d0a0'); R(g, 3, 3, 2, 1, '#ffffff'); R(g, 7, 8, 1, 1, '#ffffff'); },
    aceitunas: function (g) { O(g, 3, 4, 6, 7, '#c8d4c8'); R(g, 3, 3, 6, 1, '#8a5a34'); [[4, 6], [6, 8], [7, 5], [4, 9]].forEach(function (q) { R(g, q[0], q[1], 2, 2, '#3a2a40'); R(g, q[0], q[1], 1, 1, '#6a4a6a'); }); }
  };
  M.siIcons = ICONS;

  /* =============================== REGISTRO =============================== */
  var done = false;
  function ensureSI() {
    var S = ACH.sprites = ACH.sprites || {}, TT = S.tiles = S.tiles || {}, P = S.props = S.props || {}, LA = S.lotArch = S.lotArch || {};
    if (done && TT.si_vereda && P.si_olivo) return;
    Object.keys(TILES).forEach(function (k) { var a = []; for (var v = 0; v < 4; v++) a.push(TILES[k](v)); TT['si_' + k] = a; });
    P.si_farol = [farol()]; P.si_tipa = [tipa(0), tipa(1)]; P.si_bus = [bus(0), bus(1)]; P.si_serenazgo = [serenazgo()]; P.si_cartelVerde = [cartelVerde()];
    P.si_ticker = [ticker()]; P.si_cajero = [cajero()]; P.si_valet = [valet()];
    P.si_letrero = [letrero('AV. JAVIER PRADO', '#2a62d0', '#ffffff'), letrero('CALLE LAS BEGONIAS', '#2a62d0', '#ffffff'), letrero(brand('olivar'), '#2f5a2a', '#f3efe2'),
      letrero('AV. CAMINO REAL', '#2a62d0', '#ffffff'), letrero(brand('huaca') + ' · MUSEO DE SITIO', '#5a3a24', '#f2d480'), letrero(brand('golf') + ' · SOLO SOCIOS', '#1e4a2a', '#f2d480'),
      letrero('TORRE LUCRO', '#14121a', '#e8c22a'), letrero(brand('lucro') + ' · LOBBY', '#14121a', '#e8c22a')];
    P.si_mesaCafe = [mesaCafe(0), mesaCafe(1), mesaCafe(2)]; P.si_pizarraCafe = [pizarraCafe()];
    P.si_olivo = [olivo(0), olivo(1), olivo(2)]; P.si_olivoViejo = [olivo(1, true)]; P.si_prensa = [prensa()]; P.si_pato = [pato(0), pato(1)];
    P.si_cono = [cono()]; P.si_obras = [obras()]; P.si_banderaGolf = [banderaGolf()]; P.si_carritoGolf = [carritoGolf(0), carritoGolf(1)]; P.si_tee = [tee()];
    P.si_recepcion = [recepcion()]; P.si_molinete = [molinete()]; P.si_planta = [planta()]; P.si_sofa = [sofa(0), sofa(1)];
    P.si_helicoptero = [helicoptero()]; P.si_caseta = [caseta()]; P.si_hvac = [hvac()]; P.si_tanque = [tanque()]; P.si_antena = [antena()]; P.si_letreroLucro = [letreroLucro()];
    LA.si_torre = lotTorre; LA.si_edificio = lotEdificio; LA.si_comercial = lotComercial; LA.si_huaca = lotHuaca;
    var IT = S.items = S.items || {};
    Object.keys(ICONS).forEach(function (id) { if (!IT[id] || IT[id]._si) IT[id] = icon(ICONS[id]); });
    done = true;
  }
  function hook() {
    var A = M.art; if (!A || !A.ensure) return false;
    if (A.ensure._si) return true;
    var orig = A.ensure;
    A.ensure = function () { var r = orig.apply(this, arguments); ensureSI(); return r; };
    A.ensure._si = true; if (orig._ciudad) A.ensure._ciudad = true; if (orig._pl) A.ensure._pl = true;
    var oNpc = A.npc, oJefe = A.jefe;
    A.npc = function (id, f) { if (NPC[id]) { var k = id + '|' + (f | 0); return npcCache[k] || (npcCache[k] = figura(NPC[id], f | 0)); } return oNpc ? oNpc.apply(this, arguments) : null; };
    A.jefe = function (id) { if (id === 'ceo') return jefeSI(id); return oJefe ? oJefe.apply(this, arguments) : null; };
    return true;
  }
  if (!hook()) { var n = 0, iv = setInterval(function () { if (hook() || ++n > 50) clearInterval(iv); }, 50); }
  try { if (ACH.px && typeof ACH.px.onMarcas === 'function') ACH.px.onMarcas(function () { done = false; ensureSI(); }); } catch (e) { /* nada */ }
})();
