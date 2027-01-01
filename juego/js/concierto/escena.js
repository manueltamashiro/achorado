/* ACHORADO — js/concierto/escena.js: el Gran Concierto visto en 3D (ACH.film.PLANOS.concierto) y su dibujo 2D de respaldo.
   st = { modo: 'llegan'|'toca'|'hablan'|'amanece', plano, s: sueño del público 0..1, beat: 0..1 (se apaga en cada golpe), golpe, mama 0..1,
          amigos: [looks], apagon 0..1, tapada 0..1, cohetes: [{x,y,z,t,c}], solo: bool } */
(function () {
  'use strict';
  var ACH = window.ACH, CN = ACH.cn = ACH.cn || {}, F = ACH.film, K = F && F.cuerpos, D = F && F.deco, Pi = Math.PI;
  var PIEL = [[178, 120, 84], [150, 98, 68], [196, 142, 104], [134, 88, 62]];
  if (K) {
    // los jefes que durmieron y despertaron curados: la misma ropa, otra cara
    ['chofer', 'presidenta', 'chancaca', 'wantan', 'jaranon', 'caserita', 'guardia', 'tinajon', 'general', 'caseritamayor', 'invicto', 'ceo'].forEach(function (k, i) {
      var a = K.LOOKS[k], o = {}, q; if (!a) return; for (q in a) o[q] = a[q]; o.skin = PIEL[i % 4]; o.eyes = undefined; o.mouth = 'closed'; o.rot = 0; o.blood = 0; o.faceBlood = 0; delete o.eyes; K.LOOKS['h_' + k] = o;
    });
    var MA = { H: 26, fem: true, skin: [172, 118, 84], top: [92, 132, 158], slv: 'short', bot: [52, 64, 84], hair: { s: 'largo', c: [52, 42, 38] }, shoe: [222, 220, 214], mouth: 'closed', lips: 1 }, zm = {}, q; K.LOOKS.h_mama = MA;
    for (q in MA) zm[q] = MA[q]; zm.skin = [132, 130, 108]; zm.eyes = 'zombie'; zm.mouth = 'slack'; K.LOOKS.z_mama = zm;
    K.LOOKS.h_quispe = { H: 27.5, fem: true, thin: 1, skin: [186, 134, 98], top: [214, 216, 212], slv: 'long', deco: 'jacket', shirt: [70, 96, 130], bot: [44, 46, 56], hair: { s: 'largo', c: [38, 30, 30] }, glasses: true, shoe: [30, 28, 30], mouth: 'closed' };
    K.LOOKS.tapada = { H: 27.5, fem: true, thin: 1, skin: [214, 204, 190], top: [16, 14, 18], slv: 'long', bot: [14, 12, 16], skirt: { c: [18, 16, 20], len: 1.7 }, hair: { s: 'largo', c: [10, 8, 10] }, shoe: [10, 10, 10], mouth: 'closed' };
  }
  function hs(a, b) { var x = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return x - Math.floor(x); }
  function cl(v, a, b) { return v < a ? a : v > b ? b : v; }
  function ss(a, b, x) { var t = cl((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); }
  function mz(a, b, k) { return a + (b - a) * k; }
  // el público: 13 vecinos, cada uno con su sitio y su turno para dormirse
  var PUB = []; (function () { for (var i = 0; i < 13; i++) { var f = Math.floor(i / 5), c = i % 5; PUB.push({ n: i + 1, x: -3.5 - f * 1.9 - hs(i, 1) * 0.7, y: (c - 2) * 2.1 + (f % 2) * 0.9 - 0.4 + (hs(i, 2) - 0.5) * 0.7, k: 0.08 + 0.84 * hs(i, 5), s: hs(i, 4) * 6 }); } })();
  var ESC = [[2.3, 1.15, -2.9], [2.5, -2.2, 2.9], [3.7, 0.3, -3.05], [3.8, -1.1, 3.05], [1.3, 1.75, -2.6], [5.0, 1.7, -2.8], [5.3, -1.9, 2.8], [6.3, 0.2, 3.1], [1.0, -2.9, 2.6], [5.2, 3.0, -2.5], [6.5, 1.9, 2.9], [7.4, -0.9, 3.1], [6.9, 3.2, -2.9]];
  function concierto(st, t) {
    var X = D.get('concierto'), I = X.items.slice(), pts = X.pts.slice(), own = [], cam, lv = F.Q.lv, am = st.modo === 'amanece', b = st.beat || 0, s = st.s || 0, ap = st.apagon || 0, i, bob = st.modo === 'toca' ? 0.05 * Math.sin(t * Pi * 2 * (st.hz || 1)) : 0;
    // Alexander, en la tarima, mirando a la ciudad (−x)
    var ax = 0.72, ay = -0.45, az = 0.55;
    I.push(K.actor('alex', { x: ax, y: ay, z: az, yaw: Pi, t: t, seed: 2, gt: st.modo === 'hablan' && st.plano === 'mama' ? 'espalda' : 'toca', pose: 'quieto', talk: st.habla === 'alexander' ? 1 : 0,
      set: st.modo === 'toca' || st.modo === 'amanece' ? { h: 0.03, aR: 0.42, sR: 0.24, gR: 0.30, eR: 1.30 + 0.16 * Math.sin(t * 9) * (0.3 + b), aL: 0.80, sL: 0.42, eL: 1.25, lean: 0.07 + bob, hp: 0.14 + bob * 1.4, hy: 0.16 * Math.sin(t * 0.6), lR: 0.12, kR: 0.16 + Math.abs(bob) } : { aR: 0.35, eR: 1.2, sR: 0.22, aL: 0.75, sL: 0.4, eL: 1.2 } }));
    // los que subieron con él
    var am2 = (st.amigos || []).slice(0, lv > 3 ? 4 : lv > 1 ? 7 : 13);
    am2.forEach(function (who, j) { var p = ESC[j], tc = who === 'h_jaranon'; I.push(K.actor(who, { x: p[0], y: p[1], z: p[0] < 4.4 ? az : 0, yaw: p[2], t: t + j * 0.7, seed: j * 1.3, gt: tc ? 'toca' : undefined, pose: 'quieto', talk: st.habla && who.indexOf(st.habla) >= 0 ? 1 : 0, set: tc ? { aR: 0.42, sR: 0.24, gR: 0.3, eR: 1.3 + 0.14 * Math.sin(t * 8), aL: 0.8, sL: 0.42, eL: 1.2 } : (j % 3 === 1 && st.modo === 'toca' ? { aR: 1.25 + 0.12 * Math.sin(t * 7), eR: 1.25, sR: -0.05, aL: 1.25 - 0.12 * Math.sin(t * 7), eL: 1.25, sL: -0.05 } : null), add: { lean: bob, hr: bob * 1.5 } })); });
    // el público: llegan arrastrando los pies, escuchan, se sientan, se duermen
    var lim = lv > 3 ? 5 : lv > 1 ? 8 : 11; PUB.slice(0, st.solo ? Math.min(lim, 7) : lim).forEach(function (p, j) {
      var w = st.modo === 'llegan' ? cl(1 - (t - j * 0.35) / 11, 0, 1) : 0, d = ss(p.k, p.k + 0.14, s), x = p.x - w * 9 + (st.cerca || 0) * 1.2 * (1 - d), y = p.y + w * (p.y > 0 ? 3 : -3), A = K.LIB[w > 0.02 ? 'arrastra' : 'quieto'](t, p.s), B = K.LIB.piso(t, p.s), P = K.mixP ? K.mixP(A, B, d) : (d > 0.5 ? B : A);
      P.hp = mz(P.hp || 0, 0.46, d); P.lid = Math.max(P.lid || 0, d); if (!d && w < 0.02) { P.lean = (P.lean || 0) + bob * 0.8; P.hr = 0.12 * Math.sin(t * 1.4 + p.s); } if (am) { P.hp = mz(0.46, -0.05, ss(3, 7, t - j * 0.4)); P.lid = 1 - ss(3, 6, t - j * 0.4); }
      I.push(K.actor(p.n, { x: x, y: y, yaw: Math.atan2(ay - y, ax - x), t: t, pose: P, zom: 1 - Math.max(d, am ? 1 : 0) }));
    });
    // mamá: en primera fila, desde siempre
    if (st.mama !== undefined) { var md = ss(0.55, 0.98, st.mama), ma = K.mixP ? K.mixP(K.LIB.quieto(t, 1), K.LIB.piso(t, 1), md) : K.LIB[md > 0.5 ? 'piso' : 'quieto'](t, 1); ma.hp = mz(-0.14, 0.42, md); ma.lid = Math.max(ma.lid || 0, md); if (am && st.despierta) { ma.lid = 1 - ss(2, 5, t); ma.hp = mz(0.42, -0.22, ss(2, 6, t)); } I.push(K.actor(st.mama > 0.28 ? 'h_mama' : 'z_mama', { x: -2.05, y: -0.42, yaw: 0, t: t, pose: ma, zom: 1 - ss(0.1, 0.5, st.mama), talk: st.habla === 'mama' ? 1 : 0 })); }
    if (st.tapada > 0.02) I.push(K.actor('tapada', { x: -10.6, y: 4.6, yaw: -0.45, t: t, pose: st.velo ? 'mira' : 'quieto', sil: !st.velo, alpha: st.tapada }));
    (st.cohetes || []).forEach(function (c) { var n = lv > 2 ? 26 : 60, k; if (c.t < 0) { pts.push([c.x, c.y, c.z * (1 + c.t), 0.5, 1, 0.8, 0.5, 0.9]); return; } for (k = 0; k < n; k++) { var a = hs(k, c.s) * Pi * 2, e = Math.acos(hs(k, c.s + 1) * 2 - 1), r = 7 * (1 - Math.exp(-c.t * 2.2)) * (0.8 + 0.2 * hs(k, 3)), f = Math.max(0, 1 - c.t / 2.6); pts.push([c.x + Math.sin(e) * Math.cos(a) * r, c.y + Math.sin(e) * Math.sin(a) * r, c.z + Math.cos(e) * r - 1.3 * c.t * c.t, 0.42, c.c[0], c.c[1], c.c[2], f * (0.6 + 0.4 * hs(k, Math.floor(t * 20)))]); } });
    // notas que salen de la guitarra como polvo de luz
    for (i = 0; i < 26; i++) { var u = (t * 0.22 + i / 26) % 1, g = (st.golpe || 0) * (1 - u); if (g > 0.01) pts.push([ax - 0.6 - u * 5.5, ay + Math.sin(i * 2.4 + t) * (0.3 + u * 2.2), 1.5 + u * 1.5 + 0.2 * Math.sin(t * 3 + i), 0.10, 1, 0.78, 0.42, 0.8 * g]); }
    // cámaras
    var pl = st.plano || 'espalda', d1 = Math.sin(t * 0.13), d2 = Math.sin(t * 0.09 + 1);
    if (pl === 'espalda') cam = { eye: [3.6 + 0.3 * d2, -1.9 + 0.7 * d1, 2.55], at: [-6, 0.3, 0.75], fov: 46, focus: 7, ap: 1.1, far: 1500 };
    else if (pl === 'publico') cam = { eye: [-7.2, 1.3 + 1.2 * d1, 1.5], at: [1.6, -0.5, 1.5], fov: 40, focus: 8.2, ap: 1.6, far: 1500 };
    else if (pl === 'lado') cam = { eye: [-3.0 + 0.3 * d1, -3.5, 1.25], at: [1.6, 0.9, 1.55], fov: 42, focus: 4, ap: 2.2, far: 1500 };
    else if (pl === 'cara') cam = { eye: [-1.15, -1.05 + 0.1 * d1, 1.95], at: [ax, ay, 2.02], fov: 30, focus: 1.95, ap: 3.6, far: 1500 };
    else if (pl === 'mama') cam = { eye: [-0.35, -1.18, 1.55 - 0.45 * ss(0.55, 0.98, st.mama || 0)], at: [-2.05, -0.42, 1.44 - 0.72 * ss(0.55, 0.98, st.mama || 0)], fov: 32, focus: 1.9, ap: 3.4, far: 1500 };
    else if (pl === 'tapada') cam = { eye: [-7.3, 2.6, 1.45], at: [-10.6, 4.6, 1.38], fov: 30, focus: 3.9, ap: 2.6, far: 1500 };
    else if (pl === 'banda') cam = { eye: [-0.9, 2.8 + 0.2 * d1, 1.7], at: [2.9, -0.7, 1.55], fov: 44, focus: 4.4, ap: 1.6, far: 1500 };
    else if (pl === 'arriba') cam = { eye: [9.5, -9 + d1, 7.5], at: [-4, 0.4, 0.2], fov: 46, focus: 14, ap: 0.6, far: 1500 };
    else cam = { eye: [6.5, -5.2, 3.3], at: [-9, 2.5, 0.4], fov: 46, focus: 12, ap: 0.8, far: 1500 };   // 'ciudad'
    // luces: focos de feria que siguen el pulso
    var L = [], on = (1 - ap), c1 = [[1, 0.32, 0.46], [1, 0.62, 0.24], [0.46, 0.55, 1]][(st.cancion || 1) - 1], c2 = [[1, 0.72, 0.30], [0.42, 0.62, 1], [1, 0.74, 0.44]][(st.cancion || 1) - 1], sw = Math.sin(t * 0.8) * 1.4;
    if (!am) {
      L.push({ p: [-0.4, 3.7, 4.3], at: [-4.5, sw, 0], ang: 30, c: c1, k: (1.5 + 2.2 * b) * on * (1 - 0.5 * s), r: 16, halo: 0.9 }); L.push({ p: [-1.1, -1.9, 2.7], c: [1, 0.78, 0.52], k: 2.1 * (on + 0.35 * ap), r: 6 }); L.push({ p: [-0.4, -4.9, 4.3], c: c2, k: (1.0 + 1.6 * b) * on, r: 15, halo: 0.9 }); L.push({ p: [4.6, 0.6, 3.2], c: [0.45, 0.5, 0.95], k: 1.7 * on + 0.5, r: 8 });
      L.push({ p: [-6, 0, 3.9], c: [1, 0.72, 0.42], k: 0.95 * on + 0.1, r: 13 }); if (ap > 0.02) L.push({ p: [1.9, 0.9, 1.7], c: [1, 0.66, 0.34], k: 2.4 * ap, r: 9, halo: 0.25 }, { p: [-4, -1.5, 0.9], c: [1, 0.6, 0.3], k: 1.3 * ap, r: 9 }); if (pl === 'mama') L.push({ p: [-1.0, -1.7, 2.0], c: [1, 0.74, 0.5], k: 2.2, r: 4.5 }, { p: [-3.2, 0.7, 2.1], c: [0.5, 0.56, 1], k: 1.5, r: 4 }); if (pl === 'tapada') L.push({ p: [-8.9, 3.0, 2.1], c: [0.8, 0.82, 1], k: st.velo ? 2.2 : 0.4, r: 5 });
    } else L.push({ p: [-0.9, -1.5, 1.7], c: [1, 0.82, 0.62], k: 2.6, r: 6 }, { p: [-3.1, 0.9, 1.6], c: [1, 0.5, 0.3], k: 1.8, r: 5 }, { p: [-0.2, -2.0, 2.9], c: [1, 0.8, 0.6], k: 1.6, r: 7 });
    (st.cohetes || []).forEach(function (c) { if (c.t > 0 && c.t < 1.4 && L.length < 8) L.push({ p: [c.x * 0.5, c.y * 0.5, 9], c: c.c, k: 3.2 * (1 - c.t / 1.4), r: 26 }); });
    var E = {}, q; for (q in X.env) E[q] = X.env[q]; var N = am ? F.ENVS.ocaso : F.ENVS.noche, kk = am ? 1 : 0.0; for (q in N) E[q] = N[q]; E.hills = 0.5; E.fogD = pl === 'espalda' || pl === 'ciudad' || pl === 'arriba' ? 0.006 : 0.012; E.fogH = 0.03; E.fogMax = 0.9; E.win = mz(0.75, 0.10, am ? 1 : s * 0.55); E.wet = 0.25; E.vol = 1.1; E.expo = am ? 2.1 : 1.62; if (am) { E.sky = [0.24, 0.19, 0.22]; E.gnd = [0.12, 0.09, 0.08]; } if (am) { E.az = 20; E.el = 7; E.sat = 1; E.disc = 2; }
    E.dir = [Math.cos(E.az * Pi / 180) * Math.cos(E.el * Pi / 180), Math.sin(E.az * Pi / 180) * Math.cos(E.el * Pi / 180), Math.sin(E.el * Pi / 180)];
    return { cam: cam, env: E, lights: L.slice(0, 8), items: I, pts: pts, shAt: [-2, 0, 0], fx: {} };
  }
  if (F && F.PLANOS) F.PLANOS.concierto = concierto;

  /* ---------------- el respaldo en 2D ---------------- */
  function plano2d(g, W, H, st, t) {
    var am = st.modo === 'amanece', s = st.s || 0, b = st.beat || 0, k = am ? ['#3a3350', '#c96f4a', '#f0b26a'] : ['#0a0d1c', '#1b1a34', '#3a2440'], gr = g.createLinearGradient(0, 0, 0, H * 0.7), i; gr.addColorStop(0, k[0]); gr.addColorStop(0.65, k[1]); gr.addColorStop(1, k[2]); g.fillStyle = gr; g.fillRect(0, 0, W, H);
    for (i = 0; i < 150; i++) { var x = hs(i, 1) * W, h = (0.02 + 0.07 * hs(i, 2)) * H; g.fillStyle = am ? '#5a4550' : '#14121f'; g.fillRect(x, H * 0.6 - h, W * 0.02, h + 4); if (hs(i, 3) > 0.35 + s * 0.4) { g.fillStyle = 'rgba(255,200,110,' + (am ? 0.15 : 0.7) + ')'; g.fillRect(x + W * 0.006, H * 0.6 - h * 0.6, W * 0.004, H * 0.006); } }
    (st.cohetes || []).forEach(function (c) { if (c.t < 0) return; for (var j = 0; j < 40; j++) { var a = hs(j, c.s) * 6.28, r = H * 0.2 * (1 - Math.exp(-c.t * 2)) * (0.4 + 0.6 * hs(j, 2)); g.fillStyle = 'rgba(' + c.c.map(function (v) { return Math.round(v * 255); }).join(',') + ',' + Math.max(0, 1 - c.t / 2.6) + ')'; g.fillRect(W * (0.5 + c.y / 60) + Math.cos(a) * r, H * 0.22 + Math.sin(a) * r + c.t * c.t * H * 0.02, W * 0.003, W * 0.003); } });
    g.fillStyle = am ? '#4a3a34' : '#120f16'; g.beginPath(); g.moveTo(0, H * 0.72); g.quadraticCurveTo(W / 2, H * 0.58, W, H * 0.72); g.lineTo(W, H); g.lineTo(0, H); g.fill();
    var n = st.solo ? 8 : 16; for (i = 0; i < n; i++) { var px = W * (0.06 + 0.88 * (i + 0.5) / n), py = H * (0.71 + 0.05 * hs(i, 7)), d = ss(hs(i, 5) * 0.84, hs(i, 5) * 0.84 + 0.14, s), sz = H * 0.13; py += d * sz * 0.45 + Math.sin(t * 6 + i) * b * H * 0.006; g.fillStyle = am ? '#2e2528' : '#07060b'; g.beginPath(); g.arc(px, py - sz * 0.78, sz * 0.15, 0, 7); g.fill(); g.fillRect(px - sz * 0.17, py - sz * 0.62, sz * 0.34, sz * 0.8); if (d < 0.9 && !am) { g.fillStyle = 'rgba(255,90,70,' + (0.8 * (1 - d)) + ')'; g.fillRect(px - sz * 0.07, py - sz * 0.8, sz * 0.03, sz * 0.03); g.fillRect(px + sz * 0.04, py - sz * 0.8, sz * 0.03, sz * 0.03); } }
    var ax = W / 2, ay = H * 0.66, z = H * 0.24, lg = g.createRadialGradient(ax, ay - z * 0.5, 0, ax, ay - z * 0.5, H * 0.5); lg.addColorStop(0, 'rgba(255,180,90,' + (0.25 + 0.2 * b) * (1 - (st.apagon || 0) * 0.6) + ')'); lg.addColorStop(1, 'rgba(255,180,90,0)'); g.fillStyle = lg; g.fillRect(0, 0, W, H);
    g.fillStyle = '#1a1216'; g.beginPath(); g.arc(ax, ay - z * 0.82, z * 0.13, 0, 7); g.fill(); g.fillRect(ax - z * 0.14, ay - z * 0.7, z * 0.28, z * 0.72); g.save(); g.translate(ax, ay - z * 0.42); g.rotate(-0.5); g.fillStyle = '#c98a3e'; g.beginPath(); g.ellipse(0, 0, z * 0.2, z * 0.14, 0, 0, 7); g.fill(); g.fillRect(z * 0.15, -z * 0.02, z * 0.4, z * 0.04); g.restore();
  }
  CN.escena = { plano2d: plano2d, ESC: ESC };
})();
