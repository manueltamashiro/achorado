/* ACHORADO — js/jesusmaria/mundo.js: los mapas de Jesús María (JESUSMARIA.md §2). Reemplaza a js/engine/world.js en jesusmaria.html
   y sanfelipe.html; publica ACH.world con la MISMA forma que js/barranco/mundo.js (mismas claves), id 'jesusmaria' | 'sanfelipe', más:
     places{}       px de mundo (lugares con nombre: inicio, vecinos, jefe…)
     tramoAt(x, y)  sub 1: 'calle' | 'colegio' | 'patio' | 'feria' | 'mercado'  ·  sub 2: 'torres' | 'jardines' | 'avenida' | 'clinica' | 'emergencia'
     checkpoints[]  sub 1: inicio · patio · feria · jefe  ·  sub 2: inicio · torres · avenida · jefe
     arena          {x0, y0, x1, y1, gate:{x0, y0, x1, y1}} px: donde pelea el jefe (jefe.js cierra la reja con un dynSolid)
   Orden REAL compactado e inventado entre hitos: los lugares existen, las distancias y el trazado de las calles son del juego.
   Chars: R manzana/techos · L lote · V vereda · g pista · y raya horizontal · Y raya vertical · W muro del colegio · q portón · P patio ·
          D losa deportiva · E explanada de la feria · p pasto · v sendero · h pista de tierra (el viejo hipódromo) · k piso de la clínica ·
          e estacionamiento · X reja (sólida, baja) · j jardinera (sólida, baja) */
