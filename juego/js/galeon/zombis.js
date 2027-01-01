/* ACHORADO — js/galeon/zombis.js: los zombies de «El galeón» (CHORRILLOS.md §4.1). Copia adaptada de js/pueblolibre/zombis.js.
   Tipos nuevos en ACH.ent.ZT con su comportamiento en ACH.zbeh[tipo]. Skins: un caminante dibujado a mano, recoloreado por luminancia
   (la sombra de la tela se conserva) y con un pañuelo pirata pintado sobre la cabeza.
     gn_grumete   chico y rápido, en grupos de 3 (camiseta a rayas)
     gn_bucanero  sable de palo: golpe en arco con aviso; se columpia de una cuerda hasta donde estás (círculo de aviso donde cae)
     gn_artillero su cañoncito: franja de aviso en el piso (0,6 s) y la bala en línea recta
     gn_vigia     en la jarcia: tira cocos y botellas desde arriba (círculo de aviso)
     gn_abordaje  sube de las chalanas por las troneras (barco.js)
     gn_pescador, gn_banista   en la playa y el muelle
     loros        (no son zombies del motor) vuelan en círculo; bajan en picada a donde estás (sombra que crece); Titina los distrae
   Respawn: siempre en la «isla» donde está Alexander (tierra, cubierta, bodega, batería) y los caminantes del barco salen vestidos de pirata.
   API: ACH.gn.zSpawns() · ACH.gn.zombis = { TYPES, spawn(type, x, y), state(), loros() } */
