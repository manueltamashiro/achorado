/* ACHORADO — js/galeon/mundo.js: el mapa de «El galeón» (CHORRILLOS.md §3.1). Reemplaza a js/engine/world.js en galeon.html; publica
   ACH.world con la MISMA forma que js/pueblolibre/mundo.js (mismas claves), id 'galeon', más:
     places{}       px de mundo (lugares con nombre)
     tramoAt(x, y)  'plaza' | 'malecon' | 'bajada' | 'playa' | 'muelle' | 'cubierta' | 'popa' | 'alcazar' | 'bodega' | 'bateria' |
                    'jarcia' | 'cofa' | 'mar'
     checkpoints[]  malecon · muelle · cubierta · bodega · jefes · jarcia
     arena          {x0, y0, x1, y1, gate:{…}} px: el alcázar (popa), donde pelean los jefes
     regions        rectángulos en tiles (barco, bocana, bodega, bateria, jarcia, cofa…)
     isWater(x, y)  true sobre el mar (para la cuerda y la caída)
   Un solo mapa de tiles con varias «islas» que no se tocan: la tierra (malecón, plaza, playa y muelle), el galeón fondeado en la bahía
   (cubierta, bocana y alcázar), y abajo, sobre negro, las cubiertas de adentro (bodega, batería) y la jarcia del palo mayor vista desde
   arriba. Se pasa de una a otra con ACH.puertas (barco.js): escotillas, escalas, el bote de Don Olaya.
   Orden REAL compactado (investigacion-chorrillos-nivel.md): el Malecón Grau sobre el acantilado, la Plaza Matriz de San Pedro frente a la
   parroquia, la bajada, Playa Pescadores con el muelle de pescadores y el muelle del Club Regatas; al sur el Morro Solar. El galeón es ficción.
   Chars: # vacío · L lote · V vereda · g pista · y raya · a plaza · b banda · p pasto · m malecón · X baranda · K acantilado · r bajada ·
          S arena · z orilla · w mar · P muelle · G muelle del Regatas · H Morro · h borda · d cubierta · o bocana · Q alcázar · e escotilla ·
          q escala · l escalerilla · I mamparo · B piso de la bodega · D piso de la batería · u tronera · J red de la jarcia · C cofa · A aire */
