/* ACHORADO — js/lince/arcade.js: lo que se juega en Lince fuera de las peleas (LINCE.md §6).
   - PUERTAS (ACH.puertas): las dos puertas del mercado (la calle está cerrada entre ellas), la entrada del CC Arenales, la escalera
     al 2.º piso y la salida de emergencia del local de torneos al Parque Castilla (solo con El Invicto vencido). E o caminar contra la puerta.
   - CARRITOS DE MERCADO (§6.1): objetos sueltos de armas.js en modo 'kick' (mundo.js los pone en looseDecor): F los patea, ruedan y
     tumban zombies; con 3 de una, «¡CHUZA!» (+10 XP). Si pasan por el jefe, le pegan (ACH.nivel.onProjectile).
   - LA TORRE GAMER (§6.2): al vencer al Invicto se carga en brazos: 70 % de velocidad, sin guitarra; ESPACIO = patada, el quite sí.
     F la deja en el piso, E la levanta. Cada mordida mientras la cargas (o un zombie pegado a ella en el piso) le baja una barra;
     en 0 se rehace desde el último punto de control. Barras: Papaya 8 · Tranqui 7 · Achorado 6 · Bravazo 5.
     Con la torre en el parque salen los fans a perseguirte. En la combi de Don Lucho: despedida y fin del nivel.
   - MÁQUINAS DE ARCADE (§6.3): E con 1 sencillo = 20 s de «MARCIANITOS DEL ARENALES» en la pantalla (←/→ o A/D mueve, ESPACIO toca
     una nota). Premio por puntaje: monedas o XP. Se juega de espaldas al pasillo: si te muerden, se acaba.
   API: ACH.ln.torre = { state(), give(), drop(), pick(), hit(), bar(), max() } · ACH.ln.puertasLn = { list(), go(id) } · ACH.ln.arcade = { state(), start(), stop() }
   Debug: ACH.debug.ln.torre / .puerta(id) / .arcade */
