/* ACHORADO — js/sanisidro/mundo.js: el mapa de San Isidro, el centro financiero (SANISIDRO.md §3). Reemplaza a js/engine/world.js en
   sanisidro.html; publica ACH.world con la MISMA forma que js/pueblolibre/mundo.js (mismas claves), id 'sanisidro', más:
     places{}       px de mundo (lugares con nombre)
     tramoAt(x, y)  'javierprado' | 'plaza' | 'begonias' | 'olivar' | 'huaca' | 'caminoreal' | 'golf' | 'lobby' | 'helipuerto'
     checkpoints[]  inicio · begonias · olivar · golf · jefe
     arena          {x0, y0, x1, y1, gate:{…}} px: el helipuerto de la Torre Lucro (se llega en ascensor: extras.js)
     interiors[]    el lobby de la Torre Lucro: su techo con la FACHADA de la torre va en la capa alta y se aparta adentro
   Orden REAL compactado (diseno/investigacion-sanisidro.md): el puente de la Javier Prado sobre el Zanjón, las torres de la Javier Prado y de
   Canaval y Moreyra, el Westin y la Torre Begonias frente a frente en Las Begonias, el Paseo Begonias, el Parque Combate de Abtao, el Bosque
   El Olivar con su laguna y la Casa de la Cultura, la Huaca Huallamarca, la Av. Camino Real y el Golf. La Torre Lucro y su helipuerto son
   ficción. Las distancias y el trazado de las calles son del juego.
   Chars: R manzana · L lote · V vereda · g pista · y raya · Y raya vertical · c ciclovía · p berma / pasto · a losa de plaza · v sendero ·
          o suelo del olivar · w agua (laguna, hoyo de agua del golf) · X reja · O obras (barrera municipal) · t tierra (huaca) ·
          f fairway · r rough · k búnker · n green · I muro del lobby · m mármol · e ascensor · H azotea · Q parapeto · Z vacío (la ciudad,
          30 pisos más abajo) · T el Zanjón (la Vía Expresa, abajo del puente) */
