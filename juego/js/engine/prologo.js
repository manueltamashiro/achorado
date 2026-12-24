/* ACHORADO — js/engine/prologo.js (v0.13 T2, agente GB · B3): el prólogo jugable dentro de la combi.
   Solo en PARTIDA NUEVA (game.newGame llama ACH.prologo.play(onDone) antes de la intro). Escena propia en un lienzo encima de #world:
   Alexander canta, nadie le hace caso, pasa la lata; un señor tose... y se voltea. Tutorial: ESPACIO guitarrazo, SHIFT correr, Q Titina,
   v0.16: al caer el último zombi ya no hay que abrir la puerta: un remate (cámara lenta, lluvia de notas) y la huida automática
   (corre a la puerta corrediza, la abre y salta a la pista en cámara lenta). Cámara: cámara de frente y alta (perspectiva de un punto, pasillo hacia el fondo, pasajeros sentados mirando
   a cámara, sprites escalados por la profundidad). La combi se estrella (es la combi volcada del paradero) y empieza la Gambetta.
   La primera vez no se salta; si ya se vio (localStorage achorado.prologo.v1) sale «SALTAR · ESC».
   El juego queda en el estado 'cine' mientras dura (nada del nivel corre). Lee el teclado con ACH.input.down (también el táctil).
   Debug: ACH.debug.prologo() lo lanza · ACH.debug.prologo.info() · ACH.debug.prologo.skip(). */
