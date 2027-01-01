/* ACHORADO — js/engine/rumbo.js → ACH.rumbo (MUNDO-ABIERTO.md, «El rumbo»): no perderse.
   1) PUERTAS: qué puerta se abre y cuál no, igual en todas las vistas. Abierta = foco verde encima, flechas verdes en el umbral y «ENTRAR»;
      cerrada por ahora = foco rojo con candado y qué falta; una puerta sin foco es de adorno (empujarla dice «CERRADO»).
   2) MAPITA a un lado (abajo a la izquierda): la calle alrededor, la ruta hasta el destino, puertas, carros, botes, salidas y quien te persigue.
   3) DESTINO: del objetivo del HUD sale un punto del mapa; la ruta se calcula por las calles (también cruza puertas) y un rombo ámbar en la
      calle marca por dónde seguir, con los metros que faltan.
   Todo se pinta en un lienzo encima del juego con la cámara de la vista en uso (here()). add(fn) suma signos: fn(G) → [{x, y, k, label, open}].
   API: ACH.rumbo = { doors(), dest(), route(), ruta(x,y), mapa(g, G, yaw, r, k), lamps(), add(fn), goTo(x, y, label), P }  Opciones ▸ GUÍA: SÍ / SOLO MAPA / NO */
(function () {
  'use strict';
  var ACH = window.ACH = window.ACH || {}, T = 16, KEY = 'achorado.guia.v1';
  var P = { door: 190, step: 105, near: 34, m: 1 / 11 };   // door: hasta dónde se ven los signos · step: el rombo va este tanto adelante · m: metros por px
  var EXTRA = [], S = { doors: [], dt: 0, dest: null, F: null, key: '', go: null, push: 0, said: 0, seen: 0 };
  var mode = 'si'; try { mode = localStorage.getItem(KEY) || 'si'; } catch (e) { /* nada */ }
  function call(o, f) { if (!o || typeof o[f] !== 'function') return null; try { return o[f].apply(o, Array.prototype.slice.call(arguments, 2)); } catch (e) { return null; } }
  function tr(s) { var r = call(ACH.i18n, 'tr', s); return r == null ? s : r; }
  function here() { return (ACH.nivel && ACH.nivel.id) || (ACH.world && ACH.world.id) || 'gambetta'; }
  function place(k) { var Q = ACH.world.places; return Q && Q[k] ? { x: Q[k].x, y: Q[k].y } : null; }
  function px(c, r) { return { x: c * T, y: r * T }; }
  function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }

  /* =============== 1. Las puertas de cada distrito =============== */
  // {x, y, dx, dy: hacia adentro, open, label, why, to}
  var WALK = {   // edificios a los que se entra caminando: [lugar o punto, dx, dy, nombre]
    pueblolibre: [[27.5, 25.2, 0, -1, 'IGLESIA'], [42.5, 9.5, -1, 0, 'IGLESIA'], [112.5, 53.6, 0, -1, 'TABERNA']],
    loreto: [[107.5, 25.8, 0, -1, 'MERCADO']],
    jesusmaria: [[44, 53.6, 0, -1, 'COLEGIO'], [80, 29.5, 1, 0, 'MERCADO'], [119, 29.5, -1, 0, 'MERCADO'], [99.5, 50.4, 0, -1, 'MERCADO']],
    sanisidro: [[187.5, 69.8, 0, -1, 'TORRE LUCRO']]
  };
  function build(G) {
    var L = here(), W = ACH.world, o = [], i, D;
    (WALK[L] || []).forEach(function (w) { o.push({ x: w[0] * T, y: w[1] * T, dx: w[2], dy: w[3], open: true, label: w[4] }); });
    if (L === 'sanisidro' && place('ascensor')) { D = place('ascensor'); var si = !(ACH.si && ACH.si.flag && ACH.si.flag('jefe')); o.push({ x: D.x, y: D.y - 10, dx: 0, dy: -1, open: si, label: 'ASCENSOR', why: 'El ascensor ya no sube', to: place('azotea') }); }
    if (L === 'lince') (call(ACH.ln && ACH.ln.puertasLn, 'list') || []).forEach(function (d) { o.push({ x: d.x, y: d.y, dx: d.dx || 0, dy: d.dy || 0, open: d.open !== false, label: d.sale ? 'SALIR' : d.stairs ? 'ESCALERA' : d.name, why: d.why, to: d.to, e: true }); });
    if (L === 'galeon') (call(ACH.gn && ACH.gn.barco, 'puertas', G) || []).forEach(function (d) { o.push({ x: d.x, y: d.y, dx: 0, dy: 0, open: d.open, label: d.label, why: d.why, to: d.to, e: true }); });
    if (L === 'costaverde') { var R = ACH.cv && ACH.cv.locales && ACH.cv.locales.rooms; if (W.doors && R) ['cinepolis', 'starbucks', 'tanta'].forEach(function (b) { var q = W.doors[b] && W.doors[b][0]; if (q) o.push({ x: q.x, y: q.y, dx: 0, dy: -1, open: true, label: b === 'cinepolis' ? 'CINE' : b === 'starbucks' ? 'CAFÉ' : 'RESTAURANTE', e: true }); }); }
    if (L === 'barranco' && ACH.br && ACH.br.penaGate && place('penaPuerta')) { D = place('penaPuerta'); var ab = !!call(ACH.br.penaGate, 'isOpen'); o.push({ x: D.x, y: D.y, dx: 0, dy: -1, open: ab, label: 'LA PEÑA', why: 'Busca a Don Celedonio: él tiene la llave' }); }
    for (i = 0; i < EXTRA.length; i++) { var a = null; try { a = EXTRA[i](G); } catch (e) { a = null; } if (a) for (var j = 0; j < a.length; j++) o.push(a[j]); }
    return o;
  }

  /* =============== 2. El destino: del texto del objetivo a un punto =============== */
  var DEST = {
    gambetta: [[/escalera|cerro/i, function (W) { var E = W.GB && W.GB.escalera; return E && { x: (E.x0 + E.x1) / 2, y: E.y + 12 }; }], [/Charo/, 'GB.charo'], [/Junta 2 chatarra|Eusebio/, 'GB.eusebio'], [/Fosforito/, 'GB.fosforito'], [/Chofer/, function (W) { var C = W.GB && W.GB.chofer; return C && { x: (C.x0 + C.x1) / 2, y: (C.y0 + C.y1) / 2 }; }]],
    cerro: [[/cruz|cima/i, function (W) { var K = W.cruz; return K ? { x: (K.x0 + K.x1) * T / 2, y: (K.y1 > 400 ? K.y1 : K.y1 * T) + 20 } : null; }], [/Meche/, function (W) { return W.cisterna && W.cisterna.x !== undefined ? { x: W.cisterna.x, y: W.cisterna.y + 16 } : null; }]],
    miraflores: [[/Costa Verde/, 'salida'], [/la jefa te espera|Chancaca/, 'pizzasEntrada'], [/Virgen Milagrosa/, 'iglesia'], [/./, 'pizzas']],
    costaverde: [[/parapente/, 'borde'], [/chifa|Chef/, 'arena'], [/Larcomar/, 'ingreso'], [/./, 'arena']],
    barranco: [[/^Entra a la Peña/, 'penaAdentro'], [/Celedonio/, 'celedonio'], [/Grau/, 'bohemia1'], [/Cruza el Puente/, 'parque'], [/hasta el puente/, 'bajadaCima'], [/./, 'bajadaCima']],
    jesusmaria: [[/^Entra al Colegio/, 'patio'], [/puerta del fondo/, 'puertaFondo'], [/^Atraviesa/, 'arenaPuerta'], [/./, 'jefe']],
    sanfelipe: [[/^Cruza la Residencial/, 'agora'], [/jardines/, 'avenida'], [/^Entra a la Cl/, 'hall'], [/./, 'jefe']],
    pueblolibre: [[/^Cruza la Plaza/, 'iglesia'], [/San Martín/, 'sanmartin'], [/^Entra a la Antigua/, 'salon'], [/./, 'arenaPuerta']],
    loreto: [[/^Cruza el colegio/, 'puertaFondo'], [/^Sal al Parque/, 'parque'], [/^Entra al Mercado/, 'pasadizo'], [/./, 'arenaPuerta']],
    lince: [[/^Camina al oeste/, 'petit'], [/^La calle está cerrada/, 'mercadoCentro'], [/^Sal por la otra/, 'mercadoO'], [/Arequipa$/, 'arequipa'], [/Municipalidad/, 'muni'], [/Caserita/, 'plaza'], [/CC Arenales/, 'cc1'], [/escalera al/, 'cc2'], [/sala de torneos/, 'jefe2'], [/Parque Castilla/, 'parque'], [/Don Lucho/, 'combi'], [/Invicto/, 'jefe2']],
    galeon: [[/^Baja del Malec/, 'playa'], [/hasta el muelle/, 'muelle'], [/pescador de la punta/, 'punta'], [/bocana/, 'bocanaO'], [/^Baja a la bodega/, 'escotilla'], [/jaulas/, 'jaulas'], [/^Sube por la escala/, 'escalaBat'], [/chalanas/, 'canones'], [/alcázar/, 'reja'], [/^¡El galeón/, 'mayor'], [/^Sube por la red/, 'cofa'], [/^En la cofa/, 'cofaBorde'], [/Capitán/, 'jefe']],
    sanisidro: [[/Begonias/, 'begonias'], [/Olivar/, 'olivarSur'], [/lobby/, 'lobby'], [/ascensor/, 'ascensor'], [/./, 'jefe']]
  };
  function dest(G) {
    var W = ACH.world, p = G.player, i, d = null;
    if (S.go) { if (Math.hypot(S.go.x - p.x, S.go.y - p.y) < 30) { S.go = null; } else return S.go; }
    for (i = 0; i < DESTFN.length; i++) { try { d = DESTFN[i](G); } catch (e) { d = null; } if (d) return d; }
    var t = (ACH.objetivo && ACH.objetivo.get()) || '', D = DEST[here()] || [];
    for (i = 0; i < D.length; i++) if (D[i][0].test(t)) {
      var q = D[i][1]; d = typeof q === 'function' ? q(W) : q.indexOf('GB.') === 0 ? (W.GB && W.GB[q.slice(3)]) : place(q);
      if (d && d.x !== undefined) return { x: d.x, y: d.y, label: '' };
    }
    return null;
  }
  var DESTFN = [];   // mundo-abierto.js y coche.js ponen el suyo delante (la salida al siguiente distrito, el destino del carro)

  /* =============== 3. La ruta: distancia al destino desde cada baldosa (una sola vez por destino) =============== */
  function field(d, doors) {
    var W = ACH.world, C = W.COLS, R = W.ROWS, N = C * R, B = new Uint8Array(N), D = new Int32Array(N).fill(-1), i, c, r, k;
    for (r = 0; r < R; r++) for (c = 0; c < C; c++) if (W.isSolidTile(c, r)) B[r * C + c] = 1;
    W.props.forEach(function (p) {
      if (!(p.fw > 0 && p.fh > 0) || p.broken) return;
      for (var rr = Math.max(0, Math.ceil((p.y0 - 3) / T - 0.5)); rr <= Math.min(R - 1, Math.floor((p.y1 + 3) / T - 0.5)); rr++) for (var cc = Math.max(0, Math.ceil((p.x0 - 3) / T - 0.5)); cc <= Math.min(C - 1, Math.floor((p.x1 + 3) / T - 0.5)); cc++) B[rr * C + cc] = B[rr * C + cc] || 2;
    });
    function free(x, y) {   // la baldosa libre más cercana
      var c0 = Math.floor(x / T), r0 = Math.floor(y / T);
      for (var m = 0; m < 5; m++) for (var a = -m; a <= m; a++) for (var b = -m; b <= m; b++) { if (Math.max(Math.abs(a), Math.abs(b)) !== m) continue; var q = (r0 + a) * C + c0 + b; if (c0 + b >= 0 && c0 + b < C && r0 + a >= 0 && r0 + a < R && !B[q]) return q; }
      return -1;
    }
    var J = {}, t0 = free(d.x, d.y), L = [[]], h = 0; if (t0 < 0) return null;
    doors.forEach(function (o) { if (!o.to || !o.open) return; var a = free(o.x, o.y), b = free(o.to.x, o.to.y); if (a >= 0 && b >= 0) (J[b] = J[b] || []).push([a, o]); });
    // cubos por distancia: paso recto 10, diagonal 14
    D[t0] = 0; L[0].push(t0); var HOP = {};
    for (h = 0; h < L.length; h++) {
      var Q = L[h]; if (!Q) continue;
      for (i = 0; i < Q.length; i++) {
        var q = Q[i]; if (D[q] !== h) continue; c = q % C; r = (q - c) / C;
        for (k = 0; k < 8; k++) {
          var dc = DC[k], dr = DR[k], nc = c + dc, nr = r + dr; if (nc < 0 || nr < 0 || nc >= C || nr >= R) continue;
          var n = nr * C + nc; if (B[n]) continue; if (k > 3 && (B[r * C + nc] || B[nr * C + c])) continue;
          var v = h + (k > 3 ? 14 : 10); if (D[n] < 0 || v < D[n]) { D[n] = v; (L[v] = L[v] || []).push(n); }
        }
        if (J[q]) J[q].forEach(function (e) { var v2 = h + 20; if (D[e[0]] < 0 || v2 < D[e[0]]) { D[e[0]] = v2; HOP[e[0]] = e[1]; (L[v2] = L[v2] || []).push(e[0]); } });
      }
      L[h] = null;
    }
    return { D: D, B: B, C: C, R: R, HOP: HOP, free: free, x: d.x, y: d.y };
  }
  var DC = [1, -1, 0, 0, 1, 1, -1, -1], DR = [0, 0, 1, -1, 1, -1, 1, -1];
  // camino desde (x, y): puntos en px hasta `max` px (se corta en una puerta que lleva a otro sitio)
  function ruta(x, y, max) {
    var F = S.F, o = [], len = 0; if (!F) return o; var q = F.free(x, y); if (q < 0 || F.D[q] < 0) return o;
    for (var n = 0; n < 900; n++) {
      var c = q % F.C, r = (q - c) / F.C, X = (c + 0.5) * T, Y = (r + 0.5) * T; o.push([X, Y]); if (F.D[q] === 0) { o.push([F.x, F.y]); break; }
      if (F.HOP[q]) { o.door = F.HOP[q]; o.push([F.HOP[q].x, F.HOP[q].y]); break; }
      var b = -1, bd = F.D[q];
      for (var k = 0; k < 8; k++) { var nc = c + DC[k], nr = r + DR[k]; if (nc < 0 || nr < 0 || nc >= F.C || nr >= F.R) continue; var m = nr * F.C + nc; if (F.D[m] < 0 || F.D[m] >= bd) continue; if (k > 3 && (F.B[r * F.C + nc] || F.B[nr * F.C + c])) continue; bd = F.D[m]; b = m; }
      if (b < 0) break; q = b; len += T; if (len > (max || 1e9)) break;
    }
    return o;
  }
  function left(x, y) { var F = S.F, q = F ? F.free(x, y) : -1; return q < 0 || F.D[q] < 0 ? -1 : F.D[q] / 10 * T; }

  /* =============== paso: barato, unas pocas veces por segundo =============== */
  function tick(G, dt) {
    var p = G.player; if (!p || !ACH.world || !ACH.world.props) return; S.dt -= dt;
    if (S.dt <= 0) {
      S.dt = 0.25; S.doors = build(G); S.dest = dest(G); S.age = (S.age || 0) + 0.25;
      var k = S.dest ? here() + Math.round(S.dest.x / 8) + ',' + Math.round(S.dest.y / 8) + '|' + S.doors.map(function (d) { return d.to ? (d.open ? 1 : 0) : ''; }).join('') : '';
      if (k !== S.key || (S.dest && S.age > 12)) { S.key = k; S.age = 0; S.F = null; if (S.dest) { try { S.F = field(S.dest, S.doors); } catch (e) { S.F = null; } } }
      S.route = S.dest ? ruta(p.x, p.y, 900) : []; S.left = S.dest ? left(p.x, p.y) : -1;
      if (S.dest && !S.route.length) S.route = [[p.x, p.y], [S.dest.x, S.dest.y]];
      if (!S.tip) for (var i = 0; i < S.doors.length; i++) if (S.doors[i].open && !S.doors[i].k && Math.hypot(S.doors[i].x - p.x, S.doors[i].y - p.y) < 120) { S.tip = true; call(ACH.tuto, 'vez', 'rumbo.puertas', 'Foco VERDE: esa puerta se abre. Foco ROJO: todavía no. Sin foco: es de adorno', 'KeyE'); }
    }
    // empujar una fachada sin puerta de verdad: «CERRADO»
    if (p.moving && !p.auto) {
      var mv = ACH.input && ACH.input.axis ? ACH.input.axis() : { x: 0, y: 0 }, W = ACH.world, c = Math.floor(p.x / T), r = Math.floor((p.y - 12) / T);
      var hit = mv.y < -0.7 && Math.abs(mv.x) < 0.5 && W.isSolidTile(c, r) && W.lotAt && W.lotAt[r] && W.lotAt[r][c] >= 0 && Math.abs(p.y - (S.py || 0)) < 0.2; S.py = p.y;
      if (hit && !S.doors.some(function (d) { return Math.hypot(d.x - p.x, d.y - p.y) < 34; })) { S.push += dt; if (S.push > 0.45 && (G.clock || 0) - S.said > 6) { S.said = G.clock || 0; S.push = 0; if (ACH.fx && ACH.fx.text) ACH.fx.text(p.x, p.y - 30, tr('CERRADO'), '#ff7a5a'); call(ACH.audio, 'emit', 'ui.back'); } } else S.push = 0;
    }
  }

  /* =============== 4. El lienzo: mismo dibujo en todas las vistas =============== */
  var cv = null, box = null, mc = null, arrow = null;
  function dom() {
    if (cv) return; var st = document.getElementById('stage'), w = document.getElementById('worldfx') || document.getElementById('world');
    cv = document.createElement('canvas'); cv.id = 'rumboCv'; cv.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;pointer-events:none;z-index:1;'; st.insertBefore(cv, w.nextSibling);
    box = document.createElement('div'); box.id = 'rumboMapa'; box.innerHTML = '<canvas width="248" height="248"></canvas><i></i><b></b>'; st.appendChild(box); mc = box.firstChild; arrow = box.children[1];
  }
  function agr() { return !!(ACH.agreste && ACH.agreste.on && ACH.agreste.on() && ACH.primera && ACH.primera.active()); }
  function gl() { var I = ACH.iso3d; return !!(I && ((I.on && I.on()) || (I.real && I.real()) || agr())); }
  function cam(G) {   // proyector de la vista en uso: (x, y, z) → {x, y en px del lienzo, d, s: px de pantalla por px de mundo}
    var V = ACH.render.VIEW, k = cv.width / V.w, I = ACH.iso3d;
    if (gl()) return function (x, y, z) { var b = I.zAt(x, y) || 0, a = I.project(x, y, b + (z || 0)), q = I.project(x, y, b + (z || 0) + 8); return { x: a.x * k, y: a.y * k, d: a.d, s: a.d < 3 ? 0 : Math.max(0.01, Math.hypot(a.x - q.x, a.y - q.y) * k / 8) }; };
    if (ACH.primera && ACH.primera.active()) {   // raycaster (gráficos CLÁSICO)
      if (!ACH.primera.project) return null;
      return function (x, y, z) { var a = ACH.primera.project(x, y, z || 0); return a && { x: a.x * k, y: a.y * k, d: a.d, s: a.s * k }; };
    }
    var c = G.cam || { x: 0, y: 0 }; return function (x, y, z) { return { x: (x - c.x) * k, y: (y - c.y - (z || 0)) * k, d: 200, s: k }; };
  }
  function poly(g, f, L, z) { g.beginPath(); for (var i = 0; i < L.length; i++) { var a = f(L[i][0], L[i][1], z); if (!a || a.d < 4) return false; if (i) g.lineTo(a.x, a.y); else g.moveTo(a.x, a.y); } g.closePath(); return true; }
  function word(g, s, x, y, h, c) { g.font = '600 ' + h + 'px ' + FONT; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineWidth = h / 4; g.strokeStyle = 'rgba(8,10,9,.8)'; g.lineJoin = 'round'; g.strokeText(s, x, y); g.fillStyle = c; g.fillText(s, x, y); }
  var FONT = '"Barlow Condensed", Barlow, "Arial Narrow", sans-serif';
  var COL = { open: '#3fe08a', shut: '#ff5a46', go: '#f0b93a', car: '#6fc3ff', boat: '#6fc3ff', out: '#f0b93a', item: '#f2f2ea', portal: '#c78bff' };
  function paint(G) {
    dom(); var st = document.getElementById('stage'), dpr = Math.min(1.5, window.devicePixelRatio || 1), w = Math.round(cv.clientWidth * dpr), h = Math.round(cv.clientHeight * dpr), g = cv.getContext('2d'), on = visible(G);
    if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; } else g.clearRect(0, 0, w, h);
    var tc = document.body.classList.contains('touch'); box.classList.toggle('on', on && mode !== 'no' && !agr()); if (!on) return;
    if (mode !== 'no' && !agr()) mapaBox(G);
    var f = cam(G); if (!f) return; var p = G.player, u = h / 540, t = performance.now() / 1000, i; void st; void tc;
    for (i = 0; i < S.doors.length; i++) sign(g, f, S.doors[i], p, u, t, G);
    if (mode === 'si' && S.dest) goal(g, f, p, u, t, w, h);
  }
  function sign(g, f, d, p, u, t, G) {
    var D = Math.hypot(d.x - p.x, d.y - p.y); if (D > (d.far || P.door)) return; var a = clamp((1 - D / (d.far || P.door)) * 3, 0, 1), c = d.k ? (d.open === false ? COL.shut : COL[d.k] || COL.item) : d.open ? COL.open : COL.shut;
    if (D > 60 && ACH.world.los && !d.k) { var ok = true; try { ok = ACH.world.los(p.x, p.y, d.x - d.dx * 14, d.y - d.dy * 14); } catch (e) { ok = true; } if (!ok) a *= 0.25; }
    if (!d.k || d.k === 'out' || d.k === 'portal') {   // flechas en el piso, hacia adentro; cerrada: una raya
      var dx = d.dx, dy = d.dy, nx = -dy, ny = dx, j; g.fillStyle = c;
      if (dx || dy) { if (d.open !== false) for (j = 0; j < 3; j++) { var s = -24 + j * 8 + (t * 8) % 8, A = [d.x + dx * s, d.y + dy * s]; g.globalAlpha = a * 0.7 * clamp(Math.min(s + 24, -s + 2) / 8, 0, 1); if (poly(g, f, [[A[0] + nx * 7 - dx * 4, A[1] + ny * 7 - dy * 4], [A[0] + dx * 3, A[1] + dy * 3], [A[0] - nx * 7 - dx * 4, A[1] - ny * 7 - dy * 4], [A[0] - dx * 1, A[1] - dy * 1]], 0.6)) g.fill(); } else { g.globalAlpha = a * 0.7; var q0 = [d.x - dx * 8, d.y - dy * 8]; if (poly(g, f, [[q0[0] + nx * 10, q0[1] + ny * 10], [q0[0] - nx * 10, q0[1] - ny * 10], [q0[0] - nx * 10 - dx * 3, q0[1] - ny * 10 - dy * 3], [q0[0] + nx * 10 - dx * 3, q0[1] + ny * 10 - dy * 3]], 0.6)) g.fill(); } }
      else { var ring = []; for (j = 0; j < 20; j++) ring.push([d.x + Math.cos(j * 0.314) * 11, d.y + Math.sin(j * 0.314) * 9]); g.globalAlpha = a * (0.5 + 0.2 * Math.sin(t * 3)); g.strokeStyle = c; g.lineWidth = 2.4 * u; if (poly(g, f, ring, 0.6)) g.stroke(); }
    }
    var q = f(d.x, d.y, d.z || (d.k ? 24 : 40)); if (!q || q.d < 6) return; var R = clamp(q.s * 2.6, 4 * u, 9 * u); g.globalAlpha = a;
    g.save(); g.shadowColor = c; g.shadowBlur = R * 2.4; g.fillStyle = c; g.beginPath();
    if (d.k === 'car' || d.k === 'boat' || d.k === 'item') { g.moveTo(q.x - R, q.y - R); g.lineTo(q.x + R, q.y - R); g.lineTo(q.x, q.y + R * 0.7); g.closePath(); } else g.arc(q.x, q.y, R, 0, 7); g.fill(); g.restore();
    if (d.open === false) { g.strokeStyle = '#1b0a08'; g.fillStyle = '#1b0a08'; g.lineWidth = R * 0.26; g.beginPath(); g.arc(q.x, q.y - R * 0.12, R * 0.32, Math.PI, 0); g.stroke(); g.fillRect(q.x - R * 0.45, q.y - R * 0.12, R * 0.9, R * 0.62); }
    if (D < (d.lab || 96) && d.label) { var H = 15 * u; word(g, tr(d.label), q.x, q.y - R - H * 0.9, H, '#f4f2e6'); if (d.open === false && D < 60 && d.why) word(g, tr(d.why), q.x, q.y + R + H * 0.9, H * 0.85, '#ffb3a3'); }
    g.globalAlpha = 1; void G;
  }
  function goal(g, f, p, u, t, w, h) {
    var r = S.route || [], L = 0, i, q = null, D = S.left > 0 ? S.left : Math.hypot(S.dest.x - p.x, S.dest.y - p.y); if (D < P.near) return;
    var far = D > P.step * 1.5, X = S.dest.x, Y = S.dest.y, pr = [p.x, p.y];
    if (far) for (i = 1; i < r.length; i++) { L += Math.hypot(r[i][0] - pr[0], r[i][1] - pr[1]); pr = r[i]; X = pr[0]; Y = pr[1]; if (L > P.step) break; }
    S.mx = S.mx === undefined || Math.hypot(S.mx - X, S.my - Y) > 200 ? X : S.mx + (X - S.mx) * 0.12; S.my = S.my === undefined || Math.hypot(S.mx - X, S.my - Y) > 200 ? Y : S.my + (Y - S.my) * 0.12;
    q = f(S.mx, S.my, 30 + Math.sin(t * 2.4) * 1.5); if (!q) return; var m = 46 * u, R = 8 * u, x = q.x, y = q.y, back = q.d < 6, off = back || x < m || x > w - m || y < m || y > h - m * 2.2;
    if (off) {   // fuera de cuadro: se pega al borde, del lado al que hay que girar
      var yw = ACH.primera && ACH.primera.active() ? ACH.primera.S.yaw : null, ang = Math.atan2(S.my - p.y, S.mx - p.x);
      if (yw !== null) { var da = Math.atan2(Math.sin(ang - yw), Math.cos(ang - yw)); x = da > 0 ? w - m : m; y = h * 0.46; if (Math.abs(da) < 0.6 && !back) { x = clamp(q.x, m, w - m); y = clamp(q.y, m, h - m * 2.2); } } else { x = clamp(x, m, w - m); y = clamp(y, m, h - m * 2.2); }
    }
    g.globalAlpha = 0.92; g.save(); g.translate(x, y); g.rotate(Math.PI / 4); g.shadowColor = '#000'; g.shadowBlur = 6 * u; g.fillStyle = COL.go; g.fillRect(-R * 0.7, -R * 0.7, R * 1.4, R * 1.4); g.fillStyle = '#1a1408'; g.fillRect(-R * 0.28, -R * 0.28, R * 0.56, R * 0.56); g.restore();
    if (off && (x <= m || x >= w - m)) { g.fillStyle = COL.go; g.beginPath(); var sg = x <= m ? -1 : 1; g.moveTo(x + sg * 20 * u, y); g.lineTo(x + sg * 13 * u, y - 6 * u); g.lineTo(x + sg * 13 * u, y + 6 * u); g.fill(); }
    word(g, Math.max(1, Math.round(D * P.m)) + ' m' + (S.dest.label ? ' · ' + tr(S.dest.label) : ''), clamp(x, 70 * u, w - 70 * u), y + 19 * u, 14 * u, '#f4f2e6'); g.globalAlpha = 1;
  }

  /* =============== 5. El mapita =============== */
  function mapaBox(G) {
    var p = G.player, yw = -Math.PI / 2, I = ACH.iso3d; if (ACH.primera && ACH.primera.active()) yw = ACH.primera.S.yaw; else if (I && I.on && I.on() && I.cam && typeof I.cam.yaw === 'number') yw = I.cam.yaw;
    S.fr = (S.fr || 0) + 1; if (S.fr % 3) return; var g = mc.getContext('2d'); mapa(g, G, yw, 124, 0.62);
    var a = p.faceAng; if (typeof a !== 'number') a = { up: -Math.PI / 2, down: Math.PI / 2, left: Math.PI, right: 0 }[p.dir] || 0; arrow.style.transform = 'rotate(' + ((ACH.primera && ACH.primera.active() ? 0 : a - yw) * 57.3).toFixed(0) + 'deg)';
    var b = box.lastChild, s = S.dest && S.left > 0 ? Math.max(1, Math.round(S.left * P.m)) + ' m' : ''; if (b.textContent !== s) b.textContent = s;
  }
  // también lo usa el GPS de la vista realista (agreste-ui.js)
  function mapa(g, G, yaw, r, k) {
    var p = G.player, ground = ACH.render.layers().ground, i, W = ACH.world; if (!ground) return; var R = r / k * 1.45;
    g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = 1; g.fillStyle = '#0b0f0c'; g.fillRect(0, 0, r * 2, r * 2); g.translate(r, r); g.rotate(-yaw - Math.PI / 2); g.scale(k, k);
    g.imageSmoothingEnabled = true; g.globalAlpha = 0.8; var sx = Math.max(0, p.x - R), sy = Math.max(0, p.y - R), sw = Math.min(ground.width - sx, R * 2), sh = Math.min(ground.height - sy, R * 2); try { g.drawImage(ground, sx, sy, sw, sh, sx - p.x, sy - p.y, sw, sh); } catch (e) { /* nada */ }
    g.globalCompositeOperation = 'color'; g.globalAlpha = 0.85; g.fillStyle = '#6f8f68'; g.fillRect(-R, -R, R * 2, R * 2); g.globalCompositeOperation = 'source-over';
    // edificios: más oscuros que la calle, para leer por dónde se pasa
    var c0 = Math.max(0, Math.floor((p.x - R) / T)), c1 = Math.min(W.COLS - 1, Math.ceil((p.x + R) / T)), r0 = Math.max(0, Math.floor((p.y - R) / T)), r1 = Math.min(W.ROWS - 1, Math.ceil((p.y + R) / T)), rr, cc;
    g.globalAlpha = 0.62; g.fillStyle = '#0a0f0b'; for (rr = r0; rr <= r1; rr++) { var s0 = -1; for (cc = c0; cc <= c1 + 1; cc++) { var so = cc <= c1 && W.isSolidTile(cc, rr); if (so && s0 < 0) s0 = cc; else if (!so && s0 >= 0) { g.fillRect(s0 * T - p.x, rr * T - p.y, (cc - s0) * T, T + 0.5); s0 = -1; } } }
    var L = S.route || [];
    if (mode === 'si' && S.dest && L.length > 1) { g.globalAlpha = 0.95; g.strokeStyle = COL.go; g.lineWidth = 6; g.lineJoin = g.lineCap = 'round'; g.beginPath(); g.moveTo(0, 0); for (i = 1; i < L.length; i++) g.lineTo(L[i][0] - p.x, L[i][1] - p.y); g.stroke(); }
    g.globalAlpha = 1; var Z = G.zombies || [];
    for (i = 0; i < Z.length; i++) { var z = Z[i]; if (z.state !== 'perseguir' && z.state !== 'atacar') continue; g.fillStyle = '#ff5a3c'; g.beginPath(); g.arc(z.x - p.x, z.y - p.y, 5, 0, 7); g.fill(); }
    function pin(x, y, c, s, edge) { var dx = x - p.x, dy = y - p.y, d = Math.hypot(dx, dy), l = (r - 12) / k; if (d > l) { if (!edge) return; dx *= l / d; dy *= l / d; } g.fillStyle = c; g.strokeStyle = '#0b0f0c'; g.lineWidth = 3; g.beginPath(); if (s === 'q') g.rect(dx - 6, dy - 6, 12, 12); else if (s === 'r') { g.moveTo(dx, dy - 10); g.lineTo(dx + 10, dy); g.lineTo(dx, dy + 10); g.lineTo(dx - 10, dy); g.closePath(); } else g.arc(dx, dy, 7, 0, 7); g.stroke(); g.fill(); }
    S.doors.forEach(function (d) { pin(d.x, d.y, d.k ? (d.open === false ? COL.shut : COL[d.k] || COL.item) : d.open ? COL.open : COL.shut, d.k === 'car' || d.k === 'boat' ? 'q' : '', d.k === 'out' || d.k === 'portal'); });
    var b = call(ACH.inv, 'deathBag'); if (b) pin(b.x, b.y, '#f2f2ea', '', true);
    if (S.dest && mode === 'si') pin(S.dest.x, S.dest.y, COL.go, 'r', true);
  }

  function visible(G) { return !!(G && G.state === 'playing' && G.player && G.player.hp > 0 && !document.body.classList.contains('dlg-on') && !document.body.classList.contains('inv-on') && !(ACH.terror && ACH.terror.S && ACH.terror.S.hide) && !call(ACH.tocada, 'active') && !(ACH.base && call(ACH.base, 'isOpen')) && !(ACH.world.rooms && ACH.world.roomAt && call(ACH.world, 'roomAt', G.player.x, G.player.y))); }
  var last = 0;
  function loop(now) { requestAnimationFrame(loop); var G = ACH.G, dt = Math.min(0.1, (now - last) / 1000); last = now; if (!G || !G.player || !ACH.render || !document.getElementById('stage')) return; try { if (G.state === 'playing') tick(G, dt); paint(G); } catch (e) { if (!S.bad) { S.bad = true; console.warn('[ACHORADO rumbo]', e); } } }
  requestAnimationFrame(loop);
  (ACH.levelHooks = ACH.levelHooks || []).push(function () { S.doors = []; S.dest = null; S.F = null; S.key = ''; S.dt = 0; S.go = null; S.route = []; S.mx = undefined; });
  function lamps() { var G = ACH.G, p = G && G.player; return !p ? [] : S.doors.filter(function (d) { return !d.k && Math.hypot(d.x - p.x, d.y - p.y) < 260; }).slice(0, 3).map(function (d) { return { x: d.x - d.dx * 6, y: d.y - d.dy * 6, s: 0.5 }; }); }

  /* Opciones ▸ GUÍA */
  function set(m) { mode = m; try { localStorage.setItem(KEY, m); } catch (e) { /* nada */ } }
  ACH.rumbo = { P: P, S: S, doors: function () { return S.doors; }, dest: function () { return S.dest; }, route: function () { return S.route; }, left: left, ruta: ruta, mapa: mapa, lamps: lamps, add: function (f) { EXTRA.push(f); }, addDest: function (f) { DESTFN.push(f); }, goTo: function (x, y, l) { S.go = { x: x, y: y, label: l || '' }; S.dt = 0; }, mode: function () { return mode; }, set: set };
})();
