/* ACHORADO — js/pueblolibre/mundo.js: los mapas de Pueblo Libre (PUEBLOLIBRE.md §3). Reemplaza a js/engine/world.js en pueblolibre.html y
   loreto.html; publica ACH.world con la MISMA forma que js/jesusmaria/mundo.js (mismas claves), id 'pueblolibre' | 'loreto', más:
     places{}       px de mundo (lugares con nombre)
     tramoAt(x, y)  sub 1: 'calle' | 'plaza' | 'iglesia' | 'sanmartin' | 'taberna' | 'bodega' | 'patio'
                    sub 2: 'avenida' | 'colegio' | 'parque' | 'loreto' | 'mercado' | 'carga'
     checkpoints[]  sub 1: inicio · iglesia · taberna · jefe  ·  sub 2: inicio · patio · parque · mercado · jefe
     arena          {x0, y0, x1, y1, gate:{…}} px: donde pelea el jefe
     interiors[]    edificios que se entran (la iglesia, la taberna, el mercado): su techo con fachada va en la capa alta y se aparta adentro
   Orden REAL compactado: los lugares existen (investigacion-pueblolibre.md); las distancias y el trazado de las calles son del juego.
   Chars: R manzana · L lote · V vereda · o vereda de adoquín · g pista · y raya · Y raya vertical · W muro del colegio · q portón · P patio ·
          D losa · p pasto · v sendero · a losa de plaza · b banda de ladrillo · X reja · j jardinera · I muro interior · n piso de piedra (iglesia) ·
          s losetas (comedor de la taberna) · k cocina · B tierra (bodega) · G ladrillo (patio de la parra) · U muro del mercado · M piso del mercado ·
          e patio de carga */