(function () {
  'use strict';
  var ACH = window.ACH = window.ACH || {};
  var M = ACH.ln = ACH.gn = ACH.pl = ACH.jm = ACH.ln || ACH.gn || ACH.jm || {}; M.systems = M.systems || [];
  if (!M.register) M.register = function (s) { M.systems.push(s); return s; };
  var T = 16;
  function flag(k, v) { return M.flag ? M.flag(k, v) : false; }
  function toast(t) { if (M.toast) M.toast(t); else if (ACH.hud && ACH.hud.toast) ACH.hud.toast(t); }
  function sfx(n, d) { var a = ACH.audio; if (a && a.emit) { try { a.emit(n, d); } catch (e) { /* nada */ } } }
  function tr(s) { try { var I = ACH.i18n, r = I && I.tr ? I.tr(String(s)) : null; return r == null ? s : r; } catch (e) { return s; } }
  function dist(ax, ay, bx, by) { var dx = bx - ax, dy = by - ay; return Math.sqrt(dx * dx + dy * dy); }
  function addXP(n) { try { if (ACH.hab && typeof ACH.hab.addXP === 'function') return ACH.hab.addXP(n, true); } catch (e) { /* nada */ } return 0; }
  function ftext(x, y, s, col) { var F = ACH.fx; if (F && F.text) { try { F.text(x, y, s, col); } catch (e) { /* nada */ } } }
  function px(c, r) { return { x: Math.round(c * T), y: Math.round(r * T) }; }
  function dlgOn() { var D = ACH.dialogo; try { return !!(D && D.active && D.active()); } catch (e) { return false; } }
  function shopOn() { var S = ACH.tienda; try { return !!(S && S.isOpen && S.isOpen()); } catch (e) { return false; } }
  function difId() { try { return (ACH.dif && ACH.dif.get && ACH.dif.get()) || 'achorado'; } catch (e) { return 'achorado'; } }
  function placeOf(k) { var W = ACH.world, P = W && W.places; return P && P[k] ? P[k] : null; }

  /* =============================== CARRITOS =============================== */
  function defineCart() {
    var A = ACH.armas; if (!A || typeof A.define !== 'function' || (A.defs && A.defs.ln_carrito)) return;
    A.define('ln_carrito', { name: 'carrito', spr: 'ln_carrito', mode: 'kick', loop: 'cart.roll', kickSfx: 'kick.cart',
      fly: { sp: 215, fric: 1.35, dmg: 2, knock: 75, slow: 0.86, pierce: 99, kicks: 99 },
      onStop: function (G, L) { chuza(G, L); } });
  }
  function chuza(G, L) {
    var n = (L && L.hits) ? L.hits.length : 0;
    if (n >= 3) { addXP(10); ftext(L.x, L.y - 22, '¡CHUZA!', '#ffe500'); toast('¡CHUZA! ' + n + ' de una · +10 XP'); sfx('ui.ok'); if (ACH.fx && ACH.fx.shake) ACH.fx.shake(2, 0.2); }
  }
  defineCart();
  function cartsVsBoss(G) {
    var A = ACH.armas, NV = ACH.nivel; if (!A || !A.loose || !NV || !NV.onProjectile) return;
    var now = G.clock || 0;
    for (var i = 0; i < A.loose.length; i++) {
      var L = A.loose[i]; if (!L || L.id !== 'ln_carrito' || !L.thrown) continue;
      var sp = Math.sqrt(L.vx * L.vx + L.vy * L.vy); if (sp < 50) continue;
      if (L._lnHit !== undefined && now - L._lnHit < 0.5) continue;
      var pr = { x: L.x, y: L.y - 6, r: 12, dmg: 3, kind: 'carrito', vx: L.vx, vy: L.vy };
      var hit = false; try { hit = NV.onProjectile(G, pr) === true; } catch (e) { hit = false; }
      if (hit) { L._lnHit = now; L.vx *= -0.35; L.vy *= -0.35; ftext(L.x, L.y - 20, '¡PLAF!', '#ffe500'); }
    }
  }

  /* =============================== PUERTAS =============================== */
  // at = donde se aprieta E / se camina contra la puerta · dy (o dx) = hacia dónde se empuja · to = dónde aparece · out = pasos al salir
  var DOORS = [
    { id: 'mercadoE', at: px(180.5, 11), dy: -1, to: px(214.5, 68.6), out: [0, -10], name: 'MERCADO', sub: 'AV. PETIT THOUARS', es: 'E entrar al mercado' },
    { id: 'mercadoE.sale', at: px(214.5, 70), dy: 1, to: px(180.5, 12), out: [0, 10], name: 'AV. PETIT THOUARS', sub: '', es: 'E salir a la Petit Thouars' },
    { id: 'mercadoO.sale', at: px(181.5, 70), dy: 1, to: px(156.5, 12), out: [0, 10], name: 'JR. RISSO', sub: 'LINCE', es: 'E salir al Jr. Risso', after: function () { flag('mercado', true); } },
    { id: 'mercadoO', at: px(156.5, 11), dy: -1, to: px(181.5, 68.6), out: [0, -10], name: 'MERCADO', sub: 'AV. PETIT THOUARS', es: 'E entrar al mercado' },
    { id: 'cc', at: px(31.5, 11), dy: -1, to: px(39.5, 76.2), out: [0, -10], name: 'CENTRO COMERCIAL ARENALES', sub: '1.ER PISO', es: 'E entrar al CC Arenales' },
    { id: 'cc.sale', at: px(39.5, 78), dy: 1, to: px(31.5, 12), out: [0, 10], name: 'AV. ARENALES', sub: '', es: 'E salir a la Av. Arenales' },
    { id: 'sube', at: px(39.5, 47.6), dy: -1, to: px(115.5, 75.4), out: [0, -10], name: 'CENTRO COMERCIAL ARENALES', sub: '2.º PISO', es: 'E subir al 2.º piso', stairs: true },
    { id: 'baja', at: px(115.5, 77.4), dy: 1, to: px(39.5, 49.8), out: [0, 10], name: 'CENTRO COMERCIAL ARENALES', sub: '1.ER PISO', es: 'E bajar al 1.er piso', stairs: true },
    { id: 'parque', at: px(81, 58.5), dx: -1, to: px(194, 120), out: [-12, 0], name: 'PARQUE CASTILLA', sub: 'AV. CÉSAR VALLEJO', es: 'E salir al parque',
      need: function () { return !!flag('invicto'); }, locked: 'La salida de emergencia está trabada. Primero, El Invicto.',
      after: function (G) { if (M.ln_cp) M.ln_cp(G, 'parque'); } }
  ];
  var BYDOOR = {}; DOORS.forEach(function (d) { BYDOOR[d.id] = d; });
  var nearDoor = null, pushX = {}, lockedSaid = 0;
  function doorNear(G) {
    var p = G.player; nearDoor = null; if (!p || p.hp <= 0) return null;
    for (var i = 0; i < DOORS.length; i++) {
      var d = DOORS[i], ax = Math.abs(p.x - d.at.x), ay = Math.abs(p.y - d.at.y);
      if (d.dx ? (ax <= 26 && ay <= 22) : (ax <= 16 && ay <= 20)) { nearDoor = d; return d; }
    }
    return null;
  }
  function goDoor(G, d) {
    var P = ACH.puertas, p = G.player;
    if (d.need && !d.need()) { if ((G.clock || 0) - lockedSaid > 2) { lockedSaid = G.clock || 0; toast(d.locked || 'Está cerrado.'); sfx('ui.back'); } return false; }
    if (TW.state === 'dropped') { toast('¡La torre! No la dejes tirada: E para levantarla.'); return false; }
    if (AR.on) stopArcade(G, true);
    function mid() { p.x = d.to.x; p.y = d.to.y; if (G.cam) { /* la cámara la sigue game.js */ } }
    function done() { try { if (d.after) d.after(G); } catch (e) { /* nada */ } }
    if (P && P.go && !P.active()) { P.go(G, { from: { x: d.at.x, y: d.at.y }, walk: d.dx ? [d.dx * 4, 0] : [0, d.dy * 4], out: d.out, name: d.name, sub: d.sub, sfx: d.stairs ? 'step' : 'door', onMid: mid, onDone: done }); return true; }
    mid(); done(); return true;
  }
  function walkInX(G, d) {   // empujar de costado contra la puerta (la salida de emergencia)
    var p = G.player, now = G.clock || 0, k = d.id;
    var near = Math.abs(p.x - d.at.x) <= 12 && Math.abs(p.y - d.at.y) <= 16;
    var pushing = near && p.moving && (d.dx < 0 ? p.mx < -0.6 : p.mx > 0.6);
    if (!pushing) { delete pushX[k]; return false; }
    var st = pushX[k]; if (!st || now - st.last > 0.1) st = pushX[k] = { t0: now, last: now };
    st.last = now; if (now - st.t0 >= 0.2) { delete pushX[k]; return true; }
    return false;
  }
  function doorsWalk(G) {
    var PU = ACH.puertas; if (!PU || !PU.walkIn || PU.active()) return;
    for (var i = 0; i < DOORS.length; i++) {
      var d = DOORS[i];
      if (d.dx) { if (walkInX(G, d)) { goDoor(G, d); return; } }
      else if (PU.walkIn(G, 'ln.' + d.id, d.at.x, d.at.y + (d.dy < 0 ? 5 : -5), d.dy, 12)) { goDoor(G, d); return; }
    }
  }
  M.puertasLn = { list: function () { return DOORS.map(function (d) { return { id: d.id, x: d.at.x, y: d.at.y, name: d.name, dx: d.dx || 0, dy: d.dy || 0, to: d.to, sale: /sale$/.test(d.id), stairs: !!d.stairs, open: !(d.need && !d.need()), why: d.locked }; }); },
    go: function (id) { var d = BYDOOR[id], G = ACH.G; if (!d || !G) return false; return goDoor(G, d); } };

  /* =============================== LA TORRE GAMER =============================== */
  var BARS = { papaya: 8, tranqui: 7, achorado: 6, bravazo: 5 };
  var TW = { state: 'none', x: 0, y: 0, bar: 6, max: 6, hpPrev: 0, hitCD: 0, nearT: 0, kickCD: 0, fans: false, flash: 0, saidCombi: 0, ending: false };
  function maxBar() { return BARS[difId()] || 6; }
  function give() {
    var G = ACH.G; TW.max = maxBar(); TW.bar = TW.max; TW.state = 'held'; TW.hitCD = 0.5; TW.ending = false;
    if (G && G.player) TW.hpPrev = G.player.hp;
    return state();
  }
  function dropT(G) {
    var p = G.player, v = (ACH.ent && ACH.ent.DIRV && ACH.ent.DIRV[p.dir]) || [1, 0];
    var x = p.x + v[0] * 10, y = p.y + v[1] * 6 + 2, W = ACH.world;
    if (W && W.collideCircle && W.collideCircle(x, y, 4)) { x = p.x; y = p.y + 2; }
    TW.state = 'dropped'; TW.x = x; TW.y = y; TW.nearT = 0;
    sfx('drop', { x: x, y: y });
  }
  function pickT(G) { TW.state = 'held'; TW.hpPrev = G.player.hp; TW.hitCD = 0.3; sfx('grab', { x: TW.x, y: TW.y }); }
  function hitTower(G, x, y) {
    if (TW.hitCD > 0 || TW.state === 'none' || TW.state === 'done') return;
    TW.bar = Math.max(0, TW.bar - 1); TW.hitCD = 0.7; TW.flash = 0.5;
    ftext(x, y - 30, '¡CUIDADO CON LA MÁQUINA!', '#ff2e88'); sfx('ui.back');
    if (TW.bar <= 0) rehacer(G);
  }
  function rehacer(G) {
    var p = G.player, cp = M.checkpoint ? M.checkpoint() : null;
    toast('¡Se malogró la torre! Otra vez desde el último punto de control.');
    TW.max = maxBar(); TW.bar = TW.max; TW.state = 'held'; TW.hitCD = 1.2;
    if (cp && p) { p.x = cp.x; p.y = cp.y; p.kbx = 0; p.kby = 0; }
    if (p) { p.hp = Math.max(p.hp, Math.round((ACH.ent && ACH.ent.CFG && ACH.ent.CFG.hpMax || 100) * 0.5)); TW.hpPrev = p.hp; }
    G.safeT = Math.max(G.safeT || 0, 1.5);
    // los que la estaban rodeando pierden el rastro
    (G.zombies || []).forEach(function (z) { if (z.state !== 'muerto' && !z.boss && (z.state === 'perseguir' || z.state === 'atacar') && p && dist(z.x, z.y, p.x, p.y) < 120) { z.state = 'investigar'; z.tx = z.x; z.ty = z.y; } });
  }
  function kick(G) {
    var p = G.player; if (TW.kickCD > 0 || p.stunT > 0) return;
    TW.kickCD = 0.45; p.kickT = 0.24;
    var v = (ACH.ent && ACH.ent.DIRV && ACH.ent.DIRV[p.dir]) || [1, 0], n = 0;
    (G.zombies || []).forEach(function (z) {
      if (z.state === 'muerto' || z.boss) return;
      var dx = z.x - p.x, dy = z.y - p.y, d = Math.sqrt(dx * dx + dy * dy); if (d > 24) return;
      if (d > 6 && (dx * v[0] + dy * v[1]) / d < 0.2) return;
      var nx = d > 0.5 ? dx / d : v[0], ny = d > 0.5 ? dy / d : v[1];
      var killed = ACH.ent.hitZombie(G, z, nx, ny, { from: { x: p.x, y: p.y }, dmg: 0.8, knock: 80, src: 'patada' });
      if (killed === undefined) return;
      if (!killed) z.stunT = Math.max(z.stunT || 0, 0.5);
      if (ACH.fx && ACH.fx.hit) { try { ACH.fx.hit(G, z, nx, ny, killed, n === 0); } catch (e) { /* nada */ } }
      n++;
    });
    try { var NV = ACH.nivel; if (NV && NV.onSwing) NV.onSwing(G, { x: p.x + v[0] * 8, y: p.y + v[1] * 6, ang: Math.atan2(v[1], v[0]), range: 18, arc: 1.6, dmg: 0.6, knock: 60, kind: 'patada' }); } catch (e2) { /* nada */ }
    sfx(n ? 'hit.punch' : 'swing.punch', { x: p.x, y: p.y });
  }
  function fans(G) {   // LINCE.md §6.2: con la torre en el parque, los fans salen a perseguirte
    if (TW.fans) return; TW.fans = true;
    var Z = M.zombis; if (!Z || !Z.spawn) return;
    [['ln_cosplayer', 176, 112], ['ln_cosplayer', 170, 128], ['ln_gamer', 160, 120.5], ['ln_coleccionista', 150, 118], ['ln_cosplayer', 128, 108], ['ln_gamer', 110, 124],
      ['ln_corredor', 92, 116], ['ln_cosplayer', 74, 124], ['ln_corredor', 46, 128], ['ln_coleccionista', 30, 116]].forEach(function (q) {
      var z = Z.spawn(q[0], q[1] * T, q[2] * T); if (z) { z.state = 'investigar'; z.tx = G.player.x; z.ty = G.player.y; z.lnFan = true; }
    });
    toast('¡Los fans del Arenales vienen por la torre!');
  }
  function state() { return { state: TW.state, bar: TW.bar, max: TW.max, x: Math.round(TW.x), y: Math.round(TW.y), fans: TW.fans }; }
  M.torre = {
    state: state, give: give, bar: function () { return TW.bar; }, max: function () { return TW.max; },
    drop: function () { var G = ACH.G; if (G && TW.state === 'held') dropT(G); return state(); },
    pick: function () { var G = ACH.G; if (G && TW.state === 'dropped') pickT(G); return state(); },
    hit: function () { var G = ACH.G; if (G) { TW.hitCD = 0; hitTower(G, G.player.x, G.player.y); } return state(); }
  };

  /* --------- La combi de Don Lucho: el final --------- */
  var LUCHO = { x: 0, y: 0 };
  function combiCheck(G) {
    var c = placeOf('combi'), p = G.player; if (!c || !p || TW.ending) return;
    var d = dist(p.x, p.y, c.x, c.y); if (d > 40) return;
    if (TW.state !== 'held') {
      if ((G.clock || 0) - TW.saidCombi > 3) { TW.saidCombi = G.clock || 0; toast(TW.state === 'dropped' ? 'Don Lucho: «¿Y la máquina, causa? ¡Tráela!»' : 'Don Lucho: «Sin la computadora no hay viaje, causa.»'); }
      return;
    }
    TW.ending = true; TW.state = 'done'; flag('torre', true);
    var lines = [
      { quien: 'lucho', nombre: 'DON LUCHO', cara: 'feliz', texto: '¡Ahí está mi causa! ¿Y eso? ¡Una computadora con lucecitas! Súbela, súbela.' },
      { quien: 'alexander', cara: 'feliz', texto: 'La sacamos del Arenales, Don Lucho. Con esta, la Dra. Quispe termina la fórmula.' },
      { quien: 'quispe', nombre: 'DRA. QUISPE (RADIO)', cara: 'feliz', texto: '¡Perfecto! Tráiganla al laboratorio del Morro Solar, en Chorrillos. Allá la conecto.' },
      { quien: 'lucho', nombre: 'DON LUCHO', cara: 'habla', texto: 'Al Morro, entonces. Agárrate fuerte, que por Chorrillos la pista está fea.' },
      { quien: 'titina', cara: 'feliz', texto: '¡Gurú-gurú!' }
    ];
    var done = function () { if (M.finish) M.finish({ torre: TW.bar + '/' + TW.max }); };
    if (M.talk) M.talk(ACH.historia ? ACH.historia.quispe(lines) : lines, done, { id: 'ln-combi', onElige: function (op) { if (ACH.historia) ACH.historia.quispeDice(op); } }); else done();
  }

  /* =============================== MÁQUINAS DE ARCADE (§6.3) =============================== */
  var AR = { on: false, t: 0, dur: 20, score: 0, sx: 50, al: [], sh: [], spawnT: 0, hp0: 0, mach: null, res: null, resT: 0, cd: 0 };
  var nearMach = null;
  function machines() { var W = ACH.world, out = []; if (!W || !W.props) return out; W.props.forEach(function (pr) { if (pr.k === 'ln_arcade') out.push(pr); }); return out; }
  function machNear(G) {
    var p = G.player, best = null, bd = 20; nearMach = null; if (!p) return null;
    machines().forEach(function (m) { var d = dist(p.x, p.y, m.x, m.y + 8); if (d < bd) { bd = d; best = m; } });
    nearMach = best; return best;
  }
  function coins() { var I = ACH.inv; try { return I && I.count ? I.count('sencillo') : 0; } catch (e) { return 0; } }
  function startArcade(G, m) {
    if (AR.on || AR.cd > 0) return false;
    if (TW.state === 'held' || TW.state === 'dropped') { toast('Con la torre encima, mejor no.'); return false; }
    if (coins() < 1) { toast('La máquina pide 1 sencillo.'); sfx('ui.back'); return false; }
    try { ACH.inv.take('sencillo', 1); } catch (e) { return false; }
    AR.on = true; AR.t = 0; AR.score = 0; AR.sx = 50; AR.al = []; AR.sh = []; AR.spawnT = 0; AR.hp0 = G.player.hp; AR.mach = m || null; AR.res = null; AR.fireCD = 0;
    sfx('ui.ok'); return true;
  }
  function stopArcade(G, aborted) {
    if (!AR.on) return;
    AR.on = false; AR.cd = 0.6;
    if (aborted) { AR.res = '¡TE AGARRARON!'; AR.resT = 2; toast('¡Te agarraron jugando! Se acabó la partida.'); return; }
    var s = AR.score, msg;
    if (s >= 18) { addXP(30); giveItems(G, [{ id: 'sencillo', n: 3 }]); msg = '¡RÉCORD DEL ARENALES! ' + s + ' marcianitos · +30 XP y 3 sencillos'; }
    else if (s >= 10) { addXP(15); giveItems(G, [{ id: 'sencillo', n: 2 }]); msg = '¡BUENA! ' + s + ' marcianitos · +15 XP y 2 sencillos'; }
    else if (s >= 5) { giveItems(G, [{ id: 'sencillo', n: 1 }]); msg = 'Nada mal: ' + s + ' marcianitos · te devuelve el sencillo'; }
    else msg = 'GAME OVER · ' + s + ' marcianitos';
    AR.res = msg; AR.resT = 2.5; toast(msg); sfx(s >= 10 ? 'ui.ok' : 'ui.back');
  }
  function giveItems(G, items) {
    var I = ACH.inv, p = G.player; if (!I) return;
    items.forEach(function (it) { var left = it.n; try { left = I.add ? I.add(it.id, it.n) : it.n; } catch (e) { left = it.n; } if (left > 0 && I.drop) { try { I.drop(p.x, p.y + 8, [{ id: it.id, n: left }], false); } catch (e2) { /* nada */ } } });
  }
  function updateArcade(G, dt) {
    if (AR.resT > 0) AR.resT -= dt;
    if (AR.cd > 0) AR.cd -= dt;
    if (!AR.on) return;
    var p = G.player, In = ACH.input;
    if (p.hp < AR.hp0 - 0.01 || p.hp <= 0 || G.state !== 'playing') { stopArcade(G, true); return; }
    AR.t += dt; p.atkCD = Math.max(p.atkCD || 0, 0.15); p.atkBuf = 0;
    var L = In && (In.down('ArrowLeft') || In.down('KeyA')), R = In && (In.down('ArrowRight') || In.down('KeyD'));
    AR.sx = Math.max(6, Math.min(94, AR.sx + ((R ? 1 : 0) - (L ? 1 : 0)) * 70 * dt));
    if (AR.fireCD > 0) AR.fireCD -= dt;
    if (In && In.pressed('Space') && AR.fireCD <= 0) { AR.sh.push({ x: AR.sx, y: 84 }); AR.fireCD = 0.18; sfx('ui.move'); }
    if (In && (In.pressed('Escape') || In.pressed('KeyE')) && AR.t > 0.3) { AR.t = AR.dur; }
    AR.spawnT -= dt;
    if (AR.spawnT <= 0) { AR.spawnT = Math.max(0.35, 0.9 - AR.t * 0.03); AR.al.push({ x: 8 + Math.random() * 84, y: 4, vx: (Math.random() < 0.5 ? -1 : 1) * (8 + Math.random() * 14), vy: 14 + AR.t * 1.4, f: Math.random() < 0.5 ? 0 : 1 }); }
    var i, j;
    for (i = AR.sh.length - 1; i >= 0; i--) { AR.sh[i].y -= 110 * dt; if (AR.sh[i].y < 0) AR.sh.splice(i, 1); }
    for (i = AR.al.length - 1; i >= 0; i--) {
      var a = AR.al[i]; a.x += a.vx * dt; a.y += a.vy * dt; if (a.x < 5 || a.x > 95) a.vx = -a.vx;
      var dead = false;
      for (j = AR.sh.length - 1; j >= 0; j--) if (Math.abs(AR.sh[j].x - a.x) < 5 && Math.abs(AR.sh[j].y - a.y) < 5) { AR.sh.splice(j, 1); dead = true; break; }
      if (dead) { AR.al.splice(i, 1); AR.score++; continue; }
      if (a.y > 86 && Math.abs(a.x - AR.sx) < 6) { AR.al.splice(i, 1); AR.score = Math.max(0, AR.score - 2); continue; }
      if (a.y > 96) AR.al.splice(i, 1);
    }
    if (AR.t >= AR.dur) stopArcade(G, false);
  }
  function drawArcade(g) {
    var Vw = (ACH.render && ACH.render.VIEW) || { w: 480, h: 270 };
    if (!AR.on) return;
    var S = 1.6, w = Math.round(100 * S), h = Math.round(100 * S), x0 = Math.round((Vw.w - w) / 2), y0 = Math.round((Vw.h - h) / 2) - 6;
    g.fillStyle = '#131015'; g.fillRect(x0 - 6, y0 - 16, w + 12, h + 34);
    g.fillStyle = '#7a3aff'; g.fillRect(x0 - 6, y0 - 16, w + 12, 2); g.fillRect(x0 - 6, y0 + h + 16, w + 12, 2);
    g.fillStyle = '#0b0a14'; g.fillRect(x0, y0, w, h);
    g.font = '8px Silkscreen, monospace'; g.textBaseline = 'middle'; g.textAlign = 'left';
    g.fillStyle = '#ffe500'; g.fillText(tr('MARCIANITOS DEL ARENALES'), x0, y0 - 8);
    g.textAlign = 'right'; g.fillStyle = '#3ad6ff'; g.fillText(String(AR.score), x0 + w, y0 - 8);
    // estrellas
    g.fillStyle = '#3a3448'; for (var k = 0; k < 24; k++) { var sy = (k * 37 + AR.t * 18 * (1 + (k % 3))) % 100; g.fillRect(x0 + Math.round(((k * 53) % 100) * S), y0 + Math.round(sy * S), 1, 1); }
    AR.al.forEach(function (a) {
      var ax = x0 + Math.round(a.x * S), ay = y0 + Math.round(a.y * S), f = Math.floor(AR.t * 4 + a.f) % 2;
      g.fillStyle = '#1fe07a'; g.fillRect(ax - 4, ay - 2, 8, 4); g.fillRect(ax - 2, ay - 4, 4, 2);
      g.fillRect(f ? ax - 5 : ax - 4, ay + 2, 2, 2); g.fillRect(f ? ax + 3 : ax + 2, ay + 2, 2, 2);
      g.fillStyle = '#0b0a14'; g.fillRect(ax - 2, ay - 1, 1, 1); g.fillRect(ax + 1, ay - 1, 1, 1);
    });
    g.fillStyle = '#ffe500'; AR.sh.forEach(function (s) { var sx = x0 + Math.round(s.x * S), sy = y0 + Math.round(s.y * S); g.fillRect(sx - 1, sy - 3, 2, 4); g.fillRect(sx, sy - 5, 2, 2); });
    // la guitarra-nave
    var gx = x0 + Math.round(AR.sx * S), gy = y0 + Math.round(90 * S);
    g.fillStyle = '#b9783a'; g.fillRect(gx - 5, gy - 2, 10, 6); g.fillStyle = '#8a4b1d'; g.fillRect(gx - 1, gy - 9, 2, 8); g.fillStyle = '#141216'; g.fillRect(gx - 1, gy, 2, 2);
    // tiempo
    var left = Math.max(0, AR.dur - AR.t);
    g.fillStyle = '#2a2630'; g.fillRect(x0, y0 + h + 4, w, 4); g.fillStyle = left < 5 ? '#ff2e3a' : '#1fe07a'; g.fillRect(x0, y0 + h + 4, Math.round(w * left / AR.dur), 4);
    g.textAlign = 'center'; g.fillStyle = '#8a8692'; g.font = '6px Silkscreen, monospace';
    g.fillText(tr('←→ MOVER · ESPACIO NOTA · E SALIR'), x0 + w / 2, y0 + h + 13);
    g.textAlign = 'start'; g.textBaseline = 'alphabetic';
  }
  M.arcade = { state: function () { return { on: AR.on, t: +AR.t.toFixed(2), score: AR.score, res: AR.res, coins: coins() }; },
    start: function () { var G = ACH.G; return G ? startArcade(G, nearMach) : false; }, stop: function () { var G = ACH.G; if (G) { AR.t = AR.dur; updateArcade(G, 0); } return M.arcade.state(); },
    score: function (n) { AR.score = n | 0; return AR.score; } };

  /* =============================== E / F / ESPACIO: envolver ACH.armas.update =============================== */
  function mask(In, codes, fn) {
    var op = In.pressed, od = In.down;
    In.pressed = function (c) { return codes.indexOf(c) >= 0 ? false : op.apply(this, arguments); };
    In.down = function (c) { return codes.indexOf(c) >= 0 ? false : od.apply(this, arguments); };
    try { return fn(); } finally { In.pressed = op; In.down = od; }
  }
  var ctxNow = null;
  function computeCtx(G) {
    ctxNow = null;
    var p = G.player; if (!p || p.hp <= 0 || G.state !== 'playing' || dlgOn() || shopOn()) return null;
    if (AR.on) return null;
    if (TW.state === 'dropped' && dist(p.x, p.y, TW.x, TW.y) < 20) return (ctxNow = { k: 'pick', es: 'E levantar la torre', x: TW.x, y: TW.y - 30, label: 'LEVANTAR' });
    var d = doorNear(G); if (d) return (ctxNow = { k: 'door', d: d, es: d.es, x: d.at.x, y: d.at.y - (d.dy > 0 ? -6 : 22), label: 'ENTRAR' });
    var m = machNear(G); if (m && TW.state !== 'held') return (ctxNow = { k: 'arcade', m: m, es: 'E jugar (1 sencillo)', x: m.x, y: m.y - 44, label: 'JUGAR' });
    return null;
  }
  function wrapArmas() {
    var A = ACH.armas; if (!A || typeof A.update !== 'function' || A.update._lna) return;
    var origU = A.update, origC = A.context;
    A.update = function (G, dt) {
      var In = ACH.input, self = this, args = arguments, codes = [];
      try {
        if (G && G.state === 'playing' && G.player && G.player.hp > 0 && In && typeof In.pressed === 'function') {
          var p = G.player;
          if (AR.on) codes = ['KeyE', 'KeyF', 'Space'];
          else {
            var c = computeCtx(G);
            if (TW.state === 'held') {
              codes.push('KeyF');
              if (In.pressed('KeyF') && !(p.z > 0)) dropT(G);
              else if (In.pressed('Space')) kick(G);
            }
            if (c && In.pressed('KeyE') && !dlgOn() && !(M.vecinos && M.vecinos.near && M.vecinos.near())) {
              codes.push('KeyE');
              if (c.k === 'pick') pickT(G);
              else if (c.k === 'door') goDoor(G, c.d);
              else if (c.k === 'arcade') startArcade(G, c.m);
            }
          }
        } else ctxNow = null;
      } catch (e) { if (!wrapArmas.warned) { wrapArmas.warned = true; console.warn('[ACHORADO ln] arcade E', e); } }
      if (codes.length) return mask(In, codes, function () { return origU.apply(self, args); });
      return origU.apply(this, arguments);
    };
    for (var k in origU) if (Object.prototype.hasOwnProperty.call(origU, k) && k.charAt(0) === '_') A.update[k] = origU[k];
    A.update._lna = true;
    if (typeof origC === 'function') {
      A.context = function () {
        if (ctxNow) return { label: tr(ctxNow.label), code: 'KeyE' };
        if (TW.state === 'held') return { label: tr('SOLTAR'), code: 'KeyF' };
        return origC.apply(this, arguments);
      };
    }
  }

  /* =============================== Dibujo =============================== */
  var PROMPTS = {};
  function promptPx(label) {
    if (PROMPTS[label] !== undefined) return PROMPTS[label];
    var X = ACH.px, res = null;
    try {
      if (X && X.G && X.text && X.measure && !/[^\u0000-ɏ]/.test(label)) {
        var s = String(label).toUpperCase(), rest = s.slice(1), w0 = X.measure(s.charAt(0), 'a5'), w = X.measure(s, 'a5') + 6, pg = new X.G(w, 12);
        X.text(pg, s.charAt(0), 3, 4, { font: 'a5', ink: '#ffe500' }); X.text(pg, rest, 3 + w0, 4, { font: 'a5', ink: '#f2f2f2' });
        res = pg.toCanvas();
      }
    } catch (e) { res = null; }
    PROMPTS[label] = res; return res;
  }
  M.lnPrompt = function (g, es, lx, ly, edge) {
    var label = tr(es), pc = promptPx(label); lx = Math.round(lx); ly = Math.round(ly);
    if (pc) {
      g.globalAlpha = 0.82; g.fillStyle = '#131015'; g.fillRect(lx - (pc.width >> 1), ly - 6, pc.width, 12);
      g.globalAlpha = 1; g.fillStyle = edge || '#3ad6ff'; g.fillRect(lx - (pc.width >> 1), ly + 6, pc.width, 1);
      g.drawImage(pc, lx - (pc.width >> 1), ly - 6); return;
    }
    g.font = '8px sans-serif'; g.textAlign = 'center'; var tw = g.measureText(label).width + 8;
    g.globalAlpha = 0.82; g.fillStyle = '#131015'; g.fillRect(lx - tw / 2, ly - 8, tw, 14); g.globalAlpha = 1;
    g.fillStyle = edge || '#3ad6ff'; g.fillRect(lx - tw / 2, ly + 6, tw, 1);
    g.fillStyle = '#f2f2f2'; g.fillText(label, lx, ly + 1); g.textAlign = 'start';
  };
  function torreSpr() { return M.lnSpr ? M.lnSpr('torre') : null; }
  function drawTorreAt(g, x, y, blink) {
    var s = torreSpr();
    if (blink && Math.floor(Date.now() / 80) % 2) g.globalAlpha = 0.5;
    if (s) g.drawImage(s, Math.round(x - s.ax), Math.round(y - s.ay));
    else { g.fillStyle = '#2a2a34'; g.fillRect(Math.round(x) - 7, Math.round(y) - 22, 14, 22); }
    g.globalAlpha = 1;
  }
  function c3torre() { return { key: 'ln:torre', kind: 'box', w: 12, d: 8, h: 22, col: '#2a2a34' }; }
  function drawables(G, out) {
    var p = G.player; if (!p) return;
    if (TW.state === 'held') {
      out.push({ y: p.y + 0.6, x: p.x, draw: function (g, cx, cy) { var v = (ACH.ent && ACH.ent.DIRV && ACH.ent.DIRV[p.dir]) || [1, 0]; drawTorreAt(g, p.x - cx + v[0] * 2, p.y - cy - 20 - (p.moving ? Math.abs(Math.sin((G.clock || 0) * 9)) : 0), TW.flash > 0); } });
    } else if (TW.state === 'dropped') {
      out.push({ y: TW.y, x: TW.x, draw: function (g, cx, cy) {
        g.fillStyle = 'rgba(20,12,24,.35)'; g.beginPath(); g.ellipse(Math.round(TW.x - cx), Math.round(TW.y - cy), 8, 2.5, 0, 0, 6.283); g.fill();
        drawTorreAt(g, TW.x - cx, TW.y - cy, TW.flash > 0);
      } });
    }
    // Don Lucho junto a la combi (cuando ya vienes con la torre)
    if (flag('invicto')) {
      var c = placeOf('combi'); if (c) {
        LUCHO.x = c.x + 52; LUCHO.y = c.y + 6;
        out.push({ y: LUCHO.y, x: LUCHO.x, draw: function (g, cx, cy) {
          var A = M.art, s = null; try { s = A && A.npc ? A.npc('lucho', Math.floor((G.clock || 0) * 1.5) % 2) : null; } catch (e) { s = null; }
          g.fillStyle = 'rgba(20,12,24,.3)'; g.beginPath(); g.ellipse(Math.round(LUCHO.x - cx), Math.round(LUCHO.y - cy), 6, 2, 0, 0, 6.283); g.fill();
          if (s) { g.save(); g.translate(Math.round(LUCHO.x - cx), Math.round(LUCHO.y - cy)); g.scale(-1, 1); g.drawImage(s, -s.ax, -s.ay); g.restore(); }
        } });
      }
    }
  }
  function drawTop(g, G, cx, cy) {
    var touch = ACH.touch && ACH.touch.on;
    if (ctxNow && !touch && !AR.on) M.lnPrompt(g, ctxNow.es, ctxNow.x - cx, ctxNow.y - cy, ctxNow.k === 'door' && ctxNow.d.need && !ctxNow.d.need() ? '#ff2e3a' : null);
    if (TW.state === 'held' || TW.state === 'dropped') {
      // la barra de la torre (abajo al centro: arriba la tapan el objetivo y los avisos)
      var Vw = (ACH.render && ACH.render.VIEW) || { w: 480, h: 270 }, n = TW.max, bw = 8, gap = 2, W0 = n * (bw + gap) - gap, x0 = Math.round((Vw.w - W0) / 2), y0 = Vw.h - 56;
      g.fillStyle = 'rgba(19,16,21,.85)'; g.fillRect(x0 - 40, y0 - 11, W0 + 48, 20);
      var s = torreSpr(); if (s) g.drawImage(s, 0, 0, s.width, s.height, x0 - 36, y0 - 9, 12, 16);
      g.font = '6px Silkscreen, monospace'; g.textBaseline = 'middle'; g.fillStyle = '#c9c5cf'; g.fillText(tr('TORRE'), x0 - 22, y0 - 4);
      for (var i = 0; i < n; i++) { g.fillStyle = i < TW.bar ? (TW.bar <= 2 ? '#ff2e3a' : '#1fe07a') : '#2a2630'; g.fillRect(x0 + i * (bw + gap), y0 + 1, bw, 5); }
      if (TW.state === 'dropped' && Math.floor((G.clock || 0) * 3) % 2 === 0) { var dt0 = tr('¡LA TORRE ESTÁ EN EL PISO!'), dw = g.measureText(dt0).width + 10; g.fillStyle = 'rgba(19,16,21,.85)'; g.fillRect(Math.round((Vw.w - dw) / 2), y0 - 23, Math.round(dw), 11); g.textAlign = 'center'; g.fillStyle = '#ffe500'; g.fillText(dt0, Math.round(Vw.w / 2), y0 - 17); g.textAlign = 'start'; }
      g.textBaseline = 'alphabetic';
      if (TW.state === 'dropped' && !touch) M.lnPrompt(g, 'E levantar la torre', TW.x - cx, TW.y - cy - 34, '#ffe500');
    }
  }
  var DH = ACH.drawHooks = ACH.drawHooks || { ground: [], ysort: [], air: [], screen: [] };
  if (!Array.isArray(DH.screen)) DH.screen = [];
  DH.screen.push(function (ctx) { if (AR.on && ACH.world && ACH.world.id === 'lince') drawArcade(ctx); });

  /* =============================== Sistema =============================== */
  function update(G, dt) {
    var p = G.player; if (!p) return;
    if (TW.hitCD > 0) TW.hitCD -= dt;
    if (TW.flash > 0) TW.flash -= dt;
    if (TW.kickCD > 0) TW.kickCD -= dt;
    updateArcade(G, dt);
    if (G.state !== 'playing' || p.hp <= 0) { TW.hpPrev = p.hp; return; }
    if (!AR.on && !TW.ending) doorsWalk(G);
    cartsVsBoss(G);
    if (TW.state === 'held') {
      p.atkCD = Math.max(p.atkCD || 0, 0.15); p.atkBuf = 0;
      if (p.hp < TW.hpPrev - 0.01) hitTower(G, p.x, p.y);
      if (W().tramoAt && W().tramoAt(p.x, p.y) === 'parque') fans(G);
      combiCheck(G);
    } else if (TW.state === 'dropped') {
      var near = 0;
      (G.zombies || []).forEach(function (z) { if (z.state !== 'muerto' && !z.boss && dist(z.x, z.y, TW.x, TW.y) < 16) near++; });
      if (near) { TW.nearT += dt * near; if (TW.nearT >= 1.1) { TW.nearT = 0; hitTower(G, TW.x, TW.y); } } else TW.nearT = Math.max(0, TW.nearT - dt);
    }
    TW.hpPrev = p.hp;
  }
  function W() { return ACH.world || {}; }
  function reset(G) {
    defineCart(); wrapArmas();
    TW.state = 'none'; TW.fans = false; TW.ending = false; TW.hitCD = 0; TW.flash = 0; TW.max = maxBar(); TW.bar = TW.max;
    AR.on = false; AR.res = null; AR.resT = 0; AR.cd = 0;
    pushX = {};
    if (M.continuando && flag('invicto') && !flag('torre')) give();   // continuar con El Invicto vencido: la torre ya es tuya
    if (G && G.player) TW.hpPrev = G.player.hp;
  }
  M.register({
    name: 'arcade',
    reset: reset,
    update: update,
    onRespawn: function (G) {
      if (AR.on) { AR.on = false; }
      if (TW.state === 'held' || TW.state === 'dropped') { TW.state = 'held'; TW.max = maxBar(); TW.bar = TW.max; TW.hitCD = 1; }
      if (G && G.player) TW.hpPrev = G.player.hp;
    },
    speedMul: function () { return AR.on ? 0.02 : (TW.state === 'held' ? 0.7 : 1); },
    drawables: drawables,
    drawTop: drawTop
  });
  if (M.on) {
    M.on('skip', function (what) {
      if (what === 'torre' || what === 'parque') { if (TW.state !== 'held') give(); }
      if (what === 'final') { TW.state = 'done'; TW.ending = true; flag('torre', true); }
    });
  }
  M.ln_cp = function (G, id) { var W0 = ACH.world; if (W0 && W0.cpUpgrade) W0.cpUpgrade(G, id); else if (M.cpUpgrade) M.cpUpgrade(G, id); };

  ACH.debug = ACH.debug || {};
  var DB = ACH.debug.ln = ACH.debug.ln || ACH.debug.gn || {};
  DB.torre = M.torre;
  DB.puerta = function (id) { return id ? M.puertasLn.go(id) : M.puertasLn.list(); };
  DB.arcade = M.arcade;
})();
