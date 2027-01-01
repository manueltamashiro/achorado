/* ACHORADO — js/lince/zombis.js: los zombies de Lince (LINCE.md §4). Copia adaptada de js/galeon/zombis.js.
   Tipos nuevos en ACH.ent.ZT con su comportamiento en ACH.zbeh[tipo]. Skins: un caminante dibujado a mano, recoloreado por luminancia
   (la sombra de la tela se conserva), a veces con una vincha/peluca/audífonos pintados sobre la cabeza.
     ln_casera        mercado: tira choclos en abanico de 3 (aviso: tres rayas en el piso, 0,45 s); no se aleja de su puesto
     ln_carretillero  mercado y Jr. Risso: se cuadra contigo y empuja su carrito en línea recta (franja de aviso)
     ln_comensal      Jr. Risso: sentado junto a la mesita, quieto; se levanta DE GOLPE cuando pasas al lado (¡!)
     ln_oficinista    Av. Arequipa y la Municipalidad: terno y maletín; SELLAZO de cerca (arco de aviso; aturde 0,4 s)
     ln_cosplayer     CC Arenales: espada de cartón; EMBESTIDA en línea con estela de colores (aviso), poca vida
     ln_gamer         CC Arenales: con audífonos, no oye la bulla (ignora el ruido) pero te ve; tira mandos (franja de aviso)
     ln_coleccionista galerías: escondido detrás de las vitrinas; sale de sorpresa cuando pasas cerca
     ln_corredor      Parque Castilla: jogger zombie; pique rapidísimo por los senderos y luego se cansa (jadea quieto)
   Respawn: siempre en la «isla» donde está Alexander (calle, mercado, galerías, parque), nunca en la arena del jefe.
   API: ACH.ln.zSpawns() · ACH.ln.zombis = { TYPES, spawn(type, x, y), state() } · ACH.ln.lnDif() */
