/* ACHORADO — js/engine/arsenal.js: cuchillos y armas de fuego que se recogen de la calle (ARSENAL.md).
   Son sueltos de armas.js (E agarrar, F lanzar, O cambiar con la correa): aquí está lo que les falta a los de siempre:
   la munición, apuntar (N o clic derecho), recargar (R), el disparo (un rayo con altura), el retroceso, las poses, el modelo 3D
   y el dibujo en las vistas clásicas. El cargador viaja en held.dur: balas puestas + 1 (así un arma vacía no es «sin dato»).
   API: ACH.arsenal = { G, K, S, armed(p), ammo(p), step(G,p,dt,I), spd(p), pose(), body(), mesh(id), flashMesh(), drawFx, draw2d, botin(out), espalda(G,z), sites(), fire(G) } */
(function () {
  'use strict';
  var ACH = window.ACH = window.ACH || {}, D2R = Math.PI / 180, TAU = Math.PI * 2;
  // balas: cargador · cd: entre tiros · sp: dispersión al caderazo (apuntando, ×0,3) · R: alcance · per: cuántos más atraviesa · pat: patada · rec: recarga (uno: por cartucho)
  var GUNS = {
    revolver: { n: 'revólver', am: 'balas', balas: 6, dmg: 2.2, cd: 0.36, sp: 0.030, R: 420, knock: 70, ruido: 250, pat: 1.0, rec: 1.5, trae: 12, sh: 2, lar: 0,
      desc: 'Seis tiros y mucha paciencia. Del cajón del vigilante.' },
    pistola: { n: 'pistola', am: 'balas', balas: 12, dmg: 1.5, cd: 0.17, sp: 0.034, R: 400, knock: 50, ruido: 230, pat: 0.6, rec: 1.1, trae: 18, sh: 1.4, lar: 0,
      desc: 'Doce tiros, rápida de recargar.' },
    escopeta: { n: 'escopeta', am: 'cartuchos', balas: 5, dmg: 0.75, perd: 8, cd: 0.80, sp: 0.115, R: 200, knock: 130, ruido: 310, pat: 2.2, rec: 0.48, uno: true, trae: 8, sh: 4, lar: 1,
      desc: 'De cerca no perdona. De lejos, puro ruido.' },
    rifle: { n: 'rifle de caza', am: 'cartuchos', balas: 5, dmg: 5, cd: 1.0, sp: 0.022, R: 760, per: 2, knock: 110, ruido: 300, pat: 1.8, rec: 1.9, trae: 8, sh: 3.4, lar: 1, mira: 26,
      desc: 'Llega hasta la otra cuadra y atraviesa a dos.' },
    metralleta: { n: 'metralleta', am: 'balas', balas: 24, dmg: 0.8, cd: 0.085, auto: true, sp: 0.060, R: 340, knock: 26, ruido: 240, pat: 0.38, rec: 1.6, trae: 30, sh: 1.0, lar: 0,
      desc: 'Mantén apretado y reza que alcance.' }
  };
  var CUCHILLOS = {
    navaja: { n: 'navaja', txt: ['¡ZAS!', '¡CHIC!', '¡TAC!'], hold: { dmg: 1.0, range: 19, arc: 75, knock: 18, cd: 0.17, cost: 4, noise: 16, dur: 0.18, frame: 0.06, hits: 30 }, fly: 2.5, esp: 3, desc: 'Chiquita y callada. Por la espalda, letal.' },
    cuchillo: { n: 'cuchillo de cocina', txt: ['¡ZAS!', '¡CHAS!', '¡TOMA!'], hold: { dmg: 1.7, range: 22, arc: 90, knock: 25, cd: 0.25, cost: 6, noise: 24, dur: 0.22, frame: 0.07, hits: 22 }, fly: 3.5, esp: 2.2, desc: 'De la cebichería. Se puede lanzar.' }
  };
  var K = { jefe: 0.45, cabeza: 2.2, mano: 15.5, asist: 0.55, asistDedo: 0.10, culata: { dmg: 0.9, range: 21, arc: 90 * D2R, knock: 70, cd: 0.5, cost: 8, noise: 60, dur: 0.30, frame: 0.10 }, zomR: 8 };
  // dónde hay armas: [arma, c, r] (baldosas; si cae en pared, lo libre más cercano). Las mejores, más adentro
  var SITE = {
    gambetta: [['navaja', 27, 32], ['revolver', 19, 12], ['pistola', 57, 32], ['escopeta', 84, 10]],
    miraflores: [['cuchillo', 19, 27], ['pistola', 27, 30], ['metralleta', 99, 42], ['rifle', 159, 12]],
    costaverde: [['cuchillo', 15, 28], ['revolver', 30, 23], ['escopeta', 86, 2], ['rifle', 193, 16]],
    barranco: [['navaja', 25, 75], ['revolver', 27, 60], ['escopeta', 76, 42], ['metralleta', 176, 25]],
    jesusmaria: [['cuchillo', 17, 53], ['pistola', 36, 52], ['rifle', 81, 24], ['metralleta', 117, 20]],
    sanfelipe: [['navaja', 6, 45], ['revolver', 9, 15], ['escopeta', 37, 10], ['pistola', 99, 32]],
    pueblolibre: [['cuchillo', 11, 50], ['revolver', 10, 23], ['escopeta', 109, 52], ['rifle', 159, 52]],
    loreto: [['navaja', 10, 53], ['pistola', 33, 52], ['revolver', 47, 16], ['metralleta', 119, 52]],
    lince: [['navaja', 224, 11], ['pistola', 205, 11], ['escopeta', 179, 12], ['metralleta', 192, 3]],
    galeon: [['cuchillo', 117, 57], ['revolver', 124, 61], ['escopeta', 129, 45]],
    sanisidro: [['navaja', 11, 54], ['pistola', 41, 54], ['metralleta', 81, 54], ['rifle', 143, 36]]
  };
  var S = { W: null, cd: 0, rel: 0, relMax: 1, aim: 0, kick: 0, flash: 0, hot: 0, auto: 0, lleno: true, tr: [], ang: 0, id: null, seco: 0, roll: 0 };
  function call(o, f) { if (!o || typeof o[f] !== 'function') return null; try { return o[f].apply(o, Array.prototype.slice.call(arguments, 2)); } catch (e) { return null; } }
  function tr(s) { var r = call(ACH.i18n, 'tr', s); return r == null ? s : r; }
  function sfx(n, d) { call(ACH.audio, 'emit', n, d); }
  function toast(s) { call(ACH.hud, 'toast', s); }
  function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
  function wrapA(a) { return Math.atan2(Math.sin(a), Math.cos(a)); }
  function P0() { return ACH.G && ACH.G.player; }
  function fp() { return !!(ACH.primera && ACH.primera.active()); }
  function real() { return !!(ACH.agreste && ACH.agreste.on()); }
  function gunOf(p) { p = p || P0(); return p && p.held ? GUNS[p.held.id] || null : null; }
  function armed(p) { return !!gunOf(p); }
  function inv(id) { return (ACH.inv && ACH.inv.count && ACH.inv.count(id)) | 0; }
  function load(p) { return Math.max(0, Math.round(p.held.dur) - 1); }
  function ammo(p) { p = p || P0(); var g = gunOf(p); return g ? { gun: g, id: p.held.id, n: load(p), max: g.balas, res: inv(g.am), am: g.am } : null; }

  /* ---------------- Registro: sueltos, munición, íconos ---------------- */
  function mk(w, h, f, ax, ay) { var c = document.createElement('canvas'); c.width = w; c.height = h; f(c.getContext('2d')); c.ax = ax; c.ay = ay; c.fw = 0; c.fh = 0; return c; }
  function paint(g, L) { L.forEach(function (q) { g.fillStyle = q[0]; g.fillRect(q[1], q[2], q[3], q[4]); }); }
  var N0 = '#141216', MT = '#5c6570', MH = '#9aa4b0', WD = '#8a5a2b', WH = '#b9783a', BK = '#2b2d33', BH = '#4a4d55';
  // de perfil, la boca a la derecha; el ancla, en la mano
  var ART = {
    revolver: [17, 10, 4, 6, [[N0, 3, 1, 14, 5], [N0, 1, 4, 5, 6], [MT, 4, 2, 12, 2], [MH, 9, 2, 7, 1], [MH, 6, 3, 4, 2], [WD, 2, 5, 3, 4], [WH, 2, 5, 1, 3], [MH, 15, 1, 1, 1]]],
    pistola: [16, 10, 4, 6, [[N0, 1, 1, 15, 5], [N0, 1, 4, 6, 6], [BH, 2, 2, 13, 2], [BK, 2, 4, 9, 1], [BK, 2, 5, 4, 4], [MH, 14, 2, 1, 1]]],
    escopeta: [30, 9, 9, 5, [[N0, 8, 1, 22, 5], [N0, 0, 3, 11, 5], [MT, 10, 2, 19, 1], [BK, 10, 3, 16, 2], [WH, 15, 4, 7, 2], [WD, 1, 4, 8, 3], [WH, 1, 4, 7, 1], [MH, 27, 2, 2, 1]]],
    rifle: [33, 10, 10, 6, [[N0, 9, 3, 24, 4], [N0, 0, 4, 12, 5], [N0, 11, 0, 10, 3], [BH, 12, 1, 8, 1], [MT, 10, 4, 22, 1], [WD, 1, 5, 9, 3], [WH, 10, 5, 11, 1], [WH, 1, 5, 8, 1], [MH, 31, 4, 1, 1]]],
    metralleta: [22, 13, 8, 6, [[N0, 2, 1, 17, 6], [N0, 18, 2, 4, 3], [N0, 7, 6, 5, 7], [BH, 3, 2, 15, 2], [BK, 3, 4, 15, 2], [BK, 8, 6, 3, 6], [MT, 18, 3, 3, 1], [BK, 0, 2, 3, 1], [BK, 0, 2, 1, 5]]]
  };
  // los cuchillos siguen la regla de las armas de la correa: punta arriba a la derecha, ancla en el mango
  function blade(len, col, hi, mango, w) { return mk(len + 6, len + 6, function (g) { var H = len + 5, i; for (i = 0; i < 5; i++) { g.fillStyle = N0; g.fillRect(i, H - i - 2, 4, 4); } for (i = 5; i < len + 3; i++) { g.fillStyle = N0; g.fillRect(i, H - i - w, 2 + w, 2 + w); } for (i = 0; i < 5; i++) { g.fillStyle = mango; g.fillRect(i + 1, H - i - 1, 2, 2); } for (i = 5; i < len + 2; i++) { g.fillStyle = col; g.fillRect(i + 1, H - i - w + 1, w, w); g.fillStyle = hi; g.fillRect(i + 1, H - i - w + 1, 1, 1); } }, 2, len + 3); }
  function icon(s, rot) { return mk(12, 12, function (g) { var k = Math.min(11 / s.width, 11 / s.height, 1); g.imageSmoothingEnabled = k < 0.75; if (rot) { g.translate(6, 6); g.rotate(-Math.PI / 4); g.translate(-6, -6); k = Math.min(1, 14 / s.width); } g.drawImage(s, 6 - s.width * k / 2, 6 - s.height * k / 2, s.width * k, s.height * k); }, 6, 11); }
  var hecho = false;
  function registra() {
    if (hecho || !ACH.armas || !ACH.armas.define) return hecho; hecho = true;
    var SP = ACH.sprites = ACH.sprites || {}, P = SP.props = SP.props || {}, IT = SP.items = SP.items || {}, id, D = ACH.inv && ACH.inv.defs;
    P.ar_navaja = blade(9, '#c8ccd4', '#f4f6fa', '#3a2a20', 1); P.ar_cuchillo = blade(13, '#c8ccd4', '#f4f6fa', '#6a3a1a', 2);
    for (id in ART) (function (a) { P['ar_' + id] = mk(a[0], a[1], function (g) { paint(g, a[4]); }, a[2], a[3]); })(ART[id]);
    for (id in GUNS) { IT[id] = icon(P['ar_' + id], GUNS[id].lar); var h = {}, k; for (k in K.culata) h[k] = K.culata[k]; h.kind = id; h.hitText = [['¡CULATAZO!'], ['¡TOC!', '¡CULATAZO!', '¡PAF!']];
      var d = ACH.armas.define(id, { name: GUNS[id].n, spr: 'ar_' + id, mode: 'hand', lift: 5, hold: h, swingArt: true, fly: { sp: 200, fric: 2.4, dmg: 1, knock: 50, slow: 0.6, pierce: 1 } }); d.balas = GUNS[id].balas; d.arma = true; }
    for (id in CUCHILLOS) { var c = CUCHILLOS[id], q = {}; for (k in c.hold) q[k] = c.hold[k]; q.kind = id; q.arc = c.hold.arc * D2R; q.hitText = [[c.txt[0]], c.txt]; IT[id] = icon(P['ar_' + id]);
      var e = ACH.armas.define(id, { name: c.n, spr: 'ar_' + id, mode: 'hand', lift: 5, hold: q, swingArt: true, fly: { sp: 330, fric: 1.1, dmg: c.fly, knock: 40, slow: 0.5, pierce: 1 }, breakSfx: 'skate.break', breakText: id === 'navaja' ? '¡Se rompió la navaja!' : '¡Se rompió el cuchillo!' }); e.arma = true; }
    IT.balas = mk(12, 12, function (g) { [[1, 4], [5, 2], [9, 5]].forEach(function (q) { paint(g, [[N0, q[0] - 1, q[1] - 1, 4, 8], ['#c9a23a', q[0], q[1] + 2, 2, 4], ['#b0683a', q[0], q[1], 2, 2], ['#f2dc8a', q[0], q[1] + 2, 1, 3]]); }); }, 6, 11);
    IT.cartuchos = mk(12, 12, function (g) { [[1, 3], [6, 1]].forEach(function (q) { paint(g, [[N0, q[0] - 1, q[1] - 1, 6, 10], ['#c8302a', q[0], q[1], 4, 5], ['#f06a5a', q[0], q[1], 1, 5], ['#c9a23a', q[0], q[1] + 5, 4, 3]]); }); }, 6, 11);
    if (D) {
      D.balas = { name: 'BALAS', unit: 'bala', plural: 'balas', stack: 90, fx: 'MUNICIÓN · REVÓLVER, PISTOLA, METRALLETA', desc: 'Para lo que tenga cañón corto. R recarga.', msg: 'Se usan con un arma en la mano (R recarga).', tint: '#c9a23a' };
      D.cartuchos = { name: 'CARTUCHOS', unit: 'cartucho', plural: 'cartuchos', stack: 40, fx: 'MUNICIÓN · ESCOPETA Y RIFLE', desc: 'Rojos y gordos. Para la escopeta y el rifle. R recarga.', msg: 'Se usan con un arma en la mano (R recarga).', tint: '#c8302a' };
    }
    return true;
  }
  /* ---------------- En la calle ---------------- */
  function spot(c, r) { var W = ACH.world, T = W.T, x0 = (c + 0.5) * T, y0 = (r + 0.5) * T; for (var n = 0; n < 14; n++) for (var k = 0; k < (n ? 10 : 1); k++) { var x = x0 + Math.cos(k * 0.628) * n * 8, y = y0 + Math.sin(k * 0.628) * n * 8; if (!W.collideCircle(x, y, 6)) return { x: x, y: y }; } return null; }
  function build() {
    S.W = ACH.world; S.sucio = false; S.list = []; S.id = null; if (call(ACH.tocada, 'active') || !ACH.armas) return;
    (SITE[ACH.mundo ? ACH.mundo.here() : 'gambetta'] || []).forEach(function (q) {
      if (ACH.world.cerro) return; var o = spot(q[1], q[2]), L = o && ACH.armas.spawnLoose(q[0], o.x, o.y, 0, 0); if (!L) return; L.fijo = true; L.bono = GUNS[q[0]] ? GUNS[q[0]].trae : 0; S.list.push(L);
    });
  }
  function enSuelo() { return (S.list || []).filter(function (L) { return L.state === 'idle' && ACH.armas.loose.indexOf(L) >= 0; }); }
  if (ACH.rumbo) ACH.rumbo.add(function () { return S.W === ACH.world ? enSuelo().map(function (L) { return { x: L.x, y: L.y, dx: 0, dy: 0, k: 'item', open: true, label: L.def.name.toUpperCase() }; }) : []; });
  // «quien lleva arma encuentra munición»: entities.js → inventario.js roll()
  function tiene(am) { var p = P0(), B = call(ACH.equipo, 'correa') || [], g = gunOf(p); if (g && g.am === am) return true; return B.some(function (b) { return b && GUNS[b.id] && GUNS[b.id].am === am; }); }
  function botin(out) {
    var b = tiene('balas'), c = tiene('cartuchos'), r = Math.random(); if (r >= (b || c ? 0.24 : 0.03)) return;
    if (c && (!b || Math.random() < 0.45)) out.push({ id: 'cartuchos', n: 1 + Math.floor(Math.random() * 3) }); else out.push({ id: 'balas', n: 3 + Math.floor(Math.random() * 5) });
  }
  // por la espalda, al que no te ha visto
  function espalda(G, z) { var p = G.player, c = p.held && CUCHILLOS[p.held.id]; if (!c || z.boss || z.jefe || !(z.state === 'deambular' || z.state === 'investigar')) return 1; if (ACH.fx && ACH.fx.text && !p.agacha) ACH.fx.text(z.x, z.y - 34, '¡POR LA ESPALDA!', '#d8e6c8'); return p.agacha ? 1.2 : c.esp; }

  /* ---------------- El paso: apuntar, disparar, recargar ---------------- */
  function step(G, p, dt, I) {
    registra(); if (S.W !== ACH.world || S.sucio) build();
    var g = gunOf(p), down = I.down('Space') || (!fp() && I.mouse.down), hit = I.pressed('Space') || (!fp() && I.mouse.clicked);
    S.cd = Math.max(0, S.cd - dt); S.kick *= Math.exp(-dt * 9); S.hot = Math.max(0, S.hot - dt); S.seco = Math.max(0, S.seco - dt);
    var h = p.held; if (h && h.L && h.L.bono) { var b = h.L.bono; h.L.bono = 0; h.L.fijo = false; var am = GUNS[h.id].am, left = ACH.inv ? ACH.inv.add(am, b) : 0; if (left > 0) call(ACH.inv, 'drop', p.x, p.y, [{ id: am, n: left }]); toast(tr(h.L.def.name.toUpperCase()) + '  +' + b + ' ' + tr(am)); call(ACH.tuto, 'vez', 'arma.fuego', 'Arma en la mano: dispara como golpeas, apunta con la guardia (N o clic derecho) y R recarga. La bulla los llama a todos', 'KeyR'); }
    else if (h && h.L && h.L.fijo) { h.L.fijo = false; if (CUCHILLOS[h.id]) call(ACH.tuto, 'vez', 'arma.filo', 'Cuchillo: rápido y callado. Por la espalda, al que no te ha visto, pega el triple. F lo lanza', 'KeyF'); }
    if (!g) { S.aim = 0; S.rel = 0; S.id = null; p.apunta = false; return; }
    if (S.id !== h.id) { S.id = h.id; S.rel = 0; S.cd = 0.25; S.lleno = true; S.aim = 0; if (I.mouse.down || I.down('Space')) S.lleno = false; }
    if (!down) S.lleno = true;   // semiautomática: un tiro por pulsación
    var n = load(p), res = inv(g.am), nada = !n && !res, want = !nada && I.down('KeyN') && !p.running;
    S.aim += ((want ? 1 : 0) - S.aim) * (1 - Math.exp(-dt * 13)); if (S.aim < 0.003) S.aim = 0;
    p.apunta = want || S.hot > 0; if (p.apunta) { var fa = aimAng(G, p); S.ang = fa; p.faceAng = fa; p.dir = ACH.ent.dirFromVec(Math.cos(fa), Math.sin(fa)); }
    if (I.pressed('KeyR')) reload(p, g, n, res);
    if (S.rel > 0) {
      if (hit && g.uno && n > 0) S.rel = 0; else {
        S.rel -= dt; if (S.rel <= 0) { var put = g.uno ? 1 : Math.min(g.balas - n, res); if (put > 0 && call(ACH.inv, 'take', g.am, put)) { h.dur = n + put + 1; if (h.L) h.L.dur = h.dur; n += put; res -= put; } S.rel = 0; if (g.uno && n < g.balas && res > 0) { S.rel = S.relMax = g.rec; sfx('arma.cartucho', { x: p.x, y: p.y }); } else sfx('arma.lista', { x: p.x, y: p.y }); }
        return;
      }
    }
    if (nada) { if (hit && S.seco <= 0) { S.seco = 6; toast('Sin munición: a culatazos. Busca más o cambia de arma (O)'); } return; }
    if (!n) { if (hit) sfx('arma.seca', { x: p.x, y: p.y }); if (S.cd <= 0) reload(p, g, n, res); return; }
    if (p.stunT > 0 || !(g.auto ? down && (S.lleno || hit || S.ult) : hit || (S.buf > 0 && S.cd <= 0))) { if (!down) S.ult = false; if (S.buf > 0) S.buf -= dt; return; }
    if (S.cd > 0) { if (hit && S.cd < 0.25) S.buf = 0.28; return; }
    S.buf = 0; S.ult = true; p.atkBuf = 0; fire(G, p, g);
  }
  function reload(p, g, n, res) { if (S.rel > 0 || n >= g.balas) return false; if (!res) { if (S.seco <= 0) { S.seco = 3; toast('No te queda munición'); sfx('arma.seca', { x: p.x, y: p.y }); } return false; } S.rel = S.relMax = g.rec; sfx(g.uno ? 'arma.cartucho' : 'arma.cargador', { x: p.x, y: p.y }); return true; }
  function spd(p) { return !gunOf(p) ? 1 : 1 - 0.42 * S.aim - (S.hot > 0 ? 0.12 : 0) - (S.rel > 0 ? 0.15 : 0); }

  // hacia dónde apunta en el mundo (ángulo en planta)
  function aimAng(G, p) {
    if (fp()) return ACH.primera.S.yaw;
    var m = ACH.input.mouse, raton = (m.down || ratonVivo()) && !(ACH.touch && ACH.touch.on), b = null, bs = 1e9, i, z, Z = G.zombies || [];
    if (raton) {
      for (i = 0; i < Z.length; i++) { z = Z[i]; if (z.state === 'muerto' || z.social) continue; var d = Math.min(Math.hypot(z.x - m.wx, z.y - 13 - m.wy), Math.hypot(z.x - m.wx, z.y - m.wy)); if (d < 15 && d < bs) { bs = d; b = z; } }
      if (b) return Math.atan2(b.y - p.y, b.x - p.x); if (Math.hypot(m.wx - p.x, m.wy - p.y) > 10) return Math.atan2(m.wy - p.y, m.wx - p.x);
    }
    var f = ACH.ent.facingAng ? ACH.ent.facingAng(p) : p.faceAng || 0, g = gunOf(p); if (typeof f !== 'number') f = p.faceAng || 0;
    for (i = 0; i < Z.length; i++) { z = Z[i]; if (z.state === 'muerto' || z.social) continue; var dx = z.x - p.x, dy = z.y - p.y, D = Math.hypot(dx, dy); if (D > g.R || D < 2) continue; var da = Math.abs(wrapA(Math.atan2(dy, dx) - f)); if (da > K.asist && !(D < 40 && da < 1.3)) continue; if (ACH.world.los && !ACH.world.los(p.x, p.y, z.x, z.y)) continue; var sc = D + da * 120; if (sc < bs) { bs = sc; b = z; } }
    return b ? Math.atan2(b.y - p.y, b.x - p.x) : f;
  }
  var mT = -1e9; window.addEventListener('mousemove', function () { mT = performance.now(); }, true);
  function ratonVivo() { return performance.now() - mT < 2500; }
  function zAt(x, y, e) { try { return ACH.iso3d && (ACH.iso3d.on() || real()) ? ACH.iso3d.zAt(x, y, e) || 0 : 0; } catch (er) { return 0; } }

  // el rayo: {o, d} en el mundo con altura; en las vistas de afuera va a la altura del pecho
  function ray(G, p) {
    var a = aimAng(G, p), gz = zAt(p.x, p.y, p) + (p.z || 0), o, d, t0 = 0;
    if (!fp()) return { o: [p.x, p.y, gz + 14], d: [Math.cos(a), Math.sin(a), 0], t0: 6, plano: true };
    var C = real() ? ACH.agreste.CAM : null, V = ACH.render.VIEW, pt = C ? C.pitch : Math.atan(ACH.primera.S.pitch / (V.h * 0.9)); a = C ? C.yaw : a;
    o = C ? C.eye.slice() : [p.x, p.y, gz + 24]; d = [Math.cos(a) * Math.cos(pt), Math.sin(a) * Math.cos(pt), Math.sin(pt)];
    t0 = Math.max(2, (p.x - o[0]) * d[0] + (p.y - o[1]) * d[1] + 3);   // en tercera persona la cámara va detrás: lo que está entre ella y Alexander no estorba
    if ((ACH.touch && ACH.touch.on) || call(ACH.mando, 'active')) asist(G, o, d, t0);
    return { o: o, d: d, t0: t0 };
  }
  function asist(G, o, d, t0) {   // con el dedo o el mando, la mira se pega un poco
    var b = null, bs = K.asistDedo; (G.zombies || []).forEach(function (z) { if (z.state === 'muerto' || z.social) return; var v = [z.x - o[0], z.y - o[1], zAt(z.x, z.y, z) + 17 - o[2]], l = Math.hypot(v[0], v[1], v[2]); if (l < t0 || l > 420) return; var c = (v[0] * d[0] + v[1] * d[1] + v[2] * d[2]) / l, an = Math.acos(clamp(c, -1, 1)); if (an < bs) { bs = an; b = [v[0] / l, v[1] / l, v[2] / l]; } }); if (b) { d[0] = b[0]; d[1] = b[1]; d[2] = b[2]; }
  }
  function alto(pr) { var k = ACH.inter && ACH.inter.kindOf ? ACH.inter.kindOf(pr.k) : null; if (pr.coche) return 20; if (k) return k.h || 20; return pr.tall || pr.tree ? 90 : Math.min(60, Math.max(8, (pr.ry1 - pr.ry0) * 0.7 || 24)); }
  function caja(pr, o, d) {   // entrada del rayo a la huella del prop (en planta)
    var a = -1e9, b = 1e9, i, lo, hi; for (i = 0; i < 2; i++) { lo = i ? pr.y0 : pr.x0; hi = i ? pr.y1 : pr.x1; if (Math.abs(d[i]) < 1e-6) { if (o[i] < lo || o[i] > hi) return -1; continue; } var u = (lo - o[i]) / d[i], v = (hi - o[i]) / d[i]; if (u > v) { var w = u; u = v; v = w; } if (u > a) a = u; if (v < b) b = v; } return b < Math.max(0, a) ? -1 : Math.max(0, a);
  }
  // recorre un tiro. Devuelve {t, k: 'aire'|'pared'|'suelo'|'prop'|'zombie'|'jefe', z: [zombies], pr}
  function trace(G, R, g, jefes) {
    var W = ACH.world, T = W.T, o = R.o, d = R.d, pl = Math.hypot(d[0], d[1]) || 1e-6, end = g.R + R.t0, out = { t: end, k: 'aire', z: [] }, t, i, x, y, z;
    for (t = R.t0; t < end; t += 5) { x = o[0] + d[0] * t; y = o[1] + d[1] * t; z = o[2] + d[2] * t; if (W.isSolidTile(Math.floor(x / T), Math.floor(y / T))) { out.t = t; out.k = 'pared'; break; } if (!R.plano && z < zAt(x, y) + 0.4) { out.t = t; out.k = 'suelo'; break; } }
    for (i = 0; i < W.props.length; i++) { var pr = W.props[i]; if (!(pr.fw > 0) || pr.broken || pr.armas || (ACH.coche && pr.coche && pr.coche === ACH.coche.v())) continue; if (Math.abs(pr.x - o[0]) > end + 80 || Math.abs(pr.y - o[1]) > end + 80) continue; t = caja(pr, o, d); if (t < R.t0 || t >= out.t) continue; if (o[2] + d[2] * t - zAt(pr.x, pr.y) > (R.plano ? Math.max(alto(pr), 0) : alto(pr))) continue; out.t = t; out.k = 'prop'; out.pr = pr; }
    var H = []; (G.zombies || []).forEach(function (q) {
      if (q.state === 'muerto' || q.hp <= 0) return; var dx = q.x - o[0], dy = q.y - o[1], s = (dx * d[0] + dy * d[1]) / (pl * pl), lat = Math.abs(dx * d[1] - dy * d[0]) / pl; if (s < R.t0 - 6 || s > out.t + 4 || lat > K.zomR + (q.boss || q.jefe ? 4 : 0)) return;
      var hz = o[2] + d[2] * s - zAt(q.x, q.y, q) - (q.z || 0), tope = q.loco === 'gusano' ? 11 : q.boss || q.jefe ? 42 : q.type === 'escolar' ? 27 : 32; if (!R.plano && (hz < -1 || hz > tope)) return; H.push({ z: q, t: s, cabeza: !R.plano && hz > tope * 0.76 && lat < 5.5 && q.loco !== 'gusano' });
    });
    H.sort(function (a, b) { return a.t - b.t; }); H = H.slice(0, 1 + (g.per || 0)); if (H.length) { out.z = H; if (H.length > (g.per || 0)) { out.t = H[H.length - 1].t; out.k = 'zombie'; } }
    if (jefes) { var N = ACH.nivel, A = ACH.aves, st = 9; for (t = R.t0 + 4; t < out.t; t += st) { x = o[0] + d[0] * t; y = o[1] + d[1] * t; z = o[2] + d[2] * t; var hz2 = z - zAt(x, y); if (R.plano || hz2 < 48) { if (call(N, 'onProjectile', G, { x: x, y: y, z: R.plano ? 14 : hz2, r: 8, dmg: jefes, kind: 'bala', bees: 2, vx: d[0] * 400, vy: d[1] * 400 }) === true) { out.t = t; out.k = 'jefe'; out.z = out.z.filter(function (q) { return q.t < t; }); break; } } if (A && A.hitPoint && hz2 > 18 && call(A, 'hitPoint', G, x, y, hz2, 9, 2, 'stone')) { out.t = t; out.k = 'jefe'; break; } } }
    return out;
  }
  function boca(p) {   // la punta del cañón, para el fogonazo y la estela
    var g = gunOf(p), a = fp() ? ACH.primera.S.yaw : S.ang, l = g && g.lar ? 20 : 13, z = zAt(p.x, p.y, p) + (p.z || 0) + K.mano + 2;
    if (fp() && real() && !(ACH.agreste.tp() > 0.3)) { var C = ACH.agreste.CAM, cp = Math.cos(C.pitch), sd = 3.4 * (1 - S.aim); return [C.eye[0] + Math.cos(C.yaw) * cp * 22 - Math.sin(C.yaw) * sd, C.eye[1] + Math.sin(C.yaw) * cp * 22 + Math.cos(C.yaw) * sd, C.eye[2] + Math.sin(C.pitch) * 22 - 3.2]; }
    return [p.x + Math.cos(a) * l - Math.sin(a) * 3, p.y + Math.sin(a) * l + Math.cos(a) * 3, z];
  }
  function fire(G, p, g) {
    p = p || G.player; g = g || gunOf(p); if (!g) return null; var h = p.held, B = boca(p), M = ACH.agreste, n = g.perd || 1, i, k, hits = 0, res = null;
    h.dur = Math.max(1, h.dur - 1); if (h.L) h.L.dur = h.dur; S.cd = g.cd; S.hot = 0.55; S.flash = 0.055; S.roll = Math.random() * TAU; p.apunta = true; S.ang = aimAng(G, p);
    var R = ray(G, p), sp = g.sp * (1 - 0.72 * S.aim) * (p.moving ? (p.running ? 1.9 : 1.3) : 1) * (1 + S.kick * (g.auto ? 0.9 : 0.25)), H = new Map(); if (g.mira && S.aim > 0.8) sp *= 0.25; if (g.perd) sp = g.sp * (1 - 0.3 * S.aim);
    for (i = 0; i < n; i++) {
      var a1 = Math.random() * TAU, r1 = Math.sqrt(Math.random()) * (g.perd && !i ? 0 : sp), d = R.d, s = [-d[1], d[0], 0], l = Math.hypot(s[0], s[1]) || 1, u; s = [s[0] / l, s[1] / l, 0]; u = [-s[1] * d[2], s[0] * d[2], s[1] * d[0] * -1 + s[0] * d[1]];
      var c1 = Math.cos(a1) * r1, c2 = R.plano ? 0 : Math.sin(a1) * r1, q = { o: R.o, d: [d[0] + s[0] * c1 + u[0] * c2, d[1] + s[1] * c1 + u[1] * c2, d[2] + u[2] * c2], t0: R.t0, plano: R.plano }, o = trace(G, q, g, i ? 0 : g.dmg * n * (g.perd ? 0.6 : 1) * K.jefe);
      var E = [q.o[0] + q.d[0] * o.t, q.o[1] + q.d[1] * o.t, q.o[2] + q.d[2] * o.t]; if (!i) res = o;
      estela(B, E, g.perd ? 0.45 : 1);
      o.z.forEach(function (w) { var e = H.get(w.z) || { d: 0, cab: false, t: w.t }; e.d += g.dmg * (w.cabeza ? K.cabeza : 1); e.cab = e.cab || w.cabeza; H.set(w.z, e); });
      if (o.k === 'prop') { if (o.pr.coche) { o.pr.coche.hp = Math.max(1, o.pr.coche.hp - 2); } else if (i < 3 && call(ACH.inter, 'damageProp', G, o.pr, g.dmg * (g.perd ? 2 : 1) >= 2 ? 2 : 1, 'stone')) hits++; choque(E, 'metal'); } else if (o.k === 'pared' || o.k === 'suelo') choque(E, o.k); else if (o.k === 'jefe') { hits++; choque(E, 'carne'); }
    }
    H.forEach(function (e, z) {
      var jef = z.boss || z.jefe, dx = z.x - p.x, dy = z.y - p.y, D = Math.hypot(dx, dy) || 1, nx = dx / D, ny = dy / D, kd = call(ACH.ent, 'hitZombie', G, z, nx, ny, { from: { x: p.x, y: p.y }, dmg: e.d * (jef ? K.jefe * 1.6 : 1), knock: g.knock * (g.perd ? clamp(1.3 - D / 200, 0.3, 1) : 1), src: 'bala' });
      if (kd === undefined || kd === null) { sfx('stone.hit.metal', { x: z.x, y: z.y }); return; }
      hits++; if (e.cab && ACH.fx && ACH.fx.text) ACH.fx.text(z.x, z.y - 36, '¡EN LA CABEZA!', '#ffe500'); call(ACH.fx, 'hit', G, z, nx, ny, kd, hits === 1); sfx('hit.generic', { x: z.x, y: z.y, type: z.type, killed: kd }); if (kd) sfx('kill', { x: z.x, y: z.y, type: z.type });
      if (G.hitstop > 0.03) G.hitstop = 0.03;   // el tiro no congela el cuadro como un guitarrazo
    });
    S.kick = Math.min(1.6, S.kick + 0.25 + g.pat * 0.45); if (fp()) ACH.primera.S.pitch = Math.min(ACH.primera.P ? ACH.primera.P.pitchMax || 70 : 70, ACH.primera.S.pitch + g.pat * (1.5 + Math.random() * 1.2) * (1 - 0.35 * S.aim));
    call(ACH.fx, 'shake', g.sh, 0.09); sfx('arma.' + h.id, { x: p.x, y: p.y }); call(ACH.ent, 'emitNoise', G, p.x, p.y, g.ruido); call(ACH.armas, 'breakInvis', G, 'hit');
    if (ACH.render && ACH.render.addLight) ACH.render.addLight(B[0], B[1] - 14, g.lar ? 64 : 46, '#ffd27a', 0.06, 0.9);
    S.last = { hits: hits, k: res && res.k, kills: H.size }; return S.last;
  }
  function estela(a, b, al) { S.tr.push({ a: a, b: b, t: 0, al: al }); if (S.tr.length > 24) S.tr.shift(); var M = ACH.agreste; if (M && M.chispa && M.on()) { var L = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]), n = Math.min(46, Math.ceil(L / 5)); for (var i = 2; i < n; i++) { var k = i / n; M.chispa(a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k, 0, 0, 0, 0.035 + 0.05 * k, 0.55, [1, 0.78, 0.38], 0.5 * al); } } }
  function choque(E, k) {
    var M = ACH.agreste, z = Math.max(1, E[2]), i, c = k === 'suelo' ? [0.5, 0.42, 0.32] : k === 'carne' ? [0.7, 0.05, 0.03] : [1, 0.72, 0.30]; if (M && M.chispa && M.on()) for (i = 0; i < 9; i++) { var a = Math.random() * TAU, v = 18 + Math.random() * 46; M.chispa(E[0], E[1], z, Math.cos(a) * v, Math.sin(a) * v, 10 + Math.random() * 46, 0.16 + Math.random() * 0.2, 0.5, c, 0.9); }
    if (ACH.fx && ACH.fx.sparks && k !== 'carne') ACH.fx.sparks(E[0], E[1] - (z - zAt(E[0], E[1])), k === 'suelo' ? 3 : 5, 60); sfx(k === 'metal' ? 'stone.hit.metal' : 'arma.pared', { x: E[0], y: E[1] });
  }

  /* ---------------- Poses (esgrima.js: espacio de cámara: x derecha, y adelante, z arriba) ---------------- */
  // alza: la mira queda a esta altura sobre el agarre (al apuntar, en el centro de la pantalla)
  var ALZA = { revolver: 2.5, pistola: 2.3, escopeta: 2.0, rifle: 2.9, metralleta: 2.5 }, FORE = { escopeta: [8.4, 0.5], rifle: [7.4, 0.9], metralleta: [4.4, 0.6] };
  function m3(a, b, k) { return [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k]; }
  function u3(a) { var l = Math.hypot(a[0], a[1], a[2]) || 1; return [a[0] / l, a[1] / l, a[2] / l]; }
  function curva(a, b, u) { u = clamp((u - a) / (b - a), 0, 1); return u * u * (3 - 2 * u); }
  // un cuchillo en reposo: en la derecha, la punta adelante y arriba, la hoja de canto hacia adentro
  var FILO = { P: [6.0, 13.6, -6.2], D: u3([-0.22, 0.72, 0.62]), N: u3([-0.80, -0.35, 0.30]), l: 0 };
  function pose(cuerpo) {
    var p = P0(), g = gunOf(p); if (!g) return !cuerpo && p && p.held && CUCHILLOS[p.held.id] ? FILO : null; var id = p.held.id, e = curva(0, 1, S.aim), lar = g.lar, q, k = S.kick, u = S.rel > 0 ? 1 - S.rel / S.relMax : 0, baja = S.rel > 0 ? Math.sin(Math.PI * u) : 0;
    var alerta = cuerpo ? (p.apunta ? 1 : 0) : 1, H = lar ? { P: [5.6, 12.6, -6.4], D: [-0.10, 1, 0.03], N: [-0.10, 0, 1] } : { P: [5.0, 14.2, -5.6], D: [-0.07, 1, 0.03], N: [-0.06, 0, 1] }, A = lar ? { P: [0.25, 13.0, -ALZA[id] - 1.3], D: [-0.012, 1, 0.055], N: [0, 0, 1] } : { P: [0, 15.5, -ALZA[id]], D: [0, 1, 0], N: [0, 0, 1] };
    if (cuerpo) { A = lar ? { P: [3.6, 8.5, -3.2], D: [-0.06, 1, 0], N: [0, 0, 1] } : { P: [1.6, 17, -2.6], D: [0, 1, 0], N: [0, 0, 1] }; H = lar ? { P: [4.4, 9.0, -10.5], D: [-0.72, 0.62, -0.28], N: [0, 0.2, 1] } : { P: [5.0, 9.5, -11.5], D: [-0.30, 0.62, -0.72], N: [0, 0.7, 0.7] }; e = alerta; }
    q = { P: m3(H.P, A.P, e), D: u3(m3(H.D, A.D, e)), N: u3(m3(H.N, A.N, e)), l: 1 };
    q.P[1] -= k * (lar ? 2.0 : 1.3); q.P[2] += k * 0.35; q.D = u3([q.D[0], q.D[1], q.D[2] + k * (lar ? 0.10 : 0.20) + baja * (lar ? 0.25 : 0.35)]); q.P[2] -= baja * 2.6; q.P[0] -= baja * 1.2; q.N = u3([q.N[0] - baja * 0.5, q.N[1], q.N[2]]);
    if (g.cd > 0.7 && S.cd > 0 && S.cd < g.cd - 0.12) { var c = Math.sin(Math.PI * clamp(1 - S.cd / (g.cd - 0.12), 0, 1)); q.P[2] -= c * 0.9; q.D = u3([q.D[0], q.D[1], q.D[2] + c * 0.10]); q.bomba = c; }   // bombeo / cerrojo
    return q;
  }
  // la mano izquierda: [punto, eje]. En las largas, en el guardamano; en las cortas, abrazando la derecha
  function izq(q) {
    var p = P0(), F = FORE[p.held.id], N = q.N, D = q.D, u = S.rel > 0 ? 1 - S.rel / S.relMax : 0, b = S.rel > 0 ? curva(0, 0.25, u) * (1 - curva(0.72, 0.95, u)) : 0, P, E;
    if (F) { var f = F[0] - (q.bomba || 0) * 2.6; P = [q.P[0] + D[0] * f + N[0] * F[1], q.P[1] + D[1] * f + N[1] * F[1], q.P[2] + D[2] * f + N[2] * F[1]]; E = D; } else { var s = [D[1] * N[2] - D[2] * N[1], D[2] * N[0] - D[0] * N[2], D[0] * N[1] - D[1] * N[0]]; P = [q.P[0] - s[0] * 0.75 - N[0] * 0.55 + D[0] * 0.5, q.P[1] - s[1] * 0.75 - N[1] * 0.55 + D[1] * 0.5, q.P[2] - s[2] * 0.75 - N[2] * 0.55 + D[2] * 0.5]; E = mango(q); }
    if (b > 0) P = m3(P, [P[0] - 2.5, P[1] - 5, P[2] - 6], b); return [P, E];
  }
  // por la mira del rifle: primera persona y ya apuntando
  function lente() { var g = gunOf(); return !!(g && g.mira && S.aim > 0.86 && S.rel <= 0 && fp() && !(real() && ACH.agreste.tp() > 0.3)); }
  function mango(q) { return u3([q.N[0] + q.D[0] * 0.34, q.N[1] + q.D[1] * 0.34, q.N[2] + q.D[2] * 0.34]); }
  function cam(t) { if (!gunOf()) return; var g = gunOf(); t.fov -= S.aim * (fp() && real() && ACH.agreste.tp() > 0.3 ? 8 : g.mira || (g.lar ? 13 : 10)); t.pitch += S.kick * 0.012; }

  /* ---------------- Modelos 3D (mobiliario3d.js Pieza): +Z = la boca, −Y = arriba, el origen en la mano ---------------- */
  var ME = {}, FL = null;
  function mesh(id) {
    if (ME[id] !== undefined) return ME[id]; if (!GUNS[id] && !CUCHILLOS[id]) return null; if (!ACH.mobiliario3d || !ACH.mobiliario3d.Pieza) return null;
    var b = new ACH.mobiliario3d.Pieza(), M = -1.3, W = -1.5, R = -0.4, AC = [150, 156, 164], GR = [64, 68, 76], NG = [34, 36, 40], MA = [122, 78, 42], MO = [92, 58, 32], LA = [196, 158, 66];
    function bx(f0, h0, f1, h1, w, c, m, r) { b.box(-w / 2, -h1, f0, w / 2, -h0, f1, c, m, r === undefined ? 0.12 : r); }   // f: hacia la boca, h: hacia arriba
    function cy(h, L, n) { b.lathe(0, -h, L, n || 14); }
    function tb(P, r, c, m, n) { b.tube(P.map(function (q) { return [q[2] || 0, -q[1], q[0]]; }), r, c, m, n || 9); }
    function grip(c, m, r, l) { tb([[0.35, 0.9], [0, 0], [-0.55, -1.3], [-0.95, -(l || 2.2)]], r || 0.52, c, m, 10); }
    function guard(f0, f1, h) { tb([[f0, h], [f0 + 0.15, h - 1.15], [(f0 + f1) / 2, h - 1.35], [f1 - 0.1, h - 1.0], [f1, h]], 0.10, NG, M, 6); tb([[(f0 + f1) / 2 - 0.1, h], [(f0 + f1) / 2 + 0.12, h - 0.75]], 0.10, AC, M, 5); }
    function can(h, f0, f1, r, c) { cy(h, [[0.01, f0, c, M], [r, f0], [r, f1 - 0.1], [r * 1.12, f1 - 0.1], [r * 1.12, f1], [r * 0.6, f1], [r * 0.6, f1 - 0.5, [12, 12, 14], R], [0.01, f1 - 0.5]], 14); }
    if (id === 'revolver') {
      grip(MA, W, 0.55); bx(-0.3, 0.8, 2.9, 1.35, 0.62, GR, M); bx(-0.5, 1.3, 0.9, 2.15, 0.62, GR, M); bx(0.9, 2.1, 2.8, 2.35, 0.5, GR, M);
      cy(1.62, [[0.01, 0.95, [92, 97, 106], M], [0.72, 0.95], [0.78, 1.1], [0.78, 2.4], [0.66, 2.6], [0.01, 2.6]], 12); for (var i = 0; i < 6; i++) { var a = i / 6 * TAU; b.lathe(Math.cos(a) * 0.5, -1.62 + Math.sin(a) * 0.5, [[0.01, 0.90, LA, M], [0.17, 0.90], [0.17, 0.97]], 8); }
      can(1.85, 2.6, 7.2, 0.33, GR); bx(2.7, 2.1, 7.0, 2.3, 0.22, GR, M, 0.05); bx(6.6, 2.3, 7.0, 2.62, 0.12, [200, 60, 40], R, 0.03); cy(1.32, [[0.01, 2.7, AC, M], [0.14, 2.7], [0.14, 5.4], [0.01, 5.4]], 8); tb([[-0.5, 1.9], [-0.75, 2.4], [-1.0, 2.55]], 0.14, AC, M, 6); guard(0.5, 2.3, 0.85);
    } else if (id === 'pistola') {
      tb([[0.2, 0.9], [-0.05, 0], [-0.4, -1.3], [-0.75, -2.3]], 0.52, NG, R, 8); bx(-1.15, -2.55, 0.1, -2.25, 0.72, GR, M, 0.06); bx(-0.7, 0.75, 4.7, 1.25, 0.66, NG, R); bx(-1.1, 1.25, 5.3, 2.1, 0.78, GR, M, 0.16);
      for (i = 0; i < 6; i++) bx(-0.95 + i * 0.22, 1.35, -0.86 + i * 0.22, 2.0, 0.82, NG, M, 0.02); bx(1.5, 1.75, 2.7, 2.13, 0.60, NG, M, 0.03); can(1.68, 5.0, 5.55, 0.26, NG); bx(5.0, 2.1, 5.15, 2.32, 0.14, [230, 230, 225], R, 0.02); bx(-0.9, 2.1, -0.6, 2.32, 0.18, NG, M, 0.02); guard(0.6, 2.4, 0.80);
    } else if (id === 'escopeta') {
      tb([[0.6, 1.0], [-0.2, 0.1], [-1.4, -0.5], [-3.0, -0.75]], 0.56, MA, W, 10); b.tube([[0, 0.7, -2.6], [0, 0.95, -5.0], [0, 1.15, -7.4]], function (t) { return 0.62 + t * 0.42; }, MA, W, 10); cy(-1.15, [[0.01, -7.9, NG, R], [1.02, -7.9], [1.02, -7.4], [0.01, -7.4]], 10);
      bx(-0.4, 0.75, 4.6, 2.05, 0.82, GR, M, 0.18); bx(1.4, 1.2, 3.2, 1.75, 0.86, NG, M, 0.03); can(1.68, 4.4, 17.5, 0.36, GR); cy(0.92, [[0.01, 4.4, NG, M], [0.32, 4.4], [0.32, 14.6], [0.20, 15.0], [0.01, 15.0]], 12); cy(0.92, [[0.01, 6.2, MO, W], [0.62, 6.2], [0.70, 6.5], [0.70, 10.4], [0.62, 10.8], [0.01, 10.8]], 12);
      for (i = 0; i < 7; i++) cy(0.92, [[0.70, 6.8 + i * 0.5, MO, W], [0.75, 6.9 + i * 0.5], [0.70, 7.0 + i * 0.5]], 12); cy(2.1, [[0.01, 17.0, LA, M], [0.12, 17.0], [0.12, 17.25], [0.01, 17.25]], 8); guard(0.3, 2.2, 0.80);
    } else if (id === 'rifle') {
      tb([[0.8, 1.0], [-0.2, 0.1], [-1.4, -0.4], [-3.0, -0.6]], 0.56, MO, W, 10); b.tube([[0, 0.55, -2.6], [0, 0.8, -5.2], [0, 1.0, -7.8]], function (t) { return 0.60 + t * 0.44; }, MO, W, 10); cy(-1.0, [[0.01, -8.3, NG, R], [1.04, -8.3], [1.04, -7.8], [0.01, -7.8]], 10);
      b.tube([[0, -0.85, 0.2], [0, -0.95, 4], [0, -1.0, 8.5], [0, -1.05, 11.2]], function (t) { return 0.66 - t * 0.22; }, MO, W, 10); bx(-0.3, 1.1, 4.6, 1.95, 0.70, GR, M, 0.18); can(1.62, 4.4, 20.5, 0.27, GR); bx(19.8, 1.9, 20.1, 2.3, 0.10, NG, M, 0.02);
      tb([[0.3, 1.6, 0.3], [0.3, 1.5, 1.0], [0.0, 1.2, 1.5]], 0.13, AC, M, 6); b.ell(1.55, -1.1, -0.1, 0.24, 0.24, 0.24, AC, M, 8); cy(2.9, [[0.01, -1.6, NG, M], [0.52, -1.6], [0.52, -0.4], [0.34, 0.0], [0.34, 3.6], [0.58, 4.4], [0.58, 6.0], [0.50, 6.0], [0.50, 5.9, [70, 110, 150], -0.6], [0.01, 5.9]], 14); [[0.4], [3.0]].forEach(function (q) { bx(q[0], 1.9, q[0] + 0.4, 3.3, 0.5, NG, M, 0.05); }); guard(0.4, 2.2, 0.85);
    } else if (id === 'metralleta') {
      bx(-0.55, -2.0, 0.55, 0.9, 0.70, NG, R, 0.16); bx(-0.40, -5.2, 0.38, -2.0, 0.48, GR, M, 0.06); bx(-2.8, 0.85, 5.2, 2.15, 0.92, GR, M, 0.18); bx(-2.6, 2.1, 5.0, 2.3, 0.5, NG, M, 0.06); can(1.5, 5.2, 7.6, 0.30, NG); cy(1.5, [[0.01, 5.2, NG, M], [0.48, 5.2], [0.48, 5.9], [0.01, 5.9]], 12);
      bx(0.8, 2.3, 1.4, 2.65, 0.30, AC, M, 0.05); bx(4.6, 2.3, 4.8, 2.68, 0.12, NG, M, 0.02); bx(-2.5, 2.3, -2.2, 2.68, 0.30, NG, M, 0.02); tb([[-2.7, 1.9], [-6.4, 1.7], [-6.6, 0.2], [-6.4, -0.5]], 0.16, NG, M, 6); tb([[-2.7, 1.1], [-6.4, 1.1]], 0.14, NG, M, 6); tb([[3.0, 0.9], [3.0, -0.9]], 0.34, NG, R, 8); guard(0.5, 2.2, 0.90);
    } else {
      var nav = id === 'navaja', L = nav ? 5.6 : 9.4, hw = nav ? 0.36 : 0.62, c0 = nav ? [44, 40, 44] : MO, t = 0.07, z0 = 1.7;
      b.tube([[0, 0.05, -2.0], [0, 0, -0.8], [0, 0.03, 0.6], [0, 0, 1.7]], function (q) { return 0.36 + 0.07 * Math.sin(q * 9); }, c0, nav ? R : W, 9); cy(0, [[0.01, 1.55, AC, M], [0.48, 1.6], [0.48, 1.8], [0.01, 1.85]], 10); [-0.9, 0.5].forEach(function (q) { b.ell(0.33, 0, q, 0.10, 0.11, 0.11, LA, M, 6); b.ell(-0.33, 0, q, 0.10, 0.11, 0.11, LA, M, 6); });
      // hoja: lomo derecho (−Y) y filo curvo (+Y), en cuña
      var n = 9, AB = [206, 212, 220], ED = [236, 240, 246]; for (i = 0; i < n; i++) { var s0 = i / n, s1 = (i + 1) / n, f = function (s) { return [z0 + L * s, -hw * (1 - Math.pow(s, nav ? 2.2 : 5) * (nav ? 0.9 : 0.35)), hw * (1 - Math.pow(s, nav ? 2.4 : 1.9)) + (nav ? 0 : 0.18 * (1 - s))]; }, A = f(s0), B = f(s1); [-1, 1].forEach(function (sd) { var nn = [sd * 0.98, 0.18, 0]; function v(q, y, x) { return [sd * x, y, q[0]]; } var mA = (A[1] + A[2]) * 0.5, mB = (B[1] + B[2]) * 0.5; b.quad(v(A, A[1], t), v(B, B[1], t), v(B, mB, t), v(A, mA, t), [sd, 0, 0], AB, M); b.quad(v(A, mA, t), v(B, mB, t), v(B, B[2], 0.005), v(A, A[2], 0.005), nn, ED, M); }); b.quad([-t, A[1], A[0]], [t, A[1], A[0]], [t, B[1], B[0]], [-t, B[1], B[0]], [0, -1, 0], AB, M); }
    }
    var o = b.done(); o.arma = id; return (ME[id] = o);
  }
  var BOCA = { revolver: [1.85, 7.2], pistola: [1.68, 5.6], escopeta: [1.68, 17.5], rifle: [1.62, 20.5], metralleta: [1.5, 7.6] };
  function flashMesh() {   // fogonazo: tres lenguas cruzadas que brillan solas
    if (FL) return FL; if (!ACH.mobiliario3d || !ACH.mobiliario3d.Pieza) return null; var b = new ACH.mobiliario3d.Pieza(), i, E = 1;
    for (i = 0; i < 5; i++) { var a = i / 5 * TAU, c = Math.cos(a), s = Math.sin(a), w = 1.05, l = 1.6 + (i % 2) * 1.0; [[1], [-1]].forEach(function (q) { b.tri([0, 0, 0], [c * l, s * l, 1.2], [-s * 0.4 * q[0], c * 0.4 * q[0], 1.7], [0, 0, 1], [255, 196, 96], E); }); void w; }
    b.ell(0, 0, 1.0, 0.62, 0.62, 1.5, [255, 244, 208], E, 8); b.ell(0, 0, 2.6, 0.34, 0.34, 1.9, [255, 206, 110], E, 8); return (FL = b.done());
  }
  // matriz del fogonazo respecto del arma
  function flashM() { var p = P0(), q = p && p.held && BOCA[p.held.id]; if (!q || S.flash <= 0) return null; var c = Math.cos(S.roll), s = Math.sin(S.roll), k = (gunOf(p).lar ? 1.5 : 1.05) * (0.8 + 0.4 * Math.random()); return [c * k, s * k, 0, 0, -s * k, c * k, 0, 0, 0, 0, k, 0, 0, -q[0], q[1], 1]; }

  /* ---------------- Vistas clásicas ---------------- */
  function draw2d(g, L, s, cx, cy) {   // el arma de perfil, en la mano, hacia donde apunta
    var p = P0(); if (!GUNS[L.id] || !p || !p.held || p.held.L !== L || p.atkT >= 0) return false; var a = p.apunta ? S.ang : { right: 0.5, left: Math.PI - 0.5, down: 1.2, up: -1.2 }[p.dir] || 0, iz = Math.cos(a) < 0, v = p.apunta ? [Math.cos(a) * 6, Math.sin(a) * 4] : [p.dir === 'left' ? -4 : p.dir === 'right' ? 4 : p.dir === 'down' ? 5 : -5, 0];
    g.save(); g.translate(Math.round(p.x + v[0] - Math.cos(a) * S.kick * 2 - cx), Math.round(p.y - 13 + v[1] - (p.z || 0) - cy)); g.rotate(iz ? a + Math.PI : a); if (iz) g.scale(-1, 1); g.drawImage(s, -s.ax, -s.ay);
    if (S.flash > 0) { var x = s.width - s.ax; paint(g, [['#ff9a3a', x, -6, 6, 5], ['#ffe08a', x, -5, 9, 3], ['#fff8e0', x, -4, 5, 1]]); } g.restore(); return true;
  }
  function drawFx(g, G, cx, cy) {
    var p = G.player, R = ACH.iso3d && ACH.iso3d.rich && ACH.iso3d.rich(), i; if (!R) for (i = 0; i < S.tr.length; i++) { var t = S.tr[i], k = 1 - t.t / 0.07; if (k <= 0) continue; g.save(); g.globalAlpha = k * 0.85 * t.al; g.strokeStyle = '#ffe9a8'; g.lineWidth = 1; g.beginPath(); g.moveTo(t.a[0] - cx, t.a[1] - t.a[2] - cy); g.lineTo(t.b[0] - cx, t.b[1] - t.b[2] - cy); g.stroke(); g.restore(); }
    if (!fp() && S.aim > 0.3 && gunOf(p)) { var q = ray(G, p), o = trace(G, q, gunOf(p), 0); g.save(); g.fillStyle = '#ffe500'; for (i = 18; i < Math.min(o.t, 240); i += 7) { g.globalAlpha = 0.75 * (1 - i / 260); g.fillRect(Math.round(q.o[0] + q.d[0] * i - cx), Math.round(q.o[1] + q.d[1] * i - 14 - cy), 1, 1); } g.globalAlpha = 0.9; g.fillStyle = o.z.length ? '#ff2e88' : '#ffe500'; var X = Math.round(q.o[0] + q.d[0] * o.t - cx), Y = Math.round(q.o[1] + q.d[1] * o.t - 14 - cy); paint(g, [[g.fillStyle, X - 4, Y, 3, 1], [g.fillStyle, X + 2, Y, 3, 1], [g.fillStyle, X, Y - 4, 1, 3], [g.fillStyle, X, Y + 2, 1, 3]]); g.restore(); }
  }

  /* ---------------- HUD: balas y mira ---------------- */
  var hud = null, mir = null, len = null, was = '';
  function loop(now) {
    requestAnimationFrame(loop); var dt = Math.min(0.05, (now - (loop.t || now)) / 1000); loop.t = now; S.flash = Math.max(0, S.flash - dt); for (var i = S.tr.length - 1; i >= 0; i--) { S.tr[i].t += dt; if (S.tr[i].t > 0.08) S.tr.splice(i, 1); }
    var G = ACH.G, p = G && G.player, a = p && p.hp > 0 && G.state === 'playing' && !(ACH.coche && ACH.coche.on()) ? ammo(p) : null, st = document.getElementById('stage'); if (!hud) { if (!a || !st) return; hud = document.createElement('div'); hud.id = 'armaHud'; hud.innerHTML = '<canvas width="12" height="12"></canvas><b></b><span></span><i><u></u></i>'; mir = document.createElement('div'); mir.id = 'armaMira'; mir.innerHTML = '<i></i><i></i><i></i><i></i>'; len = document.createElement('div'); len.id = 'armaLente'; st.appendChild(len); st.appendChild(hud); st.appendChild(mir); }
    var m = !!(a && fp() && !call(ACH.dialogo, 'active')), sig = a ? a.id + a.n + '/' + a.res + (S.rel > 0 ? 'r' : '') : ''; hud.classList.toggle('on', !!a); mir.classList.toggle('on', m && !lente()); len.classList.toggle('on', m && lente());
    if (a && sig !== was) { hud.classList.toggle('seco', !a.n && !a.res); hud.classList.toggle('poco', a.n <= a.max * 0.25); hud.childNodes[1].textContent = a.n; hud.childNodes[2].textContent = '/ ' + a.res; if (was.split(/\d/)[0] !== a.id) { var ic = ACH.sprites.items[a.id], c = hud.firstChild.getContext('2d'); c.clearRect(0, 0, 12, 12); if (ic) c.drawImage(ic, 0, 0); } } was = sig;
    if (a) hud.lastChild.firstChild.style.width = (S.rel > 0 ? 100 * (1 - S.rel / S.relMax) : 100 * a.n / a.max).toFixed(0) + '%', hud.classList.toggle('rec', S.rel > 0);
    if (m) { var q = a.gun, e = (7 + q.sp * 260 * (1 - 0.72 * S.aim) + S.kick * 9 + (p.moving ? 5 : 0)).toFixed(1); mir.style.setProperty('--g', e + 'px'); }
  }
  requestAnimationFrame(loop);

  /* ---------------- Sonidos (recetas de sfx.js) ---------------- */
  (function () {
    var A = ACH.audio = ACH.audio || {}, R = A.recipes = A.recipes || {}, lib = A.lib || {};
    function def(n, f, o) { R[n] = function (ctx, out, d, L) { return f(ctx, out, d || {}, L || lib, ctx.currentTime + 0.004); }; for (var k in o) R[n][k] = o[k]; }
    // v: volumen · g: cuerpo grave (Hz) · c: chasquido (Hz) · q: cuánto retumba (s)
    function tiro(n, v, g, c, q, cd) {
      def('arma.' + n, function (ctx, out, d, L, t) {
        var o = L.bus(ctx, out, v), r = 0.94 + Math.random() * 0.12; L.noiseHit(ctx, o, t, { type: 'highpass', f: c * r, q: 0.6, a: 0.0006, d: 0.035, gain: 0.9 }); L.noiseHit(ctx, o, t, { type: 'bandpass', f: c * 0.45 * r, f1: g * 3, q: 0.5, a: 0.001, d: 0.11, gain: 1 });
        L.tone(ctx, o, t, { f0: g * 2.3 * r, f1: g * 0.5, d: 0.12 + q * 0.2, a: 0.001, gain: 1 }); L.noiseHit(ctx, o, t + 0.02, { kind: 'pink', type: 'lowpass', f: 1300, f1: 260, q: 0.5, a: 0.012, d: q, gain: 0.5 });
      }, { cooldown: cd, dur: q + 0.2, priority: 5 });
    }
    tiro('revolver', 0.62, 92, 2300, 0.42, 0.05); tiro('pistola', 0.50, 118, 2800, 0.28, 0.05); tiro('escopeta', 0.78, 62, 1500, 0.62, 0.1); tiro('rifle', 0.72, 74, 2600, 0.85, 0.1); tiro('metralleta', 0.38, 128, 3000, 0.14, 0.03);
    function clics(n, L0) { def('arma.' + n, function (ctx, out, d, L, t) { var o = L.bus(ctx, out, 0.20); L0.forEach(function (q) { L.noiseHit(ctx, o, t + q[0], { type: 'bandpass', f: q[1], q: 2.2, a: 0.0008, d: q[2], gain: q[3] }); L.tone(ctx, o, t + q[0], { type: 'triangle', f0: q[1] * 0.42, f1: q[1] * 0.3, d: q[2] * 1.4, a: 0.001, gain: q[3] * 0.4 }); }); }, { cooldown: 0.05, dur: 0.6, priority: 2 }); }
    clics('seca', [[0, 3200, 0.02, 0.9]]); clics('cargador', [[0, 1500, 0.04, 1], [0.13, 900, 0.05, 0.7], [0.5, 1900, 0.04, 1]]); clics('cartucho', [[0.1, 1300, 0.035, 0.9], [0.17, 2100, 0.025, 0.7]]); clics('lista', [[0, 2400, 0.03, 1], [0.09, 1500, 0.045, 1]]);
    def('arma.pared', function (ctx, out, d, L, t) { var o = L.bus(ctx, out, 0.16); L.noiseHit(ctx, o, t, { type: 'bandpass', f: 1700, f1: 700, q: 0.9, a: 0.001, d: 0.06, gain: 1 }); }, { cooldown: 0.04, dur: 0.15, priority: 1 });
  })();

  /* ---------------- Enganches ---------------- */
  registra();
  if (ACH.armas) { var r0 = ACH.armas.reset; ACH.armas.reset = function () { var r = r0.apply(this, arguments); S.sucio = true; S.rel = S.aim = S.kick = S.hot = 0; return r; }; }
  ACH.arsenal = { GUNS: GUNS, CUCHILLOS: CUCHILLOS, K: K, S: S, SITE: SITE, armed: armed, ammo: ammo, step: step, spd: spd, pose: pose, izq: izq, mango: mango, lente: lente, cam: cam, mesh: mesh, flashMesh: flashMesh, flashM: flashM, draw2d: draw2d, drawFx: drawFx, botin: botin, espalda: espalda, fire: function () { return fire(ACH.G); }, build: build, enSuelo: enSuelo, boca: boca,
    vacia: function (p) { var g = gunOf(p); return !!g && !load(p) && !inv(g.am); } };
})();