(function () {
  'use strict';
  var ACH = window.ACH = window.ACH || {};
  var M = ACH.si = ACH.pl = ACH.jm = ACH.br = ACH.cv = ACH.mira = (ACH.si || ACH.pl || ACH.jm || ACH.br || ACH.cv || ACH.mira || {});
  M.systems = M.systems || [];
  if (!M.register) M.register = function (s) { if (M.systems.indexOf(s) < 0) M.systems.push(s); return s; };
  var ID = 'sanisidro';

  var T = 16, COLS = 200, ROWS = 76;
  var SOLID = { R: 1, L: 1, X: 1, O: 1, I: 1, Q: 1, Z: 1, T: 1, w: 1 };
  var LOW = { X: 1, O: 1, Q: 1, Z: 1, T: 1, w: 1 };
  var grid = [], lotAt = [], r, c;
  for (r = 0; r < ROWS; r++) { var row = [], lr = []; for (c = 0; c < COLS; c++) { row.push('R'); lr.push(-1); } grid.push(row); lotAt.push(lr); }
  function fill(c0, r0, c1, r1, ch) { for (var rr = Math.max(0, r0); rr <= Math.min(ROWS - 1, r1); rr++) for (var cc = Math.max(0, c0); cc <= Math.min(COLS - 1, c1); cc++) grid[rr][cc] = ch; }
  function box(c0, r0, c1, r1, wall, floor) { fill(c0, r0, c1, r1, wall); fill(c0 + 1, r0 + 1, c1 - 1, r1 - 1, floor); }
  function ellipse(c0, r0, c1, r1, ch) {
    var cx = (c0 + c1) / 2, cy = (r0 + r1) / 2, rx = (c1 - c0) / 2 + 0.5, ry = (r1 - r0) / 2 + 0.5;
    for (var rr = r0; rr <= r1; rr++) for (var cc = c0; cc <= c1; cc++) { var dx = (cc - cx) / rx, dy = (rr - cy) / ry; if (dx * dx + dy * dy <= 1) grid[rr][cc] = ch; }
  }
  function inR(cc, rr, q) { return !!q && cc >= q.c0 && cc <= q.c1 && rr >= q.r0 && rr <= q.r1; }
  function rect(c0, r0, c1, r1) { return { c0: c0, r0: r0, c1: c1, r1: r1 }; }
  function hs(a, b) { var h = (a * 374761393 + b * 668265263) | 0; h = (h ^ (h >>> 13)) * 1274126177 | 0; return (h ^ (h >>> 16)) >>> 0; }

  /* ---------------- Lotes ---------------- */
  var LOTS = [], N = 0;
  function lot(id, c0, c1, r0, r1, arch, o) {
    var f = { id: id, side: 'N', c0: c0, c1: c1, r0: r0, r1: r1, arch: arch, floors: 2, color: 'crema', name: '', corner: '', jm: true };
    for (var k in (o || {})) f[k] = o[k];
    LOTS.push(f); return f;
  }
  function brand(id) { return M.brandName ? M.brandName(id) : id; }
  function casas(c0, c1, r0, r1, wMin, wMax, archs, face) {
    var x = c0;
    while (x <= c1) {
      var w = Math.min(c1 - x + 1, wMin + (hs(x, r0) % (wMax - wMin + 1))); if (c1 - (x + w - 1) < wMin) w = c1 - x + 1;
      N++; lot('C' + N, x, x + w - 1, r0, r1, archs[hs(x, r1) % archs.length], { face: Math.min(face || 6, r1 - r0 + 1), floors: 3 + hs(x, 7) % 4 }); x += w;
    }
  }
  var CIUDAD = ['si_comercial', 'si_comercial', 'si_edificio', 'si_comercial', 'si_edificio'];

  var PLACES = {}, CHECKPOINTS = [], VENDOR_SPOTS = {}, ARENA = null, REG = {}, PROPS = [], LABELS = [], ZEBRAS = [], INTERIORS = [];
  function px(cc, rr) { return { x: Math.round(cc * T), y: Math.round(rr * T) }; }
  function P(k, cc, rr, v, extra) { var o = { k: k, c: cc, r: rr, v: v || 0 }; for (var q in (extra || {})) o[q] = extra[q]; PROPS.push(o); return o; }

  /* ====================== EL HELIPUERTO DE LA TORRE LUCRO (arriba a la izquierda: se llega en ascensor) ====================== */
  REG.helipuerto = rect(5, 2, 51, 17);
  fill(0, 0, 56, 20, 'Z');
  box(5, 2, 51, 17, 'Q', 'H');
  REG.helipad = rect(20, 4, 36, 13);
  /* ====================== AV. JAVIER PRADO (sobre el Zanjón al oeste) ====================== */
  REG.jp = rect(0, 54, 111, 65);
  fill(0, 54, 111, 54, 'V'); fill(0, 55, 111, 58, 'g'); fill(0, 56, 111, 56, 'y'); fill(0, 59, 103, 60, 'p'); fill(0, 61, 111, 64, 'g'); fill(0, 63, 111, 63, 'y'); fill(0, 65, 111, 65, 'V');
  fill(104, 59, 111, 60, 'g');
  REG.zanjon = rect(0, 21, 8, 75);
  fill(0, 21, 8, 53, 'T'); fill(0, 66, 8, 75, 'T');
  // el lado norte: las torres (la cara al sur, sobre la vereda); la altura de la fachada ≈ los metros / 4
  lot('JP_CE', 9, 18, 34, 53, 'si_torre', { name: 'CENTRO EMPRESARIAL', face: 18, floors: 14, glass: 'hormigon', estilo: 'bandas' });
  lot('JP_TJP', 19, 30, 29, 53, 'si_torre', { name: 'TORRE JAVIER PRADO', face: 24, floors: 27, glass: 'plata', estilo: 'grid' });
  REG.plaza = rect(31, 40, 38, 53);
  fill(31, 40, 38, 53, 'a');
  lot('JP_BBVA', 39, 50, 23, 53, 'si_torre', { name: brand('bbva'), face: 30, floors: 20, glass: 'azul', estilo: 'vertical', corona: 'banda', marca: 'bbva' });
  lot('JP_CHOCA', 51, 60, 27, 53, 'si_torre', { name: 'CHOCAVENTO', face: 26, floors: 24, glass: 'verde', estilo: 'grid' });
  lot('JP_BARLO', 61, 70, 27, 53, 'si_torre', { name: 'BARLOVENTO', face: 26, floors: 31, glass: 'negro', estilo: 'bandas' });
  lot('JP_WIESE', 71, 79, 33, 53, 'si_torre', { name: 'TORRE WIESE', face: 21, floors: 18, glass: 'plata', estilo: 'vertical' });
  lot('JP_COW', 80, 87, 43, 53, 'si_edificio', { name: 'COWORKING', face: 9, floors: 5 });
  lot('WESTIN', 88, 103, 21, 53, 'si_torre', { name: brand('westin'), face: 30, floors: 30, glass: 'westin', estilo: 'westin', corona: 'westin', marca: 'westin' });
  // el lado sur: oficinas bajas, agencias de banco, restaurantes
  casas(9, 111, 66, 75, 6, 11, CIUDAD, 6);
  /* ====================== CALLE LAS BEGONIAS · PASEO BEGONIAS · PARQUE COMBATE DE ABTAO ====================== */
  REG.begonias = rect(88, 3, 125, 53);
  fill(104, 3, 105, 53, 'V'); fill(106, 3, 109, 53, 'g'); fill(107, 3, 107, 49, 'Y'); fill(110, 3, 111, 53, 'V');
  REG.paseo = rect(88, 3, 103, 20);
  fill(88, 3, 103, 20, 'a'); fill(89, 5, 92, 8, 'p'); fill(89, 15, 92, 18, 'p');
  REG.abtao = rect(112, 3, 125, 13);
  fill(112, 3, 125, 13, 'p'); fill(112, 8, 125, 9, 'v'); fill(118, 3, 119, 13, 'v');
  lot('BEGONIAS', 112, 125, 14, 44, 'si_torre', { name: brand('begonias'), face: 30, floors: 26, glass: 'begonias', estilo: 'begonias', corona: 'begonias', marca: 'begonias' });
  /* ====================== BOSQUE EL OLIVAR (con reja; puertas al oeste, al este y al sur) ====================== */
  REG.olivar = rect(126, 3, 168, 44);
  box(126, 3, 168, 44, 'X', 'o');
  fill(126, 10, 126, 14, 'v'); fill(168, 10, 168, 14, 'v'); fill(146, 44, 151, 44, 'v');
  fill(127, 11, 167, 12, 'v'); fill(147, 4, 148, 43, 'v'); fill(127, 24, 146, 24, 'v'); fill(149, 34, 167, 35, 'v'); fill(146, 40, 151, 43, 'v');
  REG.laguna = rect(129, 27, 144, 38);
  ellipse(129, 27, 144, 38, 'w'); ellipse(131, 29, 142, 36, 'w');
  lot('CULTURA', 151, 166, 4, 9, 'pl_casona', { name: 'CASA DE LA CULTURA', face: 5 });
  /* ====================== HUACA HUALLAMARCA ====================== */
  REG.huaca = rect(169, 3, 199, 27);
  fill(169, 3, 199, 27, 't'); fill(169, 10, 199, 14, 'v'); fill(181, 15, 186, 27, 'v');
  lot('HUACA', 173, 194, 3, 21, 'si_huaca', { name: brand('huaca'), face: 19, floors: 4 });
  lot('MUSEO', 195, 199, 3, 9, 'si_edificio', { name: 'MUSEO', face: 5, floors: 1, adobe: true });
  /* ====================== AV. CAMINO REAL (obras de la municipalidad a los dos lados del tramo del Olivar) ====================== */
  REG.caminoreal = rect(112, 45, 199, 51);
  fill(112, 45, 199, 45, 'V'); fill(112, 46, 199, 46, 'c'); fill(112, 47, 199, 50, 'g'); fill(112, 48, 199, 48, 'y'); fill(112, 51, 199, 51, 'V');
  fill(131, 45, 131, 51, 'O'); fill(157, 45, 157, 51, 'O');
  lot('CR_REAL', 169, 183, 29, 44, 'si_torre', { name: 'TORRE REAL', face: 15, floors: 14, glass: 'negro', estilo: 'bandas' });
  lot('CR_PILAR', 184, 199, 29, 44, 'si_torre', { name: 'TORRE EL PILAR', face: 15, floors: 14, glass: 'negro', estilo: 'grid' });
  /* ====================== EL GOLF (reja; puerta desde Camino Real y salida a la plaza de la Torre Lucro) ====================== */
  REG.golf = rect(112, 52, 171, 71);
  box(112, 52, 171, 71, 'X', 'r');
  fill(140, 52, 145, 52, 'v'); fill(171, 64, 171, 67, 'v');
  ellipse(124, 56, 168, 67, 'f');
  ellipse(156, 56, 167, 64, 'n');
  ellipse(148, 54, 152, 57, 'k'); ellipse(161, 65, 165, 68, 'k'); ellipse(130, 65, 134, 68, 'k');
  ellipse(137, 60, 145, 65, 'w');
  fill(142, 53, 143, 69, 'v'); fill(113, 69, 170, 69, 'v'); fill(168, 64, 170, 69, 'v');
  lot('CLUB', 113, 124, 53, 58, 'pl_casona', { name: brand('golf'), face: 5, club: true });
  /* ====================== LA TORRE LUCRO: plaza, lobby (se entra), ascensores ====================== */
  REG.plazaLucro = rect(172, 52, 199, 74);
  fill(172, 52, 175, 74, 'a'); fill(172, 70, 199, 74, 'a'); fill(172, 52, 175, 52, 'X');
  REG.lobby = rect(177, 53, 198, 68);
  box(176, 52, 199, 69, 'I', 'm');
  fill(185, 69, 190, 69, 'm');                          // la puerta giratoria y las mamparas
  fill(184, 53, 191, 53, 'e');                          // los ascensores
  INTERIORS.push({ id: 'lobby', c0: 176, r0: 52, c1: 199, r1: 69, kind: 'lucro', door: ((187.5) - 176) / 24 });
  fill(112, 72, 171, 75, 'R');

  ZEBRAS = [{ c0: 98, c1: 102, r0: 55, r1: 58, v: false }, { c0: 98, c1: 102, r0: 61, r1: 64, v: false }, { c0: 106, c1: 109, r0: 50, r1: 53, v: true }, { c0: 106, c1: 109, r0: 6, r1: 8, v: true }];
  var S1 = px(4, 57.5);
  PLACES = {
    inicio: S1, jp: px(40, 57.5), plazaArona: px(35, 47), cajero: px(35, 44.4), begoniasCruce: px(107.5, 57), begonias: px(107.5, 35),
    paseo: px(97, 13), valeria: px(96, 10.6), abtao: px(117, 6), olivarOeste: px(126.5, 13), olivar: px(136, 13), julian: px(152, 17.6),
    laguna: px(137, 25.5), prensa: px(158, 12), olivarEste: px(168.5, 13), huaca: px(184, 23), eusebio: px(180, 24.6),
    olivarSur: px(148.5, 44.5), caminoreal: px(144, 49.5), golfPuerta: px(142.5, 52.5), golf: px(132, 61), carmela: px(127, 60.6),
    green: px(160, 60), golfEste: px(171.5, 66), plaza: px(178, 72), lobbyPuerta: px(187.5, 69.5), lobby: px(187.5, 64),
    ascensor: px(187.5, 55.5), azotea: px(28, 13.8), jefe: px(28, 11.5), jefeAt: px(28, 9.6)
  };
  CHECKPOINTS = [
    { id: 'inicio', x: S1.x, y: S1.y, label: 'el puente de la Javier Prado' },
    { id: 'begonias', x: PLACES.paseo.x, y: PLACES.paseo.y, label: 'el Paseo Begonias' },
    { id: 'olivar', x: PLACES.olivar.x, y: PLACES.olivar.y, label: 'el Bosque El Olivar' },
    { id: 'golf', x: PLACES.golf.x, y: PLACES.golf.y, label: 'el Golf' },
    { id: 'jefe', x: PLACES.ascensor.x, y: PLACES.ascensor.y + 24, label: 'el lobby de la Torre Lucro' }
  ];
  VENDOR_SPOTS = { valeria: PLACES.valeria, julian: PLACES.julian, eusebio: PLACES.eusebio, carmela: PLACES.carmela };
  ARENA = { x0: 6 * T, y0: 3 * T, x1: 51 * T, y1: 17 * T, gate: { x0: 26 * T, y0: 16 * T, x1: 30 * T, y1: 17 * T } };

  /* ---------------- Props ---------------- */
  // el helipuerto: el helicóptero de Lucro, máquinas de aire, tanques, la antena, la caseta del ascensor, las letras de GRUPO LUCRO
  P('si_helicoptero', 42, 8.6); P('si_caseta', 28, 16.9);
  [[9, 5.4], [13, 5.4], [9, 14.6], [46, 15.2]].forEach(function (q) { P('si_hvac', q[0], q[1]); });
  P('si_tanque', 47.5, 4.6); P('si_antena', 7.5, 9.6, 0, { decor: true });
  P('si_letreroLucro', 28, 2.9, 0, { decor: true });
  // la Javier Prado: palmeras en la berma, faroles, el Corredor Rojo varado, autos, carteles verdes del puente
  for (var bx = 12; bx < 104; bx += 7) P('jm_palmera', bx, 60.2);
  for (var sx = 12; sx < 104; sx += 10) { P('si_farol', sx + 0.5, 54.8); P('si_farol', sx + 5.5, 65.9); }
  P('si_bus', 28, 58.6); P('si_bus', 74, 62.8, 1); P('car', 48, 57.6, 1, { raw: true }); P('car', 60, 63.4, 2, { raw: true }); P('car', 88, 57.4, 0, { raw: true }); P('si_serenazgo', 92, 63.6);
  P('si_cartelVerde', 4.5, 54.6, 0, { decor: true });
  P('si_ticker', 35, 40.9); P('si_cajero', 33, 42.6); P('si_cajero', 37, 42.6); [[32, 50], [37.5, 50]].forEach(function (q, i) { P('jm_banca2', q[0], q[1], i); });
  P('jm_ficus', 32, 45.5, 0); P('jm_ficus', 37.8, 45.5, 1);
  [[16, 54.9], [44, 54.9], [56, 54.9], [66, 54.9], [83, 54.9]].forEach(function (q, i) { P('si_tipa', q[0], q[1], i % 2, { decor: true }); });
  P('si_valet', 95.5, 54.8); P('si_letrero', 103.6, 53.7, 0, { decor: true });
  // las veredas del sur: agencias, cajeros, tachos
  [[93, 18.6], [99, 18.6]].forEach(function (q) { P('si_cajero', q[0], q[1]); });   // más cajeros en el Paseo
  [[30, 65.9], [70, 65.9], [100, 65.9]].forEach(function (q) { P('jm_tacho', q[0], q[1]); });
  // Las Begonias: faroles, autos, el valet del hotel
  for (var by = 8; by < 50; by += 9) { P('si_farol', 104.4, by + 0.8); P('si_farol', 111.6, by + 4.8); }
  P('car', 108, 22, 1, { raw: true }); P('car', 106.5, 40, 0, { raw: true }); P('si_serenazgo', 108.6, 30);
  P('si_letrero', 104.3, 2.9, 1, { decor: true });
  // el Paseo Begonias: terrazas de café (sombrillas), macetones, cajero, la pizarra del café
  [[94, 7], [98, 7], [102, 7], [94, 12], [98, 15], [102, 12], [95, 19], [101, 19]].forEach(function (q, i) { P('si_mesaCafe', q[0], q[1], i % 3); });
  P('si_pizarraCafe', 96, 4.6, 0, { decor: true }); P('si_cajero', 89.5, 11.6);
  [[89.5, 9.8], [92.5, 9.8], [89.5, 13.6], [92.5, 13.6]].forEach(function (q, i) { P('jm_maceta', q[0], q[1], i % 2); });
  // el Parque Combate de Abtao
  [[114, 5.4], [123, 5.4], [114, 12], [123, 12]].forEach(function (q, i) { P('jm_ficus', q[0], q[1], i % 2); });
  [[116, 9.9], [121, 9.9]].forEach(function (q, i) { P('jm_banca2', q[0], q[1], i); });
  // El Olivar: olivos en hileras (los más viejos junto a la Casa de la Cultura), la laguna con patos, la prensa de aceite, bancas, faroles
  for (var oy = 6; oy <= 42; oy += 4) for (var ox = 129; ox <= 166; ox += 4) {
    var cc0 = Math.floor(ox), rr0 = Math.floor(oy), ok = true;
    for (var dy = -2; dy <= 1 && ok; dy++) for (var dx = -1; dx <= 1 && ok; dx++) { var ch0 = grid[rr0 + dy] && grid[rr0 + dy][cc0 + dx]; if (ch0 !== 'o') ok = false; }
    if (cc0 >= 149 && rr0 <= 13) ok = false;   // delante de la Casa de la Cultura: la prensa y el olivo viejo
    if (ok && hs(ox, oy) % 7 !== 0) P('si_olivo', ox + ((hs(oy, ox) % 3) - 1) * 0.3, oy + 0.4, hs(ox * 3, oy) % 3);
  }
  P('si_olivoViejo', 163, 15.2);
  P('si_prensa', 158, 10.8);
  [[133, 29.4], [139, 31.2], [136, 35.4], [141, 34]].forEach(function (q, i) { P('si_pato', q[0], q[1], i % 2, { decor: true }); });
  [[130, 25.6], [140, 25.6], [150, 36.6], [160, 36.6], [150, 13.6], [130, 13.6]].forEach(function (q, i) { P('jm_banca2', q[0], q[1], i % 2); });
  [[146.4, 10.6], [149.6, 22], [146.4, 33], [128, 23.6], [166, 33.6]].forEach(function (q) { P('jm_farol', q[0], q[1]); });
  P('si_letrero', 126.4, 9.6, 2, { decor: true }); P('si_letrero', 152, 43.6, 3, { decor: true });
  // la Huaca Huallamarca
  P('si_letrero', 178, 23.6, 4, { decor: true });
  [[171, 6], [197, 16], [171, 24], [197, 25]].forEach(function (q, i) { P('jm_molle', q[0], q[1], i % 2); });
  // Camino Real: la ciclovía, las barreras de las obras, conos, bicis tiradas, autos
  [[130, 46.4], [130, 49], [132, 47.6], [156, 46.4], [158, 49.4]].forEach(function (q) { P('si_cono', q[0], q[1], 0, { decor: true }); });
  P('si_obras', 131.5, 44.8, 0, { decor: true }); P('si_obras', 157.5, 44.8, 0, { decor: true });
  P('car', 120, 48.4, 1, { raw: true }); P('car', 150, 50, 2, { raw: true }); P('car', 176, 48.4, 0, { raw: true }); P('si_bus', 188, 50.4, 1);
  for (var cx2 = 115; cx2 < 199; cx2 += 10) if (cx2 < 129 || (cx2 > 133 && cx2 < 155) || cx2 > 159) P('si_farol', cx2 + 0.5, 45.7);
  // el Golf: banderas, carritos, el tee, rastrillos, el letrero del club
  P('si_banderaGolf', 161, 60.2); P('si_carritoGolf', 128, 66.4); P('si_carritoGolf', 152, 69.6, 1); P('si_carritoGolf', 136, 55.4);
  P('si_tee', 126.4, 61.4, 0, { decor: true }); P('si_letrero', 143, 51.6, 5, { decor: true });
  [[118, 62], [118, 68], [150, 70.4], [166, 55], [170, 59], [114, 60]].forEach(function (q, i) { P(i % 2 ? 'si_tipa' : 'jm_ficus', q[0], q[1], i % 2); });
  // la plaza y el lobby de la Torre Lucro
  P('si_letrero', 174, 74.8, 6, { decor: true });
  [[173, 56], [173, 62], [181, 73.8], [195, 73.8]].forEach(function (q, i) { P('jm_maceta', q[0], q[1], i % 2); });
  P('si_recepcion', 187.5, 63.2);
  [178.5, 180.5, 182.5, 184.5, 191.5, 193.5, 195.5, 197.5].forEach(function (x) { P('si_molinete', x, 58.8); });
  [[178.5, 66.4], [197, 66.4], [178.5, 54.8], [197, 54.8]].forEach(function (q) { P('si_planta', q[0], q[1]); });
  P('si_sofa', 181, 62.6); P('si_sofa', 194, 62.6, 1);
  P('si_letrero', 185.5, 69.8, 7, { decor: true });
  // tirables: bicis en la ciclovía y en el Paseo, carritos de la ambulante
  [[120, 46.8, 0], [138, 46.8, 1], [101, 4.8, 2], [36, 53.2, 0]].forEach(function (q) { P('jm_bici', q[0], q[1], q[2]); });
  P('jm_carrito', 46, 65.8); P('jm_carrito', 124, 45.8);
  LABELS = [['AV. JAVIER PRADO', 12, 54.2], ['CALLE LAS BEGONIAS', 104.2, 10, 1], ['AV. CAMINO REAL', 113, 45.2], ['PASEO BEGONIAS', 96, 17.8, 0, 1],
    ['BOSQUE EL OLIVAR', 147.5, 26, 0, 1], ['PLAZA ARONA', 34.8, 51.6, 0, 1]];

  for (var li = 0; li < LOTS.length; li++) { var L0 = LOTS[li]; for (r = L0.r0; r <= L0.r1; r++) for (c = L0.c0; c <= L0.c1; c++) { grid[r][c] = 'L'; lotAt[r][c] = li; } }
  (function () {   // semilla, cara visible y vecinos (como world.js)
    function seedOf(id) { var h = 2166136261; for (var i = 0; i < id.length; i++) { h ^= id.charCodeAt(i); h = Math.imul(h, 16777619); } return (h >>> 0) % 10000; }
    for (var i = 0; i < LOTS.length; i++) {
      var f = LOTS[i]; f.seed = seedOf(f.id); f.face = Math.min(f.face || (f.r1 - f.r0 + 1), f.r1 - f.r0 + 1); f.nbW = -1; f.nbE = -1; f.damage = 0; f.roof = []; f.front = [];
      for (var j = 0; j < LOTS.length; j++) { var g = LOTS[j]; if (g === f || g.r1 !== f.r1) continue; if (g.c1 === f.c0 - 1) f.nbW = g.floors; if (g.c0 === f.c1 + 1) f.nbE = g.floors; }
    }
  })();
  var MAP = grid.map(function (rw) { return rw.join(''); });
  var START_HOME = { x: CHECKPOINTS[0].x, y: CHECKPOINTS[0].y }, START = { x: START_HOME.x, y: START_HOME.y };
  // el corral sellado de los perritos de Costa Verde y el heladero (perros.js): una esquina del Paseo que no se pisa
  var CQ = rect(57, 2, 63, 4);
  fill(CQ.c0, CQ.r0, CQ.c1, CQ.r1, 'v');
  var CORRAL = { x0: (CQ.c0 + 0.5) * T, y0: (CQ.r0 + 0.5) * T, x1: (CQ.c1 + 0.5) * T, y1: (CQ.r1 + 0.5) * T };
  var HELADERO_PATH = [[[CORRAL.x0 + 8, CORRAL.y0 + 16], [CORRAL.x1 - 8, CORRAL.y0 + 16]]];
  var DOG_ZONES = [{ id: 'corral', x0: CORRAL.x0 + 8, y0: CORRAL.y0 + 8, x1: CORRAL.x1 - 8, y1: CORRAL.y1 - 8 }];
  MAP = grid.map(function (rw) { return rw.join(''); });

  /* ---------------- Suelo ---------------- */
  function nVar(name) { var o = ACH.sprites && ACH.sprites.tiles && ACH.sprites.tiles[name]; return Array.isArray(o) ? Math.max(1, o.length) : 1; }
  function V(name, h) { return ['jm_' + name, h % nVar('jm_' + name)]; }
  function S(name, h) { return ['si_' + name, h % nVar('si_' + name)]; }
  function gs(q) { return q === 'g' || q === 'y' || q === 'Y' || q === 'c'; }
  function groundTile(cc, rr, h) {
    switch (grid[rr][cc]) {
      case 'V': { var rw = grid[rr];
        if (rr + 1 < ROWS && gs(grid[rr + 1][cc])) return S('veredaS', h); if (rr > 0 && gs(grid[rr - 1][cc])) return S('veredaN', h);
        if (cc + 1 < COLS && gs(rw[cc + 1])) return S('veredaE', h); if (cc > 0 && gs(rw[cc - 1])) return S('veredaW', h); return S('vereda', h); }
      case 'g': return S('pista', h);
      case 'y': return ['jm_raya', cc % 2 ? 1 : 0];
      case 'Y': return ['jm_rayaV', rr % 2 ? 1 : 0];
      case 'c': return S('ciclovia', cc % 4);
      case 'p': return (h % 31 === 0) ? V('pastoFlor', h >>> 5) : S('berma', h >>> 3);
      case 'a': return S('plaza', (cc + rr) % 2 + ((h >>> 4) % 2) * 2);
      case 'v': return S('sendero', h);
      case 'o': return S('olivar', h >>> 2);
      case 'w': return S('agua', (h >>> 3) % 4);
      case 'X': return S('reja', h);
      case 'O': return S('obras', rr % 2);
      case 't': return S('tierra', h);
      case 'f': return S('fairway', (cc >> 1) % 2 * 2 + (h % 2));
      case 'r': return S('rough', h);
      case 'k': return S('bunker', h);
      case 'n': return S('green', h);
      case 'I': return S('muro', h);
      case 'm': return S('marmol', (cc + rr) % 2 * 2 + (h % 2));
      case 'e': return S('ascensor', cc % 2);
      case 'H': return S('azotea', h);
      case 'Q': return S('parapeto', h);
      case 'Z': return S('vacio', h);
      case 'T': return S('zanjon', cc === 4 ? 1 : (cc === 0 || cc === 8 ? 2 : 0) + (rr % 3 === 0 && cc !== 4 ? 1 : 0) * 0);
      default: return V('techo', h);
    }
  }
  function label(g, txt, x, y, vert, big) {
    if (!M.label) return;
    var w = Math.min(420, (M.measure ? M.measure(txt) : txt.length * 4) + 10), c2 = M.mk(w, 9); M.label(c2.getContext('2d'), txt, w, 9, '#f3efe2', 0);
    if (vert) { g.save(); g.translate(x, y); g.rotate(Math.PI / 2); g.drawImage(c2, 0, 0); g.restore(); }
    else g.drawImage(c2, Math.round(x - (big ? w / 2 : 0)), Math.round(y));
  }
  function bakeExtra(g) {
    // la ciudad, 30 pisos más abajo, alrededor del helipuerto (lo pinta arte.js: torres, calles, el Golf y la garúa)
    if (M.vistaAerea) { try { M.vistaAerea(g, 0, 0, 57 * T, 21 * T, rect(5, 2, 51, 17), T); } catch (e) { console.warn('[ACHORADO si] vista aérea', e); } }
    // el helipuerto pintado: círculo amarillo, la H, el borde de luces y el peso máximo
    var hp = REG.helipad, hx = (hp.c0 + hp.c1 + 1) / 2 * T, hy = (hp.r0 + hp.r1 + 1) / 2 * T, hr = 66;
    g.fillStyle = '#3a3c44'; g.beginPath(); g.arc(hx, hy, hr + 8, 0, 6.283); g.fill();
    g.strokeStyle = '#e8c22a'; g.lineWidth = 5; g.beginPath(); g.arc(hx, hy, hr, 0, 6.283); g.stroke();
    g.strokeStyle = '#f3efe2'; g.lineWidth = 2; g.beginPath(); g.arc(hx, hy, hr - 8, 0, 6.283); g.stroke();
    g.fillStyle = '#f3efe2'; g.fillRect(hx - 22, hy - 30, 9, 60); g.fillRect(hx + 13, hy - 30, 9, 60); g.fillRect(hx - 13, hy - 4, 26, 8);
    for (var a = 0; a < 16; a++) { var aa = a / 16 * 6.283; g.fillStyle = a % 2 ? '#8ae06a' : '#f3efe2'; g.fillRect(Math.round(hx + Math.cos(aa) * (hr + 4)) - 1, Math.round(hy + Math.sin(aa) * (hr + 4)) - 1, 3, 3); }
    g.fillStyle = '#e8c22a'; g.font = 'bold 8px monospace'; g.textAlign = 'center'; g.fillText('5t', hx + 46, hy - 40); g.textAlign = 'start';
    // la Javier Prado: el carril del Corredor Rojo junto a la berma («SOLO BUS»), las barandas del puente sobre el Zanjón
    g.fillStyle = 'rgba(176,40,40,.28)'; g.fillRect(9 * T, 58 * T, 95 * T, T); g.fillRect(9 * T, 61 * T, 95 * T, T);
    g.fillStyle = 'rgba(243,239,226,.75)'; g.font = 'bold 7px monospace';
    for (var bxx = 20; bxx < 100; bxx += 24) { g.fillText('SOLO BUS', bxx * T, 58 * T + 11); g.fillText('SOLO BUS', bxx * T + 120, 61 * T + 11); }
    [53, 66].forEach(function (rr) { g.fillStyle = '#1c1a22'; g.fillRect(0, rr * T + (rr === 53 ? 10 : 0), 9 * T, 6); g.fillStyle = '#c8ccd2'; g.fillRect(0, rr * T + (rr === 53 ? 11 : 1), 9 * T, 3); for (var xx = 2; xx < 9 * T; xx += 8) { g.fillStyle = '#8a8e96'; g.fillRect(xx, rr * T + (rr === 53 ? 14 : 4), 2, 2); } });
    // la ciclovía de Camino Real: el pictograma de la bici
    g.fillStyle = 'rgba(243,239,226,.8)';
    for (var cbx = 114; cbx < 199; cbx += 9) { if (cbx >= 130 && cbx <= 132 || cbx >= 156 && cbx <= 158) continue; var x0 = cbx * T + 4, y0 = 46 * T + 4; g.fillRect(x0, y0 + 5, 3, 3); g.fillRect(x0 + 9, y0 + 5, 3, 3); g.fillRect(x0 + 3, y0 + 3, 7, 1); g.fillRect(x0 + 6, y0 + 1, 1, 3); }
    // el lobby: el logo de GRUPO LUCRO en el mármol, las puertas de los ascensores en el muro del fondo
    if (M.logoLucro) { try { M.logoLucro(g, 187.5 * T, 61 * T, 1); } catch (e2) { /* nada */ } }
    for (var ex = 184; ex <= 190; ex += 2) {
      var x1 = ex * T + 3, y1 = 52 * T + 1; g.fillStyle = '#1c1a22'; g.fillRect(x1 - 1, y1, 28, 15); g.fillStyle = '#b8bec8'; g.fillRect(x1, y1 + 1, 12, 14); g.fillRect(x1 + 14, y1 + 1, 12, 14);
      g.fillStyle = '#e8ecf2'; g.fillRect(x1, y1 + 1, 2, 14); g.fillStyle = '#ffb020'; g.fillRect(x1 + 12, y1 + 2, 2, 2);
    }
    ZEBRAS.forEach(function (z) {
      g.fillStyle = 'rgba(236,232,220,.85)';
      if (z.v) for (var y = z.r0 * T + 3; y < (z.r1 + 1) * T - 2; y += 6) g.fillRect(z.c0 * T + 2, y, (z.c1 - z.c0 + 1) * T - 4, 3);
      else for (var x = z.c0 * T + 3; x < (z.c1 + 1) * T - 2; x += 6) g.fillRect(x, z.r0 * T + 2, 3, (z.r1 - z.r0 + 1) * T - 4);
    });
    LABELS.forEach(function (L) { label(g, L[0], L[1] * T, L[2] * T, !!L[3], !!L[4]); });
  }

  /* ---------------- Props ---------------- */
  var props = [], poles = { N: [], S: [] }, looseDecor = [], dynSolids = [], decals = [], decor = [];
  var BREAK = {
    si_cajero: { cls: 'junk', hp: 3, h: 16, loot: null, mat: 'metal', hitSfx: 'prop.hit.metal', breakSfx: 'prop.break.cart', noise: 70, plata: true },
    jm_tacho: { cls: 'trash', hp: 2, h: 14 },
    si_mesaCafe: { cls: 'junk', hp: 2, h: 14, loot: null, mat: 'wood', hitSfx: 'prop.hit.wood', breakSfx: 'prop.break.cart', noise: 40 },
    si_cono: { cls: 'junk', hp: 1, h: 10, loot: null, mat: 'wood', hitSfx: 'prop.hit.wood', breakSfx: 'prop.break.cart', noise: 20 }
  };
  function ensureBreakables() {
    var I = ACH.inter; if (!I || !I.KINDS) return;
    for (var k in BREAK) if (!I.KINDS[k]) I.KINDS[k] = BREAK[k];
    if (!ensureBreakables.hooked) {
      ensureBreakables.hooked = true;
      (ACH.propHooks = Array.isArray(ACH.propHooks) ? ACH.propHooks : []).push(function (G, pr, info) {
        if (!pr || !pr.jm || !info || !info.broke || !BREAK[pr.k] || pr._jmLoot) return false;
        if (!ACH.world || ACH.world.id !== ID) return false;
        pr._jmLoot = true;
        var items = BREAK[pr.k].plata ? [{ id: 'sencillo', n: 2 + Math.floor(Math.random() * 3) }] : [{ id: 'sencillo', n: 1 + Math.floor(Math.random() * 2) }];
        try { if (ACH.inv && ACH.inv.drop) ACH.inv.drop(pr.x, pr.y + 4, items, true); } catch (e) { /* nada */ }
        return false;
      });
    }
  }
  var buildMs = 0;
  function buildProps() {
    var t0 = (window.performance || Date).now();
    try { if (M.art && M.art.ensure) M.art.ensure(); } catch (e) { console.warn('[ACHORADO si] arte', e); }
    ensureBreakables();
    props.length = 0;
    for (var n = 0; n < PROPS.length; n++) {
      var p = PROPS[n], k = p.k, v = p.v || 0;
      var spr = ACH.gfx.prop(k, v, p.dir || 'E', null);
      var x = Math.round(p.c * T), y = Math.round(p.r * T);
      var fw = p.decor ? 0 : (typeof spr.fw === 'number' ? spr.fw : 0), fh = p.decor ? 0 : (typeof spr.fh === 'number' ? spr.fh : 0);
      var bp = { k: k, v: v, dir: p.dir || 'E', x: x, y: y, fw: fw, fh: fh, tall: !!spr.tall, tree: /ficus|molle|olivo|tipa|palmera/.test(k),
        x0: x - fw / 2, x1: x + fw / 2, y0: y - fh, y1: y, cob: false, fade: 1, fb: null, lift: 0, sortDy: 0, jm: true };
      if (spr.top) bp.top = { x: x + spr.top.x, y: y + spr.top.y };
      props.push(bp);
    }
    buildMs = Math.round((window.performance || Date).now() - t0);
  }

  /* ---------------- Colisión ---------------- */
  function tileAt(cc, rr) { if (cc < 0 || rr < 0 || cc >= COLS || rr >= ROWS) return null; return grid[rr][cc]; }
  function isSolidTile(cc, rr) { var ch = tileAt(cc, rr); return ch === null || !!SOLID[ch]; }
  var routeMode = false;
  function circleRect(x, y, rad, x0, y0, x1, y1) { var cx = x < x0 ? x0 : (x > x1 ? x1 : x), cy = y < y0 ? y0 : (y > y1 ? y1 : y), dx = x - cx, dy = y - cy; return dx * dx + dy * dy < rad * rad; }
  function collideCircle(x, y, rad) {
    var c0 = Math.floor((x - rad) / T), c1 = Math.floor((x + rad) / T), r0 = Math.floor((y - rad) / T), r1 = Math.floor((y + rad) / T), n, p;
    for (var rr = r0; rr <= r1; rr++) for (var cc = c0; cc <= c1; cc++) if (isSolidTile(cc, rr) && circleRect(x, y, rad, cc * T, rr * T, cc * T + T, rr * T + T)) return true;
    var PC = ACH.cerca(props, x, y, rad); for (n = 0; n < PC.length; n++) { p = PC[n]; if (p.fw > 0 && p.fh > 0 && circleRect(x, y, rad, p.x0, p.y0, p.x1, p.y1)) return true; }
    for (n = 0; n < dynSolids.length; n++) { p = dynSolids[n]; if (p && !p.off && !(routeMode && p.jmGate) && circleRect(x, y, rad, p.x0, p.y0, p.x1, p.y1)) return true; }
    return false;
  }
  function moveCircle(ent, dx, dy, rad) {
    var hit = false;
    if (dx !== 0) { if (!collideCircle(ent.x + dx, ent.y, rad)) ent.x += dx; else hit = true; }
    if (dy !== 0) { if (!collideCircle(ent.x, ent.y + dy, rad)) ent.y += dy; else hit = true; }
    return hit;
  }
  function pointBlocked(x, y) {
    if (isSolidTile(Math.floor(x / T), Math.floor(y / T))) return true;
    for (var n = 0, PC = ACH.cerca(props, x, y, 0); n < PC.length; n++) { var p = PC[n]; if (p.fw > 0 && x >= p.x0 && x <= p.x1 && y >= p.y0 && y <= p.y1) return true; }
    return false;
  }
  function propAt(x, y) { for (var n = 0, PC = ACH.cerca(props, x, y, 0); n < PC.length; n++) { var p = PC[n]; if (p.fw > 0 && x >= p.x0 && x <= p.x1 && y >= p.y0 && y <= p.y1) return p; } return null; }
  function los(x0, y0, x1, y1) {
    var dx = x1 - x0, dy = y1 - y0, d = Math.sqrt(dx * dx + dy * dy), n = Math.ceil(d / 6);
    for (var k = 1; k < n; k++) {
      var t = k / n, qx = x0 + dx * t, qy = y0 + dy * t, ch = tileAt(Math.floor(qx / T), Math.floor(qy / T));
      if (LOW[ch]) continue;
      if (pointBlocked(qx, qy)) return false;
    }
    return true;
  }
  function inExitZone() { return false; }
  function inExit() { if (ACH.world && ACH.world._forceExit) { ACH.world._forceExit = false; return true; } return false; }
  function inArena(x, y) { return !!ARENA && x >= ARENA.x0 && x < ARENA.x1 && y >= ARENA.y0 && y < ARENA.y1; }
  function tramoAt(x, y) {
    var cc = Math.floor(x / T), rr = Math.floor(y / T);
    if (inR(cc, rr, REG.helipuerto)) return 'helipuerto';
    if (inR(cc, rr, REG.lobby) || inR(cc, rr, REG.plazaLucro)) return 'lobby';
    if (inR(cc, rr, REG.golf)) return 'golf';
    if (inR(cc, rr, REG.caminoreal)) return 'caminoreal';
    if (inR(cc, rr, REG.huaca)) return 'huaca';
    if (inR(cc, rr, REG.olivar)) return 'olivar';
    if (inR(cc, rr, REG.plaza)) return 'plaza';
    if (inR(cc, rr, REG.begonias)) return 'begonias';
    return 'javierprado';
  }
  function zona(x, y) { return tramoAt(x, y); }
  // el avance: la Javier Prado y Las Begonias (0–0.35), El Olivar (–0.55), Camino Real y el Golf (–0.8), el lobby (–0.92), el helipuerto (1)
  function progress(p) {
    var t = tramoAt(p.x, p.y), cc = p.x / T;
    if (t === 'helipuerto') return 1;
    if (t === 'lobby') return 0.92;
    if (t === 'golf') return 0.72 + 0.08 * Math.max(0, Math.min(1, (cc - 112) / 60));
    if (t === 'caminoreal') return 0.66;
    if (t === 'olivar' || t === 'huaca') return 0.4 + 0.2 * Math.max(0, Math.min(1, (cc - 126) / 43));
    if (t === 'begonias' || t === 'plaza') return 0.25 + 0.1 * Math.max(0, Math.min(1, (54 * T - p.y) / (50 * T)));
    return Math.max(0, Math.min(0.25, 0.25 * cc / 104));
  }
  function respawnOk(ch) { return ch === 'V' || ch === 'g' || ch === 'y' || ch === 'Y' || ch === 'c' || ch === 'p' || ch === 'a' || ch === 'v' || ch === 'o' || ch === 't' || ch === 'f' || ch === 'r' || ch === 'n' || ch === 'k' || ch === 'm' || ch === 'H'; }
  function isStairs() { return false; }

  /* ---------------- Debug: ruta y spawns ---------------- */
  function bfs(a, b, R) {
    routeMode = true;
    try {
      var S4 = 4, gw = Math.ceil(COLS * T / S4), gh = Math.ceil(ROWS * T / S4);
      var prev = new Int32Array(gw * gh).fill(-1), q = new Int32Array(gw * gh), free = new Int8Array(gw * gh), seen = new Uint8Array(gw * gh);
      var ok = function (ix, iy) { var id = iy * gw + ix, v = free[id]; if (v) return v === 1; var bl = collideCircle(ix * S4 + S4 / 2, iy * S4 + S4 / 2, R); free[id] = bl ? 2 : 1; return !bl; };
      var sx = Math.floor(a.x / S4), sy = Math.floor(a.y / S4), gx = Math.floor(b.x / S4), gy = Math.floor(b.y / S4), head = 0, tail = 0, goal = -1;
      if (!ok(sx, sy)) return { ok: false, steps: 0, why: 'inicio bloqueado' };
      seen[sy * gw + sx] = 1; q[tail++] = sy * gw + sx;
      var nb = [[1, 0], [-1, 0], [0, 1], [0, -1]];
      while (head < tail) {
        var id = q[head++], ix = id % gw, iy = (id - ix) / gw;
        if (Math.abs(ix - gx) <= 2 && Math.abs(iy - gy) <= 2) { goal = id; break; }
        for (var k = 0; k < 4; k++) {
          var nx = ix + nb[k][0], ny = iy + nb[k][1];
          if (nx < 0 || ny < 0 || nx >= gw || ny >= gh) continue;
          var nid = ny * gw + nx; if (seen[nid] || !ok(nx, ny)) continue;
          seen[nid] = 1; prev[nid] = id; q[tail++] = nid;
        }
      }
      if (goal < 0) return { ok: false, steps: 0, explored: tail };
      var steps = 0, via = {}, order = [];
      for (var cur = goal; prev[cur] >= 0; cur = prev[cur]) { steps++; var tr = tramoAt((cur % gw) * S4, Math.floor(cur / gw) * S4); if (!via[tr]) { via[tr] = 1; order.unshift(tr); } }
      return { ok: true, steps: steps, px: steps * S4, pasaPor: order };
    } finally { routeMode = false; }
  }
  // a pie hasta el ascensor; al helipuerto se sube en ascensor (extras.js), y ahí se revisa aparte
  var ROUTE = ['jp', 'plazaArona', 'begoniasCruce', 'begonias', 'paseo', 'valeria', 'abtao', 'olivarOeste', 'olivar', 'prensa', 'julian', 'laguna', 'olivarEste',
    'huaca', 'eusebio', 'olivarSur', 'caminoreal', 'golfPuerta', 'carmela', 'golf', 'green', 'golfEste', 'plaza', 'lobbyPuerta', 'lobby', 'ascensor'];
  function routeCheck(Rarg) {
    var R = Rarg || (ACH.ent && ACH.ent.CFG.radius) || 5, out = { ok: true, tramos: [] }, prevPl = START_HOME;
    ROUTE.forEach(function (k) { var r1 = bfs(prevPl, PLACES[k], R); out.tramos.push({ a: k, ok: r1.ok, px: r1.px }); if (!r1.ok) out.ok = false; prevPl = PLACES[k]; });
    var rt = bfs(PLACES.azotea, PLACES.jefe, R); out.tramos.push({ a: 'azotea→jefe', ok: rt.ok, px: rt.px }); if (!rt.ok) out.ok = false;
    // los atajos que NO deben existir: de la Javier Prado al Golf sin pasar por El Olivar (las obras de Camino Real lo cierran)
    var cut = bfs(px(120, 48.5), PLACES.golfPuerta, R); out.atajoCerrado = !cut.ok; if (cut.ok) out.ok = false;
    return out;
  }
  function spawnCheck() {
    var out = [], ZR = (ACH.ent && ACH.ent.CFG.zRadius) || 5;
    function chk(what, x, y, rad) { if (collideCircle(x, y, rad)) out.push({ what: what, x: Math.round(x), y: Math.round(y) }); }
    chk('inicio', START_HOME.x, START_HOME.y, 5);
    CHECKPOINTS.forEach(function (c2) { chk('punto de control ' + c2.id, c2.x, c2.y, 5); });
    for (var pl in PLACES) chk('lugar ' + pl, PLACES[pl].x, PLACES[pl].y, 5);
    (M.zSpawns ? M.zSpawns() : []).forEach(function (s, n) { chk('zombie ' + s.type + '#' + n, s.x, s.y, ZR); });
    props.forEach(function (p, n) {
      if (!(p.fw > 0)) return;
      var c0 = Math.floor(p.x0 / T), c1 = Math.floor((p.x1 - 0.01) / T), r0 = Math.floor(p.y0 / T), r1 = Math.floor((p.y1 - 0.01) / T);
      for (var rr = r0; rr <= r1; rr++) for (var cc = c0; cc <= c1; cc++) if (isSolidTile(cc, rr)) { out.push({ what: 'prop ' + p.k + '#' + n + ' pisa sólido', x: p.x, y: p.y }); return; }
    });
    return out;
  }
  function effFace(f, res) { if (res && typeof res.face === 'number') return res.face; return Math.min(Math.max(3, f.face || 3), f.r1 - f.r0 + 1); }
  function bloodPerScreen() { return { total: 0, maxPerScreen: 0 }; }

  ACH.world = {
    T: T, COLS: COLS, ROWS: ROWS, W: COLS * T, H: ROWS * T, ROW: null, JIRONES: [], PASAJES: [],
    MAP: MAP, grid: grid, lotAt: lotAt, LOTS: LOTS, FOOT: {}, spawns: [], props: props,
    start: START, lights: [],
    over: {}, decals: decals, decor: decor, poles: poles, dogSpawns: [], birdSpawns: function () { return [{ x: 140 * T, y: 18 * T, z: 0, pole: false }, { x: 160 * T, y: 30 * T, z: 0, pole: false }, { x: 96 * T, y: 10 * T, z: 0, pole: false }]; },
    tileAt: tileAt, isSolidTile: isSolidTile, buildProps: buildProps, groundTile: groundTile,
    collideCircle: collideCircle, moveCircle: moveCircle, los: los, inExit: inExit,
    routeCheck: routeCheck, spawnCheck: spawnCheck, SOCIAL: null, lotsBaked: [], cables: [], effFace: effFace,
    bloodPerScreen: bloodPerScreen, propAt: propAt, catSpawns: [{ x: 163 * T, y: 30 * T, mode: 'sleep' }, { x: 175 * T, y: 24 * T, mode: 'sit' }],
    FOOD_CARTS: {}, foodCarts: [], hiddenLoot: [{ id: 'curitas', x: 91 * T, y: 19 * T, p: 1 }, { id: 'gaseosa', x: 165 * T, y: 42 * T, p: 0.8 }, { id: 'sencillo', x: 198 * T, y: 26 * T, p: 1 }],
    looseDecor: looseDecor,
    level: ID, D: function () { return 0; }, water: [], inWater: function () { return null; }, dynSolids: dynSolids, places: PLACES, doors: {},
    vendors: [], checkpoint: CHECKPOINTS[1], startHome: START_HOME, pizza: null, inExitZone: inExitZone, rotonda: null, mercado: null,
    buildMs: function () { return buildMs; },
    cfgNoche: { atTime: 1e9, triggerX: null, kicker: 'SAN ISIDRO · CENTRO FINANCIERO' },
    terr: [], stairs: [], checkpoints: CHECKPOINTS, heladeroPath: HELADERO_PATH, dogZones: DOG_ZONES, vista: null, quebrada: null, larco: null,
    tramos: [], vendorSpots: VENDOR_SPOTS, goals: [], ballSpots: [], shops: [], rooms: [], roomAt: function () { return null; },
    tramoAt: tramoAt, terraceAt: function () { return null; }, isStairs: isStairs, inLarco: function () { return false; }, respawnOk: respawnOk, progress: progress,
    bakeExtra: bakeExtra, camUp: 0,
    id: ID, sub: 1, zona: zona, arena: ARENA, inArena: inArena, regions: REG, interiors: INTERIORS, casas: INTERIORS.map(casa3d), fixLayer: function () { }, layerAt: function () { return 'abajo'; }
  };

  // para la 3D y la primera persona (iso3d.js casasBuild): la torre entera, con el lobby hueco y la puerta abierta
  function casa3d(B) {
    return { id: B.id, c0: B.c0, r0: B.r0, c1: B.c1, r1: B.r1, torre: true, techo: 'plano', puerta: 30, interior: 58, pisos: 30, muro: [64, 74, 90], dentro: [206, 196, 174], cielo: [196, 188, 170], roofY: 1, roofH: 54,
      arte: function () { var c = bakeTecho(B); if (c) c.facadeH = c.height - 54; return c; } };
  }

  /* ---------------- El techo del lobby con la FACHADA de la Torre Lucro (capa alta): se ve desde afuera y se aparta al entrar ---------------- */
  ACH.drawHooks = ACH.drawHooks || { ground: [], ysort: [], air: [], screen: [] };
  if (!Array.isArray(ACH.drawHooks.air)) ACH.drawHooks.air = [];
  INTERIORS.forEach(function (B) { B.a = 1; B.cv = null; });
  function bakeTecho(B) {
    var w = (B.c1 - B.c0 + 1) * T, h = (B.r1 - B.r0 + 1) * T;
    if (B.kind === 'lucro' && M.techoLucro) return M.techoLucro(w, h, B.door);
    return null;
  }
  function insideB(B, p) { var x0 = B.c0 * T, y0 = B.r0 * T, x1 = (B.c1 + 1) * T, y1 = (B.r1 + 1) * T; return !!(p && p.x > x0 && p.x < x1 && p.y > y0 && p.y < y1 + 4); }
  M.inside = function (id) { var G = ACH.G, p = G && G.player; for (var i = 0; i < INTERIORS.length; i++) if ((!id || INTERIORS[i].id === id) && insideB(INTERIORS[i], p)) return INTERIORS[i].id; return null; };
  if (!Array.isArray(ACH.drawHooks.ysort)) ACH.drawHooks.ysort = [];
  ACH.drawHooks.ysort.push(function (G) {
    if (!ACH.world || ACH.world.id !== ID) return [];
    var Vw = (ACH.render && ACH.render.VIEW) || { w: 480, h: 270 }, p = G.player, out = [], cam = G.cam || { x: 0, y: 0 };
    INTERIORS.forEach(function (B) {
      var want = insideB(B, p) ? 0 : 1; B.a += (want - B.a) * 0.15; if (Math.abs(want - B.a) < 0.02) B.a = want;
      if (B.a <= 0.01) return;
      var x0 = B.c0 * T, y0 = B.r0 * T, w = (B.c1 - B.c0 + 1) * T, h = (B.r1 - B.r0 + 1) * T;
      if (x0 - cam.x > Vw.w + 40 || x0 + w - cam.x < -40 || y0 - 220 - cam.y > Vw.h || y0 + h - cam.y < -40) return;
      out.push({ casa3d: true, y: y0 + h - 1, x: x0 + w / 2, draw: function (ctx, cx, cy) {
        if (!B.cv) { try { B.cv = bakeTecho(B); } catch (e) { B.cv = null; console.warn('[ACHORADO si] techo ' + B.id, e); } }
        if (!B.cv) return;
        ctx.globalAlpha = B.a; ctx.drawImage(B.cv, Math.round(x0 - cx), Math.round(y0 - (B.cv.extra || 0) - cy)); ctx.globalAlpha = 1;
      } });
    });
    return out;
  });
  if (ACH.lienzo && typeof ACH.lienzo.onRebake === 'function') { try { ACH.lienzo.onRebake(function () { INTERIORS.forEach(function (B) { B.cv = null; }); }); } catch (e) { /* nada */ } }
  try { if (ACH.px && typeof ACH.px.onMarcas === 'function') ACH.px.onMarcas(function () { INTERIORS.forEach(function (B) { B.cv = null; }); }); } catch (e2) { /* nada */ }

  /* ---------------- Sistema: puntos de control (solo suben) y la cámara de las torres ---------------- */
  function cpUpgrade(G, id) {
    var i = -1; for (var k = 0; k < CHECKPOINTS.length; k++) if (CHECKPOINTS[k].id === id) i = k;
    if (!(i > (G.jmCp | 0))) return;
    G.jmCp = i; START.x = CHECKPOINTS[i].x; START.y = CHECKPOINTS[i].y;
    if (M.toast) M.toast('Punto de control: ' + CHECKPOINTS[i].label);
    if (M.sfx) M.sfx('checkpoint', { x: G.player.x, y: G.player.y });
  }
  M.cpUpgrade = cpUpgrade;
  // en la Javier Prado la cámara sube un poco: las torres de vidrio se ven más (sin tapar a Alexander)
  function camWant(G) {
    var p = G.player; if (!p) return 0;
    var rr = p.y / T;
    if (tramoAt(p.x, p.y) === 'javierprado' && rr >= 54 && rr <= 66) return 44;
    if (tramoAt(p.x, p.y) === 'helipuerto') return Math.max(0, Math.min(80, p.y - 10 * T));   // en el helipuerto, la cámara mira al centro de la azotea (y al CEO)
    return 0;
  }
  M.register({
    name: 'mundo',
    reset: function (G) { G.jmCp = 0; START.x = START_HOME.x; START.y = START_HOME.y; if (G && G.player) { G.player.x = START.x; G.player.y = START.y; } if (ACH.world) ACH.world.camUp = 0; },
    update: function (G, dt) {
      var p = G.player; if (!p) return;
      var tc = Math.floor(p.x / T), t = tramoAt(p.x, p.y);
      if (t === 'begonias' && p.y < 22 * T) cpUpgrade(G, 'begonias');
      if (t === 'olivar') cpUpgrade(G, 'olivar');
      if (t === 'golf' && tc >= 120) cpUpgrade(G, 'golf');
      if (t === 'lobby' && p.y < 68 * T) cpUpgrade(G, 'jefe');
      var W = ACH.world; if (W && W.id === ID && G.state === 'playing') { var want = camWant(G); W.camUp = (W.camUp || 0) + (want - (W.camUp || 0)) * Math.min(1, (dt || 0.016) * 3); if (Math.abs(W.camUp - want) < 0.3) W.camUp = want; }
    }
  });
})();
