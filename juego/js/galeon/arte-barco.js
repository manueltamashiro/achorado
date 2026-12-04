/* ACHORADO — js/galeon/arte-barco.js: el arte del galeón «La Panza de Burro» (ficción) y de sus jefes (CHORRILLOS.md §3.1, §7).
   Se carga después de js/galeon/arte.js (usa sus ayudas M.gnArt) y se registra desde el mismo envoltorio de ACH.jm.art.ensure.
     tiles  gn_<k>: borda · cubierta · bocana · alcazar · escotilla · escala · escalerilla · mamparo · bodega · bateria · tronera · red · cofa · aire
     props  gn_mastil[3] (trinquete, mayor con la cofa, mesana) · gn_canon[2] (mira al norte / al sur) · gn_canonGiro (el cañón del alcázar) ·
            gn_cajon[2] · gn_cuerdas · gn_ancla · gn_timon · gn_bandera · gn_cofre · gn_farolillo · gn_barril · gn_saco[2] · gn_jaula[2] · gn_balas
     sueltos M.gnSpr(k, f): lancha (la de Don Olaya, con motor) · lanchaPirata (la de los jefes, con las neveras) · chalana · barril · fuego[4] ·
            loro[2] (el loro zombie) · jaula (la del cocinero: cerrada / abierta)
     jefes  M.gnJefe('panzaeburro' | 'garua') → {idle[4], wind, hurt, sentado[1]} con el kit de jefes de Jesús María (1× + HD) */
