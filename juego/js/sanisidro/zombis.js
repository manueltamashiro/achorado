/* ACHORADO — js/sanisidro/zombis.js: los zombies de San Isidro (SANISIDRO.md §5). Copia adaptada de js/pueblolibre/zombis.js.
   Tipos nuevos en ACH.ent.ZT con su comportamiento en ACH.zbeh[tipo]. Skins: caminantes dibujados a mano, recoloreados donde hace falta,
   y los skins propios de v0.13 que ya tienen la ropa justa (el jogger de Miraflores, el sereno, la barista de la Costa Verde).
     si_ejecutivo  terno azul marino y maletín: aviso y EMBESTIDA («¡Tengo una reunión!»; si choca, queda aturdido)
     si_corredor   el de la bolsa, en mangas de camisa: al verte grita «¡VENDE!» y despierta a los de alrededor
     si_wachiman   el de seguridad de la torre: lento, aguanta mucho y casi no lo mueve el golpe
     si_barista    tira café caliente: deja un charco que FRENA
     si_runner     el que trota en El Olivar: rápido, se lanza
     si_golfista   tira pelotas de golf desde lejos («¡FORE!»)
   API: ACH.si.zSpawns() · ACH.si.zombis = { TYPES, shoot(...), state(), spawn(type, x, y) } */
