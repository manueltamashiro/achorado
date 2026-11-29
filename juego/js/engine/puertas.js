/* ACHORADO v0.17 — js/engine/puertas.js → ACH.puertas (V017.md §puertas): entrar y salir por una puerta, con transición.
   go(G, o) arranca la transición; mientras dura, game.js congela la simulación (freeze(G, dt) → true) y aquí se anima:
     1) ENTRA (0,28 s): Alexander camina solo hasta la puerta y un iris negro se cierra sobre él (se oye la puerta);
     2) NEGRO (0,12 s): o.onMid(G) lo pone del otro lado (o se usa o.to = {x, y});
     3) SALE (0,34 s): el iris se abre donde aparece y da unos pasos hacia adentro (o.out = [dx, dy] px).
   Al terminar: 1 s sin daño (G.safeT) y los zombies que lo perseguían cerca de la puerta pierden el rastro. Un cartel con o.name.
   o = { from: {x, y} (la puerta), walk: [dx, dy] (paso extra hacia la puerta), to, out, name, sub, onMid(G), onDone(G), sfx }
   walkIn(G, key, x, y, dirY, r) → true cuando Alexander se mete caminando contra la puerta ~0,18 s (entrar sin apretar E).
   Debug: ACH.debug.puertas.state() */
(function () {
  'use strict';
  var ACH = window.ACH = window.ACH || {};
  var T_IN = 0.28, T_BLACK = 0.12, T_OUT = 0.34, CARD_T = 1.8, SAFE_T = 1.0, LOSE_R = 120;
  var S = { on: false, ph: null, t: 0, o: null, p0: null, card: null, cardT: 0, push: {} };
  function sfx(n, d) { var a = ACH.audio; if (a && a.emit) { try { a.emit(n, d); } catch (e) { /* nada */ } } }
  function V() { return (ACH.render && ACH.render.VIEW) || { w: 480, h: 270 }; }
  function ease(k) { return k < 0 ? 0 : k > 1 ? 1 : k * k * (3 - 2 * k); }
  function dirOf(dx, dy) { var E = ACH.ent; return E && E.dirFromVec ? E.dirFromVec(dx, dy) : (Math.abs(dx) > Math.abs(dy) ? (dx < 0 ? 'left' : 'right') : (dy < 0 ? 'up' : 'down')); }

  function go(G, o) {
    if (S.on || !G || !G.player) return false;
    var p = G.player;
    S.on = true; S.ph = 'in'; S.t = 0; S.o = o || {};
    var f = S.o.from || { x: p.x, y: p.y }, w = S.o.walk || [0, 0];
    S.p0 = { x: p.x, y: p.y }; S.p1 = { x: f.x + w[0], y: f.y + w[1] };
    S.fromXY = { x: f.x, y: f.y };
    p.atkT = -1; p.atkBuf = 0; p.dashT = 0; p.kbx = 0; p.kby = 0;
    sfx(S.o.sfx || 'door', { x: f.x, y: f.y });
    if (ACH.input && ACH.input.reset) { try { ACH.input.reset(); } catch (e) { /* nada */ } }
    return true;
  }
  function loseTrail(G, x, y) {
    var zs = G.zombies || [];
    for (var i = 0; i < zs.length; i++) {
      var z = zs[i]; if (!z || z.state === 'muerto' || z.boss) continue;
      if ((z.state === 'perseguir' || z.state === 'atacar') && Math.abs(z.x - x) + Math.abs(z.y - y) < LOSE_R) { z.state = 'investigar'; z.tx = x; z.ty = y; }
    }
  }
  function freeze(G, dt) {
    if (S.cardT > 0) S.cardT -= dt;
    if (!S.on) return false;
    var p = G.player, o = S.o;
    S.t += dt;
    if (S.ph === 'in') {
      var k = ease(S.t / T_IN), dx = S.p1.x - S.p0.x, dy = S.p1.y - S.p0.y;
      p.x = S.p0.x + dx * k; p.y = S.p0.y + dy * k;
      if (Math.abs(dx) + Math.abs(dy) > 1) { p.dir = dirOf(dx, dy); p.moving = true; p.animT = (p.animT || 0) + dt * 9; }
      if (S.t >= T_IN) { S.ph = 'black'; S.t = 0; }
    } else if (S.ph === 'black') {
      if (!S.mid) {
        S.mid = true;
        loseTrail(G, S.fromXY.x, S.fromXY.y);
        try { if (typeof o.onMid === 'function') o.onMid(G); else if (o.to) { p.x = o.to.x; p.y = o.to.y; } } catch (e) { console.warn('[ACHORADO] puertas.onMid', e); }
        var ow = o.out || [0, 0];
        S.q0 = { x: p.x, y: p.y }; S.q1 = { x: p.x + ow[0], y: p.y + ow[1] };
        if (o.name) { S.card = { name: o.name, sub: o.sub || '' }; S.cardT = CARD_T; }
      }
      if (S.t >= T_BLACK) { S.ph = 'out'; S.t = 0; }
    } else if (S.ph === 'out') {
      var k2 = ease(S.t / T_OUT), ex = S.q1.x - S.q0.x, ey = S.q1.y - S.q0.y;
      var W = ACH.world, nx = S.q0.x + ex * k2, ny = S.q0.y + ey * k2;
      if (W && W.moveCircle) W.moveCircle(p, nx - p.x, ny - p.y, 5); else { p.x = nx; p.y = ny; }
      if (Math.abs(ex) + Math.abs(ey) > 1) { p.dir = dirOf(ex, ey); p.moving = true; p.animT = (p.animT || 0) + dt * 9; }
      if (S.t >= T_OUT) {
        S.on = false; S.ph = null; S.mid = false; p.moving = false; p.animT = 0;
        G.safeT = Math.max(G.safeT || 0, SAFE_T); G.safeHp = p.hp;
        try { if (typeof o.onDone === 'function') o.onDone(G); } catch (e) { console.warn('[ACHORADO] puertas.onDone', e); }
        S.o = null;
        if (ACH.input && ACH.input.reset) { try { ACH.input.reset(); } catch (e2) { /* nada */ } }
      }
    }
    return true;
  }
  // entrar caminando: empujar contra la puerta (dirY −1 = hacia arriba, +1 = hacia abajo) dentro del radio r
  function walkIn(G, key, x, y, dirY, r) {
    var p = G && G.player; if (!p || S.on) return false;
    var near = Math.abs(p.x - x) <= (r || 12) && Math.abs(p.y - y) <= (r || 12) + 4;
    var pushing = near && p.moving && (dirY < 0 ? p.my < -0.6 : p.my > 0.6);
    var now = G.clock || 0, st = S.push[key];
    if (!pushing) { if (st) delete S.push[key]; return false; }
    if (!st || now - st.last > 0.1) st = S.push[key] = { t0: now, last: now };
    st.last = now;
    if (now - st.t0 >= 0.18) { delete S.push[key]; return true; }
    return false;
  }

  // iris (pantalla) + cartel con el nombre del lugar
  function screen(ctx, G, cx, cy) {
    var VW = V(), p = G && G.player;
    if (S.on && p) {
      var R0 = Math.sqrt(VW.w * VW.w + VW.h * VW.h), r;
      if (S.ph === 'in') r = R0 * (1 - ease(S.t / T_IN)); else if (S.ph === 'black') r = 0; else r = R0 * ease(S.t / T_OUT);
      var px = Math.round(p.x - cx), py = Math.round(p.y - 10 - cy);
      ctx.fillStyle = '#08070a';
      ctx.beginPath(); ctx.rect(0, 0, VW.w, VW.h);
      if (r > 0.5) { ctx.moveTo(px + r, py); ctx.arc(px, py, r, 0, Math.PI * 2, true); }
      ctx.fill('evenodd');
    }
    if (S.cardT > 0 && S.card && !(S.on && S.ph !== 'out')) {
      var a = Math.min(1, S.cardT / 0.4, (CARD_T - S.cardT) / 0.2 + 0.2);
      ctx.globalAlpha = Math.max(0, a);
      var y = 28, w = Math.min(VW.w - 40, 40 + S.card.name.length * 7);
      ctx.fillStyle = '#131015'; ctx.fillRect(Math.round((VW.w - w) / 2), y - 11, w, S.card.sub ? 24 : 16);
      ctx.fillStyle = '#ff2e88'; ctx.fillRect(Math.round((VW.w - w) / 2), y - 11, w, 1); ctx.fillRect(Math.round((VW.w - w) / 2), y + (S.card.sub ? 12 : 4), w, 1);
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.font = '8px Silkscreen, monospace'; ctx.fillStyle = '#ffe500'; ctx.fillText(S.card.name, Math.round(VW.w / 2), y - 3);
      if (S.card.sub) { ctx.font = '6px Silkscreen, monospace'; ctx.fillStyle = '#c9c5cf'; ctx.fillText(S.card.sub, Math.round(VW.w / 2), y + 6); }
      ctx.textAlign = 'start'; ctx.textBaseline = 'alphabetic'; ctx.globalAlpha = 1;
    }
  }
  var DH = ACH.drawHooks = ACH.drawHooks || { ground: [], ysort: [], air: [], screen: [] };
  if (!Array.isArray(DH.screen)) DH.screen = [];
  DH.screen.push(screen);
  (ACH.levelHooks = ACH.levelHooks || []).push(function () { S.on = false; S.ph = null; S.mid = false; S.o = null; S.cardT = 0; S.push = {}; });

  ACH.puertas = { go: go, freeze: freeze, walkIn: walkIn, active: function () { return S.on; } };
  ACH.debug = ACH.debug || {};
  ACH.debug.puertas = { state: function () { return { on: S.on, ph: S.ph, t: +S.t.toFixed(2), card: S.cardT > 0 ? S.card : null }; } };
})();
