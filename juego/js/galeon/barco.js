/* ACHORADO — js/galeon/barco.js: lo nuevo del galeón (CHORRILLOS.md §6, §3.1, §9).
   - El barco se mece (§6.1): la cámara se inclina un poquito (CSS sobre #world/#worldfx; nunca con «reducir movimiento», ni en la vista 3D
     ni en primera persona) y los barriles sueltos se deslizan al lado bajo: tumban zombies, o a Alexander si no se aparta.
   - Cañones (§6.2): E junto a uno → apunta (←/→, 1 s) y dispara (E o ESPACIO antes). Recarga 4 s. En la batería hunden las chalanas de
     abordaje; en el alcázar aturden a los jefes (jefe.js: ACH.gn.jefe.canonazo).
   - Pasos entre cubiertas con ACH.puertas: el bote de Don Olaya, la escalerilla, la escotilla, las escalas. La reja del alcázar (candado).
   - La cuerda (§6.4): sobre la bocana, para aprender sin peligro (si caes, te agarra la red de carga); y desde la cofa, sobre el mar, hasta la
     lancha de Don Olaya que se mueve abajo (marca verde = suéltate). Si caes al agua: nadas hasta la escalerilla y pruebas otra vez.
   - La jarcia (§6.3): sin guitarra (sí la resortera). El hundimiento: fuego en cubierta, la inclinación crece y corre el tiempo (justo:
     si se acaba, Don Olaya te pesca y vuelves a la jarcia, sin perder vida).
   - La bodega oscura (solo ves lo que alumbra tu farol y los faroles colgados) con agua que sube; gaviotas y pelícanos sobre la bahía.
   API: ACH.gn.barco = { state(), ferry(), hundir(), huida(x, y), jaulaAbierta(), spots() }   Debug: ACH.debug.gn.barco */
