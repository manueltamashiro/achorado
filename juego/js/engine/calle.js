/* ACHORADO — js/engine/calle.js → ACH.calle: la vida de la calle (MOVIMIENTO.md «La vida de la calle»).
   GENTE QUE PASA   sobrevivientes que cruzan la cuadra: caminan, se paran a mirar, saludan, te abren paso; si hay un zombi cerca salen corriendo.
   ESCENAS          dos o tres que conversan, alguien que barre, una pichanga (la pelota es de verdad: patéala; cinco toques seguidos = XP).
   PALOMAS          una bandada que picotea y camina; si pasas corriendo (o hay bulla) levanta vuelo, da la vuelta y baja en otro lado.
   Es ambiente: no chocan, no se les pega, los zombis no los miran y no se guardan. Con un jefe, en la Negrura o en la tocada no hay nadie.
   Cuesta poco: nadie vive a más de P.lejos px; en el celular son la mitad. ?calle=0 lo apaga.
   API: ACH.calle = { update(G, dt), S, P, limpia() } */
(function () {
  'use strict';
  var ACH = window.ACH = window.ACH || {};
  // un elenco fijo (no uno distinto por persona): cada cuerpo se esculpe una sola vez. También lo usa transito.js
  var LOOK = [
    { H: 27, skin: '#a8724e', hair: { s: 'corto', c: '#1c1a22' }, top: '#5f7a4a', slv: 'short', bot: '#3a4258', shoe: '#2a2624' },
    { H: 25, skin: '#c08a62', hair: { s: 'largo', c: '#2a1c18' }, top: '#a8443a', slv: 'long', bot: '#2f3446', shoe: '#5a4430' },
    { H: 26, skin: '#8f5f42', hair: { s: 'cana', c: '#b8b2a8' }, top: '#d8cfb8', slv: 'short', bot: '#5a4c3c', shoe: '#2a2624', hat: { k: 'gorra', c: '#3a4a5a' }, mustache: true },
    { H: 25, skin: '#b57e5a', hair: { s: 'trenzas', c: '#1c1a22' }, top: '#d8a848', slv: 'long', bot: '#3a3040', skirt: { c: '#4a3a5a', len: 1.5 }, shoe: '#2a2228' },
    { H: 28, skin: '#a06a4a', hair: { s: 'corto', c: '#2a2220' }, top: '#3f5a7a', slv: 'long', bot: '#4a4a46', shoe: '#1c1a1c' },
    { H: 20, skin: '#a8724e', hair: { s: 'corto', c: '#1c1a22' }, top: '#d8d4cc', slv: 'short', bot: '#2f4f8a', shoe: '#c84a3a' },
    { H: 24, skin: '#c49270', hair: { s: 'moño', c: '#8c8680' }, top: '#6a7a8a', slv: 'long', bot: '#3a3a48', skirt: { c: '#3a3a48', len: 1.6 }, shoe: '#2a2228', hunch: 1 },
    { H: 27, skin: '#9a6448', hair: { s: 'corto', c: '#14121a' }, top: '#8a8f94', slv: 'short', bot: '#2a2a34', shoe: '#d8d4cc' }
  ];
  if (/[?&]calle=0\b/.test(location.search || '')) { ACH.calle = { update: function () {}, S: { gente: [], aves: [], esc: [] }, P: {}, LOOK: LOOK, limpia: function () {} }; return; }
  var cel = false; try { cel = window.matchMedia('(pointer: coarse)').matches; } catch (e) { /* sin matchMedia */ }
  var P = { gente: cel ? 2 : 5, aves: cel ? 4 : 8, lejos: 430, nace: [170, 300], zombi: 105, paso: 27, corre: 96 }, TAU = 6.2832;
  var DICE = ['¡Buenas, causa!', 'Cuídate, hermano.', 'Por allá está feo, ah.', '¿Hay agua en tu cuadra?', 'Camina por la sombra.', 'Ayer no pasó nadie. Hoy tú.'], SUSTO = ['¡Ahí vienen!', '¡Corre, corre!', '¡Por aquí no!'];
  var S = { gente: [], aves: [], esc: [], ball: null, W: null, t: 0, sig: 0, aveT: 1, escT: 2, habla: 0, toques: 0, hecho: false, pvx: 0, pvy: 0 };
  function call(o, f) { if (!o || typeof o[f] !== 'function') return null; try { return o[f].apply(o, Array.prototype.slice.call(arguments, 2)); } catch (e) { return null; } }
  function rnd(a, b) { return a + Math.random() * (b - a); }
  function tr(s) { return ACH.t ? ACH.t(s) : s; }
  function text(x, y, s, c) { call(ACH.fx, 'text', x, y, tr(s), c); }
  function mar(c) { return c === 'w' || (c === 'V' && !!ACH.nivel && ACH.nivel.id === 'barranco'); }
  function libre(x, y, r) { var W = ACH.world; return x > 24 && y > 24 && x < W.W - 24 && y < W.H - 24 && !W.collideCircle(x, y, r || 7) && !(W.isWater && W.isWater(x, y)) && !mar(W.tileAt ? W.tileAt(Math.floor(x / 16), Math.floor(y / 16)) : ''); }
  // ¿se llega en línea recta?
  function recto(x0, y0, x1, y1, r) { var d = Math.hypot(x1 - x0, y1 - y0), n = Math.ceil(d / 11), i; for (i = 1; i <= n; i++) if (!libre(x0 + (x1 - x0) * i / n, y0 + (y1 - y0) * i / n, r || 6)) return false; return true; }
  function peligro(G, x, y, r) { var Z = G.zombies, b = null, bd = r * r, i; for (i = 0; i < Z.length; i++) { var z = Z[i]; if (z.state === 'muerto' || z.social || z.calm) continue; var d = (z.x - x) * (z.x - x) + (z.y - y) * (z.y - y); if (d < bd) { bd = d; b = z; } } return b; }
  function bulla(G, x, y, k) { var N = G.noises || [], i; for (i = 0; i < N.length; i++) if (N[i].r >= 110 && Math.hypot(N[i].x - x, N[i].y - y) < N[i].r * k) return N[i]; return null; }
  // con transito.js (TRANSITO.md): una sola cuenta de gente, las mismas CALLES de la pausa, y nadie arma una escena en medio de la pista
  function calles() { return ACH.transito ? ACH.transito.mode() : 'si'; }
  function tope() { var m = calles(), T = ACH.transito, n = 0, p = ACH.G.player; if (m === 'no') return 0; if (T) T.gente().forEach(function (o) { if (Math.hypot(o.x - p.x, o.y - p.y) < P.lejos) n++; }); return Math.max(0, Math.min(14 - todos(), Math.round(P.gente * (m === 'poca' ? 0.45 : 1)) - n)); }
  function todos() { return S.gente.length + (ACH.transito ? ACH.transito.gente().length : 0); }
  function pista(x, y, r) { return !!(ACH.transito && ACH.transito.enPista(x, y, r)); }
  function espanta(g, de) { if (g.st !== 'huye') { g.st = 'huye'; g.tx = undefined; } g.t = 1.6; g.mz = 0.25; if (g.tx === undefined && !destino(ACH.G, g, de)) g.st = 'agacha'; }   // le tocaron claxon o le echan el carro
  function rueda(g) { var C = ACH.coche; if (!C || !C.on()) return null; var v = C.v(), dx = g.x - v.x, dy = g.y - v.y, a = (dx * Math.cos(v.ang) + dy * Math.sin(v.ang)) * (v.sp < 0 ? -1 : 1), s = Math.abs(v.sp); return s > 50 && a > -20 && a < 30 + s * 0.6 && Math.abs(-dx * Math.sin(v.ang) + dy * Math.cos(v.ang)) < 34 ? v : null; }
  function visto(G, x, y) { var p = G.player, a = Math.atan2(y - p.y, x - p.x) - (ACH.primera && ACH.primera.S ? ACH.primera.S.yaw || 0 : 0); return Math.cos(a) > 0.1; }
  function busca(G, r0, r1, rad, n, oculto) { var p = G.player, i; for (i = 0; i < n; i++) { var a = rnd(0, TAU), r = rnd(r0, r1), x = p.x + Math.cos(a) * r, y = p.y + Math.sin(a) * r; if (libre(x, y, rad) && !peligro(G, x, y, 130) && !(oculto && r < 260 && visto(G, x, y))) return { x: x, y: y }; } return null; }
  function persona(x, y, L) { return { x: x, y: y, look: L, anim: 'idle', st: 'para', t: rnd(0.3, 2), vx: 0, vy: 0, dir: rnd(0, TAU), yaw: undefined, v: P.paso * rnd(0.85, 1.2) * (LOOK[L].hunch ? 0.7 : 1), a: 0, id: ++S.sig }; }
  function otroLook() { var k, i; for (i = 0; i < 12; i++) { k = Math.floor(Math.random() * LOOK.length); if (!S.gente.some(function (g) { return g.look === k; })) return k; } return k; }

  /* ---------------- caminar: hacia un punto, rodeando lo que estorba ---------------- */
  function destino(G, g, lejosDe) {
    var i, b = null, bs = -1e9; for (i = 0; i < 14; i++) { var a = lejosDe ? Math.atan2(g.y - lejosDe.y, g.x - lejosDe.x) + rnd(-1.1, 1.1) : g.dir + rnd(-1, 1) * (0.25 + i * 0.22), r = rnd(70, 190), x = g.x + Math.cos(a) * r, y = g.y + Math.sin(a) * r; if (!recto(g.x, g.y, x, y)) { r *= 0.45; x = g.x + Math.cos(a) * r; y = g.y + Math.sin(a) * r; if (!recto(g.x, g.y, x, y)) continue; } var s = lejosDe ? Math.hypot(x - lejosDe.x, y - lejosDe.y) : r - i * 9; if (s > bs) { bs = s; b = { x: x, y: y, a: a }; } if (!lejosDe) break; }
    if (b) { g.tx = b.x; g.ty = b.y; g.dir = b.a; } return !!b;
  }
  function anda(G, g, dt, v) {
    var dx = g.tx - g.x, dy = g.ty - g.y, d = Math.hypot(dx, dy); if (d < 5) return true; dx /= d; dy /= d; var p = G.player, px = g.x - p.x, py = g.y - p.y, pd = Math.hypot(px, py);
    if (pd < 26 && pd > 0.1) { dx += px / pd * (1 - pd / 26) * 1.6; dy += py / pd * (1 - pd / 26) * 1.6; }   // te abre paso
    for (var i = 0; i < S.gente.length; i++) { var o = S.gente[i], ox = g.x - o.x, oy = g.y - o.y, od = Math.hypot(ox, oy); if (o !== g && od < 15 && od > 0.1) { dx += ox / od * 0.6; dy += oy / od * 0.6; } }
    var k = 1 - Math.exp(-dt * 6); g.vx += (dx * v - g.vx) * k; g.vy += (dy * v - g.vy) * k; var nx = g.x + g.vx * dt, ny = g.y + g.vy * dt;
    if (libre(nx, ny, 5)) { g.x = nx; g.y = ny; } else if (libre(nx, g.y, 5)) g.x = nx; else if (libre(g.x, ny, 5)) g.y = ny; else return true; return false;
  }
  function gente(G, g, dt) {
    var p = G.player, pd = Math.hypot(g.x - p.x, g.y - p.y); g.t -= dt; g.a = Math.min(1, g.a + dt * 2); g.mz = (g.mz || 0) - dt;
    var rv = rueda(g); if (rv && g.st !== 'huye') espanta(g, rv);
    if (g.mz <= 0) { g.mz = 0.25; var z = peligro(G, g.x, g.y, P.zombi) || bulla(G, g.x, g.y, 0.5); if (z) { if (g.st !== 'huye') { g.st = 'huye'; if (pd < 200 && S.habla <= 0) { S.habla = 5; text(g.x, g.y - 32, SUSTO[g.id % SUSTO.length], '#ffd08a'); } g.tx = undefined; } g.t = 2.5; if (g.tx === undefined) { if (!destino(G, g, z)) g.st = 'agacha'; } } }
    g.yaw = undefined; g.anim = 'idle';
    if (g.st === 'huye') { if (g.tx === undefined || anda(G, g, dt, P.corre)) g.tx = undefined; if (g.t <= 0) { g.st = 'para'; g.t = 1.5; } return; }
    if (g.st === 'agacha') { g.anim = 'cower'; if (g.t <= 0) { g.st = 'para'; g.t = 1; } return; }
    if (g.esc) { escena(G, g, dt); return; }
    if (g.st === 'camina') { if (anda(G, g, dt, g.v) || g.t <= 0) { g.st = 'para'; g.t = Math.random() < 0.55 ? rnd(0.2, 0.7) : rnd(2, 5); g.gesto = Math.random() < 0.3 ? 'phone' : 'idle'; } }
    else { g.vx = g.vy = 0; g.anim = g.gesto || 'idle'; if (g.t <= 0 && pd > 20) { if (destino(G, g)) { g.st = 'camina'; g.t = 14; } else { g.dir += 2; g.t = 0.6; } } }
    if (pd < 52 && !g.sal && !p.running) { g.sal = true; g.st = 'para'; g.t = 2.2; g.gesto = 'wave'; if (S.habla <= 0) { S.habla = 7; text(g.x, g.y - 32, DICE[g.id % DICE.length], '#ffe8c0'); } }
    if (g.gesto === 'wave' && g.st === 'para') { g.yaw = Math.atan2(p.y - g.y, p.x - g.x); if (g.t < 0.5) g.gesto = 'idle'; }
  }

  /* ---------------- escenas ---------------- */
  function monta(G) {
    var tipo = S.hecho || Math.random() < 0.55 ? (Math.random() < 0.7 ? 'charla' : 'barre') : 'pichanga', R = tipo === 'pichanga' ? 46 : 16, c = null, i, n = tipo === 'barre' ? 1 : tipo === 'charla' ? (cel ? 2 : 3) : (cel ? 2 : 4);
    for (i = 0; i < 12 && !c; i++) { var q = busca(G, 150, 290, 12, 4, true), ok = !!q; for (var k = 0; ok && k < 8; k++) ok = recto(q.x, q.y, q.x + Math.cos(k * 0.785) * R, q.y + Math.sin(k * 0.785) * R, 6); if (ok && !pista(q.x, q.y, tipo === 'pichanga' ? 40 : 24)) c = q; }
    if (!c || S.gente.length + n > P.gente + 4 || todos() + n > 15) return; var E = { tipo: tipo, x: c.x, y: c.y, L: [], t: 0 }, a0 = rnd(0, TAU);
    for (i = 0; i < n; i++) { var a = a0 + i / n * TAU, r = tipo === 'barre' ? 0 : tipo === 'charla' ? 13 : 36, g = persona(c.x + Math.cos(a) * r, c.y + Math.sin(a) * r, tipo === 'pichanga' ? [0, 5, 7, 4][i] : otroLook()); g.esc = E; g.hx = g.x; g.hy = g.y; E.L.push(g); S.gente.push(g); }
    if (tipo === 'pichanga') S.ball = { x: c.x, y: c.y, z: 0, vx: 0, vy: 0, vz: 0, roll: 0, E: E, de: null, t: 1 };
    S.esc.push(E);
  }
  function escena(G, g, dt) {
    var E = g.esc, p = G.player;
    if (E.tipo === 'charla') { g.tx = g.hx; g.ty = g.hy; if (Math.hypot(g.x - g.hx, g.y - g.hy) > 6) { anda(G, g, dt, g.v); return; } g.vx = g.vy = 0; var w = Math.floor(E.t / 3.1) % E.L.length, o = E.L[w]; g.yaw = Math.atan2((o === g ? E.y : o.y) - g.y, (o === g ? E.x : o.x) - g.x); g.anim = o === g ? 'talk' : 'idle'; return; }
    if (E.tipo === 'barre') { g.anim = 'sweep'; if (g.t <= 0) { g.t = rnd(3, 6); g.dir += rnd(-1.2, 1.2); g.tx = E.x + Math.cos(g.dir) * 20; g.ty = E.y + Math.sin(g.dir) * 20; } g.yaw = g.dir; if (g.tx !== undefined && libre(g.tx, g.ty, 6)) anda(G, g, dt, 5); return; }
    var b = S.ball; if (!b || b.E !== E) { g.esc = null; g.st = 'para'; g.t = 1; return; }
    // el más cercano a la pelota va por ella; los otros cuidan su sitio, moviéndose
    var d = Math.hypot(b.x - g.x, b.y - g.y), cerca = E.L.every(function (o) { return o === g || o.st === 'huye' || Math.hypot(b.x - o.x, b.y - o.y) >= d; }), fuera = Math.hypot(b.x - E.x, b.y - E.y) > 150;
    if (cerca && b.de !== g && !fuera) {
      g.tx = b.x + b.vx * 0.25; g.ty = b.y + b.vy * 0.25; if (d > 8) anda(G, g, dt, Math.min(92, 34 + d * 1.6));
      if (d < 10 && b.z < 8 && b.t <= 0) { var L = E.L.filter(function (o) { return o !== g; }), aP = Math.hypot(p.x - E.x, p.y - E.y) < 62 && Math.random() < 0.55, o = aP ? p : L[Math.floor(Math.random() * L.length)] || p; patea(b, g, Math.atan2(o.y - b.y, o.x - b.x) + rnd(-0.14, 0.14), 62 + Math.hypot(o.x - b.x, o.y - b.y) * 0.9); g.patT = 0.3; }
    } else { var s = Math.sin(E.t * 0.9 + g.id) * 10; g.tx = g.hx + s; g.ty = g.hy + Math.cos(E.t * 0.7 + g.id * 2) * 8; if (Math.hypot(g.tx - g.x, g.ty - g.y) > 7) anda(G, g, dt, 40); else { g.vx = g.vy = 0; } }
    if (Math.hypot(g.vx, g.vy) < 8) g.yaw = Math.atan2(b.y - g.y, b.x - g.x);
  }
  function patea(b, quien, a, v) { b.vx = Math.cos(a) * v; b.vy = Math.sin(a) * v; b.vz = 22 + Math.random() * 34; b.de = quien; b.t = 0.35; call(ACH.audio, 'emit', 'step', { x: b.x, y: b.y }); }
  function pelota(G, dt) {
    var b = S.ball, p = G.player; if (!b) return; b.t -= dt; var nx = b.x + b.vx * dt, ny = b.y + b.vy * dt, v = Math.hypot(b.vx, b.vy);
    if (libre(nx, b.y, 3)) b.x = nx; else b.vx *= -0.55; if (libre(b.x, ny, 3)) b.y = ny; else b.vy *= -0.55;
    b.vz -= 240 * dt; b.z += b.vz * dt; if (b.z < 0) { b.z = 0; b.vz = b.vz < -18 ? -b.vz * 0.52 : 0; } var f = Math.exp(-dt * (b.z > 0.5 ? 0.25 : 0.85)); b.vx *= f; b.vy *= f; b.roll += v * dt / 4; if (v < 3 && b.t <= 0) b.de = null;
    if (b.de === p && b.t < -2.5) b.de = null;
    if (b.t <= 0 && b.z < 14 && p.hp > 0 && Math.hypot(b.x - p.x, b.y - p.y) < 11) {   // la pateas al pasar por encima
      var vp = Math.hypot(S.pvx, S.pvy), a = vp > 8 ? Math.atan2(S.pvy, S.pvx) : Math.atan2(b.E.y - p.y, b.E.x - p.x); if (Math.hypot(b.E.x - p.x, b.E.y - p.y) > 20) { var h = Math.atan2(b.E.y - p.y, b.E.x - p.x); a += Math.atan2(Math.sin(h - a), Math.cos(h - a)) * 0.45; }
      patea(b, p, a, p.running ? 150 : 95); S.toques++; if (!S.hecho) { text(p.x, p.y - 34, S.toques + ' / 5', '#ffe8c0'); if (S.toques >= 5) { S.hecho = true; text(p.x, p.y - 46, '¡QUÉ PICHANGA!', '#8ae08a'); call(ACH.hab, 'addXP', 12, true); b.E.L.forEach(function (g) { g.fest = 2.2; }); } }
    }
  }

  /* ---------------- palomas ---------------- */
  function bandada(G) { var c = busca(G, 120, 270, 9, 20, true), i; if (!c) return; for (i = 0; i < P.aves; i++) { var x = c.x + rnd(-26, 26), y = c.y + rnd(-26, 26); if (libre(x, y, 4)) S.aves.push({ x: x, y: y, z: 0, a: rnd(0, TAU), st: 'suelo', t: rnd(0, 2), pica: 0, paso: rnd(0, 1), mv: 0, f: rnd(0, 6), ta: 0 }); } }
  function vuela(b, x, y) { b.st = 'vuela'; b.t = 0; b.dur = rnd(4.2, 7.5); b.a = Math.atan2(b.y - y, b.x - x) + rnd(-0.7, 0.7); b.gi = (Math.random() < 0.5 ? -1 : 1) * rnd(0.25, 0.6); b.alto = rnd(46, 95); b.v = 0; b.re = rnd(0, 0.28); b.ox = b.x; b.oy = b.y; }
  function paloma(G, b, dt) {
    var p = G.player; b.t += dt;
    if (b.st === 'suelo') {
      var pd = Math.hypot(b.x - p.x, b.y - p.y), q = pd < (p.agacha ? 22 : p.running ? 78 : 42) ? p : peligro(G, b.x, b.y, 34) || bulla(G, b.x, b.y, 0.9); if (q) { S.aves.forEach(function (o) { if (o.st === 'suelo' && Math.hypot(o.x - b.x, o.y - b.y) < 60) vuela(o, q.x, q.y); }); call(ACH.audio, 'emit', 'birds.fly', { x: b.x, y: b.y, n: 5 }); return; }
      if (b.t > b.ta) { b.t = 0; var r = Math.random(); b.acc = r < 0.5 ? 'pica' : r < 0.85 ? 'anda' : 'mira'; b.ta = b.acc === 'pica' ? rnd(0.5, 1.6) : rnd(0.7, 2); if (b.acc === 'anda') b.na = b.a + rnd(-1.4, 1.4); }
      b.pica += ((b.acc === 'pica' ? 0.5 + 0.5 * Math.sin(b.t * 13) : 0) - b.pica) * Math.min(1, dt * 16);
      if (b.acc === 'anda') { b.a += (b.na - b.a) * Math.min(1, dt * 4); var nx = b.x + Math.cos(b.a) * 9 * dt, ny = b.y + Math.sin(b.a) * 9 * dt; if (libre(nx, ny, 3)) { b.x = nx; b.y = ny; b.paso += dt * 2.1; } else b.na = b.a + 2; }
      return;
    }
    if (b.re > 0) { b.re -= dt; return; }
    b.v = Math.min(95, b.v + dt * 130); var k = b.t / b.dur, baja = k > 0.72; b.a += b.gi * dt * (k < 0.15 ? 0.3 : 1);
    if (baja && !b.meta) { var i, s = null, o = S.aves.filter(function (q) { return q.meta; })[0]; for (i = 0; i < 24 && !s; i++) { if (i > 11) o = null; var ro = o ? 24 : 110 + i * 5, x = (o ? o.meta.x : b.ox) + rnd(-1, 1) * ro, y = (o ? o.meta.y : b.oy) + rnd(-1, 1) * ro; if (libre(x, y, 4) && Math.hypot(x - p.x, y - p.y) > (i < 12 ? 90 : 45) && !peligro(G, x, y, 60)) s = { x: x, y: y }; } if (s) b.meta = s; else if (b.t > 14) b.meta = { x: b.ox, y: b.oy }; else b.dur += 1.5; }
    if (b.meta) { var dx = b.meta.x - b.x, dy = b.meta.y - b.y, d = Math.hypot(dx, dy), da = Math.atan2(dy, dx) - b.a; b.a += Math.atan2(Math.sin(da), Math.cos(da)) * Math.min(1, dt * 3.5); b.v = Math.min(b.v, d < 24 ? 3 + d * 0.9 : 16 + d * 0.9); b.z += (Math.min(b.alto, d * 0.62) - b.z) * Math.min(1, dt * 2.6); if (d < 6 && b.z < 5) { b.st = 'suelo'; b.z = 0; b.meta = null; b.t = 0; b.ta = 0.4; b.acc = 'mira'; return; } if (d < 22) { b.x += dx * dt * 1.6; b.y += dy * dt * 1.6; } }
    else b.z += (b.alto - b.z) * Math.min(1, dt * 1.5);
    b.x += Math.cos(b.a) * b.v * dt; b.y += Math.sin(b.a) * b.v * dt;
  }

  /* ---------------- cada paso ---------------- */
  function limpia() { S.gente.length = S.aves.length = S.esc.length = 0; S.ball = null; S.toques = 0; }
  function quieto() { return !!(ACH.tocada && ACH.tocada.on && (typeof ACH.tocada.on !== 'function' || ACH.tocada.on())) || !!call(ACH.dif, 'bossFight') || (call(ACH.terror, 'negra') || 0) > 0.3; }
  function dibuja3d() { return !!(ACH.iso3d && ((ACH.iso3d.real && ACH.iso3d.real()) || (ACH.iso3d.rich && ACH.iso3d.rich()))); }
  function lejos(p, o) { return Math.hypot(o.x - p.x, o.y - p.y) > P.lejos; }
  function update(G, dt) {
    var p = G.player, W = ACH.world, i; if (!p || !W || !W.collideCircle) return; if (S.W !== W) { S.W = W; limpia(); S.hecho = false; S.aveT = 1.5; S.escT = 3; S.genT = 0.5; }
    if (G.state !== 'playing') return; if (!dibuja3d()) { if (S.gente.length) limpia(); return; }
    if (dt > 0) { S.pvx = (p.x - (S.px || p.x)) / dt; S.pvy = (p.y - (S.py || p.y)) / dt; } S.px = p.x; S.py = p.y; S.t += dt; S.habla -= dt; S.genT -= dt; S.aveT -= dt; S.escT -= dt;
    if (quieto()) { S.genT = S.aveT = S.escT = 6; S.gente = S.gente.filter(function (g) { g.a -= dt * 1.5; return g.a > 0; }); S.aves = S.aves.filter(function (b) { if (b.st === 'suelo') vuela(b, p.x, p.y); b.meta = null; b.dur = 99; paloma(G, b, dt); return !lejos(p, b); }); S.esc.length = 0; S.ball = null; return; }
    if (S.genT <= 0) { S.genT = 1.1; if (S.gente.filter(function (g) { return !g.esc; }).length < tope()) { var c = busca(G, P.nace[0], P.nace[1], 8, 14, true); if (c) { var g0 = persona(c.x, c.y, otroLook()); g0.dir = Math.atan2(p.y - c.y, p.x - c.x) + rnd(-0.9, 0.9); S.gente.push(g0); } } }
    if (S.escT <= 0) { S.escT = 5; if (!S.esc.length && calles() !== 'no' && (calles() === 'si' || Math.random() < 0.4)) monta(G); }
    if (S.aveT <= 0) { S.aveT = 4; if (!S.aves.length) bandada(G); }
    for (i = 0; i < S.esc.length; i++) S.esc[i].t += dt;
    for (i = 0; i < S.gente.length; i++) { gente(G, S.gente[i], dt); if (S.gente[i].fest > 0) { S.gente[i].fest -= dt; S.gente[i].anim = 'cheer'; } }
    pelota(G, dt); for (i = 0; i < S.aves.length; i++) paloma(G, S.aves[i], dt);
    S.esc = S.esc.filter(function (E) { var v = E.L.filter(function (g) { return g.esc === E && g.st !== 'huye' && !lejos(p, g); }); if (v.length && !lejos(p, E) && !(E.L.length > 1 && v.length < 2)) return true; E.L.forEach(function (g) { g.esc = null; }); if (S.ball && S.ball.E === E) S.ball = null; return false; });
    S.gente = S.gente.filter(function (g) { return !lejos(p, g); }); S.aves = S.aves.filter(function (b) { return !lejos(p, b); });
  }
  function nada() { /* solo en la vista 3D */ }
  (ACH.drawHooks = ACH.drawHooks || { ground: [], ysort: [], air: [], screen: [] }).ysort.push(function () {
    var out = [], i; if (!dibuja3d()) return out;
    for (i = 0; i < S.gente.length; i++) { var g = S.gente[i]; g.tag = g.tag || { key: 'calle:' + g.look, look: LOOK[g.look], ent: g, pasea: false }; g.tag.anim = g.anim; g.tag.manos = !!(g.esc && g.esc.tipo === 'pichanga'); g.tag.yaw = g.yaw; g.tag.alpha = g.a < 1 ? g.a : undefined; out.push({ x: g.x, y: g.y, m3d: g.tag, draw: nada }); }
    for (i = 0; i < S.aves.length; i++) { var b = S.aves[i]; b.tag = b.tag || { kind: 'paloma', key: 'paloma', ent: b }; out.push({ x: b.x, y: b.y, m3d: b.tag, draw: nada }); }
    if (S.ball) out.push({ x: S.ball.x, y: S.ball.y, ball3d: { leather: false, z: S.ball.z, roll: S.ball.roll, dir: Math.atan2(S.ball.vy, S.ball.vx) }, draw: nada });
    return out;
  });
  ACH.calle = { update: update, S: S, P: P, LOOK: LOOK, espanta: espanta, limpia: limpia, monta: monta, bandada: bandada };
})();