(function () {
  'use strict';
  var ACH = window.ACH = window.ACH || {};
  var GN = ACH.gn = ACH.pl = ACH.jm = ACH.gn || ACH.jm || {};
  GN.systems = GN.systems || [];
  if (!GN.register) GN.register = function (s) { if (GN.systems.indexOf(s) < 0) GN.systems.push(s); return s; };
  var ID = 'galeon';

  var T = 16, COLS = 206, ROWS = 118;
  var SOLID = { '#': 1, L: 1, X: 1, K: 1, w: 1, H: 1, h: 1, o: 1, l: 1, I: 1, u: 1, A: 1 };
  var LOW = { X: 1, h: 1, w: 1, o: 1, A: 1, l: 1 };   // no tapan la vista (baranda, borda, agua, bocana, aire)
  var grid = [], lotAt = [], r, c;
  for (r = 0; r < ROWS; r++) { var row = [], lr = []; for (c = 0; c < COLS; c++) { row.push('#'); lr.push(-1); } grid.push(row); lotAt.push(lr); }
  function fill(c0, r0, c1, r1, ch) { for (var rr = Math.max(0, r0); rr <= Math.min(ROWS - 1, r1); rr++) for (var cc = Math.max(0, c0); cc <= Math.min(COLS - 1, c1); cc++) grid[rr][cc] = ch; }
  function box(c0, r0, c1, r1, wall, floor) { fill(c0, r0, c1, r1, wall); fill(c0 + 1, r0 + 1, c1 - 1, r1 - 1, floor); }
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
  function brand(id) { return GN.brandName ? GN.brandName(id) : id; }
  function casas(c0, c1, r0, r1, wMin, wMax, archs) {
    var x = c0;
    while (x <= c1) {
      var w = Math.min(c1 - x + 1, wMin + (hs(x, r0) % (wMax - wMin + 1))); if (c1 - (x + w - 1) < wMin) w = c1 - x + 1;
      N++; lot('C' + N, x, x + w - 1, r0, r1, archs[hs(x, r1) % archs.length], { face: Math.min(5, r1 - r0 + 1) }); x += w;
    }
  }
  function manzana(c0, c1, r0, r1, archs) {
    var rr1 = r1;
    while (rr1 >= r0) {
      var rr0 = Math.max(r0, rr1 - 7);
      if (rr1 - rr0 >= 2) casas(c0, c1, rr0, rr1, 6, 11, archs);
      rr1 = rr0 - 1;
    }
  }
  var CIUDAD = ['pl_casona', 'jm_casa', 'pl_casona', 'jm_casa', 'pl_casona'];

  var PLACES = {}, CHECKPOINTS = [], VENDOR_SPOTS = {}, ARENA = null, REG = {}, PROPS = [], LABELS = [];
  function px(cc, rr) { return { x: Math.round(cc * T), y: Math.round(rr * T) }; }
  function P(k, cc, rr, v, extra) { var o = { k: k, c: cc, r: rr, v: v || 0 }; for (var q in (extra || {})) o[q] = extra[q]; PROPS.push(o); return o; }

  /* ====================== TIERRA: la plaza, el Malecón Grau, el acantilado, la bajada, la playa y los muelles ====================== */
  casas(0, 17, 0, 8, 6, 9, CIUDAD);
  lot('PARROQUIA', 18, 40, 0, 8, 'gn_iglesia', { name: brand('sanpedro'), face: 7 });
  casas(41, COLS - 1, 0, 8, 6, 10, CIUDAD);
  fill(0, 9, COLS - 1, 9, 'V'); fill(0, 10, COLS - 1, 12, 'g'); fill(0, 11, COLS - 1, 11, 'y'); fill(0, 13, COLS - 1, 13, 'V');
  // la PLAZA MATRIZ DE SAN PEDRO, frente a la parroquia: losas, bandas, cuatro jardines y la pileta al centro
  REG.plaza = rect(6, 14, 56, 25);
  fill(6, 14, 56, 25, 'a'); fill(6, 14, 56, 14, 'b'); fill(6, 25, 56, 25, 'b'); fill(6, 14, 6, 25, 'b'); fill(56, 14, 56, 25, 'b');
  fill(30, 14, 32, 25, 'b'); fill(6, 19, 56, 20, 'b');
  [[9, 16, 26, 17], [36, 16, 53, 17], [9, 22, 26, 23], [36, 22, 53, 23]].forEach(function (q) { fill(q[0], q[1], q[2], q[3], 'p'); });
  manzana(0, 4, 14, 25, CIUDAD); fill(5, 14, 5, 25, 'V'); fill(57, 14, 57, 25, 'V');
  manzana(58, COLS - 1, 14, 25, CIUDAD);
  // el Malecón Grau: vereda, la pista, el paseo con faroles y la baranda sobre el acantilado
  fill(0, 26, COLS - 1, 26, 'V'); fill(0, 27, COLS - 1, 29, 'g'); fill(0, 28, COLS - 1, 28, 'y');
  fill(0, 30, COLS - 1, 31, 'm'); fill(0, 32, COLS - 1, 32, 'X');
  REG.malecon = rect(0, 26, COLS - 1, 32);
  fill(0, 33, COLS - 1, 37, 'K');
  // la bajada a la playa (rampa en el acantilado)
  REG.bajada = rect(70, 32, 72, 37);
  fill(70, 32, 72, 37, 'r');
  // PLAYA PESCADORES y el mar
  fill(0, 38, 96, 47, 'S'); fill(0, 48, 96, 48, 'z');
  fill(97, 38, COLS - 1, 63, 'w');
  fill(0, 49, 96, 69, 'w'); fill(0, 70, 79, ROWS - 1, 'w');
  fill(80, 64, COLS - 1, 68, 'w');   // mar abierto al sur del galeón (antes era vacío negro pegado al casco)
  REG.playa = rect(0, 38, 96, 48);
  // el Club Regatas Lima (su local sobre la arena y su muelle celeste y blanco)
  lot('REGATAS', 80, 94, 38, 42, 'gn_regatas', { name: brand('regatas'), face: 4 });
  fill(86, 49, 88, 60, 'G');
  // el muelle de pescadores: el brazo y la punta en T
  fill(60, 49, 63, 68, 'P'); fill(56, 64, 67, 68, 'P');
  REG.muelle = rect(56, 49, 67, 68); REG.muelleR = rect(86, 49, 88, 60);
  // el MORRO SOLAR al sur (cerro, no se pisa)
  for (r = 52; r < ROWS; r++) { var e = 20 + Math.round(5 * Math.sin(r * 0.21) + 3 * Math.sin(r * 0.57 + 1)) + Math.min(10, Math.max(0, r - 52) >> 1); fill(0, r, e, r, 'H'); }

  /* ====================== EL GALEÓN (fondeado en la bahía): cubierta de proa, bocana, cubierta de popa, alcázar ====================== */
  var SHIP = rect(106, 44, 172, 62), MID = 53;
  REG.barco = SHIP;
  for (c = SHIP.c0; c <= SHIP.c1; c++) {
    var hw = c >= 114 ? 9 : c - 105;
    for (r = MID - hw; r <= MID + hw; r++) grid[r][c] = (r === MID - hw || r === MID + hw || c === SHIP.c0 || c === SHIP.c1) ? 'h' : 'd';
  }
  REG.cubierta = rect(106, 44, 129, 62); REG.bocana = rect(130, 45, 133, 61); REG.popa = rect(134, 44, 154, 62); REG.alcazar = rect(155, 44, 172, 62);
  fill(130, 45, 133, 61, 'o');                                   // la bocana: la escotilla grande de carga, abierta (se cruza con la cuerda)
  fill(155, 45, 155, 61, 'h'); fill(155, 51, 155, 55, 'q');      // la baranda del alcázar con su escalera (la reja)
  fill(156, 45, 171, 61, 'Q');
  fill(142, 58, 143, 59, 'e');                                   // la escotilla de la bodega
  fill(146, 45, 147, 45, 'q');                                   // la escala que sube de la batería
  grid[62][114] = 'l';                                           // la escalerilla de abordaje (babor)
  ARENA = { x0: 156 * T, y0: 45 * T, x1: 172 * T, y1: 62 * T, gate: { x0: 155 * T, y0: 51 * T, x1: 156 * T, y1: 56 * T } };

  /* ====================== ADENTRO (sobre negro): la bodega y la batería de cañones ====================== */
  REG.bodega = rect(104, 74, 150, 86);
  box(104, 74, 150, 86, 'I', 'B');
  fill(142, 75, 143, 75, 'q');                                   // la escalera de mano a la escotilla
  fill(106, 75, 107, 75, 'q');                                   // la escala a la batería
  REG.bateria = rect(104, 96, 150, 115);
  box(104, 96, 150, 108, 'I', 'D');
  fill(106, 97, 107, 97, 'q'); fill(146, 97, 147, 97, 'q');      // escalas: a la bodega (oeste) y a cubierta (este)
  var CANONES = [112, 120, 128, 136, 144];
  CANONES.forEach(function (cc) { fill(cc - 1, 108, cc + 1, 108, 'u'); });
  fill(104, 109, 150, 115, 'w');                                 // el mar por las troneras: por ahí vienen las chalanas

  /* ====================== LA JARCIA DEL PALO MAYOR (vista desde arriba) y la cofa ====================== */
  REG.jarcia = rect(162, 70, COLS - 1, 117); REG.cofa = rect(172, 71, 180, 77);
  fill(162, 70, COLS - 1, 117, 'A');
  var JC = 176;
  for (r = 78; r <= 113; r++) { var jw = 2 + Math.round((r - 78) * 7 / 35); fill(JC - jw, r, JC + jw, r, 'J'); }
  fill(165, 92, 187, 93, 'J');                                   // la verga mayor con sus marchapiés
  fill(174, 71, 178, 71, 'C'); fill(173, 72, 179, 76, 'C'); fill(174, 77, 178, 77, 'C');   // la cofa (redonda)

  /* ---------------- Lugares, puntos de control ---------------- */
  var S1 = px(6, 30.6);
  PLACES = {
    inicio: S1, combi: px(4, 28.2), plaza: px(20, 21), pileta: px(31, 23.2), fortunata: px(44, 24.6), parroquia: px(29, 12.6), mirador: px(140, 31.2),
    malecon: px(60, 30.8), bajada: px(71.5, 34.5), playa: px(50, 44), botes: px(30, 42), puestos: px(52, 39.6), losa: px(40, 44.5), regatas: px(87, 45),
    muelle: px(61.5, 52), muelleR: px(87, 56), punta: px(61.5, 63), olaya: px(64.5, 66.6),
    abordaje: px(114.5, 60.4), cubierta: px(118, 53), trinquete: px(120, 56), bocanaO: px(128.8, 53), bocanaE: px(134.9, 53),
    popa: px(140, 49), escotilla: px(142.5, 57.2), reja: px(152.5, 53), jefes: px(148, 57), jefe: px(160, 53.5), jefeAt: px(166, 50.5), jefeAt2: px(166, 57),
    canonAlcazar: px(162.5, 49.4), timon: px(167.2, 54.6), mayor: px(139, 55.6), escalaPopa: px(146.5, 47),
    bodega: px(142.5, 76.8), jaulas: px(131, 81.4), cocinero: px(131, 79.8), escalaBat: px(106.5, 76.8),
    bateria: px(107.5, 98.8), canones: px(128, 105.2), escalaCub: px(146.5, 98.8),
    jarcia: px(176, 112.4), verga: px(170, 92.5), cofa: px(176, 74.2), cofaBorde: px(179.3, 74.4)
  };
  CHECKPOINTS = [
    { id: 'malecon', x: S1.x, y: S1.y, label: 'el Malecón Grau' },
    { id: 'muelle', x: PLACES.muelle.x, y: PLACES.muelle.y, label: 'el muelle de pescadores' },
    { id: 'cubierta', x: PLACES.abordaje.x, y: PLACES.abordaje.y, label: 'la cubierta del galeón' },
    { id: 'bodega', x: PLACES.bodega.x, y: PLACES.bodega.y, label: 'la bodega del galeón' },
    { id: 'jefes', x: PLACES.jefes.x, y: PLACES.jefes.y, label: 'la cubierta de popa' },
    { id: 'jarcia', x: PLACES.jarcia.x, y: PLACES.jarcia.y, label: 'la jarcia del palo mayor' }
  ];
  VENDOR_SPOTS = { fortunata: PLACES.fortunata, olaya: PLACES.olaya, cocinerogn: PLACES.cocinero };

  /* ---------------- Props ---------------- */
  // la plaza: la pileta restaurada, bancas, faroles, palmeras y flores
  P('gn_pileta', 31, 21.6);
  [[12, 18.4], [24, 18.4], [38, 18.4], [50, 18.4], [12, 21.6], [24, 21.6], [38, 21.6], [50, 21.6]].forEach(function (q, i) { P('jm_banca2', q[0], q[1], i % 2); });
  [[7.5, 14.8], [29, 14.8], [34, 14.8], [55.5, 14.8], [7.5, 25.6], [29, 25.6], [34, 25.6], [55.5, 25.6]].forEach(function (q) { P('jm_farol', q[0], q[1]); });
  [[10, 17.6], [27, 17.6], [37, 17.6], [53, 17.6], [10, 23.8], [27, 23.8], [37, 23.8], [53, 23.8]].forEach(function (q) { P('jm_palmera', q[0], q[1]); });
  [[17, 17.4], [45, 17.4], [17, 23.4], [45, 23.4]].forEach(function (q, i) { P('jm_flores', q[0], q[1], i % 3, { decor: true }); });
  // el malecón: faroles de fierro a lo largo de la baranda, bancas mirando al mar, la combi de Don Lucho
  for (var fx = 8; fx < COLS - 2; fx += 12) P('gn_farol', fx + 0.5, 31.9);
  [[20, 31.4], [44, 31.4], [96, 31.4], [124, 31.4], [150, 31.4], [178, 31.4]].forEach(function (q, i) { P('gn_banca', q[0], q[1], i % 2); });
  P('gn_combi', 3.6, 28.6, 0, { raw: false }); P('gn_letrero', 12, 26.4, 0, { decor: true }); P('gn_letrero', 68.4, 31.8, 1, { decor: true });
  P('gn_mirador', 140, 31.9, 0, { decor: true });
  // la playa: botes varados de colores, redes, cajas de pescado, puestos de la pesca del día, sombrillas
  [[8, 44], [16, 46.2], [24, 43.4], [33, 45.8], [42, 43.8], [74, 45.6], [79, 47.2]].forEach(function (q, i) { P('gn_bote', q[0], q[1], i % 5); });
  [[12, 40.6], [38, 40.8], [66, 41]].forEach(function (q) { P('gn_red', q[0], q[1], 0, { decor: true }); });
  [[20, 40], [46, 41.2], [58, 46], [68, 44]].forEach(function (q, i) { P('gn_cajas', q[0], q[1], i % 2); });
  [[50, 39.2, 0], [56, 39.2, 1], [62, 39.2, 2]].forEach(function (q) { P('gn_puesto', q[0], q[1], q[2]); });
  P('gn_letrero', 58.6, 48.6, 2, { decor: true }); P('gn_letrero', 84.4, 48.6, 3, { decor: true });
  // los muelles: bolardos, el bote de Don Olaya amarrado, gaviotas en los pilotes
  [[60.3, 52], [63.7, 52], [60.3, 58], [63.7, 58], [56.5, 65.5], [67.5, 65.5]].forEach(function (q) { P('gn_bolardo', q[0], q[1]); });
  P('gn_boteOlaya', 69.6, 67.4, 0, { decor: true });
  [[57, 67.6], [66, 64.6]].forEach(function (q, i) { P('gn_cajas', q[0], q[1], i % 2); });
  P('gn_bolardo', 86.3, 56); P('gn_bolardo', 88.7, 56);
  // el Morro Solar al fondo: la cruz de pilones, el Cristo blanco, antenas
  P('gn_cruz', 24, 60, 0, { decor: true }); P('gn_cristo', 18, 70, 0, { decor: true }); P('gn_antena', 12, 56.5, 0, { decor: true }); P('gn_antena', 9, 64, 0, { decor: true });
  // ---- el galeón: los tres mástiles (trinquete, mayor, mesana), cañones en las bordas, barriles, cajones, cuerdas, el timón ----
  P('gn_mastil', 120, 53.4, 0); P('gn_mastil', 139, 53.4, 1); P('gn_mastil', 150, 53.4, 2);
  [[118, 45.7], [126, 45.7], [138, 45.7], [151, 45.7]].forEach(function (q) { P('gn_canon', q[0], q[1], 0); });
  [[118, 61.6], [126, 61.6], [138, 61.6], [151, 61.6]].forEach(function (q) { P('gn_canon', q[0], q[1], 1); });
  [[110.6, 51], [124, 48.4], [128, 58.6], [136, 58.4], [148, 49]].forEach(function (q, i) { P('gn_cajon', q[0], q[1], i % 2); });
  [[112, 55.6], [127, 50]].forEach(function (q) { P('gn_cuerdas', q[0], q[1], 0, { decor: true }); });
  P('gn_ancla', 108.6, 53.6, 0, { decor: true });
  P('gn_canonGiro', 162.5, 47.4, 0); P('gn_timon', 169, 53.4); P('gn_bandera', 171.2, 46, 0, { decor: true }); P('gn_cofre', 158.4, 59.4);
  P('gn_farolillo', 156.8, 46.6, 0, { decor: true }); P('gn_farolillo', 156.8, 60.4, 0, { decor: true });
  // ---- la bodega: barriles, sacos, jaulas, faroles ----
  [[110, 77], [113, 77], [116, 77], [110, 85.4], [113, 85.4], [120, 85.4], [148, 85.4], [148, 81]].forEach(function (q) { P('gn_barril', q[0], q[1]); });
  [[121, 77.4], [125, 83.6], [140, 85.2], [116, 82]].forEach(function (q, i) { P('gn_saco', q[0], q[1], i % 2); });
  P('gn_jaula', 126, 79.6, 1); P('gn_jaula', 136, 79.6, 0);   // la del medio (la del cocinero) la dibuja barco.js: se abre
  [[118, 75.6], [134, 75.6], [146, 75.6]].forEach(function (q) { P('gn_farolillo', q[0], q[1], 0, { decor: true }); });
  // ---- la batería: los cañones mirando a las troneras, balas, baldes ----
  CANONES.forEach(function (cc) { P('gn_canon', cc + 0.5, 107.4, 1); });
  [[116, 99], [124, 99], [132, 99], [140, 99]].forEach(function (q) { P('gn_balas', q[0], q[1], 0); });
  [[110, 103], [134, 102.6], [142, 103]].forEach(function (q, i) { P('gn_cajon', q[0], q[1], i % 2); });
  [[118, 97.6], [138, 97.6]].forEach(function (q) { P('gn_farolillo', q[0], q[1], 0, { decor: true }); });
  LABELS = [['MALECÓN GRAU', 30, 28.6, 0, 1], ['PLAZA MATRIZ DE SAN PEDRO', 31, 19.1, 0, 1], ['PLAYA PESCADORES', 30, 47.2, 0, 1]];

  for (var li = 0; li < LOTS.length; li++) { var L0 = LOTS[li]; for (r = L0.r0; r <= L0.r1; r++) for (c = L0.c0; c <= L0.c1; c++) { grid[r][c] = 'L'; lotAt[r][c] = li; } }
  (function () {   // semilla, cara visible y vecinos (como world.js)
    function seedOf(id) { var h = 2166136261; for (var i = 0; i < id.length; i++) { h ^= id.charCodeAt(i); h = Math.imul(h, 16777619); } return (h >>> 0) % 10000; }
    for (var i = 0; i < LOTS.length; i++) {
      var f = LOTS[i]; f.seed = seedOf(f.id); f.face = Math.min(f.face || (f.r1 - f.r0 + 1), f.r1 - f.r0 + 1); f.nbW = -1; f.nbE = -1; f.damage = 0; f.roof = []; f.front = [];
      for (var j = 0; j < LOTS.length; j++) { var g = LOTS[j]; if (g === f || g.r1 !== f.r1) continue; if (g.c1 === f.c0 - 1) f.nbW = g.floors; if (g.c0 === f.c1 + 1) f.nbE = g.floors; }
    }
  })();
  var MAP = grid.map(function (rw) { return rw.join(''); });
  // El nivel empieza A BORDO (al pie de la escalerilla, donde lo deja el bote de Don Olaya): el galeón es lo primero que se ve.
  // La tierra (malecón, plaza, playa, muelle) sigue ahí, opcional: la escalerilla «VOLVER AL MUELLE» baja, Don Olaya vuelve a subir.
  var CP_INICIO = 2;   // CHECKPOINTS[2] = 'cubierta'
  var START_HOME = { x: CHECKPOINTS[CP_INICIO].x, y: CHECKPOINTS[CP_INICIO].y }, START = { x: START_HOME.x, y: START_HOME.y };

  /* ---------------- Suelo ---------------- */
  function nVar(name) { var o = ACH.sprites && ACH.sprites.tiles && ACH.sprites.tiles[name]; return Array.isArray(o) ? Math.max(1, o.length) : 1; }
  function V(name, h) { return ['jm_' + name, h % nVar('jm_' + name)]; }
  function Q(name, h) { return ['gn_' + name, h % nVar('gn_' + name)]; }
  function gs(q) { return q === 'g' || q === 'y'; }
  function at(cc, rr) { return (cc < 0 || rr < 0 || cc >= COLS || rr >= ROWS) ? '#' : grid[rr][cc]; }
  function groundTile(cc, rr, h) {
    switch (grid[rr][cc]) {
      case 'V': { if (gs(at(cc, rr + 1))) return V('veredaS', h); if (gs(at(cc, rr - 1))) return V('veredaN', h); return V('vereda', h); }
      case 'g': return V('pista', h);
      case 'y': return ['jm_raya', cc % 2 ? 1 : 0];
      case 'a': return V('plaza', h);
      case 'b': return V('plazaBanda', cc + rr);
      case 'p': return (h % 29 === 0) ? V('pastoFlor', h >>> 5) : V('pasto', h >>> 3);
      case 'm': return Q('malecon', (cc + rr) & 3);
      case 'X': return Q('baranda', cc & 1);
      case 'K': return Q(rr === 33 ? 'acantiladoTop' : rr === 37 ? 'acantiladoPie' : 'acantilado', h);
      case 'r': return Q('rampa', cc === 70 ? 0 : cc === 72 ? 2 : 1);
      case 'S': return Q('arena', h);
      case 'z': return Q('orilla', cc & 3);
      case 'w': {
        if (at(cc, rr - 1) === 'z' || at(cc, rr - 1) === 'K') return Q('marOrilla', cc & 3);
        var nb = at(cc, rr - 1), sb = at(cc, rr + 1), wb = at(cc - 1, rr), eb = at(cc + 1, rr);
        if (nb === 'h' || sb === 'h' || wb === 'h' || eb === 'h' || nb === 'l' || nb === 'P' || sb === 'P' || wb === 'P' || eb === 'P' || nb === 'G' || wb === 'G' || eb === 'G' || nb === 'I' || nb === 'u') return Q('marEspuma', h);
        return Q('mar', h);
      }
      case 'P': return Q('muelle', (cc + rr) & 3);
      case 'G': return Q('regatas', cc - 86);
      case 'H': { var east = at(cc + 1, rr) !== 'H'; return Q(east ? 'morroBorde' : 'morro', h); }
      case 'h': return Q('borda', (at(cc, rr - 1) === 'w' || at(cc, rr - 1) === 'h') ? 0 : 1);
      case 'd': return Q('cubierta', (rr + (cc >> 2)) & 3);
      case 'o': return Q('bocana', at(cc - 1, rr) !== 'o' ? 0 : at(cc + 1, rr) !== 'o' ? 2 : 1);
      case 'Q': return Q('alcazar', (rr + (cc >> 2)) & 3);
      case 'e': return Q('escotilla', (cc & 1) + ((rr & 1) << 1));
      case 'q': return Q('escala', cc & 1);
      case 'l': return Q('escalerilla', 0);
      case 'I': return Q('mamparo', at(cc, rr + 1) === 'B' || at(cc, rr + 1) === 'D' ? 1 : 0);
      case 'B': return Q('bodega', (rr + (cc >> 2)) & 3);
      case 'D': return Q('bateria', (rr + (cc >> 2)) & 3);
      case 'u': return Q('tronera', cc & 1);
      case 'J': return Q('red', (cc + rr) & 1);
      case 'C': return Q('cofa', h);
      case 'A': return Q('aire', h);
      case 'L': return V('techo', h);
      default: return Q('vacio', 0);
    }
  }
  function label(g, txt, x, y, vert, big) {
    if (!GN.label) return;
    var w = Math.min(420, (GN.measure ? GN.measure(txt) : txt.length * 4) + 10), c2 = GN.mk(w, 9); GN.label(c2.getContext('2d'), txt, w, 9, '#f3efe2', 0);
    if (vert) { g.save(); g.translate(x, y); g.rotate(Math.PI / 2); g.drawImage(c2, 0, 0); g.restore(); }
    else g.drawImage(c2, Math.round(x - (big ? w / 2 : 0)), Math.round(y));
  }
  function bakeExtra(g) {
    // la pileta de la plaza tiene su ruedo de losas claras; la cruz de bandas ya está en el piso
    g.fillStyle = 'rgba(236,230,214,.55)'; g.beginPath(); g.ellipse(31.5 * T, 20 * T, 64, 30, 0, 0, 6.283); g.fill();
    // sombra del acantilado sobre la arena
    var gr = g.createLinearGradient(0, 38 * T, 0, 39.5 * T); gr.addColorStop(0, 'rgba(40,30,30,.35)'); gr.addColorStop(1, 'rgba(40,30,30,0)'); g.fillStyle = gr; g.fillRect(0, 38 * T, 97 * T, 1.5 * T);
    // la sombra del galeón en el agua (debajo del casco)
    g.fillStyle = 'rgba(10,30,40,.35)'; g.beginPath(); g.ellipse(140 * T, 63.2 * T, 34 * T, 1.3 * T, 0, 0, 6.283); g.fill();
    // la línea del agua en la batería: el mar por las troneras se ve oscuro
    LABELS.forEach(function (L) { label(g, L[0], L[1] * T, L[2] * T, !!L[3], !!L[4]); });
  }

  /* ---------------- Props ---------------- */
  var props = [], poles = { N: [], S: [] }, looseDecor = [], dynSolids = [], decals = [], decor = [];
  var BREAK = {
    gn_cajon: { cls: 'junk', hp: 2, h: 14, loot: null, mat: 'wood', hitSfx: 'prop.hit.wood', breakSfx: 'prop.break.cart', noise: 50 },
    gn_cajas: { cls: 'junk', hp: 1, h: 10, loot: null, mat: 'wood', hitSfx: 'prop.hit.wood', breakSfx: 'prop.break.cart', noise: 40, fruta: true },
    gn_saco: { cls: 'junk', hp: 2, h: 10, loot: null, mat: 'wood', hitSfx: 'prop.hit.wood', breakSfx: 'prop.break.cart', noise: 40 },
    gn_barril: { cls: 'junk', hp: 2, h: 14, loot: null, mat: 'wood', hitSfx: 'prop.hit.wood', breakSfx: 'prop.break.cart', noise: 60 }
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
        var defs = ACH.inv && ACH.inv.defs, items;
        if (BREAK[pr.k].fruta && defs && defs.galletaBarco && Math.random() < 0.35) items = [{ id: 'galletaBarco', n: 1 }];
        else items = [{ id: 'sencillo', n: 1 + Math.floor(Math.random() * 2) }];
        try { if (ACH.inv && ACH.inv.drop) ACH.inv.drop(pr.x, pr.y + 4, items, true); } catch (e) { /* nada */ }
        return false;
      });
    }
  }
  var buildMs = 0;
  function buildProps() {
    var t0 = (window.performance || Date).now();
    try { if (GN.art && GN.art.ensure) GN.art.ensure(); } catch (e) { console.warn('[ACHORADO gn] arte', e); }
    ensureBreakables();
    props.length = 0;
    for (var n = 0; n < PROPS.length; n++) {
      var p = PROPS[n], k = p.k, v = p.v || 0;
      var spr = ACH.gfx.prop(k, v, p.dir || 'E', null);
      var x = Math.round(p.c * T), y = Math.round(p.r * T);
      var fw = p.decor ? 0 : (typeof spr.fw === 'number' ? spr.fw : 0), fh = p.decor ? 0 : (typeof spr.fh === 'number' ? spr.fh : 0);
      var bp = { k: k, v: v, dir: p.dir || 'E', x: x, y: y, fw: fw, fh: fh, tall: !!spr.tall, tree: /palmera/.test(k),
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
    var ch = tileAt(Math.floor(x / T), Math.floor(y / T));
    if (ch === null || (SOLID[ch] && !LOW[ch])) return true;
    for (var n = 0, PC = ACH.cerca(props, x, y, 0); n < PC.length; n++) { var p = PC[n]; if (p.fw > 0 && p.tall && x >= p.x0 && x <= p.x1 && y >= p.y0 && y <= p.y1) return true; }
    return false;
  }
  function propAt(x, y) { for (var n = 0, PC = ACH.cerca(props, x, y, 0); n < PC.length; n++) { var p = PC[n]; if (p.fw > 0 && x >= p.x0 && x <= p.x1 && y >= p.y0 && y <= p.y1) return p; } return null; }
  function los(x0, y0, x1, y1) {
    var dx = x1 - x0, dy = y1 - y0, d = Math.sqrt(dx * dx + dy * dy), n = Math.ceil(d / 6);
    for (var k = 1; k < n; k++) {
      var t = k / n, qx = x0 + dx * t, qy = y0 + dy * t;
      if (pointBlocked(qx, qy)) return false;
    }
    return true;
  }
  function inExitZone() { return false; }
  function inExit() { if (ACH.world && ACH.world._forceExit) { ACH.world._forceExit = false; return true; } return false; }
  function inArena(x, y) { return !!ARENA && x >= ARENA.x0 && x < ARENA.x1 && y >= ARENA.y0 && y < ARENA.y1; }
  function tramoAt(x, y) {
    var cc = Math.floor(x / T), rr = Math.floor(y / T);
    if (inR(cc, rr, REG.cofa)) return 'cofa';
    if (inR(cc, rr, REG.jarcia)) return 'jarcia';
    if (inR(cc, rr, REG.bateria)) return 'bateria';
    if (inR(cc, rr, REG.bodega)) return 'bodega';
    if (inR(cc, rr, REG.alcazar)) return 'alcazar';
    if (inR(cc, rr, REG.popa)) return 'popa';
    if (inR(cc, rr, REG.cubierta) || inR(cc, rr, REG.bocana)) return 'cubierta';
    if (inR(cc, rr, REG.muelle) || inR(cc, rr, REG.muelleR)) return 'muelle';
    if (inR(cc, rr, REG.bajada)) return 'bajada';
    if (inR(cc, rr, REG.playa)) return 'playa';
    if (inR(cc, rr, REG.plaza) || rr < 26) return 'plaza';
    if (rr <= 32) return 'malecon';
    return 'mar';
  }
  var ORDEN = ['plaza', 'malecon', 'bajada', 'playa', 'muelle', 'cubierta', 'popa', 'bodega', 'bateria', 'alcazar', 'jarcia', 'cofa'];
  function zona(x, y) { return tramoAt(x, y); }
  function progress(p) { var i = ORDEN.indexOf(tramoAt(p.x, p.y)); return i < 0 ? 0 : i / (ORDEN.length - 1); }
  function respawnOk(ch) { return ch === 'V' || ch === 'g' || ch === 'm' || ch === 'S' || ch === 'd' || ch === 'B' || ch === 'D' || ch === 'P'; }
  function isStairs() { return false; }
  function isWater(x, y) { var ch = tileAt(Math.floor(x / T), Math.floor(y / T)); return ch === 'w' || ch === 'A'; }
  function surfaceAt(x, y) { var ch = tileAt(Math.floor(x / T), Math.floor(y / T)); return ch === 'S' || ch === 'z' ? 'arena' : (ch === 'd' || ch === 'Q' || ch === 'B' || ch === 'D' || ch === 'P' || ch === 'G' || ch === 'C') ? 'madera' : 'piso'; }

  /* ---------------- Debug: ruta y spawns ---------------- */
  function bfs(a, b, R) {
    routeMode = true;
    try {
      var S = 4, gw = Math.ceil(COLS * T / S), gh = Math.ceil(ROWS * T / S);
      var prev = new Int32Array(gw * gh).fill(-1), q = new Int32Array(gw * gh), free = new Int8Array(gw * gh), seen = new Uint8Array(gw * gh);
      var ok = function (ix, iy) { var id = iy * gw + ix, v = free[id]; if (v) return v === 1; var bl = collideCircle(ix * S + S / 2, iy * S + S / 2, R); free[id] = bl ? 2 : 1; return !bl; };
      var sx = Math.floor(a.x / S), sy = Math.floor(a.y / S), gx = Math.floor(b.x / S), gy = Math.floor(b.y / S), head = 0, tail = 0, goal = -1;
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
      for (var cur = goal; prev[cur] >= 0; cur = prev[cur]) { steps++; var tr = tramoAt((cur % gw) * S, Math.floor(cur / gw) * S); if (!via[tr]) { via[tr] = 1; order.unshift(tr); } }
      return { ok: true, steps: steps, px: steps * S, pasaPor: order };
    } finally { routeMode = false; }
  }
  // la ruta a pie por tramos: entre tramos se pasa con ACH.puertas (el bote, la cuerda, escotillas, escalas), así que cada tramo se prueba
  // por separado desde su entrada. «salto» = cómo se llega al primer lugar del tramo.
  var ROUTE = [
    { salto: null, de: 'inicio', por: ['pileta', 'fortunata', 'plaza', 'malecon', 'mirador', 'bajada', 'playa', 'botes', 'puestos', 'regatas', 'muelleR', 'muelle', 'punta', 'olaya'] },
    { salto: 'bote', de: 'abordaje', por: ['cubierta', 'trinquete', 'bocanaO'] },
    { salto: 'cuerda', de: 'bocanaE', por: ['popa', 'mayor', 'reja', 'escotilla'] },
    { salto: 'escotilla', de: 'bodega', por: ['jaulas', 'escalaBat'] },
    { salto: 'escala', de: 'bateria', por: ['canones', 'escalaCub'] },
    { salto: 'escala', de: 'escalaPopa', por: ['popa', 'reja', 'jefe', 'jefeAt', 'jefeAt2', 'canonAlcazar', 'timon', 'mayor'] },
    { salto: 'jarcia', de: 'jarcia', por: ['verga', 'cofa', 'cofaBorde'] }
  ];
  function routeCheck(Rarg) {
    var R = Rarg || (ACH.ent && ACH.ent.CFG.radius) || 5, out = { ok: true, tramos: [] };
    ROUTE.forEach(function (seg) {
      var prevPl = PLACES[seg.de];
      seg.por.forEach(function (k) { var r1 = bfs(prevPl, PLACES[k], R); out.tramos.push({ a: k, salto: seg.salto, ok: r1.ok, px: r1.px }); if (!r1.ok) out.ok = false; prevPl = PLACES[k]; });
    });
    return out;
  }
  function spawnCheck() {
    var out = [], ZR = (ACH.ent && ACH.ent.CFG.zRadius) || 5;
    function chk(what, x, y, rad) { if (collideCircle(x, y, rad)) out.push({ what: what, x: Math.round(x), y: Math.round(y) }); }
    chk('inicio', START_HOME.x, START_HOME.y, 5);
    CHECKPOINTS.forEach(function (c2) { chk('punto de control ' + c2.id, c2.x, c2.y, 5); });
    for (var pl in PLACES) if (pl !== 'cocinero' && pl !== 'combi') chk('lugar ' + pl, PLACES[pl].x, PLACES[pl].y, 5);
    (GN.zSpawns ? GN.zSpawns() : []).forEach(function (s, n) { chk('zombie ' + s.type + '#' + n, s.x, s.y, ZR); });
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
    over: {}, decals: decals, decor: decor, poles: poles, dogSpawns: [], birdSpawns: function () { return []; },
    tileAt: tileAt, isSolidTile: isSolidTile, buildProps: buildProps, groundTile: groundTile, sinMaleza: '#SzwPGhdoQeqlIBDuJCA',   // AGRESTE.md: tiles donde no nace maleza
    collideCircle: collideCircle, moveCircle: moveCircle, los: los, inExit: inExit,
    routeCheck: routeCheck, spawnCheck: spawnCheck, SOCIAL: null, lotsBaked: [], cables: [], effFace: effFace,
    bloodPerScreen: bloodPerScreen, propAt: propAt, catSpawns: [{ x: 40 * T, y: 18.6 * T, mode: 'sleep' }, { x: 64 * T, y: 67.6 * T, mode: 'lick' }],
    FOOD_CARTS: {}, foodCarts: [], hiddenLoot: [{ id: 'curitas', x: 158 * T, y: 47 * T, p: 1 }, { id: 'gaseosa', x: 26 * T, y: 39.6 * T, p: 0.8 }],
    looseDecor: looseDecor,
    level: ID, D: function () { return 0; }, water: [], inWater: function () { return null; }, dynSolids: dynSolids, places: PLACES, doors: {},
    vendors: [], checkpoint: CHECKPOINTS[1], startHome: START_HOME, pizza: null, inExitZone: inExitZone, rotonda: null, mercado: null,
    buildMs: function () { return buildMs; },
    cfgNoche: { atTime: 1e9, triggerX: null, kicker: 'CHORRILLOS · 6:00 P.M.' },
    terr: [], stairs: [], checkpoints: CHECKPOINTS, heladeroPath: [], dogZones: [{ c0: 14, r0: 41, c1: 46, r1: 46 }, { c0: 4, r0: 16, c1: 52, r1: 24 }], vista: null, quebrada: null, larco: null,
    tramos: [], vendorSpots: VENDOR_SPOTS, goals: [], ballSpots: [], shops: [], rooms: [], roomAt: function () { return null; },
    tramoAt: tramoAt, terraceAt: function () { return null; }, isStairs: isStairs, inLarco: function () { return false; }, respawnOk: respawnOk, progress: progress,
    bakeExtra: bakeExtra, camUp: 0, surfaceAt: surfaceAt,
    id: ID, sub: 1, zona: zona, arena: ARENA, inArena: inArena, regions: REG, interiors: [], fixLayer: function () { }, layerAt: function () { return 'abajo'; },
    isWater: isWater, CANONES: CANONES, MID: MID
  };

  /* ---------------- Primera persona (primera.js): qué es cada tile sólido que no es lote ----------------
     Sin esto, primera.js dibuja todo sólido como fachada de casa: el mar, la borda y el vacío se veían como casas pegadas sin entrada.
     'piso' = se ve el suelo horneado (el mar, la bocana abierta, la escalerilla, el aire de la jarcia, el acantilado visto desde arriba). */
  function planks(g, w, h, base, dark, light) {
    g.fillStyle = base; g.fillRect(0, 0, w, h);
    for (var y = 0; y < h; y += 4) { g.fillStyle = dark; g.fillRect(0, y + 3, w, 1); }
    for (var x = 0; x < w; x += 8) { g.fillStyle = dark; g.fillRect((x + (x >> 3) * 3) % w, 0, 1, h); g.fillStyle = light; g.fillRect((x + 4) % w, 1, 2, 1); }
  }
  var FP_WALLS = {
    w: 'piso', o: 'piso', l: 'piso', A: 'piso', K: 'piso',
    // la borda: baja (los ojos van a 23), se ve el mar por encima; regala con un pasamanos más oscuro
    h: { h: 11, w: 32, paint: function (g, w, h) { planks(g, w, h, '#6e4a2c', '#4a301c', '#8a6040'); g.fillStyle = '#3a2414'; g.fillRect(0, 0, w, 2); g.fillStyle = '#9a7048'; g.fillRect(0, 0, w, 1); for (var x = 2; x < w; x += 16) { g.fillStyle = '#2a1a10'; g.fillRect(x, 3, 1, 1); g.fillRect(x, 7, 1, 1); } } },
    // mamparos de la bodega y la batería
    I: { h: 40, w: 32, paint: function (g, w, h) { planks(g, w, h, '#5a3c24', '#3a2616', '#6e4c30'); g.fillStyle = '#2a1a10'; g.fillRect(0, h - 3, w, 3); g.fillRect(0, 0, w, 2); g.fillStyle = '#3a2616'; g.fillRect(15, 0, 2, h); } },
    // las troneras: mamparo con la portañola abierta y el mar afuera
    u: { h: 40, w: 32, paint: function (g, w, h) { planks(g, w, h, '#5a3c24', '#3a2616', '#6e4c30'); g.fillStyle = '#1e140c'; g.fillRect(8, 14, 16, 14); g.fillStyle = '#3e6e7c'; g.fillRect(10, 16, 12, 10); g.fillStyle = '#5a8e9a'; g.fillRect(10, 16, 12, 3); g.fillStyle = '#8a1e1a'; g.fillRect(8, 12, 16, 2); } },
    // la baranda del Malecón Grau: de fierro y baja (antes era una barricada que tapaba la bahía)
    X: { h: 10, w: 16, paint: function (g, w, h) { g.clearRect(0, 0, w, h); g.fillStyle = '#c8ccd0'; g.fillRect(0, 0, w, 2); g.fillStyle = '#9ca2a8'; g.fillRect(0, h - 2, w, 2); for (var x = 1; x < w; x += 3) { g.fillStyle = '#7a8086'; g.fillRect(x, 2, 1, h - 4); } g.fillStyle = '#5a6066'; g.fillRect(0, 0, 2, h); } },
    // el Morro Solar: roca y tierra
    H: { h: 72, w: 48, side: 0.9, paint: function (g, w, h) { g.fillStyle = '#8a7a5e'; g.fillRect(0, 0, w, h); for (var i = 0; i < 90; i++) { var x = (i * 37) % w, y = (i * 53) % h; g.fillStyle = i % 3 ? '#76684e' : '#a08e6c'; g.fillRect(x, y, 3 + i % 4, 2); } g.fillStyle = '#6a7a4a'; g.fillRect(0, 0, w, 3); } },
    // el vacío entre «islas» (bodega, batería, jarcia): un banco de niebla de panza de burro que tapa las cubiertas de adentro
    '#': { h: 64, w: 8, fog: true, paint: function (g, w, h) { g.fillStyle = '#969aa0'; g.fillRect(0, 0, w, h); } }
  };
  ACH.world.fpWalls = FP_WALLS;

  /* ---------------- Sistema: puntos de control (solo suben) ---------------- */
  function cpUpgrade(G, id) {
    var i = -1; for (var k = 0; k < CHECKPOINTS.length; k++) if (CHECKPOINTS[k].id === id) i = k;
    if (!(i > (G.jmCp | 0))) return;
    G.jmCp = i; START.x = CHECKPOINTS[i].x; START.y = CHECKPOINTS[i].y;
    if (GN.toast) GN.toast('Punto de control: ' + CHECKPOINTS[i].label);
    if (GN.sfx) GN.sfx('checkpoint', { x: G.player.x, y: G.player.y });
  }
  GN.cpUpgrade = cpUpgrade;
  GN.register({
    name: 'mundo',
    reset: function (G) { G.jmCp = CP_INICIO; START.x = START_HOME.x; START.y = START_HOME.y; if (G && G.player) { G.player.x = START.x; G.player.y = START.y; } },
    update: function (G) {
      var p = G.player; if (!p) return;
      var t = tramoAt(p.x, p.y), F = GN.flag || function () { return false; };
      if (t === 'muelle') cpUpgrade(G, 'muelle');
      if (t === 'cubierta') cpUpgrade(G, 'cubierta');
      if (t === 'bodega') cpUpgrade(G, 'bodega');
      if (t === 'popa' && F('bateria')) cpUpgrade(G, 'jefes');
      if (t === 'jarcia' && F('jefe')) cpUpgrade(G, 'jarcia');
    }
  });
})();
