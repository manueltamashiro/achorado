/* ACHORADO — js/pueblolibre/zombis.js: los zombies de Pueblo Libre (PUEBLOLIBRE.md §4). Copia adaptada de js/jesusmaria/zombis.js.
   Tipos nuevos en ACH.ent.ZT con su comportamiento en ACH.zbeh[tipo]. Skins: un caminante dibujado a mano con la ropa que le queda, recoloreado.
     subnivel 1 · pl_beata (con rosario; lenta; al verte LLAMA a los de alrededor) · pl_mozo (tira platos a distancia) ·
                  pl_cocinero (cucharón; deja aceite que resbala) · pl_bodeguero (empuja una barrica en línea recta tras un aviso)
     subnivel 2 · escolar (los de siempre) · pl_recluta (marchan en fila detrás de un cabo: si cae el primero, se dispersan) ·
                  pl_cachinero (escondido entre la mercadería: sale de sorpresa) · pl_juguero (tira jugo: charco pegajoso)
   API: ACH.pl.zSpawns() · ACH.pl.zombis = { TYPES, shoot(...), state(), spawn(type, x, y) } */
(function () {
  'use strict';
  var ACH = window.ACH = window.ACH || {};
  var JM = ACH.pl = ACH.jm = ACH.jm || {}; JM.systems = JM.systems || [];
  if (!JM.register) JM.register = function (s) { if (JM.systems.indexOf(s) < 0) JM.systems.push(s); return s; };
  var ENT = ACH.ent, ZT = ENT && ENT.ZT;
  var SUB = (+window.ACH_PL_SUB === 2) ? 2 : 1;
  if (!ZT) { console.warn('[ACHORADO pl] zombis.js: falta ACH.ent'); return; }

  var TYPES = {
    pl_beata: { hp: 2.5, speed: 20, anim: 5, sight: 120, dmg: 8, blind: false, lunge: false },
    pl_mozo: { hp: 2.5, speed: 34, anim: 8, sight: 120, dmg: 8, blind: false, lunge: false },
    pl_cocinero: { hp: 3.5, speed: 24, anim: 6, sight: 100, dmg: 12, blind: false, lunge: false },
    pl_bodeguero: { hp: 4, speed: 22, anim: 5.5, sight: 120, dmg: 13, blind: false, lunge: false },
    pl_recluta: { hp: 2.5, speed: 36, anim: 8.5, sight: 120, dmg: 9, blind: false, lunge: false },
    pl_cachinero: { hp: 3, speed: 30, anim: 7, sight: 70, dmg: 10, blind: false, lunge: true },
    pl_juguero: { hp: 2.5, speed: 26, anim: 6.5, sight: 110, dmg: 8, blind: false, lunge: false }
  };
  for (var tk in TYPES) if (!ZT[tk]) ZT[tk] = TYPES[tk];
  var XP = { pl_beata: 10, pl_mozo: 12, pl_cocinero: 13, pl_bodeguero: 14, pl_recluta: 11, pl_cachinero: 12, pl_juguero: 10 };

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
    pl_beata: { base: 'camina_normalJoroba_floreada', sel: 'claro', col: [70, 64, 80] },          // de negro, con su mantilla
    pl_mozo: { base: 'camina_altoFlaco_terno', sel: 'azul', col: [236, 232, 220] },               // chaqueta blanca de mozo
    pl_cocinero: { base: 'camina_normalAncho_cocinero' },                                          // mandil y gorro de cocina
    pl_bodeguero: { base: 'camina_bajoAncho_overol', sel: 'azul', col: [120, 70, 40] },           // mandil de cuero de bodeguero
    pl_recluta: { base: 'camina_normal_buzo', sel: 'azul', col: [84, 104, 62] },                   // uniforme verde oliva
    pl_cachinero: { base: 'camina_normalJoroba_floreada', sel: 'claro', col: [150, 120, 90] },     // chompa vieja
    pl_juguero: { base: 'camina_normalAncho_cocinero', sel: 'claro', col: [240, 140, 40] }         // mandil naranja de juguería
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
     El sprite recoloreado se mide mal (el gorro sale piel, el mandil sale camisa): aquí va el look a mano, con las medidas del cuerpo
     del caminante base (zlook.bodyOf), la piel de zombie de su tabla y los colores de la ropa de su sprite. Solo se lee: no cambia nada. */
  var C3SK = {
    verde: ['#3f4a44', '#5f6b55', '#7f8c71', '#a3ad8a'], gris: ['#3a3f46', '#575d66', '#7a8189', '#a2a8aa'],
    amarillo: ['#47432f', '#6b663c', '#948a52', '#bab172'], morado: ['#38343f', '#524c5e', '#736d7c', '#989299'], marron: ['#38292a', '#573f35', '#7a5a45', '#9f7d62']
  };
  var C3HAIR = { negro: ['#0e0c0e', '#241e1f', '#3e3434', '#5a4c46'], casta: ['#1c120f', '#3a2519', '#5e402b', '#85603f'], gris: ['#3a3a3a', '#6a6964', '#9a988e', '#c4c1b3'] };
  var C3CASCO = ['#8a6a0c', '#d29a10', '#f6c820', '#ffec7a'];
  function c3look(body, o) {
    var ZL = ACH.sprites && ACH.sprites.zlook, bd = null;
    try { bd = ZL && ZL.bodyOf ? ZL.bodyOf(body) : null; } catch (e) { bd = null; }
    var L = { eyes: 'zombie', rot: 1, zombieArms: true, slvR: null, hat: null, legs: 'long', skirt: null, acc: null, deco: '', apron: null, legPat: null, sandal: false, bag: null, backpack: null };
    if (bd) { L.H = bd.hpx; L.head = bd.head - 0.5; L.hip = (bd.legD || 8) + 1.5; L.torso = bd.torso + 1; L.tw = (bd.tw || 9) - 1; L.fat = bd.fat; L.thin = bd.thin; L.hunch = bd.hunch; L.belly = bd.belly; }
    for (var k in o) L[k] = o[k];
    return L;
  }
  var C3T = {
    // la beata: mantilla negra sobre la cabeza, blusa floreada, falda larga y su misal
    pl_beata: function () { return c3look('normalJoroba', { skin: C3SK.gris, hair: { s: 'largo', c: C3HAIR.negro }, hat: { k: 'velo', c: ['#1a1820', '#2a2632', '#3f3948', '#5a5468'] }, top: ['#1a5a60', '#2a8890', '#48b8b4', '#7ad8d0'], deco: 'floreada', bot: ['#2a2432', '#3f3948', '#4a4455', '#5a5468'], skirt: { c: ['#2a2432', '#3f3948', '#4a4455', '#5a5468'], len: 1.7 }, shoe: '#141216', mouth: 'wide', acc: [{ k: 'libro', c: '#1c1a22', hand: 'L' }] }); },
    // el mozo: chaqueta caqui, camisa blanca, corbata michi y su botella de vino
    pl_mozo: function () { return c3look('altoFlaco', { skin: C3SK.morado, hair: { s: 'cana', c: C3HAIR.gris }, top: ['#54443a', '#76604a', '#9a7f5c', '#c8aa7c'], bot: ['#16141a', '#2c2832', '#4a4452', '#6c6678'], shoe: '#141216', deco: 'terno', shirt: '#d3d0c5', trim: '#1c1a22', mouth: 'slack', acc: [{ k: 'botella', c: '#5a1a2a', hand: 'L' }] }); },
    // el cocinero: chaqueta y gorro blancos, pantalón a cuadros, cucharón
    pl_cocinero: function () { return c3look('normalAncho', { skin: C3SK.amarillo, hair: { s: 'calvo' }, top: ['#5c5f6e', '#8f93a2', '#cdcfd2', '#f4f3ec'], bot: ['#16161c', '#34343c', '#7e7e86', '#c4c4c6'], legPat: 'check', shoe: '#1e1c1c', deco: 'cocinero', trim: '#4a4a52', hat: { k: 'toque', c: ['#6a6c78', '#a4a6b0', '#dcdcda', '#fbfaf2'] }, blood: 1, mouth: 'wide', acc: [{ k: 'cucharon' }] }); },
    // el bodeguero: mandil de cuero sobre camisa óxido, casco amarillo
    pl_bodeguero: function () { return c3look('bajoAncho', { skin: C3SK.verde, hair: { s: 'corto', c: C3HAIR.casta }, top: ['#5a2a18', '#7a3820', '#984628', '#b8603a'], slv: 'short', bot: ['#2a180c', '#3e2415', '#633a21', '#7e4c2c'], deco: 'overol', trim: '#d2d8d4', shoe: '#3a2418', hat: { k: 'casco', c: C3CASCO } }); },
    // el recluta: buzo verde olivo con franjas blancas, botas
    pl_recluta: function () { return c3look('normal', { skin: C3SK.verde, hair: { s: 'corto', c: C3HAIR.casta }, top: ['#2b3520', '#3a482b', '#495a36', '#6a7c50'], deco: 'buzo', trim: '#f2f2ea', bot: ['#16190f', '#222b19', '#3a482b', '#4b5d37'], shoe: '#141216' }); },
    // el cachinero: chullo y chompa marrones viejos sobre la blusa floreada, con su caja de cachivaches
    pl_cachinero: function () { return c3look('normalJoroba', { skin: C3SK.marron, hair: { s: 'grena', c: C3HAIR.negro }, hat: { k: 'chullo', c: ['#4a3a2a', '#6d5741', '#866b51', '#9f7f60'] }, top: ['#1a5a60', '#2a8890', '#48b8b4', '#7ad8d0'], deco: 'floreada', slvR: ['#4a3a2a', '#6d5741', '#866b51', '#9f7f60'], bot: ['#5a4a2e', '#826f46', '#ab9664', '#c8b488'], shoe: '#5a3a20', mouth: 'wide', acc: [{ k: 'caja', c: '#8a6a4a', hand: 'L' }] }); },
    // el juguero: chaqueta y gorro naranjas, pantalón a cuadros, su vaso de jugo
    pl_juguero: function () { return c3look('normalAncho', { skin: C3SK.amarillo, hair: { s: 'calvo' }, top: ['#8a4a12', '#c07020', '#f58f29', '#ffa52f'], bot: ['#16161c', '#34343c', '#ad651d', '#d77d24'], legPat: 'check', shoe: '#1e1c1c', deco: 'cocinero', trim: '#8a4a12', hat: { k: 'toque', c: ['#8a4a12', '#d17a23', '#ff962b', '#ffc070'] }, mouth: 'slack', acc: [{ k: 'vaso', hand: 'L' }] }); }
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
    CP.pl_mozo = function (p, HB, t, st, inst, z) { c3lanza(p, HB, t, st, z, 0.45); };      // el plato
    CP.pl_juguero = function (p, HB, t, st, inst, z) { c3lanza(p, HB, t, st, z, 0.45); };   // el jugo
    CP.pl_bodeguero = function (p, HB, t, st, inst, z) { c3embiste(p, HB, t, st, z, true); };   // empuja su barrica
    CP.pl_beata = function (p, HB, t, st, inst, z) {   // el grito: los brazos al cielo y la cabeza atrás (dura un momento después de gritar)
      if (!(z.jmCD > 7.2)) return; var C3 = c3E(), S = C3.setP, A = C3.addP, w = Math.sin(t * 14) * 0.15;
      S(p, HB.uaR, 0, 2.7, -0.35 + w); S(p, HB.uaL, 0, 2.7, 0.35 - w); S(p, HB.faR, 0, 0.3, 0); S(p, HB.faL, 0, 0.3, 0); A(p, HB.torso, 1, 0.2); A(p, HB.head, 1, 0.45);
    };
    CP.pl_cocinero = function (p, HB, t, st, inst, z) {   // pegando: el cucharón arriba y abajo, como en la olla
      if (z.state !== 'atacar') return; var C3 = c3E(), S = C3.setP, u = (Math.sin(t * 9) + 1) / 2;
      S(p, HB.uaR, 0, 1.2 + 1.5 * u, -0.15); S(p, HB.faR, 0, 0.3 + 0.6 * (1 - u), 0);
    };
    CP.pl_recluta = function (p, HB, t, st, inst, z) {   // en fila detrás del cabo: erguido, marcando el paso con los brazos rígidos
      if (!(z.plN > 0) || z.plSuelto) return; var C3 = c3E(), S = C3.setP, A = C3.addP, sw = z.moving ? Math.sin(t * 8) * 0.55 : 0;
      A(p, HB.torso, 1, 0.15); S(p, HB.uaR, 0, sw, -0.06); S(p, HB.uaL, 0, -sw, 0.06); S(p, HB.faR, 0, 0.1, 0); S(p, HB.faL, 0, 0.1, 0);
    };
    CP.pl_cachinero = function (p, HB, t, st, inst, z) {   // escondido entre la mercadería: en cuclillas, abrazado a las rodillas
      if (!z.plOculto) return; var C3 = c3E(), S = C3.setP, T = C3.setT, A = C3.addP, d = inst.d || {};
      T(p, HB.hips, 0, -0.8, -(d.thigh || 5) * 0.9); S(p, HB.thR, 0, 1.9, -0.15); S(p, HB.shR, 0, -2.2, 0); S(p, HB.thL, 0, 1.9, 0.15); S(p, HB.shL, 0, -2.2, 0);
      A(p, HB.torso, 1, -0.5); S(p, HB.uaR, 0, 0.9, -0.1); S(p, HB.faR, 0, 1.2, 0); S(p, HB.uaL, 0, 0.9, 0.1); S(p, HB.faL, 0, 1.2, 0); A(p, HB.head, 1, 0.3);
    };
  })();

  /* ---------------- Aparición ---------------- */
  var SP = [];
  function buildSpawns() {
    SP.length = 0;
    function add(type, c, r) { SP.push({ type: type, x: Math.round(c * T()), y: Math.round(r * T()) }); }
    function grupo(type, c, r) { add(type, c - 0.8, r); add(type, c + 0.8, r); add(type, c, r + 1); }
    if (SUB === 1) {
      // el Jr. San Martín
      [[16, 54], [30, 55.6], [44, 54.2], [62, 55], [84, 53.8], [100, 55.4], [128, 54.2], [146, 55.6], [160, 54]].forEach(function (q) { add('caminante', q[0], q[1]); });
      // la Plaza Bolívar: beatas y caminantes
      [[20, 37], [30, 44], [42, 30], [50, 44], [24, 24.6], [46, 24.6], [12, 37.4]].forEach(function (q, i) { add(i % 2 ? 'caminante' : 'pl_beata', q[0], q[1]); });
      // la iglesia y el callejón
      add('pl_beata', 21.5, 14.6); add('pl_beata', 33.5, 18.6); add('pl_beata', 27.5, 11.4); add('caminante', 43, 6); add('caminante', 43, 18);
      // la calle que sube
      add('caminante', 76.5, 12); add('caminante', 76.5, 40);
      // la taberna: mozos en el comedor, cocineros, bodegueros
      [[108.5, 42], [118.5, 42], [113.5, 46.4], [104, 46], [123.5, 47]].forEach(function (q) { add('pl_mozo', q[0], q[1]); });
      add('caminante', 133, 42.4); add('pl_mozo', 137, 49);
      add('pl_cocinero', 106, 27); add('pl_cocinero', 114, 29); add('pl_cocinero', 110, 24.6);
      add('pl_bodeguero', 125, 27); add('pl_bodeguero', 134, 26.6); add('caminante', 129, 30.4);
    } else {
      // la Av. General Vivanco
      [[14, 54], [36, 55.6], [58, 54.2], [86, 55], [112, 53.8], [140, 55.4], [160, 54.2]].forEach(function (q) { add('caminante', q[0], q[1]); });
      // el colegio: escolares en grupos
      grupo('escolar', 22, 45); grupo('escolar', 30, 30); grupo('escolar', 40, 36); grupo('escolar', 22, 24); grupo('escolar', 36, 46);
      add('caminante', 44, 30); add('caminante', 10, 46);
      // el parque y el cuartel: reclutas en fila (el primero es el cabo) y caminantes
      [[56, 31.4], [86, 31.4], [73, 20], [73, 44]].forEach(function (q, k) { for (var j = 0; j < 4; j++) SP.push({ type: 'pl_recluta', x: Math.round((q[0] - (k % 2 ? -1 : 1) * j * 1.2) * T()), y: Math.round(q[1] * T()), fila: k, n: j }); });
      [[56, 16], [90, 22], [60, 44], [90, 44], [66, 10.4]].forEach(function (q) { add('caminante', q[0], q[1]); });
      // la Calle Loreto
      add('caminante', 101.5, 14); add('pl_recluta', 101.5, 44); add('caminante', 102, 34);
      // el mercado: cachineros escondidos, jugueros, caminantes por los pasadizos
      [[113, 12.5], [119, 12.5], [126, 14], [131, 16.5], [137, 20.5], [143, 16.5], [113, 26.2], [134, 26.2], [140, 26.2], [113, 36.5], [119, 40.5], [131, 44.5], [143, 40.5], [137, 32.5], [119, 48.6], [140, 48.6]].forEach(function (q, i) { add(['pl_cachinero', 'caminante', 'pl_cachinero', 'pl_juguero'][i % 4], q[0], q[1]); });
      add('pl_juguero', 112, 8.2); add('pl_juguero', 120, 8.2); add('pl_recluta', 147, 20); add('pl_recluta', 147, 34);
    }
  }
  var NIGHT_SP = SUB === 1 ? [[112, 53.6, 'pl_mozo'], [96, 54.6, 'caminante'], [104, 54, 'caminante'], [130, 55, 'pl_beata']] : [];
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
  function spawnAll(G) { ensureSkins(); buildSpawns(); SP.forEach(function (s) { var z = place(G, s.type, s.x, s.y); if (z && s.fila !== undefined) { z.plFila = s.fila; z.plN = s.n; } }); }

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
      if (!gone && p.hp > 0 && dist(s.x, s.y, p.x, p.y - 8) < 8) { hurt(G, s.dmg, s); gone = true; sfx(s.kind === 'jugo' ? 'jm.tomate' : 'jm.tiza', { x: s.x, y: s.y }); }
      if (gone) { if (s.kind === 'jugo') splats.push({ x: s.x, y: s.y, t: 0, kind: 'jugo' }); shots.splice(i, 1); }
    }
    for (i = splats.length - 1; i >= 0; i--) { splats[i].t += dt; if (splats[i].t > 6) splats.splice(i, 1); }
    for (i = heals.length - 1; i >= 0; i--) { heals[i].t += dt; if (heals[i].t > 0.8) heals.splice(i, 1); }
    // pisar tomate: resbala un poquito
    p.plSplat = false;
    for (i = 0; i < splats.length; i++) if (dist(splats[i].x, splats[i].y, p.x, p.y) < 9) p.plSplat = true;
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
  ZB.pl_mozo = thrower('plato', 130, 2.2, 3.4, 150, 7, ['¡Mesa para uno!', '¡Ya va su pedido!', '¡Cuidado que quema!']);
  ZB.pl_juguero = thrower('jugo', 110, 2.8, 4.2, 120, 7, ['¡Jugo, jugo!', '¡Surtido, casero!', '¡Con leche o con agua!']);
  // la beata: al verte grita y despierta a los de alrededor (ruido de radio 140), una vez cada 8 s
  ZB.pl_beata = {
    init: function (G, z) { z.jmCD = rand(0.5, 2); },
    update: function (G, z, dt) {
      if (z.jmCD > 0) z.jmCD -= dt;
      if (z.jmCD <= 0 && (z.state === 'perseguir' || z.state === 'atacar') && sees(G, z, 120)) {
        z.jmCD = 8; say(z, ['¡Ave María Purísima!', '¡Un intruso en la misa!', '¡Padre, padre!'][Math.floor(Math.random() * 3)]);
        var Z = G.zombies; for (var i = 0; i < Z.length; i++) { var o = Z[i]; if (o === z || o.state === 'muerto' || o.state === 'perseguir') continue; if (dist(o.x, o.y, z.x, z.y) < 140) { o.state = 'investigar'; o.tx = G.player.x; o.ty = G.player.y; o.target = { x: G.player.x, y: G.player.y }; } }
        heals.push({ x: z.x, y: z.y - 30, t: 0, grito: true }); sfx('pl.grito', { x: z.x, y: z.y });
      }
      return false;
    }
  };
  // el cocinero: al pegar deja aceite en el piso (resbala)
  ZB.pl_cocinero = {
    init: function (G, z) { z.jmCD = rand(3, 6); },
    update: function (G, z, dt) { z.jmCD -= dt; if (z.jmCD <= 0 && z.state === 'atacar') { z.jmCD = rand(4, 6); splats.push({ x: z.x, y: z.y + 2, t: 0, kind: 'aceite' }); if (Math.random() < 0.4) say(z, '¡Al wok, al wok!'); } return false; }
  };
  // el bodeguero: aviso y embestida empujando su barrica (si choca, queda aturdido)
  ZB.pl_bodeguero = {
    init: function (G, z) { z.jmCD = rand(2, 4); },
    update: function (G, z, dt) {
      var p = G.player;
      if (z.jmCD > 0) z.jmCD -= dt;
      if (z.jmWind > 0) { z.jmWind -= dt; z.moving = false; z.flip = p.x < z.x; if (z.jmWind <= 0) { z.jmDash = 0.7; var a = Math.atan2(p.y - z.y, p.x - z.x); z.jmDx = Math.cos(a); z.jmDy = Math.sin(a); say(z, '¡Ahí va la barrica!'); } return true; }
      if (z.jmDash > 0) {
        z.jmDash -= dt; z.moving = true;
        var hit = ACH.world.moveCircle(z, z.jmDx * 115 * dt, z.jmDy * 115 * dt, ENT.CFG.zRadius || 5);
        if (p.hp > 0 && dist(z.x, z.y, p.x, p.y) < 15 && !z.jmHit) { z.jmHit = true; hurt(G, ZT.pl_bodeguero.dmg, z); }
        if (hit || z.jmDash <= 0) { z.jmDash = 0; z.jmHit = false; z.jmCD = rand(3, 4.5); if (hit) { z.state = 'golpeado'; z.stunT = 0.9; sfx('jm.choque', { x: z.x, y: z.y }); } }
        return true;
      }
      var d = dist(z.x, z.y, p.x, p.y);
      if (z.jmCD <= 0 && d < 110 && d > 30 && (z.state === 'perseguir' || z.state === 'atacar') && sees(G, z, 110)) { z.jmWind = 0.6; return true; }
      return false;
    }
  };
  // los reclutas: el primero de la fila (el cabo) persigue; los demás le siguen los pasos. Si el cabo cae, la fila se dispersa.
  function cabo(G, z) { var Z = G.zombies; for (var i = 0; i < Z.length; i++) { var o = Z[i]; if (o.type === 'pl_recluta' && o.plFila === z.plFila && o.plN === z.plN - 1 && o.state !== 'muerto') return o; } return null; }
  ZB.pl_recluta = {
    init: function (G, z) { z.jmCD = 0; },
    update: function (G, z, dt) {
      if (!(z.plN > 0) || z.plSuelto) return false;
      var L = cabo(G, z); if (!L) { z.plSuelto = true; return false; }
      if (L.state !== 'perseguir' && L.state !== 'atacar' && L.state !== 'investigar') return false;
      var d = dist(z.x, z.y, L.x, L.y); if (d < 16) { z.moving = false; return true; }
      var sp = (ZT.pl_recluta.speed || 36) * dt; ACH.world.moveCircle(z, (L.x - z.x) / d * sp, (L.y - z.y) / d * sp, ENT.CFG.zRadius || 5); z.moving = true; z.flip = L.x < z.x;
      if (dist(z.x, z.y, G.player.x, G.player.y) < 18) return false;
      return true;
    }
  };
  // el cachinero: quieto y callado entre la mercadería hasta que pasas cerca; ahí sale de sorpresa
  ZB.pl_cachinero = {
    init: function (G, z) { z.plOculto = true; },
    update: function (G, z, dt) {
      if (!z.plOculto) return false;
      if (dist(z.x, z.y, G.player.x, G.player.y) < 34 || z.hp < z.hpMax) { z.plOculto = false; z.state = 'perseguir'; say(z, ['¡Barato, barato!', '¡Pase nomás, casero!', '¡Todo a sol!'][Math.floor(Math.random() * 3)]); sfx('pl.sorpresa', { x: z.x, y: z.y }); return false; }
      z.moving = false; return true;
    }
  };

  /* ---------------- XP extra, noche ---------------- */
  function updateZombies(G) {
    var Z = G.zombies;
    for (var i = 0; i < Z.length; i++) {
      var z = Z[i];
      if (z.state === 'muerto' && !z.duerme && !z._jmXp) { z._jmXp = true; var xp = XP[z.type]; if (xp && xp > 8 && ACH.hab && ACH.hab.addXP) { try { ACH.hab.addXP(xp - 8, true); } catch (e) { /* nada */ } } }
      if (z.type === 'pl_bodeguero' && z.state !== 'muerto') { z.kbx *= 0.6; z.kby *= 0.6; }   // pesado: casi no lo mueve el golpe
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
    if (s.kind === 'plato') { g.fillStyle = '#1c1a22'; g.fillRect(x - 4, y - 2, 8, 4); g.fillStyle = '#f3efe2'; g.fillRect(x - 3, y - 1, 6, 2); g.fillStyle = '#c8402c'; g.fillRect(x - 1, y - 1, 2, 1); }
    else { g.fillStyle = '#1c1a22'; g.fillRect(x - 3, y - 4, 6, 7); g.fillStyle = '#f08a1c'; g.fillRect(x - 2, y - 3, 4, 5); g.fillStyle = '#ff2e88'; g.fillRect(x + 1, y - 5, 1, 2); }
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
        out.push({ y: -1e5 + s.y, x: s.x, draw: function (g, cx, cy) { g.globalAlpha = Math.max(0, 1 - s.t / 6); g.fillStyle = s.kind === 'aceite' ? '#c8a830' : '#f08a1c'; g.fillRect(Math.round(s.x - cx) - 4, Math.round(s.y - cy) - 2, 8, 4); g.fillRect(Math.round(s.x - cx) - 2, Math.round(s.y - cy) - 3, 4, 6); g.globalAlpha = 1; } });
      });
    },
    drawTop: function (g, G, cx, cy) {
      var i;
      for (i = 0; i < shots.length; i++) if (vis(G, shots[i].x, shots[i].y)) drawShot(g, shots[i], cx, cy);
      g.fillStyle = '#ffe040';
      for (i = 0; i < heals.length; i++) { var h = heals[i], x = Math.round(h.x - cx), y = Math.round(h.y - cy - h.t * 12); g.globalAlpha = 1 - h.t / 0.8; g.fillRect(x - 1, y - 4, 2, 5); g.fillRect(x - 1, y + 2, 2, 2); }
      g.globalAlpha = 1;
    }
  });
})();