(function () {
  'use strict';
  var ACH = window.ACH = window.ACH || {};
  var M = ACH.gn = ACH.pl = ACH.jm = ACH.gn || ACH.jm || {}; M.systems = M.systems || [];
  if (!M.register) M.register = function (s) { if (M.systems.indexOf(s) < 0) M.systems.push(s); return s; };
  var ENT = ACH.ent, ZT = ENT && ENT.ZT;
  if (!ZT) { console.warn('[ACHORADO gn] zombis.js: falta ACH.ent'); return; }
  var TAU = Math.PI * 2;

  var TYPES = {
    gn_grumete: { hp: 1.5, speed: 50, anim: 10, sight: 110, dmg: 6, blind: false, lunge: true },
    gn_bucanero: { hp: 3.5, speed: 30, anim: 7, sight: 130, dmg: 9, blind: false, lunge: false },
    gn_artillero: { hp: 2.5, speed: 22, anim: 6, sight: 160, dmg: 8, blind: false, lunge: false },
    gn_vigia: { hp: 2, speed: 0, anim: 4, sight: 170, dmg: 6, blind: false, lunge: false },
    gn_abordaje: { hp: 2.5, speed: 34, anim: 8, sight: 130, dmg: 8, blind: false, lunge: true },
    gn_pescador: { hp: 2.5, speed: 28, anim: 7, sight: 100, dmg: 8, blind: false, lunge: true },
    gn_banista: { hp: 2, speed: 34, anim: 8, sight: 90, dmg: 7, blind: false, lunge: true }
  };
  for (var tk in TYPES) if (!ZT[tk]) ZT[tk] = TYPES[tk];
  var XP = { gn_grumete: 9, gn_bucanero: 14, gn_artillero: 13, gn_vigia: 12, gn_abordaje: 10, gn_pescador: 9, gn_banista: 9 };

  function T() { return (ACH.world && ACH.world.T) || 16; }
  function rand(a, b) { return a + Math.random() * (b - a); }
  function dist(ax, ay, bx, by) { var dx = bx - ax, dy = by - ay; return Math.sqrt(dx * dx + dy * dy); }
  function sfx(n, d) { if (M.sfx) M.sfx(n, d); }
  function say(z, txt) { if (M.say) M.say(txt, { who: 'zombie', x: z.x, y: z.y }, txt); }
  function mkc(w, h) { return M.mk ? M.mk(w, h) : (function () { var c = document.createElement('canvas'); c.width = w; c.height = h; return c; })(); }
  function dif() { return M.gnDif ? M.gnDif() : { wind: 1 }; }
  function tramo(x, y) { var W = ACH.world; return W && W.tramoAt ? W.tramoAt(x, y) : ''; }

  /* ---------------- Skins (caminante teñido + pañuelo pirata) ---------------- */
  function zv() { var S = ACH.sprites; return S && (S.zvar = S.zvar || {}); }
  function hasSkin(k) { var Z = zv(), s = null; try { s = Z && Z[k]; } catch (e) { s = null; } return !!(s && (s.move || s.walk)); }
  function baseSkin() {
    var S = ACH.sprites, L = S && S.zvarList, Z = S && S.zvar, i;
    if (!Z) return null;
    if (Array.isArray(L)) for (i = 0; i < L.length; i++) if (L[i].loco === 'camina' && Z[L[i].skin] && Z[L[i].skin].move) return Z[L[i].skin];
    return null;
  }
  var LOOK = {
    gn_grumete: { base: 'camina_bajo_buzo', sel: 'cian', col: [200, 60, 44], band: [200, 64, 44] },               // camiseta a rayas roja y blanca
    gn_bucanero: { base: 'camina_normal_casaca', band: [40, 40, 48] },                                              // casaca roja, pañuelo negro
    gn_artillero: { base: 'camina_normal_chaleco', sel: 'verde', col: [46, 58, 92], band: [232, 194, 42] },         // chaleco azul marino
    gn_vigia: { base: 'camina_normalFlaco_short', band: [42, 98, 208] },                                            // bividí y short, pañuelo azul
    gn_abordaje: { base: 'camina_normal_casaca', sel: 'rojo', col: [48, 92, 58], band: [200, 64, 44] },            // casaca verde
    gn_pirata: { base: 'camina_altoFlaco_terno', sel: 'marron', col: [110, 40, 46], band: [30, 30, 36] },           // los caminantes que reaparecen en el barco
    gn_pescador: { base: 'camina_normalJoroba_floreada', sel: 'cian', col: [232, 194, 42] },                        // casaca de jebe amarilla
    gn_banista: { base: 'camina_normalFlaco_short' }
  };
  function selOf(kind) {
    if (kind === 'cian') return function (r, g, b) { return b > r + 26 && g > r + 10; };
    if (kind === 'verde') return function (r, g, b) { return g > r + 20 && g > b + 20; };
    if (kind === 'rojo') return function (r, g, b) { return r > g + 50 && r > b + 40; };
    if (kind === 'marron') return function (r, g, b) { return r > b + 18 && r >= g && g > b - 4 && r < 220; };
    return function (r, g, b) { var mx = Math.max(r, g, b), mn = Math.min(r, g, b); return mn > 110 && mx - mn < 46; };
  }
  function recolor(src, sel, col, band) {
    if (!src || !src.width) return src;
    var w = src.width, h = src.height, c = mkc(w, h), g = c.getContext('2d'); g.imageSmoothingEnabled = false; g.drawImage(src, 0, 0);
    try {
      var im = g.getImageData(0, 0, w, h), d = im.data, i, x, y;
      if (sel) for (i = 0; i < d.length; i += 4) {
        if (d[i + 3] < 8) continue;
        var r = d[i], gg = d[i + 1], b = d[i + 2]; if (!sel(r, gg, b)) continue;
        var L = (0.3 * r + 0.59 * gg + 0.11 * b) / 255, k = 0.25 + 0.95 * L;
        d[i] = Math.min(255, Math.round(col[0] * k)); d[i + 1] = Math.min(255, Math.round(col[1] * k)); d[i + 2] = Math.min(255, Math.round(col[2] * k));
      }
      if (band) {   // el pañuelo: las 3 filas de arriba de la cabeza (sin tocar el contorno oscuro) y el nudo atrás
        var top = -1, minX = w, maxX = -1;
        for (y = 0; y < h && top < 0; y++) for (x = 0; x < w; x++) if (d[(y * w + x) * 4 + 3] > 8) { top = y; break; }
        if (top >= 0) {
          for (y = top; y < Math.min(h, top + 4); y++) for (x = 0; x < w; x++) {
            var j = (y * w + x) * 4; if (d[j + 3] < 8) continue;
            if (x < minX) minX = x; if (x > maxX) maxX = x;
            var LL = (0.3 * d[j] + 0.59 * d[j + 1] + 0.11 * d[j + 2]); if (LL < 45) continue;
            var kk = y === top ? 1.1 : y === top + 3 ? 0.7 : 0.9;
            d[j] = Math.min(255, Math.round(band[0] * kk)); d[j + 1] = Math.min(255, Math.round(band[1] * kk)); d[j + 2] = Math.min(255, Math.round(band[2] * kk));
          }
          if (minX > 1) for (y = top + 1; y < Math.min(h, top + 4); y++) { var q = (y * w + minX - 1) * 4, q2 = (y * w + minX - 2) * 4; d[q] = band[0]; d[q + 1] = band[1]; d[q + 2] = band[2]; d[q + 3] = 255; if (y === top + 2) { d[q2] = 28; d[q2 + 1] = 26; d[q2 + 2] = 34; d[q2 + 3] = 255; } }
        }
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
      if (!L.sel && !L.band) { Z[k] = { move: B.move, hurt: B.hurt, dead: B.dead }; return; }
      var f = L.sel ? selOf(L.sel) : null;
      Z[k] = { move: mapF(B.move, function (q) { return recolor(q, f, L.col, L.band); }), hurt: B.hurt, dead: mapF(B.dead, function (q) { return recolor(q, f, L.col, null); }) };
    });
  }

  /* ---------------- Primera persona: retoques del look 3D (cuerpos3d.js «Cuerpos 3D»): el pañuelo y lo que llevan en la mano ---------------- */
  function R4(a) { return a; }
  var BAND = { rojo: R4(['#5e1414', '#8a2020', '#c8402c', '#e86450']), negro: R4(['#0e0c0e', '#1c1a22', '#2e2a30', '#4a4450']), amarillo: R4(['#6a4c06', '#b88a0e', '#e8c22a', '#fff078']), azul: R4(['#14284e', '#244a92', '#2a62d0', '#68a4ec']) };
  (function () {
    var CT = ACH.c3tipos = ACH.c3tipos || {};
    CT.gn_grumete = { hat: { k: 'banda', c: BAND.rojo }, mouth: 'wide' };
    CT.gn_bucanero = { hat: { k: 'banda', c: BAND.negro }, acc: [{ k: 'palo', c: ['#5a3a20', '#7a5030', '#a07a50', '#c8a070'] }], mouth: 'wide' };
    CT.gn_artillero = { hat: { k: 'banda', c: BAND.amarillo }, acc: [{ k: 'botella', c: ['#14141a', '#24242c', '#3a3a44', '#5a5a66'] }] };
    CT.gn_vigia = { hat: { k: 'banda', c: BAND.azul }, acc: [{ k: 'botella', hand: 'L' }] };
    CT.gn_abordaje = { hat: { k: 'banda', c: BAND.rojo }, acc: [{ k: 'palo' }] };
    var CP = ACH.c3poses = ACH.c3poses || {};
    CP.gn_bucanero = function (p, HB, t, st, inst, z) {   // el sable en alto en el aviso; columpiándose: los brazos arriba, a la cuerda
      var C3 = ACH.cuerpos3d; if (!C3) return; var S = C3.setP, A = C3.addP;
      if (z.gnWind > 0) { S(p, HB.uaR, 0, 2.6, -0.3); S(p, HB.faR, 0, 0.6, 0); A(p, HB.torso, 1, 0.15); }
      else if (z.gnSwing > 0) { S(p, HB.uaR, 0, 3, -0.1); S(p, HB.uaL, 0, 3, 0.1); S(p, HB.faR, 0, 0.2, 0); S(p, HB.faL, 0, 0.2, 0); }
    };
    CP.gn_vigia = function (p, HB, t, st, inst, z) { if (!(z.gnWind > 0)) return; var C3 = ACH.cuerpos3d; if (!C3) return; C3.setP(p, HB.uaR, 0, 2.6, -0.25); C3.setP(p, HB.faR, 0, 0.9, 0); };
    CP.gn_artillero = function (p, HB, t, st, inst, z) { if (!(z.gnWind > 0)) return; var C3 = ACH.cuerpos3d; if (!C3) return; C3.setP(p, HB.uaR, 0, 1.5, -0.05); C3.setP(p, HB.uaL, 0, 1.5, 0.05); C3.setP(p, HB.faR, 0, 0.1, 0); C3.setP(p, HB.faL, 0, 0.1, 0); };
  })();

  /* ---------------- Aparición ---------------- */
  var SP = [], LORO_SP = [];
  function buildSpawns() {
    SP.length = 0; LORO_SP.length = 0;
    function add(type, c, r) { SP.push({ type: type, x: Math.round(c * T()), y: Math.round(r * T()) }); }
    function grupo(type, c, r) { add(type, c - 0.8, r); add(type, c + 0.8, r); add(type, c, r + 1); }
    // el Malecón Grau y la plaza
    [[30, 28.2], [52, 30.6], [84, 28.4], [110, 30.8], [132, 28.2], [160, 30.6], [182, 28.2]].forEach(function (q, i) { add(i % 3 ? 'caminante' : 'gn_banista', q[0], q[1]); });
    [[14, 21.2], [46, 15.6], [50, 22.4], [20, 15.6]].forEach(function (q) { add('caminante', q[0], q[1]); });
    // Playa Pescadores y los muelles
    [[6, 41], [18, 39.6], [28, 47.4], [38, 39.4], [46, 46.6], [60, 41.6], [70, 40.6], [78, 44.4], [90, 46.6], [54, 47.6]].forEach(function (q, i) { add(i % 2 ? 'gn_pescador' : 'gn_banista', q[0], q[1]); });
    add('gn_pescador', 61.5, 55); add('gn_pescador', 62, 60.5); add('gn_banista', 87, 52);
    // la cubierta de proa
    grupo('gn_grumete', 117, 51); grupo('gn_grumete', 125, 56.5);
    add('gn_bucanero', 113, 55); add('gn_bucanero', 127, 48); add('gn_artillero', 122, 59.8); add('gn_artillero', 111, 49.6);
    // la cubierta de popa
    grupo('gn_grumete', 140, 59.5); add('gn_bucanero', 146, 51); add('gn_bucanero', 137, 51.5); add('gn_artillero', 152, 59); add('gn_artillero', 144, 46.6);
    // la bodega
    grupo('gn_grumete', 112, 81.5); grupo('gn_grumete', 140, 81); add('gn_bucanero', 124, 76.6); add('gn_abordaje', 118, 84.6); add('gn_abordaje', 144, 84.4);
    // la batería
    add('gn_artillero', 116, 101); add('gn_artillero', 140, 101.4); add('gn_grumete', 124, 100.4); add('gn_grumete', 132, 104.6);
    // la jarcia: vigías en la red y en la verga
    add('gn_vigia', 167, 92.6); add('gn_vigia', 185, 92.6); add('gn_vigia', 179.4, 84.4); add('gn_vigia', 173, 104.6);
    LORO_SP.push([120, 50], [146, 54], [176, 96], [176, 82]);
  }
  M.zSpawns = function () { if (!SP.length && ACH.world) buildSpawns(); return SP.slice(); };

  function mk(type, x, y) {
    var z = ENT.makeZombie(type, x, y, { loco: 'camina' });
    if (ACH.zvar && ACH.zvar.setLoco && z.loco !== 'camina') { try { ACH.zvar.setLoco(z, 'camina', Math.random); } catch (e) { /* nada */ } }
    z.loco = z.loco || 'camina'; z.shield = false; z.low = false; z.punch3 = false;
    z.hp = ZT[type] ? ZT[type].hp : z.hp; z.hpMax = z.hp;
    z.jm = true; z.gn = true; z.homeX = x; z.homeY = y;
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

  /* ---------------- Proyectiles con aviso (balas de cañoncito, cocos) ---------------- */
  var shots = [], warns = [], drops = [];
  function hurt(G, dmg, from, f) {
    var p = G.player, o = { push: { x: p.x - from.x, y: p.y - from.y, f: f || 18 }, src: 'pirata' };
    if (ENT.hurtPlayer) return ENT.hurtPlayer(G, dmg, o);
    p.hp = Math.max(0, p.hp - dmg); return true;
  }
  function updateShots(G, dt) {
    var p = G.player, W = ACH.world, i;
    for (i = shots.length - 1; i >= 0; i--) {
      var s = shots[i]; s.t += dt; s.x += s.vx * dt; s.y += s.vy * dt;
      var gone = s.t > s.life || (s.t > 0.08 && W.isSolidTile(Math.floor(s.x / T()), Math.floor(s.y / T())) && W.tileAt(Math.floor(s.x / T()), Math.floor(s.y / T())) !== 'h');
      if (!gone && p.hp > 0 && dist(s.x, s.y, p.x, p.y - 6) < 8) { hurt(G, s.dmg, s, 22); gone = true; sfx('hit.player', { x: s.x, y: s.y }); }
      if (gone) shots.splice(i, 1);
    }
    for (i = warns.length - 1; i >= 0; i--) { warns[i].t += dt; if (warns[i].t >= warns[i].dur) warns.splice(i, 1); }
    for (i = drops.length - 1; i >= 0; i--) {
      var d = drops[i]; d.t += dt;
      if (d.t >= d.dur && !d.done) {
        d.done = true; sfx('prop.break.cart', { x: d.x, y: d.y });
        if (ACH.fx && ACH.fx.burst) { try { ACH.fx.burst(d.x, d.y - 4, d.kind === 'coco' ? '#8a6a3a' : '#3e8a3a', 6); } catch (e) { /* nada */ } }
        if (p.hp > 0 && dist(d.x, d.y, p.x, p.y) < 14) hurt(G, d.dmg, d, 16);
      }
      if (d.t > d.dur + 0.3) drops.splice(i, 1);
    }
  }

  /* ---------------- Comportamientos (ACH.zbeh) ---------------- */
  var ZB = ACH.zbeh = ACH.zbeh || {};
  function sees(G, z, range) { var p = G.player, W = ACH.world; return p.hp > 0 && dist(z.x, z.y, p.x, p.y) < range && (!W.los || W.los(z.x, z.y - 8, p.x, p.y - 8)); }
  function chasing(z) { return z.state === 'perseguir' || z.state === 'atacar'; }
  function wind() { return Math.max(0.7, dif().wind || 1); }
  // el bucanero: (1) se columpia de una cuerda hasta donde estás (círculo de aviso donde va a caer); (2) de cerca, sablazo en arco con aviso
  ZB.gn_bucanero = {
    init: function (G, z) { z.gnCD = rand(1.5, 3.5); z.gnCut = rand(0.5, 1.5); },
    update: function (G, z, dt) {
      var p = G.player;
      if (z.gnCD > 0) z.gnCD -= dt; if (z.gnCut > 0) z.gnCut -= dt;
      if (z.gnSwing > 0) {   // en el aire: de (sx, sy) a (tx, ty)
        z.gnSwing -= dt; var k = 1 - Math.max(0, z.gnSwing) / 0.55;
        z.x = z.gnSx + (z.gnTx - z.gnSx) * k; z.y = z.gnSy + (z.gnTy - z.gnSy) * k; z.z = Math.sin(k * Math.PI) * 22; z.moving = false;
        if (z.gnSwing <= 0) { z.z = 0; sfx('player.land', { x: z.x, y: z.y }); if (p.hp > 0 && dist(z.x, z.y, p.x, p.y) < 16) hurt(G, 8, z, 30); if (ACH.world.collideCircle(z.x, z.y, 5)) { z.x = z.gnSx; z.y = z.gnSy; } }
        return true;
      }
      if (z.gnWind > 0) {
        z.gnWind -= dt; z.moving = false;
        if (z.gnWind <= 0) {
          if (z.gnAtk === 'swing') { z.gnSwing = 0.55; z.gnSx = z.x; z.gnSy = z.y; sfx('player.jump', { x: z.x, y: z.y }); }
          else { sfx('swing', { x: z.x, y: z.y }); var a = Math.atan2(p.y - z.y, p.x - z.x), da = Math.abs(((a - z.gnAng + Math.PI * 3) % TAU) - Math.PI); if (p.hp > 0 && dist(z.x, z.y, p.x, p.y) < 30 && da < 1.0) hurt(G, ZT.gn_bucanero.dmg, z, 26); z.gnCut = rand(1.4, 2.2); }
        }
        return true;
      }
      var d = dist(z.x, z.y, p.x, p.y);
      if (!chasing(z)) return false;
      if (z.gnCut <= 0 && d < 30) { z.gnAtk = 'cut'; z.gnAng = Math.atan2(p.y - z.y, p.x - z.x); z.gnWind = 0.5 * wind(); z.flip = p.x < z.x; warns.push({ k: 'arco', x: z.x, y: z.y, ang: z.gnAng, t: 0, dur: z.gnWind }); return true; }
      if (z.gnCD <= 0 && d > 50 && d < 140 && sees(G, z, 140) && !ACH.world.collideCircle(p.x, p.y, 5)) {
        z.gnAtk = 'swing'; z.gnTx = p.x; z.gnTy = p.y; z.gnWind = 0.8 * wind(); z.gnCD = rand(4.5, 6.5); z.flip = p.x < z.x;
        warns.push({ k: 'circulo', x: p.x, y: p.y, r: 16, t: 0, dur: z.gnWind + 0.55 }); say(z, ['¡Al abordaje!', '¡Ahí te voy, marinero!', '¡Yo-jo-jo!'][Math.floor(Math.random() * 3)]);
        return true;
      }
      return false;
    }
  };
  // el artillero: se cuadra en línea (horizontal o vertical) contigo, franja de aviso y bala recta
  ZB.gn_artillero = {
    init: function (G, z) { z.gnCD = rand(1.5, 3); },
    update: function (G, z, dt) {
      var p = G.player;
      if (z.gnCD > 0) z.gnCD -= dt;
      if (z.gnWind > 0) {
        z.gnWind -= dt; z.moving = false;
        if (z.gnWind <= 0) { var sp = 230; shots.push({ x: z.x + z.gnDx * 10, y: z.y - 6 + z.gnDy * 6, vx: z.gnDx * sp, vy: z.gnDy * sp, t: 0, life: 1.0, dmg: ZT.gn_artillero.dmg, kind: 'bala' }); sfx('boss.shot', { x: z.x, y: z.y }); z.gnCD = rand(2.6, 3.8); }
        return true;
      }
      if (!chasing(z) || z.gnCD > 0) return false;
      var dx = p.x - z.x, dy = p.y - z.y, adx = Math.abs(dx), ady = Math.abs(dy);
      if ((ady < 14 && adx < 170 && adx > 30) || (adx < 14 && ady < 150 && ady > 30)) {
        if (!sees(G, z, 180)) return false;
        z.gnDx = ady < 14 ? Math.sign(dx) : 0; z.gnDy = ady < 14 ? 0 : Math.sign(dy); z.gnWind = 0.6 * wind(); z.flip = dx < 0;
        warns.push({ k: 'franja', x: z.x, y: z.y, dx: z.gnDx, dy: z.gnDy, len: 220, t: 0, dur: z.gnWind });
        if (Math.random() < 0.4) say(z, ['¡Fuego!', '¡Cañoncito va!', '¡Apunten!'][Math.floor(Math.random() * 3)]);
        return true;
      }
      return false;
    }
  };
  // el vigía: quieto en la jarcia, tira cocos y botellas (vacías) donde estás, con un círculo de aviso
  ZB.gn_vigia = {
    init: function (G, z) { z.gnCD = rand(1, 2.5); },
    update: function (G, z, dt) {
      var p = G.player; z.moving = false;
      if (z.gnCD > 0) z.gnCD -= dt;
      if (z.gnWind > 0) { z.gnWind -= dt; return true; }
      var d = dist(z.x, z.y, p.x, p.y);
      if (z.gnCD <= 0 && d < 170 && p.hp > 0 && d > 14) {
        z.gnWind = 0.3; z.gnCD = rand(2.4, 3.4) / Math.min(1.2, 1 / wind() + 0.2); z.flip = p.x < z.x;
        var kind = Math.random() < 0.5 ? 'coco' : 'botella';
        drops.push({ kind: kind, x: p.x + rand(-6, 6), y: p.y + rand(-4, 4), sx: z.x, sy: z.y - 20, t: 0, dur: 0.95 * wind(), dmg: ZT.gn_vigia.dmg, done: false });
        if (Math.random() < 0.3) say(z, ['¡Tierra a la vista!', '¡Cuidado abajo!', '¡Ahí va un coco!'][Math.floor(Math.random() * 3)]);
      }
      return d > 22;   // de cerca pelea como cualquiera
    }
  };

  /* ---------------- Los loros (aves propias, como los gallinazos del Cerro) ---------------- */
  var loros = [];
  function spawnLoros() { loros.length = 0; LORO_SP.forEach(function (q, i) { loros.push({ hx: q[0] * T(), hy: q[1] * T(), x: q[0] * T(), y: q[1] * T(), z: 46, a: i * 1.7, st: 'ronda', t: 0, cd: rand(3, 6), hp: 1, dead: false, dT: 0 }); }); }
  function titinaNear(l) { var G = ACH.G, Ti = G && G.titina; if (!Ti || Ti.mode !== 'alboroto') return null; var tx = Ti.x !== undefined ? Ti.x : G.player.x, ty = Ti.y !== undefined ? Ti.y : G.player.y; return dist(tx, ty, l.x, l.y) < 150 ? { x: tx, y: ty } : null; }
  function updateLoros(G, dt) {
    var p = G.player;
    loros.forEach(function (l) {
      if (l.dead) { l.dT += dt; return; }
      l.t += dt; l.a += dt * 1.6; if (l.cd > 0) l.cd -= dt;
      var tn = titinaNear(l);
      if (tn && l.st !== 'picada') { l.st = 'distraido'; l.dist = 3; }
      if (l.st === 'distraido') {   // persigue a Titina en círculos, graznando
        l.dist -= dt; var tt = titinaNear(l) || tn || { x: l.hx, y: l.hy };
        l.x += (tt.x + Math.cos(l.a * 2) * 26 - l.x) * Math.min(1, dt * 3); l.y += (tt.y + Math.sin(l.a * 2) * 12 - l.y) * Math.min(1, dt * 3); l.z = 40;
        if (l.dist <= 0) { l.st = 'ronda'; l.cd = 3; }
        return;
      }
      if (l.st === 'ronda') {
        var R = 46; l.x += (l.hx + Math.cos(l.a) * R - l.x) * Math.min(1, dt * 2); l.y += (l.hy + Math.sin(l.a) * R * 0.5 - l.y) * Math.min(1, dt * 2); l.z += (46 - l.z) * Math.min(1, dt * 2);
        if (l.cd <= 0 && p.hp > 0 && !(ACH.ent.calma && ACH.ent.calma(G)) && dist(l.x, l.y, p.x, p.y) < 170 && tramo(p.x, p.y) === tramo(l.hx, l.hy)) { l.st = 'aviso'; l.t = 0; l.tx = p.x; l.ty = p.y; sfx('bird.caw', { x: l.x, y: l.y }); }
        return;
      }
      if (l.st === 'aviso') { l.x += (l.tx - l.x) * Math.min(1, dt * 1.2); l.y += (l.ty - l.y) * Math.min(1, dt * 1.2); if (l.t > 0.8 * wind()) { l.st = 'picada'; l.t = 0; l.x0 = l.x; l.y0 = l.y; l.z0 = l.z; } return; }
      if (l.st === 'picada') {
        var k = Math.min(1, l.t / 0.32); l.x = l.x0 + (l.tx - l.x0) * k; l.y = l.y0 + (l.ty - l.y0) * k; l.z = l.z0 * (1 - k);
        if (k >= 1) { l.st = 'suelo'; l.t = 0; if (p.hp > 0 && dist(l.x, l.y, p.x, p.y) < 13) hurt(G, 6, l, 14); }
        return;
      }
      if (l.st === 'suelo') { l.z = 0; if (l.t > 0.9) { l.st = 'ronda'; l.cd = rand(4, 7); } }
    });
  }
  function hitLoro(G, l) {
    l.hp -= 1; if (l.hp > 0) return;
    l.dead = true; l.dT = 0; sfx('hit.zombie', { x: l.x, y: l.y });
    if (ACH.fx && ACH.fx.burst) { try { ACH.fx.burst(l.x, l.y - l.z - 4, '#5a8a4a', 8); } catch (e) { /* nada */ } }
    try { if (ACH.hab && ACH.hab.addXP) ACH.hab.addXP(8, true); } catch (e2) { /* nada */ }
  }
  function onSwing(G, sw) {
    if (!sw) return 0; var n = 0;
    loros.forEach(function (l) { if (l.dead || l.z > 16) return; if (dist(sw.x, sw.y, l.x, l.y - l.z) < (sw.range || 24) + 8) { hitLoro(G, l); n++; } });
    return n;
  }
  function onProjectile(G, pr) {
    if (!pr) return false;
    for (var i = 0; i < loros.length; i++) { var l = loros[i]; if (l.dead) continue; if (dist(pr.x, pr.y, l.x, l.y - l.z) < 10) { hitLoro(G, l); return true; } }
    return false;
  }

  /* ---------------- XP extra, ropa pirata a los que reaparecen ---------------- */
  function updateZombies(G) {
    var Z = G.zombies;
    for (var i = 0; i < Z.length; i++) {
      var z = Z[i];
      if (z.state === 'muerto' && !z.duerme && !z._jmXp) { z._jmXp = true; var xp = XP[z.type]; if (xp && xp > 8 && ACH.hab && ACH.hab.addXP) { try { ACH.hab.addXP(xp - 8, true); } catch (e) { /* nada */ } } }
      if (!z._gnDress && z.type === 'caminante') {
        z._gnDress = true; var t = tramo(z.x, z.y);
        if ((t === 'cubierta' || t === 'popa' || t === 'bodega' || t === 'bateria') && hasSkin('gn_pirata')) z.skin = 'gn_pirata';
      }
    }
  }
  // respawn: en la isla donde está Alexander (y nunca en el alcázar ni en la jarcia)
  function respawnPick(p) {
    var W = ACH.world, Rg = W.regions || {}, t = tramo(p.x, p.y), q;
    if (t === 'cubierta' || t === 'popa' || t === 'alcazar') q = Math.random() < 0.5 ? Rg.cubierta : Rg.popa;
    else if (t === 'bodega') q = Rg.bodega; else if (t === 'bateria') q = { c0: 104, r0: 96, c1: 150, r1: 108 };
    else if (t === 'jarcia' || t === 'cofa' || t === 'mar') return { c: 0, r: 0 };
    else q = { c0: 0, r0: 9, c1: W.COLS - 1, r1: 48 };
    if (!q) return null;
    return { c: q.c0 + Math.floor(Math.random() * (q.c1 - q.c0 + 1)), r: q.r0 + Math.floor(Math.random() * (q.r1 - q.r0 + 1)) };
  }

  /* ---------------- Dibujo ---------------- */
  function vis(G, x, y) { var c = G.cam, V = (ACH.render && ACH.render.VIEW) || { w: 480, h: 270 }; return x > c.x - 40 && x < c.x + V.w + 40 && y > c.y - 40 && y < c.y + V.h + 60; }
  function loroSpr(f) { try { return M.gnSpr ? M.gnSpr('loro', f) : null; } catch (e) { return null; } }
  M.zombis = {
    TYPES: TYPES,
    spawn: function (type, x, y) { var G = ACH.G; return G ? place(G, type, x, y) : null; },
    state: function () { var G = ACH.G, o = {}; (G ? G.zombies : []).forEach(function (z) { if (z.state !== 'muerto') o[z.type] = (o[z.type] || 0) + 1; }); return { alive: o, shots: shots.length, warns: warns.length, drops: drops.length, loros: loros.filter(function (l) { return !l.dead; }).length }; },
    loros: function () { return loros.map(function (l) { return { st: l.st, x: Math.round(l.x), y: Math.round(l.y), z: Math.round(l.z), dead: l.dead }; }); }
  };
  M.register({
    name: 'zombis',
    reset: function (G) {
      shots.length = 0; warns.length = 0; drops.length = 0;
      if (ENT.CFG) { ENT.CFG.respawnBelow = 16; ENT.CFG.cobradorChance = 0; }
      if (ACH.world) ACH.world.respawnPick = respawnPick;
      spawnAll(G); spawnLoros();
    },
    onRespawn: function () { shots.length = 0; warns.length = 0; drops.length = 0; },
    update: function (G, dt) { updateShots(G, dt); updateZombies(G); updateLoros(G, dt); },
    onSwing: onSwing, onProjectile: onProjectile,
    drawables: function (G, out) {
      // avisos en el piso (debajo de todo)
      warns.forEach(function (w) {
        if (!vis(G, w.x, w.y)) return;
        out.push({ y: -1e5 + w.y, x: w.x, draw: function (g, cx, cy) {
          var k = w.t / w.dur, blink = Math.floor(w.t * 12) % 2; g.globalAlpha = 0.22 + 0.35 * k * (blink ? 1 : 0.6); g.fillStyle = '#ff2e3a';
          var x = Math.round(w.x - cx), y = Math.round(w.y - cy);
          if (w.k === 'franja') { if (w.dx) g.fillRect(w.dx > 0 ? x : x - w.len, y - 6, w.len, 10); else g.fillRect(x - 5, w.dy > 0 ? y : y - w.len, 10, w.len); }
          else if (w.k === 'circulo') { g.beginPath(); g.ellipse(x, y, w.r * (0.6 + 0.4 * k), w.r * 0.5 * (0.6 + 0.4 * k), 0, 0, TAU); g.fill(); }
          else if (w.k === 'arco') { g.beginPath(); g.moveTo(x, y); g.arc(x, y, 30, w.ang - 1, w.ang + 1); g.closePath(); g.fill(); }
          g.globalAlpha = 1;
        } });
      });
      drops.forEach(function (d) {
        if (!vis(G, d.x, d.y)) return;
        out.push({ y: -1e5 + d.y, x: d.x, draw: function (g, cx, cy) { var k = Math.min(1, d.t / d.dur); g.globalAlpha = 0.25 + 0.4 * k; g.fillStyle = '#ff2e3a'; g.beginPath(); g.ellipse(Math.round(d.x - cx), Math.round(d.y - cy), 6 + 8 * k, 3 + 4 * k, 0, 0, TAU); g.fill(); g.globalAlpha = 1; } });
      });
      // los loros (la sombra en el piso, el ave en el aire)
      loros.forEach(function (l) {
        if (!vis(G, l.x, l.y)) return;
        if (l.dead) { if (l.dT > 1.2) return; out.push({ y: l.y, x: l.x, draw: function (g, cx, cy) { g.globalAlpha = Math.max(0, 1 - l.dT); g.fillStyle = '#5a8a4a'; g.fillRect(Math.round(l.x - cx) - 3, Math.round(l.y - cy) - 3 + Math.round(l.dT * 6), 6, 3); g.globalAlpha = 1; } }); return; }
        out.push({ y: -1e5 + l.y + 1, x: l.x, draw: function (g, cx, cy) { var k = l.st === 'aviso' ? Math.min(1, l.t / 0.8) : 0.3; g.fillStyle = l.st === 'aviso' ? 'rgba(255,46,58,' + (0.25 + 0.4 * k).toFixed(2) + ')' : 'rgba(20,12,24,.25)'; g.beginPath(); g.ellipse(Math.round(l.x - cx), Math.round(l.y - cy), 5 + 6 * k, 2 + 3 * k, 0, 0, TAU); g.fill(); } });
        out.push({ y: l.y + 2, x: l.x, draw: function (g, cx, cy) {
          var s = loroSpr(Math.floor(l.t * (l.st === 'suelo' ? 2 : 10)) % 2), x = Math.round(l.x - cx), y = Math.round(l.y - cy - l.z), flip = l.st === 'picada' ? l.tx < l.x0 : Math.cos(l.a) < 0;
          if (!s) { g.fillStyle = '#5a8a4a'; g.fillRect(x - 4, y - 6, 8, 6); return; }
          if (!flip) g.drawImage(s, x - s.ax, y - s.ay); else { g.save(); g.translate(x, y); g.scale(-1, 1); g.drawImage(s, -s.ax, -s.ay); g.restore(); }
          if (l.st === 'distraido') { g.fillStyle = '#ffe500'; g.fillRect(x - 1, y - 18, 2, 4); g.fillRect(x - 1, y - 13, 2, 1); }
        } });
      });
    },
    drawTop: function (g, G, cx, cy) {
      var i;
      for (i = 0; i < shots.length; i++) { var s = shots[i]; if (!vis(G, s.x, s.y)) continue; var x = Math.round(s.x - cx), y = Math.round(s.y - cy); g.fillStyle = '#1c1a22'; g.fillRect(x - 3, y - 3, 6, 6); g.fillStyle = '#5a5a66'; g.fillRect(x - 2, y - 2, 4, 4); g.fillStyle = '#c8c8d0'; g.fillRect(x - 2, y - 2, 1, 1); }
      for (i = 0; i < drops.length; i++) {   // el coco o la botella cae desde el vigía
        var d = drops[i]; if (d.done || !vis(G, d.x, d.y)) continue;
        var k = Math.min(1, d.t / d.dur), bx = d.sx + (d.x - d.sx) * k, by = d.sy + (d.y - d.sy) * k - Math.sin(k * Math.PI) * 50 - (1 - k) * 30;
        var X = Math.round(bx - cx), Y = Math.round(by - cy);
        g.fillStyle = '#1c1a22'; g.fillRect(X - 3, Y - 3, 7, 7);
        if (d.kind === 'coco') { g.fillStyle = '#6a4a2a'; g.fillRect(X - 2, Y - 2, 5, 5); g.fillStyle = '#3a2a1a'; g.fillRect(X, Y - 1, 1, 1); }
        else { g.fillStyle = '#3e8a3a'; g.fillRect(X - 1, Y - 2, 3, 5); g.fillRect(X, Y - 4, 1, 2); }
      }
    }
  });
})();