(function () {
  'use strict';
  var ACH = window.ACH = window.ACH || {};
  var M = ACH.ln = ACH.gn = ACH.pl = ACH.jm = ACH.ln || ACH.gn || ACH.jm || {}; M.systems = M.systems || [];
  if (!M.register) M.register = function (s) { if (M.systems.indexOf(s) < 0) M.systems.push(s); return s; };
  var ENT = ACH.ent, ZT = ENT && ENT.ZT;
  if (!ZT) { console.warn('[ACHORADO ln] zombis.js: falta ACH.ent'); return; }
  var TAU = Math.PI * 2;

  var TYPES = {
    ln_casera: { hp: 3, speed: 24, anim: 6, sight: 150, dmg: 8, blind: false, lunge: false },
    ln_carretillero: { hp: 3.5, speed: 26, anim: 7, sight: 150, dmg: 9, blind: false, lunge: false },
    ln_comensal: { hp: 2.5, speed: 34, anim: 8, sight: 90, dmg: 8, blind: false, lunge: true },
    ln_oficinista: { hp: 3, speed: 30, anim: 7, sight: 120, dmg: 8, blind: false, lunge: false },
    ln_cosplayer: { hp: 1.5, speed: 40, anim: 9, sight: 140, dmg: 6, blind: false, lunge: false },
    ln_gamer: { hp: 2.5, speed: 26, anim: 6, sight: 170, dmg: 7, blind: false, lunge: false },
    ln_coleccionista: { hp: 3, speed: 34, anim: 8, sight: 70, dmg: 10, blind: false, lunge: true },
    ln_corredor: { hp: 2, speed: 30, anim: 9, sight: 150, dmg: 7, blind: false, lunge: false }
  };
  for (var tk in TYPES) if (!ZT[tk]) ZT[tk] = TYPES[tk];
  var XP = { ln_casera: 12, ln_carretillero: 13, ln_comensal: 10, ln_oficinista: 12, ln_cosplayer: 10, ln_gamer: 12, ln_coleccionista: 13, ln_corredor: 11 };

  function T() { return (ACH.world && ACH.world.T) || 16; }
  function rand(a, b) { return a + Math.random() * (b - a); }
  function dist(ax, ay, bx, by) { var dx = bx - ax, dy = by - ay; return Math.sqrt(dx * dx + dy * dy); }
  function sfx(n, d) { if (M.sfx) M.sfx(n, d); }
  function say(z, txt) { if (M.say) M.say(txt, { who: 'zombie', x: z.x, y: z.y }, txt); }
  function pick(L) { return L[Math.floor(Math.random() * L.length)]; }
  function mkc(w, h) { return M.mk ? M.mk(w, h) : (function () { var c = document.createElement('canvas'); c.width = w; c.height = h; return c; })(); }
  function tramo(x, y) { var W = ACH.world; return W && W.tramoAt ? W.tramoAt(x, y) : ''; }
  // dificultad de los avisos: más tiempo para leerlos en Papaya y Tranqui
  var WIND = { papaya: 1.5, tranqui: 1.25, achorado: 1, bravazo: 0.85 };
  function difId() { try { return ACH.dif && ACH.dif.get ? ACH.dif.get() : 'achorado'; } catch (e) { return 'achorado'; } }
  M.lnDif = function () { return { id: difId(), wind: WIND[difId()] || 1 }; };
  if (!M.gnDif) M.gnDif = M.lnDif;
  function wind() { return Math.max(0.7, M.lnDif().wind || 1); }

  /* ---------------- Skins (caminante teñido + vincha/peluca) ---------------- */
  function zv() { var S = ACH.sprites; return S && (S.zvar = S.zvar || {}); }
  function hasSkin(k) { var Z = zv(), s = null; try { s = Z && Z[k]; } catch (e) { s = null; } return !!(s && (s.move || s.walk)); }
  function baseSkin() {
    var S = ACH.sprites, L = S && S.zvarList, Z = S && S.zvar, i;
    if (!Z) return null;
    if (Array.isArray(L)) for (i = 0; i < L.length; i++) if (L[i].loco === 'camina' && Z[L[i].skin] && Z[L[i].skin].move) return Z[L[i].skin];
    return null;
  }
  var LOOK = {
    ln_casera: { base: 'camina_normalJoroba_floreada', sel: 'cian', col: [74, 138, 216], band: [60, 56, 70] },        // mandil celeste, malla en el moño
    ln_carretillero: { base: 'camina_normal_chaleco', sel: 'verde', col: [232, 110, 40] },                             // chaleco naranja
    ln_comensal: { base: 'camina_normal_casaca', sel: 'rojo', col: [236, 232, 220] },                                   // polo blanco (con manchas)
    ln_oficinista: { base: 'camina_altoFlaco_terno', sel: 'marron', col: [52, 58, 78] },                                // terno gris oscuro
    ln_cosplayer: { base: 'camina_bajo_buzo', sel: 'cian', col: [255, 90, 208], band: [58, 214, 255] },                // traje fucsia, peluca celeste
    ln_gamer: { base: 'camina_normalFlaco_short', col: [122, 58, 255], band: [30, 30, 36] },                            // polera morada, audífonos
    ln_coleccionista: { base: 'camina_normal_casaca', sel: 'rojo', col: [40, 40, 52], band: [255, 229, 0] },           // polo negro, gorrito amarillo
    ln_corredor: { base: 'camina_normalFlaco_short', col: [58, 214, 255], band: [200, 32, 44] }                        // polo de correr, vincha roja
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
      if (band) {   // vincha/peluca/audífonos: las 3 filas de arriba de la cabeza (sin tocar el contorno oscuro)
        var top = -1;
        for (y = 0; y < h && top < 0; y++) for (x = 0; x < w; x++) if (d[(y * w + x) * 4 + 3] > 8) { top = y; break; }
        if (top >= 0) for (y = top; y < Math.min(h, top + 4); y++) for (x = 0; x < w; x++) {
          var j = (y * w + x) * 4; if (d[j + 3] < 8) continue;
          var LL = (0.3 * d[j] + 0.59 * d[j + 1] + 0.11 * d[j + 2]); if (LL < 45) continue;
          var kk = y === top ? 1.1 : y === top + 3 ? 0.7 : 0.9;
          d[j] = Math.min(255, Math.round(band[0] * kk)); d[j + 1] = Math.min(255, Math.round(band[1] * kk)); d[j + 2] = Math.min(255, Math.round(band[2] * kk));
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
      var f = selOf(L.sel);
      Z[k] = { move: mapF(B.move, function (q) { return recolor(q, f, L.col, L.band); }), hurt: B.hurt, dead: mapF(B.dead, function (q) { return recolor(q, f, L.col, null); }) };
    });
  }

  /* ---------------- Primera persona / 3D: retoques del look (cuerpos3d.js «Cuerpos 3D») ---------------- */
  (function () {
    var CT = ACH.c3tipos = ACH.c3tipos || {};
    var R4 = function (a) { return a; };
    CT.ln_casera = { top: R4(['#2a4a7a', '#3a6aa8', '#4a8ad8', '#8ac0f0']), acc: [{ k: 'caja', c: '#a8865a', hand: 'L' }] };
    CT.ln_carretillero = { top: R4(['#7a3410', '#b0521c', '#e86e28', '#f8a060']) };
    CT.ln_comensal = { top: R4(['#a8a49a', '#c8c4b8', '#ece8dc', '#ffffff']), mouth: 'wide' };
    CT.ln_oficinista = { top: R4(['#1c2030', '#2a3044', '#343a4e', '#4a5268']), acc: [{ k: 'caja', c: '#4a3424', hand: 'L' }] };
    CT.ln_cosplayer = { top: R4(['#8a1e6a', '#c83a9a', '#ff5ad0', '#ffa0e8']), hat: { k: 'banda', c: R4(['#1a6a8a', '#2a9ac8', '#3ad6ff', '#a8f0ff']) }, acc: [{ k: 'palo', c: ['#8a8a92', '#b0b0b8', '#d8d8e0', '#f3f3f6'] }] };
    CT.ln_gamer = { top: R4(['#2e0e7a', '#4e1ec8', '#7a3aff', '#9a6aff']), hat: { k: 'banda', c: R4(['#0e0c0e', '#1c1a22', '#2e2a30', '#4a4450']) } };
    CT.ln_coleccionista = { top: R4(['#14141a', '#24242c', '#30303a', '#4a4a56']), hat: { k: 'banda', c: R4(['#6a4c06', '#b88a0e', '#e8c22a', '#fff078']) } };
    CT.ln_corredor = { top: R4(['#1a6a8a', '#2a9ac8', '#3ad6ff', '#a8f0ff']), hat: { k: 'banda', c: R4(['#5e1414', '#8a2020', '#c8402c', '#e86450']) } };
    var CP = ACH.c3poses = ACH.c3poses || {};
    function armsUp(p, HB, z) { var C3 = ACH.cuerpos3d; if (!C3 || !(z.lnWind > 0)) return; C3.setP(p, HB.uaR, 0, 2.6, -0.3); C3.setP(p, HB.faR, 0, 0.6, 0); }
    CP.ln_casera = function (p, HB, t, st, inst, z) { armsUp(p, HB, z); };
    CP.ln_oficinista = function (p, HB, t, st, inst, z) { armsUp(p, HB, z); };
    CP.ln_gamer = function (p, HB, t, st, inst, z) { armsUp(p, HB, z); };
    CP.ln_cosplayer = function (p, HB, t, st, inst, z) { var C3 = ACH.cuerpos3d; if (!C3) return; if (z.lnWind > 0) { C3.setP(p, HB.uaR, 0, -0.5, 0.2); C3.addP(p, HB.torso, 1, 0.25); } else if (z.lnDash > 0) { C3.setP(p, HB.uaR, 0, 1.6, 0); C3.addP(p, HB.torso, 1, -0.3); } };
    CP.ln_comensal = function (p, HB, t, st, inst, z) { var C3 = ACH.cuerpos3d; if (!C3 || !z.lnSit) return; C3.setT(p, HB.hips, 0, 0, -inst.model.d.hip * 0.45); C3.setP(p, HB.thR, 0, 1.5, 0); C3.setP(p, HB.thL, 0, 1.5, 0); C3.setP(p, HB.shR, 0, -1.4, 0); C3.setP(p, HB.shL, 0, -1.4, 0); };
  })();

  /* ---------------- Aparición ---------------- */
  var SP = [];
  function buildSpawns() {
    SP.length = 0;
    function add(type, c, r) { SP.push({ type: type, x: Math.round(c * T()), y: Math.round(r * T()) }); }
    // el borde de la Vía Expresa y la plazuela
    [[204, 13], [214, 15.6], [198, 22.4], [216, 21.4]].forEach(function (q) { add('caminante', q[0], q[1]); });
    // Petit Thouars: el carretillero junto a la barricada
    add('ln_carretillero', 176, 15.2); add('caminante', 184, 12.6); add('caminante', 189.5, 24);
    // el mercado por dentro: caseras detrás de sus puestos, carretilleros por los pasillos
    [[182, 53.6], [196, 53.6], [210, 58.6], [189, 58.6], [203, 63.6]].forEach(function (q) { add('ln_casera', q[0], q[1]); });
    add('ln_carretillero', 199.5, 66.4); add('ln_carretillero', 190.5, 48.2); add('caminante', 214.5, 56); add('caminante', 192.5, 64.6); add('caminante', 206.5, 50);
    // el Jr. Risso: comensales en las mesitas, un carretillero en la pista
    [[129.4, 22.3], [142.2, 22.3], [148.2, 22.2]].forEach(function (q) { add('ln_comensal', q[0], q[1]); });
    add('ln_carretillero', 152, 13.4); add('caminante', 160, 16); add('caminante', 136, 12.8);
    // la Av. Arequipa y la Municipalidad: oficinistas
    [[113, 13.2], [118.4, 16.2], [112.6, 25], [119, 29], [104.5, 13], [107, 16.4], [100, 21]].forEach(function (q) { add('ln_oficinista', q[0], q[1]); });
    // la Av. Arenales
    [[58, 13.4], [44, 15.6], [24, 13.2], [10, 16.2], [51, 24]].forEach(function (q, i) { add(i % 2 ? 'caminante' : 'ln_oficinista', q[0], q[1]); });
    // el CC Arenales, 1.er piso: cosplayers en las galerías, gamers en las arcades, coleccionistas detrás de las vitrinas
    [[30, 52.6], [46, 57.6], [20, 68], [38, 63]].forEach(function (q) { add('ln_cosplayer', q[0], q[1]); });
    [[10.5, 56], [12, 63.4], [9, 50.2]].forEach(function (q) { add('ln_gamer', q[0], q[1]); });
    [[12, 70.1], [28, 70.1], [50, 70.1], [64, 70.1]].forEach(function (q) { add('ln_coleccionista', q[0], q[1]); });
    add('caminante', 66, 55.6); add('caminante', 70, 60.6);
    // el 2.º piso (fuera del local de torneos)
    [[122, 52.6], [142, 62.6], [128, 68]].forEach(function (q) { add('ln_cosplayer', q[0], q[1]); });
    [[133, 57.6], [120, 68.2], [148, 52.4]].forEach(function (q) { add('ln_gamer', q[0], q[1]); });
    [[118, 70.1], [136, 70.1], [146, 70.1]].forEach(function (q) { add('ln_coleccionista', q[0], q[1]); });
    // el Parque Castilla: corredores por los senderos, caminantes en los prados
    [[40, 120.4], [80, 119.4], [150, 121], [172, 119.6], [100.5, 132], [60.5, 138]].forEach(function (q) { add('ln_corredor', q[0], q[1]); });
    [[24, 112], [70, 128], [110, 108], [140, 116], [168.5, 113.5], [88, 142], [160, 108]].forEach(function (q) { add('caminante', q[0], q[1]); });
  }
  M.zSpawns = function () { if (!SP.length && ACH.world) buildSpawns(); return SP.slice(); };

  function mk(type, x, y) {
    var z = ENT.makeZombie(type, x, y, { loco: 'camina' });
    if (ACH.zvar && ACH.zvar.setLoco && z.loco !== 'camina') { try { ACH.zvar.setLoco(z, 'camina', Math.random); } catch (e) { /* nada */ } }
    z.loco = z.loco || 'camina'; z.shield = false; z.low = false; z.punch3 = false;
    z.hp = ZT[type] ? ZT[type].hp : z.hp; z.hpMax = z.hp;
    z.jm = true; z.ln = true; z.homeX = x; z.homeY = y;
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

  /* ---------------- Proyectiles con aviso (choclos, mandos) ---------------- */
  var shots = [], warns = [], trail = [];
  function hurt(G, dmg, from, f, stun) {
    var p = G.player, o = { push: { x: p.x - from.x, y: p.y - from.y, f: f || 18 }, src: 'lince' };
    if (stun) o.stun = stun;
    if (ENT.hurtPlayer) return ENT.hurtPlayer(G, dmg, o);
    p.hp = Math.max(0, p.hp - dmg); return true;
  }
  function solidAt(x, y) { var W = ACH.world; return W.isSolidTile(Math.floor(x / T()), Math.floor(y / T())); }
  function updateShots(G, dt) {
    var p = G.player, i;
    for (i = shots.length - 1; i >= 0; i--) {
      var s = shots[i]; s.t += dt; if (s.t < 0) continue;
      s.x += s.vx * dt; s.y += s.vy * dt; s.rot = (s.rot || 0) + dt * 12;
      var gone = s.t > s.life || (s.t > 0.08 && solidAt(s.x, s.y));
      if (!gone && p.hp > 0 && dist(s.x, s.y, p.x, p.y - 6) < 9) { hurt(G, s.dmg, s, 20); gone = true; sfx('hit.player', { x: s.x, y: s.y }); }
      if (gone) shots.splice(i, 1);
    }
    for (i = warns.length - 1; i >= 0; i--) { warns[i].t += dt; if (warns[i].t >= warns[i].dur) warns.splice(i, 1); }
    for (i = trail.length - 1; i >= 0; i--) { trail[i].t += dt; if (trail[i].t > 0.45) trail.splice(i, 1); }
  }

  /* ---------------- Comportamientos (ACH.zbeh) ---------------- */
  var ZB = ACH.zbeh = ACH.zbeh || {};
  function sees(G, z, range) { var p = G.player, W = ACH.world; return p.hp > 0 && dist(z.x, z.y, p.x, p.y) < range && (!W.los || W.los(z.x, z.y - 8, p.x, p.y - 8)); }
  function chasing(z) { return z.state === 'perseguir' || z.state === 'atacar'; }
  function moveTo(z, tx, ty, sp, dt) { var d = dist(z.x, z.y, tx, ty); if (d < 1) return false; z.moving = true; z.flip = tx < z.x; return ACH.world.moveCircle(z, (tx - z.x) / d * sp * dt, (ty - z.y) / d * sp * dt, ENT.CFG.zRadius || 5); }
  // la casera: abanico de tres choclos (tres rayas de aviso en el piso); no se aleja más de 3 tiles de su puesto
  ZB.ln_casera = {
    init: function (G, z) { z.lnCD = rand(1, 2.5); },
    update: function (G, z, dt) {
      var p = G.player;
      if (z.lnCD > 0) z.lnCD -= dt;
      if (z.lnWind > 0) {
        z.lnWind -= dt; z.moving = false;
        if (z.lnWind <= 0) {
          [-0.34, 0, 0.34].forEach(function (o) { var a = z.lnAng + o; shots.push({ x: z.x + Math.cos(a) * 8, y: z.y - 8 + Math.sin(a) * 8, vx: Math.cos(a) * 150, vy: Math.sin(a) * 150, t: 0, life: 1.1, dmg: ZT.ln_casera.dmg, kind: 'choclo' }); });
          sfx('swing', { x: z.x, y: z.y }); z.lnCD = rand(2.6, 3.6);
        }
        return true;
      }
      if (dist(z.x, z.y, z.homeX, z.homeY) > 48) { moveTo(z, z.homeX, z.homeY, 34, dt); return true; }
      var d = dist(z.x, z.y, p.x, p.y);
      if (chasing(z) && z.lnCD <= 0 && d > 26 && d < 150 && sees(G, z, 150)) {
        z.lnAng = Math.atan2(p.y - 6 - (z.y - 8), p.x - z.x); z.lnWind = 0.45 * wind(); z.flip = p.x < z.x;
        [-0.34, 0, 0.34].forEach(function (o) { warns.push({ k: 'linea', x: z.x, y: z.y, dx: Math.cos(z.lnAng + o), dy: Math.sin(z.lnAng + o), len: 150, t: 0, dur: z.lnWind }); });
        if (Math.random() < 0.5) say(z, pick(['¡Casero, casero!', '¡Choclo, choclo!', '¡Lleve, lleve!']));
        return true;
      }
      return false;
    }
  };
  // el carretillero: se cuadra contigo (horizontal o vertical), franja de aviso y embiste con su carrito
  ZB.ln_carretillero = {
    init: function (G, z) { z.lnCD = rand(1.5, 3); },
    update: function (G, z, dt) {
      var p = G.player;
      if (z.lnCD > 0) z.lnCD -= dt;
      if (z.lnStun > 0) { z.lnStun -= dt; z.moving = false; return true; }
      if (z.lnDash > 0) {
        z.lnDash -= dt;
        var hit = ACH.world.moveCircle(z, z.lnDx * 210 * dt, z.lnDy * 210 * dt, ENT.CFG.zRadius || 5); z.moving = true;
        if (!z.lnHitP && p.hp > 0 && dist(z.x + z.lnDx * 12, z.y + z.lnDy * 4, p.x, p.y) < 14) { z.lnHitP = true; hurt(G, ZT.ln_carretillero.dmg, z, 40); }
        if (hit) { z.lnDash = 0; z.lnStun = 0.6; sfx('jm.choque', { x: z.x, y: z.y }); }
        if (z.lnDash <= 0) z.lnCD = rand(2.8, 4);
        return true;
      }
      if (z.lnWind > 0) { z.lnWind -= dt; z.moving = false; if (z.lnWind <= 0) { z.lnDash = 0.85; z.lnHitP = false; sfx('prop.break.cart', { x: z.x, y: z.y }); } return true; }
      if (!chasing(z) || z.lnCD > 0) return false;
      var dx = p.x - z.x, dy = p.y - z.y, adx = Math.abs(dx), ady = Math.abs(dy);
      if ((ady < 12 && adx < 170 && adx > 26) || (adx < 12 && ady < 150 && ady > 26)) {
        if (!sees(G, z, 180)) return false;
        z.lnDx = ady < 12 ? Math.sign(dx) : 0; z.lnDy = ady < 12 ? 0 : Math.sign(dy); z.lnWind = 0.6 * wind(); z.flip = dx < 0;
        warns.push({ k: 'franja', x: z.x, y: z.y, dx: z.lnDx, dy: z.lnDy, len: 180, t: 0, dur: z.lnWind + 0.3 });
        if (Math.random() < 0.4) say(z, pick(['¡Permiso, permiso!', '¡Abran cancha!', '¡Carretilla va!']));
        return true;
      }
      return false;
    }
  };
  // el comensal: sentado junto a la mesita; cuando pasas cerca se levanta de golpe (aviso «!» y un salto corto)
  ZB.ln_comensal = {
    init: function (G, z) { z.lnSit = true; },
    update: function (G, z, dt) {
      var p = G.player;
      if (z.lnPop > 0) {
        z.lnPop -= dt; z.moving = false;
        if (z.lnPop <= 0) { z.lnSit = false; z.state = 'perseguir'; z.lungeT = 0.35; z.flip = p.x < z.x; sfx('pl.sorpresa', { x: z.x, y: z.y }); }
        return true;
      }
      if (!z.lnSit) return false;
      if ((p.hp > 0 && dist(z.x, z.y, p.x, p.y) < 38) || z.hp < z.hpMax) { z.lnPop = 0.3 * wind(); say(z, pick(['¡Mi mesa!', '¡Oiga, la cuenta!', '¡Ñam!'])); return true; }
      z.moving = false; z.state = 'deambular'; return true;
    }
  };
  // el oficinista: de cerca, SELLAZO con el sello de goma (arco de aviso) que aturde 0,4 s
  ZB.ln_oficinista = {
    init: function (G, z) { z.lnCD = rand(0.6, 1.5); },
    update: function (G, z, dt) {
      var p = G.player;
      if (z.lnCD > 0) z.lnCD -= dt;
      if (z.lnWind > 0) {
        z.lnWind -= dt; z.moving = false;
        if (z.lnWind <= 0) {
          sfx('swing', { x: z.x, y: z.y });
          var a = Math.atan2(p.y - z.y, p.x - z.x), da = Math.abs(((a - z.lnAng + Math.PI * 3) % TAU) - Math.PI);
          if (p.hp > 0 && dist(z.x, z.y, p.x, p.y) < 30 && da < 1.0) { hurt(G, ZT.ln_oficinista.dmg, z, 22, 0.4); if (ACH.fx && ACH.fx.text) { try { ACH.fx.text(p.x, p.y - 34, '¡SELLADO!', '#c8202c'); } catch (e) { /* nada */ } } }
          z.lnCD = rand(1.6, 2.4);
        }
        return true;
      }
      if (!chasing(z) || z.lnCD > 0) return false;
      if (dist(z.x, z.y, p.x, p.y) < 28) {
        z.lnAng = Math.atan2(p.y - z.y, p.x - z.x); z.lnWind = 0.5 * wind(); z.flip = p.x < z.x;
        warns.push({ k: 'arco', x: z.x, y: z.y, ang: z.lnAng, t: 0, dur: z.lnWind });
        if (Math.random() < 0.4) say(z, pick(['¡Siguiente!', '¡Falta un sello!', '¡Vuelva mañana!']));
        return true;
      }
      return false;
    }
  };
  // el cosplayer: embestida en línea con su espada de cartón (raya de aviso) y estela de colores
  var TRAIL = ['#ff2e88', '#3ad6ff', '#ffe500', '#7a5aff'];
  ZB.ln_cosplayer = {
    init: function (G, z) { z.lnCD = rand(1.2, 2.6); },
    update: function (G, z, dt) {
      var p = G.player;
      if (z.lnCD > 0) z.lnCD -= dt;
      if (z.lnDash > 0) {
        z.lnDash -= dt;
        var hit = ACH.world.moveCircle(z, z.lnDx * 290 * dt, z.lnDy * 290 * dt, ENT.CFG.zRadius || 5); z.moving = true;
        trail.push({ x: z.x, y: z.y, t: 0, c: TRAIL[Math.floor(Math.random() * 4)] }); if (trail.length > 80) trail.shift();
        if (!z.lnHitP && p.hp > 0 && dist(z.x, z.y, p.x, p.y) < 13) { z.lnHitP = true; hurt(G, ZT.ln_cosplayer.dmg, z, 30); }
        if (hit || z.lnDash <= 0) { z.lnDash = 0; z.lnCD = rand(2.2, 3.4); if (hit) { z.lnStun = 0.5; } }
        return true;
      }
      if (z.lnStun > 0) { z.lnStun -= dt; z.moving = false; return true; }
      if (z.lnWind > 0) { z.lnWind -= dt; z.moving = false; if (z.lnWind <= 0) { z.lnDash = 0.38; z.lnHitP = false; sfx('player.jump', { x: z.x, y: z.y }); } return true; }
      if (!chasing(z) || z.lnCD > 0) return false;
      var d = dist(z.x, z.y, p.x, p.y);
      if (d > 34 && d < 110 && sees(G, z, 120)) {
        var a = Math.atan2(p.y - z.y, p.x - z.x); z.lnDx = Math.cos(a); z.lnDy = Math.sin(a); z.lnWind = 0.55 * wind(); z.flip = p.x < z.x;
        warns.push({ k: 'linea', x: z.x, y: z.y, dx: z.lnDx, dy: z.lnDy, len: 120, t: 0, dur: z.lnWind + 0.3, col: '#ff2e88' });
        if (Math.random() < 0.5) say(z, pick(['¡Técnica secreta!', '¡Ataque final!', '¡Por el poder del cartón!']));
        return true;
      }
      return false;
    }
  };
  // el gamer: con audífonos no oye la bulla (vuelve a lo suyo si lo jala un ruido); tira mandos en línea recta (franja)
  ZB.ln_gamer = {
    init: function (G, z) { z.lnCD = rand(1.5, 3); },
    update: function (G, z, dt) {
      var p = G.player;
      if (z.state === 'investigar' && !sees(G, z, ZT.ln_gamer.sight)) { z.state = 'deambular'; z.wT = 0; }
      if (z.lnCD > 0) z.lnCD -= dt;
      if (z.lnWind > 0) {
        z.lnWind -= dt; z.moving = false;
        if (z.lnWind <= 0) { shots.push({ x: z.x + z.lnDx * 10, y: z.y - 8 + z.lnDy * 6, vx: z.lnDx * 210, vy: z.lnDy * 210, t: 0, life: 1.0, dmg: ZT.ln_gamer.dmg, kind: 'mando' }); sfx('swing', { x: z.x, y: z.y }); z.lnCD = rand(2.4, 3.6); }
        return true;
      }
      if (!chasing(z) || z.lnCD > 0) return false;
      var dx = p.x - z.x, dy = p.y - z.y, adx = Math.abs(dx), ady = Math.abs(dy);
      if ((ady < 14 && adx < 170 && adx > 30) || (adx < 14 && ady < 150 && ady > 30)) {
        if (!sees(G, z, 180)) return false;
        z.lnDx = ady < 14 ? Math.sign(dx) : 0; z.lnDy = ady < 14 ? 0 : Math.sign(dy); z.lnWind = 0.6 * wind(); z.flip = dx < 0;
        warns.push({ k: 'franja', x: z.x, y: z.y, dx: z.lnDx, dy: z.lnDy, len: 200, t: 0, dur: z.lnWind });
        if (Math.random() < 0.4) say(z, pick(['¡GG EZ!', '¡Lag, lag!', '¡Combo!']));
        return true;
      }
      return false;
    }
  };
  // el coleccionista: quieto detrás de las vitrinas hasta que pasas cerca; ahí sale de sorpresa
  ZB.ln_coleccionista = {
    init: function (G, z) { z.lnOculto = true; },
    update: function (G, z, dt) {
      if (!z.lnOculto) return false;
      if (dist(z.x, z.y, G.player.x, G.player.y) < 40 || z.hp < z.hpMax) { z.lnOculto = false; z.state = 'perseguir'; z.lungeT = 0.3; say(z, pick(['¡Edición limitada!', '¡No toques mi vitrina!', '¡Es de colección!'])); sfx('pl.sorpresa', { x: z.x, y: z.y }); return false; }
      z.moving = false; return true;
    }
  };
  // el corredor: pique de 2,5 s a toda velocidad y luego 1,8 s jadeando (es el momento de pegarle)
  ZB.ln_corredor = {
    init: function (G, z) { z.lnRun = 0; z.lnRest = 0; },
    update: function (G, z, dt) {
      var p = G.player;
      if (z.lnRest > 0) { z.lnRest -= dt; z.moving = false; if (z.lnRest <= 0) z.lnRun = 0; return dist(z.x, z.y, p.x, p.y) > 16; }
      if (!chasing(z)) { z.lnRun = 0; return false; }
      var d = dist(z.x, z.y, p.x, p.y);
      if (d < 16) return false;
      z.lnRun += dt;
      if (z.lnRun > 2.5) { z.lnRest = 1.8 * Math.max(1, wind()); return true; }
      moveTo(z, p.x, p.y, 92, dt);
      return true;
    }
  };

  /* ---------------- XP extra ---------------- */
  function updateZombies(G) {
    var Z = G.zombies;
    for (var i = 0; i < Z.length; i++) {
      var z = Z[i];
      if (z.state === 'muerto' && !z.duerme && !z._jmXp) { z._jmXp = true; var xp = XP[z.type]; if (xp && xp > 8 && ACH.hab && ACH.hab.addXP) { try { ACH.hab.addXP(xp - 8, true); } catch (e) { /* nada */ } } }
    }
  }
  // respawn: en la isla donde está Alexander, nunca en la arena del jefe
  function respawnPick(p) {
    var W = ACH.world, Rg = W.regions || {}, t = tramo(p.x, p.y), q;
    if (t === 'mercado') q = Rg.mercado;
    else if (t === 'cc1') q = Rg.cc1;
    else if (t === 'cc2' || t === 'torneo') q = { c0: 110, r0: 47, c1: 149, r1: 77 };
    else if (t === 'parque') q = Rg.parque;
    else if (t === 'fuera') return null;
    else q = { c0: 0, r0: 11, c1: 224, r1: 17 };
    if (!q) return null;
    var c = q.c0 + Math.floor(Math.random() * (q.c1 - q.c0 + 1)), r = q.r0 + Math.floor(Math.random() * (q.r1 - q.r0 + 1));
    var A = W.arenas || {}, x = (c + 0.5) * T(), y = (r + 0.5) * T();
    for (var k in A) { var a = A[k]; if (x >= a.x0 - 32 && x < a.x1 + 32 && y >= a.y0 - 32 && y < a.y1 + 32) return null; }
    return { c: c, r: r };
  }

  /* ---------------- Dibujo ---------------- */
  function vis(G, x, y) { var c = G.cam, V = (ACH.render && ACH.render.VIEW) || { w: 480, h: 270 }; return x > c.x - 60 && x < c.x + V.w + 60 && y > c.y - 60 && y < c.y + V.h + 80; }
  function spr(k, f) { try { return M.lnSpr ? M.lnSpr(k, f) : null; } catch (e) { return null; } }
  M.zombis = {
    TYPES: TYPES,
    spawn: function (type, x, y) { var G = ACH.G; if (!G) return null; ensureSkins(); return place(G, type, x, y); },
    state: function () { var G = ACH.G, o = {}; (G ? G.zombies : []).forEach(function (z) { if (z.state !== 'muerto') o[z.type] = (o[z.type] || 0) + 1; }); return { alive: o, shots: shots.length, warns: warns.length }; },
    warns: function () { return warns; }, shots: function () { return shots; }
  };
  M.register({
    name: 'zombis',
    reset: function (G) {
      shots.length = 0; warns.length = 0; trail.length = 0;
      if (ENT.CFG) { ENT.CFG.respawnBelow = 16; ENT.CFG.cobradorChance = 0; }
      if (ACH.world) ACH.world.respawnPick = respawnPick;
      spawnAll(G);
    },
    onRespawn: function () { shots.length = 0; warns.length = 0; trail.length = 0; },
    update: function (G, dt) { updateShots(G, dt); updateZombies(G); },
    drawables: function (G, out) {
      // avisos en el piso (debajo de todo)
      warns.forEach(function (w) {
        if (!vis(G, w.x, w.y)) return;
        out.push({ y: -1e5 + w.y, x: w.x, draw: function (g, cx, cy) {
          var k = w.t / w.dur, blink = Math.floor(w.t * 12) % 2; g.globalAlpha = 0.22 + 0.35 * k * (blink ? 1 : 0.6); g.fillStyle = w.col || '#ff2e3a';
          var x = Math.round(w.x - cx), y = Math.round(w.y - cy);
          if (w.k === 'franja') { if (w.dx) g.fillRect(w.dx > 0 ? x : x - w.len, y - 7, w.len, 12); else g.fillRect(x - 6, w.dy > 0 ? y : y - w.len, 12, w.len); }
          else if (w.k === 'linea') { g.save(); g.translate(x, y); g.rotate(Math.atan2(w.dy, w.dx)); g.fillRect(4, -5, w.len, 10); g.restore(); }
          else if (w.k === 'arco') { g.beginPath(); g.moveTo(x, y); g.arc(x, y, 30, w.ang - 1, w.ang + 1); g.closePath(); g.fill(); }
          g.globalAlpha = 1;
        } });
      });
      // la estela de colores del cosplayer
      trail.forEach(function (q) { if (!vis(G, q.x, q.y)) return; out.push({ y: q.y - 1, x: q.x, draw: function (g, cx, cy) { g.globalAlpha = Math.max(0, 0.7 - q.t * 1.5); g.fillStyle = q.c; g.fillRect(Math.round(q.x - cx) - 3, Math.round(q.y - cy) - 18, 6, 14); g.globalAlpha = 1; } }); });
      // el carrito del carretillero, delante de él
      (G.zombies || []).forEach(function (z) {
        if (z.type !== 'ln_carretillero' || z.state === 'muerto' || !vis(G, z.x, z.y)) return;
        var dx = z.lnDash > 0 || z.lnWind > 0 ? (z.lnDx || 0) : (z.flip ? -1 : 1), dy = z.lnDash > 0 || z.lnWind > 0 ? (z.lnDy || 0) : 0;
        var cx0 = z.x + dx * 14, cy0 = z.y + dy * 10 + (dy < 0 ? -2 : 1);
        out.push({ y: cy0, x: cx0, draw: function (g, cx, cy) {
          var s = spr('carrito', 0); if (!s) return;
          var X = Math.round(cx0 - cx), Y = Math.round(cy0 - cy) + (z.lnDash > 0 ? (Math.floor(G.clock * 20) % 2) : 0);
          if (dx < 0) { g.save(); g.translate(X, Y); g.scale(-1, 1); g.drawImage(s, -s.ax, -s.ay); g.restore(); } else g.drawImage(s, X - s.ax, Y - s.ay);
        } });
      });
    },
    drawTop: function (g, G, cx, cy) {
      var i;
      for (i = 0; i < shots.length; i++) {
        var s = shots[i]; if (s.t < 0 || !vis(G, s.x, s.y)) continue;
        var S = spr(s.kind === 'mando' ? 'mando' : 'choclo', 0), x = Math.round(s.x - cx), y = Math.round(s.y - cy);
        if (!S) { g.fillStyle = '#e8c22a'; g.fillRect(x - 2, y - 3, 4, 6); continue; }
        g.save(); g.translate(x, y); g.rotate(s.rot || 0); g.drawImage(S, -Math.round(S.width / 2), -Math.round(S.height / 2)); g.restore();
      }
      // el «!» del comensal que se levanta y el «zzz» del corredor cansado
      (G.zombies || []).forEach(function (z) {
        if (z.state === 'muerto' || !vis(G, z.x, z.y)) return;
        var X = Math.round(z.x - cx), Y = Math.round(z.y - cy);
        if (z.lnPop > 0) { g.fillStyle = '#131015'; g.fillRect(X - 3, Y - 44, 7, 11); g.fillStyle = '#ff2e3a'; g.fillRect(X - 2, Y - 43, 5, 9); g.fillStyle = '#131015'; g.fillRect(X, Y - 42, 1, 5); g.fillRect(X, Y - 36, 1, 1); }
        if (z.lnRest > 0) { g.fillStyle = '#3ad6ff'; var o = Math.floor(G.clock * 3) % 3; for (var k = 0; k <= o; k++) g.fillRect(X + 4 + k * 3, Y - 38 - k * 4, 2, 2); }
        if (z.lnSit && !(z.lnPop > 0)) { g.fillStyle = 'rgba(240,240,232,.8)'; g.fillRect(X + 5, Y - 30 - (Math.floor(G.clock * 2) % 2), 2, 2); }
      });
    }
  });
})();
