/* ACHORADO — js/lince/despedida.js → las fichas 'caseritamayor' e 'invicto' de ACH.despedida (LINCE.md §8)
     'caseritamayor' · LINCE, AL MEDIODÍA — la plaza de la Municipalidad: la Caserita Mayor se sienta en su banquito, entre puestos
                       volcados y choclos regados; detrás, la Municipalidad de cinco pisos. Vista: la Av. Arequipa con sus edificios.
                       Música: un vals lento (tema propio).            → js/lince/jefe.js al caer la Caserita.
     'invicto'       · CC ARENALES, DE NOCHE — el local de torneos: El Invicto sentado en el piso junto a la mesa de torneo con la torre
                       gamer prendida, pantallas y neones. Vista: el Morro Solar a lo lejos, con la cruz prendida.  → js/lince/jefe.js.
   Además: los retratos de diálogo (ACH.retratos, el generador de retratos-v013.js) de los dos jefes y de los seis sobrevivientes.
   Se carga después de js/cine/despedida.js. Traducciones: js/idiomas/lince.js. */
(function () {
  'use strict';
  var ACH = window.ACH = window.ACH || {};
  var D = ACH.despedida;
  var M = ACH.ln || {};

  /* ---------------- los retratos (entrada, diálogos y contraplano) ---------------- */
  var ZSK = '#8a9a7c';
  var PJS = {
    caseritamayor: { skin: ZSK, hair: '#2a2630', hair2: '#4a4a52', style: 'bun', shirt: '#c83a8a', apron: '#7ab8e4', zombie: 1, blush: 1, earrings: '#e8c22a', name: 'LA CASERITA MAYOR' },
    invicto: { skin: ZSK, hair: '#1c1a22', hair2: '#2a2630', style: 'cap', cap: '#2a2a34', capMark: '#3ad6ff', shirt: '#7a3aff', shirt2: '#3ad6ff', zombie: 1, young: 1, name: 'EL INVICTO' },
    fermin: { skin: '#b8805e', hair: '#d8d8d8', hair2: '#f0f0f0', style: 'boina', beret: '#5a4a3a', shirt: '#8a7a5a', shirt2: '#5e5038', old: 1, stache: '#d0ccc4', glasses: 1, name: 'DON FERMÍN' },
    nelly: { skin: '#a8704e', hair: '#2a2228', hair2: '#4a3a40', style: 'bun', shirt: '#c83a8a', apron: '#4a8ad8', blush: 1, earrings: '#e8c040', name: 'LA CASERA NELLY' },
    donchalo: { skin: '#9a6444', hair: '#2a2228', hair2: '#4a3a3a', style: 'cap', cap: '#c8402c', capMark: '#f3efe2', shirt: '#f3efe2', shirt2: '#c8c4b8', stache: '#2a2228', name: 'DON CHALO' },
    pamela: { skin: '#c08a68', hair: '#3a2a22', hair2: '#5a4032', style: 'pony', pony: 1, shirt: '#e8602a', shirt2: '#2a2a3a', glasses: 1, earrings: '#f2f2ee', name: 'LA SEÑORITA PAMELA' },
    kenji: { skin: '#d0a07a', hair: '#1c1a22', hair2: '#3a3440', style: 'corto', shirt: '#7a3aff', shirt2: '#ff2e88', young: 1, name: 'KENJI' },
    maruja: { skin: '#a8704e', hair: '#8a8a8a', hair2: '#b8b8b8', style: 'sombrero', hat: '#e8d8a8', hatBand: '#3e8a3a', shirt: '#3e8a3a', shirt2: '#2a6a2a', old: 1, blush: 1, cardigan: 1, name: 'DOÑA MARUJA' }
  };
  function installPortraits() {
    var R = ACH.retratos, V = R && R.V013;
    if (!V || !V.PJ) return false;
    R.NOMBRES = R.NOMBRES || {}; R.CON = R.CON || {};
    for (var id in PJS) { if (!V.PJ[id]) V.PJ[id] = PJS[id]; R.NOMBRES[id] = PJS[id].name; R.CON[id] = true; }
    return true;
  }
  installPortraits();
  if (D && D.portrait) { D.portrait('caseritamayor', PJS.caseritamayor); D.portrait('invicto', PJS.invicto); }

  if (!D || !D.register || !D.kit) { try { console.warn('[ACHORADO ln] falta ACH.despedida'); } catch (e) { /* nada */ } return; }
  var K = D.kit, Buf = K.Buf, RNG = K.RNG, bay = K.bay, rc = K.rc, anch = K.anch, pick = K.pick, shade = K.shade, GW = K.GW, GH = K.GH;

  /* =============================== LA CASERITA MAYOR =============================== */
  function edificio(B, r, x, y, w, base, col, floors, lit) {   // un edificio de departamentos con sus ventanas
    B.rect(x, y, w, base - y, col); B.rect(x + w - 3, y, 3, base - y, shade(col, 0.82)); B.rect(x, y, w, 2, shade(col, 1.1));
    var fh = Math.max(6, Math.floor((base - y) / floors));
    for (var f = 0; f < floors; f++) {
      var yy = y + 4 + f * fh; B.rect(x, yy + fh - 2, w, 1, shade(col, 0.88));
      for (var xx = x + 3; xx < x + w - 6; xx += 7) B.rect(xx, yy, 4, Math.max(3, fh - 6), r() < lit ? '#f0d890' : '#5a6a7a');
    }
  }
  function bakeBgCaserita() {
    var r = RNG(511), B = new Buf(GW, GH), i, x, y;
    // el cielo de Lima al mediodía: panza de burro clara
    B.grad(0, 0, GW, 120, ['#c8ccd4', '#d4d6da', '#dcdcdc', '#e2e0da']);
    B.haze(0, 0, GW, 80, '#b8bcc4', function (xx, yy) { return 0.35 - yy / 200 + 0.12 * Math.sin(xx * 0.03 + yy * 0.1); });
    // edificios del fondo
    [[0, 46, 40, '#b8a890', 8], [40, 70, 36, '#a8b0b8', 6], [330, 54, 44, '#c0b4a0', 8], [374, 80, 30, '#a8a098', 5], [404, 40, 76, '#b0b8c0', 10]].forEach(function (e) { edificio(B, r, e[0], e[1], e[2], 150, e[3], e[4], 0.1); });
    // la Municipalidad: cinco pisos, crema con franjas, el ingreso con columnas y su bandera
    var mx = 96, mw = 220, my = 48;
    B.rect(mx, my, mw, 104, '#e8dcc0'); B.rect(mx, my, mw, 4, '#f4ead0'); B.rect(mx + mw - 6, my, 6, 104, '#c8bca0');
    for (var f = 0; f < 5; f++) {
      var fy = my + 8 + f * 18; B.rect(mx, fy + 14, mw, 2, '#c8b890');
      for (x = mx + 8; x < mx + mw - 12; x += 16) { B.rect(x, fy, 10, 11, '#4a6a8a'); B.rect(x, fy, 10, 2, '#6a8aaa'); B.rect(x + 4, fy, 1, 11, '#c8b890'); }
    }
    B.rect(mx + 80, 120, 60, 32, '#d8c8a8'); for (x = mx + 84; x < mx + 140; x += 12) B.rect(x, 122, 4, 30, '#f2ead8');
    B.rect(mx + 96, 130, 28, 22, '#3a2e26');
    B.rect(mx + mw / 2 - 1, my - 26, 2, 26, '#8a8a92'); B.rect(mx + mw / 2 + 1, my - 26, 12, 4, '#d8202c'); B.rect(mx + mw / 2 + 1, my - 22, 12, 4, '#f2f2f2'); B.rect(mx + mw / 2 + 1, my - 18, 12, 4, '#d8202c');
    // la vereda y la plaza: losetas, sardineles, jardineras con árboles
    B.rect(0, 150, GW, 6, '#a8a49c'); B.rect(0, 156, GW, 2, '#8a8680');
    B.grad(0, 158, GW, GH - 158, ['#c8beaa', '#c0b6a2', '#b8ae9a', '#b0a692']);
    for (y = 162; y < GH; y += Math.round(6 + (y - 158) * 0.18)) B.rect(0, y, GW, 1, '#a89e8a');
    for (x = 0; x < GW; x += 24) B.line(x + 12, 158, x * 1.6 - 140, GH, '#aca28e');
    function arbol(cx, by, s) { B.rect(cx - 2, by - 22 * s, 4, 22 * s, '#5a3e26'); B.ell(cx, by - 30 * s, 20 * s, 14 * s, '#3e6a32'); B.ell(cx - 6 * s, by - 34 * s, 12 * s, 9 * s, '#4e7e3e'); B.ell(cx + 8 * s, by - 28 * s, 10 * s, 7 * s, '#36602c'); }
    B.rect(16, 168, 70, 10, '#4a7a3a'); B.rect(16, 176, 70, 3, '#8a8680'); arbol(50, 172, 1.1);
    B.rect(400, 168, 70, 10, '#4a7a3a'); B.rect(400, 176, 70, 3, '#8a8680'); arbol(436, 172, 1.1);
    // puestos volcados al fondo (toldos de colores)
    function volcado(cx, cy, col) { B.poly([[cx - 20, cy], [cx + 18, cy - 8], [cx + 24, cy + 2], [cx - 14, cy + 10]], col); B.rect(cx - 16, cy + 8, 30, 3, '#6a5a4a'); B.rect(cx - 10, cy - 4, 2, 14, '#8a8a92'); }
    volcado(120, 186, '#2a8ad8'); volcado(372, 190, '#e8602a');
    for (i = 0; i < 40; i++) { x = 90 + Math.floor(r() * 320); y = 196 + Math.floor(r() * 60); if (Math.abs(x - 300) < 40 && y > 220) continue; B.rect(x, y, 3, 2, r() < 0.7 ? '#e8c22a' : '#5aaa4a'); }
    return B.done();
  }
  function bakeFrontCaserita() {   // el banquito, la canasta volcada y choclos regados
    var B = new Buf(GW, GH), x;
    B.rect(262, 226, 76, 6, '#131015'); B.rect(264, 224, 72, 4, '#8a5a32'); B.rect(266, 230, 6, 22, '#6a4426'); B.rect(328, 230, 6, 22, '#6a4426');
    B.poly([[360, 246], [400, 236], [410, 254], [370, 262]], '#a8865a'); for (x = 366; x < 404; x += 4) B.line(x, 242, x + 6, 258, '#8a6a42');
    [[392, 258], [406, 262], [384, 266], [418, 256], [346, 264]].forEach(function (q) { B.ell(q[0], q[1], 6, 2.6, '#e8c22a'); B.ell(q[0] + 1, q[1] - 1, 3, 1, '#f8e070'); B.rect(q[0] - 7, q[1], 3, 2, '#5aaa4a'); });
    B.ell(300, 254, 46, 4, '#6a6258', function (xx, yy) { return bay(xx, yy) < 0.5; });
    return B.done();
  }
  function bakeVistaCaserita() {   // 640×270: la Av. Arequipa en perspectiva, con su berma central y sus edificios
    var r = RNG(523), VW = 640, B = new Buf(VW, GH), i, x;
    B.grad(0, 0, VW, 130, ['#c4c8d0', '#d0d2d6', '#dadad8', '#e0ded6']);
    // edificios a los dos lados, cada vez más chicos hacia el fondo
    for (i = 0; i < 10; i++) {
      var k = i / 10, w = 70 - k * 46, h = 160 - k * 110, xl = 0 + i * (30 - k * 8), xr = VW - w - i * (30 - k * 8);
      edificio(B, r, Math.round(xl), Math.round(170 - h), Math.round(w), 170, ['#b8a890', '#a8b0b8', '#c0b4a0', '#b0b8c0', '#c8bca8'][i % 5], Math.max(3, Math.round(12 - k * 9)), 0.08);
      edificio(B, r, Math.round(xr), Math.round(170 - h + 6), Math.round(w), 170, ['#a8b0b8', '#c8bca8', '#b8a890', '#c0b4a0', '#b0b8c0'][i % 5], Math.max(3, Math.round(11 - k * 8)), 0.08);
    }
    // la pista y la berma central con sus árboles
    B.poly([[0, GH], [VW, GH], [360, 160], [280, 160]], '#5a5a62');
    B.poly([[300, GH], [340, GH], [322, 160], [318, 160]], '#6a8a4a');
    for (i = 0; i < 9; i++) { var t = i / 9, yy = 166 + Math.pow(t, 1.6) * 100, s = 0.25 + t * 1.2; B.rect(Math.round(320 - s), Math.round(yy - 14 * s), Math.max(1, Math.round(2 * s)), Math.round(14 * s), '#5a3e26'); B.ell(320, Math.round(yy - 18 * s), 9 * s, 7 * s, '#3e6a32'); }
    for (i = 0; i < 12; i++) { var t2 = i / 12, y2 = 168 + Math.pow(t2, 1.5) * 100; B.rect(Math.round(160 + (1 - t2) * 130), Math.round(y2), Math.max(1, Math.round(6 * t2)), 1, '#f2f2ea'); B.rect(Math.round(470 - (1 - t2) * 130), Math.round(y2), Math.max(1, Math.round(6 * t2)), 1, '#f2f2ea'); }
    // un bus azul (genérico) a medio camino y carros abandonados
    B.rect(372, 196, 56, 22, '#2a5aa8'); B.rect(372, 196, 56, 4, '#4a7ac8'); for (x = 376; x < 424; x += 9) B.rect(x, 202, 6, 6, '#a8c8e8'); B.ell(382, 219, 4, 3, '#1c1a22'); B.ell(418, 219, 4, 3, '#1c1a22');
    B.rect(200, 214, 34, 14, '#c8402c'); B.rect(206, 208, 22, 7, '#a8c8e8'); B.rect(244, 186, 18, 8, '#e8c22a');
    return B.done();
  }
  function liveCaserita(t, calm, g) {
    var i;
    // palomas que picotean los choclos regados
    for (i = 0; i < 3; i++) { var px = 150 + i * 70 + Math.sin(t * 0.6 + i) * 8, py = 236 + i * 8, f = Math.floor(t * 3 + i) % 2; rc(g, '#131015', px - 4, py - 4, 9, 6); rc(g, '#8a8a96', px - 3, py - 3, 7, 4); rc(g, '#5a5a66', px + 2, py - 5 + f, 3, 3); rc(g, '#e8a040', px + 5, py - 4 + f, 1, 1); }
    // la bandera de la Municipalidad flamea
    var fx = 207, fy = 22, w = Math.round(Math.sin(t * 4) * 1.5); rc(g, '#d8202c', fx, fy + w, 12, 4); rc(g, '#f2f2f2', fx, fy + 4 + w, 12, 4); rc(g, '#d8202c', fx, fy + 8 + w, 12, 4);
  }
  function vistaAnimCaserita(camX, tAbs, g) {
    var bx = (tAbs * 6) % 80; g.globalAlpha = 0.6; rc(g, '#f2f2ea', 330 - camX - bx * 0.2, 150, 1, 1); g.globalAlpha = 1;
  }
  function bossCaserita(pose, t) {
    var S = null; try { S = M.lnJefe ? M.lnJefe('caseritamayor') : null; } catch (e) { S = null; }
    if (!S) return null;
    if (pose === 'cae') return anch(S.hurt);
    if (pose === 'señala') return anch(S.wind || pick(S.idle, 0));
    return anch(S.sentado ? S.sentado[0] : pick(S.idle, Math.floor(t * 1.2) % 2));
  }
  D.register('caseritamayor', {
    key: 'achorado.cine.caseritamayor.v1', dlgId: 'lince.despedida.caserita', quien: 'caseritamayor', alias: ['caseritamayor'], nombre: 'LA CASERITA MAYOR',
    label: ['LINCE, AL MEDIODÍA', 'La plaza de la Municipalidad'],
    vistaLabel: ['LA AV. AREQUIPA', 'Las computadoras se fueron al Arenales'],
    caras: { boss: 'triste', alex: 'serio' },
    panel: ['#2a1e2a', '#c83a8a', '#7ab8e4'],
    bossX: 300, bossY: 232, alexX: 196, alexY: 246, sitDrop: 6, frontOver: true, cropY: 300,
    bakeAll: function () { return { bg: bakeBgCaserita(), front: bakeFrontCaserita(), vista: bakeVistaCaserita() }; },
    live: liveCaserita, vistaAnim: vistaAnimCaserita, exitTo: [-30, 200],
    boss: bossCaserita,
    lines: [{ quien: 'caseritamayor', cara: 'triste', texto: 'Cuarenta años vendiendo en este barrio, hijito… y hoy le tiré choclos a un cliente.' }],
    music: { bpm: 66, root: 57, prog: [[0, 3, 7], [5, 8, 12], [-2, 2, 5], [3, 7, 10]], mel: [7, 5, 3, 7, 10, 8, 7, 3], tone: 'guitar', amb: 'none' },
    exitDir: -1
  });

  /* =============================== EL INVICTO =============================== */
  function bakeBgInvicto() {
    var r = RNG(611), B = new Buf(GW, GH), i, x, y;
    // la pared del local, de noche: morado oscuro con neones
    B.grad(0, 0, GW, 160, ['#141022', '#1a1430', '#20183a', '#261c44']);
    B.rect(0, 26, GW, 2, '#ff2e88'); B.rect(0, 28, GW, 1, '#8a1a50'); B.rect(0, 150, GW, 2, '#3ad6ff'); B.rect(0, 152, GW, 1, '#1a6a8a');
    B.haze(0, 20, GW, 14, '#ff2e88', function (xx, yy) { return 0.25 - Math.abs(yy - 27) / 30; });
    B.haze(0, 144, GW, 14, '#3ad6ff', function (xx, yy) { return 0.25 - Math.abs(yy - 151) / 30; });
    // las tres pantallas grandes (brillan sin logos)
    [[60, 44, 100, 70], [190, 36, 110, 78], [330, 44, 100, 70]].forEach(function (s, n) {
      B.rect(s[0] - 3, s[1] - 3, s[2] + 6, s[3] + 6, '#0b0a14'); B.grad(s[0], s[1], s[2], s[3], n === 1 ? ['#3a1a6a', '#5a2a9a', '#7a3aff', '#4a1e9a'] : ['#0a3a5a', '#1a6a8a', '#2a8ab8', '#1a5a7a']);
      for (y = s[1] + 2; y < s[1] + s[3]; y += 3) B.rect(s[0], y, s[2], 1, n === 1 ? '#4a2088' : '#14506a');
      B.haze(s[0] - 10, s[1] + s[3], s[2] + 20, 20, n === 1 ? '#7a3aff' : '#3ad6ff', function (xx, yy) { return 0.2 - (yy - s[1] - s[3]) / 100; });
    });
    // la del medio: un trofeo pixelado y estrellas (sin texto ni marcas)
    B.rect(238, 58, 14, 12, '#e8c22a'); B.rect(242, 70, 6, 8, '#e8c22a'); B.rect(236, 78, 18, 3, '#e8c22a'); B.rect(234, 60, 4, 6, '#e8c22a'); B.rect(252, 60, 4, 6, '#e8c22a'); B.rect(240, 60, 4, 4, '#fff0a0');
    for (i = 0; i < 12; i++) B.set(200 + Math.floor(r() * 90), 42 + Math.floor(r() * 66), '#fff0a0');
    // el piso de alfombra con su cuadrícula de neón
    B.grad(0, 160, GW, GH - 160, ['#1c1428', '#20162e', '#241a34', '#281c38']);
    for (y = 166; y < GH; y += Math.round(6 + (y - 160) * 0.2)) B.rect(0, y, GW, 1, '#2e2048');
    for (x = -200; x < GW + 200; x += 40) B.line(240 + (x - 240) * 0.35, 160, x, GH, '#2e2048');
    // sillas gamer volcadas y monitores apagados en mesas del fondo
    function mesa(cx, by) { B.rect(cx - 30, by - 12, 60, 4, '#2a2a34'); B.rect(cx - 28, by - 8, 3, 10, '#1c1a22'); B.rect(cx + 25, by - 8, 3, 10, '#1c1a22'); B.rect(cx - 12, by - 30, 24, 16, '#0b0a14'); B.rect(cx - 11, by - 29, 22, 13, '#1a2a3a'); B.rect(cx - 1, by - 14, 2, 3, '#2a2a34'); }
    mesa(70, 186); mesa(410, 186);
    function silla(cx, by, tip) { if (tip) { B.rect(cx - 14, by - 8, 26, 8, '#1c1a22'); B.rect(cx - 12, by - 7, 10, 6, '#ff2e88'); B.ell(cx + 14, by - 2, 3, 3, '#131015'); } else { B.rect(cx - 7, by - 34, 14, 20, '#1c1a22'); B.rect(cx - 5, by - 32, 10, 6, '#ff2e88'); B.rect(cx - 9, by - 16, 18, 5, '#1c1a22'); B.rect(cx - 1, by - 11, 2, 8, '#5a5a62'); B.ell(cx - 6, by - 2, 2, 2, '#131015'); B.ell(cx + 6, by - 2, 2, 2, '#131015'); } }
    silla(130, 200, true); silla(452, 214, false); silla(26, 222, true);
    // cables y latas en el piso
    for (i = 0; i < 18; i++) { x = Math.floor(r() * GW); y = 200 + Math.floor(r() * 66); B.rect(x, y, 3, 2, r() < 0.5 ? '#3ad6ff' : '#8a8a92'); }
    return B.done();
  }
  function bakeFrontInvicto() {   // la mesa de torneo con la torre gamer encendida (la que Alexander se lleva)
    var B = new Buf(GW, GH);
    B.rect(330, 204, 120, 6, '#131015'); B.rect(332, 206, 116, 4, '#3a3a48'); B.rect(336, 210, 4, 40, '#1c1a22'); B.rect(440, 210, 4, 40, '#1c1a22');
    // la torre
    B.rect(394, 150, 34, 56, '#131015'); B.rect(396, 152, 30, 52, '#2a2a34'); B.rect(418, 152, 8, 52, '#22222c');
    B.rect(398, 156, 18, 34, '#3a4a6a'); B.rect(400, 160, 14, 2, '#ff2e88'); B.rect(400, 168, 14, 2, '#3ad6ff'); B.rect(400, 176, 14, 2, '#7a3aff'); B.ell(406, 196, 3, 3, '#1fe07a');
    // un monitor y el mando del campeón
    B.rect(344, 166, 40, 28, '#0b0a14'); B.rect(346, 168, 36, 22, '#2a1a4a'); B.rect(362, 194, 4, 10, '#1c1a22'); B.rect(354, 202, 20, 3, '#1c1a22');
    B.rect(300, 252, 16, 7, '#2a2a34'); B.rect(302, 254, 2, 3, '#f3efe2'); B.rect(312, 254, 2, 2, '#c8202c');
    return B.done();
  }
  function bakeVistaInvicto() {   // 640×270: de noche, por la ventana: la ciudad y el Morro Solar a lo lejos con la cruz prendida
    var r = RNG(633), VW = 640, B = new Buf(VW, GH), i, x, y;
    B.grad(0, 0, VW, 150, ['#0c0a1c', '#141230', '#1c1840', '#2a2048', '#3a2a50']);
    for (i = 0; i < 70; i++) B.set(Math.floor(r() * VW), Math.floor(r() * 90), r() < 0.7 ? '#8a8aa8' : '#e8e0d0');
    // el Morro Solar y la cruz
    B.poly([[220, 150], [300, 118], [370, 100], [430, 96], [490, 104], [560, 122], [640, 140], [640, 152], [220, 152]], '#1a1626');
    B.haze(220, 90, 420, 62, '#3a2a50', function (xx, yy) { return 0.25 + 0.1 * Math.sin(xx * 0.04); });
    B.rect(428, 72, 3, 24, '#f2ead0'); B.rect(422, 78, 15, 3, '#f2ead0');
    B.haze(410, 60, 40, 40, '#fff0c0', function (xx, yy) { var d = Math.hypot(xx - 430, yy - 82); return d < 20 ? 0.35 * (1 - d / 20) : 0; });
    // la ciudad de noche hasta abajo
    B.grad(0, 150, VW, GH - 150, ['#1c1a2a', '#201c30', '#241e36', '#28203a']);
    for (x = 0; x < VW; x += 6) { var h = 6 + Math.floor(r() * 30); B.rect(x, 152 - h, 6, h + 2, x % 12 ? '#1c1a2a' : '#22202e'); if (r() < 0.6) B.set(x + 2, 154 - h + Math.floor(r() * h), '#f0d890'); }
    for (i = 0; i < 520; i++) { x = Math.floor(r() * VW); y = 156 + Math.floor(Math.pow(r(), 0.7) * 110); B.set(x, y, r() < 0.75 ? '#f0d890' : '#d8e8f0'); }
    // el marco de la ventana del CC, con neón
    B.rect(0, 0, VW, 8, '#131015'); B.rect(0, GH - 10, VW, 10, '#131015'); B.rect(0, 8, VW, 1, '#ff2e88');
    return B.done();
  }
  function liveInvicto(t, calm, g) {
    // las pantallas titilan y la torre late
    var on = 0.15 + 0.1 * Math.sin(t * 3);
    g.globalAlpha = on; rc(g, '#7a3aff', 190, 36, 110, 78); g.globalAlpha = 1;
    g.globalAlpha = 0.3 + 0.3 * Math.sin(t * 4); rc(g, '#1fe07a', 403, 193, 6, 6); g.globalAlpha = 1;
    var k = Math.floor(t * 2) % 3; rc(g, ['#ff2e88', '#3ad6ff', '#7a3aff'][k], 400, 160 + k * 8, 14, 2);
  }
  function vistaAnimInvicto(camX, tAbs, g) {
    var lx = 429 - camX, on = (Math.sin(tAbs * 1.5) > -0.6) ? 1 : 0.6;
    g.globalAlpha = 0.25 * on; rc(g, '#fff0c0', lx - 6, 74, 15, 22); g.globalAlpha = 1;
    // la luz verde del laboratorio en la ladera
    var gon = Math.sin(tAbs * 4) > 0 ? 1 : 0.35; g.globalAlpha = gon; rc(g, '#8affb8', 470 - camX, 112, 3, 3); g.globalAlpha = 1;
  }
  function bossInvicto(pose, t) {
    var S = null; try { S = M.lnJefe ? M.lnJefe('invicto') : null; } catch (e) { S = null; }
    if (!S) return null;
    if (pose === 'cae') return anch(S.extra || S.hurt);
    if (pose === 'señala') return anch(S.wind || pick(S.idle, 0));
    return anch(S.sentado ? S.sentado[0] : pick(S.idle, Math.floor(t * 1.2) % 2));
  }
  D.register('invicto', {
    key: 'achorado.cine.invicto.v1', dlgId: 'lince.despedida.invicto', quien: 'invicto', alias: ['invicto'], nombre: 'EL INVICTO',
    label: ['CC ARENALES, DE NOCHE', 'El local de torneos'],
    vistaLabel: ['AL SUR, EL MORRO SOLAR', 'La cruz sigue prendida'],
    caras: { boss: 'triste', alex: 'serio' },
    panel: ['#141022', '#7a3aff', '#3ad6ff'],
    bossX: 270, bossY: 236, alexX: 170, alexY: 246, sitDrop: 8, frontOver: true, cropY: 300,
    bakeAll: function () { return { bg: bakeBgInvicto(), front: bakeFrontInvicto(), vista: bakeVistaInvicto() }; },
    live: liveInvicto, vistaAnim: vistaAnimInvicto, exitTo: [410, 214],
    boss: bossInvicto,
    lines: [{ quien: 'invicto', cara: 'triste', texto: 'Nunca nadie me había ganado… GG, causa.' }],
    music: { bpm: 74, root: 52, prog: [[0, 3, 7], [-4, 0, 3], [-2, 2, 5], [-5, -2, 2]], mel: [7, 10, 12, 10, 7, 3, 5, 2], tone: 'piano', amb: 'none' },
    exitDir: 1
  });
})();
