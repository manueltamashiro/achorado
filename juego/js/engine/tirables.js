/* ACHORADO — js/engine/tirables.js → ACH.tirables: cosas grandes que se agarran con E y se tiran con F, en TODOS los niveles
   (JESUSMARIA.md §4.1). Mismo mecanismo que la tele (armas.js) y los cargables de Miraflores: ACH.armas.define en modo 'carry'
   + ACH.armas.grabProps (el prop sale del mapa y va sobre la cabeza). Mantener F carga el tiro (arco punteado, círculo de caída,
   barra de carga); soltar lo tira hacia el mouse (táctil: hacia donde mira). Al caer: daño en área a los zombies y al jefe del nivel
   (ACH.nivel.onProjectile con kind 'heavy:<id>', si la página tiene nivel).
     tir_bici         bicicleta · 2 tiros y queda chatarra
     tir_carretilla   carretilla de frutas · al 1.er golpe se le cae la fruta · 2 tiros
     tir_carrito      carrito de compras · rueda al caer · 3 tiros
     tir_sillaRuedas, tir_camilla, tir_pupitre   solo con el arte de Jesús María (js/jesusmaria/arte.js)
   Ids propios (tir_*): NO se tocan los 'bici', 'carretilla' y 'silla' que ya trae armas.js (los que se empujan y se patean).
   Dónde aparecen:
     · Jesús María / San Felipe: los pone a mano js/jesusmaria/mundo.js (props jm_bici, jm_carretilla, jm_carrito, jm_sillaRuedas, jm_camilla, jm_pupitre).
     · Los demás niveles: este archivo los reparte por la ruta (junto a donde arrancan los zombies, los lugares y los puntos de control)
       en un sitio con aire alrededor, lejos del inicio, sin agua ni el puente de Barranco. La mezcla depende del nivel (MEZCLA abajo).
   Debug: ACH.debug.tirar(id) · ACH.debug.tirables() */