(function () {
  'use strict';
  var ACH = window.ACH = window.ACH || {};
  var PL = ACH.pl = ACH.jm = ACH.jm || {};
  PL.systems = PL.systems || [];
  if (!PL.register) PL.register = function (s) { if (PL.systems.indexOf(s) < 0) PL.systems.push(s); return s; };
  var SUB = (+window.ACH_PL_SUB === 2) ? 2 : 1, ID = SUB === 2 ? 'loreto' : 'pueblolibre';

  var T = 16, COLS = 170, ROWS = 62;
  var SOLID = { R: 1, L: 1, W: 1, X: 1, j: 1, U: 1, I: 1 };
  var LOW = { X: 1, j: 1 };
  var grid = [], lotAt = [], r, c;
  for (r = 0; r < ROWS; r++) { var row = [], lr = []; for (c = 0; c < COLS; c++) { row.push('R'); lr.push(-1); } grid.push(row); lotAt.push(lr); }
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
  function brand(id) { return PL.brandName ? PL.brandName(id) : id; }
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
  var CIUDAD = ['pl_casona', 'jm_casa', 'pl_casona', 'jm_tiendas', 'jm_casa'];

  var PLACES = {}, CHECKPOINTS = [], VENDOR_SPOTS = {}, ARENA = null, REG = {}, PROPS = [], LABELS = [], ZEBRAS = [], INTERIORS = [], PARRAS = [];
  function px(cc, rr) { return { x: Math.round(cc * T), y: Math.round(rr * T) }; }
  function P(k, cc, rr, v, extra) { var o = { k: k, c: cc, r: rr, v: v || 0 }; for (var q in (extra || {})) o[q] = extra[q]; PROPS.push(o); return o; }

  if (SUB === 1) {
    /* ====================== SUBNIVEL 1: Plaza Bolívar → Iglesia Santa María Magdalena → Jr. San Martín → Antigua Taberna Queirolo ====================== */
    // Jr. San Martín (la calle de la taberna) cruza todo el mapa por el sur
    fill(1, 52, 168, 52, 'V'); fill(1, 53, 168, 56, 'g'); fill(1, 54, 168, 54, 'y'); fill(1, 57, 168, 57, 'V');
    fill(100, 52, 142, 52, 'o');   // la vereda de adoquín de la taberna (foto)
    // la PLAZA BOLÍVAR: losas, borde y cruz de ladrillo, cuatro jardines
    REG.plaza = rect(10, 23, 60, 51);
    fill(10, 23, 60, 51, 'a'); fill(10, 23, 60, 23, 'b'); fill(10, 51, 60, 51, 'b'); fill(10, 23, 10, 51, 'b'); fill(60, 23, 60, 51, 'b');
    fill(34, 23, 36, 51, 'b'); fill(10, 36, 60, 38, 'b');
    [[13, 26, 30, 33], [40, 26, 57, 33], [13, 41, 30, 48], [40, 41, 57, 48]].forEach(function (q) { fill(q[0], q[1], q[2], q[3], 'p'); fill(q[0] + 1, q[1] + 3, q[2] - 1, q[1] + 4, 'v'); });
    // LA IGLESIA SANTA MARÍA MAGDALENA (se entra): nave única de piedra, portada al sur sobre la plaza, puerta lateral al callejón
    REG.iglesia = rect(15, 4, 39, 21);
    box(14, 3, 40, 22, 'I', 'n'); fill(26, 22, 28, 22, 'n'); fill(40, 8, 40, 10, 'n');
    INTERIORS.push({ id: 'iglesia', c0: 14, r0: 3, c1: 40, r1: 22, kind: 'iglesia' });
    // el callejón entre la iglesia y el museo (adoquín)
    fill(41, 3, 45, 22, 'o');
    lot('MUSEO', 46, 60, 4, 22, 'pl_museo', { name: brand('museo'), face: 6 });
    // manzanas: al oeste, al norte, entre la plaza y la taberna (con una calle que sube), al norte de la taberna y al sur del jirón
    manzana(1, 9, 3, 51, CIUDAD);
    fill(1, 0, 168, 2, 'R');
    manzana(61, 73, 3, 51, CIUDAD); manzana(80, 99, 3, 51, CIUDAD); manzana(101, 141, 3, 16, CIUDAD);
    fill(74, 0, 74, 51, 'V'); fill(75, 0, 78, 51, 'g'); fill(77, 0, 77, 51, 'Y'); fill(79, 0, 79, 51, 'V');
    casas(1, 168, 58, 61, 6, 10, CIUDAD);
    // LA ANTIGUA TABERNA QUEIROLO (se entra): comedor, «el privado», cocina y la bodega; al fondo el patio de la parra (el jefe)
    REG.taberna = rect(103, 19, 139, 50); REG.bodega = rect(120, 19, 139, 34); REG.salon = rect(103, 36, 125, 50);
    box(102, 18, 140, 51, 'I', 's');
    fill(111, 51, 113, 51, 's');                                        // la puerta de la calle (dos hojas de madera)
    fill(103, 35, 139, 35, 'I'); fill(112, 35, 114, 35, 's');            // muro comedor | cocina, con su puerta
    fill(126, 36, 126, 50, 'I'); fill(126, 42, 126, 44, 's');            // comedor | el privado
    fill(103, 19, 118, 34, 'k'); fill(119, 19, 119, 34, 'I'); fill(119, 25, 119, 27, 'B');   // la cocina | la bodega
    fill(120, 19, 139, 34, 'B'); fill(133, 35, 135, 35, 's');           // la bodega, que se abre también al privado
    INTERIORS.push({ id: 'taberna', c0: 102, r0: 18, c1: 140, r1: 51, kind: 'taberna', door: ((112 + 0.5) - 102) / 39 });
    // el patio de la parra: muros, piso de ladrillo, la reja de la bodega (la cierra el jefe)
    REG.arena = rect(141, 10, 167, 50);
    box(140, 9, 168, 51, 'I', 'G'); fill(140, 25, 140, 29, 'B');
    PARRAS = [{ c0: 143, r0: 11, c1: 165, r1: 22 }];
    ZEBRAS = [{ c0: 75, c1: 78, r0: 49, r1: 51, v: false }, { c0: 33, c1: 37, r0: 53, r1: 56, v: false }];
    var S1 = px(4, 55);
    PLACES = {
      inicio: S1, plaza: px(25, 45), pileta: px(35, 34.4), busto: px(48, 37), iglesiaPuerta: px(27.5, 24.6), iglesia: px(27.5, 16), altar: px(27.5, 9),
      celestino: px(20, 12), puertaLateral: px(42.5, 9.5), callejon: px(43, 16), rosa: px(50, 40.5), sanmartin: px(88, 55), cruce: px(76.5, 30),
      machu: px(84, 52.5), tabernaPuerta: px(112.5, 53.4), salon: px(114, 45), mariela: px(120, 39.6), privado: px(133, 44), cocina: px(110, 28), bodega: px(129, 27),
      arenaPuerta: px(138, 27.5), jefe: px(155, 32), jefeAt: px(158, 30)
    };
    CHECKPOINTS = [
      { id: 'inicio', x: S1.x, y: S1.y, label: 'el Jr. San Martín' },
      { id: 'iglesia', x: PLACES.iglesiaPuerta.x, y: PLACES.iglesiaPuerta.y, label: 'la puerta de la Magdalena' },
      { id: 'taberna', x: PLACES.salon.x, y: PLACES.salon.y, label: 'el comedor de la taberna' },
      { id: 'jefe', x: PLACES.arenaPuerta.x, y: PLACES.arenaPuerta.y, label: 'la bodega' }
    ];
    VENDOR_SPOTS = { celestino: PLACES.celestino, rosapl: PLACES.rosa, mariela: PLACES.mariela };
    ARENA = { x0: 141 * T, y0: 10 * T, x1: 168 * T, y1: 51 * T, gate: { x0: 140 * T, y0: 25 * T, x1: 141 * T, y1: 30 * T } };
    // ---- la plaza: la pileta de bronce, el busto de Bolívar, bancas, faroles, palmeras, flores ----
    P('pl_pileta', 35, 37.4); P('pl_busto', 48, 36.6);
    [[16, 35.6], [26, 35.6], [44, 35.6], [54, 35.6], [16, 40.4], [26, 40.4], [44, 40.4], [54, 40.4]].forEach(function (q, i) { P('jm_banca2', q[0], q[1], i % 2); });
    [[11.5, 24.8], [33, 24.8], [37.5, 24.8], [58.6, 24.8], [11.5, 50], [33, 50], [37.5, 50], [58.6, 50]].forEach(function (q) { P('jm_farol', q[0], q[1]); });
    [[14, 27.4], [29, 27.4], [41, 27.4], [56, 27.4], [14, 47.6], [29, 47.6], [41, 47.6], [56, 47.6]].forEach(function (q, i) { P('jm_palmera', q[0], q[1]); });
    [[20, 32], [50, 32], [20, 47], [50, 47], [24, 28], [46, 28]].forEach(function (q, i) { P('jm_flores', q[0], q[1], i % 3, { decor: true }); });
    P('pl_letrero', 9.4, 51.6, 1, { decor: true });
    // ---- la iglesia por dentro: el retablo mayor dorado, los retablos laterales, las bancas, el confesionario ----
    P('pl_retablo', 27.5, 7.6); P('pl_altarLat', 17.5, 8.4); P('pl_altarLat', 37.5, 8.4); P('pl_confesionario', 38, 16);
    for (var by = 11; by <= 19; by += 2) { P('pl_banco', 21.5, by + 0.6); P('pl_banco', 33.5, by + 0.6); }
    // ---- el callejón y el Jr. San Martín: postes, autos, mototaxis, tachos ----
    for (var sx = 6; sx < 168; sx += 14) P('jm_faroCalle', sx + 0.5, 52.7);
    P('car', 50, 55.6, 1, { raw: true }); P('combiE', 90, 54, 0, { raw: true }); P('car', 150, 56.2, 2, { raw: true }); P('car', 76.5, 20, 1, { raw: true });
    P('jm_tacho', 43, 20.5); P('jm_tacho', 70, 57.8); P('jm_kiosko', 64, 57.9); P('pl_letrero', 99.4, 51.6, 0, { decor: true });
    // ---- la vereda de la taberna: el farol de tres globos, macetones con arbustos, la pizarra ----
    P('pl_farol3', 120.5, 52.6); P('pl_farol3', 104, 52.6); P('jm_maceta', 108, 52.7, 0); P('jm_maceta', 117, 52.7, 1); P('pl_pizarra', 115.2, 52.8, 0, { decor: true });
    // ---- el comedor: mesas de mármol con sillas de Viena, el mostrador con la caja registradora, las estanterías, las mamparas ----
    [[106, 40], [111, 40], [106, 44], [116, 44], [106, 48], [111, 48], [116, 48], [121, 48], [121, 44]].forEach(function (q, i) { P('pl_mesa', q[0], q[1], i % 2); });
    P('pl_mostrador', 116, 38.4); P('pl_estante', 108, 36.9, 0); P('pl_estante', 122, 36.9, 1); P('pl_mampara', 124.6, 41.6);
    // ---- el privado (buffet criollo): mesa larga ----
    [[130, 39], [136, 39], [130, 46], [136, 46]].forEach(function (q, i) { P('pl_mesa', q[0], q[1], i % 2); });
    // ---- la cocina ----
    P('pl_fogon', 107, 21.4); P('pl_fogon', 114, 21.4); P('pl_estante', 110, 30.9, 1); P('jm_jaba', 116, 32);
    // ---- la bodega: barricas en hileras, botijas, el alambique ----
    for (var bx2 = 122; bx2 <= 136; bx2 += 3) { P('pl_barrica', bx2, 21.6); P('pl_barrica', bx2, 32.6); }
    P('pl_alambique', 131, 24.8); [[124, 29], [137, 29], [122, 26], [138.5, 22.6]].forEach(function (q) { P('pl_botija', q[0], q[1]); });
    // ---- el patio de la parra: barricas como cerca y cobertura ----
    [[144, 14], [164, 14], [144, 47], [164, 47], [150, 40], [160, 22], [146, 30], [162, 36]].forEach(function (q) { P('pl_barrica', q[0], q[1]); });
    [[148, 12], [158, 49], [166, 30]].forEach(function (q) { P('pl_botija', q[0], q[1]); });
    // ---- tirables: bicis en la plaza y el jirón, carretillas en la bodega, carritos en el jirón ----
    [[12, 52.8, 0], [58, 52.8, 1], [44, 13, 2], [96, 52.8, 0]].forEach(function (q) { P('jm_bici', q[0], q[1], q[2]); });
    [[127, 29], [134, 29], [152, 26]].forEach(function (q) { P('jm_carretilla', q[0], q[1]); });
    [[66, 52.8], [140, 57.6]].forEach(function (q) { P('jm_carrito', q[0], q[1]); });
    LABELS = [['JR. SAN MARTÍN', 14, 52.2], ['PLAZA BOLÍVAR', 35, 44.4, 0, 1]];
  } else {
    /* ====================== SUBNIVEL 2: Av. General Vivanco → I.E. Hermann Buse de la Guerra → Parque 3 de Octubre → Mercado de Pueblo Libre ====================== */
    fill(1, 52, 168, 52, 'V'); fill(1, 53, 168, 56, 'g'); fill(1, 54, 168, 54, 'y'); fill(1, 57, 168, 57, 'V');
    casas(1, 168, 58, 61, 6, 10, CIUDAD);
    manzana(1, 5, 3, 51, CIUDAD); manzana(6, 48, 0, 5, CIUDAD);
    // el colegio: muro, patio, losa deportiva, pabellones; portón a la Av. General Vivanco y puerta del fondo al parque
    REG.colegio = rect(6, 6, 48, 51); REG.cancha = rect(18, 26, 36, 40);
    fill(6, 6, 48, 51, 'W'); fill(7, 7, 47, 50, 'P'); fill(24, 51, 28, 51, 'q'); fill(48, 29, 48, 33, 'q');
    fill(18, 26, 36, 40, 'D'); fill(38, 43, 45, 49, 'p');
    lot('PAB_A', 7, 47, 7, 14, 'jm_colegio', { name: brand('colegio'), face: 7 });
    lot('PAB_B', 7, 14, 15, 40, 'jm_colegio', { name: 'PRIMARIA', face: 6 });
    // el Parque 3 de Octubre, con el muro del Cuartel Bolívar al norte
    REG.parque = rect(49, 6, 98, 51);
    fill(49, 6, 98, 51, 'p'); fill(49, 30, 98, 32, 'v'); fill(72, 6, 74, 51, 'v'); fill(49, 49, 98, 50, 'v');
    fill(67, 26, 79, 36, 'a'); fill(67, 26, 79, 26, 'b'); fill(67, 36, 79, 36, 'b'); fill(67, 26, 67, 36, 'b'); fill(79, 26, 79, 36, 'b');
    lot('CUARTEL', 49, 98, 0, 5, 'pl_cuartel', { name: brand('cuartel'), face: 4, gate: 0.5 });
    // la Calle Loreto
    fill(99, 0, 99, 57, 'V'); fill(100, 0, 103, 57, 'g'); fill(102, 0, 102, 51, 'Y'); fill(104, 0, 104, 57, 'V'); fill(105, 0, 105, 51, 'V');
    // EL MERCADO DE PUEBLO LIBRE: techado, pasadizos angostos de 1 tile entre puestos, un pasadizo principal en cruz
    REG.mercado = rect(107, 7, 149, 49);
    fill(106, 6, 150, 50, 'U'); fill(107, 7, 149, 49, 'M');
    fill(106, 24, 106, 27, 'M'); fill(126, 50, 127, 50, 'M'); fill(150, 24, 150, 28, 'M');
    INTERIORS.push({ id: 'mercado', c0: 106, r0: 6, c1: 150, r1: 50, kind: 'mercado' });
    var COLG = [[108, 112], [114, 118], [120, 124], [129, 133], [135, 139], [141, 145]];
    var ROWG = [[9, 11], [13, 15], [17, 19], [21, 23], [29, 31], [33, 35], [37, 39], [41, 43], [45, 47]];
    var KINDS = ['frutas', 'verduras', 'papas', 'carnes', 'pollos', 'pescado', 'abarrotes', 'flores', 'plasticos'];
    COLG.forEach(function (cq, ci) {
      ROWG.forEach(function (rq, ri) {
        if (ri === 0 && ci < 3) return;   // arriba a la izquierda: el pasadizo de las juguerías (puestitos sueltos)
        var kind = ci >= 4 ? ['cachina', 'ropa', 'cachina', 'plasticos'][(ri + ci) % 4] : KINDS[(ri * 3 + ci) % KINDS.length];
        N++; lot('PU' + N, cq[0], cq[1], rq[0], rq[1], 'jm_puestos', { face: 2, kind: kind });
      });
    });
    // el patio de carga (jefe): reja con una sola entrada, la puerta este del mercado
    REG.arena = rect(152, 6, 167, 50);
    fill(151, 5, 168, 51, 'X'); fill(152, 6, 167, 50, 'e'); fill(151, 24, 151, 28, 'e');
    fill(106, 51, 151, 51, 'V'); fill(150, 51, 168, 51, 'X');
    var S2 = px(3, 55);
    PLACES = {
      inicio: S2, porton: px(26, 53.4), patio: px(26, 45), losa: px(27, 33), norma: px(31, 47.6), aulas: px(20, 20),
      puertaFondo: px(49.5, 31.5), parque: px(60, 40.5), caballo: px(73, 34.2), cuartel: px(73, 8.5), sacos: px(88, 20),
      loreto: px(101.5, 30), mercadoPuerta: px(107.5, 25.6), jugos: px(119, 11.6), charo: px(113, 11.6), pasadizo: px(126.5, 40), teofilo: px(137, 25.6),
      chaski: px(122, 12.5), cachina: px(140, 44.5), arenaPuerta: px(149, 26), jefe: px(160, 30), jefeAt: px(163, 28)
    };
    CHECKPOINTS = [
      { id: 'inicio', x: S2.x, y: S2.y, label: 'la Av. General Vivanco' },
      { id: 'patio', x: PLACES.patio.x, y: PLACES.patio.y, label: 'el patio del colegio' },
      { id: 'parque', x: PLACES.parque.x, y: PLACES.parque.y, label: 'el Parque 3 de Octubre' },
      { id: 'mercado', x: PLACES.loreto.x, y: PLACES.loreto.y, label: 'la Calle Loreto' },
      { id: 'jefe', x: PLACES.arenaPuerta.x, y: PLACES.arenaPuerta.y, label: 'el fondo del mercado' }
    ];
    VENDOR_SPOTS = { norma: PLACES.norma, teofilo: PLACES.teofilo, charo: PLACES.charo };
    ARENA = { x0: 152 * T, y0: 6 * T, x1: 168 * T, y1: 51 * T, gate: { x0: 150 * T, y0: 24 * T, x1: 152 * T, y1: 29 * T } };
    // ---- el colegio ----
    P('jm_portonCol', 26.5, 51.9); P('jm_bandera', 22.5, 46.8); P('jm_arco', 19, 33.6, 0, { decor: true }); P('jm_arco', 35, 33.6, 0, { decor: true });
    for (var bx = 18; bx <= 36; bx += 6) P('jm_banca', bx, 42.2);
    [[17, 44], [44, 20], [40, 26], [44, 38]].forEach(function (q, i) { P('jm_ficus', q[0], q[1], i % 2); });
    [[17, 18], [21, 18], [25, 18], [29, 18], [33, 18], [17, 21.6], [21, 21.6], [25, 21.6]].forEach(function (q, i) { P('jm_pupitre', q[0], q[1], i % 2); });
    P('jm_pizarra', 23, 16.4); P('jm_kiosko', 42, 48.4); P('jm_tacho', 9, 49); P('jm_tacho', 46, 49);
    // ---- la avenida ----
    for (var sx2 = 6; sx2 < 168; sx2 += 14) P('jm_faroCalle', sx2 + 0.5, 52.7);
    P('combiE', 40, 55.2, 0, { raw: true }); P('car', 80, 55.6, 1, { raw: true }); P('car', 120, 56.2, 0, { raw: true }); P('pl_letrero', 5.4, 51.6, 2, { decor: true });
    // ---- el parque: el monumento ecuestre, ficus, bancas, faroles; sacos de arena y camiones del cuartel ----
    P('pl_caballo', 73, 31.4); P('pl_letrero', 50, 29.4, 4, { decor: true });
    [[55, 12], [64, 18], [84, 12], [92, 18], [55, 44], [64, 40], [84, 44], [92, 40], [60, 24], [88, 26]].forEach(function (q, i) { P(i % 3 ? 'jm_ficus' : 'jm_molle', q[0], q[1], i % 2); });
    [[60, 29.4], [86, 29.4], [60, 34.4], [86, 34.4]].forEach(function (q, i) { P('jm_banca2', q[0], q[1], i % 2); });
    [[68, 27.6], [78, 27.6], [68, 35.6], [78, 35.6], [52, 29.6], [96, 29.6], [52, 33.6], [96, 33.6]].forEach(function (q) { P('jm_farol', q[0], q[1]); });
    [[78, 9.6], [84, 9.6], [90, 15], [56, 9.6], [62, 20]].forEach(function (q) { P('pl_sacos', q[0], q[1]); });
    P('pl_camion', 88, 8.6); P('pl_camion', 58, 46.2);
    // ---- la Calle Loreto ----
    for (var ly = 4; ly < 50; ly += 10) P('jm_faroCalle', 99.4, ly + 0.6);
    P('pl_letrero', 98.4, 51.6, 3, { decor: true }); P('pl_letrero', 105.5, 23, 5, { decor: true });
    // ---- el mercado: el pasadizo de las juguerías, jabas, carretillas ----
    [[110, 9.4, 5], [116, 9.4, 5], [122, 9.4, 5]].forEach(function (q) { P('jm_puesto', q[0], q[1], q[2]); });
    P('pl_letrero', 116, 7.9, 6, { decor: true });
    [[108.5, 27], [113, 48.4], [131, 48.4], [146, 27], [148, 12], [148, 44]].forEach(function (q) { P('jm_jaba', q[0], q[1]); });
    // ---- el patio de carga ----
    [[156, 12], [164, 18], [156, 44], [164, 40], [158, 38]].forEach(function (q) { P('jm_jaba', q[0], q[1]); });
    P('pl_camion', 160, 9.6); P('pl_sacos', 158, 47);
    // ---- tirables ----
    [[22, 52.8, 0], [32, 52.8, 1], [46, 45, 2], [70, 46, 0], [101.5, 40, 1]].forEach(function (q) { P('jm_bici', q[0], q[1], q[2]); });
    [[126.5, 30], [126.5, 20], [154, 22], [165, 34]].forEach(function (q) { P('jm_carretilla', q[0], q[1]); });
    [[119, 26.6], [147, 36], [160, 48]].forEach(function (q) { P('jm_carrito', q[0], q[1]); });
    LABELS = [['AV. GENERAL VIVANCO', 10, 52.2], ['CALLE LORETO', 99.6, 2, 1], ['PARQUE 3 DE OCTUBRE', 73, 38.4, 0, 1]];
  }
  var CQ = rect(150, 1, 156, 3);   // el corral sellado (como Jesús María): aquí viven el heladero y los perritos de Costa Verde, que no salen al mapa
  fill(CQ.c0, CQ.r0, CQ.c1, CQ.r1, 'v');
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
  var CORRAL = { x0: (CQ.c0 + 0.5) * T, y0: (CQ.r0 + 0.5) * T, x1: (CQ.c1 + 0.5) * T, y1: (CQ.r1 + 0.5) * T };
  var HELADERO_PATH = [[[CORRAL.x0 + 8, CORRAL.y0 + 16], [CORRAL.x1 - 8, CORRAL.y0 + 16]]];
  var DOG_ZONES = [{ id: 'corral', x0: CORRAL.x0 + 8, y0: CORRAL.y0 + 8, x1: CORRAL.x1 - 8, y1: CORRAL.y1 - 8 }];

  /* ---------------- Suelo ---------------- */
  function nVar(name) { var o = ACH.sprites && ACH.sprites.tiles && ACH.sprites.tiles[name]; return Array.isArray(o) ? Math.max(1, o.length) : 1; }
  function V(name, h) { return ['jm_' + name, h % nVar('jm_' + name)]; }
  function Q(name, h) { return ['pl_' + name, h % nVar('pl_' + name)]; }
  function gs(q) { return q === 'g' || q === 'y' || q === 'Y'; }
  function groundTile(cc, rr, h) {
    switch (grid[rr][cc]) {
      case 'V': { var rw = grid[rr];
        if (rr + 1 < ROWS && gs(grid[rr + 1][cc])) return V('veredaS', h); if (rr > 0 && gs(grid[rr - 1][cc])) return V('veredaN', h);
        if (cc + 1 < COLS && gs(rw[cc + 1])) return V('veredaE', h); if (cc > 0 && gs(rw[cc - 1])) return V('veredaW', h); return V('vereda', h); }
      case 'o': return Q('adoquin', h);
      case 'g': return V('pista', h);
      case 'y': return ['jm_raya', cc % 2 ? 1 : 0];
      case 'Y': return ['jm_rayaV', rr % 2 ? 1 : 0];
      case 'W': return V('muro', h);
      case 'q': case 'P': return V('patio', h);
      case 'D': return V('losa', h);
      case 'p': return (h % 29 === 0) ? V('pastoFlor', h >>> 5) : V('pasto', h >>> 3);
      case 'a': return V('plaza', h);
      case 'b': return V('plazaBanda', cc + rr);
      case 'v': return V('sendero', h);
      case 'X': return V('reja', h);
      case 'U': return V('muroMercado', h);
      case 'M': return V('pisoMercado', h);
      case 'e': return ['jm_estacion', 2];
      case 'j': return V('jardinera', h);
      case 'I': return Q('muro', h);
      case 'n': return Q('piedra', h);
      case 's': return Q('loseta', h);
      case 'k': return Q('cocina', h);
      case 'B': return Q('tierra', h);
      case 'G': return Q('patio', h);
      default: return V('techo', h);
    }
  }
  function label(g, txt, x, y, vert, big) {
    if (!PL.label) return;
    var w = Math.min(420, (PL.measure ? PL.measure(txt) : txt.length * 4) + 10), c2 = PL.mk(w, 9); PL.label(c2.getContext('2d'), txt, w, 9, '#f3efe2', 0);
    if (vert) { g.save(); g.translate(x, y); g.rotate(Math.PI / 2); g.drawImage(c2, 0, 0); g.restore(); }
    else g.drawImage(c2, Math.round(x - (big ? w / 2 : 0)), Math.round(y));
  }
  function bakeExtra(g) {
    if (REG.cancha) {
      var q = REG.cancha, x0 = q.c0 * T + 6, y0 = q.r0 * T + 6, x1 = (q.c1 + 1) * T - 6, y1 = (q.r1 + 1) * T - 6;
      g.strokeStyle = '#e8efe8'; g.lineWidth = 2; g.strokeRect(x0, y0, x1 - x0, y1 - y0);
      g.beginPath(); g.moveTo((x0 + x1) / 2, y0); g.lineTo((x0 + x1) / 2, y1); g.stroke();
      g.beginPath(); g.arc((x0 + x1) / 2, (y0 + y1) / 2, 28, 0, 6.283); g.stroke();
    }
    if (SUB === 1) {   // la alfombra roja del pasillo central de la nave
      g.fillStyle = '#6a1e22'; g.fillRect(26 * T + 4, 9 * T, 3 * T - 8, 13 * T); g.fillStyle = '#8a2a2a'; g.fillRect(26 * T + 6, 9 * T, 3 * T - 12, 13 * T);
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
    jm_jaba: { cls: 'junk', hp: 1, h: 12, loot: null, mat: 'wood', hitSfx: 'prop.hit.wood', breakSfx: 'prop.break.cart', noise: 50, fruta: true },
    jm_tacho: { cls: 'trash', hp: 2, h: 14 },
    jm_pupitre: { cls: 'junk', hp: 2, h: 14, loot: null, mat: 'wood', hitSfx: 'prop.hit.wood', breakSfx: 'prop.break.cart', noise: 50 },
    pl_botija: { cls: 'junk', hp: 1, h: 12, loot: null, mat: 'wood', hitSfx: 'prop.hit.wood', breakSfx: 'prop.break.cart', noise: 60 },
    pl_sacos: { cls: 'junk', hp: 3, h: 10, loot: null, mat: 'wood', hitSfx: 'prop.hit.wood', breakSfx: 'prop.break.cart', noise: 40 }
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
        if (BREAK[pr.k].fruta && defs && defs.mandarina && Math.random() < 0.6) items = [{ id: 'mandarina', n: 1 }];
        else items = [{ id: 'sencillo', n: 1 + Math.floor(Math.random() * 2) }];
        try { if (ACH.inv && ACH.inv.drop) ACH.inv.drop(pr.x, pr.y + 4, items, true); } catch (e) { /* nada */ }
        return false;
      });
    }
  }
  var buildMs = 0;
  function buildProps() {
    var t0 = (window.performance || Date).now();
    try { if (PL.art && PL.art.ensure) PL.art.ensure(); } catch (e) { console.warn('[ACHORADO pl] arte', e); }
    ensureBreakables();
    props.length = 0;
    for (var n = 0; n < PROPS.length; n++) {
      var p = PROPS[n], k = p.k, v = p.v || 0;
      var spr = ACH.gfx.prop(k, v, p.dir || 'E', null);
      var x = Math.round(p.c * T), y = Math.round(p.r * T);
      var fw = p.decor ? 0 : (typeof spr.fw === 'number' ? spr.fw : 0), fh = p.decor ? 0 : (typeof spr.fh === 'number' ? spr.fh : 0);
      var bp = { k: k, v: v, dir: p.dir || 'E', x: x, y: y, fw: fw, fh: fh, tall: !!spr.tall, tree: /ficus|molle/.test(k),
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
    if (SUB === 1) {
      if (inR(cc, rr, REG.arena)) return 'patio';
      if (inR(cc, rr, REG.bodega)) return 'bodega';
      if (inR(cc, rr, REG.taberna)) return 'taberna';
      if (inR(cc, rr, REG.iglesia)) return 'iglesia';
      if (inR(cc, rr, REG.plaza)) return 'plaza';
      return cc >= 61 ? 'sanmartin' : 'calle';
    }
    if (inR(cc, rr, REG.arena)) return 'carga';
    if (inR(cc, rr, REG.mercado)) return 'mercado';
    if (cc >= 99 && cc <= 105) return 'loreto';
    if (inR(cc, rr, REG.parque)) return 'parque';
    if (inR(cc, rr, REG.colegio)) return 'colegio';
    return 'avenida';
  }
  function zona(x, y) { return tramoAt(x, y); }
  function progress(p) { return Math.max(0, Math.min(1, p.x / ((SUB === 1 ? 128 : 150) * T))); }
  function respawnOk(ch) { return ch === 'V' || ch === 'g' || ch === 'y' || ch === 'Y' || ch === 'P' || ch === 'p' || ch === 'v' || ch === 'a' || ch === 'b' || ch === 'M' || ch === 'o' || ch === 's' || ch === 'n' || ch === 'k' || ch === 'B'; }
  function isStairs() { return false; }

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
  var ROUTE = SUB === 1 ? ['plaza', 'iglesiaPuerta', 'iglesia', 'celestino', 'puertaLateral', 'callejon', 'rosa', 'sanmartin', 'tabernaPuerta', 'salon', 'mariela', 'cocina', 'bodega', 'privado', 'arenaPuerta', 'jefe']
    : ['porton', 'patio', 'norma', 'losa', 'puertaFondo', 'parque', 'caballo', 'loreto', 'mercadoPuerta', 'charo', 'jugos', 'teofilo', 'pasadizo', 'cachina', 'arenaPuerta', 'jefe'];
  function routeCheck(Rarg) {
    var R = Rarg || (ACH.ent && ACH.ent.CFG.radius) || 5, out = { ok: true, tramos: [] }, prevPl = START_HOME;
    ROUTE.forEach(function (k) { var r1 = bfs(prevPl, PLACES[k], R); out.tramos.push({ a: k, ok: r1.ok, px: r1.px }); if (!r1.ok) out.ok = false; prevPl = PLACES[k]; });
    return out;
  }
  function spawnCheck() {
    var out = [], ZR = (ACH.ent && ACH.ent.CFG.zRadius) || 5;
    function chk(what, x, y, rad) { if (collideCircle(x, y, rad)) out.push({ what: what, x: Math.round(x), y: Math.round(y) }); }
    chk('inicio', START_HOME.x, START_HOME.y, 5);
    CHECKPOINTS.forEach(function (c2) { chk('punto de control ' + c2.id, c2.x, c2.y, 5); });
    for (var pl in PLACES) chk('lugar ' + pl, PLACES[pl].x, PLACES[pl].y, 5);
    (PL.zSpawns ? PL.zSpawns() : []).forEach(function (s, n) { chk('zombie ' + s.type + '#' + n, s.x, s.y, ZR); });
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
    over: {}, decals: decals, decor: decor, poles: poles, dogSpawns: [], birdSpawns: function () { return SUB === 1 ? [{ x: 30 * T, y: 44 * T, z: 0, pole: false }, { x: 52 * T, y: 30 * T, z: 0, pole: false }] : [{ x: 62 * T, y: 38 * T, z: 0, pole: false }, { x: 84 * T, y: 22 * T, z: 0, pole: false }]; },
    tileAt: tileAt, isSolidTile: isSolidTile, buildProps: buildProps, groundTile: groundTile,
    collideCircle: collideCircle, moveCircle: moveCircle, los: los, inExit: inExit,
    routeCheck: routeCheck, spawnCheck: spawnCheck, SOCIAL: null, lotsBaked: [], cables: [], effFace: effFace,
    bloodPerScreen: bloodPerScreen, propAt: propAt, catSpawns: SUB === 1 ? [{ x: 43 * T, y: 6 * T, mode: 'sleep' }, { x: 118 * T, y: 50 * T, mode: 'lick' }] : [{ x: 44 * T, y: 47 * T, mode: 'sit' }, { x: 147 * T, y: 47 * T, mode: 'sleep' }],
    FOOD_CARTS: {}, foodCarts: [], hiddenLoot: SUB === 1 ? [{ id: 'gaseosa', x: 38 * T, y: 20 * T, p: 1 }, { id: 'curitas', x: 43 * T, y: 12 * T, p: 0.8 }] : [{ id: 'curitas', x: 46 * T, y: 47 * T, p: 1 }, { id: 'gaseosa', x: 94 * T, y: 47 * T, p: 0.8 }],
    looseDecor: looseDecor,
    level: ID, D: function () { return 0; }, water: [], inWater: function () { return null; }, dynSolids: dynSolids, places: PLACES, doors: {},
    vendors: [], checkpoint: CHECKPOINTS[1], startHome: START_HOME, pizza: null, inExitZone: inExitZone, rotonda: null, mercado: null,
    buildMs: function () { return buildMs; },
    cfgNoche: { atTime: 1e9, triggerX: null, kicker: SUB === 1 ? 'PUEBLO LIBRE · 7:00 P.M.' : 'PUEBLO LIBRE' },
    terr: [], stairs: [], checkpoints: CHECKPOINTS, heladeroPath: HELADERO_PATH, dogZones: DOG_ZONES, vista: null, quebrada: null, larco: null,
    tramos: [], vendorSpots: VENDOR_SPOTS, goals: [], ballSpots: [], shops: [], rooms: [], roomAt: function () { return null; },
    tramoAt: tramoAt, terraceAt: function () { return null; }, isStairs: isStairs, inLarco: function () { return false; }, respawnOk: respawnOk, progress: progress,
    bakeExtra: bakeExtra, camUp: 0,
    id: ID, sub: SUB, zona: zona, arena: ARENA, inArena: inArena, regions: REG, interiors: INTERIORS, casas: INTERIORS.map(casa3d), fixLayer: function () { }, layerAt: function () { return 'abajo'; }
  };

  // para la 3D y la primera persona (iso3d.js casasBuild): el mismo edificio, con paredes, techo y la puerta abierta de verdad
  function casa3d(B) {
    var o = { id: B.id, c0: B.c0, r0: B.r0, c1: B.c1, r1: B.r1, arte: function () { return bakeTecho(B); } };
    if (B.kind === 'iglesia') { o.puerta = 44; o.techo = 'NS'; o.muro = [240, 234, 220]; o.dentro = [226, 216, 194]; o.cruz = true; var w = (B.c1 - B.c0 + 1) * T; o.torres = [[18, 30, 44], [w - 48, 30, 44]]; }
    if (B.kind === 'taberna') { o.puerta = 46; o.techo = 'EO'; o.muro = [200, 132, 74]; o.dentro = [214, 178, 122]; o.tabiques = 'I'; o.letrero = function (c, w2) { var n = brand('queirolo'), tw = Math.min(w2 - 20, (PL.measure ? PL.measure(n, 'a5') : n.length * 5) + 26); return [((w2 - tw) >> 1) - 1, 21, tw + 2, 17]; }; }
    if (B.kind === 'mercado') { o.puerta = 48; o.alto = 74; o.techo = 'plano'; o.muro = [196, 178, 140]; o.dentro = [200, 196, 180]; o.cielo = [120, 126, 132]; }
    return o;
  }

  /* ---------------- Techos con fachada (capa alta): se ven desde afuera y se apartan al entrar ---------------- */
  ACH.drawHooks = ACH.drawHooks || { ground: [], ysort: [], air: [], screen: [] };
  if (!Array.isArray(ACH.drawHooks.air)) ACH.drawHooks.air = [];
  INTERIORS.forEach(function (B) { B.a = 1; B.cv = null; });
  function bakeTecho(B) {
    var w = (B.c1 - B.c0 + 1) * T, h = (B.r1 - B.r0 + 1) * T;
    if (B.kind === 'iglesia' && PL.techoIglesia) return PL.techoIglesia(w, h);
    if (B.kind === 'taberna' && PL.techoTaberna) return PL.techoTaberna(w, h, B.door);
    if (B.kind === 'mercado' && PL.techoMercado) { var cv = PL.techoMercado(w, h - 6, brand('mercado')); cv.extra = 10; return cv; }
    return null;
  }
  function insideB(B, p) { var x0 = B.c0 * T, y0 = B.r0 * T, x1 = (B.c1 + 1) * T, y1 = (B.r1 + 1) * T; return !!(p && p.x > x0 && p.x < x1 && p.y > y0 && p.y < y1 + 4); }
  PL.inside = function (id) { var G = ACH.G, p = G && G.player; for (var i = 0; i < INTERIORS.length; i++) if ((!id || INTERIORS[i].id === id) && insideB(INTERIORS[i], p)) return INTERIORS[i].id; return null; };
  // el techo con su fachada entra al orden por y en el borde de abajo del edificio: lo que está delante (Alexander en la vereda, los faroles)
  // se dibuja encima; lo que está adentro queda tapado mientras el techo se ve
  if (!Array.isArray(ACH.drawHooks.ysort)) ACH.drawHooks.ysort = [];
  ACH.drawHooks.ysort.push(function (G) {
    if (!ACH.world || ACH.world.id !== ID) return [];
    var Vw = (ACH.render && ACH.render.VIEW) || { w: 480, h: 270 }, p = G.player, out = [], cam = G.cam || { x: 0, y: 0 };
    INTERIORS.forEach(function (B) {
      var want = insideB(B, p) ? 0 : 1; B.a += (want - B.a) * 0.15; if (Math.abs(want - B.a) < 0.02) B.a = want;
      if (B.a <= 0.01) return;
      var x0 = B.c0 * T, y0 = B.r0 * T, w = (B.c1 - B.c0 + 1) * T, h = (B.r1 - B.r0 + 1) * T;
      if (x0 - cam.x > Vw.w + 40 || x0 + w - cam.x < -40 || y0 - 80 - cam.y > Vw.h || y0 + h - cam.y < -40) return;
      out.push({ casa3d: true, y: y0 + h - 1, x: x0 + w / 2, draw: function (ctx, cx, cy) {
        if (!B.cv) { try { B.cv = bakeTecho(B); } catch (e) { B.cv = null; console.warn('[ACHORADO pl] techo ' + B.id, e); } }
        if (!B.cv) return;
        ctx.globalAlpha = B.a; ctx.drawImage(B.cv, Math.round(x0 - cx), Math.round(y0 - (B.cv.extra || 0) - cy)); ctx.globalAlpha = 1;
      } });
    });
    return out;
  });
  ACH.drawHooks.air.push(function (ctx, G, cx, cy) {
    if (!ACH.world || ACH.world.id !== ID) return;
    var Vw = (ACH.render && ACH.render.VIEW) || { w: 480, h: 270 };
    // el parral del patio de la taberna (siempre encima: se pasa por debajo)
    PARRAS.forEach(function (q) {
      var x0 = q.c0 * T, y0 = q.r0 * T, w = (q.c1 - q.c0 + 1) * T, h = (q.r1 - q.r0 + 1) * T;
      if (x0 - cx > Vw.w || x0 + w - cx < 0 || y0 - cy > Vw.h || y0 + h - cy < 0) return;
      if (!q.cv && PL.parraCanvas) { q.cv = PL.mk(w, h); var g = q.cv.getContext('2d'), tl = PL.parraCanvas(); for (var yy = 0; yy < h; yy += tl.height) for (var xx = 0; xx < w; xx += tl.width) g.drawImage(tl, xx, yy); }
      if (!q.cv) return;
      ctx.globalAlpha = 0.9; ctx.drawImage(q.cv, Math.round(x0 - cx), Math.round(y0 - cy)); ctx.globalAlpha = 1;
    });
  });
  if (ACH.lienzo && typeof ACH.lienzo.onRebake === 'function') { try { ACH.lienzo.onRebake(function () { INTERIORS.forEach(function (B) { B.cv = null; }); PARRAS.forEach(function (q) { q.cv = null; }); }); } catch (e) { /* nada */ } }
  try { if (ACH.px && typeof ACH.px.onMarcas === 'function') ACH.px.onMarcas(function () { INTERIORS.forEach(function (B) { B.cv = null; }); }); } catch (e2) { /* nada */ }

  /* ---------------- Sistema: puntos de control (solo suben) ---------------- */
  function cpUpgrade(G, id) {
    var i = -1; for (var k = 0; k < CHECKPOINTS.length; k++) if (CHECKPOINTS[k].id === id) i = k;
    if (!(i > (G.jmCp | 0))) return;
    G.jmCp = i; START.x = CHECKPOINTS[i].x; START.y = CHECKPOINTS[i].y;
    if (PL.toast) PL.toast('Punto de control: ' + CHECKPOINTS[i].label);
    if (PL.sfx) PL.sfx('checkpoint', { x: G.player.x, y: G.player.y });
  }
  PL.register({
    name: 'mundo',
    reset: function (G) { G.jmCp = 0; START.x = START_HOME.x; START.y = START_HOME.y; if (G && G.player) { G.player.x = START.x; G.player.y = START.y; } },
    update: function (G) {
      var p = G.player; if (!p) return;
      var tc = Math.floor(p.x / T), t = tramoAt(p.x, p.y);
      if (SUB === 1) {
        if (t === 'iglesia' || (t === 'plaza' && tc >= 22)) cpUpgrade(G, 'iglesia');
        if (t === 'taberna') cpUpgrade(G, 'taberna');
        if (t === 'bodega' && tc >= 128) cpUpgrade(G, 'jefe');
      } else {
        if (t === 'colegio' && Math.floor(p.y / T) < 50) cpUpgrade(G, 'patio');
        if (t === 'parque') cpUpgrade(G, 'parque');
        if (t === 'loreto' || t === 'mercado') cpUpgrade(G, 'mercado');
        if (t === 'mercado' && tc >= 146) cpUpgrade(G, 'jefe');
      }
    }
  });
})();