(function () {
  'use strict';
  var ACH = window.ACH = window.ACH || {};
  var JM = ACH.si || ACH.pl || ACH.jm || {}; JM.systems = JM.systems || [];
  if (!JM.register) JM.register = function (s) { if (JM.systems.indexOf(s) < 0) JM.systems.push(s); return s; };
  var ENT = ACH.ent, ZT = ENT && ENT.ZT;
  if (!ZT) { console.warn('[ACHORADO si] zombis.js: falta ACH.ent'); return; }

  var TYPES = {
    si_ejecutivo: { hp: 3, speed: 30, anim: 7, sight: 130, dmg: 10, blind: false, lunge: false },
    si_corredor: { hp: 2.5, speed: 34, anim: 8, sight: 130, dmg: 8, blind: false, lunge: false },
    si_wachiman: { hp: 5.5, speed: 22, anim: 5.5, sight: 110, dmg: 13, blind: false, lunge: false },
    si_barista: { hp: 2.5, speed: 26, anim: 6.5, sight: 110, dmg: 8, blind: false, lunge: false },
    si_runner: { hp: 2, speed: 48, anim: 11, sight: 140, dmg: 8, blind: false, lunge: true },
    si_golfista: { hp: 2.5, speed: 26, anim: 6.5, sight: 150, dmg: 8, blind: false, lunge: false }
  };
  for (var tk in TYPES) if (!ZT[tk]) ZT[tk] = TYPES[tk];
  var XP = { si_ejecutivo: 12, si_corredor: 11, si_wachiman: 15, si_barista: 10, si_runner: 11, si_golfista: 12 };

  function T() { return (ACH.world && ACH.world.T) || 16; }
  function rand(a, b) { return a + Math.random() * (b - a); }
  function dist(ax, ay, bx, by) { var dx = bx - ax, dy = by - ay; return Math.sqrt(dx * dx + dy * dy); }
  function sfx(n, d) { if (JM.sfx) JM.sfx(n, d); }
  function say(z, txt) { if (JM.say) JM.say(txt, { who: 'zombie', x: z.x, y: z.y }, txt); }
  function mkc(w, h) { return JM.mk ? JM.mk(w, h) : (function () { var c = document.createElement('canvas'); c.width = w; c.height = h; return c; })(); }
  function pick(a) { return a[Math.floor(Math.random() * a.length)]; }

  /* ---------------- Skins ---------------- */
  function zv() { var S = ACH.sprites; return S && (S.zvar = S.zvar || {}); }
  function hasSkin(k) { var Z = zv(), s = null; try { s = Z && Object.prototype.hasOwnProperty.call(Z, k) && Z[k]; } catch (e) { s = null; } return !!(s && (s.move || s.walk)); }
  function skinOf(k) { var Z = zv(), s = null; try { s = Z && Z[k]; } catch (e) { s = null; } return s && s.move ? s : null; }
  function baseSkin() {
    var S = ACH.sprites, L = S && S.zvarList, Z = S && S.zvar, i;
    if (!Z) return null;
    if (Array.isArray(L)) for (i = 0; i < L.length; i++) if (L[i].loco === 'camina' && Z[L[i].skin] && Z[L[i].skin].move) return Z[L[i].skin];
    for (var k in Z) if (/^camina_/.test(k) && Z[k] && Z[k].move) return Z[k];
    return null;
  }
  var LOOK = {
    si_ejecutivo: { base: 'camina_altoFlaco_terno', sel: 'azul', col: [44, 56, 92] },        // terno azul marino
    si_corredor: { base: 'camina_altoFlaco_terno', sel: 'azul', col: [214, 222, 236] },      // en mangas de camisa celeste
    si_wachiman: { base: 'mira_sereno', alt: 'camina_bajoAncho_overol', sel: 'azul', col: [46, 48, 58] },   // uniforme oscuro de seguridad privada
    si_barista: { base: 'cv_barista', alt: 'camina_normalAncho_cocinero', sel: 'claro', col: [47, 106, 74] },   // mandil verde de cafetería
    si_runner: { base: 'mira_jogger', alt: 'camina_normal_buzo' },                                  // ropa de correr y vincha
    si_golfista: { base: 'camina_normal_buzo', sel: 'azul', col: [236, 232, 220] }                  // polo blanco de golf
  };
  function selOf(kind) {
    if (kind === 'claro') return function (r, g, b) { var mx = Math.max(r, g, b), mn = Math.min(r, g, b); return mn > 110 && mx - mn < 46; };
    return function (r, g, b) { return b > r + 18 && b > g + 4; };
  }
  function recolor(src, sel, col) {
    if (!src || !src.width) return src;
    var w = src.width, h = src.height, c = mkc(w, h), g = c.getContext('2d'); g.imageSmoothingEnabled = false; g.drawImage(src, 0, 0);
    try {
      var im = g.getImageData(0, 0, w, h), d = im.data;
      for (var i = 0; i < d.length; i += 4) {
        if (d[i + 3] < 8) continue;
        var r = d[i], gg = d[i + 1], b = d[i + 2]; if (!sel(r, gg, b)) continue;
        var L = (0.3 * r + 0.59 * gg + 0.11 * b) / 255, k = 0.25 + 0.95 * L;
        d[i] = Math.min(255, Math.round(col[0] * k)); d[i + 1] = Math.min(255, Math.round(col[1] * k)); d[i + 2] = Math.min(255, Math.round(col[2] * k));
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
      var L = LOOK[k], B = skinOf(L.base), own = !!B && !/^camina_/.test(L.base);
      if (!B && L.alt) { B = skinOf(L.alt); own = false; }
      if (!B) B = fallback; if (!B) return;
      if (own || !L.sel) { Z[k] = { move: B.move, hurt: B.hurt, dead: B.dead, windup: B.windup, hurtWindup: B.hurtWindup }; return; }   // los skins propios ya traen la ropa justa
      var f = selOf(L.sel);
      Z[k] = { move: mapF(B.move, function (q) { return recolor(q, f, L.col); }), hurt: B.hurt, dead: mapF(B.dead, function (q) { return recolor(q, f, L.col); }), windup: B.windup, hurtWindup: B.hurtWindup };
    });
  }

  /* ---------------- Primera persona: el look 3D de cada tipo (cuerpos3d.js) ---------------- */
  var C3SK = {
    verde: ['#3f4a44', '#5f6b55', '#7f8c71', '#a3ad8a'], gris: ['#3a3f46', '#575d66', '#7a8189', '#a2a8aa'],
    amarillo: ['#47432f', '#6b663c', '#948a52', '#bab172'], morado: ['#38343f', '#524c5e', '#736d7c', '#989299']
  };
  var C3HAIR = { negro: ['#0e0c0e', '#241e1f', '#3e3434', '#5a4c46'], casta: ['#1c120f', '#3a2519', '#5e402b', '#85603f'], gris: ['#3a3a3a', '#6a6964', '#9a988e', '#c4c1b3'] };
  var NAVY = ['#141c2e', '#1e2840', '#2a3654', '#3a4a6a'], CELE = ['#5a6a80', '#8a9ab4', '#b8c8de', '#dce6f2'], BLK = ['#141216', '#22202a', '#34303c', '#4a4654'];
  function c3look(body, o) {
    var ZL = ACH.sprites && ACH.sprites.zlook, bd = null;
    try { bd = ZL && ZL.bodyOf ? ZL.bodyOf(body) : null; } catch (e) { bd = null; }
    var L = { eyes: 'zombie', rot: 1, zombieArms: true, slvR: null, hat: null, legs: 'long', skirt: null, acc: null, deco: '', apron: null, legPat: null, sandal: false, bag: null, backpack: null };
    if (bd) { L.H = bd.hpx; L.head = bd.head - 0.5; L.hip = (bd.legD || 8) + 1.5; L.torso = bd.torso + 1; L.tw = (bd.tw || 9) - 1; L.fat = bd.fat; L.thin = bd.thin; L.hunch = bd.hunch; L.belly = bd.belly; }
    for (var k in o) L[k] = o[k];
    return L;
  }
  var C3T = {
    si_ejecutivo: function () { return c3look('altoFlaco', { skin: C3SK.gris, hair: { s: 'corto', c: C3HAIR.negro }, top: NAVY, bot: NAVY, shoe: '#141216', deco: 'terno', shirt: '#e6e6ee', trim: '#c8202a', mouth: 'slack', acc: [{ k: 'caja', c: '#3a2418', hand: 'L' }] }); },
    si_corredor: function () { return c3look('altoFlaco', { skin: C3SK.morado, hair: { s: 'corto', c: C3HAIR.casta }, top: CELE, slv: 'long', bot: ['#16141a', '#2c2832', '#4a4452', '#6c6678'], shoe: '#141216', mouth: 'wide' }); },
    si_wachiman: function () { return c3look('bajoAncho', { skin: C3SK.verde, hair: { s: 'corto', c: C3HAIR.negro }, top: BLK, bot: BLK, shoe: '#141216', hat: { k: 'gorra', c: BLK }, mouth: 'slack' }); },
    si_barista: function () { return c3look('normalAncho', { skin: C3SK.amarillo, hair: { s: 'corto', c: C3HAIR.negro }, top: BLK, bot: ['#16161c', '#34343c', '#4a4a52', '#6a6a72'], shoe: '#1e1c1c', apron: ['#1a3a28', '#245038', '#2f6a4a', '#4a8a64'], hat: { k: 'gorra', c: ['#1a3a28', '#245038', '#2f6a4a', '#4a8a64'] }, acc: [{ k: 'vaso', hand: 'L' }] }); },
    si_runner: function () { return c3look('normal', { skin: C3SK.verde, hair: { s: 'corto', c: C3HAIR.casta }, top: ['#7a1a4a', '#b02a6a', '#e84a8a', '#ff8ab8'], slv: 'none', bot: BLK, legs: 'short', shoe: '#f3efe2' }); },
    si_golfista: function () { return c3look('normal', { skin: C3SK.gris, hair: { s: 'cana', c: C3HAIR.gris }, top: ['#9a968a', '#c8c4b8', '#e8e4d8', '#ffffff'], slv: 'short', bot: ['#5a4e36', '#82704e', '#a8946a', '#c8b488'], shoe: '#f3efe2', hat: { k: 'gorra', c: ['#1a3a28', '#245038', '#2f6a4a', '#4a8a64'] } }); }
  };
  (function () { var CT = ACH.c3tipos = ACH.c3tipos || {}; for (var k in C3T) CT[k] = (function (f) { return function () { return f(); }; })(C3T[k]); })();
  function c3E() { return ACH.cuerpos3d; }
  function c3lanza(p, HB, t, st, z, wind) {
    var C3 = c3E(); if (!C3) return; var S = C3.setP, A = C3.addP;
    if (z.jmWind > 0) { st.c3lz = t; var k = Math.min(1, 1 - z.jmWind / wind + 0.3); S(p, HB.uaR, 0, 2.2 + 0.7 * k, -0.25); S(p, HB.faR, 0, 0.6 + 0.6 * k, 0); A(p, HB.torso, 1, 0.15 * k); A(p, HB.torso, 0, -0.25 * k); return; }
    var u = st.c3lz !== undefined ? (t - st.c3lz) / 0.3 : 9;
    if (u >= 0 && u < 1) { S(p, HB.uaR, 0, 2.4 - 1.2 * u, -0.1); S(p, HB.faR, 0, 0.1, 0); A(p, HB.torso, 1, -0.25 * (1 - u)); A(p, HB.torso, 0, 0.3 * (1 - u)); }
  }
  (function () {
    var CP = ACH.c3poses = ACH.c3poses || {};
    CP.si_barista = function (p, HB, t, st, inst, z) { c3lanza(p, HB, t, st, z, 0.45); };
    CP.si_golfista = function (p, HB, t, st, inst, z) { c3lanza(p, HB, t, st, z, 0.55); };
    CP.si_ejecutivo = function (p, HB, t, st, inst, z) {
      var C3 = c3E(); if (!C3) return; var S = C3.setP, A = C3.addP;
      if (z.jmWind > 0) { A(p, HB.torso, 1, -0.4); S(p, HB.uaR, 0, 0.6, -0.2); S(p, HB.faR, 0, 0.5, 0); return; }
      if (z.jmDash > 0) { A(p, HB.torso, 1, -0.55); S(p, HB.uaR, 0, 1.3, -0.05); S(p, HB.uaL, 0, 1.3, 0.05); }
    };
    CP.si_corredor = function (p, HB, t, st, inst, z) {
      if (!(z.jmCD > 7.2)) return; var C3 = c3E(); if (!C3) return; var S = C3.setP, w = Math.sin(t * 14) * 0.15;
      S(p, HB.uaR, 0, 2.7, -0.35 + w); S(p, HB.uaL, 0, 2.7, 0.35 - w); S(p, HB.faR, 0, 0.3, 0); S(p, HB.faL, 0, 0.3, 0);
    };
  })();

  /* ---------------- Aparición ---------------- */
  var SP = [];
  function buildSpawns() {
    SP.length = 0;
    function add(type, c, r) { SP.push({ type: type, x: Math.round(c * T()), y: Math.round(r * T()) }); }
    // la Javier Prado: caminantes y ejecutivos entre los autos
    [[14, 56], [24, 62.2], [36, 57.6], [50, 63.4], [62, 56.4], [72, 61.6], [82, 57.2], [94, 62], [102, 56.6]].forEach(function (q, i) { add(i % 3 === 1 ? 'si_ejecutivo' : 'caminante', q[0], q[1]); });
    [[20, 65.5], [58, 54.5], [78, 65.5]].forEach(function (q) { add('caminante', q[0], q[1]); });
    // la Plaza Arona: los de la bolsa, frente a la pizarra
    add('si_corredor', 33.5, 47); add('si_corredor', 36.5, 49.5); add('caminante', 35, 52.6);
    // Las Begonias: el wachimán del hotel, ejecutivos
    add('si_wachiman', 96, 55.2); add('si_ejecutivo', 107.5, 44); add('caminante', 105, 30); add('si_ejecutivo', 110.5, 18); add('caminante', 108.5, 10);
    // el Paseo Begonias: baristas entre las mesas
    [[96, 9.6], [100, 13.6], [93, 17], [99, 4.4]].forEach(function (q, i) { add(i < 3 ? 'si_barista' : 'caminante', q[0], q[1]); });
    add('si_corredor', 90.5, 4.2);
    // el Parque Combate de Abtao
    add('caminante', 115.5, 7.2); add('caminante', 122, 11);
    // El Olivar: los que trotan por los senderos, caminantes entre los olivos
    [[132, 11.6], [155, 11.6], [147.5, 20], [147.5, 32], [138, 24.4], [158, 34.6]].forEach(function (q) { add('si_runner', q[0], q[1]); });
    [[136, 18], [160, 22], [152, 40], [131, 41], [162, 28], [140, 15]].forEach(function (q) { add('caminante', q[0], q[1]); });
    // la Huaca Huallamarca
    add('caminante', 172, 12); add('caminante', 196, 13); add('caminante', 183, 26); add('si_wachiman', 196.5, 11.6);
    // Camino Real (tramo del Olivar)
    add('si_ejecutivo', 136, 47.6); add('caminante', 152, 49.6); add('caminante', 144, 46.4);
    // el Golf: golfistas en el fairway y el green, alguno en los carritos
    [[132, 58], [140, 57.4], [150, 59.6], [158, 63], [164, 58.4], [124, 63]].forEach(function (q) { add('si_golfista', q[0], q[1]); });
    add('caminante', 118, 66); add('caminante', 146, 68.6); add('si_runner', 160, 69.4);
    // la plaza y el lobby de la Torre Lucro: seguridad, ejecutivos, uno de la bolsa
    add('si_wachiman', 174, 64); add('si_wachiman', 183, 72.4); add('si_wachiman', 192, 72.4);
    add('si_ejecutivo', 181, 66); add('si_ejecutivo', 194, 66.6); add('si_wachiman', 187.5, 60.4); add('si_corredor', 182, 55.6); add('si_ejecutivo', 194, 55.6);
  }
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

  /* ---------------- Proyectiles: café, pelotas de golf ---------------- */
  var shots = [], splats = [], heals = [];
  function shoot(kind, x, y, tx, ty, speed, dmg) {
    var a = Math.atan2(ty - y, tx - x);
    shots.push({ kind: kind, x: x, y: y, vx: Math.cos(a) * speed, vy: Math.sin(a) * speed, t: 0, life: kind === 'pelota' ? 1.1 : 1.4, dmg: dmg });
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
      var ch = W.tileAt(Math.floor(s.x / T()), Math.floor(s.y / T()));
      var gone = s.t > s.life || (W.isSolidTile(Math.floor(s.x / T()), Math.floor(s.y / T())) && ch !== 'w' && ch !== 'X');
      if (!gone && p.hp > 0 && dist(s.x, s.y, p.x, p.y - 8) < 8) { hurt(G, s.dmg, s); gone = true; sfx(s.kind === 'cafe' ? 'jm.tomate' : 'jm.tiza', { x: s.x, y: s.y }); }
      if (gone) { if (s.kind === 'cafe') splats.push({ x: s.x, y: s.y, t: 0, kind: 'cafe' }); shots.splice(i, 1); }
    }
    for (i = splats.length - 1; i >= 0; i--) { splats[i].t += dt; if (splats[i].t > 6) splats.splice(i, 1); }
    for (i = heals.length - 1; i >= 0; i--) { heals[i].t += dt; if (heals[i].t > 0.8) heals.splice(i, 1); }
    p.siCafe = false;
    for (i = 0; i < splats.length; i++) if (dist(splats[i].x, splats[i].y, p.x, p.y) < 10) p.siCafe = true;
  }

  /* ---------------- Comportamientos (ACH.zbeh) ---------------- */
  var ZB = ACH.zbeh = ACH.zbeh || {};
  function sees(G, z, range) { var p = G.player, W = ACH.world; return p.hp > 0 && dist(z.x, z.y, p.x, p.y) < range && (!W.los || W.los(z.x, z.y - 8, p.x, p.y - 8)); }
  function thrower(kind, range, cdMin, cdMax, speed, dmg, line, wind) {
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
          z.jmWind = wind || 0.45; if (Math.random() < 0.45) say(z, pick(line));
          return true;
        }
        return false;
      }
    };
  }
  ZB.si_barista = thrower('cafe', 110, 2.8, 4.2, 120, 7, ['¡Un americano para llevar!', '¡¿Su nombre?!', '¡Cuidado, que quema!']);
  ZB.si_golfista = thrower('pelota', 150, 2.2, 3.4, 210, 6, ['¡FORE!', '¡FOOORE!', '¡Un hoyo en uno!'], 0.55);
  // el de la bolsa: al verte grita y despierta a los de alrededor (una vez cada 8 s)
  ZB.si_corredor = {
    init: function (G, z) { z.jmCD = rand(0.5, 2); },
    update: function (G, z, dt) {
      if (z.jmCD > 0) z.jmCD -= dt;
      if (z.jmCD <= 0 && (z.state === 'perseguir' || z.state === 'atacar') && sees(G, z, 130)) {
        z.jmCD = 8; say(z, pick(['¡VENDE! ¡VENDE!', '¡Se cae la bolsa!', '¡Compra, compra, compra!', '¡Llamada de margen!']));
        var Z = G.zombies; for (var i = 0; i < Z.length; i++) { var o = Z[i]; if (o === z || o.state === 'muerto' || o.state === 'perseguir') continue; if (dist(o.x, o.y, z.x, z.y) < 150) { o.state = 'investigar'; o.tx = G.player.x; o.ty = G.player.y; o.target = { x: G.player.x, y: G.player.y }; } }
        heals.push({ x: z.x, y: z.y - 30, t: 0, grito: true }); sfx('pl.grito', { x: z.x, y: z.y });
      }
      return false;
    }
  };
  // el ejecutivo: aviso y embestida con el maletín por delante (si choca, queda aturdido)
  ZB.si_ejecutivo = {
    init: function (G, z) { z.jmCD = rand(2, 4); },
    update: function (G, z, dt) {
      var p = G.player;
      if (z.siJunta && z.jmCD > 1.5) z.jmCD = 1.5;
      if (z.jmCD > 0) z.jmCD -= dt;
      if (z.jmWind > 0) { z.jmWind -= dt; z.moving = false; z.flip = p.x < z.x; if (z.jmWind <= 0) { z.jmDash = 0.6; var a = Math.atan2(p.y - z.y, p.x - z.x); z.jmDx = Math.cos(a); z.jmDy = Math.sin(a); if (Math.random() < 0.5) say(z, pick(['¡Tengo una reunión!', '¡Permiso, permiso!', '¡Llego tarde al directorio!'])); } return true; }
      if (z.jmDash > 0) {
        z.jmDash -= dt; z.moving = true;
        var hit = ACH.world.moveCircle(z, z.jmDx * 125 * dt, z.jmDy * 125 * dt, ENT.CFG.zRadius || 5);
        if (p.hp > 0 && dist(z.x, z.y, p.x, p.y) < 15 && !z.jmHit) { z.jmHit = true; hurt(G, ZT.si_ejecutivo.dmg, z); }
        if (hit || z.jmDash <= 0) { z.jmDash = 0; z.jmHit = false; z.jmCD = rand(3, 4.5); if (hit) { z.state = 'golpeado'; z.stunT = 0.9; sfx('jm.choque', { x: z.x, y: z.y }); } }
        return true;
      }
      var d = dist(z.x, z.y, p.x, p.y);
      if (z.jmCD <= 0 && d < 110 && d > 30 && (z.state === 'perseguir' || z.state === 'atacar') && sees(G, z, 110)) { z.jmWind = 0.55; return true; }
      return false;
    }
  };
  // el wachimán: al verte, una vez, «¡Su fotocheck!»
  ZB.si_wachiman = {
    init: function (G, z) { z.jmCD = 0; },
    update: function (G, z) { if (!z.siDijo && (z.state === 'perseguir' || z.state === 'atacar')) { z.siDijo = true; if (Math.random() < 0.7) say(z, pick(['¡Su fotocheck, joven!', '¡No puede pasar!', '¡Identifíquese!'])); } return false; }
  };

  /* ---------------- XP extra, pesados ---------------- */
  function updateZombies(G) {
    var Z = G.zombies;
    for (var i = 0; i < Z.length; i++) {
      var z = Z[i];
      if (z.state === 'muerto' && !z.duerme && !z._jmXp) { z._jmXp = true; var xp = XP[z.type]; if (xp && xp > 8 && ACH.hab && ACH.hab.addXP) { try { ACH.hab.addXP(xp - 8, true); } catch (e) { /* nada */ } } }
      if (z.type === 'si_wachiman' && z.state !== 'muerto') { z.kbx *= 0.55; z.kby *= 0.55; }
    }
  }
  function respawnPick(p) {   // por delante de Alexander, nunca en el helipuerto
    var W = ACH.world, c0 = Math.floor(p.x / W.T), c, r;
    for (var k = 0; k < 8; k++) { c = Math.max(2, Math.min(W.COLS - 3, c0 + Math.floor(rand(-10, 34)))); r = Math.floor(rand(22, W.ROWS - 3)); if (!(W.inArena && W.inArena(c * W.T + 8, r * W.T + 8))) break; }
    return { c: c, r: r };
  }

  /* ---------------- Dibujo ---------------- */
  function vis(G, x, y) { var c = G.cam, V = (ACH.render && ACH.render.VIEW) || { w: 480, h: 270 }; return x > c.x - 30 && x < c.x + V.w + 30 && y > c.y - 30 && y < c.y + V.h + 40; }
  function drawShot(g, s, cx, cy) {
    var x = Math.round(s.x - cx), y = Math.round(s.y - cy);
    if (s.kind === 'pelota') { g.fillStyle = '#1c1a22'; g.fillRect(x - 2, y - 2, 4, 4); g.fillStyle = '#ffffff'; g.fillRect(x - 1, y - 1, 2, 2); g.fillStyle = 'rgba(0,0,0,.25)'; g.fillRect(x - 1, y + 5, 3, 1); }
    else { g.fillStyle = '#1c1a22'; g.fillRect(x - 3, y - 4, 6, 8); g.fillStyle = '#f3efe2'; g.fillRect(x - 2, y - 3, 4, 6); g.fillStyle = '#2f6a4a'; g.fillRect(x - 2, y - 1, 4, 2); g.fillStyle = '#e8e8f0'; g.fillRect(x - 1, y - 6, 1, 2); }
  }
  JM.zombis = {
    TYPES: TYPES, shoot: shoot,
    spawn: function (type, x, y) { var G = ACH.G; return G ? place(G, type, x, y) : null; },
    state: function () { var G = ACH.G, o = {}; (G ? G.zombies : []).forEach(function (z) { if (z.state !== 'muerto') o[z.type] = (o[z.type] || 0) + 1; }); return { alive: o, shots: shots.length, splats: splats.length }; }
  };
  JM.register({
    name: 'zombis',
    reset: function (G) {
      shots.length = 0; splats.length = 0; heals.length = 0;
      if (ENT.CFG) { ENT.CFG.respawnBelow = 14; ENT.CFG.cobradorChance = 0; }
      if (ACH.world) ACH.world.respawnPick = respawnPick;
      spawnAll(G);
    },
    onRespawn: function () { shots.length = 0; },
    update: function (G, dt) { updateShots(G, dt); updateZombies(G); },
    speedMul: function (G) { return G.player && G.player.siCafe ? 0.7 : 1; },
    drawables: function (G, out) {
      splats.forEach(function (s) {
        if (!vis(G, s.x, s.y)) return;
        out.push({ y: -1e5 + s.y, x: s.x, draw: function (g, cx, cy) { g.globalAlpha = Math.max(0, 1 - s.t / 6); g.fillStyle = '#5a3418'; g.fillRect(Math.round(s.x - cx) - 5, Math.round(s.y - cy) - 2, 10, 4); g.fillRect(Math.round(s.x - cx) - 3, Math.round(s.y - cy) - 3, 6, 6); g.fillStyle = '#8a5a2a'; g.fillRect(Math.round(s.x - cx) - 2, Math.round(s.y - cy) - 1, 3, 1); g.globalAlpha = 1; } });
      });
    },
    drawTop: function (g, G, cx, cy) {
      var i;
      for (i = 0; i < shots.length; i++) if (vis(G, shots[i].x, shots[i].y)) drawShot(g, shots[i], cx, cy);
      g.fillStyle = '#4ae07a';
      for (i = 0; i < heals.length; i++) { var h = heals[i], x = Math.round(h.x - cx), y = Math.round(h.y - cy - h.t * 12); g.globalAlpha = 1 - h.t / 0.8; g.fillRect(x - 1, y - 4, 2, 5); g.fillRect(x - 3, y - 2, 6, 1); g.globalAlpha = 1; }
      g.globalAlpha = 1;
    }
  });
})();
