/* ACHORADO — js/engine/vehiculos3d.js → ACH.vehiculos3d: VEHÍCULOS MODELADOS (VEHICULOS.md)
   Antes las vistas 3D inflaban el sprite del carro y salía un globo derretido. Aquí cada vehículo se arma pieza por pieza con las
   proporciones de verdad (sedán, tico, combi, cúster, mototaxi, tráiler): carrocería por estaciones con cantos vivos, parabrisas
   inclinado, lunas, guardafangos, parachoques, faros, placa, espejos, parrilla con carga, asientos, y la pintura hecha en un lienzo
   (franja y letras de la ruta, puertas, óxido, polvo). El sprite solo dice el largo, el color y hacia dónde mira.
   Ejes: x = largo (frente en +x), y = ancho, z = alto; 1 unidad = 1 px de mundo. El resultado es una malla de iso3d.js (13 floats por
   vértice) con un solo hueso; la usan la vista 3D y la primera persona.
   API: model(pr, s, gen) → malla | null · P.on · stats() */
(function () {
  'use strict';
  var ACH = window.ACH = window.ACH || {};
  var P = { on: true, tex: 1024 }, STATS = { built: 0, ms: 0, fails: 0 };
  var PAINT = -1.0, GLASS = -1.2, RUB = -0.4, METAL = -0.5, PLAIN = 0;
  var small = false; try { small = window.matchMedia && window.matchMedia('(pointer: coarse)').matches; } catch (e) { /* nada */ }

  function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
  function rng(s) { s = (s | 0) || 1; return function () { s = (s * 16807) % 2147483647; if (s < 0) s += 2147483647; return s / 2147483647; }; }
  function css(c, k, a) { k = k === undefined ? 1 : k; return 'rgba(' + Math.round(clamp(c[0] * k, 0, 255)) + ',' + Math.round(clamp(c[1] * k, 0, 255)) + ',' + Math.round(clamp(c[2] * k, 0, 255)) + ',' + (a === undefined ? 1 : a) + ')'; }
  function lum(c) { return 0.3 * c[0] + 0.59 * c[1] + 0.11 * c[2]; }
  function f01(c, k) { k = (k || 1) / 255; return [Math.min(1, c[0] * k), Math.min(1, c[1] * k), Math.min(1, c[2] * k)]; }

  /* ---------------- El sprite: largo y colores ---------------- */
  function read(s) {
    var w = s.width, h = s.height, d; try { d = s.getContext('2d').getImageData(0, 0, w, h).data; } catch (e) { return null; }
    var x0 = w, x1 = -1, y0 = h, y1 = -1, x, y, i;
    for (y = 0; y < h; y++) for (x = 0; x < w; x++) if (d[(y * w + x) * 4 + 3] >= 250) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
    if (x1 < 0) return null;
    // histograma de colores en una franja de filas (f0..f1 del alto): los grupos más grandes
    function top(f0, f1, ok) {
      var H = {}, L = [], a = y0 + (y1 - y0) * f0, b = y0 + (y1 - y0) * f1;
      for (y = Math.floor(a); y <= b; y++) for (x = x0; x <= x1; x++) {
        i = (y * w + x) * 4; if (d[i + 3] < 250) continue; var c = [d[i], d[i + 1], d[i + 2]]; if (!ok(c)) continue;
        var k = (c[0] >> 5) + ',' + (c[1] >> 5) + ',' + (c[2] >> 5), e = H[k]; if (!e) { e = H[k] = [0, 0, 0, 0]; L.push(e); } e[0] += c[0]; e[1] += c[1]; e[2] += c[2]; e[3]++;
      }
      return L.sort(function (p, q) { return q[3] - p[3]; }).map(function (e) { return [e[0] / e[3], e[1] / e[3], e[2] / e[3], e[3]]; });
    }
    return { w: w, h: h, x0: x0, x1: x1, y0: y0, y1: y1, ax: s.ax | 0, L: x1 - x0 + 1, H: y1 - y0 + 1, top: top };
  }
  function sat(c) { return Math.max(c[0], c[1], c[2]) - Math.min(c[0], c[1], c[2]); }
  function hue(c) { var mx = Math.max(c[0], c[1], c[2]), mn = Math.min(c[0], c[1], c[2]), d = mx - mn || 1, h = mx === c[0] ? (c[1] - c[2]) / d : mx === c[1] ? 2 + (c[2] - c[0]) / d : 4 + (c[0] - c[1]) / d; return (h * 60 + 360) % 360; }
  function isRust(c) { var h = hue(c); return h > 8 && h < 32 && sat(c) > 40 && lum(c) < 125; }
  function vivid(c) { return sat(c) > 58 && lum(c) > 45 && !isRust(c); }

  /* ---------------- La malla: sopa de triángulos → normales suaves solo donde el ángulo es chico ---------------- */
  function Mesh() { this.T = []; }
  Mesh.prototype.tri = function (a, b, c, ua, ub, uc, col, em, sm) { this.T.push({ p: [a, b, c], u: [ua, ub, uc], c: col, e: em, s: sm === undefined ? 0.8 : sm }); };
  Mesh.prototype.quad = function (a, b, c, d, u, col, em, sm) { this.tri(a, b, c, u[0], u[1], u[2], col, em, sm); this.tri(a, c, d, u[0], u[2], u[3], col, em, sm); };
  Mesh.prototype.done = function (tex, xf) {
    var T = this.T, n = T.length, i, j, k, H = {}, V = new Float32Array(n * 39), o = 0, mn = [1e9, 1e9, 1e9], mx = [-1e9, -1e9, -1e9];
    for (i = 0; i < n; i++) {
      var t = T[i]; if (xf) t.p = t.p.map(xf.p);
      var a = t.p[0], b = t.p[1], c = t.p[2], u = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], v = [c[0] - a[0], c[1] - a[1], c[2] - a[2]];
      var m = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]], l = Math.sqrt(m[0] * m[0] + m[1] * m[1] + m[2] * m[2]);
      t.a = l; t.n = l > 1e-9 ? [m[0] / l, m[1] / l, m[2] / l] : [0, 0, 1];
      if (xf && xf.flip) t.n = [-t.n[0], -t.n[1], -t.n[2]];
      t.k = t.p.map(function (q) { return Math.round(q[0] * 20) + ',' + Math.round(q[1] * 20) + ',' + Math.round(q[2] * 20); });
      for (j = 0; j < 3; j++) (H[t.k[j]] = H[t.k[j]] || []).push(t);
    }
    for (i = 0; i < n; i++) for (j = 0; j < 3; j++) {
      var q = T[i], N = [0, 0, 0], L = H[q.k[j]];
      for (k = 0; k < L.length; k++) { var r = L[k], dt = q.n[0] * r.n[0] + q.n[1] * r.n[1] + q.n[2] * r.n[2]; if (r === q || (dt > q.s && r.e === q.e)) { N[0] += r.n[0] * r.a; N[1] += r.n[1] * r.a; N[2] += r.n[2] * r.a; } }
      var nl = Math.sqrt(N[0] * N[0] + N[1] * N[1] + N[2] * N[2]) || 1, pp = q.p[j];
      V[o++] = pp[0]; V[o++] = pp[1]; V[o++] = pp[2]; V[o++] = N[0] / nl; V[o++] = N[1] / nl; V[o++] = N[2] / nl; V[o++] = q.u[j][0]; V[o++] = q.u[j][1]; V[o++] = q.c[0]; V[o++] = q.c[1]; V[o++] = q.c[2]; V[o++] = q.e; V[o++] = 0;
      for (k = 0; k < 3; k++) { if (pp[k] < mn[k]) mn[k] = pp[k]; if (pp[k] > mx[k]) mx[k] = pp[k]; }
    }
    return { v: V, n: n * 3, min: mn, max: mx, tex: tex, cut: 0.001, lin: 1, mip: 1, veh: 1 };
  };

  /* ---------------- El lienzo: costados (A = y+, B = y−), techo, frente, cola, ruedas y muestras ----------------
     Todo se pinta en unidades de mundo; UV.side/top/end dan la coordenada de un punto. */
  function Atlas(L, W, H) {
    var S = small ? P.tex / 2 : P.tex, c = document.createElement('canvas'); c.width = c.height = S; this.c = c; this.g = c.getContext('2d'); this.S = S; this.L = L; this.W = W; this.H = H;
    this.R = { A: [0, 0, 1, 0.28], B: [0, 0.28, 1, 0.28], T: [0, 0.56, 1, 0.2], F: [0, 0.76, 0.28, 0.24], K: [0.28, 0.76, 0.28, 0.24], O: [0.56, 0.76, 0.24, 0.24], G: [0.8, 0.76, 0.1, 0.1], C: [0.9, 0.76, 0.1, 0.1], W: [0.8, 0.86, 0.1, 0.14], X: [0.9, 0.86, 0.1, 0.14] };
    this.white = [0.85, 0.93]; this.g.fillStyle = '#fff'; this.g.fillRect(0, 0, S, S);
  }
  Atlas.prototype = {
    uv: function (r, x, y) { var q = this.R[r], e = 1.5 / this.S; return [q[0] + e + clamp(x, 0, 1) * (q[2] - 2 * e), q[1] + e + clamp(y, 0, 1) * (q[3] - 2 * e)]; },
    side: function (p) { return this.uv(p[1] >= 0 ? 'A' : 'B', p[0] / this.L + 0.5, 1 - p[2] / this.H); },
    top: function (p) { return this.uv('T', p[0] / this.L + 0.5, p[1] / this.W + 0.5); },
    end: function (p) { return this.uv(p[0] > 0 ? 'F' : 'K', (p[0] > 0 ? -1 : 1) * p[1] / this.W + 0.5, 1 - p[2] / this.H); },
    // pinta una región en unidades de mundo. fn(g, dir): dir = +1 si +x va a la derecha del lienzo
    paint: function (r, fn) {
      var q = this.R[r], S = this.S, g = this.g, e = 1.5, w = q[2] * S, h = q[3] * S; g.save(); g.beginPath(); g.rect(q[0] * S, q[1] * S, w, h); g.clip(); g.translate(q[0] * S + e, q[1] * S + e); w -= 2 * e; h -= 2 * e;
      if (r === 'A' || r === 'B') { g.translate(w / 2, h); g.scale(w / this.L, -h / this.H); }
      else if (r === 'T') { g.translate(w / 2, h / 2); g.scale(w / this.L, h / this.W); }
      else if (r === 'F' || r === 'K') { g.translate(w / 2, h); g.scale(w / this.W, -h / this.H); }
      else { g.translate(w / 2, h / 2); g.scale(w / 2, h / 2); }
      fn(g, r); g.restore();
    }
  };
  /* Letras pintadas: x,z = centro, hz = alto. Visto desde y+ (sur) el eje +x va a la derecha; desde y− va a la izquierda: se voltea para
     que siempre se lea. */
  function letters(g, r, t, x, z, hz, col, maxW, font) {
    g.save(); g.translate(x, z); g.scale(r === 'B' ? -1 : 1, -1); g.font = '900 20px ' + (font || '"Arial Black", Impact, sans-serif'); g.textAlign = 'center'; g.textBaseline = 'middle';
    var k = hz / 15, w = g.measureText(t).width * k, sx = maxW && w > maxW ? maxW / w : 1; g.scale(k * sx, k); g.fillStyle = col; g.fillText(t, 0, 1); g.restore();
  }
  function rect(g, x0, z0, x1, z1, c) { g.fillStyle = c; g.fillRect(x0, z0, x1 - x0, z1 - z0); }
  function line(g, pts, c, w) { g.strokeStyle = c; g.lineWidth = w; g.lineJoin = 'round'; g.beginPath(); pts.forEach(function (p, i) { if (i) g.lineTo(p[0], p[1]); else g.moveTo(p[0], p[1]); }); g.stroke(); }
  // años de sol, choques y garúa: óxido que chorrea desde los bordes, polvo abajo, rayones
  function weather(g, R, x0, x1, z0, z1, k) {
    var i, j, n = Math.round((x1 - x0) * 0.13 * k), gr = g.createLinearGradient(0, z0, 0, z0 + (z1 - z0) * 0.55); gr.addColorStop(0, 'rgba(74,58,40,.46)'); gr.addColorStop(0.5, 'rgba(96,80,58,.13)'); gr.addColorStop(1, 'rgba(96,80,58,0)'); g.fillStyle = gr; g.fillRect(x0, z0, x1 - x0, z1 - z0);
    for (i = 0; i < n; i++) {
      var x = x0 + R() * (x1 - x0), low = R() < 0.72, z = low ? z0 + R() * R() * (z1 - z0) * 0.4 : z0 + R() * (z1 - z0), r = 0.2 + R() * R() * 1.25;
      for (j = 0; j < 7; j++) { g.fillStyle = 'rgba(' + (88 + R() * 60 | 0) + ',' + (40 + R() * 26 | 0) + ',22,' + (0.35 + R() * 0.45) + ')'; g.beginPath(); g.ellipse(x + (R() - 0.5) * r * 2, z + (R() - 0.5) * r * 1.4, r * (0.2 + R() * 0.6), r * (0.2 + R() * 0.5), R() * 3, 0, 7); g.fill(); }
      if (R() < 0.6) { gr = g.createLinearGradient(0, z, 0, z - 4 - r * 2); gr.addColorStop(0, 'rgba(104,52,26,.45)'); gr.addColorStop(1, 'rgba(104,52,26,0)'); g.fillStyle = gr; g.fillRect(x - 0.18 - r * 0.15, z - 4 - r * 2, 0.4 + r * 0.3, 4 + r * 2); }
    }
    for (i = 0; i < 5 * k; i++) { var sx = x0 + R() * (x1 - x0), sz = z0 + R() * (z1 - z0) * 0.8, sl = 2 + R() * 7; line(g, [[sx, sz], [sx + sl, sz + (R() - 0.5) * 0.8]], R() < 0.5 ? 'rgba(235,230,220,.3)' : 'rgba(20,18,20,.35)', 0.14); }
  }
  function hueco(g, wx, r, e) { g.save(); g.globalCompositeOperation = 'destination-out'; g.fillStyle = '#000'; wx.forEach(function (x) { g.beginPath(); g.arc(x, r, r + e, 0, 7); g.fill(); }); g.restore(); }   // el sombreador descarta lo transparente
  function glassTex(A, R) {
    A.paint('G', function (g) { var gr = g.createLinearGradient(0, -1, 0, 1); gr.addColorStop(0, '#5d7884'); gr.addColorStop(0.55, '#26353f'); gr.addColorStop(1, '#141c22'); g.fillStyle = gr; g.fillRect(-1.2, -1.2, 2.4, 2.4); g.fillStyle = 'rgba(200,214,220,.13)'; g.beginPath(); g.moveTo(-0.9, 1.2); g.lineTo(-0.1, -1.2); g.lineTo(0.35, -1.2); g.lineTo(-0.45, 1.2); g.fill(); });
    A.paint('C', function (g) {   // luna rota: estrella de rajaduras y un hueco negro
      g.fillStyle = '#2d3f49'; g.fillRect(-1.2, -1.2, 2.4, 2.4); var i, a, r; for (i = 0; i < 15; i++) { a = i / 15 * 6.28 + R() * 0.3; line(g, [[0.1, 0], [0.1 + Math.cos(a) * 0.6, Math.sin(a) * 0.6 + (R() - 0.5) * 0.2], [0.1 + Math.cos(a) * 1.8, Math.sin(a) * 1.8]], 'rgba(222,234,238,.75)', 0.035); }
      for (r = 0.45; r < 1; r += 0.28) { var pts = []; for (i = 0; i <= 15; i++) { a = i / 15 * 6.28; pts.push([0.1 + Math.cos(a) * r * (0.8 + R() * 0.3), Math.sin(a) * r * (0.8 + R() * 0.3)]); } line(g, pts, 'rgba(222,234,238,.5)', 0.025); }
      g.fillStyle = '#07090b'; g.beginPath(); for (i = 0; i < 11; i++) { a = i / 11 * 6.28; r = 0.2 + R() * 0.24; g.lineTo(0.1 + Math.cos(a) * r, Math.sin(a) * r); } g.fill();
    });
  }
  function wheelTex(A, R, steel) {
    A.paint('O', function (g) {
      function disc(r, c) { g.fillStyle = c; g.beginPath(); g.arc(0, 0, r, 0, 7); g.fill(); }
      g.fillStyle = '#17171a'; g.fillRect(-1.2, -1.2, 2.4, 2.4); disc(1, '#1d1d21'); disc(0.93, '#26262b'); disc(0.72, '#141417'); disc(0.68, steel || '#8c9096'); disc(0.6, '#5a5e65'); disc(0.56, steel || '#9ba0a6');
      var i, a; for (i = 0; i < 8; i++) { a = i / 8 * 6.283; g.fillStyle = '#1a1b1f'; g.beginPath(); g.ellipse(Math.cos(a) * 0.43, Math.sin(a) * 0.43, 0.075, 0.055, a, 0, 7); g.fill(); }
      disc(0.24, '#6c7077'); disc(0.2, '#b4b8bd'); for (i = 0; i < 5; i++) { a = i / 5 * 6.283 + 0.3; g.fillStyle = '#3a3c42'; g.beginPath(); g.arc(Math.cos(a) * 0.14, Math.sin(a) * 0.14, 0.035, 0, 7); g.fill(); }
      for (i = 0; i < 40; i++) { a = R() * 6.28; var r = R() * 0.95; g.fillStyle = R() < 0.5 ? 'rgba(110,62,34,.35)' : 'rgba(120,102,76,.3)'; g.beginPath(); g.arc(Math.cos(a) * r, Math.sin(a) * r, 0.02 + R() * 0.07, 0, 7); g.fill(); }
      line(g, [[-0.8, 0.44], [0, 0.9]], 'rgba(140,120,90,.25)', 0.03);
    });
  }

  /* ---------------- Piezas ---------------- */
  // las estaciones del carro, pasadas por una curva que no se pasa de largo (Fritsch–Carlson): la chapa queda curva y no en facetas.
  // El parabrisas y la luna de atrás siguen rectos (encima van los vidrios, planos).
  function fina(st, paso) {
    var n = st.length, K = ['w', 'b', 't', 'wt'], D = {}, out = [], i, k, h, m; st = st.map(function (q) { return { x: q.x, w: q.w, b: q.b, t: q.t, wt: q.wt || q.w - 1.1 }; });
    function sl(i, q) { return (st[i + 1][q] - st[i][q]) / Math.max(0.001, st[i + 1].x - st[i].x); }
    K.forEach(function (q) { var d = []; for (i = 0; i < n; i++) { if (i === 0) d.push(sl(0, q)); else if (i === n - 1) d.push(sl(n - 2, q)); else { var a = sl(i - 1, q), b = sl(i, q); d.push(a * b <= 0 ? 0 : 2 * a * b / (a + b)); } } D[q] = d; });
    for (i = 0; i < n - 1; i++) {
      h = st[i + 1].x - st[i].x; m = Math.max(1, Math.ceil(h / paso)); var recto = Math.abs(st[i + 1].t - st[i].t) > 3;
      for (k = 0; k < m; k++) { var u = k / m, o = { x: st[i].x + h * u }; K.forEach(function (q) { var p = st[i][q], r = st[i + 1][q]; o[q] = recto && q !== 'w' && q !== 'b' ? p + (r - p) * u : p * (1 + 2 * u) * (1 - u) * (1 - u) + D[q][i] * h * u * (1 - u) * (1 - u) + r * u * u * (3 - 2 * u) + D[q][i + 1] * h * u * u * (u - 1); }); out.push(o); }
    }
    out.push(st[n - 1]);
    // el bombeo del techo se aplana donde empieza un vidrio
    out.forEach(function (o) { var d = 99, i; for (i = 0; i < n - 1; i++) if (Math.abs(st[i + 1].t - st[i].t) > 3) d = Math.min(d, Math.max(0, st[i].x - o.x, o.x - st[i + 1].x)); o.cr = 0.10 + 0.90 * clamp(d / 5, 0, 1); }); return out;
  }
  function Kit(L, W, H, seed) { this.L = L; this.W = W; this.H = H; this.A = new Atlas(L, W, H); this.M = new Mesh(); this.R = rng(seed); glassTex(this.A, this.R); }
  Kit.prototype = {
    // sólido de color (sin textura): caja con canto; k = achaflanado
    box: function (x0, y0, z0, x1, y1, z1, col, em, k) {
      var M = this.M, w = this.A.white, u = [w, w, w, w], c = f01(col); k = k === undefined ? 0.12 : k; k = Math.min(k, (x1 - x0) * 0.4, (y1 - y0) * 0.4, (z1 - z0) * 0.4);
      function P_(sx, sy, sz, ax) { return [(sx > 0 ? x1 : x0) - (ax === 0 ? 0 : sx * k), (sy > 0 ? y1 : y0) - (ax === 1 ? 0 : sy * k), (sz > 0 ? z1 : z0) - (ax === 2 ? 0 : sz * k)]; }
      function Q(a, b, d, e) { // orienta hacia afuera del centro
        var n = [(b[1] - a[1]) * (d[2] - a[2]) - (b[2] - a[2]) * (d[1] - a[1]), (b[2] - a[2]) * (d[0] - a[0]) - (b[0] - a[0]) * (d[2] - a[2]), (b[0] - a[0]) * (d[1] - a[1]) - (b[1] - a[1]) * (d[0] - a[0])];
        var o = n[0] * (a[0] - (x0 + x1) / 2) + n[1] * (a[1] - (y0 + y1) / 2) + n[2] * (a[2] - (z0 + z1) / 2); if (o >= 0) M.quad(a, b, d, e, u, c, em); else M.quad(e, d, b, a, u, c, em);
      }
      for (var s = -1; s < 2; s += 2) {
        Q(P_(s, -1, -1, 0), P_(s, 1, -1, 0), P_(s, 1, 1, 0), P_(s, -1, 1, 0)); Q(P_(-1, s, -1, 1), P_(1, s, -1, 1), P_(1, s, 1, 1), P_(-1, s, 1, 1)); Q(P_(-1, -1, s, 2), P_(1, -1, s, 2), P_(1, 1, s, 2), P_(-1, 1, s, 2));
        if (k > 0.02) for (var t = -1; t < 2; t += 2) { Q(P_(s, t, -1, 0), P_(s, t, 1, 0), P_(s, t, 1, 1), P_(s, t, -1, 1)); Q(P_(s, -1, t, 0), P_(s, 1, t, 0), P_(s, 1, t, 2), P_(s, -1, t, 2)); Q(P_(-1, s, t, 1), P_(1, s, t, 1), P_(1, s, t, 2), P_(-1, s, t, 2)); for (var r = -1; r < 2; r += 2) { var c0 = P_(s, t, r, 0), c1 = P_(s, t, r, 1), c2 = P_(s, t, r, 2); if (s * t * r > 0) M.tri(c0, c1, c2, w, w, w, c, em); else M.tri(c0, c2, c1, w, w, w, c, em); } }
      }
    },
    // tubo entre dos puntos
    tube: function (a, b, r, n, col, em, r2) {
      var d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], l = Math.hypot(d[0], d[1], d[2]) || 1; d = [d[0] / l, d[1] / l, d[2] / l]; var h = Math.abs(d[2]) > 0.9 ? [1, 0, 0] : [0, 0, 1], u = [d[1] * h[2] - d[2] * h[1], d[2] * h[0] - d[0] * h[2], d[0] * h[1] - d[1] * h[0]], ul = Math.hypot(u[0], u[1], u[2]); u = [u[0] / ul, u[1] / ul, u[2] / ul];
      var v = [d[1] * u[2] - d[2] * u[1], d[2] * u[0] - d[0] * u[2], d[0] * u[1] - d[1] * u[0]], w = this.A.white, U = [w, w, w, w], c = f01(col), i, r_ = r2 === undefined ? r : r2;
      function at(o, rr, t) { var cs = Math.cos(t) * rr, sn = Math.sin(t) * rr; return [o[0] + u[0] * cs + v[0] * sn, o[1] + u[1] * cs + v[1] * sn, o[2] + u[2] * cs + v[2] * sn]; }
      for (i = 0; i < n; i++) { var t0 = i / n * 6.2832, t1 = (i + 1) / n * 6.2832, p0 = at(a, r, t0), p1 = at(a, r, t1), q0 = at(b, r_, t0), q1 = at(b, r_, t1); this.M.quad(p0, p1, q1, q0, U, c, em, 0.3); this.M.tri(a, p1, p0, w, w, w, c, em); this.M.tri(b, q0, q1, w, w, w, c, em); }
    },
    ell: function (o, r, n, col, em) {
      var w = this.A.white, U = [w, w, w, w], c = f01(col), i, j, m = Math.max(4, n >> 1); function at(a, b) { var t = a / n * 6.2832, f = b / m * 3.1416; return [o[0] + r[0] * Math.sin(f) * Math.cos(t), o[1] + r[1] * Math.sin(f) * Math.sin(t), o[2] - r[2] * Math.cos(f)]; }
      for (j = 0; j < m; j++) for (i = 0; i < n; i++) this.M.quad(at(i, j), at(i + 1, j), at(i + 1, j + 1), at(i, j + 1), U, c, em, 0.2);
    },
    // rueda: x, y de la cara de afuera, r, ancho; s = lado. Con guardafango: labio de la carrocería alrededor
    wheel: function (x, yo, s, r, wd, flat) {
      var n = small ? 20 : 30, i, k, A = this.A, w = A.white, U = [w, w, w, w], tc = [0.115, 0.115, 0.13], prof = [[-wd, 0.82], [-wd + 0.45, 0.97], [-wd * 0.5, 1], [-0.42, 0.97], [0, 0.86]], z0 = r * (flat ? 0.86 : 0.985), M = this.M;
      function at(j, t) { var zz = Math.sin(t) * r * prof[j][1]; if (flat && zz < -z0) zz = -z0; return [x + Math.cos(t) * r * prof[j][1], yo + s * prof[j][0], z0 + zz]; }
      for (i = 0; i < n; i++) {
        var t0 = i / n * 6.2832, t1 = (i + 1) / n * 6.2832; if (s < 0) { var q = t0; t0 = t1; t1 = q; }
        for (k = 0; k < 4; k++) M.quad(at(k, t1), at(k, t0), at(k + 1, t0), at(k + 1, t1), U, tc, RUB, 0.4);
        // cara: el neumático plano y el aro hundido
        var f = function (t, rr, d) { var zz = Math.sin(t) * r * rr; if (flat && zz < -z0) zz = -z0; return [x + Math.cos(t) * r * rr, yo + s * d, z0 + zz]; }, uv = function (t, rr) { return A.uv('O', 0.5 + Math.cos(t) * rr * 0.5, 0.5 - Math.sin(t) * rr * 0.5); };
        M.quad(f(t1, 0.86, 0), f(t0, 0.86, 0), f(t0, 0.7, 0.05), f(t1, 0.7, 0.05), [uv(t1, 0.98), uv(t0, 0.98), uv(t0, 0.74), uv(t1, 0.74)], [1, 1, 1], RUB);
        M.quad(f(t1, 0.7, 0.05), f(t0, 0.7, 0.05), f(t0, 0.58, -0.55), f(t1, 0.58, -0.55), [uv(t1, 0.68), uv(t0, 0.68), uv(t0, 0.6), uv(t1, 0.6)], [1, 1, 1], METAL);
        M.quad(f(t1, 0.58, -0.55), f(t0, 0.58, -0.55), f(t0, 0.22, -0.1), f(t1, 0.22, -0.1), [uv(t1, 0.56), uv(t0, 0.56), uv(t0, 0.2), uv(t1, 0.2)], [1, 1, 1], METAL);
        M.tri(f(t1, 0.22, -0.1), f(t0, 0.22, -0.1), [x, yo + s * 0.12, z0], uv(t1, 0.2), uv(t0, 0.2), uv(0, 0), [1, 1, 1], METAL);
        M.tri([x, yo - s * wd, z0], at(0, t0), at(0, t1), w, w, w, [0.05, 0.05, 0.06], RUB);
      }
    },
    arch: function (x, yo, s, r, zc, col, em) {   // labio del guardafango (medio aro que sobresale)
      var n = small ? 12 : 20, i, M = this.M, w = this.A.white, U = [w, w, w, w], c = f01(col), dk = [0.035, 0.035, 0.04]; yo -= 0.10;
      function at(t, rr, d) { return [x + Math.cos(t) * rr, s * (yo + d), zc + Math.sin(t) * rr]; }
      for (i = 0; i < n; i++) { var t0 = -0.12 + i / n * 3.38, t1 = -0.12 + (i + 1) / n * 3.38; if (s < 0) { var q = t0; t0 = t1; t1 = q; }
        M.quad(at(t1, r + 1.15, 0.0), at(t0, r + 1.15, 0.0), at(t0, r + 0.55, 0.30), at(t1, r + 0.55, 0.30), U, c, em, 0.5); M.quad(at(t1, r + 0.55, 0.30), at(t0, r + 0.55, 0.30), at(t0, r + 0.05, 0.22), at(t1, r + 0.05, 0.22), U, c, em, 0.5); M.quad(at(t1, r + 0.05, 0.22), at(t0, r + 0.05, 0.22), at(t0, r + 0.1, -5), at(t1, r + 0.1, -5), U, dk, PLAIN, 0.5);
        M.tri([x, s * (yo - 5), zc], at(t1, r + 0.1, -5), at(t0, r + 0.1, -5), w, w, w, dk, PLAIN); }   // el pozo de la rueda: la chapa está abierta de verdad (hueco())
    },
    /* Carrocería por estaciones: st = [{x, w (medio ancho), b (alto de la cintura), t (techo; = b sin cabina), wt (medio ancho del techo)}], z0 = piso.
       Sección: piso → costado → cintura → luna → techo. La textura sale de la dirección de la cara. */
    body: function (st, z0, crown) {
      var A = this.A, M = this.M, S = this, i, j; crown = crown === undefined ? 0.5 : crown; st = fina(st, small ? 2.6 : 1.5);
      // la sección, redondeada: zócalo, costado con panza, hombro; arriba, luna inclinada, canto del techo y techo bombeado (o capó)
      function sec(q) { var cab = q.t > q.b + 0.5, wt = q.wt || q.w - 1.1, H = q.b - z0, w = q.w, B = q.b, T = q.t, c = crown * q.cr, L = [[w - 1.3, z0], [w - 0.62, z0 + 0.35], [w - 0.20, z0 + 1.1], [w - 0.03, z0 + H * 0.38], [w, z0 + H * 0.55], [w - 0.09, z0 + H * 0.78], [w - 0.36, B - 0.45]];
        return L.concat(cab ? [[w - 0.75, B], [wt, T - 0.75], [wt - 0.16, T - 0.36], [wt - 0.52, T - 0.08], [wt - 1.15, T + c * 0.16], [wt * 0.55, T + c * 0.74], [0, T + c]] : [[w - 0.78, B - 0.08], [w - 1.1, B + 0.03], [w - 1.5, B + 0.09], [w - 2.0, B + 0.13], [w - 2.9, B + 0.12 + c * 0.34], [w * 0.45, B + 0.12 + c * 0.82], [0, B + 0.12 + c]]); }
      S.st = st; S.z0 = z0;
      var P_ = st.map(function (q) { var h = sec(q); return { x: q.x, h: h }; }), n = P_[0].h.length;
      function uvOf(p, nx, ny, nz) { var ax = Math.abs(nx), ay = Math.abs(ny), az = Math.abs(nz); return ax > 0.82 ? A.end(p) : az > ay * 1.05 ? A.top(p) : A.side(p); }
      function face(a, b, c, d, dir) {
        var ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2], vx = d[0] - a[0], vy = d[1] - a[1], vz = d[2] - a[2], nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx, l = Math.hypot(nx, ny, nz);
        if (l < 1e-6) { ux = c[0] - b[0]; uy = c[1] - b[1]; uz = c[2] - b[2]; nx = uy * vz - uz * vy; ny = uz * vx - ux * vz; nz = ux * vy - uy * vx; l = Math.hypot(nx, ny, nz) || 1; } nx /= l; ny /= l; nz /= l;
        var u = [a, b, c, d].map(function (p) { return uvOf(p, nx, ny, nz); }); M.quad(a, b, c, d, u, [1, 1, 1], PAINT, 0.80);
      }
      for (var s = 1; s > -2; s -= 2) for (i = 0; i < P_.length - 1; i++) for (j = 0; j < n - 1; j++) {
        var p = P_[i], q = P_[i + 1], a = [p.x, s * p.h[j][0], p.h[j][1]], b = [q.x, s * q.h[j][0], q.h[j][1]], c = [q.x, s * q.h[j + 1][0], q.h[j + 1][1]], d = [p.x, s * p.h[j + 1][0], p.h[j + 1][1]];
        if (s > 0) face(b, a, d, c); else face(a, b, c, d);
      }
      [0, P_.length - 1].forEach(function (e) {   // tapas: cola y nariz
        var p = P_[e], pts = []; for (j = 0; j < n; j++) pts.push([p.x, p.h[j][0], p.h[j][1]]); for (j = n - 2; j >= 0; j--) pts.push([p.x, -p.h[j][0], p.h[j][1]]);
        var cen = [p.x, 0, (p.h[0][1] + p.h[7][1]) / 2]; for (j = 0; j < pts.length; j++) { var a = pts[j], b = pts[(j + 1) % pts.length]; if (e) M.tri(cen, a, b, A.end(cen), A.end(a), A.end(b), [1, 1, 1], PAINT); else M.tri(cen, b, a, A.end([-1, 0, cen[2]]), A.end(b), A.end(a), [1, 1, 1], PAINT); }
        var sg = e ? 1 : -1, xm = (P_[0].x + P_[P_.length - 1].x) / 2; M.quad([p.x, sg * p.h[0][0], z0], [p.x, -sg * p.h[0][0], z0], [xm, -sg * p.h[0][0], z0], [xm, sg * p.h[0][0], z0], [A.white, A.white, A.white, A.white], [0.05, 0.05, 0.05], PLAIN);
      });
    },
    at: function (x) { var st = this.st, i = 0; while (i < st.length - 2 && st[i + 1].x < x) i++; var a = st[i], b = st[i + 1], k = clamp((x - a.x) / Math.max(0.001, b.x - a.x), 0, 1); function m(p, q) { return p + (q - p) * k; } return { w: m(a.w, b.w), b: m(a.b, b.b), t: m(a.t, b.t), wt: m(a.wt || a.w - 1.1, b.wt || b.w - 1.1) }; },
    // medio ancho del costado a la altura z
    yAt: function (x, z) { var q = this.at(x); if (z <= q.b || q.t <= q.b + 0.5) return q.w - (z > q.b - 0.55 ? 0.6 : 0.05); var k = clamp((z - q.b) / Math.max(0.01, q.t - 0.75 - q.b), 0, 1); return q.w - 0.75 + (q.wt - (q.w - 0.75)) * k; },
    // luna de costado: polígono [[x, z]…]; marco de jebe y vidrio un pelo afuera. o: broken
    pane: function (pts, s, o) {
      o = o || {}; var S = this, M = this.M, A = this.A, w = A.white, i, cx = 0, cz = 0, x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9; pts.forEach(function (p) { cx += p[0]; cz += p[1]; x0 = Math.min(x0, p[0]); x1 = Math.max(x1, p[0]); z0 = Math.min(z0, p[1]); z1 = Math.max(z1, p[1]); }); cx /= pts.length; cz /= pts.length;
      function pt(p, k, d) { var x = cx + (p[0] - cx) * k, z = cz + (p[1] - cz) * k; return [x, s * (S.yAt(x, z) + d), z]; }
      var shr = 1 - Math.min(0.2, 1.1 / Math.max(3, Math.min(x1 - x0, z1 - z0) * 0.5 + 2)), r = o.broken ? 'C' : 'G', g = o.open ? [0.05, 0.05, 0.06] : [1, 1, 1];
      function U(p) { return A.uv(r, (p[0] - x0) / (x1 - x0), 1 - (p[2] - z0) / (z1 - z0)); }
      for (i = 0; i < pts.length; i++) {
        var a = pts[i], b = pts[(i + 1) % pts.length], a0 = pt(a, 1, 0.1), b0 = pt(b, 1, 0.1), a1 = pt(a, shr, 0.16), b1 = pt(b, shr, 0.16), c = pt([cx, cz], 1, 0.16), rb = [0.06, 0.06, 0.07], u = [w, w, w, w];
        var ccw = s > 0 ? 1 : 0, area = (b[0] - a[0]) * (cz - a[1]) - (b[1] - a[1]) * (cx - a[0]); if (area < 0) ccw = 1 - ccw;
        if (ccw) { M.quad(b0, a0, a1, b1, u, rb, RUB); M.tri(b1, a1, c, o.open ? w : U(b1), o.open ? w : U(a1), o.open ? w : U(c), g, o.open ? PLAIN : GLASS); }
        else { M.quad(a0, b0, b1, a1, u, rb, RUB); M.tri(a1, b1, c, o.open ? w : U(a1), o.open ? w : U(b1), o.open ? w : U(c), g, o.open ? PLAIN : GLASS); }
      }
    },
    // parabrisas o luna de atrás: entre dos alturas (x,z) abajo y arriba, medio ancho en cada una
    shield: function (lo, hi, wl, wh, o) {
      o = o || {}; var M = this.M, A = this.A, w = A.white, dx = hi[0] - lo[0], dz = hi[1] - lo[1], l = Math.hypot(dx, dz), f = o.back ? -1 : 1, nx = f * dz / l, nz = -f * dx / l, e = 0.14, r = o.broken ? 'C' : 'G', n = 6, i;
      function p(k, y, h, off) { var bow = o.bow || 0; return [lo[0] + dx * k + nx * off + f * bow * (1 - y * y), y * (wl + (wh - wl) * k) * h, lo[1] + dz * k + nz * off]; }
      function Q(a, b, c, d, u, col, em) { if (f > 0) M.quad(a, b, c, d, u, col, em, 0.6); else M.quad(d, c, b, a, [u[3], u[2], u[1], u[0]], col, em, 0.6); }
      for (i = 0; i < n; i++) { var y0 = -1 + 2 * i / n, y1 = -1 + 2 * (i + 1) / n; Q(p(0, y0, 1, e), p(0, y1, 1, e), p(1, y1, 1, e), p(1, y0, 1, e), [w, w, w, w], [0.06, 0.06, 0.07], RUB);
        Q(p(0.07, y0, 0.94, e + 0.07), p(0.07, y1, 0.94, e + 0.07), p(0.93, y1, 0.94, e + 0.07), p(0.93, y0, 0.94, e + 0.07), [A.uv(r, i / n, 1), A.uv(r, (i + 1) / n, 1), A.uv(r, (i + 1) / n, 0), A.uv(r, i / n, 0)], [1, 1, 1], GLASS); }
      if (!o.back) for (i = -1; i < 2; i += 2) this.tube(p(0.03, i * 0.45, 0.94, 0.4), p(0.55, i * 0.12 + (i > 0 ? 0.1 : -0.3), 0.94, 0.35), 0.12, 4, [22, 22, 24], RUB);   // plumillas
    },
    lamp: function (x0, y0, z0, x1, y1, z1, col, em) {
      if (col === LITE) { var fx = x1 - 0.25, ym = (y0 + y1) / 2, zm = (z0 + z1) / 2; this.box(x0, y0 - 0.15, z0 - 0.15, x1 - 0.35, y1 + 0.15, z1 + 0.15, CHROME, METAL, 0.3); this.ell([fx, ym, zm], [0.62, (y1 - y0) * 0.46, (z1 - z0) * 0.46], 14, LITE, GLASS); this.ell([fx - 0.1, ym, zm], [0.75, 0.42, 0.42], 8, [250, 246, 226], METAL); return; } this.box(x0, y0, z0, x1, y1, z1, col, em === undefined ? GLASS : em, 0.25); },
    // parachoques: sigue la curva de la nariz (se va hacia atrás en las esquinas) y dobla al costado. f = ±1
    bumper: function (x, f, h, z0, z1, col, em) {
      var n = small ? 10 : 18, i, j, M = this.M, w = this.A.white, U = [w, w, w, w], c = f01(col), m = (z1 - z0), PR = [[-1.1, z0 + 0.25], [0.05, z0], [0.5, z0 + m * 0.25], [0.62, z0 + m * 0.55], [0.5, z1 - 0.2], [0.1, z1], [-1.1, z1]];
      function at(k, r) { var t = -1 + 2 * k / n, a = Math.abs(t), q = Math.max(0, (a - 0.72) / 0.28), y = t < 0 ? -1 : 1, yy = (a < 0.72 ? a / 0.72 * (h - 2.6) : h - 2.6 + 2.6 * Math.sin(q * 1.57)), xx = -0.5 * (a < 0.72 ? a * a : 0.52) - 3.4 * (1 - Math.cos(q * 1.57)), d = PR[r][0]; return [x + f * (xx + d * Math.cos(q * 1.45)), y * (yy + d * Math.sin(q * 1.45)), PR[r][1]]; }
      for (i = 0; i < n; i++) for (j = 0; j < PR.length - 1; j++) { var a = at(i, j), b = at(i + 1, j), d = at(i + 1, j + 1), e = at(i, j + 1); if (f > 0) M.quad(a, b, d, e, U, c, em, 0.45); else M.quad(e, d, b, a, U, c, em, 0.45); }
    },
    // placa peruana genérica (blanca con franja), en la cara f = ±1
    plate: function (x, z, f, t, R) {
      var A = this.A, M = this.M; A.paint('X', function (g) { g.fillStyle = '#e8e4d2'; g.fillRect(-1.1, -1.1, 2.2, 2.2); g.fillStyle = '#b03a34'; g.fillRect(-1, -0.95, 2, 0.24); g.save(); g.scale(1, 2.3); g.fillStyle = '#1c1c22'; g.font = '900 0.62px Arial, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(t, 0, 0.08); g.restore(); g.strokeStyle = '#444'; g.lineWidth = 0.05; g.strokeRect(-0.96, -0.96, 1.92, 1.92); });
      var y = 2.9, h = 1.5, a = [x, -f * y, z], b = [x, f * y, z], c = [x, f * y, z + h], d = [x, -f * y, z + h]; M.quad(a, b, c, d, [A.uv('X', 0, 1), A.uv('X', 1, 1), A.uv('X', 1, 0), A.uv('X', 0, 0)], [1, 1, 1], PLAIN);
    },
    done: function (xf) { return this.M.done(this.A.c, xf); }
  };
  var DARK = [38, 38, 43], CHROME = [176, 180, 186], AMBER = [226, 130, 40], RED = [168, 28, 30], LITE = [214, 216, 200], SEAT = [58, 50, 60];
  function plateOf(R) { var a = 'ABCDFGHKLMPRTVX', s = ''; s += a[R() * 15 | 0] + (R() * 10 | 0) + a[R() * 15 | 0] + '-'; for (var i = 0; i < 3; i++) s += R() * 10 | 0; return s; }

  /* ---------------- Sedán y tico ---------------- */
  function car(o) {
    var L = o.L, W = o.W, tico = !!o.tico, H = tico ? L * 0.44 : L * 0.365, K = new Kit(L, W, H + 1, o.seed), A = K.A, R = K.R, c = o.col, h = W / 2, z0 = L * 0.045 + 0.6, r = o.r || L * 0.082, X = function (f) { return (f - 0.5) * L; };
    var bz = tico ? H * 0.56 : H * 0.6, hood = tico ? H * 0.5 : H * 0.53, wr = h - W * 0.115;
    // f = 0 cola, 1 nariz
    var st = tico ? [{ x: X(0), w: h - 1.6, b: bz - 1.4, t: bz - 1.4 }, { x: X(0.012), w: h - 0.5, b: bz - 0.2, t: bz - 0.2 }, { x: X(0.02), w: h - 0.3, b: bz, t: bz + 0.6, wt: h - 1 }, { x: X(0.11), w: h, b: bz, t: H - 0.4, wt: wr }, { x: X(0.17), w: h, b: bz, t: H, wt: wr }, { x: X(0.56), w: h, b: bz, t: H, wt: wr }, { x: X(0.6), w: h, b: bz, t: H - 0.35, wt: wr }, { x: X(0.76), w: h, b: bz - 0.25, t: bz + 0.3, wt: h - 1 }, { x: X(0.8), w: h - 0.05, b: hood + 0.5, t: hood + 0.5 }, { x: X(0.95), w: h - 0.3, b: hood - 0.6, t: hood - 0.6 }, { x: X(0.988), w: h - 0.9, b: hood - 1.3, t: hood - 1.3 }, { x: X(1), w: h - 1.9, b: hood - 2.6, t: hood - 2.6 }]
      : [{ x: X(0), w: h - 1.7, b: bz - 2.2, t: bz - 2.2 }, { x: X(0.01), w: h - 0.8, b: bz - 0.9, t: bz - 0.9 }, { x: X(0.035), w: h - 0.3, b: bz - 0.35, t: bz - 0.35 }, { x: X(0.17), w: h, b: bz, t: bz }, { x: X(0.18), w: h, b: bz, t: bz + 0.6, wt: h - 1.1 }, { x: X(0.29), w: h, b: bz, t: H - 0.35, wt: wr }, { x: X(0.34), w: h, b: bz, t: H, wt: wr }, { x: X(0.54), w: h, b: bz, t: H, wt: wr }, { x: X(0.575), w: h, b: bz, t: H - 0.35, wt: wr }, { x: X(0.7), w: h, b: bz - 0.1, t: bz + 0.5, wt: h - 1.1 }, { x: X(0.715), w: h, b: hood + 0.75, t: hood + 0.75 }, { x: X(0.93), w: h - 0.25, b: hood - 0.25, t: hood - 0.25 }, { x: X(0.985), w: h - 0.9, b: hood - 1.1, t: hood - 1.1 }, { x: X(1), w: h - 1.9, b: hood - 2.6, t: hood - 2.6 }];
    var wx = [X(tico ? 0.2 : 0.21), X(tico ? 0.815 : 0.815)], dr = tico ? [0.3, 0.47, 0.68] : [0.3, 0.475, 0.665];
    ['A', 'B'].forEach(function (rg) {
      A.paint(rg, function (g) {
        rect(g, -L, -1, L, H + 3, css(c)); var gr = g.createLinearGradient(0, z0, 0, bz); gr.addColorStop(0, css(c, 0.72)); gr.addColorStop(0.6, css(c, 1)); gr.addColorStop(1, css(c, 1.12)); g.fillStyle = gr; g.fillRect(-L, z0 - 1, 2 * L, bz - z0 + 1);
        if (o.odd && rg === 'A') rect(g, X(dr[1]), z0 + 1.2, X(dr[2]), bz, css(o.odd));   // puerta de otro carro (de la cachina)
        rect(g, X(0), z0 + (bz - z0) * 0.4, X(1), z0 + (bz - z0) * 0.4 + 0.55, 'rgba(24,24,28,.85)');   // baqueta
        rect(g, X(0), z0 - 1, X(1), z0 + 0.7, 'rgba(18,18,20,.9)');
        dr.forEach(function (f) { line(g, [[X(f), z0 + 1], [X(f), bz + 0.2]], 'rgba(12,12,14,.8)', 0.22); line(g, [[X(f) + 0.2, z0 + 1], [X(f) + 0.2, bz]], 'rgba(255,255,255,.16)', 0.12); }); line(g, [[X(dr[0]), z0 + 1.1], [X(dr[2]), z0 + 1.1]], 'rgba(12,12,14,.7)', 0.2);
        [dr[1] - 0.045, dr[2] - 0.15].forEach(function (f) { rect(g, X(f), bz - 2, X(f) + 2, bz - 1.45, '#1c1c20'); rect(g, X(f), bz - 1.65, X(f) + 2, bz - 1.45, '#9a9ca2'); });
        
        line(g, [[X(0), bz - 0.7], [X(0.98), bz - 1.2]], 'rgba(255,255,255,.2)', 0.16);
        if (o.liv) { rect(g, X(0.02), z0 + (bz - z0) * 0.3, X(0.98), z0 + (bz - z0) * 0.72, css(o.liv[0])); letters(g, rg, o.liv[1], X(0.5), z0 + (bz - z0) * 0.5, 2.6, '#f2f4f6', 24); }
        if (o.taxi) { for (var q = 0; q < 26; q++) rect(g, X(0.3) + q * 0.9, z0 + (bz - z0) * 0.55 + (q % 2) * 0.55, X(0.3) + q * 0.9 + 0.9, z0 + (bz - z0) * 0.55 + (q % 2) * 0.55 + 0.55, '#16161a'); letters(g, rg, 'TAXI', X(0.4), z0 + (bz - z0) * 0.24, 1.7, '#16161a', 9); }
        weather(g, R, X(0), X(1), z0, bz, 1); hueco(g, wx, r, 0.62);
      });
    });
    A.paint('T', function (g) {
      rect(g, -L, -W, L, W, css(c, 1.05)); line(g, [[X(0.73), -h + 1.8], [X(0.97), -h + 2.4], [X(0.97), h - 2.4], [X(0.73), h - 1.8]], 'rgba(12,12,14,.7)', 0.22); line(g, [[X(0.74), -h * 0.45], [X(0.95), -h * 0.4]], 'rgba(255,255,255,.25)', 0.3); line(g, [[X(0.74), h * 0.45], [X(0.95), h * 0.4]], 'rgba(0,0,0,.2)', 0.3);
      if (!tico) line(g, [[X(0.165), -h + 1.6], [X(0.03), -h + 2], [X(0.03), h - 2], [X(0.165), h - 1.6]], 'rgba(12,12,14,.7)', 0.22); for (var i = 0; i < 6; i++) rect(g, X(0.722), -5 + i * 1.8, X(0.734), -3.9 + i * 1.8, '#17171a');
      for (i = 0; i < 90; i++) { g.fillStyle = 'rgba(' + (R() < 0.5 ? '120,104,80' : '210,200,184') + ',' + R() * 0.22 + ')'; g.beginPath(); g.ellipse((R() - 0.5) * L, (R() - 0.5) * W, 0.5 + R() * 3, 0.4 + R() * 1.6, R() * 3, 0, 7); g.fill(); } for (i = 0; i < 9; i++) { g.fillStyle = 'rgba(124,62,32,' + (0.4 + R() * 0.4) + ')'; g.beginPath(); g.ellipse((R() - 0.5) * L, (R() - 0.5) * W, 0.2 + R() * 1.2, 0.2 + R() * 0.8, R() * 3, 0, 7); g.fill(); }
    });
    ['F', 'K'].forEach(function (rg) { A.paint(rg, function (g) { rect(g, -W, -1, W, H + 3, css(c, 0.94)); if (rg === 'F') { rect(g, -h * 0.5, hood - 4.6, h * 0.5, hood - 2.7, '#141417'); for (var i = 0; i < 4; i++) rect(g, -h * 0.5, hood - 4.4 + i * 0.5, h * 0.5, hood - 4.25 + i * 0.5, '#6c7077'); } else line(g, [[-h + 2.4, z0 + 2.4], [-h + 2.4, bz - 1], [h - 2.4, bz - 1], [h - 2.4, z0 + 2.4]], 'rgba(12,12,14,.6)', 0.2); weather(g, R, -h, h, z0, bz, 0.7); }); });
    wheelTex(A, R); K.body(st, z0, 0.95);
    var zg = bz + 0.75, zr = H - 1.35, brk = o.broken | 0;
    for (var s = 1; s > -2; s -= 2) {
      if (tico) { K.pane([[X(0.125), zg], [X(0.285), zg], [X(0.285), zr], [X(0.15), zr]], s, { broken: brk === 3 }); K.pane([[X(0.31), zg], [X(0.465), zg], [X(0.465), zr], [X(0.31), zr]], s); K.pane([[X(0.485), zg], [X(0.695), zg], [X(0.6), zr], [X(0.485), zr]], s, { broken: brk === 1 && s > 0 }); }
      else { K.pane([[X(0.235), zg], [X(0.295), zg], [X(0.32), zr], [X(0.3), zr]], s); K.pane([[X(0.31), zg], [X(0.465), zg], [X(0.465), zr], [X(0.335), zr]], s, { broken: brk === 2 }); K.pane([[X(0.485), zg], [X(0.655), zg], [X(0.58), zr], [X(0.485), zr]], s, { broken: brk === 1 && s > 0 }); }
      wx.forEach(function (x, i) { K.arch(x, h - 0.12, s, r + 0.55, r, c, PAINT); K.wheel(x, s * (h - 0.25), s, r, 3.6, o.flat === i + (s > 0 ? 0 : 2)); });
      K.box(X(0.66), s > 0 ? h - 0.6 : -h - 1.5, bz + 0.5, X(0.66) + 1.3, s > 0 ? h + 1.5 : -h + 0.6, bz + 1.9, DARK, RUB, 0.3);   // espejo
      K.lamp(X(0.975), s > 0 ? h - 4.6 : -h + 1.5, hood - 4.4, X(1) - 0.2, s > 0 ? h - 1.5 : -h + 4.6, hood - 2.2, LITE); K.lamp(X(0.972), s > 0 ? h - 1.6 : -h + 0.7, hood - 4.2, X(0.99), s > 0 ? h - 0.7 : -h + 1.6, hood - 2.4, AMBER);
      K.lamp(X(0) - 0.12, s > 0 ? h - 4.2 : -h + 1.3, bz - 4.4, X(0.02), s > 0 ? h - 1.3 : -h + 4.2, bz - 2.4, RED);
    }
    K.shield([X(tico ? 0.757 : 0.705), bz + 0.55], [X(tico ? 0.605 : 0.58), H - 0.45], h - 1.6, wr - 0.8, { bow: 0.35, broken: brk === 1 });
    K.shield([X(tico ? 0.022 : 0.182), bz + 0.6], [X(tico ? 0.105 : 0.285), H - 0.5], h - 1.7, wr - 0.8, { back: 1, bow: 0.2, broken: brk === 2 });
    K.bumper(X(1) + 0.15, 1, h + 0.1, z0 - 0.3, z0 + 2, o.chrome ? CHROME : DARK, o.chrome ? METAL : RUB); K.bumper(X(0) - 0.15, -1, h + 0.1, z0 - 0.3, z0 + 2.1, o.chrome ? CHROME : DARK, o.chrome ? METAL : RUB);
    var pl = plateOf(R); K.plate(X(1) + 0.74, z0 + 0.35, 1, pl); K.plate(X(0) - 0.74, z0 + 0.4, -1, pl);
    K.tube([X(0.03), -h * 0.5, z0 - 0.3], [X(0) - 0.9, -h * 0.5, z0 - 0.4], 0.4, 7, [70, 66, 64], METAL);
    if (o.taxi) { K.box(X(0.44) - 1.6, -4.2, H + 0.3, X(0.44) + 1.6, 4.2, H + 2.7, [236, 226, 180], PLAIN, 0.4); }
    if (tico) { [-1, 1].forEach(function (q) { K.tube([X(0.18), q * (wr - 1.3), H + 0.9], [X(0.55), q * (wr - 1.3), H + 0.9], 0.2, 5, DARK, METAL); }); [0.2, 0.36, 0.53].forEach(function (f) { K.tube([X(f), -wr + 1.3, H + 0.9], [X(f), wr - 1.3, H + 0.9], 0.18, 5, DARK, METAL); }); }
    else K.tube([X(0.72), -h + 1.2, hood + 0.7], [X(0.69), -h + 1.4, hood + 7], 0.09, 4, DARK, METAL);   // antena
    return K;
  }

  /* ---------------- Combi y cúster ---------------- */
  function bus(o) {
    var L = o.L, W = o.W, big = !!o.big, H = big ? L * 0.385 : L * 0.44, K = new Kit(L, W, H + 1, o.seed), A = K.A, R = K.R, c = o.col, s1 = o.s1, s2 = o.s2, h = W / 2, z0 = big ? 3.4 : 2.9, r = o.r || (big ? 6.2 : 5), X = function (f) { return (f - 0.5) * L; }, bz = z0 + (H - z0) * 0.5, wr = h - 1.5, nz = big ? bz - 0.6 : bz - 1.4;
    var st = [{ x: X(0), w: h - 1.1, b: bz - 0.2, t: H - 1.6, wt: wr - 0.9 }, { x: X(0.012), w: h - 0.25, b: bz, t: H - 0.4, wt: wr - 0.15 }, { x: X(0.04), w: h, b: bz, t: H, wt: wr }, { x: X(big ? 0.88 : 0.76), w: h, b: bz, t: H, wt: wr }, { x: X(big ? 0.91 : 0.8), w: h, b: bz, t: H - 0.45, wt: wr }, { x: X(big ? 0.965 : 0.9), w: h - 0.05, b: nz + 0.1, t: nz + 0.75, wt: h - 1 }, { x: X(big ? 0.975 : 0.915), w: h - 0.1, b: nz - 0.2, t: nz - 0.2 }, { x: X(0.985), w: h - 0.6, b: nz - (big ? 0.9 : 2), t: nz - (big ? 0.9 : 2) }, { x: X(1), w: h - 1.7, b: nz - (big ? 2.4 : 3.6), t: nz - (big ? 2.4 : 3.6) }];
    var wx = [X(big ? 0.3 : 0.23), X(big ? 0.865 : 0.79)], door = big ? [0.68, 0.79] : [0.44, 0.62], sz = z0 + (bz - z0) * 0.62;
    ['A', 'B'].forEach(function (rg) {
      A.paint(rg, function (g) {
        rect(g, -L, -1, L, H + 3, css(c)); var gr = g.createLinearGradient(0, z0, 0, H); gr.addColorStop(0, css(c, 0.68)); gr.addColorStop(0.4, css(c, 0.95)); gr.addColorStop(1, css(c, 1.12)); g.fillStyle = gr; g.fillRect(-L, z0 - 1, 2 * L, H + 3);
        rect(g, -L, sz - 2, L, bz - 0.1, css(s1)); rect(g, -L, sz - 3.1, L, sz - 2.3, css(s2)); rect(g, -L, bz - 0.35, L, bz - 0.1, css(s1, 0.6)); rect(g, -L, z0 - 1, L, z0 + 0.9, 'rgba(20,20,22,.88)');
        for (var i = 0; i < 9; i++) line(g, [[X(0.06 + i * 0.1), z0 + 1], [X(0.06 + i * 0.1), sz - 3.2]], 'rgba(0,0,0,.12)', 0.18);
        var on = rg === 'A';   // la puerta va de un lado
        if (on) { rect(g, X(door[0]), z0 + 0.4, X(door[1]), H - 2, '#15161b'); [0, 1].forEach(function (k) { var a = X(door[0]) + 0.5 + k * (X(door[1]) - X(door[0]) - 0.4) / 2, b = a + (X(door[1]) - X(door[0]) - 1.4) / 2; rect(g, a, z0 + 1, b, H - 2.6, css(c, 0.62)); rect(g, a + 0.6, z0 + 5, b - 0.6, H - 3.4, '#27343d'); rect(g, a + 0.8, z0 + 9, a + 1.5, H - 4, 'rgba(190,206,212,.28)'); }); line(g, [[X((door[0] + door[1]) / 2), z0 + 1], [X((door[0] + door[1]) / 2), H - 2]], '#0a0a0c', 0.3); }
        else { line(g, [[X(0.42), z0 + 1], [X(0.42), bz]], 'rgba(10,10,12,.7)', 0.22); line(g, [[X(0.64), z0 + 1], [X(0.64), bz]], 'rgba(10,10,12,.7)', 0.22); }
        line(g, [[X(0.7), z0 + 1], [X(0.7), bz + 0.2]], 'rgba(10,10,12,.75)', 0.22); rect(g, X(0.71), bz - 2.6, X(0.71) + 1.9, bz - 2.1, '#17171a');
        letters(g, rg, o.txt, X(on ? door[0] * 0.5 + 0.02 : 0.34), sz + 0.55, big ? 3.7 : 3.4, lum(s1) > 120 ? '#17171c' : '#f1ece0', L * (big ? 0.5 : 0.36));
        if (o.dest) { letters(g, rg, o.dest, X(on ? 0.835 : 0.8), sz + 0.4, 1.7, lum(s1) > 120 ? '#17171c' : '#f1ece0', L * 0.12); }
        
        weather(g, R, X(0), X(1), z0, H, 1.1); hueco(g, wx, r, 0.66);
      });
    });
    A.paint('T', function (g) { rect(g, -L, -W, L, W, css(c, 1.04)); for (var i = 0; i < 9; i++) { rect(g, X(0.04), -h + 2 + i * (W - 4) / 8, X(0.8), -h + 2.35 + i * (W - 4) / 8, css(c, 0.8)); rect(g, X(0.04), -h + 2.35 + i * (W - 4) / 8, X(0.8), -h + 2.6 + i * (W - 4) / 8, css(c, 1.2)); } rect(g, X(big ? 0.963 : 0.898), -W, X(1), W, css(s1)); for (i = 0; i < 110; i++) { g.fillStyle = 'rgba(' + (R() < 0.6 ? '112,96,72' : '126,66,36') + ',' + R() * 0.3 + ')'; g.beginPath(); g.ellipse((R() - 0.5) * L, (R() - 0.5) * W, 0.4 + R() * 3, 0.4 + R() * 1.4, 0, 0, 7); g.fill(); } });
    ['F', 'K'].forEach(function (rg) {
      A.paint(rg, function (g) {
        rect(g, -W, -1, W, H + 3, css(c, 0.95)); rect(g, -W, sz - 2, W, bz - 0.4, css(s1)); rect(g, -W, sz - 3.1, W, sz - 2.3, css(s2));
        if (rg === 'F') { rect(g, -h * 0.55, z0 + 3.2, h * 0.55, z0 + 5.6, '#121215'); for (var i = 0; i < 5; i++) rect(g, -h * 0.55, z0 + 3.4 + i * 0.5, h * 0.55, z0 + 3.55 + i * 0.5, '#63676d'); }
        else { line(g, [[0, z0 + 1.6], [0, H - 2]], 'rgba(10,10,12,.7)', 0.25); line(g, [[-h + 1.8, z0 + 1.6], [-h + 1.8, H - 2], [h - 1.8, H - 2], [h - 1.8, z0 + 1.6]], 'rgba(10,10,12,.6)', 0.25); letters(g, 'A', 'NO TE PICONEES', 0, sz + 0.4, 1.7, lum(s1) > 120 ? '#17171c' : '#f1ece0', W * 0.75); }
        weather(g, R, -h, h, z0, bz + 2, 0.8);
      });
    });
    wheelTex(A, R); K.body(st, z0, 1.0);
    var zg = bz + 0.7, zr = H - 1.7, brk = o.broken | 0, n = big ? 6 : 3, i, s;
    for (s = 1; s > -2; s -= 2) {
      var end = s > 0 ? door[0] - 0.02 : big ? 0.86 : 0.66, w0 = 0.045, dw = (end - w0) / (s > 0 ? n : big ? n + 1 : n + 1), m = s > 0 ? n : n + 1;
      for (i = 0; i < m; i++) { var a = X(w0 + dw * i) + 0.35, b = X(w0 + dw * (i + 1)) - 0.35; if (big && (i * 7 + o.seed) % 3 === 0) this_board(K, a, b, zg, zr, s); else K.pane([[a, zg], [b, zg], [b, zr], [a, zr]], s, { broken: (i + brk) % 4 === 1 && brk > 0 }); }
      K.pane(big ? [[X(0.8), zg], [X(0.945), zg], [X(0.905), zr], [X(0.8), zr]] : [[X(0.69), zg], [X(0.875), zg], [X(0.795), zr], [X(0.69), zr]], s);
      wx.forEach(function (x, k) { K.arch(x, h - 0.12, s, r + 0.6, r, c, PAINT); K.wheel(x, s * (h - 0.25), s, r, 4, o.flat === k + (s > 0 ? 0 : 2)); });
      K.tube([X(big ? 0.93 : 0.86), s * (h - 0.6), bz + 1.6], [X(big ? 0.95 : 0.88), s * (h + 2.2), bz + 3.4], 0.2, 5, DARK, METAL); K.box(X(big ? 0.94 : 0.87), s > 0 ? h + 1.4 : -h - 3.2, bz + 1.6, X(big ? 0.94 : 0.87) + 0.8, s > 0 ? h + 3.2 : -h - 1.4, bz + 5.4, DARK, RUB, 0.3);
      K.lamp(X(0.985), s > 0 ? h * 0.6 : -h + 1.5, z0 + 3.1, X(1) + 0.15, s > 0 ? h - 1.5 : -h * 0.6, z0 + 5.6, LITE); K.lamp(X(0.98), s > 0 ? h - 1.7 : -h + 0.7, z0 + 3.2, X(0.995), s > 0 ? h - 0.7 : -h + 1.7, z0 + 5.4, AMBER);
      K.lamp(X(0) - 0.15, s > 0 ? h - 2.7 : -h + 1.2, z0 + 3, X(0.015), s > 0 ? h - 1.2 : -h + 2.7, z0 + 8, RED);
    }
    K.shield([X(big ? 0.966 : 0.902), nz + 0.8], [X(big ? 0.912 : 0.802), H - 0.6], h - 1.5, wr - 0.8, { bow: 0.5, broken: brk === 1 }); K.shield([X(0) - 0.02, bz + 0.8], [X(0) + 0.02, H - 2.4], h - 2.6, wr - 2.2, { back: 1, broken: brk === 2 });
    K.bumper(X(1) + 0.3, 1, h + 0.15, z0 - 0.3, z0 + 2.3, big ? [150, 152, 156] : DARK, big ? METAL : RUB); K.bumper(X(0) - 0.3, -1, h + 0.15, z0 - 0.3, z0 + 2, DARK, RUB); if (o.dest) sign(K, o, X(big ? 0.93 : 0.835), H, big);
    var pl = plateOf(R); K.plate(X(1) + 0.94, z0 + 0.4, 1, pl); K.plate(X(0) - 0.94, z0 + 0.3, -1, pl); K.tube([X(0.04), h * 0.55, z0 - 0.4], [X(0) - 1.2, h * 0.55, z0 - 0.5], 0.45, 7, [66, 62, 60], METAL);
    if (o.up) belly(K, X, h, z0, wx, r); else rack(K, o, X(0.07), X(big ? 0.62 : 0.68), wr - 1.6, H + 0.4);
    return K;
  }
  function belly(K, X, h, z, wx, r) {   // la panza de la volcada: largueros, travesaños, cardán, ejes, tanque, silenciador, óxido
    var FR = [74, 70, 70], RU = [112, 66, 44], ST = [98, 98, 104], i, s;
    K.box(X(0.02), -h + 1.4, z - 0.25, X(0.97), h - 1.4, z + 0.1, [66, 58, 54], PLAIN, 0); for (s = -1; s < 2; s += 2) K.box(X(0.03), s * 5 - 0.8, z - 1.7, X(0.95), s * 5 + 0.8, z, FR, METAL, 0.2);
    for (i = 0; i < 7; i++) K.box(X(0.08 + i * 0.135), -h + 2, z - 1, X(0.08 + i * 0.135) + 1.1, h - 2, z, i % 3 ? FR : RU, METAL, 0.15);
    wx.forEach(function (x) { K.tube([x, -h + 1, r], [x, h - 1, r], 0.8, 8, ST, METAL); for (s = -1; s < 2; s += 2) { K.box(x - 6, s * 7 - 0.6, z - 1.6, x + 6, s * 7 + 0.6, z - 0.9, [58, 54, 54], METAL, 0.2); K.tube([x + 1.4, s * 8.4, z - 0.4], [x, s * 8.4, r + 0.4], 0.5, 6, [150, 60, 40], PAINT); } });
    K.ell([wx[0], 0, r - 0.2], [2.4, 2.6, 2.1], 12, ST, METAL); K.tube([wx[0] + 2, 0, r - 0.3], [wx[1] - 8, 0, z - 0.8], 0.75, 9, [128, 126, 126], METAL); K.box(wx[1] - 9, -2.6, z - 2.6, wx[1] + 3, 2.6, z, [84, 82, 84], METAL, 0.6);
    K.box(X(0.36), 5.9, z - 3, X(0.56), h - 1.6, z, [54, 56, 62], METAL, 0.7); K.tube([X(0.1), -7.6, z - 1.3], [X(0.3), -7.6, z - 1.3], 1.4, 10, RU, METAL); K.tube([X(0.3), -7.6, z - 1.3], [wx[1] - 4, -3.4, z - 1.3], 0.45, 7, RU, METAL); K.tube([X(0.0), -7.6, z - 1.1], [X(0.1), -7.6, z - 1.3], 0.45, 7, RU, METAL);
  }
  function this_board(K, a, b, z0, z1, s) {   // luna tapiada con tablas: tres tablas chuecas
    var R = K.R, n = 3, i, hh = (z1 - z0) / n, y; K.pane([[a, z0], [b, z0], [b, z1], [a, z1]], s, { open: true });
    for (i = 0; i < n; i++) { y = K.yAt((a + b) / 2, z0 + hh * (i + 0.5)); var c = [120 + R() * 30, 78 + R() * 22, 46 + R() * 14]; K.box(a - 0.5, s > 0 ? y : -y - 0.55, z0 + hh * i + 0.15, b + 0.5, s > 0 ? y + 0.55 : -y, z0 + hh * (i + 1) - 0.25, c, PLAIN, 0.1); }
  }
  function sign(K, o, x, H, big) {   // letrero de la ruta sobre el parabrisas
    K.A.paint('W', function (g) { g.fillStyle = '#fff'; g.fillRect(-1.2, -1.2, 2.4, 2.4); });
    K.box(x - 1.2, -4.6, H - 0.2, x + 0.6, 4.6, H + 2.4, [32, 32, 36], RUB, 0.25);
    // el texto sale del costado (ya pintado): se copia la zona de las letras del destino en la muestra C no hace falta: panel ámbar liso
    K.box(x + 0.6, -4, H + 0.25, x + 0.75, 4, H + 1.95, s1Light(o.s1), PLAIN, 0.02);
  }
  function s1Light(c) { var k = 200 / Math.max(60, lum(c)); return [Math.min(255, c[0] * k * 0.6 + 70), Math.min(255, c[1] * k * 0.6 + 70), Math.min(255, c[2] * k * 0.6 + 60)]; }
  function rack(K, o, x0, x1, w, z) {   // parrilla y lo que lleva la gente: tanque, costales, colchón, balón, llanta
    var R = K.R, s, i, t = o.load | 0; for (s = -1; s < 2; s += 2) { K.tube([x0, s * w, z + 1.5], [x1, s * w, z + 1.5], 0.24, 6, [92, 94, 100], METAL); for (i = 0; i < 5; i++) { var x = x0 + (x1 - x0) * i / 4; K.tube([x, s * w, z - 0.3], [x, s * w, z + 1.5], 0.2, 5, [92, 94, 100], METAL); } }
    for (i = 0; i < 5; i++) { var xx = x0 + (x1 - x0) * i / 4; K.tube([xx, -w, z + 0.9], [xx, w, z + 0.9], 0.2, 5, [92, 94, 100], METAL); }
    var m = x0 + (x1 - x0) * 0.27, z1 = z + 1.1, sack = [176, 138, 84];
    if (t === 0) { K.tube([m - 6, 0, z1 + 3.2], [m + 6, 0, z1 + 3.2], 3.2, 14, [70, 108, 170], PLAIN); [-3, 0, 3].forEach(function (d) { K.tube([m + d - 0.25, 0, z1 + 3.2], [m + d + 0.25, 0, z1 + 3.2], 3.36, 14, [196, 178, 130], PLAIN); }); for (i = 0; i < 3; i++) K.ell([x0 + (x1 - x0) * (0.6 + i * 0.12), (i - 1) * 3, z1 + 1.9], [3.1, 2.5, 1.9], 10, [sack[0] - i * 14, sack[1] - i * 12, sack[2] - i * 8], PLAIN); K.ell([x1 - 3.2, 3.4, z1 + 2], [2, 2, 2], 10, [232, 116, 34], PLAIN); }
    else if (t === 1) { var n = 16, r1 = 4, r2 = 1.3, c = [m + 6, 0]; for (i = 0; i < n; i++) { var a = i / n * 6.283, b = (i + 1) / n * 6.283; K.tube([c[0] + Math.cos(a) * r1, c[1] + Math.sin(a) * r1, z1 + 1.2], [c[0] + Math.cos(b) * r1, c[1] + Math.sin(b) * r1, z1 + 1.2], r2, 7, [30, 30, 34], RUB); } K.tube([x0 + 2, -w + 2, z1 + 0.5], [x1 - 3, -w + 2.6, z1 + 0.6], 0.5, 6, [168, 136, 84], PLAIN); K.tube([x0 + 1, -w + 3.4, z1 + 0.5], [x1 - 6, -w + 3.2, z1 + 0.6], 0.5, 6, [150, 118, 70], PLAIN); }
    else if (t === 2) { K.box(m - 6, -w + 1.4, z1, m + 8, w - 1.4, z1 + 2.6, [214, 200, 164], PLAIN, 0.6); K.box(m - 5.4, -w + 1.2, z1 + 2.6, m + 7, w - 1.8, z1 + 4.6, [186, 172, 140], PLAIN, 0.6); [m - 2, m + 4].forEach(function (d) { K.box(d - 0.2, -w + 1, z1 + 0.1, d + 0.2, w - 1, z1 + 4.8, [54, 70, 110], PLAIN, 0.02); }); K.box(x1 - 9, -w + 2.4, z1, x1 - 2, w - 2.4, z1 + 3.4, [104, 108, 118], PLAIN, 0.3); }
  }

  /* ---------------- Mototaxi ---------------- */
  function moto(o) {
    var L = o.L, W = o.W, H = L * 0.72, K = new Kit(L, W, H + 1, o.seed), A = K.A, R = K.R, c = o.col, h = W / 2, X = function (f) { return (f - 0.5) * L; }, z0 = 3.2, bz = z0 + (H - z0) * 0.42, r = 4, i, s;
    var st = [{ x: X(0.0), w: h - 0.7, b: bz - 0.5, t: bz - 0.5 }, { x: X(0.02), w: h - 0.1, b: bz, t: bz }, { x: X(0.5), w: h, b: bz, t: bz }, { x: X(0.53), w: h - 0.1, b: bz - 2, t: bz - 2 }];
    ['A', 'B'].forEach(function (rg) { A.paint(rg, function (g) { rect(g, -L, -1, L, H + 3, css(c)); var gr = g.createLinearGradient(0, z0, 0, bz); gr.addColorStop(0, css(c, 0.66)); gr.addColorStop(1, css(c, 1.12)); g.fillStyle = gr; g.fillRect(-L, z0 - 1, 2 * L, bz - z0 + 2); rect(g, -L, bz - 1, L, bz - 0.55, 'rgba(255,240,200,.85)'); rect(g, -L, z0, L, z0 + 0.7, 'rgba(20,20,22,.8)'); letters(g, rg, o.txt, X(0.27), bz - 3, 3, '#fff3d8', L * 0.4, '"Brush Script MT", "Comic Sans MS", cursive'); weather(g, R, X(0), X(0.56), z0, bz, 0.8); }); });
    A.paint('T', function (g) { rect(g, -L, -W, L, W, css(o.top)); for (i = 0; i < 60; i++) { g.fillStyle = 'rgba(104,88,64,' + R() * 0.3 + ')'; g.beginPath(); g.ellipse((R() - 0.5) * L, (R() - 0.5) * W, 0.4 + R() * 2.4, 0.4 + R() * 1.2, 0, 0, 7); g.fill(); } });
    ['F', 'K'].forEach(function (rg) { A.paint(rg, function (g) { rect(g, -W, -1, W, H + 3, css(c, 0.95)); rect(g, -W, bz - 1, W, bz - 0.55, 'rgba(255,240,200,.85)'); letters(g, 'A', rg === 'K' ? o.txt : '', 0, bz - 3.6, 2.6, '#fff3d8', W * 0.7); weather(g, R, -h, h, z0, bz, 0.6); }); });
    wheelTex(A, R, '#a9adb2'); K.body(st, z0, 0); K.box(X(0.035), -h + 1.3, bz - 0.4, X(0.495), h - 1.3, bz + 0.34, [46, 42, 44], RUB, 0.1);
    K.box(X(0.06), -h + 1.6, bz - 0.6, X(0.3), h - 1.6, bz + 1.2, SEAT, RUB, 0.5); K.box(X(0.03), -h + 1.6, bz + 0.4, X(0.09), h - 1.6, bz + 6.6, SEAT, RUB, 0.5);   // asiento del pasajero
    // techo de lona con flecos, sobre cuatro parantes
    var zt = H - 1.4, cv = 7, w = h + 0.5, M = K.M, Wt = [1, 1, 1], xa = X(-0.01), xb = X(0.76);
    for (i = 0; i < cv; i++) { var y0 = -w + 2 * w * i / cv, y1 = -w + 2 * w * (i + 1) / cv, q0 = zt + 1.5 * (1 - Math.pow(y0 / w, 4)), q1 = zt + 1.5 * (1 - Math.pow(y1 / w, 4)), a = [xa, y0, q0], b = [xb, y0, q0], d = [xb, y1, q1], e = [xa, y1, q1]; M.quad(a, b, d, e, [A.top(a), A.top(b), A.top(d), A.top(e)], Wt, -0.2, 0.7); K.M.quad([xa, y1, q1 - 0.35], [xb, y1, q1 - 0.35], [xb, y0, q0 - 0.35], [xa, y0, q0 - 0.35], [A.white, A.white, A.white, A.white], [0.22, 0.2, 0.18], PLAIN); }
    for (s = -1; s < 2; s += 2) { K.box(xa, s > 0 ? w - 0.25 : -w - 0.1, zt - 1.3, xb, s > 0 ? w + 0.1 : -w + 0.25, zt + 0.25, o.top.map(function (v) { return v * 0.85; }), -0.2, 0.05); for (i = 0; i < 14; i++) { var fx = xa + (xb - xa) * (i + 0.5) / 14; K.M.tri([fx - s * 0.9, s * (w + 0.02), zt - 1.3], [fx + s * 0.9, s * (w + 0.02), zt - 1.3], [fx, s * (w + 0.02), zt - 2.5], A.white, A.white, A.white, i % 2 ? [0.86, 0.72, 0.2] : f01(c), -0.2); K.M.tri([fx + s * 0.9, s * (w - 0.02), zt - 1.3], [fx - s * 0.9, s * (w - 0.02), zt - 1.3], [fx, s * (w - 0.02), zt - 2.5], A.white, A.white, A.white, i % 2 ? [0.7, 0.58, 0.16] : f01(c, 0.8), -0.2); }
      [X(0.02), X(0.5)].forEach(function (x) { K.tube([x, s * (h - 0.5), bz - 0.5], [x, s * (h - 0.3), zt], 0.3, 6, [70, 72, 78], METAL); }); K.tube([X(0.5), s * (h - 0.3), zt], [X(0.74), s * (h - 1.5), zt], 0.26, 6, [70, 72, 78], METAL); K.tube([X(0.62), s * (h - 3), bz], [X(0.74), s * (h - 1.6), zt], 0.26, 6, [70, 72, 78], METAL);
      K.arch(X(0.2), h - 0.1, s, r + 0.5, r, c, PAINT); K.wheel(X(0.2), s * (h + 0.7), s, r, 2.6, false); K.lamp(X(0) - 0.2, s > 0 ? h - 2.4 : -h + 1, z0 + 2.4, X(0.015), s > 0 ? h - 1 : -h + 2.4, z0 + 4, RED); }
    // la moto: tanque, asiento, motor, horquilla, timón, faro, tapabarro
    K.box(X(0.55), -1.5, 4.4, X(0.74), 1.5, 7.6, [84, 86, 92], METAL, 0.4); K.ell([X(0.68), 0, 10], [4.2, 1.9, 1.9], 12, c, PAINT); K.box(X(0.48), -1.7, 9.2, X(0.62), 1.7, 10.8, DARK, RUB, 0.6);
    var fw = X(0.9), hx = X(0.79); for (s = -1; s < 2; s += 2) { K.tube([fw, s * 1.5, r], [hx, s * 1.5, 13.4], 0.36, 7, CHROME, METAL); K.tube([hx, s * 0.6, 13.6], [hx - 1.4, s * 5, 14.8], 0.28, 6, DARK, METAL); K.tube([hx - 1.4, s * 3.6, 14.4], [hx - 1.5, s * 5.6, 14.9], 0.46, 6, DARK, RUB); }
    K.wheel(fw, 0.85, 1, r, 1.7, false); K.wheel(fw, -0.85, -1, r, 1.7, false); K.ell([hx + 1.2, 0, 12], [1.5, 1.6, 1.6], 10, [60, 62, 68], METAL); K.ell([hx + 1.9, 0, 12], [1, 1.35, 1.35], 10, LITE, GLASS);
    for (i = 0; i < 12; i++) { var t0 = 0.35 + i * 0.2, t1 = t0 + 0.2, w1 = A.white, U1 = [w1, w1, w1, w1], c1 = f01(c), fp = function (t, rr, y) { return [fw + Math.cos(t) * rr, y, r + Math.sin(t) * rr]; }; K.M.quad(fp(t1, r + 0.9, 1.5), fp(t1, r + 0.9, -1.5), fp(t0, r + 0.9, -1.5), fp(t0, r + 0.9, 1.5), U1, c1, PAINT, 0.6); K.M.quad(fp(t0, r + 0.6, 1.5), fp(t0, r + 0.6, -1.5), fp(t1, r + 0.6, -1.5), fp(t1, r + 0.6, 1.5), U1, [0.1, 0.1, 0.11], PLAIN, 0.6); for (s = -1; s < 2; s += 2) { var q3 = [fp(t0, r + 0.9, s * 1.5), fp(t1, r + 0.9, s * 1.5), fp(t1, r + 0.3, s * 1.65), fp(t0, r + 0.3, s * 1.65)]; if (s > 0) K.M.quad(q3[3], q3[2], q3[1], q3[0], U1, c1, PAINT, 0.6); else K.M.quad(q3[0], q3[1], q3[2], q3[3], U1, c1, PAINT, 0.6); } }
    // parabrisas de mica (el que maneja no lo ve: taparía la calle)
    if (!o.sinMica) K.M.quad([X(0.78), -h + 3, bz + 1.5], [X(0.78), h - 3, bz + 1.5], [X(0.745), h - 2, zt], [X(0.745), -h + 2, zt], [A.uv('G', 0, 1), A.uv('G', 1, 1), A.uv('G', 1, 0), A.uv('G', 0, 0)], [1.15, 1.15, 1.15], GLASS); if (!o.sinMica) K.M.quad([X(0.775), h - 3, bz + 1.5], [X(0.775), -h + 3, bz + 1.5], [X(0.74), -h + 2, zt], [X(0.74), h - 2, zt], [A.white, A.white, A.white, A.white], [0.2, 0.25, 0.27], GLASS);
    K.plate(X(0) - 0.12, z0 + 0.4, -1, plateOf(R)); return K;
  }

  /* ---------------- Tráiler: contenedor corrugado, chasis y tracto ---------------- */
  function truck(o) {
    var L = o.L, W = o.W, H = 58, K = new Kit(L, W, H + 1, o.seed), A = K.A, R = K.R, h = W / 2, X = function (f) { return (f - 0.5) * L; }, cab = o.cabL || 38, xc = L / 2 - cab, z0 = 14, i, s, box = o.box, c = o.col, boxE = xc - 12, cz = 44;
    var bx0 = -L / 2 + 1;
    function corr(g, x0, x1, a, b, col) { rect(g, x0, a, x1, b, css(col)); for (var x = x0; x < x1; x += 2.6) { rect(g, x, a + 1.6, x + 0.9, b - 1.6, css(col, 0.68)); rect(g, x + 0.9, a + 1.6, x + 1.4, b - 1.6, css(col, 1.22)); } }
    ['A', 'B'].forEach(function (rg) {
      A.paint(rg, function (g) {
        rect(g, -L, -1, L, H + 3, css(c)); if (box) { corr(g, bx0, boxE, z0, H, box); rect(g, bx0, H - 2, boxE, H + 2, css(box, 0.8)); rect(g, bx0, z0, boxE, z0 + 1.8, css(box, 0.6)); letters(g, rg, o.txt, (bx0 + boxE) / 2, z0 + 20, 9, 'rgba(240,238,226,.92)', (boxE - bx0) * 0.6); letters(g, rg, o.num, bx0 + (boxE - bx0) * (rg === 'A' ? 0.24 : 0.76), H - 8, 3.2, 'rgba(240,238,226,.85)', 30); }
        rect(g, xc, z0 - 6, L, cz + 2, css(c)); rect(g, xc, z0 - 6, L, z0 - 3, css(c, 0.5)); line(g, [[xc + 8, z0 - 3], [xc + 8, cz - 2], [L / 2 - 8, cz - 2], [L / 2 - 6, z0 + 10], [L / 2 - 8, z0 - 3]], 'rgba(10,10,12,.8)', 0.3); rect(g, xc + 9.4, z0 + 9, xc + 12.4, z0 + 9.8, '#17171a');
        for (i = 0; i < 7; i++) rect(g, xc + 1.6, z0 + 6 + i * 2.2, xc + 6, z0 + 7.2 + i * 2.2, 'rgba(12,12,14,.75)'); weather(g, R, -L / 2, L / 2, z0 - 4, H, 1.2);
      });
    });
    A.paint('T', function (g) { rect(g, -L, -W, L, W, css(c, 1.05)); if (box) { rect(g, bx0, -W, boxE, W, css(box, 1.05)); for (var x = bx0; x < boxE; x += 2.6) rect(g, x, -W, x + 1, W, css(box, 0.78)); } for (i = 0; i < 160; i++) { g.fillStyle = 'rgba(' + (R() < 0.5 ? '112,96,72' : '126,66,36') + ',' + R() * 0.32 + ')'; g.beginPath(); g.ellipse((R() - 0.5) * L, (R() - 0.5) * W, 0.6 + R() * 5, 0.4 + R() * 1.6, 0, 0, 7); g.fill(); } });
    A.paint('F', function (g) { rect(g, -W, -1, W, H + 3, css(c)); rect(g, -h * 0.7, z0 - 2, h * 0.7, z0 + 11, '#111114'); for (i = 0; i < 9; i++) rect(g, -h * 0.7, z0 - 1 + i * 1.3, h * 0.7, z0 - 0.5 + i * 1.3, '#888c92'); weather(g, R, -h, h, z0 - 4, cz, 0.8); });
    A.paint('K', function (g) { rect(g, -W, -1, W, H + 3, css(box || c)); if (box) { rect(g, -0.2, z0, 0.2, H, '#101012'); [-h * 0.72, -h * 0.28, h * 0.28, h * 0.72].forEach(function (y) { rect(g, y - 0.35, z0 + 1, y + 0.35, H - 1, '#a7aaae'); rect(g, y - 1.2, z0 + 15, y + 1.2, z0 + 16, '#77797d'); }); letters(g, 'A', o.txt, 0, H - 8, 3, 'rgba(240,238,226,.9)', W * 0.8); } weather(g, R, -h, h, z0, H, 1); });
    wheelTex(A, R); K.st = [{ x: -L, w: h, b: H, t: H }, { x: L, w: h, b: H, t: H }];
    function panel(a, b, d, e, uv) { K.M.quad(a, b, d, e, [a, b, d, e].map(function (p) { return A[uv](p); }), [1, 1, 1], PAINT); }
    if (box) {
      var x0 = bx0, x1 = boxE; panel([x1, h, z0], [x0, h, z0], [x0, h, H], [x1, h, H], 'side'); panel([x0, -h, z0], [x1, -h, z0], [x1, -h, H], [x0, -h, H], 'side'); panel([x0, -h, H], [x1, -h, H], [x1, h, H], [x0, h, H], 'top'); panel([x0, h, z0], [x0, -h, z0], [x0, -h, H], [x0, h, H], 'end');
      K.box(x1 - 0.1, -h, z0, x1 + 0.1, h, H, box, PAINT, 0); K.box(x0, -h, z0 - 0.3, x1, h, z0 + 0.1, [40, 40, 44], METAL, 0); for (s = -1; s < 2; s += 2) { [x0, x1 - 1.4].forEach(function (x) { K.box(x, s > 0 ? h - 1 : -h - 0.35, z0, x + 1.4, s > 0 ? h + 0.35 : -h + 1, H, box.map(function (v) { return v * 0.72; }), PAINT, 0.1); }); K.box(x0, s > 0 ? h - 0.6 : -h - 0.3, H - 1.5, x1, s > 0 ? h + 0.3 : -h + 0.6, H + 0.2, box.map(function (v) { return v * 0.75; }), PAINT, 0.1); K.box(x0, s > 0 ? h - 0.6 : -h - 0.3, z0 - 0.4, x1, s > 0 ? h + 0.3 : -h + 0.6, z0 + 1.3, box.map(function (v) { return v * 0.6; }), PAINT, 0.1); K.lamp(x0 - 0.4, s > 0 ? h - 3 : -h + 1, z0 - 3.4, x0 + 0.4, s > 0 ? h - 1 : -h + 3, z0 - 1.8, RED); }
    }
    for (s = -1; s < 2; s += 2) K.box(-L / 2 + 0.5, s * 4 - 0.9, 8.6, L / 2 - 8, s * 4 + 0.9, 11.4, [44, 44, 50], METAL, 0.15); for (i = 0; i < 6; i++) K.box(-L / 2 + 4 + i * (L - 30) / 6, -h + 2, 9, -L / 2 + 5.4 + i * (L - 30) / 6, h - 2, 10.8, [40, 40, 46], METAL, 0.1); if (!box) K.tube([xc - 14, 0, 11], [xc - 14, 0, 12.6], 6.5, 16, [58, 58, 64], METAL);
    // cabina
    var st = [{ x: xc, w: h - 0.6, b: cz * 0.62, t: cz - 0.6, wt: h - 1.5 }, { x: xc + 1.2, w: h, b: cz * 0.62, t: cz, wt: h - 0.9 }, { x: L / 2 - 9, w: h, b: cz * 0.62, t: cz, wt: h - 0.9 }, { x: L / 2 - 7.4, w: h, b: cz * 0.62, t: cz - 0.6, wt: h - 0.9 }, { x: L / 2 - 2, w: h - 0.2, b: cz * 0.6, t: cz * 0.6 + 0.8, wt: h - 1 }, { x: L / 2 - 1.2, w: h - 0.4, b: cz * 0.58, t: cz * 0.58 }, { x: L / 2, w: h - 1.6, b: cz * 0.55, t: cz * 0.55 }];
    K.body(st, z0 - 6, 0.8); K.shield([L / 2 - 2, cz * 0.6 + 0.9], [L / 2 - 7.2, cz - 0.7], h - 1.6, h - 2, { bow: 0.5, broken: true });
    for (s = 1; s > -2; s -= 2) { K.pane([[xc + 10, cz * 0.62 + 1], [L / 2 - 4.2, cz * 0.62 + 1], [L / 2 - 8.4, cz - 2.2], [xc + 10, cz - 2.2]], s, { broken: s > 0 }); K.tube([xc - 3, s * (h - 2), 10], [xc - 3, s * (h - 2), cz + 6], 1.25, 10, CHROME, METAL); K.tube([xc - 3, s * (h - 2), cz + 6], [xc - 4.6, s * (h - 2), cz + 8.4], 1.25, 10, [60, 58, 58], METAL); K.box(xc - 13, s > 0 ? h - 4.5 : -h, 5, xc - 5, s > 0 ? h : -h + 4.5, 10.4, CHROME, METAL, 1.2); K.box(L / 2 - 5, s > 0 ? h + 0.6 : -h - 2.4, cz * 0.64, L / 2 - 4, s > 0 ? h + 2.4 : -h - 0.6, cz * 0.82, DARK, RUB, 0.3);
      K.lamp(L / 2 - 1, s > 0 ? h * 0.74 : -h + 1.4, z0 - 4, L / 2 + 0.3, s > 0 ? h - 1.4 : -h * 0.74, z0 - 0.5, LITE); o.wx.forEach(function (x, k) { var fr = x > xc; if (fr) K.arch(x, h - 0.1, s, 8.2, 7, c, PAINT); K.wheel(x, s * (h + 0.1), s, 7, fr ? 4.6 : 7.5, false); }); }
    K.box(L / 2 - 1, -h, z0 - 8.4, L / 2 + 1.4, h, z0 - 4.4, CHROME, METAL, 0.5); K.box(L / 2 - 9, -h + 1, cz + 0.4, L / 2 - 7.6, h - 1, cz + 2, DARK, RUB, 0.3); [-6, -3, 0, 3, 6].forEach(function (y) { K.lamp(L / 2 - 7.6, y - 0.5, cz + 0.7, L / 2 - 7.2, y + 0.5, cz + 1.7, AMBER); }); K.plate(L / 2 + 1.44, z0 - 7.4, 1, plateOf(R)); return K;
  }

  /* ---------------- Del sprite a la malla ---------------- */
  var YELLOW = [214, 170, 40], NAMES = { blue: 'FLACA', red: 'ZULY', pink: 'CHOLO' };
  function hueName(c) { var h = hue(c); return h > 180 && h < 265 ? 'blue' : h >= 290 && h < 345 ? 'pink' : h > 38 && h < 75 ? 'yellow' : 'red'; }
  function bodyCol(I, f0, f1) { var l = I.top(f0, f1, function (c) { return lum(c) > 72 && !isRust(c); }); return l[0] ? l[0].slice(0, 3) : [150, 152, 158]; }
  function hash(s) { var h = 7; for (var i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) & 0xffffff; return h + 1; }
  // kind → constructor. dir: 1 = mira al este, −1 = oeste, 'n' = norte, 's' = sur; up = volcada
  function build(pr, s) {
    var k0 = pr.k, k = k0 === 'combiW' ? 'combiE' : k0.replace(/W$/, ''), I = read(s); if (!I) return null;
    var v = pr.v | 0, W = /W$/.test(k0) || (k === 'tracto' && pr.dir === 'W'), dir = W ? -1 : 1, K = null, cx = (I.x0 + I.x1 + 1) / 2 - I.ax, fh = Math.max(4, pr.fh || 0), yaw = null, up = false, wd, L = I.L, cy;
    var seed = hash(k + v), base;
    if (k === 'carVar' || k === 'tico') {
      base = bodyCol(I, 0.45, 0.85); wd = k === 'tico' ? 21 : 24; var taxi = k === 'carVar' && hue(base) > 28 && hue(base) < 60 && sat(base) > 25;
      K = car({ L: L, W: wd, tico: k === 'tico', col: base, seed: seed, taxi: taxi, broken: pr.sano ? 0 : 1 + v % 3, flat: !pr.sano && v % 3 === 1 ? 0 : -1, chrome: v % 2 === 0, odd: v % 3 === 0 && k === 'carVar' ? [116, 66, 52] : null });
    } else if (k === 'car' || k === 'br_autoAbandonado') {   // de punta: el dibujo se ve desde arriba y mira al norte
      L = Math.max(54, Math.min(66, fh + 8)); wd = 24; K = car({ L: L, W: wd, col: bodyCol(I, 0.2, 0.9), seed: seed, broken: 1 + v % 3, flat: v % 2 ? 1 : -1, chrome: true }); yaw = 'n';
    } else if (/^(combi|combiE|custer|custerE|combiN|combiS)$/.test(k)) {
      var big = /custer/.test(k), pt = /[NS]$/.test(k), viv = I.top(pt ? 0.75 : 0.42, 0.95, vivid), a = viv[0] || [70, 104, 176], b = null; if (k === 'combi') { up = true; viv = I.top(0.5, 1, vivid); a = viv[0] || a; }
      for (var i = 1; i < viv.length && !b; i++) { var dh = Math.abs(hue(viv[i]) - hue(a)); if (Math.min(dh, 360 - dh) > 25) b = viv[i]; }
      var nm = hueName(a), txt = big ? 'CHALACA EXPRESS' : nm === 'blue' ? 'RUTA 77' : nm === 'yellow' ? 'RUTA 18' : 'RUTA 52';
      if (pt) L = Math.max(66, Math.min(78, fh + 12)); wd = big ? 28 : 26;
      K = bus({ L: L, W: wd, big: big, col: [172, 174, 178], s1: a.slice(0, 3), s2: (b || (nm === 'yellow' ? [66, 96, 160] : YELLOW)).slice(0, 3), txt: txt, dest: big ? 'EXPRESO' : 'CALLAO', seed: seed, broken: pr.sano ? 0 : 1 + v % 3, up: up, load: up ? 9 : nm === 'blue' ? 0 : nm === 'yellow' ? 2 : 1, flat: v % 3 === 1 ? 0 : -1 }); if (pt) yaw = /S$/.test(k) ? 's' : 'n';
    } else if (k === 'si_bus') {   // bus del Corredor: v 1 mira al oeste
      wd = 28; if (v % 2) dir = -1; K = bus({ L: L, W: wd, big: true, col: [184, 32, 42], s1: [184, 32, 42], s2: [236, 228, 214], txt: 'JAVIER PRADO', dest: '201', seed: seed, broken: pr.sano ? 0 : 1 + v % 3, up: false, load: 9, flat: -1 });
    } else if (k === 'si_serenazgo') {   // patrulla blanca con su franja y la circulina
      wd = 24; K = car({ L: L, W: wd, col: [222, 226, 228], seed: seed, broken: pr.sano ? 0 : 1, flat: -1, chrome: false, liv: [[42, 98, 208], 'SERENAZGO'] }); var zc = K.H; K.box(-3, -7, zc - 0.4, 3, 7, zc + 0.5, [30, 30, 34], METAL, 0.2); K.lamp(-1.6, -6.6, zc + 0.5, 1.6, -0.3, zc + 2.4, [226, 40, 44]); K.lamp(-1.6, 0.3, zc + 0.5, 1.6, 6.6, zc + 2.4, [50, 110, 236]);
    } else if (k === 'mototaxi' || k === 'mototaxiVar') {
      var vv = I.top(0.4, 0.85, vivid), mc = vv[0] || [190, 48, 40], tp = I.top(0, 0.16, function (q) { return lum(q) > 60; })[0] || [214, 200, 160]; K = moto({ sinMica: pr.dentro, L: L, W: 19, col: mc.slice(0, 3), top: tp.slice(0, 3), txt: NAMES[hueName(mc)] || 'ZULY', seed: seed }); wd = 19;
    } else if (/^(tracto|trailer|trailerLargo)$/.test(k)) {
      var tr = k !== 'tracto', bc = tr ? I.top(0.3, 0.6, function (q) { return lum(q) > 45 && !isRust(q); })[0] : null, cc = null, wx = wheelsOf(s, I); if (W) wx = wx.map(function (x) { return -x; });
      var px = s.getContext('2d').getImageData(0, 0, I.w, I.h).data, cnt = {}, best = 0; for (var y = I.y0 + Math.round(I.H * 0.3); y < I.y0 + I.H * 0.72; y++) for (var x = 0; x < 34; x++) { var xx = W ? I.x0 + x : I.x1 - x, q = (y * I.w + xx) * 4, cl = [px[q], px[q + 1], px[q + 2]]; if (px[q + 3] < 250 || lum(cl) < 80 || isRust(cl)) continue; var ky = (cl[0] >> 5) + '' + (cl[1] >> 5) + (cl[2] >> 5); cnt[ky] = (cnt[ky] || 0) + 1; if (cnt[ky] > best) { best = cnt[ky]; cc = cl; } }
      var blue = bc && hueName(bc) === 'blue' && sat(bc) > 50; wd = 30; K = truck({ L: L, W: wd, col: cc || [170, 172, 176], box: bc ? bc.slice(0, 3) : null, txt: blue ? 'ANDESLINE' : 'CSVU', num: blue ? 'ALNU 301774 7' : 'CSVU 458120 3', wx: wx.length > 2 ? wx : [-L * 0.3, -L * 0.2, L * 0.02, L * 0.12, L * 0.39], seed: seed });
    }
    if (!K) return null;
    var c, sn; cy = 1 - (yaw ? fh / 2 : wd / 2) - (yaw ? 0 : 0); if (!yaw) cy = Math.min(1.5 - wd / 2 + 0, 1 - fh / 2 - 2);
    // giro: 1 = este, −1 = oeste (media vuelta, no espejo: las letras se leen), norte y sur a un cuarto
    var an = yaw === 'n' ? -Math.PI / 2 : yaw === 's' ? Math.PI / 2 : dir < 0 ? Math.PI : 0; c = Math.round(Math.cos(an)); sn = Math.round(Math.sin(an)); var top = K.H + (up ? 0.9 : 0), tilt = up ? 0.045 : 0;
    if (pr.libre) { cx = 0; cy = 0; }   // la que se maneja gira sobre su centro (coche.js)
    return K.done({ p: function (p) { var x = p[0], y = p[1], z = p[2]; if (up) { z = top - z + 0.2 + tilt * y; y = -y; } return [cx + x * c - y * sn, cy + x * sn + y * c, z]; } });
  }
  function wheelsOf(s, I) {   // corridas opacas en la última fila = ruedas
    var d = s.getContext('2d').getImageData(0, I.y1 - 1, I.w, 1).data, o = [], x = I.x0; while (x <= I.x1) { if (d[x * 4 + 3] < 250) { x++; continue; } var e = x; while (e + 1 <= I.x1 && d[(e + 1) * 4 + 3] >= 250) e++; if (e - x >= 2 && e - x < 18) o.push((x + e + 1) / 2 - (I.x0 + I.x1 + 1) / 2); x = e + 1; } return o;
  }
  var OK = /^(carVar|tico|car|br_autoAbandonado|combi|combiE|combiN|combiS|custer|custerE|mototaxi|mototaxiVar|tracto|trailer|trailerLargo|si_bus|si_serenazgo)W?$/, CH = typeof WeakMap === 'function' ? new WeakMap() : null;
  function model(pr, s) {
    if (!P.on || !CH || !s || !s.width || !OK.test(pr.k)) return null;
    var e = CH.get(s); if (e) return e.m;
    var m = null, t = performance.now(); try { m = build(pr, s); } catch (er) { STATS.fails++; try { console.warn('[ACHORADO] vehiculos3d ' + pr.k, er); } catch (x) { /* nada */ } }
    if (m) { STATS.built++; STATS.ms += performance.now() - t; } CH.set(s, { m: m }); return m;
  }
  /* ---------------- Los que se manejan (coche.js): malla centrada, sin lunas rotas si anda; la cabina por dentro; bote y lancha ---------------- */
  var FREE = {};
  function free(key, fn) { if (!P.on) return null; if (FREE[key] !== undefined) return FREE[key]; var m = null; try { m = fn(); } catch (er) { STATS.fails++; try { console.warn('[ACHORADO] vehiculos3d ' + key, er); } catch (x) { /* nada */ } } return (FREE[key] = m || null); }
  function libre(pr, s) { return free(pr.k + pr.v + (pr.sano ? 's' : 'r') + (pr.dentro ? 'd' : ''), function () { pr.libre = 1; return build(pr, s); }); }
  function same(p) { return p; }
  // tablero, timón, parantes, techo y capó: lo que ve el que maneja. H = alto del carro, E = [x, y, z] de los ojos
  function cabina(key, L, W, H, E, col) {
    return free('cab' + key, function () {
      var K = new Kit(L, W, H, 5), h = W / 2, x = E[0], y = E[1], z = E[2], i, d = 9.5, dk = [34, 33, 38], gr = [58, 56, 62], n = 20, cx = x + 6.6, cz = z - 4.9, r = 2.5;
      K.box(x + d - 1.2, -h + 0.8, z - 9, x + d + 4, h - 0.8, z - 4.4, dk, RUB, 0.7); K.box(x + d - 1.7, y - 3.2, z - 5.6, x + d + 1.6, y + 3.2, z - 3.5, gr, RUB, 0.6);   // tablero y visera
      K.box(x + d - 1.75, y - 2.4, z - 5.3, x + d - 1.6, y + 2.4, z - 3.9, [18, 20, 24], GLASS, 0.05); [-1.2, 1.2].forEach(function (q) { K.ell([x + d - 1.8, y + q, z - 4.6], [0.06, 0.62, 0.62], 12, [196, 214, 190], GLASS); K.tube([x + d - 1.9, y + q, z - 4.6], [x + d - 1.9, y + q + 0.4, z - 4.25], 0.05, 4, RED, PLAIN); });
      K.box(x + d - 1.5, h * 0.12, z - 8, x + d - 0.9, h * 0.12 + 4.6, z - 5.6, [22, 22, 26], RUB, 0.2); K.box(x + d - 1.62, h * 0.12 + 0.7, z - 6.7, x + d - 1.5, h * 0.12 + 3.9, z - 6, [120, 214, 150], GLASS, 0.03);   // radio
      function w(a) { return [cx + Math.sin(a) * r * 0.42, y + Math.cos(a) * r, cz + Math.sin(a) * r * 0.9]; } for (i = 0; i < n; i++) K.tube(w(i / n * 6.2832), w((i + 1) / n * 6.2832), 0.27, 7, [24, 23, 26], RUB);
      [0.25, 2.9, 4.71].forEach(function (a) { K.tube([cx, y, cz], w(a), 0.22, 6, gr, RUB); }); K.ell([cx - 0.1, y, cz], [0.45, 0.85, 0.85], 12, gr, RUB); K.tube([cx, y, cz], [x + d, y, cz - 1.6], 0.5, 8, dk, RUB);
      [-1, 1].forEach(function (s) { K.tube([x + d + 3.4, s * (h - 0.9), z - 4.5], [x + 3, s * (h - 2), H - 0.9], 0.52, 7, col.map(function (v) { return v * 0.7; }), PAINT); K.box(x - 6, s > 0 ? h - 1.1 : -h, z - 12, x + d + 2, s > 0 ? h : -h + 1.1, z - 4.6, dk, RUB, 0.3); K.box(x - 7, s > 0 ? h - 2.2 : -h + 1.1, z - 5, x - 5.6, s > 0 ? h - 1.1 : -h + 2.2, H - 1, dk, RUB, 0.2); K.box(x + d - 1, s > 0 ? h + 0.3 : -h - 2.4, z - 4.4, x + d - 0.3, s > 0 ? h + 2.4 : -h - 0.3, z - 2.7, [40, 40, 46], RUB, 0.3); K.box(x + d - 1.08, s > 0 ? h + 0.5 : -h - 2.2, z - 4.2, x + d - 0.98, s > 0 ? h + 2.2 : -h - 0.5, z - 2.9, [150, 170, 184], GLASS, 0.02); });
      K.box(x - 9, -h + 1, H - 1, x + 3.4, h - 1, H - 0.3, [66, 62, 60], RUB, 0.2); K.box(x + 2.2, -1.5, H - 2.3, x + 2.5, 1.5, H - 1.4, [150, 170, 184], GLASS, 0.05);   // techo y retrovisor
      K.tube([x + 2.4, 0, H - 1], [x + 2.3, 0.2, H - 3.2], 0.04, 4, [226, 190, 90], PLAIN); K.ell([x + 2.3, 0.2, H - 3.5], [0.2, 0.34, 0.42], 8, [206, 40, 40], RUB);   // el chullo que cuelga del espejo
      if (L / 2 - (x + d + 4) > 5) K.box(x + d + 4, -h + 1, z - 9, L / 2, h - 1, z - 5.7, col, PAINT, 1.1);   // capó
      return K.done({ p: same });
    });
  }
  function boat(t) {   // casco abierto: piso, tablas, bancas y remos · o timón, parabrisas y motor fuera de borda
    return free('agua' + t, function () {
      var la = t === 'lancha', L = la ? 66 : 46, W = la ? 24 : 18, H = la ? 12 : 8, K = new Kit(L, W, H + 8, 9), M = K.M, w = K.A.white, U = [w, w, w, w], h = W / 2, N = 12, i, j, s;
      var out = f01(la ? [236, 238, 232] : [44, 116, 178]), band = f01(la ? [196, 48, 40] : [232, 190, 82]), inn = f01(la ? [206, 200, 186] : [150, 104, 62]), flo = la ? 5 : 3.2;
      function S_(k) { var b = Math.pow(Math.max(0, (k - 0.45) / 0.55), 2.1), q = h * (k < 0.45 ? 0.84 + 0.16 * Math.sin(k / 0.45 * 1.57) : 1 - b), up = H + (la ? 3 : 3.6) * Math.pow(k, 2.4) + (la ? 0 : 1.2 * Math.pow(1 - k, 3)); q = Math.max(0.12, q); return { x: (k - 0.5) * L - (1 - b) * 0, w: q, t: up, m: q * (0.86 - 0.3 * b), z: 1.4 + 3 * b }; }
      var T = []; for (i = 0; i <= N; i++) T.push(S_(i / N));
      function face(a, b, c, d, col, hint) { var u = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], v = [d[0] - a[0], d[1] - a[1], d[2] - a[2]], n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]]; if (n[0] * hint[0] + n[1] * hint[1] + n[2] * hint[2] >= 0) M.quad(a, b, c, d, U, col, PAINT, 0.7); else M.quad(d, c, b, a, U, col, PAINT, 0.7); }
      for (i = 0; i < N; i++) { var a = T[i], b = T[i + 1]; for (s = -1; s < 2; s += 2) {
        var zo = function (q, f) { return q.z + (q.t - q.z) * f; }, yo = function (q, f) { return s * (q.m + (q.w - q.m) * Math.pow(f, 0.6)); };
        [[-0.45, 0.35, out], [0.35, 0.72, out], [0.72, 0.9, band], [0.9, 1, out]].forEach(function (r) { var f0 = Math.max(0, r[0]), z0 = r[0] < 0 ? -2 : 0; face([a.x, yo(a, f0), z0 || zo(a, f0)], [b.x, yo(b, f0), z0 || zo(b, f0)], [b.x, yo(b, r[1]), zo(b, r[1])], [a.x, yo(a, r[1]), zo(a, r[1])], r[2], [0, s, 0.1]); });
        var ia = Math.max(0.05, a.w - 1), ib = Math.max(0.05, b.w - 1); face([a.x, s * a.w, a.t], [b.x, s * b.w, b.t], [b.x, s * ib, b.t], [a.x, s * ia, a.t], band, [0, 0, 1]); face([a.x, s * ia, a.t], [b.x, s * ib, b.t], [b.x, s * ib * 0.92, flo], [a.x, s * ia * 0.92, flo], inn, [0, -s, 0.1]); }
        face([a.x, -Math.max(0.05, a.w - 1) * 0.92, flo], [b.x, -Math.max(0.05, b.w - 1) * 0.92, flo], [b.x, Math.max(0.05, b.w - 1) * 0.92, flo], [a.x, Math.max(0.05, a.w - 1) * 0.92, flo], i % 2 || la ? inn : f01([132, 90, 54]), [0, 0, 1]); }
      var e = T[0]; face([e.x, -e.m, -2], [e.x, e.m, -2], [e.x, e.w, e.t], [e.x, -e.w, e.t], out, [-1, 0, 0]); K.box(e.x, -e.w + 0.3, flo - 1, e.x + 1.2, e.w - 0.3, e.t, la ? [214, 214, 206] : [120, 80, 48], PAINT, 0.2);
      if (la) {
        K.box(-3, -h + 2, flo, 6, h - 2, H + 1.5, [226, 226, 218], PAINT, 0.8); K.M.quad([6, -h + 2.6, H + 1.4], [6, h - 2.6, H + 1.4], [1.5, h - 3.4, H + 7], [1.5, -h + 3.4, H + 7], [K.A.uv('G', 0, 1), K.A.uv('G', 1, 1), K.A.uv('G', 1, 0), K.A.uv('G', 0, 0)], [1.1, 1.1, 1.1], GLASS);
        for (i = 0; i < 14; i++) { var q0 = i / 14 * 6.2832, q1 = (i + 1) / 14 * 6.2832; K.tube([-3.8, -4 + Math.cos(q0) * 2.4, H + 0.4 + Math.sin(q0) * 2.4], [-3.8, -4 + Math.cos(q1) * 2.4, H + 0.4 + Math.sin(q1) * 2.4], 0.25, 6, DARK, RUB); } K.tube([-3.8, -4, H + 0.4], [-2.8, -4, H + 0.4], 0.5, 8, CHROME, METAL); K.tube([-3.8, -6.3, H + 0.4], [-3.8, -1.7, H + 0.4], 0.2, 5, DARK, METAL);
        [-5, 5].forEach(function (y) { K.box(-23, y - 3.4, flo, -16, y + 3.4, flo + 3.4, [196, 48, 40], RUB, 0.5); K.box(-24.5, y - 3.4, flo + 2, -23, y + 3.4, flo + 9, [226, 222, 210], RUB, 0.5); });
        K.box(-L / 2 - 5, -3, H - 1, -L / 2 + 1, 3, H + 6, [34, 36, 42], PAINT, 1.2); K.box(-L / 2 - 5.05, -3.05, H + 2, -L / 2 + 1, 3.05, H + 3, [196, 48, 40], PAINT, 0.05); K.box(-L / 2 - 3.6, -1, -3, -L / 2 - 1, 1, H - 1, [60, 62, 68], METAL, 0.4);
        for (s = -1; s < 2; s += 2) { K.tube([12, s * (h - 2.4), H + 0.8], [26, s * 4.2, H + 6], 0.28, 6, CHROME, METAL); K.tube([12, s * (h - 2.4), H], [12, s * (h - 2.4), H + 0.8], 0.28, 6, CHROME, METAL); } K.tube([26, -4.2, H + 6], [26, 4.2, H + 6], 0.28, 6, CHROME, METAL);
      } else {
        [-14, -2, 10].forEach(function (x) { var q = S_(x / L + 0.5); K.box(x - 2, -q.w + 0.8, H - 2.6, x + 2, q.w - 0.8, H - 1.8, [170, 120, 72], RUB, 0.15); });
        for (s = -1; s < 2; s += 2) { K.tube([-4, s * 3, H + 1.6], [6, s * (h + 12), 1.2], 0.35, 6, [186, 140, 88], RUB); K.box(5, s > 0 ? h + 10.5 : -h - 15.5, 0.5, 7.6, s > 0 ? h + 15.5 : -h - 10.5, 1.1, [186, 140, 88], RUB, 0.1); K.box(-1, s > 0 ? h - 1.2 : -h + 0.2, H, 0.6, s > 0 ? h - 0.2 : -h + 1.2, H + 1.4, DARK, METAL, 0.1); }
        K.tube([L / 2 - 3, 0, H + 2], [L / 2 - 8, 2, flo + 0.3], 0.3, 5, [206, 190, 150], RUB);
      }
      var m = K.done({ p: same }); m.max[1] = h; m.min[1] = -h; return m;
    });
  }
  ACH.vehiculos3d = { P: P, libre: libre, cabina: cabina, boat: boat, model: model, is: function (k) { return OK.test(k); }, stats: function () { return STATS; } };
})();
