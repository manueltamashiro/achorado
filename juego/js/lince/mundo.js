/* ACHORADO — js/lince/mundo.js: el mapa de Lince (LINCE.md §3, con UN solo subnivel). Reemplaza a js/engine/world.js en lince.html;
   publica ACH.world con la MISMA forma que js/galeon/mundo.js (mismas claves), id 'lince', más:
     places{}       px de mundo (lugares con nombre)
     tramoAt(x, y)  'canada' | 'petit' | 'mercado' | 'risso' | 'arequipa' | 'muni' | 'plaza' | 'arenales' | 'cc1' | 'cc2' | 'torneo' | 'parque' |
                    'fuera'
     checkpoints[]  inicio · mercado · risso · arequipa · plaza · arenales · galeria · torneo · parque · laguna
     arenas         {plaza, torneo}: {x0, y0, x1, y1, gate:{…}, gate2:{…}} px (arena = la de la pelea en curso, la pone jefe.js)
     regions        rectángulos en tiles
   Un solo mapa de tiles con «islas» que no se tocan: la calle (de este a oeste: el borde de la Vía Expresa y la estación Canadá, la Av.
   Petit Thouars y el mercado, el Jr. Risso, la Av. Arequipa con el CC Risso, la Municipalidad y la Plaza Pedro Ruiz Gallo, la Av. Arenales
   y el CC Arenales); abajo, sobre negro, el mercado por dentro, los dos pisos del CC Arenales (galerías, patio de comidas, arcades, el
   local de torneos) y el Parque Castilla (la laguna, el vivero, la Av. César Vallejo que lo cruza, el anfiteatro). Se pasa de una a otra
   con ACH.puertas (arcade.js: puertas y escaleras).
   Orden REAL de las avenidas, de este a oeste (investigacion-lince.md): Paseo de la República (Vía Expresa) → Petit Thouars → Arequipa →
   Arenales. Distancias compactadas (no se midieron).
   Chars: # vacío · L lote · V vereda · g pista · y raya · Y raya vertical · a plaza · b banda · p pasto · v sendero · j jardinera ·
          X reja/baranda · Z el Zanjón (Vía Expresa) · B barricada · U muro del mercado · M piso del mercado · I muro del CC · C piso de galería ·
          K patio de comidas · N piso del local de torneos · q escalera · e puerta · w laguna · s sendero podotáctil · c cancha · A graderías */
