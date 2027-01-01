/* ACHORADO — js/engine/animitas.js: las ANIMITAS (TERROR.md): el «cuarto seguro» del género, a la limeña. Una casita con cruz al borde de la
   pista. Prendes la vela (E) y mientras arda los muertos no cruzan su luz, la Tapada se va, el pulso baja, sanas despacio y la partida queda
   guardada. La regla: si peleas dentro, la vela se apaga. Dura 45 s y después hay que dejarla descansar.
   API: ACH.animitas = { list(), near(G), light(G, a), inside(p), zStep(G, z, dt), onHit(G, opts), update(G, dt), drawables(G), lamps(), respawnAt(), P } */
(function () {
  'use strict';
  var ACH = window.ACH = window.ACH || {};
  var P = { on: true, r: 58, burn: 45, rest: 110, heal: 2.4, healTo: 0.6, near: 20 };
  var S = { id: null, list: [], last: null, tune: 0, was: null };
  function sfx(n, d) { var a = ACH.audio; if (a && a.emit) { try { a.emit(n, d || {}); } catch (e) { /* nada */ } } }
  function on() { return P.on && !!(ACH.terror && ACH.terror.P.on && ACH.terrorNotas) && !(ACH.tocada && ACH.tocada.on && ACH.tocada.on()); }
  function levelId() { try { return ACH.game && ACH.game.hereId ? ACH.game.hereId() : (ACH.world.id || 'gambetta'); } catch (e) { return ACH.world.id || 'gambetta'; } }
  function place() {   // tres por distrito, repartidas a lo largo del camino y lejos de los papeles y del jefe
    S.id = levelId(); S.list = []; if (!on()) return; var W = ACH.world, N = ACH.terrorNotas, B = N.base(), notes = N.list(), A = W.arena, k, q;
    if (B.length < 9) B = B.concat((W.spawns || []).filter(function (s, i) { return i % 4 === 0; }));
    [380, 220].forEach(function (sep) { for (k = S.list.length; k < 3; k++) for (q = 0; q < B.length; q++) {
      var b = B[(Math.floor((k + 0.35) / 3 * B.length) + q) % B.length]; if (!b || Math.hypot(b.x - W.start.x, b.y - W.start.y) < 160) continue;
      var c = null; [2.1, 3.4, 4.7, 5.9].some(function (o) {   // varias vueltas: el primer sitio puede ser el de un papel
        var t = N.sitio(b, k + o, 10); if (!t || N.jefeCerca(t) || (A && A.x0 !== undefined && t.x > A.x0 - 80 && t.x < A.x1 + 80 && t.y > A.y0 - 80 && t.y < A.y1 + 80)) return false;
        if (S.list.some(function (o) { return Math.hypot(o.x - t.x, o.y - t.y) < sep; }) || notes.some(function (o) { return Math.hypot(o.x - t.x, o.y - t.y) < 46; })) return false; c = t; return true;
      }); if (!c) continue;
      S.list.push({ id: k, x: c.x, y: c.y, t: 0, rest: 0, used: 0 }); break;
    } });
  }
  function list() { if (S.id === null) place(); return S.list; }
  function near(G) { var L = list(), p = G.player; for (var i = 0; i < L.length; i++) { var a = L[i], dx = a.x - p.x, dy = a.y - p.y; if (!(a.t > 0) && !(a.rest > 0) && dx * dx + dy * dy < P.near * P.near) return a; } return null; }
  function inside(p) { for (var i = 0; i < S.list.length; i++) { var a = S.list[i]; if (a.t > 0 && Math.hypot(a.x - p.x, a.y - p.y) < P.r) return a; } return null; }
  function light(G, a) {
    a.t = P.burn; a.used++; S.last = a; S.tune = 0.9; sfx('terror.vela', { x: a.x, y: a.y }); if (G.stats) G.stats.velas = (G.stats.velas || 0) + 1;
    if (ACH.hud && ACH.hud.toast) ACH.hud.toast('La vela te cuida. Partida guardada');
    try { if (ACH.tuto && ACH.tuto.vez) ACH.tuto.vez('ter.animita', 'Mientras arda no cruzan su luz. Si peleas aquí, se apaga', ''); } catch (e) { /* sin pistas */ }
    try { if (ACH.partida && ACH.partida.save) ACH.partida.save(G); } catch (e2) { /* sin guardar */ }
    G.zombies.forEach(function (z) { if (Math.hypot(z.x - a.x, z.y - a.y) < P.r && z.tell > 0) z.tell = 0; });
  }
  function out(a, blown) { a.t = 0; a.rest = P.rest * (blown ? 1.4 : 1); sfx('terror.apagaVela', { x: a.x, y: a.y }); }
  function onHit(G, opts) {   // entities.hitZombie: un golpe o una piedra desde adentro la apaga
    if (opts && opts.from && opts.src !== 'stone') return; var a = inside(G.player); if (!a) return; out(a, true); if (ACH.hud && ACH.hud.toast) ACH.hud.toast('La vela se apagó: aquí no se pelea');
  }
  function zStep(G, z, dt) {   // true: el muerto se queda en el borde de la luz, meciéndose, mirándote
    if (!S.list.length || z.boss || z.jefe || z.presi || z.social || z.state === 'muerto' || z.state === 'golpeado') return false;
    for (var i = 0; i < S.list.length; i++) {
      var a = S.list[i]; if (!(a.t > 0)) continue; var dx = z.x - a.x, dy = z.y - a.y, d = Math.hypot(dx, dy) || 1; if (d > P.r + 16) continue;
      var chase = z.state === 'perseguir' || z.state === 'atacar', p = G.player; z.tell = 0; z.lungeT = 0; z.lungeTell = 0; z.xTell = 0;
      if (d < P.r + 2) { ACH.world.moveCircle(z, dx / d * 38 * dt, dy / d * 38 * dt, 5); z.moving = true; z.animT += dt; z.flip = p.x < z.x; return true; }
      if (!chase || !inside(p)) return false;
      z.moving = false; z.flip = p.x < z.x; z.atkCD = Math.max(z.atkCD || 0, 0.6); z.animT += dt * 0.3; return true;
    }
    return false;
  }
  function update(G, dt) {
    var L = list(), p = G.player, a, i; for (i = 0; i < L.length; i++) { a = L[i]; if (a.t > 0) { a.t -= dt; if (a.t <= 0) out(a); } else if (a.rest > 0) a.rest -= dt; }
    a = inside(p); if (!a) { S.was = null; return; } S.was = a;
    var top = (p.hpMax || ACH.ent.CFG.hpMax) * P.healTo; if (p.hp > 0 && p.hp < top) p.hp = Math.min(top, p.hp + P.heal * dt);
    S.tune -= dt; if (S.tune <= 0) { S.tune = 9.6; sfx('terror.cajita', { x: a.x, y: a.y }); }
  }
  function fl(a) { var t = (ACH.G && ACH.G.clock) || 0, k = a.t > 0 ? Math.min(1, (P.burn - a.t) * 2.5) * (a.t < 7 ? 0.55 + 0.45 * Math.sin(t * 19) * Math.sin(t * 5) : 1) : 0; return k * (0.9 + 0.06 * Math.sin(t * 11 + a.x) + 0.04 * Math.sin(t * 23)); }
  function lamps() { return S.list.filter(function (a) { return a.t > 0; }).map(function (a) { return { x: a.x, y: a.y + 5, s: 1.5 * fl(a) }; }); }   // agreste.js
  function draw(g, x, y, a) {   // sin modelo 3D: casita blanca con cruz, flores y la vela
    var R = function (c, dx, dy, w, h) { g.fillStyle = c; g.fillRect(x + dx, y + dy, w, h); }, f = Math.sin(((ACH.G && ACH.G.clock) || 0) * 12 + a.x) > 0 ? 1 : 0;
    R('#131015', -8, -13, 16, 13); R('#6f6a60', -8, -2, 16, 2); R('#d8d2c2', -7, -12, 14, 10); R('#8a3a30', -8, -15, 16, 3); R('#a84a3c', -6, -17, 12, 2); R('#e8e4d8', -1, -25, 2, 8); R('#e8e4d8', -3, -23, 6, 2);
    R('#1a1416', -4, -10, 8, 8); R('#c9a86a', -1, -9, 3, 3); R('#c43a4a', -7, -4, 2, 2); R('#e0a83a', 5, -4, 2, 2); R('#4a7a3a', -6, -3, 2, 2); R('#f0ead8', -3, -5, 1, 3); R('#f0ead8', 2, -4, 1, 2);
    if (a.t > 0) { R('#ffd873', -3, -7 - f, 1, 2 + f); R('#ffb43a', 2, -6 - f, 1, 2 + f); }
  }
  function drawables(G) { var p = G.player; return list().filter(function (a) { return Math.abs(a.x - p.x) < 560 && Math.abs(a.y - p.y) < 460; }).map(function (a) { return { x: a.x, y: a.y, mob3d: a.t > 0 ? 'animita_viva' : 'animita', draw: function (g, cx, cy) { draw(g, Math.round(a.x - cx), Math.round(a.y - cy), a); } }; }); }
  var DH = ACH.drawHooks = ACH.drawHooks || { ground: [], ysort: [], air: [], screen: [] }; if (!Array.isArray(DH.air)) DH.air = [];
  DH.air.push(function (g, G, cx, cy) {   // en la 3D clásica: el círculo de luz
    if (!on() || (ACH.primera && ACH.primera.active && ACH.primera.active())) return;
    S.list.forEach(function (a) { var k = fl(a); if (!(k > 0)) return; var x = a.x - cx, y = a.y - cy - 4, q = g.createRadialGradient(x, y, 2, x, y, P.r); q.addColorStop(0, 'rgba(255,190,90,' + (0.42 * k).toFixed(3) + ')'); q.addColorStop(0.7, 'rgba(255,150,60,' + (0.14 * k).toFixed(3) + ')'); q.addColorStop(1, 'rgba(255,140,50,0)'); g.fillStyle = q; g.fillRect(x - P.r, y - P.r, P.r * 2, P.r * 2); });
  });
  (ACH.levelHooks = ACH.levelHooks || []).push(function () { S.id = null; S.list = []; S.last = null; S.was = null; });
  ACH.animitas = { P: P, S: S, list: list, near: near, light: light, inside: inside, zStep: zStep, onHit: onHit, update: update, drawables: drawables, lamps: lamps,
    respawnAt: function () { return S.last ? { x: S.last.x, y: S.last.y + 14 } : null; }, on: on };
})();
