/* ACHORADO — js/jesusmaria/tirables.js: cosas grandes de Jesús María que se agarran con E y se tiran con F (JESUSMARIA.md §4.1).
   Mismo mecanismo que la tele (armas.js) y los cargables de Miraflores (js/miraflores/cargables.js, sin editarlos):
   ACH.armas.define en modo 'carry' + ACH.armas.grabProps (el prop sale del mapa y va sobre la cabeza). Mantener F carga el tiro
   (0,2 s corto · 0,8 s máximo) y soltar lo tira en arco hacia el mouse (táctil: hacia donde mira).
     bici         bicicletas estacionadas · 2 tiros y queda hecha chatarra
     carretilla   carretillas de la feria · al primer golpe se le cae la fruta (mandarinas) · 2 tiros
     carrito      carritos de compras · rueda al caer · 3 tiros
     sillaRuedas  sillas de ruedas de la clínica · rueda al caer · 3 tiros
     camilla      camillas de la clínica · pesada (más lenta, más daño, área grande) · 1 tiro
     pupitre      pupitres del colegio · se parte en tablas · 1 tiro
   Al caer: daño en área a los zombies (ACH.ent.hitZombie) y al jefe por ACH.nivel.onProjectile({kind: 'heavy:<id>'}); también si lo toca bajando.
   Debug: ACH.debug.jm.tirar(id) pone uno a los pies de Alexander · ACH.debug.jm.tirables() */