(function () {
  'use strict';
  var ACH = window.ACH = window.ACH || {};
  var K0 = '#1c1a22';

  // daño zombie / jefe · r = radio de impacto · uses = tiros antes de romperse · roll = px que rueda después de caer
  var DEFS = {
    tir_bici: { props: ['tir_bici', 'jm_bici'], name: 'bicicleta', art: 'f', speed: 0.8, range: [70, 190], jefe: 4, zdmg: 2.5, push: 120, r: 22, uses: 2, roll: 0, mat: 'metal', ruido: '¡CLANK!' },
    tir_carretilla: { props: ['tir_carretilla', 'jm_carretilla'], name: 'carretilla', art: 'f', speed: 0.7, range: [60, 160], jefe: 5, zdmg: 3, push: 140, r: 24, uses: 2, roll: 0, mat: 'fruta', ruido: '¡PLAF!' },
    tir_carrito: { props: ['tir_carrito', 'jm_carrito'], name: 'carrito de compras', art: 'm', speed: 0.8, range: [70, 200], jefe: 4, zdmg: 2, push: 110, r: 20, uses: 3, roll: 60, mat: 'metal', ruido: '¡CRASH!' },
    tir_sillaRuedas: { props: ['jm_sillaRuedas'], name: 'silla de ruedas', art: 'f', speed: 0.8, range: [70, 190], jefe: 4, zdmg: 2, push: 110, r: 20, uses: 3, roll: 50, mat: 'metal', ruido: '¡CLANK!' },
    tir_camilla: { props: ['jm_camilla'], name: 'camilla', art: 'f', speed: 0.65, range: [50, 140], jefe: 6, zdmg: 3.5, push: 160, r: 30, uses: 1, roll: 0, mat: 'metal', ruido: '¡CATAPLÁN!' },
    tir_pupitre: { props: ['jm_pupitre'], name: 'pupitre', art: 'm', speed: 0.85, range: [70, 190], jefe: 3, zdmg: 2, push: 90, r: 18, uses: 1, roll: 0, mat: 'madera', ruido: '¡CRAC!' }
  };
  // cuántos de cada uno reparte este archivo por nivel (el id del nivel: ACH.world.id / level)
  var MEZCLA = {
    gambetta: { tir_bici: 5, tir_carretilla: 4, tir_carrito: 3 },
    cerro: { tir_carretilla: 6, tir_bici: 3 },
    miraflores: { tir_bici: 6, tir_carrito: 4, tir_carretilla: 2 },
    costaverde: { tir_bici: 6, tir_carrito: 3, tir_carretilla: 2 },
    barranco: { tir_carrito: 4, tir_carretilla: 3 }   // Barranco ya trae bicis y motos sueltas de armas.js (js/barranco/refuerzos.js): aquí solo carritos y carretillas
  };
  var K = { chargeT: 0.8, chargeMin: 0.2, lob: 150, z0: 22, high: 12, fric: 2.2, bossZ: 34, zombieZ: 16, zombieR: 13, sep: 150, startSep: 110, room: 16 };
  var COLS = { metal: ['#b8bcc4', '#8a8f98', '#3a3a40'], fruta: ['#f08a1c', '#e8c22a', '#c8202c', '#7ab04a'], madera: ['#8a4b1d', '#b9783a', '#e0a050'] };

  function dist(ax, ay, bx, by) { var dx = bx - ax, dy = by - ay; return Math.sqrt(dx * dx + dy * dy); }
  function rand(a, b) { return a + Math.random() * (b - a); }
  function sfx(n, d) { var A = ACH.audio; if (A && A.emit) { try { A.emit(n, d); } catch (e) { /* nada */ } } }
  function toast(s) { if (ACH.hud && ACH.hud.toast) { try { ACH.hud.toast(s); } catch (e) { /* nada */ } } }
  function AR() { return ACH.armas; }
  function W() { return ACH.world; }
  function mk(w, h) { var c = document.createElement('canvas'); c.width = w; c.height = h; var g = c.getContext('2d'); g.imageSmoothingEnabled = false; return c; }
  function R(g, x, y, w, h, c) { g.fillStyle = c; g.fillRect(x, y, w, h); }
  function O(g, x, y, w, h, c) { R(g, x - 1, y - 1, w + 2, h + 2, K0); R(g, x, y, w, h, c); }
  function anchor(c, ax, ay, fw, fh) { c.ax = ax; c.ay = ay; c.fw = fw; c.fh = fh; return c; }
  function drop(x, y, items) {
    var I = ACH.inv, D = I && I.defs, ok = items.filter(function (it) { return it.n > 0 && (!D || D[it.id]); });
    if (ok.length && I && I.drop) { try { I.drop(x, y, ok, true); } catch (e) { /* nada */ } }
  }

  /* ---------------- Arte propio (bici, carretilla de frutas, carrito de compras), horneado una vez ---------------- */
  function bici(v) {
    var c = mk(30, 20), g = c.getContext('2d'), col = ['#c4202c', '#2a62d0', '#1fa05a'][v % 3];
    [[7, 13], [23, 13]].forEach(function (q) { g.strokeStyle = K0; g.lineWidth = 3; g.beginPath(); g.arc(q[0], q[1], 5.5, 0, 6.283); g.stroke(); g.strokeStyle = '#4a4a52'; g.lineWidth = 1; g.beginPath(); g.arc(q[0], q[1], 5.5, 0, 6.283); g.stroke(); R(g, q[0], q[1], 1, 1, '#8a8a92'); });
    function frame(s, w) { g.strokeStyle = s; g.lineWidth = w; g.beginPath(); g.moveTo(7, 13); g.lineTo(13, 7); g.lineTo(21, 7); g.lineTo(23, 13); g.moveTo(13, 7); g.lineTo(15, 13); g.lineTo(7, 13); g.moveTo(15, 13); g.lineTo(21, 7); g.stroke(); }
    frame(K0, 3); frame(col, 1);
    O(g, 10, 4, 5, 2, '#2a2a2e'); R(g, 12, 6, 1, 2, '#8a8a92'); R(g, 20, 3, 1, 5, K0); O(g, 19, 2, 5, 1, '#8a8a92'); R(g, 14, 14, 1, 5, '#6a6a72');
    return anchor(c, 15, 19, 22, 5);
  }
  function carretilla() {
    var c = mk(30, 22), g = c.getContext('2d');
    O(g, 3, 6, 20, 9, '#3a6ab8'); R(g, 4, 6, 18, 2, '#5a8ad0'); R(g, 5, 3, 3, 3, '#f08a1c'); R(g, 9, 3, 3, 3, '#e8c22a'); R(g, 13, 3, 3, 3, '#c8202c'); R(g, 17, 3, 3, 3, '#7ab04a');
    R(g, 22, 8, 7, 2, K0); R(g, 23, 8, 5, 1, '#8a6a4a');
    O(g, 6, 16, 5, 5, '#2a2a2e'); R(g, 7, 17, 3, 3, '#6a6a72'); O(g, 16, 16, 5, 5, '#2a2a2e'); R(g, 17, 17, 3, 3, '#6a6a72');
    return anchor(c, 14, 21, 24, 8);
  }
  function carrito() {
    var c = mk(24, 22), g = c.getContext('2d'), x, y;
    R(g, 3, 3, 18, 11, K0); R(g, 4, 4, 16, 9, '#c8ccd4');
    for (x = 5; x < 20; x += 3) R(g, x, 4, 1, 9, '#8a8f98'); for (y = 6; y < 13; y += 3) R(g, 4, y, 16, 1, '#8a8f98');
    R(g, 4, 4, 16, 1, '#e8ecf0'); R(g, 1, 2, 4, 2, K0); R(g, 1, 2, 3, 1, '#c8202c');
    R(g, 5, 14, 15, 2, K0); R(g, 6, 14, 13, 1, '#8a8f98');
    [[6, 18], [18, 18]].forEach(function (q) { O(g, q[0] - 1, q[1], 3, 3, '#2a2a2e'); });
    R(g, 7, 15, 1, 3, '#6a6a72'); R(g, 18, 15, 1, 3, '#6a6a72');
    return anchor(c, 12, 21, 16, 5);
  }
  function rotFrames(src) {
    var out = [], s = Math.ceil(Math.sqrt(src.width * src.width + src.height * src.height)) + 2;
    for (var f = 0; f < 4; f++) { var c = mk(s, s), g = c.getContext('2d'); g.translate(s / 2, s / 2); g.rotate(f * Math.PI / 2); g.drawImage(src, -src.width / 2, -src.height / 2); c.ax = s >> 1; c.ay = s >> 1; out.push(c); }
    return out;
  }
  function propSpr(k) { var P = ACH.sprites && ACH.sprites.props, c = P && P[k]; if (Array.isArray(c)) c = c[0]; return c && c.getContext ? c : null; }
  var sprOk = {};
  function ensureSprites() {
    var S = ACH.sprites = ACH.sprites || {}, P = S.props = S.props || {}, FX = S.fx = S.fx || {};
    if (!P.tir_bici) P.tir_bici = [bici(0), bici(1), bici(2)];
    if (!P.tir_carretilla) P.tir_carretilla = [carretilla()];
    if (!P.tir_carrito) P.tir_carrito = [carrito()];
    Object.keys(DEFS).forEach(function (id) {
      if (sprOk[id]) return;
      var src = null; DEFS[id].props.forEach(function (k) { if (!src) src = propSpr(k); });
      if (!src) return;
      P['tirT_' + id] = src; FX['tirT_' + id + 'Vuelo'] = rotFrames(src); sprOk[id] = true;
    });
  }

  /* ---------------- Definición en armas.js ---------------- */
  function defineAll() {
    var A = AR(); if (!A || typeof A.define !== 'function') return false;
    ensureSprites();
    Object.keys(DEFS).forEach(function (id) {
      var c = DEFS[id];
      if (!sprOk[id]) return;   // sin arte (p. ej. la camilla fuera de Jesús María): no existe
      if (!(A.defs[id] && A.defs[id].tirable)) {
        A.define(id, {
          name: c.name, spr: 'tirT_' + id, mode: 'carry', heavy: true, cargable: true, tirable: true, speedMul: c.speed, carrySpeed: c.speed, lift: 18,
          chargeT: K.chargeT, chargeMin: K.chargeMin, aimRecent: true, aimClamp: true, throwRange: c.range, z0: K.z0, flySpr: 'tirT_' + id + 'Vuelo',
          poses: { hold: 'carga_' + id, swing: 'cargaTiro_' + id },   // sin pose propia: Alexander normal y la cosa encima (como los cargables)
          fly: { sp: 0, fric: K.fric, dmg: c.zdmg, knock: c.push, slow: 1, pierce: 99, lob: K.lob, splash: c.r, high: K.high },
          onLand: function (G, L) { land(G, L, false); }
        });
      }
      if (A.grabProps) c.props.forEach(function (k) { A.grabProps[k] = id; });
    });
    return true;
  }

  /* ---------------- Reparto por la ruta (niveles sin tirables puestos a mano) ---------------- */
  function levelId(Wd) { return (Wd && (Wd.id || Wd.level)) || 'gambetta'; }
  function hs(s) { var h = 2166136261; for (var i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; }
  function rng(seed) { var s = seed || 1; return function () { s = (Math.imul(s ^ (s >>> 15), 2246822507) + 0x9e3779b9) >>> 0; return (s >>> 8) / 16777216; }; }
  function inRect(x, y, q) { return q && x >= q.x0 && x <= q.x1 && y >= q.y0 && y <= q.y1; }
  function okSpot(Wd, x, y, taken) {
    var T = Wd.T || 16;
    if (x < 2 * T || y < 2 * T || x > Wd.W - 2 * T || y > Wd.H - 2 * T) return false;
    if (Wd.collideCircle(x, y, K.room)) return false;                                   // aire alrededor: nunca tapa un paso
    if (Wd.inWater && Wd.inWater(x, y)) return false;
    if (Wd.overlap && inRect(x, y, { x0: Wd.overlap.x0 - 48, y0: Wd.overlap.y0 - 48, x1: Wd.overlap.x1 + 48, y1: Wd.overlap.y1 + 48 })) return false;   // el Puente de los Suspiros (dos capas)
    if (Wd.isStairs && Wd.isStairs(x, y)) return false;
    var s = Wd.startHome || Wd.start; if (s && dist(x, y, s.x, s.y) < K.startSep) return false;
    for (var i = 0; i < taken.length; i++) if (dist(x, y, taken[i].x, taken[i].y) < K.sep) return false;
    for (i = 0; i < Wd.props.length; i++) { var p = Wd.props[i]; if (Math.abs(p.x - x) < 28 && Math.abs(p.y - y) < 20) return false; }
    return true;
  }
  function seeds(G, Wd) {
    var out = [];
    (G.zombies || []).forEach(function (z) { if (z.state !== 'muerto') out.push({ x: z.x, y: z.y }); });
    var P = Wd.places; if (P) for (var k in P) { var q = P[k]; if (q && typeof q.x === 'number') out.push({ x: q.x, y: q.y }); }
    (Wd.checkpoints || []).forEach(function (c) { out.push({ x: c.x, y: c.y }); });
    (Wd.spawns || []).forEach(function (s) { if (typeof s.x === 'number') out.push({ x: s.x, y: s.y }); });
    return out;
  }
  function scatter(G, Wd) {
    var mix = MEZCLA[levelId(Wd)]; if (!mix) return 0;
    var rnd = rng(hs(levelId(Wd))), cand = seeds(G, Wd), taken = [], placed = 0;
    for (var i = cand.length - 1; i > 0; i--) { var j = Math.floor(rnd() * (i + 1)), t = cand[i]; cand[i] = cand[j]; cand[j] = t; }
    var list = []; Object.keys(mix).forEach(function (id) { for (var n = 0; n < mix[id]; n++) list.push(id); });
    for (i = list.length - 1; i > 0; i--) { var j2 = Math.floor(rnd() * (i + 1)), t2 = list[i]; list[i] = list[j2]; list[j2] = t2; }
    var ci = 0;
    list.forEach(function (id) {
      var key = DEFS[id].props[0], spr = propSpr(key); if (!spr) return;
      for (; ci < cand.length; ci++) {
        var c = cand[ci], spot = null;
        for (var a = 0; a < 10 && !spot; a++) { var ang = rnd() * 6.283, d = 20 + rnd() * 40, x = Math.round(c.x + Math.cos(ang) * d), y = Math.round(c.y + Math.sin(ang) * d); if (okSpot(Wd, x, y, taken)) spot = { x: x, y: y }; }
        if (!spot) continue;
        ci++;
        var v = Math.floor(rnd() * 3), fw = spr.fw || 0, fh = spr.fh || 0;
        Wd.props.push({ k: key, v: v, dir: 'E', x: spot.x, y: spot.y, fw: fw, fh: fh, tall: false, tree: false, x0: spot.x - fw / 2, x1: spot.x + fw / 2, y0: spot.y - fh, y1: spot.y,
          cob: false, fade: 1, fb: null, lift: 0, sortDy: 0, tirable: true, dstate: 0, broken: false });
        taken.push(spot); placed++;
        return;
      }
    });
    return placed;
  }
  var seen = null;
  function ensureWorld(G) {
    var Wd = W(); if (!Wd || !Wd.props || !Wd.collideCircle) return;
    if (seen === Wd && Wd._tirDone) return;
    seen = Wd;
    if (!Wd._tirWrap && typeof Wd.buildProps === 'function') {   // si el nivel rehace sus props, se vuelven a repartir
      var orig = Wd.buildProps;
      Wd.buildProps = function () { var r = orig.apply(this, arguments); Wd._tirDone = false; return r; };
      Wd._tirWrap = true;
    }
    if (Wd._tirDone) return;
    Wd._tirDone = true;
    if (!G.zombies || !G.zombies.length) { Wd._tirDone = false; return; }   // espera a que arranquen los zombies (son la ruta)
    try { Wd._tirN = scatter(G, Wd); } catch (e) { console.warn('[ACHORADO] tirables.scatter', e); }
  }

  /* ---------------- Impacto ---------------- */
  var parts = [], texts = [];
  function burst(x, y, n, mat) { var C = COLS[mat] || COLS.metal; for (var i = 0; i < n; i++) { var a = Math.random() * 6.283, s = rand(30, 90); parts.push({ x: x, y: y, z: 4, vx: Math.cos(a) * s, vy: Math.sin(a) * s * 0.6, vz: rand(30, 80), t: 0, life: rand(0.4, 0.8), c: C[i % C.length], sz: 1 + (i % 2) }); } if (parts.length > 120) parts.splice(0, parts.length - 120); }
  function text(x, y, s, c) { texts.push({ x: x, y: y, s: s, t: 0, c: c || '#ffe500' }); if (texts.length > 5) texts.shift(); }
  function mine(L) { return L && L.def && L.def.tirable && DEFS[L.id]; }
  function bossHit(G, x, y, r, L, c) {
    var N = ACH.nivel; if (!N || typeof N.onProjectile !== 'function') return false;
    try { return N.onProjectile(G, { x: x, y: y, r: r, kind: 'heavy:' + L.id, dmg: c.jefe, bees: 3, vx: L.vx, vy: L.vy }) === true; } catch (e) { return false; }
  }
  function airborneHits(G) {
    var A = AR(); if (!A || !A.loose) return;
    var LL = A.loose;
    for (var i = LL.length - 1; i >= 0; i--) {
      var L = LL[i]; if (!L.thrown || !mine(L) || !(L.z > 0) || !(L.vz < 0)) continue;
      var c = DEFS[L.id];
      if (L.z < K.bossZ && bossHit(G, L.x, L.y, 10, L, c)) { L.z = 0; L.vz = 0; land(G, L, true); continue; }
      if (L.z < K.zombieZ) {
        var zs = G.zombies || [];
        for (var k = 0; k < zs.length; k++) { var z = zs[k]; if (z.state === 'muerto') continue; if (Math.abs(z.x - L.x) < K.zombieR && Math.abs(z.y - L.y) < K.zombieR) { L.z = 0; L.vz = 0; land(G, L, false); break; } }
      }
    }
  }
  function land(G, L, preHit) {
    var c = DEFS[L.id], A = AR(), E = ACH.ent; if (!c || !A) return;
    var x = L.x, y = L.y, sp = Math.sqrt(L.vx * L.vx + L.vy * L.vy) || 1, ux = L.vx / sp, uy = L.vy / sp, n = 0;
    L.thrown = false; L.z = 0; L.vz = 0;
    if (!preHit) bossHit(G, x, y, c.r * 0.6, L, c);
    var zs = G.zombies || [];
    for (var i = 0; i < zs.length; i++) {
      var z = zs[i]; if (z.state === 'muerto') continue;
      var dd = dist(x, y, z.x, z.y); if (dd > c.r) continue;
      var nx = dd > 0.5 ? (z.x - x) / dd : ux, ny = dd > 0.5 ? (z.y - y) / dd : uy, killed;
      if (!E || typeof E.hitZombie !== 'function') continue;
      try { killed = E.hitZombie(G, z, nx, ny, { from: { x: x, y: y }, dmg: c.zdmg, knock: c.push, src: L.id }); } catch (e2) { killed = undefined; }
      if (killed === undefined) continue;
      if (!killed) z.stunT = Math.max(z.stunT || 0, 0.6);
      if (ACH.fx && typeof ACH.fx.hit === 'function') { try { ACH.fx.hit(G, z, nx, ny, killed, n === 0); } catch (e3) { /* nada */ } }
      if (killed) sfx('kill', { x: z.x, y: z.y, type: z.type });
      n++;
    }
    if (ACH.inter && typeof ACH.inter.hitProps === 'function') { try { ACH.inter.hitProps(G, x, y, 10, 2, 'swing'); } catch (e4) { /* nada */ } }
    if (E && typeof E.emitNoise === 'function') { try { E.emitNoise(G, x, y, 140); } catch (e5) { /* nada */ } }
    if (A.breakInvis) A.breakInvis(G, L.id);
    sfx('heavy.land', { x: x, y: y, id: L.id });
    if (ACH.fx && typeof ACH.fx.shake === 'function') { try { ACH.fx.shake(L.id === 'tir_camilla' ? 3 : 2, 0.18); } catch (e6) { /* nada */ } }
    if (n >= 3) text(x, y - 30, '¡CHUZA! ×' + n, '#1fe07a');
    var st = L.tir = L.tir || { uses: 0 }; st.uses++;
    burst(x, y, 10, c.mat); text(x, y - 18, c.ruido);
    if (L.id === 'tir_carretilla' && st.uses === 1) { var D = ACH.inv && ACH.inv.defs, fr = D && D.mandarina ? 'mandarina' : (D && D.chocloQueso ? 'chocloQueso' : 'sencillo'); drop(x, y + 4, [{ id: fr, n: fr === 'chocloQueso' ? 1 : 2 }]); burst(x, y, 8, 'fruta'); }
    if (st.uses < c.uses) { if (c.roll) { L.vx = ux * c.roll * K.fric; L.vy = uy * c.roll * K.fric; } else { L.vx = L.vy = 0; } return; }
    L.vx = L.vy = 0;
    if (L.id === 'tir_pupitre') drop(x, y + 3, [{ id: 'tablas', n: 1 }]);
    else if (c.mat === 'metal' && Math.random() < 0.6) drop(x, y + 3, [{ id: 'chatarra', n: 1 }]);
    text(x, y - 30, 'quedó hecho pedazos', '#f2f2f2');
    burst(x, y, 14, c.mat);
    A.removeLoose(L);
  }

  /* ---------------- Aviso la primera vez que hay uno cerca ---------------- */
  var hinted = false;
  function hintText(id) { var d = DEFS[id], m = /carrito|pupitre/.test(id) ? 'el ' : 'la '; return 'E agarra ' + m + d.name + ' · mantén F y suelta para tirar' + (m === 'el ' ? 'lo' : 'la'); }
  function hint(G) {
    if (hinted || !G.player || G.player.held) return;
    var A = AR(), P = (W() && W().props) || [], p = G.player, gp = A && A.grabProps;
    for (var i = 0; i < P.length; i++) { var id = gp && gp[P[i].k]; if (id && DEFS[id] && Math.abs(p.x - P[i].x) < 60 && Math.abs(p.y - P[i].y) < 60) { hinted = true; toast(hintText(id)); return; } }
  }

  /* ---------------- Por cuadro: envuelve ACH.armas.update (corre igual en todas las páginas) ---------------- */
  function tick(G, dt) {
    if (!G || !G.player) return;
    defineAll();
    ensureWorld(G);
    airborneHits(G);
    hint(G);
    for (var i = parts.length - 1; i >= 0; i--) {
      var q = parts[i]; q.t += dt; if (q.t >= q.life) { parts.splice(i, 1); continue; }
      q.x += q.vx * dt; q.y += q.vy * dt; q.vz -= 260 * dt; q.z += q.vz * dt; if (q.z < 0) { q.z = 0; q.vz *= -0.3; q.vx *= 0.6; q.vy *= 0.6; }
    }
    for (i = texts.length - 1; i >= 0; i--) { texts[i].t += dt; if (texts[i].t > 0.8) texts.splice(i, 1); }
  }
  var warned = false;
  function wrapArmas() {
    var A = AR(); if (!A || typeof A.update !== 'function' || A.update._tir) return !!(A && A.update && A.update._tir);
    var orig = A.update;
    A.update = function (G, dt) { try { tick(G, dt || 0); } catch (e) { if (!warned) { warned = true; console.warn('[ACHORADO] tirables', e); } } return orig.apply(this, arguments); };
    for (var k in orig) if (Object.prototype.hasOwnProperty.call(orig, k) && k.charAt(0) === '_') A.update[k] = orig[k];
    A.update._tir = true;
    return true;
  }
  if (!wrapArmas()) { var tries = 0, iv = setInterval(function () { if (wrapArmas() || ++tries > 100) clearInterval(iv); }, 100); }
  // los que envuelven ACH.armas.update después (vecinos, objetos, juguetes…) copian las marcas `_`; si alguno no lo hace, se reenvuelve
  setInterval(function () { var A = AR(); if (A && A.update && !A.update._tir) wrapArmas(); }, 1000);

  /* ---------------- Dibujo (capa alta): arco de puntería, partículas, textos ---------------- */
  function drawAim(g, G, cx, cy) {
    var p = G.player, h = p && p.held, A = AR();
    if (!h || !p.carryCharging || !DEFS[h.id] || !A || typeof A.aimHeavy !== 'function') return;
    var a = A.aimHeavy(); if (!a) return;
    var grav = (A.K && A.K.grav) || 420, T = (a.vz + Math.sqrt(a.vz * a.vz + 2 * grav * a.z0)) / grav, sp = a.R / T, sx = p.x + a.ux * 3, sy = p.y + a.uy * 2;
    for (var i = 1; i < 14; i++) {
      var t = T * i / 14, X = Math.round(sx + a.ux * sp * t) - cx, Y = Math.round(sy + a.uy * sp * t - (a.z0 + a.vz * t - 0.5 * grav * t * t)) - cy;
      g.fillStyle = '#131015'; g.fillRect(X - 1, Y - 1, 3, 3); g.fillStyle = i % 2 ? '#ffe500' : '#f2f2f2'; g.fillRect(X, Y, 1 + (i % 2), 1 + (i % 2));
    }
    var lx = Math.round(sx + a.ux * a.R) - cx, ly = Math.round(sy + a.uy * a.R) - cy, r = DEFS[h.id].r;
    g.strokeStyle = '#ff2e88'; g.lineWidth = 1; g.beginPath(); g.ellipse(lx, ly, r, r * 0.5, 0, 0, 6.283); g.stroke();
    var bx = Math.round(p.x) - cx - 10, by = Math.round(p.y) - cy - 48;
    g.fillStyle = '#131015'; g.fillRect(bx, by, 20, 4); g.fillStyle = '#1fe07a'; g.fillRect(bx + 1, by + 1, Math.max(1, Math.round(18 * a.c)), 2);
  }
  function drawTop(g, G, cx, cy) {
    if (!G || !G.player) return;
    drawAim(g, G, cx, cy);
    var i;
    for (i = 0; i < parts.length; i++) { var q = parts[i]; g.globalAlpha = Math.max(0, 1 - q.t / q.life); g.fillStyle = q.c; g.fillRect(Math.round(q.x) - cx, Math.round(q.y - q.z) - cy, q.sz, q.sz); }
    g.globalAlpha = 1;
    if (!texts.length) return;
    g.font = '8px Silkscreen, monospace'; g.textAlign = 'center'; g.textBaseline = 'middle';
    for (i = 0; i < texts.length; i++) { var t = texts[i], tx = Math.round(t.x) - cx, ty = Math.round(t.y - t.t * 16) - cy; g.globalAlpha = Math.max(0, 1 - t.t / 0.8); g.fillStyle = '#131015'; g.fillText(t.s, tx + 1, ty + 1); g.fillStyle = t.c; g.fillText(t.s, tx, ty); }
    g.globalAlpha = 1; g.textAlign = 'start'; g.textBaseline = 'alphabetic';
  }
  ACH.drawHooks = ACH.drawHooks || { ground: [], ysort: [], air: [], screen: [] };
  if (!Array.isArray(ACH.drawHooks.air)) ACH.drawHooks.air = [];
  ACH.drawHooks.air.push(function (ctx, G, cx, cy) { drawTop(ctx, G, cx, cy); });

  ACH.tirables = { DEFS: DEFS, MEZCLA: MEZCLA, K: K, land: function (L) { if (ACH.G && L) land(ACH.G, L, false); }, scatter: function () { var Wd = W(); if (Wd) { Wd._tirDone = false; seen = null; } } };
  ACH.debug = ACH.debug || {};
  ACH.debug.tirar = function (id) {
    var G = ACH.G, p = G && G.player, A = AR(); if (!p || !A) return null;
    defineAll(); id = id || 'tir_bici'; if (!/^tir_/.test(id)) id = 'tir_' + id;
    if (!(A.defs[id] && A.defs[id].tirable)) return { error: 'ids: ' + Object.keys(DEFS).filter(function (k) { return sprOk[k]; }).join(', ') };
    var L = A.spawnLoose(id, p.x + 12, p.y + 2, 0, 0); return L ? { id: L.id, x: Math.round(L.x), y: Math.round(L.y) } : null;
  };
  ACH.debug.tirables = function () {
    var A = AR(), P = (W() && W().props) || [], gp = (A && A.grabProps) || {}, out = { nivel: levelId(W()), enMapa: {}, repartidos: W() ? W()._tirN || 0 : 0, sueltos: [] };
    P.forEach(function (pr) { var id = gp[pr.k]; if (id && DEFS[id]) out.enMapa[id] = (out.enMapa[id] || 0) + 1; });
    if (A && A.loose) A.loose.forEach(function (L) { if (mine(L)) out.sueltos.push({ id: L.id, state: L.state, thrown: L.thrown, x: Math.round(L.x), y: Math.round(L.y), usos: L.tir ? L.tir.uses : 0 }); });
    return out;
  };
  // compatibilidad con la versión de Jesús María
  var DJ = ACH.debug.jm = ACH.debug.jm || {};
  DJ.tirar = ACH.debug.tirar; DJ.tirables = ACH.debug.tirables;
})();
