/* ACHORADO — js/engine/mobiliario3d.js → ACH.mobiliario3d: MOBILIARIO URBANO MODELADO (MOBILIARIO.md)
   Antes las vistas 3D inflaban el sprite de cada farol, poste, busto, banca, maceta o tacho y salía una almohada. Aquí cada familia se arma
   con sus piezas (torno, cajas con canto, tubos, hojas) y las medidas y los colores salen del sprite, así que cada distrito conserva los suyos.
   Ejes: x = derecha del sprite, y = hacia el sur (+y es la cara del sprite), z = alto; el origen es el pie del prop; 1 unidad = 1 px de mundo.
   Vértice de iso3d.js (13 floats, sin índice). El alfa del color dice el material (agreste.js): −1.3 metal pintado · −1.4 concreto y piedra ·
   −1.5 madera · −0.6 brillante · −0.4 caucho · −0.8 follaje denso · −0.9 hojas · > 0 encendido.
   API: model(k, I) → malla | null (I = pixels() de modelos3d.js) · ball(I) · P.on · has(k) · stats() */
(function () {
  'use strict';
  var ACH = window.ACH = window.ACH || {}, P = { on: true }, ST = { built: 0, ms: 0, fails: 0 }, CACHE = {};
  var MET = -1.3, STO = -1.4, WOOD = -1.5, GLO = -0.6, RUB = -0.4, BUSH = -0.8, LEAF = -0.9, PI = Math.PI, small = false;
  try { small = window.matchMedia && window.matchMedia('(pointer: coarse)').matches; } catch (e) { /* nada */ }

  function cl(v, a, b) { return v < a ? a : v > b ? b : v; }
  function nrm(v) { var l = Math.hypot(v[0], v[1], v[2]) || 1; return [v[0] / l, v[1] / l, v[2] / l]; }
  function crs(a, b) { return [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]; }
  function k_(c, k) { return [cl(c[0] * k, 0, 255), cl(c[1] * k, 0, 255), cl(c[2] * k, 0, 255)]; }
  function mx(a, b, t) { return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t]; }
  function rng(s) { s = (s | 0) % 2147483646 + 1; return function () { s = (s * 16807) % 2147483647; return s / 2147483647; }; }

  /* ---- constructor ---- */
  function B() { this.a = []; this.mn = [1e9, 1e9, 1e9]; this.mx = [-1e9, -1e9, -1e9]; }
  B.prototype.v = function (p, n, c, m) { this.a.push(p[0], p[1], p[2], n[0], n[1], n[2], 0, 0, c[0] / 255, c[1] / 255, c[2] / 255, m || 0, 0); for (var k = 0; k < 3; k++) { if (p[k] < this.mn[k]) this.mn[k] = p[k]; if (p[k] > this.mx[k]) this.mx[k] = p[k]; } };
  B.prototype.tri = function (a, b, c, n, col, m) { this.v(a, n[0].length ? n[0] : n, col, m); this.v(b, n[0].length ? n[1] : n, col, m); this.v(c, n[0].length ? n[2] : n, col, m); };
  B.prototype.quad = function (a, b, c, d, n, col, m) { var N = n[0].length ? n : [n, n, n, n]; this.tri(a, b, c, [N[0], N[1], N[2]], col, m); this.tri(a, c, d, [N[0], N[2], N[3]], col, m); };
  // caja con los cantos matados (b): el borde agarra la luz y no parece de cartón
  B.prototype.box = function (x0, y0, z0, x1, y1, z1, c, m, b) {
    b = Math.min(b === undefined ? 0.25 : b, (x1 - x0) * 0.4, (y1 - y0) * 0.4, (z1 - z0) * 0.4); var C = [(x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2], h = [(x1 - x0) / 2, (y1 - y0) / 2, (z1 - z0) / 2], s = this, a, sg, u, v;
    function pt(ax, sa, su, sv, iu, iv, ia) { var p = [0, 0, 0], U = (ax + 1) % 3, V = (ax + 2) % 3; p[ax] = C[ax] + sa * (h[ax] - ia); p[U] = C[U] + su * (h[U] - iu); p[V] = C[V] + sv * (h[V] - iv); return p; }
    for (a = 0; a < 3; a++) for (sg = -1; sg <= 1; sg += 2) { var n = [0, 0, 0]; n[a] = sg; s.quad(pt(a, sg, -1, -1, b, b, 0), pt(a, sg, 1, -1, b, b, 0), pt(a, sg, 1, 1, b, b, 0), pt(a, sg, -1, 1, b, b, 0), n, c, m); }
    if (b > 0) for (a = 0; a < 3; a++) for (u = -1; u <= 1; u += 2) for (v = -1; v <= 1; v += 2) {   // aristas a lo largo del eje a, entre las caras u y v
      var U = (a + 1) % 3, V = (a + 2) % 3, nn = [0, 0, 0], q = []; nn[U] = u * 0.7071; nn[V] = v * 0.7071;
      [[-1, 0], [1, 0], [1, 1], [-1, 1]].forEach(function (e) { var p = [0, 0, 0]; p[a] = C[a] + e[0] * (h[a] - b); p[U] = C[U] + u * (h[U] - (e[1] ? b : 0)); p[V] = C[V] + v * (h[V] - (e[1] ? 0 : b)); q.push(p); }); s.quad(q[0], q[1], q[2], q[3], nn, c, m);
    }
  };
  // torno alrededor de (cx, cy): prof = [[r, z, color, material]…] de abajo a arriba; flat = facetado (4 lados = columna cuadrada)
  B.prototype.lathe = function (cx, cy, prof, n, flat, ph) {
    n = n || (small ? 8 : 14); ph = ph || 0; var i, j, C = prof[0][2], Mt = prof[0][3];   // el color y el material siguen hacia arriba hasta que otro tramo los cambia
    for (i = 0; i + 1 < prof.length; i++) {
      var a = prof[i], b = prof[i + 1], dz = b[1] - a[1], dr = b[0] - a[0], nz = -dr, nr = dz, l = Math.hypot(nz, nr); if (l < 1e-5) { if (b[2]) C = b[2]; if (b[3] !== undefined) Mt = b[3]; continue; } nz /= l; nr /= l; if (b[2]) C = b[2]; if (b[3] !== undefined) Mt = b[3]; var c = C, m = Mt;
      for (j = 0; j < n; j++) {
        var t0 = ph + j / n * 2 * PI, t1 = ph + (j + 1) / n * 2 * PI, tm = (t0 + t1) / 2, c0 = Math.cos(t0), s0 = Math.sin(t0), c1 = Math.cos(t1), s1 = Math.sin(t1);
        var n0 = flat ? [Math.cos(tm) * nr, Math.sin(tm) * nr, nz] : [c0 * nr, s0 * nr, nz], n1 = flat ? n0 : [c1 * nr, s1 * nr, nz];
        this.quad([cx + c0 * a[0], cy + s0 * a[0], a[1]], [cx + c1 * a[0], cy + s1 * a[0], a[1]], [cx + c1 * b[0], cy + s1 * b[0], b[1]], [cx + c0 * b[0], cy + s0 * b[0], b[1]], [n0, n1, n1, n0], c, m);
      }
    }
  };
  // tubo por una lista de puntos (radio r, o r(t))
  B.prototype.tube = function (pts, r, c, m, n) {
    n = n || (small ? 5 : 8); var R = [], i, j, u = null;
    for (i = 0; i < pts.length; i++) {
      var p = pts[i], q0 = pts[Math.max(0, i - 1)], q1 = pts[Math.min(pts.length - 1, i + 1)], d = nrm([q1[0] - q0[0], q1[1] - q0[1], q1[2] - q0[2]]); u = u ? nrm(crs(crs(d, u), d)) : nrm(crs(d, Math.abs(d[2]) < 0.9 ? [0, 0, 1] : [1, 0, 0]));
      var w = crs(d, u), rr = typeof r === 'function' ? r(i / (pts.length - 1)) : r, ring = []; for (j = 0; j < n; j++) { var an = j / n * 2 * PI, nn = [u[0] * Math.cos(an) + w[0] * Math.sin(an), u[1] * Math.cos(an) + w[1] * Math.sin(an), u[2] * Math.cos(an) + w[2] * Math.sin(an)]; ring.push([[p[0] + nn[0] * rr, p[1] + nn[1] * rr, p[2] + nn[2] * rr], nn]); } R.push([ring, p, d]);
    }
    for (i = 0; i + 1 < R.length; i++) for (j = 0; j < n; j++) { var a = R[i][0][j], b = R[i][0][(j + 1) % n], e = R[i + 1][0][(j + 1) % n], f = R[i + 1][0][j]; this.quad(a[0], b[0], e[0], f[0], [a[1], b[1], e[1], f[1]], c, m); }
    for (j = 0; j < n; j++) { var A = R[0], Z = R[R.length - 1], k = (j + 1) % n; this.tri(A[1], A[0][k][0], A[0][j][0], [-A[2][0], -A[2][1], -A[2][2]], c, m); this.tri(Z[1], Z[0][j][0], Z[0][k][0], Z[2], c, m); }
  };
  B.prototype.ell = function (cx, cy, cz, rx, ry, rz, c, m, n, colF) {
    n = n || (small ? 8 : 12); var h = Math.max(4, n >> 1), i, j;
    function g(i, j) { var a = i / h * PI, b = j / n * 2 * PI, u = [Math.sin(a) * Math.cos(b), Math.sin(a) * Math.sin(b), Math.cos(a)]; return [[cx + u[0] * rx, cy + u[1] * ry, cz + u[2] * rz], nrm([u[0] / rx, u[1] / ry, u[2] / rz]), u]; }
    for (i = 0; i < h; i++) for (j = 0; j < n; j++) { var a = g(i, j), b = g(i + 1, j), d = g(i + 1, j + 1), e = g(i, j + 1); this.quad(a[0], b[0], d[0], e[0], [a[1], b[1], d[1], e[1]], colF ? colF(a[2], i, j) : c, m); }
  };
  // hoja: lámina curva de dos tramos desde p, hacia d, largo l, ancho w
  B.prototype.blade = function (p, d, l, w, droop, c, m) {
    var s = nrm(crs(d, [0, 0, 1])), a = [p[0] + d[0] * l * 0.55, p[1] + d[1] * l * 0.55, p[2] + d[2] * l * 0.55 - droop * 0.25], b = [p[0] + d[0] * l, p[1] + d[1] * l, p[2] + d[2] * l - droop], n = nrm(crs(s, d)); if (n[2] < 0) n = [-n[0], -n[1], -n[2]];
    function o(q, k) { return [q[0] + s[0] * w * k, q[1] + s[1] * w * k, q[2]]; }
    this.quad(o(p, -0.35), o(p, 0.35), o(a, 0.5), o(a, -0.5), n, c, m); this.tri(o(a, -0.5), o(a, 0.5), b, n, c, m);
  };
  B.prototype.done = function () { return { v: new Float32Array(this.a), n: this.a.length / 13, min: this.mn, max: this.mx, urb: 1 }; };

  /* ---- el sprite: medidas y colores ---- */
  function read(I) {
    var w = I.w, h = I.h, d = I.d, x0 = w, x1 = -1, y0 = h, y1 = -1, x, y;
    for (y = 0; y < h; y++) for (x = 0; x < w; x++) if (d[(y * w + x) * 4 + 3] >= 200) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
    if (x1 < 0) return null; var S = { x0: x0 - I.ax, x1: x1 + 1 - I.ax, W: x1 - x0 + 1, H: y1 - y0 + 1, w: w, h: h, y0: y0 };
    // color más común del recorte (fracciones del cuadro opaco); ok(c) filtra
    S.col = function (fx0, fx1, fy0, fy1, def, ok) {
      var H = {}, best = null, X, Y; for (Y = Math.floor(y0 + fy0 * S.H); Y < y0 + fy1 * S.H; Y++) for (X = Math.floor(x0 + fx0 * S.W); X < x0 + fx1 * S.W; X++) { var i = (Y * w + X) * 4; if (d[i + 3] < 200) continue; var c = [d[i], d[i + 1], d[i + 2]], lu = 0.3 * c[0] + 0.59 * c[1] + 0.11 * c[2]; if (lu < 34 || ok && !ok(c)) continue; var k = (c[0] >> 4) + ',' + (c[1] >> 4) + ',' + (c[2] >> 4), e = H[k] || (H[k] = [0, 0, 0, 0]); e[0] += c[0]; e[1] += c[1]; e[2] += c[2]; e[3]++; if (!best || e[3] > best[3]) best = e; }
      return best ? [best[0] / best[3], best[1] / best[3], best[2] / best[3]] : def;
    };
    // las primeras n tintas vivas (flores, sombrillas)
    S.vivid = function (n, ok) { var H = {}, L = []; for (var i = 0; i < d.length; i += 4) { if (d[i + 3] < 200) continue; var c = [d[i], d[i + 1], d[i + 2]]; if (Math.max(c[0], c[1], c[2]) - Math.min(c[0], c[1], c[2]) < 70 && Math.min(c[0], c[1], c[2]) < 190 || ok && !ok(c)) continue; var k = (c[0] >> 5) + ',' + (c[1] >> 5) + ',' + (c[2] >> 5), e = H[k]; if (!e) { e = H[k] = [0, 0, 0, 0]; L.push(e); } e[0] += c[0]; e[1] += c[1]; e[2] += c[2]; e[3]++; } return L.sort(function (a, b) { return b[3] - a[3]; }).slice(0, n).map(function (e) { return [e[0] / e[3], e[1] / e[3], e[2] / e[3]]; }); };
    return S;
  }
  function green(c) { return c[1] > c[0] * 1.08 && c[1] > c[2] * 1.05; }
  var GLASS = [236, 228, 204], DARK = [44, 46, 50], IRON = [60, 64, 68];

  /* ---- piezas ---- */
  function globe(b, x, y, z, r, c) { b.lathe(x, y, [[r * 0.45, z - r * 1.05, DARK, MET], [r * 0.52, z - r * 0.82]], 10); b.ell(x, y, z, r, r, r, GLASS, 0.10, 14); b.lathe(x, y, [[r * 0.5, z + r * 0.86, c, MET], [r * 0.34, z + r * 1.12], [0.01, z + r * 1.45]], 10); }
  function ironPost(b, H, c, r) {   // poste de fierro fundido: zócalo, collarines, fuste que adelgaza
    b.lathe(0, 0, [[r * 3.0, 0, c, MET], [r * 3.0, 1.2], [r * 2.5, 1.7], [r * 2.3, 3.6], [r * 1.5, 5.4], [r * 1.35, 7.5], [r * 1.75, 7.9], [r * 1.75, 8.6], [r * 1.15, 9.2], [r * 1.0, H * 0.45], [r * 1.5, H * 0.45 + 0.4], [r * 1.5, H * 0.45 + 1.2], [r * 0.95, H * 0.45 + 1.7], [r * 0.8, H - 1.2], [r * 1.4, H - 0.8], [r * 1.4, H]]);
  }
  function legs4(b, x0, y0, x1, y1, z, t, c, m) { [[x0, y0], [x1 - t, y0], [x1 - t, y1 - t], [x0, y1 - t]].forEach(function (q) { b.box(q[0], q[1], 0, q[0] + t, q[1] + t, z, c, m, 0.12); }); }
  function foliage(b, r, cx, cy, z0, rx, ry, rz, cols, n, len) {   // mata de hojas sueltas sobre un volumen
    for (var i = 0; i < n; i++) { var a = r() * 2 * PI, e = Math.acos(1 - 1.35 * r()), u = [Math.sin(e) * Math.cos(a), Math.sin(e) * Math.sin(a), Math.cos(e)], q = 0.55 + 0.45 * r(), p = [cx + u[0] * rx * q, cy + u[1] * ry * q, z0 + Math.max(0.05, u[2]) * rz * q]; b.blade(p, nrm([u[0] + (r() - 0.5) * 0.9, u[1] + (r() - 0.5) * 0.9, u[2] * 0.8 + 0.35 * r()]), len * (0.6 + 0.8 * r()), len * 0.42, len * 0.35 * r(), k_(cols[(r() * cols.length) | 0], 0.7 + 0.5 * r()), LEAF); }
  }
  function flower(b, r, x, y, z, s, c) { var k = r() * 6; for (var i = 0; i < 5; i++) { var a = k + i * 1.2566; b.blade([x, y, z], nrm([Math.cos(a), Math.sin(a), 0.45]), s, s * 0.8, s * 0.2, k_(c, 0.85 + 0.25 * r()), 0); } b.ell(x, y, z + s * 0.12, s * 0.22, s * 0.22, s * 0.2, [214, 170, 60], 0, 5); }
  function umbrella(b, S, z0, z1, R, cols, n) {   // sombrilla: gajos a dos colores, faldón, varillas y mástil
    n = n || 8; var i, k, seg = 3, H = z1 - z0; b.tube([[0, 0, 0], [0, 0, z1 + 0.8]], 0.55, [206, 204, 196], MET); b.lathe(0, 0, [[R * 0.28, 0, [120, 118, 112], STO], [R * 0.28, 1.0], [R * 0.2, 1.6], [0.6, 1.9]], 12);
    for (i = 0; i < n; i++) for (k = 0; k < seg; k++) { var a0 = i / n * 2 * PI, a1 = (i + 1) / n * 2 * PI, am = (a0 + a1) / 2, t0 = k / seg, t1 = (k + 1) / seg, f = function (t) { return z1 - H * (0.35 * t + 0.65 * t * t); }, c = cols[i % cols.length], g = function (a, t) { return [Math.cos(a) * R * t, Math.sin(a) * R * t, f(t)]; }, nn = nrm([Math.cos(am) * H * (0.35 + 1.3 * t0), Math.sin(am) * H * (0.35 + 1.3 * t0), R]);
      b.quad(g(a0, t0), g(a0, t1), g(a1, t1), g(a1, t0), nn, c, -0.2); b.quad(g(a0, t0), g(a1, t0), g(a1, t1), g(a0, t1), [-nn[0], -nn[1], -nn[2]], k_(c, 0.55), -0.2); if (k === seg - 1) { var A = g(a0, 1), D = g(a1, 1), sg = [Math.cos(am), Math.sin(am), 0]; b.quad(A, D, [D[0], D[1], D[2] - H * 0.16], [A[0], A[1], A[2] - H * 0.16], sg, k_(c, 0.92), -0.2); } if (k === 0) b.tube([[0, 0, f(0.5)], g(a0, 0.98)], 0.14, [150, 148, 140], MET, 4); }
  }

  /* ---- familias: [expresión, función(S, b, r, k)] ---- */
  var F = [
    /* ---- la tarima de la orquesta (Gambetta): tablones sobre jabas de cerveza, dos parantes y la guirnalda de focos ---- */
    [/^tarima$/, function (S, b, r) {
      var W = [150, 104, 62], X = 34, Y0 = -16.5, Y1 = 0, i, j, C = [[190, 150, 40], [44, 104, 84], [150, 40, 38]];
      for (i = 0; i < 10; i++) for (j = 0; j < 2; j++) { var x0 = -X + 0.4 + i * 6.76, y0 = j ? Y0 + 0.6 : Y1 - 7.2, c = C[(i * 2 + j) % 3]; b.box(x0, y0, 0, x0 + 6.3, y0 + 6.8, 1.6, c, -0.6, 0.15); b.box(x0, y0, 4.6, x0 + 6.3, y0 + 6.8, 6.4, c, -0.6, 0.15); b.box(x0 + 0.6, y0 + 0.6, 1.4, x0 + 5.7, y0 + 6.2, 4.8, [22, 20, 20], 0, 0); [0, 5.4].forEach(function (d) { [0, 5.9].forEach(function (e) { b.box(x0 + d, y0 + e, 1.4, x0 + d + 0.9, y0 + e + 0.9, 4.8, c, -0.6, 0.1); }); }); b.box(x0 + 2.7, y0 + (j ? 0 : 6.2), 1.4, x0 + 3.6, y0 + (j ? 0.5 : 6.75), 4.8, c, -0.6, 0.05); }
      for (i = 0; i < 6; i++) { var y = Y0 + i * 2.78; b.box(-X - 0.6 + r() * 0.7, y, 6.5 + r() * 0.2, X + 0.6 - r() * 0.7, y + 2.6, 8.0, k_(W, 0.84 + 0.28 * r()), WOOD, 0.18); } b.box(-X, Y1 - 0.2, 5.4, X, Y1 + 0.6, 7.8, k_(W, 0.8), WOOD, 0.15);
      [-1, 1].forEach(function (s) { b.box(s * 33 - 0.9, Y0 - 0.4, 0, s * 33 + 0.9, Y0 + 1.4, 40, k_(W, 0.9), WOOD, 0.2); }); var P0 = [], n = 18, z = function (t) { return 38.4 - 7 * (1 - Math.pow(2 * t - 1, 2)); }; for (i = 0; i <= n; i++) P0.push([-33 + 66 * i / n, Y0 + 0.5, z(i / n)]); b.tube(P0, 0.16, [24, 24, 26], 0, 4);
      var F = [[230, 60, 130], [240, 200, 60], [90, 210, 90], [250, 236, 190], [80, 180, 230], [240, 130, 50]]; for (i = 1; i < 12; i++) { var t = i / 12, q = [-33 + 66 * t, Y0 + 0.5, z(t)]; b.lathe(q[0], q[1], [[0.32, q[2] - 1.0, [26, 26, 28], 0], [0.32, q[2]]], 6); b.ell(q[0], q[1], q[2] - 1.7, 0.62, 0.62, 0.85, F[i % 6], 0.9, 8); }
    }],
    /* ---- el galeón ---- */
    [/^gn_canon$/, function (S, b) {   // cañón de borda en su cureña; el de abajo del dibujo apunta al sur
      var W = [112, 72, 44], M = [46, 48, 56], d = S.col(0.05, 0.28, 0.12, 0.42, null) ? 1 : -1, i, p = [], R = [1.0, 2.0, 1.4, 4.2, 4.5, 4.3, 3.9, 4.2, 3.7, 3.4, 3.7, 3.1, 2.9, 3.5, 3.7, 3.2], Y = [-12, -11.2, -10.4, -9.6, -7, -4, -1.6, -1.2, -0.6, 4, 4.5, 5, 11.6, 13, 14, 14.6];
      for (i = 0; i < Y.length; i++) p.push([0, d * Y[i], 10.4 + (Y[i] + 12) * 0.045]); b.tube(p, function (t) { return R[Math.round(t * (Y.length - 1))]; }, M, MET, 14); b.ell(0, d * 14.55, 11.6, 1.9, 0.35, 1.9, [8, 8, 9], RUB, 12);
      b.tube([[-6.4, -d * 1.2, 10.2], [6.4, -d * 1.2, 10.2]], 1.0, M, MET, 8);
      [-1, 1].forEach(function (s) { var x0 = s < 0 ? -6.3 : 4.7; b.box(x0, d > 0 ? -9 : -7, 2.6, x0 + 1.6, d > 0 ? 7 : 9, 6.4, W, WOOD, 0.25); b.box(x0, d > 0 ? -5 : -6.5, 6.3, x0 + 1.6, d > 0 ? 6.5 : 5, 9.8, k_(W, 0.94), WOOD, 0.25);
        [-6.4, 4.8].forEach(function (y) { b.tube([[s * 6.6, d * y, 2.4], [s * 8.2, d * y, 2.4]], 2.4, k_(W, 0.72), WOOD, 12); b.tube([[s * 8.1, d * y, 2.4], [s * 8.8, d * y, 2.4]], 0.7, M, MET, 6); }); });
      b.box(-5, d > 0 ? -7.4 : 3.8, 2.8, 5, d > 0 ? -3.8 : 7.4, 5.2, k_(W, 0.8), WOOD, 0.2); b.box(-5, d > 0 ? 3.4 : -5.8, 2.8, 5, d > 0 ? 5.8 : -3.4, 5.2, k_(W, 0.8), WOOD, 0.2);
    }],
    [/^gn_saco$/, function (S, b, r) { var c = S.col(0.2, 0.8, 0.3, 0.9, [184, 166, 112]); b.ell(0, 0, S.H * 0.36, S.W * 0.44, S.W * 0.30, S.H * 0.38, c, -0.2, 18, function (u) { return k_(c, 0.86 + 0.16 * Math.sin(u[0] * 9 + r() * 0.6) * (1 - Math.abs(u[2]))); }); b.lathe(0, 0, [[S.W * 0.13, S.H * 0.66, k_(c, 0.7), -0.2], [S.W * 0.06, S.H * 0.76, [120, 96, 60]], [S.W * 0.12, S.H * 0.92, c], [0.1, S.H * 0.86]], 10); }],
    [/^gn_balas$/, function (S, b) { var R = 2.7, M = [52, 54, 62]; b.box(-9, -6, 0, 9, 6, 0.8, [96, 62, 38], WOOD, 0.15); [[-5.4, -2.6, 0], [0, -2.6, 0], [5.4, -2.6, 0], [-5.4, 2.8, 0], [0, 2.8, 0], [5.4, 2.8, 0], [-2.7, 0.1, 1], [2.7, 0.1, 1], [0, 0.1, 2]].forEach(function (q) { b.ell(q[0], q[1], 0.8 + R + q[2] * R * 1.45, R, R, R, M, MET, 12); }); }],
    [/^gn_bolardo$/, function (S, b) { var M = [54, 54, 62]; b.lathe(0, 0, [[4.6, 0, M, MET], [4.6, 1.2], [3.0, 1.8], [2.6, 6.2], [4.3, 7.4], [4.4, 9.2], [3.2, 10.4], [0, 10.8]], 16); b.lathe(0, 0, [[3.5, 3.2, [196, 176, 126], -0.2], [3.9, 3.9], [3.5, 4.6], [3.9, 5.3], [3.3, 6.0]], 14); }],
    [/^gn_cuerdas$/, function (S, b) { var c = S.col(0.1, 0.9, 0.1, 0.9, [196, 172, 118]), p = [], i, n = 84; for (i = 0; i <= n; i++) { var t = i / n, a = t * 6.283 * 4.6, R = 8.6 - 5.8 * (t * 2 % 1); p.push([Math.cos(a) * R, Math.sin(a) * R * 0.8, 0.8 + 1.4 * Math.floor(t * 2) + 0.3 * t]); } p.unshift([14, 5, 0.8]); b.tube(p, 0.85, c, -0.2, 6); }],
    [/^gn_farol(illo)?$/, function (S, b, r, k) {   // farol de barco: jaula de fierro con vidrio
      var M = [48, 48, 56], H = S.H, sm = /illo/.test(k), z = sm ? 1.2 : H - 13, w = sm ? 3.6 : 4.4, h = sm ? H * 0.62 : 9;
      if (!sm) { b.lathe(0, 0, [[4.2, 0, M, MET], [4.2, 2.6], [2.6, 3.4], [1.5, 5], [1.25, H * 0.42], [2.0, H * 0.42 + 0.5], [2.0, H * 0.42 + 1.5], [1.2, H * 0.42 + 2], [1.1, z - 1.4], [3.0, z - 0.4]], 14); }
      b.box(-w, -w, z - 0.8, w, w, z, M, MET, 0.15); b.box(-w + 0.7, -w + 0.7, z, w - 0.7, w - 0.7, z + h, [255, 214, 130], 0.55, 0.1); [[-1, -1], [1, -1], [1, 1], [-1, 1]].forEach(function (q) { b.tube([[q[0] * (w - 0.45), q[1] * (w - 0.45), z], [q[0] * (w - 0.45), q[1] * (w - 0.45), z + h]], 0.42, M, MET, 5); });
      b.lathe(0, 0, [[w * 1.35, z + h, M, MET], [w * 1.35, z + h + 0.6], [w * 0.4, z + h + 2.6], [0.5, z + h + 3], [0.5, z + h + 3.8]], 4, true, PI / 4); b.tube([[-0.9, 0, z + h + 4.2], [0, 0, z + h + 5.0], [0.9, 0, z + h + 4.2]], 0.28, M, MET, 5);
    }],
    [/^gn_timon$/, function (S, b) {   // rueda del timón en su pedestal
      var W = [122, 78, 46], zc = S.H - 17, R = 12, p = [], i, a; b.box(-4, -3.4, 0, 4, 1.6, zc * 0.55, k_(W, 0.78), WOOD, 0.4); b.box(-2.8, -2.8, zc * 0.55, 2.8, 1.0, zc + 2, k_(W, 0.84), WOOD, 0.4); b.box(-5, -4.2, 0, 5, 2.4, 1.8, k_(W, 0.65), WOOD, 0.3);
      for (i = 0; i <= 28; i++) { a = i / 28 * 2 * PI; p.push([Math.cos(a) * R, 3, zc + Math.sin(a) * R]); } b.tube(p, 1.15, W, WOOD, 8); b.tube(p.map(function (q) { return [q[0] * 0.92, 3.9, zc + (q[2] - zc) * 0.92]; }), 0.35, [186, 146, 60], MET, 5);
      for (i = 0; i < 8; i++) { a = i / 8 * 2 * PI + 0.2; b.tube([[Math.cos(a) * 2, 3, zc + Math.sin(a) * 2], [Math.cos(a) * R, 3, zc + Math.sin(a) * R], [Math.cos(a) * (R + 1.6), 3, zc + Math.sin(a) * (R + 1.6)], [Math.cos(a) * (R + 4.2), 3, zc + Math.sin(a) * (R + 4.2)]], function (t) { return t < 0.6 ? 0.62 : t < 0.9 ? 0.55 : 0.9; }, k_(W, 1.08), WOOD, 7); }
      b.tube([[0, -1, zc], [0, 4.6, zc]], 2.6, [186, 146, 60], MET, 14); b.ell(0, 4.6, zc, 1.5, 0.8, 1.5, [206, 164, 72], MET, 10);
    }],
    [/^gn_mastil$/, function (S, b) {   // palo con su verga, la vela aferrada, los obenques y, en el mayor, la cofa
      var W = [132, 92, 58], M = [58, 58, 66], H = S.H, big = H > 150, zy = H * (big ? 0.62 : 0.80), hw = S.W * 0.48, i; b.tube([[0, 0, 0], [0, 0, H * 0.5], [0, 0, H + 14]], function (t) { return 4.6 - 1.7 * t; }, W, WOOD, 14); b.lathe(0, 0, [[7, 0, k_(W, 0.6), WOOD], [7, 2], [5.2, 3.6], [4.6, 3.8]], 14);
      for (i = 0; i < 6; i++) { var z = H * (0.12 + i * 0.145), rr = 4.9 - 1.5 * z / H; b.lathe(0, 0, [[rr - 0.4, z, M, MET], [rr, z + 0.1], [rr, z + 1.5], [rr - 0.4, z + 1.6]], 14); }
      b.tube([[-hw, 4.4, zy], [0, 4.4, zy + 0.4], [hw, 4.4, zy]], function (t) { return 1.1 + 1.0 * Math.sin(t * PI); }, k_(W, 0.86), WOOD, 9);
      var n = 15, c = [212, 202, 176]; for (i = 0; i < n; i++) { var x = -hw * 0.92 + (i + 0.5) / n * hw * 1.84; b.ell(x, 5.2, zy - 2.4 - 0.7 * Math.sin((i + 0.5) / n * PI), hw * 0.075, 2.3, 2.3 + 0.5 * Math.sin(i * 2.1), k_(c, 0.9 + 0.1 * Math.sin(i * 3.3)), -0.2, 9); if (i) b.tube([[x - hw * 0.061, 4.4, zy + 2], [x - hw * 0.061, 7.6, zy - 1.8], [x - hw * 0.061, 5, zy - 4.8]], 0.25, [120, 96, 62], -0.2, 4); }
      [-1, 1].forEach(function (s) { [0, 1, 2].forEach(function (j) { b.tube([[s * 2.5, -1, H * 0.93], [s * (hw * 0.62 + j * 3.4), -9 + j * 4, 1]], 0.28, [70, 58, 44], -0.2, 4); }); for (var q = 1; q < 11; q++) { var t = q / 12, xa = s * (2.5 + (hw * 0.62 - 2.5) * t), xb = s * (2.5 + (hw * 0.62 + 6.8 - 2.5) * t), zz = H * 0.93 * (1 - t) + t; b.tube([[xa, -1 - 8 * t, zz], [xb, -1 + 0 * t, zz]], 0.2, [84, 70, 52], -0.2, 4); } b.tube([[s * hw * 0.96, 4.4, zy], [s * hw * 0.5, 0, 1]], 0.25, [70, 58, 44], -0.2, 4); });
      if (big) { var zc = H * 0.86; b.lathe(0, 0, [[4, zc - 4, k_(W, 0.6), WOOD], [14, zc, k_(W, 0.72)], [15, zc + 0.2], [15, zc + 7, W], [14, zc + 7], [13.8, zc + 0.8, k_(W, 0.55)], [3, zc + 0.8]], 20); b.lathe(0, 0, [[15.1, zc + 5.4, M, MET], [15.3, zc + 5.6], [15.3, zc + 6.8], [15.1, zc + 7]], 20); }
    }],
    [/^gn_ancla$/, function (S, b) { var M = [70, 72, 80], H = S.H, p = [], i, a; for (i = 0; i <= 14; i++) { a = PI * (1.08 + 0.84 * i / 14); p.push([Math.cos(a) * 11.5, 0, 13 + Math.sin(a) * 11.5]); } b.tube(p, function (t) { return 0.9 + 1.0 * Math.sin(t * PI); }, M, MET, 8); b.tube([[0, 0, 2], [0, 0, H - 3]], 1.35, M, MET, 9); b.tube([[-9, 0, H - 7.5], [9, 0, H - 7.5]], 1.2, [104, 70, 44], WOOD, 8); [-1, 1].forEach(function (s) { b.tube([[s * 11.6, 0, 9], [s * 9.4, 0, 14.4]], function (t) { return 2.5 - 2.2 * t; }, M, MET, 5); }); p = []; for (i = 0; i <= 12; i++) { a = i / 12 * 2 * PI; p.push([Math.cos(a) * 2.3, 0, H - 0.8 + Math.sin(a) * 2.3]); } b.tube(p, 0.6, M, MET, 6); }],
    [/^gn_canonGiro$/, function (S, b) { var M = [58, 58, 68], G = [190, 150, 62], z = S.H - 8, Y = [[-14, 3.4], [-13, 4.2], [-11.6, 4.2], [-11, 3.4], [-2, 3.3], [-1.6, 3.8], [0.6, 3.8], [1, 3.0], [8, 2.6], [9, 3.4], [11, 3.6], [12, 3.0]]; b.lathe(0, 0, [[7, 0, [112, 72, 44], WOOD], [7, 2.2], [3, 3.4], [2.4, z - 4], [3.4, z - 3]], 14); b.tube(Y.map(function (q) { return [q[0], 0, z]; }), function (t) { return Y[Math.round(t * (Y.length - 1))][1]; }, M, MET, 14); b.ell(12, 0, z, 0.3, 1.8, 1.8, [8, 8, 9], RUB, 10); b.tube([[0, -4.4, z], [0, 4.4, z]], 1.6, G, MET, 10); }],
    [/^gn_mirador$/, function (S, b) { var c = S.col(0.1, 0.9, 0, 0.3, [70, 112, 124]), z = S.H - 6; b.lathe(0, 0, [[5, 0, k_(c, 0.8), MET], [5, 1.4], [2, 2.6], [1.3, 4, [52, 54, 60]], [1.2, z - 5], [2.4, z - 4]], 12); b.ell(0, 0, z, 7, 5, 4.4, c, MET, 16); [-2, 2].forEach(function (y) { b.tube([[6, y, z], [9.4, y, z]], 1.7, [40, 42, 48], MET, 10); b.ell(9.5, y, z, 0.3, 1.3, 1.3, [20, 30, 40], -1.1, 8); }); }],
    [/^farolGlobo(Doble)?$/, function (S, b, r, k) {
      var c = S.col(0.2, 0.8, 0.45, 1, DARK), H = S.H, R = Math.min(5, H * 0.095), dbl = /Doble/.test(k), zg = H - R * 1.4;
      if (!dbl) { ironPost(b, zg - R * 1.05, c, 0.95); globe(b, 0, 0, zg, R, c); return; }
      var ax = (S.x1 - S.x0) / 2 - R; ironPost(b, H * 0.80, c, 0.95); [-1, 1].forEach(function (s) { b.tube([[0, 0, H * 0.70], [s * ax * 0.45, 0, H * 0.66], [s * ax * 0.95, 0, H * 0.70], [s * ax, 0, zg - R]], 0.6, c, MET); globe(b, s * ax, 0, zg, R, c); }); b.lathe(0, 0, [[1.3, H * 0.80, c, MET], [0.8, H * 0.84], [0.01, H * 0.88]], 10);
    }],
    [/^(jm|pl)_farol(3)?$/, function (S, b, r, k) {
      var c = S.col(0.2, 0.8, 0.4, 1, [44, 74, 52]), H = S.H, R = 2.6; if (/3/.test(k)) { ironPost(b, H * 0.86, c, 0.8); [[-1, 0.74], [1, 0.74]].forEach(function (s) { var x = s[0] * (S.W / 2 - 2.6); b.tube([[0, 0, H * 0.60], [x * 0.6, 0, H * 0.58], [x, 0, H * s[1] - R]], 0.5, c, MET); globe(b, x, 0, H * s[1], 2.5, c); }); globe(b, 0, 0, H - 3.4, 2.7, c); return; }
      ironPost(b, H - R * 2.4, c, 0.75); globe(b, 0, 0, H - R * 1.4, R, c);
    }],
    [/^jm_faroCalle$|^si_farol$|^posteLuz$/, function (S, b, r, k) {   // luminaria de calle: poste cónico y brazo
      var c = S.col(0, 1, 0.3, 0.95, [120, 122, 126]), H = S.H, two = k === 'posteLuz', R = two ? 1.5 : 1.0, sides = two ? [-1, 1] : [1], L = two ? S.x1 - 3 : Math.max(6, S.x1 - 3);
      b.box(-R * 2, -R * 2, 0, R * 2, R * 2, 0.8, [128, 124, 116], STO); b.lathe(0, 0, [[R * 1.6, 0.8, c, MET], [R * 1.6, 5], [R * 1.15, 5.8], [R * 0.75, H - 3]], 12); b.box(-R * 0.6, R * 1.35, 3, R * 0.6, R * 1.7, 6.5, k_(c, 0.8), MET, 0.1);
      for (var i = 0; i < 4; i++) { var a = i * PI / 2 + PI / 4; b.lathe(Math.cos(a) * R * 2.1, Math.sin(a) * R * 2.1, [[0.35, 0.7, IRON, MET], [0.35, 1.5], [0.01, 1.6]], 6); }
      sides.forEach(function (s) { b.tube([[0, 0, H - 4], [s * L * 0.16, 0, H - 1.6], [s * L * 0.5, 0, H - 0.7], [s * L * 0.78, 0, H - 0.9]], function (t) { return R * (0.75 - 0.3 * t); }, c, MET); var x = s * L * 0.95; b.ell(x, 0, H - 1.0, 4.2, 1.7, 0.95, k_(c, 1.12), MET, 12); b.ell(x + s * 0.4, 0, H - 1.55, 2.9, 1.2, 0.55, [240, 224, 176], 0.12, 10); });
    }],
    [/^poste(Cables|Afiches)?$/, function (S, b, r, k) {   // poste de concreto con crucetas, aisladores, transformador y cajas
      var c = S.col(0.25, 0.75, 0.3, 0.9, [140, 136, 128]), H = S.H, wd = [104, 84, 62], i, s; c = mx(c, [138, 134, 126], 0.5);
      b.lathe(0, 0, [[3.1, 0, c, STO], [2.9, 1.5], [1.75, H - 2], [1.5, H], [0.01, H + 0.1]], 12);
      for (i = 0; i < 9; i++) { s = i & 1 ? 1 : -1; b.tube([[s * 2.0, 0, H * 0.34 + i * 6.2], [s * 4.2, 0, H * 0.34 + i * 6.2 + 0.4]], 0.22, IRON, MET, 5); }   // los peldaños
      [[H - 8, 15], [H - 14, 11]].forEach(function (q, j) { b.box(-q[1], 1.6, q[0], q[1], 3.2, q[0] + 1.6, wd, WOOD, 0.12); b.tube([[-q[1] * 0.6, 2.4, q[0]], [0, 1.6, q[0] - 5]], 0.25, IRON, MET, 5); b.tube([[q[1] * 0.6, 2.4, q[0]], [0, 1.6, q[0] - 5]], 0.25, IRON, MET, 5); for (var e = 0; e < (j ? 2 : 4); e++) { var x = j ? (e ? 1 : -1) * (q[1] - 1.5) : -q[1] + 1.5 + e * (2 * q[1] - 3) / 3; b.lathe(x, 2.4, [[0.3, q[0] + 1.5, IRON, MET], [0.3, q[0] + 2.2], [0.95, q[0] + 2.3, [112, 62, 42], GLO], [0.95, q[0] + 2.8], [0.6, q[0] + 3.0], [0.85, q[0] + 3.3], [0.5, q[0] + 4.0], [0.01, q[0] + 4.2]], 9); } });
      if (k !== 'poste') { b.lathe(0, 5.6, [[0.01, H - 34, [126, 130, 134], MET], [3.4, H - 33.6], [3.6, H - 32], [3.6, H - 23], [3.2, H - 22], [0.01, H - 21.6]], 14); for (i = 0; i < 10; i++) { var a = i / 10 * 2 * PI; b.box(Math.cos(a) * 3.9 - 0.18, 5.6 + Math.sin(a) * 3.9 - 0.18, H - 31, Math.cos(a) * 3.9 + 0.18, 5.6 + Math.sin(a) * 3.9 + 0.18, H - 24, [112, 116, 120], MET, 0); } [-1.4, 1.4].forEach(function (x) { b.lathe(x, 5.6, [[0.5, H - 22, [112, 62, 42], GLO], [0.8, H - 21.2], [0.45, H - 20.6], [0.7, H - 20], [0.01, H - 19]], 8); }); }
      b.box(-1.8, 2.2, H * 0.30, 1.8, 4.0, H * 0.30 + 5.4, [150, 152, 150], MET); b.tube([[0.9, 3.0, H * 0.30], [1.0, 2.7, 1]], 0.3, [84, 84, 84], RUB, 5);
      [[0.62, 8], [0.70, 11]].forEach(function (q, j) { var pts = [], n; for (n = 0; n <= 16; n++) { var t = n / 16 * 2 * PI; pts.push([2.4 + Math.cos(t) * 2.2, 1.2 + j * 0.6, H * q[0] + Math.sin(t) * 2.6]); } b.tube(pts, 0.17, [26, 26, 28], RUB, 4); });   // rollos de cable sobrante
      if (k === 'posteAfiches') [[14, [226, 60, 120], 7], [23, [240, 214, 60], 6], [31, [70, 190, 110], 6]].forEach(function (q, j) { for (var n = 0; n < 5; n++) { var a0 = PI / 2 - 0.9 + n * 0.36 + j * 0.3, a1 = a0 + 0.36, R = 2.86 - q[0] / H * 1.2; b.quad([Math.cos(a0) * R, Math.sin(a0) * R, q[0]], [Math.cos(a1) * R, Math.sin(a1) * R, q[0]], [Math.cos(a1) * R, Math.sin(a1) * R, q[0] + q[2]], [Math.cos(a0) * R, Math.sin(a0) * R, q[0] + q[2]], [Math.cos((a0 + a1) / 2), Math.sin((a0 + a1) / 2), 0], n === 2 ? k_(q[1], 0.8) : q[1], -0.2); } });
    }],
    [/^cv_farolCV$|^br_farolBR$|^cv_farolRojo$/, function (S, b, r, k) {
      var c = S.col(0.3, 0.7, 0.5, 1, k === 'cv_farolCV' ? [36, 110, 80] : DARK), H = S.H, i;
      if (k === 'cv_farolCV') { ironPost(b, H - 11, c, 1.0); globe(b, 0, 0, H - 6.6, 4.4, c); [-1, 1].forEach(function (s) { var x = s * (S.W / 2 - 5), z = H * 0.66; b.tube([[0, 0, z], [x * 0.5, 0, z + 1.6], [x, 0, z + 0.6]], 0.5, c, MET); b.tube([[x, 0, z + 0.6], [x, 0, z - 2]], 0.15, c, MET, 4); b.lathe(x, 0, [[0.01, z - 6.5, [120, 70, 44], WOOD], [2.4, z - 5], [3.4, z - 2.2]], 10); foliage(b, r, x, 0, z - 2.4, 3.6, 3.6, 2.4, [[60, 120, 56]], 26, 2.0); for (i = 0; i < 12; i++) flower(b, r, x + (r() - 0.5) * 6, (r() - 0.5) * 6, z - 0.8 + r() * 1.4, 1.0, [220, 70, 60]); }); return; }
      if (k === 'cv_farolRojo') { b.lathe(0, 0, [[3, 0, DARK, MET], [3, 2], [1.5, 3], [1.3, H - 18]], 10); [0.25, 0.42, 0.6].forEach(function (q) { b.lathe(0, 0, [[1.5, H * q, [210, 160, 50], MET], [1.8, H * q + 0.5], [1.5, H * q + 1]], 10); }); b.lathe(0, 0, [[1.4, H - 18, [200, 150, 50], MET], [4.6, H - 16], [5, H - 15, [196, 40, 34], MET], [5, H - 7], [5.6, H - 6, [214, 164, 56], MET], [2, H - 3.4], [0.6, H - 1], [0.01, H]], 8, true); for (i = 0; i < 8; i++) { var a = (i + 0.5) / 8 * 2 * PI; b.ell(Math.cos(a) * 4.7, Math.sin(a) * 4.7, H - 11, 1.1, 1.1, 2.4, [255, 214, 120], 0.35, 6); } return; }
      // Barranco: farola antigua de linterna con brazos
      ironPost(b, H - 14, c, 1.0); [-1, 1].forEach(function (s) { var x = s * 7; b.tube([[0, 0, H * 0.58], [x * 0.4, 0, H * 0.54], [x * 0.9, 0, H * 0.58], [x, 0, H * 0.64], [x * 0.8, 0, H * 0.66]], 0.45, c, MET); });
      b.lathe(0, 0, [[0.9, H - 14, c, MET], [2.2, H - 12.6], [2.4, H - 12]], 6, true); b.lathe(0, 0, [[2.2, H - 12, [250, 214, 140], 0.22], [3.4, H - 5]], 6, true); for (i = 0; i < 6; i++) { var an = i / 6 * 2 * PI; b.tube([[Math.cos(an) * 2.3, Math.sin(an) * 2.3, H - 12], [Math.cos(an) * 3.5, Math.sin(an) * 3.5, H - 5]], 0.22, c, MET, 4); } b.lathe(0, 0, [[4.2, H - 5, c, MET], [3.9, H - 4.4], [1.2, H - 2], [0.5, H - 1.6], [0.7, H - 0.9], [0.01, H]], 6, true);
    }],
    [/^semaforo$/, function (S, b) {
      var H = S.H, c = [58, 62, 60], x = (S.x0 + S.x1) / 2 < 0 ? S.x0 + 5.5 : S.x1 - 5.5, i; x = S.x0 + 5.5;
      b.lathe(0, 0, [[2.2, 0, c, MET], [2.2, 1], [1.0, 2], [1.0, 4]], 10); for (i = 0; i < 8; i++) b.lathe(0, 0, [[1.0, 4 + i * 4, i & 1 ? [226, 184, 40] : [36, 36, 38], MET], [1.0, 8 + i * 4]], 10); b.lathe(0, 0, [[0.95, 36, c, MET], [0.85, H], [0.01, H + 0.3]], 10);
      b.tube([[0, 0, H - 3], [x, 0, H - 3]], 0.55, c, MET); b.box(x - 4, -2.4, H - 22, x + 4, 2.4, H - 1, [44, 46, 44], MET, 0.5);
      [[H - 5.4, [190, 40, 34]], [H - 11.6, [226, 170, 50]], [H - 17.8, [40, 120, 70]]].forEach(function (q, j) { b.ell(x, 2.2, q[0], 2.3, 0.9, 2.3, q[1], j === 1 ? 0.55 : GLO, 12); for (i = 0; i < 7; i++) { var a0 = i / 7 * PI, a1 = (i + 1) / 7 * PI; b.quad([x + Math.cos(a0) * 2.7, 2.4, q[0] + Math.sin(a0) * 2.7], [x + Math.cos(a1) * 2.7, 2.4, q[0] + Math.sin(a1) * 2.7], [x + Math.cos(a1) * 2.7, 5.2, q[0] + Math.sin(a1) * 2.5], [x + Math.cos(a0) * 2.7, 5.2, q[0] + Math.sin(a0) * 2.5], [Math.cos((a0 + a1) / 2), 0, Math.sin((a0 + a1) / 2)], [32, 34, 32], MET); } });
      b.box(-2.6, 1.0, H - 18, 2.6, 1.4, H - 12, [226, 224, 216], MET, 0.1);
    }],
    [/^columnaPergola$/, function (S, b) { var c = mx(S.col(0, 1, 0.1, 0.9, [226, 140, 120]), [206, 140, 122], 0.35), H = S.H; col4(b, 0, -2, H, 4.6, c); }],
    [/^pergolaSalmon$/, function (S, b, r, k, s) {
      var c = mx(S.col(0, 1, 0.5, 1, [226, 140, 120]), [206, 140, 122], 0.35), A = s && s.colAt, H = 46, i, j; if (!A) return false; A.forEach(function (q) { col4(b, q.x, q.y, H, 4.4, c); });
      // la viga sigue la curva, con viguetas encima
      for (i = 0; i + 1 < A.length; i++) { var p = A[i], q = A[i + 1], d = nrm([q.x - p.x, q.y - p.y, 0]), n = [-d[1], d[0], 0], e = i === 0 ? 7 : 0, f = i + 2 === A.length ? 7 : 0, a0 = [p.x - d[0] * e, p.y - d[1] * e], a1 = [q.x + d[0] * f, q.y + d[1] * f];
        [-3.2, 1.6].forEach(function (o) { slab(b, a0, a1, n, o, o + 1.6, H, H + 4.5, c); }); var L = Math.hypot(a1[0] - a0[0], a1[1] - a0[1]), m = Math.round(L / 5); for (j = 0; j < m; j++) { var t = (j + 0.5) / m, x = a0[0] + (a1[0] - a0[0]) * t, y = a0[1] + (a1[1] - a0[1]) * t; slab(b, [x - n[0] * 9, y - n[1] * 9], [x + n[0] * 9, y + n[1] * 9], [d[0], d[1], 0], -0.6, 0.6, H + 3.6, H + 6.4, k_(c, 1.04)); } }
    }],
    [/busto$|^jm_estatua$|^br_estatuaCantora$/i, function (S, b, r, k) {
      var H = S.H, bz = S.col(0.25, 0.75, 0.02, 0.28, [96, 124, 104]), st = S.col(0.15, 0.85, 0.5, 0.95, [186, 172, 142]), full = !/busto/i.test(k), pw = Math.max(4.5, S.W * 0.36), ph = full ? H * 0.32 : H * 0.62; if (/pl_/.test(k)) pw = 5;
      b.box(-pw - 1.5, -pw - 2.5, 0, pw + 1.5, pw + 0.5, 2.0, st, STO); b.box(-pw - 0.6, -pw - 1.6, 2, pw + 0.6, pw - 0.4, 3.6, st, STO); b.box(-pw + 0.6, -pw - 0.4, 3.6, pw - 0.6, pw - 1.6, ph - 2.2, k_(st, 0.97), STO); b.box(-pw - 0.3, -pw - 1.3, ph - 2.2, pw + 0.3, pw - 0.7, ph - 0.8, st, STO); b.box(-pw + 0.4, -pw - 0.6, ph - 0.8, pw - 0.4, pw - 1.4, ph, st, STO);
      b.box(-2.6, pw - 1.7, ph * 0.42, 2.6, pw - 1.3, ph * 0.42 + 3.4, [150, 112, 54], MET, 0.1); sculpt(b, 0, -1, ph, H - ph, bz, full);
    }],
    [/tacho$|^basureroMira$|_basurero(CV|BR)$/i, function (S, b) {
      var H = S.H, R = Math.max(3, Math.min(S.W, 26) * 0.40), c = S.col(0.1, 0.9, 0.3, 1, [40, 104, 70]), i; if (H > 22) R = Math.min(R, H * 0.36);
      b.lathe(0, -1, [[R * 0.84, 0, k_(c, 0.8), MET], [R * 0.88, 0.8], [R * 0.86, 1.0, c], [R * 0.95, H * 0.70], [R * 1.04, H * 0.71], [R * 1.04, H * 0.76], [R * 0.9, H * 0.77, [26, 26, 26], RUB], [R * 0.9, H * 0.79], [R * 1.06, H * 0.80, k_(c, 0.92), MET], [R * 1.0, H * 0.86], [R * 0.55, H * 0.97], [0.01, H]]); for (i = 0; i < 12; i++) { var a = i / 12 * 2 * PI; b.box(Math.cos(a) * R * 0.93 - 0.25, -1 + Math.sin(a) * R * 0.93 - 0.25, H * 0.1, Math.cos(a) * R * 0.93 + 0.25, -1 + Math.sin(a) * R * 0.93 + 0.25, H * 0.68, k_(c, 0.9), MET, 0); }
      b.box(-R * 0.45, R * 0.80 - 1, H * 0.36, R * 0.45, R * 0.98 - 1, H * 0.56, [214, 212, 200], MET, 0.08);
    }],
    [/^trash$/, function (S, b, r) { b.lathe(0, -2, [[6, 0, [44, 84, 72], MET], [6.6, 14], [7.3, 14.2], [7.3, 15.4], [6.2, 15.5, [30, 30, 32], RUB], [6.0, 14.6], [0.01, 14.4]]); bag(b, r, 0, -2, 15, 6.2, [34, 34, 40]); bag(b, r, -10, 0, 0, 5, [38, 40, 46]); bag(b, r, 9, 1, 0, 4, [60, 62, 70]); litter(b, r, 13, 16); }],
    [/^bags$/, function (S, b, r) { bag(b, r, -7, -1, 0, 7.5, [32, 32, 38]); bag(b, r, 5, 0, 0, 6, [44, 46, 56]); bag(b, r, -1, -5, 5, 6, [28, 28, 32]); bag(b, r, 11, 2, 0, 4, [90, 110, 130]); litter(b, r, 15, 18); }],
    [/^jm_banca|^banca$|_banca(CV|BR)$|^pl_banco$/, function (S, b, r, k) {
      var x0 = S.x0 + 1, x1 = S.x1 - 1, H = S.H, w = S.col(0.1, 0.9, 0.0, 0.6, [150, 104, 60]), ir = k === 'pl_banco' ? w : [46, 48, 50], back = k !== 'pl_banco' && H > 14, sz = back ? 8.2 : 7.4, i; if (H > 30) H = 21; else if (back) H = Math.min(H, 19);
      for (i = 0; i < 4; i++) b.box(x0, -5.6 + i * 1.75, sz, x1, -5.6 + i * 1.75 + 1.45, sz + 0.8, k_(w, 0.92 + 0.14 * r()), WOOD, 0.15);
      if (back) for (i = 0; i < 3; i++) b.box(x0, -6.9 - i * 0.35, sz + 2.4 + i * (H - sz - 2.6) / 3, x1, -6.2 - i * 0.35, sz + 2.4 + i * (H - sz - 2.6) / 3 + (H - sz) * 0.24, k_(w, 0.92 + 0.14 * r()), WOOD, 0.15);
      [x0 + 2.5, x1 - 2.5].concat(x1 - x0 > 30 ? [(x0 + x1) / 2] : []).forEach(function (x) { b.tube([[x, 1.2, 0], [x, 0.6, sz * 0.55], [x, 0.9, sz]], 0.5, ir, MET, 6); b.tube([[x, -7, 0], [x, -5.4, sz * 0.5], [x, -6.2, sz], [x, -7.4, back ? H : sz]], 0.5, ir, MET, 6); b.tube([[x, 1.0, sz - 0.3], [x, -6.2, sz - 0.3]], 0.45, ir, MET, 6); if (back) b.tube([[x, 1.0, sz], [x, 1.2, sz + 3.6], [x, -2.5, sz + 4.4], [x, -6.8, sz + 4]], 0.4, ir, MET, 6); });
    }],
    [/^jm_maceta$|macetero|^si_planta$/i, function (S, b, r, k) {
      var pl = k === 'si_planta', H = S.H, R = pl ? 4 : S.W * 0.38, ph = pl ? 11 : H * 0.42, c = S.col(0.2, 0.8, 0.72, 1, [186, 180, 164]), g = S.col(0, 1, 0, 0.6, [66, 118, 60], green);
      if (pl) b.lathe(0, -2, [[R * 0.8, 0, c, STO], [R, ph], [R * 0.9, ph], [R * 0.85, ph - 1, [50, 38, 28], 0], [0.01, ph - 1]]); else b.lathe(0, -2, [[R * 0.72, 0, c, STO], [R * 0.76, 1.0], [R * 0.7, 1.4], [R * 0.92, ph - 1.8], [R * 1.04, ph - 1.6], [R * 1.04, ph], [R * 0.9, ph], [R * 0.86, ph - 1, [50, 38, 28], 0], [0.01, ph - 0.8]]);
      if (pl) for (var i = 0; i < 46; i++) { var a = r() * 2 * PI, e = 0.25 + r() * 0.9; b.blade([Math.cos(a) * 0.8, -2 + Math.sin(a) * 0.8, ph - 1], nrm([Math.cos(a) * e, Math.sin(a) * e, 1]), (H - ph) * (0.7 + 0.45 * r()), 1.5, 3.5 * e, k_(g, 0.7 + 0.55 * r()), LEAF); }
      else { b.ell(0, -2, ph + R * 0.62, R * 0.8, R * 0.8, R * 0.72, k_(g, 0.7), BUSH, 12); foliage(b, r, 0, -2, ph, R * 1.05, R * 1.05, H - ph, [g, k_(g, 1.25), k_(g, 0.75)], small ? 80 : 190, 2.1); }
    }],
    [/seto|^br_buganvilia$/i, function (S, b, r, k) {
      if (/bugan/.test(k)) {   // buganvilia: troncos retorcidos y una mata desigual que cae, con las brácteas en racimos SOBRE la mata
        var gb = S.col(0, 1, 0, 1, [62, 116, 56], green), fb = S.vivid(2, function (c) { return c[0] > c[1] * 1.4; }), W = S.W / 2 - 1, X0 = (S.x0 + S.x1) / 2, HH = S.H * 0.8, q; if (!fb.length) fb = [[200, 40, 110]];
        for (q = 0; q < 3; q++) { var tx = X0 + (q - 1) * W * 0.35; b.tube([[tx, -3, 0], [tx + 2 * (r() - 0.5), -4, HH * 0.3], [tx + (q - 1) * 4, -3 + 3 * (r() - 0.5), HH * 0.62]], 0.8, [96, 74, 54], WOOD, 6); }
        for (q = 0; q < 5; q++) { var t = (q + 0.5) / 5 * 2 - 1; buga(b, r, X0 + t * W * 0.7, -4 + 3 * (r() - 0.5), HH * (0.40 + 0.10 * r() - 0.08 * t * t), W * (0.38 + 0.10 * r()), 6.5 + 1.5 * r(), HH * (0.40 + 0.1 * r()), gb, fb, small ? 110 : 480); }
        return;
      }
      var bg = /bugan/.test(k), g = S.col(0, 1, 0, 1, [62, 116, 56], green), fl = S.vivid(2, function (c) { return c[0] > c[1] * 1.4; }), x0 = S.x0 + 1, x1 = S.x1 - 1, H = bg ? S.H * 0.82 : Math.min(S.H, 13), D = bg ? 7 : 4, n = Math.round((x1 - x0) * (bg ? 9 : 7) * (small ? 0.4 : 1)), i, m = Math.max(2, Math.round((x1 - x0) / 9));
      if (!bg) b.box(x0 + 1, -D - 2.4, 0, x1 - 1, D - 3.6, H - 1.4, k_(g, 0.55), BUSH, 1.2); else for (i = 0; i < m; i++) { var X = x0 + (i + 0.5) / m * (x1 - x0), hh = H * (0.62 + 0.3 * r()); b.ell(X, -3, hh * 0.5, (x1 - x0) / m * 0.8, D * 0.8, hh * 0.52, k_(g, 0.6), BUSH, 10); }
      for (i = 0; i < n; i++) { var s = r(), x = x0 + r() * (x1 - x0), sd = r() < 0.5 ? 1 : -1, top = r() < 0.4, y = top ? -3 + (r() - 0.5) * 2 * D : -3 + sd * D * (bg ? 0.8 : 1), z = top ? H - 1.2 : s * (H - 1), d = top ? [(r() - 0.5), (r() - 0.5), 1] : [(r() - 0.5) * 0.9, sd, 0.5 * r()], cc = bg && r() < 0.42 ? k_(fl[(r() * fl.length) | 0] || [214, 60, 130], 0.8 + 0.35 * r()) : k_(g, 0.65 + 0.65 * r()); b.blade([x, y, z], nrm(d), 1.7 + r() * 1.5, 1.2, 0.6, cc, bg && cc[0] > cc[1] ? 0 : LEAF); }
    }],
    [/(^|_)flores$|^parterre/i, function (S, b, r, k) {
      var rim = /parterre/.test(k), W = S.W / 2 - 1, D = rim ? S.H * 0.38 : 5.5, cx = (S.x0 + S.x1) / 2, g = S.col(0, 1, 0, 1, [70, 118, 58], green), fl = S.vivid(3, function (c) { return !green(c); }), n = Math.round(W * D * (small ? 0.35 : 0.8)), i, y0 = -D * 0.7; if (!fl.length) fl = [[220, 70, 70]];
      if (rim) { for (i = 0; i < 22; i++) { var a = i / 22 * 2 * PI; b.ell(cx + Math.cos(a) * W, y0 + Math.sin(a) * D, 0.9, 2.0, 1.4, 1.5, k_([192, 184, 166], 0.85 + 0.25 * r()), STO, 7); } W -= 1.6; D -= 1.4; }
      b.ell(cx, y0, 0, W, D, 0.9, [62, 46, 32], 0, 12); for (i = 0; i < n; i++) { var q = Math.sqrt(r()), t = r() * 2 * PI, x = cx + Math.cos(t) * q * W, y = y0 + Math.sin(t) * q * D, z = 0.4 + r() * 0.5, h = 1.6 + r() * 2.2; for (var j = 0; j < 3; j++) b.blade([x, y, z], nrm([r() - 0.5, r() - 0.5, 0.9]), h * (0.7 + 0.5 * r()), 1.15, 0.5, k_(g, 0.7 + 0.5 * r()), LEAF); if (r() < 0.55) flower(b, r, x + (r() - 0.5), y + (r() - 0.5), z + h, 0.85 + 0.35 * r(), fl[(r() * fl.length) | 0]); }
    }],
    [/^vasija$|^pl_botija$/, function (S, b) { var H = S.H, R = S.W * 0.42, c = S.col(0.1, 0.9, 0.2, 0.9, [178, 96, 56]), d = k_(c, 0.62); b.lathe(0, -2, [[R * 0.30, 0, c, STO], [R * 0.45, H * 0.06], [R * 0.85, H * 0.32], [R * 0.93, H * 0.36, d, STO], [R, H * 0.44], [R * 1.0, H * 0.50, c, STO], [R * 0.95, H * 0.60], [R * 0.88, H * 0.66, d, STO], [R * 0.6, H * 0.80, c, STO], [R * 0.40, H * 0.88], [R * 0.42, H * 0.95], [R * 0.6, H], [R * 0.45, H], [R * 0.3, H * 0.9, [30, 20, 14], 0]], 18); }],
    [/^(pl_barrica|gn_barril)$/, function (S, b) { var H = S.H - 1, R = S.W * 0.42, c = [132, 88, 50], i, P0 = []; for (i = 0; i <= 8; i++) { var t = i / 8; P0.push([R * (0.80 + 0.20 * Math.sin(t * PI)), t * H, c, WOOD]); } b.lathe(0, -3, P0, 16, true); b.lathe(0, -3, [[R * 0.74, H, k_(c, 0.8), WOOD], [0.01, H + 0.01]], 16); [0.1, 0.3, 0.7, 0.9].forEach(function (t) { var q = R * (0.80 + 0.20 * Math.sin(t * PI)) + 0.18; b.lathe(0, -3, [[q, H * t - 0.7, IRON, MET], [q, H * t + 0.7]], 16); }); }],
    [/^cilindroGranito$/, function (S, b) { var c = [156, 152, 148]; b.lathe(0, -1, [[4, 0, c, STO], [4, 8.6], [3.4, 9.6], [0.01, 10]], 16); }],
    [/sombrilla|^si_mesaCafe$/i, function (S, b, r, k) {
      var V = S.vivid(4), H = S.H, R = S.W * 0.46, cols = V.length > 1 ? V.slice(0, 2) : [V[0] || [226, 214, 190], [236, 232, 220]], cafe = k === 'si_mesaCafe'; if (cafe) cols = [[226, 218, 198]]; else if (/Playa/.test(k)) cols = [[214, 96, 76], [238, 228, 208]]; else if (/Terraza/.test(k)) cols = [[200, 48, 40], [236, 232, 220], [40, 84, 168], [232, 180, 50]];
      umbrella(b, S, H * 0.72, H - 1.2, R, cols, 8); if (cafe) { b.lathe(0, 0, [[0.6, 9.2, [200, 200, 196], MET], [6, 9.4, [214, 210, 200], STO], [6, 10], [0.01, 10.05]], 16); [-1, 1].forEach(function (s) { chair(b, s * 10, 0, s, [92, 68, 48]); }); }
    }],
    [/^cv_mesaSalazar$|^cv_mesaRedonda$|^mesaPizzeria$|^ln_mesita$/, function (S, b, r, k) {
      var red = k === 'cv_mesaRedonda', R = red ? 11 : 7.5, z = 10, cloth = red || k === 'mesaPizzeria', c = S.col(0.2, 0.8, 0.3, 0.7, [168, 118, 72]);
      if (cloth) { for (var i = 0; i < 20; i++) { var a0 = i / 20 * 2 * PI, a1 = (i + 1) / 20 * 2 * PI, q0 = i & 1 ? 1.12 : 1.03, q1 = i & 1 ? 1.03 : 1.12, am = (a0 + a1) / 2, cc = red ? [226, 220, 208] : (i & 2 ? [190, 48, 42] : [226, 220, 208]); b.quad([Math.cos(a0) * R, Math.sin(a0) * R, z + 0.4], [Math.cos(a0) * R * q0, Math.sin(a0) * R * q0, z - 4], [Math.cos(a1) * R * q1, Math.sin(a1) * R * q1, z - 4], [Math.cos(a1) * R, Math.sin(a1) * R, z + 0.4], [Math.cos(am), Math.sin(am), 0.1], cc, -0.2); b.tri([0, 0, z + 0.45], [Math.cos(a0) * R, Math.sin(a0) * R, z + 0.4], [Math.cos(a1) * R, Math.sin(a1) * R, z + 0.4], [0, 0, 1], cc, -0.2); } if (red) b.lathe(0, 0, [[R * 0.5, z + 0.46, [178, 36, 34], -0.2], [0.01, z + 0.6]], 14); } else b.lathe(0, 0, [[R * 0.9, z - 0.7, k_(c, 0.8), WOOD], [R, z - 0.4], [R, z + 0.3], [0.01, z + 0.35, c]], 18);
      b.lathe(0, 0, [[R * 0.5, 0, IRON, MET], [R * 0.48, 0.6], [0.8, 1.4], [0.7, z - 0.7]], 10); b.lathe(R * 0.35, 1, [[0.8, z + 0.4, [214, 214, 206], GLO], [0.9, z + 2.2], [0.7, z + 2.2]], 8); b.lathe(-R * 0.3, -1.4, [[1.7, z + 0.45, [224, 222, 214], GLO], [2.1, z + 0.75], [0.01, z + 0.6]], 12); [-1, 1].forEach(function (s) { chair(b, s * (R + 6), -0.5, s, red ? [150, 36, 34] : [104, 76, 50]); });
    }],
    [/^mesaAjedrez$/, function (S, b) { var c = [178, 176, 170], i, j; b.box(-7, -11, 8.6, 7, 3, 10, c, STO); b.box(-2.4, -6.4, 0, 2.4, -1.6, 8.6, k_(c, 0.9), STO); for (i = 0; i < 8; i++) for (j = 0; j < 8; j++) { var x = -5.2 + i * 1.3, y = -9.2 + j * 1.3; b.quad([x, y, 10.05], [x + 1.3, y, 10.05], [x + 1.3, y + 1.3, 10.05], [x, y + 1.3, 10.05], [0, 0, 1], (i + j) & 1 ? [48, 48, 52] : [214, 210, 198], STO); } [-1, 1].forEach(function (s) { b.lathe(s * 13, -4, [[3.4, 0, c, STO], [2.6, 1], [2.6, 5.4], [4, 6], [4, 7], [0.01, 7.1]], 14); }); }],
    [/^jm_pupitre$/, function (S, b, r) { var w = [170, 124, 78], m = [112, 128, 134]; b.box(-6.5, -4, 9.6, 6.5, 3.5, 10.4, w, WOOD, 0.15); legs4(b, -6, -3.6, 6, 3.2, 9.6, 0.7, m, MET); b.box(-6, -3.4, 7, 6, 3, 7.3, m, MET, 0); chair(b, 0.5, -9 + r(), 0, [150, 108, 66]); }],
    [/^jm_jaba$|^jabas$|^br_cajaCervezas$/, function (S, b, r, k) { var n = k === 'jm_jaba' ? 1 : 3, c = S.col(0, 1, 0.3, 1, [196, 60, 44]), W = k === 'jm_jaba' ? 6 : 13, h = k === 'jm_jaba' ? 8 : 9, i, x; for (i = 0; i < n; i++) { var z = i * h, o = (r() - 0.5) * 1.6, cc = k_(c, 0.85 + 0.25 * r()); [[-W, -6, W, -5.3], [-W, 1.3, W, 2]].forEach(function (q) { for (var j = 0; j < 3; j++) b.box(q[0] + o, q[1], z + j * (h - 0.6) / 3 + 0.3, q[2] + o, q[3], z + (j + 0.68) * (h - 0.6) / 3 + 0.3, cc, WOOD, 0.1); }); [-W, W - 0.7].forEach(function (q) { b.box(q + o, -5.3, z, q + 0.7 + o, 1.3, z + h - 0.5, k_(cc, 0.9), WOOD, 0.1); }); b.box(-W + o, -5.6, z, W + o, 1.6, z + 0.5, k_(cc, 0.7), WOOD, 0); } if (n > 1) for (x = -W + 2.4; x < W - 1; x += 3.2) for (i = 0; i < 2; i++) b.lathe(x, -3.6 + i * 3.6, [[1.1, n * h - 6, [86, 52, 26], GLO], [1.1, n * h - 1], [0.45, n * h + 1], [0.45, n * h + 2.6], [0.55, n * h + 2.7, [214, 180, 70], MET], [0.01, n * h + 3]], 8); }],
    [/^(si|gn)_antena$/, function (S, b) { var H = S.H - 3, i, c = [170, 168, 164]; b.box(-4, -4, 0, 4, 4, 1.6, [120, 118, 112], STO); function q(z) { return 2.6 * (1 - z / H * 0.8); } [[1, 1], [1, -1], [-1, -1], [-1, 1]].forEach(function (s, j, A) { var t = A[(j + 1) % 4]; b.tube([[s[0] * q(0), s[1] * q(0), 1.6], [s[0] * q(H), s[1] * q(H), H]], 0.28, c, MET, 5); for (i = 0; i < 8; i++) { var z0 = 1.6 + i * (H - 2) / 8, z1 = z0 + (H - 2) / 8; b.tube([[s[0] * q(z0), s[1] * q(z0), z0], [t[0] * q(z1), t[1] * q(z1), z1]], 0.16, c, MET, 4); } }); b.ell(0, 0, H + 1.2, 1.2, 1.2, 1.5, [255, 60, 50], 0.6, 8); }],
    [/^cv_bebedero$/, function (S, b) { var c = [176, 182, 180]; b.box(-5, -5, 0, 5, 3, 1.4, [140, 136, 128], STO); b.box(-3.6, -3.6, 1.4, 3.6, 1.8, 20, c, STO, 0.6); b.lathe(0, 0, [[3, 19, c, STO], [5.2, 21], [5.2, 22.4], [4.4, 22.4], [2, 21, [90, 100, 104], GLO], [0.01, 20.8]], 16); b.tube([[0, -3, 22], [0, -3, 25.4], [0, -1.6, 26], [0, -0.8, 25.2]], 0.4, [200, 204, 206], -0.5, 6); b.box(-1.8, 1.7, 10, 1.8, 2.0, 13.6, [60, 130, 100], MET, 0.05); }],
    [/^jm_columpio$|^columpio$/, function (S, b) { var x0 = S.x0 + 1, x1 = S.x1 - 2, H = Math.min(S.H, 46) - 1, c = [186, 60, 44]; [x0, x1].forEach(function (x) { b.tube([[x, 4, 0], [x, -4, H]], 0.75, c, MET); b.tube([[x, -12, 0], [x, -4, H]], 0.75, c, MET); b.tube([[x, 2, H * 0.3], [x, -10, H * 0.3]], 0.4, c, MET, 5); }); b.tube([[x0 - 1, -4, H], [x1 + 1, -4, H]], 0.85, c, MET); [0.3, 0.7].forEach(function (t, i) { var x = x0 + (x1 - x0) * t; [-3, 3].forEach(function (o) { b.tube([[x + o, -4, H], [x + o, i ? 1.4 : -4, 7.4]], 0.16, [140, 140, 140], MET, 4); }); b.box(x - 3.6, (i ? 1.4 : -4) - 1.4, 6.6, x + 3.6, (i ? 1.4 : -4) + 1.4, 7.4, i ? [50, 90, 160] : [214, 170, 50], WOOD, 0.15); }); }],
    [/^gradaRotonda$/, function (S, b) { var n = 16, i, R1 = S.W * 0.52, R0 = R1 - 12, c = [202, 186, 158], A = 0.92, cy = R0 * Math.cos(A) + 1; for (i = 0; i < n; i++) { var a0 = -A + 2 * A * i / n, a1 = -A + 2 * A * (i + 1) / n, f = function (R, a, z) { return [Math.sin(a) * R, cy - Math.cos(a) * R, z]; }, am = (a0 + a1) / 2; [[R0, R0 + 6, 4.6], [R0 + 6, R1, 9.2]].forEach(function (q) { b.quad(f(q[0], a0, q[2]), f(q[0], a1, q[2]), f(q[1], a1, q[2]), f(q[1], a0, q[2]), [0, 0, 1], i % 4 ? c : k_(c, 0.93), STO); b.quad(f(q[0], a0, 0), f(q[0], a1, 0), f(q[0], a1, q[2]), f(q[0], a0, q[2]), [-Math.sin(am), Math.cos(am), 0], k_(c, 0.92), STO); }); b.quad(f(R1, a0, 0), f(R1, a1, 0), f(R1, a1, 9.2), f(R1, a0, 9.2), [Math.sin(am), -Math.cos(am), 0], k_(c, 0.9), STO); } }]
  ];
  function col4(b, x, y, H, w, c) { b.box(x - w - 1.1, y - w - 1.1, 0, x + w + 1.1, y + w + 1.1, 2.2, k_(c, 0.9), STO); b.box(x - w - 0.4, y - w - 0.4, 2.2, x + w + 0.4, y + w + 0.4, 3.4, c, STO); b.box(x - w + 0.2, y - w + 0.2, 3.4, x + w - 0.2, y + w - 0.2, H - 4, c, STO, 0.5); b.box(x - w - 0.2, y - w - 0.2, H - 4, x + w + 0.2, y + w + 0.2, H - 3, c, STO); b.box(x - w - 1, y - w - 1, H - 3, x + w + 1, y + w + 1, H, k_(c, 1.05), STO); }
  function slab(b, p, q, n, o0, o1, z0, z1, c) { var a = [p[0] + n[0] * o0, p[1] + n[1] * o0], d = [q[0] + n[0] * o0, q[1] + n[1] * o0], e = [q[0] + n[0] * o1, q[1] + n[1] * o1], f = [p[0] + n[0] * o1, p[1] + n[1] * o1], V = function (u, z) { return [u[0], u[1], z]; }, t = nrm([q[0] - p[0], q[1] - p[1], 0]); b.quad(V(a, z1), V(d, z1), V(e, z1), V(f, z1), [0, 0, 1], c, STO); b.quad(V(a, z0), V(d, z0), V(e, z0), V(f, z0), [0, 0, -1], c, STO); b.quad(V(a, z0), V(d, z0), V(d, z1), V(a, z1), [-n[0], -n[1], 0], c, STO); b.quad(V(f, z0), V(e, z0), V(e, z1), V(f, z1), n, c, STO); b.quad(V(a, z0), V(f, z0), V(f, z1), V(a, z1), [-t[0], -t[1], 0], c, STO); b.quad(V(d, z0), V(e, z0), V(e, z1), V(d, z1), t, c, STO); }
  function chair(b, x, y, s, c) { b.box(x - 3, y - 3, 5.6, x + 3, y + 3, 6.3, c, WOOD, 0.12); [[-2.6, -2.6], [2.6, -2.6], [2.6, 2.6], [-2.6, 2.6]].forEach(function (q) { b.tube([[x + q[0], y + q[1], 0], [x + q[0], y + q[1], 5.6]], 0.32, k_(c, 0.8), WOOD, 5); }); if (s) { [-2.6, 2.6].forEach(function (o) { b.tube([[x + s * 2.8, y + o, 6], [x + s * 3.4, y + o, 13]], 0.3, k_(c, 0.8), WOOD, 5); }); [8.4, 10.6, 12.4].forEach(function (z) { b.box(x + s * 3.1 - 0.25, y - 2.6, z, x + s * 3.1 + 0.25, y + 2.6, z + 1.2, c, WOOD, 0.1); }); } else { [-2.6, 2.6].forEach(function (o) { b.tube([[x + o, y - 2.8, 6], [x + o, y - 3.4, 13]], 0.3, k_(c, 0.8), WOOD, 5); }); b.box(x - 2.8, y - 3.5, 9.6, x + 2.8, y - 3.0, 12.8, c, WOOD, 0.1); } }
  function bag(b, r, x, y, z, R, c) {   // bolsa negra amarrada: volumen con arrugas y el nudo
    var k = r() * 9, n = small ? 12 : 26, h = small ? 7 : 14, i, j; function g(i, j) { var a = i / h * PI, t = j / n * 2 * PI, w = 1 + 0.08 * Math.sin(t * 5 + k + a * 3) + 0.045 * Math.sin(t * 9 - k + a * 7), q = Math.sin(a), up = Math.cos(a); return [x + q * Math.cos(t) * R * w * (1 - 0.18 * up), y + q * Math.sin(t) * R * 0.86 * w * (1 - 0.18 * up), z + R * 0.62 + up * R * (up < 0 ? 0.62 : 0.80)]; }
    for (i = 0; i < h; i++) for (j = 0; j < n; j++) { var A = g(i, j), D = g(i + 1, j), E = g(i + 1, j + 1), G = g(i, j + 1), nn = [N(i, j), N(i + 1, j), N(i + 1, j + 1), N(i, j + 1)]; b.quad(A, D, E, G, nn, c, GLO); }
    function N(i, j) { if (i <= 0 || i >= h) return [0, 0, i <= 0 ? 1 : -1]; var A = g(i - 0.5, j), D = g(i + 0.5, j), E = g(i, j - 0.5), F = g(i, j + 0.5); return nrm(crs([D[0] - A[0], D[1] - A[1], D[2] - A[2]], [F[0] - E[0], F[1] - E[1], F[2] - E[2]])); }
    for (i = 0; i < 6; i++) { var a = i * 1.05 + k; b.blade([x, y, z + R * 1.36], nrm([Math.cos(a) * 0.7, Math.sin(a) * 0.7, 1]), R * 0.42, R * 0.30, 0.3, k_(c, 1.25), RUB); }
  }
  // masa de buganvilia: la mata oscura, hojas en toda su cara y brácteas juntas en racimos (donde el ruido manda)
  function buga(b, r, cx, cy, cz, rx, ry, rz, g, fl, n) {
    var k = r() * 20; b.ell(cx, cy, cz, rx * 0.66, ry * 0.66, rz * 0.66, k_(g, 0.62), BUSH, 12);
    for (var i = 0; i < n; i++) {
      var a = r() * 2 * PI, c = 1 - 1.75 * r(), h = Math.sqrt(Math.max(0, 1 - c * c)), u = [Math.cos(a) * h, Math.sin(a) * h, c], q = 0.66 + 0.42 * Math.sqrt(r()), p = [cx + u[0] * rx * q, cy + u[1] * ry * q, Math.max(0.3, cz + u[2] * rz * q)];
      var f = Math.sin(u[0] * 3.1 + k) + Math.sin(u[1] * 3.7 + k * 1.7) + Math.sin(u[2] * 4.3 + k * 2.3) > 0.2 - u[2] * 0.7, d = nrm([u[0] + (r() - 0.5) * 1.1, u[1] + (r() - 0.5) * 1.1, u[2] * 0.6 + (r() - 0.55)]);
      b.blade(p, d, f ? 1.5 + 1.0 * r() : 2.1 + 1.6 * r(), f ? 1.7 : 1.5, 0.5, f ? k_(fl[(r() * fl.length) | 0], 0.75 + 0.4 * r()) : k_(g, 0.6 + 0.7 * r()), f ? -0.2 : LEAF);
    }
  }
  function litter(b, r, n, R) { for (var i = 0; i < n; i++) { var x = (r() - 0.5) * 2 * R, y = (r() - 0.2) * 9, a = r() * 6, s = 0.9 + r() * 1.3, c = [[214, 208, 192], [190, 60, 50], [70, 100, 150], [150, 130, 100]][(r() * 4) | 0]; b.blade([x, y, 0.15], nrm([Math.cos(a), Math.sin(a), 0.12]), s * 1.7, s * 1.5, 0, c, 0); } }

  // busto o estatua: un campo esculpido (mismo método que gente3d.js); sin él, elipsoides
  function sculpt(b, x, y, z0, h, c, full) {
    var G = ACH.gente3d, s; if (!G || !G.sculpt) { b.ell(x, y, z0 + h * 0.25, h * 0.42, h * 0.26, h * 0.26, c, STO); b.ell(x, y, z0 + h * 0.72, h * 0.2, h * 0.23, h * 0.28, c, STO); return; }
    var e = G.f.ell, cap = G.f.cap, mn = G.f.mn, mxx = G.f.mx, f, box;   // la cara mira a +y
    if (!full) {
      s = h; f = function (X, Y, Z) {
        var ax = Math.abs(X), v = mn(e(X, Y, Z, 0, -0.03, 0.16, 0.36, 0.17, 0.22), cap(ax, Y, Z, 0, -0.02, 0.28, 0.27, -0.03, 0.20, 0.11, 0.10), 0.08); v = mn(v, cap(X, Y, Z, 0, -0.03, 0.30, 0, 0.0, 0.50, 0.105, 0.095), 0.06);
        var hd = mn(e(X, Y, Z, 0, -0.015, 0.76, 0.158, 0.185, 0.205), e(X, Y, Z, 0, 0.055, 0.63, 0.112, 0.115, 0.13), 0.05); hd = mxx(hd, -e(ax, Y, Z, 0.066, 0.178, 0.735, 0.042, 0.035, 0.026), 0.018); hd = mn(hd, cap(ax, Y, Z, 0.022, 0.166, 0.772, 0.108, 0.138, 0.776, 0.016, 0.012), 0.02); hd = mn(hd, cap(X, Y, Z, 0, 0.158, 0.765, 0, 0.212, 0.665, 0.016, 0.027), 0.02); hd = mn(hd, e(X, Y, Z, 0, 0.158, 0.600, 0.052, 0.022, 0.018), 0.014); hd = mn(hd, e(X, Y, Z, 0, 0.140, 0.545, 0.05, 0.04, 0.036), 0.03);
        hd = mn(hd, e(ax, Y, Z, 0.158, -0.015, 0.715, 0.022, 0.042, 0.056), 0.012); var hr = e(X, Y, Z, 0, -0.045, 0.815, 0.178, 0.19, 0.185) - 0.012 * Math.sin(X * 60 + Y * 30) * Math.sin(Z * 40 + Y * 50); hr = mxx(hr, 0.70 + Math.max(0, (Y + 0.02)) * 1.35 - Z, 0.02); hd = mn(hd, hr, 0.012); v = mn(v, hd, 0.035);
        v = mn(v, Math.max(Math.abs(Y - 0.02 + ax * 0.55 - 0.12) - 0.012, e(X, Y, Z, 0, 0.02, 0.26, 0.17, 0.15, 0.17)), 0.02); return mxx(v, 0.005 - Z, 0.01); }; box = [-0.5, -0.32, 0, 0.5, 0.36, 1.04];
    } else {
      s = h / 1.78; f = function (X, Y, Z) {
        var ax = Math.abs(X), v = cap(X, Y, Z, 0, 0, 0.05, 0, 0, 0.95, 0.25 - 0.02 * Math.sin(Math.atan2(Y, X) * 9), 0.135 + 0.008 * Math.sin(Math.atan2(Y, X) * 9)); v = mn(v, e(X, Y, Z, 0, 0, 1.22, 0.20, 0.13, 0.26), 0.10); v = mn(v, cap(ax, Y, Z, 0.19, 0, 1.36, 0.27, 0.05, 1.08, 0.055, 0.045), 0.03); v = mn(v, cap(ax, Y, Z, 0.27, 0.05, 1.08, 0.08, 0.20, 1.12, 0.045, 0.035), 0.02); v = mn(v, cap(X, Y, Z, 0, -0.01, 1.42, 0, 0, 1.54, 0.055, 0.05), 0.03);
        v = mn(v, e(X, Y, Z, 0, 0.01, 1.64, 0.078, 0.095, 0.115), 0.02); v = mn(v, e(X, Y, Z, 0, -0.03, 1.67, 0.098, 0.105, 0.115), 0.015); v = mn(v, cap(X, Y, Z, 0, 0.095, 1.65, 0, 0.115, 1.60, 0.010, 0.014), 0.012); return mxx(v, 0.004 - Z, 0.01); }; box = [-0.4, -0.36, 0, 0.4, 0.36, 1.82];
    }
    var m = G.sculpt(f, box, full ? 0.030 : 0.024, function (p, n) { var u = 0.72 + 0.28 * Math.max(0, n[2]) + (n[2] < -0.2 ? -0.2 : 0); return [k_(c, u), 0, 0, 0, 0, 0]; }, 0.05), V = m.v, i, q; for (i = 0; i < m.ni; i++) { q = m.idx[i] * 13; b.v([x + V[q] * s, y + V[q + 1] * s, z0 + V[q + 2] * s], [V[q + 3], V[q + 4], V[q + 5]], [V[q + 8] * 255 * (0.55 + 0.45 * V[q + 7]), V[q + 9] * 255 * (0.55 + 0.45 * V[q + 7]), V[q + 10] * 255 * (0.55 + 0.45 * V[q + 7])], STO); }
  }

  function find(k) { for (var i = 0; i < F.length; i++) if (F[i][0].test(k)) return F[i][1]; return null; }
  // la malla del prop k con su sprite s (I = sus píxeles); null: que siga como estaba
  function model(k, I, s) {
    if (!P.on || !I) return null; var f = find(k); if (!f) return null;
    var key = k + '|' + I.w + 'x' + I.h + '|' + I.d[(I.d.length >> 1) & ~3] + ',' + I.d[(I.d.length >> 2) & ~3]; if (CACHE[key] !== undefined) return CACHE[key];
    var t0 = performance.now(), m = null; try { var S = read(I); if (S) { var b = new B(), h = 7, i; for (i = 0; i < k.length; i++) h = h * 31 + k.charCodeAt(i) | 0; if (f(S, b, rng(Math.abs(h) + I.w), k, s, I) !== false && b.a.length) { m = b.done(); ST.built++; } } } catch (e) { ST.fails++; if (!model.warned) { model.warned = 1; console.warn('[ACHORADO] mobiliario3d', k, e); } m = null; }
    ST.ms += performance.now() - t0; CACHE[key] = m; return m;
  }
  // baúl de viaje (baules.js): tablas, flejes de fierro, tapa abombada, asas y el candado de tres ruedas
  function baul(b, r, ab) {
    var MD = [92, 60, 36], FE = [104, 102, 98], BR = [178, 142, 66], i, j, X = 9.4, Y = 5.2, H = 6.6, n = 7, a, p, q, top = function (u, e) { var t = Math.PI * u / n; return [-Math.cos(t) * (Y + e), Math.sin(t) * (3.4 + e)]; };
    for (i = 0; i < 3; i++) b.box(-X, -Y, 0.5 + i * 2.05, X, Y, 2.45 + i * 2.05, k_(MD, 0.86 + r() * 0.25), WOOD, 0.14);
    b.box(-X + 0.1, -Y + 0.1, 0, X - 0.1, Y - 0.1, 0.5, k_(FE, 0.6), MET, 0); [[-X, -Y], [X, -Y], [-X, Y], [X, Y]].forEach(function (c) { b.box(c[0] - 0.55, c[1] - 0.55, 0, c[0] + 0.55, c[1] + 0.55, H + 0.2, FE, MET, 0.12); });
    [-5, 5].forEach(function (x) { b.box(x - 0.7, Y - 0.1, 0.3, x + 0.7, Y + 0.18, H, FE, MET, 0.05); b.box(x - 0.7, -Y - 0.18, 0.3, x + 0.7, -Y + 0.1, H, FE, MET, 0.05); for (j = 0; j < 3; j++) b.ell(x, Y + 0.2, 1.4 + j * 2, 0.24, 0.14, 0.24, BR, MET, 6); });
    [-1, 1].forEach(function (s) { b.tube([[s * (X + 0.1), -1.8, 4.6], [s * (X + 0.9), -1.5, 3.6], [s * (X + 0.9), 1.5, 3.6], [s * (X + 0.1), 1.8, 4.6]], 0.24, FE, MET, 6); });
    var T = function (v) { if (!ab) return [v[0], v[1], H + 0.1 + v[2]]; var c = Math.cos(1.75), s = Math.sin(1.75), y = v[1] + Y; return [v[0], -Y + y * c - v[2] * -s * -1, H + y * s + v[2] * c]; };   // abierta gira en la bisagra de atrás
    var Q = function (A, B2, C, D, c, m) { A = T(A); B2 = T(B2); C = T(C); D = T(D); var u = [B2[0] - A[0], B2[1] - A[1], B2[2] - A[2]], w = [C[0] - A[0], C[1] - A[1], C[2] - A[2]], N = nrm([u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]]); b.quad(A, B2, C, D, N, c, m); b.quad(A, B2, C, D, [-N[0], -N[1], -N[2]], k_(c, 0.55), m); };
    for (i = 0; i < n; i++) { p = top(i, 0); q = top(i + 1, 0); a = k_(MD, 0.9 + r() * 0.25); Q([-X, p[0], p[1]], [X, p[0], p[1]], [X, q[0], q[1]], [-X, q[0], q[1]], a, WOOD); [-X, X].forEach(function (x) { Q([x, 0, 0], [x, p[0], p[1]], [x, q[0], q[1]], [x, 0, 0], k_(MD, 0.8), WOOD); });
      [-5, 5, -X + 0.5, X - 0.5].forEach(function (x) { var P = top(i, 0.16), R = top(i + 1, 0.16); Q([x - 0.65, P[0], P[1]], [x + 0.65, P[0], P[1]], [x + 0.65, R[0], R[1]], [x - 0.65, R[0], R[1]], FE, MET); }); }
    if (ab) { b.box(-X + 0.7, -Y + 0.7, H - 0.3, X - 0.7, Y - 0.7, H + 0.04, [12, 9, 8], 0, 0); b.box(-X + 2, -2.6, H, -X + 7.5, 1.4, H + 0.5, [168, 150, 118], -0.2, 0.2); b.box(1.2, -1.2, H, 4.4, 2.2, H + 0.7, [196, 186, 160], 0, 0.1); return true; }
    b.box(-1.7, Y, H - 2.6, 1.7, Y + 0.35, H + 1.5, BR, MET, 0.08); b.tube([[-0.9, Y + 0.8, H - 1.4], [-0.9, Y + 0.8, H - 0.1], [0, Y + 0.8, H + 0.5], [0.9, Y + 0.8, H - 0.1], [0.9, Y + 0.8, H - 1.4]], 0.24, [190, 190, 186], MET, 6);
    b.box(-1.7, Y + 0.35, H - 3.9, 1.7, Y + 1.5, H - 1.4, k_(BR, 0.9), MET, 0.2); for (i = -1; i <= 1; i++) { b.box(i * 1.05 - 0.38, Y + 1.5, H - 3.3, i * 1.05 + 0.38, Y + 1.75, H - 2, [36, 34, 34], 0, 0.06); b.box(i * 1.05 - 0.1, Y + 1.75, H - 2.95, i * 1.05 + 0.1, Y + 1.8, H - 2.35, [236, 228, 206], 0, 0); } return true;
  }
  // tablero de luz de vereda (tableros.js): caja de fierro gris con dos hojas, una entreabierta, zócalo de cemento, tubo, rejillas y el triángulo del rayo
  function tablero(b, r, ch) {
    var G = [112, 120, 116], D = [74, 80, 78], i, a = 0.62, ca = Math.cos(a), sa = Math.sin(a);
    b.box(-6.6, -3.6, 0, 6.6, 3.6, 2.6, [128, 124, 116], STO, 0.35); b.box(-6, -3, 2.6, 6, 2.4, 21, G, MET, 0.25); b.box(-6.7, -3.6, 21, 6.7, 3.4, 22, D, MET, 0.25); b.box(0.2, 2.35, 3.4, 5.6, 2.46, 20.2, [22, 22, 24], 0, 0);
    b.box(-5.7, 2.4, 3.2, -0.1, 2.85, 20.4, k_(G, 1.06), MET, 0.1); for (i = 0; i < 5; i++) b.box(-4.9, 2.85, 5 + i * 0.9, -1.1, 2.98, 5.4 + i * 0.9, D, MET, 0);
    var h = function (u, z) { return [5.7 - u * ca, 2.5 + u * sa, z]; }, n = [sa, ca, 0]; b.quad(h(0, 3.2), h(5.6, 3.2), h(5.6, 20.4), h(0, 20.4), n, k_(G, 0.96), MET); b.quad(h(0, 3.2), h(5.6, 3.2), h(5.6, 20.4), h(0, 20.4), [-n[0], -n[1], 0], k_(G, 0.6), MET);   // la hoja abierta
    b.tri([-4.6, 2.99, 12.6], [-1.4, 2.99, 12.6], [-3, 2.99, 15.6], [0, 1, 0], [226, 178, 36], 0); b.box(-3.2, 2.98, 13.1, -2.8, 3.04, 14.6, [24, 20, 12], 0, 0);
    for (i = 0; i < 4; i++) { b.box(0.9 + i * 1.15, 2.4, 11, 1.6 + i * 1.15, 2.7, 14, [196, 190, 176], 0, 0.05); b.box(1.05 + i * 1.15, 2.7, i % 2 ? 11.4 : 12.6, 1.45 + i * 1.15, 3.1, i % 2 ? 12.3 : 13.5, [34, 34, 36], 0, 0); }
    b.tube([[-5, -3.2, 21.5], [-5, -3.4, 34], [-4.6, -3.6, 46]], 0.5, D, MET, 6); [[2, 150, 40, 36], [3.2, 40, 60, 140], [4.2, 190, 160, 50]].forEach(function (c) { b.tube([[c[0], 2.5, 11], [c[0] + r() - 0.5, 3.1, 8.4], [c[0] + r() * 1.6 - 0.8, 2.6, 5.2]], 0.14, [c[1], c[2], c[3]], 0, 4); });
    if (ch) { b.ell(2.9, 3.0, 9.4, 0.6, 0.6, 0.6, [255, 240, 190], 1, 7); for (i = 0; i < 13; i++) { var t = r() * 6.28, q = 1.4 + r() * 4, z = 9.4 + (r() - 0.35) * 5; b.tube([[2.9, 3.1, 9.4], [2.9 + Math.cos(t) * q * 0.5, 3.4 + r() * 1.6, (9.4 + z) / 2 + 0.6], [2.9 + Math.cos(t) * q, 3.8 + r() * 2.4, z]], 0.07, i % 3 ? [255, 206, 110] : [170, 220, 255], 1, 4); } }
  }
  // mallas propias, sin sprite: la animita (animitas.js), con la vela apagada o prendida
  function propio(k) {
    if (CACHE['p|' + k] !== undefined) return CACHE['p|' + k]; var b = new B(), r = rng(77), viva = /viva/.test(k), W = [214, 206, 188], BA = /^baul/.test(k) && baul(b, r, /abierto/.test(k)), TJ = [138, 60, 46], WX = [236, 228, 206], i; if (BA) return (CACHE['p|' + k] = b.done()); if (/^tablero/.test(k)) { tablero(b, r, /chispa/.test(k)); return (CACHE['p|' + k] = b.done()); } if (!/^animita/.test(k)) return null;
    b.box(-8, -5.5, 0, 8, 6.5, 2.2, [122, 116, 106], STO, 0.4); b.box(-6.6, -4.6, 2.2, 6.6, -3.4, 11, W, STO, 0.2); b.box(-6.6, -4.6, 2.2, -5.2, 4.2, 11, W, STO, 0.25); b.box(5.2, -4.6, 2.2, 6.6, 4.2, 11, W, STO, 0.25);   // zócalo, fondo y costados: un nicho abierto al sur
    [-1, 1].forEach(function (s) { var n = nrm([s * 0.62, 0, 0.78]); b.quad([0, -5.6, 16.2], [0, 5.4, 16.2], [s * 8, 5.4, 10.4], [s * 8, -5.6, 10.4], n, TJ, STO); b.quad([0, -5.6, 15.4], [0, 5.4, 15.4], [s * 8, 5.4, 9.6], [s * 8, -5.6, 9.6], [-n[0], 0, -n[2]], k_(TJ, 0.6), STO); b.quad([0, 5.4, 16.2], [0, 5.4, 15.4], [s * 8, 5.4, 9.6], [s * 8, 5.4, 10.4], [0, 1, 0], k_(TJ, 0.8), STO); });
    b.tri([-6.6, -4.4, 11], [6.6, -4.4, 11], [0, -4.4, 15.6], [0, 1, 0], W, STO); b.tri([-6.6, -4.6, 11], [6.6, -4.6, 11], [0, -4.6, 15.6], [0, -1, 0], W, STO);
    b.box(-0.55, 3.6, 15.4, 0.55, 4.7, 23.5, [232, 228, 218], WOOD, 0.15); b.box(-2.8, 3.65, 19.6, 2.8, 4.65, 20.8, [232, 228, 218], WOOD, 0.15);   // la cruz
    b.box(-1.9, -3.3, 4.2, 1.9, -2.9, 9.2, [92, 62, 38], WOOD, 0.1); b.box(-1.4, -2.95, 4.8, 1.4, -2.75, 8.7, [188, 170, 140], 0, 0.02); b.ell(0, -2.7, 7.3, 0.72, 0.12, 0.85, [92, 70, 56], 0, 10); b.ell(0, -2.68, 5.5, 1.15, 0.12, 0.8, [52, 48, 56], 0, 10);   // el retrato
    [[-3.4, 1.0, 3.6], [-2.2, 2.4, 2.2], [2.9, 1.5, 3.0], [3.9, 2.8, 1.5], [0.3, 3.2, 1.2]].forEach(function (c, j) {
      b.lathe(c[0], c[1], [[0.95, 2.2, k_(WX, 0.9), -0.6], [0.72, 2.6], [0.62, 2.2 + c[2] * 0.8, WX], [0.66, 2.2 + c[2]], [0.02, 2.1 + c[2]]], 9); b.tube([[c[0], c[1], 2.1 + c[2]], [c[0], c[1], 2.7 + c[2]]], 0.07, [30, 24, 22], 0, 4);
      if (viva && j < 4) { b.ell(c[0], c[1], 3.45 + c[2], 0.34, 0.34, 0.95, [255, 176, 66], 0.95, 8); b.ell(c[0], c[1], 3.2 + c[2], 0.2, 0.2, 0.55, [255, 236, 176], 1, 6); }
    });
    for (i = 0; i < 15; i++) { var s = i % 2 ? 1 : -1, x = s * (4.7 + r() * 3.2), y = 4.4 + r() * 2.2, z = 2.4 + r() * 2.6; b.tube([[x, y, 0.4], [x + (r() - 0.5), y + 0.3, z]], 0.12, [70, 96, 52], 0, 4); flower(b, r, x, y + 0.3, z, 0.95 + r() * 0.4, [[196, 40, 58], [226, 160, 48], [232, 226, 214], [150, 60, 130]][i % 4]); }
    return (CACHE['p|' + k] = b.done());
  }
  // los bajos de un carro, para mirar desde el escondite (terror.js): cuatro llantas, chasis, cardán, tanque y escape
  function bajos(w, h) {
    var key = 'bajos|' + Math.round(w) + 'x' + Math.round(h); if (CACHE[key]) return CACHE[key]; var b = new B(), L = w > h * 1.3, X = w / 2 * (L ? 0.64 : 0.84), y0 = L ? -h + 1.6 : -h * 0.80, y1 = L ? -1.6 : -h * 0.20, G = [20, 20, 22], F = [58, 52, 48], R = 3.9, t = 1.5;
    [-X, X].forEach(function (x) { [y0, y1].forEach(function (y) { var e = L ? [0, t] : [t, 0]; b.tube([[x - e[0], y - e[1], R], [x + e[0], y + e[1], R]], R, G, 0, 16); b.tube([[x - e[0] * 1.06, y - e[1] * 1.06, R], [x + e[0] * 1.06, y + e[1] * 1.06, R]], R * 0.55, [120, 120, 118], MET, 12); }); if (L) b.tube([[x, y0, R], [x, y1, R]], 0.5, F, MET, 6); });
    if (!L) [y0, y1].forEach(function (y) { b.tube([[-X, y, R], [X, y, R]], 0.5, F, MET, 6); });
    b.box(-w / 2 + 1, -h + 0.6, 7.6, w / 2 - 1, -0.6, 8.4, F, MET, 0.2); var c = -h / 2; if (L) { b.tube([[-w * 0.3, c, 6.9], [w * 0.3, c, 6.9]], 0.7, F, MET, 7); b.tube([[-w * 0.44, c + 3, 6.9], [-w * 0.1, c + 3, 7.1]], 0.55, [92, 70, 52], MET, 6); } else b.tube([[3, -h * 0.05, 6.9], [3, -h * 0.9, 7.1]], 0.55, [92, 70, 52], MET, 6);
    return (CACHE[key] = b.done());
  }
  // pelota de fútbol de verdad: esfera con sus pentágonos (12 vértices del icosaedro) y costuras; radio en px de mundo
  function ball(col, R) {
    var key = 'ball|' + col + '|' + R; if (CACHE[key]) return CACHE[key]; var b = new B(), g = 1.618, V = []; [-1, 1].forEach(function (s) { [-g, g].forEach(function (t) { V.push(nrm([0, s, t]), nrm([s, t, 0]), nrm([t, 0, s])); }); }); var c0 = col || [232, 230, 222], n = 26, h = 16, i, j;
    function u(i, j) { var a = i / h * PI, t = j / n * 2 * PI; return [Math.sin(a) * Math.cos(t), Math.sin(a) * Math.sin(t), Math.cos(a)]; }
    for (i = 0; i < h; i++) for (j = 0; j < n; j++) { var q = [u(i, j), u(i + 1, j), u(i + 1, j + 1), u(i, j + 1)], m = nrm([q[0][0] + q[2][0], q[0][1] + q[2][1], q[0][2] + q[2][2]]), d1 = -1; V.forEach(function (v) { d1 = Math.max(d1, v[0] * m[0] + v[1] * m[1] + v[2] * m[2]); }); b.quad(q[0].map(sc), q[1].map(sc), q[2].map(sc), q[3].map(sc), q, d1 > 0.935 ? [34, 34, 38] : d1 > 0.915 ? k_(c0, 0.7) : c0, GLO); }
    function sc(x) { return x * R; } b.mn[2] = -R; return (CACHE[key] = b.done());
  }
  ACH.mobiliario3d = { buga: buga, P: P, model: model, ball: ball, propio: propio, bajos: bajos, Pieza: B, flor: flower, azar: rng, F: F, has: function (k) { return !!find(k); }, stats: function () { return { built: ST.built, ms: Math.round(ST.ms), fails: ST.fails }; } };
})();
