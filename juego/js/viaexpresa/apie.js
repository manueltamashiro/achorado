/* ACHORADO — js/viaexpresa/apie.js → ACH.vx.pie (VIAEXPRESA.md «A pie y al volante»): en la Vía Expresa se sube y se baja de verdad.
   Se empieza a pie junto a la combi de Don Lucho. E: frena y baja · a pie E sube a la combi o a cualquier auto parado (si está
   malogrado pide una LLAVE) · SPACE / J / clic: guitarrazo; al chofer de una mototaxi lo tumba y la mototaxi queda libre.
   G.foot = Alexander a pie (null = al volante). G.p siempre es el vehículo de uno: el último que manejó. p.veh: combi · auto · moto.
   En las estaciones hay cajones con llaves, botellas y llantas. Con el jefe encima no se baja. Después del jefe hay un destino: G.meta,
   la salida a Barranco: se cuadra ahí, se baja y se sale por la escalera (VX.pie.salida). */
(function () {
  'use strict';
  var ACH = window.ACH = window.ACH || {}, VX = ACH.vx = ACH.vx || {}, A = null, G = null;
  var VEH = { combi: { n: 'COMBI', hp: 100, v: 1, lat: 1, w: 42, h: 17 }, auto: { n: 'CARRO', hp: 75, v: 1.1, lat: 1.15, w: 32, h: 14 }, moto: { n: 'MOTOTAXI', hp: 50, v: 1.16, lat: 1.45, w: 28, h: 12 } };
  var KMPX = 0.0833;   // metros por px (kmh() usa 0,3)
  function spec() { return VEH[(G.p && G.p.veh) || 'combi'] || VEH.combi; }
  function sprite(veh, v, f) { var R = VX.arte; return veh === 'auto' ? R.auto[v % 4] : veh === 'moto' ? R.moto[v % 4] : R.combi[f | 0]; }
  function tgt() { return G.foot || G.p; }
  function k(c) { return !!A.K[c]; }

  /* ---------------- Subir y bajar ---------------- */
  function bajar() {
    var p = G.p, y = p.y + (p.y > 200 || (G.meta && p.y > 60) ? -16 : 16); p.v = 0; p.vy = 0; p.parar = false; p.slip = 0;
    G.foot = { x: p.x - 4, y: y, v: 0, vy: 0, hp: G.pieHp == null ? 100 : G.pieHp, hitT: 0.6, sw: -1, cd: 0, face: 1, fy: 0, t: 0, llaves: G.llaves || 0 };
    G.ents.forEach(function (e) { if (e.k === 'bus' || e.k === 'metro') { e.ai = 'pasa'; e.v = Math.max(e.v, 330); } });   // los grandes siguen de largo
    G.shots.length = 0; A.sfx('door'); A.motor(false); hint('pie', 'A pie: WASD caminar, ESPACIO guitarrazo, E subir a un carro');
    if (p.veh && p.veh !== 'combi' && !G.ents.some(function (e) { return e.k === 'mia' && e.veh === 'combi'; })) { var c = A.spawn('mia', G.cam - 60, p.y > 135 ? A.LANES[6] : A.LANES[1], { veh: 'combi', hp: G.combiHp || 60, max: 100, v: 150, viene: p.x - 74 }); c.w = 44; c.h = 18; }   // Don Lucho lo sigue con la combi
  }
  function guarda() { var p = G.p, s = spec(), e = A.spawn('mia', p.x, p.y, { veh: p.veh || 'combi', hp: p.hp, max: p.max, v: 0, vr: p.vr | 0 }); e.w = s.w; e.h = s.h; if (e.veh === 'combi') G.combiHp = p.hp; }
  function subir(e) {
    var p = G.p, f = G.foot; G.pieHp = f.hp; G.llaves = f.llaves; if (e) {
      guarda(); p.veh = e.k === 'auto' ? 'auto' : e.veh; p.vr = (e.k === 'auto' ? e.var : e.vr) | 0; var s = VEH[p.veh]; p.max = s.hp; p.hp = e.k === 'mia' ? Math.min(s.hp, Math.max(12, e.hp)) : s.hp * (e.roto ? 0.6 : 0.9); p.x = e.x; p.y = e.y; e.dead = true;
      if (p.veh !== 'combi') { A.toast('SIN CAÑÓN: TIRAS PIEDRAS'); hint('otro', 'Don Lucho te sigue con la combi: bájate y ahí la encuentras'); } }
    G.foot = null; p.v = 0; p.sx = p.x - G.cam; p.hitT = 1; A.sfx('door'); A.motor(true); A.sfx('vx.bocina'); if (G.fase === 'subir') { G.fase = 'manejar'; hint('man', 'D acelera, A frena, W y S cambian de carril. E: parar y bajar'); }
  }
  // lo que se puede usar parado aquí: {t: texto, go: fn}
  function uso() {
    var p = G.p, f = G.foot, b = null, bd = 1e9; if (G.state !== 'playing') return null;
    if (!f) { if (G.boss && !G.boss.dead) return null; return p.parar ? { t: 'FRENANDO…', go: function () { p.parar = false; } } : { t: G.meta && p.x > G.meta - 90 ? 'E BAJAR: LLEGASTE' : 'E BAJAR', go: function () { if (p.v < 30) bajar(); else p.parar = true; }, flojo: !(p.v < 60 || (G.meta && p.x > G.meta - 90)) }; }
    function d(x, y, w, h) { return Math.hypot(Math.max(0, Math.abs(f.x - x) - w / 2), Math.max(0, Math.abs(f.y - y) - h / 2)); }
    var s = spec(), q = d(p.x, p.y, s.w, s.h); if (q < 13) { bd = q; b = { t: p.hp < p.max - 4 && f.llaves > 0 ? 'E REPARAR' : 'E SUBIR', go: function () { if (p.hp < p.max - 4 && f.llaves > 0) { f.llaves--; p.hp = Math.min(p.max, p.hp + 40); A.sfx('prop.hit.metal'); A.toast(VX.textos.aviso.reparar); } else subir(null); } }; }
    G.ents.forEach(function (e) { if (e.dead || (e.k !== 'auto' && e.k !== 'mia')) return; var z = d(e.x, e.y, e.w, e.h); if (z >= 13 || z >= bd) return; bd = z; if (e.k === 'auto' && e.roto === undefined) e.roto = e.var % 3 === 1;
      b = e.roto && e.k === 'auto' ? { t: f.llaves > 0 ? 'E REPARAR Y SUBIR' : 'MALOGRADO: FALTA UNA LLAVE', go: function () { if (f.llaves > 0) { f.llaves--; A.sfx('prop.hit.metal'); subir(e); } else { A.sfx('ui.back'); A.toast('BUSCA UNA LLAVE EN LAS ESTACIONES'); } } } : { t: 'E SUBIR', go: function () { subir(e); } }; });
    return b;
  }
  function usar() { var u = uso(); if (u) { u.go(); return true; } if (!G.foot && G.boss && !G.boss.dead) A.toast('¡AHORA NO: VIENE EL ARTICULADO!'); return false; }

  /* ---------------- A pie ---------------- */
  function paso(dt) {
    var f = G.foot, p = G.p, T = A.TOUCH, x = (k('KeyD') || k('ArrowRight') || T.right ? 1 : 0) - (k('KeyA') || k('ArrowLeft') || T.left ? 1 : 0), y = (k('KeyS') || k('ArrowDown') || T.down ? 1 : 0) - (k('KeyW') || k('ArrowUp') || T.up ? 1 : 0), l = Math.hypot(x, y) || 1, v = k('ShiftLeft') || k('ShiftRight') || T.turbo ? 118 : 74, i;
    f.t += dt; f.hitT -= dt; f.cd -= dt; f.flash = (f.flash || 0) - dt; if (x || y) { f.face = x || (f.fy = y, f.face); f.fy = y; f.dx = x / l; f.dy = y / l; f.ft = (f.ft || 0) + dt * v / 9; } f.v = x / l * v; f.vy = y / l * v;
    f.kx = (f.kx || 0) * Math.exp(-dt * 7); f.ky = (f.ky || 0) * Math.exp(-dt * 7); var nx = f.x + (f.v + f.kx) * dt, ny = A.clamp(f.y + (f.vy + f.ky) * dt, A.ROAD_T + 5, A.ROAD_B - 5);
    function choca(X, Y) { var s = spec(); if (Math.abs(X - p.x) < s.w / 2 + 4 && Math.abs(Y - p.y) < s.h / 2 + 4) return true; for (var j = 0; j < G.ents.length; j++) { var e = G.ents[j]; if (!e.dead && (e.k === 'auto' || e.k === 'mia' || e.k === 'wreck') && Math.abs(X - e.x) < e.w / 2 + 4 && Math.abs(Y - e.y) < e.h / 2 + 4) return true; } return false; }
    if (choca(f.x, f.y)) { f.x = nx; f.y = ny; } else { if (!choca(nx, f.y)) f.x = nx; if (!choca(f.x, ny)) f.y = ny; }
    G.cam += (f.x - 210 - G.cam) * Math.min(1, dt * 4); p.v = 0;
    if (f.sw >= 0) { f.sw += dt; if (!f.hizo && f.sw > 0.08) { f.hizo = true; golpe(); } if (f.sw > 0.26) f.sw = -1; } else if (f.cd <= 0 && (k('Space') || k('KeyJ') || k('KeyK') || T.fw || T.bk || G.mouse.down)) { if (G.mouse.down) { f.face = G.mouse.x > f.x - G.cam ? 1 : -1; } f.sw = 0; f.hizo = false; f.cd = 0.36; A.sfx('swing'); }
    f.hp = Math.min(100, f.hp + 1.2 * dt); p.calmT = 0;
    for (i = 0; i < G.ents.length; i++) { var e = G.ents[i]; if (e.dead) continue; var hit = Math.abs(f.x - e.x) < e.w / 2 + 5 && Math.abs(f.y - e.y) < e.h / 2 + 5; if (!hit) continue;
      if (e.k === 'pick') { e.dead = true; toma(e.item); } else if (e.k === 'zombi') { dano(8, e); e.x += e.x > f.x ? 9 : -9; } else if ((e.k === 'moto' || e.k === 'combi' || e.k === 'bus' || e.k === 'metro') && Math.abs(e.v) + Math.abs(e.vy) > 40) dano(e.k === 'moto' ? 10 : 18, e); }
    G.eshots.forEach(function (s) { if (!s.dead && Math.abs(s.x - f.x) < 7 && Math.abs(s.y - f.y) < 8) { s.dead = true; dano(8, s); } });
  }
  function dano(d, e) { var f = G.foot; if (f.hitT > 0 || G.god) return; f.hitT = 0.8; f.flash = 0.25; f.hp -= d * A.dmg(); f.kx = (f.x >= e.x ? 1 : -1) * 130; f.ky = (f.y >= e.y ? 1 : -1) * 90; A.sfx('player.hurt'); G.shake = Math.max(G.shake, 3); if (f.hp <= 0) { G.pieHp = 100; A.die(); } }
  function golpe() {
    var f = G.foot, x = f.x + f.face * 13, y = f.y + (f.fy || 0) * 5; G.ents.forEach(function (e) { if (e.dead || Math.abs(e.x - x) > e.w / 2 + 14 || Math.abs(e.y - y) > e.h / 2 + 12) return;
      if (e.k === 'zombi' || e.k === 'cono') A.hurt(e, 9, 'guitarra'); else if (e.k === 'moto') { A.sfx('hit'); e.golpes = (e.golpes || 0) + 1; e.v *= 0.3; e.stun = 0.5; e.flash = 0.12; if (e.golpes > 1) { e.dead = true; A.fans(1, e); A.splat(e.x, e.y); var q = A.spawn('mia', e.x, e.y, { veh: 'moto', hp: 50, max: 50, v: 0, vr: e.var }); q.w = 28; q.h = 12; A.toast('¡LA MOTOTAXI ES TUYA!'); } } else if (e.k === 'combi') { A.hurt(e, 1, 'guitarra'); e.v *= 0.5; } });
  }
  function toma(it) { var f = G.foot; if (it === 'llave') { f.llaves = Math.min(3, f.llaves + 1); A.sfx('loot.pickup'); A.toast('+LLAVE: E JUNTO A UN CARRO LO REPARA'); } else A.take(it); }
  function aparece(dt, every) {   // a pie vienen de a pocos, de los dos lados
    var n = 0; G.ents.forEach(function (e) { if (!e.dead && (e.k === 'zombi' || e.ai === 'caza')) n++; }); if (G.fase === 'subir' || G.meta || n > 7) return;
    every('pz', 2.6, function () { var d = Math.random() < 0.5; A.spawn('zombi', d ? G.cam - 12 : G.cam + 492, A.rnd(A.ROAD_T + 8, A.ROAD_B - 8), { v: 0, vy: 0 }); }); every('pm', 9, function () { A.chaser('moto'); });
  }
  function zombi(e, dt) { var f = G.foot, dx = f.x - e.x, dy = f.y - e.y, l = Math.hypot(dx, dy) || 1, v = 34; e.x += dx / l * v * dt; e.y = A.clamp(e.y + dy / l * v * dt, A.ROAD_T + 5, A.ROAD_B - 5); }

  /* ---------------- Estaciones con cajones y el destino ---------------- */
  function estaciones() {
    VX.PUENTES.forEach(function (b) { var s = b.est; if (s.caj === G.corrida || s.x0 - G.cam > 560 || s.x1 < G.cam) return; s.caj = G.corrida; ['llave', 'botella', Math.random() < 0.5 ? 'llanta' : 'llave'].forEach(function (it, i) { A.spawn('pick', s.x0 + 34 + i * 52, 135, { v: 0, item: it, isla: true }); }); });
  }
  function salida() { G.meta = Math.round(G.p.x + 2300); A.toast('DESTINO: SALIDA A BARRANCO'); A.motor(true); }
  function llega(dt) {   // la reja del final: se cuadra delante; a pie se sale por la escalera de arriba
    var p = G.p, f = G.foot, m = G.meta; if (!m) return; if (!f && p.x > m - 150) { var t = Math.max(0, (m - p.x) * 2.2); if (p.v > t) p.v = Math.max(t, p.v - 700 * dt); if (p.x > m) { p.x = m; p.v = 0; } }
    if (f) { f.x = Math.min(f.x, m + 60); if (Math.abs(f.x - m) < 26 && f.y < A.ROAD_T + 16) { G.meta = null; A.outro(); } }
  }
  function destino() {   // [rótulo, x del mundo]
    if (G.fase === 'subir') return ['SUBE A LA COMBI', G.p.x]; if (G.meta) return [G.foot ? 'SALE POR LA ESCALERA' : 'CUÁDRATE EN LA SALIDA', G.meta]; if (G.boss && !G.boss.dead) return ['TUMBA AL ARTICULADO', null];
    return [G.foot ? 'SUBE A UN CARRO' : 'DESTINO: BARRANCO', G.foot ? G.p.x : A.LEN + 2300];
  }
  var seen = {}; function hint(id, t) { if (seen[id]) return; seen[id] = 1; var el = document.getElementById('vxHint'); if (el) { el.textContent = t; el.classList.add('on'); clearTimeout(hint.t); hint.t = setTimeout(function () { el.classList.remove('on'); }, 6500); } }

  /* ---------------- Dibujo ---------------- */
  function R(x, c, a, b, w, h) { x.fillStyle = c; x.fillRect(a, b, w, h); }
  function dibuja(cx) {
    var f = G.foot; if (!f || G.state === 'dead') return; var x = Math.round(f.x - G.cam), y = Math.round(f.y), s = (f.ft | 0) % 2 && (f.v || f.vy) ? 1 : 0, d = f.face < 0 ? -1 : 1, INK = '#131015', i; if (f.hitT > 0 && (G.t * 18 | 0) % 2) return;
    cx.save(); cx.translate(x, y); cx.scale(d, 1); R(cx, 'rgba(0,0,0,.3)', -4, 3, 11, 5); R(cx, INK, -4, 4 + s, 4, 4 - s); R(cx, INK, 0, 4, 4, 3 + s); R(cx, '#4a5230', -3, 4, 3, 2); R(cx, '#4a5230', 0, 4, 3, 2);
    R(cx, INK, -5, -3, 10, 8); for (i = 0; i < 6; i++) R(cx, i % 2 ? '#1c2a4a' : '#f2f2f2', -4, -2 + i, 8, 1); R(cx, '#c58a5a', -6, -1, 2, 3); R(cx, '#c58a5a', 4, -1, 2, 3); R(cx, INK, -3, -9, 7, 7); R(cx, '#2a1c16', -2, -8, 5, 3); R(cx, '#c58a5a', -1, -6, 4, 3);
    if (f.sw >= 0) { var a = -1.3 + f.sw / 0.26 * 2.6; cx.save(); cx.translate(3, 0); cx.rotate(a); R(cx, INK, 1, -1, 9, 3); R(cx, '#6b4226', 2, 0, 8, 1); R(cx, INK, 9, -4, 9, 8); R(cx, '#c9853c', 10, -3, 7, 6); R(cx, INK, 12, -1, 2, 2); cx.restore(); } else { R(cx, INK, -8, -6, 4, 11); R(cx, '#c9853c', -7, -1, 3, 5); R(cx, '#6b4226', -6, -6, 1, 5); }
    cx.restore();
  }
  function meta(cx) {
    var m = G.meta; if (!m) return; var x = Math.round(m - G.cam); if (x < -120 || x > 620) return; var on = (G.t * 3 | 0) % 2;
    cx.fillStyle = on ? 'rgba(255,229,0,.34)' : 'rgba(255,229,0,.2)'; cx.fillRect(x - 34, A.ROAD_T + 2, 68, A.ROAD_B - A.ROAD_T - 4); cx.fillStyle = '#ffe500'; [[-34, 0], [33, 0]].forEach(function (q) { for (var y = A.ROAD_T + 2; y < A.ROAD_B - 4; y += 9) cx.fillRect(x + q[0], y, 2, 5); });
    R(cx, '#131015', x - 15, A.ROAD_T - 16, 30, 20); for (var i = 0; i < 6; i++) R(cx, i % 2 ? '#8f8a80' : '#b8b2a4', x - 13, A.ROAD_T - 15 + i * 3, 26, 3); R(cx, '#ffe500', x - 2, A.ROAD_T + 6 + on, 5, 3); R(cx, '#ffe500', x - 1, A.ROAD_T + 4 + on, 3, 2); R(cx, '#ffe500', x, A.ROAD_T + 3 + on, 1, 1);
    for (var g = A.ROAD_T; g < A.ROAD_B; g += 6) { R(cx, '#131015', x + 64, g, 7, 6); R(cx, (g / 6 | 0) % 2 ? '#d8202c' : '#f2f2f2', x + 65, g, 5, 5); }   // la reja
    R(cx, '#131015', x - 56, 4, 112, 15); R(cx, '#1d6b3a', x - 55, 5, 110, 13); cx.font = '7px Silkscreen, monospace'; cx.fillStyle = '#f2f2f2'; cx.textAlign = 'center'; cx.fillText('SALIDA BARRANCO', x, 14); cx.textAlign = 'left';
  }
  var hc = {}; function put(id, t) { if (hc[id] === t) return; hc[id] = t; var e = document.getElementById(id); if (e) { e.textContent = t; e.classList.toggle('on', !!t); } }
  function tr(s) { return A.tr(s); }
  function hud() {
    if (G.state !== 'playing' || !G.p) { put('vxUse', ''); put('vxDest', ''); return; } var u = uso(), d = destino(), t = tgt(); put('vxUse', u && !u.flojo ? tr(u.t) : '');
    var m = d[1] == null ? 0 : Math.max(0, Math.abs(d[1] - t.x) * KMPX); put('vxDest', tr(d[0]) + (d[1] == null ? '' : ' · ' + (m > 950 ? (m / 1000).toFixed(1).replace('.', ',') + ' km' : Math.round(m) + ' m')) + (G.foot && G.foot.llaves ? ' · ' + tr('LLAVES') + ' ' + G.foot.llaves : ''));
  }
  function init(api) { A = api; G = api.G; }
  VX.pie = { init: init, VEH: VEH, spec: spec, sprite: sprite, tgt: tgt, bajar: bajar, subir: subir, usar: usar, uso: uso, paso: paso, aparece: aparece, zombi: zombi, estaciones: estaciones, salida: salida, llega: llega, dibuja: dibuja, meta: meta, hud: hud, destino: destino };
})();