(function () {
  'use strict';
  var ACH = window.ACH = window.ACH || {};
  var JM = ACH.jm = ACH.jm || {}; JM.systems = JM.systems || [];
  if (!JM.register) JM.register = function (s) { if (JM.systems.indexOf(s) < 0) JM.systems.push(s); return s; };

  // prop del mapa → arma · speed = velocidad cargándolo · range = alcance (corto, máximo) · jefe / zdmg = daño · push = empujón
  // r = radio de impacto · uses = tiros antes de romperse · roll = px que rueda después de caer
  var DEFS = {
    bici: { prop: 'jm_bici', name: 'bicicleta', speed: 0.8, range: [70, 190], jefe: 4, zdmg: 2.5, push: 120, r: 22, uses: 2, roll: 0, mat: 'metal', ruido: '¡CLANK!' },
    carretilla: { prop: 'jm_carretilla', name: 'carretilla', speed: 0.7, range: [60, 160], jefe: 5, zdmg: 3, push: 140, r: 24, uses: 2, roll: 0, mat: 'fruta', ruido: '¡PLAF!' },
    carrito: { prop: 'jm_carrito', name: 'carrito de compras', speed: 0.8, range: [70, 200], jefe: 4, zdmg: 2, push: 110, r: 20, uses: 3, roll: 60, mat: 'metal', ruido: '¡CRASH!' },
    sillaRuedas: { prop: 'jm_sillaRuedas', name: 'silla de ruedas', speed: 0.8, range: [70, 190], jefe: 4, zdmg: 2, push: 110, r: 20, uses: 3, roll: 50, mat: 'metal', ruido: '¡CLANK!' },
    camilla: { prop: 'jm_camilla', name: 'camilla', speed: 0.65, range: [50, 140], jefe: 6, zdmg: 3.5, push: 160, r: 30, uses: 1, roll: 0, mat: 'metal', ruido: '¡CATAPLÁN!' },
    pupitre: { prop: 'jm_pupitre', name: 'pupitre', speed: 0.85, range: [70, 190], jefe: 3, zdmg: 2, push: 90, r: 18, uses: 1, roll: 0, mat: 'madera', ruido: '¡CRAC!' }
  };
  var K = { chargeT: 0.8, chargeMin: 0.2, lob: 150, z0: 22, high: 12, fric: 2.2, bossZ: 34, zombieZ: 16, zombieR: 13 };
  var COLS = { metal: ['#b8bcc4', '#8a8f98', '#3a3a40'], fruta: ['#f08a1c', '#e8c22a', '#c8202c', '#7ab04a'], madera: ['#8a4b1d', '#b9783a', '#e0a050'] };

  function dist(ax, ay, bx, by) { var dx = bx - ax, dy = by - ay; return Math.sqrt(dx * dx + dy * dy); }
  function rand(a, b) { return a + Math.random() * (b - a); }
  function sfx(n, d) { if (JM.sfx) JM.sfx(n, d); }
  function toast(s) { if (JM.toast) JM.toast(s); }
  function AR() { return ACH.armas; }
  function mkc(w, h) { var c = document.createElement('canvas'); c.width = w; c.height = h; var g = c.getContext('2d'); g.imageSmoothingEnabled = false; return c; }
  function drop(x, y, items) {
    var I = ACH.inv, D = I && I.defs, ok = items.filter(function (it) { return it.n > 0 && (!D || D[it.id]); });
    if (ok.length && I && I.drop) { try { I.drop(x, y, ok, true); } catch (e) { /* nada */ } }
  }

  /* ---------------- Sprites: el mismo canvas del prop (clave propia 'jmT_<id>' para que el suelto no se confunda con el prop) ---------------- */
  function propSpr(k) { var P = ACH.sprites && ACH.sprites.props, c = P && P[k]; if (Array.isArray(c)) c = c[0]; return c && c.getContext ? c : null; }
  function rotFrames(src) {
    var out = [], s = Math.ceil(Math.sqrt(src.width * src.width + src.height * src.height)) + 2;
    for (var f = 0; f < 4; f++) { var c = mkc(s, s), g = c.getContext('2d'); g.translate(s / 2, s / 2); g.rotate(f * Math.PI / 2); g.drawImage(src, -src.width / 2, -src.height / 2); c.ax = s >> 1; c.ay = s >> 1; out.push(c); }
    return out;
  }
  var sprDone = false;
  function ensureSprites() {
    if (sprDone) return true;
    try { if (JM.art && JM.art.ensure) JM.art.ensure(); } catch (e) { /* nada */ }
    var S = ACH.sprites = ACH.sprites || {}, P = S.props = S.props || {}, FX = S.fx = S.fx || {}, all = true;
    Object.keys(DEFS).forEach(function (id) {
      var s = propSpr(DEFS[id].prop); if (!s) { all = false; return; }
      P['jmT_' + id] = s; FX['jmT_' + id + 'Vuelo'] = rotFrames(s);
    });
    sprDone = all;
    return all;
  }

  /* ---------------- Definición en armas.js ---------------- */
  var defined = false;
  function defineAll() {
    var A = AR(); if (!A || typeof A.define !== 'function') return false;
    if (defined && A.defs.bici && A.defs.bici.jmTirable) return true;
    ensureSprites();
    Object.keys(DEFS).forEach(function (id) {
      var c = DEFS[id];
      A.define(id, {
        name: c.name, spr: 'jmT_' + id, mode: 'carry', heavy: true, cargable: true, jmTirable: true, speedMul: c.speed, carrySpeed: c.speed, lift: 18,
        chargeT: K.chargeT, chargeMin: K.chargeMin, aimRecent: true, aimClamp: true, throwRange: c.range, z0: K.z0, flySpr: 'jmT_' + id + 'Vuelo',
        poses: { hold: 'carga_' + id, swing: 'cargaTiro_' + id },   // sin pose propia: Alexander normal y la cosa encima (como los cargables)
        fly: { sp: 0, fric: K.fric, dmg: c.zdmg, knock: c.push, slow: 1, pierce: 99, lob: K.lob, splash: c.r, high: K.high },
        onLand: function (G, L) { land(G, L, false); }
      });
      if (A.grabProps) A.grabProps[c.prop] = id;
    });
    defined = true;
    return true;
  }

  /* ---------------- Impacto ---------------- */
  var parts = [], texts = [];
  function burst(x, y, n, mat) { var C = COLS[mat] || COLS.metal; for (var i = 0; i < n; i++) { var a = Math.random() * 6.283, s = rand(30, 90); parts.push({ x: x, y: y, z: 4, vx: Math.cos(a) * s, vy: Math.sin(a) * s * 0.6, vz: rand(30, 80), t: 0, life: rand(0.4, 0.8), c: C[i % C.length], sz: 1 + (i % 2) }); } }
  function text(x, y, s, c) { texts.push({ x: x, y: y, s: s, t: 0, c: c || '#ffe500' }); if (texts.length > 5) texts.shift(); }
  function mine(L) { return L && L.def && L.def.jmTirable && DEFS[L.id]; }
  function airborneHits(G) {
    var A = AR(); if (!A || !A.loose) return;
    var LL = A.loose, N = ACH.nivel;
    for (var i = LL.length - 1; i >= 0; i--) {
      var L = LL[i]; if (!L.thrown || !mine(L) || !(L.z > 0) || !(L.vz < 0)) continue;
      var c = DEFS[L.id];
      if (L.z < K.bossZ && N && typeof N.onProjectile === 'function') {
        var hit = false; try { hit = N.onProjectile(G, { x: L.x, y: L.y, r: 10, kind: 'heavy:' + L.id, dmg: c.jefe, vx: L.vx, vy: L.vy }) === true; } catch (e) { hit = false; }
        if (hit) { L.z = 0; L.vz = 0; land(G, L, true); continue; }
      }
      if (L.z < K.zombieZ) {
        var zs = G.zombies || [];
        for (var k = 0; k < zs.length; k++) { var z = zs[k]; if (z.state === 'muerto') continue; if (Math.abs(z.x - L.x) < K.zombieR && Math.abs(z.y - L.y) < K.zombieR) { L.z = 0; L.vz = 0; land(G, L, false); break; } }
      }
    }
  }
  function land(G, L, preHit) {
    var c = DEFS[L.id], A = AR(), N = ACH.nivel, E = ACH.ent; if (!c || !A) return;
    var x = L.x, y = L.y, sp = Math.sqrt(L.vx * L.vx + L.vy * L.vy) || 1, ux = L.vx / sp, uy = L.vy / sp, n = 0;
    L.thrown = false; L.z = 0; L.vz = 0;
    if (!preHit && N && typeof N.onProjectile === 'function') { try { N.onProjectile(G, { x: x, y: y, r: c.r * 0.6, kind: 'heavy:' + L.id, dmg: c.jefe, vx: L.vx, vy: L.vy }); } catch (e) { /* nada */ } }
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
    if (ACH.fx && typeof ACH.fx.shake === 'function') { try { ACH.fx.shake(L.id === 'camilla' ? 3 : 2, 0.18); } catch (e6) { /* nada */ } }
    if (n >= 3) text(x, y - 30, '¡CHUZA! ×' + n, '#1fe07a');
    // ¿qué queda?
    var st = L.jm = L.jm || { uses: 0 }; st.uses++;
    burst(x, y, 10, c.mat); text(x, y - 18, c.ruido);
    if (L.id === 'carretilla' && st.uses === 1) { drop(x, y + 4, [{ id: 'mandarina', n: 2 }]); burst(x, y, 8, 'fruta'); }
    if (st.uses < c.uses) {
      if (c.roll) { L.vx = ux * c.roll * K.fric; L.vy = uy * c.roll * K.fric; } else { L.vx = L.vy = 0; }
      return;
    }
    L.vx = L.vy = 0;
    if (L.id === 'pupitre') drop(x, y + 3, [{ id: 'tablas', n: 1 }]);
    else if (c.mat === 'metal' && Math.random() < 0.6) drop(x, y + 3, [{ id: 'chatarra', n: 1 }]);
    text(x, y - 30, L.id === 'camilla' ? 'se partió la camilla' : 'quedó hecho pedazos', '#f2f2f2');
    burst(x, y, 14, c.mat);
    A.removeLoose(L);
  }

  /* ---------------- Aviso la primera vez que hay uno cerca ---------------- */
  var hinted = false;
  function hintText(id) { var d = DEFS[id], m = /^(carrito|pupitre)$/.test(id) ? 'el ' : 'la '; return 'E agarra ' + m + d.name + ' · mantén F y suelta para tirar' + (m === 'el ' ? 'lo' : 'la'); }
  function hint2(G) {
    if (hinted || !G.player) return;
    var P = (ACH.world && ACH.world.props) || [], p = G.player;
    for (var i = 0; i < P.length; i++) { var pr = P[i]; for (var k in DEFS) if (DEFS[k].prop === pr.k && dist(p.x, p.y, pr.x, pr.y) < 60) { hinted = true; toast(hintText(k)); return; } }
  }

  /* ---------------- Sistema ---------------- */
  function update(G, dt) {
    if (!G || !G.player) return;
    if (!defined) defineAll();
    airborneHits(G);
    hint2(G);
    for (var i = parts.length - 1; i >= 0; i--) {
      var q = parts[i]; q.t += dt; if (q.t >= q.life) { parts.splice(i, 1); continue; }
      q.x += q.vx * dt; q.y += q.vy * dt; q.vz -= 260 * dt; q.z += q.vz * dt; if (q.z < 0) { q.z = 0; q.vz *= -0.3; q.vx *= 0.6; q.vy *= 0.6; }
    }
    for (i = texts.length - 1; i >= 0; i--) { texts[i].t += dt; if (texts[i].t > 0.8) texts.splice(i, 1); }
  }
  // arco punteado con el punto de caída y barra de carga mientras se mantiene F (como los cargables de Miraflores)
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
    var i;
    drawAim(g, G, cx, cy);
    for (i = 0; i < parts.length; i++) { var q = parts[i]; g.globalAlpha = Math.max(0, 1 - q.t / q.life); g.fillStyle = q.c; g.fillRect(Math.round(q.x) - cx, Math.round(q.y - q.z) - cy, q.sz, q.sz); }
    g.globalAlpha = 1;
    if (!texts.length) return;
    g.font = '8px Silkscreen, monospace'; g.textAlign = 'center'; g.textBaseline = 'middle';
    for (i = 0; i < texts.length; i++) { var t = texts[i], tx = Math.round(t.x) - cx, ty = Math.round(t.y - t.t * 16) - cy; g.globalAlpha = Math.max(0, 1 - t.t / 0.8); g.fillStyle = '#131015'; g.fillText(t.s, tx + 1, ty + 1); g.fillStyle = t.c; g.fillText(t.s, tx, ty); }
    g.globalAlpha = 1; g.textAlign = 'start'; g.textBaseline = 'alphabetic';
  }
  JM.register({ name: 'tirables', reset: function () { sprDone = false; ensureSprites(); defined = false; defineAll(); parts.length = 0; texts.length = 0; }, update: update, drawTop: drawTop });

  JM.tirables = { DEFS: DEFS, K: K, land: function (L) { if (ACH.G && L) land(ACH.G, L, false); } };
  ACH.debug = ACH.debug || {};
  var DB = ACH.debug.jm = ACH.debug.jm || {};
  DB.tirar = function (id) {
    var G = ACH.G, p = G && G.player, A = AR(); if (!p || !A) return null;
    defineAll(); id = id || 'bici'; if (!DEFS[id]) return { error: 'ids: ' + Object.keys(DEFS).join(', ') };
    var L = A.spawnLoose(id, p.x + 12, p.y + 2, 0, 0); return L ? { id: L.id, x: Math.round(L.x), y: Math.round(L.y) } : null;
  };
  DB.tirables = function () {
    var P = (ACH.world && ACH.world.props) || [], out = { enMapa: {}, sueltos: [] }, A = AR();
    P.forEach(function (pr) { for (var k in DEFS) if (DEFS[k].prop === pr.k) out.enMapa[k] = (out.enMapa[k] || 0) + 1; });
    if (A && A.loose) A.loose.forEach(function (L) { if (mine(L)) out.sueltos.push({ id: L.id, state: L.state, thrown: L.thrown, x: Math.round(L.x), y: Math.round(L.y), usos: L.jm ? L.jm.uses : 0 }); });
    out.agarra = A && A.grabProps ? Object.keys(A.grabProps).filter(function (k) { return /^jm_/.test(k); }) : [];
    return out;
  };
})();