(function () {
  'use strict';
  var ACH = window.ACH = window.ACH || {};
  var M = ACH.gn = ACH.pl = ACH.jm = ACH.gn || ACH.jm || {};
  var A0 = M.gnArt; if (!A0) { console.warn('[ACHORADO gn] arte-barco.js: falta js/galeon/arte.js'); return; }
  var mk = A0.mk, R = A0.R, O = A0.O, hs = A0.hs, dots = A0.dots, tile = A0.tile, anchor = A0.anchor, circ = A0.circ, ell = A0.ell, K = A0.K;
  var WD = ['#a8865e', '#9a7a54', '#b08e66', '#94744e'], WDK = '#5a4230';

  /* =============================== SUELO DEL BARCO =============================== */
  function planksH(g, v, cols, dark) { R(g, 0, 0, 16, 16, dark); for (var y = 0; y < 16; y += 4) { R(g, 0, y, 16, 3, cols[(y / 4 + v) & 3]); var j = (hs(v, y) % 12) + 2; R(g, j, y, 1, 3, dark); } }
  var TILES = {
    borda: function (v) { return tile(function (g) {   // la borda: baranda gruesa de madera oscura con su tapa clara
      R(g, 0, 0, 16, 16, '#4a3424'); R(g, 0, v ? 2 : 10, 16, 4, '#7a5a3a'); R(g, 0, v ? 2 : 10, 16, 1, '#a07a50');
      for (var x = 2; x < 16; x += 5) R(g, x, v ? 7 : 2, 2, 6, '#3a281a'); R(g, 0, 15, 16, 1, '#2a1c12'); R(g, 0, 0, 16, 1, '#2a1c12');
    }); },
    cubierta: function (v) { return tile(function (g) { planksH(g, v, WD, WDK); dots(g, 201 + v, '#c8a878', 2); R(g, (v * 7) % 14, (v * 5) % 14, 1, 1, '#3a2a1c'); }); },
    alcazar: function (v) { return tile(function (g) { planksH(g, v, ['#b89a70', '#ac8e66', '#c0a278', '#a88a62'], '#6a5038'); if (v === 1) R(g, 4, 6, 3, 1, '#d8c09a'); }); },
    bocana: function (v) { return tile(function (g) {   // la escotilla grande, abierta: se ve la bodega oscura y una red de carga abajo
      R(g, 0, 0, 16, 16, '#141016'); for (var y = 2; y < 16; y += 4) for (var x = 1; x < 16; x += 4) R(g, x, y, 1, 1, '#4a3a2a');
      R(g, 0, 5, 16, 1, 'rgba(120,96,64,.5)'); R(g, 0, 11, 16, 1, 'rgba(120,96,64,.5)');
      if (v === 0) { R(g, 0, 0, 3, 16, '#6a4a30'); R(g, 0, 0, 1, 16, '#a07a50'); }
      if (v === 2) { R(g, 13, 0, 3, 16, '#6a4a30'); R(g, 15, 0, 1, 16, '#a07a50'); }
    }); },
    escotilla: function (v) { return tile(function (g) {   // la escotilla de la bodega: reja de madera 2×2 tiles
      R(g, 0, 0, 16, 16, '#3a2a1c'); for (var y = 1; y < 16; y += 4) for (var x = 1; x < 16; x += 4) R(g, x, y, 3, 3, '#141016');
      var l = v & 1, t = v >> 1; if (!l) R(g, 0, 0, 2, 16, '#7a5a3a'); else R(g, 14, 0, 2, 16, '#7a5a3a'); if (!t) R(g, 0, 0, 16, 2, '#7a5a3a'); else R(g, 0, 14, 16, 2, '#7a5a3a');
    }); },
    escala: function (v) { return tile(function (g) { R(g, 0, 0, 16, 16, '#2a1c12'); for (var y = 1; y < 16; y += 4) { R(g, 0, y, 16, 2, '#9a7a54'); R(g, 0, y, 16, 1, '#c09a6c'); } R(g, v ? 14 : 0, 0, 2, 16, '#5a4230'); }); },
    escalerilla: function () { return tile(function (g) { seaT(g, 1); R(g, 4, 0, 1, 16, '#c8b48a'); R(g, 11, 0, 1, 16, '#c8b48a'); for (var y = 1; y < 16; y += 4) R(g, 4, y, 8, 1, '#8a6a4a'); }); },
    mamparo: function (v) { return tile(function (g) { R(g, 0, 0, 16, 16, '#3a281a'); for (var x = 0; x < 16; x += 4) R(g, x, 0, 1, 16, '#2a1c12'); if (v) { R(g, 0, 12, 16, 4, '#5a4230'); R(g, 0, 12, 16, 1, '#7a5a3a'); } dots(g, 211 + v, '#4a3424', 4); }); },
    bodega: function (v) { return tile(function (g) { planksH(g, v, ['#5e4a36', '#56432f', '#644e3a', '#52402e'], '#2e2218'); dots(g, 221 + v, '#3a2c20', 3); }); },
    bateria: function (v) { return tile(function (g) { planksH(g, v, ['#7a5e42', '#70563c', '#806448', '#6c5238'], '#3e2e20'); if (v === 3) { R(g, 6, 9, 3, 2, '#2a2a30'); } }); },
    tronera: function (v) { return tile(function (g) { R(g, 0, 0, 16, 16, '#3a281a'); R(g, 3, 3, 10, 9, '#141016'); R(g, 4, 4, 8, 7, '#3f6e78'); R(g, 4 + v * 3, 6, 3, 1, '#5d8e94'); R(g, 2, 2, 12, 1, '#7a5a3a'); R(g, 2, 12, 12, 1, '#7a5a3a'); }); },
    red: function (v) { return tile(function (g) {   // la red de la jarcia vista desde arriba: cuerdas en rombo sobre el vacío (la cubierta muy abajo)
      airT(g, v + 1);
      g.strokeStyle = '#1c1a22'; g.lineWidth = 3; g.beginPath(); for (var k = -16; k < 32; k += 8) { g.moveTo(k, 0); g.lineTo(k + 16, 16); g.moveTo(k + 16, 0); g.lineTo(k, 16); } g.stroke();
      g.strokeStyle = '#c8b48a'; g.lineWidth = 1; g.beginPath(); for (k = -16; k < 32; k += 8) { g.moveTo(k + 0.5, 0); g.lineTo(k + 16.5, 16); g.moveTo(k + 16.5, 0); g.lineTo(k + 0.5, 16); } g.stroke();
    }); },
    cofa: function (v) { return tile(function (g) { R(g, 0, 0, 16, 16, '#5a4230'); for (var y = 0; y < 16; y += 4) R(g, 0, y, 16, 3, ['#8a6a46', '#80603e', '#94724c', '#7c5c3c'][(y / 4 + v) & 3]); }); },
    aire: function (v) { return tile(function (g) { airT(g, v); }); }
  };
  function seaT(g, v) { R(g, 0, 0, 16, 16, ['#3f6e78', '#43737c', '#3b6973', '#416f79'][v & 3]); R(g, (v * 5) % 12, 4, 4, 1, '#5d8e94'); }
  function airT(g, v) {   // mirando hacia abajo desde el mástil: el agua lejos, con espuma y alguna brasa del incendio
    R(g, 0, 0, 16, 16, ['#24444e', '#284a54', '#22404a', '#264650'][v & 3]); R(g, (v * 7) % 13, (v * 3) % 13, 3, 1, '#3a6670');
    if (v === 2) R(g, 9, 11, 1, 1, '#ff9a3a'); if (v === 3) R(g, 3, 4, 2, 1, '#9ac0c4');
  }

  /* =============================== PROPS DEL BARCO =============================== */
  function mastil(v) {   // mástil visto de 3/4: tronco con zunchos, cabillero al pie, verga con la vela recogida; el mayor lleva la cofa
    var H = v === 1 ? 168 : v === 0 ? 144 : 128, w = v === 1 ? 92 : 80, c = mk(w, H), g = c.getContext('2d'), cx = w >> 1;
    ell(g, cx, H - 5, 13, 5, K); ell(g, cx, H - 6, 12, 4, '#6a4a30');                                     // el fogonadura
    for (var a = 0; a < 6; a++) { var ax = cx + Math.cos(a) * 11, ay = H - 6 + Math.sin(a) * 4; R(g, ax - 1, ay - 3, 2, 3, '#c8b48a'); }   // cabillas
    R(g, cx - 5, 8, 10, H - 14, K); R(g, cx - 4, 8, 8, H - 14, '#8a6440'); R(g, cx - 4, 8, 2, H - 14, '#b08860'); R(g, cx + 2, 8, 2, H - 14, '#6a4a30');
    for (var y = 24; y < H - 12; y += 22) { R(g, cx - 5, y, 10, 2, '#3a3a44'); }
    // la verga con la vela recogida y los cabos que bajan a la borda
    var vy = v === 1 ? 46 : 30;
    R(g, 2, vy, w - 4, 5, K); R(g, 3, vy + 1, w - 6, 3, '#7a5a3a');
    for (var x = 6; x < w - 6; x += 6) { ell(g, x + 3, vy + 6, 4, 3, K); ell(g, x + 3, vy + 6, 3, 2, '#ece4cc'); }
    g.strokeStyle = 'rgba(40,30,20,.7)'; g.lineWidth = 1; g.beginPath(); g.moveTo(4, vy + 3); g.lineTo(cx - 20, H - 10); g.moveTo(w - 4, vy + 3); g.lineTo(cx + 20, H - 10); g.stroke();
    if (v === 1) {   // la cofa del mayor
      ell(g, cx, 22, 20, 7, K); ell(g, cx, 21, 19, 6, '#7a5a3a'); R(g, cx - 19, 21, 38, 4, '#5a4230'); R(g, cx - 19, 18, 38, 1, '#a07a50');
      g.strokeStyle = '#c8b48a'; g.beginPath(); for (var k = -16; k <= 16; k += 8) { g.moveTo(cx + k, 26); g.lineTo(cx + k * 2.2, 40); } g.stroke();
    }
    if (v === 2) { O(g, cx + 5, 10, 18, 12, '#2a2a30'); R(g, cx + 9, 13, 10, 5, '#9aa2a8'); }   // un banderín gris en la mesana
    var o = anchor(c, cx, H - 4, 12, 6); o.tall = true; return o;
  }
  function canon(v) {   // cañón sobre su cureña de madera; v0 apunta al norte (borda de babor), v1 al sur
    var c = mk(28, 30), g = c.getContext('2d');
    if (v === 0) {
      O(g, 5, 16, 18, 10, '#6a4a30'); R(g, 5, 16, 18, 2, '#8a6440'); circ(g, 7, 26, 3, K); circ(g, 21, 26, 3, K); circ(g, 7, 26, 2, '#4a3424'); circ(g, 21, 26, 2, '#4a3424');
      R(g, 10, 2, 8, 20, K); R(g, 11, 2, 6, 19, '#3a3a44'); R(g, 11, 2, 2, 19, '#5a5a66'); R(g, 9, 1, 10, 3, K); R(g, 10, 1, 8, 2, '#2a2a30'); ell(g, 14, 22, 3, 2, '#2a2a30');
    } else {
      O(g, 5, 4, 18, 10, '#6a4a30'); R(g, 5, 4, 18, 2, '#8a6440'); circ(g, 7, 14, 3, K); circ(g, 21, 14, 3, K);
      R(g, 10, 8, 8, 19, K); R(g, 11, 8, 6, 18, '#3a3a44'); R(g, 11, 8, 2, 18, '#5a5a66'); ell(g, 14, 27, 5, 3, K); ell(g, 14, 27, 4, 2, '#141016'); ell(g, 14, 7, 3, 2, '#2a2a30');
    }
    return anchor(c, 14, 29, 18, 8);
  }
  function canonGiro() {   // el cañón giratorio del alcázar, sobre su poste (apunta al centro del alcázar)
    var c = mk(30, 34), g = c.getContext('2d');
    R(g, 12, 18, 6, 14, K); R(g, 13, 18, 4, 13, '#6a4a30'); ell(g, 15, 31, 7, 3, K); ell(g, 15, 30.5, 6, 2, '#8a6440');
    R(g, 3, 9, 24, 9, K); R(g, 4, 10, 22, 7, '#3a3a44'); R(g, 4, 10, 22, 2, '#5a5a66'); R(g, 1, 8, 4, 11, K); R(g, 2, 9, 2, 9, '#2a2a30');
    R(g, 24, 11, 4, 5, '#c8a040'); circ(g, 15, 13, 3, '#c8a040');
    return anchor(c, 15, 32, 14, 6);
  }
  function cajon(v) { var c = mk(22, 22), g = c.getContext('2d'); O(g, 2, 4, 18, 16, v ? '#8a6a4a' : '#9a7a54'); R(g, 2, 4, 18, 2, '#b8966a'); R(g, 2, 11, 18, 1, '#5a4230'); R(g, 10, 4, 2, 16, '#5a4230'); if (v) { R(g, 5, 14, 3, 3, '#2a2a30'); } return anchor(c, 11, 21, 18, 7); }
  function cuerdas() { var c = mk(20, 12), g = c.getContext('2d'); ell(g, 10, 7, 9, 4, K); ell(g, 10, 6.5, 8, 3.4, '#c8b48a'); ell(g, 10, 6.5, 5, 2, '#a89670'); ell(g, 10, 6.5, 2.4, 1, '#c8b48a'); R(g, 17, 6, 3, 1, '#c8b48a'); return anchor(c, 10, 11, 0, 0); }
  function ancla() { var c = mk(26, 30), g = c.getContext('2d'); R(g, 12, 3, 3, 22, K); R(g, 13, 3, 1, 21, '#6a6a76'); R(g, 6, 7, 15, 3, K); R(g, 7, 8, 13, 1, '#6a6a76'); g.strokeStyle = K; g.lineWidth = 3; g.beginPath(); g.arc(13, 18, 9, 0.3, Math.PI - 0.3); g.stroke(); g.strokeStyle = '#6a6a76'; g.lineWidth = 1; g.beginPath(); g.arc(13, 18, 9, 0.3, Math.PI - 0.3); g.stroke(); circ(g, 13, 3, 2.5, K); return anchor(c, 13, 29, 0, 0); }
  function timon() {   // el timón con sus cabillas, sobre su pedestal
    var c = mk(34, 44), g = c.getContext('2d');
    R(g, 13, 22, 8, 20, K); R(g, 14, 22, 6, 19, '#6a4a30');
    for (var a = 0; a < 8; a++) { var an = a * Math.PI / 4; g.strokeStyle = K; g.lineWidth = 3; g.beginPath(); g.moveTo(17, 16); g.lineTo(17 + Math.cos(an) * 16, 16 + Math.sin(an) * 14); g.stroke(); g.strokeStyle = '#a07a50'; g.lineWidth = 1; g.beginPath(); g.moveTo(17, 16); g.lineTo(17 + Math.cos(an) * 15, 16 + Math.sin(an) * 13); g.stroke(); }
    g.strokeStyle = K; g.lineWidth = 4; g.beginPath(); g.ellipse(17, 16, 11, 9.5, 0, 0, 6.283); g.stroke(); g.strokeStyle = '#8a6440'; g.lineWidth = 2; g.beginPath(); g.ellipse(17, 16, 11, 9.5, 0, 0, 6.283); g.stroke();
    circ(g, 17, 16, 3, '#c8a040');
    var o = anchor(c, 17, 42, 10, 5); o.tall = true; return o;
  }
  function bandera() {   // la bandera de La Panza de Burro: negra con una nube gris (el cielo de Lima) y dos huesos cruzados
    var c = mk(40, 60), g = c.getContext('2d');
    R(g, 3, 2, 3, 56, K); R(g, 4, 2, 1, 55, '#8a6440');
    O(g, 6, 4, 30, 20, '#1c1a22'); ell(g, 21, 12, 9, 5, '#9aa2a8'); ell(g, 16, 13, 5, 4, '#b8bec2'); ell(g, 26, 13, 5, 4, '#8a9298');
    g.strokeStyle = '#f3efe2'; g.lineWidth = 2; g.beginPath(); g.moveTo(13, 21); g.lineTo(29, 17); g.moveTo(13, 17); g.lineTo(29, 21); g.stroke();
    var o = anchor(c, 4, 58, 0, 0); o.tall = true; return o;
  }
  function cofre() { var c = mk(24, 20), g = c.getContext('2d'); O(g, 2, 8, 20, 10, '#6a4a30'); g.fillStyle = K; g.beginPath(); g.ellipse(12, 8, 11, 5, 0, Math.PI, 0); g.fill(); g.fillStyle = '#7a5a3a'; g.beginPath(); g.ellipse(12, 8, 10, 4, 0, Math.PI, 0); g.fill(); R(g, 2, 8, 20, 2, '#c8a040'); R(g, 10, 9, 4, 4, '#c8a040'); R(g, 11, 11, 2, 1, K); return anchor(c, 12, 19, 18, 6); }
  function farolillo() { var c = mk(12, 18), g = c.getContext('2d'); R(g, 5, 0, 2, 3, K); O(g, 2, 4, 8, 11, '#2a2a30'); R(g, 3, 5, 6, 9, '#ffd070'); R(g, 4, 6, 2, 3, '#fff2c0'); R(g, 1, 15, 10, 2, K); var o = anchor(c, 6, 17, 0, 0); o.lamp = { x: 0, y: -9 }; o.lamps = [{ x: 0, y: -9 }]; return o; }
  function barril() { var c = mk(20, 22), g = c.getContext('2d'); ell(g, 10, 12, 9, 10, K); ell(g, 10, 12, 8, 9, '#8a5a34'); for (var x = 4; x < 17; x += 4) R(g, x, 4, 1, 16, '#6a4024'); R(g, 2, 7, 16, 2, '#3a3a40'); R(g, 2, 15, 16, 2, '#3a3a40'); R(g, 5, 4, 3, 1, '#a87a4a'); return anchor(c, 10, 21, 14, 6); }
  function saco(v) { var c = mk(20, 16), g = c.getContext('2d'); ell(g, 10, 9, 9, 6, K); ell(g, 10, 9, 8, 5, v ? '#a89a6a' : '#b8a87a'); R(g, 8, 3, 4, 3, '#8a7a4a'); R(g, 5, 7, 4, 1, '#c8ba8a'); return anchor(c, 10, 15, 14, 5); }
  function jaula(open, empty) {   // jaula de barrotes de fierro sobre una base de madera
    var c = mk(30, 34), g = c.getContext('2d');
    O(g, 1, 28, 28, 4, '#5a4230'); R(g, 1, 3, 28, 2, K); R(g, 2, 3, 26, 1, '#5a5a66');
    for (var x = 2; x < 29; x += 4) { if (open && x > 9 && x < 21) continue; R(g, x, 4, 2, 24, K); R(g, x, 4, 1, 24, '#6a6a76'); }
    if (open) { for (var y = 6; y < 27; y += 4) R(g, 21, y, 7, 1, '#6a6a76'); R(g, 27, 4, 2, 24, K); }   // la puerta abierta
    else { O(g, 13, 14, 4, 5, '#c8a040'); R(g, 14, 16, 2, 1, K); }   // el candado
    if (empty) R(g, 4, 25, 6, 2, '#a89a6a');
    return anchor(c, 15, 33, 26, 6);
  }
  function balas() { var c = mk(20, 14), g = c.getContext('2d'); [[5, 10], [10, 10], [15, 10], [7.5, 6], [12.5, 6], [10, 2.5]].forEach(function (q) { circ(g, q[0], q[1] + 1, 3, K); circ(g, q[0], q[1] + 1, 2.2, '#3a3a44'); R(g, q[0] - 1, q[1], 1, 1, '#7a7a86'); }); return anchor(c, 10, 13, 14, 4); }

  /* =============================== SUELTOS (los dibuja barco.js) =============================== */
  function lancha() {   // la lancha de Don Olaya: blanca y azul con motor fuera de borda (vista de 3/4, proa al este)
    var w = 64, h = 30, c = mk(w, h), g = c.getContext('2d');
    g.fillStyle = K; g.beginPath(); g.moveTo(3, 8); g.lineTo(50, 6); g.lineTo(63, 15); g.lineTo(50, 25); g.lineTo(5, 25); g.closePath(); g.fill();
    g.fillStyle = '#f3efe2'; g.beginPath(); g.moveTo(5, 9); g.lineTo(49, 7); g.lineTo(60, 15); g.lineTo(49, 23); g.lineTo(7, 23); g.closePath(); g.fill();
    R(g, 5, 19, 48, 4, '#2a62d0'); R(g, 5, 9, 44, 1, '#c8402c'); R(g, 10, 11, 36, 7, '#8a6a50'); R(g, 22, 11, 2, 7, '#a8866a'); R(g, 34, 11, 2, 7, '#a8866a');
    O(g, 0, 11, 5, 8, '#2a2a30'); R(g, 1, 12, 3, 2, '#e8602a');
    return anchor(c, 32, 22, 0, 0);
  }
  function lanchaPirata() {   // la lancha de los jefes: negra con borde rojo, con las neveras blancas a bordo
    var w = 66, h = 30, c = mk(w, h), g = c.getContext('2d');
    g.fillStyle = K; g.beginPath(); g.moveTo(3, 8); g.lineTo(52, 6); g.lineTo(65, 15); g.lineTo(52, 25); g.lineTo(5, 25); g.closePath(); g.fill();
    g.fillStyle = '#2a2a30'; g.beginPath(); g.moveTo(5, 9); g.lineTo(51, 7); g.lineTo(62, 15); g.lineTo(51, 23); g.lineTo(7, 23); g.closePath(); g.fill();
    R(g, 5, 20, 50, 2, '#c8402c'); R(g, 10, 11, 38, 7, '#4a3424');
    [[14, 10], [24, 10], [34, 11]].forEach(function (q) { O(g, q[0], q[1], 8, 7, '#f4f6f6'); R(g, q[0], q[1], 8, 2, '#3ad6ff'); R(g, q[0] + 3, q[1] + 3, 2, 2, '#c8202c'); });   // las neveras
    O(g, 0, 11, 5, 8, '#2a2a30');
    return anchor(c, 33, 22, 0, 0);
  }
  function chalana() {   // chalana pirata de abordaje: bote de remos con un parche
    var w = 46, h = 22, c = mk(w, h), g = c.getContext('2d');
    g.fillStyle = K; g.beginPath(); g.moveTo(2, 7); g.lineTo(38, 5); g.lineTo(45, 11); g.lineTo(38, 18); g.lineTo(4, 18); g.closePath(); g.fill();
    g.fillStyle = '#6a4a30'; g.beginPath(); g.moveTo(4, 8); g.lineTo(37, 6); g.lineTo(42, 11); g.lineTo(37, 16); g.lineTo(6, 16); g.closePath(); g.fill();
    R(g, 8, 9, 26, 5, '#4a3424'); R(g, 16, 9, 2, 5, '#7a5a3a'); R(g, 26, 9, 2, 5, '#7a5a3a'); O(g, 30, 13, 5, 3, '#9a8a6a');
    R(g, 14, 3, 2, 16, '#c8b48a'); R(g, 28, 3, 2, 16, '#c8b48a');   // remos
    return anchor(c, 23, 16, 0, 0);
  }
  function fuego(f) { var c = mk(16, 22), g = c.getContext('2d'); var o = [0, 1, 0, -1][f & 3]; ell(g, 8, 17, 7, 4, '#e8602a'); g.fillStyle = '#ff9a3a'; g.beginPath(); g.moveTo(2, 18); g.lineTo(5 + o, 4); g.lineTo(8, 10); g.lineTo(11 - o, 2); g.lineTo(14, 18); g.fill(); g.fillStyle = '#ffe070'; g.beginPath(); g.moveTo(5, 18); g.lineTo(7 + o, 9); g.lineTo(11, 18); g.fill(); return anchor(c, 8, 20, 0, 0); }
  function loro(f) {   // el loro zombie: verde apagado, ojos rojos, plumas sueltas; alas arriba / abajo
    var c = mk(20, 16), g = c.getContext('2d');
    ell(g, 10, 9, 5, 4, K); ell(g, 10, 9, 4, 3, '#5a8a4a'); circ(g, 14, 6, 3.5, K); circ(g, 14, 6, 2.5, '#6a9a5a'); R(g, 16, 5, 3, 2, '#e8c22a'); R(g, 17, 7, 1, 1, '#a8841a'); R(g, 14, 5, 1, 1, '#ff2e3a');
    R(g, 3, 10, 4, 2, '#c8402c'); R(g, 2, 11, 2, 2, '#2a62d0');
    if (f) { g.fillStyle = K; g.beginPath(); g.moveTo(6, 7); g.lineTo(9, 0); g.lineTo(13, 7); g.fill(); g.fillStyle = '#4a7a3a'; g.beginPath(); g.moveTo(7, 7); g.lineTo(9, 2); g.lineTo(12, 7); g.fill(); }
    else { g.fillStyle = K; g.beginPath(); g.moveTo(6, 9); g.lineTo(8, 15); g.lineTo(13, 9); g.fill(); g.fillStyle = '#4a7a3a'; g.beginPath(); g.moveTo(7, 9); g.lineTo(8, 13); g.lineTo(12, 9); g.fill(); }
    return anchor(c, 10, 13, 0, 0);
  }
  var SPR = {};
  M.gnSpr = function (k, f) {
    var key = k + '|' + (f | 0); if (SPR[key]) return SPR[key];
    var s = k === 'lancha' ? lancha() : k === 'lanchaPirata' ? lanchaPirata() : k === 'chalana' ? chalana() : k === 'barril' ? barril() : k === 'fuego' ? fuego(f | 0) :
      k === 'loro' ? loro(f | 0) : k === 'jaula' ? jaula(!!f, false) : k === 'canon' ? canon(f | 0) : null;
    return (SPR[key] = s);
  };

  /* =============================== JEFES (kit de Jesús María, 1× + HD) =============================== */
  var ZSK = ['#a9c294', '#86a67a', '#64825f', '#4a6250'];
  // EL CAPITÁN PANZAEBURRO (58×70): gigante panzón; sombrero de tres puntas gris como el cielo de Lima; barba de neblina; casaca roja
  // con botones dorados; garfio de cartón en la izquierda; su loro en el hombro; botas
  function capitanP(p, pose, f) {
    var wind = pose === 'wind', sit = pose === 'sit', b = (f === 1 || f === 2) ? 1 : 0, x, y;
    var SKY = ZSK, CO = ['#e86450', '#b8302a', '#8a2020', '#5e1414'], GD = ['#fff0a0', '#e8c22a', '#a8841a'], GR = ['#d8dde0', '#a8b0b6', '#7a848a', '#545c62'], FOG = ['#f6f8f8', '#dfe4e6', '#b8c0c4'];
    if (sit) p.g.translate(0, 10 * p.s);
    // piernas y botas
    [18, 33].forEach(function (lx) { p.r(lx, 52, 8, 10, '#3a3448'); p.r(lx, 52, 2, 10, '#4e4860'); p.r(lx - 1, 59, 10, 8, '#2a1e16'); p.r(lx - 1, 59, 10, 1.5, '#5a4232'); p.r(lx - 2, 66, 12, 2, '#1a120c'); });
    // la panza: casaca roja abierta sobre camisa crema que no alcanza
    p.e(30, 41 + b, 19, 14, CO[2]); p.e(29.4, 40.4 + b, 18.2, 13.2, CO[1]); p.e(24, 34 + b, 8, 5, CO[0]);
    p.e(30, 43 + b, 9, 10, '#e8dcbc'); p.e(30, 43 + b, 7, 8.5, '#f4ead0'); p.e(30.5, 47 + b, 2, 1.3, SKY[3]);
    for (y = 32; y < 52; y += 5) [20.5, 38.5].forEach(function (bx) { p.e(bx, y + b, 1.2, 1.2, GD[1]); if (p.hi) p.d(bx - 0.5, y - 0.5 + b, GD[0]); });
    p.trap(50 + b, 53 + b, 14, 46, 15, 45, '#3a281a'); p.r(27, 49.5 + b, 6, 4, GD[1]); p.r(28.5, 50.5 + b, 3, 2, '#3a281a');
    if (p.hi) { p.dith(38, 32 + b, 8, 18, CO[2]); }
    // brazos: derecho con el sable de palo, izquierdo con el garfio de cartón
    var hl, hr;
    if (wind) { p.ln(12, 30 + b, 6, 14, CO[1], 6); p.ln(48, 30 + b, 54, 14, CO[1], 6); hl = [6, 12]; hr = [54, 12]; }
    else { p.r(6, 29 + b, 8, 20, CO[1]); p.r(6, 29 + b, 2, 20, CO[0]); p.r(46, 29 + b, 8, 20, CO[1]); p.r(52, 29 + b, 2, 20, CO[2]); p.r(6, 46 + b, 8, 2, GD[1]); p.r(46, 46 + b, 8, 2, GD[1]); hl = [10, 50 + b]; hr = [50, 50 + b]; }
    // el garfio de cartón (se le nota la cinta adhesiva)
    var gx = hl[0], gy = hl[1];
    p.r(gx - 3, gy - 1, 6, 4, '#c8a878'); p.r(gx - 3, gy, 6, 1, '#e8e0c8');
    if (wind) { p.ln(gx, gy - 1, gx, gy - 7, '#b8945e', 2); p.ln(gx, gy - 7, gx + 4, gy - 9, '#b8945e', 2); p.ln(gx + 4, gy - 9, gx + 5, gy - 6, '#b8945e', 1.5); }
    else { p.ln(gx, gy + 3, gx, gy + 9, '#b8945e', 2); p.ln(gx, gy + 9, gx + 4, gy + 11, '#b8945e', 2); p.ln(gx + 4, gy + 11, gx + 5, gy + 8, '#b8945e', 1.5); }
    // el sable de palo (derecha)
    var sx = hr[0], sy = hr[1];
    if (wind) { p.ln(sx, sy, sx - 6, sy - 14, '#a07a50', 2.5); p.r(sx - 3, sy - 1, 7, 2, GD[1]); }
    else { p.ln(sx, sy, sx + 3, sy + 16, '#a07a50', 2.5); p.r(sx - 3, sy - 1, 7, 2, GD[1]); }
    p.e(sx, sy, 3, 2.7, SKY[1]); p.r(sx - 2, sy - 1, 2, 1, SKY[0]);
    // la cabeza con su barba de neblina
    p.e(30, 18, 10, 9, SKY[2]); p.e(29.4, 17.4, 9.4, 8.4, SKY[1]); p.e(26, 14, 4, 3, SKY[0]);
    p.e(30, 25, 13, 7, FOG[2]); p.e(29, 24.5, 12, 6.4, FOG[1]); p.e(25, 23, 5, 3.5, FOG[0]); p.e(36, 27, 4, 3, FOG[0]);
    if (p.hi) { for (x = 19; x < 42; x += 2) p.d(x, 30 + ((x | 0) % 3), FOG[2]); }
    p.eye(25.5, 16.5, '#c8202c', { socket: SKY[2], vein: true }); p.e(34, 16.5, 3, 2.4, '#2a2630'); p.ln(22, 13, 37, 12.5, '#2a2630', 0.6);   // parche
    p.e(30, 20.5, 2.4, 2, '#8aa47a'); p.r(27, 23, 6, 1.4, '#3a1a1e'); if (wind) p.e(30, 23.5, 3.5, 2, '#3a1a1e');
    // el sombrero de tres puntas, gris panza de burro
    p.trap(4, 11, 13, 47, 15, 45, GR[3]); p.trap(4.5, 10, 14, 46, 16, 44, GR[2]);
    p.e(30, 4.5, 13, 5, GR[1]); p.e(29.4, 4, 12, 4.2, GR[0]); p.trap(9.5, 11.5, 14, 46, 13, 47, GR[3]);
    p.e(13, 9.5, 3, 2.2, GR[2]); p.e(47, 9.5, 3, 2.2, GR[2]);
    p.r(17, 8.6, 26, 1, GD[1]); if (p.hi) { p.dith(16, 2, 28, 3, GR[0]); }
    // el loro en el hombro derecho
    var lx2 = 45, ly2 = 22 + b;
    p.e(lx2, ly2 + 3, 4, 5, '#4a7a3a'); p.e(lx2 + 0.6, ly2, 3.4, 3.2, '#5a8a4a'); p.r(lx2 + 3, ly2 - 1, 3, 2, '#e8c22a'); p.d(lx2 + 1, ly2 - 1, '#ff2e3a');
    p.r(lx2 - 2, ly2 + 7, 3, 4, '#c8402c'); p.r(lx2 - 1, ly2 + 10, 2, 3, '#2a62d0');
    if (wind) { p.ln(lx2 - 2, ly2 + 1, lx2 - 7, ly2 - 5, '#4a7a3a', 2); }
  }
  // LA CONTRAMAESTRE GARÚA (40×64): flaca, alta, siempre mojada; pañuelo azul grisáceo, pelo largo chorreando, camiseta a rayas,
  // catalejo al cinto, sable de palo; gotas que caen
  function garuaP(p, pose, f) {
    var wind = pose === 'wind', sit = pose === 'sit', b = (f === 1 || f === 2) ? 1 : 0, y;
    var SKY = ['#b8cca8', '#94b088', '#728e6c', '#56705a'], SC = ['#8aa8c8', '#5a7a9a', '#3e5a78'], ST = ['#f2f2ea', '#1c2a3a'], PA = ['#4a4a5a', '#36364a', '#262636'];
    if (sit) p.g.translate(0, 10 * p.s);
    // piernas largas y flacas, pantalón arremangado, pies descalzos mojados
    [15, 23].forEach(function (lx, i) { var o = wind ? (i ? 3 : -2) : 0; p.r(lx + o, 40, 5, 18, PA[1]); p.r(lx + o, 40, 1.5, 18, PA[0]); p.r(lx + o, 54, 5, 3, '#d8d0b8'); p.r(lx + o, 57, 5, 4, SKY[1]); p.r(lx + o - 1, 60, 7, 2, SKY[2]); });
    // torso: camiseta a rayas, faja roja, el catalejo al cinto
    p.r(13, 22 + b, 16, 19 - b, ST[0]); for (y = 23; y < 40; y += 3) p.r(13, y + b, 16, 1.4, ST[1]);
    p.r(12, 38, 18, 3, '#c8402c'); p.r(28, 34, 3, 9, '#c8a040'); p.r(28, 34, 3, 1, '#fff0a0'); p.r(27.5, 42, 4, 1.5, '#8a6a2a');
    // brazos: el izquierdo con el sable de palo en estocada, el derecho con el catalejo
    var hl, hr;
    if (wind) { p.ln(13, 24 + b, 2, 26 + b, ST[0], 4); p.ln(29, 24 + b, 37, 18, ST[0], 4); hl = [2, 26 + b]; hr = [37, 17]; }
    else { p.r(9, 23 + b, 4, 16, ST[0]); for (y = 25; y < 38; y += 3) p.r(9, y + b, 4, 1, ST[1]); p.r(29, 23 + b, 4, 16, ST[0]); for (y = 25; y < 38; y += 3) p.r(29, y + b, 4, 1, ST[1]); hl = [11, 40 + b]; hr = [31, 40 + b]; }
    if (wind) { p.ln(hl[0], hl[1], hl[0] - 2, hl[1] + 1, '#a07a50', 2); p.ln(hl[0], hl[1], hl[0] + 1, hl[1] - 1, '#a07a50', 2); p.r(hl[0] - 1, hl[1] - 3, 2, 6, '#c8a040'); }
    else { p.ln(hl[0], hl[1], hl[0] - 3, hl[1] + 14, '#a07a50', 2); p.r(hl[0] - 3, hl[1] - 1, 6, 2, '#c8a040'); }
    p.e(hl[0], hl[1], 2.2, 2, SKY[1]);
    if (wind) { p.ln(hr[0], hr[1], hr[0] + 2, hr[1] - 8, '#c8a040', 2.5); p.e(hr[0] + 2, hr[1] - 8, 1.6, 1.2, '#2a2a30'); }
    p.e(hr[0], hr[1], 2.2, 2, SKY[1]);
    // cabeza flaca, pelo largo chorreando, pañuelo
    p.e(21, 12, 6.5, 7.5, SKY[2]); p.e(20.6, 11.6, 6, 7, SKY[1]); p.e(18.5, 9, 2.5, 2, SKY[0]);
    p.r(13, 10, 3, 16, '#2a2a36'); p.r(26, 10, 3, 14, '#2a2a36'); p.r(14, 24, 1, 3, '#8ac8e8');
    p.e(21, 5.5, 8, 4, SC[1]); p.e(20.4, 5, 7.4, 3.4, SC[0]); p.r(13, 6, 16, 2.5, SC[1]); p.ln(28, 7, 33, 12 + (wind ? -3 : 0), SC[2], 1.5); p.ln(28, 8, 32, 14, SC[1], 1.2);
    if (p.hi) { p.d(17, 4, '#f2f2ea'); p.d(23, 3.5, '#f2f2ea'); p.d(20, 6, '#f2f2ea'); }   // lunares del pañuelo
    p.eye(18, 12, '#c8202c', { socket: SKY[2] }); p.eye(24, 12, '#c8202c', { socket: SKY[2], vein: true });
    p.r(18.5, 16.5, 5, 1, '#3a1a1e'); if (wind) p.e(21, 17, 2.5, 1.5, '#3a1a1e');
    // siempre mojada: gotas
    [[11, 30 + (f % 4) * 3], [31, 26 + ((f + 2) % 4) * 4], [17, 46 + (f % 3) * 3], [27, 50 + ((f + 1) % 3) * 2]].forEach(function (q) { p.r(q[0], q[1], 1, 2, '#8ac8e8'); if (p.hi) p.d(q[0], q[1], '#e8f8ff'); });
  }
  var jefeCache = {};
  M.gnJefe = function (id) {
    if (jefeCache[id]) return jefeCache[id];
    var Kt = M.kit; if (!Kt || !Kt.bake) return null;
    var cap = id === 'panzaeburro', W = cap ? 58 : 40, H = cap ? 70 : 64, AX = cap ? 30 : 20;
    var fn = function (pose, f) { return Kt.bake('gn.' + id + '.' + pose + '.' + (f | 0), W, H, AX, H, function (p) { (cap ? capitanP : garuaP)(p, pose, f | 0); }); };
    var A = M.art, idle = [0, 1, 2, 3].map(function (f) { return fn('idle', f); });
    return (jefeCache[id] = { idle: idle, wind: fn('wind', 0), hurt: A && A.whiteOf ? A.whiteOf(idle[0]) : idle[0], sentado: [fn('sit', 0)] });
  };

  /* =============================== REGISTRO =============================== */
  var done = false;
  M.gnEnsureBarco = function () {
    var S = ACH.sprites = ACH.sprites || {}, TT = S.tiles = S.tiles || {}, P = S.props = S.props || {};
    if (done && TT.gn_cubierta && P.gn_mastil) return;
    Object.keys(TILES).forEach(function (k) { var a = []; for (var v = 0; v < 4; v++) a.push(TILES[k](v)); TT['gn_' + k] = a; });
    P.gn_mastil = [mastil(0), mastil(1), mastil(2)]; P.gn_canon = [canon(0), canon(1)]; P.gn_canonGiro = [canonGiro()];
    P.gn_cajon = [cajon(0), cajon(1)]; P.gn_cuerdas = [cuerdas()]; P.gn_ancla = [ancla()]; P.gn_timon = [timon()]; P.gn_bandera = [bandera()];
    P.gn_cofre = [cofre()]; P.gn_farolillo = [farolillo()]; P.gn_barril = [barril()]; P.gn_saco = [saco(0), saco(1)];
    P.gn_jaula = [jaula(false, true), jaula(true, true)]; P.gn_balas = [balas()];
    done = true;
  };
})();
