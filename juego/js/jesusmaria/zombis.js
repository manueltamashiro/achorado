/* ACHORADO — js/jesusmaria/zombis.js: los zombies de Jesús María (JESUSMARIA.md §3). Mismo patrón que js/barranco/zombis.js.
   Tipos nuevos en ACH.ent.ZT con su comportamiento en ACH.zbeh[tipo]. Skins: un caminante teñido (horneado una vez) por tipo.
     subnivel 1 · escolar (los de siempre, en grupos de 3, en el patio) · jm_profesor (tira tizas a distancia) ·
                  jm_casera (tira tomates; «¡casero, casero!») · jm_cargador (con su saco: embiste en línea recta tras un aviso)
     subnivel 2 · jm_vecino (bata y ruleros) · jm_jockey (rápido, por la pista del viejo hipódromo) ·
                  jm_enfermero (cura +0.5 de vida a los zombies cercanos cada 2 s: tumbarlo primero) · jm_paciente (lento y duro, con su suero)
   API: ACH.jm.zSpawns() · ACH.jm.zombis = { TYPES, shoot(...), state(), spawn(type, x, y) } */
(function () {
  'use strict';
  var ACH = window.ACH = window.ACH || {};
  var JM = ACH.jm = ACH.jm || {}; JM.systems = JM.systems || [];
  if (!JM.register) JM.register = function (s) { if (JM.systems.indexOf(s) < 0) JM.systems.push(s); return s; };
  var ENT = ACH.ent, ZT = ENT && ENT.ZT;
  var SUB = (+window.ACH_JM_SUB === 2) ? 2 : 1;
  if (!ZT) { console.warn('[ACHORADO jm] zombis.js: falta ACH.ent'); return; }

  var TYPES = {
    jm_profesor: { hp: 3, speed: 22, anim: 5.5, sight: 120, dmg: 8, blind: false, lunge: false },
    jm_casera: { hp: 2.5, speed: 26, anim: 6.5, sight: 110, dmg: 8, blind: false, lunge: false },
    jm_cargador: { hp: 4, speed: 24, anim: 6, sight: 120, dmg: 14, blind: false, lunge: false },
    jm_vecino: { hp: 2, speed: 30, anim: 7, sight: 90, dmg: 10, blind: false, lunge: true },
    jm_jockey: { hp: 1.5, speed: 62, anim: 11, sight: 130, dmg: 7, blind: false, lunge: false },
    jm_enfermero: { hp: 2.5, speed: 26, anim: 6.5, sight: 100, dmg: 8, blind: false, lunge: false },
    jm_paciente: { hp: 5, speed: 17, anim: 4.5, sight: 80, dmg: 13, blind: false, lunge: false }
  };
  for (var tk in TYPES) if (!ZT[tk]) ZT[tk] = TYPES[tk];
  var XP = { jm_profesor: 12, jm_casera: 10, jm_cargador: 14, jm_vecino: 8, jm_jockey: 12, jm_enfermero: 14, jm_paciente: 15 };

  function T() { return (ACH.world && ACH.world.T) || 16; }
  function rand(a, b) { return a + Math.random() * (b - a); }
  function dist(ax, ay, bx, by) { var dx = bx - ax, dy = by - ay; return Math.sqrt(dx * dx + dy * dy); }
  function sfx(n, d) { if (JM.sfx) JM.sfx(n, d); }
  function say(z, txt) { if (JM.say) JM.say(txt, { who: 'zombie', x: z.x, y: z.y }, txt); }
  function mkc(w, h) { return JM.mk ? JM.mk(w, h) : (function () { var c = document.createElement('canvas'); c.width = w; c.height = h; return c; })(); }

  /* ---------------- Skins (caminante teñido) ---------------- */
  function zv() { var S = ACH.sprites; return S && (S.zvar = S.zvar || {}); }
  function hasSkin(k) { var Z = zv(), s = null; try { s = Z && Z[k]; } catch (e) { s = null; } return !!(s && (s.move || s.walk)); }
  function baseSkin() {
    var S = ACH.sprites, L = S && S.zvarList, Z = S && S.zvar, i;
    if (!Z) return null;
    if (Array.isArray(L)) for (i = 0; i < L.length; i++) if (L[i].loco === 'camina' && Z[L[i].skin] && Z[L[i].skin].move) return Z[L[i].skin];
    for (var k in Z) if (/^camina_/.test(k) && Z[k] && Z[k].move) return Z[k];
    return null;
  }
  /* Cada tipo usa un caminante dibujado a mano con la ropa que le queda (zvarList de zombis-v013.js) y, si hace falta, se le cambia
     SOLO el color de la ropa conservando la luz y la sombra (recoloreo por luminancia, horneado UNA vez con getImageData al cargar).
     Antes se pintaba un rectángulo plano encima: ropa sin sombra que tapaba la cara («nubes»). */
  var LOOK = {
    jm_enfermero: { base: 'camina_alto_enfermera' },                                   // uniforme de enfermería tal cual
    jm_paciente: { base: 'camina_alto_enfermera', sel: 'claro', col: [150, 196, 214] },  // la misma ropa, celeste de bata de hospital
    jm_profesor: { base: 'camina_altoFlaco_terno' },                                    // terno de profesor
    jm_vecino: { base: 'camina_normalJoroba_floreada' },                                // bata floreada de vecina
    jm_cargador: { base: 'camina_bajoAncho_overol' },                                   // overol de cargador
    jm_casera: { base: 'camina_normalAncho_cocinero', sel: 'claro', col: [84, 156, 214] },   // mandil celeste de casera
    jm_jockey: { base: 'camina_normal_buzo', sel: 'azul', col: [242, 196, 28] }         // chaqueta de jinete amarilla
  };
  function selOf(kind) {
    if (kind === 'claro') return function (r, g, b) { var mx = Math.max(r, g, b), mn = Math.min(r, g, b); return mn > 110 && mx - mn < 46; };
    return function (r, g, b) { return b > r + 18 && b > g + 4; };
  }
  function recolor(src, sel, col) {
    if (!src || !src.width) return src;
    var w = src.width, h = src.height, c = mkc(w, h), g = c.getContext('2d'); g.imageSmoothingEnabled = false; g.drawImage(src, 0, 0);
    try {
      var im = g.getImageData(0, 0, w, h), d = im.data, n = 0;
      for (var i = 0; i < d.length; i += 4) {
        if (d[i + 3] < 8) continue;
        var r = d[i], gg = d[i + 1], b = d[i + 2]; if (!sel(r, gg, b)) continue;
        var L = (0.3 * r + 0.59 * gg + 0.11 * b) / 255, k = 0.25 + 0.95 * L;   // la sombra de la tela se conserva
        d[i] = Math.min(255, Math.round(col[0] * k)); d[i + 1] = Math.min(255, Math.round(col[1] * k)); d[i + 2] = Math.min(255, Math.round(col[2] * k)); n++;
      }
      g.putImageData(im, 0, 0);
    } catch (e) { /* lienzo sin lectura: queda la ropa original */ }
    c.ax = src.ax; c.ay = src.ay;
    return c;
  }
  function mapF(o, fn) { if (Array.isArray(o)) return o.map(fn); return o && o.width ? fn(o) : o; }
  function ensureSkins() {
    var Z = zv(); if (!Z) return;
    var fallback = baseSkin();
    Object.keys(LOOK).forEach(function (k) {
      if (hasSkin(k)) return;
      var L = LOOK[k], B = (Z[L.base] && Z[L.base].move) ? Z[L.base] : fallback; if (!B) return;
      if (!L.sel) { Z[k] = { move: B.move, hurt: B.hurt, dead: B.dead }; return; }
      var f = selOf(L.sel);
      Z[k] = { move: mapF(B.move, function (q) { return recolor(q, f, L.col); }), hurt: B.hurt, dead: mapF(B.dead, function (q) { return recolor(q, f, L.col); }) };
    });
  }

  /* ---------------- Primera persona: el look 3D de cada tipo (cuerpos3d.js, PRIMERA-PERSONA.md «Cuerpos 3D») ----------------
     El sprite recoloreado se mide mal (la gorra sale piel, el mandil sale camisa): aquí va el look a mano, con las medidas del cuerpo
     del caminante base (zlook.bodyOf), la piel de zombie de su tabla y los colores de la ropa de su sprite. Solo se lee: no cambia nada. */
  var C3SK = {
    verde: ['#3f4a44', '#5f6b55', '#7f8c71', '#a3ad8a'], gris: ['#3a3f46', '#575d66', '#7a8189', '#a2a8aa'],
    amarillo: ['#47432f', '#6b663c', '#948a52', '#bab172'], morado: ['#38343f', '#524c5e', '#736d7c', '#989299']
  };
  var C3HAIR = { negro: ['#0e0c0e', '#241e1f', '#3e3434', '#5a4c46'], casta: ['#1c120f', '#3a2519', '#5e402b', '#85603f'], gris: ['#3a3a3a', '#6a6964', '#9a988e', '#c4c1b3'], rubio: ['#4a3c20', '#7a6636', '#a88f4c', '#cdb468'] };
  function c3look(body, o) {
    var ZL = ACH.sprites && ACH.sprites.zlook, bd = null;
    try { bd = ZL && ZL.bodyOf ? ZL.bodyOf(body) : null; } catch (e) { bd = null; }
    var L = { eyes: 'zombie', rot: 1, zombieArms: true, slvR: null, hat: null, legs: 'long', skirt: null, acc: null, deco: '', apron: null, legPat: null, sandal: false, bag: null, backpack: null };
    if (bd) { L.H = bd.hpx; L.head = bd.head - 0.5; L.hip = (bd.legD || 8) + 1.5; L.torso = bd.torso + 1; L.tw = (bd.tw || 9) - 1; L.fat = bd.fat; L.thin = bd.thin; L.hunch = bd.hunch; L.belly = bd.belly; }
    for (var k in o) L[k] = o[k];
    return L;
  }
  var C3T = {
    // el profesor: terno caqui, camisa celeste y corbata, canas; su libro de clase
    jm_profesor: function () { return c3look('altoFlaco', { skin: C3SK.morado, hair: { s: 'cana', c: C3HAIR.gris }, top: ['#54443a', '#76604a', '#9a7f5c', '#c8aa7c'], bot: ['#34281f', '#54443a', '#76604a', '#9c8672'], shoe: '#141216', deco: 'terno', shirt: '#9fb0c4', trim: '#3a3a52', mouth: 'slack', acc: [{ k: 'libro', c: '#2a4a7a', hand: 'L' }] }); },
    // la casera: chaqueta y gorro celestes, pantalón a cuadros, su jaba de tomates
    jm_casera: function () { return c3look('normalAncho', { skin: C3SK.amarillo, hair: { s: 'calvo' }, top: ['#2e5a86', '#437dab', '#569fda', '#61b4f7'], bot: ['#16161c', '#34343c', '#3d719b', '#4b8cc0'], legPat: 'check', shoe: '#1e1c1c', deco: 'cocinero', trim: '#2e5a86', hat: { k: 'gorro', c: '#569fda' }, mouth: 'wide', acc: [{ k: 'caja', c: '#c8302c', hand: 'L' }] }); },
    // el cargador: overol azul sobre camisa óxido, casco amarillo y su saco a la espalda
    jm_cargador: function () { return c3look('bajoAncho', { skin: C3SK.verde, hair: { s: 'corto', c: ['#3a1812', '#6a2c1c', '#984628', '#c4683a'] }, top: ['#5a2a18', '#7a3820', '#984628', '#b8603a'], slv: 'short', bot: ['#16305e', '#244a92', '#3a72c4', '#68a4ec'], deco: 'overol', trim: '#d2d8d4', shoe: '#3a2418', hat: { k: 'casco', c: ['#8a6a0c', '#d29a10', '#f6c820', '#ffec7a'] }, acc: [{ k: 'costal', c: '#c8b48a' }] }); },
    // la vecina: bata floreada turquesa, ruleros y pantuflas
    jm_vecino: function () { return c3look('normalJoroba', { skin: C3SK.gris, hair: { s: 'rulos', c: C3HAIR.negro }, top: ['#1a5a60', '#2a8890', '#48b8b4', '#7ad8d0'], deco: 'floreada', bot: ['#5a4a2e', '#826f46', '#ab9664', '#c8b488'], skirt: { c: '#48b8b4', len: 1.4, flowers: true }, shoe: '#5a3a20', sandal: true, mouth: 'wide' }); },
    // el jinete: chaqueta amarilla con franjas blancas, pantalón de montar blanco, botas y gorra de carrera
    jm_jockey: function () { return c3look('normal', { skin: C3SK.verde, hair: { s: 'corto', c: C3HAIR.casta }, top: ['#63500b', '#a78713', '#d2aa18', '#f2d24a'], deco: 'buzo', trim: '#f2f2ea', bot: ['#a4a6b0', '#cdcfd2', '#f2f2ea', '#fbfaf2'], shoe: '#141216', hat: { k: 'gorra', c: '#d2aa18' }, thin: 1 }); },
    // el enfermero: uniforme blanco con ribete turquesa, zapatillas turquesa y su suero en la mano
    jm_enfermero: function () { return c3look('alto', { skin: C3SK.gris, hair: { s: 'corto', c: C3HAIR.rubio }, top: ['#5c5f6e', '#8f93a2', '#cdcfd2', '#f4f3ec'], slv: 'short', bot: ['#5c5f6e', '#8f93a2', '#cdcfd2', '#f4f3ec'], deco: 'enfermera', trim: '#3a8480', shoe: ['#2a5a58', '#3a8480', '#5eb0a6', '#9adcca'], blood: 1, acc: [{ k: 'botella', c: '#a8e0f0', hand: 'L' }] }); },
    // el paciente: bata celeste de hospital (piernas al aire) y la bolsa del suero
    jm_paciente: function () { return c3look('alto', { skin: C3SK.gris, hair: { s: 'grena', c: C3HAIR.rubio }, top: ['#5a7f8e', '#789dab', '#99c8da', '#ade2f7'], slv: 'short', bot: C3SK.gris, skirt: { c: ['#5a7f8e', '#789dab', '#99c8da', '#ade2f7'], len: 1.3 }, shoe: '#d8dcd6', sandal: true, mouth: 'slack', acc: [{ k: 'botella', c: '#cfefff', hand: 'L' }] }); }
  };
  (function () { var CT = ACH.c3tipos = ACH.c3tipos || {}; for (var k in C3T) CT[k] = (function (f) { return function () { return f(); }; })(C3T[k]); })();
  // poses propias encima de la animación de zombie (ACH.c3poses): solo leen el estado del zombi (jmWind, jmDash...)
  function c3E() { return ACH.cuerpos3d; }
  function c3lanza(p, HB, t, st, z, wind) {   // aviso con el brazo derecho atrás, por encima de la cabeza, y el tirón hacia adelante
    var C3 = c3E(), S = C3.setP, A = C3.addP;
    if (z.jmWind > 0) { st.c3lz = t; var k = Math.min(1, 1 - z.jmWind / wind + 0.3); S(p, HB.uaR, 0, 2.2 + 0.7 * k, -0.25); S(p, HB.faR, 0, 0.6 + 0.6 * k, 0); A(p, HB.torso, 1, 0.15 * k); A(p, HB.torso, 0, -0.25 * k); return; }
    var u = st.c3lz !== undefined ? (t - st.c3lz) / 0.3 : 9;
    if (u >= 0 && u < 1) { S(p, HB.uaR, 0, 2.4 - 1.2 * u, -0.1); S(p, HB.faR, 0, 0.1, 0); A(p, HB.torso, 1, -0.25 * (1 - u)); A(p, HB.torso, 0, 0.3 * (1 - u)); }
  }
  function c3embiste(p, HB, t, st, z, empuja) {   // agazapado en el aviso; en la embestida, inclinado y con los brazos por delante (empuja) o el hombro (carga)
    var C3 = c3E(), S = C3.setP, T = C3.setT, A = C3.addP;
    if (z.jmWind > 0) { T(p, HB.hips, 0, -0.3, -1.2); S(p, HB.thR, 0, 0.6, 0); S(p, HB.shR, 0, -1, 0); S(p, HB.thL, 0, 0.6, 0); S(p, HB.shL, 0, -1, 0); A(p, HB.torso, 1, -0.45); S(p, HB.uaR, 0, 0.6, -0.2); S(p, HB.uaL, 0, 0.6, 0.2); S(p, HB.faR, 0, 0.5, 0); S(p, HB.faL, 0, 0.5, 0); return; }
    if (z.jmDash > 0) {
      A(p, HB.torso, 1, -0.55);
      if (empuja) { S(p, HB.uaR, 0, 1.3, -0.05); S(p, HB.uaL, 0, 1.3, 0.05); S(p, HB.faR, 0, 0.2, 0); S(p, HB.faL, 0, 0.2, 0); }
      else { A(p, HB.torso, 0, 0.5); S(p, HB.uaR, 0, 0.2, -0.1); S(p, HB.faR, 0, 1.6, 0); S(p, HB.uaL, 0, -0.6, 0.2); S(p, HB.faL, 0, 0.6, 0); }
    }
  }
  (function () {
    var CP = ACH.c3poses = ACH.c3poses || {};
    CP.jm_profesor = function (p, HB, t, st, inst, z) { c3lanza(p, HB, t, st, z, 0.45); };   // la tiza
    CP.jm_casera = function (p, HB, t, st, inst, z) { c3lanza(p, HB, t, st, z, 0.45); };     // el tomate
    CP.jm_cargador = function (p, HB, t, st, inst, z) { c3embiste(p, HB, t, st, z, false); };   // carga con el hombro
    CP.jm_jockey = function (p, HB, t, st, inst, z) {   // corre agachado como sobre el caballo, con las riendas por delante
      if (!z.moving) return; var C3 = c3E(), S = C3.setP, A = C3.addP;
      A(p, HB.torso, 1, -0.4); A(p, HB.head, 1, 0.3); S(p, HB.uaR, 0, 0.9, -0.15); S(p, HB.uaL, 0, 0.9, 0.15); S(p, HB.faR, 0, 1.1 + Math.sin(t * 11) * 0.2, 0); S(p, HB.faL, 0, 1.1 + Math.sin(t * 11) * 0.2, 0);
    };
  })();

  /* ---------------- Aparición ---------------- */
  var SP = [];
  function buildSpawns() {
    SP.length = 0;
    function add(type, c, r) { SP.push({ type: type, x: Math.round(c * T()), y: Math.round(r * T()) }); }
    function grupo(type, c, r) { add(type, c - 0.8, r); add(type, c + 0.8, r); add(type, c, r + 1); }
    if (SUB === 1) {
      // Jr. Estados Unidos
      [[14, 53.6], [26, 56], [36, 54.2], [55, 55.6], [80, 53.8], [96, 55.2], [112, 54], [126, 56], [140, 54.4]].forEach(function (q) { add('caminante', q[0], q[1]); });
      // el colegio: escolares en grupos, profesores
      grupo('escolar', 40, 45); grupo('escolar', 48, 24); grupo('escolar', 38, 33); grupo('escolar', 54, 31); grupo('escolar', 62, 46);
      add('jm_profesor', 45, 30); add('jm_profesor', 64, 40); add('jm_profesor', 34, 46.5); add('caminante', 66, 30.5); add('caminante', 25, 46);
      // Av. Horacio Urteaga
      add('caminante', 74, 22); add('caminante', 73.5, 38); add('jm_cargador', 75, 10);
      // el Mercado San José: caseras y cargadores por los pasadizos, la zona de comida y la galería
      [[84, 19.6], [104, 19.6], [114, 24.6], [86, 25.2], [92, 34.6], [104, 34.6], [115, 34.6], [84, 39.6], [112, 39.6], [89.5, 36], [108.5, 22], [99, 45.5], [86, 46.5], [110, 46.5], [95, 14.6], [112, 14.6], [99, 29], [116, 29.2]].forEach(function (q, i) { add(['jm_casera', 'caminante', 'jm_cargador'][i % 3], q[0], q[1]); });
      add('caminante', 120.5, 24); add('caminante', 121, 34);
    } else {
      // la residencial: vecinos por el bulevar, el Ágora y los jardines; caminantes entre los bloques
      [[8, 34.2], [16, 34.2], [24, 40], [30, 25], [38, 30], [46, 36.8], [58, 28], [66, 40], [74, 25], [80, 40], [92, 34.2], [100, 34.2], [45, 47.5]].forEach(function (q) { add('jm_vecino', q[0], q[1]); });
      [[22, 15], [52, 15], [84, 15], [22, 50], [52, 52], [84, 50], [60, 61.6], [40, 61.6]].forEach(function (q) { add('caminante', q[0], q[1]); });
      // jinetes por la pista del viejo hipódromo
      add('jm_jockey', 11.5, 49.6); add('jm_jockey', 4.6, 54.5); add('jm_jockey', 18.4, 54.5);
      // la avenida y la clínica
      add('caminante', 108, 20); add('caminante', 107.5, 42); add('jm_paciente', 109, 30);
      add('jm_enfermero', 116, 27.6); add('jm_paciente', 121.5, 27.4); add('jm_enfermero', 138, 27.4); add('jm_paciente', 150, 27.6); add('jm_vecino', 154, 27.2);
    }
  }
  var NIGHT_SP = SUB === 2 ? [[108, 26, 'jm_paciente'], [109, 46, 'jm_vecino'], [118, 28, 'jm_enfermero'], [100, 34.6, 'jm_vecino'], [96, 50, 'caminante']] : [];
  JM.zSpawns = function () { if (!SP.length && ACH.world) buildSpawns(); return SP.slice(); };

  function mk(type, x, y) {
    var z = ENT.makeZombie(type, x, y, { loco: 'camina' });
    if (ACH.zvar && ACH.zvar.setLoco && z.loco !== 'camina') { try { ACH.zvar.setLoco(z, 'camina', Math.random); } catch (e) { /* nada */ } }
    z.loco = z.loco || 'camina'; z.shield = false; z.low = false; z.punch3 = false;
    z.hp = ZT[type] ? ZT[type].hp : z.hp; z.hpMax = z.hp;
    z.jm = true; z.homeX = x; z.homeY = y;
    if (TYPES[type] && hasSkin(type)) z.skin = type;
    z.flip = Math.random() < 0.5;
    return z;
  }
  function place(G, type, x, y) {
    var W = ACH.world, R = ENT.CFG.zRadius || 5;
    if (W.collideCircle(x, y, R)) return null;
    var z = mk(type, x, y); G.zombies.push(z); return z;
  }
  function spawnAll(G) { ensureSkins(); buildSpawns(); SP.forEach(function (s) { place(G, s.type, s.x, s.y); }); }

  /* ---------------- Proyectiles de los zombies (tizas, tomates) ---------------- */
  var shots = [], splats = [], heals = [];
  function shoot(kind, x, y, tx, ty, speed, dmg) {
    var a = Math.atan2(ty - y, tx - x);
    shots.push({ kind: kind, x: x, y: y, vx: Math.cos(a) * speed, vy: Math.sin(a) * speed, t: 0, life: 1.4, dmg: dmg });
  }
  function hurt(G, dmg, from) {
    var p = G.player, o = { push: { x: p.x - from.x, y: p.y - from.y, f: 18 } };
    if (ENT.hurtPlayer) return ENT.hurtPlayer(G, dmg, o);
    p.hp = Math.max(0, p.hp - dmg); return true;
  }
  function updateShots(G, dt) {
    var p = G.player, W = ACH.world, i;
    for (i = shots.length - 1; i >= 0; i--) {
      var s = shots[i]; s.t += dt; s.x += s.vx * dt; s.y += s.vy * dt;
      var gone = s.t > s.life || W.isSolidTile(Math.floor(s.x / T()), Math.floor(s.y / T()));
      if (!gone && p.hp > 0 && dist(s.x, s.y, p.x, p.y - 8) < 8) { hurt(G, s.dmg, s); gone = true; sfx(s.kind === 'tomate' ? 'jm.tomate' : 'jm.tiza', { x: s.x, y: s.y }); }
      if (gone) { if (s.kind === 'tomate') splats.push({ x: s.x, y: s.y, t: 0 }); shots.splice(i, 1); }
    }
    for (i = splats.length - 1; i >= 0; i--) { splats[i].t += dt; if (splats[i].t > 6) splats.splice(i, 1); }
    for (i = heals.length - 1; i >= 0; i--) { heals[i].t += dt; if (heals[i].t > 0.8) heals.splice(i, 1); }
    // pisar tomate: resbala un poquito
    p.jmSplat = false;
    for (i = 0; i < splats.length; i++) if (dist(splats[i].x, splats[i].y, p.x, p.y) < 9) p.jmSplat = true;
  }

  /* ---------------- Comportamientos (ACH.zbeh) ---------------- */
  var ZB = ACH.zbeh = ACH.zbeh || {};
  function sees(G, z, range) { var p = G.player, W = ACH.world; return p.hp > 0 && dist(z.x, z.y, p.x, p.y) < range && (!W.los || W.los(z.x, z.y - 8, p.x, p.y - 8)); }
  function thrower(kind, range, cdMin, cdMax, speed, dmg, line) {
    return {
      init: function (G, z) { z.jmCD = rand(1, 3); },
      update: function (G, z, dt) {
        if (z.jmCD > 0) z.jmCD -= dt;
        if (z.jmWind > 0) {
          z.jmWind -= dt; z.moving = false; z.flip = G.player.x < z.x;
          if (z.jmWind <= 0) { shoot(kind, z.x, z.y - 18, G.player.x, G.player.y - 8, speed, dmg); sfx('jm.lanza', { x: z.x, y: z.y }); z.jmCD = rand(cdMin, cdMax); }
          return true;
        }
        var d = dist(z.x, z.y, G.player.x, G.player.y);
        if (z.jmCD <= 0 && d < range && d > 28 && (z.state === 'perseguir' || z.state === 'atacar') && sees(G, z, range)) {
          z.jmWind = 0.45; if (Math.random() < 0.4) say(z, line[Math.floor(Math.random() * line.length)]);
          return true;
        }
        return false;
      }
    };
  }
  ZB.jm_profesor = thrower('tiza', 130, 2.4, 3.6, 150, 6, ['¡Silencio en el salón!', '¡A la pizarra!', '¡Saque una hoja!']);
  ZB.jm_casera = thrower('tomate', 110, 2.8, 4.2, 120, 7, ['¡Casero, casero!', '¡Llévate, llévate!', '¡A sol el kilo!']);
  ZB.jm_cargador = {
    init: function (G, z) { z.jmCD = rand(2, 4); },
    update: function (G, z, dt) {
      var p = G.player;
      if (z.jmCD > 0) z.jmCD -= dt;
      if (z.jmWind > 0) { z.jmWind -= dt; z.moving = false; z.flip = p.x < z.x; if (z.jmWind <= 0) { z.jmDash = 0.65; var a = Math.atan2(p.y - z.y, p.x - z.x); z.jmDx = Math.cos(a); z.jmDy = Math.sin(a); say(z, '¡Abran paso, abran paso!'); } return true; }
      if (z.jmDash > 0) {
        z.jmDash -= dt; z.moving = true;
        var hit = ACH.world.moveCircle(z, z.jmDx * 120 * dt, z.jmDy * 120 * dt, ENT.CFG.zRadius || 5);
        if (p.hp > 0 && dist(z.x, z.y, p.x, p.y) < 14 && !z.jmHit) { z.jmHit = true; hurt(G, ZT.jm_cargador.dmg, z); }
        if (hit || z.jmDash <= 0) { z.jmDash = 0; z.jmHit = false; z.jmCD = rand(3, 4.5); if (hit) { z.state = 'golpeado'; z.stunT = 0.9; sfx('jm.choque', { x: z.x, y: z.y }); } }
        return true;
      }
      var d = dist(z.x, z.y, p.x, p.y);
      if (z.jmCD <= 0 && d < 110 && d > 30 && (z.state === 'perseguir' || z.state === 'atacar') && sees(G, z, 110)) { z.jmWind = 0.55; return true; }
      return false;
    }
  };
  ZB.jm_enfermero = {
    init: function (G, z) { z.jmCD = rand(1, 2); },
    update: function (G, z, dt) {
      z.jmCD -= dt; if (z.jmCD > 0) return false;
      z.jmCD = 2;
      var Z = G.zombies, n = 0;
      for (var i = 0; i < Z.length; i++) {
        var o = Z[i]; if (o === z || o.state === 'muerto' || !(o.hpMax > 0) || o.hp >= o.hpMax) continue;
        if (Math.abs(o.x - z.x) > 64 || Math.abs(o.y - z.y) > 64 || dist(o.x, o.y, z.x, z.y) > 64) continue;
        o.hp = Math.min(o.hpMax, o.hp + 0.5); heals.push({ x: o.x, y: o.y - 26, t: 0 }); n++;
      }
      if (n) { sfx('jm.cura', { x: z.x, y: z.y }); if (Math.random() < 0.3) say(z, '¡Su suerito, su suerito!'); }
      return false;
    }
  };

  /* ---------------- XP extra, noche ---------------- */
  function updateZombies(G) {
    var Z = G.zombies;
    for (var i = 0; i < Z.length; i++) {
      var z = Z[i];
      if (z.state === 'muerto' && !z.duerme && !z._jmXp) { z._jmXp = true; var xp = XP[z.type]; if (xp && xp > 8 && ACH.hab && ACH.hab.addXP) { try { ACH.hab.addXP(xp - 8, true); } catch (e) { /* nada */ } } }
      if (z.type === 'jm_paciente' && z.state !== 'muerto') { z.kbx *= 0.5; z.kby *= 0.5; }   // pesado: casi no lo mueve el golpe
    }
  }
  var nightDone = false;
  function nightSpawns(G) {
    if (nightDone || !NIGHT_SP.length) return;
    var N = ACH.noche; if (!(N && N.isNight && N.isNight())) return;
    nightDone = true;
    var cam = G.cam, V = (ACH.render && ACH.render.VIEW) || { w: 480, h: 270 };
    NIGHT_SP.forEach(function (q) { var x = q[0] * T(), y = q[1] * T(); if (x > cam.x - 20 && x < cam.x + V.w + 20 && y > cam.y - 20 && y < cam.y + V.h + 40) return; place(G, q[2], x, y); });
  }
  function respawnPick(p) {   // por delante de Alexander, nunca dentro de la arena del jefe
    var W = ACH.world, c0 = Math.floor(p.x / W.T), c, r;
    for (var k = 0; k < 6; k++) { c = Math.max(2, Math.min(W.COLS - 3, c0 + Math.floor(rand(-10, 34)))); r = Math.floor(rand(3, W.ROWS - 3)); if (!(W.inArena && W.inArena(c * W.T + 8, r * W.T + 8))) break; }
    return { c: c, r: r };
  }

  /* ---------------- Dibujo ---------------- */
  function vis(G, x, y) { var c = G.cam, V = (ACH.render && ACH.render.VIEW) || { w: 480, h: 270 }; return x > c.x - 30 && x < c.x + V.w + 30 && y > c.y - 30 && y < c.y + V.h + 40; }
  function drawShot(g, s, cx, cy) {
    var x = Math.round(s.x - cx), y = Math.round(s.y - cy);
    if (s.kind === 'tiza') { g.fillStyle = '#1c1a22'; g.fillRect(x - 3, y - 1, 6, 3); g.fillStyle = '#f3f3ea'; g.fillRect(x - 2, y, 4, 1); }
    else { g.fillStyle = '#1c1a22'; g.fillRect(x - 3, y - 3, 6, 6); g.fillStyle = '#d8302c'; g.fillRect(x - 2, y - 2, 4, 4); g.fillStyle = '#3e8a3a'; g.fillRect(x - 1, y - 3, 2, 1); }
  }
  JM.zombis = {
    TYPES: TYPES, shoot: shoot,
    spawn: function (type, x, y) { var G = ACH.G; return G ? place(G, type, x, y) : null; },
    state: function () { var G = ACH.G, o = {}; (G ? G.zombies : []).forEach(function (z) { if (z.state !== 'muerto') o[z.type] = (o[z.type] || 0) + 1; }); return { alive: o, shots: shots.length, splats: splats.length }; }
  };
  JM.register({
    name: 'zombis',
    reset: function (G) {
      shots.length = 0; splats.length = 0; heals.length = 0; nightDone = false;
      if (ENT.CFG) { ENT.CFG.respawnBelow = 14; ENT.CFG.cobradorChance = 0; }
      if (ACH.world) ACH.world.respawnPick = respawnPick;
      spawnAll(G);
    },
    onRespawn: function () { shots.length = 0; },
    update: function (G, dt) { updateShots(G, dt); updateZombies(G); nightSpawns(G); },
    speedMul: function (G) { return G.player && G.player.jmSplat ? 0.8 : 1; },
    drawables: function (G, out) {
      splats.forEach(function (s) {
        if (!vis(G, s.x, s.y)) return;
        out.push({ y: -1e5 + s.y, x: s.x, draw: function (g, cx, cy) { g.globalAlpha = Math.max(0, 1 - s.t / 6); g.fillStyle = '#b8282a'; g.fillRect(Math.round(s.x - cx) - 4, Math.round(s.y - cy) - 2, 8, 4); g.fillRect(Math.round(s.x - cx) - 2, Math.round(s.y - cy) - 3, 4, 6); g.globalAlpha = 1; } });
      });
    },
    drawTop: function (g, G, cx, cy) {
      var i;
      for (i = 0; i < shots.length; i++) if (vis(G, shots[i].x, shots[i].y)) drawShot(g, shots[i], cx, cy);
      g.fillStyle = '#4ae07a';
      for (i = 0; i < heals.length; i++) { var h = heals[i], x = Math.round(h.x - cx), y = Math.round(h.y - cy - h.t * 12); g.globalAlpha = 1 - h.t / 0.8; g.fillRect(x - 1, y - 3, 2, 6); g.fillRect(x - 3, y - 1, 6, 2); }
      g.globalAlpha = 1;
    }
  });
})();