(function () {
  'use strict';
  var ACH = window.ACH = window.ACH || {};
  var M = ACH.gn = ACH.pl = ACH.jm = ACH.gn || ACH.jm || {}; M.systems = M.systems || [];
  if (!M.register) M.register = function (s) { if (M.systems.indexOf(s) < 0) M.systems.push(s); return s; };
  var T = 16, TAU = Math.PI * 2;
  function W() { return ACH.world || {}; }
  function PL(k) { var P = W().places || {}; return P[k] || null; }
  function flag(k, v) { return M.flag ? M.flag(k, v) : false; }
  function sfx(n, d) { if (M.sfx) M.sfx(n, d); }
  function toast(t) { if (M.toast) M.toast(t); }
  function dist(ax, ay, bx, by) { var dx = bx - ax, dy = by - ay; return Math.sqrt(dx * dx + dy * dy); }
  function rand(a, b) { return a + Math.random() * (b - a); }
  function tr(s) { try { var I = ACH.i18n, r = I && I.tr ? I.tr(String(s)) : null; return r == null ? s : r; } catch (e) { return s; } }
  function lang() { try { return ACH.i18n && ACH.i18n.get ? ACH.i18n.get() : 'es'; } catch (e) { return 'es'; } }
  function tramo(x, y) { var w = W(); return w.tramoAt ? w.tramoAt(x, y) : ''; }
  function hurtP(G, dmg, fx, fy, f, src) { var p = G.player, E = ACH.ent; if (E && E.hurtPlayer) return E.hurtPlayer(G, dmg, { push: { x: p.x - fx, y: p.y - fy, f: f || 20 }, src: src || 'barco' }); p.hp = Math.max(0, p.hp - dmg); return true; }
  function spr(k, f) { try { return M.gnSpr ? M.gnSpr(k, f) : null; } catch (e) { return null; } }
  function blit(g, s, x, y, flip, a) {
    if (!s) return; if (a !== undefined) g.globalAlpha = a;
    if (!flip) g.drawImage(s, Math.round(x - s.ax), Math.round(y - s.ay));
    else { g.save(); g.translate(Math.round(x), Math.round(y)); g.scale(-1, 1); g.drawImage(s, -s.ax, -s.ay); g.restore(); }
    g.globalAlpha = 1;
  }
  function VIEW() { return (ACH.render && ACH.render.VIEW) || { w: 480, h: 270 }; }
  function inView(G, x, y, pad) { var V = VIEW(), c = G.cam || { x: 0, y: 0 }; pad = pad || 40; return x > c.x - pad && x < c.x + V.w + pad && y > c.y - pad && y < c.y + V.h + pad; }
  var DIFS = { papaya: { wind: 1.5, sink: 230, chal: 2 }, tranqui: { wind: 1.25, sink: 190, chal: 3 }, achorado: { wind: 1, sink: 160, chal: 3 }, bravazo: { wind: 0.85, sink: 130, chal: 4 } };
  function dif() { var D = ACH.dif, m = 'achorado'; try { if (D && D.get) m = D.get(); } catch (e) { m = 'achorado'; } return DIFS[m] || DIFS.achorado; }
  M.gnDif = dif;

  var B = {
    t: 0, tilt: 0, cssTilt: null, barrels: [], swing: null, fall: null, aim: null, swim: null, balls: [], chal: null, jaula: false, reja: null,
    sink: null, fires: [], splashes: [], water: 0, ending: null, olaya: { t: 0 }, huida: null, aves: [], hints: {}, reload: {}, near: null, camUp: 0
  };

  /* =============================== Inclinación de la cámara =============================== */
  function reduced() {
    try { if (ACH.fx && ACH.fx.calma && ACH.fx.calma()) return true; } catch (e) { /* nada */ }
    try { if (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches) return true; } catch (e2) { /* nada */ }
    try { if (ACH.iso3d && ACH.iso3d.on && ACH.iso3d.on()) return true; } catch (e3) { /* nada */ }
    try { if (ACH.primera && ACH.primera.active && ACH.primera.active()) return true; } catch (e4) { /* nada */ }
    return false;
  }
  function applyTilt(deg) {
    var d = reduced() ? 0 : Math.round(deg * 50) / 50;
    if (d === B.cssTilt) return;
    B.cssTilt = d;
    var css = d ? 'rotate(' + d + 'deg) scale(' + (1 + Math.abs(d) * 0.036).toFixed(3) + ')' : '';
    ['world', 'worldfx'].forEach(function (id) { var el = document.getElementById(id); if (el) el.style.transform = css; });
  }
  function onShip(t) { return t === 'cubierta' || t === 'popa' || t === 'alcazar'; }
  function updateRock(G, dt) {
    B.t += dt;
    var p = G.player, t = tramo(p.x, p.y), k = B.sink ? Math.min(1, B.sink.t / B.sink.total) : 0;
    var amp = onShip(t) ? 0.7 + 1.2 * k : (t === 'jarcia' || t === 'cofa') ? 0.9 + 1.4 * k : (t === 'bodega' || t === 'bateria') ? 0.4 : 0;
    var lean = B.sink && (onShip(t) || t === 'jarcia' || t === 'cofa') ? -2.4 * k : 0;
    B.tilt = amp * Math.sin(B.t * TAU / 6) + lean;
    applyTilt(G.state === 'playing' || G.state === 'cine' ? B.tilt : 0);
  }
  function rockAcc() { return Math.sin(B.t * TAU / 6) * 70 + (B.sink ? 30 * Math.min(1, B.sink.t / B.sink.total) : 0); }   // px/s² hacia el sur (estribor)

  /* =============================== Barriles sueltos =============================== */
  function buildBarrels() {
    B.barrels = [[110.5, 50, 48.6, 57.4], [122.5, 52, 45.8, 61.2], [143, 56, 45.8, 61.2], [152.5, 49, 45.8, 61.2]].map(function (q) { return { x: q[0] * T, y: q[1] * T, vy: 0, y0: q[2] * T, y1: q[3] * T, cd: 0 }; });
  }
  function updateBarrels(G, dt) {
    var p = G.player, a = rockAcc(), Z = G.zombies || [];
    B.barrels.forEach(function (b) {
      b.vy += a * dt; b.vy *= Math.exp(-0.6 * dt); if (b.vy > 70) b.vy = 70; if (b.vy < -70) b.vy = -70;
      b.y += b.vy * dt;
      if (b.y < b.y0) { b.y = b.y0; if (b.vy < -18) sfx('prop.hit.wood', { x: b.x, y: b.y }); b.vy = -b.vy * 0.3; }
      if (b.y > b.y1) { b.y = b.y1; if (b.vy > 18) sfx('prop.hit.wood', { x: b.x, y: b.y }); b.vy = -b.vy * 0.3; }
      if (b.cd > 0) { b.cd -= dt; return; }
      if (Math.abs(b.vy) < 26) return;
      for (var i = 0; i < Z.length; i++) {
        var z = Z[i]; if (z.state === 'muerto' || z.boss) continue;
        if (Math.abs(z.x - b.x) < 11 && Math.abs(z.y - b.y) < 9) { b.cd = 0.6; try { ACH.ent.hitZombie(G, z, 0, b.vy > 0 ? 1 : -1, { dmg: 1.5, src: 'barril', knock: 20 }); } catch (e) { /* nada */ } sfx('prop.hit.wood', { x: b.x, y: b.y }); return; }
      }
      if (p.hp > 0 && !(p.z > 4) && Math.abs(p.x - b.x) < 10 && Math.abs(p.y - b.y) < 8) { b.cd = 1; hurtP(G, 6, b.x, b.y - (b.vy > 0 ? 8 : -8), 26, 'barril'); sfx('prop.hit.wood', { x: b.x, y: b.y }); hint('barril', '¡Cuidado con los barriles sueltos! Ruedan al lado bajo cuando el barco se mece.'); }
    });
  }

  /* =============================== Puntos con E =============================== */
  function go(G, place, name, sub, done, dx, dy) {
    var q = PL(place); if (!q || !G || !G.player) return false;
    var x = q.x + (dx || 0), y = q.y + (dy || 0), P = ACH.puertas, p = G.player;
    function mid() { if (ACH.debug && ACH.debug.teleport) ACH.debug.teleport(x, y); else { p.x = x; p.y = y; } }
    if (P && P.go && !P.active()) { return P.go(G, { from: { x: p.x, y: p.y }, to: { x: x, y: y }, out: [0, 0], name: name, sub: sub, sfx: 'door', onMid: mid, onDone: function () { if (done) done(G); } }); }
    mid(); if (done) done(G); return true;
  }
  function hint(k, s) { if (B.hints[k]) return; B.hints[k] = true; toast(s); }
  function fighting() { var J = M.jefe; return !!(J && (J.state === 'pelea')); }
  var SPOTS = [
    { id: 'mirador', at: 'mirador', r: 20, label: 'MIRAR EL GALEÓN', act: function (G) { G.lookAt = { x: 140 * T, y: 52 * T }; toast('El galeón «La Panza de Burro», frente a la Playa Pescadores. Muévete para volver.'); sfx('ui.ok'); } },
    { id: 'escalerilla', at: 'abordaje', r: 18, label: 'VOLVER AL MUELLE', ok: function () { return !B.sink; }, act: function (G) { go(G, 'punta', 'EL MUELLE', 'PLAYA PESCADORES'); } },
    { id: 'cuerdaO', at: 'bocanaO', r: 16, label: 'AGARRAR LA CUERDA', ok: function () { return !B.sink; }, act: function (G) { startSwing(G, 'tuto', 1); } },
    { id: 'cuerdaE', at: 'bocanaE', r: 16, label: 'AGARRAR LA CUERDA', ok: function () { return !B.sink; }, act: function (G) { startSwing(G, 'tuto', -1); } },
    { id: 'escotilla', at: 'escotilla', r: 18, label: 'BAJAR A LA BODEGA', ok: function () { return !B.sink; }, act: function (G) { go(G, 'bodega', 'LA BODEGA', 'OSCURA Y CON AGUA'); } },
    { id: 'subeBodega', x: 142.5, y: 76.2, r: 16, label: 'SUBIR A CUBIERTA', act: function (G) {
      if (!flag('bateria')) { toast('La escotilla se trabó con el vaivén. Sal por la batería: la escala del fondo, al oeste.'); sfx('ui.back'); return; }
      go(G, 'escotilla', 'LA CUBIERTA', ''); } },
    { id: 'bajaBateria', at: 'escalaBat', r: 16, label: 'BAJAR A LA BATERÍA', act: function (G) { go(G, 'bateria', 'LA BATERÍA', 'LOS CAÑONES'); } },
    { id: 'subeBodega2', at: 'bateria', r: 16, label: 'SUBIR A LA BODEGA', act: function (G) { go(G, 'escalaBat', 'LA BODEGA', ''); } },
    { id: 'subeCubierta', at: 'escalaCub', r: 16, label: 'SUBIR A CUBIERTA', act: function (G) {
      if (!flag('bateria')) { toast('¡Primero las chalanas! Si suben más piratas, nos llenan el barco.'); sfx('ui.back'); return; }
      go(G, 'escalaPopa', 'LA CUBIERTA DE POPA', 'EL ALCÁZAR ESTÁ AL FONDO'); } },
    { id: 'bajaPopa', at: 'escalaPopa', r: 14, label: 'BAJAR A LA BATERÍA', ok: function () { return !B.sink; }, act: function (G) { go(G, 'escalaCub', 'LA BATERÍA', ''); } },
    { id: 'jaula', x: 131, y: 81.2, r: 18, label: 'ABRIR LA JAULA', ok: function () { return !B.jaula; }, act: function (G) { openCage(G); } },
    { id: 'canonAlc', x: 162.5, y: 48.9, r: 18, label: 'CAÑÓN', ok: function () { return fighting() && !B.aim && !(B.reload.alc > 0); }, act: function (G) { startAim(G, 'alc'); } },
    { id: 'trepar', at: 'mayor', r: 20, label: 'TREPAR LA JARCIA', ok: function () { return !!flag('jefe'); }, act: function (G) { go(G, 'jarcia', 'LA JARCIA DEL PALO MAYOR', 'SUBE HASTA LA COFA'); } },
    { id: 'cofa', at: 'cofaBorde', r: 16, label: 'AGARRAR LA CUERDA', ok: function () { return !B.swing && !B.fall; }, act: function (G) { startSwing(G, 'cofa', 1); } }
  ];
  (function () { (W().CANONES || [112, 120, 128, 136, 144]).forEach(function (cc, i) { SPOTS.push({ id: 'canon' + i, x: cc + 0.5, y: 105.6, r: 16, label: 'CAÑÓN', ok: function () { return !B.aim && !(B.reload[i] > 0); }, act: function (G) { startAim(G, i); } }); }); })();
  function spotXY(s) { if (s.at) { var q = PL(s.at); return q ? { x: q.x, y: q.y } : null; } return { x: s.x * T, y: s.y * T }; }
  function busyMode() { return !!(B.swing || B.fall || B.aim || B.swim || B.ending); }
  function computeNear(G) {
    var p = G.player; B.near = null; if (!p || p.hp <= 0 || busyMode()) return;
    var V = M.vecinos, vn = null; try { vn = V && V.state ? V.state().near : null; } catch (e) { vn = null; }
    if (vn) return;
    var bd = 1e9;
    for (var i = 0; i < SPOTS.length; i++) {
      var s = SPOTS[i], q = spotXY(s); if (!q) continue;
      var d = dist(p.x, p.y, q.x, q.y); if (d > s.r || d >= bd) continue;
      if (s.ok && !s.ok(G)) continue;
      bd = d; B.near = s;
    }
  }
  function mask(In, codes, fn) { var op = In.pressed; In.pressed = function (c) { return codes.indexOf(c) >= 0 ? false : op.apply(this, arguments); }; try { return fn(); } finally { In.pressed = op; } }
  var eNow = false, spNow = false, dentro = false;
  function wrapArmas() {
    var A = ACH.armas; if (!A || typeof A.update !== 'function' || A.update._gnb) return;
    var origU = A.update, origC = A.context;
    A.update = function (G, dt) {
      var In = ACH.input, self = this, args = arguments;
      if (dentro) return origU.apply(this, arguments);   // envuelto dos veces: manda el de afuera (el de adentro borraba la tecla)
      eNow = false; spNow = false; dentro = true;
      try {
        if (G && G.state === 'playing' && G.player && G.player.hp > 0 && In && typeof In.pressed === 'function') {
          if (busyMode()) { B.near = null; eNow = In.pressed('KeyE'); spNow = In.pressed('Space'); return mask(In, ['KeyE', 'KeyF'], function () { return origU.apply(self, args); }); }
          computeNear(G);
          if (B.near && In.pressed('KeyE')) { var s = B.near; B.near = null; try { s.act(G); } catch (e) { console.warn('[ACHORADO gn] barco ' + s.id, e); } return mask(In, ['KeyE'], function () { return origU.apply(self, args); }); }
        } else B.near = null;
      } catch (e2) { if (!wrapArmas.warned) { wrapArmas.warned = true; console.warn('[ACHORADO gn] barco E', e2); } }
      finally { dentro = false; }
      return origU.apply(this, arguments);
    };
    for (var k in origU) if (Object.prototype.hasOwnProperty.call(origU, k) && k.charAt(0) === '_') A.update[k] = origU[k];
    A.update._gnb = true;
    if (typeof origC === 'function') {
      A.context = function () {
        if (B.swing) return { label: tr('SOLTARSE'), code: 'KeyE' };
        if (B.aim) return { label: tr('¡FUEGO!'), code: 'KeyE' };
        if (B.near) return { label: tr(B.near.label), code: 'KeyE' };
        return origC.apply(this, arguments);
      };
    }
  }

  /* =============================== La jaula del cocinero y la reja del alcázar =============================== */
  var cage = null;
  function ensureSolids() {
    var w = W(); if (!w.dynSolids) return;
    if (!cage || w.dynSolids.indexOf(cage) < 0) { cage = { x0: 131 * T - 13, y0: 79.4 * T, x1: 131 * T + 13, y1: 80.25 * T, off: false, gnJaula: true }; w.dynSolids.push(cage); }
    if (!B.reja || w.dynSolids.indexOf(B.reja) < 0) { B.reja = { x0: 155 * T, y0: 51 * T, x1: 156 * T, y1: 56 * T, off: false, jmGate: true, gnReja: true }; w.dynSolids.push(B.reja); }
  }
  function openCage(G) {
    if (B.jaula) return;
    B.jaula = true; flag('jaula', true); if (cage) cage.off = true;
    sfx('prop.break.cart', { x: 131 * T, y: 80 * T }); if (ACH.fx && ACH.fx.burst) { try { ACH.fx.burst(131 * T, 79 * T, '#c8c8d0', 8); } catch (e) { /* nada */ } }
    toast('¡Un guitarrazo al candado y la jaula se abrió!');
    setTimeout(function () { var V = M.vecinos; if (V && V.talk) V.talk('cocinerogn'); }, 350);
  }
  function updateReja(G) {
    var r = B.reja; if (!r) return;
    var p = G.player, near = dist(p.x, p.y, 155.5 * T, 53.5 * T) < 44;
    if (flag('llave') && !r.off && near) { r.off = true; flag('reja', true); sfx('door', { x: p.x, y: p.y }); toast('Abriste la reja del alcázar con la llave del cocinero.'); }
    else if (!flag('llave') && near && !r.off) hint('reja', 'La reja del alcázar tiene candado. ¿Quién tendrá la llave?');
    if (flag('reja') || flag('jefe')) r.off = true;
  }

  /* =============================== La cuerda =============================== */
  var SW = {
    tuto: { cx: 132 * T, y: 53 * T, amp: 44, per: 2.6, z0: 8, zk: 16, top: 110 },
    cofa: { cx: 187 * T, y: 74.4 * T, amp: 128, per: 2.8, z0: 12, zk: 20, top: 150 }
  };
  function startSwing(G, k, dir) {
    var p = G.player, c = SW[k];
    B.swing = { k: k, dir: dir, t: 0, c: c }; B.fall = null;
    p.x = c.cx - dir * c.amp; p.y = c.y;
    sfx('player.jump', { x: p.x, y: p.y });
    if (k === 'tuto') hint('tuto', 'Te columpias: suéltate con E cuando tu sombra esté sobre la cubierta del otro lado.');
    else hint('cofa', 'Suéltate con E cuando tu sombra caiga sobre la lancha de Don Olaya (marca verde).');
  }
  function swingPos(s) { var w = TAU / s.c.per, a = Math.cos(w * s.t); return { x: s.c.cx - s.dir * s.c.amp * a, vx: s.dir * s.c.amp * w * Math.sin(w * s.t), z: s.c.z0 + s.c.zk * Math.abs(a) }; }
  function boatX(ahead) { return 187 * T + 4.5 * T * Math.sin((B.olaya.t + (ahead || 0)) * 0.8); }
  function boatY() { return 74.4 * T + 3; }
  function overBoat(x, ahead) { return Math.abs(x - boatX(ahead)) < 22; }
  // dónde cae si se suelta ahora (la marca verde va ahí, no debajo de Alexander): sigue de largo con la velocidad del columpio, que se frena
  function fallDur(k) { return k === 'cofa' ? 0.55 : 0.35; }
  function landAhead(s) { var q = swingPos(s), d = fallDur(s.k); return { x: q.x + q.vx * (1 - Math.exp(-2.2 * d)) / 2.2, d: d }; }
  function updateSwing(G, dt) {
    var p = G.player, s = B.swing;
    if (s) {
      s.t += dt;
      var q = swingPos(s);
      p.x = q.x; p.y = s.c.y; p.z = q.z; p.stunT = Math.max(p.stunT || 0, 0.05); p.atkCD = Math.max(p.atkCD || 0, 0.2); p.dir = q.vx >= 0 ? 'right' : 'left';
      G.safeT = Math.max(G.safeT || 0, 0.1); G.safeHp = Math.max(G.safeHp || 0, p.hp);
      if (s.t > 0.25 && (eNow || spNow || B.relDbg)) { B.relDbg = false; B.fall = { k: s.k, x: q.x, vx: q.vx, z0: q.z, t: 0, dur: fallDur(s.k), y: s.c.y }; B.swing = null; sfx('ui.ok'); }
      return true;
    }
    var f = B.fall; if (!f) return false;
    f.t += dt; f.x += f.vx * dt; f.vx *= Math.exp(-2.2 * dt);
    p.x = f.x; p.y = f.y; p.z = Math.max(0, f.z0 * (1 - f.t / f.dur)); p.stunT = Math.max(p.stunT || 0, 0.05); p.atkCD = Math.max(p.atkCD || 0, 0.2);
    G.safeT = Math.max(G.safeT || 0, 0.1);
    if (f.t < f.dur) return true;
    B.fall = null; p.z = 0;
    land(G, f);
    return true;
  }
  function land(G, f) {
    var p = G.player, w = W(), ch = w.tileAt ? w.tileAt(Math.floor(f.x / T), Math.floor(f.y / T)) : 'd';
    if (f.k === 'tuto') {
      if (ch === 'd') {
        if (w.collideCircle && w.collideCircle(p.x, p.y, 5)) { for (var d = 2; d < 40; d += 2) { if (!w.collideCircle(p.x + d, p.y, 5)) { p.x += d; break; } if (!w.collideCircle(p.x - d, p.y, 5)) { p.x -= d; break; } } }
        sfx('player.land', { x: p.x, y: p.y });
        if (p.x > 133 * T && !flag('bocana')) { flag('bocana', true); toast('¡Cruzaste la bocana! Así se usa la cuerda: la vas a necesitar.'); }
        return;
      }
      // al hueco: la red de carga lo agarra y lo devuelve al borde (sin daño)
      splash(f.x, f.y, '#c8b48a');
      toast('¡Te agarró la red de carga! Prueba otra vez: suéltate antes.');
      var back = PL(f.x > 132 * T ? 'bocanaE' : 'bocanaO');
      if (back) { p.x = back.x; p.y = back.y; }
      G.safeT = Math.max(G.safeT || 0, 0.8); G.safeHp = p.hp;
      return;
    }
    // la cofa
    if (ch === 'C') { sfx('player.land', { x: p.x, y: p.y }); return; }
    if (overBoat(f.x) || overBoat(f.x, -0.1)) { winJump(G); return; }
    splash(f.x, f.y, '#e8f4f8'); sfx('splash', { x: f.x, y: f.y });
    toast('¡Al agua! Nada hasta la escalerilla del galeón y prueba otra vez.');
    B.swim = { t: 0, pending: true };
    setTimeout(function () {
      var GG = ACH.G, P = ACH.puertas; if (!GG || !B.swim || !B.swim.pending) return;
      var mid = function () { if (ACH.debug && ACH.debug.teleport) ACH.debug.teleport(SWIM.start.x, SWIM.start.y); else { GG.player.x = SWIM.start.x; GG.player.y = SWIM.start.y; } B.swim = { t: 0, placed: true }; };
      if (P && P.go && !P.active()) P.go(GG, { from: { x: GG.player.x, y: GG.player.y }, out: [0, 0], name: '¡AL AGUA!', sub: 'NADA HASTA LA ESCALERILLA', sfx: 'splash', onMid: mid });
      else mid();
    }, 500);
  }
  // nadar: el agua es sólida para caminar; aquí se mueve a mano dentro del mar al este de la popa, hasta la escalerilla del casco
  var SWIM = { x0: 173.6 * T, x1: 204.4 * T, y0: 44.4 * T, y1: 62.6 * T, ladder: { x: 173.6 * T, y: 56 * T }, start: { x: 183 * T, y: 58.5 * T } };
  function updateSwim(G, dt) {
    var s = B.swim; if (!s) return false;
    var p = G.player;
    if (s.pending) { p.stunT = Math.max(p.stunT || 0, 0.05); return true; }
    s.t += dt;
    var a = ACH.input && ACH.input.axis ? ACH.input.axis() : { x: 0, y: 0 }, l = Math.sqrt(a.x * a.x + a.y * a.y);
    p.atkCD = Math.max(p.atkCD || 0, 0.2);
    if (l > 0) { p.x = Math.max(SWIM.x0, Math.min(SWIM.x1, p.x + a.x / l * 58 * dt)); p.y = Math.max(SWIM.y0, Math.min(SWIM.y1, p.y + a.y / l * 58 * dt)); p.moving = true; p.dir = Math.abs(a.x) > Math.abs(a.y) ? (a.x < 0 ? 'left' : 'right') : (a.y < 0 ? 'up' : 'down'); p.animT = (p.animT || 0) + dt * 6; }
    G.safeT = Math.max(G.safeT || 0, 0.1); G.safeHp = Math.max(G.safeHp || 0, p.hp);
    if (dist(p.x, p.y, SWIM.ladder.x, SWIM.ladder.y) < 14 && !s.leaving) {
      s.leaving = true;
      go(G, 'cofa', 'LA COFA', '¡OTRA VEZ!', function () { B.swim = null; });
    }
    return true;
  }
  function splash(x, y, col) { B.splashes.push({ x: x, y: y, t: 0, col: col || '#e8f4f8' }); }
  // el salto final: cae en la lancha, Don Olaya arranca, y a la persecución (lancha.html)
  function winJump(G) {
    var p = G.player;
    B.ending = { t: 0, x: boatX(), talked: false };
    sfx('player.land', { x: p.x, y: p.y }); if (ACH.fx && ACH.fx.shake) { try { ACH.fx.shake(3, 0.2); } catch (e) { /* nada */ } }
    toast('¡Adentro! Don Olaya arranca el motor.');
    try { if (ACH.hab && ACH.hab.addXP) ACH.hab.addXP(60, true); } catch (e2) { /* nada */ }
  }
  function updateEnding(G, dt) {
    var e = B.ending; if (!e) return false;
    var p = G.player; e.t += dt;
    e.x += Math.min(160, 20 + e.t * 90) * dt;
    p.x = e.x; p.y = boatY() - 3; p.z = 0; p.stunT = Math.max(p.stunT || 0, 0.05); p.atkCD = Math.max(p.atkCD || 0, 0.2); p.dir = 'right';
    G.safeT = Math.max(G.safeT || 0, 0.2); G.safeHp = p.hp;
    if (e.t > 1.4 && !e.talked) {
      e.talked = true;
      var L = [
        { quien: 'olaya', nombre: 'DON OLAYA', cara: 'feliz', texto: '¡Agárrate, muchacho! ¡Esa lancha pirata va hacia el norte, pegadita a la costa!' },
        { quien: 'alexander', cara: 'serio', texto: 'Llevan las neveras con las muestras. ¡No se nos escapan!' },
        { quien: 'titina', cara: 'feliz', texto: '¡Gurú-gurú!' }
      ];
      var fin = function () { if (M.finish) M.finish({ salto: true }); };
      if (M.talk) M.talk(L, fin, { id: 'gn.salto' }); else fin();
    }
    return true;
  }

  /* =============================== Cañones =============================== */
  function cannonXY(k) { if (k === 'alc') return { x: 162.5 * T, y: 47.6 * T, base: Math.PI / 2, span: 1.3 }; var cc = (W().CANONES || [112, 120, 128, 136, 144])[k]; return { x: (cc + 0.5) * T, y: 107.6 * T, base: Math.PI / 2, span: 0.6 }; }
  function startAim(G, k) {
    var c = cannonXY(k); if (!c) return;
    B.aim = { k: k, t: 0, ang: c.base, c: c, dur: 1.0 * (dif().wind > 1 ? 1.2 : 1) };
    sfx('ui.ok'); hint('canon', 'Apunta con ←/→ (A/D). Sale solo al segundo, o antes con E o ESPACIO.');
  }
  function updateAim(G, dt) {
    var a = B.aim; if (!a) return false;
    var p = G.player; a.t += dt;
    p.stunT = Math.max(p.stunT || 0, 0.05); p.atkCD = Math.max(p.atkCD || 0, 0.25);
    var ax = ACH.input && ACH.input.axis ? ACH.input.axis().x : 0;
    a.ang = Math.max(a.c.base - a.c.span, Math.min(a.c.base + a.c.span, a.ang - ax * 1.6 * dt));
    if (a.k === 'alc' && !fighting()) { B.aim = null; return false; }
    if (a.t >= a.dur || (a.t > 0.2 && (eNow || spNow))) fire(G, a);
    return true;
  }
  function fire(G, a) {
    B.aim = null; B.reload[a.k] = 4;
    var sp = 260, c = a.c;
    B.balls.push({ x: c.x + Math.cos(a.ang) * 12, y: c.y + Math.sin(a.ang) * 8, vx: Math.cos(a.ang) * sp, vy: Math.sin(a.ang) * sp, t: 0, life: a.k === 'alc' ? 1.3 : 0.9, k: a.k, hit: {} });
    sfx('boss.shot', { x: c.x, y: c.y }); if (ACH.fx && ACH.fx.shake) { try { ACH.fx.shake(3, 0.18); } catch (e) { /* nada */ } }
    if (ACH.fx && ACH.fx.burst) { try { ACH.fx.burst(c.x + Math.cos(a.ang) * 14, c.y + Math.sin(a.ang) * 10 - 6, '#c8c8d0', 10); } catch (e2) { /* nada */ } }
  }
  function updateBalls(G, dt) {
    var Z = G.zombies || [];
    for (var k in B.reload) if (B.reload[k] > 0) B.reload[k] -= dt;
    for (var i = B.balls.length - 1; i >= 0; i--) {
      var b = B.balls[i]; b.t += dt; b.x += b.vx * dt; b.y += b.vy * dt;
      var gone = b.t > b.life;
      for (var j = 0; j < Z.length && !gone; j++) {
        var z = Z[j]; if (z.state === 'muerto' || b.hit[j] || z.boss) continue;
        if (dist(b.x, b.y, z.x, z.y - 8) < 13) { b.hit[j] = 1; try { ACH.ent.hitZombie(G, z, b.vx / 260, b.vy / 260, { dmg: 6, src: 'canon', knock: 30 }); } catch (e) { /* nada */ } }
      }
      if (!gone && b.k === 'alc' && M.jefe && M.jefe.canonazo) { try { if (M.jefe.canonazo(b.x, b.y)) gone = true; } catch (e2) { /* nada */ } }
      if (!gone && b.k !== 'alc' && B.chal) {
        for (var c = 0; c < B.chal.list.length; c++) {
          var ch = B.chal.list[c]; if (ch.dead) continue;
          if (Math.abs(b.x - ch.x) < 24 && Math.abs(b.y - ch.y) < 12) { sinkChalana(G, ch); gone = true; break; }
        }
      }
      if (!gone && b.k === 'alc') { var w = W(); if (w.isSolidTile && w.isSolidTile(Math.floor(b.x / T), Math.floor(b.y / T)) && b.t > 0.1) gone = true; }
      if (gone) { splash(b.x, b.y, b.k === 'alc' ? '#c8c0b0' : '#e8f4f8'); B.balls.splice(i, 1); }
    }
  }

  /* =============================== Las chalanas de abordaje (batería) =============================== */
  function chalActive(G) { var p = G.player; return !flag('bateria') && tramo(p.x, p.y) === 'bateria'; }
  function updateChalanas(G, dt) {
    if (!B.chal) B.chal = { list: [], sunk: 0, next: 2.5 };
    var C = B.chal, need = dif().chal;
    for (var i = C.list.length - 1; i >= 0; i--) {
      var ch = C.list[i]; ch.t += dt;
      if (ch.dead) { ch.dt += dt; if (ch.dt > 1.2) C.list.splice(i, 1); continue; }
      if (ch.st === 'rema') { var d = ch.tx - ch.x, s = Math.sign(d) * Math.min(Math.abs(d), 16 * dt); ch.x += s; ch.flip = d < 0; if (Math.abs(d) < 1) { ch.st = 'amarra'; ch.t = 0; } }
      else if (ch.st === 'amarra') {
        if (ch.t > 2.4 && !ch.unloaded) {
          ch.unloaded = true;
          var Z = M.zombis, n = 0; (G.zombies || []).forEach(function (z) { if (z.type === 'gn_abordaje' && z.state !== 'muerto') n++; });
          for (var k = 0; k < 2 && n < 6; k++, n++) { var z = Z && Z.spawn ? Z.spawn('gn_abordaje', ch.x + (k ? 12 : -12), 106 * T) : null; if (z) { z.state = 'perseguir'; z.lastX = G.player.x; z.lastY = G.player.y; } }
          sfx('zombie.idle', { x: ch.x, y: 106 * T }); hint('abordaje', '¡Suben por las troneras! Hunde las chalanas con los cañones (E).');
        }
        if (ch.t > 7) { ch.st = 'vuelta'; ch.t = 0; ch.tx = ch.x < 127 * T ? 104 * T : 150 * T; }
      } else if (ch.st === 'vuelta') { var d2 = ch.tx - ch.x; ch.x += Math.sign(d2) * 18 * dt; ch.flip = d2 < 0; if (Math.abs(d2) < 4) C.list.splice(i, 1); }
    }
    if (!chalActive(G)) return;
    C.next -= dt;
    if (C.next <= 0 && C.list.filter(function (c) { return !c.dead; }).length < 2) {
      C.next = rand(4.5, 6.5) / Math.max(0.7, dif().wind);
      var CAN = W().CANONES || [112, 120, 128, 136, 144], tx = (CAN[Math.floor(Math.random() * CAN.length)] + 0.5 + rand(-1.2, 1.2)) * T, left = tx > 127 * T;
      C.list.push({ x: (left ? 105 : 149) * T, y: 112.2 * T, tx: tx, st: 'rema', t: 0, flip: !left, dead: false, dt: 0, unloaded: false });
    }
    if (C.sunk >= need && !flag('bateria')) {
      flag('bateria', true); sfx('checkpoint', { x: G.player.x, y: G.player.y });
      toast('¡Hundiste las chalanas! Sube a cubierta por la escala del fondo (al este).');
      try { if (ACH.hab && ACH.hab.addXP) ACH.hab.addXP(30, true); } catch (e) { /* nada */ }
    }
  }
  function sinkChalana(G, ch) {
    ch.dead = true; ch.dt = 0; B.chal.sunk++;
    sfx('prop.break.cart', { x: ch.x, y: ch.y }); splash(ch.x, ch.y, '#e8f4f8'); splash(ch.x + 10, ch.y + 2, '#c8b48a');
    if (ACH.fx && ACH.fx.text) { try { ACH.fx.text(ch.x, ch.y - 20, '¡A PIQUE! ' + B.chal.sunk + '/' + dif().chal, '#ffe500'); } catch (e) { /* nada */ } }
  }

  /* =============================== Hundimiento =============================== */
  function hundir() {
    if (B.sink) return B.sink;
    B.sink = { t: 0, total: dif().sink };
    B.fires.length = 0;
    var spots = [[110, 50], [112, 57], [117, 48], [124, 55], [126, 60], [116, 60], [136, 47], [141, 50], [147, 60], [151, 47], [158, 48], [160, 60], [166, 58], [169, 47], [131, 52], [108, 53]];
    spots.forEach(function (q, i) { B.fires.push({ x: q[0] * T, y: q[1] * T, t: rand(0, 1), on: i < 9 ? 0 : 6 + i * 3 }); });
    return B.sink;
  }
  function updateSink(G, dt) {
    var S = B.sink; if (!S) return;
    var p = G.player, t = tramo(p.x, p.y);
    if (!B.swim && !B.ending && !(ACH.puertas && ACH.puertas.active && ACH.puertas.active())) S.t += dt;
    B.fires.forEach(function (f) {
      f.t += dt; if (S.t < f.on) return;
      if (onShip(t) && p.hp > 0 && !(p.z > 4) && Math.abs(p.x - f.x) < 10 && Math.abs(p.y - f.y) < 7) { if (!(f.cd > 0)) { f.cd = 0.8; hurtP(G, 4, f.x, f.y, 18, 'fuego'); hint('fuego', '¡Quema! Esquiva el fuego de la cubierta.'); } }
      if (f.cd > 0) f.cd -= dt;
    });
    if (S.t >= S.total && !B.ending) {
      S.t = 0;
      toast('¡El galeón se fue a pique! Don Olaya te sacó del agua: otra vez desde la jarcia.');
      B.swing = null; B.fall = null; B.swim = null; p.z = 0;
      go(G, 'jarcia', 'LA JARCIA', '¡APÚRATE, CAUSA!');
    }
  }
  function huida(x, y) { B.huida = { x: x || 175 * T, y: y || 52 * T, t: 0 }; return B.huida; }

  /* =============================== Pájaros (gaviotas y pelícanos) =============================== */
  function buildAves() {
    B.aves = [];
    for (var i = 0; i < 5; i++) B.aves.push({ k: 'gaviota', x: rand(10, 180) * T, y: rand(36, 62) * T, vx: rand(18, 32) * (Math.random() < 0.5 ? -1 : 1), ph: rand(0, 6) });
    for (i = 0; i < 4; i++) B.aves.push({ k: 'pelicano', x: (40 + i * 2.2) * T, y: (52 + i * 0.6) * T, vx: 26, ph: i * 0.7 });   // en fila rasante
  }
  function updateAves(dt) {
    B.aves.forEach(function (a) { a.x += a.vx * dt; a.ph += dt * (a.k === 'gaviota' ? 6 : 2.5); var WW = W().W || 3136; if (a.x > WW + 40) a.x = -40; if (a.x < -40) a.x = WW + 40; });
  }

  /* =============================== Actualización =============================== */
  function update(G, dt) {
    var p = G.player; if (!p) return;
    B.olaya.t += dt;
    ensureSolids(); updateRock(G, dt); updateBarrels(G, dt); updateReja(G); updateAves(dt);
    if (B.jaula && cage) cage.off = true;
    var t = tramo(p.x, p.y);
    // la bodega: agua que sube desde que entras (cosmética, frena un poco)
    if (t === 'bodega') B.water = Math.min(1, B.water + dt / 120);
    // la jarcia: sin guitarra
    if ((t === 'jarcia' || t === 'cofa') && !B.swing && !B.fall) { p.atkCD = Math.max(p.atkCD || 0, 0.15); hint('jarcia', 'En la jarcia no hay espacio para la guitarra: sube con cuidado (la resortera sí sirve).'); }
    // asomarse por la baranda del malecón: la cámara baja un poco
    var want = (t === 'malecon' && p.y > 29.6 * T) ? -56 : 0; B.camUp += (want - B.camUp) * Math.min(1, dt * 3); W().camUp = Math.round(B.camUp);
    updateEnding(G, dt) || updateSwim(G, dt) || updateSwing(G, dt) || updateAim(G, dt);
    updateBalls(G, dt); updateChalanas(G, dt); updateSink(G, dt);
    if (B.huida) { B.huida.t += dt; B.huida.x += Math.min(120, 20 + B.huida.t * 40) * dt; B.huida.y -= Math.max(0, B.huida.t - 1.5) * 12 * dt; if (B.huida.t > 14) B.huida = null; }
    for (var i = B.splashes.length - 1; i >= 0; i--) { B.splashes[i].t += dt; if (B.splashes[i].t > 0.7) B.splashes.splice(i, 1); }
  }

  /* =============================== Dibujo =============================== */
  function drawables(G, out) {
    var p = G.player, i;
    // la sombra del vaivén: el agua y la bodega (debajo de todo)
    if (B.water > 0.02 && inView(G, 127 * T, 80 * T, 400)) out.push({ y: -1e5 + 74 * T, x: 127 * T, draw: function (g, cx, cy) {
      var x0 = Math.round(105 * T - cx), y0 = Math.round(75 * T - cy), w = 44 * T, h = 11 * T, lv = Math.round(h * (1 - 0.5 * B.water));
      g.fillStyle = 'rgba(52,96,118,' + (0.18 + 0.22 * B.water).toFixed(3) + ')'; g.fillRect(x0, y0 + h - lv, w, lv);
      g.fillStyle = 'rgba(160,210,220,.35)'; for (var k = 0; k < 14; k++) { var xx = x0 + ((k * 97 + Math.floor(B.t * 20)) % w), yy = y0 + h - lv + ((k * 53) % Math.max(1, lv)); g.fillRect(xx, yy, 5, 1); }
    } });
    // la lancha de Don Olaya bajo la cofa (desde que se pelea con los jefes) y la de los jefes huyendo
    if (flag('jefe') && inView(G, boatX(), boatY(), 120)) out.push({ y: boatY() - 6, x: boatX(), draw: function (g, cx, cy) {
      var x = B.ending ? B.ending.x : boatX(), y = boatY(), s = spr('lancha');
      g.fillStyle = 'rgba(232,244,248,.5)'; g.fillRect(Math.round(x - cx) - 40, Math.round(y - cy) + 2, 10, 2); g.fillRect(Math.round(x - cx) - 52, Math.round(y - cy) + 4, 8, 1);
      blit(g, s, x - cx, y - cy, false);
      if (!B.ending) { g.fillStyle = '#1c1a22'; g.fillRect(Math.round(x - cx) + 8, Math.round(y - cy) - 24, 6, 12); g.fillStyle = '#e8602a'; g.fillRect(Math.round(x - cx) + 9, Math.round(y - cy) - 23, 4, 6); g.fillStyle = '#9a6444'; g.fillRect(Math.round(x - cx) + 9, Math.round(y - cy) - 28, 4, 4); g.fillStyle = '#2a62d0'; g.fillRect(Math.round(x - cx) + 8, Math.round(y - cy) - 29, 6, 2); }
    } });
    if (B.huida && inView(G, B.huida.x, B.huida.y, 120)) out.push({ y: B.huida.y, x: B.huida.x, draw: function (g, cx, cy) { blit(g, spr('lanchaPirata'), B.huida.x - cx, B.huida.y - cy, false); g.fillStyle = 'rgba(232,244,248,.6)'; g.fillRect(Math.round(B.huida.x - cx) - 46, Math.round(B.huida.y - cy) + 2, 14, 2); } });
    // barriles
    B.barrels.forEach(function (b) { if (!inView(G, b.x, b.y)) return; out.push({ y: b.y, x: b.x, draw: function (g, cx, cy) { var s = spr('barril'); g.fillStyle = 'rgba(20,12,24,.3)'; g.beginPath(); g.ellipse(Math.round(b.x - cx), Math.round(b.y - cy), 8, 3, 0, 0, TAU); g.fill(); blit(g, s, b.x - cx, b.y - cy + Math.round(Math.sin(B.t * 3 + b.x) * 0.6), false); } }); });
    // la jaula del cocinero (delante de él)
    if (inView(G, 131 * T, 80 * T)) out.push({ y: 80.3 * T, x: 131 * T, draw: function (g, cx, cy) { blit(g, spr('jaula', B.jaula ? 1 : 0), 131 * T - cx, 80.3 * T - cy, false); } });
    // la reja del alcázar
    if (B.reja && !B.reja.off && inView(G, 155.5 * T, 53 * T)) out.push({ y: 56 * T, x: 155.5 * T, draw: function (g, cx, cy) {
      var x0 = Math.round(155 * T - cx), y0 = Math.round(51 * T - cy);
      g.fillStyle = '#1c1a22'; g.fillRect(x0 + 2, y0 - 22, 12, 5 * T + 22);
      g.fillStyle = '#5a5a66'; for (var yy = y0 - 20; yy < y0 + 5 * T; yy += 6) g.fillRect(x0 + 3, yy, 10, 2);
      g.fillStyle = '#3a3a44'; g.fillRect(x0 + 6, y0 - 22, 4, 5 * T + 22);
      g.fillStyle = '#c8a040'; g.fillRect(x0 + 4, y0 + 34, 8, 7); g.fillStyle = '#1c1a22'; g.fillRect(x0 + 7, y0 + 37, 2, 2);
    } });
    // chalanas
    if (B.chal) B.chal.list.forEach(function (ch) { if (!inView(G, ch.x, ch.y, 60)) return; out.push({ y: ch.y, x: ch.x, draw: function (g, cx, cy) {
      var a = ch.dead ? Math.max(0, 1 - ch.dt) : Math.min(1, ch.t / 0.6 + (ch.st !== 'rema' ? 1 : 0)), sink = ch.dead ? ch.dt * 10 : 0;
      g.save(); g.beginPath(); g.rect(Math.round(ch.x - cx) - 30, Math.round(ch.y - cy) - 40, 60, 46 - sink); g.clip();
      blit(g, spr('chalana'), ch.x - cx, ch.y - cy + sink, ch.flip, a);
      if (!ch.unloaded && !ch.dead) { for (var k = 0; k < 2; k++) { var hx = Math.round(ch.x - cx) - 8 + k * 14, hy = Math.round(ch.y - cy) - 14; g.fillStyle = '#1c1a22'; g.fillRect(hx - 1, hy - 1, 8, 9); g.fillStyle = '#86a67a'; g.fillRect(hx, hy, 6, 7); g.fillStyle = '#c8402c'; g.fillRect(hx, hy, 6, 2); } }
      g.restore();
    } }); });
    // fuego del hundimiento
    if (B.sink) B.fires.forEach(function (f) { if (B.sink.t < f.on || !inView(G, f.x, f.y)) return; out.push({ y: f.y, x: f.x, draw: function (g, cx, cy) { var s = spr('fuego', Math.floor(f.t * 9) & 3); g.globalAlpha = 0.35; g.fillStyle = '#ff8a3a'; g.beginPath(); g.ellipse(Math.round(f.x - cx), Math.round(f.y - cy), 14, 6, 0, 0, TAU); g.fill(); g.globalAlpha = 1; blit(g, s, f.x - cx, f.y - cy, f.t % 2 > 1); } }); });
    // nadando: el agua tapa a Alexander hasta el pecho
    if (B.swim && B.swim.placed && p) out.push({ y: p.y + 0.5, x: p.x, draw: function (g, cx, cy) {
      var x = Math.round(p.x - cx), y = Math.round(p.y - cy), w = Math.sin(B.t * 5) * 1.5;
      g.fillStyle = '#3f6e78'; g.fillRect(x - 12, y - 13, 24, 17); g.fillStyle = '#e8f4f8'; g.fillRect(x - 10 + Math.round(w), y - 14, 20, 2); g.fillStyle = '#9ac0c4'; g.fillRect(x - 13, y - 10, 3, 1); g.fillRect(x + 10, y - 9, 3, 1);
    } });
    if (B.swim && B.swim.placed && inView(G, SWIM.ladder.x, SWIM.ladder.y, 60)) out.push({ y: SWIM.ladder.y - 1, x: SWIM.ladder.x, draw: function (g, cx, cy) {
      var x = Math.round(SWIM.ladder.x - cx) - 4, y = Math.round(SWIM.ladder.y - cy) - 30;
      g.fillStyle = '#1c1a22'; g.fillRect(x - 1, y, 10, 34); g.fillStyle = '#c8b48a'; g.fillRect(x, y, 1, 33); g.fillRect(x + 7, y, 1, 33); for (var k = 2; k < 33; k += 5) g.fillRect(x, y + k, 8, 1);
      if (Math.floor(B.t * 3) % 2) { g.fillStyle = '#1fe07a'; g.fillRect(x + 1, y - 6, 6, 3); }
    } });
    // marca de suelta (sombra verde sobre la lancha, o sobre la cubierta en la bocana)
    if (B.swing && p) out.push({ y: -1e5 + p.y, x: p.x, draw: function (g, cx, cy) {
      if (!B.swing) return;
      var la = landAhead(B.swing), lx = la.x;
      var ok = B.swing.k === 'cofa' ? overBoat(lx, la.d) : (W().tileAt && W().tileAt(Math.floor(lx / T), Math.floor(p.y / T)) === 'd' && (B.swing.dir > 0 ? lx > 133 * T : lx < 131 * T));
      g.fillStyle = 'rgba(20,12,24,.3)'; g.beginPath(); g.ellipse(Math.round(p.x - cx), Math.round(p.y - cy), 6, 2, 0, 0, TAU); g.fill();
      g.strokeStyle = ok ? '#1fe07a' : 'rgba(243,239,226,.7)'; g.lineWidth = 2; g.beginPath(); g.ellipse(Math.round(lx - cx), Math.round(p.y - cy), ok ? 12 : 9, ok ? 5 : 4, 0, 0, TAU); g.stroke(); g.lineWidth = 1;
    } });
    // la cuerda (desde la verga, arriba, hasta las manos)
    var rp = B.swing ? { x: p.x, y: p.y, z: p.z } : null;
    if (rp) out.push({ y: p.y + 0.4, x: p.x, draw: function (g, cx, cy) {
      var c = B.swing ? B.swing.c : null; if (!c) return;
      g.strokeStyle = '#1c1a22'; g.lineWidth = 3; g.beginPath(); g.moveTo(Math.round(c.cx - cx), Math.round(c.y - cy - c.top)); g.lineTo(Math.round(p.x - cx), Math.round(p.y - cy - (p.z || 0) - 22)); g.stroke();
      g.strokeStyle = '#c8b48a'; g.lineWidth = 1; g.stroke();
    } });
    // la cuerda quieta en la bocana y en la cofa (para que se vea dónde agarrarla)
    [['bocanaO', 'tuto', 1], ['cofaBorde', 'cofa', 1]].forEach(function (q) {
      var c = SW[q[1]], hx = c.cx - c.amp, hy = c.y; if (B.swing || !inView(G, hx, hy)) return;
      if (q[1] === 'cofa' && !flag('jefe')) return;
      out.push({ y: hy - 1, x: hx, draw: function (g, cx, cy) { var sw = Math.sin(B.t * 1.5) * 3; g.strokeStyle = '#1c1a22'; g.lineWidth = 3; g.beginPath(); g.moveTo(Math.round(c.cx - cx), Math.round(hy - cy - c.top)); g.lineTo(Math.round(hx - cx + sw), Math.round(hy - cy - 26)); g.stroke(); g.strokeStyle = '#c8b48a'; g.lineWidth = 1; g.stroke(); g.fillStyle = '#8a6a4a'; g.fillRect(Math.round(hx - cx + sw) - 2, Math.round(hy - cy) - 28, 4, 4); } });
    });
    for (i = 0; i < B.balls.length; i++) (function (b) { out.push({ y: b.y + 20, x: b.x, draw: function (g, cx, cy) { var x = Math.round(b.x - cx), y = Math.round(b.y - cy) - 10; g.fillStyle = 'rgba(20,12,24,.3)'; g.fillRect(x - 3, y + 10, 6, 2); g.fillStyle = '#1c1a22'; g.fillRect(x - 4, y - 3, 8, 7); g.fillStyle = '#3a3a44'; g.fillRect(x - 3, y - 2, 6, 5); g.fillStyle = '#7a7a86'; g.fillRect(x - 2, y - 2, 2, 1); } }); })(B.balls[i]);
  }
  function drawTop(g, G, cx, cy) {
    var p = G.player, V = VIEW(), t = p ? tramo(p.x, p.y) : '';
    // salpicones
    B.splashes.forEach(function (s) { var k = s.t / 0.7; g.globalAlpha = 1 - k; g.strokeStyle = s.col; g.lineWidth = 2; g.beginPath(); g.ellipse(Math.round(s.x - cx), Math.round(s.y - cy), 6 + 16 * k, 3 + 7 * k, 0, 0, TAU); g.stroke(); g.fillStyle = s.col; for (var i = 0; i < 5; i++) g.fillRect(Math.round(s.x - cx + Math.cos(i * 1.3) * 10 * k), Math.round(s.y - cy - 14 * k * (1 - k) * 4 - i), 2, 2); g.globalAlpha = 1; g.lineWidth = 1; });
    // el aviso del cañón: la línea por donde sale
    if (B.aim) {
      var a = B.aim, c = a.c, k2 = a.t / a.dur;
      g.globalAlpha = 0.5 + 0.4 * (Math.floor(a.t * 10) % 2); g.strokeStyle = '#ffe500'; g.lineWidth = 2; g.setLineDash([4, 4]);
      g.beginPath(); g.moveTo(Math.round(c.x - cx), Math.round(c.y - cy)); g.lineTo(Math.round(c.x - cx + Math.cos(a.ang) * 150), Math.round(c.y - cy + Math.sin(a.ang) * 150)); g.stroke(); g.setLineDash([]);
      g.globalAlpha = 1; g.fillStyle = '#131015'; g.fillRect(Math.round(c.x - cx) - 15, Math.round(c.y - cy) - 34, 30, 4); g.fillStyle = '#ff2e88'; g.fillRect(Math.round(c.x - cx) - 14, Math.round(c.y - cy) - 33, Math.round(28 * Math.min(1, k2)), 2);
      g.lineWidth = 1;
    }
    // la bodega oscura: solo se ve lo que alumbran el farol de Alexander y los faroles colgados
    if (t === 'bodega') drawDark(g, G, cx, cy, V);
    // gaviotas y pelícanos (por encima, sobre la bahía)
    if (t !== 'bodega' && t !== 'bateria') B.aves.forEach(function (a) {
      var x = Math.round(a.x - cx), y = Math.round(a.y - cy - 60); if (x < -20 || x > V.w + 20 || y < -20 || y > V.h + 20) return;
      var f = Math.sin(a.ph) > 0 ? 1 : 0, d = a.vx < 0 ? -1 : 1;
      if (a.k === 'gaviota') { g.fillStyle = '#f3efe2'; g.fillRect(x - 1, y, 3, 2); g.fillStyle = '#1c1a22'; g.fillRect(x - 5, y - f, 4, 1); g.fillRect(x + 2, y - f, 4, 1); g.fillStyle = '#e8c22a'; g.fillRect(x + d * 2, y + 1, 1, 1); }
      else { g.fillStyle = '#5a5250'; g.fillRect(x - 4, y, 9, 3); g.fillRect(x - 8, y - f, 5, 1); g.fillRect(x + 4, y - f, 5, 1); g.fillStyle = '#d8c89a'; g.fillRect(x + d * 4, y - 1, 3, 2); g.fillStyle = '#e8a040'; g.fillRect(x + d * 6, y, 4, 1); }
    });
  }
  var darkC = null;
  function drawDark(g, G, cx, cy, V) {
    if (!darkC || darkC.width !== V.w || darkC.height !== V.h) { darkC = document.createElement('canvas'); darkC.width = V.w; darkC.height = V.h; }
    var d = darkC.getContext('2d'), p = G.player;
    d.globalCompositeOperation = 'source-over'; d.clearRect(0, 0, V.w, V.h); d.fillStyle = 'rgba(6,5,12,.82)'; d.fillRect(0, 0, V.w, V.h);
    d.globalCompositeOperation = 'destination-out';
    function hole(x, y, r) { var gr = d.createRadialGradient(x, y, r * 0.25, x, y, r); gr.addColorStop(0, 'rgba(0,0,0,1)'); gr.addColorStop(1, 'rgba(0,0,0,0)'); d.fillStyle = gr; d.beginPath(); d.arc(x, y, r, 0, TAU); d.fill(); }
    hole(p.x - cx, p.y - cy - 12, 78 + Math.sin(B.t * 7) * 2);
    [[118, 75.6], [134, 75.6], [146, 75.6], [131, 79]].forEach(function (q) { hole(q[0] * T - cx, q[1] * T - cy - 6, 46 + Math.sin(B.t * 5 + q[0]) * 2); });
    d.globalCompositeOperation = 'source-over';
    g.drawImage(darkC, 0, 0);
  }
  var PROMPTS = {};
  function promptPx(label) {
    var L = lang(), key = L + '|' + label; if (PROMPTS[key] !== undefined) return PROMPTS[key];
    var X = ACH.px, res = null, s = String(tr(label)).toUpperCase();
    try {
      if (L === 'es' && X && X.G && X.text && X.measure) {
        var w0 = X.measure('E ', 'a5'), w = X.measure('E ' + s, 'a5') + 6, pg = new X.G(w, 12);
        X.text(pg, 'E', 3, 4, { font: 'a5', ink: '#ffe500' }); X.text(pg, s, 3 + w0, 4, { font: 'a5', ink: '#f2f2f2' });
        res = pg.toCanvas();
      } else {
        var c = document.createElement('canvas'), g = c.getContext('2d'); g.font = '9px sans-serif'; var ww = Math.ceil(g.measureText('E ' + s).width) + 8;
        c.width = ww; c.height = 12; g.font = '9px sans-serif'; g.textBaseline = 'middle'; g.fillStyle = '#ffe500'; g.fillText('E', 3, 6.5); g.fillStyle = '#f2f2f2'; g.fillText(s, 3 + g.measureText('E ').width, 6.5);
        res = c;
      }
    } catch (e) { res = null; }
    PROMPTS[key] = res; return res;
  }
  function label(g, x, y, s, col) { var pc = promptPx(s); if (!pc) return; g.globalAlpha = 0.85; g.fillStyle = '#131015'; g.fillRect(Math.round(x - pc.width / 2), Math.round(y) - 6, pc.width, 12); g.globalAlpha = 1; g.fillStyle = col || '#3ad6ff'; g.fillRect(Math.round(x - pc.width / 2), Math.round(y) + 6, pc.width, 1); g.drawImage(pc, Math.round(x - pc.width / 2), Math.round(y) - 6); }
  var timerC = { s: null, c: null };
  function drawTop2(g, G, cx, cy) {
    var touch = ACH.touch && ACH.touch.on, p = G.player, V = VIEW();
    if (G.state === 'playing' && !touch) {
      if (B.near) { var q = spotXY(B.near); if (q) label(g, q.x - cx, q.y - cy - 46, B.near.label); }
      if (B.swing) label(g, p.x - cx, p.y - cy - (p.z || 0) - 50, 'SOLTARSE', '#1fe07a');
      if (B.aim) label(g, p.x - cx, p.y - cy - 50, '¡FUEGO!', '#ff2e88');
    }
    // el reloj del hundimiento
    if (B.sink && !B.ending && (G.state === 'playing' || G.state === 'paused')) {
      var left = Math.max(0, Math.ceil(B.sink.total - B.sink.t)), s = tr('¡SE HUNDE!') + ' ' + Math.floor(left / 60) + ':' + ('0' + (left % 60)).slice(-2);
      g.font = '10px Silkscreen, monospace'; g.textAlign = 'center'; g.textBaseline = 'top';
      var w = Math.ceil(g.measureText(s).width) + 14, x = V.w / 2, y = 22, warn = left < 30 && Math.floor(B.t * 4) % 2;
      g.fillStyle = '#131015'; g.fillRect(Math.round(x - w / 2), y, w, 14); g.fillStyle = warn ? '#ff2e3a' : '#ff8a3a'; g.fillRect(Math.round(x - w / 2), y + 14, w, 2);
      g.fillStyle = warn ? '#ff2e3a' : '#ffe500'; g.fillText(s, Math.round(x), y + 2);
      g.textAlign = 'start'; g.textBaseline = 'alphabetic';
    }
  }

  /* =============================== Sistema =============================== */
  function resetAll(G) {
    B.t = 0; B.swing = null; B.fall = null; B.aim = null; B.swim = null; B.balls.length = 0; B.chal = null; B.splashes.length = 0; B.ending = null; B.huida = null;
    B.sink = null; B.fires.length = 0; B.water = 0; B.reload = {}; B.hints = {}; B.near = null; B.camUp = 0;
    B.jaula = !!flag('jaula'); buildBarrels(); buildAves();
    // sacar las viejas de la lista antes de olvidarlas: una reja huérfana quedaba cerrada para siempre, invisible, y no se podía llegar a los jefes
    var ds = W().dynSolids || []; for (var i = ds.length - 1; i >= 0; i--) if (ds[i] && (ds[i].gnReja || ds[i].gnJaula)) ds.splice(i, 1);
    cage = null; B.reja = null; ensureSolids();
    if (B.jaula && cage) cage.off = true;
    if (flag('reja') || flag('jefe')) B.reja.off = true;
    if (flag('jefe') && !flag('ganado')) hundir();
  }
  M.register({
    name: 'barco',
    reset: function (G) { try { wrapArmas(); resetAll(G); } catch (e) { console.warn('[ACHORADO gn] barco.reset', e); } },
    onRespawn: function (G) {
      B.swing = null; B.fall = null; B.aim = null; B.swim = null; B.balls.length = 0; if (G && G.player) G.player.z = 0;
      if (B.sink) B.sink.t = 0;
      if (B.chal) { B.chal.list.length = 0; B.chal.next = 2.5; }
    },
    update: update,
    speedMul: function (G) { var p = G.player, t = p ? tramo(p.x, p.y) : ''; return (t === 'jarcia' || t === 'cofa') ? 0.72 : (t === 'bodega' && B.water > 0.3) ? 0.85 : 1; },
    mood: function () { return B.sink && !B.ending ? { m: 'horde' } : null; },
    onWin: function () { applyTilt(0); },
    drawables: drawables, drawTop: drawTop, drawTop2: drawTop2
  });
  M.on('skip', function (what) {
    if (what === 'jefe') { B.jaula = true; if (cage) cage.off = true; flag('jaula', true); flag('reja', true); if (B.reja) B.reja.off = true; }
    if (what === 'jarcia' || what === 'cofa' || what === 'final') { B.jaula = true; flag('jaula', true); flag('reja', true); if (B.reja) B.reja.off = true; hundir(); }
  });
  M.on('tp', function () { B.swing = null; B.fall = null; B.aim = null; B.swim = null; var G = ACH.G; if (G && G.player) G.player.z = 0; });
  window.addEventListener('pagehide', function () { applyTilt(0); });

  // rumbo.js: escotillas y escalas con su foco (abierta / trabada y por qué)
  var PASOS = { escotilla: ['bodega', 'A LA BODEGA'], subeBodega: ['escotilla', 'A CUBIERTA', 'bateria', 'Trabada: sal por la batería'], bajaBateria: ['bateria', 'A LA BATERÍA'], subeBodega2: ['escalaBat', 'A LA BODEGA'], subeCubierta: ['escalaPopa', 'A CUBIERTA', 'bateria', 'Primero hunde las chalanas'], bajaPopa: ['escalaCub', 'A LA BATERÍA'], trepar: ['jarcia', 'LA JARCIA', 'jefe', 'Primero, los jefes'], escalerilla: ['punta', 'AL MUELLE'] };
  function puertas(G) { var o = []; SPOTS.forEach(function (s) { var d = PASOS[s.id], q = d && spotXY(s); if (!q) return; var ok = (!d[2] || !!flag(d[2])) && !(s.id !== 'trepar' && s.ok && !s.ok(G)); o.push({ x: q.x, y: q.y, open: ok, label: d[1], why: d[3] || 'El galeón se hunde', to: PL(d[0]) }); }); return o; }
  M.barco = {
    puertas: puertas,
    state: function () {
      return { tilt: +B.tilt.toFixed(2), css: B.cssTilt, swing: B.swing ? { k: B.swing.k, t: +B.swing.t.toFixed(2) } : null, fall: !!B.fall, aim: B.aim ? B.aim.k : null, swim: !!B.swim,
        chalanas: B.chal ? { activas: B.chal.list.filter(function (c) { return !c.dead; }).length, hundidas: B.chal.sunk, meta: dif().chal } : null,
        jaula: B.jaula, reja: B.reja ? !B.reja.off : null, sink: B.sink ? { t: Math.round(B.sink.t), total: B.sink.total } : null, ending: !!B.ending,
        water: +B.water.toFixed(2), near: B.near ? B.near.id : null, barriles: B.barrels.length, lancha: Math.round(boatX()), cae: B.swing ? Math.round(landAhead(B.swing).x) : null, caeOk: B.swing ? (B.swing.k === 'cofa' ? overBoat(landAhead(B.swing).x, fallDur('cofa')) : null) : null };
    },
    ferry: function () { var G = ACH.G; if (!G) return false; return go(G, 'abordaje', 'EL GALEÓN', 'LA PANZA DE BURRO', function () { flag('abordo', true); hint('abordo', '¡A bordo! Cruza la bocana con la cuerda del palo mayor.'); }); },
    hundir: hundir, huida: huida, jaulaAbierta: function () { return B.jaula; }, spots: function () { return SPOTS.map(function (s) { return s.id; }); }
  };
  ACH.debug = ACH.debug || {};
  var DB = ACH.debug.gn = ACH.debug.gn || {};
  DB.barco = {
    state: M.barco.state,
    use: function (id) { var G = ACH.G; for (var i = 0; i < SPOTS.length; i++) if (SPOTS[i].id === id) { SPOTS[i].act(G); return M.barco.state(); } return { error: 'spot?', id: id }; },
    swing: function (k) { var G = ACH.G; if (!G) return null; if (M.ensurePlaying) M.ensurePlaying(); var q = PL(k === 'cofa' ? 'cofaBorde' : 'bocanaO'); if (ACH.debug.teleport) ACH.debug.teleport(q.x, q.y); startSwing(G, k === 'cofa' ? 'cofa' : 'tuto', 1); return M.barco.state(); },
    release: function () { B.relDbg = true; return true; },
    land: function (ok) { var G = ACH.G; if (!G) return null; if (ok) { winJump(G); return 'salto'; } land(G, { k: 'cofa', x: boatX() + 80, y: 74.4 * T }); return 'agua'; },
    aim: function (i) { var G = ACH.G; startAim(G, i === undefined ? 0 : i); return M.barco.state(); },
    sinkAll: function () { if (!B.chal) B.chal = { list: [], sunk: 0, next: 9 }; B.chal.sunk = dif().chal; return M.barco.state(); },
    hundir: function () { hundir(); return M.barco.state(); },
    time: function (s) { if (B.sink) B.sink.t = Math.max(0, B.sink.total - (+s || 5)); return M.barco.state(); },
    tilt: function () { return { tilt: B.tilt, css: B.cssTilt, reduced: reduced() }; }
  };
})();
