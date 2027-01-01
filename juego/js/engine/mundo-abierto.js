/* ACHORADO — js/engine/mundo-abierto.js → ACH.mundo (MUNDO-ABIERTO.md): Lima de corrido.
   1) CALLES que siguen: en el borde de cada distrito hay una calle que da al vecino (LINKS). Se cruza caminando o manejando, sin ganar nada
      antes; se llega por la calle que corresponde, con la mochila, la vida y el carro. Cada distrito sigue siendo su página: entre uno y otro
      hay un cartel de un par de segundos.
   2) Lo hecho QUEDA hecho: las banderas del distrito (jefe vencido, rescates…) se guardan al salir y se reponen al volver por una calle o portal.
   3) PORTAL: con el jefe vencido, en su plaza y en la entrada del distrito se abre un portal: E → a cualquier distrito, el siguiente primero.
   4) QUEDARSE: en el cartel de victoria, E sigue jugando en el barrio en vez de viajar.
   API: ACH.mundo = { LINKS, here(), list(), cross(l), llego(G), beaten(id), portals(), stay(), savePhase() } */
(function () {
  'use strict';
  var ACH = window.ACH = window.ACH || {}, T = 16, KEY = 'achorado.mundo.v1';
  var NAME = { gambetta: 'CALLAO · GAMBETTA', cerro: 'EL CERRO', miraflores: 'MIRAFLORES', costaverde: 'COSTA VERDE', barranco: 'BARRANCO', jesusmaria: 'JESÚS MARÍA', sanfelipe: 'SAN FELIPE', pueblolibre: 'PUEBLO LIBRE', loreto: 'CALLE LORETO', viaexpresa: 'VÍA EXPRESA', lince: 'LINCE', galeon: 'CHORRILLOS', lancha: 'LA BAHÍA', sanisidro: 'SAN ISIDRO', concierto: 'EL CONCIERTO' };
  var NEXT = { gambetta: 'cerro', cerro: 'miraflores', miraflores: 'costaverde', costaverde: 'barranco', barranco: 'jesusmaria', jesusmaria: 'sanfelipe', sanfelipe: 'pueblolibre', pueblolibre: 'loreto', loreto: 'viaexpresa', viaexpresa: 'lince', lince: 'galeon', galeon: 'lancha', lancha: 'sanisidro', sanisidro: 'concierto' };
  // [distrito, c, r, dx, dy] ↔ [distrito, c, r, dx, dy]: punto de partida y hacia dónde sale la calle (la boca exacta se busca caminando desde ahí)
  var LINKS = [
    { id: 'escalera', a: ['gambetta', 121.8, 15, 0, -1], q: true, b: ['cerro', 10, 146, 0, 1], n: 'POR LA ESCALERA' },
    { id: 'costanera', a: ['gambetta', 4, 29, -1, 0], b: ['miraflores', 4, 25, -1, 0], n: 'POR LA COSTANERA' },
    { id: 'lamarina', a: ['gambetta', 124, 12, 1, 0], b: ['pueblolibre', 76, 4, 0, -1], n: 'POR LA AV. LA MARINA' },
    { id: 'armendariz', a: ['miraflores', 100.5, 75, 0, 1], b: ['costaverde', 4, 26, -1, 0], n: 'POR LA QUEBRADA' },
    { id: 'arequipa', a: ['miraflores', 156, 16, 1, 0], b: ['sanisidro', 4, 57.5, -1, 0], n: 'POR LA AV. AREQUIPA' },
    { id: 'playas', a: ['costaverde', 296, 26, 1, 0], b: ['barranco', 14, 82.5, -1, 0], n: 'POR EL CIRCUITO DE PLAYAS' },
    { id: 'grau', a: ['barranco', 185.5, 50, 0, 1], b: ['galeon', 6, 30.6, -1, 0], n: 'POR EL MALECÓN' },
    { id: 'zanjon', a: ['barranco', 162, 22, 0, -1], b: ['jesusmaria', 5, 55, -1, 0], n: 'POR EL ZANJÓN' },
    { id: 'escobedo', a: ['jesusmaria', 74, 4, 0, -1], b: ['sanfelipe', 4, 35, -1, 0], n: 'POR LA AV. GREGORIO ESCOBEDO' },
    { id: 'sucre', a: ['sanfelipe', 108, 4, 0, -1], b: ['pueblolibre', 4, 55, -1, 0], n: 'POR LA AV. SUCRE' },
    { id: 'salaverry', a: ['sanfelipe', 108, 67, 0, 1], b: ['lince', 6, 14.5, -1, 0], n: 'POR LA AV. SALAVERRY' },
    { id: 'sanmartin', a: ['pueblolibre', 88, 57, 1, 0], b: ['loreto', 4, 55, -1, 0], n: 'POR EL JR. SAN MARTÍN' },
    { id: 'brasil', a: ['loreto', 102, 4, 0, -1], b: ['lince', 219, 14.5, 1, 0], n: 'POR LA AV. BRASIL' },
    { id: 'petit', a: ['lince', 200, 20, 0, 1], b: ['sanisidro', 196, 16, 1, 0], n: 'POR LA AV. PETIT THOUARS' }
  ];
  var S = { W: null, mouths: [], ports: [], came: null, near: null, going: false, cd: 0, done: false };
  function call(o, f) { if (!o || typeof o[f] !== 'function') return null; try { return o[f].apply(o, Array.prototype.slice.call(arguments, 2)); } catch (e) { return null; } }
  function tr(s) { var r = call(ACH.i18n, 'tr', s); return r == null ? s : r; }
  function here() { return call(ACH.game, 'hereId') || (ACH.nivel && ACH.nivel.id) || 'gambetta'; }
  function page(id) { return id === 'gambetta' || id === 'cerro' ? 'main' : id; }
  function read() { try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch (e) { return S.mem || {}; } }
  function write(o) { S.mem = o; try { localStorage.setItem(KEY, JSON.stringify(o)); } catch (e) { /* en memoria */ } }

  /* ---------------- Lo hecho queda hecho ---------------- */
  function keep() { var id = here(), f = call(ACH.partida, 'flagsFor', id); if (!f || !Object.keys(f).length) return; var o = read(); o[id] = f; write(o); }
  function flags(id) { return read()[id] || null; }   // partida.js lo lee al llegar por una calle o un portal
  function beaten(id) { var P = call(ACH.viaje, 'progress') || {}, f = flags(id) || {}; id = id || here(); if (id === here()) { var a = call(ACH.partida, 'flagsFor', id) || {}; for (var k in a) f[k] = a[k]; } return !!(P[id] || fell(f, id)); }
  function fell(f, id) { return !!(f[id + '.jefe'] || f[id + '.jefa'] || f[id + '.chef'] || f[id + '.chofer']); }
  function aquiCayo() { var G = ACH.G; return !!(G && G.quedo) || fell(call(ACH.partida, 'flagsFor', here()) || {}, here()); }   // en ESTA visita: si se rejuega de cero, el jefe está vivo y en su plaza no hay portal

  /* ---------------- Las bocas de calle ---------------- */
  function open(c, r) { var W = ACH.world; return c >= 0 && r >= 0 && c < W.COLS && r < W.ROWS && !W.isSolidTile(c, r); }
  function mouth(s) {   // desde (c, r) camina hacia afuera hasta la última baldosa libre
    var W = ACH.world, c = Math.floor(s[1]), r = Math.floor(s[2]), n = 0, k, m;
    if (!open(c, r)) for (m = 1; m < 7 && !open(c, r); m++) for (k = 0; k < 8 && !open(c, r); k++) { var a = Math.floor(s[1]) + [1, -1, 0, 0, 1, 1, -1, -1][k] * m, b = Math.floor(s[2]) + [0, 0, 1, -1, 1, -1, 1, -1][k] * m; if (open(a, b)) { c = a; r = b; } }
    while (n++ < 14 && open(c + s[3], r + s[4]) && !W.collideCircle((c + s[3] + 0.5) * T, (r + s[4] + 0.5) * T, 5)) { c += s[3]; r += s[4]; }
    var x = (c + 0.5) * T, y = (r + 0.5) * T, ix = x, iy = y; for (k = 1; k <= 3; k++) { var qx = x - s[3] * T * k, qy = y - s[4] * T * k; if (W.collideCircle(qx, qy, 6)) break; ix = qx; iy = qy; }
    return { x: x, y: y, dx: s[3], dy: s[4], ix: ix, iy: iy };
  }
  function list() {
    if (S.W === ACH.world) return S.mouths; S.W = ACH.world; S.mouths = []; var id = here();
    LINKS.forEach(function (l) { [[l.a, l.b], [l.b, l.a]].forEach(function (p) { if (!p[0] || p[0][0] !== id) return; var m = mouth(p[0]); m.id = l.id; m.to = p[1][0]; m.sub = l.n; m.q = !!l.q && id === 'gambetta'; S.mouths.push(m); }); });
    return S.mouths;
  }
  function usable() { var G = ACH.G; return list().filter(function (m) { return !m.q || (G && G.quedo); }); }   // la escalera del cerro: la primera vez manda la victoria de siempre
  function cross(m, G) {
    if (S.going) return false; G = G || ACH.G; S.going = true; var p = G.player, n = NAME[m.to] || m.to;
    function leave() { travel(m.to, m.id); }
    if (ACH.puertas && !ACH.puertas.active() && !(ACH.coche && ACH.coche.on())) { ACH.puertas.go(G, { from: { x: p.x, y: p.y }, walk: [m.dx * 14, m.dy * 14], name: n, sub: m.sub, sfx: 'step', onMid: leave }); } else leave();
    return true;
  }
  function travel(to, borde) {
    keep(); var k = call(ACH.game, 'carryState'), pg = page(to), ex = { mundo: true, borde: borde || null, from: here(), nivel: pg === 'main' ? to : undefined, coche: call(ACH.coche, 'carry') || undefined };
    try { if (ACH.partida && ACH.partida.save) ACH.partida.save(ACH.G, { force: true, level: to, page: pg, fresh: true, carry: k }); } catch (e) { /* nada */ }
    if (pg === 'main' && page(here()) === 'main' && ACH.game && ACH.game.revisit) { call(ACH.partida, 'reponer', to); S.came = ex; S.going = false; ACH.game.revisit(to, k); return true; }
    var ok = ACH.viaje && ACH.viaje.go(pg, k, ex); if (ok === false) S.going = false; return ok;
  }
  // game.js introThenBag(): ¿llegó caminando? → sin escena de entrada, en la boca de la calle
  function llego(G) {
    var lv = S.came || null, L = call(ACH.viaje, 'last'); if (!lv && L && L.extra && L.extra.mundo && !L.mundoOk) { L.mundoOk = true; lv = L.extra; } S.came = null; S.going = false; S.cd = 1.2; if (!lv) return false;
    var id = here(), m = null, l = LINKS.filter(function (q) { return q.id === lv.borde; })[0], p = G.player;
    if (l) { list(); m = S.mouths.filter(function (q) { return q.id === l.id; })[0]; }
    if (m) { p.x = m.ix; p.y = m.iy; p.dir = m.dx > 0 ? 'left' : m.dx < 0 ? 'right' : m.dy > 0 ? 'up' : 'down'; p.faceAng = Math.atan2(-m.dy, -m.dx); if (ACH.primera) { ACH.primera.S.yaw = p.faceAng; ACH.primera.S.pitch = 0; } }
    else if (id === 'galeon' && ACH.world.places.inicio) { p.x = ACH.world.places.inicio.x; p.y = ACH.world.places.inicio.y; }
    call(ACH.debug, 'teleport', p.x, p.y); G.safeT = Math.max(G.safeT || 0, 2.5);
    (G.zombies || []).forEach(function (z) { if (!z.boss && Math.hypot(z.x - p.x, z.y - p.y) < 90) { z.x += (z.x < p.x ? -1 : 1) * 0; z.state = 'deambular'; } });
    if (lv.coche && ACH.coche) call(ACH.coche, 'restore', lv.coche, G, m);
    call(ACH.hud, 'toast', (NAME[id] || id) + (l ? ' · ' + tr(l.n) : '')); return true;
  }

  /* ---------------- Portales ---------------- */
  function portals() {
    var bt = beaten(here()), ac = bt && aquiCayo(), k = (bt ? 1 : 0) + (ac ? 2 : 0); if (S.pW === ACH.world && S.pB === k) return S.ports; S.pW = ACH.world; S.pB = k; S.ports = []; if (!bt) return S.ports;
    var P = ACH.world.places || {}, id = here(), A = P.jefe || (id === 'miraflores' ? P.pizzas : id === 'costaverde' ? P.arena : id === 'barranco' ? P.penaPuerta : null), B = P.inicio || ACH.world.start;
    if (id === 'gambetta') { var C = ACH.world.GB && ACH.world.GB.escalera; A = C ? { x: (C.x0 + C.x1) / 2 - 60, y: C.y + 60 } : null; }
    if (id === 'galeon') A = P.malecon || null;
    if (!ac) A = null;
    [A, B].forEach(function (q) { if (!q || q.x === undefined) return; var W = ACH.world, x = q.x + 34, y = q.y, k = 0; while (k < 16 && W.collideCircle(x, y, 9)) { k++; x = q.x + Math.cos(k) * (26 + k * 2); y = q.y + Math.sin(k) * (22 + k * 2); } if (k < 16) S.ports.push({ x: x, y: y }); });
    return S.ports;
  }
  function openPortal() { if (ACH.saltos && ACH.saltos.open) { ACH.saltos.open('portal'); call(ACH.audio, 'emit', 'ui.ok'); } }

  /* ---------------- Quedarse después de ganar ---------------- */
  function stay() {
    var G = ACH.G; if (!G || G.state !== 'won') return false; G.quedo = true; keep(); G.state = 'playing'; call(ACH.hud, 'setState', 'playing'); call(ACH.input, 'reset'); G.safeT = 2; S.pW = null;
    if (ACH.audio && ACH.audio.emit) ACH.audio.emit('ui.ok'); try { if (ACH.audio.music && ACH.audio.music.play) ACH.audio.music.play(); } catch (e) { /* nada */ }
    call(ACH.hud, 'toast', 'Te quedas en el barrio. El PORTAL morado te lleva a cualquier distrito'); return true;
  }
  window.addEventListener('keydown', function (e) { var G = ACH.G; if (!G || G.state !== 'won' || e.code !== 'KeyE' || (G.wonT || 0) < 0.6) return; e.preventDefault(); e.stopImmediatePropagation(); stay(); }, true);
  function stayBtn() {
    var w = document.getElementById('winGo'); if (!w || document.getElementById('winStay')) return; var b = document.createElement('button'); b.type = 'button'; b.id = 'winStay'; b.className = w.className; b.tabIndex = -1; b.textContent = 'E — QUEDARME EN EL BARRIO'; b.style.cssText = 'margin-top:calc(var(--u)*3);font-size:calc(var(--u)*7)'; w.parentNode.insertBefore(b, w.nextSibling);
    ['click', 'touchend'].forEach(function (t) { b.addEventListener(t, function (e) { e.preventDefault(); e.stopPropagation(); stay(); }); });
  }

  /* ---------------- Paso de juego: cruzar caminando, E en el portal ---------------- */
  function update(G, dt) {
    var p = G.player, i; if (!p || G.state !== 'playing' || p.hp <= 0) return; if (S.cd > 0) S.cd -= dt; S.near = null;
    if (call(ACH.tocada, 'active') || call(ACH.puertas, 'active')) return;
    var L = usable(), I = ACH.input, ax = I.axis(), E = I.pressed('KeyE') && !call(ACH.coche, 'ajena'); if (ACH.terror && ACH.terror.S && ACH.terror.S.grab) return;
    for (i = 0; i < L.length; i++) {
      var m = L[i], al = (p.x - m.x) * m.dx + (p.y - m.y) * m.dy, sd = Math.abs((p.x - m.x) * m.dy) + Math.abs((p.y - m.y) * m.dx); if (al < -34 || al > 40 || sd > 42) continue;   // los interiores están más abajo en el mismo mapa: sin tope, caminar dentro del mercado de Lince te sacaba a San Isidro
      var V = ACH.coche && ACH.coche.on() ? ACH.coche.vel() : null, go = V ? V.x * m.dx + V.y * m.dy > 20 : ax.x * m.dx + ax.y * m.dy > 0.4; if (!V) S.near = { k: 'calle', m: m };
      if (S.cd <= 0 && ((go && al > (V ? -24 : -7)) || (!V && E && al > -26))) { if (I.consume) I.consume('KeyE'); cross(m, G); return; }
    }
    var Q = portals(); for (i = 0; i < Q.length; i++) if (Math.hypot(Q[i].x - p.x, Q[i].y - p.y) < 22 && !(ACH.coche && ACH.coche.on())) { S.near = { k: 'portal' }; if (S.cd <= 0 && E) { if (I.consume) I.consume('KeyE'); S.cd = 0.5; openPortal(); return; } }
  }
  function label() { var n = S.near; return !n ? null : n.k === 'portal' ? { l: 'PORTAL', p: 'E usar el portal' } : { l: 'SALIR', p: 'E salir del distrito' }; }

  /* ---------------- Lo que se ve: el poste con su cartel y el portal ---------------- */
  var SPR = {};
  function sprPost(flip) {
    var k = 'p' + flip; if (SPR[k]) return SPR[k]; var c = document.createElement('canvas'); c.width = 34; c.height = 46; var g = c.getContext('2d');
    g.fillStyle = '#5d6468'; g.fillRect(16, 12, 3, 34); g.fillStyle = '#8b9498'; g.fillRect(16, 12, 1, 34); g.fillStyle = '#0c3b22'; g.fillRect(1, 2, 32, 15); g.fillStyle = '#16743f'; g.fillRect(2, 3, 30, 13); g.fillStyle = '#f4f2e6'; g.fillRect(3, 4, 28, 1); g.fillRect(3, 14, 28, 1);
    g.fillRect(flip ? 11 : 6, 9, 17, 2); for (var i = 0; i < 4; i++) { var x = flip ? 7 + i : 26 - i; g.fillRect(x, 9 - i, 1, 2 + i * 2); } return (SPR[k] = c);
  }
  function sprPortal(n) {
    var k = 'o' + n; if (SPR[k]) return SPR[k]; var c = document.createElement('canvas'); c.width = 36; c.height = 50; var g = c.getContext('2d'), i;
    for (i = 0; i < 9; i++) { g.fillStyle = ['#2a1040', '#3d1560', '#571f86', '#7a31b4', '#9a4bd6', '#b873ee', '#d9a4ff', '#f2dcff', '#ffffff'][i]; g.beginPath(); g.ellipse(18 + Math.sin(n * 0.8 + i) * i * 0.4, 25 + Math.cos(n * 0.8 + i * 1.3) * i * 0.5, Math.max(1, 15 - i * 1.7), Math.max(1, 22 - i * 2.5), 0, 0, 7); g.fill(); }
    g.strokeStyle = '#ffe500'; g.lineWidth = 2; g.beginPath(); g.ellipse(18, 25, 16, 23, 0, 0, 7); g.stroke(); return (SPR[k] = c);
  }
  var DH = ACH.drawHooks = ACH.drawHooks || { ground: [], ysort: [], air: [], screen: [] };
  DH.ysort.push(function (G) {
    if (!G || !G.player || !ACH.world || call(ACH.tocada, 'active')) return null; var p = G.player, o = [];
    list().forEach(function (m) { var x = m.x - m.dx * 10 + Math.abs(m.dy) * 24, y = m.y - m.dy * 10 + Math.abs(m.dx) * 24; if (Math.abs(x - p.x) > 420 || Math.abs(y - p.y) > 420) return; var s = sprPost(m.dx < 0); o.push({ x: x, y: y, draw: function (g, cx, cy) { g.drawImage(s, Math.round(x - 17 - cx), Math.round(y - 46 - cy)); } }); });
    portals().forEach(function (q) { if (Math.abs(q.x - p.x) > 420 || Math.abs(q.y - p.y) > 420) return; o.push({ x: q.x, y: q.y, draw: function (g, cx, cy) { var s = sprPortal(Math.floor((performance.now() / 110) % 8)); g.drawImage(s, Math.round(q.x - 18 - cx), Math.round(q.y - 50 - cy)); } }); });
    return o;
  });
  if (ACH.rumbo) {
    ACH.rumbo.add(function () {
      var o = usable().map(function (m) { return { x: m.x, y: m.y, dx: m.dx, dy: m.dy, k: 'out', open: true, label: 'A ' + tr(NAME[m.to]), far: 260, lab: 200, z: 44 }; });
      portals().forEach(function (q) { o.push({ x: q.x, y: q.y, dx: 0, dy: 0, k: 'portal', open: true, label: 'PORTAL', far: 240, lab: 130, z: 54 }); }); return o;
    });
    // distrito ganado: la flecha lleva a la calle del siguiente, o al portal
    ACH.rumbo.addDest(function (G) {
      if (!aquiCayo() || here() === 'gambetta' || here() === 'cerro' || !G.quedo && !(ACH.viaje.progress()[here()])) return null; var nx = NEXT[here()], m = list().filter(function (q) { return q.to === nx; })[0], q = portals()[0];
      return m ? { x: m.x, y: m.y, label: NAME[nx] } : q ? { x: q.x, y: q.y, label: 'PORTAL' } : null;
    });
  }
  (ACH.levelHooks = ACH.levelHooks || []).push(function () { S.W = null; S.pW = null; S.near = null; S.going = false; if (ACH.G) ACH.G.quedo = false; });
  var oc = null, op = null;
  function wrap() { var A = ACH.armas; if (!A || oc || typeof A.context !== 'function') return; oc = A.context; op = A.prompt; A.context = function () { var o = oc.apply(this, arguments), l; if (o) return o; l = label(); return l ? { label: l.l, code: 'KeyE' } : o; }; A.prompt = function () { var o = op ? op.apply(this, arguments) : '', l; if (o) return o; l = label(); return l ? l.p : o; }; }
  function ready() { setTimeout(function () { wrap(); stayBtn(); }, 0); } if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', ready); else ready();
  ACH.mundo = { LINKS: LINKS, NAME: NAME, NEXT: NEXT, S: S, here: here, list: list, cross: cross, travel: travel, llego: llego, flags: flags, keep: keep, beaten: beaten, portals: portals, stay: stay, update: update };
})();