(function () {
  'use strict';
  var ACH = window.ACH = window.ACH || {};
  var LN = ACH.ln = ACH.gn = ACH.pl = ACH.jm = ACH.ln || ACH.gn || ACH.jm || {};
  LN.systems = LN.systems || [];
  if (!LN.register) LN.register = function (s) { if (LN.systems.indexOf(s) < 0) LN.systems.push(s); return s; };
  var ID = 'lince';

  var T = 16, COLS = 236, ROWS = 151;
  var SOLID = { '#': 1, L: 1, X: 1, Z: 1, B: 1, U: 1, I: 1, w: 1, j: 1 };
  var LOW = { X: 1, Z: 1, B: 1, w: 1, j: 1 };   // no tapan la vista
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
  function brand(id) { return LN.brandName ? LN.brandName(id) : id; }
  function casas(c0, c1, r0, r1, wMin, wMax, archs) {
    var x = c0;
    while (x <= c1) {
      var w = Math.min(c1 - x + 1, wMin + (hs(x, r0) % (wMax - wMin + 1))); if (c1 - (x + w - 1) < wMin) w = c1 - x + 1;
      N++; lot('C' + N, x, x + w - 1, r0, r1, archs[hs(x, r1) % archs.length], { face: Math.min(5, r1 - r0 + 1), floors: 2 + hs(x, r0 + 3) % 2 }); x += w;
    }
  }
  function manzana(c0, c1, r0, r1, archs) {   // bloques de casas de 3 a 8 filas, sin dejar huecos
    var H = r1 - r0 + 1; if (H < 1) return;
    var n = Math.ceil(H / 8);
    for (var i = 0; i < n; i++) { var a = r0 + Math.floor(i * H / n), b = r0 + Math.floor((i + 1) * H / n) - 1; casas(c0, c1, a, b, 6, 11, archs); }
  }
  var BARRIO = ['jm_casa', 'jm_casaFila', 'jm_duplex', 'pl_casona', 'jm_casa', 'jm_duplex'];
  var PARQUE_ED = ['jm_bloque', 'jm_torre', 'jm_bloque', 'jm_duplex'];

  var PLACES = {}, CHECKPOINTS = [], VENDOR_SPOTS = {}, REG = {}, PROPS = [], LABELS = [], ZEBRAS = [];
  function px(cc, rr) { return { x: Math.round(cc * T), y: Math.round(rr * T) }; }
  function P(k, cc, rr, v, extra) { var o = { k: k, c: cc, r: rr, v: v || 0 }; for (var q in (extra || {})) o[q] = extra[q]; PROPS.push(o); return o; }

  /* ====================== LA CALLE (filas 0–34), de este a oeste ====================== */
  // la calle principal: vereda norte, pista de 5 con la raya al medio, vereda sur
  fill(0, 11, 224, 11, 'V'); fill(0, 12, 224, 16, 'g'); fill(0, 14, 224, 14, 'y'); fill(0, 17, 224, 17, 'V');
  // el borde de la Vía Expresa: la baranda y el Zanjón (abajo pasan los carriles y los buses)
  fill(225, 0, 225, 34, 'X'); fill(226, 0, COLS - 1, 34, 'Z');
  REG.zanjon = rect(225, 0, COLS - 1, 34);
  // las avenidas que cruzan (de norte a sur): Petit Thouars, Arequipa (con berma central) y Arenales
  function avenida(v0, g0, g1, v1, raya) {
    fill(v0, 0, v0, 10, 'V'); fill(v0, 18, v0, 34, 'V'); fill(g0, 0, g1, 34, 'g'); fill(v1, 0, v1, 10, 'V'); fill(v1, 18, v1, 34, 'V');
    if (raya !== undefined) for (var rr = 0; rr <= 34; rr++) if (rr < 11 || rr > 17) grid[rr][raya] = 'Y';
    fill(v0, 0, v1, 1, 'B'); fill(v0, 33, v1, 34, 'B');   // las cuadras de más allá, cerradas con barricadas
  }
  avenida(186, 187, 191, 192, 189);              // AV. PETIT THOUARS
  avenida(110, 111, 120, 121);                   // AV. AREQUIPA (berma con el Corredor Azul)
  fill(115, 2, 116, 10, 'j'); fill(115, 18, 116, 32, 'j');
  avenida(48, 49, 53, 54, 51);                   // AV. ARENALES
  REG.petit = rect(186, 0, 192, 34); REG.arequipa = rect(110, 0, 121, 34); REG.arenales = rect(48, 0, 54, 34);

  // ---- el inicio: la estación Canadá y la plazuela junto al Zanjón ----
  lot('CANADA', 206, 224, 0, 10, 'ln_estacion', { name: brand('canada'), face: 6 });
  casas(193, 205, 0, 10, 6, 7, ['jm_casaFila', 'jm_duplex']);
  REG.plazuela = rect(193, 18, 224, 23);
  fill(193, 18, 224, 23, 'p'); fill(193, 18, 224, 18, 'V'); fill(206, 19, 208, 23, 'v'); fill(193, 21, 224, 21, 'v');
  manzana(193, 224, 24, 34, BARRIO);
  // ---- el mercado (Av. Petit Thouars): la calle está cerrada con puestos volcados entre sus dos puertas ----
  lot('MERCADO', 152, 185, 0, 10, 'ln_mercado', { name: brand('mercado'), face: 6, doors: [(156.5 - 152) / 34, (180.5 - 152) / 34] });
  fill(166, 11, 168, 17, 'B');
  manzana(152, 185, 18, 34, BARRIO);
  // ---- el Jr. Risso: los huariques en la vereda sur ancha ----
  REG.risso = rect(122, 11, 165, 23);
  lot('RISSO', 122, 139, 0, 10, 'ln_ccrisso', { name: brand('ccrisso'), face: 6 });
  lot('HUARIQUES', 140, 151, 0, 10, 'jm_tiendas', { face: 5, floors: 2 });
  fill(122, 18, 151, 22, 'V');
  manzana(122, 151, 23, 34, BARRIO);
  // ---- la Av. Arequipa: edificios altos ----
  lot('TORRE1', 98, 109, 0, 10, 'jm_torre', { face: 5, floors: 9 });
  // ---- la Municipalidad y la Plaza Pedro Ruiz Gallo (la arena de la Caserita Mayor) ----
  REG.muni = rect(97, 11, 109, 21);
  fill(97, 18, 109, 21, 'V'); manzana(97, 109, 22, 34, BARRIO);
  lot('MUNI', 74, 95, 0, 10, 'ln_muni', { name: brand('muni'), face: 7, floors: 5 });
  lot('MUNI2', 66, 73, 0, 10, 'jm_bloque', { face: 5, floors: 4 });
  REG.plaza = rect(66, 11, 95, 30);
  fill(66, 18, 95, 30, 'a'); fill(66, 18, 95, 18, 'b'); fill(66, 30, 95, 30, 'b'); fill(80, 18, 81, 30, 'b'); fill(66, 24, 95, 24, 'b');
  [[69, 20, 77, 22], [84, 20, 92, 22], [69, 26, 77, 28], [84, 26, 92, 28]].forEach(function (q) { fill(q[0], q[1], q[2], q[3], 'p'); });
  fill(65, 18, 65, 31, 'X'); fill(96, 18, 96, 31, 'X'); fill(65, 31, 96, 31, 'X');
  manzana(65, 96, 32, 34, BARRIO);
  var ARENA_PLAZA = { x0: 66 * T, y0: 11 * T, x1: 96 * T, y1: 31 * T, gate: { x0: 96 * T, y0: 11 * T, x1: 97 * T, y1: 18 * T }, gate2: { x0: 65 * T, y0: 11 * T, x1: 66 * T, y1: 18 * T } };
  // ---- la Av. Arenales y el CC Arenales ----
  casas(55, 65, 0, 10, 5, 6, BARRIO);
  manzana(55, 64, 18, 34, BARRIO);
  lot('ARENALES', 14, 47, 0, 10, 'ln_ccarenales', { name: brand('arenales'), face: 7, floors: 4 });
  casas(0, 13, 0, 10, 6, 8, BARRIO);
  manzana(0, 47, 18, 34, BARRIO);
  fill(0, 11, 2, 17, 'B');   // el final del jirón, cerrado

  /* ====================== EL MERCADO POR DENTRO (cols 178–218, filas 46–70) ====================== */
  REG.mercado = rect(178, 46, 218, 70);
  box(178, 46, 218, 70, 'U', 'M');
  fill(180, 70, 182, 70, 'e'); fill(213, 70, 215, 70, 'e');
  var MCOL = [[180, 184], [187, 191], [194, 198], [201, 205], [208, 212]], MROW = [[50, 52], [55, 57], [60, 62]];
  var MKINDS = ['frutas', 'verduras', 'papas', 'abarrotes', 'carnes', 'pollos', 'pescado', 'flores', 'plasticos'];
  MCOL.forEach(function (cq, ci) { MROW.forEach(function (rq, ri) { N++; lot('PU' + N, cq[0], cq[1], rq[0], rq[1], 'jm_puestos', { face: 2, kind: (ci + ri) % 3 === 0 ? 'frutas' : MKINDS[(ri * 4 + ci) % MKINDS.length] }); }); });

  /* ====================== EL CC ARENALES, 1.er PISO (cols 4–74, filas 46–78) ====================== */
  REG.cc1 = rect(4, 46, 74, 78);
  box(4, 46, 74, 78, 'I', 'C');
  fill(38, 78, 40, 78, 'e');                                    // la entrada desde la Av. Arenales
  fill(38, 47, 40, 48, 'q');                                    // la escalera al 2.º piso
  fill(59, 47, 73, 66, 'K'); fill(58, 47, 58, 66, 'C');         // el patio de comidas
  var GCOL1 = [[16, 22], [25, 34], [44, 51], [54, 56]], GROW = [[49, 51], [54, 56], [59, 61], [64, 66]];
  GCOL1.forEach(function (cq, ci) { GROW.forEach(function (rq, ri) { N++; lot('L1_' + N, cq[0], cq[1], rq[0], rq[1], 'ln_local', { face: 2, kind: (ci * 4 + ri) % 6 }); }); });
  REG.arcades = rect(5, 47, 14, 66); REG.comida = rect(58, 47, 73, 66);

  /* ====================== EL CC ARENALES, 2.º PISO (cols 80–150, filas 46–78) y el local de torneos ====================== */
  REG.cc2 = rect(80, 46, 150, 78);
  box(80, 46, 150, 78, 'I', 'C');
  fill(114, 77, 116, 77, 'q');                                  // la escalera que baja
  REG.torneo = rect(81, 47, 108, 70);
  fill(109, 47, 109, 71, 'I'); fill(81, 71, 109, 71, 'I'); fill(81, 47, 108, 70, 'N');
  fill(109, 57, 109, 60, 'N');                                  // la puerta del local (la reja la pone jefe.js)
  fill(80, 57, 80, 59, 'e');                                    // la salida de emergencia, al parque
  var GCOL2 = [[112, 120], [123, 131], [134, 141], [144, 148]];
  GCOL2.forEach(function (cq, ci) { GROW.forEach(function (rq, ri) { N++; lot('L2_' + N, cq[0], cq[1], rq[0], rq[1], 'ln_local', { face: 2, kind: (ci * 3 + ri + 2) % 6 }); }); });
  var ARENA_TORNEO = { x0: 81 * T, y0: 47 * T, x1: 109 * T, y1: 71 * T, gate: { x0: 109 * T, y0: 57 * T, x1: 110 * T, y1: 61 * T } };

  /* ====================== EL PARQUE CASTILLA (filas 88–150) ====================== */
  REG.parqueIsla = rect(0, 88, 212, 150);
  manzana(0, 212, 88, 96, PARQUE_ED);
  fill(0, 97, 212, 97, 'V'); fill(0, 98, 212, 100, 'g'); fill(0, 99, 212, 99, 'y'); fill(0, 101, 212, 101, 'V');
  // la calle del oeste (donde espera la combi) y la del este (por donde se sale del CC)
  fill(1, 101, 1, 150, 'V'); fill(2, 98, 6, 150, 'g'); for (r = 102; r <= 150; r++) grid[r][4] = 'Y'; fill(7, 101, 7, 150, 'V');
  fill(191, 101, 191, 150, 'V'); fill(192, 98, 196, 150, 'g'); for (r = 102; r <= 150; r++) grid[r][194] = 'Y'; fill(197, 101, 197, 150, 'V');
  fill(0, 98, 0, 150, 'V'); manzana(198, 212, 102, 150, PARQUE_ED);
  REG.parque = rect(9, 103, 189, 145);
  fill(8, 102, 190, 102, 'X'); fill(8, 146, 190, 146, 'X'); fill(8, 102, 8, 146, 'X'); fill(190, 102, 190, 146, 'X');
  fill(9, 103, 189, 145, 'p');
  fill(8, 147, 190, 147, 'V'); fill(8, 148, 190, 150, 'g');
  // las entradas en la reja
  fill(190, 118, 190, 122, 's'); fill(8, 118, 8, 122, 's'); fill(30, 102, 32, 102, 's'); fill(160, 102, 162, 102, 's');
  // la Av. César Vallejo cruza el parque (con sus rejas y el cruce peatonal)
  fill(118, 102, 118, 146, 'V'); fill(119, 97, 122, 150, 'g'); fill(123, 102, 123, 146, 'V');
  fill(117, 102, 117, 146, 'X'); fill(124, 102, 124, 146, 'X');
  for (r = 102; r <= 146; r++) if (r < 117 || r > 123) grid[r][120] = 'Y';
  fill(117, 117, 118, 123, 's'); fill(123, 117, 124, 123, 's'); ZEBRAS.push({ c0: 119, c1: 122, r0: 117, r1: 123, v: true });
  // senderos podotáctiles: el camino principal de este a oeste y los ramales
  fill(9, 118, 116, 122, 's'); fill(125, 118, 189, 122, 's');
  fill(31, 103, 31, 117, 's'); fill(161, 103, 161, 117, 's'); fill(100, 103, 101, 145, 's'); fill(60, 123, 61, 145, 's'); fill(150, 123, 151, 145, 's');
  // la laguna (bordes de concreto) con su paseo alrededor
  REG.laguna = rect(40, 104, 82, 116);
  fill(39, 103, 83, 117, 's'); fill(41, 105, 81, 115, 'w');
  // el anfiteatro (graderías en semicírculo) y el escenario
  REG.anfiteatro = rect(16, 125, 44, 142);
  for (r = 125; r <= 142; r++) for (c = 16; c <= 44; c++) { var dx = (c - 30) / 14, dy = (r - 142) / 17, d2 = dx * dx + dy * dy; if (d2 <= 1 && d2 > 0.32) grid[r][c] = (Math.round(Math.sqrt(d2) * 12) % 2) ? 'A' : 's'; }
  fill(26, 139, 34, 142, 'a');
  // canchas y el gimnasio al aire libre
  fill(128, 126, 146, 140, 'c'); fill(127, 125, 147, 125, 's'); fill(127, 141, 147, 141, 's');
  REG.canchas = rect(127, 125, 147, 141);
  // el vivero y la biblioteca
  lot('VIVERO', 136, 156, 104, 112, 'ln_vivero', { face: 4 });
  lot('BIBLIO', 160, 182, 127, 138, 'ln_biblioteca', { face: 5, name: 'BIBLIOTECA MUNICIPAL' });

  /* ---------------- Lugares, puntos de control ---------------- */
  var S1 = px(218.5, 14.5);
  PLACES = {
    inicio: S1, baranda: px(223, 13), canada: px(214, 12.2), fermin: px(212, 19.6), plazuela: px(200, 20), petit: px(189, 14.5),
    mercadoPuertaE: px(180.5, 12.2), barricada: px(170, 14.5), mercadoE: px(214.5, 68.6), nelly: px(198, 49.6), mercadoPasillo: px(199.5, 58.5),
    mercadoCentro: px(196, 64), mercadoO: px(181.5, 68.6), mercadoPuertaO: px(156.5, 12.2),
    risso: px(150, 15), chalo: px(137, 19.8), huariques: px(130, 20.5), ccrisso: px(131, 12.2), arequipa: px(115.5, 14.5), paradero: px(115.5, 12.5),
    pamela: px(101, 19.6), muni: px(100, 14.5), plazaE: px(98, 14.5), plaza: px(88, 15), jefe1: px(80.5, 22), jefe1At: px(80.5, 20.5), plazaO: px(62, 14.5),
    arenales: px(51, 14.5), ccPuerta: px(31.5, 12.2), finJiron: px(5, 14.5),
    cc1: px(39.5, 76.2), kenji: px(29.5, 53.2), arcades: px(9, 57), comida: px(64.5, 60.5), ramen: px(63, 49.4), escalera1: px(39.5, 49.6), galeria1: px(39.5, 62),
    cc2: px(115.5, 75.6), galeria2: px(128, 69), torneoPuerta: px(111, 58.5), jefe2: px(95, 59), jefe2At: px(90, 56), salidaParque: px(82.4, 58.5),
    parque: px(194, 120), entradaParque: px(188, 120), maruja: px(184, 116.4), vivero: px(146, 114.8), avenida: px(120.5, 120), gimnasio: px(104, 112),
    laguna: px(62, 118.2), lagunaN: px(62, 103.6), anfiteatro: px(30, 138.6), juegos: px(54, 132), canchas: px(137, 133), biblioteca: px(171, 140),
    combi: px(4.4, 121.4), finParque: px(11, 120)
  };
  CHECKPOINTS = [
    { id: 'inicio', x: S1.x, y: S1.y, label: 'la estación Canadá' },
    { id: 'mercado', x: PLACES.petit.x, y: PLACES.petit.y, label: 'la Av. Petit Thouars' },
    { id: 'risso', x: PLACES.risso.x, y: PLACES.risso.y, label: 'el Jr. Risso' },
    { id: 'arequipa', x: PLACES.arequipa.x, y: PLACES.arequipa.y, label: 'la Av. Arequipa' },
    { id: 'plaza', x: PLACES.muni.x, y: PLACES.muni.y, label: 'la Municipalidad' },
    { id: 'arenales', x: PLACES.arenales.x, y: PLACES.arenales.y, label: 'la Av. Arenales' },
    { id: 'galeria', x: PLACES.cc1.x, y: PLACES.cc1.y, label: 'las galerías del CC Arenales' },
    { id: 'torneo', x: PLACES.cc2.x, y: PLACES.cc2.y, label: 'el 2.º piso del CC Arenales' },
    { id: 'parque', x: PLACES.parque.x, y: PLACES.parque.y, label: 'el Parque Castilla' },
    { id: 'laguna', x: PLACES.avenida.x, y: PLACES.avenida.y, label: 'la Av. César Vallejo' }
  ];
  VENDOR_SPOTS = { fermin: PLACES.fermin, nelly: PLACES.nelly, donchalo: PLACES.chalo, pamela: PLACES.pamela, kenji: PLACES.kenji, maruja: PLACES.maruja };

  /* ---------------- Props ---------------- */
  // el borde de la Vía Expresa: faroles altos, la paradita, la plazuela con bancas
  [[204, 11.2], [190, 11.2], [176, 11.2], [160, 11.2], [146, 11.2], [128, 11.2], [104, 11.2], [60, 11.2], [44, 11.2], [24, 11.2], [10, 11.2]].forEach(function (q) { P('jm_faroCalle', q[0], q[1]); });
  [[212, 17.8], [196, 17.8], [184, 17.8], [158, 17.8], [100, 17.8], [57, 17.8], [40, 17.8], [20, 17.8]].forEach(function (q) { P('jm_faroCalle', q[0], q[1], 1); });
  [[198, 20.4], [214, 22.6], [220, 20.4]].forEach(function (q, i) { P('jm_banca2', q[0], q[1], i % 2); });
  [[196, 23.4], [203, 19.4], [211, 23.4], [218, 23.2], [223, 19.4]].forEach(function (q, i) { P(i % 2 ? 'jm_molle' : 'jm_ficus', q[0], q[1]); });
  P('ln_letrero', 221.5, 17.6, 0, { decor: true });   // VÍA EXPRESA
  P('ln_letrero', 192.6, 10.6, 1, { decor: true });   // AV. PETIT THOUARS
  P('ln_letrero', 121.6, 10.6, 2, { decor: true });   // AV. AREQUIPA
  P('ln_letrero', 54.6, 10.6, 3, { decor: true });    // AV. ARENALES
  P('ln_letrero', 151.4, 17.6, 4, { decor: true });   // JR. RISSO
  P('ln_letrero', 109.4, 17.6, 5, { decor: true });   // AV. JUAN PARDO DE ZELA
  // la barricada de puestos volcados frente al mercado (la calle se cruza por dentro)
  [[166.8, 12.6], [167.6, 15.2], [167, 17.4]].forEach(function (q, i) { P('jm_jaba', q[0], q[1], i % 2, { decor: true }); });
  P('ln_valla', 167.5, 13.8, 0, { decor: true });
  // los carritos de mercado: se patean (arcade.js) y ruedan
  var CARTS = [[174, 15.6], [160, 13], [145, 16], [127, 13.2], [203, 66.4], [190, 54], [196, 59], [184, 64.4]];   // objetos sueltos de armas.js (looseDecor)
  // el Jr. Risso: mesitas en la vereda, el puesto de conchas negras, la cevichería, la sanguchería, la juguería
  P('ln_puestoHuarique', 126, 19.4, 0); P('ln_puestoHuarique', 133, 19.4, 1); P('ln_puestoHuarique', 143, 19.4, 2); P('ln_puestoHuarique', 148.5, 19.4, 3);
  [[127.5, 21.8], [131, 21.8], [140, 21.8], [146, 21.8], [150, 21.6]].forEach(function (q, i) { P('ln_mesita', q[0], q[1], i % 2); });
  // la Av. Arequipa: paraderos del Corredor Azul en la berma, buses azules abandonados
  P('ln_paradero', 115.5, 10.6, 0, { decor: true }); P('ln_paradero', 115.5, 19, 1, { decor: true });
  P('ln_bus', 128, 16.2, 0); P('ln_bus', 188.6, 27, 1);
  P('jm_cono', 112, 17.4); P('jm_cono', 119, 11.6);
  // la Municipalidad: el toldo, las bancas y la plaza (con barricadas de puestos volcados en los bordes)
  P('ln_toldoMuni', 103.6, 20.6, 0); P('jm_banderola', 99, 18.4, 0, { decor: true });
  [[70, 23.2], [91, 23.2], [70, 29.6], [91, 29.6]].forEach(function (q, i) { P('jm_banca2', q[0], q[1], i % 2); });
  [[67.4, 18.8], [94.6, 18.8], [67.4, 29.4], [94.6, 29.4], [80.5, 18.6]].forEach(function (q) { P('jm_farol', q[0], q[1]); });
  [[68, 25.4], [93, 25.4], [74, 30.2], [87, 30.2]].forEach(function (q, i) { P('ln_volcado', q[0], q[1], i % 2, { decor: true }); });
  // el final del jirón y el CC Arenales
  P('ln_bus', 4, 15, 2, { decor: true });
  [[12, 17.6], [36, 17.6], [46, 17.6]].forEach(function (q) { P('jm_tacho', q[0], q[1]); });
  // ---- el mercado por dentro: el puesto de comida del fondo, jabas, sacos ----
  P('ln_puestoComida', 198, 48.2, 0);
  [[186, 48.2], [210, 48.2], [216, 52], [216, 60], [179.6, 54]].forEach(function (q, i) { P('jm_jaba', q[0], q[1], i % 2); });
  [[192.4, 48.2], [204.4, 48.2]].forEach(function (q) { P('pl_sacos', q[0], q[1]); });
  // ---- el CC Arenales: arcades, el patio de comidas, vitrinas sueltas, pósters, neón ----
  [[6, 49], [6, 52], [6, 55], [6, 58], [6, 61], [6, 64], [10, 48], [13, 48]].forEach(function (q, i) { P('ln_arcade', q[0], q[1], i % 4); });
  P('ln_puestoAsia', 62.6, 47.6, 0); P('ln_puestoAsia', 69.6, 47.6, 1);
  [[62, 53], [67, 53], [72, 53], [62, 58], [67, 58], [72, 58], [62, 63], [67, 63], [72, 63]].forEach(function (q) { P('ln_mesaComida', q[0], q[1]); });
  [[12, 71], [28, 71], [50, 71], [64, 71], [20, 75.5], [58, 75.5]].forEach(function (q, i) { P('ln_vitrina', q[0], q[1], i % 4); });
  [[37, 47.4], [42, 47.4], [8, 69], [70, 69]].forEach(function (q, i) { P('ln_neon', q[0], q[1], i % 3, { decor: true }); });
  [[118, 71], [136, 71], [146, 71], [126, 75.5], [140, 75.5]].forEach(function (q, i) { P('ln_vitrina', q[0], q[1], (i + 1) % 4); });
  [[112, 47.4], [130, 47.4], [146, 47.4]].forEach(function (q, i) { P('ln_neon', q[0], q[1], (i + 1) % 3, { decor: true }); });
  [[88, 76], [96, 76], [104, 76]].forEach(function (q, i) { P('ln_arcade', q[0], q[1], (i + 2) % 4); });
  // ---- el local de torneos: pantallas grandes, mesas con máquinas, sillas gamer ----
  [[88, 47.6], [95, 47.6], [102, 47.6]].forEach(function (q, i) { P('ln_pantalla', q[0], q[1], i % 2, { decor: true }); });
  P('ln_mesaTorneo', 86, 66.2, 0); P('ln_mesaTorneo', 103, 66.2, 1);
  [[83, 51], [107, 51], [83, 64], [107, 64]].forEach(function (q, i) { P('ln_sillaGamer', q[0], q[1], i % 2); });
  P('ln_cartelTorneo', 95, 49.2, 0, { decor: true });
  // ---- el Parque Castilla ----
  P('ln_letreroParque', 186, 117.2, 0); P('ln_letreroParque', 13.4, 117.2, 0);
  P('ln_combi', 4.2, 125.4, 0);
  function grass(cc, rr) { var a = grid[Math.floor(rr)] && grid[Math.floor(rr)][Math.floor(cc)], b = grid[Math.floor(rr)] && grid[Math.floor(rr)][Math.floor(cc) + 1], u = grid[Math.floor(rr) - 1] && grid[Math.floor(rr) - 1][Math.floor(cc)]; return a === 'p' && b === 'p' && u === 'p'; }
  function tree(k, cc, rr) { if (grass(cc, rr)) P(k, cc, rr); }
  for (var tx = 12; tx < 188; tx += 9) { tree(['jm_molle', 'jm_ficus', 'jm_arbolito'][tx % 3], tx + (hs(tx, 1) % 3), 116.4); tree(['jm_ficus', 'jm_molle', 'jm_arbolito'][tx % 3], tx + 2 + (hs(tx, 2) % 3), 124.8); }
  [[14, 106], [22, 110], [92, 106], [108, 106], [130, 108], [170, 106], [182, 110], [90, 140], [112, 134], [158, 142], [176, 144], [48, 145], [14, 132], [86, 128], [110, 142], [168, 112]].forEach(function (q, i) { tree(i % 2 ? 'jm_molle' : 'jm_ficus', q[0], q[1]); });
  [[24, 117.4], [96, 117.4], [140, 117.4], [176, 117.4], [24, 123.8], [96, 123.8], [134, 123.8]].forEach(function (q, i) { P('jm_banca2', q[0], q[1], i % 2); });
  [[36, 117.4], [90, 117.4], [112, 117.4], [130, 117.4], [180, 117.4]].forEach(function (q) { P('jm_farol', q[0], q[1]); });
  [[50, 130], [56, 136], [66, 130], [72, 137]].forEach(function (q, i) { P('ln_juego', q[0], q[1], i % 3); });
  [[96, 110], [104, 108], [108, 113]].forEach(function (q, i) { P('ln_gimnasio', q[0], q[1], i % 2); });
  P('ln_escenario', 30, 141.4, 0, { decor: true });
  P('ln_arco', 129, 133.4, 0); P('ln_arco', 145.4, 133.4, 1);
  LABELS = [['JR. RISSO', 136, 12.3, 0, 1], ['AV. JUAN PARDO DE ZELA', 103.5, 15.3, 0, 1], ['PLAZA PEDRO RUIZ GALLO', 80.5, 24.15, 0, 1], ['AV. CÉSAR VALLEJO', 120.5, 108, 1, 0]];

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

  /* ---------------- Suelo ---------------- */
  function nVar(name) { var o = ACH.sprites && ACH.sprites.tiles && ACH.sprites.tiles[name]; return Array.isArray(o) ? Math.max(1, o.length) : 1; }
  function V(name, h) { return ['jm_' + name, h % nVar('jm_' + name)]; }
  function Q(name, h) { return ['ln_' + name, h % nVar('ln_' + name)]; }
  function gs(q) { return q === 'g' || q === 'y' || q === 'Y'; }
  function at(cc, rr) { return (cc < 0 || rr < 0 || cc >= COLS || rr >= ROWS) ? '#' : grid[rr][cc]; }
  var VPATH = { 31: 1, 161: 1, 100: 1, 60: 1, 150: 1 };
  function groundTile(cc, rr, h) {
    var ch = grid[rr][cc];
    switch (ch) {
      case 'V': {
        if (gs(at(cc, rr + 1))) return V('veredaS', h); if (gs(at(cc, rr - 1))) return V('veredaN', h);
        if (gs(at(cc + 1, rr))) return V('veredaE', h); if (gs(at(cc - 1, rr))) return V('veredaW', h); return V('vereda', h);
      }
      case 'g': return V('pista', h);
      case 'y': return ['jm_raya', cc % 2 ? 1 : 0];
      case 'Y': return ['jm_rayaV', rr % 2 ? 1 : 0];
      case 'a': return V('plaza', h);
      case 'b': return V('plazaBanda', cc + rr);
      case 'p': return (h % 29 === 0) ? V('pastoFlor', h >>> 5) : V('pasto', h >>> 3);
      case 'v': return V('sendero', h);
      case 'j': return V('jardinera', h);
      case 'X': return V('reja', h);
      case 'Z': return cc === 226 ? Q('zanjonBorde', rr & 3) : Q('zanjon', (cc === 229 || cc === 232) ? (rr & 1 ? 1 : 0) : (cc === 230 || cc === 231) ? 2 : 3);
      case 'B': return Q('barricada', (cc + rr) & 3);
      case 'U': return V('muroMercado', h);
      case 'M': return V('pisoMercado', h);
      case 'I': return Q(at(cc, rr + 1) === 'C' || at(cc, rr + 1) === 'K' || at(cc, rr + 1) === 'N' || at(cc, rr + 1) === 'q' ? 'muroCCfrente' : 'muroCC', h);
      case 'C': return Q('pisoCC', (cc + rr) & 3);
      case 'K': return Q('pisoComida', (cc + rr) & 1);
      case 'N': return Q('pisoNeon', cc % 7 === 3 ? 2 : rr % 6 === 2 ? 1 : (rr === 70 ? 3 : 0));
      case 'q': return Q('escalera', cc & 1);
      case 'e': return Q('puerta', at(cc - 1, rr) !== 'e' ? 0 : at(cc + 1, rr) !== 'e' ? 2 : 1);
      case 'w': {
        var n = at(cc, rr - 1) !== 'w', s = at(cc, rr + 1) !== 'w', we = at(cc - 1, rr) !== 'w', ea = at(cc + 1, rr) !== 'w';
        if (n) return Q('lagunaN', h); if (s) return Q('lagunaS', h); if (we) return Q('lagunaW', h); if (ea) return Q('lagunaE', h);
        return Q('laguna', h);
      }
      case 's': { if (rr === 120 && cc > 8 && cc < 190) return Q('podotactil', 1); if (VPATH[cc] && (rr < 118 || rr > 122)) return Q('podotactil', 2); return Q('podotactil', 0); }
      case 'c': return Q('cancha', (cc === 128 || cc === 146 || rr === 126 || rr === 140) ? 1 : (cc === 137) ? 2 : 0);
      case 'A': return Q('graderia', h);
      case 'L': return V('techo', h);
      default: return Q('vacio', 0);
    }
  }
  function label(g, txt, x, y, vert, big) {
    if (!LN.label) return;
    var w = Math.min(420, (LN.measure ? LN.measure(txt) : txt.length * 4) + 10), c2 = LN.mk(w, 9); LN.label(c2.getContext('2d'), txt, w, 9, '#f3efe2', 0);
    if (vert) { g.save(); g.translate(x + 4, y); g.rotate(Math.PI / 2); g.drawImage(c2, -w / 2, -4); g.restore(); }
    else g.drawImage(c2, Math.round(x - (big ? w / 2 : 0)), Math.round(y));
  }
  function bakeExtra(g) {
    // los cruces peatonales (cebras) sobre las avenidas y la calle
    g.fillStyle = 'rgba(236,232,220,.85)';
    [[185.4, 11], [192.2, 11], [109.4, 11], [121.2, 11], [47.4, 11], [54.2, 11]].forEach(function (q) { for (var y = 12; y <= 16; y++) for (var k = 0; k < 3; k++) g.fillRect(Math.round(q[0] * T + k * 5 + 1), y * T + 3, 3, 10); });
    for (var y2 = 117; y2 <= 123; y2++) for (var x2 = 119; x2 <= 122; x2++) { g.fillRect(x2 * T + 1, y2 * T + 4, 14, 8); }
    // sombra de las barandas del Zanjón y la línea del borde
    g.fillStyle = 'rgba(20,16,24,.25)'; g.fillRect(226 * T, 0, 6, 35 * T);
    // la pileta seca al centro de la plaza (ruedo de losas claras), sin estatua
    g.fillStyle = 'rgba(236,230,214,.55)'; g.beginPath(); g.ellipse(80.75 * T, 24.5 * T, 54, 26, 0, 0, 6.283); g.fill();
    // el agua de la laguna: reflejos
    g.fillStyle = 'rgba(200,230,240,.25)'; for (var q = 0; q < 40; q++) { var hx = hs(q, 9), hy = hs(q, 13); g.fillRect(42 * T + hx % (38 * T), 106 * T + hy % (8 * T), 6 + hx % 8, 1); }
    // sombras de los muros del CC (dentro, los locales están más oscuros arriba)
    LABELS.forEach(function (L) { label(g, L[0], L[1] * T, L[2] * T, !!L[3], !!L[4]); });
  }

  /* ---------------- Props ---------------- */
  var props = [], poles = { N: [], S: [] }, looseDecor = [], dynSolids = [], decals = [], decor = [];
  CARTS.forEach(function (q) { looseDecor.push({ id: 'ln_carrito', x: Math.round(q[0] * T), y: Math.round(q[1] * T) }); });
  var BREAK = {
    ln_mesita: { cls: 'junk', hp: 2, h: 12, loot: null, mat: 'wood', hitSfx: 'prop.hit.wood', breakSfx: 'prop.break.cart', noise: 50, comida: true },
    ln_vitrina: { cls: 'junk', hp: 2, h: 14, loot: null, mat: 'glass', hitSfx: 'prop.hit.metal', breakSfx: 'prop.break.cart', noise: 70 },
    jm_jaba: { cls: 'junk', hp: 1, h: 10, loot: null, mat: 'wood', hitSfx: 'prop.hit.wood', breakSfx: 'prop.break.cart', noise: 40, comida: true },
    ln_mesaComida: { cls: 'junk', hp: 2, h: 12, loot: null, mat: 'wood', hitSfx: 'prop.hit.wood', breakSfx: 'prop.break.cart', noise: 50, comida: true }
  };
  function ensureBreakables() {
    var I = ACH.inter; if (!I || !I.KINDS) return;
    for (var k in BREAK) if (!I.KINDS[k] || I.KINDS[k]._ln) { var d = {}; for (var q in BREAK[k]) d[q] = BREAK[k][q]; d._ln = true; I.KINDS[k] = d; }
    if (!ensureBreakables.hooked) {
      ensureBreakables.hooked = true;
      (ACH.propHooks = Array.isArray(ACH.propHooks) ? ACH.propHooks : []).push(function (G, pr, info) {
        if (!pr || !pr.jm || !info || !info.broke || !BREAK[pr.k] || pr._jmLoot) return false;
        if (!ACH.world || ACH.world.id !== ID) return false;
        pr._jmLoot = true;
        var defs = ACH.inv && ACH.inv.defs, items;
        if (BREAK[pr.k].comida && defs && defs.choclo && Math.random() < 0.35) items = [{ id: 'choclo', n: 1 }];
        else items = [{ id: 'sencillo', n: 1 + Math.floor(Math.random() * 2) }];
        try { if (ACH.inv && ACH.inv.drop) ACH.inv.drop(pr.x, pr.y + 4, items, true); } catch (e) { /* nada */ }
        return false;
      });
    }
  }
  var buildMs = 0;
  function buildProps() {
    var t0 = (window.performance || Date).now();
    try { if (LN.art && LN.art.ensure) LN.art.ensure(); } catch (e) { console.warn('[ACHORADO ln] arte', e); }
    ensureBreakables();
    props.length = 0;
    for (var n = 0; n < PROPS.length; n++) {
      var p = PROPS[n], k = p.k, v = p.v || 0;
      var spr = ACH.gfx.prop(k, v, p.dir || 'E', null);
      var x = Math.round(p.c * T), y = Math.round(p.r * T);
      var fw = p.decor ? 0 : (typeof spr.fw === 'number' ? spr.fw : 0), fh = p.decor ? 0 : (typeof spr.fh === 'number' ? spr.fh : 0);
      var bp = { k: k, v: v, dir: p.dir || 'E', x: x, y: y, fw: fw, fh: fh, tall: !!spr.tall, tree: /palmera|molle|ficus|arbolito/.test(k),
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
    var PC = ACH.cerca(props, x, y, rad); for (n = 0; n < PC.length; n++) { p = PC[n]; if (p.fw > 0 && p.fh > 0 && !(routeMode && p.k === 'ln_carrito') && circleRect(x, y, rad, p.x0, p.y0, p.x1, p.y1)) return true; }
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
    for (var k = 1; k < n; k++) { var t = k / n; if (pointBlocked(x0 + dx * t, y0 + dy * t)) return false; }
    return true;
  }
  function inExitZone() { return false; }
  function inExit() { if (ACH.world && ACH.world._forceExit) { ACH.world._forceExit = false; return true; } return false; }
  var ARENAS = { plaza: ARENA_PLAZA, torneo: ARENA_TORNEO };
  function inArena(x, y) { var A = ACH.world && ACH.world.arena; return !!A && x >= A.x0 && x < A.x1 && y >= A.y0 && y < A.y1; }
  function tramoAt(x, y) {
    var cc = Math.floor(x / T), rr = Math.floor(y / T);
    if (rr >= 88) return 'parque';
    if (inR(cc, rr, REG.torneo)) return 'torneo';
    if (inR(cc, rr, REG.cc2)) return 'cc2';
    if (inR(cc, rr, REG.cc1)) return 'cc1';
    if (inR(cc, rr, REG.mercado)) return 'mercado';
    if (rr > 40) return 'fuera';
    if (cc >= 193) return 'canada';
    if (cc >= 166) return 'petit';
    if (cc >= 122) return 'risso';
    if (cc >= 110) return 'arequipa';
    if (cc >= 97) return 'muni';
    if (cc >= 65) return 'plaza';
    return 'arenales';
  }
  var ORDEN = ['canada', 'petit', 'mercado', 'risso', 'arequipa', 'muni', 'plaza', 'arenales', 'cc1', 'cc2', 'torneo', 'parque'];
  function zona(x, y) { return tramoAt(x, y); }
  function progress(p) {
    var t = tramoAt(p.x, p.y), i = ORDEN.indexOf(t); if (i < 0) return 0;
    if (t === 'parque') return Math.min(1, (ORDEN.length - 1 + (1 - p.x / (196 * T))) / ORDEN.length);
    return i / ORDEN.length;
  }
  function respawnOk(ch) { return ch === 'V' || ch === 'g' || ch === 'a' || ch === 'M' || ch === 'C' || ch === 'K' || ch === 'p' || ch === 's'; }
  function isStairs() { return false; }
  function surfaceAt(x, y) { var ch = tileAt(Math.floor(x / T), Math.floor(y / T)); return ch === 'p' ? 'pasto' : (ch === 'v' || ch === 'c') ? 'tierra' : 'piso'; }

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
  // la ruta a pie, por islas: entre islas se pasa con ACH.puertas (puertas del mercado y del CC, escaleras, la salida al parque)
  var ROUTE = [
    { salto: null, de: 'inicio', por: ['baranda', 'canada', 'fermin', 'plazuela', 'petit', 'mercadoPuertaE'] },
    { salto: 'puerta del mercado', de: 'mercadoE', por: ['mercadoCentro', 'mercadoPasillo', 'nelly', 'mercadoO'] },
    { salto: 'puerta del mercado', de: 'mercadoPuertaO', por: ['risso', 'chalo', 'huariques', 'ccrisso', 'arequipa', 'paradero', 'muni', 'pamela', 'plazaE', 'plaza', 'jefe1', 'plazaO', 'arenales', 'ccPuerta', 'finJiron'] },
    { salto: 'puerta del CC', de: 'cc1', por: ['galeria1', 'kenji', 'arcades', 'comida', 'ramen', 'escalera1'] },
    { salto: 'escalera', de: 'cc2', por: ['galeria2', 'torneoPuerta', 'jefe2', 'salidaParque'] },
    { salto: 'salida de emergencia', de: 'parque', por: ['entradaParque', 'maruja', 'vivero', 'biblioteca', 'canchas', 'avenida', 'gimnasio', 'lagunaN', 'laguna', 'juegos', 'anfiteatro', 'finParque', 'combi'] }
  ];
  function routeCheck(Rarg) {
    var R = Rarg || (ACH.ent && ACH.ent.CFG.radius) || 5, out = { ok: true, tramos: [] };
    ROUTE.forEach(function (seg) {
      var prevPl = PLACES[seg.de];
      seg.por.forEach(function (k) { var r1 = bfs(prevPl, PLACES[k], R); out.tramos.push({ a: k, salto: seg.salto, ok: r1.ok, px: r1.px }); if (!r1.ok) out.ok = false; prevPl = PLACES[k]; });
    });
    return out;
  }
  var NOSPAWN = { combi: 1, nelly: 1, jefe1At: 1, jefe2At: 1 };
  function spawnCheck() {
    var out = [], ZR = (ACH.ent && ACH.ent.CFG.zRadius) || 5;
    function chk(what, x, y, rad) { if (collideCircle(x, y, rad)) out.push({ what: what, x: Math.round(x), y: Math.round(y) }); }
    chk('inicio', START_HOME.x, START_HOME.y, 5);
    CHECKPOINTS.forEach(function (c2) { chk('punto de control ' + c2.id, c2.x, c2.y, 5); });
    for (var pl in PLACES) if (!NOSPAWN[pl]) chk('lugar ' + pl, PLACES[pl].x, PLACES[pl].y, 5);
    (LN.zSpawns ? LN.zSpawns() : []).forEach(function (s, n) { chk('zombie ' + s.type + '#' + n, s.x, s.y, ZR); });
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
    tileAt: tileAt, isSolidTile: isSolidTile, buildProps: buildProps, groundTile: groundTile,
    collideCircle: collideCircle, moveCircle: moveCircle, los: los, inExit: inExit,
    routeCheck: routeCheck, spawnCheck: spawnCheck, SOCIAL: null, lotsBaked: [], cables: [], effFace: effFace,
    bloodPerScreen: bloodPerScreen, propAt: propAt, catSpawns: [{ x: 200 * T, y: 22.6 * T, mode: 'sleep' }, { x: 60 * T, y: 128 * T, mode: 'lick' }],
    FOOD_CARTS: {}, foodCarts: [], hiddenLoot: [{ id: 'curitas', x: 72 * T, y: 64.6 * T, p: 1 }, { id: 'gaseosa', x: 216 * T, y: 66 * T, p: 0.8 }, { id: 'curitas', x: 172 * T, y: 133 * T, p: 0.8 }],
    looseDecor: looseDecor,
    level: ID, D: function () { return 0; }, water: [], inWater: function () { return null; }, dynSolids: dynSolids, places: PLACES, doors: {},
    vendors: [], checkpoint: CHECKPOINTS[1], startHome: START_HOME, pizza: null, inExitZone: inExitZone, rotonda: null, mercado: null,
    buildMs: function () { return buildMs; },
    cfgNoche: { atTime: 1e9, triggerX: null, kicker: 'LINCE · 7:00 P.M.' },
    terr: [], stairs: [], checkpoints: CHECKPOINTS, heladeroPath: [], dogZones: [{ c0: 194, r0: 19, c1: 222, r1: 23 }, { c0: 130, r0: 104, c1: 186, r1: 116 }], vista: null, quebrada: null, larco: null,
    tramos: [], vendorSpots: VENDOR_SPOTS, goals: [], ballSpots: [], shops: [], rooms: [], roomAt: function () { return null; },
    tramoAt: tramoAt, terraceAt: function () { return null; }, isStairs: isStairs, inLarco: function () { return false; }, respawnOk: respawnOk, progress: progress,
    bakeExtra: bakeExtra, camUp: 0, surfaceAt: surfaceAt,
    id: ID, sub: 1, zona: zona, arena: ARENA_PLAZA, arenas: ARENAS, inArena: inArena, regions: REG, interiors: [], fixLayer: function () { }, layerAt: function () { return 'abajo'; },
    isWater: function (x, y) { return tileAt(Math.floor(x / T), Math.floor(y / T)) === 'w'; }
  };

  /* ---------------- Sistema: puntos de control (solo suben) ---------------- */
  function cpUpgrade(G, id) {
    var i = -1; for (var k = 0; k < CHECKPOINTS.length; k++) if (CHECKPOINTS[k].id === id) i = k;
    if (!(i > (G.jmCp | 0))) return;
    G.jmCp = i; START.x = CHECKPOINTS[i].x; START.y = CHECKPOINTS[i].y;
    if (LN.toast) LN.toast('Punto de control: ' + CHECKPOINTS[i].label);
    if (LN.sfx) LN.sfx('checkpoint', { x: G.player.x, y: G.player.y });
  }
  LN.cpUpgrade = cpUpgrade;
  LN.register({
    name: 'mundo',
    reset: function (G) { G.jmCp = 0; START.x = START_HOME.x; START.y = START_HOME.y; if (G && G.player) { G.player.x = START.x; G.player.y = START.y; } ACH.world.arena = ARENA_PLAZA; },
    update: function (G) {
      var p = G.player; if (!p) return;
      var t = tramoAt(p.x, p.y), F = LN.flag || function () { return false; }, cc = p.x / T;
      if (t === 'petit' || (t === 'canada' && cc < 196)) cpUpgrade(G, 'mercado');
      if (t === 'risso' && cc < 160) cpUpgrade(G, 'risso');
      if (t === 'arequipa') cpUpgrade(G, 'arequipa');
      if (t === 'muni') cpUpgrade(G, 'plaza');
      if (t === 'arenales' && F('caserita')) cpUpgrade(G, 'arenales');
      if (t === 'cc1') cpUpgrade(G, 'galeria');
      if (t === 'cc2') cpUpgrade(G, 'torneo');
      if (t === 'parque' && F('invicto')) { cpUpgrade(G, 'parque'); if (cc < 124) cpUpgrade(G, 'laguna'); }
    }
  });
})();