(function () {
  'use strict';
  var ACH = window.ACH = window.ACH || {};
  var KEY = 'achorado.prologo.v1';

  function seen() { try { return window.localStorage.getItem(KEY) === '1'; } catch (e) { return !!seen.mem; } }
  function markSeen() { seen.mem = true; try { window.localStorage.setItem(KEY, '1'); } catch (e) { /* memoria */ } }
  function sfx(n, d) { try { if (ACH.audio && ACH.audio.emit) ACH.audio.emit(n, d); } catch (e) { /* nada */ } }
  function down(c) { var I = ACH.input; return !!(I && I.down && I.down(c)); }
  function L(quien, cara, texto) { return { quien: quien, cara: cara, texto: texto }; }
  function dlg(lines, done) { if (ACH.dialogo && ACH.dialogo.play) ACH.dialogo.play(lines, { onDone: done, onEsc: function () { skip(); } }); else done(); }   // v0.13 fix M2: sin id (el diálogo no ofrece su propio SALTAR); ESC salta el prólogo entero
  function dlgOn() { try { return !!(ACH.dialogo && ACH.dialogo.active && ACH.dialogo.active()); } catch (e) { return false; } }
  function dig(path) { var o = ACH.sprites; path.split('.').forEach(function (k) { o = o == null ? o : o[k]; }); return o; }
  function fr(o, i) { if (Array.isArray(o)) o = o[((i % o.length) + o.length) % o.length]; return o && o.width ? o : null; }

  var P = null;   // escena viva
  var cvs = null, ctx = null, skipBtn = null, raf = 0, lastT = 0, prevDown = {};

  function build() {
    var st = document.getElementById('stage'); if (!st) return false;
    if (!cvs) {
      cvs = document.createElement('canvas'); cvs.id = 'prologoCv';
      cvs.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;image-rendering:pixelated;z-index:2;display:none;';
      st.appendChild(cvs);
      skipBtn = document.createElement('button'); skipBtn.type = 'button'; skipBtn.tabIndex = -1; skipBtn.setAttribute('data-ui', '');
      skipBtn.textContent = 'SALTAR ⏭ · ESC';
      skipBtn.style.cssText = 'position:absolute;right:8px;top:8px;z-index:7;display:none;min-height:44px;padding:0 14px;font:14px Silkscreen,monospace;background:#131015;color:#ffe500;border:2px solid #ff2e88;cursor:pointer;';
      skipBtn.addEventListener('click', function (e) { e.preventDefault(); e.stopPropagation(); skip(); });
      st.appendChild(skipBtn);
      window.addEventListener('keydown', function (e) { if (P && P.skippable && (e.code === 'Escape') && !e.repeat) { e.preventDefault(); e.stopImmediatePropagation(); skip(); } }, true);
    }
    cvs.width = 960; cvs.height = 540; ctx = cvs.getContext('2d');   // 2× la vista lógica de 480×270: los sprites escalados por profundidad quedan nítidos
    try { if (ACH.render && ACH.render.hdWrap) ctx = ACH.render.hdWrap(ctx); } catch (e) { /* sin HD */ }
    ctx.imageSmoothingEnabled = false;
    return true;
  }

  /* ---------------- La cámara (v0.16): de frente, alta, como en un programa de tele ----------------
     La combi se ve desde adelante (detrás del chofer, cerca del techo) mirando hacia el fondo, en perspectiva de un punto.
     El mundo se mide en metros: x a lo ancho (izq. −, der. +), z hacia el fondo (lejos de la cámara), altura y desde el piso.
     Pasillo a la derecha de la banca doble (2 + 1), adelante un espacio donde se para el cantante, al fondo la puerta trasera. */
  var CAM = { F: 300, VX: 240, VY: 82, CX: 0, CH: 1.75 };   // lente largo: poca deformación, la combi se siente estrecha
  // (medidas a la proporción de los sprites, que son más anchos que una persona real: así caben apretaditos)
  var BUS = { xl: -1.8, xr: 1.8, top: 2.0, zn: 0.8, zb: 7.15, wy0: 1.0, wy1: 1.7,
    front: { x0: -1.55, x1: 1.55, z0: 4.25, z1: 4.75 }, aisle: { x0: -0.26, x1: 0.26, z1: 6.9 },
    rows: [5.2, 5.9, 6.6], seats: [-1.42, -0.73, 0.73, 1.42], benches: [[-1.76, -0.33], [0.33, 1.76]], door: { x0: -0.35, x1: 0.35 } };
  function pj(x, y, z) { return [CAM.VX + (x - CAM.CX) * CAM.F / z, CAM.VY + (CAM.CH - y) * CAM.F / z]; }
  function sc(z) { return CAM.F / (16 * z); }   // escala del sprite (16 px = 1 m) a esa profundidad
  function walkable(x, z) {
    var f = BUS.front, a = BUS.aisle;
    return (z >= f.z0 && z <= f.z1 && x >= f.x0 && x <= f.x1) || (z >= f.z1 && z <= a.z1 && x >= a.x0 && x <= a.x1);
  }
  function move(o, nx, nz) {   // desliza contra los asientos: primero los dos ejes, luego cada uno
    if (walkable(nx, nz)) { o.x = nx; o.z = nz; } else if (walkable(nx, o.z)) o.x = nx; else if (walkable(o.x, nz)) o.z = nz;
  }
  // relleno de polígonos convexos por líneas (bordes de píxel nítidos, sin antialias)
  function poly(g, pts, col) {
    var y0 = 1e9, y1 = -1e9, i, n = pts.length;
    for (i = 0; i < n; i++) { y0 = Math.min(y0, pts[i][1]); y1 = Math.max(y1, pts[i][1]); }
    g.fillStyle = col;
    for (var y = Math.max(0, Math.floor(y0)); y < Math.min(270, Math.ceil(y1)); y++) {
      var yc = y + 0.5, xl = 1e9, xr = -1e9;
      for (i = 0; i < n; i++) {
        var a = pts[i], b = pts[(i + 1) % n];
        if ((a[1] <= yc && b[1] > yc) || (b[1] <= yc && a[1] > yc)) { var x = a[0] + (yc - a[1]) * (b[0] - a[0]) / (b[1] - a[1]); if (x < xl) xl = x; if (x > xr) xr = x; }
      }
      xl = Math.max(-1, Math.round(xl)); xr = Math.min(481, Math.round(xr));
      if (xr > xl) g.fillRect(xl, y, xr - xl, 1);
    }
  }
  function wq(g, P4, col) { poly(g, P4.map(function (p) { return pj(p[0], p[1], p[2]); }), col); }
  function wallX(g, x, y0, y1, z0, z1, col) { wq(g, [[x, y0, z0], [x, y0, z1], [x, y1, z1], [x, y1, z0]], col); }       // pared lateral (x fija)
  function flatY(g, y, x0, x1, z0, z1, col) { wq(g, [[x0, y, z0], [x1, y, z0], [x1, y, z1], [x0, y, z1]], col); }      // piso / techo / cojín (y fija)
  function faceZ(g, z, x0, x1, y0, y1, col) {                                                                       // cara de frente (z fija): un rectángulo
    var a = pj(x0, y1, z), b = pj(x1, y0, z), xa = Math.round(a[0]), ya = Math.round(a[1]);
    g.fillStyle = col; g.fillRect(xa, ya, Math.round(b[0]) - xa, Math.round(b[1]) - ya);
  }
  function pline(g, a, b, col) {
    var n = Math.ceil(Math.max(Math.abs(b[0] - a[0]), Math.abs(b[1] - a[1]))); g.fillStyle = col;
    for (var i = 0; i <= n; i++) { var x = Math.round(a[0] + (b[0] - a[0]) * i / n), y = Math.round(a[1] + (b[1] - a[1]) * i / n); if (x >= 0 && x < 480 && y >= 0 && y < 270) g.fillRect(x, y, 1, 1); }
  }

  // el interior fijo (techo, piso, paredes, puertas); las ventanas quedan transparentes y la calle se pinta detrás cada cuadro
  var bgCache = null;
  function interior() {
    if (bgCache) return bgCache;
    var c = document.createElement('canvas'); c.width = 480; c.height = 270;
    var g = c.getContext('2d'), B = BUS, zn = B.zn, zb = B.zb, WY0 = B.wy0, WY1 = B.wy1, GLASS = 'rgba(176,192,198,0.22)';
    // techo crema con la franja del fluorescente
    flatY(g, B.top, B.xl, B.xr, zn, zb, '#d4cbab');
    for (var lz = 1.4; lz < zb - 0.6; lz += 1.3) { flatY(g, B.top, -0.16, 0.16, lz, lz + 0.8, '#e6dec0'); flatY(g, B.top, -0.1, 0.1, lz + 0.05, lz + 0.75, '#f8f2dc'); }   // fluorescentes
    // piso de jebe acanalado, el pasillo más gastado
    flatY(g, 0, B.xl, B.xr, zn, zb, '#45454a');
    flatY(g, 0, B.aisle.x0, B.aisle.x1, zn, zb, '#525258');
    for (var rx = -1.68; rx <= 1.7; rx += 0.12) pline(g, pj(rx, 0, 2.6), pj(rx, 0, zb), '#3a3a3e');
    // paredes laterales: zócalo con ribete rojo, franja de ventanas, cielo raso
    [B.xl, B.xr].forEach(function (x, side) {
      wallX(g, x, 0, WY0, zn, zb, '#7c6c5c');
      wallX(g, x, WY0 - 0.06, WY0, zn, zb, '#a83a34');
      wallX(g, x, 0.25, 0.3, zn, zb, '#6a5c4e');
      wallX(g, x, WY1, B.top, zn, zb, '#c8c0a0');
      wallX(g, x, WY0, WY1, zn, zb, GLASS);
      [2.6, 3.65, 4.6, 5.55, 6.25, 7.0].forEach(function (pz) { wallX(g, x, WY0, WY1, pz - 0.06, pz + 0.06, '#b8b090'); });
      wallX(g, x, WY0, WY0 + 0.03, zn, zb, '#5a5a5e'); wallX(g, x, WY1 - 0.03, WY1, zn, zb, '#5a5a5e');
      if (side === 1) {   // la puerta corrediza (por ahí salta Don Lucho)
        wallX(g, x - 0.01, 0, WY0, 3.65, 4.6, '#6a6a70'); wallX(g, x - 0.01, WY1, 1.9, 3.65, 4.6, '#6a6a70');
        wallX(g, x - 0.01, 0.6, 0.68, 4.35, 4.48, '#c8c8c8'); wallX(g, x - 0.01, 1.9, 1.95, 3.6, 4.65, '#3a3a3e');
      }
    });
    // stickers de combi (sin marcas)
    wallX(g, B.xl, 0.55, 0.75, 3.0, 3.5, '#c23a3a'); wallX(g, B.xl, 0.62, 0.66, 3.05, 3.45, '#f0e8d0');
    wallX(g, B.xl, 1.74, 1.9, 4.8, 5.3, '#2a6a9a'); wallX(g, B.xl, 1.8, 1.83, 4.85, 5.15, '#ffe500');
    wallX(g, B.xr, 1.74, 1.92, 5.0, 5.3, '#e86aa0'); wallX(g, B.xr, 0.5, 0.7, 2.8, 3.3, '#ffe500'); wallX(g, B.xr, 0.57, 0.61, 2.85, 3.2, '#c23a3a');
    // pared del fondo con la puerta trasera y sus ventanas
    faceZ(g, zb, B.xl, B.xr, 0, WY0, '#7c6c5c'); faceZ(g, zb, B.xl, B.xr, WY0 - 0.06, WY0, '#a83a34');
    faceZ(g, zb, B.xl, B.xr, WY1, B.top, '#c8c0a0');
    faceZ(g, zb, B.xl, -1.6, WY0, WY1, '#b8b090'); faceZ(g, zb, -0.47, -0.35, WY0, WY1, '#b8b090'); faceZ(g, zb, 0.35, 0.47, WY0, WY1, '#b8b090'); faceZ(g, zb, 1.6, B.xr, WY0, WY1, '#b8b090');
    faceZ(g, zb, -1.6, -0.47, WY0, WY1, GLASS); faceZ(g, zb, 0.47, 1.6, WY0, WY1, GLASS);
    var D = B.door;
    faceZ(g, zb - 0.01, D.x0, D.x1, 0, WY0, '#6a6a70'); faceZ(g, zb - 0.01, D.x0, D.x1, WY1, 1.85, '#6a6a70');
    faceZ(g, zb - 0.01, D.x0, D.x0 + 0.07, WY0, WY1, '#6a6a70'); faceZ(g, zb - 0.01, D.x1 - 0.07, D.x1, WY0, WY1, '#6a6a70');
    faceZ(g, zb - 0.01, D.x0 + 0.07, D.x1 - 0.07, WY0, WY1, GLASS);
    faceZ(g, zb - 0.01, D.x1 - 0.14, D.x1 - 0.08, 0.78, 0.84, '#c8c8c8');
    faceZ(g, zb - 0.01, -0.3, 0.3, 1.88, 1.95, '#c23a3a');   // letrero rojo sobre la puerta
    // pasamanos del techo con sus agarraderas rosadas
    [-0.5, 0.5].forEach(function (x) {
      wq(g, [[x - 0.02, 1.9, zn], [x + 0.02, 1.9, zn], [x + 0.02, 1.9, zb], [x - 0.02, 1.9, zb]], '#a8a8a8');
      pline(g, pj(x, 1.9, zn), pj(x, 1.9, zb), '#b8b8b8');
      for (var hz = 2.6; hz < zb - 0.2; hz += 0.75) { pline(g, pj(x, 1.9, hz), pj(x, 1.76, hz), '#c23a74'); faceZ(g, hz, x - 0.05, x + 0.05, 1.7, 1.76, '#c23a74'); }
    });
    return (bgCache = c);
  }

  // la calle que pasa por las ventanas: la combi avanza hacia la cámara, así que todo se aleja hacia el fondo
  var CITY = null;
  function city() {
    if (CITY) return CITY;
    var cols = ['#b09a7a', '#8a8e8e', '#c2a88a', '#9a8a8a', '#a8a492', '#7e8a8a', '#b88a74'], z = 0, i = 0, out = [];
    [-1, 1].forEach(function (side) {
      z = side * 3;
      for (i = 0; i < 14; i++) { var len = 3 + (i * 37 % 5), h = 3 + (i * 53 % 7); out.push({ side: side, o: z, len: len, h: h, col: cols[(i + (side > 0 ? 3 : 0)) % cols.length] }); z += len + 1 + (i % 3); }
    });
    return (CITY = out);
  }
  function street(g, t) {
    var LOOP = 64, SPD = 9;
    g.fillStyle = '#a2a6a7'; g.fillRect(0, 0, 480, 270);                       // cielo panza de burro
    g.fillStyle = '#6e6e6a'; g.fillRect(0, CAM.VY, 480, 270 - CAM.VY);          // pista
    flatY(g, -0.15, -40, -2.5, 2, 90, '#a49e92'); flatY(g, -0.15, 2.5, 40, 2, 90, '#a49e92');   // veredas
    var items = city().map(function (b) { return { b: b, z: ((b.o + t * SPD) % LOOP + LOOP) % LOOP + 2 }; }).sort(function (a, b) { return b.z - a.z; });
    items.forEach(function (it) {
      var b = it.b, x = b.side * 3.6;
      wallX(g, x, -0.3, b.h, it.z, it.z + b.len, b.col);
      wallX(g, x, b.h - 0.4, b.h, it.z, it.z + b.len, '#6a6e70');
      wallX(g, x, -0.3, 2.4, it.z + 0.3, it.z + b.len - 0.3, '#4e4a48');                                              // la tienda de abajo, con la reja
      wallX(g, x, 2.0, 2.4, it.z + 0.3, it.z + b.len - 0.3, ['#c23a3a', '#2a6a9a', '#d8b84a'][(b.len + b.h) % 3]);   // su letrero
      for (var wy = 3.2; wy < b.h - 0.8; wy += 1.5) wallX(g, x, wy, wy + 0.7, it.z + 0.4, it.z + b.len - 0.4, 'rgba(50,56,60,0.6)');
      faceZ(g, it.z, b.side < 0 ? -6 : x, b.side < 0 ? x : 6, -0.3, b.h, b.col);     // la cara que mira a la combi
    });
    for (var k = 0; k < 6; k++) {   // postes y líneas de la pista que se alejan
      var pz = ((k * 11 + t * SPD) % LOOP + LOOP) % LOOP + 2;
      wallX(g, -2.7, -0.3, 6.5, pz, pz + 0.18, '#4a4a4e'); wallX(g, 2.7, -0.3, 6.5, pz + 5, pz + 5.18, '#4a4a4e');
      flatY(g, -0.3, 1.0, 1.12, pz, pz + 2.2, '#d8d4c0');
    }
  }

  // una fila de asientos (2 + 1) con sus pasajeros sentados: espaldar → cojín → torso → frente del cojín → piernas
  function seatBacks(g, zr) {
    BUS.benches.forEach(function (s) {
      faceZ(g, zr + 0.22, s[0], s[1], 0.45, 1.05, '#6a2a2a'); faceZ(g, zr + 0.22, s[0], s[1], 0.96, 1.05, '#8a3a34');
      faceZ(g, zr + 0.22, (s[0] + s[1]) / 2 - 0.01, (s[0] + s[1]) / 2 + 0.01, 0.5, 0.96, '#4a1c1e');   // costura entre los dos puestos
      faceZ(g, zr + 0.22, s[0] + 0.05, s[1] - 0.05, 1.05, 1.1, '#b8b8b8');   // tubo cromado del espaldar
      flatY(g, 0.45, s[0], s[1], zr - 0.2, zr + 0.22, '#9a443c');
    });
  }
  function seatFronts(g, zr) {
    BUS.benches.forEach(function (s) { faceZ(g, zr - 0.2, s[0], s[1], 0.26, 0.45, '#5a2224'); faceZ(g, zr - 0.2, s[0] + 0.06, s[1] - 0.06, 0.04, 0.26, '#2e2c30'); });
  }
  function seated(g, q, i) {
    var A = ACH.sprites.gb, c = A.pasajero(q.kind, Math.floor(P.t * 1.3 + i), false), s = sc(q.z), a = pj(q.x, 0.45, q.z), ROWS = 18;
    if (!c) return;
    var w = c.width * s, x = Math.round((a[0] - c.ax * s) * 2) / 2, y = Math.round((a[1] - ROWS * s) * 2) / 2;
    g.drawImage(c, 0, 0, c.width, ROWS, x, y, w, ROWS * s);   // solo cabeza y torso: la cintura queda en el cojín
  }
  function legs(g, q) {
    var pants = q.kind === 'senora' ? '#5a4a5a' : '#3a3a44';
    flatY(g, 0.45, q.x - 0.2, q.x + 0.2, q.z - 0.36, q.z - 0.18, pants);                                    // muslos (de frente, escorzados)
    faceZ(g, q.z - 0.36, q.x - 0.19, q.x - 0.03, 0.05, 0.45, pants); faceZ(g, q.z - 0.36, q.x + 0.03, q.x + 0.19, 0.05, 0.45, pants);
    faceZ(g, q.z - 0.4, q.x - 0.21, q.x - 0.02, 0, 0.06, '#2a2428'); faceZ(g, q.z - 0.4, q.x + 0.02, q.x + 0.21, 0, 0.06, '#2a2428');
    if (q.kind === 'senora') { faceZ(g, q.z - 0.42, q.x + 0.12, q.x + 0.4, 0, 0.3, '#3a7a6a'); faceZ(g, q.z - 0.42, q.x + 0.15, q.x + 0.37, 0.24, 0.27, '#2a5a4a'); }   // la bolsa del mercado
  }

  /* ---------------- La escena ---------------- */
  function newScene() {
    var V = { w: 480, h: 270 }, R = BUS.rows, S = BUS.seats;
    var pax = [{ kind: 'celular', x: S[1], z: R[0] }, { kind: 'duerme', x: S[0], z: R[0] },
      { kind: 'audifonos', x: S[3], z: R[1] }, { kind: 'tose', x: S[2], z: R[2] }, { kind: 'senora', x: S[2], z: R[0] }];   // «al fondo hay sitio»
    return { V: V, bg: interior(), t: 0, phase: 'abre', shake: 0, flash: 0, hint: '', hintKey: '',
      p: { x: 0, z: 4.45, dir: 'up', atkT: -1, atkCD: 0, hp: 100, hurtT: 0, walkT: 0, run: false },
      tit: { state: 'hombro', x: 0, y: 0, t: 0, target: null, cd: 0 },
      pax: pax, zs: [], lucho: { x: 1.5, z: 4.3, gone: false }, notes: [], skippable: seen(), done: false, learned: {} };
  }
  function play(onDone) {
    if (P) return false;
    if (!ACH.sprites || !ACH.sprites.gb || !build()) return false;
    var G = ACH.G;
    if (G) { G.state = 'cine'; try { ACH.hud.setState('cine'); } catch (e) { /* nada */ } }
    P = newScene(); P.onDone = onDone;
    cvs.style.display = 'block';
    try { if (ACH.film && ACH.film.ok && ACH.film.ok() && ACH.film.open(document.getElementById('stage'), cvs)) ACH.film.prepara('prologo', P); } catch (e) { console.warn('[ACHORADO] prologo 3D', e); }
    skipBtn.style.display = P.skippable ? 'block' : 'none';
    prevDown = {}; lastT = 0;
    if (!raf) raf = requestAnimationFrame(loop);
    intro();
    return true;
  }
  function intro() {
    P.phase = 'canta';
    dlg([L('alexander', 'habla', 'Buenas tardes, señores pasajeros. Disculpen la molestia...'),
      L('alexander', 'feliz', 'Les voy a cantar una cancioncita, con todo el corazón.'),
      L('titina', 'feliz', '¡Grrú!')], function () {
      P.singT = 3.2; sfx('hab.alivio');
      P.after = function () {
        P.p.dir = 'up';
        dlg([L(null, 'habla', 'Celular. Sueño. Audífonos. Nadie levanta la mirada.'),
          L('alexander', 'picaro', 'Gracias, gracias... ¿una monedita? Lo que sea su voluntad.'),
          L(null, 'habla', 'En la lata cae: un botón, un caramelo de limón y una pelusa. Titina se come la pelusa.'),
          L('titina', 'molesta', '¡Grrú!'),
          L(null, 'habla', 'Al fondo, un señor tose... y tose... y deja de toser.'),
          L('luchovivo', 'molesta', '¡Baja, baja, aquí no se canta! ¡AL FONDO HAY SITIO!'),
          L('alexander', 'sorpresa', 'Oiga, Don Lucho... el señor de atrás se está parando raro.')], function () { turn(3); P.phase = 'golpe'; hint('ESPACIO', 'guitarrazo: pégale al pasajero', 'GUITARRAZO', 'pégale al pasajero'); });
      };
    });
  }
  function turn(i) {   // se para del asiento y sale al pasillo
    var q = P.pax[i]; if (!q || q.z === undefined || q.zombi) return;
    q.zombi = true;
    var A = BUS.aisle, x = q.x < A.x0 ? A.x0 + 0.08 : q.x > A.x1 ? A.x1 - 0.08 : q.x;
    P.zs.push({ x: x, z: q.z, hp: 2, kind: q.kind, stun: 0.5, kbx: 0, kbz: 0, hurtT: 0, atkCD: 1, t: Math.random() * 2, spd: 0.6 });
    sfx('zombie.alert', {});
  }
  function hint(key, txt, tKey, tTxt) {   // v0.13 verificación: en táctil, el nombre del botón en vez de la tecla
    var tc = !!(tKey && document.body && document.body.classList.contains('touch'));
    P.hintKey = tc ? tKey : key; P.hint = tc ? tTxt : txt;
  }

  /* ---------------- Paso ---------------- */
  function edge(c) { var d = down(c), was = !!prevDown[c]; return d && !was; }
  function step(dt) {
    var real = dt; if (P.phase === 'remate') dt *= 0.3;   // cámara lenta en el remate
    P.t += dt;
    if (P.shake > 0) P.shake -= dt;
    if (P.flash > 0) P.flash -= dt;
    if (P.singT > 0) {
      P.singT -= dt;
      P.p.dir = ['up', 'left', 'up', 'right'][Math.floor(P.singT / 0.55) % 4];   // se voltea a cantarle a cada fila
      if (Math.random() < dt * 10) { var h = pj(P.p.x + (Math.random() * 0.3 - 0.15), 1.85, P.p.z); P.notes.push({ x: h[0], y: h[1], t: 0, c: ['#ff2e88', '#ffe500', '#1fe07a'][Math.floor(Math.random() * 3)] }); }
      if (P.singT <= 0 && P.after) { var a = P.after; P.after = null; a(); }
    }
    P.notes.forEach(function (n) { n.t += dt; n.y -= 26 * dt; }); P.notes = P.notes.filter(function (n) { return n.t < 1.2; });
    var playing = (P.phase === 'golpe' || P.phase === 'pelea') && !dlgOn();
    if (playing) control(dt);
    zombies(dt, playing);
    titina(dt);
    if (P.phase === 'golpe' && P.zs.length && P.zs.every(dead)) {
      P.phase = 'pausa';
      dlg([L('alexander', 'sorpresa', '¡Por fin alguien reacciona a mi música!'),
        L('alexander', 'miedo', 'Ay, no... ¡los otros también!')], function () { P.pax.forEach(function (q, i) { turn(i); }); P.phase = 'pelea'; hint('SHIFT', 'corre · Q: Titina los distrae · ESPACIO: guitarrazo', 'JOYSTICK A FONDO', 'corre · TITINA los distrae'); });
    }
    if (P.phase === 'pelea' && P.zs.every(dead)) {   // el remate: cámara lenta y Alexander le da un rasgueo triunfal
      P.phase = 'remate'; P.remT = 0; P.hint = ''; P.flash = 0.25; P.p.dir = 'down'; P.p.atkT = -1;
      for (var bn = 0; bn < 14; bn++) { var hn = pj(P.p.x + (Math.random() * 0.8 - 0.4), 1.3 + Math.random() * 0.8, P.p.z); P.notes.push({ x: hn[0], y: hn[1], t: -Math.random() * 0.4, c: ['#ff2e88', '#ffe500', '#1fe07a'][bn % 3] }); }
      sfx('hab.alivio');
    }
    if (P.phase === 'remate' && (P.remT += real) > 1.3) {
      P.phase = 'pausa'; P.shake = 0.6; sfx('gb.bocina', {});
      dlg([L(null, 'habla', 'La combi da un bandazo. Adelante, el chofer gruñe... y no suelta el acelerador.'),
        L('luchovivo', 'sorpresa', '¡El chofer también! ¡Yo me bajo aquí nomás!'),
        L(null, 'habla', 'Don Lucho salta por la puerta de adelante.'),
        L('alexander', 'miedo', '¡Detrás de él! ¡Agárrate, Titina!')], function () { P.lucho.gone = true; P.phase = 'huida'; P.huT = 0; P.p.dir = 'up'; P.tit.state = 'hombro'; P.tit.target = null; P.shake = 0.3; });
    }
    if (P.phase === 'huida') escape(dt);
    if (P.phase === 'choque') { P.crashT += dt; if (P.crashT > 1.6) finish(); }
    ['Space', 'KeyE', 'KeyQ'].forEach(function (c) { prevDown[c] = down(c); });
  }
  function dead(z) { return z.hp <= 0; }
  function control(dt) {
    var p = P.p, I = ACH.input, a = I && I.axis ? I.axis() : { x: 0, y: 0 };
    p.run = down('ShiftLeft') || down('ShiftRight');
    if (p.run && (a.x || a.y)) P.learned.run = true;
    var sp = (p.run ? 2.6 : 1.6 * (I.analog && I.analog() ? Math.min(1, Math.sqrt(a.x * a.x + a.y * a.y)) : 1)) * (p.atkT >= 0 ? 0.4 : 1);   // m/s; v0.17: joystick analógico
    if (a.x || a.y) {
      var l = Math.sqrt(a.x * a.x + a.y * a.y) || 1;
      move(p, p.x + a.x / l * sp * dt, p.z - a.y / l * sp * dt);   // arriba en pantalla = hacia el fondo
      p.dir = Math.abs(a.x) >= Math.abs(a.y) ? (a.x < 0 ? 'left' : 'right') : (a.y < 0 ? 'up' : 'down');
      p.walkT += dt;
    }
    if (p.atkCD > 0) p.atkCD -= dt;
    if (p.atkT >= 0) { p.atkT += dt; if (p.atkT > 0.27) p.atkT = -1; }
    if (edge('Space') && p.atkCD <= 0) {
      p.atkT = 0; p.atkCD = 0.36; sfx('guitar.swing', {}); P.learned.atk = true;
      var fx = p.dir === 'left' ? -1 : p.dir === 'right' ? 1 : 0, fz = p.dir === 'up' ? 1 : p.dir === 'down' ? -1 : 0;
      P.zs.forEach(function (z) {
        if (dead(z)) return;
        var dx = z.x - p.x, dz = z.z - p.z, d = Math.sqrt(dx * dx + dz * dz) || 0.01;
        if (d < 0.8 && (dx * fx + dz * fz) > -0.15) {
          z.hp -= 1; z.hurtT = 0.2; z.kbx = dx / d * 2.2; z.kbz = dz / d * 2.2; z.stun = Math.max(z.stun, 0.35); sfx(z.hp <= 0 ? 'hit.generic' : 'stone.hit.zombie', {});
          P.shake = 0.12;
        }
      });
    }
    if (edge('KeyQ') && P.tit.state === 'hombro' && P.tit.cd <= 0) {
      var best = null, bd = 1e9;
      P.zs.forEach(function (z) { if (dead(z)) return; var d = Math.abs(z.x - p.x) + Math.abs(z.z - p.z); if (d < bd) { bd = d; best = z; } });
      if (best) { var s0 = pj(p.x + 0.12, 1.5, p.z); P.tit.state = 'vuela'; P.tit.target = best; P.tit.x = s0[0]; P.tit.y = s0[1]; P.tit.t = 0; sfx('titina.launch', {}); P.learned.q = true; }
    }
    if (p.hurtT > 0) p.hurtT -= dt;
  }
  function zombies(dt, active) {
    var p = P.p;
    P.zs.forEach(function (z) {
      z.t += dt; if (z.hurtT > 0) z.hurtT -= dt;
      if (dead(z)) return;
      if (z.kbx || z.kbz) { move(z, z.x + z.kbx * dt, z.z + z.kbz * dt); var k = Math.exp(-10 * dt); z.kbx *= k; z.kbz *= k; if (Math.abs(z.kbx) + Math.abs(z.kbz) < 0.05) z.kbx = z.kbz = 0; }
      if (z.stun > 0) { z.stun -= dt; return; }
      if (!active) return;
      var dx = p.x - z.x, dz = p.z - z.z, d = Math.sqrt(dx * dx + dz * dz) || 1, sx = 0, sz = 0;
      P.zs.forEach(function (o) { if (o === z || dead(o)) return; var ex = z.x - o.x, ez = z.z - o.z, e = Math.sqrt(ex * ex + ez * ez); if (e < 0.4 && e > 0.001) { sx += ex / e * 0.4; sz += ez / e * 0.4; } });   // no se apilan en el pasillo
      if (d > 0.42) move(z, z.x + (dx / d * z.spd + sx) * dt, z.z + (dz / d * z.spd + sz) * dt);
      else { z.atkCD -= dt; if (z.atkCD <= 0) { z.atkCD = 1.4; p.hp = Math.max(25, p.hp - 8); p.hurtT = 0.4; P.flash = 0.15; sfx('zombie.bite', {}); sfx('player.hurt', {}); } }
    });
  }
  function titina(dt) {   // vuela en coordenadas de pantalla (sigue la cabeza del zombi, vuelve al hombro)
    var T = P.tit, p = P.p;
    if (T.cd > 0) T.cd -= dt;
    if (T.state === 'vuela') {
      var z = T.target; T.t += dt;
      if (!z || dead(z)) { T.state = 'vuelve'; return; }
      var h = pj(z.x, 1.95, z.z), dx = h[0] - T.x, dy = h[1] - T.y, d = Math.sqrt(dx * dx + dy * dy) || 1;
      if (d < 5) { z.stun = 2.5; T.state = 'picotea'; T.t = 0; sfx('titina.coo', {}); }
      else { T.x += dx / d * 220 * dt; T.y += dy / d * 220 * dt; }
    } else if (T.state === 'picotea') {
      T.t += dt; if (T.target) { var hh = pj(T.target.x, 1.95, T.target.z); T.x = hh[0] + Math.sin(T.t * 20) * 4; T.y = hh[1]; }
      if (T.t > 1.4) T.state = 'vuelve';
    } else if (T.state === 'vuelve') {
      var s = pj(p.x + 0.12, 1.5, p.z), ex = s[0] - T.x, ey = s[1] - T.y, e = Math.sqrt(ex * ex + ey * ey) || 1;
      if (e < 6) { T.state = 'hombro'; T.cd = 1.5; sfx('titina.return', {}); }
      else { T.x += ex / e * 240 * dt; T.y += ey / e * 240 * dt; }
    }
  }
  // la huida automática: corre a la puerta corrediza (la de Don Lucho), la abre de un jalón y salta a la pista en cámara lenta
  var SD = { x: 1.8, z0: 3.65, z1: 4.6, top: 1.9 };   // la puerta corrediza, en la pared derecha
  function escape(dt) {
    var p = P.p;
    P.huT += dt;
    if (!P.doorOpen) {
      var tx = 1.5, tz = 4.35, dx = tx - p.x, dz = tz - p.z, d = Math.sqrt(dx * dx + dz * dz);
      if (d > 0.05 && P.huT < 3) { var sp = Math.min(d, 3 * dt); move(p, p.x + dx / d * sp, p.z + dz / d * sp); p.walkT += dt * 1.5; p.dir = Math.abs(dx) >= Math.abs(dz) ? (dx > 0 ? 'right' : 'left') : (dz > 0 ? 'up' : 'down'); }
      else { P.doorOpen = true; P.doorT = 0; P.jumpT = 0; p.dir = 'right'; P.shake = 0.3; sfx('gb.bocina', {}); }
      return;
    }
    P.doorT += dt; P.jumpT += dt;
    if (P.jumpT > 0.45) {   // salta: un arco hacia afuera, lento al principio (el «momento»), y desaparece en la luz
      var k = Math.min(1, (P.jumpT - 0.45) / 1.1), e = k < 0.5 ? k * k * 2 * 0.6 : 0.3 + (k - 0.5) * 1.4;
      if (!P.jumped) { P.jumped = true; p.atkT = 0; sfx('guitar.swing', {}); sfx('titina.launch', {}); }
      p.x = 1.5 + e * 1.8; p.h = Math.sin(Math.min(1, k * 1.2) * Math.PI) * 0.7;
      if (k >= 1 && P.phase === 'huida') crash();
    }
  }
  function sideDoor(g) {   // la puerta abierta: la hoja corrida hacia atrás y afuera la pista que pasa volando
    var o = Math.min(1, P.doorT / 0.3), zA = SD.z0 + (SD.z1 - SD.z0) * (1 - o), x = SD.x - 0.01;
    wallX(g, x, -0.2, SD.top, zA, SD.z1, '#a2a6a7');
    wallX(g, x, -0.2, 0.55, zA, SD.z1, '#a49e92');
    for (var i = 0; i < 7; i++) { var y = 0.7 + ((i * 0.37) % 1.1), zz = zA + ((i * 0.29 + P.t * 4.5) % 1) * (SD.z1 - zA); wallX(g, x, y, y + 0.03, zz, Math.min(SD.z1, zz + 0.25), '#e8e8e0'); }   // rayas de velocidad
    wallX(g, x, 0.2, 0.32, zA, SD.z1, '#c8b84a');                              // el sardinel amarillo
    wallX(g, x + 0.02, 0, SD.top, SD.z1, SD.z1 + 0.95 * o, '#6a6a70');          // la hoja, corrida
  }
  function crash() {
    P.phase = 'choque'; P.crashT = 0; P.shake = 1.2; P.flash = 0.5; P.hint = '';
    sfx('gb.choque', {}); sfx('vehicle.fall', {}); sfx('glass.crunch', {});
  }
  function finish() {
    if (!P || P.done) return;
    P.done = true; markSeen();
    var cb = P.onDone;
    close();
    if (cb) { try { cb(); } catch (e) { console.warn('[ACHORADO] prologo.onDone', e); } }
  }
  function skip() { if (!P || !P.skippable) return; try { if (dlgOn()) ACH.dialogo.close(); } catch (e) { /* nada */ } finish(); }
  function close() {
    P = null;
    try { if (ACH.film) ACH.film.close(); } catch (e) { /* nada */ }
    if (cvs) cvs.style.display = 'none';
    if (skipBtn) skipBtn.style.display = 'none';
    if (raf) { cancelAnimationFrame(raf); raf = 0; }
    try { if (ACH.input && ACH.input.reset) ACH.input.reset(); } catch (e) { /* nada */ }
  }

  /* ---------------- Dibujo ---------------- */
  function blit(c, x, y, s, flip) {   // sprite escalado por la profundidad, anclado en los pies
    if (!c) return;
    var ax = c.ax === undefined ? c.width >> 1 : c.ax, ay = c.ay === undefined ? c.height - 1 : c.ay, w = c.width * s, h = c.height * s;
    x = Math.round(x * 2) / 2; y = Math.round(y * 2) / 2;
    if (!flip) { ctx.drawImage(c, x - ax * s, y - ay * s, w, h); return; }
    ctx.save(); ctx.translate(x, y); ctx.scale(-1, 1); ctx.drawImage(c, -ax * s, -ay * s, w, h); ctx.restore();
  }
  function at(o) { return pj(o.x, 0, o.z); }
  function draw() {
    var V = P.V, g = ctx, A = ACH.sprites.gb, sh = P.shake > 0 ? Math.round((Math.random() * 2 - 1) * 3 * Math.min(1, P.shake * 2)) : 0;
    g.setTransform(2, 0, 0, 2, 0, 0); g.imageSmoothingEnabled = false;
    g.save(); g.translate(sh, (P.shake > 0 ? Math.round((Math.random() * 2 - 1) * 2) : 0) + (Math.sin(P.t * 9) > 0.92 ? 1 : 0));   // + el traqueteo de la pista
    var D3 = !!(ACH.film && ACH.film.isOpen && ACH.film.isOpen() && ACH.film.rueda('prologo', { P: P }, P.t));   // en 3D (PELICULAS.md): aquí solo quedan las notas y las pistas
    if (D3) { g.save(); g.setTransform(2, 0, 0, 2, 0, 0); g.clearRect(0, 0, V.w, V.h); g.restore(); }
    else { street(g, P.t); if (!P.bg) P.bg = interior(); g.drawImage(P.bg, 0, 0); }
    if (P.doorOpen && !D3) sideDoor(g);
    var list = [];
    BUS.rows.forEach(function (zr) {
      list.push({ z: zr + 0.22, f: function () { seatBacks(g, zr); } });
      list.push({ z: zr, f: function () { P.pax.forEach(function (q, i) { if (q.z === zr && !q.zombi) seated(g, q, i); }); } });
      list.push({ z: zr - 0.2, f: function () {
        seatFronts(g, zr);
        P.pax.forEach(function (q) { if (q.z === zr && !q.zombi) legs(g, q); });
      } });
    });
    P.zs.forEach(function (z) {
      list.push({ z: z.z, f: function () {
        var q = at(z), s = sc(z.z);
        if (dead(z)) { g.globalAlpha = 0.85; var dz = fr(dig('zombie.caminante.dead'), 0); if (dz) blit(dz, q[0], q[1], s, false); else blit(A.pasajero(z.kind, 0, true), q[0], q[1], s, false); g.globalAlpha = 1; return; }
        var c = A.pasajero(z.kind, Math.floor(z.t * 3), true);
        blit(c, q[0], q[1], s, P.p.x < z.x);
        if (z.hurtT > 0) { g.globalCompositeOperation = 'lighter'; g.globalAlpha = 0.6; blit(c, q[0], q[1], s, P.p.x < z.x); g.globalAlpha = 1; g.globalCompositeOperation = 'source-over'; }
        if (z.stun > 0.4) { var hs = pj(z.x, 2.0, z.z); g.fillStyle = '#ffe500'; g.fillRect(Math.round(hs[0] - 5 + Math.sin(P.t * 8) * 6), Math.round(hs[1]), 3, 3); }
      } });
    });
    if (!P.lucho.gone) list.push({ z: P.lucho.z, f: function () { var q = at(P.lucho); blit(A.pasajero('lucho', Math.floor(P.t * 2), false), q[0], q[1], sc(P.lucho.z), true); } });
    var p = P.p;
    list.push({ z: p.z, f: function () {
      var set = P.tit.state === 'hombro' ? 'bird' : 'nobird', c, q = pj(p.x, p.h || 0, p.z);
      if (p.atkT >= 0) c = fr(dig('alex.' + set + '.attack.' + p.dir), Math.min(2, Math.floor(p.atkT / 0.09)));
      else if (P.singT > 0 || P.phase === 'canta' || P.phase === 'remate' || P.phase === 'pausa') c = fr(dig('alex.' + set + '.idle.' + p.dir), 0);
      else c = fr(dig('alex.' + set + '.walk.' + p.dir), Math.floor(p.walkT * 8));
      if (!c) c = fr(dig('alex.bird.idle.right'), 0);
      if (p.hurtT > 0 && Math.floor(p.hurtT * 20) % 2 === 0) g.globalAlpha = 0.45;
      var out = p.x > SD.x - 0.3;   // saltando por la puerta: lo que ya pasó la pared solo se ve por el hueco
      if (out) {
        var c0 = pj(SD.x, -0.2, SD.z0), c1 = pj(SD.x, SD.top, SD.z0), c2 = pj(SD.x, SD.top, SD.z1), c3 = pj(SD.x, -0.2, SD.z1), wx = pj(SD.x, 0, p.z)[0];
        g.save(); g.beginPath(); g.rect(-10, -10, wx + 10, 290);                                   // lo que sigue dentro de la combi
        g.moveTo(c3[0], c3[1]); g.lineTo(c2[0], c2[1]); g.lineTo(c1[0], c1[1]); g.lineTo(c0[0], c0[1]); g.closePath();   // + el hueco de la puerta (mismo sentido: unión)
        g.clip();
      }
      blit(c, q[0], q[1], sc(p.z), false); g.globalAlpha = 1;
      if (out) g.restore();
    } });
    if (!D3) list.sort(function (a, b) { return b.z - a.z; }).forEach(function (o) { o.f(); });
    if (!D3 && P.tit.state !== 'hombro') { var tf = fr(dig('titina.fly'), Math.floor(P.t * 10)); if (tf) blit(tf, P.tit.x, P.tit.y, 2.5, false); }
    P.notes.forEach(function (n) { if (n.t < 0) return; g.globalAlpha = Math.max(0, 1 - n.t / 1.2); g.fillStyle = n.c; var x = Math.round(n.x), y = Math.round(n.y); g.fillRect(x, y, 4, 3); g.fillRect(x + 3, y - 8, 1, 9); g.fillRect(x + 3, y - 8, 4, 2); g.globalAlpha = 1; });
    g.restore();
    if (P.flash > 0) { g.fillStyle = 'rgba(255,255,255,' + Math.min(0.8, P.flash * 2) + ')'; g.fillRect(0, 0, V.w, V.h); }
    if (P.phase === 'choque') { g.fillStyle = 'rgba(19,16,21,' + Math.min(1, P.crashT / 1.2) + ')'; g.fillRect(0, 0, V.w, V.h); }
    // pista del tutorial
    if (P.hint && !dlgOn()) {
      g.font = '8px Silkscreen, monospace'; g.textAlign = 'center'; g.textBaseline = 'middle';
      var s = P.hint, kw = Math.ceil(g.measureText(P.hintKey).width) + 8, tw = Math.ceil(g.measureText(s).width), w = kw + tw + 14, x0 = Math.round(V.w / 2 - w / 2), y = 14;
      g.fillStyle = 'rgba(19,16,21,0.88)'; g.fillRect(x0, y - 8, w, 16);
      g.fillStyle = '#ffe500'; g.fillRect(x0 + 4, y - 6, kw, 12); g.fillStyle = '#131015'; g.fillText(P.hintKey, x0 + 4 + kw / 2, y + 0.5);
      g.fillStyle = '#f3efe2'; g.fillText(s, x0 + kw + 10 + tw / 2, y + 0.5);
    }
  }
  function loop(ts) {
    raf = 0;
    if (!P) return;
    var t = ts / 1000, dt = lastT ? Math.min(0.05, t - lastT) : 1 / 60; lastT = t;
    try { step(dt); if (P) draw(); } catch (e) { console.warn('[ACHORADO] prologo', e); finish(); return; }
    if (P) raf = requestAnimationFrame(loop);
  }

  ACH.prologo = { play: play, active: function () { return !!P; }, phase: function () { return P ? P.phase : null; },
    canOpen: function () { return false; },   // v0.16: ya no hay que abrir la puerta (la huida es automática); se queda para tactil.js
    seen: seen, skip: skip, KEY: KEY };
  ACH.debug = ACH.debug || {};
  ACH.debug.prologo = function () { return play(function () { if (ACH.game && ACH.game.startIntro) ACH.game.startIntro('gambetta'); }); };
  ACH.debug.prologo.info = function () { return P ? { phase: P.phase, zs: P.zs.map(function (z) { return { x: Math.round(z.x * 100), z: Math.round(z.z * 100), hp: z.hp }; }), p: { x: Math.round(P.p.x * 100), z: Math.round(P.p.z * 100), hp: P.p.hp }, tit: P.tit.state, learned: P.learned } : null; };
  ACH.debug.prologo.skip = function () { if (P) { P.skippable = true; skip(); } return !P; };
  ACH.debug.prologo.step = function (n) { for (var i = 0; i < (n || 1) && P; i++) step(1 / 60); return ACH.debug.prologo.info(); };
})();