(function () {
  'use strict';
  var ACH = window.ACH = window.ACH || {};
  var JM = ACH.jm = ACH.jm || {};
  JM.systems = JM.systems || [];
  if (!JM.register) JM.register = function (s) { if (JM.systems.indexOf(s) < 0) JM.systems.push(s); return s; };
  var SUB = (+window.ACH_JM_SUB === 2) ? 2 : 1, ID = SUB === 2 ? 'sanfelipe' : 'jesusmaria';

  var T = 16, COLS = SUB === 1 ? 150 : 160, ROWS = SUB === 1 ? 64 : 70;
  var SOLID = { R: 1, L: 1, W: 1, X: 1, j: 1, U: 1 };
  var LOW = { X: 1, j: 1 };
  var grid = [], lotAt = [], r, c;
  for (r = 0; r < ROWS; r++) { var row = [], lr = []; for (c = 0; c < COLS; c++) { row.push('R'); lr.push(-1); } grid.push(row); lotAt.push(lr); }
  function fill(c0, r0, c1, r1, ch) { for (var rr = Math.max(0, r0); rr <= Math.min(ROWS - 1, r1); rr++) for (var cc = Math.max(0, c0); cc <= Math.min(COLS - 1, c1); cc++) grid[rr][cc] = ch; }
  function inR(cc, rr, q) { return cc >= q.c0 && cc <= q.c1 && rr >= q.r0 && rr <= q.r1; }
  function rect(c0, r0, c1, r1) { return { c0: c0, r0: r0, c1: c1, r1: r1 }; }

  /* ---------------- Lotes ---------------- */
  var LOTS = [];
  function lot(id, c0, c1, r0, r1, arch, o) {
    var f = { id: id, side: 'N', c0: c0, c1: c1, r0: r0, r1: r1, arch: arch, floors: 2, color: 'crema', name: '', corner: '', jm: true };
    for (var k in (o || {})) f[k] = o[k];
    LOTS.push(f); return f;
  }
  function brand(id) { return JM.brandName ? JM.brandName(id) : id; }
  var N = 0;
  function casas(c0, c1, r0, r1, wMin, wMax, arch) { var x = c0; while (x <= c1) { var w = Math.min(c1 - x + 1, wMin + (hs(x, r0) % (wMax - wMin + 1))); if (c1 - (x + w - 1) < wMin) w = c1 - x + 1; N++; lot('C' + N, x, x + w - 1, r0, r1, (N % 3 === 0 && arch) ? arch : 'jm_casa', { face: Math.min(5, r1 - r0 + 1) }); x += w; } }
  // manzana llena de edificios: filas de lotes (de abajo hacia arriba, de ≤ 8 filas), anchos 6–11, arquetipos variados
  function manzana(c0, c1, r0, r1, archs) {
    var rr1 = r1;
    while (rr1 >= r0) {
      var rr0 = Math.max(r0, rr1 - 7), x = c0;
      while (x <= c1) {
        var w = Math.min(c1 - x + 1, 6 + (hs(x * 7, rr1) % 6)); if (c1 - (x + w - 1) < 5) w = c1 - x + 1;
        N++; var a = archs[hs(x, rr1 * 3) % archs.length];
        lot('M' + N, x, x + w - 1, rr0, rr1, a, { face: Math.min(a === 'jm_duplex' ? 6 : 5, rr1 - rr0 + 1) });
        x += w;
      }
      rr1 = rr0 - 1;
    }
  }
  function hs(a, b) { var h = (a * 374761393 + b * 668265263) | 0; h = (h ^ (h >>> 13)) * 1274126177 | 0; return (h ^ (h >>> 16)) >>> 0; }

  var MERCADO = null, PLACES = {}, CHECKPOINTS = [], VENDOR_SPOTS = {}, ARENA = null, REG = {}, PROPS = [], LABELS = [], ZEBRAS = [], PASARELAS = [];
  function px(cc, rr) { return { x: Math.round(cc * T), y: Math.round(rr * T) }; }
  function P(k, cc, rr, v, extra) { var o = { k: k, c: cc, r: rr, v: v || 0 }; for (var q in (extra || {})) o[q] = extra[q]; PROPS.push(o); return o; }

  if (SUB === 1) {
    /* ====================== SUBNIVEL 1: Jr. Estados Unidos → Colegio San Antonio de Padua → feria (Campo de Marte) ====================== */
    REG.calle = rect(1, 52, 148, 57); REG.colegio = rect(20, 6, 70, 51); REG.urteaga = rect(71, 0, 77, 57); REG.feria = rect(78, 6, 147, 51);
    REG.arena = rect(124, 7, 146, 50); REG.cancha = rect(34, 19, 56, 37);
    fill(1, 52, 148, 52, 'V'); fill(1, 53, 148, 56, 'g'); fill(1, 54, 148, 54, 'y'); fill(1, 57, 148, 57, 'V');
    // colegio: muro perimetral, patio, portón al Jr. Estados Unidos y puerta del fondo a la Av. Horacio Urteaga
    fill(20, 6, 70, 51, 'W'); fill(21, 7, 69, 50, 'P'); fill(41, 51, 47, 51, 'q'); fill(70, 29, 70, 34, 'q');
    fill(34, 19, 56, 37, 'D'); fill(31, 41, 38, 48, 'p'); fill(50, 41, 57, 48, 'p');
    // Av. Horacio Urteaga y la explanada de la feria
    fill(71, 0, 71, 57, 'V'); fill(72, 0, 76, 57, 'g'); fill(74, 0, 74, 51, 'Y'); fill(77, 0, 77, 57, 'V');
    fill(78, 6, 147, 51, 'E'); fill(124, 6, 147, 7, 'p'); fill(124, 50, 147, 51, 'p');
    // Jr. República Dominicana al norte del mercado (el Mercado San José está entre Arnaldo Márquez, República Dominicana y Horacio Urteaga)
    fill(78, 6, 122, 6, 'V'); fill(78, 7, 122, 8, 'g'); fill(78, 9, 122, 9, 'V');
    fill(78, 50, 122, 51, 'V');
    // EL MERCADO SAN JOSÉ: un edificio techado; adentro, puestos fijos en filas con pasadizos angostos, una galería de tienditas
    // al norte, la zona de jugos y menú, y un pasadizo principal más ancho. Puertas al oeste (Urteaga), al este (patio de carga) y al sur.
    fill(80, 10, 118, 49, 'U'); fill(81, 11, 117, 48, 'M');
    fill(80, 28, 80, 30, 'M'); fill(118, 28, 118, 30, 'M'); fill(98, 49, 100, 49, 'M');
    MERCADO = { c0: 80, r0: 10, c1: 118, r1: 49 };
    var SECC = [['frutas', 'frutas', 'verduras', 'verduras', 'papas'], ['verduras', 'frutas', 'carnes', 'pollos', 'abarrotes'], ['abarrotes', 'flores', 'pescado', 'carnes', 'frutas'], ['cachina', 'ropa', 'plasticos', 'abarrotes', 'verduras']];
    [[81, 88], [91, 97], [101, 107], [110, 117]].forEach(function (cq, ci) {
      [[16, 18], [21, 23], [31, 33], [36, 38], [41, 43]].forEach(function (rq, ri) { N++; lot('PU' + N, cq[0], cq[1], rq[0], rq[1], 'jm_puestos', { face: 2, kind: SECC[ci][ri] }); });
    });
    for (var gx = 81; gx <= 117;) { var gw = Math.min(118 - gx, 4 + (hs(gx, 11) % 2)); if (117 - (gx + gw - 1) < 3) gw = 118 - gx; N++; lot('GA' + N, gx, gx + gw - 1, 11, 13, 'jm_galeria', { face: 2 }); gx += gw; }
    // la plaza de la Reina de la Feria: reja con una sola entrada (la cierra el jefe)
    fill(123, 6, 123, 51, 'X'); fill(123, 26, 123, 30, 'E'); fill(147, 6, 147, 51, 'X');
    // su piso (pedido 2026-12-04: «oscura, no hay nada»): losas claras con borde, cruz y medallón de ladrillo (como el Ágora de San Felipe)
    fill(124, 8, 146, 49, 'a'); fill(124, 8, 146, 8, 'b'); fill(124, 49, 146, 49, 'b'); fill(124, 8, 124, 49, 'b'); fill(146, 8, 146, 49, 'b');
    fill(124, 28, 146, 28, 'b'); fill(135, 8, 135, 49, 'b');
    for (r = 20; r <= 37; r++) for (c = 126; c <= 144; c++) { var dm = Math.hypot((c + 0.5 - 135.5) / 1.0, (r + 0.5 - 28.5) / 1.0); if (dm > 6.2 && dm < 7.4) grid[r][c] = 'b'; }
    // lotes del colegio
    lot('PAB_A', 21, 69, 7, 15, 'jm_colegio', { name: brand('sanAntonio'), brand: 'sanAntonio', face: 7, escudo: true });
    lot('PAB_B', 21, 30, 16, 40, 'jm_colegio', { name: 'PRIMARIA', face: 6 });
    lot('CAPILLA', 58, 69, 16, 27, 'jm_iglesia', { name: 'PARROQUIA SAN ANTONIO DE PADUA', face: 12 });   // la parroquia real (Wakeham, 1967): ver arte-ciudad.js
    // manzanas: al oeste del colegio, al sur del jirón
    casas(1, 19, 44, 51, 5, 8, 'jm_tiendas'); casas(1, 148, 58, 62, 6, 10, 'jm_tiendas');
    // más ciudad: la manzana al norte del colegio, al norte de la feria (mira al Campo de Marte) y al oeste del colegio
    manzana(10, 70, 0, 5, ['jm_casa', 'jm_casa', 'jm_tiendas']);
    manzana(78, 147, 0, 5, ['jm_casa', 'jm_duplex', 'jm_casa', 'jm_tiendas']);
    manzana(1, 19, 6, 43, ['jm_casa', 'jm_duplex', 'jm_casa', 'jm_tiendas']);
    ZEBRAS = [{ c0: 42, c1: 46, r0: 53, r1: 56, v: false }, { c0: 72, c1: 76, r0: 29, r1: 32, v: true }, { c0: 12, c1: 15, r0: 53, r1: 56, v: false }];
    // lugares
    var S1 = px(5, 55);
    PLACES = {
      inicio: S1, porton: px(44, 53.2), patio: px(45, 44), cancha: px(45, 28), fray: px(63.5, 30), capilla: px(63.5, 29), puertaFondo: px(72.5, 31.5),
      urteaga: px(74.5, 40), feria: px(84, 29), etelvina: px(93, 19.6), losa: px(45, 28.5), cachina: px(106, 14.6), pancho: px(104, 14.6), comida: px(99, 25.5), pasadizo: px(99, 39.6),
      arenaPuerta: px(120.5, 29), jefe: px(135, 28.5), jefeAt: px(139, 26)
    };
    CHECKPOINTS = [
      { id: 'inicio', x: S1.x, y: S1.y, label: 'el Jr. Estados Unidos' },
      { id: 'patio', x: PLACES.patio.x, y: PLACES.patio.y, label: 'el patio del colegio' },
      { id: 'feria', x: PLACES.feria.x, y: PLACES.feria.y, label: 'la entrada del Mercado San José' },
      { id: 'jefe', x: PLACES.arenaPuerta.x, y: PLACES.arenaPuerta.y, label: 'la plaza de la feria' }
    ];
    VENDOR_SPOTS = { fray: PLACES.fray, etelvina: PLACES.etelvina, pancho: PLACES.pancho };
    ARENA = { x0: 124 * T, y0: 8 * T, x1: 147 * T, y1: 50 * T, gate: { x0: 123 * T, y0: 26 * T, x1: 124 * T, y1: 31 * T } };
    // props: el colegio
    P('jm_portonCol', 44.5, 51.9); P('jm_arco', 35.5, 28.6, 0, { decor: true }); P('jm_arco', 55.5, 28.6, 0, { decor: true });
    for (var bx = 32; bx <= 56; bx += 6) { P('jm_banca', bx, 39.2); }
    [[33, 43], [37, 47], [52, 43], [56, 47], [35, 18.2], [54, 18.2]].forEach(function (q, i) { P('jm_ficus', q[0], q[1], i % 2); });
    [[60, 36], [62, 38], [64, 36], [66, 38], [60, 41], [64, 41]].forEach(function (q, i) { P('jm_pupitre', q[0], q[1], i % 2); });
    P('jm_pizarra', 63, 33.6); P('jm_tacho', 31.5, 49); P('jm_tacho', 68.5, 49);
    // el jirón: combis y autos abandonados, postes
    P('combiE', 18, 55.2, 0, { raw: true }); P('car', 62, 55.6, 1, { raw: true }); P('car', 100, 56.2, 0, { raw: true }); P('combiE', 133, 53.8, 2, { raw: true });
    for (var sx = 8; sx < 148; sx += 12) P('jm_faroCalle', sx + 0.5, 52.7);
    P('jm_kiosko', 30, 57.9); P('jm_kiosko', 96, 57.9); P('jm_tacho', 56, 57.8); P('jm_tacho', 118, 57.8);
    for (var uy = 4; uy < 50; uy += 10) P('jm_faroCalle', 71.4, uy + 0.6);
    // el colegio: el asta con la bandera, maceteros, flores, faroles y arbolitos
    P('jm_bandera', 40.5, 46.8); P('jm_maceta', 40, 17.7, 0); P('jm_maceta', 50, 17.7, 1); P('jm_maceta', 36.5, 17.7, 1);
    P('jm_estatua', 59.5, 29.2); P('jm_flores', 61.5, 29, 0, { decor: true }); P('jm_flores', 68, 29, 2, { decor: true }); P('jm_flores', 34.5, 50.2, 1, { decor: true }); P('jm_flores', 54.5, 50.2, 1, { decor: true });
    P('jm_farol', 31.6, 46.8); P('jm_farol', 57.4, 46.8); P('jm_farol', 33, 18.4); P('jm_farol', 57, 18.4);
    P('jm_arbolito', 24, 46, 0); P('jm_arbolito', 28, 49.4, 1);
    // más colegio (pedido 2026-12-04: «se ve vacío»): juegos de la primaria, cafetín, bancas junto a la cancha, bustos, macetas,
    // parterres y tachos
    P('jm_columpio', 24.5, 44.2); P('jm_tobogan', 28.6, 44.4); P('subeBaja', 23.8, 49.6);
    P('kioscoGolosinas', 66.5, 45.2); P('mesaAjedrez', 60.2, 44.6); P('mesaAjedrez', 63.2, 44.6); P('jm_tacho', 68.6, 41.5);
    [22.6, 27.4, 32.2].forEach(function (y) { P('jm_banca', 32.2, y); });
    P('busto', 39.4, 42.6, 0); P('busto', 49.4, 42.6, 1);
    P('parterreRojo', 34.6, 45.6, 0, { decor: true }); P('parterreAmarillo', 53.6, 45.6, 0, { decor: true });
    [39, 43, 46, 53, 56].forEach(function (x, i) { P('jm_maceta', x + 0.5, 17.7, i % 2); });
    P('jm_maceta', 22.6, 41.6, 1); P('jm_maceta', 30.4, 41.6, 0);
    P('jm_tacho', 31.4, 17.6); P('jm_tacho', 57.6, 39.6);
    P('jm_pizarra', 66.6, 33.6); P('jm_flores', 26, 41.2, 2, { decor: true }); P('jm_flores', 58.5, 41.2, 0, { decor: true });
    // Av. Horacio Urteaga
    P('car', 74.5, 14, 2, { raw: true }); P('jm_cono', 73, 47); P('jm_cono', 75.5, 47.5);
    // EL MERCADO SAN JOSÉ por dentro: la zona de jugos y menú, jabas en los rincones, la carga al fondo
    P('jm_letreroFeria', 78.6, 27.2, 2, { decor: true });   // el letrero sobre la puerta de Urteaga
    [[84, 27.4, 5], [93.5, 27.4, 5], [104.5, 27.4, 5], [113.5, 27.4, 5]].forEach(function (q) { P('jm_puesto', q[0], q[1], q[2]); });
    [[82, 46], [95, 47.2], [106, 46], [114, 47.2], [89.5, 25], [108.5, 44.6]].forEach(function (q) { P('jm_jaba', q[0], q[1]); });
    // el patio de carga (entre el mercado y la plaza de la jefa)
    [[120.5, 12], [121, 20], [120, 38], [121, 46]].forEach(function (q) { P('jm_jaba', q[0], q[1]); });
    // la plaza del jefe: puestos volteados como cobertura (rompibles)
    [[130, 16], [140, 18], [128, 40], [142, 42], [135, 36]].forEach(function (q) { P('jm_jaba', q[0], q[1]); });
    P('jm_puesto', 134, 11.6, 0, { decor: true }); P('jm_puesto', 140, 11.6, 2, { decor: true });
    // la plaza llena de feria (pedido 2026-12-04): toldos y puestos en los bordes, faroles (de noche alumbran), la tarima de la Reina
    // con sus mástiles, carretas de emoliente y anticuchos, jabas apiladas, neveras y letreros. El centro queda libre para la pelea.
    P('toldoFeria', 128.4, 11.6, 0); P('toldoFeria', 144.6, 11.6, 1); P('neveraProp', 131, 11.2, 1); P('jabas', 137.2, 10.8, 2);
    P('jm_puesto', 127.6, 48.7, 1, { decor: true }); P('toldoFeria', 132, 48.7, 2); P('emoliente', 137.8, 48.6); P('jm_puesto', 141.6, 48.7, 5, { decor: true }); P('toldoFeria', 145, 48.7, 0);
    P('tarima', 144.3, 30.4); P('mastilBandera', 145.6, 25.4); P('mastilBandera', 145.6, 34.6);
    P('anticuchos', 126.4, 19.6); P('jabas', 125.2, 39.6, 0); P('jabas', 125.2, 42.4, 1); P('neveraProp', 145.8, 40.6, 2); P('letrero', 125.6, 35.4, 0); P('letrero', 145.6, 19.4, 1);
    [[125.4, 14.2], [125.4, 24.6], [125.4, 32.6], [125.4, 45.4], [145.6, 15.2], [145.6, 44.6]].forEach(function (q) { P('farolGlobo', q[0], q[1]); });
    P('farolGloboDoble', 135.5, 21.2); P('farolGloboDoble', 135.5, 36.6);
    [[128, 9.6], [139, 9.4], [129, 46.4], [143, 46.2]].forEach(function (q, i) { P('jm_flores', q[0], q[1], i % 3, { decor: true }); });
    // afuera: postes en República Dominicana, la vereda del jirón
    for (var nx2 = 82; nx2 < 122; nx2 += 10) P('jm_faroCalle', nx2 + 0.5, 6.7);
    P('jm_palmera', 79, 26.6); P('jm_palmera', 79, 33.4); P('jm_tacho', 79, 36);
    // tirables (tirables.js): bicis en el portón y el patio, carretillas en el pasadizo principal y el patio de carga, carritos en la zona de comida
    [[38.5, 52.8, 0], [50, 52.8, 1], [60.5, 47, 2], [63, 47, 0], [65.5, 47, 1], [75, 30, 2], [138, 22, 0]].forEach(function (q) { P('jm_bici', q[0], q[1], q[2]); });
    [[88, 29.9], [110, 29.9], [120.5, 16], [130, 28], [140, 32]].forEach(function (q) { P('jm_carretilla', q[0], q[1]); });
    [[96.5, 25.3], [101.5, 25.3], [120.5, 42], [133, 44]].forEach(function (q) { P('jm_carrito', q[0], q[1]); });
    LABELS = [['JR. ESTADOS UNIDOS', 24, 52.2], ['AV. HORACIO URTEAGA', 71.6, 2, 1], ['JR. REPÚBLICA DOMINICANA', 84, 7.4]];
  } else {
    /* ====================== SUBNIVEL 2: Residencial San Felipe → Av. Gregorio Escobedo → Clínica San Felipe ====================== */
    REG.residencial = rect(1, 1, 104, 68); REG.escobedo = rect(105, 0, 111, 69); REG.plaza = rect(112, 25, 158, 29); REG.arena = rect(113, 31, 157, 60);
    fill(1, 1, 104, 68, 'p');
    // bulevar este–oeste y caminos norte–sur
    fill(1, 33, 104, 35, 'v'); fill(21, 6, 22, 62, 'v'); fill(52, 6, 53, 62, 'v'); fill(84, 6, 85, 62, 'v'); fill(1, 61, 104, 62, 'v'); fill(1, 6, 104, 6, 'v');
    // EL ÁGORA: la plaza central, con su borde y cruz de ladrillo
    fill(40, 24, 65, 44, 'a'); fill(40, 24, 65, 24, 'b'); fill(40, 44, 65, 44, 'b'); fill(40, 24, 40, 44, 'b'); fill(65, 24, 65, 44, 'b'); fill(52, 24, 53, 44, 'b'); fill(40, 34, 65, 34, 'b');
    // el viejo hipódromo de San Felipe: pista ovalada de tierra (recuerdo), al suroeste
    var OV = { cx: 11.5, cy: 54.5, rx: 8.5, ry: 6 };
    for (r = 46; r < 62; r++) for (c = 1; c < 21; c++) { var dx = (c + 0.5 - OV.cx) / OV.rx, dy = (r + 0.5 - OV.cy) / OV.ry, d = dx * dx + dy * dy; if (d < 1 && d > 0.55) grid[r][c] = 'h'; }
    // las 4 torres en H, simétricas alrededor del Ágora (≈14 pisos)
    lot('TORRE1', 27, 36, 7, 21, 'jm_torreH', { name: 'TORRE 1', floors: 14 });
    lot('TORRE2', 69, 78, 7, 21, 'jm_torreH', { name: 'TORRE 2', floors: 14 });
    lot('TORRE3', 27, 36, 46, 60, 'jm_torreH', { name: 'TORRE 3', floors: 14 });
    lot('TORRE4', 69, 78, 46, 60, 'jm_torreH', { name: 'TORRE 4', floors: 14 });
    // bloques de 4 pisos con dúplex (oeste y este) y casas en fila de 2 pisos (norte y sur)
    [[8, 13], [16, 21], [25, 30], [38, 43]].forEach(function (q, i) { lot('DUPO' + i, 3, 18, q[0], q[1], 'jm_duplex', { face: 6 }); lot('DUPE' + i, 87, 102, q[0], q[1], 'jm_duplex', { face: 6 }); });
    [[2, 19], [23, 49], [56, 82], [87, 103]].forEach(function (q, i) { lot('FILN' + i, q[0], q[1], 1, 5, 'jm_casaFila', { face: 4 }); lot('FILS' + i, q[0], q[1], 63, 68, 'jm_casaFila', { face: 4 }); });
    // el parque infantil (sureste)
    fill(88, 46, 101, 59, 'p');
    // Av. Gregorio Escobedo
    fill(105, 0, 105, 69, 'V'); fill(106, 0, 110, 69, 'g'); fill(108, 0, 108, 69, 'Y'); fill(111, 0, 111, 69, 'V');
    fill(104, 33, 104, 36, 'V'); fill(104, 25, 104, 30, 'v');
    // pasarelas elevadas a lo largo del Ágora: unen las torres de cada lado (se pasa por debajo)
    PASARELAS = [{ x0: 37 * T, x1: 69 * T, y: 22.8 * T }, { x0: 37 * T, x1: 69 * T, y: 45.6 * T }];
    ZEBRAS = [{ c0: 106, c1: 110, r0: 33, r1: 35, v: true }, { c0: 106, c1: 110, r0: 26, r1: 28, v: true }];
    // la clínica: el edificio, la explanada del hall, la reja y el patio de emergencia
    lot('CLINICA', 113, 157, 3, 24, 'jm_clinica', { name: brand('clinica'), brand: 'clinica', face: 13 });
    fill(112, 25, 158, 29, 'k'); fill(112, 30, 158, 30, 'X'); fill(128, 30, 132, 30, 'k'); fill(112, 30, 112, 61, 'X');
    fill(113, 31, 157, 60, 'e'); fill(158, 25, 158, 61, 'X'); fill(112, 61, 158, 61, 'X');
    var S2 = px(3, 34.8);
    PLACES = {
      inicio: S2, hipodromo: px(11.5, 54.5), aurelio: px(9, 46.8), torre2: px(31.5, 22.6), gladys: px(31.5, 61.6), torres: px(46.5, 36.8), agora: px(52.5, 38), jardin: px(86, 36.8),
      juegos: px(94.5, 52), torre4: px(73.5, 61.6), avenida: px(108, 34.5), plaza: px(118, 27.5), marisol: px(121, 27.6), hall: px(140, 27.4),
      arenaPuerta: px(130, 28.2), jefe: px(135, 40), jefeAt: px(135, 46)
    };
    CHECKPOINTS = [
      { id: 'inicio', x: S2.x, y: S2.y, label: 'la Residencial San Felipe' },
      { id: 'torres', x: PLACES.torres.x, y: PLACES.torres.y, label: 'entre las torres' },
      { id: 'avenida', x: PLACES.avenida.x, y: PLACES.avenida.y, label: 'la Av. Gregorio Escobedo' },
      { id: 'jefe', x: PLACES.arenaPuerta.x, y: PLACES.arenaPuerta.y, label: 'la puerta de emergencia' }
    ];
    VENDOR_SPOTS = { aurelio: PLACES.aurelio, gladys: PLACES.gladys, marisol: PLACES.marisol };
    ARENA = { x0: 113 * T, y0: 31 * T, x1: 158 * T, y1: 61 * T, gate: { x0: 128 * T, y0: 30 * T, x1: 133 * T, y1: 31 * T } };
    // ---- el bulevar: faroles, bancas, árboles y tachos a los dos lados ----
    for (var bx2 = 4; bx2 < 103; bx2 += 6) { if (bx2 > 38 && bx2 < 67) continue; P('jm_farol', bx2 + 0.5, 32.7); P('jm_farol', bx2 + 3.5, 36.7); }
    for (bx2 = 7; bx2 < 103; bx2 += 12) { if (bx2 > 36 && bx2 < 68) continue; P('jm_banca2', bx2, 32.4, bx2 % 2); P('jm_arbolito', bx2 + 3, 32.5, bx2 % 2); }
    [[24, 36.9], [49, 31.9], [82, 36.9], [100, 31.9]].forEach(function (q) { P('jm_tacho', q[0], q[1]); });
    // ---- el Ágora: palmeras en las esquinas, maceteros, bancas en el anillo, faroles ----
    [[41.5, 25.6], [63.6, 25.6], [41.5, 43.6], [63.6, 43.6]].forEach(function (q) { P('jm_palmera', q[0], q[1]); });
    [[46, 27], [59, 27], [46, 42], [59, 42], [44, 31], [61, 31], [44, 39], [61, 39]].forEach(function (q, i) { P('jm_maceta', q[0], q[1], i % 2); });
    [[47, 30.2], [58, 30.2], [47, 40.2], [58, 40.2]].forEach(function (q, i) { P('jm_banca2', q[0], q[1], i % 2); });
    [[42, 29.6], [63, 29.6], [42, 38.6], [63, 38.6], [50, 25.6], [55, 25.6], [50, 43.6], [55, 43.6]].forEach(function (q) { P('jm_farol', q[0], q[1]); });
    // ---- jardines: ficus y molles grandes, arbolitos, flores y setos ----
    [[24.5, 13], [24.5, 27], [39, 15], [66, 15], [81, 13], [81, 27], [39, 52], [66, 52], [24.5, 50], [81, 50], [45, 58], [61, 58], [10, 31.8], [96, 31.8]].forEach(function (q, i) { P(i % 3 ? 'jm_molle' : 'jm_ficus', q[0], q[1], i % 2); });
    [[25, 22.8], [37.8, 9], [67, 9], [80, 22.8], [37.8, 48], [67, 48], [25, 44], [80, 44]].forEach(function (q, i) { P('jm_arbolito', q[0], q[1], i % 2); });
    [[44, 10], [60, 10], [44, 19], [60, 19], [44, 49], [60, 49], [44, 56], [60, 56], [8, 23.5], [96, 23.5], [26, 37.5], [80, 37.5]].forEach(function (q, i) { P('jm_flores', q[0], q[1], i % 3, { decor: true }); });
    [[48, 13], [57, 13], [48, 53], [57, 53]].forEach(function (q) { P('jm_seto', q[0], q[1]); });
    [[10.5, 15.2], [94.5, 15.2], [10.5, 23.2], [94.5, 23.2], [10.5, 32.2], [94.5, 32.2], [10.5, 45.2], [94.5, 45.2]].forEach(function (q, i) { P('jm_maceta', q[0], q[1], i % 2); });
    // ---- el parque infantil ----
    P('jm_columpio', 92, 50); P('jm_tobogan', 98, 50); P('jm_columpio', 92, 57); P('jm_banca2', 98, 56.6, 1); P('jm_banca2', 90, 53.6, 0);
    [[89, 47.5], [100.5, 47.5], [89, 59.5], [100.5, 59.5]].forEach(function (q, i) { P('jm_arbolito', q[0], q[1], i % 2); });
    // ---- el hipódromo: bancas mirando la pista ----
    P('jm_banca2', 16, 47.2, 1); P('jm_flores', 11.5, 55, 1, { decor: true });
    // ---- la avenida ----
    for (var fy = 4; fy < 68; fy += 9) P('jm_faroCalle', 105.4, fy + 0.6);
    P('car', 108, 12, 1, { raw: true }); P('car', 107.5, 50, 0, { raw: true }); P('combiE', 108.5, 64, 1, { raw: true });
    // la clínica
    P('jm_ambulancia', 120, 37); P('jm_ambulancia', 150, 52); P('jm_camilla', 125, 27.9); P('jm_sillaRuedas', 146, 27.9);
    [[118, 45], [128, 50], [140, 38], [146, 45], [122, 56], [138, 58]].forEach(function (q) { P('jm_cono', q[0], q[1]); });
    P('jm_camilla', 134, 55); P('jm_camilla', 144, 34);
    P('jm_letreroFeria', 103, 31, 3, { decor: true }); P('jm_letreroFeria', 6.5, 37.6, 4, { decor: true });
    for (var cfx = 114; cfx < 158; cfx += 8) P('jm_farol', cfx + 0.5, 25.4);
    // tirables: bicis al pie de las torres, carritos junto a los bloques, sillas de ruedas y camillas en la clínica
    [[28.5, 23, 0], [35, 23, 1], [70.5, 23, 2], [77, 23, 0], [70.5, 62, 1], [109, 40, 2]].forEach(function (q) { P('jm_bici', q[0], q[1], q[2]); });
    [[8, 15.2], [97, 24.2], [8, 45.2]].forEach(function (q) { P('jm_carrito', q[0], q[1]); });
    [[134, 28.4], [122, 44], [148, 58]].forEach(function (q) { P('jm_sillaRuedas', q[0], q[1]); });
    P('jm_carrito', 128, 36);
    LABELS = [['AV. GREGORIO ESCOBEDO', 105.6, 2, 1], ['AQUÍ CORRÍAN LOS CABALLOS', 11.5, 53.6, 0, 1], ['HIPÓDROMO DE SAN FELIPE 1938-1960', 11.5, 54.6, 0, 1], ['EL ÁGORA', 52.6, 29.2, 0, 1]];
  }
  (function () { var q = SUB === 1 ? rect(2, 1, 8, 4) : rect(150, 64, 156, 67); fill(q.c0, q.r0, q.c1, q.r1, 'v'); })();   // el corral (ver CORRAL)
  // marca lotes en la grilla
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
  // corral sellado (como Barranco): aquí viven el heladero y los perritos de Costa Verde, que no salen al mapa
  var CQ = SUB === 1 ? rect(2, 1, 8, 4) : rect(150, 64, 156, 67);
  var CORRAL = { x0: (CQ.c0 + 0.5) * T, y0: (CQ.r0 + 0.5) * T, x1: (CQ.c1 + 0.5) * T, y1: (CQ.r1 + 0.5) * T };
  var HELADERO_PATH = [[[CORRAL.x0 + 8, CORRAL.y0 + 20], [CORRAL.x1 - 8, CORRAL.y0 + 20]]];
  var DOG_ZONES = [{ id: 'corral', x0: CORRAL.x0 + 8, y0: CORRAL.y0 + 8, x1: CORRAL.x1 - 8, y1: CORRAL.y1 - 8 }];
  if (!PLACES.losa) PLACES.losa = { x: Math.round((CORRAL.x0 + CORRAL.x1) / 2), y: Math.round((CORRAL.y0 + CORRAL.y1) / 2) };

  /* ---------------- Suelo ---------------- */
  function nVar(name) { var o = ACH.sprites && ACH.sprites.tiles && ACH.sprites.tiles[name]; return Array.isArray(o) ? Math.max(1, o.length) : 1; }
  function V(name, h) { return ['jm_' + name, h % nVar('jm_' + name)]; }
  function groundTile(cc, rr, h) {
    switch (grid[rr][cc]) {
      case 'V': { var gs = function (q) { return q === 'g' || q === 'y' || q === 'Y'; }, rw = grid[rr];
        if (rr + 1 < ROWS && gs(grid[rr + 1][cc])) return V('veredaS', h); if (rr > 0 && gs(grid[rr - 1][cc])) return V('veredaN', h);
        if (cc + 1 < COLS && gs(rw[cc + 1])) return V('veredaE', h); if (cc > 0 && gs(rw[cc - 1])) return V('veredaW', h); return V('vereda', h); }
      case 'g': return V('pista', h);
      case 'y': return ['jm_raya', cc % 2 ? 1 : 0];
      case 'Y': return ['jm_rayaV', rr % 2 ? 1 : 0];
      case 'W': return V('muro', h);
      case 'q': case 'P': return V('patio', h);
      case 'D': return V('losa', h);
      case 'E': return V('explanada', h);
      case 'p': return (h % 29 === 0) ? V('pastoFlor', h >>> 5) : V('pasto', h >>> 3);
      case 'a': return V('plaza', h);
      case 'b': return V('plazaBanda', cc + rr);
      case 'v': return V('sendero', h);
      case 'h': return V('tierra', h);
      case 'k': return V('pisoClinica', cc + rr);
      case 'e': return ['jm_estacion', (cc % 4 === 0 && rr > 32 && rr < 58 && (rr % 8) < 5) ? 0 : 2];
      case 'X': return V('reja', h);
      case 'U': return V('muroMercado', h);
      case 'M': return V('pisoMercado', h);
      case 'j': return V('jardinera', h);
      default: return V('techo', h);
    }
  }
  function label(g, txt, x, y, vert, big) {
    if (!JM.label) return;
    var w = Math.min(420, (JM.measure ? JM.measure(txt) : txt.length * 4) + 10), c2 = JM.mk(w, 9); JM.label(c2.getContext('2d'), txt, w, 9, '#f3efe2', 0);
    if (vert) { g.save(); g.translate(x, y); g.rotate(Math.PI / 2); g.drawImage(c2, 0, 0); g.restore(); }
    else g.drawImage(c2, Math.round(x - (big ? w / 2 : 0)), Math.round(y));
  }
  function bakeExtra(g) {
    if (REG.cancha) {   // líneas de la losa deportiva y su círculo central
      var q = REG.cancha, x0 = q.c0 * T + 6, y0 = q.r0 * T + 6, x1 = (q.c1 + 1) * T - 6, y1 = (q.r1 + 1) * T - 6;
      g.strokeStyle = '#e8efe8'; g.lineWidth = 2; g.strokeRect(x0, y0, x1 - x0, y1 - y0);
      g.beginPath(); g.moveTo((x0 + x1) / 2, y0); g.lineTo((x0 + x1) / 2, y1); g.stroke();
      g.beginPath(); g.arc((x0 + x1) / 2, (y0 + y1) / 2, 28, 0, 6.283); g.stroke();
      g.strokeRect(x0, (y0 + y1) / 2 - 40, 34, 80); g.strokeRect(x1 - 34, (y0 + y1) / 2 - 40, 34, 80);
    }
    if (ARENA && SUB === 2) {   // la H del patio de emergencia
      var hx = 136 * T, hy = 46 * T; g.strokeStyle = '#e3c44f'; g.lineWidth = 3; g.beginPath(); g.arc(hx, hy, 40, 0, 6.283); g.stroke();
      g.fillStyle = '#e3c44f'; g.fillRect(hx - 16, hy - 20, 6, 40); g.fillRect(hx + 10, hy - 20, 6, 40); g.fillRect(hx - 10, hy - 3, 20, 6);
    }
    // cruces peatonales (cebra) pintados en la pista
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
    jm_cono: { cls: 'junk', hp: 1, h: 10, loot: null, mat: 'wood', hitSfx: 'prop.hit.wood', breakSfx: 'prop.break.cart', noise: 30 },
    jm_pupitre: { cls: 'junk', hp: 2, h: 14, loot: null, mat: 'wood', hitSfx: 'prop.hit.wood', breakSfx: 'prop.break.cart', noise: 50 }
  };
  function ensureBreakables() {
    var I = ACH.inter; if (!I || !I.KINDS) return;
    for (var k in BREAK) if (!I.KINDS[k]) I.KINDS[k] = BREAK[k];
    if (!ensureBreakables.hooked) {
      ensureBreakables.hooked = true;
      (ACH.propHooks = Array.isArray(ACH.propHooks) ? ACH.propHooks : []).push(function (G, pr, info) {
        if (!pr || !pr.jm || !info || !info.broke || !BREAK[pr.k] || pr._jmLoot) return false;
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
    try { if (JM.art && JM.art.ensure) JM.art.ensure(); } catch (e) { console.warn('[ACHORADO jm] arte', e); }
    ensureBreakables();
    props.length = 0;
    for (var n = 0; n < PROPS.length; n++) {
      var p = PROPS[n], k = p.k, v = p.v || 0;
      var spr = ACH.gfx.prop(k, v, p.dir || 'E', null);
      var x = Math.round(p.c * T), y = Math.round(p.r * T);
      var fw = p.decor ? 0 : (typeof spr.fw === 'number' ? spr.fw : 0), fh = p.decor ? 0 : (typeof spr.fh === 'number' ? spr.fh : 0);
      var bp = { k: k, v: v, dir: p.dir || 'E', x: x, y: y, fw: fw, fh: fh, tall: !!spr.tall, tree: /ficus|molle/.test(k),
        x0: x - fw / 2, x1: x + fw / 2, y0: y - fh, y1: y, cob: false, fade: 1, fb: null, lift: p.lift || 0, sortDy: p.sortDy || 0, jm: true };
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
      if (inR(cc, rr, REG.arena)) return 'mercado';
      if (inR(cc, rr, REG.feria) || inR(cc, rr, REG.urteaga) && rr < 50 && cc > 71) return cc >= 78 ? 'feria' : 'colegio';
      if (inR(cc, rr, REG.colegio)) return rr >= 41 ? 'colegio' : 'patio';
      return 'calle';
    }
    if (inR(cc, rr, REG.arena)) return 'emergencia';
    if (cc >= 112) return 'clinica';
    if (cc >= 104) return 'avenida';
    return cc >= 50 ? 'jardines' : 'torres';
  }
  function zona(x, y) { return tramoAt(x, y); }
  function progress(p) { return Math.max(0, Math.min(1, p.x / ((SUB === 1 ? 124 : 128) * T))); }
  function respawnOk(ch) { return ch === 'V' || ch === 'g' || ch === 'y' || ch === 'Y' || ch === 'P' || ch === 'E' || ch === 'p' || ch === 'v' || ch === 'k' || ch === 'h' || ch === 'a' || ch === 'b' || ch === 'M'; }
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
  function routeCheck(Rarg) {
    var R = Rarg || (ACH.ent && ACH.ent.CFG.radius) || 5, out = { ok: true, tramos: [] }, prevPl = START_HOME;
    var order = SUB === 1 ? ['patio', 'fray', 'puertaFondo', 'feria', 'etelvina', 'pancho', 'arenaPuerta', 'jefe'] : ['aurelio', 'gladys', 'torre4', 'avenida', 'marisol', 'arenaPuerta', 'jefe'];
    order.forEach(function (k) { var r1 = bfs(prevPl, PLACES[k], R); out.tramos.push({ a: k, ok: r1.ok, px: r1.px }); if (!r1.ok) out.ok = false; prevPl = PLACES[k]; });
    return out;
  }
  function spawnCheck() {
    var out = [], ZR = (ACH.ent && ACH.ent.CFG.zRadius) || 5;
    function chk(what, x, y, rad) { if (collideCircle(x, y, rad)) out.push({ what: what, x: Math.round(x), y: Math.round(y) }); }
    chk('inicio', START_HOME.x, START_HOME.y, 5);
    CHECKPOINTS.forEach(function (c2) { chk('punto de control ' + c2.id, c2.x, c2.y, 5); });
    for (var pl in PLACES) chk('lugar ' + pl, PLACES[pl].x, PLACES[pl].y, 5);
    (JM.zSpawns ? JM.zSpawns() : []).forEach(function (s, n) { chk('zombie ' + s.type + '#' + n, s.x, s.y, ZR); });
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
    over: {}, decals: decals, decor: decor, poles: poles, dogSpawns: [], birdSpawns: function () { return SUB === 1 ? [{ x: 45 * T, y: 46 * T, z: 0, pole: false }, { x: 95 * T, y: 30 * T, z: 0, pole: false }] : [{ x: 36 * T, y: 50 * T, z: 0, pole: false }, { x: 80 * T, y: 36 * T, z: 0, pole: false }]; },
    tileAt: tileAt, isSolidTile: isSolidTile, buildProps: buildProps, groundTile: groundTile,
    collideCircle: collideCircle, moveCircle: moveCircle, los: los, inExit: inExit,
    routeCheck: routeCheck, spawnCheck: spawnCheck, SOCIAL: null, lotsBaked: [], cables: [], effFace: effFace,
    bloodPerScreen: bloodPerScreen, propAt: propAt, catSpawns: SUB === 1 ? [{ x: 64 * T, y: 31 * T, mode: 'sleep' }, { x: 104 * T, y: 26 * T, mode: 'lick' }] : [{ x: 26 * T, y: 36.6 * T, mode: 'sit' }],
    FOOD_CARTS: {}, foodCarts: [], hiddenLoot: SUB === 1 ? [{ id: 'gaseosa', x: 61 * T, y: 39 * T, p: 1 }, { id: 'curitas', x: 33 * T, y: 49 * T, p: 0.8 }] : [{ id: 'curitas', x: 58 * T, y: 47 * T, p: 1 }, { id: 'gaseosa', x: 96 * T, y: 36 * T, p: 0.8 }],
    looseDecor: looseDecor,
    level: ID, D: function () { return 0; }, water: [], inWater: function () { return null; }, dynSolids: dynSolids, places: PLACES, doors: {},
    vendors: [], checkpoint: CHECKPOINTS[1], startHome: START_HOME, pizza: null, inExitZone: inExitZone, rotonda: null, mercado: null,
    buildMs: function () { return buildMs; },
    cfgNoche: { atTime: 1e9, triggerX: null, kicker: SUB === 1 ? 'JESÚS MARÍA' : 'SAN FELIPE · 7:00 P.M.' },
    terr: [], stairs: [], checkpoints: CHECKPOINTS, heladeroPath: HELADERO_PATH, dogZones: DOG_ZONES, vista: null, quebrada: null, larco: null,
    tramos: [], vendorSpots: VENDOR_SPOTS, goals: [], ballSpots: [], shops: [], rooms: [], roomAt: function () { return null; },
    tramoAt: tramoAt, terraceAt: function () { return null; }, isStairs: isStairs, inLarco: function () { return false; }, respawnOk: respawnOk, progress: progress,
    bakeExtra: bakeExtra, camUp: 0,
    id: ID, sub: SUB, zona: zona, arena: ARENA, inArena: inArena, regions: REG, fixLayer: function () { }, layerAt: function () { return 'abajo'; }
  };

  /* ---------------- Pasarelas elevadas (capa alta: Alexander pasa por debajo) ---------------- */
  var PAS_CV = [];
  ACH.drawHooks = ACH.drawHooks || { ground: [], ysort: [], air: [], screen: [] };
  if (!Array.isArray(ACH.drawHooks.air)) ACH.drawHooks.air = [];
  if (PASARELAS.length) ACH.drawHooks.air.push(function (ctx, G, cx, cy) {
    if (!ACH.world || ACH.world.id !== ID) return;
    var Vw = (ACH.render && ACH.render.VIEW) || { w: 480, h: 270 };
    PASARELAS.forEach(function (q, i) {
      if (q.x1 - cx < 0 || q.x0 - cx > Vw.w || q.y - 60 - cy > Vw.h || q.y + 30 - cy < 0) return;
      if (!PAS_CV[i] && JM.pasarela) PAS_CV[i] = JM.pasarela(q.x1 - q.x0, false);
      var c = PAS_CV[i]; if (!c) return;
      g2(ctx, c, Math.round(q.x0 - cx), Math.round(q.y - 52 - cy));
    });
    function g2(g, cv, x, y) { g.fillStyle = 'rgba(20,16,30,.18)'; g.fillRect(x + 6, y + 58, cv.width - 6, 10); g.drawImage(cv, x, y); }   // tablero y su sombra en el piso
  });
  if (ACH.lienzo && typeof ACH.lienzo.onRebake === 'function') { try { ACH.lienzo.onRebake(function () { PAS_CV.length = 0; }); } catch (e) { /* nada */ } }

  if (MERCADO) ACH.world.casas = [{ id: 'mercado', c0: MERCADO.c0, r0: MERCADO.r0, c1: MERCADO.c1, r1: MERCADO.r1, alto: 78, puerta: 48, techo: 'plano', muro: [188, 196, 176], dentro: [206, 204, 190], cielo: [122, 128, 134],
    arte: function () { return JM.techoMercado ? JM.techoMercado((MERCADO.c1 - MERCADO.c0 + 1) * T, (MERCADO.r1 - MERCADO.r0 + 1) * T, JM.brandName ? JM.brandName('mercado') : 'MERCADO SAN JOSÉ') : null; } }];

  /* ---------------- El techo del Mercado San José (capa alta): se ve desde afuera y se aparta al entrar ---------------- */
  var TECHO = { cv: null, a: 1 };
  if (MERCADO) ACH.drawHooks.air.push(function (ctx, G, cx, cy) {
    if (!ACH.world || ACH.world.id !== ID || (ACH.iso3d && ACH.iso3d.casas && ACH.iso3d.casas())) return;   // en 3D es geometría (W.casas)
    var x0 = MERCADO.c0 * T, y0 = MERCADO.r0 * T, w = (MERCADO.c1 - MERCADO.c0 + 1) * T, h = (MERCADO.r1 - MERCADO.r0 + 1) * T, p = G.player;
    var inside = !!(p && p.x > x0 && p.x < x0 + w && p.y > y0 && p.y < y0 + h + 4);
    var want = inside ? 0 : 1; TECHO.a += (want - TECHO.a) * 0.15; if (Math.abs(want - TECHO.a) < 0.02) TECHO.a = want;
    if (TECHO.a <= 0.01) return;
    var Vw = (ACH.render && ACH.render.VIEW) || { w: 480, h: 270 };
    if (x0 - cx > Vw.w || x0 + w - cx < 0 || y0 - cy > Vw.h || y0 + h - cy < 0) return;
    if (!TECHO.cv && JM.techoMercado) TECHO.cv = JM.techoMercado(w, h - 6, JM.brandName ? JM.brandName('mercado') : 'MERCADO SAN JOSÉ');
    if (!TECHO.cv) return;
    ctx.globalAlpha = TECHO.a; ctx.drawImage(TECHO.cv, Math.round(x0 - cx), Math.round(y0 - 10 - cy)); ctx.globalAlpha = 1;
  });
  if (ACH.lienzo && typeof ACH.lienzo.onRebake === 'function') { try { ACH.lienzo.onRebake(function () { TECHO.cv = null; }); } catch (e) { /* nada */ } }

  /* ---------------- Sistema: puntos de control (solo suben) ---------------- */
  function cpUpgrade(G, id) {
    var i = -1; for (var k = 0; k < CHECKPOINTS.length; k++) if (CHECKPOINTS[k].id === id) i = k;
    if (!(i > (G.jmCp | 0))) return;
    G.jmCp = i; START.x = CHECKPOINTS[i].x; START.y = CHECKPOINTS[i].y;
    JM.toast && JM.toast('Punto de control: ' + CHECKPOINTS[i].label);
    JM.sfx && JM.sfx('checkpoint', { x: G.player.x, y: G.player.y });
  }
  JM.register({
    name: 'mundo',
    reset: function (G) { G.jmCp = 0; START.x = START_HOME.x; START.y = START_HOME.y; if (G && G.player) { G.player.x = START.x; G.player.y = START.y; } },
    update: function (G) {
      var p = G.player; if (!p) return;
      var tc = Math.floor(p.x / T), tr = Math.floor(p.y / T), t = tramoAt(p.x, p.y);
      if (SUB === 1) {
        if (t === 'patio') cpUpgrade(G, 'patio');
        if (tc >= 78) cpUpgrade(G, 'feria');
        if (tc >= 118 && tc < 123) cpUpgrade(G, 'jefe');
      } else {
        if (tc >= 50) cpUpgrade(G, 'torres');
        if (tc >= 105) cpUpgrade(G, 'avenida');
        if (t === 'clinica' && tc >= 124) cpUpgrade(G, 'jefe');
      }
    }
  });
})();
